package app.yuxino.mimi.android.settings

import android.content.Context
import android.content.SharedPreferences
import android.content.res.Configuration

/**
 * Orientation-scoped overlay geometry persistence.
 *
 * Portrait keeps the historical preference keys so upgrades and existing tests
 * preserve their saved placement. Landscape reads dedicated companion keys when
 * present and otherwise falls back to portrait until the user adjusts the
 * overlay in landscape.
 */
internal object OverlayGeometryPreferences {
    const val KEY_OVERLAY_X = "overlay_x"
    const val KEY_OVERLAY_Y = "overlay_y"
    const val KEY_EXPANDED_X = "expanded_overlay_x"
    const val KEY_EXPANDED_Y = "expanded_overlay_y"
    const val KEY_OVERLAY_WIDTH = "overlay_width_percent"
    const val KEY_OVERLAY_HEIGHT = "overlay_height_percent"

    const val KEY_OVERLAY_X_LANDSCAPE = "overlay_x_landscape"
    const val KEY_OVERLAY_Y_LANDSCAPE = "overlay_y_landscape"
    const val KEY_EXPANDED_X_LANDSCAPE = "expanded_overlay_x_landscape"
    const val KEY_EXPANDED_Y_LANDSCAPE = "expanded_overlay_y_landscape"
    const val KEY_OVERLAY_WIDTH_LANDSCAPE = "overlay_width_percent_landscape"
    const val KEY_OVERLAY_HEIGHT_LANDSCAPE = "overlay_height_percent_landscape"

    val OBSERVED_KEYS: Set<String> = setOf(
        KEY_OVERLAY_X,
        KEY_OVERLAY_Y,
        KEY_EXPANDED_X,
        KEY_EXPANDED_Y,
        KEY_OVERLAY_WIDTH,
        KEY_OVERLAY_HEIGHT,
        KEY_OVERLAY_X_LANDSCAPE,
        KEY_OVERLAY_Y_LANDSCAPE,
        KEY_EXPANDED_X_LANDSCAPE,
        KEY_EXPANDED_Y_LANDSCAPE,
        KEY_OVERLAY_WIDTH_LANDSCAPE,
        KEY_OVERLAY_HEIGHT_LANDSCAPE,
    )

    fun isLandscape(context: Context): Boolean =
        context.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

    fun overlayYOffset(preferences: SharedPreferences, landscape: Boolean): Int =
        readInt(preferences, KEY_OVERLAY_Y, KEY_OVERLAY_Y_LANDSCAPE, landscape, 48).coerceIn(0, 2000)

    fun expandedYOffset(preferences: SharedPreferences, landscape: Boolean): Int =
        readInt(preferences, KEY_EXPANDED_Y, KEY_EXPANDED_Y_LANDSCAPE, landscape, 48).coerceIn(0, 2000)

    fun overlayXOffset(preferences: SharedPreferences, expanded: Boolean, landscape: Boolean): Int {
        val portraitKey = if (expanded) KEY_EXPANDED_X else KEY_OVERLAY_X
        val landscapeKey = if (expanded) KEY_EXPANDED_X_LANDSCAPE else KEY_OVERLAY_X_LANDSCAPE
        return readInt(preferences, portraitKey, landscapeKey, landscape, 0).coerceIn(-2000, 2000)
    }

    fun overlayWidthPercent(preferences: SharedPreferences, landscape: Boolean): Int =
        readInt(preferences, KEY_OVERLAY_WIDTH, KEY_OVERLAY_WIDTH_LANDSCAPE, landscape, 92).coerceIn(55, 100)

    fun overlayHeightPercent(
        preferences: SharedPreferences,
        landscape: Boolean,
        defaultHeight: Int = SettingsStore.DEFAULT_OVERLAY_HEIGHT,
    ): Int = readInt(preferences, KEY_OVERLAY_HEIGHT, KEY_OVERLAY_HEIGHT_LANDSCAPE, landscape, defaultHeight)
        .coerceIn(10, 70)

