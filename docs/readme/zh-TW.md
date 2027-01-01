<div align="center">
  <a href="https://github.com/yuxino/Mimi/blob/3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png" width="96" alt="Mimi"></a>
  <h1>Mimi</h1>
  <p>為正在播放的影片加上即時翻譯字幕。</p>
  <p><a href="https://mimi.yuxino.cn/zh-tw/">官網</a> · <a href="https://github.com/yuxino/mimi/releases/latest"><strong>下載 Mimi</strong></a> · <a href="../usage.zh-TW.md">使用指南</a> · <a href="../provider-setup.zh-CN.md#choose">服務設定（簡體中文）</a></p>
  <p>
    <a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <strong>繁體中文</strong> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a> · <a href="ms.md">Bahasa Melayu</a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="最新版本"></a>
    <a href="https://github.com/yuxino/mimi"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="總下載量"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main 分支 CI 狀態"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT 授權條款"></a>
  </p>
</div>

<p align="center"><strong>電腦版</strong></p>

<!-- mimi-preview:start -->
[![Mimi — 外語對白，中文字幕](https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/readme-preview-zh-TW.webp)](../assets/readme-preview-zh-TW.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/zh-tw/?lang=zh-TW#android-setup">查看首頁截圖</a></p>

<p align="center" dir="ltr">
  <a href="../assets/android/zh-TW-overlay.webp"><img width="648" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/zh-TW-overlay.webp" alt="橫向畫面中的雙語浮動字幕"></a>
  <a href="../assets/android/zh-TW-style.webp"><img width="164" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/zh-TW-style.webp" alt="字幕樣式設定"></a>
</p>

<p align="center"><em>Android 15 模擬器截圖。兩個版本皆使用範例對白。</em></p>

## 下載

<p align="center" dir="ltr">
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/macos.svg" width="144" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/windows.svg" width="144" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/linux.svg" width="144" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.zh-CN.md#start"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/android.svg" width="144" alt="Android 10+ (APK)"></a>
</p>

[參與貢獻](../../.github/CONTRIBUTING.md) · [安全與隱私](../../.github/SECURITY.md)

## 特色

- **即時雙語字幕**。可切換雙語、僅譯文或僅原文。支援的系統可將浮動視窗置頂，並讓點擊穿透視窗。
- **獨立音源**。可在 macOS 和 Windows 11 選取單一應用程式，在 Linux 選取單一播放串流。也可單獨使用麥克風，或同時處理兩路音訊。
- **免費開源**。使用雲端服務時需提供自己的 API 憑證，服務商可能按用量收費。配備 Apple 晶片的 Mac 在 macOS 26 以上版本安裝對應語言套件後，可使用 Apple 本機語音辨識和翻譯。
- **預設關閉字幕儲存**。電腦版和 Android 版皆可選擇儲存並匯出 TXT 或 Markdown。電腦版的錄音功能也預設關閉。系統聲音和麥克風分軌錄製，每個工作階段合計最多 1 GiB，可分別匯出為 WAV。

## 支援的服務商

可依需求選擇以下兩種方式。

- **同步口譯**。由同一項服務提供原文和譯文。
- **語音辨識與文字翻譯**。可另外選擇相容的文字翻譯服務，也可以只看原文。

**語音服務**

點選圖示查看設定方式。可用模式和語言依服務而異。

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

[自訂語音辨識](../provider-setup.zh-CN.md#custom-recognition) 支援 HTTP 轉寫（含 Groq、矽基流動等預設）、OpenAI Realtime 和 DashScope WebSocket。新選用的 OpenAI HTTP 預設會填入 `gpt-transcribe`。已儲存的設定、本機 Faster-Whisper 和 OpenRouter 會保留原有模型。亦可[自訂 API 位址](../provider-setup.zh-CN.md#custom-endpoint)。

**文字翻譯**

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

也支援 OpenAI / Gemini / xAI Grok / OpenRouter、[DeepLX](../provider-setup.zh-CN.md#deeplx)、[ChatMock](../provider-setup.zh-CN.md#chatmock) 及其他 [OpenAI 相容介面](../provider-setup.zh-CN.md#openai-compatible)。

## 社群工具

[Mimi Companion](https://github.com/Zou-Zhongyuan/mimi-companion) 由 [@Zou-Zhongyuan](https://github.com/Zou-Zhongyuan) 獨立維護。在配備 Apple 晶片的 Mac 上，你可以用它在本機執行 MLX-Whisper，也可以依課程整理已儲存的字幕和錄音。[設定與隱私權說明](../provider-setup.zh-CN.md#mlx-whisper)

## Star History

如果 Mimi 幫到了你，歡迎點個 **Star** 支持一下，也方便日後追蹤更新。

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
