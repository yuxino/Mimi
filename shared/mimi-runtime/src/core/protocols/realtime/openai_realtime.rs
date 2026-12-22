//! OpenAI Realtime Translation wire protocol.

use crate::core::models::TargetLanguage;
use crate::core::services::glossary::ActiveTranslationGlossary;
use base64::Engine;
use serde_json::{json, Map, Value};
use thiserror::Error;

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum OpenAIRealtimeProtocolError {
    #[error("OpenAI Realtime Translation requires a translated output language.")]
    InvalidTargetLanguage,
    #[error(
        "OpenAI Realtime Translation expected {expected_bytes} audio bytes, got {actual_bytes}."
    )]
    InvalidAudioFrame {
        expected_bytes: usize,
        actual_bytes: usize,
    },
    #[error("OpenAI Realtime Translation returned an invalid response.")]
    InvalidJSON,
    #[error("OpenAI Realtime Translation returned an event without a type.")]
    MissingEventType,
    #[error("OpenAI Realtime Translation returned an event without {0}.")]
    MissingEventField(&'static str),
    #[error("The OpenAI Realtime Translation endpoint could not be created.")]
    InvalidEndpoint,
}

/// Dedicated realtime translation outputs; do not borrow ordinary transcription languages.
pub const TRANSLATION_LANGUAGE_CODES: &[&str] = &[
    "zh", "en", "ja", "ko", "ru", "es", "fr", "pt", "de", "it", "vi", "id", "hi",
];

pub struct OpenAIRealtimeEndpoint;

impl OpenAIRealtimeEndpoint {
    pub const MODEL: &'static str = "gpt-realtime-translate";
    pub const SOURCE_TRANSCRIPTION_MODEL: &'static str = "gpt-realtime-whisper";
    pub const SAMPLE_RATE_HZ: u32 = 24_000;
    pub const CHANNEL_COUNT: u16 = 1;
    pub const BITS_PER_SAMPLE: u16 = 16;
    pub const FRAME_DURATION_MS: u32 = 200;
    pub const AUDIO_FRAME_BYTE_COUNT: usize = Self::SAMPLE_RATE_HZ as usize
        * Self::CHANNEL_COUNT as usize
        * (Self::BITS_PER_SAMPLE as usize / 8)
        * Self::FRAME_DURATION_MS as usize
        / 1_000;

    pub fn url() -> Result<url::Url, OpenAIRealtimeProtocolError> {
        Self::url_for_model(Self::MODEL)
    }

    pub fn url_for_model(model: &str) -> Result<url::Url, OpenAIRealtimeProtocolError> {
        Self::url_for_model_with_base(model, None)
    }

    pub fn url_for_model_with_base(
        model: &str,
        base_override: Option<&str>,
    ) -> Result<url::Url, OpenAIRealtimeProtocolError> {
        let model = model.trim();
        if !crate::core::services::provider::speech_model_override_is_valid(model) {
            return Err(OpenAIRealtimeProtocolError::InvalidEndpoint);
        }
        let mut endpoint = crate::core::protocols::endpoint::resolve_ws_endpoint(
            base_override,
            "wss://api.openai.com/v1/realtime/translations",
            "/v1/realtime/translations",
            &["/v1"],
        )
        .map_err(|_| OpenAIRealtimeProtocolError::InvalidEndpoint)?;
        endpoint.query_pairs_mut().append_pair("model", model);
        Ok(endpoint)
    }
}

/// OpenRouter's generic OpenAI Realtime-compatible relay (alpha).
/// It is a different protocol family from OpenAI's dedicated translation
/// endpoint: it uses ordinary OpenAI Realtime client events, instructions, and
/// `response.*` output transcripts, not the `session.*` translation events.
pub struct OpenRouterRealtimeEndpoint;

impl OpenRouterRealtimeEndpoint {
    pub const OPENROUTER_MODEL: &'static str = "google/gemini-live-duplex-1";
    pub const SAMPLE_RATE_HZ: u32 = 24_000;

