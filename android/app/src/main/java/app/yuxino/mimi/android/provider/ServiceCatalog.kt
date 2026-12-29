package app.yuxino.mimi.android.provider

import org.json.JSONObject

/** Pure metadata shared by setup, language selection and session creation. */
data class CredentialField(val id: String, val label: String, val secret: Boolean = true)

enum class ServiceProvider(
    val id: String, val title: String,
    val fields: List<CredentialField>,
) {
    DASHSCOPE("dashscope", "阿里云", listOf(CredentialField("apiKey", "API Key"))),
    OPENAI("openai", "OpenAI", listOf(CredentialField("apiKey", "API Key"))),
    GEMINI("gemini", "Google Gemini", listOf(CredentialField("apiKey", "API Key"))),
    AZURE("azure", "Azure OpenAI",
        listOf(CredentialField("endpoint", "资源地址", false), CredentialField("deployment", "翻译部署名称", false),
            CredentialField("transcriptionDeployment", "转写部署名称", false), CredentialField("apiKey", "API Key"))),
    VOLCANO("volcano", "火山引擎", listOf(CredentialField("apiKey", "API Key"))),
    TENCENT("tencent", "腾讯云",
        listOf(CredentialField("appId", "AppID", false), CredentialField("secretId", "SecretID"), CredentialField("secretKey", "SecretKey"))),
    BAIDU("baidu", "百度翻译",
        listOf(CredentialField("appId", "AppID", false), CredentialField("appKey", "AppKey"))),
    XAI("xai", "xAI Grok", listOf(CredentialField("apiKey", "API Key"))),
    OPENROUTER("openrouter", "OpenRouter",
        listOf(CredentialField("model", "Model", false), CredentialField("apiKey", "API Key"))),
    OPENROUTER_REALTIME("openRouterRealtime", "OpenRouter Realtime", listOf(CredentialField("apiKey", "API Key"))),
    OPENROUTER_REALTIME_ASR("openRouterRealtimeAsr", "OpenRouter Realtime ASR", listOf(CredentialField("apiKey", "API Key"))),
    CUSTOM_HTTP("customOpenAIHttpASR", "Custom HTTP ASR",
        listOf(CredentialField("endpoint", "Endpoint", false), CredentialField("model", "Model", false),
            CredentialField("apiKey", "API Key")));

    val wireProvider: String get() = when (this) {
        DASHSCOPE -> "alibabaCloud"
        OPENAI -> "openAIRealtime"
        GEMINI -> "googleGeminiLive"
        AZURE -> "azureOpenAIRealtime"
        VOLCANO -> "volcanoEngine"
        TENCENT -> "tencentCloud"
        BAIDU -> "baiduTranslate"
        XAI -> "xAIRealtime"
        OPENROUTER -> "openRouter"
        CUSTOM_HTTP -> "customOpenAIHttpASR"
        OPENROUTER_REALTIME -> "openRouterRealtime"
        OPENROUTER_REALTIME_ASR -> "openRouterRealtimeAsr"
    }
    /** Standalone HTTP transcription. OpenRouter is the fixed-endpoint form of the same runtime. */
    val isHttpAsr: Boolean get() = this == OPENROUTER || this == CUSTOM_HTTP
    /** Original captions by default, with an optional independent text translator. */
    val defaultsToOriginalCaptions: Boolean get() = isHttpAsr || this == OPENROUTER_REALTIME_ASR
    val sources: List<String> get() = sourcesForTranslation(TextTranslationProvider.BUILTIN)
    val targets: List<String> get() = targetsForTranslation(TextTranslationProvider.BUILTIN)

    val supportsSpeechEndpointOverride: Boolean get() = this in listOf(DASHSCOPE, OPENAI, GEMINI, XAI)

    fun validSpeechEndpointOverride(input: String): Boolean {
        if (input.isBlank()) return true
        if (!supportsSpeechEndpointOverride) return false
        return try {
            NativeRuntimeConfiguration.exchange(JSONObject().put("operation", "normalize_speech_endpoint")
                .put("provider", wireProvider).put("speechEndpointOverride", input.trim())).getString("endpoint").isNotBlank()
        } catch (_: IllegalArgumentException) { false }
    }

    val supportsSpeechTranslationMode: Boolean get() = this in listOf(OPENAI, GEMINI, AZURE)

    val defaultTranslationModel: String? get() = when (this) {
        OPENROUTER_REALTIME -> "x-ai/grok-voice"
        GEMINI -> "gemini-4-live-translate"
        OPENAI -> "gpt-realtime-translate"
        DASHSCOPE -> "qwen3.8-livetranslate-flash-realtime"
        XAI -> "grok-voice-latest"
        TENCENT -> "hunyuan-translation-lite"
        else -> null
    }

    val defaultRecognitionModel: String? get() = when (this) {
        GEMINI -> "gemini-3.5-transcribe-live"
        OPENAI -> "gpt-live-transcribe"
        DASHSCOPE -> "qwen-audio-3.0-asr-flash-streaming"
        XAI -> "grok-voice-transcribe-2.0"
        OPENROUTER_REALTIME_ASR -> "elevenlabs/scribe-v3-live"
        else -> null
    }

    val defaultSourceTranscriptionModel: String? get() = when (this) {
        OPENAI -> "gpt-realtime-whisper"
        XAI -> "grok-transcribe"
        else -> null
    }

    val supportsSpeechModelOverride: Boolean get() =
        this != OPENROUTER_REALTIME_ASR && (defaultTranslationModel != null || defaultRecognitionModel != null)

    /** Built-in providers whose override field can pull a live model catalog. */
    val supportsProviderModelCatalog: Boolean get() = when (this) {
        OPENAI, GEMINI, XAI, DASHSCOPE, OPENROUTER_REALTIME -> true
        else -> false
    }

    private fun usesIndependentTranslation(alibabaRealtimeMode: String, xaiSpeechMode: String, speechTranslationMode: String): Boolean =
        this == DASHSCOPE && alibabaRealtimeMode != "liveTranslate" || this == XAI && xaiSpeechMode == "asrMt" ||
            supportsSpeechTranslationMode && speechTranslationMode == "asrMt" || defaultsToOriginalCaptions

    private fun route(translation: TextTranslationProvider, alibabaRealtimeMode: String, xaiSpeechMode: String, speechTranslationMode: String): String =
        if (usesIndependentTranslation(alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode)) translation.runtimeRoute() else "followService"

    private fun originalOnly(translation: TextTranslationProvider, alibabaRealtimeMode: String, xaiSpeechMode: String, speechTranslationMode: String): Boolean =
        usesIndependentTranslation(alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode) && (translation == TextTranslationProvider.NONE ||
            (this == XAI || defaultsToOriginalCaptions) && translation == TextTranslationProvider.BUILTIN)

    private fun runtimeTarget(target: String, translation: TextTranslationProvider, alibabaRealtimeMode: String, xaiSpeechMode: String, speechTranslationMode: String): String =
        if (originalOnly(translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode)) "original" else target

    private fun capabilities(translation: TextTranslationProvider, alibabaRealtimeMode: String, xaiSpeechMode: String, speechTranslationMode: String, qwenMtModel: String, target: String = "zh"): JSONObject =
        NativeRuntimeConfiguration.capabilities(wireProvider, route(translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode),
            runtimeTarget(target, translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode), alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode, qwenMtModel)

    fun sourcesForTranslation(translation: TextTranslationProvider, alibabaRealtimeMode: String = "asrMt", xaiSpeechMode: String = "voice", speechTranslationMode: String = "simultaneous", qwenMtModel: String = "lite", target: String = "zh"): List<String> {
        val sources = capabilities(translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode, qwenMtModel, target).strings("sourceLanguages")
        // OpenRouter forwards only ISO-639-1 two-letter `language` values.
        return when (this) {
            OPENROUTER -> sources.filter { it == "auto" || (it.length == 2 && it.all { ch -> ch in 'a'..'z' }) }
            else -> sources
        }
    }

    fun targetsForTranslation(translation: TextTranslationProvider, alibabaRealtimeMode: String = "asrMt", xaiSpeechMode: String = "voice", speechTranslationMode: String = "simultaneous", qwenMtModel: String = "lite"): List<String> =
        capabilities(translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode, qwenMtModel).strings("targetLanguages")

    /** Original-capable routes let a target choice normalize an ASR-only source. */
    fun targetsForLanguageSelection(source: String, translation: TextTranslationProvider,
        alibabaRealtimeMode: String = "asrMt", xaiSpeechMode: String = "voice", speechTranslationMode: String = "simultaneous", qwenMtModel: String = "lite"): List<String> {
        val targets = targetsForTranslation(translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode, qwenMtModel)
        return if ("original" in targets) targets else targets.filter {
            supportsPair(source, it, translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode, qwenMtModel)
        }
    }

    fun supportsPair(source: String, target: String, translation: TextTranslationProvider = TextTranslationProvider.BUILTIN,
        alibabaRealtimeMode: String = "asrMt", xaiSpeechMode: String = "voice", speechTranslationMode: String = "simultaneous", qwenMtModel: String = "lite"): Boolean {
        val effectiveTarget = runtimeTarget(target, translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode)
        val normalized = try { NativeRuntimeConfiguration.normalize(wireProvider, route(translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode),
            source, effectiveTarget, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode, qwenMtModel) }
            catch (_: IllegalArgumentException) { return false }
        return normalized.getString("sourceLanguage") == source && normalized.getString("targetLanguage") == effectiveTarget
    }

    fun normalize(source: String, target: String, translation: TextTranslationProvider = TextTranslationProvider.BUILTIN,
        alibabaRealtimeMode: String = "asrMt", xaiSpeechMode: String = "voice", speechTranslationMode: String = "simultaneous", qwenMtModel: String = "lite"): Pair<String, String> {
        val normalized = NativeRuntimeConfiguration.normalize(wireProvider, route(translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode), source,
            runtimeTarget(target, translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode), alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode, qwenMtModel)
        return normalized.getString("sourceLanguage") to
            if (originalOnly(translation, alibabaRealtimeMode, xaiSpeechMode, speechTranslationMode)) target
            else normalized.getString("targetLanguage")
    }
    fun configured(values: Map<String, String>, speechTranslationMode: String = "simultaneous"): Boolean =
        if (this == CUSTOM_HTTP) !values["endpoint"].isNullOrBlank() && !values["model"].isNullOrBlank()
        else fields.filterNot { this == AZURE && speechTranslationMode == "asrMt" && it.id == "deployment" }
            .all { !values[it.id].isNullOrBlank() }
    companion object {
        fun fromId(id: String): ServiceProvider = entries.firstOrNull { it.id == id } ?: DASHSCOPE
    }
}

