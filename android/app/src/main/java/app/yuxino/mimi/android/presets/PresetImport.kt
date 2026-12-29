package app.yuxino.mimi.android.presets

import android.app.Activity
import android.content.Intent
import android.graphics.ImageDecoder
import android.net.Uri
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.Lifecycle
import app.yuxino.mimi.android.R
import app.yuxino.mimi.android.capture.MimiService
import app.yuxino.mimi.android.localization.languageDisplayName
import app.yuxino.mimi.android.services.setup.speechProviderName
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.util.concurrent.Executors

internal class PresetImport(private val activity: AppCompatActivity, restoringPicker: Boolean) {
    // Only the outstanding system picker survives recreation. Never restore a proposal.
    var picking = restoringPicker
        private set
    private val worker = Executors.newSingleThreadExecutor()
    private var reading = false
    private var dialog: AlertDialog? = null

    private val picker = activity.activityResultRegistry.register(
        "osu-preset-image", activity, ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (!picking || !active()) return@register
        picking = false
        if (result.resultCode != Activity.RESULT_OK) return@register
        val uri = result.data?.data
        if (uri == null || uri.scheme != "content" || uri.authority.isNullOrBlank() || result.data?.clipData != null) {
            message(R.string.preset_invalid)
            return@register
        }
        reading = true
        worker.execute {
            val result = try {
                read(uri)?.let { ReadResult.Ready(it) } ?: ReadResult.Invalid
            } catch (_: OversizedPresetImage) {
                ReadResult.TooLarge
            } catch (_: Exception) {
                ReadResult.Invalid
            } catch (_: LinkageError) {
                ReadResult.Invalid
            }
            activity.runOnUiThread {
                reading = false
                if (!active()) return@runOnUiThread
                when (result) {
                    is ReadResult.Ready -> preview(result.preset)
                    ReadResult.TooLarge -> showSizeGuidance()
                    ReadResult.Invalid -> message(R.string.preset_invalid)
                }
            }
        }
    }

    fun choose() {
        if (!active() || picking || reading || dialog != null) return
        picking = true
        try {
            picker.launch(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "image/*"
                putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("image/png", "image/jpeg"))
                putExtra(Intent.EXTRA_LOCAL_ONLY, true)
            })
        } catch (_: android.content.ActivityNotFoundException) {
            picking = false
            message(R.string.preset_invalid)
        } catch (_: SecurityException) {
            picking = false
            message(R.string.preset_invalid)
        }
    }

    fun close() {
        worker.shutdownNow()
        dialog?.dismiss()
        dialog = null
    }

    private fun active() = !worker.isShutdown && !activity.isFinishing && !activity.isDestroyed &&
        activity.lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED)

    private fun message(id: Int) = Toast.makeText(activity, id, Toast.LENGTH_LONG).show()

    // A long toast can be truncated. Keep the safe image limits visible until dismissed.
    private fun showSizeGuidance() {
        dialog = AlertDialog.Builder(activity)
            .setTitle(R.string.preset_import)
            .setMessage(activity.getString(R.string.preset_too_large,
                PresetImageLimits.MAX_EDGE, PresetImageLimits.MAX_FILE_MIB))
            .setPositiveButton(android.R.string.ok, null)
            .setOnDismissListener { dismissed -> if (dialog === dismissed) dialog = null }
            .show()
    }

    private sealed interface ReadResult {
        data class Ready(val preset: LanguagePreset) : ReadResult
        data object TooLarge : ReadResult
        data object Invalid : ReadResult
    }

    private fun preview(preset: LanguagePreset) {
        if (MimiService.isSessionBusy) return message(R.string.service_stop_first)
        val proposal = LanguagePreset.Proposal(activity.noBackupFilesDir, preset)
        val exists = proposal.exists()
        val title = speechProviderName(activity, preset.provider) + " · " + languageDisplayName(activity, preset.target)
        val builder = AlertDialog.Builder(activity).setTitle(title)
            .setMessage(if (exists) R.string.preset_duplicate else R.string.preset_preview)
        if (exists) {
            builder.setPositiveButton(android.R.string.ok, null)
        } else {
            builder.setNegativeButton(android.R.string.cancel, null)
                .setPositiveButton(R.string.profiles_save) { shown, _ ->
                    if (shown !== dialog || dialog?.isShowing != true || !active() ||
                        !activity.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) return@setPositiveButton
                    if (MimiService.isSessionBusy) return@setPositiveButton message(R.string.service_stop_first)
                    when (proposal.confirm()) {
                        LanguagePreset.Result.ADDED -> message(R.string.preset_added)
                        LanguagePreset.Result.DUPLICATE -> message(R.string.preset_duplicate)
                        LanguagePreset.Result.FAILED -> message(R.string.service_save_failed)
                        LanguagePreset.Result.CANCELLED -> Unit
                    }
                }
        }
        dialog = builder.setOnDismissListener { dismissed ->
            proposal.cancel()
            if (dialog === dismissed) dialog = null
        }.show()
    }

    private fun read(uri: Uri): LanguagePreset? {
        val bytes = ByteArrayOutputStream()
        activity.contentResolver.openInputStream(uri)?.use { input ->
            val buffer = ByteArray(8192)
            while (true) {
                val count = input.read(buffer)
                if (count < 0) break
                if (count == 0 || Thread.interrupted()) return null
                PresetImageLimits.requireRoomFor(bytes.size(), count)
                bytes.write(buffer, 0, count)
            }
        } ?: return null
        val source = ImageDecoder.createSource(ByteBuffer.wrap(bytes.toByteArray()))
        val bitmap = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
            require(info.mimeType in setOf("image/png", "image/jpeg") && !info.isAnimated)
            PresetImageLimits.requireDimensions(info.size.width, info.size.height)
            decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            decoder.setOnPartialImageListener { false }
        }
        try {
            val w = bitmap.width
            val h = bitmap.height
            val row = IntArray(w)
            val gray = ByteArray(w * h)
            for (y in 0 until h) {
                if (Thread.currentThread().isInterrupted) return null
                bitmap.getPixels(row, 0, w, 0, y, w, 1)
                for (x in row.indices) {
                    val p = row[x]
                    val luma = (77 * (p shr 16 and 255) + 150 * (p shr 8 and 255) + 29 * (p and 255)) shr 8
                    gray[y * w + x] = (255 - (255 - luma) * (p ushr 24) / 255).toByte()
                }
            }
            return PresetQr.decode(w, h, gray)?.let(LanguagePreset::parse)
        } finally {
            bitmap.recycle()
        }
    }
}
