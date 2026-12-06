# Shared Core Performance, Property Testing & Invariant Verification

Date: 2026-12-03

## Dependency Trade-offs (`dev-dependencies` only)

Added under `[dev-dependencies]` / `devDependencies` (never linked into desktop or Android production binaries):

- `shared/mimi-core/Cargo.toml`: `criterion = { version = "0.5", default-features = false }` for statistically sound micro-benchmarking with before/after regression detection on shared hot paths.
- `shared/mimi-core/Cargo.toml` and `shared/mimi-runtime/Cargo.toml`: `proptest = { version = "1", default-features = false, features = ["std"] }` for stateful randomized property testing with automatic minimal counterexample shrinking.
- `package.json`: `happy-dom` for faster Vitest DOM environment cold starts across 89 compatible frontend test files (2 non-DOM store tests moved to `node`; 11 files relying on specific `jsdom` APIs such as `style` property spying, `onscrollend`, or `textarea.wrap` remain on `jsdom`).

## Release Build & Test Pipeline Trade-offs

- **Release profile (`lto = "thin"`, `codegen-units = 4`)** in `src-tauri/Cargo.toml` and `shared/mimi-android-jni/Cargo.toml` (keeping `opt-level = "s"`, `strip`, and each target's `panic` policy):
  - Measured on Apple Silicon for `aarch64-linux-android` release: cold build `29.72s` → `22.41s` (-24.6%), incremental relink `5.12s` → `3.15s` (-38.5%), `.so` size `5.58 MiB` → `6.27 MiB` (+0.69 MiB).
- **Single-invocation multi-target Android build** in `scripts/shared/build-shared-core.py`: passes all four `--target` flags to one `cargo build` invocation so host proc-macros compile once and Cargo schedules all four ABIs in parallel inside `shared/target` (`61.79s` full cold 4-ABI ThinLTO release build, verified by `verify-shared-core.py` for all four ABIs and 16 KB ELF LOAD alignment).

## Counterexamples Found & Fixed

1. **`SubtitleReducer::register_source_order` frontier violation (CE-1)**:
   - Minimal 3-step trace: `UtteranceText(id="a", Translation, is_final=true)` → `reset_transient()` → `register_source_order("a", 1)`.
   - `reset_transient()` retained the confirmed `snapshot.translation` with `utterance_id = Some("a")` while clearing `realtime_preview` and `latest_known_source_order`. `register_source_order` set `translation_owner_order = Some(1)` without calling `note_live_identity`, violating `frontier_covers(visible_live_owner_order(), latest_known_source_order)`.
   - Fix: call `note_live_identity` whenever the registered `id` owns the visible live translation view.

2. **`SubtitleReducer::apply(SourceUtteranceDraft)` atomic-path frontier violation (CE-2)**:
   - Minimal 4-step trace: `UtteranceText(id="d", Translation, is_final=false)` → `SourceDraft("a")` → `register_source_order("d", 1)` → `SourceUtteranceDraft(id=0, text="")`.
   - Clearing `snapshot.source.text` on the `atomic` path skipped `refresh_realtime_preview()`, exposing `translation_owner_order = Some(1)` while `latest_known_source_order` stayed `None`.
   - Fix: sync `latest_known_source_order` with `visible_live_owner_order()` on the `atomic` branch as well.

3. **`OpenAITranscriptPairCommitter` character-vs-byte safety mismatch (CE-3)**:
   - `exceeded_safety_limit()` checked character counts only, while `validate_state()` also requires `subtitle_text_within_limit()` (`<= 64 KiB` UTF-8 bytes). Large `maximum_pending_characters` with multi-byte UTF-8 could produce state rejected by `validate_state()`.
   - Fix: include UTF-8 byte-limit checks in `exceeded_safety_limit()` and byte-aware trimming in `bound_isolated_translation()`.

## Documented Boundary Counterexamples (Intentional Trade-offs)

- **`LivePairAligner::clear_content` tombstone window**: `discarded_items` is bounded to `MAX_TRACKED_ITEMS` (64). Clearing >64 unique IDs across sources and responses evicts the earliest tombstones by FIFO.
- **`LivePairAligner` direct Rust API size precondition**: `LivePairAligner::observe_at` / `discard_item` rely on callers (e.g. `bridge::exchange`) to enforce `MAX_SUBTITLE_TEXT_BYTES`, preserving existing `validate_state()` rejection tests.

## Measured Performance Improvements

Measured with `cargo bench --bench core_hotpaths` on Apple Silicon (`release` profile):

| Benchmark | Before | After | Change |
|---|---:|---:|---:|
| `validate_state/reducer_full_64_ids` | 3.34 µs | 577 ns | -83.1% (5.8×, 4→0 heap allocs) |
| `openai_committer/timed_stream_600_pairs_no_punct` | 545.5 µs | 119.5 µs | -78.1% (4.6×, O(N²)→O(N)) |
| `openai_committer/gemini_cumulative_200_snapshots` | 100.9 µs | 50.1 µs | -50.4% (2.0×) |
| `validate_state/aligner_full_64_ids` | 3.35 µs | 2.34 µs | -30.5% (1.44×, 4→0 heap allocs) |

Additionally:
- `peak_pcm16_sample` in `shared/mimi-runtime/src/audio/send_pipeline.rs` tracks signed `i16` min/max extrema before a single final `i32` magnitude check for clean auto-vectorization while preserving exact `i16::MIN` handling.
- `shared/mimi-runtime/src/clients/transport/ws_session.rs` consolidates duplicated WebSocket transport primitives (`ping_sink`/`ping_ready_sink`, `send_observed_text`, `close_task_and_sink`, `take_complete_audio_frames`, `take_padded_audio_frame`, `FramedAudioSender`, and `impl_from_ws_transport_error!`) across 9 clients (`openai_realtime`, `azure_openai_realtime`, `xai_realtime`, `gemini_live`, `volcano_engine`, `baidu_translate`, `tencent_cloud`, `live_translate`, and `audio3`), and encodes 200 ms Base64 audio JSON frames directly in a single allocation (`encode_base64_json_frame`, byte-for-byte verified against `serde_json::Value::to_string()`).
- `shared/mimi-runtime/tests/runtime_invariants.rs` adds property tests and boundary proofs for `core::lifecycle::recovery`, `core::lifecycle::mt_budget`, `core::audio::pending_pcm`, `audio::send_pipeline`, and `core::lifecycle::session`.

## Scope Honesty Notes

- End-to-end subtitle latency is dominated by cloud ASR/MT network round-trip and provider segmentation (hundreds of ms to seconds); local CPU optimizations cannot deliver a 100× wall-clock reduction on network-bound sessions.
- Codebase size audit (Git-tracked non-vendor, non-JSON): 165,776 prod lines + 122,997 test lines. The largest structural duplication is `shared/mimi-runtime/src/clients` (21,347 prod lines across ~20 provider clients repeating `connect`/`disconnect`/`ping`/`receive_loop`/`set_network`/`clear_content`). Without dropping platforms, languages, or providers, realistic structural consolidation is ~15–25% of prod LOC, not 50%.
