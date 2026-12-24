package app.yuxino.mimi.android

import android.app.Activity
import android.app.Instrumentation
import android.content.Intent
import android.graphics.Bitmap
import android.os.Bundle
import android.os.SystemClock
import android.provider.Settings
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.inspector.WindowInspector
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Spinner
import android.widget.TextView
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import app.yuxino.mimi.android.acceptance.LiveAcceptanceChecks
import app.yuxino.mimi.android.acceptance.PrivateAcceptanceInputChecks
import app.yuxino.mimi.android.captions.CaptionLiveReadingChecks
import app.yuxino.mimi.android.captions.CaptionPanelView
import app.yuxino.mimi.android.captions.CaptionPreviewParityChecks
import app.yuxino.mimi.android.captions.CaptionScrollContinuityChecks
import app.yuxino.mimi.android.captions.CaptionStreamingChecks
import app.yuxino.mimi.android.captions.SubtitlePreviewView
import app.yuxino.mimi.android.captions.checkLatestCompactCaption
import app.yuxino.mimi.android.captions.openCaptionStyles
import app.yuxino.mimi.android.captions.overlay.OverlayInteractionChecks
import app.yuxino.mimi.android.captions.overlay.OverlayListeningChecks
import app.yuxino.mimi.android.captions.overlay.checkNoFloatingAppearanceEditor
import app.yuxino.mimi.android.captions.overlay.checkOverlayChromeAlignment
import app.yuxino.mimi.android.capture.CaptureInput
import app.yuxino.mimi.android.capture.CaptureSourcesChecks
import app.yuxino.mimi.android.capture.MimiService
import app.yuxino.mimi.android.capture.PlaybackCaptureChecks
import app.yuxino.mimi.android.localization.InterfaceLanguage
import app.yuxino.mimi.android.localization.InterfaceLanguageChecks
import app.yuxino.mimi.android.onboarding.FirstRunGuide
import app.yuxino.mimi.android.onboarding.projectionSharingEnded
import app.yuxino.mimi.android.provider.ServiceProvider
import app.yuxino.mimi.android.provider.SubtitleBus
import app.yuxino.mimi.android.services.acceptance.ChatMockSettingsChecks
import app.yuxino.mimi.android.services.editor.ModelSelectionChecks
import app.yuxino.mimi.android.services.editor.ServiceDraftRecreationChecks
import app.yuxino.mimi.android.services.editor.ServiceSettingsActivity
import app.yuxino.mimi.android.services.editor.SpeechCredentialDraftChecks
import app.yuxino.mimi.android.services.profiles.CredentialMatchChecks
import app.yuxino.mimi.android.services.profiles.ServiceProfileChecks
import app.yuxino.mimi.android.services.profiles.copyProfileScreenshots
import app.yuxino.mimi.android.services.profiles.runDesktopDevProfileImport
import app.yuxino.mimi.android.services.translation.TextCheckStateChecks
import app.yuxino.mimi.android.sessions.SavedSessionChecks
import app.yuxino.mimi.android.sessions.SavedSessionOverlayChecks
import app.yuxino.mimi.android.settings.SettingsStore
import app.yuxino.mimi.android.shortcuts.CaptionEdgeStabilityChecks
import app.yuxino.mimi.android.ui.HelpInteractionChecks
import app.yuxino.mimi.android.ui.LayoutWorkloadChecks
import app.yuxino.mimi.android.ui.RuntimeFeedbackChecks
import app.yuxino.mimi.android.updates.AppUpdateChecks
import com.google.android.material.materialswitch.MaterialSwitch
import com.google.android.material.textfield.TextInputEditText
import java.io.File

/** Native UI checks plus an explicitly selected synthetic system-playback capture probe. */
class UiSmokeInstrumentation : Instrumentation() {
    private var theme = "light"
    private var demo = false
    private var guideCopy = false
    private var firstRun = false
    private var immersiveHelp = false
    private var playbackCapture = false
    private var chatMock = false
    private var interfaceLanguage = false
    private var captureArguments: Bundle? = null
    private var guideLocale = "en"
    private var overlayPreview = false
    private var expectLandscape = false
    private var screenshots = 0
    private var restoreTarget: String? = null
    private var restoreFont: Int? = null
    private var restoreColor: Int? = null
    private var restoreSource: String? = null
    private var restoreBackground: Int? = null

    override fun onCreate(arguments: Bundle?) {
        super.onCreate(arguments)
        theme = arguments?.getString("theme") ?: "light"
        demo = arguments?.getString("demo") == "true"
        guideCopy = arguments?.getString("guide_copy") == "true"
        firstRun = arguments?.getString("first_run") == "true"
        immersiveHelp = arguments?.getString("immersive_help") == "true"
        playbackCapture = arguments?.getString("playback_capture") == "true"
        chatMock = arguments?.getString("chatmock") == "true" || arguments?.getString("chatmock_saved") == "true" ||
            arguments?.getString("chatmock_connection") == "true"
        captureArguments = arguments
        interfaceLanguage = arguments?.getString("interface_language") == "true"
        guideLocale = arguments?.getString("locale") ?: "en"
        overlayPreview = arguments?.getString("overlay_preview") == "true"
        expectLandscape = arguments?.getString("expect_landscape") == "true"
        restoreTarget = arguments?.getString("restore_target")?.takeIf { it in listOf("zh", "en", "ja") }
        restoreFont = arguments?.getString("restore_font")?.toIntOrNull()?.takeIf { it in 12..24 }
        restoreColor = arguments?.getString("restore_color")?.toIntOrNull()?.takeIf { it in 0..4 }
        restoreSource = arguments?.getString("restore_source")?.takeIf { it in listOf("auto", "zh", "en", "ja", "ko") }
        restoreBackground = arguments?.getString("restore_background")?.toIntOrNull()?.takeIf { it in 0..100 }
        start()
    }

