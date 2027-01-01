<div align="center">
  <a href="https://github.com/yuxino/Mimi/blob/3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png" width="96" alt="Mimi"></a>
  <h1>Mimi</h1>
  <p>Live translated subtitles for videos, streams and online classes.</p>

[Website](https://mimi.yuxino.cn/en/) · [**Download Mimi**](https://github.com/yuxino/mimi/releases/latest) · [User guide](docs/usage.md) · [Service setup](docs/provider-setup.md#choose)

  <p>
    <strong>English</strong> · <a href="docs/readme/zh-CN.md">简体中文</a> · <a href="docs/readme/zh-TW.md">繁體中文</a> · <a href="docs/readme/ja.md">日本語</a> · <a href="docs/readme/th.md">ภาษาไทย</a> · <a href="docs/readme/ko.md">한국어</a> · <a href="docs/readme/fr.md">Français</a> · <a href="docs/readme/de.md">Deutsch</a> · <a href="docs/readme/ru.md">Русский</a> · <a href="docs/readme/es.md">Español</a> · <a href="docs/readme/pt-BR.md">Português (Brasil)</a> · <a href="docs/readme/it.md">Italiano</a> · <a href="docs/readme/vi.md">Tiếng Việt</a> · <a href="docs/readme/id.md">Bahasa Indonesia</a> · <a href="docs/readme/tr.md">Türkçe</a> · <a href="docs/readme/pl.md">Polski</a> · <a href="docs/readme/nl.md">Nederlands</a> · <a href="docs/readme/uk.md">Українська</a> · <a href="docs/readme/ar.md" dir="rtl">العربية</a> · <a href="docs/readme/ms.md">Bahasa Melayu</a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Latest release"></a>
    <a href="https://github.com/yuxino/mimi"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Total downloads"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="CI status on main"></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT license"></a>
  </p>
</div>

<p align="center"><strong>Desktop</strong></p>

<!-- mimi-preview:start -->
[![Mimi — Japanese dialogue with English subtitles](https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/readme-preview-en.webp)](docs/assets/readme-preview-en.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/en/?lang=en#android-setup">View Mimi’s home screen</a></p>

<p align="center" dir="ltr">
  <a href="docs/assets/android/en-overlay.webp"><img width="648" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/en-overlay.webp" alt="Floating bilingual captions in landscape"></a>
  <a href="docs/assets/android/en-style.webp"><img width="164" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/en-style.webp" alt="Caption style settings"></a>
</p>

<p align="center"><em>Android screenshots are from an Android 15 emulator. Both previews use sample dialogue.</em></p>

<a name="下载"></a>

## Download

<p align="center" dir="ltr">
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/macos.svg" width="144" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/windows.svg" width="144" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/linux.svg" width="144" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="android/README.md#start"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/android.svg" width="144" alt="Android 10+ (APK)"></a>
</p>

[Installation by platform](docs/usage.md#install-and-update) · [Contributing](.github/CONTRIBUTING.md) · [Security](.github/SECURITY.md)

<a name="特性"></a>

## Features

- **Live subtitles.** Show the original and translation together, or choose either one. Keep the window on top and pass clicks through where supported.
- **Separate audio inputs.** Select one app on macOS or Windows 11, or one playback stream on Linux. Use your microphone on its own or alongside playback, with separate captions for each input.
- **Free and open source.** Use your own credentials for cloud services, which may charge for usage. Apple silicon Macs running macOS 26 or later can use Apple’s on-device recognition and translation with supported language packs.
- **Saving captions is off by default.** On desktop and Android, you can save and export captions as TXT or Markdown. Desktop recording is also off by default. System audio and microphone recordings share a 1 GiB limit per session and can be exported as separate WAV files.

<a name="支持的服务商"></a>

## Providers

Choose how Mimi handles speech and translation.

- **Simultaneous translation.** One service provides the transcript and translation.
- **Recognition and text translation.** Choose a compatible text translator separately, or keep only the original transcript.

**Speech Services**

Choose a badge for setup instructions. Available modes and languages vary by service.

<p align="center" dir="ltr">
  <a href="docs/provider-setup.md#openai-realtime"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/openai.svg" height="46" alt="OpenAI"></a>
  <a href="docs/provider-setup.md#google-gemini"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/gemini.svg" height="46" alt="Google Gemini"></a>
  <a href="docs/provider-setup.md#xai-grok"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/xai.svg" height="46" alt="xAI Grok"></a>
  <a href="docs/provider-setup.md#openrouter"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/openrouter.svg" height="46" alt="OpenRouter"></a>
  <a href="docs/provider-setup.md#azure-openai"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/azure.svg" height="46" alt="Azure OpenAI"></a>
  <a href="docs/provider-setup.md#alibaba-cloud"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/alibaba-cloud.svg" height="46" alt="Alibaba Cloud"></a>
  <a href="docs/provider-setup.md#volcano-engine"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/volcano-engine.svg" height="46" alt="Volcano Engine"></a>
  <a href="docs/provider-setup.md#tencent-cloud"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/tencent-cloud.svg" height="46" alt="Tencent Cloud"></a>
  <a href="docs/provider-setup.md#baidu-translate"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/baidu-translate.svg" height="46" alt="Baidu Translate"></a>
  <a href="docs/provider-setup.md#apple-speech"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/apple-speech.svg" height="46" alt="Apple Speech"></a>
</p>

[Custom recognition](docs/provider-setup.md#custom-recognition) supports HTTP transcription (including Groq and SiliconFlow presets), OpenAI Realtime and DashScope WebSocket protocols. The new OpenAI HTTP preset selects `gpt-transcribe`. Saved configurations, local Faster-Whisper and OpenRouter keep their existing models. You can also [change the API endpoint](docs/provider-setup.md#custom-endpoint).

**Text translation**

<p align="center" dir="ltr">
  <a href="docs/provider-setup.md#deepl"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/deepl.svg" height="46" alt="DeepL"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/deepseek.svg" height="46" alt="DeepSeek"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/qwen.svg" height="46" alt="Qwen"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/kimi.svg" height="46" alt="Kimi"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/siliconflow.svg" height="46" alt="SiliconFlow"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/index-translate.svg" height="46" alt="Index-Translate"></a>
  <a href="docs/provider-setup.md#apple-translation"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/apple-translate.svg" height="46" alt="Apple Translate"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/ollama.svg" height="46" alt="Ollama"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/lm-studio.svg" height="46" alt="LM Studio"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/tokenhub.svg" height="46" alt="TokenHub"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/qianfan.svg" height="46" alt="Qianfan"></a>
  <a href="docs/provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/volcano-ark.svg" height="46" alt="Volcano Ark"></a>
</p>

Also supports OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](docs/provider-setup.md#deeplx), [ChatMock](docs/provider-setup.md#chatmock), and other [OpenAI-compatible API](docs/provider-setup.md#openai-compatible).

## Community tools

[Mimi Companion](https://github.com/Zou-Zhongyuan/mimi-companion) is an independent project by [@Zou-Zhongyuan](https://github.com/Zou-Zhongyuan). It runs MLX-Whisper locally on Apple silicon Macs and can organize saved captions and recordings by course. [Setup and privacy](docs/provider-setup.md#mlx-whisper)

## Star History

If Mimi helps you, you can **Star** the project on GitHub to find it again.

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="LICENSE">MIT</a> © 2026 yuxino</p>
