//! Google Gemini Live Translation wire protocol.

use crate::core::models::TargetLanguage;
use base64::Engine;
use serde_json::{json, Map, Value};
use thiserror::Error;

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum GeminiLiveProtocolError {
    #[error("Gemini Live Translation requires a translated output language.")]
    InvalidTargetLanguage,
    #[error("Gemini Live Translation expected {expected_bytes} audio bytes, got {actual_bytes}.")]
    InvalidAudioFrame {
        expected_bytes: usize,
        actual_bytes: usize,
    },
    #[error("Gemini Live Translation returned an invalid response.")]
    InvalidJSON,
    #[error("Gemini Live Translation returned an event without a recognized kind.")]
    MissingEventKind,
    #[error("Gemini Live Translation returned an event without {0}.")]
    MissingEventField(&'static str),
    #[error("The Gemini Live Translation endpoint could not be created.")]
    InvalidEndpoint,
}

pub struct GeminiLiveEndpoint;

impl GeminiLiveEndpoint {
    pub const MODEL: &'static str = "gemini-4-live-translate";
    pub const SAMPLE_RATE_HZ: u32 = 16_000;
    pub const CHANNEL_COUNT: u16 = 1;
    pub const BITS_PER_SAMPLE: u16 = 16;
    pub const FRAME_DURATION_MS: u32 = 100;
    pub const AUDIO_FRAME_BYTE_COUNT: usize = Self::SAMPLE_RATE_HZ as usize
        * Self::CHANNEL_COUNT as usize
        * (Self::BITS_PER_SAMPLE as usize / 8)
        * Self::FRAME_DURATION_MS as usize
        / 1_000;
    pub const AUDIO_MIME_TYPE: &'static str = "audio/pcm;rate=16000";

    /// Returns the credential-free endpoint. The API key is attached only to
    /// the transient connection request so it is never retained in this type.
    pub fn url() -> Result<url::Url, GeminiLiveProtocolError> {
        Self::url_with_base(None)
    }

    pub fn url_with_base(base_override: Option<&str>) -> Result<url::Url, GeminiLiveProtocolError> {
        crate::core::protocols::endpoint::resolve_ws_endpoint(
            base_override,
            "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent",
            "/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent",
            &["/ws"],
        )
        .map_err(|_| GeminiLiveProtocolError::InvalidEndpoint)
    }
}

pub struct GeminiLiveRequestEncoder;

impl GeminiLiveRequestEncoder {
    pub fn setup(target_language: TargetLanguage) -> Result<Value, GeminiLiveProtocolError> {
        Self::setup_for_model(target_language, GeminiLiveEndpoint::MODEL)
    }

    pub fn setup_for_model(
        target_language: TargetLanguage,
        model: &str,
    ) -> Result<Value, GeminiLiveProtocolError> {
        let model = model.trim();
        if !crate::core::services::provider::speech_model_override_is_valid(model) {
            return Err(GeminiLiveProtocolError::InvalidEndpoint);
        }
        let target_language_code = target_language_code(target_language)?;
        Ok(json!({
            "setup": {
                "model": format!("models/{model}"),
                "inputAudioTranscription": {},
                "outputAudioTranscription": {},
                "generationConfig": {
                    "responseModalities": ["AUDIO"],
                    "translationConfig": {
                        "targetLanguageCode": target_language_code,
                        "echoTargetLanguage": true
                    }
                }
            }
        }))
    }

    pub fn audio(pcm_data: &[u8]) -> Result<Value, GeminiLiveProtocolError> {
        if pcm_data.len() != GeminiLiveEndpoint::AUDIO_FRAME_BYTE_COUNT {
            return Err(GeminiLiveProtocolError::InvalidAudioFrame {
                expected_bytes: GeminiLiveEndpoint::AUDIO_FRAME_BYTE_COUNT,
                actual_bytes: pcm_data.len(),
            });
        }
        let mut audio = Map::new();
        audio.insert(
            "data".into(),
            Value::String(base64::engine::general_purpose::STANDARD.encode(pcm_data)),
        );
        audio.insert(
            "mimeType".into(),
            GeminiLiveEndpoint::AUDIO_MIME_TYPE.into(),
        );
        let mut input = Map::new();
        input.insert("audio".into(), Value::Object(audio));
        let mut message = Map::new();
        message.insert("realtimeInput".into(), Value::Object(input));
        Ok(Value::Object(message))
    }

    pub fn audio_stream_end() -> Value {
        json!({
            "realtimeInput": {
                "audioStreamEnd": true
            }
        })
    }
}

/// Exact Gemini Live Translation language catalog (verified for gemini-4-live-translate
/// and gemini-3.5-live-translate-preview), expressed in Mimi codes.
/// https://ai.google.dev/gemini-api/docs/live-api/live-translate#supported-languages
/// Norwegian uses the documented `no` alias; `nb` is not a separate language.
pub const LANGUAGE_CODES: &[&str] = &[
    "zh", "en", "ja", "zh_tw", "ko", "ru", "es", "fr", "de", "it", "th", "vi", "id", "ms", "ar",
    "hi", "he", "ur", "bn", "pl", "nl", "tr", "km", "cs", "sv", "hu", "da", "fi", "tl", "fa", "af",
    "ak", "sq", "am", "hy", "az", "eu", "be", "bg", "my", "ca", "hr", "et", "gl", "ka", "el", "gu",
    "ha", "is", "jv", "kn", "kk", "rw", "lo", "lv", "lt", "mk", "ml", "mr", "mn", "ne", "no",
    "pt-BR", "pt-PT", "pa", "ro", "sr", "sd", "si", "sk", "sl", "su", "sw", "ta", "te", "uk", "uz",
    "zu",
];

pub fn target_language_code(
    target_language: TargetLanguage,
) -> Result<&'static str, GeminiLiveProtocolError> {
    if !LANGUAGE_CODES.contains(&target_language.raw_value()) {
        return Err(GeminiLiveProtocolError::InvalidTargetLanguage);
    }
    match target_language {
        TargetLanguage::SimplifiedChinese => Ok("zh-Hans"),
        TargetLanguage::TraditionalChinese => Ok("zh-Hant"),
        TargetLanguage::Tagalog => Ok("fil"),
        _ => Ok(target_language.raw_value()),
    }
}

