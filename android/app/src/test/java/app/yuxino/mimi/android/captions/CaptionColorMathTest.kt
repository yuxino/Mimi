package app.yuxino.mimi.android.captions

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CaptionColorMathTest {
    @Test fun foregroundRemainsDistinctOnUserSelectedSurfaces() {
        val white = 0xFFFFFFFF.toInt()
        val black = 0xFF000000.toInt()
        val yellow = 0xFFFFDE21.toInt()
        for (surface in CaptionColorMath.BG_COLOR_PRESETS + listOf(0xFF787878.toInt(), yellow)) {
            for (ink in listOf(white, black, yellow, surface)) {
                val color = CaptionColorMath.readingInk(ink, surface, 85)
                assertTrue(CaptionColorMath.contrast(color, surface) >= 4.5)
                if (CaptionColorMath.contrast(ink, surface) >= 4.5) assertEquals(ink, color)
                assertEquals(ink, CaptionColorMath.readingInk(ink, surface, 35))
            }
        }
    }

    @Test
    fun parsesAndFormatsHexWithOrWithoutHash() {
        assertEquals(0xFF1E293B.toInt(), CaptionColorMath.parseHexColor("#1e293b"))
        assertEquals(0xFF1E293B.toInt(), CaptionColorMath.parseHexColor(" 1e293b "))
        assertEquals(0xFF000000.toInt(), CaptionColorMath.parseHexColor("#000000"))
        assertEquals(0xFFFFFFFF.toInt(), CaptionColorMath.parseHexColor("ffffff"))
        assertEquals("#1E293B", CaptionColorMath.formatHexColor(0xFF1E293B.toInt()))
        assertEquals("#000000", CaptionColorMath.formatHexColor(0xFF000000.toInt()))
    }

    @Test
    fun rejectsPartialOrInvalidHex() {
        for (invalid in listOf(null, "", "#", "#fff", "12345", "#12345678", "#GG0011", "black")) {
            assertNull(CaptionColorMath.parseHexColor(invalid))
        }
    }

    @Test
    fun detectsLightOpaqueBackgroundSurfaces() {
        assertTrue(CaptionColorMath.isLightColor(0xFFFFFFFF.toInt()))
        assertFalse(CaptionColorMath.isLightColor(0xFF141414.toInt()))
        assertFalse(CaptionColorMath.isLightSurface(0xFF000000.toInt(), 80))
        assertFalse(CaptionColorMath.isLightSurface(0xFF1E293B.toInt(), 90))
        assertTrue(CaptionColorMath.isLightSurface(0xFFFFFFFF.toInt(), 80))
        assertFalse(CaptionColorMath.isLightSurface(0xFFFFFFFF.toInt(), 25))
    }
}
