# macOS releases with a fixed identity

New macOS releases use the certificate pinned in
   `scripts/macos/macos-release-identity.txt`. The existing private key stays in the
maintainer Mac's Keychain. Do not export it to GitHub or replace it to unblock a
build. The updater signing key is separate and must continue matching the
public key in `src-tauri/tauri.conf.json`.

## Prepare

1. Update all version files, including Android `versionName` and its increasing
   `versionCode`, and `docs/releases/vVERSION.md` on `main`. Release
   notes must contain `## English` followed by `## 中文`, covering the same
   changes and limits. Lead with anything people must do to avoid losing data.
   Use a few short bullets about what changed for them. Keep build details,
   test results and benchmarks in the internal review. Check how the notes
   read in the desktop updater in both languages.
   For the first fixed-signed release, explain the possible
   one-time recording grant, unsigned-by-Apple/not-notarized status, and separate
   Keychain prompt limitation. Do not claim that installed updates were tested
   unless they were.
2. Run `./scripts/check.sh` and complete native QA in
   `/Applications/mimi-dev.app`. Commit reviewed source, then push `main` through
   the normal authorized publication flow. Do not push the version tag yet.
3. On the Apple silicon signing Mac, install the Rust `x86_64-apple-darwin`
   target, then run `./scripts/macos/prepare-macos-release.sh` from the clean
   committed checkout. It produces and verifies:

   - `src-tauri/target/release/bundle/dmg/mimi_VERSION_aarch64.dmg`
   - `src-tauri/target/release/bundle/macos/mimi.app.tar.gz`
   - `src-tauri/target/x86_64-apple-darwin/release/bundle/dmg/mimi_VERSION_x64.dmg`
   - `src-tauri/target/x86_64-apple-darwin/release/bundle/macos/mimi_x64.app.tar.gz`

   The app contains the signed `MimiSourceRevision` for that exact commit.
   The default build excludes development debugger commands, private evidence storage and audio observation. Release verification also rejects debugger command/storage markers in the executable. Both archives contain `mimi.app`; separate filenames keep architecture
   updates distinct. CI applies the existing updater signature only after
   verifying the expected architecture, pinned
   app identity, signed source/version and matching DMG. The updater private
   key/password remain in the existing Actions secrets; no local secret export
   or key rotation is needed. A QA build lacks the signed source marker.

The preparation script honors `CARGO_TARGET_DIR` for both build outputs and
verification paths, so managed worktrees can reuse an existing compilation cache.
When this is set, use that target directory for the four upload paths below.

## Stage for acceptance

Use the exact version, commit, and verified files printed by the preparation
step. These commands upload a draft, then trigger packaging CI. The final
`stage-release` job verifies and uploads every platform asset but keeps the
release private. A tag build never publishes the release or changes Latest:

```bash
version="$(node -p 'require("./package.json").version')"
revision="$(git rev-parse HEAD)"
tag="v$version"
gh release create "$tag" --draft --target "$revision" \
  --title "mimi $tag" --notes-file "docs/releases/$tag.md" \
  "src-tauri/target/release/bundle/dmg/mimi_${version}_aarch64.dmg" \
  src-tauri/target/release/bundle/macos/mimi.app.tar.gz \
  "src-tauri/target/x86_64-apple-darwin/release/bundle/dmg/mimi_${version}_x64.dmg" \
  src-tauri/target/x86_64-apple-darwin/release/bundle/macos/mimi_x64.app.tar.gz
gh release view "$tag" --json databaseId,tagName,targetCommitish,isDraft,assets
# Confirm all four uploads completed before triggering tag CI.
git tag "$tag" "$revision"
git push origin "$tag"
```

For an existing draft, inspect its target and assets first and upload only the
reviewed replacements with `gh release upload ... --clobber`; never overwrite
an already published release. If a tag already exists, verify it resolves to
the exact source revision, finish staging, then rerun its failed workflow.
Never move a published tag.

A new draft's HTML URL may use an `untagged-*` suffix even when its requested
`tagName` and `targetCommitish` are correct. The REST tag endpoint can also return
404 while the draft is unpublished. Inspect it with `gh release view "$tag"`
or the release database ID (`gh api "repos/yuxino/Mimi/releases/$release_id"`);
do not create a second draft or change the release tag based on that URL alone.

