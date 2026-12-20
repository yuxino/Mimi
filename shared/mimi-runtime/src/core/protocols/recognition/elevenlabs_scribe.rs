//! OpenRouter ElevenLabs Scribe v3 Live recognition contract.
//!
//! The gateway speaks the native Scribe event schema (`message_type`), not
//! OpenAI Realtime. Partials are complete snapshots of the current utterance
//! and may rewrite earlier text. Committed events have no sentence ID, so
//! Mimi numbers utterances locally.

use crate::core::models::{subtitle_text_within_limit, SourceLanguage};
use base64::Engine;
use serde_json::{json, Value};
use thiserror::Error;

pub const MODEL: &str = "elevenlabs/scribe-v3-live";
pub const NATIVE_MODEL_ID: &str = "scribe_v3_live";
pub const PCM_SAMPLE_RATE: u32 = 16_000;
pub const AUDIO_FORMAT: &str = "pcm_16000";
pub const FRAME_DURATION_MS: u64 = 200;
pub const FRAME_SAMPLES: usize = 3_200;
pub const FRAME_BYTES: usize = 6_400;
pub const MAX_MESSAGE_BYTES: usize = 256 * 1024;
pub const MAX_PCM_CHUNK_BYTES: usize = 128 * 1024;
/// Sentence pauses in continuous speech are often shorter than the provider
/// default of 1.5s. 0.5s stays inside the documented 0.192–3.0s range and
/// still exceeds typical intra-word gaps.
pub const VAD_SILENCE_THRESHOLD_MS: u64 = 500;
pub const VAD_SILENCE_THRESHOLD_SECS: &str = "0.5";
/// If server VAD never fires, commit after this much audio once a local pause
/// matching the VAD window is observed.
pub const SAFETY_COMMIT_AFTER_MS: u64 = 8_000;
/// Last-resort commit so continuous speech cannot pile into the provider's
/// ~36s automatic split.
pub const FORCE_COMMIT_AFTER_MS: u64 = 12_000;
/// Long accumulated drafts can take longer than a short utterance to commit.
pub const FINISH_TIMEOUT_MS: u64 = 5_000;
/// Outer stop bound: Scribe drain plus independent final translation.
pub const PROVIDER_FINISH_TIMEOUT_MS: u64 = 11_000;
pub const SESSION_BUDGET_MS: u64 = 30 * 60 * 1_000;
pub const ROTATION_PREPARE_MS: u64 = 29 * 60 * 1_000;
pub const ROTATION_FORCE_PREPARE_MS: u64 = 29 * 60 * 1_000 + 15_000;
pub const ROTATION_RELEASE_MS: u64 = 29 * 60 * 1_000 + 45_000;
pub const ROTATION_OVERLAP_LIMIT_MS: u64 = 20_000;
pub const ROTATION_BOUNDARY_WAIT_MS: u64 = 5_000;
pub const READY_TIMEOUT_MS: u64 = 5_000;
pub const CONNECT_TIMEOUT_MS: u64 = 10_000;

