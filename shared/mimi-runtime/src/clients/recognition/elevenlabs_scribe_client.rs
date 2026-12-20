//! OpenRouter Scribe v3 Live recognizer. Native ElevenLabs events, JSON PCM
//! frames, local utterance IDs, and a bounded 30-minute connection handoff.

use crate::clients::transport::provider_events::ProviderEventSender;
use crate::clients::transport::provider_network::{ProviderNetwork, ProviderNetworkError};
use crate::core::audio::pending_pcm::PendingPcmGate;
use crate::core::models::SourceLanguage;
use crate::core::protocols::realtime::live_translate::LiveTranslateServerEvent;
use crate::core::protocols::recognition::elevenlabs_scribe::{
    self, HandshakeStatus, PcmFramer, ScribeErrorKind, ServerEvent, TranscriptAssembler,
};
use futures_util::{SinkExt, StreamExt};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};
use thiserror::Error;
use tokio::net::TcpStream;
use tokio::sync::{watch, Mutex, Notify};
use tokio::task::AbortHandle;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::http::HeaderValue;
use tokio_tungstenite::tungstenite::protocol::CloseFrame;
use tokio_tungstenite::tungstenite::Message;
use tokio_tungstenite::{MaybeTlsStream, WebSocketStream};

const SEND_TIMEOUT: Duration = Duration::from_secs(5);
const SETUP_TIMEOUT: Duration = Duration::from_millis(elevenlabs_scribe::READY_TIMEOUT_MS);
const CLOSE_TIMEOUT: Duration = Duration::from_millis(250);
const FRAME_PACING: Duration = Duration::from_millis(elevenlabs_scribe::FRAME_DURATION_MS);
type Socket = WebSocketStream<MaybeTlsStream<TcpStream>>;
type Sink = futures_util::stream::SplitSink<Socket, Message>;
type Stream = futures_util::stream::SplitStream<Socket>;

mod rotation;

#[derive(Default)]
struct AudioState {
    framer: PcmFramer,
    next_frame_at: Option<tokio::time::Instant>,
    // Each reader acknowledges only its own writer, including during handoff.
    stream: Arc<StreamProgress>,
}

/// One per WebSocket. During handoff, incoming audio on the new writer must
/// not change how a late acknowledgement on the old reader is classified.
#[derive(Default)]
struct StreamProgress {
    pending: AtomicBool,
    has_signal: AtomicBool,
    trailing_zero_ms: AtomicU64,
}

#[derive(Debug, PartialEq, Eq)]
enum CommitKind {
    EmptyAck,
    WithdrawDraft,
    SilenceOnly,
    AfterSilence,
    Transcript,
}

impl StreamProgress {
    fn record_frame(&self, pcm: &[u8], commit: bool) {
        let signal = pcm.iter().any(|&byte| byte != 0);
        if signal {
            self.has_signal.store(true, Ordering::SeqCst);
            self.trailing_zero_ms.store(0, Ordering::SeqCst);
        } else {
            self.trailing_zero_ms
                .fetch_add(elevenlabs_scribe::FRAME_DURATION_MS, Ordering::SeqCst);
        }
        if commit || signal {
            self.pending.store(true, Ordering::SeqCst);
        }
    }

    // Only exact zero PCM for the entire stream rules out speech. A quiet
    // voice or a delayed result after a pause must still be accepted.
    fn silence_only(&self) -> bool {
        self.trailing_zero_ms.load(Ordering::SeqCst) > 0 && !self.has_signal.load(Ordering::SeqCst)
    }

    fn filter_event(&self, event: ServerEvent, has_draft: bool) -> ServerEvent {
        match &event {
            ServerEvent::Partial { .. } if self.silence_only() => ServerEvent::Ignored,
            ServerEvent::Committed { text } => {
                let kind = self.classify_commit(text, has_draft);
                crate::pipeline_log!(
                    "scribe commit kind={:?} zeroPcmMs={} hadDraft={}",
                    kind,
                    self.trailing_zero_ms.load(Ordering::SeqCst),
                    has_draft
                );
                // Suppress only the subtitle. Even a spurious response must
                // acknowledge the pending commit and wake a waiting drain.
                if kind == CommitKind::SilenceOnly {
                    ServerEvent::Ignored
                } else {
                    event
                }
            }
            _ => event,
        }
    }

