//! OpenAI-compatible HTTP speech recognition (`POST /audio/transcriptions`).
//!
//! Works with standard Whisper / SenseVoice / Groq / SiliconFlow / Faster-Whisper
//! and compatible HTTP API gateways without requiring WebSocket Realtime support.
//! OpenRouter's speech-to-text endpoint uses the same path but expects base64 WAV
//! inside a JSON `input_audio` object, so that host is encoded separately.
//! Audio is segmented locally via bounded RMS VAD and encoded as in-memory 16 kHz
//! mono PCM16 WAV; full recordings and raw transcripts are never retained.

use crate::core::models::{subtitle_text_within_limit, SourceLanguage};
use crate::core::protocols::endpoint::{
    normalize_http_endpoint, HttpEndpointError, HttpEndpointPolicy,
};
use base64::Engine;
use serde_json::Value;
use std::collections::VecDeque;
use thiserror::Error;

pub const PCM_SAMPLE_RATE: u32 = 16_000;
pub const MAX_PCM_CHUNK_BYTES: usize = 128 * 1024;
pub const MAX_RESPONSE_BYTES: usize = 1024 * 1024;
pub const MAX_MODEL_CATALOG_BYTES: usize = 1024 * 1024;
/// Initial transcript model when a profile switches to OpenRouter's HTTP mode.
pub const OPENROUTER_DEFAULT_MODEL: &str = "openai/whisper-1";

const VAD_FRAME_BYTES: usize = 640; // 20 ms of mono PCM16 at 16 kHz.
const PREROLL_FRAMES: usize = 25; // 500 ms pre-roll.
const SILENCE_FRAMES: usize = 30; // 600 ms trailing silence commits a turn.
const MAX_SEGMENT_FRAMES: usize = 400; // 8 s hard upper bound per segment (~256 KB PCM).
const MIN_VOICED_FRAMES: usize = 12; // 240 ms minimum speech energy to suppress short-noise hallucinations.
const MIN_WAV_PCM_BYTES: usize = 3_200; // 100 ms minimum audio payload.
const PROBE_SILENCE_PCM_BYTES: usize = 16_000; // 500 ms silent 16 kHz PCM16 probe clip.
const VOICE_MEAN_SQUARE: u64 = 256 * 256;

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum OpenAIHttpAsrProtocolError {
    #[error("custom_speech_endpoint_invalid")]
    Endpoint,
    #[error("custom_speech_model_invalid")]
    Model,
    #[error("custom_speech_protocol_invalid")]
    Response,
    #[error("custom_speech_audio_invalid")]
    Audio,
}

/// Official OpenRouter transcription base. The dedicated desktop provider
/// fixes the destination; custom HTTP recognition may still point anywhere.
pub fn openrouter_endpoint() -> url::Url {
    endpoint("https://openrouter.ai/api/v1").expect("OpenRouter endpoint is valid")
}

/// Normalize an OpenAI-compatible HTTP transcription endpoint, completing
/// `/audio/transcriptions` while preserving reverse-proxy path prefixes.
pub fn endpoint(value: &str) -> Result<url::Url, OpenAIHttpAsrProtocolError> {
    endpoint_with_policy(value, HttpEndpointPolicy::Runtime)
        .map_err(|_| OpenAIHttpAsrProtocolError::Endpoint)
}

pub fn endpoint_with_policy(
    value: &str,
    policy: HttpEndpointPolicy,
) -> Result<url::Url, HttpEndpointError> {
    normalize_http_endpoint(value, "/audio/transcriptions", policy)
}

pub fn validate_model(value: &str) -> Result<String, OpenAIHttpAsrProtocolError> {
    let model = value.trim();
    if model.is_empty() || model.len() > 256 || value.chars().any(char::is_control) {
        return Err(OpenAIHttpAsrProtocolError::Model);
    }
    Ok(model.to_owned())
}

/// Map Mimi's source language to the ISO-639-1 language hint expected by
/// `/v1/audio/transcriptions`. Automatic and mixed-language choices omit the hint.
pub fn language_hint(source: SourceLanguage) -> Option<&'static str> {
    match source {
        SourceLanguage::Automatic | SourceLanguage::ChineseEnglishMixed => None,
        SourceLanguage::TraditionalChinese | SourceLanguage::Shanghainese => Some("zh"),
        SourceLanguage::Filipino => Some("tl"),
        other => {
            let raw = other.raw_value();
            let base = raw.split(['-', '_']).next().unwrap_or(raw);
            if matches!(base.len(), 2 | 3) && base.bytes().all(|b| b.is_ascii_lowercase()) {
                Some(base)
            } else {
                None
            }
        }
    }
}