    override fun onStart() {
        super.onStart()
        if (captureArguments?.getString("edge_stability") == "true") {
            CaptionEdgeStabilityChecks(this).run()
            return
        }
        if (captureArguments?.getString("caption_shortcuts") == "true") {
            app.yuxino.mimi.android.shortcuts.CaptionShortcutChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("app_update") == "true") {
            AppUpdateChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("layout_workload") == "true") {
            LayoutWorkloadChecks(this).run()
            return
        }
        if (captureArguments?.getString("service_draft_recreation") == "true") {
            ServiceDraftRecreationChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("copyProfileScreenshots") == "true") {
            val result = runCatching { copyProfileScreenshots(targetContext, captureArguments?.getString("theme") ?: "light") }
            finish(if (result.isSuccess) Activity.RESULT_OK else Activity.RESULT_CANCELED, Bundle().apply {
                putString("stream", result.getOrElse { "Profile screenshot export failed: ${it.javaClass.simpleName}" } + "\n")
            })
            return
        }
        if (captureArguments?.getString("importDesktopDevProfiles") == "true") {
            val result = runCatching { runDesktopDevProfileImport(targetContext) }
            finish(if (result.isSuccess) Activity.RESULT_OK else Activity.RESULT_CANCELED, Bundle().apply {
                putString("stream", result.getOrElse { "Profile import failed: ${it.javaClass.simpleName}" } + "\n")
            })
            return
        }
        if (captureArguments?.getString("private_acceptance_input") == "true") {
            PrivateAcceptanceInputChecks(this).run()
            return
        }
        if (captureArguments?.getString("live_caption_reading") == "true") {
            CaptionLiveReadingChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("caption_scroll_probe") == "true") {
            CaptionScrollContinuityChecks(this).run()
            return
        }
        if (captureArguments?.getString("caption_streaming") == "true") {
            CaptionStreamingChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("preview_parity") == "true") {
            CaptionPreviewParityChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("overlay_listening") == "true") {
            OverlayListeningChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("service_profiles") == "true" || captureArguments?.getString("realtime_modes") == "true") {
            ServiceProfileChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("model_selection") == "true") {
            ModelSelectionChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("credential_match") == "true") {
            CredentialMatchChecks(this).run()
            return
        }
        if (captureArguments?.getString("speech_credential_drafts") == "true") {
            SpeechCredentialDraftChecks(this).run()
            return
        }
        if (captureArguments?.getString("text_check_state") == "true") {
            TextCheckStateChecks(this).run()
            return
        }
        if (captureArguments?.getString("live_acceptance") == "true") {
            LiveAcceptanceChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("runtime_feedback") == "true") {
            RuntimeFeedbackChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("help_interaction") == "true") {
            HelpInteractionChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("overlay_interaction") == "true") {
            OverlayInteractionChecks(this).run(captureArguments)
            return
        }
        if (interfaceLanguage) {
            InterfaceLanguageChecks(this).run(captureArguments)
            return
        }
        if (captureArguments?.getString("saved_overlay") == "true") {
            SavedSessionOverlayChecks(this).run()
            return
        }
        if (captureArguments?.getString("saved_sessions") == "true" || captureArguments?.getString("saved_export_refresh") == "true" ||
            captureArguments?.getString("saved_export_refresh_close") == "true") {
            val closeAfterReturn = captureArguments?.getString("saved_export_refresh_close") == "true"
            SavedSessionChecks(this).run(exportRefreshRace = closeAfterReturn || captureArguments?.getString("saved_export_refresh") == "true",
                closeAfterExportReturn = closeAfterReturn)
            return
        }
        captureArguments?.getString("notification_offer")?.let { scenario ->
            app.yuxino.mimi.android.capture.CaptureNotificationPermissionChecks(this).run(scenario)
            return
        }
        if (captureArguments?.getString("capture_sources") == "true") {
            CaptureSourcesChecks(this).run(captureArguments)
            return
        }
        if (playbackCapture) {
            PlaybackCaptureChecks(this).run(captureArguments)
            return
        }
        if (chatMock) {
            ChatMockSettingsChecks(this).run(captureArguments)
            return
        }
        val prefs = AppearanceSnapshot()
        pause("Initial preferences: source=${SettingsStore.sourceLang(targetContext)}, target=${SettingsStore.targetLang(targetContext)}, font=${SettingsStore.fontSize(targetContext)}, color=${SettingsStore.translationColorIndex(targetContext)}, background=${SettingsStore.overlayBgAlpha(targetContext)}", 0)
        var failure: Throwable? = null
        try {
            check(!MimiService.isRunning) { "Stop the active session before running UI checks." }
            onUi {
                if (firstRun || guideCopy || immersiveHelp) {
                    if (android.os.Build.VERSION.SDK_INT >= 33) {
                        targetContext.getSystemService(android.app.LocaleManager::class.java).applicationLocales = android.os.LocaleList.forLanguageTags(guideLocale)
                    } else AppCompatDelegate.setApplicationLocales(androidx.core.os.LocaleListCompat.forLanguageTags(guideLocale))
                }
                AppCompatDelegate.setDefaultNightMode(if (theme == "dark")
                    AppCompatDelegate.MODE_NIGHT_YES else AppCompatDelegate.MODE_NIGHT_NO)
            }
            when {
                guideCopy -> guideCopyScreens()
                firstRun -> firstRunGuide()
                immersiveHelp -> immersiveHelpChecks()
                overlayPreview -> previewOverlay()
                demo -> demonstrate()
                else -> smoke()
            }
        } catch (error: Throwable) {
            failure = error
            sendStatus(0, Bundle().apply {
                putString("stream", "UI_CHECK_LOCATION " + error.stackTrace
                    .filter { it.className.startsWith("app.yuxino.mimi.android") }
                    .joinToString(" > ") { "${it.fileName}:${it.lineNumber}" } + "\n")
            })
        } finally {
            onUi {
                prefs.restore()
                AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM)
            }
            check(SettingsStore.flushPendingWritesForTests(targetContext)) { "Preference restore did not reach disk" }
        }
        finish(if (failure == null) Activity.RESULT_OK else Activity.RESULT_CANCELED, Bundle().apply {
            putString("stream", if (failure == null && guideCopy)
                "Guide copy UI passed ($guideLocale): $screenshots real emulator screenshots; synthetic stopped-sharing state, no credentials, permissions or provider session requested.\n"
            else if (failure == null && immersiveHelp)
                "Immersive help passed ($guideLocale/$theme): $screenshots native screenshots; caption-page and floating entries, cancel, duplicate taps, acknowledgement, exit and service teardown; synthetic overlay only, no provider or capture started.\n"
            else if (failure == null && firstRun)
                "First-run UI passed ($theme): $screenshots real emulator screenshots; synthetic credential fixture only, no provider or capture session started. Clear the dedicated emulator app data after review.\n"
            else if (failure == null)
                "UI ${if (overlayPreview) "overlay preview" else if (demo) "demo" else "smoke"} passed ($theme): $screenshots screenshots; non-secret preferences restored; no credentials saved or provider session started.\n"
            else "UI check failed: ${failure.javaClass.simpleName}: ${failure.message}\n")
        })
    }

    /** Narrow copy regression on a dedicated blank emulator, without system permission requests. */
    private fun guideCopyScreens() {
        check(!SettingsStore.isConfigured(targetContext)) { "Use a blank emulator for guide copy checks" }
        targetContext.getSharedPreferences("first_run", 0).edit().putBoolean("seen", true).commit()
        val home = launchHome()
        var requests = 0
        // Reuse the launcher registered in onCreate; constructing another guide after STARTED is invalid.
        val guide = MainActivity::class.java.getDeclaredField("guide").run {
            isAccessible = true; get(home) as FirstRunGuide
        }
        val start = FirstRunGuide::class.java.getDeclaredField("start").apply { isAccessible = true }
        val originalStart = start.get(guide)
        val fixtureStart: () -> Unit = { requests++ }
        val previousError = MimiService.lastCaptureError
        val previousInput = SettingsStore.captureInput(home)
        try {
            onUi { start.set(guide, fixtureStart); guide.open() }
            checkGuideInput(home)
            check(requests == 0)
            onUi {
                SettingsStore.setCaptureInput(home, CaptureInput.BOTH)
                guide.open(3)
            }
            waitForIdleSync()
            onUi {
                val trial = WindowInspector.getGlobalWindowViews().firstNotNullOfOrNull {
                    it.findViewWithTag<View>("guide-test")
                }?.rootView ?: error("Dual-input trial missing")
                check(containsText(trial, home.getString(R.string.guide_both_trial)))
                check(containsText(trial, home.getString(R.string.capture_input_help)))
                check(requests == 0 && !MimiService.isSessionBusy)
                // The stopped-sharing fixture only applies to a source that uses MediaProjection.
                SettingsStore.setCaptureInput(home, if (previousInput.needsProjection) previousInput else CaptureInput.SYSTEM)
                guide.open(2)
            }
            capture("guide-access-$guideLocale-$theme")
            onUi { guide.open(4) }
            capture("guide-waiting-$guideLocale-$theme")
            onUi {
                val views = WindowInspector.getGlobalWindowViews()
                check(views.any { root -> containsText(root, home.getString(R.string.guide_wait_caption_title)) })
                setCaptureErrorFixture("capture.projection_stopped")
                check(MimiService.lastCaptureError == "capture.projection_stopped") { "Fixture error was not retained" }
                check(projectionSharingEnded(MimiService.isRunning, MimiService.lastCaptureError)) { "Sharing-ended predicate mismatch" }
                guide.refresh()
            }
            capture("guide-sharing-ended-$guideLocale-$theme")
            onUi {
                val control = WindowInspector.getGlobalWindowViews().firstNotNullOfOrNull {
                    it.findViewWithTag<View>("guide-finish")
                } as? TextView ?: error("Reopen sharing button missing")
                check(control.text.toString() == home.getString(R.string.guide_reopen_sharing)) { "Expected reopen-sharing control, got: ${control.text}" }
                check(control.performClick())
                check(requests == 1)
                check(!MimiService.isRunning)
            }
        } finally {
            onUi {
                guide.dismiss()
                start.set(guide, originalStart)
                setCaptureErrorFixture(previousError)
                SettingsStore.setCaptureInput(home, previousInput)
                check(SettingsStore.captureInput(home) == previousInput)
                home.finish()
            }
        }
    }

    // Instrumentation-only injection; keep the production setter private.
    private fun setCaptureErrorFixture(value: String?) {
        check(!MimiService.isRunning)
        MimiService::class.java.getDeclaredField("lastCaptureError").apply {
            isAccessible = true
            set(null, value)
        }
    }

    private fun containsText(view: View, text: String): Boolean =
        (view is TextView && view.text.toString() == text) ||
        (view is android.view.ViewGroup && (0 until view.childCount).any { containsText(view.getChildAt(it), text) })

    /** The first step must update both its disclosure and the home picker before any credentials. */
    private fun checkGuideInput(home: MainActivity) {
        fun picker() = WindowInspector.getGlobalWindowViews().firstNotNullOfOrNull {
            it.findViewWithTag<Spinner>("guide-audio-input")
        } ?: error("First step has no audio source picker")
        val original = SettingsStore.captureInput(home)
        fun choose(input: CaptureInput) {
            onUi { check(picker().isEnabled); picker().setSelection(input.ordinal) }
            val label = when (input) {
                CaptureInput.SYSTEM -> R.string.capture_input_system
                CaptureInput.MICROPHONE -> R.string.capture_input_microphone
                CaptureInput.BOTH -> R.string.capture_input_both
            }
            val disclosure = home.getString(R.string.guide_selected_input, home.getString(label))
            repeat(40) {
                waitForIdleSync()
                var synced = false
                onUi {
                    synced = SettingsStore.captureInput(home) == input &&
                        home.findViewById<Spinner>(R.id.audio_input).selectedItemPosition == input.ordinal &&
                        picker().selectedItemPosition == input.ordinal && containsText(picker().rootView, disclosure) &&
                        containsText(picker().rootView, home.getString(R.string.capture_input_help)) == (input == CaptureInput.BOTH)
                }
                if (synced) return
                SystemClock.sleep(50)
            }
            error("Guide did not update input, disclosure, billing and home for ${input.id}")
        }
        try {
            waitForIdleSync()
            onUi { check(picker().selectedItemPosition == original.ordinal) }
            choose(CaptureInput.BOTH)
            choose(CaptureInput.MICROPHONE)
            choose(CaptureInput.SYSTEM)
            if (original != CaptureInput.SYSTEM) choose(original)
            check(!MimiService.isSessionBusy && !SettingsStore.isConfigured(home))
        } finally {
            if (SettingsStore.captureInput(home) != original) onUi { SettingsStore.setCaptureInput(home, original) }
        }
    }

    /** Dedicated blank emulator only; fixture is synthetic and never opens a provider session. */
    private fun firstRunGuide() {
        check(!SettingsStore.isConfigured(targetContext)) { "Use a blank emulator for first-run fixtures" }
        val guidePrefs = targetContext.getSharedPreferences("first_run", 0)
        guidePrefs.edit().clear().putBoolean("seen", false).commit()
        val home = launchHome()
        fun guideClick(tag: String) {
            onUi {
                val control = WindowInspector.getGlobalWindowViews().firstNotNullOfOrNull { it.findViewWithTag<View>(tag) }
                    ?: error("Guide control missing: $tag")
                check(control.performClick())
            }
            waitForIdleSync()
        }
        capture("guide-first-$theme")
        checkGuideInput(home)
        sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_TAB)
        onUi { check(WindowInspector.getGlobalWindowViews().any { it.findFocus()?.isEnabled == true }) }
        capture("guide-keyboard-focus-$theme")
        guideClick("guide-skip")
        check(!guidePrefs.getBoolean("completed", false))
        click(home, R.id.first_run_guide)
        guideClick("guide-next")
        capture("guide-credentials-missing-$theme")
        guideClick("guide-skip")
        onUi {
            check(SettingsStore.saveConfiguration(targetContext,
                app.yuxino.mimi.android.provider.ServiceConfiguration(ServiceProvider.DASHSCOPE,
                    mapOf("apiKey" to "synthetic-ui-fixture-never-sent"))))
            check(SettingsStore.activateProvider(targetContext, ServiceProvider.DASHSCOPE))
        }
        click(home, R.id.first_run_guide)
        guideClick("guide-next")
        capture("guide-credentials-saved-$theme")
        guideClick("guide-next")
        capture("guide-permissions-unknown-$theme")
        guideClick("guide-skip")
        click(home, R.id.first_run_guide); guideClick("guide-next"); guideClick("guide-next")
        guideClick("guide-permissions")
        Thread.sleep(900)
        capture("guide-system-overlay-request-$theme")
        sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_BACK)
        Thread.sleep(900)
        capture("guide-permissions-denied-$theme")
        check(guidePrefs.getBoolean("overlay-denied", false))
        fun shell(command: String) {
            uiAutomation.executeShellCommand(command).use { descriptor ->
                android.os.ParcelFileDescriptor.AutoCloseInputStream(descriptor).use { it.readBytes() }
            }
        }
        shell("appops set ${targetContext.packageName} SYSTEM_ALERT_WINDOW allow")
        guideClick("guide-permissions")
        Thread.sleep(900)
        capture("guide-system-audio-request-$theme")
        sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_BACK)
        Thread.sleep(900)
        check(guidePrefs.getBoolean("audio-denied", false))
        check(!MimiService.isRunning)
        capture("guide-audio-permission-denied-$theme")
        shell("pm grant ${targetContext.packageName} android.permission.RECORD_AUDIO")
        guideClick("guide-skip")
        click(home, R.id.first_run_guide); guideClick("guide-next"); guideClick("guide-next")
        capture("guide-permissions-granted-$theme")
        check(Settings.canDrawOverlays(targetContext))
        guideClick("guide-next")
        guideClick("guide-test")
        Thread.sleep(900)
        capture("guide-system-projection-request-$theme")
        sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_BACK)
        Thread.sleep(900)
        check(!MimiService.isRunning)
        check(guidePrefs.getBoolean("projection-denied", false))
        guideClick("guide-back")
        capture("guide-projection-cancelled-$theme")
        shell("appops set ${targetContext.packageName} SYSTEM_ALERT_WINDOW deny")
        guideClick("guide-skip")
        click(home, R.id.first_run_guide); guideClick("guide-next"); guideClick("guide-next")
        capture("guide-overlay-revoked-$theme")
        check(!Settings.canDrawOverlays(targetContext))
        guideClick("guide-skip")
        // Later sample pages share the launcher's original onCreate registration too.
        val guide = MainActivity::class.java.getDeclaredField("guide").run {
            isAccessible = true; get(home) as FirstRunGuide
        }
        onUi { guide.open(3) }; capture("guide-audio-not-started-$theme")
        onUi { guide.dismiss(); guide.open(4) }; capture("guide-caption-not-complete-$theme")
        // UI-only recovery fixture: no MediaProjection or provider is started.
        val previousCaptureError = MimiService.lastCaptureError
        try {
            onUi {
                setCaptureErrorFixture("capture.projection_stopped")
                guide.refresh()
            }
            capture("guide-sharing-ended-$theme")
            onUi {
                val action = WindowInspector.getGlobalWindowViews().firstNotNullOfOrNull {
                    it.findViewWithTag<TextView>("guide-finish")
                }
                check(action?.text == targetContext.getString(R.string.guide_reopen_sharing))
            }
        } finally {
            onUi { setCaptureErrorFixture(previousCaptureError); guide.refresh() }
        }
        onUi { guide.dismiss() }
        check(!MimiService.isRunning && !MimiService.firstRunEvidence.complete)
        check(!guidePrefs.getBoolean("completed", false))
        onUi { home.finish() }
        waitForIdleSync()
        guidePrefs.edit().remove("seen").commit()
        val upgraded = launchHome()
        Thread.sleep(300)
        check(guidePrefs.getBoolean("seen", false))
        onUi { check(WindowInspector.getGlobalWindowViews().none { it.findViewWithTag<View>("guide-character-0")?.isShown == true }) }
        capture("guide-existing-install-no-forced-guide-$theme")
        onUi { upgraded.finish() }
    }

    private fun immersiveHelpWindow(): View? = WindowInspector.getGlobalWindowViews().firstOrNull {
        containsText(it, targetContext.getString(R.string.guide_immersive_hint))
    }

    /** Sample the actual shown surface; service and dialog can initially have different night modes. */
    private fun checkImmersiveHelpContrast() {
        var sampleX = 0
        var sampleY = 0
        var titleColor = 0
        var buttonColors = emptyList<Int>()
        onUi {
            val root = checkNotNull(immersiveHelpWindow())
            fun findTitle(view: View): TextView? {
                if (view is TextView && view.text.toString() == targetContext.getString(R.string.guide_immersive)) return view
                if (view is android.view.ViewGroup) {
                    for (index in 0 until view.childCount) findTitle(view.getChildAt(index))?.let { return it }
                }
                return null
            }
            val title = checkNotNull(findTitle(root))
            val location = IntArray(2)
            title.getLocationOnScreen(location)
            sampleX = location[0] + title.width / 2
            sampleY = location[1] - (4 * title.resources.displayMetrics.density).toInt()
            titleColor = title.currentTextColor
            buttonColors = listOf(android.R.id.button1, android.R.id.button2).map {
                root.findViewById<TextView>(it).currentTextColor
            }
        }
        val screenshot = checkNotNull(uiAutomation.takeScreenshot())
        try {
            val background = screenshot.getPixel(sampleX, sampleY)
            check(androidx.core.graphics.ColorUtils.calculateContrast(titleColor, background) >= 3.0) {
                "Immersive help title is unreadable against its actual surface"
            }
            check(buttonColors.all { androidx.core.graphics.ColorUtils.calculateContrast(it, background) >= 4.5 }) {
                "Immersive help actions are unreadable against its actual surface"
            }
        } finally { screenshot.recycle() }
    }

    private fun acknowledgeImmersiveHelpIfShown() {
        onUi { immersiveHelpWindow()?.findViewById<View>(android.R.id.button1)?.performClick() }
        waitForIdleSync()
    }

    /** Both real UI entry points; preview service never opens capture or a provider. */
    private fun immersiveHelpChecks() {
        check(Settings.canDrawOverlays(targetContext)) { "Grant overlay permission on the dedicated emulator." }
        check(!SettingsStore.isConfigured(targetContext)) { "Use a blank emulator for immersive help checks." }
        val prefs = targetContext.getSharedPreferences("first_run", 0)
        prefs.edit().putBoolean("seen", true).remove("immersive_seen").commit()
        SettingsStore.setImmersiveSubtitles(targetContext, false)
        val home = launchHome()
        var settings: MainActivity? = null
        try {
            val homeEntry = home.findViewById<View>(R.id.immersive_subtitles)
            // CompoundButton toggles through its checked listener even when
            // performClick returns false; verify the dialog and saved mode.
            onUi { homeEntry.performClick() }
            check(!SettingsStore.immersiveSubtitles(targetContext)) {
                "Home entry enabled immersion before acknowledgement"
            }
            capture("immersive-home-before-confirm-$guideLocale-$theme")
            checkImmersiveHelpContrast()
            onUi { checkNotNull(immersiveHelpWindow()).findViewById<View>(android.R.id.button2).performClick() }
            waitForIdleSync()
            check(!prefs.getBoolean("immersive_seen", false) && !SettingsStore.immersiveSubtitles(targetContext)) {
                "Cancelling home help changed the mode or acknowledgement"
            }
            onUi {
                homeEntry.performClick(); homeEntry.performClick()
                check(WindowInspector.getGlobalWindowViews().count {
                    containsText(it, targetContext.getString(R.string.guide_immersive_hint))
                } == 1) { "Repeated home taps did not share one explanation" }
            }
            acknowledgeImmersiveHelpIfShown()
            check(prefs.getBoolean("immersive_seen", false) && SettingsStore.immersiveSubtitles(targetContext)) {
                "Confirming home help did not enable immersion"
            }
            onUi {
                check((homeEntry as MaterialSwitch).isChecked) { "Home immersion switch did not show its active state" }
                homeEntry.performClick()
            }
            check(!SettingsStore.immersiveSubtitles(targetContext))
            prefs.edit().remove("immersive_seen").commit()
            val appearance = openAppearance(home)
            settings = appearance
            val toggle = appearance.findViewById<MaterialSwitch>(R.id.immersive_subtitles)
            click(appearance, R.id.immersive_subtitles)
            check(!SettingsStore.immersiveSubtitles(targetContext) && !toggle.isChecked) {
                "First settings entry enabled immersion before acknowledgement"
            }
            capture("immersive-settings-before-confirm-$guideLocale-$theme")
            checkImmersiveHelpContrast()
            onUi {
                val explanation = checkNotNull(immersiveHelpWindow()) { "Settings explanation missing" }
                explanation.findViewById<View>(android.R.id.button2).performClick()
            }
            waitForIdleSync()
            check(!prefs.getBoolean("immersive_seen", false) && !toggle.isChecked)
            // Repeated taps share one pending explanation instead of changing the mode.
            click(appearance, R.id.immersive_subtitles)
            click(appearance, R.id.immersive_subtitles)
            onUi {
                check(WindowInspector.getGlobalWindowViews().count {
                    containsText(it, targetContext.getString(R.string.guide_immersive_hint))
                } == 1)
            }
            acknowledgeImmersiveHelpIfShown()
            check(prefs.getBoolean("immersive_seen", false) && SettingsStore.immersiveSubtitles(targetContext))
            click(appearance, R.id.immersive_subtitles)
            click(appearance, R.id.immersive_subtitles)
            onUi { check(immersiveHelpWindow() == null) { "Acknowledged settings explanation repeated" } }
            check(toggle.isChecked)
            click(appearance, R.id.immersive_subtitles)
            onUi { appearance.findViewById<View>(R.id.tab_caption).performClick() }
            waitForIdleSync()

            targetContext.startService(Intent(targetContext, MimiService::class.java)
                .setAction(MimiService.ACTION_UI_PREVIEW).putExtra("preview_over_own_ui", true))
            val overlay = checkNotNull(waitForOverlayTag("mimi-overlay"))
            onUi { checkNoFloatingAppearanceEditor(overlay) }
            // Legacy mode remains independently available from settings, never a normal-caption action.
            onUi { SettingsStore.setImmersiveSubtitles(targetContext, true) }
            targetContext.startService(Intent(targetContext, MimiService::class.java).setAction(MimiService.ACTION_APPLY_APPEARANCE))
            val exit = checkNotNull(waitForOverlayTag("exit-immersive"))
            check(SettingsStore.immersiveSubtitles(targetContext))
            capture("immersive-legacy-from-settings-$guideLocale-$theme")
            onUi { exit.performClick() }
            waitForIdleSync()
            check(!SettingsStore.immersiveSubtitles(targetContext))
            val restored = checkNotNull(waitForOverlayTag("mimi-overlay"))
            onUi {
                check(restored === overlay && restored.findViewWithTag<View>("expanded-subtitles").isShown)
                checkNoFloatingAppearanceEditor(restored)
            }
            targetContext.startService(MimiService.stopIntent(targetContext))
            waitForIdleSync()
            check(!MimiService.isRunning && !MimiService.firstRunEvidence.complete && !SettingsStore.immersiveSubtitles(targetContext))
        } finally {
            targetContext.startService(MimiService.stopIntent(targetContext))
            onUi { settings?.finish(); home.finish() }
            waitForIdleSync()
        }
    }

    private fun smoke() {
        val home = launchHome()
        onUi { WindowInspector.getGlobalWindowViews().firstNotNullOfOrNull { it.findViewWithTag<View>("guide-skip") }?.performClick() }
        check(!home.findViewById<View>(R.id.copy_capture_diagnostics).isShown) { "Diagnostics must stay in More" }
        checkMainNavigation(home)
        click(home, R.id.tab_general)
        click(home, R.id.copy_capture_diagnostics)
        onUi {
            val clipboard = targetContext.getSystemService(android.content.Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
            val diagnostic = clipboard.primaryClip?.getItemAt(0)?.text?.toString() ?: error("No diagnostic copied")
            val lines = diagnostic.lineSequence().filter { it.isNotBlank() }.toList()
            check(lines.firstOrNull() == "Mimi Android capture diagnostics v2")
            val entries = lines.drop(1).map { line ->
                line.split('=', limit = 2).also { check(it.size == 2) { "Malformed diagnostic metadata" } }
            }
            val fields = entries.associate { it[0] to it[1] }
            check(entries.size == fields.size) { "Duplicate diagnostic fields" }
            check(fields.keys == setOf("androidApi", "input", "microphone", "running", "observation",
                "pcmAgeMs", "soundAgeMs", "captureError")) { "Unexpected diagnostic fields in stopped state" }
            check(fields["androidApi"] == android.os.Build.VERSION.SDK_INT.toString())
            check(fields["input"] == "system")
            check(fields["microphone"] == "false" && fields["running"] == "false" && fields["observation"] == "STOPPED")
            check(fields["pcmAgeMs"] == "unknown" && fields["soundAgeMs"] == "unknown")
            check(fields["captureError"] in setOf("none", "capture.start_failed", "capture.permission_or_lock_changed",
                "capture.projection_stopped", "capture.read_failed")) { "Diagnostic error must remain a sanitized label" }
            clipboard.clearPrimaryClip()
        }
        // Android's clipboard preview is another UID's touchable window. Let
        // that transient surface close before injecting actual slider gestures.
        SystemClock.sleep(8000)
        capture("navigation-more-$theme")
        click(home, R.id.tab_caption)
        val originalTarget = SettingsStore.targetLang(targetContext)
        val testTarget = if (originalTarget == "ja") "en" else "ja"
        click(home, R.id.target_language_action)
        selectLanguage(testTarget)
        check(SettingsStore.targetLang(targetContext) == testTarget)
        check(home.findViewById<TextView>(R.id.target_summary).text.isNotEmpty())
        onUi {
            val undo = home.findViewById<View>(com.google.android.material.R.id.snackbar_action)
            check(undo != null && undo.performClick()) { "Language Undo unavailable" }
        }
        check(SettingsStore.targetLang(targetContext) == originalTarget) { "Undo did not restore language" }
        capture("home-$theme")

        val initialFont = SettingsStore.fontSize(targetContext)
        val initialColor = SettingsStore.translationColorIndex(targetContext)
        val initialHistory = SettingsStore.historyLines(targetContext)
        val settings = openAppearance(home)
        check(settings.findViewById<View>(R.id.appearance_panel).isShown)
        check(settings.findViewById<View>(R.id.service_panel).visibility == View.GONE)
        check(SettingsStore.fontSize(targetContext) == initialFont)
        check(SettingsStore.translationColorIndex(targetContext) == initialColor)
        check(SettingsStore.historyLines(targetContext) == initialHistory)
        val initialImmersive = SettingsStore.immersiveSubtitles(targetContext)
        val immersive = settings.findViewById<MaterialSwitch>(R.id.immersive_subtitles)
        check(immersive.isChecked == initialImmersive)
        click(settings, R.id.immersive_subtitles)
        acknowledgeImmersiveHelpIfShown()
        check(SettingsStore.immersiveSubtitles(targetContext) != initialImmersive)
        check(settings.findViewById<SeekBar>(R.id.overlay_bg_alpha).isEnabled == initialImmersive)
        capture("settings-immersive-$theme")
        click(settings, R.id.immersive_subtitles)
        check(SettingsStore.immersiveSubtitles(targetContext) == initialImmersive)
        val width = settings.findViewById<SeekBar>(R.id.overlay_width)
        for (value in listOf(55, 100)) {
            drag(width, value, requireStablePosition = true)
            check(SettingsStore.overlayWidthPercent(targetContext) == value) { "Width gesture did not reach the requested endpoint" }
        }
        val seek = settings.findViewById<SeekBar>(R.id.font_size)
        for (value in listOf(12, 24)) drag(seek, value, requireStablePosition = true)
        drag(seek, if (initialFont < 20) 20 else 16)
        check(SettingsStore.fontSize(targetContext) == seek.progress) { "Font was not automatically saved" }
        val changedFont = seek.progress
        selectCaptionColor(settings, 3)
        selectCaptionColor(settings, 1)
        waitForIdleSync()
        check(SettingsStore.translationColorIndex(targetContext) == 1) { "Color was not automatically saved" }
        check(SettingsStore.historyLines(targetContext) == initialHistory) { "Appearance enabled history" }
        capture("settings-appearance-$theme")
        click(settings, R.id.tab_caption)
        val reopened = openAppearance(home)
        check(reopened.findViewById<SeekBar>(R.id.font_size).progress == changedFont) { "Back discarded appearance" }
        check(reopened.findViewById<View>(R.id.history_lines).isShown)
        onUi { reopened.findViewById<ScrollView>(R.id.settings_scroll).scrollTo(0, 10000) }
        waitForIdleSync()
        val history = reopened.findViewById<SeekBar>(R.id.history_lines)
        drag(history, 2)
        check(SettingsStore.historyLines(targetContext) == 2)
        onUi {
            SubtitleBus.onSourceFinal("Sample source")
            SubtitleBus.onTranslationFinal("Sample translation")
        }
        check(SubtitleBus.historySnapshot().isNotEmpty())
        drag(history, 0)
        check(SubtitleBus.historySnapshot().isEmpty()) { "Disabling history did not clear it immediately" }
        click(reopened, R.id.tab_service)
        capture("settings-services-$theme")
        val activeProvider = SettingsStore.provider(targetContext)
        for (provider in ServiceProvider.entries) {
            val configuredBefore = SettingsStore.isConfigured(targetContext, provider)
            val editor = openService(reopened, provider.id)
            val root = editor.findViewById<View>(android.R.id.content)
            for (field in provider.fields) {
                val input = root.findViewWithTag<TextInputEditText>("credential-${field.id}")
                check(input != null) { "Provider field missing: ${provider.id}/${field.id}" }
                if (field.secret) {
                    check(input.text.toString().isEmpty()) { "Stored credential was exposed in UI" }
                    check(input.transformationMethod is android.text.method.PasswordTransformationMethod) { "Credential input is not masked: ${provider.id}/${field.id}" }
                }
            }
            if (provider.id in listOf("azure", "tencent", "dashscope")) capture("service-${provider.id}-$theme")
            if (!configuredBefore) {
                click(editor, R.id.save)
                check(SettingsStore.provider(targetContext) == activeProvider) { "Invalid form changed active provider" }
            }
            val secret = provider.fields.first { it.secret }
            onUi {
                val input = root.findViewWithTag<TextInputEditText>("credential-${secret.id}")
                input.setText("unsaved-test-value")
                check(input.transformationMethod is android.text.method.PasswordTransformationMethod) { "Typing exposed the credential draft" }
                var parent = input.parent
                while (parent !is com.google.android.material.textfield.TextInputLayout) parent = parent.parent
                val eye = parent.findViewById<View>(com.google.android.material.R.id.text_input_end_icon)
                check(eye.performClick())
                check(input.transformationMethod !is android.text.method.PasswordTransformationMethod && input.text.toString() == "unsaved-test-value")
                check(eye.performClick())
                check(input.transformationMethod is android.text.method.PasswordTransformationMethod)
            }
            click(editor, R.id.back)
            check(SettingsStore.isConfigured(targetContext, provider) == configuredBefore) { "Unsaved form changed configuration" }
        }
        val editor = openService(reopened, "openai")
        val key = editor.findViewById<View>(android.R.id.content).findViewWithTag<TextInputEditText>("credential-apiKey")
        onUi {
            check(key.text.toString().isEmpty()) { "Unsaved credential survived reopening" }
            key.requestFocus()
            WindowCompat.getInsetsController(editor.window, key).show(WindowInsetsCompat.Type.ime())
        }
        repeat(30) {
            if (ViewCompat.getRootWindowInsets(key)?.isVisible(WindowInsetsCompat.Type.ime()) != true) Thread.sleep(100)
        }
        check(ViewCompat.getRootWindowInsets(key)?.isVisible(WindowInsetsCompat.Type.ime()) == true) { "Keyboard did not open" }
        capture("settings-keyboard-$theme")
        onUi { editor.finish(); reopened.finish(); home.finish() }
        waitForIdleSync()
    }

    private fun previewOverlay() {
        check(Settings.canDrawOverlays(targetContext)) { "Grant the debug app overlay permission before preview." }
        check(!MimiService.isRunning) { "Stop the active session before preview." }
        // Use the new neutral defaults for both screenshots; AppearanceSnapshot
        // restores the emulator's existing preferences when this check finishes.
        SettingsStore.setTranslationColorIndex(targetContext, 1)
        SettingsStore.setOverlayBgAlpha(targetContext, 65)
        SettingsStore.setOverlayOpacity(targetContext, 100)
        SettingsStore.setImmersiveSubtitles(targetContext, false)
        SettingsStore.setOverlayAdjustable(targetContext, true)
        launchHome()
        try {
            check(targetContext.startService(Intent(targetContext, MimiService::class.java)
                .setAction(MimiService.ACTION_UI_PREVIEW).putExtra("preview_over_own_ui", true)) != null)
            var root: View? = null
            for (attempt in 0 until 30) {
                waitForIdleSync()
                root = WindowInspector.getGlobalWindowViews().firstOrNull { it.tag == "mimi-overlay" }
                if (root != null) break
                SystemClock.sleep(100)
            }
            val overlay = root ?: error("Actual floating overlay did not appear; windows=" +
                WindowInspector.getGlobalWindowViews().map { it.tag })
            val compact = overlay.findViewWithTag<View>("compact-subtitle")
            val expanded = overlay.findViewWithTag<View>("expanded-subtitles")
            check(compact != null && expanded != null)
            targetContext.startActivity(Intent(Intent.ACTION_MAIN)
                .addCategory(Intent.CATEGORY_HOME)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            waitForIdleSync()
            SystemClock.sleep(1200)
            if (expectLandscape) {
                check(uiAutomation.setRotation(android.app.UiAutomation.ROTATION_FREEZE_90)) {
                    "Could not rotate the dedicated UI fixture"
                }
                var wide = false
                for (attempt in 0 until 30) {
                    val screenshot = checkNotNull(uiAutomation.takeScreenshot())
                    wide = screenshot.width > screenshot.height
                    screenshot.recycle()
                    if (wide) break
                    SystemClock.sleep(100)
                }
                check(wide) { "Landscape display did not settle before screenshot" }
            }
            check(expanded.isShown && !compact.isShown) { "Normal caption panel did not open" }
            check(expanded.findViewWithTag<View>("collapse-overlay") == null)
            if (targetContext.resources.displayMetrics.widthPixels > targetContext.resources.displayMetrics.heightPixels) {
                val params = overlay.layoutParams as WindowManager.LayoutParams
                check(params.width <= targetContext.resources.displayMetrics.widthPixels) {
                    "Landscape panel exceeds the screen"
                }
                check(params.height <= (targetContext.resources.displayMetrics.heightPixels * 0.88f).toInt()) {
                    "Landscape panel blocks too much height"
                }
            }
            capture("overlay-after-expanded-default-$theme")
            check(expanded.findViewWithTag<ScrollView>("subtitle-transcript-scroll").height >= (64 * expanded.resources.displayMetrics.density).toInt()) { "Expanded caption viewport is too short to read" }
            checkOverlayHeaderLabels(expanded)
            val savedHistory = SettingsStore.historyLines(targetContext)
            targetContext.startService(Intent(targetContext, MimiService::class.java)
                .setAction(MimiService.ACTION_UI_PREVIEW_HISTORY))
            waitForIdleSync()
            check(SettingsStore.historyLines(targetContext) == savedHistory)
            capture("overlay-after-expanded-history-$theme")
            checkCurrentCaptionStart(expanded)
            checkLongExpandedCaption(expanded)
            onUi { SettingsStore.setImmersiveSubtitles(targetContext, true) }
            targetContext.startService(Intent(targetContext, MimiService::class.java).setAction(MimiService.ACTION_APPLY_APPEARANCE))
            check(SettingsStore.immersiveSubtitles(targetContext)) { "Legacy immersive setting did not update preference" }
            val exit = WindowInspector.getGlobalWindowViews()
                .firstOrNull { it.tag == "exit-immersive" }
            check(exit?.isShown == true) { "Immersive mode has no in-overlay exit" }
            var touchThrough = false
            for (attempt in 0 until 30) {
                waitForIdleSync()
                touchThrough = WindowInspector.getGlobalWindowViews().any {
                    it.tag == "mimi-overlay" &&
                        (it.layoutParams as WindowManager.LayoutParams).flags and
                            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE != 0
                }
                if (touchThrough) break
                SystemClock.sleep(100)
            }
            check(touchThrough) { "Subtitle window is not touch-through" }
            check((exit.layoutParams as WindowManager.LayoutParams).flags and
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE == 0) { "Exit control is not touchable" }
            capture("overlay-after-immersive-$theme")
            checkCompactCaptionEnd(compact)
            checkCompactCaptionUpdates(compact)
            onUi { check(exit.performClick()) { "Exit control click failed" } }
            waitForIdleSync()
            check(!SettingsStore.immersiveSubtitles(targetContext)) { "Exit did not clear immersive preference" }
            val restored = WindowInspector.getGlobalWindowViews()
                .firstOrNull { it.tag == "mimi-overlay" }
            check(restored === overlay && expanded.isShown && !compact.isShown) {
                "Exit did not restore the same expanded reading window"
            }
            capture("overlay-after-expanded-restored-$theme")
            check(WindowInspector.getGlobalWindowViews().none { it.tag == "exit-immersive" }) {
                "Exit control remained after leaving immersive mode"
            }
            SettingsStore.setImmersiveSubtitles(targetContext, true)
            targetContext.startService(Intent(targetContext, MimiService::class.java)
                .setAction(MimiService.ACTION_APPLY_APPEARANCE))
            val settingsExit = waitForOverlayTag("exit-immersive")
            check(settingsExit?.isShown == true) { "Settings change did not apply to the active overlay" }
            onUi { SubtitleBus.clear(); SubtitleBus.hideLive() }
            check(SubtitleBus.liveHidden && SubtitleBus.displaySource.isEmpty() && SubtitleBus.displayTranslation.isEmpty())
            check(settingsExit.isShown) { "Immersive exit disappeared when speech paused" }
            capture("overlay-empty-$theme")
            SettingsStore.setImmersiveSubtitles(targetContext, false)
            targetContext.startService(Intent(targetContext, MimiService::class.java)
                .setAction(MimiService.ACTION_APPLY_APPEARANCE))
            for (attempt in 0 until 30) {
                waitForIdleSync()
                if (WindowInspector.getGlobalWindowViews().none { it.tag == "exit-immersive" }) break
                SystemClock.sleep(100)
            }
            check(WindowInspector.getGlobalWindowViews().none { it.tag == "exit-immersive" })
        } finally {
            targetContext.startService(MimiService.stopIntent(targetContext))
            waitForIdleSync()
            if (expectLandscape) uiAutomation.setRotation(android.app.UiAutomation.ROTATION_UNFREEZE)
        }
    }

    private fun waitForOverlayTag(tag: String): View? {
        repeat(30) {
            waitForIdleSync()
            WindowInspector.getGlobalWindowViews().firstOrNull { it.tag == tag }?.let { return it }
            SystemClock.sleep(100)
        }
        return null
    }

    private fun checkOverlayHeaderLabels(panel: View) {
        onUi {
            checkOverlayChromeAlignment(panel)
            val toggle = checkNotNull(WindowInspector.getGlobalWindowViews().firstOrNull { it.tag == "overlay-adjust" }) as MaterialSwitch
            check(toggle.rootView !== panel.rootView && toggle.isShown && toggle.isClickable)
            check(toggle.isChecked == SettingsStore.overlayAdjustable(targetContext))
            check(toggle.contentDescription.toString() == InterfaceLanguage.context(targetContext).getString(R.string.overlay_adjust))
            val size = (48 * panel.resources.displayMetrics.density).toInt()
            check(toggle.width >= size && toggle.height >= size)
        }
    }

    private fun checkMainNavigation(home: MainActivity) {
        fun previews(view: View): Int = (if (view is SubtitlePreviewView) 1 else 0) +
            if (view is android.view.ViewGroup) (0 until view.childCount).sumOf { previews(view.getChildAt(it)) } else 0
        check(previews(home.window.decorView) == 1) { "Caption controls duplicated the live preview" }
        val sections = listOf(R.id.tab_caption to R.id.home_panel, R.id.tab_service to R.id.service_panel,
            R.id.tab_general to R.id.general_panel)
        for ((tab, panel) in sections) {
            click(home, tab)
            onUi {
                check(home.hasWindowFocus()) { "Navigation left the primary activity" }
                val active = MimiService.isStarting || MimiService.isRunning || MimiService.isStopping
                val needsSessionControl = tab == R.id.tab_caption || active ||
                    tab == R.id.tab_service && SettingsStore.isConfigured(targetContext)
                check(home.findViewById<View>(R.id.start_stop).isShown == needsSessionControl &&
                    home.findViewById<View>(R.id.status).isShown == needsSessionControl) {
                    "Navigation repeated idle setup in More or hid an available session action"
                }
                for ((_, section) in sections) check(home.findViewById<View>(section).isShown == (section == panel))
                for ((id, _) in sections) {
                    val label = home.findViewById<TextView>(id)
                    check(label.layout.height <= label.height - label.paddingTop - label.paddingBottom) { "Navigation label clips vertically" }
                    for (line in 0 until label.lineCount) check(label.layout.getEllipsisCount(line) == 0) { "Navigation label was truncated" }
                }
            }
        }
        checkNavigationRetainsReadFailure(home)
        onUi { openCaptionStyles(home) }
        onUi { home.findViewById<ScrollView>(R.id.settings_scroll).scrollTo(0, 10000) }
        waitForIdleSync()
        val offset = home.findViewById<ScrollView>(R.id.settings_scroll).scrollY
        val preview = home.findViewById<View>(R.id.subtitle_preview)
        val previewPosition = IntArray(2).also(preview::getLocationOnScreen)
        val previewBounds = android.graphics.Rect()
        check(preview.getGlobalVisibleRect(previewBounds) && previewBounds.height() > 0) {
            "Scrolling caption settings hid the preview"
        }
        click(home, R.id.tab_service)
        click(home, R.id.tab_caption)
        check(home.findViewById<ScrollView>(R.id.settings_scroll).scrollY == offset) { "Navigation lost the reader's position" }
        check(IntArray(2).also(preview::getLocationOnScreen).contentEquals(previewPosition)) { "Navigation moved the pinned preview" }
        onUi {
            home.findViewById<ScrollView>(R.id.settings_scroll).scrollTo(0, 0)
        }
        click(home, R.id.tab_caption)
    }

    private fun checkNavigationRetainsReadFailure(home: MainActivity) {
        check(!MimiService.isStarting && !MimiService.isRunning && !MimiService.isStopping)
        val field = SettingsStore::class.java.getDeclaredField("prefs").apply { isAccessible = true }
        val preferences = checkNotNull(field.get(null) as? android.content.SharedPreferences)
        var failures = 0
        val failing = object : android.content.SharedPreferences by preferences {
            override fun getInt(key: String?, defaultValue: Int): Int {
                if (key == "font_size") {
                    failures++
                    throw IllegalStateException("synthetic_settings_read_failure")
                }
                return preferences.getInt(key, defaultValue)
            }
        }
        val refresh = MainActivity::class.java.getDeclaredMethod("refreshUi").apply { isAccessible = true }
        try {
            onUi { field.set(null, failing); refresh.invoke(home) }
            for (tab in listOf(R.id.tab_general, R.id.tab_service, R.id.tab_general)) {
                click(home, tab)
                onUi {
                    check(home.findViewById<View>(R.id.start_stop).isShown)
                    check(home.findViewById<TextView>(R.id.status).text.toString() == home.getString(R.string.service_save_failed)) {
                        "Page navigation lost the settings read failure"
                    }
                    check(failures == 1) { "Page navigation retried settings instead of preserving its last outcome" }
                }
            }
        } finally {
            onUi { field.set(null, preferences); refresh.invoke(home) }
        }
        onUi { check(!home.findViewById<View>(R.id.start_stop).isShown) { "Successful refresh did not restore idle More" } }
    }

    private fun checkLongExpandedCaption(panel: View) {
        val source = "This is a deliberately long synthetic subtitle for layout review. It checks how the native reading panel wraps several lines while keeping the complete translation readable without starting audio capture. ".repeat(2).trimEnd()
        val translation = "这是一段用于界面检查的合成长字幕，用来观察原生阅读面板如何换行。它包含较长的完整句子，以及足够多的文字，以便检查小屏幕上的排版和可读性。本次只展示合成内容，没有开启音频采集，也没有连接任何翻译服务。".repeat(2)
        val frame = panel as CaptionPanelView
        val scroll = frame.transcriptScroll
        fun awaitReading(predicate: () -> Boolean) {
            repeat(80) {
                waitForIdleSync()
                var ready = false; onUi { ready = predicate() }
                if (ready) return
                SystemClock.sleep(50)
            }
            error("Native caption reading mode did not settle")
        }
        fun readingGesture(dy: Int) {
            var x = 0f; var y = 0f
            onUi {
                val window = scroll.rootView
                val wm = MimiService::class.java.getDeclaredField("windowManager").apply { isAccessible = true }
                    .get(window.context) as WindowManager
                val safe = if (android.os.Build.VERSION.SDK_INT >= 30) {
                    val metrics = wm.currentWindowMetrics
                    val insets = metrics.windowInsets.getInsetsIgnoringVisibility(android.view.WindowInsets.Type.systemBars() or android.view.WindowInsets.Type.displayCutout())
                    android.graphics.Rect(metrics.bounds.left + insets.left, metrics.bounds.top + insets.top,
                        metrics.bounds.right - insets.right, metrics.bounds.bottom - insets.bottom)
                } else android.graphics.Rect().also(window::getWindowVisibleDisplayFrame)
                val params = window.layoutParams as WindowManager.LayoutParams
                val local = IntArray(2).also(scroll::getLocationInWindow)
                val rootLocal = IntArray(2).also(window::getLocationInWindow)
                x = safe.left + (safe.width() - window.width) / 2f + params.x + local[0] - rootLocal[0] + scroll.width / 2f
                y = safe.bottom - window.height - params.y + local[1] - rootLocal[1] + scroll.height / 2f
            }
            val down = SystemClock.uptimeMillis()
            for ((action, fraction) in listOf(MotionEvent.ACTION_DOWN to 0f, MotionEvent.ACTION_MOVE to .5f,
                MotionEvent.ACTION_MOVE to 1f, MotionEvent.ACTION_UP to 1f)) {
                val event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action,
                    x, y + dy * scroll.resources.displayMetrics.density * fraction, 0)
                event.source = android.view.InputDevice.SOURCE_TOUCHSCREEN
                try { check(uiAutomation.injectInputEvent(event, true)) } finally { event.recycle() }
                SystemClock.sleep(30)
            }
            waitForIdleSync()
        }
        onUi {
            SubtitleBus.clear()
            SubtitleBus.setHistoryLimit(0)
            SubtitleBus.onFinalPair(source, translation, "en")
        }
        capture("overlay-long-expanded-$theme")
        // Live follows a measured tail; only a deliberate reading gesture opens
        // the complete long text and makes its earlier lines scrollable.
        onUi { check(frame.followingLive) }
        readingGesture(32)
        awaitReading { !frame.followingLive && frame.source.maxLines == Int.MAX_VALUE && frame.translation.maxLines == Int.MAX_VALUE }
        onUi { scroll.fullScroll(View.FOCUS_UP) }
        awaitReading { scroll.scrollY == 0 }
        checkCurrentCaptionStart(panel)
        val sourceView = checkNotNull(panel.findViewWithTag<TextView>("expanded-source"))
        val translationView = checkNotNull(panel.findViewWithTag<TextView>("expanded-translation"))
        onUi {
            check(sourceView.text.toString() == source && translationView.text.toString() == translation)
            check(sourceView.lineCount > 2 && translationView.lineCount > 3) { "Expanded captions kept compact line limits" }
            check(scroll.canScrollVertically(1)) { "Long captions have no scrollable continuation" }
            scroll.fullScroll(View.FOCUS_DOWN)
        }
        awaitReading { scroll.scrollY > 0 && !scroll.canScrollVertically(1) }
        capture("overlay-long-expanded-end-$theme")
        onUi {
            check(scroll.scrollY > 0 && !scroll.canScrollVertically(1)) { "Caption end cannot be reached" }
            val layout = checkNotNull(translationView.layout)
            check(layout.getLineEnd(layout.lineCount - 1) == translation.length) { "Caption ending was truncated" }
            val viewport = IntArray(2)
            val text = IntArray(2)
            scroll.getLocationOnScreen(viewport)
            translationView.getLocationOnScreen(text)
            check(text[1] + translationView.height <= viewport[1] + scroll.height - scroll.paddingBottom + 1) {
                "Caption ending is outside the reading viewport"
            }
        }
        // A deliberate upward gesture at the live edge resumes bounded tail
        // following; new completed pairs must not inherit manual reading mode.
        readingGesture(-24)
        awaitReading { frame.followingLive && frame.source.maxLines != Int.MAX_VALUE && frame.translation.maxLines != Int.MAX_VALUE }
        onUi { SubtitleBus.onFinalPair("Another complete sentence. $source", translation, "en") }
        waitForIdleSync()
        SystemClock.sleep(250)
        checkCurrentCaptionStart(panel)

        onUi {
            SubtitleBus.setHistoryLimit(3)
            repeat(3) { index -> SubtitleBus.onFinalPair("History sentence $index. $source", translation, "en") }
            SubtitleBus.onFinalPair(source, translation, "en")
        }
        waitForIdleSync()
        SystemClock.sleep(250)
        checkCurrentCaptionStart(panel)
        readingGesture(32)
        awaitReading { !frame.followingLive && frame.source.maxLines == Int.MAX_VALUE && frame.translation.maxLines == Int.MAX_VALUE }
        onUi {
            check(SubtitleBus.historySnapshot().isNotEmpty())
            check(sourceView.top > 0) { "Fixture has no history above the current sentence" }
            scroll.scrollTo(0, 0)
        }
        waitForIdleSync()
        onUi { SubtitleBus.onFinalPair("The reader is reviewing history. $source", translation, "en") }
        waitForIdleSync()
        SystemClock.sleep(250)
        onUi { check(scroll.scrollY == 0) { "New sentence interrupted history review" } }
        // Reach the current pair and resume following through the same native gesture.
        onUi { scroll.fullScroll(View.FOCUS_DOWN) }
        awaitReading { !scroll.canScrollVertically(1) }
        readingGesture(-24)
        awaitReading { frame.followingLive && frame.source.maxLines != Int.MAX_VALUE && frame.translation.maxLines != Int.MAX_VALUE }
        checkCurrentCaptionStart(panel)
        onUi {
            SubtitleBus.clear()
            SubtitleBus.setHistoryLimit(0)
            SubtitleBus.onFinalPair(source, translation, "en")
        }
        waitForIdleSync()
        SystemClock.sleep(250)
    }

    private fun checkCurrentCaptionStart(panel: View) {
        onUi {
            val scroll = checkNotNull(panel.findViewWithTag<ScrollView>("subtitle-transcript-scroll"))
            val source = checkNotNull(panel.findViewWithTag<TextView>("expanded-source"))
            val viewport = IntArray(2)
            val text = IntArray(2)
            scroll.getLocationOnScreen(viewport)
            source.getLocationOnScreen(text)
            check(text[1] >= viewport[1] - 1 && text[1] < viewport[1] + scroll.height) {
                "Current sentence beginning is outside the reading viewport"
            }
        }
    }

    private fun checkCompactCaptionEnd(compact: View) {
        onUi { checkLatestCompactCaption(compact) }
    }

    private fun checkCompactCaptionUpdates(compact: View) {
        val source = SubtitleBus.displaySource
        val translation = SubtitleBus.displayTranslation
        onUi { SubtitleBus.clear() }
        for (length in 1..3) {
            onUi {
                SubtitleBus.onSourceDraft(source.repeat(length), "en")
                SubtitleBus.onTranslationDraft(translation.repeat(length))
            }
            waitForIdleSync()
            SystemClock.sleep(120)
            checkCompactCaptionEnd(compact)
            onUi {
                val container = compact as android.view.ViewGroup
                check((container.getChildAt(1) as TextView).text.toString() == source.repeat(length))
                check((container.getChildAt(2) as TextView).text.toString() == translation.repeat(length))
            }
        }
        val savedFont = SettingsStore.fontSize(targetContext)
        for (size in listOf(24, 12, savedFont)) {
            SettingsStore.setFontSize(targetContext, size)
            targetContext.startService(Intent(targetContext, MimiService::class.java)
                .setAction(MimiService.ACTION_APPLY_APPEARANCE))
            waitForIdleSync()
            SystemClock.sleep(120)
            checkCompactCaptionEnd(compact)
        }
        onUi {
            SubtitleBus.clear()
            SubtitleBus.onSourceDraft("Short sentence.", "en")
            SubtitleBus.onTranslationDraft("短句。")
        }
        waitForIdleSync()
        SystemClock.sleep(120)
        onUi { checkLatestCompactCaption(compact, requireOverflow = false) }
        onUi { SubtitleBus.clear() }
        waitForIdleSync()
        check(!compact.isShown) { "Empty compact caption stayed visible" }
        onUi { SubtitleBus.onFinalPair(source, translation, "en") }
        waitForIdleSync()
        SystemClock.sleep(120)
        checkCompactCaptionEnd(compact)
    }

    private fun demonstrate() {
        val home = launchHome()
        pause("READY_FOR_RECORDING", 12000)
        pause("首页：语言直接切换，预览直达外观", 3000)
        click(home, R.id.target_language_action)
        pause("选择字幕语言", 1800)
        selectLanguage("ja")
        pause("选完即保存，首页示例同步变化", 3000)
        click(home, R.id.source_language_action)
        pause("原声语言也在首页", 1600)
        selectLanguage("en")
        pause("无需进入设置或点保存", 2600)
        val settings = openAppearance(home)
        pause("点字幕预览，直达外观", 2500)
        drag(settings.findViewById(R.id.font_size), 21)
        pause("调整字号，自动保存", 2200)
        drag(settings.findViewById(R.id.overlay_bg_alpha), 65)
        pause("背景与字幕实时预览", 2200)
        selectCaptionColor(settings, 3)
        selectCaptionColor(settings, 1)
        pause("白色字幕", 1600)
        onUi { settings.findViewById<ScrollView>(R.id.settings_scroll).smoothScrollTo(0, 650) }
        pause("样式直接调整，历史仍默认关闭", 2500)
        click(settings, R.id.tab_service)
        pause("八家服务，已配置的可直接切换", 2800)
        val azure = openService(settings, "azure")
        pause("Azure：只显示资源地址、部署名和 Key", 3000)
        click(azure, R.id.back)
        val tencent = openService(settings, "tencent")
        pause("腾讯云：独立的 AppID 与密钥表单", 2800)
        click(tencent, R.id.back)
        val aliyun = openService(settings, "dashscope")
        pause("已保存的密钥不会回填到输入框", 2600)
        onUi { check(aliyun.window.decorView.findViewWithTag<Spinner>("qwen-mt-model").isShown) }
        pause("Audio 3.0 转写，Qwen-MT Lite、Flash 或 Plus 翻译", 3000)
        click(aliyun, R.id.back)
        click(settings, R.id.tab_caption)
        pause("返回首页，外观已经记住", 3000)
        capture("demo-home-$theme")
        pause("演示结束：未启动音频捕获或真实翻译", 15000)
    }

    private fun launchHome(): MainActivity {
        val activity = startActivitySync(Intent(targetContext, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        waitForIdleSync()
        return activity
    }

    private fun openAppearance(home: MainActivity): MainActivity {
        onUi { openCaptionStyles(home) }
        waitForIdleSync()
        check(home.findViewById<View>(R.id.appearance_panel).isShown)
        check(home.findViewById<View>(R.id.start_stop).isShown) { "Navigation hid the session action" }
        return home
    }

    private fun openService(settings: MainActivity, provider: String): ServiceSettingsActivity {
        val profile = SettingsStore.activeProfile(targetContext)?.takeIf { it.provider.id == provider }
            ?: SettingsStore.profiles(targetContext).firstOrNull { it.provider.id == provider }
        val monitor = addMonitor(ServiceSettingsActivity::class.java.name, null, false)
        if (profile == null && SettingsStore.profiles(targetContext).isNotEmpty()) {
            onUi { check(settings.findViewById<View>(R.id.service_panel).findViewWithTag<View>("profiles-add").performClick()) }
            waitForIdleSync()
        }
        onUi {
            val tag = profile?.let { "configure-${it.id}" } ?: "add-$provider"
            val row = WindowInspector.getGlobalWindowViews().asReversed().firstNotNullOfOrNull { it.findViewWithTag<View>(tag) }
            check(row != null && row.performClick()) { "Provider editor did not open" }
        }
        val editor = waitForMonitorWithTimeout(monitor, 5000) as? ServiceSettingsActivity ?: error("Service editor missing")
        removeMonitor(monitor); waitForIdleSync(); return editor
    }

    private fun selectCaptionColor(activity: Activity, index: Int) {
        val palette = activity.findViewById<android.view.ViewGroup>(R.id.translation_color)
        onUi { palette.requestRectangleOnScreen(android.graphics.Rect(0, 0, palette.width, palette.height), true) }
        waitForIdleSync()
        onUi {
            val touchSize = (48 * palette.resources.displayMetrics.density).toInt()
            check((0 until palette.childCount).all { palette.getChildAt(it).width >= touchSize && palette.getChildAt(it).height >= touchSize }) {
                "Caption color choices lost their touch targets"
            }
            val button = palette.findViewWithTag<View>("caption-color-$index")
            check(button.contentDescription.isNotBlank() && button.performClick())
            check(SettingsStore.translationColorIndex(targetContext) == index)
            check(button.isSelected && (0 until palette.childCount).count { palette.getChildAt(it).isSelected } == 1)
        }
    }

    private fun click(activity: Activity, id: Int) {
        onUi {
            val view = activity.findViewById<View>(id)
            check(view.isEnabled && view.isClickable) { "Control not clickable: ${activity.resources.getResourceEntryName(id)}" }
            view.performClick()
        }
        waitForIdleSync()
        Thread.sleep(220)
    }

    private fun selectLanguage(code: String) {
        onUi {
            val row = WindowInspector.getGlobalWindowViews().firstNotNullOfOrNull {
                it.findViewWithTag<View>("language-$code")
            } ?: error("Language sheet unavailable")
            check(row.performClick())
        }
        waitForIdleSync()
        Thread.sleep(350)
    }

    /** Actual touch events exercise fromUser persistence, including dragging inside a scroll view. */
    private fun drag(seek: SeekBar, value: Int, requireStablePosition: Boolean = false) {
        onUi { seek.requestRectangleOnScreen(android.graphics.Rect(0, 0, seek.width, seek.height), true) }
        waitForIdleSync()
        Thread.sleep(220)
        val location = IntArray(2)
        val preview = seek.rootView.findViewById<View>(R.id.subtitle_preview)
        val previewPosition = preview?.let { IntArray(2).also(it::getLocationOnScreen) }
        var start = 0f
        var end = 0f
        var y = 0f
        onUi {
            seek.getLocationOnScreen(location)
            val left = location[0] + seek.paddingLeft
            val width = seek.width - seek.paddingLeft - seek.paddingRight
            start = left + width * (seek.progress - seek.min).toFloat() / (seek.max - seek.min)
            end = left + width * (value - seek.min).toFloat() / (seek.max - seek.min)
            y = location[1] + seek.height / 2f
        }
        val down = SystemClock.uptimeMillis()
        fun event(action: Int, x: Float) {
            val e = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y, 0)
            sendPointerSync(e)
            e.recycle()
        }
        event(MotionEvent.ACTION_DOWN, start)
        for (step in 1..12) { Thread.sleep(45); event(MotionEvent.ACTION_MOVE, start + (end - start) * step / 12) }
        event(MotionEvent.ACTION_UP, end)
        waitForIdleSync()
        if (requireStablePosition) onUi {
            val final = IntArray(2)
            seek.getLocationOnScreen(final)
            check(kotlin.math.abs(final[1] - location[1]) <= 1) { "Preview moved the slider during a touch gesture" }
            check(kotlin.math.abs(seek.progress - value) <= 1) { "Slider gesture missed its endpoint" }
            preview?.let {
                check(IntArray(2).also(it::getLocationOnScreen).contentEquals(previewPosition)) { "Adjusting style moved the preview" }
                check(it.getGlobalVisibleRect(android.graphics.Rect())) { "Adjusting style hid the preview" }
            }
        }
    }

    private fun capture(name: String) {
        waitForIdleSync()
        Thread.sleep(if (firstRun) 1200 else 400)
        val bitmap = checkNotNull(uiAutomation.takeScreenshot()) { "Screenshot unavailable" }
        val dir = checkNotNull(targetContext.getExternalFilesDir("ui-preview"))
        File(dir, "$name.png").outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
        bitmap.recycle()
        screenshots++
        pause("Captured $name", 0)
    }

    private fun onUi(action: () -> Unit) {
        var failure: Throwable? = null
        runOnMainSync {
            try { action() } catch (error: Throwable) { failure = error }
        }
        failure?.let { throw it }
    }

    private fun pause(message: String, ms: Long) {
        sendStatus(0, Bundle().apply { putString("stream", "$message\n") })
        Thread.sleep(ms)
    }

    private inner class AppearanceSnapshot {
        private val source = restoreSource ?: SettingsStore.sourceLang(targetContext)
        private val target = restoreTarget ?: SettingsStore.targetLang(targetContext)
        private val font = restoreFont ?: SettingsStore.fontSize(targetContext)
        private val width = SettingsStore.overlayWidthPercent(targetContext)
        private val height = SettingsStore.overlayHeightPercent(targetContext)
        private val alignment = SettingsStore.captionAlignment(targetContext)
        private val mode = SettingsStore.displayMode(targetContext)
        private val color = restoreColor ?: SettingsStore.translationColorIndex(targetContext)
        private val opacity = SettingsStore.overlayOpacity(targetContext)
        private val background = restoreBackground ?: SettingsStore.overlayBgAlpha(targetContext)
        private val history = SettingsStore.historyLines(targetContext)
        private val immersive = SettingsStore.immersiveSubtitles(targetContext)
        private val adjustable = SettingsStore.overlayAdjustable(targetContext)
        private val helpPrefs = targetContext.getSharedPreferences("first_run", 0)
        private val guideFlags = if (guideCopy)
            listOf("seen", "overlay-granted", "audio-granted", "audio-denied").associateWith { key ->
                if (helpPrefs.contains(key)) helpPrefs.getBoolean(key, false) else null
            } else emptyMap()
        private val hadImmersiveSeen = helpPrefs.contains("immersive_seen")
        private val immersiveSeen = helpPrefs.getBoolean("immersive_seen", false)
        fun restore() {
            SettingsStore.setSourceLang(targetContext, source)
            SettingsStore.setTargetLang(targetContext, target)
            SettingsStore.setFontSize(targetContext, font)
            SettingsStore.setOverlayWidthPercent(targetContext, width)
            SettingsStore.setOverlayHeightPercent(targetContext, height)
            SettingsStore.setCaptionAlignment(targetContext, alignment)
            SettingsStore.setDisplayMode(targetContext, mode)
            SettingsStore.setTranslationColorIndex(targetContext, color)
            SettingsStore.setOverlayOpacity(targetContext, opacity)
            SettingsStore.setOverlayBgAlpha(targetContext, background)
            SettingsStore.setHistoryLines(targetContext, history)
            SettingsStore.setImmersiveSubtitles(targetContext, immersive)
            SettingsStore.setOverlayAdjustable(targetContext, adjustable)
            helpPrefs.edit().apply {
                guideFlags.forEach { (key, value) ->
                    if (value == null) remove(key) else putBoolean(key, value)
                }
                if (hadImmersiveSeen) putBoolean("immersive_seen", immersiveSeen) else remove("immersive_seen")
            }.commit()
            SubtitleBus.clear()
        }
    }
}