/** Only these three protocols may share the same OpenRouter API key. */
internal fun ServiceProvider.canSwitchOpenRouterModeTo(target: ServiceProvider): Boolean =
    pickerEntry == ServiceProvider.OPENROUTER && target.pickerEntry == ServiceProvider.OPENROUTER

/** Rebind only the saved key. Never reinterpret a model or an endpoint as another protocol. */
internal fun ServiceConfiguration.forOpenRouterMode(target: ServiceProvider): ServiceConfiguration {
    require(provider.canSwitchOpenRouterModeTo(target))
    if (target == provider) return this
    val values = mutableMapOf("apiKey" to value("apiKey"))
    if (target == ServiceProvider.OPENROUTER) values["model"] = OPENROUTER_SPEECH_MODEL
    return ServiceConfiguration(target, values)
}


internal val ServiceProvider.pickerEntry: ServiceProvider
    get() = if (this == ServiceProvider.OPENROUTER_REALTIME || this == ServiceProvider.OPENROUTER_REALTIME_ASR) ServiceProvider.OPENROUTER else this

internal data class ServiceProviderGroup(val id: String, val providers: List<ServiceProvider>)

internal val DEFAULT_SERVICE_PROVIDER: ServiceProvider = ServiceProvider.OPENAI

internal val SERVICE_PROVIDER_GROUPS: List<ServiceProviderGroup> = listOf(
    ServiceProviderGroup(
        "cloud",
        listOf(ServiceProvider.OPENAI, ServiceProvider.GEMINI, ServiceProvider.XAI, ServiceProvider.OPENROUTER, ServiceProvider.AZURE),
    ),
    ServiceProviderGroup(
        "moreCloud",
        listOf(ServiceProvider.DASHSCOPE, ServiceProvider.VOLCANO, ServiceProvider.TENCENT, ServiceProvider.BAIDU),
    ),
    ServiceProviderGroup(
        "custom",
        listOf(ServiceProvider.CUSTOM_HTTP),
    ),
)

