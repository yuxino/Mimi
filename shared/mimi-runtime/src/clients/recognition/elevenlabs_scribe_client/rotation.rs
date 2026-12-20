//! One bounded candidate per process. Audio ownership changes at a complete
//! frame boundary, independently of the sentence being finalized.
use super::{
    elevenlabs_scribe, watch, Arc, Duration, ElevenLabsScribeClient, ElevenLabsScribeClientError,
    Instant, LiveTranslateServerEvent, Message, Ordering, ServerEvent, Setup, Sink, SinkExt,
    Stream, StreamExt, StreamProgress, CLOSE_TIMEOUT, SETUP_TIMEOUT,
};

// At most one extra billable connection across microphone and system audio.
// A cancelled watcher releases its permit even when cancelled mid-handshake.
static ROTATION_SLOT: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(1);
const ROTATION_DRAIN: Duration = Duration::from_millis(1_000);

impl ElevenLabsScribeClient {
    pub(super) fn spawn_rotation_watch(&self, generation: u64) {
        if let Some(previous) = self.inner.rotation.lock().unwrap().take() {
            previous.abort();
        }
        let (client, mut shutdown) = self.background_clone();
        let task = tokio::spawn(async move {
            tokio::select! {
                _ = shutdown.changed() => {},
                _ = client.watch_rotation(generation) => {},
            }
        });
        *self.inner.rotation.lock().unwrap() = Some(task.abort_handle());
    }

    fn elapsed_ms(&self) -> u64 {
        let started = self
            .inner
            .connected_at
            .lock()
            .unwrap()
            .unwrap_or_else(Instant::now);
        started.elapsed().as_millis() as u64 + self.inner.clock_offset_ms.load(Ordering::SeqCst)
    }

    fn at_boundary(&self) -> bool {
        self.inner
            .audio
            .try_lock()
            .is_ok_and(|audio| !self.has_pending(&audio.stream.pending))
    }

    async fn watch_rotation(&self, mut generation: u64) {
        use elevenlabs_scribe::{
            ROTATION_FORCE_PREPARE_MS, ROTATION_PREPARE_MS, ROTATION_RELEASE_MS,
        };
        let mut rejected = None;
        while self.current(generation)
            && self.inner.ready.load(Ordering::SeqCst)
            && !self.inner.closing.load(Ordering::SeqCst)
        {
            let elapsed = self.elapsed_ms();
            if elapsed >= ROTATION_RELEASE_MS {
                // No parallel retries. Preserve the candidate's actual reason
                // for the shared recovery owner, then close the old socket.
                let _lifecycle = self.inner.lifecycle.lock().await;
                if self.current(generation) {
                    let _ = tokio::time::timeout(ROTATION_DRAIN, self.drain_tail()).await;
                    self.fail(
                        rejected.unwrap_or(ElevenLabsScribeClientError::Unreachable),
                        generation,
                    );
                    self.stop_reader().await;
                    if let Some(mut old) = self.inner.sink.lock().await.take() {
                        let _ = tokio::time::timeout(CLOSE_TIMEOUT, old.close()).await;
                    }
                }
                return;
            }
            if rejected.is_none()
                && elapsed >= ROTATION_PREPARE_MS
                && (elapsed >= ROTATION_FORCE_PREPARE_MS || self.at_boundary())
            {
                match self.rotate(generation).await {
                    Ok(next) => generation = next,
                    Err(reason) => rejected = Some(reason),
                }
            }
            tokio::time::sleep(Duration::from_millis(200)).await;
        }
    }

