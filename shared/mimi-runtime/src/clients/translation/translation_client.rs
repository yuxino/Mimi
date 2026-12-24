//! Provider- and mode-dispatching translation client facade.

use crate::clients::pipeline::high_quality_client::HighQualityTranslationClient;
use crate::clients::realtime::azure_openai_realtime_client::{
    AzureOpenAIRealtimeClient, AzureOpenAIRealtimeClientError,
};
use crate::clients::realtime::baidu_translate_client::{
    BaiduTranslateClient, BaiduTranslateClientError,
};
use crate::clients::realtime::gemini_live_client::{GeminiLiveClient, GeminiLiveClientError};
use crate::clients::realtime::live_translate_client::{
    LiveTranslateClient, LiveTranslateClientError,
};
use crate::clients::realtime::openai_realtime_client::{
    OpenAIRealtimeClient, OpenAIRealtimeClientError,
};
use crate::clients::realtime::tencent_cloud_client::{TencentCloudClient, TencentCloudClientError};
use crate::clients::realtime::volcano_engine_client::{
    VolcanoEngineClient, VolcanoEngineClientError,
};
use crate::clients::realtime::xai_realtime_client::{XAIRealtimeClient, XAIRealtimeClientError};
use crate::clients::transport::provider_events::ProviderEventSender;
use crate::clients::transport::provider_network::{ProviderNetwork, ProviderNetworkError};
use crate::core::diagnostics::latency::TranslationLatency;
use crate::core::models::TranslationMode;
use crate::core::protocols::translation::qwen_mt::{QwenMTClientError, QwenMTModel};
use crate::core::services::configuration::LiveTranslationConfiguration;
use crate::core::services::credentials::{
    ProviderCredentials, ProviderCredentialsError, TextTranslationCredentials,
};
use crate::core::services::glossary::ActiveTranslationGlossary;
use crate::core::services::provider::{AlibabaRealtimeMode, ProviderKind};
use crate::core::subtitles::preview_pacing::MTRequestBudget;
use std::time::Duration;

#[derive(Clone)]
pub enum TranslationClient {
    LowLatency(LiveTranslateClient),
    HighQuality(HighQualityTranslationClient),
    OpenAIRealtime(OpenAIRealtimeClient),
    GeminiLive(GeminiLiveClient),
    AzureOpenAIRealtime(AzureOpenAIRealtimeClient),
    TencentCloud(TencentCloudClient),
    BaiduTranslate(BaiduTranslateClient),
    VolcanoEngine(VolcanoEngineClient),
    XaiRealtime(XAIRealtimeClient),
}

impl TranslationClient {
    /// Render the same preview policy selected by the actual runtime factory.
    pub fn uses_atomic_preview(&self) -> bool {
        matches!(self, Self::HighQuality(_))
    }

    pub(crate) fn network_endpoints(
        &self,
    ) -> Result<(Option<url::Url>, Option<url::Url>), TranslationClientError> {
        let speech = match self {
            Self::HighQuality(client) => return Ok(client.network_endpoints()),
            Self::LowLatency(client) => client.network_endpoint(),
            Self::OpenAIRealtime(client) => client.network_endpoint(),
            Self::GeminiLive(client) => client.network_endpoint(),
            Self::AzureOpenAIRealtime(client) => client.network_endpoint(),
            Self::TencentCloud(client) => client.network_endpoint()?,
            Self::BaiduTranslate(client) => client.network_endpoint(),
            Self::VolcanoEngine(client) => client.network_endpoint(),
            Self::XaiRealtime(client) => client.network_endpoint(),
        };
        Ok((Some(speech), None))
    }
    /// Platform adapters supply already-resolved immutable routes and trust
    /// roots; provider selection and pipeline policy still use this one facade.
    pub fn new_with_stage_networks(
        configuration: &LiveTranslationConfiguration,
        events: ProviderEventSender,
        speech: ProviderNetwork,
        text: ProviderNetwork,
    ) -> Result<Self, TranslationClientError> {
        let mut client = Self::new_without_network(configuration, events)?;
        if let Self::HighQuality(pipeline) = &mut client {
            pipeline.set_stage_networks(speech, text)?;
        } else {
            client.set_network(speech)?;
        }
        Ok(client)
    }

    /// Only Audio3 and Volcano Engine synthesize idle PCM; other provider transports are unchanged.
    pub fn set_audio_pending_gate(&self, gate: crate::core::audio::pending_pcm::PendingPcmGate) {
        match self {
            Self::HighQuality(client) => client.set_audio_pending_gate(gate),
            Self::VolcanoEngine(client) => client.set_audio_pending_gate(gate),
            _ => {}
        }
    }

