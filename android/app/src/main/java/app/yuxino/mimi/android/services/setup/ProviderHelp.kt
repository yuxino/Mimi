package app.yuxino.mimi.android.services.setup

import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.provider.ServiceProvider
import app.yuxino.mimi.android.provider.TextTranslationProvider
import app.yuxino.mimi.android.services.translation.translationProviderLabel
import app.yuxino.mimi.android.settings.SettingsStore

/** Public official help shared with desktop; Tencent reviewed 2026-10-05. */
internal data class ProviderSetupLink(val label: Int, val url: String)
internal data class ProviderHelp(val setup: Int, val documentation: String, val billing: String,
    val setupLinks: List<ProviderSetupLink> = emptyList())
internal fun providerHelp(provider: ServiceProvider): ProviderHelp = when (provider) {
    ServiceProvider.DASHSCOPE -> ProviderHelp(R.string.guide_help_dashscope,
        "https://help.aliyun.com/zh/model-studio/get-api-key",
        "https://help.aliyun.com/zh/model-studio/model-pricing")
    ServiceProvider.OPENAI -> ProviderHelp(R.string.guide_help_openai,
        "https://developers.openai.com/api/docs/guides/realtime-translation",
        "https://developers.openai.com/api/docs/pricing")
    ServiceProvider.GEMINI -> ProviderHelp(R.string.guide_help_gemini,
        "https://ai.google.dev/gemini-api/docs/api-key",
        "https://ai.google.dev/gemini-api/docs/pricing")
    ServiceProvider.AZURE -> ProviderHelp(R.string.guide_help_azure,
        "https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/realtime-audio",
        "https://azure.microsoft.com/en-us/pricing/details/cognitive-services/openai-service/")
    ServiceProvider.VOLCANO -> ProviderHelp(R.string.guide_help_volcano,
        "https://docs.volcengine.com/docs/DoubaoVoice/SimultaneousInterpretation20APIAccessDocumentation?lang=zh",
        "https://docs.volcengine.com/docs/DoubaoVoice/BillingOverview-15?lang=zh")
    ServiceProvider.TENCENT -> ProviderHelp(R.string.guide_help_tencent,
        "https://cloud.tencent.com/document/api/1093/127565",
        "https://cloud.tencent.com/document/product/1093/35686",
        listOf(
            ProviderSetupLink(R.string.guide_tencent_app_id, "https://console.cloud.tencent.com/developer"),
            ProviderSetupLink(R.string.guide_tencent_secret_pair, "https://console.cloud.tencent.com/cam/capi"),
            ProviderSetupLink(R.string.guide_tencent_asr, "https://console.cloud.tencent.com/asr"),
        ))
    ServiceProvider.BAIDU -> ProviderHelp(R.string.guide_help_baidu,
        "https://ai.baidu.com/ai-doc/MT/2l317egif",
        "https://ai.baidu.com/ai-doc/MT/Tl9pjqsym")
    ServiceProvider.XAI -> ProviderHelp(R.string.guide_help_xai,
        "https://docs.x.ai/developers/quickstart",
        "https://docs.x.ai/developers/pricing")
    ServiceProvider.OPENROUTER -> ProviderHelp(R.string.speech_openrouter_help,
        "https://openrouter.ai/docs/guides/overview/multimodal/stt",
        "https://openrouter.ai/models?output_modalities=transcription")
    ServiceProvider.OPENROUTER_REALTIME -> ProviderHelp(R.string.speech_openrouter_realtime_help,
        "https://openrouter.ai/docs/guides/overview/multimodal/realtime",
        "https://openrouter.ai/docs/guides/overview/multimodal/realtime#supported-realtime-models")
    ServiceProvider.OPENROUTER_REALTIME_ASR -> ProviderHelp(R.string.speech_openrouter_realtime_asr_help,
        "https://openrouter.ai/docs/guides/overview/multimodal/realtime",
        "https://openrouter.ai/elevenlabs/scribe-v3-live")
    ServiceProvider.CUSTOM_HTTP -> ProviderHelp(R.string.speech_custom_http_help,
        "https://platform.openai.com/docs/guides/speech-to-text",
        "https://platform.openai.com/docs/pricing")
}

internal fun providerTitle(context: android.content.Context, provider: ServiceProvider): String {
    val configuration = SettingsStore.configuration(context)
    if (provider == configuration.provider && configuration.usesIndependentTextTranslation) {
        when (val translation = runCatching { SettingsStore.textTranslationProvider(context) }.getOrDefault(TextTranslationProvider.BUILTIN)) {
            TextTranslationProvider.BUILTIN -> if (provider == ServiceProvider.XAI) return context.getString(R.string.translation_xai_original)
                else if (provider.defaultsToOriginalCaptions) return context.getString(R.string.translation_service_original, speechProviderName(context, provider))
            TextTranslationProvider.NONE -> return context.getString(R.string.translation_service_original, speechProviderName(context, provider))
            else -> return context.getString(R.string.translation_service_name, speechProviderName(context, provider), context.getString(
                if (translation == TextTranslationProvider.OPENAI_COMPATIBLE) R.string.translation_service_custom else translationProviderLabel(translation)))
        }
    }
    return speechProviderName(context, provider)
}

internal fun speechProviderName(context: android.content.Context, provider: ServiceProvider): String =
    context.getString(when (provider) {
    ServiceProvider.DASHSCOPE -> R.string.guide_name_dashscope
    ServiceProvider.OPENAI -> R.string.guide_name_openai
    ServiceProvider.GEMINI -> R.string.guide_name_gemini
    ServiceProvider.AZURE -> R.string.guide_name_azure
    ServiceProvider.VOLCANO -> R.string.guide_name_volcano
    ServiceProvider.TENCENT -> R.string.guide_name_tencent
    ServiceProvider.BAIDU -> R.string.guide_name_baidu
    ServiceProvider.XAI -> R.string.guide_name_xai
    ServiceProvider.OPENROUTER -> R.string.speech_openrouter_name
    ServiceProvider.OPENROUTER_REALTIME -> R.string.speech_openrouter_realtime_name
    ServiceProvider.OPENROUTER_REALTIME_ASR -> R.string.speech_openrouter_realtime_asr_name
    ServiceProvider.CUSTOM_HTTP -> R.string.speech_custom_http_name
})

internal fun providerDescription(context: android.content.Context, provider: ServiceProvider): String = context.getString(when (provider) {
    ServiceProvider.DASHSCOPE -> R.string.guide_detail_dashscope
    ServiceProvider.OPENAI -> R.string.guide_detail_openai
    ServiceProvider.GEMINI -> R.string.guide_detail_gemini
    ServiceProvider.AZURE -> R.string.guide_detail_azure
    ServiceProvider.VOLCANO -> R.string.guide_detail_volcano
    ServiceProvider.TENCENT -> R.string.guide_detail_tencent
    ServiceProvider.BAIDU -> R.string.guide_detail_baidu
    ServiceProvider.XAI -> R.string.guide_detail_xai
    ServiceProvider.OPENROUTER -> R.string.speech_openrouter_detail
    ServiceProvider.OPENROUTER_REALTIME -> R.string.speech_openrouter_realtime_detail
    ServiceProvider.OPENROUTER_REALTIME_ASR -> R.string.speech_openrouter_realtime_asr_detail
    ServiceProvider.CUSTOM_HTTP -> R.string.speech_custom_http_detail
})
