package app.yuxino.mimi.android.capture

import android.content.Intent
import android.media.projection.MediaProjectionConfig
import android.media.projection.MediaProjectionManager
import android.os.Build

/**
 * Requests entire-display projection on Android 14+ so system playback capture
 * follows whichever video or streaming app the user switches to, instead of
 * defaulting the system sheet to a single app.
 */
internal object MediaProjectionIntents {
    fun createSystemPlaybackCaptureIntent(manager: MediaProjectionManager): Intent =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            manager.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay())
        } else {
            manager.createScreenCaptureIntent()
        }

    internal fun usesDefaultDisplayConfig(sdkInt: Int): Boolean =
        sdkInt >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE
}