    /// Updates the active glossary/context on the running client.
    /// HTTP text-translation routes apply it immediately on the next request;
    /// WebSocket realtime routes apply it on the next session setup/reconnect.
    pub fn update_glossary(&self, glossary: ActiveTranslationGlossary) {
        match self {
            Self::LowLatency(client) => client.update_glossary(glossary.as_hotwords_map()),
            Self::HighQuality(client) => client.update_glossary(glossary),
            Self::OpenAIRealtime(client) => client.update_glossary(glossary),
            Self::XaiRealtime(client) => client.update_glossary(glossary),
            _ => {}
        }
    }

    pub fn new(
        configuration: &LiveTranslationConfiguration,
        events: ProviderEventSender,
    ) -> Result<Self, TranslationClientError> {
        let direct = crate::core::services::network_proxy::ProxyConfig {
            mode: crate::core::services::network_proxy::ProxyMode::Direct,
            url: None,
        };
        let network =
            ProviderNetwork::resolve(if configuration.provider == ProviderKind::AppleSpeech {
                &direct
            } else {
                &configuration.network_proxy
            })?;
        let mut client = Self::new_without_network(configuration, events)?;
        if let Self::HighQuality(pipeline) = &mut client {
            let text = ProviderNetwork::resolve(
                if matches!(
                    configuration.text_credentials,
                    Some(TextTranslationCredentials::Apple)
                ) || (configuration.provider == ProviderKind::AppleSpeech
                    && !configuration.target_language.translates_audio())
                {
                    &direct
                } else {
                    &configuration.text_network_proxy
                },
            )?;
            pipeline.set_stage_networks(network, text)?;
        } else {
            client.set_network(network)?;
        }
        Ok(client)
    }

    fn set_network(&mut self, network: ProviderNetwork) -> Result<(), ProviderNetworkError> {
        match self {
            Self::LowLatency(client) => client.set_network(network),
            Self::HighQuality(client) => client.set_stage_networks(network.clone(), network),
            Self::OpenAIRealtime(client) => client.set_network(network),
            Self::GeminiLive(client) => client.set_network(network),
            Self::AzureOpenAIRealtime(client) => client.set_network(network),
            Self::TencentCloud(client) => client.set_network(network),
            Self::BaiduTranslate(client) => client.set_network(network),
            Self::VolcanoEngine(client) => client.set_network(network),
            Self::XaiRealtime(client) => client.set_network(network),
        }
    }