    async fn rotate(&self, generation: u64) -> Result<u64, ElevenLabsScribeClientError> {
        use elevenlabs_scribe::{
            ROTATION_BOUNDARY_WAIT_MS, ROTATION_OVERLAP_LIMIT_MS, ROTATION_RELEASE_MS,
        };
        let remaining =
            || Duration::from_millis(ROTATION_RELEASE_MS.saturating_sub(self.elapsed_ms()));
        let reserve = ROTATION_DRAIN + CLOSE_TIMEOUT;
        let _slot =
            tokio::time::timeout(remaining().saturating_sub(reserve), ROTATION_SLOT.acquire())
                .await
                .map_err(|_| ElevenLabsScribeClientError::SetupTimeout)?
                .map_err(|_| ElevenLabsScribeClientError::NotConnected)?;
        let started_at = Instant::now();
        let budget = remaining()
            .min(Duration::from_millis(ROTATION_OVERLAP_LIMIT_MS))
            .saturating_sub(reserve);
        if budget.is_zero() {
            return Err(ElevenLabsScribeClientError::SetupTimeout);
        }
        let (candidate, _lifecycle, mut audio, mut writer) = tokio::time::timeout(budget, async {
            let candidate = self.open_candidate().await?;
            let wait = Duration::from_millis(ROTATION_BOUNDARY_WAIT_MS)
                .min(budget.saturating_sub(started_at.elapsed() + Duration::from_millis(250)));
            let until = Instant::now() + wait;
            while Instant::now() < until && !self.at_boundary() {
                tokio::time::sleep(Duration::from_millis(40)).await;
            }
            let lifecycle = self.inner.lifecycle.lock().await;
            let audio = self.inner.audio.lock().await;
            let writer = self.inner.sink.lock().await;
            Ok::<_, ElevenLabsScribeClientError>((candidate, lifecycle, audio, writer))
        })
        .await
        .map_err(|_| ElevenLabsScribeClientError::SetupTimeout)??;
        if !self.current(generation)
            || !self.inner.ready.load(Ordering::SeqCst)
            || self.inner.closing.load(Ordering::SeqCst)
        {
            return Err(ElevenLabsScribeClientError::NotConnected);
        }
        let events = self
            .inner
            .events
            .lock()
            .unwrap()
            .clone()
            .ok_or(ElevenLabsScribeClientError::NotConnected)?;
        // The audio lock is the cut between complete frames. Carry the framer
        // remainder forward exactly once. New audio can flow while the old
        // reader drains. The new stream is polled only after old events end.
        let (sink, stream) = candidate;
        let mut old = writer
            .replace(sink)
            .ok_or(ElevenLabsScribeClientError::NotConnected)?;
        let progress = Arc::new(StreamProgress::default());
        let old_progress = std::mem::replace(&mut audio.stream, progress.clone());
        drop(writer);
        drop(audio);
        if self.has_pending(&old_progress.pending) {
            let _ = tokio::time::timeout(ROTATION_DRAIN, async {
                let Ok(commit) = elevenlabs_scribe::encode_audio_chunk(
                    &[0; elevenlabs_scribe::FRAME_BYTES],
                    true,
                ) else {
                    return;
                };
                old_progress.pending.store(true, Ordering::SeqCst);
                if old.send(Message::Text(commit.into())).await.is_ok() {
                    self.wait_for_final(&old_progress.pending).await;
                }
            })
            .await;
        }
        self.stop_reader().await;
        let _ = tokio::time::timeout(CLOSE_TIMEOUT, old.close()).await;
        if !self.inner.ready.load(Ordering::SeqCst) {
            if let Some(mut socket) = self.inner.sink.lock().await.take() {
                let _ = tokio::time::timeout(CLOSE_TIMEOUT, socket.close()).await;
            }
            return Err(self.failure());
        }
        let mut content = self.inner.content.lock().unwrap();
        content.segment = super::Segment::default();
        if content.transcript.has_draft() {
            // Timed out. Retract the old preview without inventing a final.
            if let Ok(Some(withdraw)) = content.transcript.apply(ServerEvent::Committed {
                text: String::new(),
            }) {
                crate::pipeline_log!("scribe commit kind=RotationWithdrawal");
                let _ = events.send_if(
                    LiveTranslateServerEvent::SourceUtteranceFinal {
                        utterance_id: withdraw.sequence,
                        text: String::new(),
                        language: None,
                    },
                    || events.content_revision() == content.revision,
                );
            }
        }
        drop(content);
        let next = self
            .inner
            .generation
            .fetch_add(1, Ordering::SeqCst)
            .wrapping_add(1);
        *self.inner.connected_at.lock().unwrap() = Some(started_at);
        self.inner.clock_offset_ms.store(0, Ordering::SeqCst);
        let (setup, _) = watch::channel(Setup::Ready);
        self.spawn_reader(stream, events, setup, next, progress);
        // A successful replacement supersedes any in-flight old health check.
        self.inner.pong.notify_waiters();
        Ok(next)
    }

    async fn open_candidate(&self) -> Result<(Sink, Stream), ElevenLabsScribeClientError> {
        let socket = self.open_socket().await?;
        let (sink, mut stream) = socket.split();
        let deadline = Instant::now() + SETUP_TIMEOUT;
        while Instant::now() < deadline {
            match tokio::time::timeout_at(deadline.into(), stream.next()).await {
                Ok(Some(Ok(Message::Text(text)))) => match elevenlabs_scribe::decode(&text) {
                    Ok(ServerEvent::SessionStarted) => return Ok((sink, stream)),
                    Ok(ServerEvent::Error(kind)) => {
                        return Err(ElevenLabsScribeClientError::from_kind(kind))
                    }
                    _ => return Err(ElevenLabsScribeClientError::InvalidProtocol),
                },
                Ok(Some(Ok(Message::Ping(_) | Message::Pong(_) | Message::Frame(_)))) => continue,
                Ok(Some(Ok(Message::Close(Some(frame))))) => {
                    return Err(elevenlabs_scribe::classify_close(
                        frame.code.into(),
                        frame.reason.as_ref(),
                    )
                    .map(ElevenLabsScribeClientError::from_kind)
                    .unwrap_or(ElevenLabsScribeClientError::Unreachable));
                }
                Err(_) => return Err(ElevenLabsScribeClientError::SetupTimeout),
                _ => return Err(ElevenLabsScribeClientError::Unreachable),
            }
        }
        Err(ElevenLabsScribeClientError::SetupTimeout)
    }
}