/// Encode mono 16-bit signed little-endian PCM into an in-memory RIFF/WAVE clip.
pub fn encode_wav_pcm16_mono(pcm: &[u8], sample_rate: u32) -> Vec<u8> {
    let data_len = u32::try_from(pcm.len()).unwrap_or(u32::MAX - 36);
    let pcm = &pcm[..data_len as usize];
    let byte_rate = sample_rate.saturating_mul(2);
    let mut wav = Vec::with_capacity(44 + pcm.len());
    wav.extend_from_slice(b"RIFF");
    wav.extend_from_slice(&data_len.saturating_add(36).to_le_bytes());
    wav.extend_from_slice(b"WAVE");
    wav.extend_from_slice(b"fmt ");
    wav.extend_from_slice(&16_u32.to_le_bytes()); // PCM chunk size
    wav.extend_from_slice(&1_u16.to_le_bytes()); // PCM format
    wav.extend_from_slice(&1_u16.to_le_bytes()); // mono
    wav.extend_from_slice(&sample_rate.to_le_bytes());
    wav.extend_from_slice(&byte_rate.to_le_bytes());
    wav.extend_from_slice(&2_u16.to_le_bytes()); // block align
    wav.extend_from_slice(&16_u16.to_le_bytes()); // bits per sample
    wav.extend_from_slice(b"data");
    wav.extend_from_slice(&data_len.to_le_bytes());
    wav.extend_from_slice(pcm);
    wav
}

/// Fixed 500 ms silent clip for explicit connection checks. Never captures user audio.
pub fn probe_silence_wav() -> Vec<u8> {
    encode_wav_pcm16_mono(&vec![0u8; PROBE_SILENCE_PCM_BYTES], PCM_SAMPLE_RATE)
}

/// Build an RFC 7578 `multipart/form-data` request body for `/audio/transcriptions`.
pub fn encode_multipart_request(
    boundary: &str,
    wav: &[u8],
    model: &str,
    language: Option<&str>,
) -> Vec<u8> {
    let mut body = Vec::with_capacity(wav.len() + 512);
    let push_field = |buf: &mut Vec<u8>, name: &str, value: &str| {
        buf.extend_from_slice(b"--");
        buf.extend_from_slice(boundary.as_bytes());
        buf.extend_from_slice(b"\r\nContent-Disposition: form-data; name=\"");
        buf.extend_from_slice(name.as_bytes());
        buf.extend_from_slice(b"\"\r\n\r\n");
        buf.extend_from_slice(value.as_bytes());
        buf.extend_from_slice(b"\r\n");
    };
    push_field(&mut body, "model", model);
    push_field(&mut body, "response_format", "json");
    // This file API accepts an array instead of the legacy scalar. Keep custom
    // and saved legacy model IDs on their original wire format.
    if model == "gpt-transcribe" {
        if let Some(code) = iso_639_1_hint(language) {
            push_field(&mut body, "languages[]", code);
        }
    } else if let Some(language) = language {
        push_field(&mut body, "language", language);
    }
    body.extend_from_slice(b"--");
    body.extend_from_slice(boundary.as_bytes());
    body.extend_from_slice(
        b"\r\nContent-Disposition: form-data; name=\"file\"; filename=\"speech.wav\"\r\nContent-Type: audio/wav\r\n\r\n",
    );
    body.extend_from_slice(wav);
    body.extend_from_slice(b"\r\n--");
    body.extend_from_slice(boundary.as_bytes());
    body.extend_from_slice(b"--\r\n");
    body
}

/// OpenRouter documents `/audio/transcriptions` as JSON with base64 audio.
/// Its realtime API is a separate alpha surface and is not used here.
pub fn uses_openrouter_json_body(endpoint: &url::Url) -> bool {
    let Some(host) = endpoint.host_str() else {
        return false;
    };
    let host = host.trim_end_matches('.').to_ascii_lowercase();
    host == "openrouter.ai" || host.ends_with(".openrouter.ai")
}