    fun setOverlayWidthPercent(preferences: SharedPreferences, landscape: Boolean, value: Int) {
        val key = if (landscape) KEY_OVERLAY_WIDTH_LANDSCAPE else KEY_OVERLAY_WIDTH
        SettingsStore.writePreferenceWithRollback(preferences, listOf(key)) {
            it.putInt(key, value.coerceIn(55, 100))
        }
    }

    fun setOverlayHeightPercent(preferences: SharedPreferences, landscape: Boolean, value: Int) {
        val key = if (landscape) KEY_OVERLAY_HEIGHT_LANDSCAPE else KEY_OVERLAY_HEIGHT
        SettingsStore.writePreferenceWithRollback(preferences, listOf(key)) {
            it.putInt(key, value.coerceIn(10, 70))
        }
    }

    fun setOverlayPosition(
        preferences: SharedPreferences,
        expanded: Boolean,
        landscape: Boolean,
        x: Int,
        y: Int,
    ) {
        val xKey = when {
            expanded && landscape -> KEY_EXPANDED_X_LANDSCAPE
            expanded -> KEY_EXPANDED_X
            landscape -> KEY_OVERLAY_X_LANDSCAPE
            else -> KEY_OVERLAY_X
        }
        val yKey = when {
            expanded && landscape -> KEY_EXPANDED_Y_LANDSCAPE
            expanded -> KEY_EXPANDED_Y
            landscape -> KEY_OVERLAY_Y_LANDSCAPE
            else -> KEY_OVERLAY_Y
        }
        SettingsStore.writePreferenceWithRollback(preferences, listOf(xKey, yKey)) {
            it.putInt(xKey, x.coerceIn(-2000, 2000))
                .putInt(yKey, y.coerceIn(0, 2000))
        }
    }

    fun setOverlayBounds(
        preferences: SharedPreferences,
        landscape: Boolean,
        width: Int,
        height: Int,
        x: Int,
        y: Int,
    ) {
        val widthKey = if (landscape) KEY_OVERLAY_WIDTH_LANDSCAPE else KEY_OVERLAY_WIDTH
        val heightKey = if (landscape) KEY_OVERLAY_HEIGHT_LANDSCAPE else KEY_OVERLAY_HEIGHT
        val xKey = if (landscape) KEY_EXPANDED_X_LANDSCAPE else KEY_EXPANDED_X
        val yKey = if (landscape) KEY_EXPANDED_Y_LANDSCAPE else KEY_EXPANDED_Y
        SettingsStore.writePreferenceWithRollback(preferences, listOf(widthKey, heightKey, xKey, yKey)) {
            it.putInt(widthKey, width.coerceIn(55, 100))
                .putInt(heightKey, height.coerceIn(10, 70))
                .putInt(xKey, x.coerceIn(-2000, 2000))
                .putInt(yKey, y.coerceIn(0, 2000))
        }
    }

    fun clearOverlayPosition(preferences: SharedPreferences) {
        val keys = listOf(
            KEY_OVERLAY_Y,
            KEY_OVERLAY_X,
            KEY_EXPANDED_Y,
            KEY_EXPANDED_X,
            KEY_OVERLAY_Y_LANDSCAPE,
            KEY_OVERLAY_X_LANDSCAPE,
            KEY_EXPANDED_Y_LANDSCAPE,
            KEY_EXPANDED_X_LANDSCAPE,
        )
        SettingsStore.writePreferenceWithRollback(preferences, keys) {
            it.putInt(KEY_OVERLAY_Y, 48)
                .putInt(KEY_OVERLAY_X, 0)
                .putInt(KEY_EXPANDED_Y, 48)
                .putInt(KEY_EXPANDED_X, 0)
                .remove(KEY_OVERLAY_Y_LANDSCAPE)
                .remove(KEY_OVERLAY_X_LANDSCAPE)
                .remove(KEY_EXPANDED_Y_LANDSCAPE)
                .remove(KEY_EXPANDED_X_LANDSCAPE)
        }
    }

    private fun readInt(
        preferences: SharedPreferences,
        portraitKey: String,
        landscapeKey: String,
        landscape: Boolean,
        default: Int,
    ): Int = if (landscape && preferences.contains(landscapeKey)) {
        preferences.getInt(landscapeKey, default)
    } else {
        preferences.getInt(portraitKey, default)
    }
}
