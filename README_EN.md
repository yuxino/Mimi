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
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Download Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Website</a> · <a href="docs/usage.md">User guide</a> · <a href="docs/provider-setup.md#choose">Service setup</a></p>
  <p>
    <a href="README_EN.md"><strong>English</strong></a> · <a href="docs/readme/zh-CN.md">简体中文</a> · <a href="docs/readme/zh-TW.md">繁體中文</a> · <a href="docs/readme/ja.md">日本語</a> · <a href="docs/readme/th.md">ภาษาไทย</a> · <a href="docs/readme/ko.md">한국어</a> · <a href="docs/readme/fr.md">Français</a> · <a href="docs/readme/de.md">Deutsch</a> · <a href="docs/readme/ru.md">Русский</a> · <a href="docs/readme/es.md">Español</a> · <a href="docs/readme/pt-BR.md">Português (Brasil)</a> · <a href="docs/readme/it.md">Italiano</a> · <a href="docs/readme/vi.md">Tiếng Việt</a> · <a href="docs/readme/id.md">Bahasa Indonesia</a> · <a href="docs/readme/tr.md">Türkçe</a> · <a href="docs/readme/pl.md">Polski</a> · <a href="docs/readme/nl.md">Nederlands</a> · <a href="docs/readme/uk.md">Українська</a>
  </p>
</div>

**Live translated subtitles without another subscription.** Mimi is a free, open-source alternative to paid live subtitle apps. Connect your own speech or LLM service to add live subtitles to videos, streams, and online classes.

<!-- mimi-preview:start -->
![Mimi — Japanese dialogue with English subtitles](docs/assets/readme-preview-en.webp)
<!-- mimi-preview:end -->

## Highlights

<table>
  <tr>
    <td width="50%">
      <strong>Live bilingual subtitles</strong><br>
      Real-time captions for videos, streams, and online classes. Switch between bilingual, translation-only, or original-only anytime, with overlay lock and click-through.
    </td>
    <td width="50%">
      <strong>Per-app audio capture</strong><br>
      Capture a single app on macOS / Windows 11 or an individual playback stream on Linux—or translate your microphone, or both sources at once.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Bring your own key, no subscription</strong><br>
      Free and open-source. Use one-stop simultaneous translation, mix any speech recognizer with any text translator, or run locally on Apple silicon Macs.
    </td>
    <td width="50%">
      <strong>Private by default, notes on demand</strong><br>
      Nothing is saved unless you turn it on. Desktop lets you enable caption history or audio recording anytime to search, export TXT / Markdown, or replay WAV.
    </td>
  </tr>
</table>

## Supported Providers

You only need the service you plan to use. Click any icon for its [setup guide](docs/provider-setup.md#choose).

### Speech Recognition & Live Translation

> **Live translation** outputs original and translated captions from one service. **Speech recognition** modes pair with any text translator below, or run original-only.

<table>
  <tr>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/openai-white.svg"><img src="src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>Live · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#google-gemini"><img src="src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>Live · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#xai-grok"><img src="src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>Streaming ASR · MT</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/openrouter-white.svg"><img src="src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>ASR · Realtime · Live</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#azure-openai"><img src="src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>Live · ASR</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#alibaba-cloud"><img src="src/assets/providers/alibaba-cloud.svg" height="24" alt="Alibaba Cloud"><br><strong>Alibaba Cloud</strong></a><br><sub>Live · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#volcano-engine"><img src="src/assets/providers/volcano-engine.png" height="28" alt="Volcano Engine"><br><strong>Volcano Engine</strong></a><br><sub>Live Translate 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#tencent-cloud"><img src="src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>Live Voice Translate</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#baidu-translate"><img src="src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>Live Voice Translate</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/apple-white.svg"><img src="src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Mac Local · No Key</sub>
    </td>
  </tr>
</table>

Also supports **[custom speech recognition](docs/provider-setup.md#custom-recognition)** (OpenAI-compatible HTTP transcription with Groq, SiliconFlow, and local Faster-Whisper presets, plus OpenAI Realtime / DashScope WebSocket) and [custom endpoints](docs/provider-setup.md#custom-endpoint) for built-in cloud providers on desktop.

### Independent Text Translation

> Mix and match freely with speech recognition modes (Apple local services and some custom routes are desktop-only).

<table>
  <tr>
    <td align="center" width="16%">
      <a href="docs/provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/deepl-white.svg"><img src="src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>Official API</sub>
    </td>
    <td align="center" width="17%">
      <a href="docs/provider-setup.md#openai-compatible"><img src="src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>Quick preset</sub>
    </td>
    <td align="center" width="16%">
      <a href="docs/provider-setup.md#openai-compatible"><img src="src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>Quick preset</sub>
    </td>
    <td align="center" width="16%">
      <a href="docs/provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/kimi-dark.svg"><img src="src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>Quick preset</sub>
    </td>
    <td align="center" width="17%">
      <a href="docs/provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/siliconflow-white.svg"><img src="src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>Quick preset</sub>
    </td>
    <td align="center" width="18%">
      <a href="docs/provider-setup.md#openai-compatible"><img src="src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>Free public demo</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="docs/provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/apple-white.svg"><img src="src/assets/providers/apple-black.svg" height="28" alt="Apple Translate"></picture><br><strong>Apple Translate</strong></a><br><sub>Mac Local · No Key</sub>
    </td>
    <td align="center" width="17%">
      <a href="docs/provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/ollama-dark.svg"><img src="src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>Local offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="docs/provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/lm-studio-white.svg"><img src="src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>Local offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="docs/provider-setup.md#openai-compatible"><img src="src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>Quick preset</sub>
    </td>
    <td align="center" width="17%">
      <a href="docs/provider-setup.md#openai-compatible"><img src="src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>Quick preset</sub>
    </td>
    <td align="center" width="18%">
      <a href="docs/provider-setup.md#openai-compatible"><img src="src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>Quick preset</sub>
    </td>
  </tr>
</table>

Also supports **OpenAI, Gemini, xAI Grok, and OpenRouter** text translation, **[DeepLX](docs/provider-setup.md#deeplx)**, **[ChatMock](docs/provider-setup.md#chatmock)**, and any **[OpenAI-compatible endpoint](docs/provider-setup.md#openai-compatible)**.

## Quick Start

1. **Download and install**: Get the package for your OS on [Releases](https://github.com/yuxino/mimi/releases/latest) (macOS 13+ DMG, Windows x64 EXE / portable ZIP, Linux AppImage / DEB), or follow the [Android 10+ setup](android/README.md#start).
2. **Add a service**: Open **Settings → Models & Services**, pick a provider, enter your API key, and save—or enable [Apple local services](docs/provider-setup.md#apple-speech) on supported Apple silicon Macs (macOS 26+).
3. **Start subtitles**: Choose your audio source and languages, turn on **Live Subtitles**, and play content with speech.

> Cloud services require your own API key and may charge for usage. Captured audio or recognized text is sent to the service you choose. See the [user guide](docs/usage.md) and [recognition errors](docs/usage.md#errors) for permissions, display options, and troubleshooting.

## Star History

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date&amp;theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
  </picture>
</a>

---

<p align="center">
  <a href="docs/usage.md">User guide</a> ·
  <a href="docs/provider-setup.md#choose">Service setup</a> ·
  <a href=".github/CONTRIBUTING.md">Contributing</a> ·
  <a href=".github/SECURITY.md">Security</a> ·
  <a href="https://github.com/yuxino/mimi/issues">Report an issue</a>
</p>

<p align="center"><a href="LICENSE">MIT</a> © 2026 yuxino</p>
