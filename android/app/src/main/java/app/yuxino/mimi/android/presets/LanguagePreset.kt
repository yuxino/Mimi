package app.yuxino.mimi.android.presets

import app.yuxino.mimi.android.provider.ServiceProvider
import java.io.File

internal object PresetQr {
    init { System.loadLibrary("mimi_preset_qr") }
    external fun decode(width: Int, height: Int, gray: ByteArray): ByteArray?
}

/** A local bookmark for a supported simultaneous translation target, never a profile. */
internal class LanguagePreset private constructor(val provider: ServiceProvider, val target: String) {
    companion object {
        private val providers = listOf(ServiceProvider.GEMINI, ServiceProvider.OPENAI)

        fun parse(bytes: ByteArray): LanguagePreset? {
            if (bytes.size !in 1..32 || bytes.any { it.toInt() !in 32..126 }) return null
            val wire = bytes.toString(Charsets.US_ASCII)
            val provider = providers.firstOrNull { wire.startsWith(it.wireProvider + " ") } ?: return null
            val target = wire.substringAfter(' ')
            if (target !in provider.targets || !provider.supportsPair("auto", target)) return null
            return LanguagePreset(provider, target)
        }

        private fun prefix(provider: ServiceProvider) = "language-preset-v1-${provider.wireProvider}-"

        fun savedTargets(directory: File, provider: ServiceProvider): Set<String> {
            if (provider !in providers) return emptySet()
            val prefix = prefix(provider)
            return directory.list().orEmpty().filter { it.startsWith(prefix) }
                .mapTo(mutableSetOf()) { it.removePrefix(prefix) }
        }
    }

    enum class Result { ADDED, DUPLICATE, FAILED, CANCELLED }

    /** The filename is the entire record. Atomic exclusive creation also covers stale previews. */
    class Proposal(directory: File, val preset: LanguagePreset) {
        private val marker = File(directory, prefix(preset.provider) + preset.target)
        private var pending = true
        fun exists() = marker.exists()
        @Synchronized fun cancel() { pending = false }
        @Synchronized fun confirm(): Result {
            if (!pending) return Result.CANCELLED
            pending = false
            return try {
                if (marker.createNewFile()) Result.ADDED else Result.DUPLICATE
            } catch (_: java.io.IOException) {
                Result.FAILED
            } catch (_: SecurityException) {
                Result.FAILED
            }
        }
    }
}
