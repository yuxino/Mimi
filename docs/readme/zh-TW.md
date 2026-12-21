<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>為正在播放的影片加上即時翻譯字幕。</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="最新版本"></a>
    <a href="https://github.com/yuxino/mimi/stargazers"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="總下載量"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main 分支 CI 狀態"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT 授權條款"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>下載 Mimi</strong></a> · <a href="https://mimi.yuxino.cn/zh-tw/">官網</a> · <a href="../usage.zh-TW.md">使用指南</a> · <a href="../provider-setup.zh-CN.md#choose">服務設定</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md"><strong>繁體中文</strong></a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

<!-- mimi-preview:start -->
![Mimi — 外語對白，中文字幕](../assets/readme-preview-zh-TW.webp)
<!-- mimi-preview:end -->

## 下載

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/macos.svg" height="38" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/windows.svg" height="38" alt="Windows x64 (EXE / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/linux.svg" height="38" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.zh-CN.md#start"><img src="../assets/platforms/android.svg" height="38" alt="Android 10+ (APK)"></a>
</p>

[服務設定](../provider-setup.zh-CN.md#choose) · [使用與排錯](../usage.zh-TW.md) · [參與貢獻](../../.github/CONTRIBUTING.md) · [安全與隱私](../../.github/SECURITY.md)

## 特色

- **即時雙語字幕**：雙語 / 僅譯文 / 僅原文隨切，支援懸浮置頂與點擊穿透
- **依應用程式獨立採音**：macOS / Win 11 單應用、Linux 單串流、麥克風或雙路同時
- **免費開源，自備金鑰**：無軟體訂閱費，亦支援 Apple 晶片 Mac 本機免金鑰運行
- **預設不儲存**：不落盤字幕與錄音，桌面端可按需開啟並匯出 TXT / Markdown / WAV

## 支援的服務商

Mimi 支援兩種模式，按需任選其一即可：

- **一步直譯（同聲傳譯）**：`聲音 → 原文 + 譯文`，只配一個服務，開箱最省心
- **先聽後譯（識別 + 翻譯）**：`聲音 → 語音識別 → 文字翻譯`，自由混搭更省錢，也可只看原文

**語音服務**（點擊品牌圖示直達設定，多數同時支援一步直譯與純識別）

<p>
  <a href="../provider-setup.zh-CN.md#openai-realtime"><img src="../assets/providers/openai.svg" height="36" alt="OpenAI"></a>
  <a href="../provider-setup.zh-CN.md#google-gemini"><img src="../assets/providers/gemini.svg" height="36" alt="Google Gemini"></a>
  <a href="../provider-setup.zh-CN.md#xai-grok"><img src="../assets/providers/xai.svg" height="36" alt="xAI Grok"></a>
  <a href="../provider-setup.zh-CN.md#openrouter"><img src="../assets/providers/openrouter.svg" height="36" alt="OpenRouter"></a>
  <a href="../provider-setup.zh-CN.md#azure-openai"><img src="../assets/providers/azure.svg" height="36" alt="Azure OpenAI"></a>
  <a href="../provider-setup.zh-CN.md#alibaba-cloud"><img src="../assets/providers/alibaba-cloud.svg" height="36" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.zh-CN.md#volcano-engine"><img src="../assets/providers/volcano-engine.svg" height="36" alt="Volcano Engine"></a>
  <a href="../provider-setup.zh-CN.md#tencent-cloud"><img src="../assets/providers/tencent-cloud.svg" height="36" alt="Tencent Cloud"></a>
  <a href="../provider-setup.zh-CN.md#baidu-translate"><img src="../assets/providers/baidu-translate.svg" height="36" alt="Baidu Translate"></a>
  <a href="../provider-setup.zh-CN.md#apple-speech"><img src="../assets/providers/apple-speech.svg" height="36" alt="Apple Speech"></a>
</p>

另支援 [自訂語音識別](../provider-setup.zh-CN.md#custom-recognition)（OpenAI 相容 HTTP：Groq / 矽基流動 / 本機 Faster-Whisper，及 Realtime / DashScope WS）與[自訂端點位址](../provider-setup.zh-CN.md#custom-endpoint)。

**文字翻譯**（配「先聽後譯」自由混搭）

<p>
  <a href="../provider-setup.zh-CN.md#deepl"><img src="../assets/providers/deepl.svg" height="36" alt="DeepL"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/deepseek.svg" height="36" alt="DeepSeek"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/qwen.svg" height="36" alt="Qwen"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/kimi.svg" height="36" alt="Kimi"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/siliconflow.svg" height="36" alt="SiliconFlow"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/index-translate.svg" height="36" alt="Index-Translate"></a>
  <a href="../provider-setup.zh-CN.md#apple-translation"><img src="../assets/providers/apple-translate.svg" height="36" alt="Apple Translate"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/ollama.svg" height="36" alt="Ollama"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/lm-studio.svg" height="36" alt="LM Studio"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/tokenhub.svg" height="36" alt="TokenHub"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/qianfan.svg" height="36" alt="Qianfan"></a>
  <a href="../provider-setup.zh-CN.md#openai-compatible"><img src="../assets/providers/volcano-ark.svg" height="36" alt="Volcano Ark"></a>
</p>

也支援 OpenAI / Gemini / xAI Grok / OpenRouter、[DeepLX](../provider-setup.zh-CN.md#deeplx)、[ChatMock](../provider-setup.zh-CN.md#chatmock) 及任意 [OpenAI 相容介面](../provider-setup.zh-CN.md#openai-compatible)。

## Star History

如果 Mimi 幫到了你，歡迎點個 **Star** ⭐ 支持一下，也方便日後追蹤更新。

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