    pub fn url_for_model(model: &str) -> Result<url::Url, OpenAIRealtimeProtocolError> {
        let model = model.trim();
        if !crate::core::services::provider::speech_model_override_is_valid_for(
            crate::core::services::provider::ProviderKind::OpenRouterRealtime,
            model,
        ) {
            return Err(OpenAIRealtimeProtocolError::InvalidEndpoint);
        }
        let mut endpoint = url::Url::parse("wss://openrouter.ai/api/alpha/realtime")
            .map_err(|_| OpenAIRealtimeProtocolError::InvalidEndpoint)?;
        endpoint.query_pairs_mut().append_pair("model", model);
        Ok(endpoint)
    }
}

pub struct OpenRouterRealtimeRequestEncoder;

impl OpenRouterRealtimeRequestEncoder {
    pub fn session_update(
        target_language: TargetLanguage,
        event_id: Option<&str>,
    ) -> Result<Value, OpenAIRealtimeProtocolError> {
        Self::session_update_for_model(
            target_language,
            OpenRouterRealtimeEndpoint::OPENROUTER_MODEL,
            event_id,
        )
    }

    pub fn session_update_for_model(
        target_language: TargetLanguage,
        model: &str,
        event_id: Option<&str>,
    ) -> Result<Value, OpenAIRealtimeProtocolError> {
        Self::session_update_for_model_with_glossary(
            target_language,
            model,
            event_id,
            &ActiveTranslationGlossary::default(),
        )
    }

    pub fn session_update_with_glossary(
        target_language: TargetLanguage,
        event_id: Option<&str>,
        glossary: &ActiveTranslationGlossary,
    ) -> Result<Value, OpenAIRealtimeProtocolError> {
        Self::session_update_for_model_with_glossary(
            target_language,
            OpenRouterRealtimeEndpoint::OPENROUTER_MODEL,
            event_id,
            glossary,
        )
    }

    pub fn session_update_for_model_with_glossary(
        target_language: TargetLanguage,
        model: &str,
        event_id: Option<&str>,
        glossary: &ActiveTranslationGlossary,
    ) -> Result<Value, OpenAIRealtimeProtocolError> {
        if !target_language.translates_audio() {
            return Err(OpenAIRealtimeProtocolError::InvalidTargetLanguage);
        }
        let target = target_language.qwen_mt_name();
        let base_instructions = format!(
            "You are a simultaneous interpreter. Translate the user's speech into {target}. Speak only the translation, do not answer questions or add commentary."
        );
        let instructions = glossary.append_realtime_instructions(&base_instructions);
        let mut input = json!({
            "format": { "type": "audio/pcm", "rate": OpenRouterRealtimeEndpoint::SAMPLE_RATE_HZ }
        });
        // Gemini Live Duplex takes turns by itself and rejects
        // `audio.input.turn_detection`. Other OpenRouter realtime models only
        // respond after server VAD detects the end of a spoken turn.
        if !model
            .trim()
            .eq_ignore_ascii_case("google/gemini-live-duplex-1")
        {
            input["turn_detection"] = json!({ "type": "server_vad" });
        }
        let mut value = json!({
            "type": "session.update",
            "session": {
                "type": "realtime",
                "instructions": instructions,
                "audio": { "input": input },
                "output_modalities": ["audio"]
            }
        });
        if let Some(event_id) = event_id {
            value["event_id"] = json!(event_id);
        }
        Ok(value)
    }

    pub fn audio_append(pcm_data: &[u8]) -> Result<Value, OpenAIRealtimeProtocolError> {
        if pcm_data.len() != OpenAIRealtimeEndpoint::AUDIO_FRAME_BYTE_COUNT {
            return Err(OpenAIRealtimeProtocolError::InvalidAudioFrame {
                expected_bytes: OpenAIRealtimeEndpoint::AUDIO_FRAME_BYTE_COUNT,
                actual_bytes: pcm_data.len(),
            });
        }
        Ok(json!({
            "type": "input_audio_buffer.append",
            "audio": base64::engine::general_purpose::STANDARD.encode(pcm_data)
        }))
    }
}

