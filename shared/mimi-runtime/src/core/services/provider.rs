//! Provider identity, route modes, and text translation selection.
//!
//! Profiles contain display metadata only. Credentials deliberately live in
//! a private local file and must never be serialized with a profile.

mod capabilities;
mod profile;
#[cfg(test)]
mod tests;

pub use capabilities::{
    realtime_asr_capabilities, xai_asr_capabilities, ProviderCapabilities, ProviderPreferences,
};
pub use profile::{
    CustomSpeechLanguagesPatch, ProfileLanguagePreset, ProfileLanguagePresetPatch, ServiceProfile,
    ServiceProfileError, TextTranslationName,
};

use serde::{Deserialize, Serialize};
use std::fmt;

pub const DEFAULT_ALIBABA_PROFILE_ID: &str = "alibaba-default";
pub const DEFAULT_XAI_TEXT_MODEL: &str = "grok-4.3";
pub const XAI_TEXT_ENDPOINT: &str = "https://api.x.ai/v1/chat/completions";
pub const DEFAULT_OPENAI_ASR_MODEL: &str = "gpt-live-transcribe";
pub const MAXIMUM_SPEECH_MODEL_OVERRIDE_LENGTH: usize = 128;

pub fn default_xai_text_model() -> String {
    DEFAULT_XAI_TEXT_MODEL.to_owned()
}

/// Optional user-specified model overrides for built-in speech protocols.
/// Absent/empty values keep the runtime's built-in default model.
/// Keeping translation, recognition, and source-transcription overrides separate
/// preserves every selection when switching between simultaneous and ASR+MT modes.
#[derive(Debug, Default, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SpeechModelOverrides {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub translation: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub recognition: Option<String>,
    /// Simultaneous-session source audio transcription sub-model (e.g. OpenAI
    /// `gpt-realtime-whisper` or xAI `grok-transcribe`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_transcription: Option<String>,
}

impl SpeechModelOverrides {
    pub fn is_empty(&self) -> bool {
        self.translation.is_none()
            && self.recognition.is_none()
            && self.source_transcription.is_none()
    }
}

pub fn speech_model_override_is_valid(model: &str) -> bool {
    !model.is_empty()
        && model.len() <= MAXIMUM_SPEECH_MODEL_OVERRIDE_LENGTH
        && model
            .as_bytes()
            .first()
            .is_some_and(u8::is_ascii_alphanumeric)
        && model
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.'))
}

/// OpenRouter model slugs are namespaced (`provider/model`), unlike the
/// built-in providers' single-segment override names.
pub fn speech_model_override_is_valid_for(provider: ProviderKind, model: &str) -> bool {
    speech_model_override_is_valid(model)
        || (provider == ProviderKind::OpenRouterRealtime
            && !model.is_empty()
            && model.len() <= MAXIMUM_SPEECH_MODEL_OVERRIDE_LENGTH
            && model
                .as_bytes()
                .first()
                .is_some_and(u8::is_ascii_alphanumeric)
            && model.bytes().all(|byte| {
                byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.' | b'/')
            }))
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct InvalidSpeechModelOverride;

pub fn normalize_speech_model_override(
    raw: Option<&str>,
) -> Result<Option<String>, InvalidSpeechModelOverride> {
    let Some(value) = raw else {
        return Ok(None);
    };
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if !speech_model_override_is_valid(trimmed) {
        return Err(InvalidSpeechModelOverride);
    }
    Ok(Some(trimmed.to_owned()))
}

pub fn normalize_speech_model_override_for(
    provider: ProviderKind,
    raw: Option<&str>,
) -> Result<Option<String>, InvalidSpeechModelOverride> {
    let Some(value) = raw else {
        return Ok(None);
    };
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if !speech_model_override_is_valid_for(provider, trimmed) {
        return Err(InvalidSpeechModelOverride);
    }
    Ok(Some(trimmed.to_owned()))
}

/// Missing metadata preserves the existing integrated translation route.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SpeechTranslationMode {
    #[default]
    #[serde(rename = "simultaneous")]
    Simultaneous,
    #[serde(rename = "asrMt")]
    AsrMt,
}

/// Missing metadata preserves the historical turn-based Voice route.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum XAISpeechMode {
    #[default]
    #[serde(rename = "voice")]
    Voice,
    #[serde(rename = "asrMt")]
    AsrMt,
}

/// Experimental integrated audio routes; absent metadata keeps the ASR + MT chain.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AlibabaRealtimeMode {
    #[default]
    // Retire the short-lived Omni experiment without breaking its saved catalog.
    #[serde(rename = "disabled", alias = "omni")]
    Disabled,
    #[serde(rename = "liveTranslate")]
    LiveTranslate,
}

pub fn alibaba_workspace_id_is_valid(workspace: &str) -> bool {
    !workspace.is_empty()
        && workspace.len() <= 63
        && workspace
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')
        && workspace
            .as_bytes()
            .first()
            .is_some_and(u8::is_ascii_alphanumeric)
        && workspace
            .as_bytes()
            .last()
            .is_some_and(u8::is_ascii_alphanumeric)
}

