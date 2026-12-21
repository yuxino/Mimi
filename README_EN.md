<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Live translated subtitles for videos, streams and online classes.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Latest release"></a>
    <a href="https://github.com/yuxino/mimi/stargazers"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Total downloads"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="CI status on main"></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT license"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Download Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Website</a> · <a href="docs/usage.md">User guide</a> · <a href="docs/provider-setup.md#choose">Service setup</a></p>
  <p>
    <a href="README_EN.md"><strong>English</strong></a> · <a href="docs/readme/zh-CN.md">简体中文</a> · <a href="docs/readme/zh-TW.md">繁體中文</a> · <a href="docs/readme/ja.md">日本語</a> · <a href="docs/readme/th.md">ภาษาไทย</a> · <a href="docs/readme/ko.md">한국어</a> · <a href="docs/readme/fr.md">Français</a> · <a href="docs/readme/de.md">Deutsch</a> · <a href="docs/readme/ru.md">Русский</a> · <a href="docs/readme/es.md">Español</a> · <a href="docs/readme/pt-BR.md">Português (Brasil)</a> · <a href="docs/readme/it.md">Italiano</a> · <a href="docs/readme/vi.md">Tiếng Việt</a> · <a href="docs/readme/id.md">Bahasa Indonesia</a> · <a href="docs/readme/tr.md">Türkçe</a> · <a href="docs/readme/pl.md">Polski</a> · <a href="docs/readme/nl.md">Nederlands</a> · <a href="docs/readme/uk.md">Українська</a>
  </p>
</div>

<!-- mimi-preview:start -->
![Mimi — Japanese dialogue with English subtitles](docs/assets/readme-preview-en.webp)
<!-- mimi-preview:end -->

## Download

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="docs/assets/platforms/macos.svg" height="38" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="docs/assets/platforms/windows.svg" height="38" alt="Windows x64 (EXE / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="docs/assets/platforms/linux.svg" height="38" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="android/README.md#start"><img src="docs/assets/platforms/android.svg" height="38" alt="Android 10+ (APK)"></a>
</p>

[Service setup](docs/provider-setup.md#choose) · [User guide](docs/usage.md) · [Contributing](.github/CONTRIBUTING.md) · [Security](.github/SECURITY.md)

## Features

- **Live bilingual subtitles**: switch bilingual, translation-only, or original-only anytime, with always-on-top & click-through
- **Per-app audio capture**: single app on macOS / Win 11, single stream on Linux, microphone, or both at once
- **Free, open-source & BYOK**: no app subscription; Apple silicon Macs (macOS 26+) also run locally without API keys
- **Private by default**: nothing is saved unless you opt in on desktop to search or export TXT / Markdown / WAV

## Providers

Two simple ways to run Mimi—pick whichever fits you best:

- **Direct Live Translate**: `Audio → Original + Translation` in one service, easiest setup
- **Recognize + Translate**: `Audio → Speech Recognition → Text Translation`, mix any speech & text models or show original-only

**Speech Services** (click any badge for setup; most support both direct live translation and speech recognition)

<p>
  <a href="docs/provider-setup.md#openai-realtime"><img src="docs/assets/providers/openai.svg" height="36" alt="OpenAI"></a>
  <a href="docs/provider-setup.md#google-gemini"><img src="docs/assets/providers/gemini.svg" height="36" alt="Google Gemini"></a>
  <a href="docs/provider-setup.md#xai-grok"><img src="docs/assets/providers/xai.svg" height="36" alt="xAI Grok"></a>
  <a href="docs/provider-setup.md#openrouter"><img src="docs/assets/providers/openrouter.svg" height="36" alt="OpenRouter"></a>
  <a href="docs/provider-setup.md#azure-openai"><img src="docs/assets/providers/azure.svg" height="36" alt="Azure OpenAI"></a>
  <a href="docs/provider-setup.md#alibaba-cloud"><img src="docs/assets/providers/alibaba-cloud.svg" height="36" alt="Alibaba Cloud"></a>
  <a href="docs/provider-setup.md#volcano-engine"><img src="docs/assets/providers/volcano-engine.svg" height="36" alt="Volcano Engine"></a>
  <a href="docs/provider-setup.md#tencent-cloud"><img src="docs/assets/providers/tencent-cloud.svg" height="36" alt="Tencent Cloud"></a>
  <a href="docs/provider-setup.md#baidu-translate"><img src="docs/assets/providers/baidu-translate.svg" height="36" alt="Baidu Translate"></a>
  <a href="docs/provider-setup.md#apple-speech"><img src="docs/assets/providers/apple-speech.svg" height="36" alt="Apple Speech"></a>
</p>

Also supports [custom speech recognition](docs/provider-setup.md#custom-recognition) (OpenAI-compatible HTTP with Groq / SiliconFlow / local Faster-Whisper presets, plus Realtime / DashScope WS) and [custom endpoints](docs/provider-setup.md#custom-endpoint).

**Text Translation** (mix freely with Recognize + Translate)

<p>
  <a href="docs/provider-setup.md#deepl"><img src="docs/assets/providers/deepl.svg" height="36" alt="DeepL"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/deepseek.svg" height="36" alt="DeepSeek"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/qwen.svg" height="36" alt="Qwen"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/kimi.svg" height="36" alt="Kimi"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/siliconflow.svg" height="36" alt="SiliconFlow"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/index-translate.svg" height="36" alt="Index-Translate"></a>
  <a href="docs/provider-setup.md#apple-translation"><img src="docs/assets/providers/apple-translate.svg" height="36" alt="Apple Translate"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/ollama.svg" height="36" alt="Ollama"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/lm-studio.svg" height="36" alt="LM Studio"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/tokenhub.svg" height="36" alt="TokenHub"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/qianfan.svg" height="36" alt="Qianfan"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="docs/assets/providers/volcano-ark.svg" height="36" alt="Volcano Ark"></a>
</p>

Also supports OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](docs/provider-setup.md#deeplx), [ChatMock](docs/provider-setup.md#chatmock), and any [OpenAI-compatible API](docs/provider-setup.md#openai-compatible).

## Star History

If Mimi saves you another subtitle subscription, consider giving it a **Star** ⭐!

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="LICENSE">MIT</a> © 2026 yuxino</p>