/// For APIs that require ISO-639-1 hints, longer catalog codes
/// such as `yue` are omitted so the service can detect the language instead of
/// rejecting the request.
fn iso_639_1_hint(language: Option<&str>) -> Option<&str> {
    language.filter(|code| code.len() == 2 && code.bytes().all(|byte| byte.is_ascii_lowercase()))
}

/// Build the JSON body OpenRouter accepts: `{ model, input_audio: { data, format }, language? }`.
pub fn encode_openrouter_json_request(
    wav: &[u8],
    model: &str,
    language: Option<&str>,
) -> Result<Vec<u8>, OpenAIHttpAsrProtocolError> {
    let mut body = serde_json::json!({
        "model": model,
        "input_audio": {
            "data": base64::engine::general_purpose::STANDARD.encode(wav),
            "format": "wav",
        },
    });
    if let Some(language) = iso_639_1_hint(language) {
        body["language"] = Value::String(language.to_owned());
    }
    serde_json::to_vec(&body).map_err(|_| OpenAIHttpAsrProtocolError::Audio)
}

/// Model discovery URL for an OpenAI-compatible transcription endpoint.
/// OpenRouter exposes a dedicated STT catalog; other services use `/models`.
pub fn model_catalog_url(endpoint: &url::Url) -> url::Url {
    let mut url = endpoint.clone();
    let path = url.path().trim_end_matches('/');
    let base = path.strip_suffix("/audio/transcriptions").unwrap_or(path);
    let suffix = if uses_openrouter_json_body(endpoint) {
        "/audio/transcriptions/models"
    } else {
        "/models"
    };
    url.set_path(&format!("{base}{suffix}"));
    url
}

fn filtered_model_catalog_host(host: &str) -> bool {
    matches!(
        host,
        "api.openai.com" | "api.groq.com" | "api.siliconflow.cn" | "api.siliconflow.com"
    )
}

fn is_likely_transcription_model(id: &str) -> bool {
    let id = id.to_ascii_lowercase();
    [
        "whisper",
        "transcribe",
        "sensevoice",
        "sense-voice",
        "asr",
        "speech-to-text",
        "speech_to_text",
        "parakeet",
    ]
    .iter()
    .any(|needle| id.contains(needle))
}

/// Parse a transcription model list from `/models` or OpenRouter's dedicated
/// STT catalog. Known cloud providers filter out chat and embedding models;
/// unknown/custom gateways keep the service's own list intact.
pub fn parse_model_catalog(
    endpoint: &url::Url,
    bytes: &[u8],
) -> Result<Vec<String>, OpenAIHttpAsrProtocolError> {
    if bytes.len() > MAX_MODEL_CATALOG_BYTES {
        return Err(OpenAIHttpAsrProtocolError::Response);
    }
    let value: Value =
        serde_json::from_slice(bytes).map_err(|_| OpenAIHttpAsrProtocolError::Response)?;
    if value.get("error").is_some_and(|error| !error.is_null()) {
        return Err(OpenAIHttpAsrProtocolError::Response);
    }
    let data = value
        .get("data")
        .or_else(|| value.get("models"))
        .unwrap_or(&value)
        .as_array()
        .ok_or(OpenAIHttpAsrProtocolError::Response)?;
    let host = endpoint
        .host_str()
        .unwrap_or_default()
        .trim_end_matches('.');
    let filter = filtered_model_catalog_host(host);
    let openrouter = uses_openrouter_json_body(endpoint);
    let mut models = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for item in data {
        // Some compatible gateways return a flat array of IDs. A display
        // name is not an ID and must not be sent as the transcription model.
        let Some(raw) = item.as_str().or_else(|| item.get("id")?.as_str()) else {
            continue;
        };
        let Ok(id) = validate_model(raw) else {
            continue;
        };
        if !seen.insert(raw.trim())
            || (filter && !is_likely_transcription_model(&id))
            || (openrouter && id == super::elevenlabs_scribe::MODEL)
        {
            continue;
        }
        models.push(id);
    }
    if !data.is_empty() && seen.is_empty() {
        return Err(OpenAIHttpAsrProtocolError::Response);
    }
    Ok(models)
}

