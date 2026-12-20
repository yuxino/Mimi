use mimi_runtime::core::models::{SourceLanguage, TargetLanguage, TranslationMode};
use mimi_runtime::core::services::configuration::LiveTranslationConfiguration;
use mimi_runtime::core::services::credentials::ProviderCredentials;
use mimi_runtime::core::services::provider::ProviderKind;

#[test]
fn openrouter_scribe_is_a_separate_standalone_provider() {
    let credentials = ProviderCredentials::api_key("synthetic-openrouter-key");
    assert!(credentials
        .validated_for(ProviderKind::OpenRouterRealtimeAsr)
        .is_ok());
    let configuration = LiveTranslationConfiguration::with_credentials(
        ProviderKind::OpenRouterRealtimeAsr,
        credentials,
        SourceLanguage::Automatic,
        TargetLanguage::Original,
        TranslationMode::Turbo,
    );
    let validated = configuration.validated().expect("Scribe original config");
    assert_eq!(validated.model_names(), vec!["elevenlabs/scribe-v3-live"]);
    assert!(validated.is_standalone_asr());
    assert!(!validated.uses_realtime_asr());
    assert!(!validated.uses_independent_asr());
    assert!(validated.text_credentials.is_none());
    let endpoints = validated.network_endpoints().expect("endpoints");
    assert!(endpoints
        .0
        .starts_with("wss://openrouter.ai/api/alpha/realtime"));
    assert!(!endpoints.0.contains("synthetic-openrouter-key"));
    assert!(endpoints.1.is_none());
}

#[test]
fn scribe_rejects_model_override_and_missing_text_credentials() {
    let mut overridden = LiveTranslationConfiguration::with_credentials(
        ProviderKind::OpenRouterRealtimeAsr,
        ProviderCredentials::api_key("synthetic-openrouter-key"),
        SourceLanguage::English,
        TargetLanguage::Original,
        TranslationMode::Turbo,
    );
    overridden.speech_model_overrides.recognition = Some("elevenlabs/scribe-v3-live".into());
    assert!(overridden.validated().is_err());

    let translating = LiveTranslationConfiguration::with_credentials(
        ProviderKind::OpenRouterRealtimeAsr,
        ProviderCredentials::api_key("synthetic-openrouter-key"),
        SourceLanguage::Japanese,
        TargetLanguage::SimplifiedChinese,
        TranslationMode::Turbo,
    );
    assert!(translating.validated().is_err());
}

#[test]
fn existing_openrouter_modes_keep_their_credential_shapes() {
    let http = ProviderCredentials::CustomSpeech {
        endpoint: "https://openrouter.ai/api/v1".into(),
        model: "openai/whisper-1".into(),
        api_key: "synthetic-http-key".into(),
    }
    .validated_for(ProviderKind::OpenRouter)
    .unwrap();
    match http {
        ProviderCredentials::CustomSpeech { model, .. } => assert_eq!(model, "openai/whisper-1"),
        other => panic!("unexpected {other:?}"),
    }
    assert!(ProviderCredentials::api_key("synthetic-realtime-key")
        .validated_for(ProviderKind::OpenRouterRealtime)
        .is_ok());
    assert!(ProviderCredentials::api_key("synthetic-scribe-key")
        .validated_for(ProviderKind::OpenRouter)
        .is_err());
}

#[test]
fn scribe_in_other_openrouter_modes_is_rejected_only_at_session_validation() {
    let model = "elevenlabs/scribe-v3-live";
    let http = ProviderCredentials::CustomSpeech {
        endpoint: "https://example.test/v1".into(),
        model: model.into(),
        api_key: "synthetic".into(),
    };
    for provider in [ProviderKind::OpenRouter, ProviderKind::CustomOpenAIHttpASR] {
        let saved = http
            .validated_for(provider)
            .expect("old records stay readable");
        let config = LiveTranslationConfiguration::with_credentials(
            provider,
            saved,
            SourceLanguage::Automatic,
            TargetLanguage::Original,
            TranslationMode::Turbo,
        );
        if provider == ProviderKind::OpenRouter {
            assert_eq!(
                config.validated().unwrap_err().to_string(),
                "openrouter_scribe_wrong_mode"
            );
        } else {
            assert!(config.validated().is_ok());
        }
    }
    let mut realtime = LiveTranslationConfiguration::with_credentials(
        ProviderKind::OpenRouterRealtime,
        ProviderCredentials::api_key("synthetic"),
        SourceLanguage::Automatic,
        TargetLanguage::English,
        TranslationMode::Turbo,
    );
    realtime.speech_model_overrides.translation = Some(model.into());
    assert_eq!(
        realtime.validated().unwrap_err().to_string(),
        "openrouter_scribe_wrong_mode"
    );
}
