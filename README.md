<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>给正在播放的视频，加上实时翻译字幕。</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="最新版本"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="总下载量"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main 分支 CI 状态"></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT 许可证"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="android/README.zh-CN.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>下载 Mimi</strong></a> · <a href="https://mimi.yuxino.cn/">官网</a> · <a href="docs/usage.zh-CN.md">使用指南</a> · <a href="docs/provider-setup.zh-CN.md#choose">服务配置</a></p>
  <p>
    <a href="README_EN.md">English</a> · <a href="docs/readme/zh-CN.md"><strong>简体中文</strong></a> · <a href="docs/readme/zh-TW.md">繁體中文</a> · <a href="docs/readme/ja.md">日本語</a> · <a href="docs/readme/th.md">ภาษาไทย</a> · <a href="docs/readme/ko.md">한국어</a> · <a href="docs/readme/fr.md">Français</a> · <a href="docs/readme/de.md">Deutsch</a> · <a href="docs/readme/ru.md">Русский</a> · <a href="docs/readme/es.md">Español</a> · <a href="docs/readme/pt-BR.md">Português (Brasil)</a> · <a href="docs/readme/it.md">Italiano</a> · <a href="docs/readme/vi.md">Tiếng Việt</a> · <a href="docs/readme/id.md">Bahasa Indonesia</a> · <a href="docs/readme/tr.md">Türkçe</a> · <a href="docs/readme/pl.md">Polski</a> · <a href="docs/readme/nl.md">Nederlands</a> · <a href="docs/readme/uk.md">Українська</a>
  </p>
</div>

**不用再为字幕软件单独买会员。** Mimi 免费开源，接入你自己的语音或大模型服务，给视频、直播和网课加上实时翻译字幕。

<!-- mimi-preview:start -->
![Mimi — 外语对白，中文字幕](docs/assets/readme-preview-zh-CN.webp)
<!-- mimi-preview:end -->

## 核心能力

<table>
  <tr>
    <td width="50%">
      <strong>实时双语字幕</strong><br>
      看外语视频、直播和网课时实时出字，随时切换双语、仅译文或仅原文，支持锁定浮窗与点击穿透。
    </td>
    <td width="50%">
      <strong>按应用独立采音</strong><br>
      桌面端可只听指定应用（macOS / Windows 11）或单个播放流（Linux），也支持麦克风或双路同时翻译。
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>自带 Key，无软件订阅</strong><br>
      免费开源，直连你自己的 API Key；支持一站同声传译或识别＋翻译自由混搭，Mac 还可本地免 Key。
    </td>
    <td width="50%">
      <strong>默认不保存，按需留笔记</strong><br>
      默认不记录字幕与录音；桌面端可手动开启保存，结束后搜索回顾、导出 TXT / Markdown 或回放 WAV。
    </td>
  </tr>
</table>

## 支持的服务商

