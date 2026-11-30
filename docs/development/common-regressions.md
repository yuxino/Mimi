# Common regressions and local-test rules

Read this before launching, packaging, installing, or debugging macOS system
prompts. The visible app name and version are not enough to establish identity.

## macOS app identities

| Use | Canonical app | Bundle identifier | Signing identity |
| --- | --- | --- | --- |
| Pre-push development and UI checks | `/Applications/mimi-dev.app` | `app.yuxino.mimi.dev` | Dev-specific local pin, otherwise `mimi Local Development` |
| Local release-shaped bundle | `src-tauri/target/local-package/bundle/macos/mimi.app` | `app.yuxino.mimi` | Formal-specific local pin, otherwise `mimi Local Development` |
| New release pipeline | `/Applications/mimi.app` | `app.yuxino.mimi` | Certificate pinned in `scripts/macos/macos-release-identity.txt` |
| Historical releases through v1.4.1 | `/Applications/mimi.app` | `app.yuxino.mimi` | Ad-hoc (build-specific) |

The current release pipeline uses the same fixed self-signed certificate as
local packaging by default. Older ad-hoc installations have a different
designated requirement: the first fixed-signed update is an intentional
migration and can require one new recording grant. Compare requirements,
not version labels. Keychain continuity is a separate concern below.

Rules:

- Use `./scripts/dev-app.sh` for normal local testing. Do not run `tauri dev`, a
  bare `target/*/mimi` executable, or a copy at a disposable path. Add `--watch`
  for daily React/CSS iteration (`--watch --ui-only` for credential-free fixtures).
  It keeps the signed native app and serves hot updates from this checkout on
  `127.0.0.1:1420`, without reading `.env` or writing `dist`. An occupied port
  fails before installation; stop that preview before switching worktrees.
  Ctrl-C stops its own Vite server. Rust/Swift, permissions and Tauri config
  changes require rerunning the launcher; frontend reload cannot replace them.
  Without `--watch`, the launcher uses `npm run build:dev` (embedded
  frontend with source maps, without minification or a repeated type/icon check).
  Both use the incremental `local-dev` Cargo profile. During edits, use
  `./scripts/check.sh --quick frontend [src/files...]`, `--quick desktop [filter]`
  or `--quick shared`; show the preview first. `./scripts/check.sh` still runs
  all checks and the production frontend build for cross-layer, build/signing,
  dependency changes and release preparation; CI retains platform coverage.
  The first `local-dev` build creates a separate cache; later builds reuse it.
  `CARGO_TARGET_DIR` selects both the binary and temporary bundle location.
  A fresh cache builds the existing SpeexDSP echo-cancellation dependency and
  needs CMake on `PATH`, or an explicit `CMAKE=/absolute/path/to/cmake`.
- The signed watch launcher must explicitly load `config/vite.config.ts`.
  Vite's default root-file discovery misses the relocated configuration, so
  React setup and development flags are absent and the native preview is blank.
  The watch-server regression checks the real transformed entry and flags.
- Serialize `check.sh`, `dev-app.sh`, `prepare-macos-release.sh` and other
  frontend builds in one checkout. They write the same `dist` directory even
  when Cargo target directories differ. Concurrent writes can remove a CSS or
  JavaScript asset while Tauri embeds it; finish the first build before retrying
  the second, without clearing shared caches. Finish the native UI inspection,
  quit its app and stop `dev-app.sh --watch` before the complete `check.sh`:
  its real watch-server regression also binds port 1420 and correctly fails if
  that preview is still running. Do not change the configured port or clear
  caches to bypass this collision.
- Focused Rust checks use the same local registry as `check.sh`: set
  `CARGO_HOME="${CARGO_HOME:-$PWD/.cargo-home}"` before `cargo test` or Clippy.
  A bare Cargo invocation can switch registry source paths and rebuild otherwise
  reusable dependencies. Keep the existing cache rather than clearing it.
- `./scripts/package-app.sh` creates a local QA package without updater
  artifacts, using the `local-package` profile with ThinLTO and parallel code
  generation. Public builds retain the size-focused `release` profile. Set
  `CARGO_TARGET_DIR` to choose the QA output root.
  `./scripts/macos/prepare-macos-release.sh` creates public artifacts on
  the signing Mac with the pinned certificate. CI adds the existing updater
  signature after verifying the app. The
  code-signing private key stays in that Mac's Keychain; CI verifies the
  prepared draft assets. See [release signing](macos-release-signing.md).
- When preparing a release while the maintainer is using the Mac, run
  `CI=true TAURI_BUNDLER_DMG_IGNORE_CI=false ./scripts/macos/prepare-macos-release.sh`.
  Tauri's DMG bundler then skips its Finder layout AppleScript. This changes
  cosmetic DMG layout only; preserve signing and all package verification.
  Do not launch or replace the running formal app as part of this background work.
- Before replacing a formal app, run
  `./scripts/macos/verify-macos-install-identity.sh NEW_APP /Applications/mimi.app`.
  A mismatch fails closed. `MIMI_ALLOW_IDENTITY_CHANGE=1` is reserved for a
  deliberate, one-time certificate migration whose extra prompts are expected.
- If a restricted executor reports `CSSMERR_TP_NOT_TRUSTED`, repeat the exact
  read-only identity check with permitted access to macOS security services
  before diagnosing a certificate failure. During v1.5.15 preparation, the
  restricted check failed twice while the same check outside that boundary
  passed without changing the app or certificate. This comparison establishes
  an execution-boundary difference, not its underlying system cause. Preserve
  the pinned identity and trust settings; an unrestricted failure still blocks
  replacement. Do not bypass verification or change trust to suppress the error.