pub struct OpenAIRealtimeRequestEncoder;

impl OpenAIRealtimeRequestEncoder {
    pub fn session_update(
        target_language: TargetLanguage,
        event_id: Option<&str>,
    ) -> Result<Value, OpenAIRealtimeProtocolError> {
        Self::session_update_for_model(
            target_language,
            OpenAIRealtimeEndpoint::SOURCE_TRANSCRIPTION_MODEL,
            event_id,
        )
    }

    pub fn session_update_for_model(
        target_language: TargetLanguage,
        source_transcription_model: &str,
        event_id: Option<&str>,
    ) -> Result<Value, OpenAIRealtimeProtocolError> {
        if !TRANSLATION_LANGUAGE_CODES.contains(&target_language.raw_value()) {
            return Err(OpenAIRealtimeProtocolError::InvalidTargetLanguage);
        }
        let source_transcription_model = source_transcription_model.trim();
        if !crate::core::services::provider::speech_model_override_is_valid(
            source_transcription_model,
        ) {
            return Err(OpenAIRealtimeProtocolError::InvalidEndpoint);
        }
        let mut value = json!({
            "type": "session.update",
            "session": {
                "audio": {
                    "input": {
                        "transcription": {
                            "model": source_transcription_model
                        }
                    },
                    "output": {
                        "language": target_language.raw_value()
                    }
                }
            }
        });
        if let Some(event_id) = event_id {
            value["event_id"] = json!(event_id);
        }
        Ok(value)
    }

    pub fn audio_append(pcm_data: &[u8]) -> Result<Value, OpenAIRealtimeProtocolError> {
        if pcm_data.len() != OpenAIRealtimeEndpoint::AUDIO_FRAME_BYTE_COUNT {
            return Err(OpenAIRealtimeProtocolError::InvalidAudioFrame {
                expected_bytes: OpenAIRealtimeEndpoint::AUDIO_FRAME_BYTE_COUNT,
                actual_bytes: pcm_data.len(),
            });
        }
        let audio = base64::engine::general_purpose::STANDARD.encode(pcm_data);
        let mut message = Map::new();
        message.insert("type".into(), "session.input_audio_buffer.append".into());
        message.insert("audio".into(), Value::String(audio));
        Ok(Value::Object(message))
    }

    pub fn close() -> Value {
        json!({ "type": "session.close" })
    }
}

/// OpenAI documents structured error types and optional codes. Inspect them
/// before any sanitization and only carry Mimi-owned categories across the
/// adapter boundary. Provider messages and parameters can contain user data.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OpenAIRealtimeFailure {
    Authentication,
    Permission,
    Quota,
    RateLimited,
    ModelUnavailable,
    InvalidRequest,
    ServiceError,
    SessionExpired,
    Rejected,
}

impl OpenAIRealtimeFailure {
    pub fn from_error(value: &Value) -> Self {
        let code = value["code"].as_str();
        let kind = value["type"].as_str();
        match code {
            Some("invalid_api_key" | "authentication_error" | "unauthorized") => {
                Self::Authentication
            }
            Some(
                "authorization_error"
                | "permission_denied"
                | "forbidden"
                | "unsupported_country_region_territory",
            ) => Self::Permission,
            Some(
                "insufficient_quota"
                | "billing_hard_limit_reached"
                | "credit_balance_exhausted"
                | "organization_spend_limit_exceeded"
                | "project_spend_limit_exceeded"
                | "organization_usage_limit_exceeded",
            ) => Self::Quota,
            Some("rate_limit_exceeded" | "slow_down") => Self::RateLimited,
            Some("model_not_found") => Self::ModelUnavailable,
            Some("session_expired") => Self::SessionExpired,
            Some("server_is_overloaded") => Self::ServiceError,
            _ => match kind.or(code) {
                Some("authentication_error" | "unauthorized") => Self::Authentication,
                Some("authorization_error" | "permission_denied" | "forbidden") => Self::Permission,
                Some("rate_limit_error") => Self::RateLimited,
                Some("invalid_request_error") => Self::InvalidRequest,
                Some("server_error" | "service_unavailable_error") => Self::ServiceError,
                _ => Self::Rejected,
            },
        }
    }

