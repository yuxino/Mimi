# Using Mimi

[Back to README](../README.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

Provider activation links, credential fields, and current models are in the [provider setup guide](provider-setup.md#services).

Find what you need:

- [Install and update](#start)
- [Subtitle display](#subtitles)
- [Audio and saved sessions](#saving)
- [Recognition errors](#errors)

Older versions call Models & Services “Speech & Translation”.

<a id="start"></a>

## Install and update

**Android 10+** · Save a speech service in **Services**, then choose the audio input and languages in **Captions**. [Android setup](../android/README.md#start)

**macOS · Windows · Linux**

1. Download the macOS Apple silicon or Intel DMG, a Windows x64 EXE, MSI, or portable ZIP, or a Linux x86_64 .deb / AppImage from the [latest release](https://github.com/yuxino/mimi/releases/latest), or build from source.
2. Open Settings → Models & Services, add a configuration, enter the requested provider credentials, and save. Choose the recognition and translation languages.
3. Play something and turn on Live Subtitles under Subtitles. You can also start from the native menu of the mimi menu bar/system tray icon. On macOS 14.2+, capturing All Applications or a selected application supports System Audio Recording Only. Existing screen grants are reused without requesting a separate audio-only grant. macOS 13–14.1 requires Screen & System Audio Recording.

The mimi tray icon uses the system menu for starting/stopping subtitles, display mode, Settings and Quit; macOS also offers Show in Dock. Configure services, languages, locking and immersive mode in Settings. Supported Macs can use free local Apple speech recognition without an API key; prepare its language resources and choose text translation separately.

Cloud services require your own provider API credentials; usage charges may apply. Desktop credentials are stored in a private plaintext file protected by local file permissions.

For macOS, Windows installer copies, and Linux AppImage, open Settings → General → Software Update. Mimi downloads the
update with progress, then lets you install it. Windows reopens Mimi after
installation; macOS and Linux AppImage offer a separate Restart and Finish Update action.
Versions older than v1.3.8 need one manual installation to enable in-app updates.

See [speech-service setup and language parameters](speech-language-setup.md#english) for custom WebSocket examples, automatic detection versus hints, and each integration’s current language range.

### Platform support

- macOS 13+ (Apple silicon and Intel): Choose the `_aarch64.dmg` for Apple silicon or `_x64.dmg` for Intel. Intel packages are available from v1.4.4; build and signing checks passed, but Intel hardware capture and permission behavior remain unverified. DMG installers are not Apple-notarized. If first launch is blocked, choose Open Anyway in System Settings → Privacy & Security. See the permission notes below when upgrading from an older build.
- Windows x64: Unsigned preview EXE / MSI installers and, since v1.4.3, a portable ZIP are available; SmartScreen may warn. Extract `mimi_<version>_x64-portable.zip` and launch `mimi.exe` without installation. WebView2 must already be installed (it is normally present on Windows 11). The ZIP does not move settings, service credentials, or exported files into its folder; settings and private credential files stay in the app's user directory, and exports stay where you saved them. Update this copy by quitting Mimi and replacing it with a new ZIP from Releases. The portable build does not run the in-app installer updater.

- Linux x86_64 preview (Ubuntu 22.04+ baseline): Use the `.deb` package or AppImage. Requires PulseAudio or PipeWire with `pipewire-pulse`, a working default output device, and private local credential-file access. By default, system audio uses the current output monitor; you can also select one playback stream. Restart the session after changing the default output device. X11 is recommended; Wayland compositors may restrict positioning, always-on-top, and click-through. For Wayland keyboard shortcuts, use the commands shown in Settings to create system shortcuts. Use Settings if your desktop does not show a tray icon. Minimize it to keep subtitles running; closing it exits Mimi on Linux. Linux ARM64 packages are not provided. See [Linux setup and verification](development/linux.md).

### macOS system-audio permissions

For All Applications and selected applications on macOS 14.2+, new installations request System Audio Recording Only. To switch an existing installation, quit Mimi, remove or disable its Screen & System Audio Recording entry in System Settings → Privacy & Security, then reopen Mimi and start subtitles. Allow System Audio Recording Only when asked, or enable Mimi under that section. Restart Mimi if macOS requests it. Switching is optional; existing screen authorization continues to work. If audio permission is missing, open the system privacy page from the error message, allow Mimi, follow any system restart instructions, and retry.

### macOS permissions after an update

The release pipeline now requires one fixed self-signed certificate across macOS builds. Earlier releases through v1.4.1 used ad-hoc signatures that changed with each build; installing the first release with the fixed identity may require one new recording grant. This source change does not alter an already installed app. Fixed signing prevents build-specific identity changes; it does not promise that macOS will never request consent again. Deleting a local signing certificate does not change the installed app's identity or fix this. Keep the release app at `/Applications/mimi.app`; use `/Applications/mimi-dev.app` for development. Each app keeps its own signing pin and recording authorization; a development build must not inherit a release app's changed identity.

Recording is enabled, but Mimi still reports permission denied: first quit and reopen Mimi and follow the normal permission prompt. If capture is still denied:

1. Quit the affected app. In System Settings → Privacy & Security → Screen & System Audio Recording (the label varies by macOS version), select and remove only its old entry: **mimi** for the release app or **mimi-dev** for development.
2. Use + to add the matching `/Applications/mimi.app` or `/Applications/mimi-dev.app`, enable its permission, and complete any system authentication yourself. Leave the other Mimi app and unrelated entries alone.
3. Reopen that same app, start subtitles with the shortcut or the Start control, and play audio containing speech to check that subtitles actually appear. An enabled switch alone does not confirm recovery.

This removes an old recording authorization, not a certificate or API key. If one attempt does not help, stop repeating the reset and [report the error](https://github.com/yuxino/mimi/issues), including your macOS and Mimi versions and installation source. Do not include API keys or subtitle content.

Desktop credentials are stored in a private plaintext file protected by file permissions. Existing OS credentials are automatically imported once and deleted after the saved copy is verified. An old-store authorization may be needed for that import; after it completes, switching, saving and updating use only the file. Missing or damaged local credentials do not fall back to Keychain. A `codesign` request for a signing private key is a separate build-time prompt.

## Service configurations

Each desktop service configuration can remember a recognition/translation language pair. Activate the configuration and choose the languages, then open its details in Settings → Models & Services and use **Remember current languages**. To change or remove the saved pair, use **Update to current languages** or **Remove saved pair** explicitly.

Switching to or reapplying a configuration restores its saved pair. Temporary language changes do not overwrite it. The floating controls show the saved pair below the configuration name. Click the service information in the subtitle header to open the current configuration details.

<a id="saving"></a>

## Audio and saved sessions

Desktop uses system audio by default. In Settings or the floating controls, select system audio, microphone, or both. Microphone capture uses the system's default microphone and requests permission when capture starts, if needed. With both selected, each input has its own recognition connection, subtitles and service usage. Changing inputs turns audio recording off; enable it again in Save & export if needed.

<a id="desktop-audio"></a>On macOS and Windows build 20348+, use the application picker to translate a selected app's audio. On Linux, the same picker selects one playback stream, listed as application name · stream name. Start playback and refresh if it is missing; streams from the same app are separate choices.

Under Settings → Save & export, choose whether to save subtitles or record the selected audio inputs. Both switches are off by default. When enabled, content is written incrementally to private local session files; system and microphone audio stay separate. Turning an option off clears its current-session content; saved sessions require explicit deletion.

Find saved sessions by name or filter for sessions with text or audio. Select a session to open its reading view; Back restores the list position. Search the original text and translation, read either language or both, and copy individual passages. The reading view has Export and More; More contains Rename and Delete for saved sessions.

Use Export to choose TXT, Markdown or WAV from the available formats. Text exports include the whole selected session, regardless of search results: choose original text, translation or both, with optional confirmation timestamps. For WAV, choose the audio source when both were recorded. Saved sessions can be exported while live subtitles are running; stop live subtitles before exporting the current session.

Stop live subtitles before playing a recording. Press Play in the reading view to load and play the audio, then pause, check elapsed and total time, or drag the progress slider to seek. Retry if loading or playback fails. A stopped current session can also play audio that is still available; normal Stop usually moves it to the saved session list.

Starting another desktop session keeps the bounded confirmed subtitles already on screen. Clear removes them. This does not enable transcript saving, copy old lines into the new session's saved transcript, or restore unsaved subtitles after quitting the app.

Each session saves up to 10,000 confirmed subtitle pairs or 2 MiB of text, whichever comes first. System audio and microphone audio are recorded separately and share a 1 GiB limit. If text or audio reaches its limit, Mimi stops saving just that content. Live subtitles continue.

With both inputs recording continuously, the limit allows about 3 hours 6 minutes at 24 kHz or 4 hours 39 minutes at 16 kHz. A single input lasts about twice as long. Leave extra disk space for WAV conversion at the end of the session. Temporary files can take up about as much space as the recording itself. Low disk space can cut a recording short or prevent it from being saved.

Subtitle timestamps mark when each line was confirmed. WAV files omit pauses and reconnection gaps, so playback time does not line up directly with subtitle timestamps.

<a id="subtitles"></a>

## Subtitle display

Choose the desktop interface language in Settings → General: Simplified Chinese, Traditional Chinese, English, Japanese, German, Korean, French, Thai, Russian, Spanish, Brazilian Portuguese, Italian, Vietnamese, Indonesian, Turkish, Polish, Dutch, Ukrainian, Arabic, or Malay. The system option follows your system language; changing the interface language keeps current edits and subtitle state. Recognition and translation languages are separate choices.

In Settings, choose one of the five subtitle color swatches (white by default), or use the custom swatch after them to open the desktop color picker. System audio and microphone have separate color settings. The preview and floating subtitles update immediately, including immersive mode. In bilingual mode, the original stays visually softer than the translation.

Show time is available in subtitle settings and the floating controls, and is off by default. When enabled, it shows local confirmation time (HH:mm:ss) beside confirmed subtitles from both system audio and the microphone, including in immersive mode. This marks when the subtitle was confirmed, not when speech began. Retained microphone lines keep a small source icon when switching back to system audio. The floating controls also provide pause/resume.

Choose Translation only, Original + translation, or Original only
in Settings, the overlay control panel, or the tray. Switch instantly with
⌘⇧B on macOS or Ctrl+Shift+B on Windows/Linux X11. On Wayland, bind `mimi --cycle-subtitle-display` in desktop settings. This changes what you see
without restarting translation. Bilingual mode pairs confirmed sentences and
previews the recognized original while a translation is pending.

Lock or unlock the subtitle overlay position with ⌘⇧L on macOS or
Ctrl+Shift+L on Windows/Linux X11. On Wayland, bind `mimi --toggle-lock` in
desktop settings.

When Show subtitles earlier is enabled, the overlay shows drafts that may still
change. Turn it off to wait for confirmed results; uninterrupted speech can take
longer to appear. This display choice does not turn a draft into saved history.

<a id="errors"></a>

## Recognition errors

Recognition errors stay visible in the subtitle window alongside existing
subtitles. Open the floating control panel for the full explanation and recovery
actions. A recognized configuration error offers Models & Services settings;
temporary connection or service errors offer Retry. Correcting or switching the
affected configuration returns the failed session to idle without starting audio.
Start Live Subtitles again when ready.

Settings → Diagnostics shows a snapshot of sound input, translation status, recent measurements and events, with shortcuts to relevant settings. Refresh it or copy the report for GitHub feedback; review it before submitting. Reports exclude credentials and subtitle text. These observations do not establish a cause: event counts are not sentence counts, and measurements are not total subtitle delay.

## More docs

[Contributing](../.github/CONTRIBUTING.md) · [Security & privacy](../.github/SECURITY.md)
