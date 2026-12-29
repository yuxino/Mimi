package app.yuxino.mimi.android.presets

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class PresetImageLimitsTest {
    @Test fun ordinaryPhonePhotoUsesSizeRecovery() {
        assertThrows(OversizedPresetImage::class.java) {
            PresetImageLimits.requireDimensions(4000, 3000)
        }
        assertThrows(OversizedPresetImage::class.java) {
            PresetImageLimits.requireDimensions(3000, 4000)
        }
    }

    @Test fun imageDimensionsRetainBothExactBounds() {
        assertEquals(2048, PresetImageLimits.MAX_EDGE)
        PresetImageLimits.requireDimensions(2048, 2048)
        PresetImageLimits.requireDimensions(21, 21)
        assertThrows(OversizedPresetImage::class.java) {
            PresetImageLimits.requireDimensions(2049, 21)
        }
        assertThrows(OversizedPresetImage::class.java) {
            PresetImageLimits.requireDimensions(21, 2049)
        }
        val tooSmall = assertThrows(IllegalArgumentException::class.java) {
            PresetImageLimits.requireDimensions(20, 20)
        }
        assertEquals(IllegalArgumentException::class.java, tooSmall.javaClass)
    }

    @Test fun encodedImageBoundRemainsFourMibBeforeAppend() {
        assertEquals(4, PresetImageLimits.MAX_FILE_MIB)
        val maxBytes = 4 * 1024 * 1024
        PresetImageLimits.requireRoomFor(maxBytes - 1, 1)
        PresetImageLimits.requireRoomFor(0, maxBytes)
        assertThrows(OversizedPresetImage::class.java) {
            PresetImageLimits.requireRoomFor(maxBytes, 1)
        }
        assertThrows(OversizedPresetImage::class.java) {
            PresetImageLimits.requireRoomFor(maxBytes - 1, 2)
        }
    }
}