    pub(crate) fn new_without_network(
        configuration: &LiveTranslationConfiguration,
        events: ProviderEventSender,
    ) -> Result<Self, TranslationClientError> {
        let credentials = configuration.credentials.validated_for_speech_mode(
            configuration.provider,
            configuration.speech_translation_mode,
        )?;
        if configuration.uses_realtime_asr() {
            return HighQualityTranslationClient::new_custom(configuration, events)
                .map(Self::HighQuality)
                .map_err(TranslationClientError::MT);
        }
        if configuration.provider == ProviderKind::AlibabaCloud
            && configuration.alibaba_realtime_mode != AlibabaRealtimeMode::Disabled
        {
            let model = configuration
                .effective_translation_model()
                .ok_or(LiveTranslateClientError::InvalidConfiguration)
                .map_err(TranslationClientError::Live)?;
            return LiveTranslateClient::new_with_mode_model_and_base(
                direct_api_key(&credentials)?,
                configuration.source_language,
                configuration.target_language,
                configuration.glossary.as_hotwords_map(),
                events,
                configuration.alibaba_realtime_mode,
                &configuration.alibaba_workspace_id,
                model,
                configuration.speech_endpoint_override.as_deref(),
            )
            .map(Self::LowLatency)
            .map_err(TranslationClientError::Live);
        }
        match configuration.provider {
            ProviderKind::CustomDashScopeASR
            | ProviderKind::CustomOpenAIASR
            | ProviderKind::CustomOpenAIHttpASR
            | ProviderKind::OpenRouter
            | ProviderKind::OpenRouterRealtimeAsr
            | ProviderKind::AppleSpeech => {
                return HighQualityTranslationClient::new_custom(configuration, events)
                    .map(Self::HighQuality)
                    .map_err(TranslationClientError::MT);
            }
            ProviderKind::OpenAIRealtime => {
                let model = configuration.effective_translation_model().unwrap_or(
                    crate::core::protocols::realtime::openai_realtime::OpenAIRealtimeEndpoint::MODEL,
                );
                let source_transcription_model = configuration
                    .effective_source_transcription_model()
                    .unwrap_or(
                        crate::core::protocols::realtime::openai_realtime::OpenAIRealtimeEndpoint::SOURCE_TRANSCRIPTION_MODEL,
                    );
                return OpenAIRealtimeClient::new_with_models_and_base(
                    direct_api_key(&credentials)?,
                    configuration.target_language,
                    model,
                    source_transcription_model,
                    configuration.speech_endpoint_override.as_deref(),
                    events,
                )
                .map(Self::OpenAIRealtime)
                .map_err(TranslationClientError::OpenAI);
            }
            ProviderKind::OpenRouterRealtime => {
                let model = configuration.effective_translation_model().unwrap_or(
                    crate::core::protocols::realtime::openai_realtime::OpenRouterRealtimeEndpoint::OPENROUTER_MODEL,
                );
                return OpenAIRealtimeClient::new_openrouter(
                    direct_api_key(&credentials)?,
                    configuration.target_language,
                    model,
                    events,
                )
                .map(|client| {
                    Self::OpenAIRealtime(client.with_glossary(configuration.glossary.clone()))
                })
                .map_err(TranslationClientError::OpenAI);
            }
            ProviderKind::GoogleGeminiLive => {
                let model = configuration.effective_translation_model().unwrap_or(
                    crate::core::protocols::realtime::gemini_live::GeminiLiveEndpoint::MODEL,
                );
                return GeminiLiveClient::new_with_model_and_base(
                    direct_api_key(&credentials)?,
                    configuration.target_language,
                    model,
                    configuration.speech_endpoint_override.as_deref(),
                    events,
                )
                .map(Self::GeminiLive)
                .map_err(TranslationClientError::Gemini);
            }
            ProviderKind::AzureOpenAIRealtime => {
                let (endpoint, deployment, transcription_deployment, api_key) = credentials
                    .azure_openai()
                    .ok_or(ProviderCredentialsError::ProviderMismatch)?;
                return AzureOpenAIRealtimeClient::new(
                    endpoint,
                    deployment,
                    transcription_deployment,
                    api_key,
                    configuration.target_language,
                    events,
                )
                .map(Self::AzureOpenAIRealtime)
                .map_err(TranslationClientError::AzureOpenAI);
            }
            ProviderKind::XAIRealtime => {
                if configuration.uses_xai_asr() {
                    return HighQualityTranslationClient::new_xai(configuration, events)
                        .map(Self::HighQuality)
                        .map_err(TranslationClientError::MT);
                }
                let model = configuration.effective_translation_model().unwrap_or(
                    crate::core::protocols::realtime::xai_realtime::XAIRealtimeEndpoint::MODEL,
                );
                let transcription_model = configuration
                    .effective_source_transcription_model()
                    .unwrap_or(
                        crate::core::protocols::realtime::xai_realtime::XAIRealtimeEndpoint::TRANSCRIPTION_MODEL,
                    );
                return XAIRealtimeClient::new_with_models_and_base(
                    direct_api_key(&credentials)?,
                    configuration.target_language,
                    model,
                    transcription_model,
                    configuration.speech_endpoint_override.as_deref(),
                    events,
                )
                .map(|client| {
                    Self::XaiRealtime(
                        client
                            .with_source_language(configuration.source_language)
                            .with_glossary(configuration.glossary.clone()),
                    )
                })
                .map_err(TranslationClientError::Xai);
            }
            ProviderKind::VolcanoEngine => {
                return VolcanoEngineClient::new(
                    direct_api_key(&credentials)?,
                    configuration.source_language,
                    configuration.target_language,
                    events,
                )
                .map(Self::VolcanoEngine)
                .map_err(TranslationClientError::VolcanoEngine);
            }
            ProviderKind::TencentCloud => {
                let (app_id, secret_id, secret_key) = credentials
                    .tencent_cloud()
                    .ok_or(ProviderCredentialsError::ProviderMismatch)?;
                let model = configuration.effective_translation_model().unwrap_or(
                    crate::core::protocols::realtime::tencent_cloud::TencentCloudEndpoint::TRANSLATION_MODEL,
                );
                return TencentCloudClient::new_with_model(
                    app_id,
                    secret_id,
                    secret_key,
                    configuration.source_language,
                    configuration.target_language,
                    model,
                    events,
                )
                .map(Self::TencentCloud)
                .map_err(TranslationClientError::TencentCloud);
            }
            ProviderKind::BaiduTranslate => {
                let (app_id, app_key) = credentials
                    .baidu_translate()
                    .ok_or(ProviderCredentialsError::ProviderMismatch)?;
                return BaiduTranslateClient::new(
                    app_id,
                    app_key,
                    configuration.source_language,
                    configuration.target_language,
                    events,
                )
                .map(Self::BaiduTranslate)
                .map_err(TranslationClientError::BaiduTranslate);
            }
            ProviderKind::DeepLX => {
                let ProviderCredentials::DeepLX {
                    asr_api_key,
                    endpoint,
                    token,
                } = &credentials
                else {
                    return Err(ProviderCredentialsError::ProviderMismatch.into());
                };
                let asr_model = configuration.effective_recognition_model().unwrap_or(
                    crate::core::protocols::recognition::audio3::Audio3ASREndpoint::MODEL,
                );
                return HighQualityTranslationClient::new_deeplx_with_asr_model_and_base(
                    asr_api_key,
                    asr_model,
                    configuration.speech_endpoint_override.as_deref(),
                    endpoint,
                    token,
                    configuration.source_language,
                    configuration.target_language,
                    events,
                )
                .map(Self::HighQuality)
                .map_err(TranslationClientError::MT);
            }
            ProviderKind::AlibabaCloud => {
                if configuration.text_credentials.is_some() {
                    return HighQualityTranslationClient::new_alibaba_independent(
                        configuration,
                        events,
                    )
                    .map(Self::HighQuality)
                    .map_err(TranslationClientError::MT);
                }
                let asr_model = configuration.effective_recognition_model().unwrap_or(
                    crate::core::protocols::recognition::audio3::Audio3ASREndpoint::MODEL,
                );
                if let ProviderCredentials::OpenAICompatible {
                    asr_api_key,
                    endpoint,
                    api_key,
                    model,
                }
                | ProviderCredentials::ChatMock {
                    asr_api_key,
                    endpoint,
                    api_key,
                    model,
                } = &credentials
                {
                    return HighQualityTranslationClient::new_openai_compatible_with_asr_model_and_base(
                        asr_api_key,
                        asr_model,
                        configuration.speech_endpoint_override.as_deref(),
                        endpoint,
                        api_key,
                        model,
                        configuration.source_language,
                        configuration.target_language,
                        events,
                    )
                    .map(|client| Self::HighQuality(client.with_glossary(configuration.glossary.clone())))
                    .map_err(TranslationClientError::MT);
                }
                if let ProviderCredentials::DeepL {
                    asr_api_key,
                    api_key,
                } = &credentials
                {
                    return HighQualityTranslationClient::new_deepl_with_asr_model_and_base(
                        asr_api_key,
                        asr_model,
                        configuration.speech_endpoint_override.as_deref(),
                        api_key,
                        configuration.source_language,
                        configuration.target_language,
                        events,
                    )
                    .map(|client| {
                        Self::HighQuality(client.with_glossary(configuration.glossary.clone()))
                    })
                    .map_err(TranslationClientError::MT);
                }
            }
        }
        let asr_model = configuration
            .effective_recognition_model()
            .unwrap_or(crate::core::protocols::recognition::audio3::Audio3ASREndpoint::MODEL);
        // Automatic source recognition omits the transcription language on
        // the wire so the recognition service detects the language per
        // utterance (both protocol encoders handle `Automatic` this way,
        // mirroring the original app's RealtimeASRProtocol).
        match configuration.effective_translation_mode() {
            TranslationMode::LowLatency => {
                let client = LiveTranslateClient::new(
                    direct_api_key(&credentials)?,
                    configuration.source_language,
                    configuration.target_language,
                    configuration.glossary.as_hotwords_map(),
                    events,
                )
                .map_err(TranslationClientError::Live)?;
                Ok(Self::LowLatency(client))
            }
            TranslationMode::HighQuality => {
                let client = HighQualityTranslationClient::new_with_models_and_base(
                    direct_api_key(&credentials)?,
                    asr_model,
                    configuration.speech_endpoint_override.as_deref(),
                    configuration.source_language,
                    configuration.target_language,
                    QwenMTModel::Plus,
                    configuration.qwen_mt_model_override.clone(),
                    Duration::from_millis(1_200),
                    Duration::from_millis(4_500),
                    20,
                    events,
                )
                .map_err(TranslationClientError::MT)?
                .with_glossary(configuration.glossary.clone());
                Ok(Self::HighQuality(client))
            }
            TranslationMode::Turbo => {
                let client = HighQualityTranslationClient::new_with_models_and_base(
                    direct_api_key(&credentials)?,
                    asr_model,
                    configuration.speech_endpoint_override.as_deref(),
                    configuration.source_language,
                    configuration.target_language,
                    configuration.qwen_mt_model,
                    configuration.qwen_mt_model_override.clone(),
                    Duration::from_millis(250),
                    Duration::from_millis(1_000),
                    12,
                    events,
                )
                .map_err(TranslationClientError::MT)?
                .with_glossary(configuration.glossary.clone());
                Ok(Self::HighQuality(client))
            }
        }
    }

