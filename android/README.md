# Mimi for Android

Floating translated subtitles for app playback, your microphone, or both. Watch a video,
follow a class, or translate a conversation with the original text and translation on screen.

**English** · [简体中文](README.zh-CN.md) · [Project home](../README.md)

<p align="center" dir="ltr">
  <a href="../docs/assets/android/en-overlay.webp"><img width="648" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/en-overlay.webp" alt="Floating bilingual captions in landscape"></a>
  <a href="../docs/assets/android/en-style.webp"><img width="164" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/en-style.webp" alt="Caption style settings"></a>
</p>

<p align="center"><a href="https://mimi.yuxino.cn/en/?lang=en#android-setup">View Mimi’s home screen on Android</a> · <em>Screenshots from an Android 15 emulator with sample captions.</em></p>

<a id="start"></a>

## Start here

1. **Install Mimi (Android 10 or later).** Open the [latest release](https://github.com/yuxino/mimi/releases/latest), find **Assets**, and download only the file ending in `_android.apk`.
2. <a id="android-service"></a>**Add a service.** Open **Services** and choose a speech service. If you already have a configuration, tap **Add** first. Enter the [required details](../docs/provider-setup.md#services). If you choose a separate text translator, fill in its settings too or select **No translation (original only)**. Tap **Save**. Mimi selects the first configuration automatically. Tap a later configuration to use it.
3. **Start captions.** In **Captions**, choose the audio input and languages, then start. Allow display over other apps and audio recording. If you selected system audio or both inputs, also accept Android's playback-capture prompt.
4. **Play something.** Switch to a video, stream, or other app and play speech. Subtitles appear over it. Turn the small top-right **Adjust captions** switch ON to move/resize, or OFF to pass touches to the app below without changing the panel's size, position or style.

Mimi is free. Cloud services may charge for API usage: recognition sends your selected
audio to the service, and remote text translation sends the recognized text.
Set up your credentials on the phone; they do not sync from the desktop app.

## Using subtitles

- **Start or stop from another app.** In **More → Caption shortcuts**, add **Mimi captions** to Android Quick Settings. The same page has separate switches for the floating button and the notification that offers Start while captions are off. Both are off by default. You can turn either off during an active session. The running notification offers Stop. On a fresh Android 13 or later installation, the first start from inside Mimi can ask once for notification permission. You can also enable notifications here later. Starting from a shortcut goes straight to the required capture permissions.
- **Use the floating shortcut.** Drag Mimi to the left or right edge. Tap the character, then tap **Start** or **Stop** beside it. The text follows your system font size and stays available while you press it. After three idle seconds it disappears and Mimi stays at the edge. Starting system audio opens Android’s sharing prompt each time. Stopping captions ends capture.
- **Find other settings.** More also contains **Interface language** and **Help and about**: the usage guide, content-free capture diagnostics, installed version and update check. Captions contains the selected service, input, languages and display controls. During an active session, every page keeps its status and Stop action available.
- **Continue after unlocking.** If locking the phone interrupts a system-audio-only session, Mimi offers **Continue captions** after unlock when notifications are allowed, even if the idle notification is switched off. Tap it and confirm sharing to return to the video, or dismiss it. Sessions using the microphone stay stopped.
- **Audio input:** system audio is selected by default. Choose **Microphone** or **Both** to translate your voice. Both keeps the inputs separate and labels their captions. Stop before switching inputs. System-only capture never opens the microphone, but Android still requires audio-recording permission for playback capture.
- **No subtitles:** make sure captions are running, a saved service is selected, and speech is playing. Some apps block playback capture; protected audio cannot be captured. Android asks for playback-capture consent each time you start system audio. [Captions disappeared after a few minutes? Check whether the session is still running.](https://mimi.yuxino.cn/en/android-video-subtitles/?lang=en#no-captions)
- **Recent captions:** new installs keep the three most recent confirmed captions in memory; existing installations keep their previous setting. You can change that limit. Stopping leaves these captions readable; the next session clears them.
- **Saved sessions:** **Save captions** is off by default. Turn it on before starting to write a private local transcript. Open **Saved sessions** to read it, export TXT/Markdown, or delete it. Turning saving off deletes the current session's saved content; older sessions need to be deleted separately. Android does not export recorded audio.

For help choosing a [speech service](../docs/provider-setup.md#choose) or a [separate text translator](#independent-text-translation), see the setup guides.
Android supports [OpenRouter](../docs/provider-setup.md#openrouter) and
[custom OpenAI-compatible HTTP transcription](../docs/provider-setup.md#custom-recognition).
See [known limits](#known-limits) or [report an issue](https://github.com/yuxino/mimi/issues).

<details>
<summary>Feature details and implementation</summary>

Native Kotlin UI and audio capture use the shared Rust subtitle and provider
runtime through JNI. Credentials are configured separately on Android. Shared
code does not prove availability on every device; see [verification status](#verification-status).

## Features

- **Main interface** — Captions, Services and More share one page shell. Captions
  always keeps its primary Start/Stop action, configured Services can start directly,
  and all pages retain session controls while starting, running or stopping.
  Idle More omits that footer. Captions contains language choices, one
  live/sample preview, display mode and immersion. Width, font, color and
  opacity are directly adjustable beside the pinned preview on that same page. Services owns service
  selection and setup; More puts caption shortcuts first, followed by interface
  language and Help and about. Switching sections retains their scroll positions.
- **System-audio capture** — `MediaProjection` + `AudioPlaybackCapture`
  (API 29+). On Android 14+ (API 34+), requests default-display capture so
  switching between video apps keeps playback capture active. Requires Android’s `RECORD_AUDIO` runtime grant for playback capture;
  never uses a microphone source unless selected. Captures what other apps play
  (`USAGE_MEDIA/GAME/UNKNOWN`), 48 kHz stereo float, box-filter downmix +
  resample to the provider's target rate (16 kHz / 24 kHz mono PCM16).
- **Microphone and Both** — explicit microphone capture uses a separate mono AudioRecord. Both keeps independent capture buffers, recognition sessions and source-labeled captions; audio is never mixed and a failed input never silently falls back. In Both mode, the microphone lane enables Android's `AcousticEchoCanceler` when the device supports it without switching away from `AudioSource.MIC`. Stop before changing the input. Microphone-only does not request screen capture permission.
- **Services** — Alibaba Cloud, OpenAI, Google Gemini, Azure OpenAI, Volcano Engine,
  Tencent Cloud, Baidu, xAI, OpenRouter and custom HTTP recognition.
  OpenRouter offers short-segment transcription, realtime recognition (Alpha)
  and simultaneous translation (Alpha). Custom HTTP transcribes short segments.
  See the [service setup guide](../docs/provider-setup.md#choose) for modes and credentials.
  Production clients are shared with desktop. Each configuration keeps its own encrypted credentials.
- **Configuration** — save multiple named configurations, including more than one for the same service. Each keeps its own credentials and text translator. Tap a configuration to select it; Settings edits it without switching. Duplicate and Delete are in the editor’s More menu. Stop captions before changing configurations. Azure requires a
  resource endpoint and transcription deployment; simultaneous translation also needs a translation deployment. Tencent requires AppID, SecretID and
  SecretKey; Baidu requires AppID and AppKey. Custom HTTP requires an endpoint
  and a model. Supply a key if the server requires one. Other services use an API key. Built-in service models,
  endpoints and language capabilities follow the shared factory. Stored secrets are not filled back into the editor;
  leaving a secret field empty preserves its saved value. Changes are written only with Save; backing out of a new editor adds nothing. Existing service settings migrate automatically.
- **Subtitle overlay** — one `TYPE_APPLICATION_OVERLAY` reading panel with
  current source and translation, without a language route, settings button,
  provider badges or an Immersive footer action. The grip and compact switch
  sit inside the top edge on the same surface, with a 48dp touch region clear
  of caption text; there is no separate toolbar background or footer row.
  The switch remains independently touchable even when the panel passes touches
  through. Unset placement starts 48dp above
  the bottom safe edge; explicit saved size and position are preserved separately
  for portrait and landscape (landscape falls back to portrait until adjusted,
  and Reset position clears both orientations).
  **Adjust captions ON** enables moving from the top handle and resizing width
  and height from the corner; **OFF** passes touches to the app below. Switching
  changes interaction only: the same panel bounds, background, opacity, typography,
  alignment and caption/history content remain. The switch's localized accessible
  label is **Adjust captions**; Android exposes its checked ON/OFF state.
  Confirmed lines appear only when bounded history is enabled; history stays
  inside the chosen height. Display mode, alignment, width (55–100 %), height
  (10–70 % of the safe viewport, 17 % by default with a readable-line minimum), background, text color, font and whole-window
  opacity remain available in the app's Captions appearance controls; language,
  service and Start/Stop controls also remain in the app. Saved background and
  opacity apply from the first frame; changing font size preserves them.
  Before speech and during a silent gap, an active session shows the same localized
  listening message as desktop, using the selected typography and color.
  The existing optional immersive mode remains a separate Captions preference,
  not the adjustment switch: it retains lighter typography, a compact contrast
  shadow, touch-through, its own exit control and compact line limits. Exiting
  restores the normal panel's saved size and position.
  Floating captions temporarily hide while Mimi's own pages are open; Captions
  shows the current caption and capture continues. Leaving Mimi restores the
  floating window.
- **Subtitle previews** — the shared factory selects complete paired previews
  for Audio3 + text translation and sentence-identified realtime previews for
  integrated live clients. New sentence identities never borrow old final lines;
  the current complete pair remains available independently of saved history.
- **Alibaba Cloud** — choose simultaneous translation or ASR + MT. New configurations start with simultaneous translation; existing ones keep their mode. Follow the shared [Alibaba setup guide](../docs/provider-setup.md#alibaba-cloud) for workspace, key and model requirements. Historical built-in custom
  endpoint/model/hotword keys are retained without enabling unsupported overrides.
- **Credentials** — EncryptedSharedPreferences (Android Keystore master key),
  stored separately from profile metadata and isolated per configuration.
- **Subtitle history** — new installations keep the three most recent confirmed
  captions in memory by default. Existing installations keep their previous setting,
  including the former zero default. This bounded display is independent of **Save captions**,
  which is off by default. Saved sessions use the desktop Rust journal and export formatter,
  keep confirmed original/translation pairs and source identity, and survive Stop/restart.
  Disable saving to discard the current session; older saved sessions require explicit deletion.
  Saving must be enabled before Start. Audio recording/export remains desktop-only.
- **Interface language** — More offers Follow system and the same twenty interface
  languages as desktop: 简体中文, 繁體中文, English, 日本語, Deutsch, 한국어, Français, ภาษาไทย, Русский, Español, Português (Brasil), Italiano, Tiếng Việt, Bahasa Indonesia, Türkçe, Polski, Nederlands, Українська, العربية, and Bahasa Melayu.
  Changes apply immediately and persist after restart, independently of subtitle
  source and target languages. Android 13+ also exposes this choice in system App languages.
  Unsupported system languages fall back to English.

See the [native Before/After comparison](https://github.com/yuxino/Mimi/pull/211)
for the empty-overlay, live font-size and help-icon repairs. Optional explanations
appear on mouse hover/long press; tap a help icon to read scrollable details.
Setup, permission and audio-recovery instructions remain visible.

</details>

## Requirements

- Android 10+ (API 29)
- Credentials for one supported service (usage may incur provider charges)
- The "Display over other apps" and `RECORD_AUDIO` grants, plus per-start MediaProjection consent for system playback

<details>
<summary>Build and development</summary>

## Build

```sh
export ANDROID_HOME=/path/to/android-sdk
rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android i686-linux-android
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;36.0.0" "ndk;27.2.12479018"
./gradlew testDebugUnitTest lintDebug assembleDebug
# app/build/outputs/apk/debug/app-debug.apk
```

Requires Rust 1.88+, Python 3, JDK 17, Android SDK platform 35, build-tools
36.0.0 and NDK 27.2.12479018. Gradle builds the actual shared Rust core for JVM
tests and all four packaged Android ABIs; a missing native dependency fails
the build. APK verification checks 16 KB ELF/ZIP alignment and license notices.
See [shared JNI build](../shared/mimi-android-jni/README.md) for the state boundary,
toolchain pins and cache paths. The wrapper pins
Gradle 9.6.0 and verifies its distribution checksum. The app uses minSdk 29,
targetSdk 35, AGP 9.5.1 and its built-in Kotlin 2.2.10, with Java/Kotlin target 17.
CI tests/lints both variants and produces a debug APK and an unsigned release
APK. The unsigned artifact is for signing, not installation; device capture
remains a separate manual check.

Release builds use R8 with Android's default optimized rules and integrated
code/resource shrinking; debug builds remain unminified. All four ABIs and twenty
UI languages remain included. Release APK verification requires its matching
`app/build/outputs/mapping/release/mapping.txt` and checks the original class and
member owners for retired runtime code. When CI uploads acceptance packages,
`mimi-android-unsigned-release` keeps the APK at its existing flat path;
`mimi-android-release-mapping` contains the matching mapping from the same run.

Keep the same debug signing keystore when updating an existing development
installation. An alternate `ANDROID_USER_HOME` can select a different debug
key. Before `adb install -r`, compare the installed APK's certificate with the
new APK using `apksigner verify --print-certs`. If Android reports
`INSTALL_FAILED_UPDATE_INCOMPATIBLE`, use the existing matching debug key;
do not uninstall the configured app to bypass the mismatch. Preserve its
encrypted credentials and settings. Release signing remains separate.
CI debug certificates are disposable. For repeated local acceptance, sign both
the debug app and its instrumentation APK with the same existing local debug
keystore, verify their certificates, and keep that identity for later updates.
The `.dev` app ID alone does not provide signing continuity. Never use a release
key for these debuggable packages.

### Signed release

`version.properties` is the Android version source. Increment `versionCode` for
every public update, and keep `versionName` consistent with the release notes.
Build with `./gradlew testReleaseUnitTest lintRelease assembleRelease`, then run
`bash sign-release.sh` with these environment variables set securely:

- `ANDROID_HOME`: Android SDK directory.
- `ANDROID_KEYSTORE_PATH`: existing, securely backed-up release keystore.
- `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`: its signing credentials.
- `ANDROID_SIGNING_CERT_SHA256`: the expected public release certificate fingerprint.

The script defaults to the release APK and mapping paths above. For downloaded
artifacts, pass both absolute paths with `bash sign-release.sh <apk> <mapping>`.
Use the APK and uncompressed mapping from the same build.

The script verifies the compiled package/version and rejects debug builds,
then checks the mapping's R8 content hash, ID and compiler metadata against the
APK. It copies that mapping for the whole signing operation, aligns and signs
the APK, and rechecks the same copy plus the pinned non-debug certificate.
It writes `release/mimi_<version>_android.apk`,
`release/mimi_<version>_android.mapping.txt.gz` and `release/SHA256SUMS.txt`, which
covers the APK and compressed mapping. After validation, Python's standard
library compresses the same plain mapping with no embedded filename and a zero
timestamp. Keep the `.gz` with its APK; decompress it before passing the mapping
to the verifier, signing script or R8 Retrace. Ordinary CI's separate mapping
artifact keeps `mapping.txt`, since GitHub artifacts already compress it.
The R8 ID is short; this pairing check is not complete cryptographic provenance.
The script never creates a temporary replacement signing identity.

For GitHub publishing, configure repository secrets `ANDROID_KEYSTORE_BASE64`
(base64 of that same keystore), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`
and `ANDROID_KEY_PASSWORD`, plus repository variable
`ANDROID_SIGNING_CERT_SHA256`. Push a shared `v<version>` tag after staging the
signed macOS assets as documented in `docs/development/macos-release-signing.md`.
The main release workflow calls `android-release` to test, lint, sign and verify
an APK and its mapping, then waits for Android and every desktop package before
staging one complete draft. Publication requires separate maintainer approval.
Android's `versionName` must match the desktop version; its APK and named mapping
are included in the shared `SHA256SUMS.txt`. Existing public assets are never
overwritten. The reusable Android workflow cannot publish a separate release.

Keep the signing key and its backup outside Git. Use the same key for future
updates. The debug app has a separate `.dev` package and can remain installed
alongside the release app. Preserve each app's settings and credentials. The APK uses release
build settings; this does not imply physical-device or all-provider validation.

## Local UI preview

The Android interface reuses Mimi's existing character artwork and neutral
light/dark palette. Subtitle source and target languages can be changed directly on the home screen with Undo. Tapping the
subtitle sample opens appearance settings, where changes are saved automatically
and previewed without capture or a network session. The appearance screen also
previews normal and immersive text. The service tab lists saved configurations. Add opens the service picker; each configuration has a separate editor.
Credentials require explicit Save; changing appearance never saves credentials. Your own service credentials are still required for real translation.

The main page groups Captions, Services and More. Captions offers live
original/translation/bilingual display, alignment, width, height, font, color and opacity controls.
Its preview stays visible while styles scroll, above the controls in portrait
and alongside them on wide screens. Appearance editing remains in the app;
there is no settings or service entry on the normal floating panel.
Direct color choices wrap to retain 48dp touch targets. The main preview
uses the native caption frame in a stable viewport, so adjusting width or size
does not move the controls under your finger. Full current captions remain
available in the normal reading panel.
Sessions open that panel unless the independent legacy immersive preference is
enabled. Its reading viewport is bounded by the selected height, and history
does not enlarge it. The top-right adjustment switch enables drag and
two-dimensional resize when ON; OFF keeps the identical panel touch-through,
with the switch independently reachable. It never changes the immersive setting.
Display choices do not change recognition or translation requests. A running
session keeps service editing locked with an explicit Stop action.

The debug app uses `app.yuxino.mimi.android.dev` (mimi Dev), with independent
credentials and permissions, and installs alongside the release app. Never
uninstall production to install a debug APK. On an idle development emulator:

```sh
./gradlew assembleDebug assembleDebugAndroidTest
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell am instrument -w -e theme light app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
adb shell am instrument -w -e theme dark app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
adb shell am instrument -w -e overlay_preview true -e theme light app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
adb shell am instrument -w -e overlay_interaction true app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
adb shell am instrument -w -e edge_stability true app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
adb shell am instrument -w -e caption_shortcuts true -e host_microphone_disabled true app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
adb shell am instrument -w -e interface_language true -e theme light app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
adb shell am instrument -w -e overlay_listening true -e locale zh-Hans app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
adb shell am instrument -w -e caption_scroll_probe true app.yuxino.mimi.android.dev.test/app.yuxino.mimi.android.UiSmokeInstrumentation
```

For `edge_stability`, grant the development app permission to display over other apps.
On a fixed background, tap the character to reveal the separate Start or Stop text button. Check that the portrait stays still as the action appears or retracts, and that dragging it leaves capture unchanged. Hold the command while changing the app language or system font size. Its label should update in place and releasing it should perform the action once.

On an isolated Android 13 or later emulator, pass `-e notification_offer fresh`, `denied`, `granted` or `upgrade` to `UiSmokeInstrumentation` with the matching install and system permission state. These checks read the actual Android permission and exercise the stored first-start decision, then restore the app preference. They do not start capture.

For `caption_shortcuts`, use a blank emulator with host microphone input disabled.
Enable the two shortcuts in More and add the Mimi captions tile in Android Quick Settings.
Pass `-e media_id <id>` to use a guest-local video from Android's media library. The
check accepts Android's real playback-sharing dialog and discards captured audio locally.
On an emulator without a device credential, add `-e screen_lock_resume true` to
exercise screen off, unlock and fresh sharing consent with the idle notification disabled.

The interface-language check requires a blank, idle emulator. It exercises the
native picker, settings recreation and localized overlay controls without capture
or provider requests. Editor screenshots use the normal own-page caption hiding;
overlay screenshots use a separate debug-only host without requesting capture.
Use `-e leave_language zh-Hans`, force-stop the app, then run
with `-e interface_language true -e expected_language zh-Hans` to check persistence.

On API 33+, `overlay_listening` checks service resources against a deliberately
different context locale, the normal native waiting panel,
stable history viewport, immersive restoration and return
from all settings sections. Use `-e locale system` for System. It uses synthetic
session state, starts no capture or provider and restores the app locale and
changed preferences. Include narrow/large-font and wide native layouts.

The checks exercise quick language selection/Undo, direct appearance access,
auto-save with actual touch gestures, all eight service editors, write-only secret fields, rejected incomplete configurations, history clearing and the
keyboard. Changed non-secret preferences are restored in a finally block; provider
drafts are discarded without Save. No provider or audio capture session starts. Screenshots contain sample subtitles and empty key
fields and are written to the app's external `files/ui-preview` directory. Pass
`-e overlay_interaction true` on a blank idle device for actual two-dimensional
resize/drag, all alignments, stable history height and repeated immersive
restoration. Include both adjustment-switch directions: ON permits move/resize,
OFF sends touches to the underlying app, and the independent top-right switch
remains reachable. Compare bounds, paint, typography and content across toggles;
verify that the legacy immersive preference is unchanged. The normal native
caption frame has no route, settings entry, provider badges or Immersive footer.
Appearance previews retain that simple frame and current status/content; preview
adjustment controls and touch gestures remain decorative. Limited space scales
the complete frame rather than restoring removed chrome.
The `interaction-*.png` screenshots show the actual panel and edits.
On a blank, idle API 35 device, `-e preview_parity true` compares both preview
entries with the native frame across all twenty languages plus System, waiting,
no-sound/connection feedback, long captions, history and appearance endpoints.
Use `-e locale ja` (or another supported tag) for one language. Pixels in matched
touch mode, wrapping and frame geometry must match; the focused adjustment input
proxy must remain paint-free. Quick editing preserves frame pixels.
On the same blank, idle API 35 device, `-e caption_scroll_probe true` checks
differential caption growth, accessibility actions, slow dragging, an injected
overlay wheel and focused preview keys. It preserves the original crop/reset
checks and restores temporary input state. Require `passed=true` in its report;
an adb exit code of zero alone is not a pass. Direct native actions do not
establish a complete TalkBack journey or physical-device acceptance.
`overlay_preview` also captures long-caption reading and restored normal mode. These
are synthetic native fixtures, not a real provider or audio latency measurement.
Pass
`-e demo true` for a paced walkthrough suitable for emulator screen recording;
it demonstrates the labeled sample, not live translation.

</details>

## Independent text translation

Use this when you want one service to recognize speech and another to translate it.

1. Stop captions. In **Services**, tap **Settings** beside the configuration.
2. For Alibaba Cloud, OpenAI, Gemini or Azure OpenAI, choose **ASR + MT**. For xAI, choose **Streaming recognition + text translation**. Both OpenRouter recognition modes and custom HTTP recognition also support a separate translator. OpenRouter simultaneous translation needs no separate translator.
3. Under **Text translation**, choose Grok, DeepL, DeepLX, ChatMock or an OpenAI-compatible service. Enter the details for that service. Recognition and translation have separate credentials; Mimi does not reuse a missing translation key from recognition.
4. **Check recognition** is available for OpenAI, Gemini and Azure OpenAI in **ASR + MT** mode and for xAI streaming recognition. **Test translation** checks the separate text service.
5. Tap **Save**, select the configuration, start captions and play a short clip with speech.

Choose **No translation (original only)** if you only need the recognized text. Changing the subtitle display to Original only does not stop translation requests.

Follow the shared [text translation guide](../docs/provider-setup.md#text-translation)
for keys, addresses and models. Recognition still uses your selected speech service
and may incur charges.

<details>
<summary>Local services and translation implementation</summary>

Existing OpenAI-compatible configurations stay under that entry, including their
saved address, model and key. To use the separate ChatMock entry, select and configure it explicitly.

Use HTTPS for computers and servers, including LAN addresses. With explicit local HTTP
permission, only `localhost`, `127.0.0.1`, `[::1]` and Android emulator host `10.0.2.2`
are supported. On a phone, localhost is the phone itself. For USB development, `adb reverse
tcp:8000 tcp:8000` can make the computer's local ChatMock service available at
`http://127.0.0.1:8000/v1` on the phone. Do not use a ChatGPT password or session token as
Mimi's API key; account login stays in your ChatMock installation.

**Test translation** sends a fixed example through the same HTTP path as subtitles and
shows elapsed milliseconds. It does not save the draft or send system audio. **Save**
commits both stages; back discards changes. Translation keys have independent encrypted
storage and are not reused when the destination changes. Help icons open the requirements
without persistent explanatory paragraphs in the editor.

The final-only translation queue uses the shared Rust policy: one active request, three
waiting requests, up to three attempts and a 45-second total deadline including waiting
and retries. Explicit stop drains accepted work within finite shared grace windows;
errors and permission revocation abort. Overflow rejects new work and drains accepted
work. Late results cannot enter a newer session. These checks do not
prove a live DeepL, DeepLX or ChatMock account or physical Android device until those are tested separately.

</details>

<details>
<summary>Architecture and verification</summary>

## Architecture

```
app/src/main/java/app/yuxino/mimi/android/
  MainActivity.kt            start flow, overlay-permission gate, projection consent
  SettingsActivity.kt        service list and appearance settings
  AppearanceControls.kt     native caption-page appearance controls
  ServiceSettingsActivity.kt provider-specific write-only credential editor
  ServiceSettingsUi.kt       compact service picker
  SettingsStore.kt           EncryptedSharedPreferences-backed settings
  capture/MimiService.kt     foreground service (mediaProjection type):
                             capture loop + overlay window + auto-hide timers
  resample/StreamResampler.kt  O(1) box-filter downmix + resample to PCM16 mono
  provider/ServiceCatalog.kt  service fields, capabilities and language normalization
  provider/SharedRuntimeEngine.kt production JNI session engine
  provider/ProviderEngine.kt  native session interface
  provider/SharedSubtitleCore.kt stateless JNI bridge to shared/mimi-core
  provider/SubtitleBus.kt      native snapshot facade over the shared Rust reducer
```

Provider clients and scheduling live in `shared/mimi-runtime`, reached through
`shared/mimi-android-jni`. Protocol cases exercise shared Rust directly and
through actual JNI; retired Kotlin transports remain only in Git history. Run
`python3 -B scripts/shared/check-shared-runtime.py` to verify this boundary.

## Verification status

The updated interface and Alibaba Cloud system-playback translation have been exercised in an Android 15
emulator with Firefox. The bundled Chrome tested there explicitly disables playback capture and yields silent
samples; this finding is specific to that browser package. The additional provider adapters have protocol tests,
including Tencent signing and Volcano binary frames, but have not been verified against live accounts. Do not
interpret build or protocol-test success as physical-device or all-provider acceptance. The original contributor’s
reported Android 17 device test applies to the original port, not every subsequent change.

For real playback acceptance, use the independent debug app with a stable local
signing identity. `LiveAcceptanceChecks` requires native Start and fresh platform
consent; its bounded report stores counts and status, not subtitle content.
An explicitly authorized temporary provider fixture must enter the app's private
cache through stdin, be read back before testing, and be consumed and restored
in the test's finally block. Never put credentials in arguments, environment
variables, screenshots, logs or Git, or treat this fixture as configuration sync.

Disable video autoplay and verify the player's actual 0:00 and end states. The
tested Firefox MediaSession can retain a stale position, so timestamps derived
from it do not establish playback progress. Use visible player times together
with continuous native observations. Do not run a separate `uiautomator dump`
while instrumentation owns UiAutomation; use its own screenshots or a read-only
ADB screencap. Native visual fixtures, emulator frame statistics and a live
provider run establish different evidence; record their exact build and remaining
Record any unverified device/provider gaps in the pull request description.

`live_caption_reading=true` also accepts `screen_changes=true` with
`phase_seconds=90` or longer. Each display mode checks landscape, immersion,
small/large dimensions and exact portrait restoration while actual audio and
caption drawing continue. Add `browser_fullscreen=true` for operator-controlled
player fullscreen entry/exit instead of forced display rotation: respond to
`CAPTION_FULLSCREEN_REQUEST` using the observed native player controls. Keep
glyph and visible-rectangle comparisons in the same root-window coordinate
system; screen offsets of floating windows must not become clipping failures.
Browser media keys alone do not prove audio, and zero-duration injected taps
can miss Firefox controls; verify the player after a native short press.

</details>

## Known limits

- Apple services require a supported Mac. Custom WebSocket recognition and endpoint overrides for built-in cloud speech services are available only in the desktop app.
- Every new system-audio session requires Android’s MediaProjection consent, including after unlock. Mimi uses the same prompt on devices with Shizuku.
- DRM-protected output and apps that disallow playback capture cannot be captured.
- Provider VAD can hold sentences open when background music is continuous;
  complete current subtitles remain readable until replaced or the session ends.
- OpenAI and DashScope now use the desktop shared alignment implementations.
  Their provider models and other adapters still require separate live-session validation.
- DashScope sentence finals depend on server-side VAD; continuous speech with
  music may delay whole-utterance finals. Complete text within the shared byte limit is retained.

MIT, same as upstream. Native capture and UI remain Kotlin; subtitle rules,
DashScope/OpenAI alignment and final translation policy are shared with desktop Rust.