- After an explicitly approved local signing migration, keep the public
  certificate fingerprint in `local-codesign-identity.txt` under that app's own
  config directory: `app.yuxino.mimi` for formal packaging and
  `app.yuxino.mimi.dev` for development. `dev-app.sh` selects the development
  scope; it must never inherit a formal app's pin. The optional
  `MIMI_LOCAL_CODESIGN_IDENTITY_FILE` and `MIMI_DEV_CODESIGN_IDENTITY_FILE`
  overrides also apply only to their respective scope. `MIMI_CODESIGN_IDENTITY`
  explicitly overrides either scope. An absent pin uses the unique stable
  self-signed identity; an invalid, unavailable or ambiguous pin fails closed.
  Complete designated-requirement checks still reject an unintended replacement.
  Never use `MIMI_ALLOW_IDENTITY_CHANGE=1` just to make a routine build pass.
  These files contain no private key or API credential and do not change the
  public-release certificate policy.
- Never use ad-hoc signing for local QA or new public releases. Missing or
  changed identities fail closed. Never use `tccutil reset`, delete Keychain
  entries outside the verified migration, or rotate a certificate as a routine fix.
- Branch and pull-request CI compiles macOS with `--no-bundle`; tag CI verifies
  the prepared macOS assets and publishes only after both platforms pass.
- Keep only one live mimi copy while testing. Confirm its executable path, not
  just the process name, before diagnosing shortcuts, windows, or permissions.
- With CUA, do not query the app after clicking Quit: an app-state query can
  relaunch it in ordinary mode. Quit without a follow-up app observation, then
  verify that the exact executable's process exited with a read-only process
  check; a successful AX click alone does not prove shutdown. Use the explicit
  launcher mode before querying the next test instance.
- When investigating Settings appearing unexpectedly, stop native UI automation
  and relaunches before asking the user to reproduce it. The initial settings
  window is explicitly visible in Tauri configuration, and macOS `Reopen` opens
  Settings while the Dock icon is enabled. A development install/relaunch can
  therefore produce the reported symptom without an overlay click. Record that
  interference separately; do not claim a click-routing defect or a successful
  repair from that observation. Keep browser-only work in an isolated page while
  the user tries the installed app.
- After browser interaction, a CUA click can move the pointer over a WebKit
  control without activating the settings window or invoking its action.
  If navigation remains unchanged, use Mimi's native menu → Settings to
  activate the window, then observe and retry the intended control. A window
  Raise alone did not restore input in the macOS 27 continuous-audio test.
- All worktrees install to the same development path. A later launch from
  another worktree can replace the package, including with an older UI-only
  build, even when the application name, version and signing identity match.
  Coordinate canonical installs during acceptance; the install lock does not
  reserve the app for the rest of a testing session. If controls disappear,
  inspect the running window's mode, package modification time and build log,
  then relaunch the intended worktree. Do not reset preferences or permissions
  to repair a package mismatch.

## Rosetta compatibility warnings on an Apple silicon Mac