    pub async fn connect(&self) -> Result<(), ConnectError> {
        match self {
            Self::LowLatency(client) => client.connect().await.map_err(ConnectError::Live),
            Self::HighQuality(client) => client.connect().await.map_err(ConnectError::MT),
            Self::OpenAIRealtime(client) => client.connect().await.map_err(ConnectError::OpenAI),
            Self::GeminiLive(client) => client.connect().await.map_err(ConnectError::Gemini),
            Self::AzureOpenAIRealtime(client) => {
                client.connect().await.map_err(ConnectError::AzureOpenAI)
            }
            Self::TencentCloud(client) => {
                client.connect().await.map_err(ConnectError::TencentCloud)
            }
            Self::BaiduTranslate(client) => {
                client.connect().await.map_err(ConnectError::BaiduTranslate)
            }
            Self::VolcanoEngine(client) => {
                client.connect().await.map_err(ConnectError::VolcanoEngine)
            }
            Self::XaiRealtime(client) => client.connect().await.map_err(ConnectError::Xai),
        }
    }

    /// Authenticated setup without sending captured or synthetic idle PCM.
    pub async fn connect_for_probe(&self) -> Result<(), ConnectError> {
        match self {
            Self::VolcanoEngine(client) => client
                .connect_for_probe()
                .await
                .map_err(ConnectError::VolcanoEngine),
            _ => self.connect().await,
        }
    }

