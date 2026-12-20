//! Recognition-only clients shared by the bounded text-translation pipeline.

use super::apple_speech_client::AppleSpeechClient;
use super::audio3_client::{Audio3ASRClient, Audio3ASRClientError};
use super::custom_speech_client::{CustomSpeechClient, CustomSpeechClientError};
use super::elevenlabs_scribe_client::{ElevenLabsScribeClient, ElevenLabsScribeClientError};
use super::gemini_transcribe_client::{GeminiTranscribeClient, GeminiTranscribeClientError};
use super::openai_http_asr_client::{OpenAIHttpAsrClient, OpenAIHttpAsrClientError};
use super::xai_stt_client::{XaiSttClient, XaiSttClientError};
use crate::clients::transport::provider_events::ProviderEventSender;
use crate::clients::transport::provider_network::{ProviderNetwork, ProviderNetworkError};
use crate::core::audio::pending_pcm::PendingPcmGate;
use crate::core::models::SourceLanguage;
use crate::core::services::provider::ProviderKind;
use std::time::Duration;
use thiserror::Error;

#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum RecognitionClientError {
    #[error("{0}")]
    Apple(String),
    #[error("{0}")]
    Alibaba(#[from] Audio3ASRClientError),
    #[error("{0}")]
    Custom(#[from] CustomSpeechClientError),
    #[error("{0}")]
    OpenAIHttp(#[from] OpenAIHttpAsrClientError),
    #[error("{0}")]
    Xai(#[from] XaiSttClientError),
    #[error("{0}")]
    Gemini(#[from] GeminiTranscribeClientError),
    #[error("{0}")]
    Scribe(#[from] ElevenLabsScribeClientError),
}

impl RecognitionClientError {
    pub fn is_authentication_failure(&self) -> bool {
        matches!(
            self,
            Self::Custom(CustomSpeechClientError::AuthenticationFailed)
                | Self::OpenAIHttp(OpenAIHttpAsrClientError::AuthenticationFailed)
        ) || matches!(
            self,
            Self::Xai(XaiSttClientError::AuthenticationFailed)
                | Self::Gemini(GeminiTranscribeClientError::AuthenticationFailed)
                | Self::Scribe(ElevenLabsScribeClientError::AuthenticationFailed)
        ) || matches!(self, Self::Alibaba(Audio3ASRClientError::Task(label)) if label.contains(".authentication."))
    }

    pub fn is_timeout(&self) -> bool {
        if matches!(self, Self::Apple(label) if label == "apple_speech_setup_timeout") {
            return true;
        }
        matches!(
            self,
            Self::Gemini(
                GeminiTranscribeClientError::SetupTimeout
                    | GeminiTranscribeClientError::HealthTimeout
            ) | Self::Xai(XaiSttClientError::SetupTimeout | XaiSttClientError::HealthTimeout)
                | Self::Scribe(
                    ElevenLabsScribeClientError::SetupTimeout
                        | ElevenLabsScribeClientError::HealthTimeout
                )
                | Self::Custom(
                    CustomSpeechClientError::SetupTimeout | CustomSpeechClientError::HealthTimeout
                )
                | Self::OpenAIHttp(OpenAIHttpAsrClientError::SetupTimeout)
                | Self::Alibaba(
                    Audio3ASRClientError::ConnectionTimedOut
                        | Audio3ASRClientError::TaskSetupTimedOut
                        | Audio3ASRClientError::HealthCheckTimedOut
                )
        ) || matches!(self, Self::Alibaba(Audio3ASRClientError::Task(label)) if label.contains(".timeout."))
    }

    pub fn is_invalid_configuration(&self) -> bool {
        if matches!(self, Self::Apple(label) if matches!(label.as_str(), "apple_speech_unavailable" | "apple_speech_language_unsupported" | "apple_speech_assets_missing" | "apple_speech_status_failed"))
        {
            return true;
        }
        matches!(
            self,
            Self::Gemini(GeminiTranscribeClientError::UnsupportedLanguage)
                | Self::Xai(XaiSttClientError::UnsupportedLanguage)
                | Self::Scribe(ElevenLabsScribeClientError::UnsupportedLanguage)
                | Self::Custom(
                    CustomSpeechClientError::InvalidEndpoint
                        | CustomSpeechClientError::InvalidModel
                )
                | Self::OpenAIHttp(
                    OpenAIHttpAsrClientError::InvalidEndpoint
                        | OpenAIHttpAsrClientError::InvalidModel
                )
                | Self::Alibaba(
                    Audio3ASRClientError::InvalidCustomEndpoint
                        | Audio3ASRClientError::InvalidCustomModel
                )
        )
    }

    pub fn is_missing_credentials(&self) -> bool {
        matches!(
            self,
            Self::Gemini(GeminiTranscribeClientError::MissingAPIKey)
                | Self::Xai(XaiSttClientError::MissingAPIKey)
                | Self::Scribe(ElevenLabsScribeClientError::MissingAPIKey)
                | Self::Custom(CustomSpeechClientError::MissingAPIKey)
                | Self::OpenAIHttp(OpenAIHttpAsrClientError::MissingAPIKey)
                | Self::Alibaba(Audio3ASRClientError::MissingAPIKey)
        )
    }

    pub fn is_unreachable(&self) -> bool {
        matches!(
            self,
            Self::Gemini(
                GeminiTranscribeClientError::Unreachable
                    | GeminiTranscribeClientError::NotConnected
            ) | Self::Xai(XaiSttClientError::Unreachable | XaiSttClientError::NotConnected)
                | Self::Scribe(
                    ElevenLabsScribeClientError::Unreachable
                        | ElevenLabsScribeClientError::NotConnected
                )
                | Self::Custom(
                    CustomSpeechClientError::Unreachable | CustomSpeechClientError::NotConnected
                )
                | Self::OpenAIHttp(
                    OpenAIHttpAsrClientError::Unreachable | OpenAIHttpAsrClientError::NotConnected
                )
        ) || matches!(self, Self::Alibaba(error) if error.is_unreachable())
    }

    pub fn recognition_http_status(&self) -> Option<u16> {
        match self {
            Self::Scribe(error) => Some(error.http_status()),
            Self::OpenAIHttp(OpenAIHttpAsrClientError::RateLimited)
            | Self::Custom(CustomSpeechClientError::RateLimited)
            | Self::Gemini(GeminiTranscribeClientError::RateLimited)
            | Self::Xai(XaiSttClientError::RateLimited) => Some(429),
            Self::OpenAIHttp(OpenAIHttpAsrClientError::QuotaExhausted)
            | Self::Custom(CustomSpeechClientError::QuotaExhausted)
            | Self::Gemini(GeminiTranscribeClientError::QuotaExhausted)
            | Self::Xai(XaiSttClientError::QuotaExhausted) => Some(402),
            _ => None,
        }
    }
}

#[derive(Clone)]
pub enum RecognitionClient {
    Apple(AppleSpeechClient),
    Audio3(Audio3ASRClient),
    OpenAI(CustomSpeechClient),
    OpenAIHttp(OpenAIHttpAsrClient),
    Xai(XaiSttClient),
    Gemini(GeminiTranscribeClient),
    Scribe(ElevenLabsScribeClient),
}

impl RecognitionClient {
    pub(crate) fn network_endpoint(&self) -> Option<url::Url> {
        match self {
            Self::Apple(_) => None,
            Self::Audio3(client) => Some(client.network_endpoint()),
            Self::OpenAI(client) => Some(client.network_endpoint()),
            Self::OpenAIHttp(client) => Some(client.network_endpoint()),
            Self::Xai(client) => Some(client.network_endpoint()),
            Self::Gemini(client) => Some(client.network_endpoint()),
            Self::Scribe(client) => Some(client.network_endpoint()),
        }
    }

    pub fn standalone(
        configuration: &crate::core::services::configuration::LiveTranslationConfiguration,
    ) -> Result<Self, RecognitionClientError> {
        if configuration.uses_realtime_asr() {
            let key = configuration
                .credentials
                .direct_api_key()
                .ok_or(CustomSpeechClientError::MissingAPIKey)?;
            let base_override = configuration.speech_endpoint_override.as_deref();
            return match configuration.provider {
                ProviderKind::OpenAIRealtime => {
                    let model = configuration
                        .effective_recognition_model()
                        .unwrap_or(crate::core::services::provider::DEFAULT_OPENAI_ASR_MODEL);
                    Ok(Self::OpenAI(
                        CustomSpeechClient::openai_with_model_and_base(
                            key,
                            model,
                            configuration.source_language,
                            base_override,
                        )?,
                    ))
                }
                ProviderKind::GoogleGeminiLive => {
                    let model = configuration
                        .effective_recognition_model()
                        .unwrap_or(crate::core::protocols::recognition::gemini_transcribe::MODEL);
                    Ok(Self::Gemini(
                        GeminiTranscribeClient::new_with_model_and_base(
                            key,
                            configuration.source_language,
                            model,
                            base_override,
                        )?,
                    ))
                }
                ProviderKind::AzureOpenAIRealtime => {
                    let (endpoint, _, deployment, key) =
                        configuration
                            .credentials
                            .azure_openai()
                            .ok_or(CustomSpeechClientError::InvalidEndpoint)?;
                    Ok(Self::OpenAI(CustomSpeechClient::azure(
                        endpoint,
                        deployment,
                        key,
                        configuration.source_language,
                    )?))
                }
                _ => Err(CustomSpeechClientError::InvalidEndpoint.into()),
            };
        }
        if configuration.uses_xai_asr() {
            let model = configuration
                .effective_recognition_model()
                .unwrap_or(crate::core::protocols::recognition::xai_stt::MODEL);
            return Self::xai_with_model_and_base(
                configuration
                    .credentials
                    .direct_api_key()
                    .ok_or(CustomSpeechClientError::MissingAPIKey)?,
                configuration.source_language,
                model,
                configuration.speech_endpoint_override.as_deref(),
            );
        }
        match (&configuration.provider, &configuration.credentials) {
            (
                ProviderKind::OpenRouterRealtimeAsr,
                crate::core::services::credentials::ProviderCredentials::ApiKey { api_key },
            ) => Ok(Self::Scribe(ElevenLabsScribeClient::new(
                api_key,
                configuration.source_language,
            )?)),
            (
                ProviderKind::AppleSpeech,
                crate::core::services::credentials::ProviderCredentials::AppleSpeech,
            ) => Ok(Self::Apple(AppleSpeechClient::new(
                configuration.source_language,
            ))),
            (
                provider,
                crate::core::services::credentials::ProviderCredentials::CustomSpeech {
                    endpoint,
                    model,
                    api_key,
                },
            ) => Self::custom(
                *provider,
                endpoint,
                model,
                api_key,
                configuration.source_language,
            ),
            _ => Err(CustomSpeechClientError::InvalidEndpoint.into()),
        }
    }

    pub fn alibaba(api_key: &str, source: SourceLanguage) -> Result<Self, RecognitionClientError> {
        Ok(Self::Audio3(Audio3ASRClient::new(api_key, source)?))
    }

    pub fn alibaba_with_model(
        api_key: &str,
        source: SourceLanguage,
        model: &str,
    ) -> Result<Self, RecognitionClientError> {
        Self::alibaba_with_model_and_base(api_key, source, model, None)
    }

    pub fn alibaba_with_model_and_base(
        api_key: &str,
        source: SourceLanguage,
        model: &str,
        base_override: Option<&str>,
    ) -> Result<Self, RecognitionClientError> {
        Ok(Self::Audio3(Audio3ASRClient::new_with_model_and_base(
            api_key,
            source,
            model,
            base_override,
        )?))
    }

    pub fn xai(api_key: &str, source: SourceLanguage) -> Result<Self, RecognitionClientError> {
        Ok(Self::Xai(XaiSttClient::new(api_key, source)?))
    }

    pub fn xai_with_model(
        api_key: &str,
        source: SourceLanguage,
        model: &str,
    ) -> Result<Self, RecognitionClientError> {
        Self::xai_with_model_and_base(api_key, source, model, None)
    }

    pub fn xai_with_model_and_base(
        api_key: &str,
        source: SourceLanguage,
        model: &str,
        base_override: Option<&str>,
    ) -> Result<Self, RecognitionClientError> {
        Ok(Self::Xai(XaiSttClient::new_with_model_and_base(
            api_key,
            source,
            model,
            base_override,
        )?))
    }

    pub fn custom(
        provider: ProviderKind,
        endpoint: &str,
        model: &str,
        api_key: &str,
        source: SourceLanguage,
    ) -> Result<Self, RecognitionClientError> {
        match provider {
            ProviderKind::CustomDashScopeASR => Ok(Self::Audio3(Audio3ASRClient::new_custom(
                endpoint, model, api_key, source,
            )?)),
            ProviderKind::CustomOpenAIASR => Ok(Self::OpenAI(CustomSpeechClient::new(
                endpoint, model, api_key, source,
            )?)),
            ProviderKind::CustomOpenAIHttpASR | ProviderKind::OpenRouter => Ok(Self::OpenAIHttp(
                OpenAIHttpAsrClient::new(endpoint, model, api_key, source)?,
            )),
            _ => Err(CustomSpeechClientError::InvalidEndpoint.into()),
        }
    }

    pub fn set_network(&mut self, network: ProviderNetwork) -> Result<(), ProviderNetworkError> {
        match self {
            Self::Apple(_) => Ok(()),
            Self::Audio3(client) => client.set_network(network),
            Self::OpenAI(client) => client.set_network(network),
            Self::OpenAIHttp(client) => client.set_network(network),
            Self::Xai(client) => client.set_network(network),
            Self::Gemini(client) => client.set_network(network),
            Self::Scribe(client) => client.set_network(network),
        }
    }

    pub fn set_audio_pending_gate(&self, gate: PendingPcmGate) {
        match self {
            Self::Apple(_) => {}
            Self::Audio3(client) => client.set_audio_pending_gate(gate),
            Self::OpenAI(client) => client.set_audio_pending_gate(gate),
            Self::OpenAIHttp(client) => client.set_audio_pending_gate(gate),
            Self::Xai(client) => client.set_audio_pending_gate(gate),
            Self::Gemini(client) => client.set_audio_pending_gate(gate),
            Self::Scribe(client) => client.set_audio_pending_gate(gate),
        }
    }

    pub async fn set_event_sender(&self, events: ProviderEventSender) {
        match self {
            Self::Apple(client) => client.set_event_sender(events),
            Self::Audio3(client) => client.set_event_sender(events).await,
            Self::OpenAI(client) => client.set_event_sender(events).await,
            Self::OpenAIHttp(client) => client.set_event_sender(events).await,
            Self::Xai(client) => client.set_event_sender(events).await,
            Self::Gemini(client) => client.set_event_sender(events).await,
            Self::Scribe(client) => client.set_event_sender(events).await,
        }
    }

    pub async fn connect(&self, task_id: &str) -> Result<(), RecognitionClientError> {
        match self {
            Self::Apple(client) => client.connect().await,
            Self::Audio3(client) => client.connect(task_id).await.map_err(Into::into),
            Self::OpenAI(client) => client.connect(task_id).await.map_err(Into::into),
            Self::OpenAIHttp(client) => client.connect(task_id).await.map_err(Into::into),
            Self::Xai(client) => client.connect(task_id).await.map_err(Into::into),
            Self::Gemini(client) => client.connect(task_id).await.map_err(Into::into),
            Self::Scribe(client) => client.connect(task_id).await.map_err(Into::into),
        }
    }

    pub async fn connect_for_probe(&self, task_id: &str) -> Result<(), RecognitionClientError> {
        match self {
            Self::Apple(client) => client.connect().await,
            Self::Audio3(client) => client.connect_for_probe(task_id).await.map_err(Into::into),
            Self::OpenAI(client) => client.connect_for_probe(task_id).await.map_err(Into::into),
            Self::OpenAIHttp(client) => client.connect_for_probe(task_id).await.map_err(Into::into),
            Self::Xai(client) => client.connect_for_probe(task_id).await.map_err(Into::into),
            Self::Gemini(client) => client.connect_for_probe(task_id).await.map_err(Into::into),
            Self::Scribe(client) => client.connect_for_probe(task_id).await.map_err(Into::into),
        }
    }

    pub async fn send_audio(&self, pcm: &[u8]) -> Result<(), RecognitionClientError> {
        match self {
            Self::Apple(client) => client.send_audio(pcm).await,
            Self::Audio3(client) => client.send_audio(pcm).await.map_err(Into::into),
            Self::OpenAI(client) => client.send_audio(pcm).await.map_err(Into::into),
            Self::OpenAIHttp(client) => client.send_audio(pcm).await.map_err(Into::into),
            Self::Xai(client) => client.send_audio(pcm).await.map_err(Into::into),
            Self::Gemini(client) => client.send_audio(pcm).await.map_err(Into::into),
            Self::Scribe(client) => client.send_audio(pcm).await.map_err(Into::into),
        }
    }

    pub async fn ping(&self, timeout: Duration) -> Result<(), RecognitionClientError> {
        match self {
            Self::Apple(client) => client.ping(),
            Self::Audio3(client) => client.ping(timeout).await.map_err(Into::into),
            Self::OpenAI(client) => client.ping(timeout).await.map_err(Into::into),
            Self::OpenAIHttp(client) => client.ping(timeout).await.map_err(Into::into),
            Self::Xai(client) => client.ping(timeout).await.map_err(Into::into),
            Self::Gemini(client) => client.ping(timeout).await.map_err(Into::into),
            Self::Scribe(client) => client.ping(timeout).await.map_err(Into::into),
        }
    }

    pub async fn finish(&self, timeout: Duration) {
        match self {
            Self::Apple(client) => client.finish(timeout).await,
            Self::Audio3(client) => client.finish(timeout).await,
            Self::OpenAI(client) => client.finish(timeout).await,
            Self::OpenAIHttp(client) => client.finish(timeout).await,
            Self::Xai(client) => client.finish(timeout).await,
            Self::Gemini(client) => client.finish(timeout).await,
            Self::Scribe(client) => client.finish(timeout).await,
        }
    }

    pub async fn disconnect(&self) {
        match self {
            Self::Apple(client) => client.disconnect().await,
            Self::Audio3(client) => client.disconnect().await,
            Self::OpenAI(client) => client.disconnect().await,
            Self::OpenAIHttp(client) => client.disconnect().await,
            Self::Xai(client) => client.disconnect().await,
            Self::Gemini(client) => client.disconnect().await,
            Self::Scribe(client) => client.disconnect().await,
        }
    }

    pub async fn clear_content(&self) -> u64 {
        match self {
            Self::Apple(client) => client.clear_content(),
            Self::Audio3(client) => client.clear_content().await,
            Self::OpenAI(client) => client.clear_content().await,
            Self::OpenAIHttp(client) => client.clear_content().await,
            Self::Xai(client) => client.clear_content().await,
            Self::Gemini(client) => client.clear_content().await,
            Self::Scribe(client) => client.clear_content().await,
        }
    }

    pub fn content_revision(&self) -> u64 {
        match self {
            Self::Apple(client) => client.content_revision(),
            Self::Audio3(client) => client.content_revision(),
            Self::OpenAI(client) => client.content_revision(),
            Self::OpenAIHttp(client) => client.content_revision(),
            Self::Xai(client) => client.content_revision(),
            Self::Gemini(client) => client.content_revision(),
            Self::Scribe(client) => client.content_revision(),
        }
    }

    pub fn recognition_finish_timeout(&self) -> Duration {
        match self {
            Self::Scribe(_) => Duration::from_millis(
                crate::core::protocols::recognition::elevenlabs_scribe::FINISH_TIMEOUT_MS,
            ),
            _ => {
                Duration::from_millis(mimi_core::translation_policy::RECOGNITION_FINISH_TIMEOUT_MS)
            }
        }
    }

    #[cfg(test)]
    pub(crate) fn set_scribe_loopback_for_test(&mut self, address: std::net::SocketAddr) {
        if let Self::Scribe(client) = self {
            client.set_loopback_for_test(address);
        }
    }
}