After restaging an unpublished draft against another source commit, recheck the
actual REST `tag_name` field by database ID and resolve the version with
`gh release view`. In the v1.7.0 restage, `target_commitish` and all uploaded
assets were correct, but `tag_name` had changed to the temporary `untagged-*`
name; the CI lookup by version failed before downloading any asset. The observed
requests did not establish which restaging operation changed that field.
If this exact mismatch occurs, first verify the Git tag still points to the
reviewed source, then restore `tag_name` on the same draft database ID while
keeping `draft: true`, the source target, notes and asset digests unchanged.
Read back both lookup paths before retrying the affected jobs. This repair does
not authorize moving a published tag or replacing a published release.

The tag-only macOS job needs `contents: write` because GitHub hides unpublished
drafts from read-only tokens. Ordinary CI remains read-only; the final staging
job still requires a draft and never publishes it.

GitHub macOS CI verifies each architecture in a separate matrix job. It safely
extracts the app, checks
its complete pinned identity and signed source/version, and compares its CDHash
with the app inside the DMG. It then creates and verifies the updater signature
with the existing key. On the disposable runner, only the embedded public
certificate matching the pinned fingerprint is trusted for code signing; that
trust cleanup is attempted after verification with a 15-second timeout. If
macOS authorization services do not respond, the disposable VM is discarded
when the job ends. No private code-signing key is imported,
and user machines are not asked to change certificate trust. Windows still
builds in CI. The final staging job runs only after macOS, Windows, Linux and
the signed Android APK pass. The APK shares this release and its checksum list;
do not create an `android-v*` release.

The signing-only matrix uses the official `macos-15` ARM64 runner pool. It does
not launch Mimi or compile Swift. Keep Rust, MSRV and ordinary Mac bundle checks
on their existing runner: moving the Rust job to macOS 15 would skip the
macOS 26-only translation readiness tests even if its Swift step succeeded.
Changing a workflow still changes the source revision; rebuild the signed Mac
assets for the final tag rather than relaxing `MimiSourceRevision` verification.

When inspecting PR attachments or CI artifacts, forward only the fields needed
for the check: stable comment URL and Markdown body, or artifact ID, name, size
and digest. Do not print whole `body_html` or `file_uri` objects, signed image
URLs, or temporary download URLs. Pass a required download lease directly to
the transfer, keep any temporary lease file private (0600), and remove it on
success or failure. Verification records retain stable IDs and hashes.

## Publish after acceptance

For the Android upgrade check, launch the current public APK in an isolated
emulator and choose an interface language in Mimi before installing the draft
over it. Confirm the chosen language before replacement and again after a cold
launch. Setting it through the test shell before the old app's first launch
has also yielded an empty selection on a same-version reinstall.

Wait for explicit maintainer approval after testing the draft assets. Before
publication, verify the tag still matches the signed source, all tag CI jobs
passed, the draft contains exactly the expected 18 assets (including the Android
mapping archive), remote asset digests match `SHA256SUMS.txt`, and `latest.json`
passes the manifest verifier. Recheck
that this version is newer than the current Latest. Then, and only then, publish:

```bash
gh release edit "$tag" --draft=false --latest
```

Read back the public assets, digests and tag-specific `latest.json`, and verify
`releases/latest/download/latest.json` matches that same manifest. Also check the
exact updater endpoint in `tauri.conf.json`, including any repository-name
redirect, using an anonymous request. Resolve the canonical repository with
`gh repo view --json nameWithOwner` rather than an older note when verifying
release/asset URLs. GitHub's native asset count can include source archives and
release attestation beyond the 18 uploaded assets; use the API asset list for
the strict package contract. Confirm the
native Contributors credit on the public release. A draft build does not
establish a working public update. Before approval, use authenticated draft
asset downloads for acceptance; anonymous users and the updater cannot see them.
Wait for the download command to exit successfully before computing checksums:
all expected filenames can exist while their bytes are still being written.
An early mismatch is not an accepted package result; finish the transfer and
rerun the same checksum comparison before investigating or replacing assets.

## Installation and migration

Keep the formal app at `/Applications/mimi.app`. Compare old and new identities
with `verify-macos-install-identity.sh` before any replacement. An old ad-hoc app
will fail that check: migration must be deliberate and may require a new grant.
If recording stays denied despite an enabled permission, inspect bundle ID and
designated requirement rather than resetting global TCC grants.

Fixed self-signing removes build-specific identity changes. It does not provide
Apple notarization or a stable Apple-issued Team ID for Keychain partitions.
Do not delete saved API keys, local signing certificates, or global grants.