internal val ORDERED_SERVICE_PROVIDERS: List<ServiceProvider> =
    SERVICE_PROVIDER_GROUPS.flatMap { it.providers }

private fun JSONObject.strings(key: String): List<String> = getJSONArray(key).let { values ->
    (0 until values.length()).map(values::getString)
}

internal fun TextTranslationProvider.runtimeRoute(): String = when (this) {
    TextTranslationProvider.BUILTIN, TextTranslationProvider.NONE -> "followService"
    TextTranslationProvider.DEEPL -> "deepL"
    TextTranslationProvider.DEEPLX -> "deepLX"
    TextTranslationProvider.OPENAI_COMPATIBLE -> "openAICompatible"
    TextTranslationProvider.CHAT_MOCK -> "chatMock"
    TextTranslationProvider.XAI -> "xAI"
}

internal fun normalizeQwenMTModel(value: String?): String = value?.takeIf { it in listOf("lite", "flash", "plus") } ?: "lite"

/** Android-only cleartext permission is checked before shared typed credentials. */
internal fun TranslationConfiguration.runtimeCredentials(): JSONObject? {
    fun validated() = validateTranslationConfiguration(this).let { JSONObject().put("kind", provider.runtimeRoute()) }
    return when (provider) {
        TextTranslationProvider.BUILTIN, TextTranslationProvider.NONE -> null
        TextTranslationProvider.DEEPL -> validated().put("apiKey", apiKey.trim())
        TextTranslationProvider.DEEPLX -> validated().put("endpoint", endpoint.trim()).put("token", apiKey.trim())
        TextTranslationProvider.CHAT_MOCK, TextTranslationProvider.OPENAI_COMPATIBLE ->
            validated().put("endpoint", endpoint.trim()).put("model", model.trim()).put("apiKey", apiKey.trim())
        TextTranslationProvider.XAI -> validated().put("model", model.trim()).put("apiKey", apiKey.trim())
    }
}

