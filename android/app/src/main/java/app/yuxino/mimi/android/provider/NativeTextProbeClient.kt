package app.yuxino.mimi.android.provider

import org.json.JSONObject
import java.util.concurrent.Executor
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

fun interface TranslationCall { fun cancel() }

sealed class TranslationResult {
    data class Success(val text: String, val elapsedMs: Long) : TranslationResult() {
        override fun toString() = "TranslationResult.Success(elapsedMs=$elapsedMs)"
    }
    data class Failure(val code: String, val elapsedMs: Long) : TranslationResult()
}

/** A UI adapter to PC's bounded text diagnostic; no speech credentials or text parser here. */
internal class NativeTextProbeClient(
    private val exchange: (JSONObject) -> JSONObject = NativeRuntimeConfiguration::exchange,
    private val networkSnapshot: (JSONObject) -> JSONObject = NativeRuntimeNetwork::textSnapshot,
    private val executor: Executor = worker,
    private val speech: Boolean = false,
) {
    fun check(configuration: JSONObject, callback: (TranslationResult) -> Unit): TranslationCall {
        val stage = if (speech) "speech" else "text"
        val gate = Any()
        var cancelled = false
        var handle: Long? = null
        fun cancelHandle(value: Long) {
            runCatching { exchange(JSONObject().put("operation", "${stage}_probe_cancel").put("handle", value)) }
        }
        fun deliver(result: TranslationResult) = synchronized(gate) { if (!cancelled) callback(result) }
        executor.execute {
            val started = System.nanoTime()
            var ownedHandle: Long? = null
            try {
                if (synchronized(gate) { cancelled }) return@execute
                val network = networkSnapshot(configuration)
                if (synchronized(gate) { cancelled }) return@execute
                val created = exchange(JSONObject().put("operation", "create_${stage}_probe")
                    .put("configuration", configuration).put("network", network)).getLong("handle")
                ownedHandle = created
                synchronized(gate) { handle = created }
                while (!synchronized(gate) { cancelled }) {
                    val state = exchange(JSONObject().put("operation", "${stage}_probe_poll").put("handle", created))
                    if (state.getBoolean("finished")) {
                        deliver(nativeTextProbeResult(state.getJSONObject("result")))
                        break
                    }
                    Thread.sleep(100)
                }
            } catch (_: Exception) {
                deliver(TranslationResult.Failure("translation_network",
                    TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - started).coerceAtLeast(0)))
            } finally {
                synchronized(gate) { handle = null }
                ownedHandle?.let(::cancelHandle)
            }
        }
        return TranslationCall {
            val current = synchronized(gate) { cancelled = true; handle }
            current?.let(::cancelHandle)
        }
    }

    private companion object {
        val worker: Executor = Executors.newFixedThreadPool(2) { action ->
            Thread(action, "mimi-service-probe-ui").apply { isDaemon = true }
        }
    }
}

internal fun buildTextProbeConfiguration(
    configuration: TranslationConfiguration,
    source: String,
    target: String,
    model: String,
): JSONObject = JSONObject()
    .put("credentials", requireNotNull(configuration.runtimeCredentials()) { "translation_provider" })
    .put("sourceLanguage", source)
    .put("targetLanguage", target)
    .put("qwenMtModel", normalizeQwenMTModel(model))

/** Only the shared diagnostic's fixed labels affect display; response content stays in Rust. */
internal fun nativeTextProbeResult(result: JSONObject): TranslationResult {
    val elapsed = result.optLong("elapsedMs", 0).coerceAtLeast(0)
    if (result.optString("service") == "available") return TranslationResult.Success("", elapsed)
    val code = when (result.optString("reason")) {
        "authenticationRejected", "credentialsMissing", "credentialsAccessDenied" -> "translation_http_401"
        "quotaExhausted" -> "service_quota_exhausted"
        "concurrencyLimited" -> "translation_http_429"
        "permissionDenied" -> "provider_permission_denied"
        "regionUnsupported" -> "provider_region_unsupported"
        "modelUnavailable" -> "provider_model_unavailable"
        "openRouterPermissionDenied" -> "openrouter_scribe_permission_denied"
        "serviceNotActivated" -> "tencent_service_activation_required"
        "timeout" -> "translation_timeout"
        "unreachable" -> "provider_unreachable"
        else -> "translation_network"
    }
    return TranslationResult.Failure(code, elapsed)
}