    /// Content clearing preserves the provider connection and audio route.
    pub async fn clear_content(&self) -> u64 {
        match self {
            Self::LowLatency(client) => client.clear_content().await,
            Self::HighQuality(client) => client.clear_content().await,
            Self::OpenAIRealtime(client) => client.clear_content().await,
            Self::GeminiLive(client) => client.clear_content().await,
            Self::AzureOpenAIRealtime(client) => client.clear_content().await,
            Self::TencentCloud(client) => client.clear_content().await,
            Self::BaiduTranslate(client) => client.clear_content().await,
            Self::VolcanoEngine(client) => client.clear_content().await,
            Self::XaiRealtime(client) => client.clear_content().await,
        }
    }

    pub fn content_revision(&self) -> u64 {
        match self {
            Self::LowLatency(client) => client.content_revision(),
            Self::HighQuality(client) => client.content_revision(),
            Self::OpenAIRealtime(client) => client.content_revision(),
            Self::GeminiLive(client) => client.content_revision(),
            Self::AzureOpenAIRealtime(client) => client.content_revision(),
            Self::TencentCloud(client) => client.content_revision(),
            Self::BaiduTranslate(client) => client.content_revision(),
            Self::VolcanoEngine(client) => client.content_revision(),
            Self::XaiRealtime(client) => client.content_revision(),
        }
    }

    pub async fn send_audio(&self, pcm_data: &[u8]) -> Result<(), ConnectError> {
        match self {
            Self::LowLatency(client) => client
                .send_audio(pcm_data)
                .await
                .map_err(ConnectError::Live),
            Self::HighQuality(client) => {
                client.send_audio(pcm_data).await.map_err(ConnectError::MT)
            }
            Self::OpenAIRealtime(client) => client
                .send_audio(pcm_data)
                .await
                .map_err(ConnectError::OpenAI),
            Self::GeminiLive(client) => client
                .send_audio(pcm_data)
                .await
                .map_err(ConnectError::Gemini),
            Self::AzureOpenAIRealtime(client) => client
                .send_audio(pcm_data)
                .await
                .map_err(ConnectError::AzureOpenAI),
            Self::TencentCloud(client) => client
                .send_audio(pcm_data)
                .await
                .map_err(ConnectError::TencentCloud),
            Self::BaiduTranslate(client) => client
                .send_audio(pcm_data)
                .await
                .map_err(ConnectError::BaiduTranslate),
            Self::VolcanoEngine(client) => client
                .send_audio(pcm_data)
                .await
                .map_err(ConnectError::VolcanoEngine),
            Self::XaiRealtime(client) => {
                client.send_audio(pcm_data).await.map_err(ConnectError::Xai)
            }
        }
    }

    pub async fn ping(&self, timeout: Duration) -> Result<(), ConnectError> {
        match self {
            Self::LowLatency(client) => client.ping(timeout).await.map_err(ConnectError::Live),
            Self::HighQuality(client) => client.ping(timeout).await.map_err(ConnectError::MT),
            Self::OpenAIRealtime(client) => {
                client.ping(timeout).await.map_err(ConnectError::OpenAI)
            }
            Self::GeminiLive(client) => client.ping(timeout).await.map_err(ConnectError::Gemini),
            Self::AzureOpenAIRealtime(client) => client
                .ping(timeout)
                .await
                .map_err(ConnectError::AzureOpenAI),
            Self::TencentCloud(client) => client
                .ping(timeout)
                .await
                .map_err(ConnectError::TencentCloud),
            Self::BaiduTranslate(client) => client
                .ping(timeout)
                .await
                .map_err(ConnectError::BaiduTranslate),
            Self::VolcanoEngine(client) => client
                .ping(timeout)
                .await
                .map_err(ConnectError::VolcanoEngine),
            Self::XaiRealtime(client) => client.ping(timeout).await.map_err(ConnectError::Xai),
        }
    }

    /// Providers with an unambiguous measured boundary expose it here; an
    /// unavailable measurement must stay absent rather than guess a duration.
    pub fn translation_latency(&self) -> Option<TranslationLatency> {
        match self {
            Self::LowLatency(client) => client.translation_latency(),
            Self::HighQuality(client) => client.translation_latency(),
            _ => None,
        }
    }

