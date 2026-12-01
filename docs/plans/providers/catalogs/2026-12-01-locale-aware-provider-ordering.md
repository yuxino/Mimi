# Locale-aware provider grouping and first-run target language

## Problem

Mimi supports nine UI languages on desktop and Android, but service discovery and fresh-install defaults remained hardcoded around Mainland China:

1. Desktop `SERVICE_PROVIDERS` and Android `ServiceProvider.entries` placed four China mainland cloud providers (Alibaba Cloud, Volcano Engine, Tencent Cloud, Baidu Translate) ahead of global services regardless of interface language.
2. OpenAI-compatible text-translation quick-setup presets listed China mainland providers ahead of OpenRouter, Ollama, and LM Studio in every locale.
3. Fresh installations defaulted `target_language` to Simplified Chinese (`zh`) even when the operating system or app locale was English, Japanese, German, Traditional Chinese, etc. Android's first-run setup also preselected DashScope by default.
4. The English setup guide (`docs/provider-setup.md`) opened with four China mainland services before OpenAI, xAI, Azure OpenAI, and Apple Speech.

## Design

### 1. Locale-aware provider grouping (no IP lookup, no hidden capabilities)

All providers remain available in every UI language. Ordering and grouping follow only the active UI language (`effectiveUiLanguage()` on desktop, `InterfaceLanguage.isSimplifiedChinese()` on Android):

- **Non-Simplified-Chinese locales** (`en`, `zh-TW`, `ja`, `de`, `ko`, `fr`, `th`, `ru`):
  - **Global**: OpenAI Realtime, Google Gemini, xAI Grok, Azure OpenAI
  - **On-device** (desktop only, when Apple Speech is available): Apple Speech
  - **China mainland** (with contextual help noting regional endpoints and account/real-name requirements): Alibaba Cloud, Volcano Engine, Tencent Cloud, Baidu Translate
  - **Custom recognition** (desktop only): Custom OpenAI ASR, Custom DashScope ASR
- **Simplified Chinese (`zh`)**:
  - **China mainland** first, followed by **Global** (Gemini, OpenAI, xAI, Azure), **On-device** (desktop when available), and **Custom recognition** (DashScope, OpenAI).

Group headings and China mainland contextual help live in `shared/provider-copy.json` across all nine locales and sync to desktop and Android via `scripts/providers/sync-provider-copy.py`. Desktop-only groups (`providerGroupLocal`, `providerGroupCustom`) are scoped strictly to `desktop` so Android copy never implies unavailable features.

### 2. Locale-aware OpenAI-compatible preset ordering

`shared/provider-copy.json` orders `compatiblePresets` globally first (`openai`, `gemini`, `openrouter`, `deepseek`, `ollama`, `lmStudio`, then regional China mainland presets). Both desktop (`orderedCompatiblePresets`) and Android (`orderedTextTranslationPresets`) use that order for non-`zh` locales and apply a Simplified Chinese priority order for `zh` without dropping any entry.

### 3. Fresh-install default target language and Android first-run provider

- **Desktop**: `SettingsStore::load_with_secret_and_system_language` resolves the OS preferred language via `platform::language::effective_native_ui_language` only on a true fresh install (`!preferences.json && !service-profiles.json`), mapping it to the corresponding `TargetLanguage`. Existing installations, legacy migrations, and `Preferences::default()` remain unchanged.
- **Android**: `SettingsStore.targetLang` falls back to `InterfaceLanguage.defaultTargetLanguage(context)` when `target_lang` is unset (preserving `"zh_tw"` for Traditional Chinese). When no profile is configured yet, `SettingsStore.provider` and `FirstRunGuide` default to `defaultServiceProvider(isSimplifiedChinese)` (`OPENAI` outside `zh-Hans`, `DASHSCOPE` in `zh-Hans`).

### 4. English provider setup documentation

`docs/provider-setup.md` mirrors the global-first grouping while preserving every existing section anchor (`#openai-realtime`, `#alibaba-cloud`, etc.).
