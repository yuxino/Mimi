# Android model-aware Qwen-MT language catalog

Android already persists a Qwen-MT model per service profile and includes that
model in the runtime session configuration. Language capability queries and
normalization must receive the same profile value so the language picker,
retained preferences, and running session agree.

Keep model-specific catalogs in shared Rust. The Android JNI capability and
normalization requests accept the selected `qwenMtModel`, default missing legacy
values to Lite, and pass the parsed model to `capabilities_for_route_with_model`.
The Android provider catalog forwards the active profile's model through source
and target enumeration, pair validation, settings normalization, and runtime
sample-rate lookup. This changes no provider protocol or model-selection UI.

Verify that Lite omits Flash/Plus-only languages, Flash and Plus expose and
preserve them, missing values retain Lite compatibility, invalid model values
fail closed, and the behavior crosses the real JNI boundary.
