use mimi_runtime::core::models::{SourceLanguage, TargetLanguage, TranslationMode};
use mimi_runtime::core::services::configuration::LiveTranslationConfiguration;
use mimi_runtime::core::services::credentials::ProviderCredentials;
use mimi_runtime::core::services::provider::ProviderKind;

#[test]
fn openrouter_realtime_is_a_separate_validated_provider() {
    let credentials = ProviderCredentials::api_key("synthetic-openrouter-key");
    assert!(credentials
        .validated_for(ProviderKind::OpenRouterRealtime)
        .is_ok());
    let configuration = LiveTranslationConfiguration::with_credentials(
        ProviderKind::OpenRouterRealtime,
        credentials,
        SourceLanguage::Automatic,
        TargetLanguage::SimplifiedChinese,
        TranslationMode::Turbo,
    );
    let validated = configuration
        .validated()
        .expect("OpenRouter Realtime config");
    assert_eq!(validated.model_names(), vec!["google/gemini-live-duplex-1"]);
    assert!(!validated.uses_realtime_asr());
    assert!(!validated.uses_independent_asr());
    let mut overridden = configuration.clone();
    overridden.speech_model_overrides.translation = Some("google/gemini-live-duplex-1".into());
    assert!(overridden.validated().is_ok());
}