/// A single Gemini server envelope can contain transcription updates and a
/// turn boundary together, so decoding returns every meaningful event in wire
/// order. Audio payloads are represented only by a marker and never retained.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum GeminiLiveServerEvent {
    SetupComplete,
    SourceTranscript {
        text: String,
        language_code: Option<String>,
    },
    TranslationTranscript {
        text: String,
        language_code: Option<String>,
    },
    OutputAudio,
    GenerationComplete,
    Interrupted,
    TurnComplete,
    GoAway,
    ProviderError {
        code: String,
        is_recoverable: bool,
    },
    Ignored {
        kind: String,
    },
}

impl GeminiLiveServerEvent {
    pub fn decode(text: &str) -> Result<Vec<Self>, GeminiLiveProtocolError> {
        let value: Value =
            serde_json::from_str(text).map_err(|_| GeminiLiveProtocolError::InvalidJSON)?;
        Self::decode_value(&value)
    }

    pub fn decode_value(value: &Value) -> Result<Vec<Self>, GeminiLiveProtocolError> {
        if let Some(error) = value.get("error") {
            let (code, is_recoverable) = classify_provider_error(error);
            return Ok(vec![Self::ProviderError {
                code: code.into(),
                is_recoverable,
            }]);
        }
        if value.get("setupComplete").is_some() {
            return Ok(vec![Self::SetupComplete]);
        }
        if value.get("goAway").is_some() {
            return Ok(vec![Self::GoAway]);
        }
        if let Some(content) = value.get("serverContent") {
            return decode_server_content(content);
        }

        let kind = value
            .as_object()
            .and_then(|object| object.keys().next())
            .map(|kind| sanitize_label(kind, 64, "provider_event"))
            .ok_or(GeminiLiveProtocolError::MissingEventKind)?;
        Ok(vec![Self::Ignored { kind }])
    }
}