    fn classify_commit(&self, text: &str, has_draft: bool) -> CommitKind {
        if text.trim().is_empty() {
            if has_draft {
                CommitKind::WithdrawDraft
            } else {
                CommitKind::EmptyAck
            }
        } else if self.silence_only() {
            CommitKind::SilenceOnly
        } else if self.trailing_zero_ms.load(Ordering::SeqCst)
            >= elevenlabs_scribe::SAFETY_COMMIT_AFTER_MS
        {
            CommitKind::AfterSilence
        } else {
            CommitKind::Transcript
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum ElevenLabsScribeClientError {
    #[error("openrouter_scribe_credentials_missing")]
    MissingAPIKey,
    #[error("openrouter_scribe_language_unsupported")]
    UnsupportedLanguage,
    #[error("openrouter_scribe_authentication_failed")]
    AuthenticationFailed,
    #[error("openrouter_scribe_quota_exhausted")]
    QuotaExhausted,
    #[error("openrouter_scribe_permission_denied")]
    PermissionDenied,
    #[error("openrouter_scribe_rate_limited")]
    RateLimited,
    #[error("openrouter_scribe_retry_later")]
    RetryLater,
    #[error("openrouter_scribe_unreachable")]
    Unreachable,
    #[error("openrouter_scribe_session_rejected")]
    SessionRejected,
    #[error("openrouter_scribe_setup_timeout")]
    SetupTimeout,
    #[error("openrouter_scribe_protocol_invalid")]
    InvalidProtocol,
    #[error("openrouter_scribe_audio_invalid")]
    InvalidAudio,
    #[error("openrouter_scribe_not_connected")]
    NotConnected,
    #[error("openrouter_scribe_health_timeout")]
    HealthTimeout,
}

impl ElevenLabsScribeClientError {
    pub fn from_handshake(status: Option<u16>) -> Self {
        match status.map(HandshakeStatus::from_http) {
            Some(HandshakeStatus::Unauthorized) => Self::AuthenticationFailed,
            Some(HandshakeStatus::PaymentRequired) => Self::QuotaExhausted,
            Some(HandshakeStatus::Forbidden) => Self::PermissionDenied,
            Some(HandshakeStatus::RateLimited) => Self::RateLimited,
            Some(HandshakeStatus::BadRequest | HandshakeStatus::NotFound) => Self::InvalidProtocol,
            _ => Self::Unreachable,
        }
    }

    fn from_kind(kind: ScribeErrorKind) -> Self {
        match kind {
            ScribeErrorKind::Auth => Self::AuthenticationFailed,
            ScribeErrorKind::Quota => Self::QuotaExhausted,
            ScribeErrorKind::Forbidden => Self::PermissionDenied,
            ScribeErrorKind::RateLimited => Self::RateLimited,
            ScribeErrorKind::InvalidRequest => Self::InvalidProtocol,
            ScribeErrorKind::CommitThrottled => Self::SessionRejected,
            ScribeErrorKind::QueueOverflow | ScribeErrorKind::ResourceExhausted => {
                Self::Unreachable
            }
            ScribeErrorKind::SessionTimeLimit | ScribeErrorKind::IdleTimeout => Self::Unreachable,
            ScribeErrorKind::Transcriber => Self::Unreachable,
            ScribeErrorKind::Unknown => Self::SessionRejected,
        }
    }

    pub fn http_status(&self) -> u16 {
        match self {
            Self::AuthenticationFailed | Self::MissingAPIKey => 401,
            Self::QuotaExhausted => 402,
            Self::PermissionDenied => 403,
            Self::RateLimited | Self::RetryLater => 429,
            Self::UnsupportedLanguage | Self::InvalidProtocol | Self::InvalidAudio => 400,
            Self::SetupTimeout | Self::HealthTimeout => 408,
            Self::Unreachable | Self::NotConnected => 503,
            Self::SessionRejected => 0,
        }
    }
}

#[derive(Clone, Copy)]
enum Setup {
    Awaiting,
    Ready,
    Rejected,
}

#[derive(Default)]
struct Content {
    revision: u64,
    transcript: TranscriptAssembler,
    segment: Segment,
}

/// Count only the active draft. Idle PCM before the first word must not
/// force a commit as soon as speech starts. Mutate under the transcript lock
/// so a reader acknowledgement and the next frame cannot reset each other.
#[derive(Default)]
struct Segment {
    elapsed_ms: u64,
    quiet_ms: u64,
    commit_in_flight: bool,
}

impl Segment {
    fn push(&mut self, pcm: &[u8]) -> bool {
        use elevenlabs_scribe::{
            FORCE_COMMIT_AFTER_MS, FRAME_DURATION_MS, SAFETY_COMMIT_AFTER_MS,
            VAD_SILENCE_THRESHOLD_MS,
        };
        if self.commit_in_flight {
            return false;
        }
        self.elapsed_ms += FRAME_DURATION_MS;
        // Real recordings have a noise floor. Look for a quiet tail at
        // roughly -45 dBFS, without gating or modifying the transmitted PCM.
        const RMS_LIMIT: i64 = 184;
        let energy: i64 = pcm
            .as_chunks::<2>()
            .0
            .iter()
            .map(|&b| i64::from(i16::from_le_bytes(b)).pow(2))
            .sum();
        if energy <= RMS_LIMIT.pow(2) * (pcm.len() / 2) as i64 {
            self.quiet_ms += FRAME_DURATION_MS;
        } else {
            self.quiet_ms = 0;
        }
        self.commit_in_flight = self.elapsed_ms >= FORCE_COMMIT_AFTER_MS
            || (self.elapsed_ms >= SAFETY_COMMIT_AFTER_MS
                && self.quiet_ms >= VAD_SILENCE_THRESHOLD_MS);
        self.commit_in_flight
    }
}

struct Inner {
    shutdown: watch::Receiver<()>,
    lifecycle: Mutex<()>,
    audio: Mutex<AudioState>,
    sink: Mutex<Option<Sink>>,
    receiver: std::sync::Mutex<Option<tokio::task::JoinHandle<()>>>,
    rotation: std::sync::Mutex<Option<AbortHandle>>,
    content: std::sync::Mutex<Content>,
    events: std::sync::Mutex<Option<ProviderEventSender>>,
    pending_gate: std::sync::Mutex<PendingPcmGate>,
    generation: AtomicU64,
    ready: AtomicBool,
    closing: AtomicBool,
    failed: AtomicBool,
    failure: std::sync::Mutex<Option<ElevenLabsScribeClientError>>,
    pong: Notify,
    progress: Notify,
    connected_at: std::sync::Mutex<Option<Instant>>,
    last_pcm: std::sync::Mutex<Option<Instant>>,
    clock_offset_ms: AtomicU64,
}

#[derive(Clone)]
pub struct ElevenLabsScribeClient {
    // Only external handles keep the session alive. A reader and rotation
    // watcher may outlive callers on cancellation, but cannot own billing.
    owner: Option<watch::Sender<()>>,
    endpoint: url::Url,
    api_key: String,
    source: SourceLanguage,
    network: ProviderNetwork,
    inner: Arc<Inner>,
}

struct SessionGuard {
    inner: Arc<Inner>,
    generation: u64,
    complete: bool,
}

impl Drop for SessionGuard {
    fn drop(&mut self) {
        let retired = self.generation.wrapping_add(1);
        if !self.complete
            && self
                .inner
                .generation
                .compare_exchange(self.generation, retired, Ordering::SeqCst, Ordering::SeqCst)
                .is_ok()
        {
            self.inner.ready.store(false, Ordering::SeqCst);
            if let Some(receiver) = self.inner.receiver.lock().unwrap().take() {
                receiver.abort();
            }
            if let Some(rotation) = self.inner.rotation.lock().unwrap().take() {
                rotation.abort();
            }
            if let Ok(mut sink) = self.inner.sink.try_lock() {
                sink.take();
            } else if let Ok(runtime) = tokio::runtime::Handle::try_current() {
                let inner = self.inner.clone();
                runtime.spawn(async move {
                    let mut sink = inner.sink.lock().await;
                    if inner.generation.load(Ordering::SeqCst) == retired {
                        sink.take();
                    }
                });
            }
        }
    }
}

impl ElevenLabsScribeClient {
    pub fn new(api_key: &str, source: SourceLanguage) -> Result<Self, ElevenLabsScribeClientError> {
        let endpoint = elevenlabs_scribe::endpoint(source).map_err(|error| match error {
            elevenlabs_scribe::ProtocolError::UnsupportedLanguage => {
                ElevenLabsScribeClientError::UnsupportedLanguage
            }
            elevenlabs_scribe::ProtocolError::Invalid => {
                ElevenLabsScribeClientError::InvalidProtocol
            }
        })?;
        let api_key = api_key.trim();
        if api_key.is_empty() || HeaderValue::from_str(&format!("Bearer {api_key}")).is_err() {
            return Err(ElevenLabsScribeClientError::MissingAPIKey);
        }
        let (owner, shutdown) = watch::channel(());
        Ok(Self {
            owner: Some(owner),
            endpoint,
            api_key: api_key.to_owned(),
            source,
            network: ProviderNetwork::default(),
            inner: Arc::new(Inner {
                shutdown,
                lifecycle: Mutex::new(()),
                audio: Mutex::default(),
                sink: Mutex::new(None),
                receiver: Default::default(),
                rotation: Default::default(),
                content: Default::default(),
                events: Default::default(),
                pending_gate: Default::default(),
                generation: AtomicU64::new(0),
                ready: AtomicBool::new(false),
                closing: AtomicBool::new(false),
                failed: AtomicBool::new(false),
                failure: Default::default(),
                pong: Notify::new(),
                progress: Notify::new(),
                connected_at: std::sync::Mutex::new(None),
                last_pcm: std::sync::Mutex::new(None),
                clock_offset_ms: AtomicU64::new(0),
            }),
        })
    }

    #[cfg(test)]
    pub(crate) fn set_loopback_for_test(&mut self, address: std::net::SocketAddr) {
        assert!(address.ip().is_loopback());
        self.endpoint.set_scheme("ws").unwrap();
        self.endpoint
            .set_host(Some(&address.ip().to_string()))
            .unwrap();
        self.endpoint.set_port(Some(address.port())).unwrap();
    }

    #[cfg(test)]
    pub(crate) fn advance_clock_for_test(&self, millis: u64) {
        self.inner
            .clock_offset_ms
            .fetch_add(millis, Ordering::SeqCst);
    }

    pub(crate) fn network_endpoint(&self) -> url::Url {
        self.endpoint.clone()
    }

    pub fn set_network(&mut self, network: ProviderNetwork) -> Result<(), ProviderNetworkError> {
        self.network = network;
        Ok(())
    }

    pub fn set_audio_pending_gate(&self, gate: PendingPcmGate) {
        *self.inner.pending_gate.lock().unwrap() = gate;
    }

    pub async fn set_event_sender(&self, events: ProviderEventSender) {
        self.inner.content.lock().unwrap().revision = events.content_revision();
        *self.inner.events.lock().unwrap() = Some(events);
    }

    pub fn content_revision(&self) -> u64 {
        self.inner.content.lock().unwrap().revision
    }

    pub async fn connect(&self, _task_id: &str) -> Result<(), ElevenLabsScribeClientError> {
        let _lifecycle = self.inner.lifecycle.lock().await;
        self.disconnect_locked().await;
        self.connect_locked(false).await
    }

    pub async fn connect_for_probe(
        &self,
        _task_id: &str,
    ) -> Result<(), ElevenLabsScribeClientError> {
        let _lifecycle = self.inner.lifecycle.lock().await;
        self.disconnect_locked().await;
        self.connect_locked(true).await?;
        self.disconnect_locked().await;
        Ok(())
    }

    fn session_guard(&self) -> SessionGuard {
        SessionGuard {
            inner: self.inner.clone(),
            generation: self.inner.generation.load(Ordering::SeqCst),
            complete: false,
        }
    }

    async fn connect_locked(&self, probe: bool) -> Result<(), ElevenLabsScribeClientError> {
        let generation = self.inner.generation.load(Ordering::SeqCst);
        let mut attempt = self.session_guard();
        let events = self
            .inner
            .events
            .lock()
            .unwrap()
            .clone()
            .ok_or(ElevenLabsScribeClientError::NotConnected)?;
        self.inner.content.lock().unwrap().revision = events.content_revision();
        let started_at = Instant::now();
        let socket = self.open_socket().await?;
        let (sink, stream) = socket.split();
        *self.inner.sink.lock().await = Some(sink);
        self.inner.closing.store(false, Ordering::SeqCst);
        self.inner.failed.store(false, Ordering::SeqCst);
        *self.inner.failure.lock().unwrap() = None;
        *self.inner.connected_at.lock().unwrap() = Some(started_at);
        let (setup, mut acknowledgement) = watch::channel(Setup::Awaiting);
        let progress = self.inner.audio.lock().await.stream.clone();
        self.spawn_reader(stream, events, setup, generation, progress);
        let result = tokio::time::timeout(SETUP_TIMEOUT, async {
            loop {
                match *acknowledgement.borrow() {
                    Setup::Ready
                        if self.current(generation)
                            && !self.inner.failed.load(Ordering::SeqCst) =>
                    {
                        self.inner.ready.store(true, Ordering::SeqCst);
                        return Ok(());
                    }
                    Setup::Ready | Setup::Rejected => return Err(self.failure()),
                    Setup::Awaiting => {}
                }
                acknowledgement
                    .changed()
                    .await
                    .map_err(|_| self.failure())?;
            }
        })
        .await
        .unwrap_or(Err(ElevenLabsScribeClientError::SetupTimeout));
        if result.is_err() {
            self.disconnect_locked().await;
        } else if !probe {
            self.spawn_rotation_watch(generation);
        }
        attempt.complete = true;
        result
    }

    async fn open_socket(&self) -> Result<Socket, ElevenLabsScribeClientError> {
        let mut request = self
            .endpoint
            .clone()
            .into_client_request()
            .map_err(|_| ElevenLabsScribeClientError::InvalidProtocol)?;
        let mut authorization = HeaderValue::from_str(&format!("Bearer {}", self.api_key))
            .map_err(|_| ElevenLabsScribeClientError::MissingAPIKey)?;
        authorization.set_sensitive(true);
        request.headers_mut().insert("Authorization", authorization);
        tokio::time::timeout(
            Duration::from_millis(elevenlabs_scribe::CONNECT_TIMEOUT_MS),
            crate::clients::transport::provider_network::websocket_with_message_limit(
                request,
                &self.network,
                elevenlabs_scribe::MAX_MESSAGE_BYTES,
            ),
        )
        .await
        .map_err(|_| ElevenLabsScribeClientError::Unreachable)?
        .map_err(|error| {
            let status = match &error {
                tokio_tungstenite::tungstenite::Error::Http(response) => {
                    // Shared recovery has a fixed 60s floor. If the server
                    // requests more (or supplies a date we cannot bound), do
                    // not open another billable session on an earlier timer.
                    if response.status().as_u16() == 429
                        && response.headers().get("retry-after").is_some_and(|value| {
                            !matches!(
                                value
                                    .to_str()
                                    .ok()
                                    .and_then(|s| s.trim().parse::<u64>().ok()),
                                Some(0..=60)
                            )
                        })
                    {
                        return ElevenLabsScribeClientError::RetryLater;
                    }
                    Some(response.status().as_u16())
                }
                _ => None,
            };
            ElevenLabsScribeClientError::from_handshake(status)
        })
        .map(|pair| pair.0)
    }

    pub async fn send_audio(&self, pcm: &[u8]) -> Result<(), ElevenLabsScribeClientError> {
        if pcm.is_empty() {
            return Ok(());
        }
        if !pcm.len().is_multiple_of(2) || pcm.len() > elevenlabs_scribe::MAX_PCM_CHUNK_BYTES {
            return Err(ElevenLabsScribeClientError::InvalidAudio);
        }
        if self.inner.closing.load(Ordering::SeqCst) {
            return Err(ElevenLabsScribeClientError::NotConnected);
        }
        let gate = self.inner.pending_gate.lock().unwrap().clone();
        let _guard = gate.acquire();
        let operation = async {
            let mut audio = self.inner.audio.lock().await;
            if !self.inner.ready.load(Ordering::SeqCst) || self.inner.closing.load(Ordering::SeqCst)
            {
                return Err(ElevenLabsScribeClientError::NotConnected);
            }
            let frames = audio
                .framer
                .push(pcm)
                .map_err(|_| ElevenLabsScribeClientError::InvalidAudio)?;
            for frame in frames {
                // Do not burst buffered startup audio at the provider. Anchor
                // each interval to the schedule to avoid cumulative timer drift.
                let now = tokio::time::Instant::now();
                let due = audio.next_frame_at.unwrap_or(now);
                tokio::time::sleep_until(due).await;
                audio.next_frame_at = Some(due.max(now - FRAME_PACING / 2) + FRAME_PACING);
                let commit = {
                    let mut content = self.inner.content.lock().unwrap();
                    content.transcript.has_draft() && content.segment.push(&frame)
                };
                self.send_frame(&frame, commit, &audio.stream).await?;
                *self.inner.last_pcm.lock().unwrap() = Some(Instant::now());
            }
            Ok(())
        };
        tokio::time::timeout(SEND_TIMEOUT, operation)
            .await
            .unwrap_or(Err(ElevenLabsScribeClientError::Unreachable))
    }

    async fn send_frame(
        &self,
        pcm: &[u8],
        commit: bool,
        progress: &StreamProgress,
    ) -> Result<(), ElevenLabsScribeClientError> {
        let payload = elevenlabs_scribe::encode_audio_chunk(pcm, commit)
            .map_err(|_| ElevenLabsScribeClientError::InvalidAudio)?;
        // Writing commit is a request, never an acknowledgement. Mark it before
        // the write so even an immediate server final cannot be overwritten.
        progress.record_frame(pcm, commit);
        self.send_message(Message::Text(payload.into())).await
    }

    pub async fn ping(&self, timeout: Duration) -> Result<(), ElevenLabsScribeClientError> {
        if !self.inner.ready.load(Ordering::SeqCst) {
            return Err(ElevenLabsScribeClientError::NotConnected);
        }
        tokio::time::timeout(timeout, async {
            let pong = self.inner.pong.notified();
            tokio::pin!(pong);
            pong.as_mut().enable();
            self.send_message(Message::Ping(Default::default())).await?;
            pong.await;
            Ok(())
        })
        .await
        .unwrap_or(Err(ElevenLabsScribeClientError::HealthTimeout))
    }

    pub async fn clear_content(&self) -> u64 {
        let _lifecycle = self.inner.lifecycle.lock().await;
        let reconnect =
            self.inner.ready.load(Ordering::SeqCst) && !self.inner.closing.load(Ordering::SeqCst);
        self.disconnect_locked().await;
        let revision = self.inner.events.lock().unwrap().as_ref().map_or_else(
            || self.content_revision().wrapping_add(1),
            ProviderEventSender::advance_content_revision,
        );
        self.inner.content.lock().unwrap().revision = revision;
        if reconnect {
            if let Err(error) = self.connect_locked(false).await {
                self.fail(error, self.inner.generation.load(Ordering::SeqCst));
            }
        }
        revision
    }

    fn has_pending(&self, pending: &AtomicBool) -> bool {
        pending.load(Ordering::SeqCst) || self.inner.content.lock().unwrap().transcript.has_draft()
    }

    // A successful write alone does not confirm the final, even if there
    // was no partial yet. The enclosing finish/rotation supplies the deadline.
    async fn wait_for_final(&self, pending: &AtomicBool) {
        loop {
            let progress = self.inner.progress.notified();
            tokio::pin!(progress);
            progress.as_mut().enable();
            if self.inner.failed.load(Ordering::SeqCst) {
                return;
            }
            // A previous committed event can clear `pending` while a later
            // utterance is still only a draft. Keep waiting until that draft
            // is retired or the enclosing finish/rotation deadline expires.
            if !pending.load(Ordering::SeqCst)
                && !self.inner.content.lock().unwrap().transcript.has_draft()
            {
                return;
            }
            progress.await;
        }
    }

    fn finalize_outstanding_draft(&self, generation: u64) {
        let events = self.inner.events.lock().unwrap().clone();
        let mut content = self.inner.content.lock().unwrap();
        let Some(text) = content.transcript.draft_text().map(str::to_owned) else {
            return;
        };
        crate::pipeline_log!("scribe commit kind=StopDraftFallback");
        match content.transcript.apply(ServerEvent::Committed { text }) {
            Ok(Some(output)) if output.is_final && !output.text.is_empty() => {
                let language = elevenlabs_scribe::language_code(self.source)
                    .ok()
                    .flatten()
                    .map(str::to_owned);
                if let Some(events) = events {
                    let _ = events.send_if(
                        LiveTranslateServerEvent::SourceUtteranceFinal {
                            utterance_id: output.sequence,
                            text: output.text,
                            language,
                        },
                        || {
                            self.current(generation)
                                && events.content_revision() == content.revision
                        },
                    );
                }
            }
            _ => {}
        }
    }

    async fn drain_tail(&self) -> Result<(), ElevenLabsScribeClientError> {
        let mut audio = self.inner.audio.lock().await;
        let tail = audio.framer.finish_with_silence_pad();
        if !self.has_pending(&audio.stream.pending)
            && !tail
                .as_ref()
                .is_some_and(|(data, _)| data.iter().any(|&b| b != 0))
        {
            return Ok(());
        }
        let pcm = tail
            .map(|(data, _)| data)
            .unwrap_or_else(|| vec![0; elevenlabs_scribe::FRAME_BYTES]);
        self.send_frame(&pcm, true, &audio.stream).await?;
        self.wait_for_final(&audio.stream.pending).await;
        Ok(())
    }

    async fn stop_reader(&self) {
        let receiver = self.inner.receiver.lock().unwrap().take();
        if let Some(receiver) = receiver {
            receiver.abort();
            let _ = receiver.await;
        }
    }

    pub async fn finish(&self, timeout: Duration) {
        let _lifecycle = self.inner.lifecycle.lock().await;
        if self.inner.ready.load(Ordering::SeqCst) {
            let mut finishing = self.session_guard();
            self.inner.closing.store(true, Ordering::SeqCst);
            self.cancel_rotation();
            let _ = tokio::time::timeout(timeout, self.drain_tail()).await;
            // Join the reader first. Otherwise a late final could allocate a
            // second utterance ID just after we promote the same draft.
            self.stop_reader().await;
            let generation = self.inner.generation.load(Ordering::SeqCst);
            self.finalize_outstanding_draft(generation);
            self.emit(LiveTranslateServerEvent::SessionFinished, generation);
            finishing.complete = true;
        }
        self.disconnect_locked().await;
    }

    pub async fn disconnect(&self) {
        let _lifecycle = self.inner.lifecycle.lock().await;
        self.disconnect_locked().await;
    }

    fn cancel_rotation(&self) {
        if let Some(rotation) = self.inner.rotation.lock().unwrap().take() {
            rotation.abort();
        }
    }

    async fn disconnect_locked(&self) {
        self.inner.generation.fetch_add(1, Ordering::SeqCst);
        let mut disconnecting = self.session_guard();
        self.inner.ready.store(false, Ordering::SeqCst);
        self.inner.closing.store(true, Ordering::SeqCst);
        self.cancel_rotation();
        self.stop_reader().await;
        let mut audio = self.inner.audio.lock().await;
        if let Some(mut sink) = self.inner.sink.lock().await.take() {
            let _ = tokio::time::timeout(CLOSE_TIMEOUT, sink.close()).await;
        }
        *audio = AudioState::default();
        self.inner.clock_offset_ms.store(0, Ordering::SeqCst);
        {
            let mut content = self.inner.content.lock().unwrap();
            content.segment = Segment::default();
            content.transcript.reset();
        }
        self.inner.failed.store(false, Ordering::SeqCst);
        *self.inner.failure.lock().unwrap() = None;
        *self.inner.connected_at.lock().unwrap() = None;
        *self.inner.last_pcm.lock().unwrap() = None;
        disconnecting.complete = true;
    }

    async fn send_message(&self, message: Message) -> Result<(), ElevenLabsScribeClientError> {
        tokio::time::timeout(SEND_TIMEOUT, async {
            let mut sink = self.inner.sink.lock().await;
            let sink = sink
                .as_mut()
                .ok_or(ElevenLabsScribeClientError::NotConnected)?;
            sink.send(message)
                .await
                .map_err(|_| ElevenLabsScribeClientError::Unreachable)
        })
        .await
        .unwrap_or(Err(ElevenLabsScribeClientError::Unreachable))
    }

    fn background_clone(&self) -> (Self, watch::Receiver<()>) {
        let mut worker = self.clone();
        worker.owner = None;
        (worker, self.inner.shutdown.clone())
    }

    fn spawn_reader(
        &self,
        stream: Stream,
        events: ProviderEventSender,
        setup: watch::Sender<Setup>,
        generation: u64,
        progress: Arc<StreamProgress>,
    ) {
        let (client, mut shutdown) = self.background_clone();
        let task = tokio::spawn(crate::development_audio::scope_context(
            crate::development_audio::context(),
            async move {
                tokio::select! {
                    _ = shutdown.changed() => {},
                    _ = client.receive(stream, events, setup, generation, progress) => {},
                }
                // If the provider or the event consumer exited, release the
                // connection even before the controller schedules recovery.
                let mut sink = client.inner.sink.lock().await;
                if client.current(generation) {
                    client.inner.ready.store(false, Ordering::SeqCst);
                    client.cancel_rotation();
                    if let Some(mut socket) = sink.take() {
                        let _ = tokio::time::timeout(CLOSE_TIMEOUT, socket.close()).await;
                    }
                }
            },
        ));
        *self.inner.receiver.lock().unwrap() = Some(task);
    }

    async fn receive(
        &self,
        mut stream: Stream,
        events: ProviderEventSender,
        setup: watch::Sender<Setup>,
        generation: u64,
        progress: Arc<StreamProgress>,
    ) {
        // open_candidate consumes the replacement's session_started. Only
        // the original reader waits for it and announces SessionCreated.
        let mut started = matches!(*setup.borrow(), Setup::Ready);
        while let Some(message) = stream.next().await {
            if !self.current(generation) {
                return;
            }
            let event = match message {
                Ok(Message::Text(text)) => match elevenlabs_scribe::decode(&text) {
                    Ok(event) => event,
                    Err(_) => {
                        self.fail(ElevenLabsScribeClientError::InvalidProtocol, generation);
                        let _ = setup.send(Setup::Rejected);
                        return;
                    }
                },
                Ok(Message::Pong(_)) => {
                    self.inner.pong.notify_waiters();
                    continue;
                }
                // tungstenite queues the reply on the same socket. Never
                // forward an old reader's Ping to the replacement writer.
                Ok(Message::Ping(_)) => continue,
                Ok(Message::Frame(_)) => continue,
                Ok(Message::Binary(_)) => {
                    self.fail(ElevenLabsScribeClientError::InvalidProtocol, generation);
                    let _ = setup.send(Setup::Rejected);
                    return;
                }
                Ok(Message::Close(frame)) => {
                    self.handle_close(frame, generation, started);
                    let _ = setup.send(Setup::Rejected);
                    return;
                }
                _ => {
                    if !self.inner.closing.load(Ordering::SeqCst) {
                        self.fail(ElevenLabsScribeClientError::Unreachable, generation);
                    }
                    let _ = setup.send(Setup::Rejected);
                    return;
                }
            };
            match event {
                ServerEvent::SessionStarted if !started => {
                    started = true;
                    self.emit(LiveTranslateServerEvent::SessionCreated, generation);
                    let _ = setup.send(Setup::Ready);
                }
                ServerEvent::SessionStarted => {
                    self.fail(ElevenLabsScribeClientError::InvalidProtocol, generation);
                    let _ = setup.send(Setup::Rejected);
                    return;
                }
                ServerEvent::Error(kind) => {
                    if kind == ScribeErrorKind::CommitThrottled && started {
                        // Re-arm the safety window without retrying immediately
                        // or acknowledging the pending transcript.
                        self.inner.content.lock().unwrap().segment = Segment::default();
                        continue;
                    }
                    self.fail(self.stream_failure(kind), generation);
                    let _ = setup.send(Setup::Rejected);
                    return;
                }
                ServerEvent::Ignored | ServerEvent::TimestampSupplement if started => {}
                event if started => {
                    let mut content = self.inner.content.lock().unwrap();
                    let committed = matches!(event, ServerEvent::Committed { .. });
                    let event = progress.filter_event(event, content.transcript.has_draft());
                    match content.transcript.apply(event) {
                        Ok(Some(output)) => {
                            let language = elevenlabs_scribe::language_code(self.source)
                                .ok()
                                .flatten()
                                .map(str::to_owned);
                            let event = if output.is_final {
                                LiveTranslateServerEvent::SourceUtteranceFinal {
                                    utterance_id: output.sequence,
                                    text: output.text,
                                    language,
                                }
                            } else {
                                LiveTranslateServerEvent::SourceUtteranceDraft {
                                    utterance_id: output.sequence,
                                    text: output.text,
                                    language,
                                }
                            };
                            if events
                                .send_if(event, || {
                                    self.current(generation)
                                        && events.content_revision() == content.revision
                                })
                                .is_err()
                            {
                                return;
                            }
                        }
                        Ok(None) => {}
                        Err(_) => {
                            drop(content);
                            self.fail(ElevenLabsScribeClientError::InvalidProtocol, generation);
                            return;
                        }
                    }
                    if committed {
                        progress.pending.store(false, Ordering::SeqCst);
                        content.segment = Segment::default();
                    }
                    drop(content);
                    self.inner.progress.notify_waiters();
                }
                _ => {
                    self.fail(ElevenLabsScribeClientError::InvalidProtocol, generation);
                    let _ = setup.send(Setup::Rejected);
                    return;
                }
            }
        }
        if self.current(generation) && !self.inner.closing.load(Ordering::SeqCst) {
            self.fail(ElevenLabsScribeClientError::Unreachable, generation);
            let _ = setup.send(Setup::Rejected);
        }
    }

    fn stream_failure(&self, kind: ScribeErrorKind) -> ElevenLabsScribeClientError {
        // Silence from an active capture still delivers regular PCM. Once
        // callbacks have stopped, do not reopen a paid socket on idle expiry.
        if kind == ScribeErrorKind::IdleTimeout
            && self
                .inner
                .last_pcm
                .lock()
                .unwrap()
                .is_none_or(|last| last.elapsed() > SEND_TIMEOUT)
        {
            return ElevenLabsScribeClientError::SessionRejected;
        }
        ElevenLabsScribeClientError::from_kind(kind)
    }

    fn handle_close(&self, frame: Option<CloseFrame>, generation: u64, started: bool) {
        if self.inner.closing.load(Ordering::SeqCst) {
            return;
        }
        if let Some(frame) = frame {
            if let Some(kind) =
                elevenlabs_scribe::classify_close(frame.code.into(), frame.reason.as_ref())
            {
                self.fail(self.stream_failure(kind), generation);
                return;
            }
        }
        if started {
            self.fail(ElevenLabsScribeClientError::Unreachable, generation);
        } else {
            self.fail(ElevenLabsScribeClientError::SessionRejected, generation);
        }
    }

    fn current(&self, generation: u64) -> bool {
        self.inner.generation.load(Ordering::SeqCst) == generation
    }

    fn emit(&self, event: LiveTranslateServerEvent, generation: u64) {
        if let Some(events) = self.inner.events.lock().unwrap().as_ref() {
            let _ = events.send_if(event, || self.current(generation));
        }
    }

    fn fail(&self, error: ElevenLabsScribeClientError, generation: u64) {
        if !self.current(generation) || self.inner.failed.swap(true, Ordering::SeqCst) {
            return;
        }
        self.inner.ready.store(false, Ordering::SeqCst);
        *self.inner.failure.lock().unwrap() = Some(error.clone());
        self.emit(
            LiveTranslateServerEvent::Error {
                code: error.to_string(),
                message: error.to_string(),
            },
            generation,
        );
        self.inner.progress.notify_waiters();
    }

    fn failure(&self) -> ElevenLabsScribeClientError {
        self.inner
            .failure
            .lock()
            .unwrap()
            .clone()
            .unwrap_or(ElevenLabsScribeClientError::SessionRejected)
    }
}

#[cfg(test)]
mod tests;
