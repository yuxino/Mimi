//! Bounded OpenAI-compatible HTTP speech recognition client (`POST /audio/transcriptions`).
//!
//! Segments 16 kHz mono PCM16 audio locally with RMS VAD, uploads bounded WAV clips
//! with strict capture-order publication, and never retains full recordings or logs
//! recognized text.

use crate::clients::transport::provider_events::ProviderEventSender;
use crate::clients::transport::provider_network::{ProviderNetwork, ProviderNetworkError};
use crate::core::audio::pending_pcm::PendingPcmGate;
use crate::core::models::SourceLanguage;
use crate::core::protocols::realtime::live_translate::LiveTranslateServerEvent;
use crate::core::protocols::recognition::openai_http_asr::{
    self, HttpAudioSegmenter, MAX_RESPONSE_BYTES, PCM_SAMPLE_RATE,
};
use futures_util::StreamExt;
use std::collections::{BTreeMap, HashMap, VecDeque};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Arc;
use std::time::Duration;
use thiserror::Error;
use tokio::sync::{Mutex, Notify};
use tokio::task::AbortHandle;

const MAX_CONCURRENT_REQUESTS: usize = 2;
const MAX_QUEUED_SEGMENTS: usize = 2;
const IDLE_TICK_INTERVAL: Duration = Duration::from_millis(150);
const IDLE_COMMIT_DELAY: Duration = Duration::from_millis(600);
const DEFAULT_REQUEST_TIMEOUT: Duration = Duration::from_secs(15);
const PROBE_REQUEST_TIMEOUT: Duration = Duration::from_secs(10);
const RETRY_DELAY: Duration = Duration::from_millis(250);
const MAX_CONSECUTIVE_TRANSIENT_FAILURES: usize = 3;

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum OpenAIHttpAsrClientError {
    #[error("custom_speech_credentials_missing")]
    MissingAPIKey,
    #[error("custom_speech_endpoint_invalid")]
    InvalidEndpoint,
    #[error("custom_speech_model_invalid")]
    InvalidModel,
    #[error(transparent)]
    Access(#[from] crate::core::protocols::openai_error::AccessFailure),
    #[error("custom_speech_authentication_failed")]
    AuthenticationFailed,
    #[error("custom_speech_quota_exhausted")]
    QuotaExhausted,
    #[error("custom_speech_rate_limited")]
    RateLimited,
    #[error("provider_unreachable")]
    Unreachable,
    #[error("custom_speech_session_rejected")]
    SessionRejected,
    #[error("provider_timeout")]
    SetupTimeout,
    #[error("custom_speech_protocol_invalid")]
    InvalidProtocol,
    #[error("custom_speech_audio_invalid")]
    InvalidAudio,
    #[error("custom_speech_not_connected")]
    NotConnected,
}

impl From<crate::core::protocols::openai_error::Rejection> for OpenAIHttpAsrClientError {
    fn from(error: crate::core::protocols::openai_error::Rejection) -> Self {
        use crate::core::protocols::openai_error::Rejection;
        match error {
            Rejection::Authentication => Self::AuthenticationFailed,
            Rejection::Access(reason) => Self::Access(reason),
            Rejection::Quota => Self::QuotaExhausted,
            Rejection::RateLimited => Self::RateLimited,
        }
    }
}

impl OpenAIHttpAsrClientError {
    // Rate limits apply to the session. A fast per-segment retry can
    // compound the limit and silently skip the rejected segment.
    fn is_transient(&self) -> bool {
        matches!(self, Self::Unreachable | Self::SetupTimeout)
    }
}

struct PendingSegment {
    sequence: u64,
    revision: u64,
    pcm: Vec<u8>,
}

struct CompletedSegment {
    revision: u64,
    text: Option<String>,
}

struct ContentState {
    revision: u64,
    segmenter: HttpAudioSegmenter,
    last_pcm_at: Option<tokio::time::Instant>,
    next_sequence: u64,
    next_publish: u64,
    in_flight: usize,
    queued: VecDeque<PendingSegment>,
    completed: BTreeMap<u64, CompletedSegment>,
    worker_handles: HashMap<u64, AbortHandle>,
    consecutive_transient_failures: usize,
}

impl Default for ContentState {
    fn default() -> Self {
        Self {
            revision: 0,
            segmenter: HttpAudioSegmenter::default(),
            last_pcm_at: None,
            next_sequence: 1,
            next_publish: 1,
            in_flight: 0,
            queued: VecDeque::new(),
            completed: BTreeMap::new(),
            worker_handles: HashMap::new(),
            consecutive_transient_failures: 0,
        }
    }
}

struct Inner {
    lifecycle: Mutex<()>,
    tick_task: std::sync::Mutex<Option<AbortHandle>>,
    content: std::sync::Mutex<ContentState>,
    generation: AtomicU64,
    ready: AtomicBool,
    closing: AtomicBool,
    failed: AtomicBool,
    failure_reason: std::sync::Mutex<Option<OpenAIHttpAsrClientError>>,
    progress: Notify,
    events: std::sync::Mutex<Option<ProviderEventSender>>,
}

#[derive(Clone)]
pub struct OpenAIHttpAsrClient {
    endpoint: url::Url,
    model: String,
    api_key: String,
    source: SourceLanguage,
    http: reqwest::Client,
    request_timeout: Duration,
    inner: Arc<Inner>,
}

impl OpenAIHttpAsrClient {
    pub(crate) fn network_endpoint(&self) -> url::Url {
        self.endpoint.clone()
    }

    pub fn new(
        endpoint: &str,
        model: &str,
        api_key: &str,
        source: SourceLanguage,
    ) -> Result<Self, OpenAIHttpAsrClientError> {
        let endpoint = openai_http_asr::endpoint(endpoint)
            .map_err(|_| OpenAIHttpAsrClientError::InvalidEndpoint)?;
        let model = openai_http_asr::validate_model(model)
            .map_err(|_| OpenAIHttpAsrClientError::InvalidModel)?;
        if api_key.chars().any(char::is_control) {
            return Err(OpenAIHttpAsrClientError::AuthenticationFailed);
        }
        let api_key = api_key.trim();
        if !api_key.is_empty()
            && (api_key.len() > 4096
                || reqwest::header::HeaderValue::from_str(&format!("Bearer {api_key}")).is_err())
        {
            return Err(OpenAIHttpAsrClientError::AuthenticationFailed);
        }
        let _ = rustls::crypto::ring::default_provider().install_default();
        let http = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .map_err(|_| OpenAIHttpAsrClientError::Unreachable)?;
        Ok(Self {
            endpoint,
            model,
            api_key: api_key.to_owned(),
            source,
            http,
            request_timeout: DEFAULT_REQUEST_TIMEOUT,
            inner: Arc::new(Inner {
                lifecycle: Mutex::new(()),
                tick_task: std::sync::Mutex::new(None),
                content: std::sync::Mutex::new(ContentState::default()),
                generation: AtomicU64::new(0),
                ready: AtomicBool::new(false),
                closing: AtomicBool::new(false),
                failed: AtomicBool::new(false),
                failure_reason: std::sync::Mutex::new(None),
                progress: Notify::new(),
                events: std::sync::Mutex::new(None),
            }),
        })
    }

    pub fn set_network(&mut self, network: ProviderNetwork) -> Result<(), ProviderNetworkError> {
        self.http = network
            .http_client_builder(&self.endpoint)?
            .build()
            .map_err(|_| crate::core::services::network_proxy::ProxyConfigError::BuilderFailed)?;
        Ok(())
    }

    pub fn set_audio_pending_gate(&self, _gate: PendingPcmGate) {}

    pub async fn set_event_sender(&self, events: ProviderEventSender) {
        let revision = events.content_revision();
        *self.inner.events.lock().unwrap() = Some(events);
        self.inner.content.lock().unwrap().revision = revision;
    }

    pub fn content_revision(&self) -> u64 {
        self.inner.events.lock().unwrap().as_ref().map_or_else(
            || self.inner.content.lock().unwrap().revision,
            ProviderEventSender::content_revision,
        )
    }

    pub async fn connect(&self, _task_id: &str) -> Result<(), OpenAIHttpAsrClientError> {
        let _lifecycle = self.inner.lifecycle.lock().await;
        self.disconnect_locked().await;
        let generation = self.inner.generation.fetch_add(1, Ordering::SeqCst) + 1;
        let revision = self.content_revision();
        {
            let mut content = self.inner.content.lock().unwrap();
            *content = ContentState {
                revision,
                ..Default::default()
            };
        }
        self.inner.failed.store(false, Ordering::SeqCst);
        *self.inner.failure_reason.lock().unwrap() = None;
        self.inner.closing.store(false, Ordering::SeqCst);
        self.inner.ready.store(true, Ordering::SeqCst);

        let tick_client = self.clone();
        let tick_handle = tokio::spawn(async move {
            let mut interval = tokio::time::interval(IDLE_TICK_INTERVAL);
            interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
            loop {
                interval.tick().await;
                if !tick_client.is_current(generation)
                    || !tick_client.inner.ready.load(Ordering::SeqCst)
                    || tick_client.inner.closing.load(Ordering::SeqCst)
                {
                    break;
                }
                tick_client.flush_idle(generation);
            }
        })
        .abort_handle();
        *self.inner.tick_task.lock().unwrap() = Some(tick_handle);

        self.emit(LiveTranslateServerEvent::SessionCreated, None, generation);
        Ok(())
    }

    /// Explicit connection test using a short synthetic silent WAV clip.
    pub async fn connect_for_probe(&self, _task_id: &str) -> Result<(), OpenAIHttpAsrClientError> {
        let _lifecycle = self.inner.lifecycle.lock().await;
        let wav = openai_http_asr::probe_silence_wav();
        let _ = self.post_wav(&wav, 0, PROBE_REQUEST_TIMEOUT).await?;
        Ok(())
    }

    pub async fn send_audio(&self, pcm: &[u8]) -> Result<(), OpenAIHttpAsrClientError> {
        if !self.inner.ready.load(Ordering::SeqCst) || self.inner.closing.load(Ordering::SeqCst) {
            return Err(if self.inner.failed.load(Ordering::SeqCst) {
                self.failure_reason()
            } else {
                OpenAIHttpAsrClientError::NotConnected
            });
        }
        let generation = self.inner.generation.load(Ordering::SeqCst);
        let segments = {
            let mut content = self.inner.content.lock().unwrap();
            content.last_pcm_at = Some(tokio::time::Instant::now());
            content
                .segmenter
                .push(pcm)
                .map_err(|_| OpenAIHttpAsrClientError::InvalidAudio)?
        };
        if !segments.is_empty() {
            self.enqueue_segments(segments, generation);
        }
        Ok(())
    }

    pub async fn ping(&self, _timeout: Duration) -> Result<(), OpenAIHttpAsrClientError> {
        if self.inner.failed.load(Ordering::SeqCst) {
            return Err(self.failure_reason());
        }
        if !self.inner.ready.load(Ordering::SeqCst) {
            return Err(OpenAIHttpAsrClientError::NotConnected);
        }
        Ok(())
    }

    pub async fn clear_content(&self) -> u64 {
        let revision = self.inner.events.lock().unwrap().as_ref().map_or_else(
            || self.content_revision().wrapping_add(1),
            ProviderEventSender::advance_content_revision,
        );
        let mut content = self.inner.content.lock().unwrap();
        content.revision = revision;
        content.segmenter.reset();
        content.last_pcm_at = None;
        content.queued.clear();
        content.completed.clear();
        content.next_publish = content.next_sequence;
        content.consecutive_transient_failures = 0;
        self.inner.progress.notify_waiters();
        revision
    }

    pub async fn finish(&self, timeout: Duration) {
        let _lifecycle = self.inner.lifecycle.lock().await;
        if !self.inner.ready.load(Ordering::SeqCst) {
            self.disconnect_locked().await;
            return;
        }
        let generation = self.inner.generation.load(Ordering::SeqCst);
        self.inner.closing.store(true, Ordering::SeqCst);
        let tail = self.inner.content.lock().unwrap().segmenter.finish();
        if let Some(pcm) = tail {
            self.enqueue_segments(vec![pcm], generation);
        }
        let drain = async {
            loop {
                let notified = self.inner.progress.notified();
                tokio::pin!(notified);
                notified.as_mut().enable();
                let done = {
                    let content = self.inner.content.lock().unwrap();
                    (content.queued.is_empty() && content.in_flight == 0)
                        || self.inner.failed.load(Ordering::SeqCst)
                };
                if done {
                    break;
                }
                notified.await;
            }
        };
        let _ = tokio::time::timeout(timeout, drain).await;
        self.emit(LiveTranslateServerEvent::SessionFinished, None, generation);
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
        if let Some(tick) = self.inner.tick_task.lock().unwrap().take() {
            tick.abort();
        }
        let revision = self.content_revision();
        {
            let mut content = self.inner.content.lock().unwrap();
            for (_, handle) in content.worker_handles.drain() {
                handle.abort();
            }
            *content = ContentState {
                revision,
                ..Default::default()
            };
        }
        self.inner.failed.store(false, Ordering::SeqCst);
        *self.inner.failure_reason.lock().unwrap() = None;
        self.inner.progress.notify_waiters();
    }

    fn flush_idle(&self, generation: u64) {
        let segment = {
            let mut content = self.inner.content.lock().unwrap();
            if content.segmenter.is_active()
                && content
                    .last_pcm_at
                    .is_some_and(|at| at.elapsed() >= IDLE_COMMIT_DELAY)
            {
                content.segmenter.finish()
            } else {
                None
            }
        };
        if let Some(pcm) = segment {
            self.enqueue_segments(vec![pcm], generation);
        }
    }

    fn enqueue_segments(&self, segments: Vec<Vec<u8>>, generation: u64) {
        let mut ready_to_publish = Vec::new();
        {
            let mut content = self.inner.content.lock().unwrap();
            if !self.is_current(generation) || self.inner.failed.load(Ordering::SeqCst) {
                return;
            }
            let revision = content.revision;
            for pcm in segments {
                let sequence = content.next_sequence;
                content.next_sequence = content.next_sequence.saturating_add(1);
                while content.queued.len() >= MAX_QUEUED_SEGMENTS {
                    if let Some(dropped) = content.queued.pop_front() {
                        content.completed.insert(
                            dropped.sequence,
                            CompletedSegment {
                                revision: dropped.revision,
                                text: None,
                            },
                        );
                    }
                }
                content.queued.push_back(PendingSegment {
                    sequence,
                    revision,
                    pcm,
                });
            }
            drain_publishable(&mut content, &mut ready_to_publish);
            self.dispatch_locked(&mut content, generation);
        }
        self.publish_outputs(ready_to_publish, generation);
    }

    fn dispatch_locked(&self, content: &mut ContentState, generation: u64) {
        while content.in_flight < MAX_CONCURRENT_REQUESTS {
            let Some(segment) = content.queued.pop_front() else {
                break;
            };
            content.in_flight += 1;
            let sequence = segment.sequence;
            let client = self.clone();
            let handle = tokio::spawn(async move {
                client.run_segment(segment, generation).await;
            })
            .abort_handle();
            content.worker_handles.insert(sequence, handle);
        }
    }

    async fn run_segment(&self, segment: PendingSegment, generation: u64) {
        let wav = openai_http_asr::encode_wav_pcm16_mono(&segment.pcm, PCM_SAMPLE_RATE);
        let mut result = self
            .post_wav(&wav, segment.sequence, self.request_timeout)
            .await;
        if let Err(ref error) = result {
            if error.is_transient()
                && self.is_current(generation)
                && !self.inner.closing.load(Ordering::SeqCst)
                && self.inner.content.lock().unwrap().revision == segment.revision
            {
                tokio::time::sleep(RETRY_DELAY).await;
                if self.is_current(generation)
                    && self.inner.content.lock().unwrap().revision == segment.revision
                {
                    result = self
                        .post_wav(&wav, segment.sequence, self.request_timeout)
                        .await;
                }
            }
        }

        let mut ready_to_publish = Vec::new();
        let mut terminal_error: Option<OpenAIHttpAsrClientError> = None;
        {
            let mut content = self.inner.content.lock().unwrap();
            content.worker_handles.remove(&segment.sequence);
            content.in_flight = content.in_flight.saturating_sub(1);

            if self.is_current(generation) && !self.inner.failed.load(Ordering::SeqCst) {
                if content.revision == segment.revision {
                    match result {
                        Ok(text) => {
                            content.consecutive_transient_failures = 0;
                            let trimmed = text.trim();
                            content.completed.insert(
                                segment.sequence,
                                CompletedSegment {
                                    revision: segment.revision,
                                    text: (!trimmed.is_empty()).then(|| trimmed.to_owned()),
                                },
                            );
                            drain_publishable(&mut content, &mut ready_to_publish);
                        }
                        Err(error) if error.is_transient() => {
                            content.consecutive_transient_failures += 1;
                            if content.consecutive_transient_failures
                                >= MAX_CONSECUTIVE_TRANSIENT_FAILURES
                            {
                                terminal_error = Some(error);
                            } else {
                                content.completed.insert(
                                    segment.sequence,
                                    CompletedSegment {
                                        revision: segment.revision,
                                        text: None,
                                    },
                                );
                                drain_publishable(&mut content, &mut ready_to_publish);
                            }
                        }
                        Err(error) => {
                            terminal_error = Some(error);
                        }
                    }
                }
                if terminal_error.is_none() {
                    self.dispatch_locked(&mut content, generation);
                }
            }
        }

        self.publish_outputs(ready_to_publish, generation);
        if let Some(error) = terminal_error {
            self.fail(error, generation);
        }
        self.inner.progress.notify_waiters();
    }

    fn transcription_body(
        &self,
        wav: &[u8],
        sequence: u64,
    ) -> Result<(String, Vec<u8>), OpenAIHttpAsrClientError> {
        let language = openai_http_asr::language_hint(self.source);
        if openai_http_asr::uses_openrouter_json_body(&self.endpoint) {
            let body = openai_http_asr::encode_openrouter_json_request(wav, &self.model, language)
                .map_err(|_| OpenAIHttpAsrClientError::InvalidAudio)?;
            return Ok(("application/json".to_owned(), body));
        }
        let boundary = format!("mimi-http-asr-{sequence}");
        let body = openai_http_asr::encode_multipart_request(&boundary, wav, &self.model, language);
        Ok((format!("multipart/form-data; boundary={boundary}"), body))
    }

    async fn post_wav(
        &self,
        wav: &[u8],
        sequence: u64,
        timeout: Duration,
    ) -> Result<String, OpenAIHttpAsrClientError> {
        let (content_type, body) = self.transcription_body(wav, sequence)?;
        tokio::time::timeout(timeout, async {
            let mut request = self
                .http
                .post(self.endpoint.clone())
                .header(reqwest::header::CONTENT_TYPE, content_type)
                .body(body);
            if !self.api_key.is_empty() {
                request = request.bearer_auth(&self.api_key);
            }
            let response = request.send().await.map_err(|error| {
                if error.is_timeout() {
                    OpenAIHttpAsrClientError::SetupTimeout
                } else {
                    OpenAIHttpAsrClientError::Unreachable
                }
            })?;
            let status = response.status().as_u16();
            if !(200..300).contains(&status) {
                let failure =
                    crate::clients::transport::openai_error::http_rejection(response).await;
                return Err(failure
                    .map(Into::into)
                    .unwrap_or_else(|| classify_http_status(status)));
            }
            if response
                .content_length()
                .is_some_and(|length| length > MAX_RESPONSE_BYTES as u64)
            {
                return Err(OpenAIHttpAsrClientError::InvalidProtocol);
            }
            let mut stream = response.bytes_stream();
            let mut bytes = Vec::new();
            while let Some(chunk) = stream.next().await {
                let chunk = chunk.map_err(|_| OpenAIHttpAsrClientError::Unreachable)?;
                if chunk.len() > MAX_RESPONSE_BYTES - bytes.len() {
                    return Err(OpenAIHttpAsrClientError::InvalidProtocol);
                }
                bytes.extend_from_slice(&chunk);
            }
            openai_http_asr::decode_response(&bytes).map_err(|_| {
                crate::core::protocols::openai_error::Rejection::from_body(&bytes)
                    .map(Into::into)
                    .unwrap_or(OpenAIHttpAsrClientError::InvalidProtocol)
            })
        })
        .await
        .map_err(|_| OpenAIHttpAsrClientError::SetupTimeout)?
    }

    fn publish_outputs(&self, outputs: Vec<(u64, u64, String)>, generation: u64) {
        if outputs.is_empty() {
            return;
        }
        let language =
            (self.source != SourceLanguage::Automatic).then(|| self.source.raw_value().to_owned());
        for (sequence, revision, text) in outputs {
            self.emit(
                LiveTranslateServerEvent::SourceUtteranceFinal {
                    utterance_id: sequence,
                    text,
                    language: language.clone(),
                },
                Some(revision),
                generation,
            );
        }
    }

    fn is_current(&self, generation: u64) -> bool {
        self.inner.generation.load(Ordering::SeqCst) == generation
    }

    fn emit(&self, event: LiveTranslateServerEvent, revision: Option<u64>, generation: u64) {
        if let Some(events) = self.inner.events.lock().unwrap().as_ref() {
            let _ = events.send_if(event, || {
                self.is_current(generation)
                    && revision.is_none_or(|revision| events.content_revision() == revision)
            });
        }
    }

    fn fail(&self, error: OpenAIHttpAsrClientError, generation: u64) {
        if !self.is_current(generation) || self.inner.failed.swap(true, Ordering::SeqCst) {
            return;
        }
        self.inner.ready.store(false, Ordering::SeqCst);
        *self.inner.failure_reason.lock().unwrap() = Some(error.clone());
        {
            let mut content = self.inner.content.lock().unwrap();
            content.queued.clear();
            content.completed.clear();
        }
        self.emit(
            LiveTranslateServerEvent::Error {
                code: error.to_string(),
                message: error.to_string(),
            },
            None,
            generation,
        );
        self.inner.progress.notify_waiters();
    }

    fn failure_reason(&self) -> OpenAIHttpAsrClientError {
        self.inner
            .failure_reason
            .lock()
            .unwrap()
            .clone()
            .unwrap_or(OpenAIHttpAsrClientError::SessionRejected)
    }
}

fn drain_publishable(content: &mut ContentState, outputs: &mut Vec<(u64, u64, String)>) {
    while let Some(item) = content.completed.remove(&content.next_publish) {
        let sequence = content.next_publish;
        content.next_publish = content.next_publish.saturating_add(1);
        if item.revision == content.revision {
            if let Some(text) = item.text {
                outputs.push((sequence, item.revision, text));
            }
        }
    }
}

fn classify_http_status(status: u16) -> OpenAIHttpAsrClientError {
    match status {
        408 | 504 => OpenAIHttpAsrClientError::SetupTimeout,
        500..=599 => OpenAIHttpAsrClientError::Unreachable,
        _ => OpenAIHttpAsrClientError::SessionRejected,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::clients::transport::provider_events::provider_event_channel;
    use crate::clients::transport::provider_network::ProviderNetwork;
    use crate::core::services::network_proxy::{ProxyConfig, ProxyMode};
    use std::sync::atomic::AtomicUsize;
    use tokio::io::{AsyncReadExt, AsyncWriteExt};

    fn voiced_pcm(frames: usize) -> Vec<u8> {
        3000_i16
            .to_le_bytes()
            .into_iter()
            .cycle()
            .take(frames * 640)
            .collect()
    }

    fn silent_pcm(frames: usize) -> Vec<u8> {
        vec![0u8; frames * 640]
    }

    async fn read_http_request(socket: &mut tokio::net::TcpStream) -> Vec<u8> {
        let mut bytes = Vec::new();
        loop {
            let mut buf = [0u8; 4096];
            let n = socket.read(&mut buf).await.unwrap();
            assert!(n > 0);
            bytes.extend_from_slice(&buf[..n]);
            if let Some(end) = bytes.windows(4).position(|w| w == b"\r\n\r\n") {
                let headers = String::from_utf8_lossy(&bytes[..end]);
                let content_len = headers
                    .lines()
                    .find_map(|line| {
                        line.to_ascii_lowercase()
                            .strip_prefix("content-length:")
                            .and_then(|v| v.trim().parse::<usize>().ok())
                    })
                    .unwrap_or(0);
                if bytes.len() >= end + 4 + content_len {
                    return bytes;
                }
            }
        }
    }

    async fn write_http_response(socket: &mut tokio::net::TcpStream, status: &str, body: &str) {
        let response = format!(
            "HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
            body.len()
        );
        socket.write_all(response.as_bytes()).await.unwrap();
    }

    #[test]
    fn openrouter_requests_are_json_and_other_gateways_stay_multipart() {
        let openrouter = OpenAIHttpAsrClient::new(
            "https://openrouter.ai/api/v1",
            "openai/whisper-1",
            "synthetic-key",
            SourceLanguage::English,
        )
        .unwrap();
        let wav = openai_http_asr::probe_silence_wav();
        let (content_type, body) = openrouter.transcription_body(&wav, 3).unwrap();
        assert_eq!(content_type, "application/json");
        let value: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(
            openrouter.network_endpoint().as_str(),
            "https://openrouter.ai/api/v1/audio/transcriptions"
        );
        assert_eq!(value["model"], "openai/whisper-1");
        assert_eq!(value["language"], "en");
        assert_eq!(value["input_audio"]["format"], "wav");
        assert!(!value["input_audio"]["data"]
            .as_str()
            .unwrap()
            .starts_with("data:"));
        assert!(value["input_audio"]["data"].as_str().unwrap().len() > 16);

        let groq = OpenAIHttpAsrClient::new(
            "https://api.groq.com/openai/v1",
            "whisper-large-v3-turbo",
            "synthetic-key",
            SourceLanguage::Automatic,
        )
        .unwrap();
        let (content_type, body) = groq.transcription_body(&wav, 4).unwrap();
        assert!(content_type.starts_with("multipart/form-data; boundary=mimi-http-asr-4"));
        let text = String::from_utf8_lossy(&body);
        assert!(text.contains("name=\"model\"\r\n\r\nwhisper-large-v3-turbo\r\n"));
        assert!(!text.contains("name=\"language\""));

        let cantonese = OpenAIHttpAsrClient::new(
            "https://openrouter.ai/api/v1",
            "openai/whisper-1",
            "synthetic-key",
            SourceLanguage::Cantonese,
        )
        .unwrap();
        let (_, body) = cantonese.transcription_body(&wav, 5).unwrap();
        let value: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert!(value.get("language").is_none());
        let groq_cantonese = OpenAIHttpAsrClient::new(
            "https://api.groq.com/openai/v1",
            "whisper-large-v3-turbo",
            "synthetic-key",
            SourceLanguage::Cantonese,
        )
        .unwrap();
        let (_, body) = groq_cantonese.transcription_body(&wav, 6).unwrap();
        assert!(String::from_utf8_lossy(&body).contains("name=\"language\"\r\n\r\nyue\r\n"));
    }

    fn direct_client(endpoint: &str, api_key: &str) -> OpenAIHttpAsrClient {
        let mut client = OpenAIHttpAsrClient::new(
            endpoint,
            "whisper-large-v3",
            api_key,
            SourceLanguage::English,
        )
        .unwrap();
        client
            .set_network(
                ProviderNetwork::resolve(&ProxyConfig {
                    mode: ProxyMode::Direct,
                    url: None,
                })
                .unwrap(),
            )
            .unwrap();
        client
    }

    #[tokio::test]
    async fn probe_accepts_empty_text_and_allows_blank_api_key_for_local_server() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let server = tokio::spawn(async move {
            let (mut socket, _) = listener.accept().await.unwrap();
            let raw = read_http_request(&mut socket).await;
            let text = String::from_utf8_lossy(&raw);
            assert!(text.starts_with("POST /v1/audio/transcriptions HTTP/1.1"));
            assert!(!text.to_ascii_lowercase().contains("\r\nauthorization:"));
            assert!(text.contains("name=\"model\"\r\n\r\nwhisper-large-v3\r\n"));
            assert!(text.contains("name=\"language\"\r\n\r\nen\r\n"));
            assert!(raw.windows(4).any(|w| w == b"RIFF"));
            write_http_response(&mut socket, "200 OK", r#"{"text":""}"#).await;
        });

        let client = direct_client(&format!("http://{addr}/v1"), "");
        client.connect_for_probe("probe-1").await.unwrap();
        server.await.unwrap();
    }

    #[tokio::test]
    async fn probe_classifies_auth_rate_limit_and_html_responses() {
        for (status, body, expected) in [
            (
                "401 Unauthorized",
                r#"{"error":{"message":"invalid key"}}"#,
                OpenAIHttpAsrClientError::AuthenticationFailed,
            ),
            (
                "402 Payment Required",
                "opaque",
                OpenAIHttpAsrClientError::QuotaExhausted,
            ),
            (
                "403 Forbidden",
                r#"{"error":{"message":"insufficient_quota"}}"#,
                OpenAIHttpAsrClientError::Access(
                    crate::core::protocols::openai_error::AccessFailure::Permission,
                ),
            ),
            (
                "200 OK",
                r#"{"error":{"code":"insufficient_quota"}}"#,
                OpenAIHttpAsrClientError::QuotaExhausted,
            ),
            (
                "504 Gateway Timeout",
                "opaque",
                OpenAIHttpAsrClientError::SetupTimeout,
            ),
            (
                "429 Too Many Requests",
                r#"{"error":{"type":"insufficient_quota","code":null,"message":"SYNTHETIC"}}"#,
                OpenAIHttpAsrClientError::QuotaExhausted,
            ),
            (
                "429 Too Many Requests",
                r#"{"error":{"message":"slow down"}}"#,
                OpenAIHttpAsrClientError::RateLimited,
            ),
            (
                "200 OK",
                "<html>gateway error</html>",
                OpenAIHttpAsrClientError::InvalidProtocol,
            ),
        ] {
            let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
            let addr = listener.local_addr().unwrap();
            let status = status.to_owned();
            let body = body.to_owned();
            let server = tokio::spawn(async move {
                let (mut socket, _) = listener.accept().await.unwrap();
                let _ = read_http_request(&mut socket).await;
                write_http_response(&mut socket, &status, &body).await;
            });
            let client = direct_client(&format!("http://{addr}/v1"), "sk-test");
            let err = client.connect_for_probe("probe").await.unwrap_err();
            assert_eq!(err, expected);
            server.await.unwrap();
        }
    }

    #[tokio::test]
    async fn rate_limit_is_reported_on_the_first_segment_without_a_fast_retry() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let client = direct_client(&format!("http://{addr}/v1"), "");
        let (tx, mut rx) = provider_event_channel();
        client.set_event_sender(tx).await;
        client.connect("rate-limit").await.unwrap();
        assert_eq!(
            rx.recv().await.unwrap(),
            LiveTranslateServerEvent::SessionCreated
        );
        client.send_audio(&voiced_pcm(16)).await.unwrap();
        client.send_audio(&silent_pcm(30)).await.unwrap();
        let (mut socket, _) = tokio::time::timeout(Duration::from_secs(3), listener.accept())
            .await
            .unwrap()
            .unwrap();
        let _ = read_http_request(&mut socket).await;
        write_http_response(&mut socket, "429 Too Many Requests", "opaque").await;
        let event = tokio::time::timeout(Duration::from_secs(3), rx.recv())
            .await
            .unwrap();
        assert!(
            matches!(event, Some(LiveTranslateServerEvent::Error{code,message}) if code == "custom_speech_rate_limited" && message == code)
        );
        client.disconnect().await;
    }

    #[tokio::test]
    async fn concurrent_segments_publish_in_strict_capture_order_and_finish_drains() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let counter = Arc::new(AtomicUsize::new(0));
        let counter_server = counter.clone();
        let server = tokio::spawn(async move {
            let mut tasks = Vec::new();
            for _ in 0..2 {
                let (mut socket, _) = listener.accept().await.unwrap();
                let idx = counter_server.fetch_add(1, Ordering::SeqCst);
                tasks.push(tokio::spawn(async move {
                    let raw = read_http_request(&mut socket).await;
                    let text = String::from_utf8_lossy(&raw);
                    assert!(text
                        .to_ascii_lowercase()
                        .contains("authorization: bearer sk-test"));
                    if idx == 0 {
                        // Delay first response so second finishes first; client must still order 1 before 2.
                        tokio::time::sleep(Duration::from_millis(80)).await;
                        write_http_response(&mut socket, "200 OK", r#"{"text":"First sentence."}"#)
                            .await;
                    } else {
                        write_http_response(
                            &mut socket,
                            "200 OK",
                            r#"{"text":"Second sentence."}"#,
                        )
                        .await;
                    }
                }));
            }
            for task in tasks {
                task.await.unwrap();
            }
        });

        let client = direct_client(&format!("http://{addr}/v1"), "sk-test");
        let (tx, mut rx) = provider_event_channel();
        client.set_event_sender(tx).await;
        client.connect("session-1").await.unwrap();
        assert_eq!(
            rx.recv().await.unwrap(),
            LiveTranslateServerEvent::SessionCreated
        );

        // Two utterances separated by trailing silence.
        client.send_audio(&voiced_pcm(16)).await.unwrap();
        client.send_audio(&silent_pcm(30)).await.unwrap();
        client.send_audio(&voiced_pcm(16)).await.unwrap();
        client.finish(Duration::from_secs(3)).await;
        server.await.unwrap();

        let mut finals = Vec::new();
        let mut saw_finished = false;
        while let Ok(item) = rx.try_recv() {
            match item {
                LiveTranslateServerEvent::SourceUtteranceFinal {
                    utterance_id, text, ..
                } => finals.push((utterance_id, text)),
                LiveTranslateServerEvent::SessionFinished => saw_finished = true,
                _ => {}
            }
        }
        assert_eq!(
            finals,
            vec![
                (1, "First sentence.".to_owned()),
                (2, "Second sentence.".to_owned()),
            ]
        );
        assert!(saw_finished);
    }

    #[tokio::test]
    async fn clear_content_drops_in_flight_segments_from_previous_revision() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let server = tokio::spawn(async move {
            let (mut socket, _) = listener.accept().await.unwrap();
            let _ = read_http_request(&mut socket).await;
            tokio::time::sleep(Duration::from_millis(80)).await;
            write_http_response(&mut socket, "200 OK", r#"{"text":"Stale utterance"}"#).await;
        });

        let client = direct_client(&format!("http://{addr}/v1"), "sk-test");
        let (tx, mut rx) = provider_event_channel();
        client.set_event_sender(tx).await;
        client.connect("session-2").await.unwrap();
        let _ = rx.recv().await.unwrap();

        client.send_audio(&voiced_pcm(16)).await.unwrap();
        client.send_audio(&silent_pcm(30)).await.unwrap();
        let _ = client.clear_content().await;
        server.await.unwrap();
        client.finish(Duration::from_secs(2)).await;

        while let Ok(item) = rx.try_recv() {
            assert!(
                !matches!(item, LiveTranslateServerEvent::SourceUtteranceFinal { .. }),
                "stale utterance should not publish after clear_content"
            );
        }
    }
}
