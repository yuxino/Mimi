# Alibaba text translation model selection

Add a model picker to the desktop Alibaba text-translation stage when its route
follows the built-in service. Offer Qwen-MT Lite, Flash and Plus, with Lite as
the backward-compatible default. Persist the choice as non-secret profile
metadata in ordinary production and independent development profiles.
Independent text destinations keep their existing model configuration.

Require subtitles to be stopped before saving a model change. Save quietly,
report failure through the shared settings toast, and invalidate the text check
after success. Live sessions and explicit text connection checks must resolve
the same saved model. Include the model in the request-budget scope so switching
models cannot reuse accounting for a different destination.

Keep Audio 3.0 recognition, preview pacing, final ordering and the existing Lite
language range unchanged for comparable model trials. Flash and Plus's wider
language catalogs are not exposed by this change. Lite and Flash stream results;
Plus uses non-streaming translation for both previews and finals, including
connection checks. Do not route Qwen-MT through the generic chat prompt.

Verify legacy defaults, per-profile persistence, independent development-profile persistence,
provider validation, session/probe model propagation, stream selection, stopped
and active UI states, failed saves and signed native visibility. Live translation
quality remains a user trial; opening the app is not provider acceptance.

The original model-selection change was desktop-only. Android later added the
same per-profile model choice, so capability queries and language normalization
must use the saved model too; otherwise Flash and Plus users see Lite's smaller
catalog. Keep the language catalog in shared Rust rather than duplicating it in
Kotlin. The follow-up is recorded in
[Android model-aware language catalogs](2026-11-30-android-model-language-catalog.md).

For the requested model comparison, show concise parenthetical model positioning
and return style in all seven UI languages. Positioning follows Alibaba's model
selection guide; a quality-oriented label does not assert that Plus wins every
sample. Keep timings out of the permanent option text because they depend on
network, length and the particular run.

Add an explicitly invoked, ignored, macOS `development-debugger` feature comparison
beside existing private live checks. Reuse the production Qwen client and its
unchanged model-specific hints/terms. Accept at most six English/Japanese synthetic
inputs, two rounds and three models (36 serial requests), rotate model order and
reuse connections per model/source. Record first lexical callback, completion,
nonempty callback count and sanitized status; write source/results only to opted-in
private 0700/0600 files outside Git. This is text-only model evidence, with no
capture, subtitle recording or claim about end-to-end latency.
