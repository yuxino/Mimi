# AGENTS.md

Mimi is a Tauri v2 desktop app (Rust + React/TS) and Android app sharing `shared/mimi-core` and `shared/mimi-runtime` (via `shared/mimi-android-jni`).

## Non-automatable constraints

- Keep system audio and microphone capture, queues, sessions, and subtitle state strictly independent; never mix sources, silently fall back, or request microphone permission for system-only sessions.
- Keep desktop history/audio recording off by default, never hold full transcripts or PCM in memory, and keep diagnostics strictly content-free (never log recognized/translated text).
- Keep cross-platform subtitle/provider/scheduling logic in `shared/mimi-core` or `shared/mimi-runtime`; do not reword upstream translation prompts. Run `python3 -B scripts/providers/sync-provider-copy.py` after editing `shared/provider-copy.json`.
- On macOS, test with `./scripts/dev-app.sh` (`/Applications/mimi-dev.app`), never overwrite `/Applications/mimi.app` with a mismatched signing identity, and never use ad-hoc signing or `tccutil reset`.

## Verification

Run `./scripts/check.sh` (or `--quick frontend|desktop|shared` during iteration).