/// Decode a JSON transcription response (`{"text": "..."}`). Empty trimmed text
/// is valid (for example, silent segments or connection checks).
pub fn decode_response(bytes: &[u8]) -> Result<String, OpenAIHttpAsrProtocolError> {
    if bytes.len() > MAX_RESPONSE_BYTES {
        return Err(OpenAIHttpAsrProtocolError::Response);
    }
    let value: Value =
        serde_json::from_slice(bytes).map_err(|_| OpenAIHttpAsrProtocolError::Response)?;
    let object = value
        .as_object()
        .ok_or(OpenAIHttpAsrProtocolError::Response)?;
    if object.contains_key("error") && !object.contains_key("text") {
        return Err(OpenAIHttpAsrProtocolError::Response);
    }
    let text = object
        .get("text")
        .and_then(Value::as_str)
        .ok_or(OpenAIHttpAsrProtocolError::Response)?;
    if !subtitle_text_within_limit(text) {
        return Err(OpenAIHttpAsrProtocolError::Response);
    }
    Ok(text.trim().to_owned())
}

/// Bounded local RMS VAD segmenter for 16 kHz mono PCM16.
/// Retains at most 500 ms of pre-roll plus the active utterance up to 8 s.
#[derive(Default)]
pub struct HttpAudioSegmenter {
    frame: Vec<u8>,
    preroll: VecDeque<Vec<u8>>,
    active: bool,
    segment_pcm: Vec<u8>,
    voiced_frames: usize,
    silence_frames: usize,
    turn_frames: usize,
}

impl HttpAudioSegmenter {
    pub fn is_active(&self) -> bool {
        self.active
    }

    pub fn push(&mut self, pcm: &[u8]) -> Result<Vec<Vec<u8>>, OpenAIHttpAsrProtocolError> {
        if pcm.len() > MAX_PCM_CHUNK_BYTES || !pcm.len().is_multiple_of(2) {
            return Err(OpenAIHttpAsrProtocolError::Audio);
        }
        let mut segments = Vec::new();
        for part in pcm.chunks(VAD_FRAME_BYTES) {
            let mut remaining = part;
            while !remaining.is_empty() {
                let count = remaining.len().min(VAD_FRAME_BYTES - self.frame.len());
                self.frame.extend_from_slice(&remaining[..count]);
                remaining = &remaining[count..];
                if self.frame.len() == VAD_FRAME_BYTES {
                    let frame = std::mem::take(&mut self.frame);
                    self.push_frame(frame, &mut segments);
                }
            }
        }
        Ok(segments)
    }

    fn push_frame(&mut self, frame: Vec<u8>, segments: &mut Vec<Vec<u8>>) {
        let voiced = is_voiced(&frame);
        if !self.active {
            self.preroll.push_back(frame);
            while self.preroll.len() > PREROLL_FRAMES {
                self.preroll.pop_front();
            }
            if !voiced {
                return;
            }
            self.active = true;
            self.turn_frames = self.preroll.len();
            self.voiced_frames = 1;
            self.silence_frames = 0;
            self.segment_pcm.clear();
            while let Some(pre) = self.preroll.pop_front() {
                self.segment_pcm.extend_from_slice(&pre);
            }
            return;
        }
        self.segment_pcm.extend_from_slice(&frame);
        self.turn_frames += 1;
        if voiced {
            self.voiced_frames += 1;
            self.silence_frames = 0;
        } else {
            self.silence_frames += 1;
        }
        if self.silence_frames >= SILENCE_FRAMES || self.turn_frames >= MAX_SEGMENT_FRAMES {
            if let Some(segment) = self.take_segment() {
                segments.push(segment);
            }
        }
    }

    /// Flush any active speech segment on stop or capture idle timeout.
    pub fn finish(&mut self) -> Option<Vec<u8>> {
        if !self.active && is_voiced(&self.frame) {
            self.active = true;
            self.voiced_frames = 1;
            while let Some(pre) = self.preroll.pop_front() {
                self.segment_pcm.extend_from_slice(&pre);
            }
        }
        let segment = if self.active {
            if !self.frame.is_empty() {
                if is_voiced(&self.frame) {
                    self.voiced_frames += 1;
                }
                self.segment_pcm.extend_from_slice(&self.frame);
            }
            self.take_segment()
        } else {
            None
        };
        self.reset();
        segment
    }

    pub fn reset(&mut self) {
        self.frame.clear();
        self.preroll.clear();
        self.active = false;
        self.segment_pcm.clear();
        self.voiced_frames = 0;
        self.silence_frames = 0;
        self.turn_frames = 0;
    }

