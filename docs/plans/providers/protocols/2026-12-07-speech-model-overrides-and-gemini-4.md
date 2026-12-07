# 语音模型覆盖与 Gemini 4 Live 同传升级

## 背景与目标

跟进 [issue #471](https://github.com/yuxino/Mimi/issues/471) 并横向复核全量内置云端语音供应商后，确认两类问题：

1. **Google Gemini Live 同传默认模型腐化**：Google 于 2026-12-02 正式发布 GA 版 `gemini-4-live-translate` 替代 `gemini-3.5-live-translate-preview`；官方 `live-translate.md` 与 `deprecations.md` 已将 `gemini-4-live-translate` 列为默认推荐模型，且 `BidiGenerateContent` v1beta 线协议与全部 78 项 BCP-47 语言代码完全一致。
2. **硬编码语音模型 ID 导致上游上新即腐化**：桌面端与 Android 端的内置云端语音路由原先将模型 ID 写死在共享协议常量中。上游发布同协议新模型（或用户需要在新版出现回归时临时回退旧版本）时，必须等待 Mimi 发版才能切换。

本方案分两步落地：

- 将 `GoogleGeminiLive` 同传默认模型升级为 `gemini-4-live-translate`；其余暂无实测质量依据或已知存在质量回归的候选模型（如阿里 ASR 3.1、腾讯标准版 `hunyuan-translation`）保持保守默认值。
- 在共享运行时 `shared/mimi-runtime` 引入统一的跨平台、非敏感 `SpeechModelOverrides` 配置，并同步透传到桌面端与 Android 端，使所有接受模型 ID 参数的内置云端语音协议均可在不修改协议与不等待发版的前提下试用同协议新模型或回退旧模型。

## 模型覆盖设计

### 统一数据结构与校验

- 在 `shared/mimi-runtime` 中为 `ServiceProfile` 和 `LiveTranslationConfiguration` 增加两项非敏感覆盖字段：
  - `speech_model_overrides`（JSON 序列化键 `speechModelOverrides`，全空时省略，保持向后兼容）：
    - `translation: Option<String>`：同传 / 实时语音翻译主模型覆盖。
    - `recognition: Option<String>`：实时语音识别（ASR + MT）模型覆盖。
    - `source_transcription: Option<String>`（JSON `sourceTranscription`）：同传会话内部的源音频转写子模型覆盖（OpenAI `gpt-realtime-whisper`、xAI `grok-transcribe`）。
  - `qwen_mt_model_override: Option<String>`（JSON `qwenMtModelOverride`，空时省略）：阿里云内置 `Qwen-MT` 专用翻译路线的自定义模型 ID 覆盖；留空时使用所选 `qwen_mt_model` 档位（`Lite` / `Flash` / `Plus`）对应的内置模型，流式/整段行为与语言目录继续由所选档位控制。
- 校验规则统一收口在 `shared/mimi-runtime/src/core/services/provider.rs`（桌面与 Android UI 仅作即时前置校验，真实边界始终由共享 Rust 强制）：
  - 去除首尾空白后为空视为未覆盖（使用内置默认模型）。
  - 非空时必须满足 `^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$`（最长 128 字节）。
  - 该字符集仅包含 RFC 3986 非保留字符，从而天然保证：
    - Gemini `models/{model}` JSON 字段无法被注入路径前缀（明确拒绝 `models/...`）或控制字符；
    - OpenAI / Alibaba / xAI WebSocket 查询参数 `?model={model}` 无法注入额外 query 参数；
    - 腾讯云实时语音翻译未转义 HMAC-SHA1 规范串中的 `trans_model={model}` 签名安全。
- 不支持对应槽位的供应商或槽位在 `ServiceProfile::validated()`、`LiveTranslationConfiguration::validated()` 以及 Android JNI `endpoints()` 中统一 fail-closed 拒绝，避免配置被静默忽略。

### 供应商与槽位矩阵

| 供应商 | `translation` 默认模型 | `recognition` 默认模型 | `sourceTranscription` / `qwenMt` 默认模型 | 线协议传参位置 |
| --- | --- | --- | --- | --- |
| Google Gemini Live | `gemini-4-live-translate` | `gemini-3.5-transcribe-live` | 不支持 | `setup.model = "models/{model}"`（含 GoAway 轮换连接） |
| OpenAI Realtime | `gpt-realtime-translate` | `gpt-live-transcribe` | `sourceTranscription`: `gpt-realtime-whisper` | `?model={model}` + 同传 `session.update` `audio.input.transcription.model` / ASR `transcription_model` |
| Alibaba Cloud（通义百炼） | `qwen3.8-livetranslate-flash-realtime` | `qwen-audio-3.0-asr-flash-streaming` | `qwenMtModelOverride`: `qwen-mt-{lite\|flash\|plus}` | LiveTranslate `?model={model}` / Audio3 `run-task.header.model` / Qwen-MT HTTP `model` |
| DeepLX（复用阿里 ASR） | 不支持 | `qwen-audio-3.0-asr-flash-streaming` | 不支持 | Audio3 `run-task.header.model` |
| xAI Grok | `grok-voice-latest` | `grok-voice-transcribe-2.0` | `sourceTranscription`: `grok-transcribe` | Grok Voice `?model={model}` + `session.update` `audio.input.transcription.model` / xAI STT `?model={model}` |
| Tencent Cloud（腾讯云） | `hunyuan-translation-lite` | 不支持 | 不支持 | 规范签名参数 `trans_model={model}` |
| Azure OpenAI / Custom ASR | 已各自通过部署名 / 自定义模型字段配置 | 已各自配置 | 不重复引入 | 沿用既有自定义字段 |
| Volcano Engine / Baidu / Apple / DeepL | 无模型 ID 线参数或系统内置 | 无 | 无 | fail-closed 拒绝覆盖 |

- 同传、ASR + MT 与同传源转写共享独立的 `translation` / `recognition` / `sourceTranscription` 三个槽位：用户在模式间切换时，各槽位覆盖值互不覆盖、各自保留。
- OpenAI 同传与 xAI Grok Voice 均允许独立覆盖主同传模型与源音频转写子模型（默认分别为 `gpt-realtime-whisper` 与 `grok-transcribe`）；仅当用户显式覆盖源转写子模型时，该覆盖值才会附加进入 `model_names()`。
- 阿里云内置 Qwen-MT 的 `qwen_mt_model_override` 同步流入正式会话（`HighQualityTranslationClient` → `QwenMTClient`）、连接检查（`probe_qwen`）以及 `model_names()`。
- 腾讯云 `LiveTranslationConfiguration::model_names()` 同步上报实际生效的 `trans_model`（默认 `hunyuan-translation-lite` 或用户覆盖值），与其它云端供应商保持一致。

## 平台集成与兼容性

- **共享运行时与 JNI**：
  - 所有协议构造、客户端连接（含 Gemini GoAway 计划轮换）、连接探针和 `model_names()` 统一读取 `configuration.effective_translation_model()` / `effective_recognition_model()`。
  - `shared/mimi-android-jni` 的 `endpoints()` 在返回端点头像前调用 `configuration.validated()`，保证 Android 保存前校验与桌面端执行完全一致的共享规则。
- **桌面端（`src-tauri` + React）**：
  - `speech_model_overrides` 存储在非敏感的 `ServiceProfile` 配置中（不进入本地私有凭据文件），并通过 `profile_update` IPC 更新；变更被纳入 `changes_active_speech_route` 守卫（会话运行中拒绝热改生效路由）。
  - 在 `ServiceProfileEditor` 中按当前模式渲染紧凑的单字段覆盖控件 `SpeechModelOverrideSettings`（带共享 18 语言文案、帮助图标 tooltip、默认模型占位符、即时校验、保存 / 取消 / 恢复默认以及 `useSettingsToast` 一次性提示）。
- **Android 端（Kotlin）**：
  - 在 `ServiceConfiguration` 新增独立的 `speechModelOverrides: SpeechModelOverrides` 字段并持久化至 profile catalog 非敏感 JSON 的 `speech.speechModelOverrides`。
  - 严格保留旧 `ServiceConfiguration.model` 兼容字段不被复用或改写，确保老配置文件（如历史上残留的 `qwen3.5-livetranslate-flash-realtime`）不会意外串流到新覆盖逻辑。
  - `ServiceSettingsActivity` 按当前模式展示对应的原生 Material 输入框与 `HelpUi` 帮助弹窗，在模式切换时保留双槽草稿，在连接检测与保存前同时校验当前与非当前槽位并透传至共享 JNI。

## 边界与已知限制

- 覆盖仅替换线协议中的模型 ID，语言目录、帧长与会话状态机仍沿用该内置协议的既定契约；若上游新模型更改了协议事件结构或语言列表，仍需在共享运行时做协议适配。
- 本次 `gemini-4-live-translate` 升级已完成官方文档核对（协议与 78 项语言逐项比对）以及共享契约/本地环回 WebSocket 回归测试，但未执行真实付费 API 账号或真机线上音质/延迟对比测试；如需在特定账户回退旧模型，可直接将 `translation` 覆盖设为 `gemini-3.5-live-translate-preview`。