impl AlibabaRealtimeMode {
    pub const fn model_name(self) -> Option<&'static str> {
        match self {
            Self::Disabled => None,
            Self::LiveTranslate => Some("qwen3.8-livetranslate-flash-realtime"),
        }
    }
}

/// A stable identifier used in settings JSON and provider-scoped keychain
/// account names. The serde values are part of the frontend contract.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum ProviderKind {
    #[default]
    #[serde(rename = "alibabaCloud")]
    AlibabaCloud,
    #[serde(rename = "openAIRealtime")]
    OpenAIRealtime,
    #[serde(rename = "googleGeminiLive")]
    GoogleGeminiLive,
    #[serde(rename = "azureOpenAIRealtime")]
    AzureOpenAIRealtime,
    #[serde(rename = "volcanoEngine")]
    VolcanoEngine,
    #[serde(rename = "tencentCloud")]
    TencentCloud,
    #[serde(rename = "baiduTranslate")]
    BaiduTranslate,
    #[serde(rename = "xAIRealtime")]
    XAIRealtime,
    #[serde(rename = "deepLX")]
    DeepLX,
    #[serde(rename = "customDashScopeASR")]
    CustomDashScopeASR,
    #[serde(rename = "customOpenAIASR")]
    CustomOpenAIASR,
    #[serde(rename = "customOpenAIHttpASR")]
    CustomOpenAIHttpASR,
    #[serde(rename = "openRouter")]
    OpenRouter,
    #[serde(rename = "openRouterRealtime")]
    OpenRouterRealtime,
    #[serde(rename = "openRouterRealtimeAsr")]
    OpenRouterRealtimeAsr,
    #[serde(rename = "appleSpeech")]
    AppleSpeech,
}

