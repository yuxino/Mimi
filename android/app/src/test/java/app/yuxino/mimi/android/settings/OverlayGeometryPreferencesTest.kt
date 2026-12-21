package app.yuxino.mimi.android.settings

import android.content.SharedPreferences
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Test

class OverlayGeometryPreferencesTest {
    private class MemoryPreferences(initial: Map<String, Any?> = emptyMap()) : SharedPreferences {
        private val map = initial.toMutableMap()
        var failCommit = false

        override fun getAll(): MutableMap<String, *> = map.toMutableMap()
        override fun getString(key: String?, defValue: String?): String? = (map[key] as? String) ?: defValue
        override fun getStringSet(key: String?, defValues: MutableSet<String>?): MutableSet<String>? {
            @Suppress("UNCHECKED_CAST")
            return (map[key] as? Set<String>)?.toMutableSet() ?: defValues
        }
        override fun getInt(key: String?, defValue: Int): Int = (map[key] as? Int) ?: defValue
        override fun getLong(key: String?, defValue: Long): Long = (map[key] as? Long) ?: defValue
        override fun getFloat(key: String?, defValue: Float): Float = (map[key] as? Float) ?: defValue
        override fun getBoolean(key: String?, defValue: Boolean): Boolean = (map[key] as? Boolean) ?: defValue
        override fun contains(key: String?): Boolean = map.containsKey(key)

        override fun edit(): SharedPreferences.Editor = object : SharedPreferences.Editor {
            private val pending = mutableMapOf<String, Any?>()
            private val removals = mutableSetOf<String>()
            private var clearAll = false

            override fun putString(key: String, value: String?): SharedPreferences.Editor = apply {
                if (value == null) removals.add(key) else { removals.remove(key); pending[key] = value }
            }
            override fun putStringSet(key: String, values: MutableSet<String>?): SharedPreferences.Editor = apply {
                if (values == null) removals.add(key) else { removals.remove(key); pending[key] = values.toSet() }
            }
            override fun putInt(key: String, value: Int): SharedPreferences.Editor = apply {
                removals.remove(key); pending[key] = value
            }
            override fun putLong(key: String, value: Long): SharedPreferences.Editor = apply {
                removals.remove(key); pending[key] = value
            }
            override fun putFloat(key: String, value: Float): SharedPreferences.Editor = apply {
                removals.remove(key); pending[key] = value
            }
            override fun putBoolean(key: String, value: Boolean): SharedPreferences.Editor = apply {
                removals.remove(key); pending[key] = value
            }
            override fun remove(key: String): SharedPreferences.Editor = apply {
                pending.remove(key); removals.add(key)
            }
            override fun clear(): SharedPreferences.Editor = apply { clearAll = true }

            override fun commit(): Boolean {
                apply()
                return !failCommit
            }

            override fun apply() {
                if (clearAll) map.clear()
                removals.forEach { map.remove(it) }
                map.putAll(pending)
            }
        }

        override fun registerOnSharedPreferenceChangeListener(listener: SharedPreferences.OnSharedPreferenceChangeListener?) = Unit
        override fun unregisterOnSharedPreferenceChangeListener(listener: SharedPreferences.OnSharedPreferenceChangeListener?) = Unit
    }

    @Test
    fun unsetLandscapeFallsBackToPortraitGeometry() {
        val prefs = MemoryPreferences()
        assertEquals(92, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = false))
        assertEquals(92, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = true))
        assertEquals(SettingsStore.DEFAULT_OVERLAY_HEIGHT, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = true))
        assertEquals(48, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = true))
        assertEquals(0, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = true))

        OverlayGeometryPreferences.setOverlayBounds(prefs, landscape = false, width = 84, height = 24, x = -18, y = 112)
        assertEquals(84, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = true))
        assertEquals(24, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = true))
        assertEquals(-18, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = true))
        assertEquals(112, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = true))
    }

    @Test
    fun landscapeCustomizationDoesNotOverwritePortraitAndSurvivesPortraitEdits() {
        val prefs = MemoryPreferences()
        OverlayGeometryPreferences.setOverlayBounds(prefs, landscape = false, width = 90, height = 22, x = 12, y = 140)
        OverlayGeometryPreferences.setOverlayBounds(prefs, landscape = true, width = 68, height = 16, x = -24, y = 16)

        // Portrait remains intact after landscape drag/resize.
        assertEquals(90, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = false))
        assertEquals(22, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = false))
        assertEquals(12, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = false))
        assertEquals(140, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = false))

        // Landscape keeps its own saved geometry.
        assertEquals(68, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = true))
        assertEquals(16, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = true))
        assertEquals(-24, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = true))
        assertEquals(16, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = true))

        // Editing portrait afterwards does not clobber landscape.
        OverlayGeometryPreferences.setOverlayWidthPercent(prefs, landscape = false, value = 80)
        OverlayGeometryPreferences.setOverlayHeightPercent(prefs, landscape = false, value = 30)
        OverlayGeometryPreferences.setOverlayPosition(prefs, expanded = true, landscape = false, x = 40, y = 200)
        assertEquals(68, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = true))
        assertEquals(16, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = true))
        assertEquals(-24, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = true))
        assertEquals(16, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = true))
    }

    @Test
    fun clearOverlayPositionResetsBothOrientationsWhileKeepingCustomSizes() {
        val prefs = MemoryPreferences()
        OverlayGeometryPreferences.setOverlayBounds(prefs, landscape = false, width = 86, height = 25, x = 30, y = 180)
        OverlayGeometryPreferences.setOverlayBounds(prefs, landscape = true, width = 64, height = 15, x = -45, y = 12)
        OverlayGeometryPreferences.setOverlayPosition(prefs, expanded = false, landscape = true, x = 22, y = 60)

        OverlayGeometryPreferences.clearOverlayPosition(prefs)

        assertEquals(0, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = false))
        assertEquals(48, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = false))
        assertEquals(0, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = true))
        assertEquals(48, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = true))
        assertEquals(0, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = false, landscape = true))
        assertEquals(48, OverlayGeometryPreferences.overlayYOffset(prefs, landscape = true))
        assertFalse(prefs.contains(OverlayGeometryPreferences.KEY_EXPANDED_X_LANDSCAPE))
        assertFalse(prefs.contains(OverlayGeometryPreferences.KEY_EXPANDED_Y_LANDSCAPE))

        // Custom widths and heights remain untouched in both orientations.
        assertEquals(86, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = false))
        assertEquals(25, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = false))
        assertEquals(64, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = true))
        assertEquals(15, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = true))
    }

    @Test
    fun clampsValuesAndRollsBackFailedLandscapeCommits() {
        val prefs = MemoryPreferences()
        OverlayGeometryPreferences.setOverlayBounds(prefs, landscape = true, width = 200, height = 3, x = -9999, y = -10)
        assertEquals(100, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = true))
        assertEquals(10, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = true))
        assertEquals(-2000, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = true))
        assertEquals(0, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = true))

        prefs.failCommit = true
        assertThrows(IllegalStateException::class.java) {
            OverlayGeometryPreferences.setOverlayBounds(prefs, landscape = true, width = 70, height = 28, x = 50, y = 90)
        }
        assertEquals(100, OverlayGeometryPreferences.overlayWidthPercent(prefs, landscape = true))
        assertEquals(10, OverlayGeometryPreferences.overlayHeightPercent(prefs, landscape = true))
        assertEquals(-2000, OverlayGeometryPreferences.overlayXOffset(prefs, expanded = true, landscape = true))
        assertEquals(0, OverlayGeometryPreferences.expandedYOffset(prefs, landscape = true))
    }
}