    /// Bound the complete provider finish operation without preempting its
    /// protocol-specific acknowledgement deadline.
    pub fn finish_timeout(&self) -> Duration {
        Duration::from_millis(match self {
            Self::OpenAIRealtime(_) => {
                mimi_core::translation_policy::OPENAI_PROVIDER_FINISH_TIMEOUT_MS
            }
            Self::HighQuality(client) => {
                return client.provider_finish_timeout();
            }
            _ => mimi_core::translation_policy::PROVIDER_FINISH_TIMEOUT_MS,
        })
    }

    pub async fn finish(&self) {
        let realtime =
            Duration::from_millis(mimi_core::translation_policy::REALTIME_FINISH_TIMEOUT_MS);
        match self {
            Self::LowLatency(client) => {
                client
                    .finish(Duration::from_millis(
                        mimi_core::translation_policy::PROVIDER_FINISH_TIMEOUT_MS,
                    ))
                    .await
            }
            Self::HighQuality(client) => client.finish().await,
            Self::OpenAIRealtime(client) => {
                client
                    .finish(Duration::from_millis(
                        mimi_core::translation_policy::OPENAI_FINISH_TIMEOUT_MS,
                    ))
                    .await
            }
            Self::GeminiLive(client) => {
                client
                    .finish(Duration::from_millis(
                        mimi_core::translation_policy::GEMINI_FINISH_TIMEOUT_MS,
                    ))
                    .await
            }
            Self::AzureOpenAIRealtime(client) => client.finish(realtime).await,
            Self::TencentCloud(client) => client.finish(realtime).await,
            Self::BaiduTranslate(client) => client.finish(realtime).await,
            Self::VolcanoEngine(client) => client.finish(realtime).await,
            Self::XaiRealtime(client) => client.finish(realtime).await,
        }
    }

    pub async fn suspend_mt_request_budget(&self) -> Option<MTRequestBudget> {
        match self {
            Self::HighQuality(client) => Some(client.suspend_request_budget().await),
            _ => None,
        }
    }

    pub async fn restore_mt_request_budget(&self, budget: Option<MTRequestBudget>) {
        if let (Self::HighQuality(client), Some(budget)) = (self, budget) {
            client.restore_request_budget(budget).await;
        }
    }

    pub async fn disconnect(&self) {
        match self {
            Self::LowLatency(client) => client.disconnect().await,
            Self::HighQuality(client) => client.disconnect().await,
            Self::OpenAIRealtime(client) => client.disconnect().await,
            Self::GeminiLive(client) => client.disconnect().await,
            Self::AzureOpenAIRealtime(client) => client.disconnect().await,
            Self::TencentCloud(client) => client.disconnect().await,
            Self::BaiduTranslate(client) => client.disconnect().await,
            Self::VolcanoEngine(client) => client.disconnect().await,
            Self::XaiRealtime(client) => client.disconnect().await,
        }
    }
}