impl ProviderKind {
    pub const fn wire_value(self) -> &'static str {
        match self {
            Self::AlibabaCloud => "alibabaCloud",
            Self::OpenAIRealtime => "openAIRealtime",
            Self::GoogleGeminiLive => "googleGeminiLive",
            Self::AzureOpenAIRealtime => "azureOpenAIRealtime",
            Self::VolcanoEngine => "volcanoEngine",
            Self::TencentCloud => "tencentCloud",
            Self::BaiduTranslate => "baiduTranslate",
            Self::XAIRealtime => "xAIRealtime",
            Self::DeepLX => "deepLX",
            Self::CustomDashScopeASR => "customDashScopeASR",
            Self::CustomOpenAIASR => "customOpenAIASR",
            Self::CustomOpenAIHttpASR => "customOpenAIHttpASR",
            Self::OpenRouter => "openRouter",
            Self::OpenRouterRealtime => "openRouterRealtime",
            Self::OpenRouterRealtimeAsr => "openRouterRealtimeAsr",
            Self::AppleSpeech => "appleSpeech",
        }
    }

    pub const fn display_name(self) -> &'static str {
        match self {
            Self::AlibabaCloud => "Alibaba Cloud",
            Self::OpenAIRealtime => "OpenAI Realtime",
            Self::GoogleGeminiLive => "Google Gemini",
            Self::AzureOpenAIRealtime => "Azure OpenAI",
            Self::VolcanoEngine => "Volcano Engine",
            Self::TencentCloud => "Tencent Cloud",
            Self::BaiduTranslate => "Baidu Translate",
            Self::XAIRealtime => "xAI Grok",
            Self::DeepLX => "DeepLX (Audio 3.0 ASR)",
            Self::CustomDashScopeASR => "Custom DashScope ASR",
            Self::CustomOpenAIASR => "Custom OpenAI ASR",
            Self::CustomOpenAIHttpASR => "Custom OpenAI HTTP ASR",
            Self::OpenRouter => "OpenRouter",
            Self::OpenRouterRealtime => "OpenRouter Realtime",
            Self::OpenRouterRealtimeAsr => "OpenRouter Realtime ASR",
            Self::AppleSpeech => "Apple Speech",
        }
    }

    pub const fn supports_speech_translation_mode(self) -> bool {
        matches!(
            self,
            Self::OpenAIRealtime | Self::GoogleGeminiLive | Self::AzureOpenAIRealtime
        )
    }

    pub const fn is_custom_speech(self) -> bool {
        matches!(
            self,
            Self::CustomDashScopeASR
                | Self::CustomOpenAIASR
                | Self::CustomOpenAIHttpASR
                | Self::OpenRouter
        )
    }

    /// Standalone OpenAI-compatible HTTP transcription. OpenRouter uses the
    /// same runtime with a fixed official endpoint and JSON request body.
    pub const fn is_openai_http_asr(self) -> bool {
        matches!(self, Self::CustomOpenAIHttpASR | Self::OpenRouter)
    }

    pub const fn is_standalone_asr(self) -> bool {
        self.is_custom_speech() || matches!(self, Self::AppleSpeech | Self::OpenRouterRealtimeAsr)
    }

    pub const fn supports_text_translation(self) -> bool {
        matches!(self, Self::AlibabaCloud | Self::DeepLX) || self.is_standalone_asr()
    }

    pub const fn uses_api_key_only(self) -> bool {
        matches!(
            self,
            Self::AlibabaCloud
                | Self::OpenAIRealtime
                | Self::GoogleGeminiLive
                | Self::VolcanoEngine
                | Self::XAIRealtime
                | Self::OpenRouterRealtime
                | Self::OpenRouterRealtimeAsr
        )
    }

    /// The three OpenRouter modes are separate providers because each one has
    /// its own wire protocol. An existing profile may switch between them.
    pub const fn is_openrouter_family(self) -> bool {
        matches!(
            self,
            Self::OpenRouter | Self::OpenRouterRealtimeAsr | Self::OpenRouterRealtime
        )
    }

    pub const fn default_translation_model(self) -> Option<&'static str> {
        use crate::core::protocols::realtime::{
            gemini_live::GeminiLiveEndpoint, openai_realtime::OpenAIRealtimeEndpoint,
            openai_realtime::OpenRouterRealtimeEndpoint, tencent_cloud::TencentCloudEndpoint,
            xai_realtime::XAIRealtimeEndpoint,
        };
        match self {
            Self::GoogleGeminiLive => Some(GeminiLiveEndpoint::MODEL),
            Self::OpenAIRealtime => Some(OpenAIRealtimeEndpoint::MODEL),
            Self::OpenRouterRealtime => Some(OpenRouterRealtimeEndpoint::OPENROUTER_MODEL),
            Self::AlibabaCloud => AlibabaRealtimeMode::LiveTranslate.model_name(),
            Self::XAIRealtime => Some(XAIRealtimeEndpoint::MODEL),
            Self::TencentCloud => Some(TencentCloudEndpoint::TRANSLATION_MODEL),
            _ => None,
        }
    }

    pub const fn default_recognition_model(self) -> Option<&'static str> {
        use crate::core::protocols::recognition::{
            audio3::Audio3ASREndpoint, elevenlabs_scribe, gemini_transcribe, xai_stt,
        };
        match self {
            Self::GoogleGeminiLive => Some(gemini_transcribe::MODEL),
            Self::OpenAIRealtime => Some(DEFAULT_OPENAI_ASR_MODEL),
            Self::AlibabaCloud | Self::DeepLX => Some(Audio3ASREndpoint::MODEL),
            Self::XAIRealtime => Some(xai_stt::MODEL),
            Self::OpenRouterRealtimeAsr => Some(elevenlabs_scribe::MODEL),
            _ => None,
        }
    }

    pub const fn default_source_transcription_model(self) -> Option<&'static str> {
        use crate::core::protocols::realtime::{
            openai_realtime::OpenAIRealtimeEndpoint, xai_realtime::XAIRealtimeEndpoint,
        };
        match self {
            Self::OpenAIRealtime => Some(OpenAIRealtimeEndpoint::SOURCE_TRANSCRIPTION_MODEL),
            Self::XAIRealtime => Some(XAIRealtimeEndpoint::TRANSCRIPTION_MODEL),
            _ => None,
        }
    }

    pub const fn supports_translation_model_override(self) -> bool {
        self.default_translation_model().is_some()
    }

    pub const fn supports_recognition_model_override(self) -> bool {
        self.default_recognition_model().is_some() && !matches!(self, Self::OpenRouterRealtimeAsr)
    }

    pub const fn supports_source_transcription_model_override(self) -> bool {
        self.default_source_transcription_model().is_some()
    }

    pub const fn supports_qwen_mt_model_override(self) -> bool {
        matches!(self, Self::AlibabaCloud)
    }

    /// Built-in cloud providers that support an optional custom base API endpoint
    /// (reverse proxy or compatible gateway). Blank uses the official default.
    pub const fn supports_speech_endpoint_override(self) -> bool {
        matches!(
            self,
            Self::OpenAIRealtime
                | Self::GoogleGeminiLive
                | Self::XAIRealtime
                | Self::AlibabaCloud
                | Self::DeepLX
        )
    }

    pub const fn default_speech_endpoint_base(self) -> Option<&'static str> {
        match self {
            Self::OpenAIRealtime => Some("https://api.openai.com"),
            Self::GoogleGeminiLive => Some("https://generativelanguage.googleapis.com"),
            Self::XAIRealtime => Some("https://api.x.ai"),
            Self::AlibabaCloud | Self::DeepLX => Some("https://dashscope.aliyuncs.com"),
            _ => None,
        }
    }
}

impl fmt::Display for ProviderKind {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(self.display_name())
    }
}

/// Independent text translation for supported speech-recognition chains.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum TextTranslation {
    #[serde(rename = "followService")]
    FollowService,
    #[serde(rename = "xAI")]
    XAI,
    #[serde(rename = "deepL")]
    DeepL,
    #[serde(rename = "deepLX")]
    DeepLX,
    #[serde(rename = "openAICompatible")]
    OpenAICompatible,
    #[serde(rename = "chatMock")]
    ChatMock,
    #[serde(rename = "apple")]
    Apple,
}

impl TextTranslation {
    pub const fn uses_chat_completions(self) -> bool {
        matches!(self, Self::OpenAICompatible | Self::ChatMock | Self::XAI)
    }
}
