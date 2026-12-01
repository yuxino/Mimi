# International-first provider ordering and first-run target language

## Problem

Mimi supports nine UI languages on desktop and Android, but service discovery and fresh-install defaults remained hardcoded around Mainland China:

1. Desktop `SERVICE_PROVIDERS` and Android `ServiceProvider.entries` placed four China mainland cloud providers (Alibaba Cloud, Volcano Engine, Tencent Cloud, Baidu Translate) ahead of global services.
2. OpenAI-compatible text-translation quick-setup presets listed regional cloud providers ahead of OpenRouter, Ollama, and LM Studio.
3. Fresh installations defaulted `target_language` to Simplified Chinese (`zh`) even when the operating system or app locale was English, Japanese, German, Traditional Chinese, etc. Android's first-run setup also preselected DashScope by default.
4. The English setup guide (`docs/provider-setup.md`) opened with Alibaba Cloud, Volcano Engine, Tencent Cloud, and Baidu Translate before OpenAI, xAI, Azure OpenAI, and Apple Speech.

## Design

### 1. Unified international-first provider grouping across every UI language

All providers remain available in every UI language, presented in one consistent order regardless of interface locale, with clean capability-based section headings rather than geographic labels:

- **Cloud services**: OpenAI Realtime, Google Gemini, xAI Grok, Azure OpenAI
- **On-device** (desktop only, when Apple Speech is available): Apple Speech
- **More cloud services** (with compact contextual help noting China mainland regional endpoints and account/real-name requirements): Alibaba Cloud, Volcano Engine, Tencent Cloud, Baidu Translate
- **Custom recognition** (desktop only): Custom OpenAI ASR, Custom DashScope ASR

Group headings and the contextual help live in `shared/provider-copy.json` across all nine locales and sync to desktop and Android via `scripts/providers/sync-provider-copy.py`. Desktop-only groups (`providerGroupLocal`, `providerGroupCustom`) stay strictly scoped to `desktop` so Android copy never implies unavailable features.

### 2. Unified international-first OpenAI-compatible preset ordering

`shared/provider-copy.json` orders `compatiblePresets` consistently across all locales: `openai`, `gemini`, `openrouter`, `deepseek`, `ollama`, `lmStudio`, followed by `qwen`, `kimi`, `siliconflow`, `volcanoArk`, `tencentTokenHub`, `baiduQianfan`, `indexTranslate`.

### 3. Fresh-install default target language and Android first-run provider

- **Desktop**: `SettingsStore::load_with_secret_and_system_language` resolves the OS preferred language via `platform::language::effective_native_ui_language` only on a true fresh install (`!preferences.json && !service-profiles.json`), mapping it to the corresponding `TargetLanguage`. Existing installations, legacy migrations, and `Preferences::default()` remain unchanged.
- **Android**: `SettingsStore.targetLang` falls back to `InterfaceLanguage.defaultTargetLanguage(context)` when `target_lang` is unset (preserving `"zh_tw"` for Traditional Chinese). When no profile is configured yet, `SettingsStore.provider` and `FirstRunGuide` default to `DEFAULT_SERVICE_PROVIDER` (`OPENAI`).

### 4. English provider setup documentation

`docs/provider-setup.md` mirrors the same international-first order while preserving every existing section anchor (`#openai-realtime`, `#alibaba-cloud`, etc.).
