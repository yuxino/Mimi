package app.yuxino.mimi.android.capture

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MediaProjectionIntentsTest {
    @Test
    fun usesDefaultDisplayConfigOnlyOnAndroid14AndAbove() {
        assertFalse(MediaProjectionIntents.usesDefaultDisplayConfig(29))
        assertFalse(MediaProjectionIntents.usesDefaultDisplayConfig(33))
        assertTrue(MediaProjectionIntents.usesDefaultDisplayConfig(34))
        assertTrue(MediaProjectionIntents.usesDefaultDisplayConfig(35))
    }
}
