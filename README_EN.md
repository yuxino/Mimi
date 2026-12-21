<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Live translated subtitles for videos, streams and online classes.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Latest release"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Total downloads"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="CI status on main"></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT license"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Download Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Website</a> · <a href="docs/usage.md">User guide</a></p>
  <p>
    <a href="README_EN.md"><strong>English</strong></a> · <a href="docs/readme/zh-CN.md">简体中文</a> · <a href="docs/readme/zh-TW.md">繁體中文</a> · <a href="docs/readme/ja.md">日本語</a> · <a href="docs/readme/th.md">ภาษาไทย</a> · <a href="docs/readme/ko.md">한국어</a> · <a href="docs/readme/fr.md">Français</a> · <a href="docs/readme/de.md">Deutsch</a> · <a href="docs/readme/ru.md">Русский</a> · <a href="docs/readme/es.md">Español</a> · <a href="docs/readme/pt-BR.md">Português (Brasil)</a> · <a href="docs/readme/it.md">Italiano</a> · <a href="docs/readme/vi.md">Tiếng Việt</a> · <a href="docs/readme/id.md">Bahasa Indonesia</a> · <a href="docs/readme/tr.md">Türkçe</a> · <a href="docs/readme/pl.md">Polski</a> · <a href="docs/readme/nl.md">Nederlands</a> · <a href="docs/readme/uk.md">Українська</a>
  </p>
</div>

<!-- mimi-preview:start -->
![Mimi — Japanese dialogue with English subtitles](docs/assets/readme-preview-en.webp)
<!-- mimi-preview:end -->

**Live bilingual subtitles** (bilingual / translation / original, always-on-top & click-through) · **Per-app audio capture** (single app on macOS / Win 11, single stream on Linux, mic, or dual-source) · **BYOK or Mac local** (free & open-source, no subscription) · **Private by default** (opt-in history & WAV recording, export TXT / Markdown).

## Providers

**Speech Recognition & Live Translation** (click any badge for setup)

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

**Text Translation** (pair freely with speech recognition)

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

## Download

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="docs/assets/platforms/macos.svg" height="36" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="docs/assets/platforms/windows.svg" height="36" alt="Windows x64 (EXE / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="docs/assets/platforms/linux.svg" height="36" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="android/README.md#start"><img src="docs/assets/platforms/android.svg" height="36" alt="Android 10+ (APK)"></a>
</p>

[Service setup](docs/provider-setup.md#choose) · [User guide](docs/usage.md) · [Contributing](.github/CONTRIBUTING.md) · [Security](.github/SECURITY.md)

## Star History

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="LICENSE">MIT</a> © 2026 yuxino</p>