The macOS warning about an app not opening in macOS 28 concerns Intel code
that depends on Rosetta. It does not establish the architecture of the currently
installed app. Inspect the exact running executable, the installed bundle and
any helpers before changing the package or its minimum system version.
See [Apple's Rosetta guidance](https://support.apple.com/102527).

Launching an Intel release artifact for QA can leave historical Mimi entries in
LaunchServices even after the test bundle is removed and the native ARM app is
restored. Check the exact identifier, paths, existence and recorded slices.
Use the tool at
`/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister`.
Unregister only confirmed absent Mimi test paths with `lsregister -u PATH`, then
refresh `/Applications/mimi.app` with `lsregister -f /Applications/mimi.app`.
Do not rebuild the global database or delete notification history, preferences,
credentials, signing identities or capture grants. Cleaning registration does
not prove macOS has forgotten past Rosetta use or that a warning cannot recur.

Mimi's updater migrates a confirmed Rosetta process to `darwin-aarch64`, including
an equal-version native replacement, and rejects older versions. Native ARM,
real Intel and unsuccessful detection retain Tauri's normal update policy.
This selection changes neither the updater signature requirement nor installation
and restart consent. An already-shipped Intel build needs a release containing
this policy or a manual installation of the existing Apple silicon DMG first.

## Apple Speech build and resource boundaries

Apple silicon macOS builds require Xcode 26 or later for the Swift Speech adapter.
The app deployment target remains macOS 13, with macOS 26 and actual
`SpeechTranscriber.isAvailable` checks before every supported entry point. Intel,
Windows and Linux use an unavailable implementation and hide the add-provider choice.
Do not remove availability checks or silently ship an Apple silicon build with the
adapter omitted because its SDK is old.

When worktrees share a Cargo target directory, switching back from a branch without
the Swift adapter can leave a stale build-script output. If linking reports missing
Apple bridge symbols, inspect the current build output for the Swift link/search
directives and rerun this branch's build script (for example, touch `src-tauri/build.rs`).
Preserve reusable caches and signing identity; do not clear global caches or reset TCC.

Language support and installed resources are queried from the running app. A successful
standalone probe does not establish the app's asset state: prepare through the explicit
settings action under Mimi's actual identity, then query again. Querying capabilities or
starting recognition must not trigger hidden downloads. The adapter accepts already
captured PCM; it must not request microphone access for a system-only session.

## Apple Translation readiness and language identity

Translation resources are separate from SpeechTranscriber resources. A global
installed-language result does not establish that the current translation session
is ready. Before reporting missing resources, the installed-only bridge can make
one preparation attempt on the same session and recheck readiness. It must verify
`canRequestDownloads == false` first, keep cancellation active across each await,
and preserve service errors instead of relabeling them as missing assets. Only
the explicit settings preparation action opens Apple's confirmation UI. Leaving
that UI before preparing must keep the pair unready and allow retry. Do not infer
that application updates revoke authorization from a report that this button
restores translation; verify a signed same-identity restart/update separately.

Keep a failed capability scan distinct from a successful unavailable inventory.
Failure clears stale readiness but must allow a later settings read to retry.
Concurrent bootstrap reads share the same scan, including its failure; explicit
refreshes remain ordered. A partial Speech preparation cannot certify a complete
scan, and repeated equivalent failures must not advance its resource revision.
When a settings read recovers capabilities, publish that returned snapshot to
already-open windows so their language choices recover too.

Treat language aliases and scripts at the owning adapter boundary. A Simplified
Chinese selection must not fall back to a Traditional Chinese recognition locale
and then report the source as Simplified Chinese. Explicit regional variants need
an exact runtime match; a base language does not certify every regional variant.
Keep provider mixed-language modes out of same-language passthrough checks, including
floating subtitle projection, or the translation can disappear despite a valid
server response.

## ScreenCaptureKit native property types

Use the Apple SDK and Objective-C runtime method signatures when checking native
configuration accessors. In `screen-capture-kit` 0.7.1, `sampleRate` is bound as
`f64`, although the native property is `NSInteger`. Use Mimi's integer setter
adapter; a wrapper call completing without an exception does not prove that the
native configuration received 16000 or 24000. The configuration-object regression
checks both rates without starting capture or touching TCC.

For a video with no subtitles, first check the actual sent-audio WAV and capture
format diagnostics. A playing, decoded, unmuted browser video is not proof of
nonzero system output. Entirely zero sent PCM cannot be scored as missed speech.
Keep failed cases, compare a bounded authorized capture target, and distinguish
configuration, source output, capture input, decode and provider evidence. Do not
reset recording grants or expand an application filter from that observation
alone.

Browser tab/Space mute is separate from the media element's `muted` and `volume`
properties. Ego's [changelog](https://www.egolite.ai/changelog) documents muted
agent-created task tabs. Check the output boundary separately; extracting
nonzero audio from an element does not prove the browser played it to the OS.
If using a verified local clip as a playback control, record that source change
and do not claim a causal before/after fix from it.

Core Audio's native callback queue needs a PCM-duration bound as well as a
packet-count bound. Four observed 1024-frame callbacks at 48 kHz provided only
about 85 ms of scheduling tolerance and repeatedly triggered capture recovery.
Keep reservations through processing and release them when packets are dropped,
including queue closure and cancellation. Diagnose native callback byte/slot
exhaustion separately from the portable provider-send queue; enlarging one does
not establish that the other is healthy.

## Know which prompt appeared

An Apple-language-pack error can be a settings snapshot failure, including on
Windows where Apple Speech is unavailable. Check the sanitized catalog-load
label before diagnosing a platform component. An unreleased provider enum
(for example `localProgram`) makes the stable profile catalog fail closed;
extra optional fields alone do not establish that cause. Keep experimental
schemas in a separate development app directory. For cross-version package QA,
remember that the Windows portable marker changes update behavior, not the
production config directory. Preserve and verify the original non-secret files
before temporary isolation, remove only the test profile through the app,
then restore the original bytes
after quitting. Never delete the original catalog or reset credentials to make
an unrelated UI error disappear.

Before cloud-package QA, exercise backup, restore and cleanup on the same
PowerShell runtime with synthetic credentials before transferring real ones.
On PowerShell 5.1, assign `ConvertFrom-Json` results first, then enumerate the
array explicitly; verify file hashes and the exact file/directory set separately.
For the observed `0x0400` (`DiscretionaryAclAutoInherited`) difference, [verify Microsoft's semantics](https://learn.microsoft.com/en-us/windows/win32/secauthz/automatic-propagation-of-inheritable-aces)
and compare the remaining security descriptor bytes; never skip ACL verification
or generalize this exception to other flags, ACEs, ownership or protection.
On restore failure, retain the backup and diagnose locally; do not rerun paid API tests.

Production and ordinary development credentials use private local files on all
desktop platforms. Legacy OS items are read only during automatic upgrade import,
then deleted after durable write and read-back verification. Completed imports
must never fall back to the OS store, even if the local file later goes missing.
See [local credential storage](../plans/desktop/settings/credentials/2026-10-04-local-credential-storage.md).
Development uses its own editable local profiles and credential file, never
`.env` presets or automatic production-data sharing. Signing-private-key and capture authorization
are independent of provider credential storage. Never weaken native ACLs.

These prompts have different causes and fixes:

- **Screen & System Audio Recording:** TCC compares the bundle identifier and
  designated requirement. A changed certificate requires one new grant. A
  stable identity at a canonical path must not require repeated grants.
- **Legacy API-key Keychain access:** only the one-time importer reads an old
  saved provider key. Verify a durable local copy before deleting its original
  OS item. Checkpoint pending cleanup independently, so interrupted deletion
  resumes without rereading the old secret. Routine startup, snapshots,
  switching and credential edits use only the local file. On Windows, reading
  an old Enterprise credential must not rewrite it as Local. Native migration
  tests must verify the local file copy, retirement of the old item, and no
  recreated native item after restarting or saving an edited key.
- **Code-signing private-key access:** `/usr/bin/codesign` is using the private
  key for `mimi Local Development` while packaging the app and DMG. This is not
  API-key access. Grant persistent access only when the dialog names that exact
  private key and tool; do not automate a login-keychain password or widen the
  whole keychain ACL in build scripts.
- **Gatekeeper / Open Anyway:** the fixed self-signed GitHub package is not Apple-notarized. This is separate from capture and Keychain authorization.

The historical OS-credential implementation needs the following distinction.
The local development certificate is self-signed and has no Apple Team ID. It
provides a stable requirement for local and newly prepared release TCC
identities; historical ad-hoc signatures were build-specific. The file-based Keychain also applies a partition
check that can fall back to the build's CDHash. Therefore:

- avoid secret reads in all macOS settings snapshots, not only unselected
  profiles: the earlier inactive-only fix still prompted when users switched
  keys. Test repeated selection of every saved profile and zero secret reads;
  actual credential use must still validate and authorize required slots;
- do not promise that a rebuilt self-signed local binary will never ask for
  Keychain access again;
- do not solve this by deleting/recreating a credential, using an allow-all
  ACL, scripting the login password, or assigning a made-up Team ID. Those
  approaches either lose data or weaken code identity;
- password-free Keychain continuity across binary updates requires an
  Apple-issued signing identity with a stable Team ID. Moving to Developer ID
  is an explicit distribution migration, not a local debugging workaround.

When a system prompt repeats, compare the old and new requirements first:

```bash
codesign --display --requirements - /Applications/mimi.app 2>&1
codesign --display --requirements - /path/to/new/mimi.app 2>&1
```

Do not inspect or reset the TCC database as a first response. System logs may
be used only for content-free labels, timestamps, bundle identifiers, and code
requirements; never log recognized text, translated text, credentials, or
audio.

### Recording is enabled in Settings but capture is still denied

After an intentional switch between an old ad-hoc build and a fixed-signed
build, an enabled entry in System Settings alone does not prove that the
current binary can capture. Establish the exact executable path, verify its
signature, and compare it with the intended package before changing grants.

If a normal restart and the current app's permission grant still produce
`System audio capture permission was denied.`, use one bounded recovery in
**System Settings → Privacy & Security → Screen & System Audio Recording**:

1. Quit the current Mimi normally and confirm no other Mimi copy is running.
2. Select the existing **mimi** recording entry and verify the selection before
   using Remove. Do not remove `mimi-dev` or another application's entry.
3. Use Add to select the verified `/Applications/mimi.app`. Check the complete
   path and version in the file picker; similarly named backups are not the
   installed app. Let the user complete any system authentication themselves.
4. Confirm that the newly added Mimi entry is enabled, launch that same app,
   and test actual system-audio subtitles with non-sensitive test speech.
   Verify pause/resume/stop and restore any temporary UI settings.

This is a single-app recovery through the normal settings UI, not a reason to
run `tccutil reset`, edit the TCC database, re-sign the public app, or repeat
permission changes indefinitely. Stop and preserve the exact failure if this
one recovery does not work. Keep Keychain authorization separate: do not
delete or recreate credentials while repairing recording access.

This sequence restored capture for the public v1.3.9 package after an earlier
locally signed installation; toggling the existing grant and adding the app
without removing that old entry had not restored capture. An enabled switch
or a Listening label is insufficient evidence: check the actual session and
translated output. Record only timing/counts/status, never speech or subtitles.

## Apple Speech resources can exist while the module check fails

On the signed `7885ede9` development app, a Japanese resource preparation found
an existing system ASR asset, then the framework's anonymous XPC endpoint failed
with Cocoa 4099 during the post-install status checks. Do not turn this into a
network diagnosis or collapse `unsupported` and `supported` into "not downloaded".
Record the native status and failed stage without error descriptions, content or
paths. A same-identity development rebuild with diagnostic changes only was
reopened and its Japanese recognition setup check succeeded in 540 ms; this is
recovery evidence, not proof of a permanent OS fix or full audio recognition.
Keep unconfirmed resources out of all ready-language lists, invalidate earlier
recognition results when resource work starts, and offer a read-only refresh.
Do not reset TCC, change signing or delete system assets without evidence.

## Windows process-loopback activation

- A `VT_BLOB` activation `PROPVARIANT` borrows the completion handler's parameter
  storage. Do not run `PropVariantClear` on it: that would `CoTaskMemFree` a
  non-owning pointer and corrupt the heap. The handler must retain the payload
  through asynchronous completion, including cancellation. Keep the outer
  `PROPVARIANT` behind the lifetime-bound `BorrowedActivationVariant`; wrapping
  only its inner union in `ManuallyDrop` does not suppress the owning destructor.
  The Windows regression tests construct and destroy this borrowed variant on
  both success and early failure. Preserve these native tests, not just source
  text checks. Any queued audio interface must be released before the worker's
  COM apartment guard, and a late failed send releases it on the MTA callback.
- The activation callback and the explicitly initialized capture worker share
  the process MTA. Transfer the owned audio interface within that apartment,
  not through `AgileReference`: `IAudioClient` is a local interface, and an
  unnecessary marshal can fail with `0x80040155`. Missing proxy registration is
  not evidence of damaged Windows components. See Microsoft's
  [process-loopback sample](https://github.com/microsoft/Windows-classic-samples/blob/main/Samples/ApplicationLoopback/cpp/LoopbackCapture.cpp)
  and [MTA sharing contract](https://learn.microsoft.com/en-us/windows/win32/com/multithreaded-apartments).
- Verify real output-device playback, selected-process capture and system mix
  separately. Check visible recognized/translated subtitles, stop/restart and
  process exit; a successful activation alone is not full-pipeline evidence.
- `AppHangXProcB1` naming Explorer establishes an external wait, not its stack
  or cause. Use bounded responsiveness probes and a hang dump when available;
  do not infer a complete hang fix from a healthy short run or a screenshot.

## Overlay and UI checks

For shared layout, notification choices and the cross-page review checklist,
read [UI consistency and feedback](ui-guidelines.md). A fix to one reported
page must include a review of other instances of the same pattern.

- Subtitle confirmation time follows its own display preference for every audio
  input. Do not gate it on microphone selection or source-icon visibility. Test
  system, microphone and both inputs explicitly in normal and immersive views;
  the Timeline default input can otherwise hide a system-only regression. Keep
  the Rust/TypeScript minimum-height contract in sync. The single-row toolbar
  keeps the historical resize allowance; service details live in the language
  panel, while recovery and Back to live still need room above captions.
- The multilingual label repair in `dc2143f` did not cover the Windows-only
  output selector. Issue #132 put the selector and idle sentence in one inline
  wrapper: its intrinsic width squeezed Chinese labels into one-character
  lines and misaligned the picker even in a maximized window. Keep status out
  of the control column, bound long device names, and test platform-only controls
  with explicit fixtures on all three interface languages. An idle instruction
  belongs in help; missing-device and live-capture states stay visible below.
- The first #132 preview still let adjacent 36 px pickers touch: the shared
  section body had no gap. Preserve explicit spacing between sibling rows and
  assert the rendered gap in the same geometry regression. Inspect the actual
  screenshot before delivery; correct label width does not prove visual quality.
- Windows CJK glyph fallback cannot be inferred from a macOS screenshot or a
  successful CSS `font-family` assertion. Keep Chinese sans families ahead of
  Japanese fallbacks outside Japanese UI, include `Microsoft YaHei` as well as
  `Microsoft YaHei UI`, and verify the actual installed font on the affected
  Windows image before claiming its serif-font report resolved.
- The #132 screenshot review also missed a lone shield below the configuration
  list. It was storage help, but its detached position gave no clue what it
  described. Attach it to the configuration count, and inspect diagnostics,
  profile headings, credential toolbars, proxy rows and confirmation previews
  for the same pattern. Help needs a visible context, not its own empty row.
- The same review missed the saved-key eye below the translation field. Its
  action text existed only for screen readers, so DOM text tests passed while
  the visible action was ambiguous. Make the text visible in all three languages,
  share the field's label line, and check actual caption dimensions plus preview
  states. Do not populate a replacement draft with a revealed saved credential.

- Moving a control between windows also requires updating its Tauri command
  permissions. Settings audio switches once invoked a command authorized only
  for the floating panel, so browser tests passed while native clicks failed.
  The same gap recurred when pause/resume was added to the floating panel.
  Check the actual calling windows, add a regression for the command registration
  and that window's permission scope, then rebuild and restart the signed app
  before exercising success and failure. Frontend reloads cannot update its
  compiled Tauri permissions; do not widen unrelated start/stop permissions.
  UI tests with mocked IPC do not prove native capability access; error Retry
  must be exercised in the signed app and shown to reach backend `session_start`.
- Searchable popups must scroll their result list directly. `scrollIntoView`
  can scroll a clipped ancestor in WebKit and hide rows below the search field;
  pointer hover must not move the list. Check a long list and keyboard search.
  DOM focus does not prove a macOS floating NSPanel is key: explicit clicks must
  give the actual WKWebView first-responder status and make the control panel
  key, never main or proactively activating. Wry contentView is a wrapper:
  `canBecomeKey` and `makeKeyWindow` alone do not prove keyboard delivery.
  Use `with_webview` on the main thread, only for an explicit expanded panel.
  Automation may activate the app before typing and hide the real failure.
  Verify a human click from another app into search, then repeat after restart
  and after removing any temporary diagnostics. `isKeyWindow` alone only
  describes application-local key status, not system keyboard delivery.
  Collapsing it must release key status. Before release, type English and Chinese
  searches in the signed native panel and confirm media playback continues.
- Language menus in settings, the subtitle controls and the tray use the full
  `sourceLanguagesForSettings` route catalog and the shared `LanguageSelect`.
  Keep the same choices, order and localized names; use search/scrolling for a
  long list instead of introducing a second list of preferred languages.
  Verify both translated and Original routes and a stale capability snapshot.
  Explicit source selection retains the target subject to provider normalization;
  Chinese must not silently switch translation off or rewrite an Original target.
- First settings navigation uses the selected target's credential requirements,
  just like Start and profile selection. An Original route with configured speech
  must not be redirected to setup because its unused text route is incomplete.
  Cover both an initial ready snapshot and loading-to-ready, while preserving
  explicit page/deep-link intent.
- Pause/Resume admission belongs to the native session, not a WebView's busy
  control. Claim a toggle before reading its direction and retain ownership
  through completion. Resume shares Start's connection admission, while Pause
  and Stop can still supersede connecting work. Verify concurrent windows cannot
  reverse an in-flight toggle or retire its generation without a replacement.
- AppKit window mutations, including window level and collection behavior,
  must run on the macOS main thread.
- Full-screen visibility requires the overlay's all-spaces and full-screen
  auxiliary behavior as well as the intended window level. Test above a real
  full-screen app, not only a maximized window.
- Immersive mode owns its complete state: locked overlay position, hidden
  recognition pill, background treatment, and hidden scrollbar. Toggling it
  must restore the prior normal-mode interaction state.
- Error presentation may temporarily expand and unlock the subtitle window, but
  must leave a visible drag handle usable. Keep dragging separate from collapse;
  explicit movement changes position without saving the temporary error height.
  Use the same effective lock state in native hit testing and React top actions.
  Replay a real mouse drag and inspect top controls in an error reached from
  normal, collapsed, locked and immersive states, then verify recovery and saved
  geometry. Text visibility or clicking only the error-body settings button is
  insufficient acceptance. Cover the capsule panel too: controls overridden by
  the error must not accept a change that only takes effect after recovery.
- Streaming drafts are replaceable previews; finals are durable. During
  cross-language translation, delayed or absent translations must not reveal
  source recognition as fallback. Keep translated history and the activity
  status visible; source previews belong only to Original/same-language mode.
  Changing preview kind or removing a preview must immediately invalidate the
  text stabilizer's old display value.
- Preview deduplication must retain meaningful number and word punctuation:
  decimals, signs, percentages and word-internal connectors cannot be collapsed
  into unchanged text. Keep terminal punctuation/spacing churn suppressed and
  existing correction pacing intact. Use a real loopback request correction
  alongside shared Rust/JNI fixtures; a hash assertion alone does not establish
  that the corrected preview reaches the subtitle event stream.
- An identified empty ASR completion withdraws that source's preview and stop
  fallback. Keep the withdrawal identified through the shared reducer: the
  latest recognition draft and the displayed pair may have different owners.
  Reliable withdrawal must consume its earlier matching queued draft before
  another withdrawal arrives; other source owners and durable finals survive.
- Keep accessibility state in `aria-*`, but drive changing selected/checked
  visuals through explicit React class names. macOS WKWebView has previously
  left attribute-selector styling stale after the underlying state changed;
  verify the selected class visibly moves in the signed development app.
- Category navigation needs a stronger boundary. Do not depend on a dynamic
  `[hidden]` selector or leave inactive panels mounted: WKWebView has shown
  stale pixels from both the previous panel and the previous selected item.
  Mount only the active panel and remount the compact category navigation when
  the category changes. Verify that the highlighted category and visible
  heading agree after the initial settings snapshot arrives.
- Transient settings feedback must also listen to native Tauri window blur and
  close events. WKWebView may retain DOM focus when the macOS window loses
  focus; DOM blur/visibility alone is insufficient. Verify app switching and
  closing/reopening the settings window in the signed bundle.
- Use `./scripts/dev-app.sh --ui-only` for visual states that do not require a
  provider. UI-only mode must never read Keychain items, open provider sockets,
  or start system-audio capture.
- For native export-dialog checks, explicitly launch with
  `MIMI_UI_TEST_EXPORT=1 ./scripts/dev-app.sh --watch --ui-only`.
  Enable subtitle saving in the in-memory fixture, start and stop a synthetic
  session, then export its bounded sample. This opt-in retains only the test
  archive after Stop; it does not enable saved-history writes or capture.
  The launcher resets it to zero on ordinary UI-test and live launches.

## Validate the test audio before blaming capture

In one macOS sandboxed integration run, `say -o` returned success but created
an AIFF with zero audio frames. `afplay` also failed inside the sandbox with
`AudioQueueStart failed (-66680)`. Check `afinfo` for nonzero frames and the
expected duration before playback, then verify playback completes. If the
environment blocks audio services, use an approved local execution path and
validate the regenerated file again. An empty fixture or a failed player does
not establish a Mimi capture or recognition defect. Keep the sample
non-sensitive; do not change permissions or reset TCC to repair the fixture.

Prepare synthetic PCM files before starting native capture tests. CPU-heavy
sample generation and file writes on a current-thread Tokio runtime prevent its
bounded audio sender from draining; a fixture can exhaust the same queue it is
trying to test. Reuse prepared files while preserving playback timing, queue
limits and frequency assertions. Tone waits must also observe capture failures
so a typed failure is not hidden behind a generic timeout.

See [the integration learning loop](integration-learning-loop.md) for comparable
samples and [the run ledger](integration-runs.md) for this check's exact scope.

## Desktop recovery teardown ownership

An empty generation tag or client slot does not prove that capture stop or
disconnect finished. Reserve teardown synchronously before exposing recovery or
releasing admission, and give the work an owner that survives cancellation of
its waiter. Test both cancellation before the first cleanup poll and after a
client has been removed from its slot. An admitted replacement Start must retain
its intent across teardown and recheck the lifecycle epoch before activation.
Preserve normal Stop's drain/finish path. A caller already holding a teardown
guard must wait for concrete owners rather than its own global counter.

## Native exit and acceptance evidence

- macOS's predefined Quit invokes AppKit termination directly; in the locked
  Tao runtime it can bypass `ExitRequested`. Keep application-menu/Cmd-Q and
  ordinary Dock Quit on the shared stop/finalize path, not an asynchronous
  cleanup task launched after `RunEvent::Exit`.
- The public termination delegate wrapper retains and forwards to Tao's
  original receiver. Keep Dock visibility on Mimi's direct AppKit activation
  policy; Tao's runtime `set_dock_visibility` reads a private ivar from the
  current delegate and is incompatible with the wrapper. See
  [the termination design](../plans/desktop/platform/2026-10-02-native-quit-finalization.md).
- The dev bundle is named `mimi-dev.app`, while its executable may be named
  `mimi`. Read `codesign -d -r-` and match the actual bundle executable path
  when verifying processes; a `mimi-dev` binary-name filter can falsely report
  that no instance exists.
- Treat native Quit as the final UI action. Do not append an application or
  accessibility-state query to it: a query can relaunch the bundle before the
  exit check. Confirm the executable is absent through the process list first;
  only the canonical launcher should start the next preview.
- A queued UI-state broadcast can be lost when normal exit completes before
  its 60ms coalescing delay. Verify stop completion through content-free
  lifecycle evidence and process exit, not an old UI-test state marker alone.
- A frontend settings deadline cannot cancel a native Keychain authorization
  wait. Keep real-provider acceptance pending until OS authorization finishes;
  never use credential-free UI fixtures as proof that provider audio works.
  In versions before the local-file migration, the initial settings snapshot
  checked credential status for the whole profile catalog. Selecting the private
  dev preset did not isolate ordinary profiles' Keychain reads. A sampled
  `FileSecretStore -> Keyring -> SecKeychainFindGenericPassword` wait identified
  that historical boundary; current snapshots must stay on the local-file path.
  Record an unfinished upgrade import separately, quit normally, and keep UI-only
  or offline replay results distinct from live provider acceptance. Repeated
  frontend Retry cannot cancel an unfinished native authorization read.

## Local network regression fixtures

When many localhost HTTP/WebSocket fixtures fail through the system proxy while
an explicit Direct fixture passes, compare the same test with a command-scoped
`NO_PROXY=127.0.0.1,localhost,::1`. The macOS system matcher can omit the OS proxy
exclusion list, so an existing loopback exclusion alone does not prove direct
routing. This A/B check reproduced a setup `TransportFailure` and restored the
same fixture immediately. Keep the bypass limited to that local test command;
do not change system proxy settings or apply it to real-provider acceptance.

## Before handing off

Keep the internal `mimi UI test settings` window title stable when changing
product capitalization. Windows smoke tests use case-sensitive matching; a
frontend-ready marker alone does not prove native window activation checks pass.
Run packaged smoke checks before a release, since ordinary main CI may only
compile and test the Windows adapters without launching the application.

Python source guards and their mutation fixtures must read and write repository
text with explicit UTF-8. Windows Python can default to cp1252: the shared-runtime
guard once failed on non-ASCII Kotlin before checking the architecture. Keep the
legacy-locale regressions in `scripts/shared/check-shared-runtime-test.py` and
`scripts/providers/sync-provider-copy-test.py` (including generation and check-only mode); setting UTF-8
only in CI would leave direct Gradle/native build entry points broken.
Format repository paths in guard diagnostics with `Path.as_posix()` as well;
native Windows separators must not invalidate a correctly rejected mutation.
Reviewed text inventories hash and compare the canonical LF representation:
Windows CRLF checkout alone must not invalidate the JNI license inventory, while
actual lockfile or notice edits must still fail the packaging gate.

Use checks proportional to the changed area while iterating; use the complete
`./scripts/check.sh` for cross-layer, build/signing, dependency changes or release
preparation. For signing changes, additionally build with
`./scripts/package-app.sh`, verify the bundle, and compare its designated
requirement with any app that would be replaced. Before a commit, inspect the
diff for credentials, recordings, subtitle content, personal paths, build
artifacts, and signing material.

## Configuration input and development-mode acceptance

- Desktop autosave names need an owner that survives editor navigation, keyed
  by profile and field/translation route. A late failed save must retain its
  draft and inline retry; confirmed deletion cancels queued writes. Check
  StrictMode cleanup and interrupted IME composition: leaving an editor before
  composition ends must not persist its preedit text.
- Android editor view-state saving remains disabled for credentials. Preserve
  unsaved fields across configuration recreation in an Activity-owned plain
  ViewModel, without Bundle/SavedStateHandle, views or network calls. Bind the
  draft to profile/provider identity, preserve each translation route's key
  removal intent, retain fresh storage/session guards and release on finish.
  Process death reloads persisted configuration; it cannot restore RAM secrets.
- Android speech drafts pass raw fields through the shared credential resolver
  before either checks or saves. Never prefill blank secrets from saved values:
  that bypasses Azure resource, Tencent AppID/SecretID and Baidu AppID ownership.
  Compare legacy Azure addresses through the same shared canonical validator;
  equivalent spelling retains the key, while a new owner needs explicit secrets.
- Session-state refresh and asynchronous completion must preserve both editor
  availability and a pending connection check. Re-enabling an editor alone must
  not re-enable its pending check; cancellation/disposal must not enable a
  blocked editor. Check a slow local request during native state refresh.
- For credential-free Android instrumentation, compare catalog files directly
  when proving cancellation did not write. `SettingsStore.profiles()` can trigger
  legacy credential migration or retirement; it is not a read-only precondition.
  A fixture that saves synthetic profiles must restore the complete original
  catalog, credential revisions and preferences with `ProfileSettingsSnapshot`.
  Saving empty field values does not restore an originally empty catalog and
  can leave a new profile or translator draft behind.
- Android guide fixtures must reuse the guide initialized by
  `MainActivity.onCreate`. Constructing another `FirstRunGuide` after the
  Activity is resumed attempts late Activity Result registration and fails
  before the intended help interaction. Keep registration checks intact.
- Android language fixtures must drive the real picker on a live AppCompat
  Activity and follow its recreated host. Setting framework locales before the
  first Activity and sleeping does not prove its resources match the sample.
  Bound the wait for the requested language, theme and focus, keep the original
  assertions, and restore the prior locale before closing fixture-owned hosts.
  Apply test themes locally to those hosts so process defaults remain intact.

- Before replacing the canonical development app, identify the source revision
  and any unpublished provider support in the running build. A stable signature
  does not make an older provider catalog parser compatible. A main-based build
  without the local Apple Speech trial rejected that trial's saved catalog and
  showed unavailable fallback profiles. The catalog stayed protected by the
  write-blocked path; recover with the compatible source instead of recreating
  configurations. Preserve the existing signed bundle until ordinary startup
  verifies the expected configurations, and use an isolated combined preview
  when testing an unrelated change alongside an unpublished provider trial.
- A long placeholder cannot be selected or edited. Load saved nonsecret fields
  into their real input value and use concise empty-field hints. Check the full
  value and actual editing, not just absence of page overflow. Persistent text
  configuration uses the shared wrapping expansion; secrets keep their explicit
  reveal boundary.
- macOS WebKit mouse activation may blur an input with no related target before
  an inline button gets focus. Replacing that input with a textarea can therefore
  trigger proxy auto-save/validation during expansion. Preserve focus through
  the shared expansion action and verify a dirty draft by real mouse activation;
  a DOM test that focuses the button first does not reproduce this path.
- Set UI-test and automatic-start flags explicitly on every canonical dev launch.
  A normal launch was observed with a residual UI-test flag despite omitting
  `--ui-only`; its relaunch source was not proven. Verify the exact running bundle
  and runtime/window mode, not only the script's success message. After UI-only
  QA, restore the ordinary idle development app before handing it to the user.

## Gemini rotation and continuous transcripts

Stage rotation audio by a finite PCM-byte bound. A native callback can be 20 ms;
a fixed count of callbacks does not establish a two-second buffer. Do not hold
the audio sender behind the old transcript drain. Exercise the real
AudioSendPipeline with byte order, padding, Stop, Clear, cancellation and the
staging cap. Replacement readiness and first subsequent transcript are separate
measurements; a successful socket switch does not prove complete translation.

Once the replacement has completed setup, the old transcript drain deadline
must end the drain and continue the handoff. Continuous old-tail output is not
a transport failure. Test that deadline with an old tail longer than the drain
budget, retain its final text and PCM order, and observe a replacement caption
before Stop so draft coalescing cannot hide a successful handoff.

Keep Gemini fragment/cumulative assembly in shared Rust and assert drafts through
actual JNI as well as Rust fixtures. Preserve raw spaces and subwords, and do
not deduplicate by matching tails. Sentence breaks belong only to live display,
never to transcript buffers or committed history. Keep preview clocks separate
from local quiet checkpoints.

Keep every display-only punctuation scan bounded by the input length. A linear
closing-quote scan is insufficient if each period still passes the accumulated
output to an abbreviation regex. Match only the needed input suffix, including
the preceding word-boundary character, and verify output equivalence for Unicode
and inserted line breaks. Use operation-count regressions rather than timing
thresholds to catch repeated whole-prefix scans.

Gemini's continuous model can omit `turnComplete` even after `audioStreamEnd`.
Keep its Stop budget longer than the shared two-second paired-text quiet
checkpoint, within the outer provider watchdog. Test a paired late tail without
that terminal event, plus interruption, cancellation and unmatched timeout.
Do not force drafts into history at the deadline. Native acceptance must observe
the final snapshot notification: polling can miss a final and Stop acknowledgement
delivered on the same UI tick.

## Android current-caption visibility

Growing confirmed history can push the current draft below a short landscape
viewport even when that draft has not changed. Compute history changes before
rendering, and follow the current pair when the reader is already at it. Preserve
a reader's older-history scroll position. Exercise the actual JNI/native overlay
in landscape and narrow large-font layouts, including a new draft after a final,
immersive toggles and reopening; shared reducer tests alone cannot detect this.

A compact TextView maxLines limit clips the latest lines by default even while
the shared continuous draft keeps updating. Follow its tail after native layout,
including same-size text relayout, and reset scrolling for short text. Preserve
full text for accessibility and expanded reading. Assert the last line is inside
the native viewport after growing drafts, font changes and immersive transitions;
update counts or an early screenshot cannot prove the latest subtitle is visible.

For provider comparisons, two sessions sharing a credential also share its
remote quota. A 429 and backoff must not be labeled an ASR disconnect or native
capture failure. Preserve the retry/final/render event chain, then run sequential
sessions to avoid concurrent quota pressure. Counts and adapter timestamps do not
establish semantic accuracy or cross-platform end-to-end latency.

## Android emulator interruption and recovery

An emulator hang/crash or offline ADB connection interrupts native acceptance,
including its preference cleanup. Do not count an absent instrumentation result
as a pass or label the host process failure as a Mimi crash. Record the host
crash separately. Restart the same AVD without wiping data, uninstalling the app
or loading an old snapshot. Before rerunning, stop the idle Dev process, restore
the fixture's private on-device preference backup and verify its bytes; retain
that backup until every fixture has finished. Verify the installed APK and actual
renderer again. After a hang, finish heavy builds before native acceptance and
rerun the same case serially. A successful recovery does not establish the
original cause or physical-device performance.

For a disposable secondary-user fixture, keep the existing Owner data separate.
`am switch-user` returns before the switch finishes: do not immediately chain
user removal after it. Wait with a bounded poll until `am get-current-user`
reports the original user, then run `am stop-user -w` for only the task user.
Check every command result and confirm that `pm list users` no longer contains
that exact task ID before stopping the read-only emulator. A failed first
removal is unfinished cleanup, not permission to wipe the AVD or remove Owner.

Use fail-fast shell handling (`set -e` or an explicit return-code guard) around
multi-command cleanup. A failed Python/subprocess check must stop later shell
commands; a successful emulator shutdown must not mask that earlier failure.
If an already-verified read-only instance is deliberately closed after a failed
user removal, record that removal as failed. Confirm disposal of its temporary
write layer with a fresh read-only boot of the same AVD: the original user must
be active and the task user absent. Then close that verification instance.
Never use this fallback to clear a writable AVD or claim the earlier removal
succeeded.

## Android service dispatch and document export

Capture requests originate from a visible Activity and carry a bounded start
token. Use the shared native dispatch helper so rejected requests can stop
without an outstanding `startForegroundService` promise; accepted requests must
immediately enter the foreground-service types required by their audio sources.
Exercise rejection followed by a successful start and Stop during pending
delivery. Never bypass visibility, permission or token checks to fix a timeout.
Register every production control Activity with the existing own-UI lifecycle
owner set so the subtitle overlay stays hidden while those controls are visible.

An `ACTION_CREATE_DOCUMENT` result does not prove that Mimi created the returned
document: the [Intent API contract](https://developer.android.com/reference/android/content/Intent#ACTION_CREATE_DOCUMENT)
also permits an existing document. On export failure, clean only the exact
app-private temporary file, never delete the selected destination. A provider
write failure can leave partial output; report failure without claiming atomic
replacement. Test formatter failure before opening the destination, write failure,
and private temporary-file cleanup. Native dialog fixtures must activate the
ListView item or clickable control, not call `performClick` on its text child.