#[derive(Debug, thiserror::Error)]
pub enum ConnectError {
    #[error("{0}")]
    Live(#[from] LiveTranslateClientError),
    #[error("{0}")]
    MT(#[from] QwenMTClientError),
    #[error("{0}")]
    OpenAI(#[from] OpenAIRealtimeClientError),
    #[error("{0}")]
    Gemini(#[from] GeminiLiveClientError),
    #[error("{0}")]
    AzureOpenAI(#[from] AzureOpenAIRealtimeClientError),
    #[error("{0}")]
    TencentCloud(#[from] TencentCloudClientError),
    #[error("{0}")]
    BaiduTranslate(#[from] BaiduTranslateClientError),
    #[error("{0}")]
    VolcanoEngine(#[from] VolcanoEngineClientError),
    #[error("{0}")]
    Xai(#[from] XAIRealtimeClientError),
}

impl ConnectError {
    /// Setup/send/health errors keep their finite recognition classification
    /// instead of becoming generic transport failures. No arbitrary provider
    /// message is returned here.
    pub fn recognition_failure_label(&self) -> Option<&'static str> {
        match self {
            Self::OpenAI(error) => return error.recognition_failure_label(),
            Self::MT(error) if error.provider_label().is_some() => return error.provider_label(),
            Self::TencentCloud(error) => return error.recognition_failure_label(),
            Self::Gemini(GeminiLiveClientError::AuthenticationFailed)
            | Self::Xai(XAIRealtimeClientError::AuthenticationFailed)
            | Self::BaiduTranslate(BaiduTranslateClientError::AuthenticationFailed) => {
                return Some("credential_authentication_failed");
            }
            Self::Xai(XAIRealtimeClientError::SessionSetupRejected) => {
                return Some("xai_realtime_provider_error");
            }
            Self::Gemini(GeminiLiveClientError::SessionSetupRejected) => {
                return Some("gemini_live_provider_error");
            }
            Self::Gemini(GeminiLiveClientError::ServiceUnavailable) => {
                return Some("gemini_live_service_unavailable");
            }
            Self::BaiduTranslate(BaiduTranslateClientError::SessionSetupRejectedWithCode(
                20_314,
            )) => {
                // Preserve the existing documented no-packet timeout recovery.
                return Some("transport_error");
            }
            Self::BaiduTranslate(
                BaiduTranslateClientError::SessionSetupRejected
                | BaiduTranslateClientError::SessionSetupRejectedWithCode(_),
            ) => return Some("baidu_realtime_provider_error"),
            Self::VolcanoEngine(VolcanoEngineClientError::SessionSetupRejectedWithCode(
                45_000_081,
            )) => return Some("volcano_idle_timeout"),
            Self::MT(QwenMTClientError::RequestFailed {
                status_code: 0,
                message,
            }) if message == "audio3_error.setup.task_failed.OTHER" => {
                return Some("audio3_provider_error");
            }
            _ => {}
        }
        if let Self::Live(error) = self {
            return Some(match error {
                LiveTranslateClientError::AuthenticationFailed => {
                    "credential_authentication_failed"
                }
                LiveTranslateClientError::SessionSetupRejected => "alibaba_realtime_provider_error",
                LiveTranslateClientError::ServiceUnavailable => {
                    "alibaba_realtime_service_unavailable"
                }
                LiveTranslateClientError::IdleTimeout => "alibaba_realtime_idle_timeout",
                LiveTranslateClientError::UnexpectedSessionEnd => {
                    "live_translate_unexpected_session_end"
                }
                _ => return None,
            });
        }
        let Self::MT(QwenMTClientError::RequestFailed { message, .. }) = self else {
            return None;
        };
        if let Some(label) = self.speech_limit_or_scribe_label() {
            return Some(label);
        }
        Some(match message.as_str() {
            "apple_speech_runtime_service_unavailable" => {
                "apple_speech_runtime_service_unavailable"
            }
            "apple_speech_runtime_timeout" => "apple_speech_runtime_timeout",
            "apple_speech_stream_closed" => "apple_speech_stream_closed",
            "apple_speech_result_backlog" => "apple_speech_result_backlog",
            "apple_speech_recognition_failed" => "apple_speech_recognition_failed",
            "apple_speech_invalid_result" => "apple_speech_invalid_result",
            "apple_speech_audio_failed" => "apple_speech_audio_failed",
            "apple_speech_not_connected" => "apple_speech_not_connected",
            "apple_speech_unavailable" => "apple_speech_unavailable",
            "apple_speech_assets_missing" => "apple_speech_assets_missing",
            "apple_speech_preparing" => "apple_speech_preparing",
            "apple_speech_language_unsupported" => "apple_speech_language_unsupported",
            "apple_speech_reservation_limit" => "apple_speech_reservation_limit",
            "apple_speech_resources_unavailable" => "apple_speech_resources_unavailable",
            "apple_speech_status_failed" => "apple_speech_status_failed",
            "apple_speech_setup_timeout" => "apple_speech_setup_timeout",
            "apple_speech_service_unavailable" => "apple_speech_service_unavailable",
            _ => return None,
        })
    }

    // ASR shares the MT bridge, but workspace policy (403) is not a
    // credential rejection and recognizer rate limits use a separate clock.
    fn speech_limit_or_scribe_label(&self) -> Option<&'static str> {
        match self {
            Self::MT(QwenMTClientError::RequestFailed { message, .. })
                if message.starts_with("openrouter_scribe_")
                    || matches!(
                        message.as_str(),
                        "custom_speech_rate_limited"
                            | "custom_speech_quota_exhausted"
                            | "provider_permission_denied"
                            | "provider_region_unsupported"
                            | "provider_model_unavailable"
                            | "provider_timeout"
                            | "provider_unreachable"
                    ) =>
            {
                Some(crate::core::lifecycle::recovery::normalize_provider_error_code(message))
            }
            _ => None,
        }
    }

    /// Fixed adapter code derived from typed provider errors. No endpoint,
    /// recognized content or arbitrary vendor message crosses this boundary.
    pub fn safe_code(&self) -> &'static str {
        use crate::clients::transport::connection_diagnostics::{
            connection_reason, ConnectionCheckReason as Reason,
        };
        if matches!(
            self,
            Self::Live(_)
                | Self::OpenAI(_)
                | Self::Gemini(_)
                | Self::Xai(_)
                | Self::BaiduTranslate(_)
                | Self::TencentCloud(_)
                | Self::VolcanoEngine(_)
        ) || self.recognition_failure_label() == Some("audio3_provider_error")
        {
            if let Some(code) = self.recognition_failure_label() {
                return crate::core::lifecycle::recovery::normalize_provider_error_code(code);
            }
        }
        if let Self::MT(error) = self {
            if let Some(label) = error.provider_label() {
                return label;
            }
            if let Some(label) = self.speech_limit_or_scribe_label() {
                return label;
            }
            // The independent recognizer bridge uses status 0 for permanent
            // protocol/setup failures; do not retry them as network failures.
            if matches!(
                error,
                QwenMTClientError::RequestFailed { status_code: 0, message }
                    if matches!(message.as_str(),
                        "gemini_transcribe_protocol_invalid"
                            | "gemini_transcribe_session_rejected"
                            | "xai_stt_protocol_invalid"
                            | "xai_stt_session_rejected"
                            | "custom_speech_protocol_invalid"
                            | "custom_speech_session_rejected")
            ) {
                return "provider_error";
            }
            if error.is_authentication_failure() {
                return "credential_authentication_failed";
            }
            if matches!(
                error,
                QwenMTClientError::RequestFailed {
                    status_code: 400,
                    ..
                } | QwenMTClientError::MissingTextTranslation
                    | QwenMTClientError::UnsupportedSource
            ) {
                return "invalid_configuration";
            }
        }
        let label = self.to_string();
        if crate::core::lifecycle::recovery::provider_error_requires_user_action(&label) {
            return if label == "credential_authentication_failed"
                || label == "custom_speech_authentication_failed"
                || label.contains(".authentication.")
            {
                "credential_authentication_failed"
            } else {
                "invalid_configuration"
            };
        }
        match connection_reason(self) {
            Reason::AuthenticationRejected => "credential_authentication_failed",
            Reason::CredentialsMissing
            | Reason::TextTranslationNotConfigured
            | Reason::InvalidConfiguration
            | Reason::UnsupportedLanguage
            | Reason::OpenRouterPermissionDenied
            | Reason::ServiceNotActivated
            | Reason::QuotaExhausted
            | Reason::AppleSpeechAssetsMissing
            | Reason::AppleSpeechUnavailable
            | Reason::AppleSpeechLanguageUnsupported
            | Reason::AppleTranslationAssetsMissing
            | Reason::AppleTranslationUnavailable
            | Reason::AppleTranslationLanguageUnsupported => "invalid_configuration",
            _ => "transport_error",
        }
    }

    /// Content-free provider label for diagnostics. The wrapped error remains
    /// available for user-facing status, but is never written verbatim to
    /// pipeline logs.
    pub fn diagnostic_label(&self) -> &'static str {
        match self {
            Self::Live(_) => "provider.live_translate",
            Self::MT(_) => "provider.alibaba_high_quality",
            Self::OpenAI(_) => "provider.openai_realtime",
            Self::Gemini(_) => "provider.google_gemini_live",
            Self::AzureOpenAI(_) => "provider.azure_openai_realtime",
            Self::TencentCloud(_) => "provider.tencent_cloud",
            Self::BaiduTranslate(_) => "provider.baidu_translate",
            Self::VolcanoEngine(_) => "provider.volcano_engine",
            Self::Xai(_) => "provider.xai_realtime",
        }
    }
}

#[derive(Debug, thiserror::Error)]
pub enum TranslationClientError {
    #[error("{0}")]
    Network(#[from] ProviderNetworkError),
    #[error("{0}")]
    Live(#[from] LiveTranslateClientError),
    #[error("{0}")]
    MT(#[from] QwenMTClientError),
    #[error("{0}")]
    OpenAI(#[from] OpenAIRealtimeClientError),
    #[error("{0}")]
    Gemini(#[from] GeminiLiveClientError),
    #[error("{0}")]
    AzureOpenAI(#[from] AzureOpenAIRealtimeClientError),
    #[error("{0}")]
    TencentCloud(#[from] TencentCloudClientError),
    #[error("{0}")]
    BaiduTranslate(#[from] BaiduTranslateClientError),
    #[error("{0}")]
    VolcanoEngine(#[from] VolcanoEngineClientError),
    #[error("{0}")]
    Xai(#[from] XAIRealtimeClientError),
    #[error("{0}")]
    Credentials(#[from] ProviderCredentialsError),
}

impl TranslationClientError {
    pub fn diagnostic_label(&self) -> &'static str {
        match self {
            Self::Network(_) => "configuration.network_proxy",
            Self::Live(_) => "configuration.live_translate",
            Self::MT(_) => "configuration.alibaba_high_quality",
            Self::OpenAI(_) => "configuration.openai_realtime",
            Self::Gemini(_) => "configuration.google_gemini_live",
            Self::AzureOpenAI(_) => "configuration.azure_openai_realtime",
            Self::TencentCloud(_) => "configuration.tencent_cloud",
            Self::BaiduTranslate(_) => "configuration.baidu_translate",
            Self::VolcanoEngine(_) => "configuration.volcano_engine",
            Self::Xai(_) => "configuration.xai_realtime",
            Self::Credentials(_) => "configuration.provider_credentials",
        }
    }
}

fn direct_api_key(credentials: &ProviderCredentials) -> Result<&str, ProviderCredentialsError> {
    credentials
        .direct_api_key()
        .ok_or(ProviderCredentialsError::ProviderMismatch)
}

#[cfg(test)]
mod tests;
