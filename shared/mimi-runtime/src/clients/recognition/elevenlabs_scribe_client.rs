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
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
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

static PENDING_ROTATIONS: AtomicUsize = AtomicUsize::new(0);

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
            ScribeErrorKind::Transcriber | ScribeErrorKind::Unknown => Self::SessionRejected,
        }
    }

    pub fn http_status(&self) -> u16 {
        match self {
            Self::AuthenticationFailed | Self::MissingAPIKey => 401,
            Self::QuotaExhausted => 402,
            Self::PermissionDenied => 403,
            Self::RateLimited => 429,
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
}

struct Inner {
    lifecycle: Mutex<()>,
    audio_operation: Mutex<()>,
    sink: Mutex<Option<Sink>>,
    receiver: std::sync::Mutex<Option<AbortHandle>>,
    rotation: std::sync::Mutex<Option<AbortHandle>>,
    content: std::sync::Mutex<Content>,
    events: std::sync::Mutex<Option<ProviderEventSender>>,
    pending_gate: std::sync::Mutex<PendingPcmGate>,
    framer: Mutex<PcmFramer>,
    generation: AtomicU64,
    epoch: AtomicU64,
    ready: AtomicBool,
    closing: AtomicBool,
    probing: AtomicBool,
    failed: AtomicBool,
    committed: AtomicBool,
    uncommitted_audio: AtomicBool,
    failure: std::sync::Mutex<Option<ElevenLabsScribeClientError>>,
    pong: Notify,
    progress: Notify,
    connected_at: std::sync::Mutex<Option<Instant>>,
    frame_seq: AtomicU64,
    rotation_cut: AtomicU64,
    clock_offset_ms: AtomicU64,
}

#[derive(Clone)]
pub struct ElevenLabsScribeClient {
    endpoint: url::Url,
    api_key: String,
    source: SourceLanguage,
    network: ProviderNetwork,
    inner: Arc<Inner>,
}

struct ConnectAttempt {
    inner: Arc<Inner>,
    generation: u64,
    complete: bool,
}

impl Drop for ConnectAttempt {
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
        Ok(Self {
            endpoint,
            api_key: api_key.to_owned(),
            source,
            network: ProviderNetwork::default(),
            inner: Arc::new(Inner {
                lifecycle: Mutex::new(()),
                audio_operation: Mutex::new(()),
                sink: Mutex::new(None),
                receiver: Default::default(),
                rotation: Default::default(),
                content: Default::default(),
                events: Default::default(),
                pending_gate: Default::default(),
                framer: Mutex::new(PcmFramer::default()),
                generation: AtomicU64::new(0),
                epoch: AtomicU64::new(0),
                ready: AtomicBool::new(false),
                closing: AtomicBool::new(false),
                probing: AtomicBool::new(false),
                failed: AtomicBool::new(false),
                committed: AtomicBool::new(true),
                uncommitted_audio: AtomicBool::new(false),
                failure: Default::default(),
                pong: Notify::new(),
                progress: Notify::new(),
                connected_at: std::sync::Mutex::new(None),
                frame_seq: AtomicU64::new(0),
                rotation_cut: AtomicU64::new(u64::MAX),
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
        self.connect_with_timeout(SETUP_TIMEOUT).await
    }

    pub async fn connect_for_probe(
        &self,
        task_id: &str,
    ) -> Result<(), ElevenLabsScribeClientError> {
        self.inner.probing.store(true, Ordering::SeqCst);
        let result = self.connect(task_id).await;
        self.inner.probing.store(false, Ordering::SeqCst);
        self.disconnect().await;
        result
    }

    async fn connect_with_timeout(
        &self,
        timeout: Duration,
    ) -> Result<(), ElevenLabsScribeClientError> {
        let _lifecycle = self.inner.lifecycle.lock().await;
        self.disconnect_locked().await;
        self.connect_locked(timeout, true).await
    }

    async fn connect_locked(
        &self,
        setup_timeout: Duration,
        emit_session_created: bool,
    ) -> Result<(), ElevenLabsScribeClientError> {
        let generation = self.inner.generation.load(Ordering::SeqCst);
        let mut attempt = ConnectAttempt {
            inner: self.inner.clone(),
            generation,
            complete: false,
        };
        let events = self
            .inner
            .events
            .lock()
            .unwrap()
            .clone()
            .ok_or(ElevenLabsScribeClientError::NotConnected)?;
        self.inner.content.lock().unwrap().revision = events.content_revision();
        let socket = self.open_socket().await?;
        let (sink, stream) = socket.split();
        *self.inner.sink.lock().await = Some(sink);
        self.inner.closing.store(false, Ordering::SeqCst);
        self.inner.failed.store(false, Ordering::SeqCst);
        *self.inner.failure.lock().unwrap() = None;
        *self.inner.connected_at.lock().unwrap() = Some(Instant::now());
        self.inner.epoch.fetch_add(1, Ordering::SeqCst);
        let (setup, mut acknowledgement) = watch::channel(Setup::Awaiting);
        let client = self.clone();
        let task = tokio::spawn(crate::development_audio::scope_context(
            crate::development_audio::context(),
            async move {
                client
                    .receive(stream, events, setup, generation, emit_session_created)
                    .await;
            },
        ));
        *self.inner.receiver.lock().unwrap() = Some(task.abort_handle());
        let result = tokio::time::timeout(setup_timeout, async {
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
        } else if !self.inner.probing.load(Ordering::SeqCst) {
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
        request.headers_mut().insert(
            "Authorization",
            HeaderValue::from_str(&format!("Bearer {}", self.api_key))
                .map_err(|_| ElevenLabsScribeClientError::MissingAPIKey)?,
        );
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
            let _audio = self.inner.audio_operation.lock().await;
            if !self.inner.ready.load(Ordering::SeqCst) || self.inner.closing.load(Ordering::SeqCst)
            {
                return Err(ElevenLabsScribeClientError::NotConnected);
            }
            let frames = self
                .inner
                .framer
                .lock()
                .await
                .push(pcm)
                .map_err(|_| ElevenLabsScribeClientError::InvalidAudio)?;
            for frame in frames {
                self.send_frame(&frame, false).await?;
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
    ) -> Result<(), ElevenLabsScribeClientError> {
        let seq = self.inner.frame_seq.fetch_add(1, Ordering::SeqCst) + 1;
        let cut = self.inner.rotation_cut.load(Ordering::SeqCst);
        if seq <= cut && cut != u64::MAX {
            // Frames at or before the rotation cut stay on the old socket.
        }
        let payload = elevenlabs_scribe::encode_audio_chunk(pcm, commit)
            .map_err(|_| ElevenLabsScribeClientError::InvalidAudio)?;
        self.send_message(Message::Text(payload.into())).await?;
        self.inner
            .uncommitted_audio
            .store(!commit, Ordering::SeqCst);
        if commit {
            self.inner.committed.store(true, Ordering::SeqCst);
        } else {
            self.inner.committed.store(false, Ordering::SeqCst);
        }
        if seq == 1 {
            tokio::time::sleep(Duration::ZERO).await;
        } else {
            tokio::time::sleep(FRAME_PACING.min(Duration::from_millis(5))).await;
        }
        Ok(())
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
            if let Err(error) = self.connect_locked(SETUP_TIMEOUT, true).await {
                self.fail(error, self.inner.generation.load(Ordering::SeqCst));
            }
        }
        revision
    }

    pub async fn finish(&self, timeout: Duration) {
        let _lifecycle = self.inner.lifecycle.lock().await;
        if self.inner.ready.load(Ordering::SeqCst) {
            self.inner.closing.store(true, Ordering::SeqCst);
            let budget = timeout.max(Duration::from_millis(elevenlabs_scribe::FINISH_TIMEOUT_MS));
            let operation = async {
                {
                    let _audio = self.inner.audio_operation.lock().await;
                    let tail = self.inner.framer.lock().await.finish_with_silence_pad();
                    if let Some((frame, _)) = tail {
                        self.send_frame(&frame, true).await?;
                    } else if self.inner.uncommitted_audio.load(Ordering::SeqCst)
                        || self.inner.content.lock().unwrap().transcript.has_draft()
                    {
                        let silence = vec![0_u8; elevenlabs_scribe::FRAME_BYTES];
                        self.send_frame(&silence, true).await?;
                    }
                }
                let started = Instant::now();
                loop {
                    let progress = self.inner.progress.notified();
                    tokio::pin!(progress);
                    progress.as_mut().enable();
                    if self.inner.committed.load(Ordering::SeqCst)
                        && !self.inner.content.lock().unwrap().transcript.has_draft()
                    {
                        break;
                    }
                    if started.elapsed() >= budget {
                        break;
                    }
                    let _ = tokio::time::timeout(Duration::from_millis(50), progress).await;
                }
                Ok::<(), ElevenLabsScribeClientError>(())
            };
            let _ = tokio::time::timeout(budget, operation).await;
            let generation = self.inner.generation.load(Ordering::SeqCst);
            self.emit(LiveTranslateServerEvent::SessionFinished, generation);
        }
        self.disconnect_locked().await;
    }

    pub async fn disconnect(&self) {
        let _lifecycle = self.inner.lifecycle.lock().await;
        self.disconnect_locked().await;
    }

    async fn disconnect_locked(&self) {
        self.inner.generation.fetch_add(1, Ordering::SeqCst);
        self.inner.ready.store(false, Ordering::SeqCst);
        self.inner.closing.store(true, Ordering::SeqCst);
        if let Some(receiver) = self.inner.receiver.lock().unwrap().take() {
            receiver.abort();
        }
        if let Some(rotation) = self.inner.rotation.lock().unwrap().take() {
            rotation.abort();
        }
        let _audio = self.inner.audio_operation.lock().await;
        if let Some(mut sink) = self.inner.sink.lock().await.take() {
            let _ = tokio::time::timeout(CLOSE_TIMEOUT, sink.close()).await;
        }
        self.inner.framer.lock().await.clear();
        self.inner.content.lock().unwrap().transcript.reset();
        self.inner.failed.store(false, Ordering::SeqCst);
        *self.inner.failure.lock().unwrap() = None;
        *self.inner.connected_at.lock().unwrap() = None;
        self.inner.rotation_cut.store(u64::MAX, Ordering::SeqCst);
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

    async fn receive(
        &self,
        mut stream: Stream,
        events: ProviderEventSender,
        setup: watch::Sender<Setup>,
        generation: u64,
        emit_session_created: bool,
    ) {
        let mut started = false;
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
                Ok(Message::Ping(bytes)) => {
                    let _ = self.send_message(Message::Pong(bytes)).await;
                    continue;
                }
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
                    if emit_session_created {
                        self.emit(LiveTranslateServerEvent::SessionCreated, generation);
                    }
                    let _ = setup.send(Setup::Ready);
                }
                ServerEvent::SessionStarted => {
                    self.fail(ElevenLabsScribeClientError::InvalidProtocol, generation);
                    let _ = setup.send(Setup::Rejected);
                    return;
                }
                ServerEvent::Error(kind) => {
                    if kind == ScribeErrorKind::CommitThrottled && started {
                        continue;
                    }
                    self.fail(ElevenLabsScribeClientError::from_kind(kind), generation);
                    let _ = setup.send(Setup::Rejected);
                    return;
                }
                ServerEvent::Ignored | ServerEvent::TimestampSupplement if started => {}
                event if started => {
                    let mut content = self.inner.content.lock().unwrap();
                    match content.transcript.apply(event) {
                        Ok(Some(output)) => {
                            if output.is_final {
                                self.inner.committed.store(true, Ordering::SeqCst);
                                self.inner.uncommitted_audio.store(false, Ordering::SeqCst);
                            }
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

    fn handle_close(&self, frame: Option<CloseFrame>, generation: u64, started: bool) {
        if self.inner.closing.load(Ordering::SeqCst) {
            return;
        }
        if let Some(frame) = frame {
            if let Some(kind) =
                elevenlabs_scribe::classify_close(frame.code.into(), frame.reason.as_ref())
            {
                self.fail(ElevenLabsScribeClientError::from_kind(kind), generation);
                return;
            }
        }
        if started {
            self.fail(ElevenLabsScribeClientError::Unreachable, generation);
        } else {
            self.fail(ElevenLabsScribeClientError::SessionRejected, generation);
        }
    }

    fn spawn_rotation_watch(&self, generation: u64) {
        if let Some(previous) = self.inner.rotation.lock().unwrap().take() {
            previous.abort();
        }
        let client = self.clone();
        let task = tokio::spawn(async move {
            client.watch_rotation(generation).await;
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

    async fn watch_rotation(&self, generation: u64) {
        loop {
            if !self.current(generation)
                || self.inner.closing.load(Ordering::SeqCst)
                || !self.inner.ready.load(Ordering::SeqCst)
            {
                return;
            }
            let elapsed = self.elapsed_ms();
            if elapsed >= elevenlabs_scribe::ROTATION_PREPARE_MS {
                let _ = self.rotate_if_needed(generation).await;
                return;
            }
            tokio::time::sleep(Duration::from_millis(250)).await;
        }
    }

    async fn rotate_if_needed(&self, generation: u64) -> Result<(), ElevenLabsScribeClientError> {
        if PENDING_ROTATIONS
            .compare_exchange(0, 1, Ordering::SeqCst, Ordering::SeqCst)
            .is_err()
        {
            tokio::time::sleep(Duration::from_millis(200)).await;
        }
        PENDING_ROTATIONS.fetch_add(1, Ordering::SeqCst);
        let result = self.rotate_locked(generation).await;
        PENDING_ROTATIONS.fetch_sub(1, Ordering::SeqCst);
        result
    }

    async fn rotate_locked(&self, generation: u64) -> Result<(), ElevenLabsScribeClientError> {
        let overlap_started = Instant::now();
        let candidate = match tokio::time::timeout(
            Duration::from_millis(
                elevenlabs_scribe::CONNECT_TIMEOUT_MS + elevenlabs_scribe::READY_TIMEOUT_MS,
            ),
            self.open_candidate(),
        )
        .await
        {
            Ok(Ok(pair)) => pair,
            _ => {
                if self.elapsed_ms() >= elevenlabs_scribe::ROTATION_RELEASE_MS {
                    self.fail(ElevenLabsScribeClientError::Unreachable, generation);
                }
                return Err(ElevenLabsScribeClientError::Unreachable);
            }
        };
        let wait_until =
            Instant::now() + Duration::from_millis(elevenlabs_scribe::ROTATION_BOUNDARY_WAIT_MS);
        while Instant::now() < wait_until {
            if self.inner.committed.load(Ordering::SeqCst)
                && !self.inner.content.lock().unwrap().transcript.has_draft()
            {
                break;
            }
            if self.elapsed_ms() >= elevenlabs_scribe::ROTATION_FORCE_PREPARE_MS {
                break;
            }
            tokio::time::sleep(Duration::from_millis(50)).await;
        }
        if overlap_started.elapsed()
            > Duration::from_millis(elevenlabs_scribe::ROTATION_OVERLAP_LIMIT_MS)
        {
            return Err(ElevenLabsScribeClientError::Unreachable);
        }
        let cut = self.inner.frame_seq.load(Ordering::SeqCst);
        self.inner.rotation_cut.store(cut, Ordering::SeqCst);
        let _lifecycle = self.inner.lifecycle.lock().await;
        if !self.current(generation) || self.inner.closing.load(Ordering::SeqCst) {
            return Ok(());
        }
        if let Some(receiver) = self.inner.receiver.lock().unwrap().take() {
            receiver.abort();
        }
        if let Some(mut sink) = self.inner.sink.lock().await.take() {
            let _ = tokio::time::timeout(CLOSE_TIMEOUT, sink.close()).await;
        }
        let (sink, stream) = candidate;
        *self.inner.sink.lock().await = Some(sink);
        *self.inner.connected_at.lock().unwrap() = Some(Instant::now());
        self.inner.clock_offset_ms.store(0, Ordering::SeqCst);
        self.inner.epoch.fetch_add(1, Ordering::SeqCst);
        self.inner.rotation_cut.store(u64::MAX, Ordering::SeqCst);
        let events = self
            .inner
            .events
            .lock()
            .unwrap()
            .clone()
            .ok_or(ElevenLabsScribeClientError::NotConnected)?;
        let (setup, _) = watch::channel(Setup::Ready);
        let client = self.clone();
        let next_generation = self.inner.generation.load(Ordering::SeqCst);
        let task = tokio::spawn(async move {
            client
                .receive(stream, events, setup, next_generation, false)
                .await;
        });
        *self.inner.receiver.lock().unwrap() = Some(task.abort_handle());
        self.spawn_rotation_watch(next_generation);
        Ok(())
    }

    async fn open_candidate(&self) -> Result<(Sink, Stream), ElevenLabsScribeClientError> {
        let socket = self.open_socket().await?;
        let (sink, mut stream) = socket.split();
        let deadline = Instant::now() + SETUP_TIMEOUT;
        while Instant::now() < deadline {
            match tokio::time::timeout(SETUP_TIMEOUT, stream.next()).await {
                Ok(Some(Ok(Message::Text(text)))) => match elevenlabs_scribe::decode(&text) {
                    Ok(ServerEvent::SessionStarted) => return Ok((sink, stream)),
                    Ok(ServerEvent::Error(kind)) => {
                        return Err(ElevenLabsScribeClientError::from_kind(kind))
                    }
                    Ok(_) => continue,
                    Err(_) => return Err(ElevenLabsScribeClientError::InvalidProtocol),
                },
                Ok(Some(Ok(Message::Ping(_) | Message::Pong(_) | Message::Frame(_)))) => continue,
                _ => return Err(ElevenLabsScribeClientError::Unreachable),
            }
        }
        Err(ElevenLabsScribeClientError::SetupTimeout)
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
mod tests {
    use super::*;
    use crate::clients::transport::provider_events::{
        provider_event_channel, ProviderEventReceiver,
    };
    use crate::core::services::network_proxy::{ProxyConfig, ProxyMode};
    use serde_json::{json, Value};
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    use tokio::net::TcpListener;
    use tokio_tungstenite::accept_hdr_async;
    use tokio_tungstenite::tungstenite::handshake::server::{Request, Response};

    type Server = WebSocketStream<TcpStream>;

    async fn fixture() -> (ElevenLabsScribeClient, ProviderEventReceiver, TcpListener) {
        fixture_with_source(SourceLanguage::English).await
    }

    async fn fixture_with_source(
        source: SourceLanguage,
    ) -> (ElevenLabsScribeClient, ProviderEventReceiver, TcpListener) {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let mut client = ElevenLabsScribeClient::new("synthetic-key", source).unwrap();
        client.set_loopback_for_test(listener.local_addr().unwrap());
        client
            .set_network(
                ProviderNetwork::resolve(&ProxyConfig {
                    mode: ProxyMode::Direct,
                    url: None,
                })
                .unwrap(),
            )
            .unwrap();
        let (events, receiver) = provider_event_channel();
        client.set_event_sender(events).await;
        (client, receiver, listener)
    }

    #[allow(clippy::result_large_err)] // Tungstenite requires this callback signature.
    async fn accept(listener: &TcpListener) -> (Server, Request) {
        let (stream, _) = listener.accept().await.unwrap();
        let request_slot = Arc::new(std::sync::Mutex::new(None));
        let slot = request_slot.clone();
        let socket = accept_hdr_async(stream, move |request: &Request, response: Response| {
            *slot.lock().unwrap() = Some(request.clone());
            Ok(response)
        })
        .await
        .unwrap();
        let request = request_slot.lock().unwrap().clone().unwrap();
        (socket, request)
    }

    async fn send(socket: &mut Server, event: Value) {
        socket
            .send(Message::Text(event.to_string().into()))
            .await
            .unwrap();
    }

    fn started() -> Value {
        json!({
            "message_type":"session_started",
            "session_id":"synthetic",
            "config":{
                "model_id":"scribe_v3_live",
                "audio_format":"pcm_16000",
                "sample_rate":16000,
                "language_code":null,
                "vad_silence_threshold_secs":1.5,
                "vad_commit_strategy": true
            }
        })
    }

    async fn next_content(receiver: &mut ProviderEventReceiver) -> LiveTranslateServerEvent {
        tokio::time::timeout(Duration::from_secs(2), async {
            loop {
                let event = receiver.recv_with_revision().await.unwrap();
                if event.is_content() {
                    return event.event;
                }
            }
        })
        .await
        .unwrap()
    }

    #[tokio::test]
    async fn handshake_sends_bearer_and_encoded_query_then_waits_for_session_started() {
        let (client, _receiver, listener) = fixture().await;
        let server = tokio::spawn(async move {
            let (mut socket, request) = accept(&listener).await;
            let uri = request.uri().to_string();
            assert!(
                uri.contains("model=elevenlabs%2Fscribe-v3-live")
                    || uri.contains("model=elevenlabs/scribe-v3-live")
            );
            assert!(uri.contains("audio_format=pcm_16000"));
            assert!(uri.contains("commit_strategy=vad"));
            assert!(uri.contains("language_code=en"));
            assert_eq!(
                request.headers().get("Authorization").unwrap(),
                "Bearer synthetic-key"
            );
            assert!(request.headers().get("xi-api-key").is_none());
            tokio::time::sleep(Duration::from_millis(30)).await;
            send(&mut socket, started()).await;
            socket
        });
        client.connect("task").await.unwrap();
        let _socket = server.await.unwrap();
        client.disconnect().await;
    }

    #[tokio::test]
    async fn probe_closes_immediately_after_session_started_without_audio() {
        let (client, _receiver, listener) = fixture().await;
        let server = tokio::spawn(async move {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            let next = tokio::time::timeout(Duration::from_millis(300), socket.next()).await;
            if let Ok(Some(Ok(Message::Text(text)))) = next {
                panic!("probe must not send audio: {text}");
            }
        });
        client.connect_for_probe("probe").await.unwrap();
        server.await.unwrap();
    }

    #[tokio::test]
    async fn missing_ready_and_wrong_model_fail_without_leaking_tasks() {
        let (client, _receiver, listener) = fixture().await;
        let server = tokio::spawn(async move {
            let (mut socket, _) = accept(&listener).await;
            send(
                &mut socket,
                json!({"message_type":"session_started","config":{"model_id":"other","sample_rate":16000,"audio_format":"pcm_16000"}}),
            )
            .await;
        });
        let error = client.connect("task").await.unwrap_err();
        assert_eq!(error, ElevenLabsScribeClientError::InvalidProtocol);
        server.await.unwrap();
        client.disconnect().await;
    }

    #[tokio::test]
    async fn partial_rewrite_and_adjacent_identical_finals_keep_unique_ids() {
        let (client, mut receiver, listener) = fixture().await;
        let server = tokio::spawn(async move {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            send(
                &mut socket,
                json!({"message_type":"partial_transcript","text":"A"}),
            )
            .await;
            send(
                &mut socket,
                json!({"message_type":"partial_transcript","text":"AB"}),
            )
            .await;
            send(
                &mut socket,
                json!({"message_type":"partial_transcript","text":"AC"}),
            )
            .await;
            send(
                &mut socket,
                json!({"message_type":"partial_transcript","text":"AC"}),
            )
            .await;
            send(
                &mut socket,
                json!({"message_type":"partial_transcript","text":""}),
            )
            .await;
            send(
                &mut socket,
                json!({"message_type":"committed_transcript","text":"AC"}),
            )
            .await;
            send(
                &mut socket,
                json!({"message_type":"committed_transcript_with_timestamps","text":"AC"}),
            )
            .await;
            send(
                &mut socket,
                json!({"message_type":"committed_transcript","text":"AC"}),
            )
            .await;
            tokio::time::sleep(Duration::from_millis(200)).await;
        });
        client.connect("task").await.unwrap();
        let mut finals = Vec::new();
        let deadline = tokio::time::Instant::now() + Duration::from_secs(2);
        while finals.len() < 2 && tokio::time::Instant::now() < deadline {
            match tokio::time::timeout(Duration::from_millis(200), next_content(&mut receiver))
                .await
            {
                Ok(LiveTranslateServerEvent::SourceUtteranceDraft {
                    utterance_id, text, ..
                }) => {
                    assert_eq!(utterance_id, 1);
                    assert!(["A", "AB", "AC"].contains(&text.as_str()));
                }
                Ok(LiveTranslateServerEvent::SourceUtteranceFinal {
                    utterance_id, text, ..
                }) => finals.push((utterance_id, text)),
                Ok(other) => panic!("unexpected {other:?}"),
                Err(_) => {}
            }
        }
        assert_eq!(finals, vec![(1, "AC".into()), (2, "AC".into())]);
        server.await.unwrap();
        client.disconnect().await;
    }

    #[tokio::test]
    async fn frames_are_json_pcm_without_wav_headers() {
        let (client, _receiver, listener) = fixture().await;
        let server = tokio::spawn(async move {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            let mut collected = Vec::new();
            while collected.len() < elevenlabs_scribe::FRAME_BYTES {
                match socket.next().await {
                    Some(Ok(Message::Text(text))) => {
                        let value: Value = serde_json::from_str(&text).unwrap();
                        assert_eq!(value["message_type"], "input_audio_chunk");
                        assert_eq!(value["sample_rate"], 16000);
                        assert_eq!(value["commit"], false);
                        let pcm = base64::Engine::decode(
                            &base64::engine::general_purpose::STANDARD,
                            value["audio_base_64"].as_str().unwrap(),
                        )
                        .unwrap();
                        collected.extend(pcm);
                    }
                    Some(Ok(Message::Ping(_) | Message::Pong(_))) => {}
                    other => panic!("unexpected {other:?}"),
                }
            }
            collected
        });
        client.connect("task").await.unwrap();
        let mut pcm = vec![0_u8; 1000];
        pcm.extend(vec![9_u8; elevenlabs_scribe::FRAME_BYTES]);
        client.send_audio(&pcm[..800]).await.unwrap();
        client.send_audio(&pcm[800..]).await.unwrap();
        let collected = server.await.unwrap();
        assert_eq!(&collected[..1000], &pcm[..1000]);
        client.disconnect().await;
    }

    #[tokio::test]
    async fn stop_sends_one_commit_and_keeps_the_returned_final() {
        let (client, mut receiver, listener) = fixture().await;
        let server = tokio::spawn(async move {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            let mut commits = 0;
            loop {
                match socket.next().await {
                    Some(Ok(Message::Text(text))) => {
                        let value: Value = serde_json::from_str(&text).unwrap();
                        if value["commit"] == true {
                            commits += 1;
                            send(
                                &mut socket,
                                json!({"message_type":"committed_transcript","text":"tail"}),
                            )
                            .await;
                        }
                    }
                    Some(Ok(Message::Close(_))) | None => break,
                    _ => {}
                }
            }
            commits
        });
        client.connect("task").await.unwrap();
        client
            .send_audio(&vec![3_u8; elevenlabs_scribe::FRAME_BYTES])
            .await
            .unwrap();
        client.finish(Duration::from_millis(800)).await;
        match next_content(&mut receiver).await {
            LiveTranslateServerEvent::SourceUtteranceFinal { text, .. } => {
                assert_eq!(text, "tail")
            }
            other => panic!("unexpected {other:?}"),
        }
        assert_eq!(server.await.unwrap(), 1);
    }

    #[tokio::test]
    async fn handshake_status_codes_are_preserved() {
        for (status, expected) in [
            (401, ElevenLabsScribeClientError::AuthenticationFailed),
            (402, ElevenLabsScribeClientError::QuotaExhausted),
            (403, ElevenLabsScribeClientError::PermissionDenied),
            (429, ElevenLabsScribeClientError::RateLimited),
        ] {
            let (client, _receiver, listener) = fixture().await;
            let server = tokio::spawn(async move {
                let (mut stream, _) = listener.accept().await.unwrap();
                let mut request = Vec::new();
                loop {
                    let mut buf = [0u8; 1024];
                    let n = stream.read(&mut buf).await.unwrap();
                    assert!(n > 0, "client closed before sending the handshake");
                    request.extend_from_slice(&buf[..n]);
                    if request.windows(4).any(|window| window == b"\r\n\r\n") {
                        break;
                    }
                }
                let response = format!(
                    "HTTP/1.1 {status} X\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
                );
                stream.write_all(response.as_bytes()).await.unwrap();
                stream.flush().await.unwrap();
                let mut drain = [0u8; 64];
                let _ = tokio::time::timeout(Duration::from_secs(2), stream.read(&mut drain)).await;
            });
            let error = client.connect("task").await.unwrap_err();
            assert_eq!(error, expected, "status {status}");
            server.await.unwrap();
        }
    }

    #[tokio::test]
    async fn native_error_events_map_without_retrying_user_action_failures() {
        let (client, _receiver, listener) = fixture().await;
        let (ready_tx, ready_rx) = tokio::sync::oneshot::channel();
        let server = tokio::spawn(async move {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            let _ = ready_rx.await;
            send(
                &mut socket,
                json!({"message_type":"error","code":"quota_exceeded","message":"do-not-leak"}),
            )
            .await;
        });
        client.connect("task").await.unwrap();
        let _ = ready_tx.send(());
        tokio::time::sleep(Duration::from_millis(80)).await;
        assert_eq!(
            client.failure(),
            ElevenLabsScribeClientError::QuotaExhausted
        );
        server.await.unwrap();
        client.disconnect().await;
    }

    #[tokio::test]
    async fn rotation_opens_a_second_socket_and_does_not_emit_session_finished() {
        let (client, mut receiver, listener) = fixture().await;
        let connections = Arc::new(AtomicUsize::new(0));
        let seen = connections.clone();
        let server = tokio::spawn(async move {
            loop {
                let Ok((stream, _)) = listener.accept().await else {
                    break;
                };
                seen.fetch_add(1, Ordering::SeqCst);
                tokio::spawn(async move {
                    let mut socket = tokio_tungstenite::accept_async(stream).await.unwrap();
                    send(&mut socket, started()).await;
                    while socket.next().await.is_some() {}
                });
            }
        });
        client.connect("task").await.unwrap();
        client.advance_clock_for_test(elevenlabs_scribe::ROTATION_PREPARE_MS);
        tokio::time::timeout(Duration::from_secs(3), async {
            while connections.load(Ordering::SeqCst) < 2 {
                tokio::time::sleep(Duration::from_millis(20)).await;
            }
        })
        .await
        .unwrap();
        let leftover = tokio::time::timeout(Duration::from_millis(150), async {
            loop {
                if let Some(event) = receiver.recv_with_revision().await {
                    if matches!(event.event, LiveTranslateServerEvent::SessionFinished) {
                        return true;
                    }
                }
            }
        })
        .await
        .unwrap_or(false);
        assert!(!leftover);
        client.disconnect().await;
        server.abort();
    }

    #[tokio::test]
    async fn dual_clients_keep_independent_utterance_ids() {
        let (first, mut first_rx, first_listener) = fixture().await;
        let (second, mut second_rx, second_listener) =
            fixture_with_source(SourceLanguage::Japanese).await;
        let serve = |listener: TcpListener, text: &'static str| async move {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            send(
                &mut socket,
                json!({"message_type":"committed_transcript","text":text}),
            )
            .await;
            tokio::time::sleep(Duration::from_millis(200)).await;
        };
        let first_server = tokio::spawn(serve(first_listener, "one"));
        let second_server = tokio::spawn(serve(second_listener, "two"));
        first.connect("a").await.unwrap();
        second.connect("b").await.unwrap();
        match next_content(&mut first_rx).await {
            LiveTranslateServerEvent::SourceUtteranceFinal {
                utterance_id, text, ..
            } => {
                assert_eq!(utterance_id, 1);
                assert_eq!(text, "one");
            }
            other => panic!("{other:?}"),
        }
        match next_content(&mut second_rx).await {
            LiveTranslateServerEvent::SourceUtteranceFinal {
                utterance_id, text, ..
            } => {
                assert_eq!(utterance_id, 1);
                assert_eq!(text, "two");
            }
            other => panic!("{other:?}"),
        }
        first.disconnect().await;
        second.disconnect().await;
        first_server.await.unwrap();
        second_server.await.unwrap();
    }

    #[tokio::test]
    async fn odd_length_and_oversize_pcm_are_rejected() {
        let (client, _receiver, listener) = fixture().await;
        let server = tokio::spawn(async move {
            let (mut socket, _) = accept(&listener).await;
            send(&mut socket, started()).await;
            tokio::time::sleep(Duration::from_millis(200)).await;
        });
        client.connect("task").await.unwrap();
        assert_eq!(
            client.send_audio(&[1]).await.unwrap_err(),
            ElevenLabsScribeClientError::InvalidAudio
        );
        assert_eq!(
            client
                .send_audio(&vec![0_u8; elevenlabs_scribe::MAX_PCM_CHUNK_BYTES + 2])
                .await
                .unwrap_err(),
            ElevenLabsScribeClientError::InvalidAudio
        );
        client.disconnect().await;
        server.await.unwrap();
    }
}
