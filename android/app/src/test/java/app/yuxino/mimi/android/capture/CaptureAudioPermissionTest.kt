package app.yuxino.mimi.android.capture

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CaptureAudioPermissionTest {
    @Test fun firstRequestAndRetryableDenialKeepTheSystemPrompt() {
        // Android reports no rationale both before the first prompt and after a permanent denial.
        assertFalse(AudioPermissionRecovery.offerSettings(fromHome = true, denied = false, showRationale = false))
        assertFalse(AudioPermissionRecovery.offerSettings(fromHome = true, denied = true, showRationale = true))
    }

    @Test fun blockedPromptRequiresAnExplicitRetryFromHome() {
        assertTrue(AudioPermissionRecovery.offerSettings(fromHome = true, denied = true, showRationale = false))
        assertFalse(AudioPermissionRecovery.offerSettings(fromHome = false, denied = true, showRationale = false))
    }

    @Test fun comingBackNeverResumesCaptureEvenWhenThePermissionWasGranted() {
        for (granted in listOf(false, true)) {
            assertEquals(CaptureStartResult.CANCELLED,
                AudioPermissionRecovery.afterSettings(permissionOnly = false, granted = granted, overlay = true))
        }
    }

    @Test fun guideCanFinishOnlyThePermissionCheckAndRequiresBothGrants() {
        assertEquals(CaptureStartResult.CANCELLED,
            AudioPermissionRecovery.afterSettings(permissionOnly = true, granted = false, overlay = true))
        assertEquals(CaptureStartResult.CANCELLED,
            AudioPermissionRecovery.afterSettings(permissionOnly = true, granted = true, overlay = false))
        assertEquals(CaptureStartResult.PERMISSIONS_READY,
            AudioPermissionRecovery.afterSettings(permissionOnly = true, granted = true, overlay = true))
    }
}