/// Conservative ISO-639-1 mapping for Scribe. Region tags are never sent.
pub const LANGUAGE_CODES: &[&str] = &[
    "zh", "en", "ja", "ko", "vi", "th", "id", "ms", "hi", "ar", "fr", "de", "es", "pt", "ru", "it",
    "nl", "sv", "da", "fi", "no", "el", "pl", "cs", "hu", "ro", "bg", "hr", "sk", "af", "ca", "he",
    "tr", "uk", "fa", "bn", "ta", "te", "ml", "mr", "gu", "kn", "pa", "ur", "sw", "tl",
];

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum ProtocolError {
    #[error("openrouter_scribe_protocol_invalid")]
    Invalid,
    #[error("openrouter_scribe_language_unsupported")]
    UnsupportedLanguage,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HandshakeStatus {
    Unauthorized,
    PaymentRequired,
    Forbidden,
    RateLimited,
    BadRequest,
    NotFound,
    ServerError,
    Other(u16),
}

impl HandshakeStatus {
    pub fn from_http(status: u16) -> Self {
        match status {
            401 => Self::Unauthorized,
            402 => Self::PaymentRequired,
            403 => Self::Forbidden,
            429 => Self::RateLimited,
            400 => Self::BadRequest,
            404 => Self::NotFound,
            500..=599 => Self::ServerError,
            other => Self::Other(other),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ServerEvent {
    SessionStarted,
    Partial { text: String },
    Committed { text: String },
    TimestampSupplement,
    Ignored,
    Error(ScribeErrorKind),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ScribeErrorKind {
    Auth,
    Quota,
    Forbidden,
    RateLimited,
    InvalidRequest,
    CommitThrottled,
    QueueOverflow,
    ResourceExhausted,
    SessionTimeLimit,
    IdleTimeout,
    Transcriber,
    Unknown,
}

pub fn language_code(source: SourceLanguage) -> Result<Option<&'static str>, ProtocolError> {
    match source {
        SourceLanguage::Automatic => Ok(None),
        SourceLanguage::Chinese | SourceLanguage::TraditionalChinese => Ok(Some("zh")),
        SourceLanguage::English
        | SourceLanguage::BritishEnglish
        | SourceLanguage::AmericanEnglish => Ok(Some("en")),
        SourceLanguage::Filipino => Ok(Some("tl")),
        SourceLanguage::Norwegian => Ok(Some("no")),
        other => {
            let code = other.raw_value();
            LANGUAGE_CODES
                .contains(&code)
                .then_some(Some(code))
                .ok_or(ProtocolError::UnsupportedLanguage)
        }
    }
}

pub fn supports_language(source: SourceLanguage) -> bool {
    language_code(source).is_ok()
}

/// Production URL. Query values are encoded once by the URL builder.
pub fn endpoint(source: SourceLanguage) -> Result<url::Url, ProtocolError> {
    let mut endpoint = url::Url::parse("wss://openrouter.ai/api/alpha/realtime")
        .map_err(|_| ProtocolError::Invalid)?;
    {
        let mut query = endpoint.query_pairs_mut();
        query.append_pair("model", MODEL);
        query.append_pair("audio_format", AUDIO_FORMAT);
        query.append_pair("commit_strategy", "vad");
        query.append_pair("vad_silence_threshold_secs", VAD_SILENCE_THRESHOLD_SECS);
        if let Some(code) = language_code(source)? {
            query.append_pair("language_code", code);
        }
    }
    Ok(endpoint)
}

pub fn encode_audio_chunk(pcm: &[u8], commit: bool) -> Result<String, ProtocolError> {
    if pcm.is_empty() || !pcm.len().is_multiple_of(2) || pcm.len() > MAX_PCM_CHUNK_BYTES {
        return Err(ProtocolError::Invalid);
    }
    Ok(json!({
        "message_type": "input_audio_chunk",
        "audio_base_64": base64::engine::general_purpose::STANDARD.encode(pcm),
        "sample_rate": PCM_SAMPLE_RATE,
        "commit": commit,
    })
    .to_string())
}

pub fn decode(message: &str) -> Result<ServerEvent, ProtocolError> {
    if message.len() > MAX_MESSAGE_BYTES {
        return Err(ProtocolError::Invalid);
    }
    let value: Value = serde_json::from_str(message).map_err(|_| ProtocolError::Invalid)?;
    let message_type = value
        .get("message_type")
        .and_then(Value::as_str)
        .ok_or(ProtocolError::Invalid)?;
    match message_type {
        "session_started" => {
            validate_session_started(&value)?;
            Ok(ServerEvent::SessionStarted)
        }
        "partial_transcript" => Ok(ServerEvent::Partial {
            text: required_text(&value)?,
        }),
        "committed_transcript" => Ok(ServerEvent::Committed {
            text: required_text(&value)?,
        }),
        "committed_transcript_with_timestamps" => Ok(ServerEvent::TimestampSupplement),
        "turn_probability" | "eager_end_of_turn" | "turn_resumed" => Ok(ServerEvent::Ignored),
        "error" => Ok(ServerEvent::Error(classify_error(&value))),
        // Native Scribe errors use the discriminator itself. Gateway failures
        // may instead have message_type=error and a separate code.
        other => match error_kind(other) {
            ScribeErrorKind::Unknown => Ok(ServerEvent::Ignored),
            kind => Ok(ServerEvent::Error(kind)),
        },
    }
}

pub fn classify_error(value: &Value) -> ScribeErrorKind {
    let nested = &value["error"];
    [
        &value["code"],
        &value["error_type"],
        &nested["code"],
        nested,
    ]
    .into_iter()
    .filter_map(Value::as_str)
    .map(error_kind)
    .find(|kind| *kind != ScribeErrorKind::Unknown)
    .unwrap_or(ScribeErrorKind::Unknown)
}

fn error_kind(code: &str) -> ScribeErrorKind {
    match code {
        "auth_error" | "invalid_api_key" | "unauthorized" => ScribeErrorKind::Auth,
        "quota_exceeded" | "budget_exhausted" => ScribeErrorKind::Quota,
        "unaccepted_terms" | "access_revoked" => ScribeErrorKind::Forbidden,
        "rate_limited" => ScribeErrorKind::RateLimited,
        "input_error" | "invalid_request" | "chunk_size_exceeded" | "client_frame_rejected" => {
            ScribeErrorKind::InvalidRequest
        }
        "commit_throttled" => ScribeErrorKind::CommitThrottled,
        "queue_overflow" => ScribeErrorKind::QueueOverflow,
        "resource_exhausted" => ScribeErrorKind::ResourceExhausted,
        "session_time_limit_exceeded" | "max_session_duration" | "reservation_expired" => {
            ScribeErrorKind::SessionTimeLimit
        }
        "insufficient_audio_activity" | "idle_timeout" => ScribeErrorKind::IdleTimeout,
        "transcriber_error"
        | "relay_error"
        | "server_restart"
        | "authorization_unavailable"
        | "provider_unavailable" => ScribeErrorKind::Transcriber,
        _ => ScribeErrorKind::Unknown,
    }
}

pub fn classify_close(code: u16, reason: &str) -> Option<ScribeErrorKind> {
    match (code, reason) {
        (1008, "budget_exhausted") => Some(ScribeErrorKind::Quota),
        (1008, "access_revoked") => Some(ScribeErrorKind::Forbidden),
        (1008, "client_frame_rejected") => Some(ScribeErrorKind::InvalidRequest),
        (1008, "rate_limited") => Some(ScribeErrorKind::RateLimited),
        (1008, "reservation_expired") | (1000, "max_session_duration") => {
            Some(ScribeErrorKind::SessionTimeLimit)
        }
        (1000, "idle_timeout") => Some(ScribeErrorKind::IdleTimeout),
        (1008, _) => Some(ScribeErrorKind::Unknown),
        (1011 | 1012, _) => Some(ScribeErrorKind::Transcriber),
        _ => None,
    }
}

fn validate_session_started(value: &Value) -> Result<(), ProtocolError> {
    let config = value
        .get("config")
        .and_then(Value::as_object)
        .ok_or(ProtocolError::Invalid)?;
    if config
        .get("model_id")
        .is_some_and(|id| !matches!(id.as_str(), Some(NATIVE_MODEL_ID | MODEL)))
        || config
            .get("audio_format")
            .is_some_and(|value| value.as_str() != Some(AUDIO_FORMAT))
        || config
            .get("sample_rate")
            .is_some_and(|rate| rate.as_f64() != Some(f64::from(PCM_SAMPLE_RATE)))
        || !(config.contains_key("sample_rate") || config.contains_key("audio_format"))
    {
        return Err(ProtocolError::Invalid);
    }
    Ok(())
}

fn required_text(value: &Value) -> Result<String, ProtocolError> {
    let text = value
        .get("text")
        .and_then(Value::as_str)
        .ok_or(ProtocolError::Invalid)?;
    if !subtitle_text_within_limit(text) {
        return Err(ProtocolError::Invalid);
    }
    Ok(text.to_owned())
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TranscriptOutput {
    pub sequence: u64,
    pub text: String,
    pub is_final: bool,
}

/// Local utterance numbering. Adjacent identical sentences remain distinct.
#[derive(Default)]
pub struct TranscriptAssembler {
    sequence: u64,
    draft: Option<String>,
}

impl TranscriptAssembler {
    pub fn reset(&mut self) {
        self.draft = None;
    }

    pub fn has_draft(&self) -> bool {
        self.draft
            .as_ref()
            .is_some_and(|text| !text.trim().is_empty())
    }

    pub fn draft_text(&self) -> Option<&str> {
        self.draft.as_deref().filter(|text| !text.trim().is_empty())
    }

    pub fn apply(&mut self, event: ServerEvent) -> Result<Option<TranscriptOutput>, ProtocolError> {
        match event {
            ServerEvent::Partial { text } => self.apply_partial(&text),
            ServerEvent::Committed { text } => self.apply_final(&text),
            ServerEvent::TimestampSupplement
            | ServerEvent::Ignored
            | ServerEvent::SessionStarted
            | ServerEvent::Error(_) => Ok(None),
        }
    }

    fn apply_partial(&mut self, text: &str) -> Result<Option<TranscriptOutput>, ProtocolError> {
        let text = text.trim();
        if text.is_empty() {
            return Ok(None);
        }
        if self.draft.as_deref() == Some(text) {
            return Ok(None);
        }
        if self.draft.is_none() {
            self.sequence = self.sequence.checked_add(1).ok_or(ProtocolError::Invalid)?;
            if self.sequence == 0 {
                self.sequence = 1;
            }
        }
        self.draft = Some(text.to_owned());
        Ok(Some(TranscriptOutput {
            sequence: self.sequence,
            text: text.to_owned(),
            is_final: false,
        }))
    }

    fn apply_final(&mut self, text: &str) -> Result<Option<TranscriptOutput>, ProtocolError> {
        let text = text.trim();
        // A silence-only acknowledgement has no sentence to retire. Keep
        // empty finals only when they withdraw an outstanding preview.
        if text.is_empty() && self.draft.is_none() {
            return Ok(None);
        }
        if self.draft.is_none() {
            self.sequence = self.sequence.checked_add(1).ok_or(ProtocolError::Invalid)?;
            if self.sequence == 0 {
                self.sequence = 1;
            }
        }
        let sequence = self.sequence;
        self.draft = None;
        Ok(Some(TranscriptOutput {
            sequence,
            text: text.to_owned(),
            is_final: true,
        }))
    }
}

/// Ordered PCM framing: merge short chunks, split long ones, never drop silence.
#[derive(Default)]
pub struct PcmFramer {
    pending: Vec<u8>,
}

impl PcmFramer {
    pub fn pending_len(&self) -> usize {
        self.pending.len()
    }

    pub fn push(&mut self, pcm: &[u8]) -> Result<Vec<Vec<u8>>, ProtocolError> {
        if pcm.is_empty() {
            return Ok(Vec::new());
        }
        if !pcm.len().is_multiple_of(2) || pcm.len() > MAX_PCM_CHUNK_BYTES {
            return Err(ProtocolError::Invalid);
        }
        if self.pending.len().saturating_add(pcm.len()) > MAX_PCM_CHUNK_BYTES + FRAME_BYTES {
            return Err(ProtocolError::Invalid);
        }
        self.pending.extend_from_slice(pcm);
        let mut frames = Vec::new();
        while self.pending.len() >= FRAME_BYTES {
            frames.push(self.pending.drain(..FRAME_BYTES).collect());
        }
        Ok(frames)
    }

    /// Drain remainder, padding with silence so the last VAD window can close.
    pub fn finish_with_silence_pad(&mut self) -> Option<(Vec<u8>, bool)> {
        if self.pending.is_empty() {
            return None;
        }
        let padded = self.pending.len() < FRAME_BYTES;
        if padded {
            self.pending.resize(FRAME_BYTES, 0);
        }
        Some((std::mem::take(&mut self.pending), padded))
    }

    pub fn clear(&mut self) {
        self.pending.clear();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn endpoint_encodes_model_once_and_omits_auto_language() {
        let url = endpoint(SourceLanguage::Automatic).unwrap();
        assert_eq!(url.scheme(), "wss");
        assert_eq!(url.host_str(), Some("openrouter.ai"));
        assert_eq!(url.path(), "/api/alpha/realtime");
        let query: Vec<_> = url.query_pairs().collect();
        assert!(query
            .iter()
            .any(|(k, v)| k == "model" && v == "elevenlabs/scribe-v3-live"));
        assert_eq!(
            query.iter().filter(|(k, _)| k == "model").count(),
            1,
            "model must be encoded once"
        );
        assert!(query
            .iter()
            .any(|(k, v)| k == "audio_format" && v == "pcm_16000"));
        assert!(query
            .iter()
            .any(|(k, v)| k == "commit_strategy" && v == "vad"));
        assert!(query.iter().any(|(k, v)| {
            k == "vad_silence_threshold_secs" && v == VAD_SILENCE_THRESHOLD_SECS
        }));
        const {
            assert!(VAD_SILENCE_THRESHOLD_MS < 1_500);
        }
        assert_eq!(VAD_SILENCE_THRESHOLD_SECS, "0.5");
        assert!(!query.iter().any(|(k, _)| k == "language_code"));
        assert!(!url.as_str().contains("elevenlabs/scribe"));
        assert!(url.as_str().contains("elevenlabs%2Fscribe-v3-live"));
    }

    #[test]
    fn language_mapping_covers_required_codes_and_rejects_region_passthrough() {
        assert_eq!(language_code(SourceLanguage::Chinese).unwrap(), Some("zh"));
        assert_eq!(language_code(SourceLanguage::English).unwrap(), Some("en"));
        assert_eq!(language_code(SourceLanguage::Japanese).unwrap(), Some("ja"));
        assert_eq!(language_code(SourceLanguage::Korean).unwrap(), Some("ko"));
        assert_eq!(
            language_code(SourceLanguage::TraditionalChinese).unwrap(),
            Some("zh")
        );
        assert_eq!(
            language_code(SourceLanguage::AmericanEnglish).unwrap(),
            Some("en")
        );
        let ja = endpoint(SourceLanguage::Japanese).unwrap();
        assert!(ja
            .query_pairs()
            .any(|(k, v)| k == "language_code" && v == "ja"));
        assert!(language_code(SourceLanguage::Shanghainese).is_err());
        assert!(endpoint(SourceLanguage::ChineseEnglishMixed).is_err());
        for source in [
            SourceLanguage::Chinese,
            SourceLanguage::English,
            SourceLanguage::Japanese,
            SourceLanguage::Korean,
        ] {
            assert!(supports_language(source));
        }
    }

    #[test]
    fn session_started_accepts_vad_commit_strategy_without_commit_strategy_echo() {
        let event = decode(
            &json!({
                "message_type": "session_started",
                "session_id": "synthetic",
                "config": {
                    "model_id": "scribe_v3_live",
                    "audio_format": "pcm_16000",
                    "sample_rate": 16000,
                    "language_code": null,
                    "vad_silence_threshold_secs": 0.5,
                    "vad_commit_strategy": true,
                    "extra_future_field": "ignored"
                }
            })
            .to_string(),
        )
        .unwrap();
        assert_eq!(event, ServerEvent::SessionStarted);
    }

    #[test]
    fn native_and_wrapped_scribe_errors_have_the_same_finite_labels() {
        for (code, kind) in [
            ("auth_error", ScribeErrorKind::Auth),
            ("quota_exceeded", ScribeErrorKind::Quota),
            ("rate_limited", ScribeErrorKind::RateLimited),
            (
                "session_time_limit_exceeded",
                ScribeErrorKind::SessionTimeLimit,
            ),
            ("commit_throttled", ScribeErrorKind::CommitThrottled),
            ("unaccepted_terms", ScribeErrorKind::Forbidden),
            ("transcriber_error", ScribeErrorKind::Transcriber),
            ("invalid_request", ScribeErrorKind::InvalidRequest),
        ] {
            for frame in [
                json!({"message_type":code,"error":"private"}),
                json!({"message_type":"error","error":{"code":code,"message":"private"}}),
                json!({"message_type":"error","error":"private","error_type":code}),
            ] {
                assert_eq!(
                    decode(&frame.to_string()).unwrap(),
                    ServerEvent::Error(kind)
                );
            }
        }
        for config in [
            json!({"sample_rate":16000.5,"audio_format":"pcm_16000"}),
            json!({"sample_rate":16000,"model_id":false}),
            json!({"sample_rate":16000,"audio_format":null}),
        ] {
            assert!(
                decode(&json!({"message_type":"session_started","config":config}).to_string())
                    .is_err()
            );
        }
    }

    #[test]
    fn session_started_rejects_conflicting_model_or_rate() {
        assert!(decode(
            &json!({
                "message_type": "session_started",
                "config": {"model_id": "other", "audio_format": "pcm_16000", "sample_rate": 16000}
            })
            .to_string()
        )
        .is_err());
        assert!(decode(
            &json!({
                "message_type": "session_started",
                "config": {"model_id": "scribe_v3_live", "audio_format": "pcm_24000", "sample_rate": 24000}
            })
            .to_string()
        )
        .is_err());
        assert!(decode(r#"{"message_type":"session_started"}"#).is_err());
    }

    #[test]
    fn assembler_replaces_non_prefix_partials_and_keeps_adjacent_identical_finals() {
        let mut assembler = TranscriptAssembler::default();
        let first = assembler
            .apply(ServerEvent::Partial { text: "A".into() })
            .unwrap()
            .unwrap();
        assert_eq!(first.sequence, 1);
        let rewritten = assembler
            .apply(ServerEvent::Partial { text: "AC".into() })
            .unwrap()
            .unwrap();
        assert_eq!(rewritten.sequence, 1);
        assert_eq!(rewritten.text, "AC");
        assert!(assembler
            .apply(ServerEvent::Partial { text: "AC".into() })
            .unwrap()
            .is_none());
        assert!(assembler
            .apply(ServerEvent::Partial { text: "".into() })
            .unwrap()
            .is_none());
        assert_eq!(assembler.draft.as_deref(), Some("AC"));
        let finished = assembler
            .apply(ServerEvent::Committed { text: "AC".into() })
            .unwrap()
            .unwrap();
        assert!(finished.is_final);
        assert_eq!(finished.sequence, 1);
        assert!(assembler
            .apply(ServerEvent::TimestampSupplement)
            .unwrap()
            .is_none());
        let second = assembler
            .apply(ServerEvent::Committed { text: "AC".into() })
            .unwrap()
            .unwrap();
        assert_eq!(second.sequence, 2);
        assert_eq!(second.text, "AC");
    }

    #[test]
    fn empty_final_is_emitted_for_existing_retract_logic() {
        let mut assembler = TranscriptAssembler::default();
        assembler
            .apply(ServerEvent::Partial {
                text: "hello".into(),
            })
            .unwrap();
        let empty = assembler
            .apply(ServerEvent::Committed { text: "".into() })
            .unwrap()
            .unwrap();
        assert!(empty.is_final);
        assert!(empty.text.is_empty());
        assert_eq!(empty.sequence, 1);
        assert!(assembler
            .apply(ServerEvent::Committed { text: " ".into() })
            .unwrap()
            .is_none());
        let next = assembler
            .apply(ServerEvent::Committed {
                text: "again".into(),
            })
            .unwrap()
            .unwrap();
        assert_eq!(next.sequence, 2);
    }

    #[test]
    fn probability_events_never_finalize() {
        let mut assembler = TranscriptAssembler::default();
        assembler
            .apply(
                decode(
                    r#"{"message_type":"partial_transcript","text":"AB","turn_probability":0.1}"#,
                )
                .unwrap(),
            )
            .unwrap();
        assert!(assembler
            .apply(
                decode(r#"{"message_type":"turn_probability","turn_probability":0.99}"#).unwrap()
            )
            .unwrap()
            .is_none());
        assert!(assembler.has_draft());
    }

    #[test]
    fn audio_chunk_is_json_text_with_standard_base64() {
        let pcm = vec![0_u8, 1, 2, 3];
        let encoded = encode_audio_chunk(&pcm, false).unwrap();
        let value: Value = serde_json::from_str(&encoded).unwrap();
        assert_eq!(value["message_type"], "input_audio_chunk");
        assert_eq!(value["sample_rate"], 16000);
        assert_eq!(value["commit"], false);
        let decoded = base64::engine::general_purpose::STANDARD
            .decode(value["audio_base_64"].as_str().unwrap())
            .unwrap();
        assert_eq!(decoded, pcm);
        assert!(encode_audio_chunk(&[1], false).is_err());
    }

    #[test]
    fn framer_merges_and_splits_even_pcm_without_dropping_silence() {
        let mut framer = PcmFramer::default();
        let silence = vec![0_u8; 100];
        assert!(framer.push(&silence).unwrap().is_empty());
        let rest = vec![7_u8; FRAME_BYTES - 100 + 20];
        let frames = framer.push(&rest).unwrap();
        assert_eq!(frames.len(), 1);
        assert_eq!(frames[0].len(), FRAME_BYTES);
        assert_eq!(&frames[0][..100], silence.as_slice());
        assert_eq!(framer.pending_len(), 20);
        let (tail, padded) = framer.finish_with_silence_pad().unwrap();
        assert!(padded);
        assert_eq!(tail.len(), FRAME_BYTES);
        assert!(framer.push(&[1]).is_err());
        assert!(framer.push(&[]).unwrap().is_empty());
    }

    #[test]
    fn known_error_codes_are_classified_without_using_free_text() {
        assert_eq!(
            classify_error(&json!({"message_type":"error","code":"auth_error","message":"secret"})),
            ScribeErrorKind::Auth
        );
        assert_eq!(
            classify_error(&json!({"message_type":"error","code":"quota_exceeded"})),
            ScribeErrorKind::Quota
        );
        assert_eq!(
            classify_error(&json!({"message_type":"error","code":"unaccepted_terms"})),
            ScribeErrorKind::Forbidden
        );
        assert_eq!(
            classify_error(&json!({"message_type":"error","code":"rate_limited"})),
            ScribeErrorKind::RateLimited
        );
        assert_eq!(
            classify_close(1008, "budget_exhausted"),
            Some(ScribeErrorKind::Quota)
        );
        assert_eq!(
            classify_close(1008, "access_revoked"),
            Some(ScribeErrorKind::Forbidden)
        );
        assert_eq!(
            HandshakeStatus::from_http(402),
            HandshakeStatus::PaymentRequired
        );
        assert_eq!(HandshakeStatus::from_http(403), HandshakeStatus::Forbidden);
        assert_eq!(
            HandshakeStatus::from_http(429),
            HandshakeStatus::RateLimited
        );
    }

    #[test]
    fn catalog_fixture_matches_confirmed_scribe_fields() {
        let catalog = json!({"data":[{"id":"elevenlabs/scribe-v3-live","endpoints":[{"provider_slug":"elevenlabs","protocol":"elevenlabs_scribe","event_schema":"elevenlabs_scribe"}]}]});
        let hit = catalog["data"]
            .as_array()
            .unwrap()
            .iter()
            .find(|item| item["id"] == MODEL)
            .unwrap();
        assert_eq!(hit["endpoints"][0]["protocol"], "elevenlabs_scribe");
        assert_eq!(hit["endpoints"][0]["event_schema"], "elevenlabs_scribe");
    }
}