fn decode_server_content(
    content: &Value,
) -> Result<Vec<GeminiLiveServerEvent>, GeminiLiveProtocolError> {
    let mut events = Vec::new();

    if let Some(transcription) = content
        .get("inputTranscription")
        .filter(|value| !value.is_null())
    {
        let text =
            required_transcript_text(transcription, "serverContent.inputTranscription.text")?;
        if !text.is_empty() {
            events.push(GeminiLiveServerEvent::SourceTranscript {
                text,
                language_code: language_code(transcription),
            });
        }
    }
    if let Some(transcription) = content
        .get("outputTranscription")
        .filter(|value| !value.is_null())
    {
        let text =
            required_transcript_text(transcription, "serverContent.outputTranscription.text")?;
        if !text.is_empty() {
            events.push(GeminiLiveServerEvent::TranslationTranscript {
                text,
                language_code: language_code(transcription),
            });
        }
    }
    let has_audio = content
        .pointer("/modelTurn/parts")
        .and_then(Value::as_array)
        .is_some_and(|parts| parts.iter().any(|part| part.get("inlineData").is_some()));
    if has_audio {
        events.push(GeminiLiveServerEvent::OutputAudio);
    }
    if content
        .get("generationComplete")
        .and_then(Value::as_bool)
        .unwrap_or(false)
    {
        events.push(GeminiLiveServerEvent::GenerationComplete);
    }
    if content
        .get("interrupted")
        .and_then(Value::as_bool)
        .unwrap_or(false)
    {
        events.push(GeminiLiveServerEvent::Interrupted);
    }
    // The boundary is deliberately last: transcript fields can share this
    // envelope and must be appended before the client commits the pair.
    if content
        .get("turnComplete")
        .and_then(Value::as_bool)
        .unwrap_or(false)
    {
        events.push(GeminiLiveServerEvent::TurnComplete);
    }

    if events.is_empty() {
        events.push(GeminiLiveServerEvent::Ignored {
            kind: "serverContent".into(),
        });
    }
    Ok(events)
}

fn required_transcript_text(
    transcription: &Value,
    field: &'static str,
) -> Result<String, GeminiLiveProtocolError> {
    match transcription.get("text") {
        Some(Value::String(text)) => Ok(text.clone()),
        // Protobuf JSON omits an empty string (or may serialize null). Live
        // Translate sends legal language-only transcription updates during silence.
        None | Some(Value::Null) if transcription.is_object() => Ok(String::new()),
        _ => Err(GeminiLiveProtocolError::MissingEventField(field)),
    }
}

fn language_code(transcription: &Value) -> Option<String> {
    transcription
        .get("languageCode")
        .and_then(Value::as_str)
        .map(|value| sanitize_label(value, 32, ""))
        .filter(|value| !value.is_empty())
}

fn sanitize_label(value: &str, maximum_length: usize, fallback: &str) -> String {
    let sanitized: String = value
        .chars()
        .filter(|character| {
            character.is_ascii_alphanumeric() || matches!(character, '.' | '_' | '-')
        })
        .flat_map(char::to_lowercase)
        .take(maximum_length)
        .collect();
    if sanitized.is_empty() {
        fallback.to_string()
    } else {
        sanitized
    }
}

