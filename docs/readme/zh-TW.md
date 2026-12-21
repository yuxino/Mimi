<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>為正在播放的影片加上即時翻譯字幕。</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="最新版本"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="總下載量"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main 分支 CI 狀態"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT 授權條款"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.zh-CN.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>下載 Mimi</strong></a> · <a href="https://mimi.yuxino.cn/zh-tw/">官網</a> · <a href="../usage.zh-TW.md">使用指南</a> · <a href="../provider-setup.zh-CN.md#choose">服務設定</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md"><strong>繁體中文</strong></a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**不用再為字幕軟體另外買會員。** Mimi 免費開源，使用自己的服務商 API 金鑰，就能為影片、直播和網課加上即時翻譯字幕。

<!-- mimi-preview:start -->
![Mimi — 外語對白，中文字幕](../assets/readme-preview-zh-TW.webp)
<!-- mimi-preview:end -->

## 核心能力

<table>
  <tr>
    <td width="50%">
      <strong>即時雙語字幕</strong><br>
      看外語影片、直播與網課時即時出字，隨時切換雙語、僅譯文或僅原文，支援鎖定浮窗與點擊穿透。
    </td>
    <td width="50%">
      <strong>依應用程式獨立採音</strong><br>
      桌面端可只收錄指定應用程式（macOS / Windows 11）或單一播放串流（Linux），也支援麥克風或雙路同時翻譯。
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>自備金鑰，免軟體訂閱</strong><br>
      免費開源，直連自己的 API 金鑰；可一站同聲傳譯或自由混搭識別與文字翻譯，Mac 亦可本機免金鑰運行。
    </td>
    <td width="50%">
      <strong>預設不儲存，按需留筆記</strong><br>
      預設不保存字幕與錄音；桌面端可手動開啟保存，結束後搜尋回顧、匯出 TXT / Markdown 或重播 WAV。
    </td>
  </tr>
</table>

## 支援的服務商

只需開通你要用的一家，點擊圖示即可查看[設定與開通說明](../provider-setup.zh-CN.md#choose)。

### 語音識別 & 同聲傳譯

> **同聲傳譯**由單一服務直接輸出原文與譯文；**語音識別**模式可自由搭配下方任意文字翻譯，或僅顯示原文。

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>同聲傳譯 · 識別</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>同聲傳譯 · 識別</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>串流識別 · 翻譯</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>識別 · 即時 · 同聲</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#azure-openai"><img src="../../src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>同聲傳譯 · 識別</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#alibaba-cloud"><img src="../../src/assets/providers/alibaba-cloud.svg" height="24" alt="阿里雲百煉"><br><strong>阿里雲百煉</strong></a><br><sub>同聲傳譯 · 識別</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#volcano-engine"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="火山引擎"><br><strong>火山引擎</strong></a><br><sub>同聲傳譯 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="騰訊雲"><br><strong>騰訊雲</strong></a><br><sub>即時語音翻譯</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="百度智慧雲"><br><strong>百度智慧雲</strong></a><br><sub>即時語音翻譯</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.zh-CN.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Mac 本機 · 免金鑰</sub>
    </td>
  </tr>
</table>

也支援 **[自訂語音識別](../provider-setup.zh-CN.md#custom-recognition)**（OpenAI 相容 HTTP 轉寫，內建 Groq / 矽基流動 / 本機 Faster-Whisper 快速預設；以及 OpenAI Realtime / DashScope WebSocket），桌面端內建雲端服務亦支援[自訂端點位址](../provider-setup.zh-CN.md#custom-endpoint)。

### 獨立文字翻譯

> 搭配語音識別模式自由混搭（Mac 本機服務與部分自訂功能僅限桌面端）。

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.zh-CN.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>官方 API</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>快速預設</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="通義千問"><br><strong>通義千問</strong></a><br><sub>快速預設</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>快速預設</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="矽基流動"></picture><br><strong>矽基流動</strong></a><br><sub>快速預設</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>公開範例免金鑰</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.zh-CN.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple 翻譯"></picture><br><strong>Apple 翻譯</strong></a><br><sub>Mac 本機 · 免金鑰</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>本機離線</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>本機離線</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>快速預設</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="百度千帆"><br><strong>百度千帆</strong></a><br><sub>快速預設</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="火山方舟"><br><strong>火山方舟</strong></a><br><sub>快速預設</sub>
    </td>
  </tr>
</table>

同時支援 **OpenAI / Gemini / xAI Grok / OpenRouter** 文字翻譯、**[DeepLX](../provider-setup.zh-CN.md#deeplx)**、**[ChatMock](../provider-setup.zh-CN.md#chatmock)**，以及任意 **[OpenAI 相容介面](../provider-setup.zh-CN.md#openai-compatible)**。

## 三步上手

1. **下載並安裝**：在 [Releases](https://github.com/yuxino/mimi/releases/latest) 選擇對應安裝檔（macOS 13+ DMG、Windows x64 EXE / 可攜版 ZIP、Linux AppImage / DEB），Android 10+ 見[安裝說明](../../android/README.zh-CN.md#start)。
2. **新增服務**：開啟「設定 → 模型與服務」，任選一家服務填入 API 金鑰並儲存（Apple 晶片 Mac / macOS 26+ 亦可直接啟用 [Apple 本機服務](../provider-setup.zh-CN.md#apple-speech)）。
3. **開啟字幕**：選好音源與語言，在「字幕」頁開啟「即時字幕」，播放人聲內容即可開始。

> 雲端服務需自備 API 金鑰，服務商可能收費；所選音源的音訊或識別文字會傳送至你設定的服務。權限、顯示設定與排錯見[使用指南](../usage.zh-TW.md)與[識別錯誤排查](../usage.zh-TW.md#errors)。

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
  <a href="../usage.zh-TW.md">使用指南</a> ·
  <a href="../provider-setup.zh-CN.md#choose">服務設定</a> ·
  <a href="../../.github/CONTRIBUTING.md">參與貢獻</a> ·
  <a href="../../.github/SECURITY.md">安全與隱私</a> ·
  <a href="https://github.com/yuxino/mimi/issues">問題回報</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
