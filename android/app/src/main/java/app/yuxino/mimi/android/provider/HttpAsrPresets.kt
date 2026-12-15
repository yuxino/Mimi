package app.yuxino.mimi.android.provider

internal const val OPENROUTER_SPEECH_ENDPOINT = "https://openrouter.ai/api/v1"
internal const val OPENROUTER_SPEECH_MODEL = "openai/whisper-1"

/** Mirrors desktop `CUSTOM_HTTP_ASR_PRESETS`. OpenRouter uses the JSON transcription body. */
internal data class HttpAsrPreset(
    val id: String,
    val label: String,
    val endpoint: String,
    val model: String,
    val apiKeyUrl: String = "",
    val guideUrl: String = "",
)

internal val HTTP_ASR_PRESETS: List<HttpAsrPreset> = listOf(
    HttpAsrPreset("groq", "Groq", "https://api.groq.com/openai/v1", "whisper-large-v3-turbo",
        "https://console.groq.com/keys", "https://console.groq.com/docs/speech-to-text"),
    HttpAsrPreset("siliconflow", "SiliconFlow", "https://api.siliconflow.cn/v1", "FunAudioLLM/SenseVoiceSmall",
        "https://cloud.siliconflow.cn/account/ak", "https://docs.siliconflow.cn/docs/userguide/quickstart"),
    HttpAsrPreset("openai", "OpenAI", "https://api.openai.com/v1", "gpt-4o-mini-transcribe",
        "https://platform.openai.com/api-keys", "https://platform.openai.com/docs/guides/speech-to-text"),
    HttpAsrPreset("openrouter", "OpenRouter", OPENROUTER_SPEECH_ENDPOINT, OPENROUTER_SPEECH_MODEL,
        "https://openrouter.ai/settings/keys", "https://openrouter.ai/docs/guides/overview/multimodal/stt"),
    HttpAsrPreset("fasterWhisperLocal", "Faster-Whisper (Local)", "http://127.0.0.1:8000/v1", "whisper-1"),
)

internal fun httpAsrPresetForEndpoint(endpoint: String): HttpAsrPreset? {
    val current = endpoint.trim().trimEnd('/')
    return HTTP_ASR_PRESETS.firstOrNull { preset ->
        val base = preset.endpoint.trimEnd('/')
        current == base || current == "$base/audio/transcriptions"
    }
}