fn classify_provider_error(error: &Value) -> (&'static str, bool) {
    let status = error.get("status");
    let numeric_code = error.get("code").and_then(Value::as_i64);
    // Authentication evidence takes precedence over conflicting transient fields.
    if status.and_then(Value::as_str) == Some("UNAUTHENTICATED") || numeric_code == Some(401) {
        return ("unauthenticated", false);
    }
    if status.and_then(Value::as_str) == Some("PERMISSION_DENIED") || numeric_code == Some(403) {
        return ("permission_denied", false);
    }
    // Only exact, consistent transient server-side status/code pairs permit
    // recovery. Never turn arbitrary status/message text into authority.
    let transient = match status {
        Some(Value::String(status)) => match status.as_str() {
            "UNAVAILABLE" => error.get("code").is_none() || numeric_code == Some(503),
            "INTERNAL" => error.get("code").is_none() || numeric_code == Some(500),
            "ABORTED" => error.get("code").is_none() || numeric_code == Some(409),
            "DEADLINE_EXCEEDED" => error.get("code").is_none() || numeric_code == Some(504),
            _ => false,
        },
        None => matches!(numeric_code, Some(409 | 500 | 503 | 504)),
        _ => false,
    };
    if transient {
        ("unavailable", true)
    } else {
        ("provider_error", false)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gemini_recovery_classification_requires_exact_transient_evidence() {
        for (error, expected_code, expected_recoverable) in [
            (
                serde_json::json!({"status":"UNAVAILABLE","code":503}),
                "unavailable",
                true,
            ),
            (
                serde_json::json!({"status":"UNAVAILABLE"}),
                "unavailable",
                true,
            ),
            (serde_json::json!({"code":503}), "unavailable", true),
            (
                serde_json::json!({"status":"INTERNAL","code":500}),
                "unavailable",
                true,
            ),
            (
                serde_json::json!({"status":"ABORTED","code":409}),
                "unavailable",
                true,
            ),
            (
                serde_json::json!({"status":"DEADLINE_EXCEEDED","code":504}),
                "unavailable",
                true,
            ),
            (
                serde_json::json!({"status":"INTERNAL","code":400}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"status":"ABORTED","code":429}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"status":"PERMISSION_DENIED","code":403}),
                "permission_denied",
                false,
            ),
            (
                serde_json::json!({"status":"RESOURCE_EXHAUSTED","code":429}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"status":"INVALID_ARGUMENT","code":400}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"status":"UNKNOWN"}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"status":"UNAVAILABLE!"}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"status":"UNAVAILABLE","code":429}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"status":"RESOURCE_EXHAUSTED","code":503}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"status":"UNAVAILABLE","code":401}),
                "unauthenticated",
                false,
            ),
            (
                serde_json::json!({"status":false,"code":503}),
                "provider_error",
                false,
            ),
            (
                serde_json::json!({"message":"UNAVAILABLE authentication temporary retry"}),
                "provider_error",
                false,
            ),
        ] {
            assert_eq!(
                GeminiLiveServerEvent::decode_value(&serde_json::json!({"error":error})).unwrap(),
                vec![GeminiLiveServerEvent::ProviderError {
                    code: expected_code.into(),
                    is_recoverable: expected_recoverable
                }],
                "error={error}"
            );
        }
    }

    #[test]
    fn gemini_recovery_error_takes_precedence_over_setup_complete() {
        let events = GeminiLiveServerEvent::decode_value(&serde_json::json!({
            "setupComplete": {},
            "error": {"status": "PERMISSION_DENIED", "code": 403}
        }))
        .unwrap();
        assert_eq!(
            events,
            vec![GeminiLiveServerEvent::ProviderError {
                code: "permission_denied".into(),
                is_recoverable: false
            }]
        );
    }

    #[test]
    fn expanded_app_targets_do_not_expand_this_wire_contract() {
        for target in TargetLanguage::ALL
            .into_iter()
            .filter(|target| !LANGUAGE_CODES.contains(&target.raw_value()))
        {
            assert_eq!(
                target_language_code(target).unwrap_err(),
                GeminiLiveProtocolError::InvalidTargetLanguage
            );
        }
    }

    #[test]
    fn every_documented_live_translation_target_has_an_exact_wire_code() {
        assert_eq!(LANGUAGE_CODES.len(), 78);
        for code in LANGUAGE_CODES {
            let target = serde_json::from_value(json!(code)).unwrap();
            let expected = match *code {
                "zh" => "zh-Hans",
                "zh_tw" => "zh-Hant",
                "tl" => "fil",
                _ => code,
            };
            assert_eq!(target_language_code(target).unwrap(), expected);
            let setup = GeminiLiveRequestEncoder::setup(target).unwrap();
            assert_eq!(
                setup["setup"]["generationConfig"]["translationConfig"]["targetLanguageCode"],
                expected
            );
            assert_eq!(setup["setup"]["inputAudioTranscription"], json!({}));
        }
    }

    #[test]
    fn endpoint_and_audio_contract_match_gemini_live_translation() {
        assert_eq!(
            GeminiLiveEndpoint::url().unwrap().as_str(),
            "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent"
        );
        assert_eq!(GeminiLiveEndpoint::SAMPLE_RATE_HZ, 16_000);
        assert_eq!(GeminiLiveEndpoint::AUDIO_FRAME_BYTE_COUNT, 3_200);
    }

    #[test]
    fn setup_enables_audio_both_transcripts_and_live_translation() {
        let value = GeminiLiveRequestEncoder::setup(TargetLanguage::Japanese).unwrap();
        assert_eq!(value["setup"]["model"], "models/gemini-4-live-translate");
        let override_value = GeminiLiveRequestEncoder::setup_for_model(
            TargetLanguage::Japanese,
            "gemini-3.5-live-translate-preview",
        )
        .unwrap();
        assert_eq!(
            override_value["setup"]["model"],
            "models/gemini-3.5-live-translate-preview"
        );
        assert!(GeminiLiveRequestEncoder::setup_for_model(
            TargetLanguage::Japanese,
            "models/gemini-4-live-translate"
        )
        .is_err());
        let generation = &value["setup"]["generationConfig"];
        assert_eq!(generation["responseModalities"], json!(["AUDIO"]));
        assert_eq!(value["setup"]["inputAudioTranscription"], json!({}));
        assert_eq!(value["setup"]["outputAudioTranscription"], json!({}));
        assert!(generation.get("inputAudioTranscription").is_none());
        assert!(generation.get("outputAudioTranscription").is_none());
        assert_eq!(generation["translationConfig"]["targetLanguageCode"], "ja");
        assert_eq!(generation["translationConfig"]["echoTargetLanguage"], true);
        assert_eq!(
            GeminiLiveRequestEncoder::setup(TargetLanguage::SimplifiedChinese).unwrap()["setup"]
                ["generationConfig"]["translationConfig"]["targetLanguageCode"],
            "zh-Hans"
        );
        assert!(matches!(
            GeminiLiveRequestEncoder::setup(TargetLanguage::Original),
            Err(GeminiLiveProtocolError::InvalidTargetLanguage)
        ));
    }

    #[test]
    fn audio_requires_one_exact_hundred_millisecond_pcm_frame() {
        let frame = vec![0x17; GeminiLiveEndpoint::AUDIO_FRAME_BYTE_COUNT];
        let value = GeminiLiveRequestEncoder::audio(&frame).unwrap();
        assert_eq!(
            value["realtimeInput"]["audio"]["mimeType"],
            "audio/pcm;rate=16000"
        );
        assert_eq!(
            base64::engine::general_purpose::STANDARD
                .decode(value["realtimeInput"]["audio"]["data"].as_str().unwrap())
                .unwrap(),
            frame
        );
        for actual_bytes in [0, frame.len() - 1, frame.len() + 1] {
            assert_eq!(
                GeminiLiveRequestEncoder::audio(&vec![0; actual_bytes]),
                Err(GeminiLiveProtocolError::InvalidAudioFrame {
                    expected_bytes: frame.len(),
                    actual_bytes,
                })
            );
        }
        assert_eq!(
            GeminiLiveRequestEncoder::audio_stream_end(),
            json!({"realtimeInput": {"audioStreamEnd": true}})
        );
    }

    #[test]
    fn one_server_fixture_decodes_transcripts_audio_and_boundary_in_order() {
        let events = GeminiLiveServerEvent::decode(
            r#"{
                "serverContent": {
                    "inputTranscription": {"text":"Hello ","languageCode":"en-US"},
                    "outputTranscription": {"text":"こんにちは ","languageCode":"ja-JP"},
                    "modelTurn": {"parts":[{"inlineData":{"mimeType":"audio/pcm;rate=24000","data":"private-audio"}}]},
                    "generationComplete": true,
                    "turnComplete": true
                }
            }"#,
        )
        .unwrap();
        assert_eq!(
            events,
            vec![
                GeminiLiveServerEvent::SourceTranscript {
                    text: "Hello ".into(),
                    language_code: Some("en-us".into())
                },
                GeminiLiveServerEvent::TranslationTranscript {
                    text: "こんにちは ".into(),
                    language_code: Some("ja-jp".into())
                },
                GeminiLiveServerEvent::OutputAudio,
                GeminiLiveServerEvent::GenerationComplete,
                GeminiLiveServerEvent::TurnComplete,
            ]
        );
        assert!(!format!("{events:?}").contains("private-audio"));
    }

    #[test]
    fn setup_and_stream_lifecycle_fixtures_decode() {
        assert_eq!(
            GeminiLiveServerEvent::decode(r#"{"setupComplete":{}}"#).unwrap(),
            vec![GeminiLiveServerEvent::SetupComplete]
        );
        assert_eq!(
            GeminiLiveServerEvent::decode(
                r#"{"serverContent":{"interrupted":true,"turnComplete":true}}"#
            )
            .unwrap(),
            vec![
                GeminiLiveServerEvent::Interrupted,
                GeminiLiveServerEvent::TurnComplete
            ]
        );
        assert_eq!(
            GeminiLiveServerEvent::decode(r#"{"goAway":{"timeLeft":"private"}}"#).unwrap(),
            vec![GeminiLiveServerEvent::GoAway]
        );
        assert_eq!(
            GeminiLiveServerEvent::decode(
                r#"{"serverContent":{"inputTranscription":{"text":null,"languageCode":"en"},"outputTranscription":null}}"#
            )
            .unwrap(),
            vec![GeminiLiveServerEvent::Ignored {
                kind: "serverContent".into()
            }]
        );
    }

    #[test]
    fn provider_errors_expose_only_a_sanitized_code() {
        let events = GeminiLiveServerEvent::decode(
            r#"{"error":{"code":403,"status":"PERMISSION_DENIED","message":"recognized private words and api key"}}"#,
        )
        .unwrap();
        assert_eq!(
            events,
            vec![GeminiLiveServerEvent::ProviderError {
                code: "permission_denied".into(),
                is_recoverable: false,
            }]
        );
        let description = format!("{events:?}");
        assert!(!description.contains("recognized private words"));
        assert!(!description.contains("api key"));
    }

    #[test]
    fn invalid_and_incomplete_fixtures_fail_content_free() {
        assert_eq!(
            GeminiLiveServerEvent::decode("private invalid json").unwrap_err(),
            GeminiLiveProtocolError::InvalidJSON
        );
        assert_eq!(
            GeminiLiveServerEvent::decode(
                r#"{"serverContent":{"inputTranscription":{"text":false}}}"#
            )
            .unwrap_err(),
            GeminiLiveProtocolError::MissingEventField("serverContent.inputTranscription.text")
        );
        assert_eq!(
            GeminiLiveServerEvent::decode("{}").unwrap_err(),
            GeminiLiveProtocolError::MissingEventKind
        );
    }
}