    /// A socket may survive rejected events. Expiry is different: the old
    /// socket is finished, and only a new connection can resume translation.
    pub fn ends_active_session(self) -> bool {
        matches!(
            self,
            Self::Authentication
                | Self::Permission
                | Self::Quota
                | Self::ModelUnavailable
                | Self::SessionExpired
        )
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Authentication => "credential_authentication_failed",
            Self::Permission => "openai_realtime_permission_denied",
            Self::Quota => "openai_realtime_quota_exhausted",
            Self::RateLimited => "openai_realtime_rate_limited",
            Self::ModelUnavailable => "openai_realtime_model_unavailable",
            Self::InvalidRequest => "openai_realtime_invalid_request",
            Self::ServiceError => "openai_realtime_service_error",
            Self::SessionExpired => "openai_realtime_session_expired",
            Self::Rejected => "openai_realtime_provider_error",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum OpenAIRealtimeServerEvent {
    SessionCreated,
    SessionUpdated {
        source_transcription_model: String,
        target_language: String,
    },
    SourceTranscriptDelta {
        text: String,
        elapsed_ms: Option<u64>,
    },
    TranslationTranscriptDelta {
        text: String,
        elapsed_ms: Option<u64>,
    },
    OutputAudioDelta,
    /// Generic OpenAI Realtime `session.updated` acknowledgement without the
    /// translation endpoint's private session fields.
    SessionReady,
    /// A generic OpenAI Realtime response turn finished.
    ResponseDone,
    SessionClosed,
    ProviderError {
        failure: OpenAIRealtimeFailure,
        related_event_id: Option<String>,
    },
    Ignored {
        kind: String,
    },
}

impl OpenAIRealtimeServerEvent {
    pub fn decode(text: &str) -> Result<Self, OpenAIRealtimeProtocolError> {
        let value: Value =
            serde_json::from_str(text).map_err(|_| OpenAIRealtimeProtocolError::InvalidJSON)?;
        Self::decode_value(&value)
    }

    pub fn decode_value(value: &Value) -> Result<Self, OpenAIRealtimeProtocolError> {
        let kind = value
            .get("type")
            .and_then(Value::as_str)
            .filter(|kind| !kind.is_empty())
            .ok_or(OpenAIRealtimeProtocolError::MissingEventType)?;

        match kind {
            "session.created" => Ok(Self::SessionCreated),
            "session.updated" => {
                let source_transcription_model = value
                    .pointer("/session/audio/input/transcription/model")
                    .and_then(Value::as_str)
                    .filter(|value| !value.is_empty())
                    .ok_or(OpenAIRealtimeProtocolError::MissingEventField(
                        "session.audio configuration",
                    ))?;
                let target_language = value
                    .pointer("/session/audio/output/language")
                    .and_then(Value::as_str)
                    .filter(|value| !value.is_empty())
                    .ok_or(OpenAIRealtimeProtocolError::MissingEventField(
                        "session.audio configuration",
                    ))?;
                Ok(Self::SessionUpdated {
                    source_transcription_model: source_transcription_model.to_string(),
                    target_language: target_language.to_string(),
                })
            }
            "session.input_transcript.delta" => Ok(Self::SourceTranscriptDelta {
                text: required_string(value, "delta")?,
                elapsed_ms: elapsed_ms(value),
            }),
            "session.output_transcript.delta" => Ok(Self::TranslationTranscriptDelta {
                text: required_string(value, "delta")?,
                elapsed_ms: elapsed_ms(value),
            }),
            "session.output_audio.delta" => Ok(Self::OutputAudioDelta),
            "session.closed" => Ok(Self::SessionClosed),
            "error" => {
                let error = &value["error"];
                let related_event_id = error["event_id"]
                    .as_str()
                    .filter(|id| !id.is_empty() && id.len() <= 128)
                    .map(str::to_owned);
                Ok(Self::ProviderError {
                    failure: OpenAIRealtimeFailure::from_error(error),
                    related_event_id,
                })
            }
            other => Ok(Self::Ignored {
                kind: sanitize_label(other, 64, "provider_event"),
            }),
        }
    }
}

impl OpenAIRealtimeServerEvent {
    /// Decode the generic OpenRouter Realtime relay events that this adapter
    /// consumes. Unknown or unneeded events remain bounded ignored labels.
    pub fn decode_openrouter(text: &str) -> Result<Self, OpenAIRealtimeProtocolError> {
        let value: Value =
            serde_json::from_str(text).map_err(|_| OpenAIRealtimeProtocolError::InvalidJSON)?;
        let kind = value
            .get("type")
            .and_then(Value::as_str)
            .filter(|kind| !kind.is_empty())
            .ok_or(OpenAIRealtimeProtocolError::MissingEventType)?;
        match kind {
            "session.created" => Ok(Self::SessionCreated),
            "session.updated" => Ok(Self::SessionReady),
            "conversation.item.input_audio_transcription.completed" => {
                let transcript = value
                    .get("transcript")
                    .and_then(Value::as_str)
                    .ok_or(OpenAIRealtimeProtocolError::MissingEventField("transcript"))?;
                Ok(Self::SourceTranscriptDelta {
                    text: transcript.to_string(),
                    elapsed_ms: None,
                })
            }
            "response.output_audio_transcript.delta" | "response.audio_transcript.delta" => {
                Ok(Self::TranslationTranscriptDelta {
                    text: required_string(&value, "delta")?,
                    elapsed_ms: None,
                })
            }
            "response.output_text.delta" => Ok(Self::TranslationTranscriptDelta {
                text: required_string(&value, "delta")?,
                elapsed_ms: None,
            }),
            "response.output_audio.delta" | "response.audio.delta" => Ok(Self::OutputAudioDelta),
            "response.done" => Ok(Self::ResponseDone),
            "session.closed" => Ok(Self::SessionClosed),
            "error" => {
                let error = &value["error"];
                let related_event_id = error["event_id"]
                    .as_str()
                    .filter(|id| !id.is_empty() && id.len() <= 128)
                    .map(str::to_owned);
                Ok(Self::ProviderError {
                    failure: OpenAIRealtimeFailure::from_error(error),
                    related_event_id,
                })
            }
            other => Ok(Self::Ignored {
                kind: sanitize_label(other, 64, "provider_event"),
            }),
        }
    }
}

fn required_string(
    value: &Value,
    field: &'static str,
) -> Result<String, OpenAIRealtimeProtocolError> {
    value
        .get(field)
        .and_then(Value::as_str)
        .map(str::to_string)
        .ok_or(OpenAIRealtimeProtocolError::MissingEventField(field))
}

fn elapsed_ms(value: &Value) -> Option<u64> {
    value.get("elapsed_ms").and_then(Value::as_u64)
}

fn sanitize_label(value: &str, maximum_length: usize, fallback: &str) -> String {
    let sanitized: String = value
        .chars()
        .filter(|character| {
            character.is_ascii_alphanumeric() || matches!(character, '.' | '_' | '-')
        })
        .take(maximum_length)
        .collect();
    if sanitized.is_empty() {
        fallback.to_string()
    } else {
        sanitized
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exact_authentication_type_survives_an_unrecognized_error_code() {
        for (kind, code, expected) in [
            (
                "authentication_error",
                "key_expired",
                OpenAIRealtimeFailure::Authentication,
            ),
            (
                "authorization_error",
                "invalid_event",
                OpenAIRealtimeFailure::Permission,
            ),
            (
                "authentication_error",
                "unknown_provider_detail",
                OpenAIRealtimeFailure::Authentication,
            ),
        ] {
            let event = OpenAIRealtimeServerEvent::decode_value(&serde_json::json!({
                "type": "error",
                "error": { "type": kind, "code": code, "event_id": "foreign-request", "message": "private payload" }
            })).unwrap();
            assert_eq!(
                event,
                OpenAIRealtimeServerEvent::ProviderError {
                    failure: expected,
                    related_event_id: Some("foreign-request".into())
                }
            );
        }
        for (kind, expected) in [
            ("server_error", OpenAIRealtimeFailure::ServiceError),
            ("authentication_error!", OpenAIRealtimeFailure::Rejected),
        ] {
            let event = OpenAIRealtimeServerEvent::decode_value(&serde_json::json!({
                "type": "error",
                "error": { "type": kind, "code": "unknown_provider_detail", "message": "authentication_error authorization_error" }
            })).unwrap();
            assert!(
                matches!(event, OpenAIRealtimeServerEvent::ProviderError { failure, .. } if failure == expected)
            );
        }
    }

    #[test]
    fn expanded_app_targets_do_not_expand_this_wire_contract() {
        for target in TargetLanguage::ALL
            .into_iter()
            .filter(|target| !TRANSLATION_LANGUAGE_CODES.contains(&target.raw_value()))
        {
            assert_eq!(
                OpenAIRealtimeRequestEncoder::session_update(target, None).unwrap_err(),
                OpenAIRealtimeProtocolError::InvalidTargetLanguage
            );
        }
    }

    #[test]
    fn endpoint_and_audio_contract_are_fixed() {
        assert_eq!(
            OpenAIRealtimeEndpoint::url().unwrap().as_str(),
            "wss://api.openai.com/v1/realtime/translations?model=gpt-realtime-translate"
        );
        assert_eq!(OpenAIRealtimeEndpoint::SAMPLE_RATE_HZ, 24_000);
        assert_eq!(OpenAIRealtimeEndpoint::AUDIO_FRAME_BYTE_COUNT, 9_600);
    }

    #[test]
    fn session_update_configures_transcription_and_target() {
        let value = OpenAIRealtimeRequestEncoder::session_update(
            TargetLanguage::Japanese,
            Some("mimi-session-update-7"),
        )
        .unwrap();
        assert_eq!(value["type"], "session.update");
        assert_eq!(value["event_id"], "mimi-session-update-7");
        assert_eq!(
            value["session"]["audio"]["input"]["transcription"]["model"],
            "gpt-realtime-whisper"
        );
        assert_eq!(value["session"]["audio"]["output"]["language"], "ja");
        assert!(matches!(
            OpenAIRealtimeRequestEncoder::session_update(TargetLanguage::Original, None),
            Err(OpenAIRealtimeProtocolError::InvalidTargetLanguage)
        ));
    }

    #[test]
    fn audio_append_requires_one_exact_frame() {
        let frame = vec![7; 9_600];
        let value = OpenAIRealtimeRequestEncoder::audio_append(&frame).unwrap();
        assert_eq!(value["type"], "session.input_audio_buffer.append");
        assert_eq!(
            base64::engine::general_purpose::STANDARD
                .decode(value["audio"].as_str().unwrap())
                .unwrap(),
            frame
        );
        for actual_bytes in [0, frame.len() - 1, frame.len() + 1] {
            assert_eq!(
                OpenAIRealtimeRequestEncoder::audio_append(&vec![0; actual_bytes]),
                Err(OpenAIRealtimeProtocolError::InvalidAudioFrame {
                    expected_bytes: frame.len(),
                    actual_bytes,
                })
            );
        }
    }

    #[test]
    fn transcript_timing_and_audio_events_decode_without_audio_data() {
        assert_eq!(
            OpenAIRealtimeServerEvent::decode(
                r#"{"type":"session.input_transcript.delta","delta":" hello ","elapsed_ms":1200}"#
            )
            .unwrap(),
            OpenAIRealtimeServerEvent::SourceTranscriptDelta {
                text: " hello ".into(),
                elapsed_ms: Some(1_200)
            }
        );
        assert_eq!(
            OpenAIRealtimeServerEvent::decode(
                r#"{"type":"session.output_audio.delta","delta":"private-audio"}"#
            )
            .unwrap(),
            OpenAIRealtimeServerEvent::OutputAudioDelta
        );
    }

    #[test]
    fn errors_expose_only_sanitized_labels() {
        let event = OpenAIRealtimeServerEvent::decode(
            r#"{"type":"error","error":{"code":"bad code/<secret>","message":"recognized private words","event_id":"setup/<private>"}}"#,
        )
        .unwrap();
        assert_eq!(
            event,
            OpenAIRealtimeServerEvent::ProviderError {
                failure: OpenAIRealtimeFailure::Rejected,
                related_event_id: Some("setup/<private>".into())
            }
        );
        let description = format!("{event:?}");
        assert!(!description.contains("recognized private words"));
        assert!(!description.contains("bad code"));
    }

    #[test]
    fn authentication_errors_are_terminal() {
        assert_eq!(
            OpenAIRealtimeServerEvent::decode(
                r#"{"type":"error","error":{"type":"authentication_error","code":"invalid_api_key","message":"private"}}"#
            )
            .unwrap(),
            OpenAIRealtimeServerEvent::ProviderError {
                failure: OpenAIRealtimeFailure::Authentication,
                related_event_id: None
            }
        );
    }

    #[test]
    fn openrouter_default_duplex_session_leaves_turns_to_provider() {
        assert_eq!(
            OpenRouterRealtimeEndpoint::OPENROUTER_MODEL,
            "google/gemini-live-duplex-1"
        );
        let value = OpenRouterRealtimeRequestEncoder::session_update(
            TargetLanguage::SimplifiedChinese,
            Some("mimi-session-update-0"),
        )
        .unwrap();
        assert!(value["session"]["audio"]["input"]
            .get("turn_detection")
            .is_none());
        assert_eq!(value["session"]["output_modalities"], json!(["audio"]));
        assert!(value["session"]["audio"]["input"]
            .get("transcription")
            .is_none());
        assert_eq!(value["event_id"], "mimi-session-update-0");
    }

    #[test]
    fn openrouter_vad_model_override_enables_server_turns() {
        let value = OpenRouterRealtimeRequestEncoder::session_update_for_model(
            TargetLanguage::SimplifiedChinese,
            "qwen/qwen-audio-3.1-realtime-flash",
            Some("mimi-session-update-0"),
        )
        .unwrap();
        assert_eq!(
            value["session"]["audio"]["input"]["turn_detection"]["type"],
            "server_vad"
        );
        assert_eq!(value["session"]["output_modalities"], json!(["audio"]));
        assert!(value["session"]["audio"]["input"]
            .get("transcription")
            .is_none());
    }

    #[test]
    fn openrouter_audio_transcript_events_map_to_captions() {
        assert_eq!(
            OpenAIRealtimeServerEvent::decode_openrouter(
                r#"{"type":"conversation.item.input_audio_transcription.completed","transcript":"Hello."}"#
            )
            .unwrap(),
            OpenAIRealtimeServerEvent::SourceTranscriptDelta {
                text: "Hello.".into(),
                elapsed_ms: None
            }
        );
        assert_eq!(
            OpenAIRealtimeServerEvent::decode_openrouter(
                r#"{"type":"response.output_audio_transcript.delta","delta":"你好。"}"#
            )
            .unwrap(),
            OpenAIRealtimeServerEvent::TranslationTranscriptDelta {
                text: "你好。".into(),
                elapsed_ms: None
            }
        );
    }
}