/** Serialize native fields without resolving blanks; shared Rust owns identity-bound retention. */
internal fun ServiceConfiguration.runtimeCredentials(): JSONObject {
    fun credential(kind: String) = JSONObject().put("kind", kind)
    fun value(field: String) = this.value(field).trim()
    return when (provider) {
        ServiceProvider.AZURE -> credential("azureOpenAI").put("endpoint", value("endpoint")).put("deployment", value("deployment"))
            .put("transcriptionDeployment", value("transcriptionDeployment")).put("apiKey", value("apiKey"))
        ServiceProvider.TENCENT -> credential("tencentCloud").put("appId", value("appId")).put("secretId", value("secretId")).put("secretKey", value("secretKey"))
        ServiceProvider.BAIDU -> credential("baiduTranslate").put("appId", value("appId")).put("appKey", value("appKey"))
        ServiceProvider.OPENROUTER -> credential("customSpeech").put("endpoint", OPENROUTER_SPEECH_ENDPOINT)
            .put("model", value("model")).put("apiKey", value("apiKey"))
        ServiceProvider.CUSTOM_HTTP -> credential("customSpeech").put("endpoint", value("endpoint"))
            .put("model", value("model")).put("apiKey", value("apiKey"))
        else -> credential("apiKey").put("apiKey", value("apiKey"))
    }
}