    fn take_segment(&mut self) -> Option<Vec<u8>> {
        let mut pcm = std::mem::take(&mut self.segment_pcm);
        let voiced_frames = self.voiced_frames;
        self.active = false;
        self.voiced_frames = 0;
        self.silence_frames = 0;
        self.turn_frames = 0;
        if voiced_frames < MIN_VOICED_FRAMES || pcm.is_empty() {
            return None;
        }
        if pcm.len() < MIN_WAV_PCM_BYTES {
            pcm.resize(MIN_WAV_PCM_BYTES, 0);
        }
        Some(pcm)
    }
}

fn is_voiced(pcm: &[u8]) -> bool {
    let count = pcm.len() / 2;
    if count == 0 {
        return false;
    }
    let squares: u64 = pcm
        .as_chunks::<2>()
        .0
        .iter()
        .map(|sample| {
            let value = i64::from(i16::from_le_bytes([sample[0], sample[1]]));
            (value * value) as u64
        })
        .sum();
    squares / count as u64 >= VOICE_MEAN_SQUARE
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pcm(frames: usize, amplitude: i16) -> Vec<u8> {
        amplitude
            .to_le_bytes()
            .into_iter()
            .cycle()
            .take(frames * VAD_FRAME_BYTES)
            .collect()
    }

    #[test]
    fn http_transcription_endpoints_complete_path_and_enforce_tls_policy() {
        for (input, expected) in [
            (
                "https://api.groq.com/openai/v1",
                "https://api.groq.com/openai/v1/audio/transcriptions",
            ),
            (
                "https://api.siliconflow.cn/v1/",
                "https://api.siliconflow.cn/v1/audio/transcriptions",
            ),
            (
                "https://relay.example.com/v1/audio/transcriptions",
                "https://relay.example.com/v1/audio/transcriptions",
            ),
            (
                "http://127.0.0.1:8000/v1",
                "http://127.0.0.1:8000/v1/audio/transcriptions",
            ),
            (
                "http://localhost:8000",
                "http://localhost:8000/audio/transcriptions",
            ),
        ] {
            assert_eq!(endpoint(input).unwrap().as_str(), expected);
        }
        for rejected in [
            "http://relay.example.com/v1",
            "wss://relay.example.com/v1",
            "https://user:pass@relay.example.com/v1",
            "https://relay.example.com/v1?key=1",
            "https://relay.example.com/v1#frag",
            "",
        ] {
            assert_eq!(
                endpoint(rejected),
                Err(OpenAIHttpAsrProtocolError::Endpoint)
            );
        }
    }

    #[test]
    fn file_transcription_uses_only_the_language_field_for_the_selected_model() {
        let encode = |model, lang| {
            String::from_utf8(encode_multipart_request("test", &[], model, lang)).unwrap()
        };
        let file = encode("gpt-transcribe", Some("en"));
        assert!(file.contains("name=\"languages[]\"\r\n\r\nen\r\n"));
        assert!(!file.contains("name=\"language\""));
        for hint in [None, Some("yue")] {
            assert!(!encode("gpt-transcribe", hint).contains("name=\"language"));
        }
        for legacy in [
            "gpt-4o-mini-transcribe",
            "whisper-1",
            "custom/gpt-transcribe",
        ] {
            let request = encode(legacy, Some("en"));
            assert!(request.contains("name=\"language\"\r\n\r\nen\r\n"));
            assert!(!request.contains("languages[]"));
        }
    }

    #[test]
    fn wav_and_multipart_encoding_produce_valid_headers_and_parts() {
        let wav = probe_silence_wav();
        assert_eq!(&wav[0..4], b"RIFF");
        assert_eq!(&wav[8..12], b"WAVE");
        assert_eq!(&wav[24..28], &16_000_u32.to_le_bytes());
        assert_eq!(wav.len(), 44 + PROBE_SILENCE_PCM_BYTES);

        let body =
            encode_multipart_request("mimi-test-boundary", &wav, "whisper-large-v3", Some("en"));
        let text = String::from_utf8_lossy(&body);
        assert!(text.contains("name=\"model\"\r\n\r\nwhisper-large-v3\r\n"));
        assert!(text.contains("name=\"response_format\"\r\n\r\njson\r\n"));
        assert!(text.contains("name=\"language\"\r\n\r\nen\r\n"));
        assert!(text
            .contains("name=\"file\"; filename=\"speech.wav\"\r\nContent-Type: audio/wav\r\n\r\n"));
        assert!(text.ends_with("--mimi-test-boundary--\r\n"));
    }

    #[test]
    fn openrouter_uses_json_base64_audio_and_other_hosts_stay_multipart() {
        let openrouter = endpoint("https://openrouter.ai/api/v1").unwrap();
        assert_eq!(
            openrouter.as_str(),
            "https://openrouter.ai/api/v1/audio/transcriptions"
        );
        assert!(uses_openrouter_json_body(&openrouter));
        assert!(uses_openrouter_json_body(
            &endpoint("https://OpenRouter.ai./api/v1/audio/transcriptions").unwrap()
        ));
        assert!(!uses_openrouter_json_body(
            &endpoint("https://api.groq.com/openai/v1").unwrap()
        ));
        assert!(!uses_openrouter_json_body(
            &endpoint("https://notopenrouter.ai/v1").unwrap()
        ));

        let wav = encode_wav_pcm16_mono(&[0, 0, 1, 0], PCM_SAMPLE_RATE);
        let body = encode_openrouter_json_request(&wav, "openai/whisper-1", Some("zh")).unwrap();
        let value: Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(value["model"], "openai/whisper-1");
        assert_eq!(value["language"], "zh");
        assert_eq!(value["input_audio"]["format"], "wav");
        let audio = value["input_audio"]["data"].as_str().unwrap();
        assert!(!audio.starts_with("data:"));
        assert_eq!(
            base64::engine::general_purpose::STANDARD
                .decode(audio)
                .unwrap(),
            wav
        );
        let without_language =
            encode_openrouter_json_request(&wav, "elevenlabs/scribe-v2", None).unwrap();
        let omitted: Value = serde_json::from_slice(&without_language).unwrap();
        assert!(omitted.get("language").is_none());
        let cantonese =
            encode_openrouter_json_request(&wav, "openai/whisper-1", Some("yue")).unwrap();
        let detected: Value = serde_json::from_slice(&cantonese).unwrap();
        assert!(detected.get("language").is_none());
        assert_eq!(detected["input_audio"]["format"], "wav");
        assert!(detected["input_audio"]["data"]
            .as_str()
            .unwrap()
            .starts_with("UklGR"));
    }

    #[test]
    fn response_decoder_accepts_empty_and_valid_text_and_rejects_errors_or_html() {
        assert_eq!(
            decode_response(br#"{"text":"  hello world  "}"#).unwrap(),
            "hello world"
        );
        assert_eq!(decode_response(br#"{"text":""}"#).unwrap(), "");
        assert!(decode_response(br#"{"error":{"message":"bad key"}}"#).is_err());
        assert!(decode_response(b"<html>502 Bad Gateway</html>").is_err());
        assert!(decode_response(&vec![b' '; MAX_RESPONSE_BYTES + 1]).is_err());
    }

    #[test]
    fn segmenter_filters_short_clicks_commits_speech_on_silence_and_caps_at_eight_seconds() {
        let mut seg = HttpAudioSegmenter::default();
        // Short click (< MIN_VOICED_FRAMES) followed by silence is dropped.
        assert!(seg.push(&pcm(3, 3000)).unwrap().is_empty());
        assert!(seg.push(&pcm(SILENCE_FRAMES, 0)).unwrap().is_empty());
        assert!(!seg.is_active());

        // Real utterance commits after trailing silence.
        assert!(seg.push(&pcm(15, 3000)).unwrap().is_empty());
        assert!(seg.is_active());
        let committed = seg.push(&pcm(SILENCE_FRAMES, 0)).unwrap();
        assert_eq!(committed.len(), 1);
        assert!(!seg.is_active());

        // Continuous speech commits at MAX_SEGMENT_FRAMES.
        let mut count = 0;
        for _ in 0..MAX_SEGMENT_FRAMES {
            count += seg.push(&pcm(1, 3000)).unwrap().len();
        }
        assert_eq!(count, 1);
    }

    #[test]
    fn language_hints_normalize_regional_variants_and_omit_auto() {
        assert_eq!(language_hint(SourceLanguage::Automatic), None);
        assert_eq!(language_hint(SourceLanguage::ChineseEnglishMixed), None);
        assert_eq!(language_hint(SourceLanguage::English), Some("en"));
        assert_eq!(language_hint(SourceLanguage::AmericanEnglish), Some("en"));
        assert_eq!(
            language_hint(SourceLanguage::TraditionalChinese),
            Some("zh")
        );
        assert_eq!(
            language_hint(SourceLanguage::BrazilianPortuguese),
            Some("pt")
        );
    }

    #[test]
    fn catalogs_never_fall_back_to_chat_or_realtime_models() {
        for host in [
            "api.openai.com",
            "api.groq.com",
            "api.siliconflow.cn",
            "api.siliconflow.com",
        ] {
            let cloud = endpoint(&format!("https://{host}/v1")).unwrap();
            assert!(
                parse_model_catalog(&cloud, br#"{"data":[{"id":"gpt-4o"},"embedding"]}"#)
                    .unwrap()
                    .is_empty()
            );
        }
        assert_eq!(
            parse_model_catalog(
                &openrouter_endpoint(),
                br#"{"data":["elevenlabs/scribe-v3-live","elevenlabs/scribe-v2"]}"#
            )
            .unwrap(),
            ["elevenlabs/scribe-v2"]
        );
        let local = endpoint("http://localhost:9000/prefix/v1/audio/transcriptions/").unwrap();
        assert_eq!(model_catalog_url(&local).path(), "/prefix/v1/models");
        assert_eq!(
            parse_model_catalog(
                &local,
                br#"{"models":[" custom ",{"id":"custom"},"bad\nname",null,{"id":"other"}]}"#
            )
            .unwrap(),
            ["custom", "other"]
        );
        assert_eq!(
            parse_model_catalog(&local, br#"["a","b"]"#).unwrap(),
            ["a", "b"]
        );
        for malformed in [
            br#"{"data":[{"name":"display only"}]}"#.as_slice(),
            br#"{"error":"failure","data":[]}"#,
            br#"{"data":["\tbad"]}"#,
        ] {
            assert!(parse_model_catalog(&local, malformed).is_err());
        }
    }

    #[test]
    fn model_catalog_urls_and_filtering_follow_transcription_services() {
        let openrouter = endpoint("https://openrouter.ai/api/v1").unwrap();
        assert_eq!(
            model_catalog_url(&openrouter).as_str(),
            "https://openrouter.ai/api/v1/audio/transcriptions/models"
        );
        let openai = endpoint("https://api.openai.com/v1").unwrap();
        assert_eq!(
            model_catalog_url(&openai).as_str(),
            "https://api.openai.com/v1/models"
        );
        let groq = endpoint("https://api.groq.com/openai/v1").unwrap();
        assert_eq!(
            model_catalog_url(&groq).as_str(),
            "https://api.groq.com/openai/v1/models"
        );
        let local = endpoint("http://127.0.0.1:8000/v1").unwrap();
        assert_eq!(
            model_catalog_url(&local).as_str(),
            "http://127.0.0.1:8000/v1/models"
        );

        let catalog = br#"{"data":[{"id":"whisper-1"},{"id":"gpt-4o"},{"id":"gpt-4o-mini-transcribe"},{"id":"whisper-1"},{"id":"FunAudioLLM/SenseVoiceSmall"}]}"#;
        assert_eq!(
            parse_model_catalog(&openai, catalog).unwrap(),
            vec![
                "whisper-1".to_owned(),
                "gpt-4o-mini-transcribe".to_owned(),
                "FunAudioLLM/SenseVoiceSmall".to_owned()
            ]
        );
        assert_eq!(
            parse_model_catalog(
                &groq,
                br#"{"data":[{"id":"whisper-large-v3-turbo"},{"id":"openai/gpt-oss-20b"}]}"#
            )
            .unwrap(),
            vec!["whisper-large-v3-turbo".to_owned()]
        );
        assert_eq!(
            parse_model_catalog(
                &openrouter,
                br#"{"data":[{"id":"openai/whisper-1"},{"id":"deepgram/nova-3"}]}"#
            )
            .unwrap(),
            vec!["openai/whisper-1".to_owned(), "deepgram/nova-3".to_owned()]
        );
        assert_eq!(
            parse_model_catalog(&local, br#"{"data":[{"id":"my-custom-model"}]}"#).unwrap(),
            vec!["my-custom-model".to_owned()]
        );
        assert!(parse_model_catalog(&local, br#"{"data":[]}"#)
            .unwrap()
            .is_empty());
        assert!(parse_model_catalog(&local, b"not json").is_err());
    }
}