只需开通你要用的一家，点击任意图标直达[配置与开通说明](docs/provider-setup.zh-CN.md#choose)。

### 语音识别 & 同声传译

> **同声传译**由单个服务直接输出原文和译文；**语音识别**模式可自由搭配下方任意文字翻译服务，或仅显示原文。

<table>
  <tr>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/openai-white.svg"><img src="src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>同声传译 · 识别</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#google-gemini"><img src="src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>同声传译 · 识别</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#xai-grok"><img src="src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>流式识别 · 翻译</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/openrouter-white.svg"><img src="src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>识别 · 实时 · 同声</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#azure-openai"><img src="src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>同声传译 · 识别</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#alibaba-cloud"><img src="src/assets/providers/alibaba-cloud.svg" height="24" alt="阿里云百炼"><br><strong>阿里云百炼</strong></a><br><sub>同声传译 · 识别</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#volcano-engine"><img src="src/assets/providers/volcano-engine.png" height="28" alt="火山引擎"><br><strong>火山引擎</strong></a><br><sub>同声传译 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#tencent-cloud"><img src="src/assets/providers/tencent-cloud.svg" height="24" alt="腾讯云"><br><strong>腾讯云</strong></a><br><sub>实时语音翻译</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#baidu-translate"><img src="src/assets/providers/baidu-translate.jpg" height="28" alt="百度智能云"><br><strong>百度智能云</strong></a><br><sub>实时语音翻译</sub>
    </td>
    <td align="center" width="20%">
      <a href="docs/provider-setup.zh-CN.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/apple-white.svg"><img src="src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Mac 本地 · 免 Key</sub>
    </td>
  </tr>
</table>

还支持 **[自定义语音识别](docs/provider-setup.zh-CN.md#custom-recognition)**（OpenAI 兼容 HTTP 转写，内置 Groq / 硅基流动 / 本地 Faster-Whisper 快速预设；以及 OpenAI Realtime / DashScope WebSocket），桌面端内置云服务也支持[自定义接口地址](docs/provider-setup.zh-CN.md#custom-endpoint)。

### 独立文字翻译

> 配合语音识别模式自由混搭（Mac 本地服务与部分自定义能力仅限桌面端）。

<table>
  <tr>
    <td align="center" width="16%">
      <a href="docs/provider-setup.zh-CN.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/deepl-white.svg"><img src="src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>官方 API</sub>
    </td>
    <td align="center" width="17%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><img src="src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>快速预设</sub>
    </td>
    <td align="center" width="16%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><img src="src/assets/providers/qwen.png" height="28" alt="通义千问"><br><strong>通义千问</strong></a><br><sub>快速预设</sub>
    </td>
    <td align="center" width="16%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/kimi-dark.svg"><img src="src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>快速预设</sub>
    </td>
    <td align="center" width="17%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/siliconflow-white.svg"><img src="src/assets/providers/siliconflow.svg" height="20" alt="硅基流动"></picture><br><strong>硅基流动</strong></a><br><sub>快速预设</sub>
    </td>
    <td align="center" width="18%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><img src="src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>公开示例免 Key</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="docs/provider-setup.zh-CN.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/apple-white.svg"><img src="src/assets/providers/apple-black.svg" height="28" alt="Apple 翻译"></picture><br><strong>Apple 翻译</strong></a><br><sub>Mac 本地 · 免 Key</sub>
    </td>
    <td align="center" width="17%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/ollama-dark.svg"><img src="src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>本机离线</sub>
    </td>
    <td align="center" width="16%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="src/assets/providers/lm-studio-white.svg"><img src="src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>本机离线</sub>
    </td>
    <td align="center" width="16%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><img src="src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>快速预设</sub>
    </td>
    <td align="center" width="17%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><img src="src/assets/providers/baidu-qianfan.png" height="28" alt="百度千帆"><br><strong>百度千帆</strong></a><br><sub>快速预设</sub>
    </td>
    <td align="center" width="18%">
      <a href="docs/provider-setup.zh-CN.md#openai-compatible"><img src="src/assets/providers/volcano-engine.png" height="28" alt="火山方舟"><br><strong>火山方舟</strong></a><br><sub>快速预设</sub>
    </td>
  </tr>
</table>

同时支持 **OpenAI / Gemini / xAI Grok / OpenRouter** 文字翻译、**[DeepLX](docs/provider-setup.zh-CN.md#deeplx)**、**[ChatMock](docs/provider-setup.zh-CN.md#chatmock)**，以及任意 **[OpenAI 兼容接口](docs/provider-setup.zh-CN.md#openai-compatible)**。

## 三步上手

1. **下载安装**：在 [Releases](https://github.com/yuxino/mimi/releases/latest) 选择对应安装包（macOS 13+ DMG、Windows x64 EXE / 绿色版 ZIP、Linux AppImage / DEB），Android 10+ 见[安装说明](android/README.zh-CN.md#start)。
2. **添加服务**：打开「设置 → 模型与服务」，任选一家服务填入 API Key 并保存（Apple 芯片 Mac / macOS 26+ 也可直接启用 [Apple 本地服务](docs/provider-setup.zh-CN.md#apple-speech)）。
3. **开启字幕**：选好音源与语言，在「字幕」页打开「实时字幕」，播放人声内容即可开始。

> 云服务需自备 API Key，服务商可能收费；所选音源的音频或识别文字会发往你配置的服务。权限、显示设置与常见问题见[使用指南](docs/usage.zh-CN.md)与[识别错误排查](docs/usage.zh-CN.md#errors)。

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
  <a href="docs/usage.zh-CN.md">使用指南</a> ·
  <a href="docs/provider-setup.zh-CN.md#choose">服务配置</a> ·
  <a href=".github/CONTRIBUTING.md">参与贡献</a> ·
  <a href=".github/SECURITY.md">安全与隐私</a> ·
  <a href="https://github.com/yuxino/mimi/issues">提交反馈</a>
</p>

<p align="center"><a href="LICENSE">MIT</a> © 2026 yuxino</p>