/** UI adapters must not turn retained secrets into explicit replacements before shared validation. */
internal fun resolveSpeechCredentialDraft(saved: ServiceConfiguration, values: Map<String, String>, speechTranslationMode: String): Map<String, String> {
    val draft = ServiceConfiguration(saved.provider, values, speechTranslationMode = speechTranslationMode)
    val credentials = NativeRuntimeConfiguration.resolveCredentialsDraft(saved.provider, speechTranslationMode,
        draft.runtimeCredentials(), saved.runtimeCredentials())
    return saved.provider.fields.associate { it.id to credentials.getString(it.id) }
}

/** Adapt saved platform fields only. Recognition, translation and validation run in shared Rust. */
internal fun buildRuntimeConfiguration(
    speech: ServiceConfiguration,
    translation: TranslationConfiguration,
    sourceLanguage: String,
    targetLanguage: String,
    qwenMtModel: String,
    qwenMtModelOverride: String = "",
): JSONObject {
    require(speech.provider.validSpeechEndpointOverride(speech.speechEndpointOverride)) { "speech_endpoint" }
    require(speech.provider.configured(speech.credentials, speech.speechTranslationMode)) { "speech_credentials" }
    require(speech.speechTranslationMode in listOf("simultaneous", "asrMt") &&
        (speech.speechTranslationMode == "simultaneous" || speech.provider.supportsSpeechTranslationMode)) { "speech_mode" }
    val route = if (speech.usesIndependentTextTranslation) translation.provider else TextTranslationProvider.BUILTIN
    val target = if (speech.originalOnly(route)) "original" else targetLanguage
    val text = if (speech.usesIndependentTextTranslation && target != "original") translation.runtimeCredentials() else null
    val credentials = speech.runtimeCredentials()
    return JSONObject()
        .put("provider", speech.provider.wireProvider)
        .put("credentials", credentials)
        .put("textCredentials", text ?: JSONObject.NULL)
        .put("sourceLanguage", sourceLanguage)
        .put("targetLanguage", target)
        .put("qwenMtModel", normalizeQwenMTModel(qwenMtModel))
        .apply {
            val trimmedQwenOverride = qwenMtModelOverride.trim()
            if (trimmedQwenOverride.isNotEmpty()) put("qwenMtModelOverride", trimmedQwenOverride)
        }
        .put("alibabaRealtimeMode", if (speech.usesAlibabaLiveTranslate) "liveTranslate" else "disabled")
        .put("alibabaWorkspaceId", if (speech.provider == ServiceProvider.DASHSCOPE) speech.alibabaWorkspaceId.trim() else "")
        .put("xaiSpeechMode", if (speech.provider == ServiceProvider.XAI) speech.xaiSpeechMode else "voice")
        .put("xaiTextModel", speech.xaiTextModel)
        .put("speechTranslationMode", speech.speechTranslationMode)
        .apply {
            if (speech.speechEndpointOverride.isNotBlank()) put("speechEndpointOverride", speech.speechEndpointOverride.trim())
            val overrides = speech.speechModelOverrides.toRuntimeJson()
            if (overrides != null) put("speechModelOverrides", overrides)
        }
        .put("translationMode", "turbo")
        .put("networkProxy", JSONObject().put("mode", "system").put("url", JSONObject.NULL))
        .put("textNetworkProxy", JSONObject().put("mode", "system").put("url", JSONObject.NULL))
}

