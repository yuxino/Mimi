<div align="center">
  <a href="https://github.com/yuxino/Mimi/blob/3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png" width="96" alt="Mimi"></a>
  <h1>Mimi</h1>
  <p>给正在播放的视频，加上实时翻译字幕。</p>
  <p><a href="https://mimi.yuxino.cn/">官网</a> · <a href="https://github.com/yuxino/mimi/releases/latest"><strong>下载 Mimi</strong></a> · <a href="../usage.zh-CN.md">使用指南</a> · <a href="../provider-setup.zh-CN.md#choose">服务配置</a></p>
  <p>
    <a href="../../README.md">English</a> · <strong>简体中文</strong> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a> · <a href="ms.md">Bahasa Melayu</a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="最新版本"></a>
    <a href="https://github.com/yuxino/mimi"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="总下载量"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main 分支 CI 状态"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT 许可证"></a>
  </p>
</div>

<p align="center"><strong>桌面端</strong></p>

<!-- mimi-preview:start -->
[![Mimi — 外语对白，中文字幕](https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/readme-preview-zh-CN.webp)](../assets/readme-preview-zh-CN.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/?lang=zh#android-setup">查看首页截图</a></p>

<p align="center" dir="ltr">
  <a href="../assets/android/zh-CN-overlay.webp"><img width="648" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/zh-CN-overlay.webp" alt="横屏时的双语悬浮字幕"></a>
  <a href="../assets/android/zh-CN-style.webp"><img width="164" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/zh-CN-style.webp" alt="字幕样式设置"></a>
</p>

<p align="center"><em>Android 15 模拟器截图。两端均使用示例对白。</em></p>

## 下载

<p align="center" dir="ltr">
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/macos.svg" width="144" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/windows.svg" width="144" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/linux.svg" width="144" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.zh-CN.md#start"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/android.svg" width="144" alt="Android 10+ (APK)"></a>
</p>

[参与贡献](../../.github/CONTRIBUTING.md) · [安全与隐私](../../.github/SECURITY.md)

## 特性

- **实时双语字幕**。可切换双语、仅译文或仅原文。在支持的系统上，还可以让字幕窗口置顶或开启点击穿透。
- **独立音源**。可在 macOS 和 Windows 11 选择单个应用，在 Linux 选择单条播放流。也可单独使用麦克风，或同时采集系统声音和麦克风并分别处理。
- **免费开源**。使用云服务时需提供自己的 API 凭证，服务商可能按用量收费。配备 Apple 芯片的 Mac 在 macOS 26 及以上版本安装相应语言包后，可使用 Apple 本地识别和翻译。
- **字幕保存默认关闭**。桌面端和 Android 均可选择保存并导出 TXT 或 Markdown。桌面端录音也默认关闭。系统声音和麦克风分轨录制，每次会话合计最多 1 GiB，可分别导出为 WAV。

## 支持的服务商

可以按需要选择以下两种方式。

- **同声传译**。由同一个服务提供原文和译文。
- **语音识别与文字翻译**。可单独选择兼容的文字翻译服务，也可以只看原文。

**语音服务**

点击图标查看配置方法。可用模式和语种因服务而异。

<p align="center" dir="ltr">
  <a href="../provider-setup.zh-CN.md#openai-realtime"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/openai.svg" height="46" alt="OpenAI"></a>
  <a href="../provider-setup.zh-CN.md#google-gemini"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/gemini.svg" height="46" alt="Google Gemini"></a>
  <a href="../provider-setup.zh-CN.md#xai-grok"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/xai.svg" height="46" alt="xAI Grok"></a>
  <a href="../provider-setup.zh-CN.md#openrouter"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/openrouter.svg" height="46" alt="OpenRouter"></a>
  <a href="../provider-setup.zh-CN.md#azure-openai"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/azure.svg" height="46" alt="Azure OpenAI"></a>
  <a href="../provider-setup.zh-CN.md#alibaba-cloud"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/alibaba-cloud.svg" height="46" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.zh-CN.md#volcano-engine"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/volcano-engine.svg" height="46" alt="Volcano Engine"></a>
  <a href="../provider-setup.zh-CN.md#tencent-cloud"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/tencent-cloud.svg" height="46" alt="Tencent Cloud"></a>
  <a href="../provider-setup.zh-CN.md#baidu-translate"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/baidu-translate.svg" height="46" alt="Baidu Translate"></a>
  <a href="../provider-setup.zh-CN.md#apple-speech"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/apple-speech.svg" height="46" alt="Apple Speech"></a>
</p>

[自定义语音识别](../provider-setup.zh-CN.md#custom-recognition) 支持 HTTP 转写（含 Groq、硅基流动等预设）、OpenAI Realtime 和 DashScope WebSocket。新选 OpenAI HTTP 预设时会填入 `gpt-transcribe`。已保存的配置、本地 Faster-Whisper 和 OpenRouter 都保留原有模型。也可[自定义接口地址](../provider-setup.zh-CN.md#custom-endpoint)。

**文字翻译**

<p align="center" dir="ltr">
  <a href="../provider-setup.zh-CN.md#deepl"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/deepl.svg" height="46" alt="DeepL"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/deepseek.svg" height="46" alt="DeepSeek"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/qwen.svg" height="46" alt="Qwen"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/kimi.svg" height="46" alt="Kimi"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/siliconflow.svg" height="46" alt="SiliconFlow"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/index-translate.svg" height="46" alt="Index-Translate"></a>
  <a href="../provider-setup.zh-CN.md#apple-translation"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/apple-translate.svg" height="46" alt="Apple Translate"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/ollama.svg" height="46" alt="Ollama"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/lm-studio.svg" height="46" alt="LM Studio"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/tokenhub.svg" height="46" alt="TokenHub"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/qianfan.svg" height="46" alt="Qianfan"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/volcano-ark.svg" height="46" alt="Volcano Ark"></a>
</p>

也支持 OpenAI / Gemini / xAI Grok / OpenRouter、[DeepLX](../provider-setup.zh-CN.md#deeplx)、[ChatMock](../provider-setup.zh-CN.md#chatmock) 及其他 [OpenAI 兼容接口](../provider-setup.zh-CN.md#openai-compatible)。

## 社区工具

[Mimi Companion](https://github.com/Zou-Zhongyuan/mimi-companion) 由 [@Zou-Zhongyuan](https://github.com/Zou-Zhongyuan) 独立维护。在配备 Apple 芯片的 Mac 上，你可以用它在本地运行 MLX-Whisper，也可以按课程整理已保存的字幕和录音。[配置与隐私说明](../provider-setup.zh-CN.md#mlx-whisper)

## Star History

如果 Mimi 帮到了你，欢迎点个 **Star** 支持一下，也方便后续找到更新。

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
