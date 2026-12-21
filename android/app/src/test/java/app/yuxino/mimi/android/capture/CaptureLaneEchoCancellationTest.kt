package app.yuxino.mimi.android.capture

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CaptureLaneEchoCancellationTest {
    @Test
    fun enablesEchoCancellationOnlyForMicrophoneInDualInputMode() {
        assertFalse(shouldEnableAcousticEchoCancellation(CaptureInput.SYSTEM, CaptureSource.SYSTEM))
        assertFalse(shouldEnableAcousticEchoCancellation(CaptureInput.MICROPHONE, CaptureSource.MICROPHONE))
        assertFalse(shouldEnableAcousticEchoCancellation(CaptureInput.BOTH, CaptureSource.SYSTEM))
        assertTrue(shouldEnableAcousticEchoCancellation(CaptureInput.BOTH, CaptureSource.MICROPHONE))
    }
}