/** A recognition check owns no unsaved text-model draft. Rust validates the resulting configuration. */
internal fun buildSpeechProbeConfiguration(
    speechDraft: ServiceConfiguration,
    sourceLanguage: String,
): JSONObject = buildRuntimeConfiguration(speechDraft,
    TranslationConfiguration(provider = TextTranslationProvider.NONE), sourceLanguage, "original", "lite")

private val SPEECH_MODEL_OVERRIDE_REGEX = Regex("^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$")
private val NAMESPACED_SPEECH_MODEL_OVERRIDE_REGEX = Regex("^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$")

internal fun isValidSpeechModelOverride(value: String, allowNamespaced: Boolean = false): Boolean {
    val trimmed = value.trim()
    if (allowNamespaced && trimmed == ServiceProvider.OPENROUTER_REALTIME_ASR.defaultRecognitionModel) return false
    return trimmed.isEmpty() || (if (allowNamespaced) NAMESPACED_SPEECH_MODEL_OVERRIDE_REGEX else SPEECH_MODEL_OVERRIDE_REGEX).matches(trimmed)
}

/** Optional non-secret overrides for built-in speech models; blank keeps runtime defaults. */
data class SpeechModelOverrides(
    val translation: String = "",
    val recognition: String = "",
    val sourceTranscription: String = "",
) {
    val isEmpty: Boolean get() = translation.isBlank() && recognition.isBlank() && sourceTranscription.isBlank()

    fun normalized(): SpeechModelOverrides =
        SpeechModelOverrides(translation.trim(), recognition.trim(), sourceTranscription.trim())

    fun toRuntimeJson(): JSONObject? {
        val clean = normalized()
        if (clean.isEmpty) return null
        return JSONObject().apply {
            if (clean.translation.isNotEmpty()) put("translation", clean.translation)
            if (clean.recognition.isNotEmpty()) put("recognition", clean.recognition)
            if (clean.sourceTranscription.isNotEmpty()) put("sourceTranscription", clean.sourceTranscription)
        }
    }

    companion object {
        fun fromJson(json: JSONObject?): SpeechModelOverrides =
            if (json == null) SpeechModelOverrides()
            else SpeechModelOverrides(
                translation = json.optString("translation", "").trim(),
                recognition = json.optString("recognition", "").trim(),
                sourceTranscription = json.optString("sourceTranscription", "").trim(),
            )
    }
}

/** Never use a data class: generated toString must not expose credentials. */
class ServiceConfiguration(val provider: ServiceProvider, val credentials: Map<String, String>,
    val endpoint: String = "", val model: String = "",
    val alibabaRealtimeMode: String = "asrMt", val alibabaWorkspaceId: String = "",
    val xaiSpeechMode: String = "voice", val xaiTextModel: String = "grok-4.3",
    val speechTranslationMode: String = "simultaneous",
    val speechModelOverrides: SpeechModelOverrides = SpeechModelOverrides(),
    val speechEndpointOverride: String = "") {
    val usesAlibabaLiveTranslate: Boolean get() = provider == ServiceProvider.DASHSCOPE && alibabaRealtimeMode == "liveTranslate"
    val usesIndependentTextTranslation: Boolean get() = provider == ServiceProvider.DASHSCOPE && !usesAlibabaLiveTranslate ||
        provider == ServiceProvider.XAI && xaiSpeechMode == "asrMt" ||
        provider.supportsSpeechTranslationMode && speechTranslationMode == "asrMt" ||
        provider.defaultsToOriginalCaptions
    fun originalOnly(translation: TextTranslationProvider): Boolean = usesIndependentTextTranslation &&
        (translation == TextTranslationProvider.NONE || (provider == ServiceProvider.XAI || provider.defaultsToOriginalCaptions) && translation == TextTranslationProvider.BUILTIN)
    fun value(field: String): String = credentials[field].orEmpty()
    override fun toString(): String = "ServiceConfiguration(${provider.id}, redacted)"
}
