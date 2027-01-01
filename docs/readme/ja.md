<div align="center">
  <a href="https://github.com/yuxino/Mimi/blob/3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png" width="96" alt="Mimi"></a>
  <h1>Mimi</h1>
  <p>再生中の動画に、リアルタイムの翻訳字幕を。</p>
  <p><a href="https://mimi.yuxino.cn/ja/">公式サイト</a> · <a href="https://github.com/yuxino/mimi/releases/latest"><strong>Mimi をダウンロード</strong></a> · <a href="../usage.ja.md">使い方</a> · <a href="../provider-setup.md#choose">サービス設定（英語）</a></p>
  <p>
    <a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <strong>日本語</strong> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a> · <a href="ms.md">Bahasa Melayu</a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="最新リリース"></a>
    <a href="https://github.com/yuxino/mimi"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="総ダウンロード数"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main ブランチの CI 状態"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT ライセンス"></a>
  </p>
</div>

<p align="center"><strong>デスクトップ版</strong></p>

<!-- mimi-preview:start -->
[![Mimi — 英語の会話に日本語字幕を表示](https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/readme-preview-ja.webp)](../assets/readme-preview-ja.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/ja/?lang=ja#android-setup">ホーム画面を確認</a></p>

<p align="center" dir="ltr">
  <a href="../assets/android/ja-overlay.webp"><img width="648" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/ja-overlay.webp" alt="横画面に重ねた二言語字幕"></a>
  <a href="../assets/android/ja-style.webp"><img width="164" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/ja-style.webp" alt="字幕スタイルの設定"></a>
</p>

<p align="center"><em>Android 版は Android 15 エミュレーターで撮影しました。どちらの画面にも会話例を使用しています。</em></p>

## ダウンロード

<p align="center" dir="ltr">
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/macos.svg" width="144" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/windows.svg" width="144" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/linux.svg" width="144" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="https://mimi.yuxino.cn/ja/android-video-subtitles/"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/android.svg" width="144" alt="Android 10+ (APK)"></a>
</p>

[コントリビュート](../../.github/CONTRIBUTING.md) · [セキュリティ](../../.github/SECURITY.md)

## 特徴

- **リアルタイム二言語字幕**：二言語・訳文のみ・原文のみを随時切替、最前面固定・クリック透過に対応
- **アプリ別音源取得**：macOS / Win 11 単一アプリ、Linux 単一ストリーム、マイク、2系統同時に対応
- **無料のオープンソースアプリ**です。クラウドサービスではご自身の認証情報を使用します。利用量に応じて料金がかかる場合があります。Apple シリコン搭載の Mac（macOS 26 以降）では、対応する言語パックを入れると端末上で音声認識と翻訳ができます。
- **字幕の保存は初期設定でオフ**です。デスクトップ版と Android 版では字幕を保存して TXT または Markdown で書き出せます。デスクトップ版の録音も初期設定はオフです。システム音声とマイク音声は 1 セッションにつき合計 1 GiB まで録音でき、それぞれ別の WAV ファイルに書き出せます。

## 対応サービス

使い方はシンプルな 2 パターンから選べます：

- **直接翻訳（同時通訳）**：`音声 → 原文 + 訳文` を 1 サービスで完結、いちばん手軽
- **認識＋翻訳**：`音声 → 音声認識 → テキスト翻訳` を自由に組み合わせ（原文のみ表示も可）

**音声サービス**

ロゴを選ぶと設定方法を確認できます。利用できるモードと言語はサービスによって異なります。

<p align="center" dir="ltr">
  <a href="../provider-setup.md#openai-realtime"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/openai.svg" height="46" alt="OpenAI"></a>
  <a href="../provider-setup.md#google-gemini"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/gemini.svg" height="46" alt="Google Gemini"></a>
  <a href="../provider-setup.md#xai-grok"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/xai.svg" height="46" alt="xAI Grok"></a>
  <a href="../provider-setup.md#openrouter"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/openrouter.svg" height="46" alt="OpenRouter"></a>
  <a href="../provider-setup.md#azure-openai"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/azure.svg" height="46" alt="Azure OpenAI"></a>
  <a href="../provider-setup.md#alibaba-cloud"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/alibaba-cloud.svg" height="46" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.md#volcano-engine"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/volcano-engine.svg" height="46" alt="Volcano Engine"></a>
  <a href="../provider-setup.md#tencent-cloud"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/tencent-cloud.svg" height="46" alt="Tencent Cloud"></a>
  <a href="../provider-setup.md#baidu-translate"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/baidu-translate.svg" height="46" alt="Baidu Translate"></a>
  <a href="../provider-setup.md#apple-speech"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/apple-speech.svg" height="46" alt="Apple Speech"></a>
</p>

[カスタム音声認識](../provider-setup.md#custom-recognition)（OpenAI / OpenRouter / Groq / SiliconFlow / ローカル Faster-Whisper HTTP、Realtime / DashScope WS）と[カスタムエンドポイント](../provider-setup.md#custom-endpoint)にも対応。

**テキスト翻訳**（「認識＋翻訳」と自由に組み合わせ）

<p align="center" dir="ltr">
  <a href="../provider-setup.md#deepl"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/deepl.svg" height="46" alt="DeepL"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/deepseek.svg" height="46" alt="DeepSeek"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/qwen.svg" height="46" alt="Qwen"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/kimi.svg" height="46" alt="Kimi"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/siliconflow.svg" height="46" alt="SiliconFlow"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/index-translate.svg" height="46" alt="Index-Translate"></a>
  <a href="../provider-setup.md#apple-translation"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/apple-translate.svg" height="46" alt="Apple Translate"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/ollama.svg" height="46" alt="Ollama"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/lm-studio.svg" height="46" alt="LM Studio"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/tokenhub.svg" height="46" alt="TokenHub"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/qianfan.svg" height="46" alt="Qianfan"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/volcano-ark.svg" height="46" alt="Volcano Ark"></a>
</p>

OpenAI / Gemini / xAI Grok / OpenRouter、[DeepLX](../provider-setup.md#deeplx)、[ChatMock](../provider-setup.md#chatmock)、任意の [OpenAI 互換 API](../provider-setup.md#openai-compatible) にも対応。

## コミュニティツール

[Mimi Companion](https://github.com/Zou-Zhongyuan/mimi-companion) は [@Zou-Zhongyuan](https://github.com/Zou-Zhongyuan) が独自に開発したツールです。Apple シリコン搭載 Mac で MLX-Whisper を使って音声をローカルで文字起こししたり、保存した字幕や録音を授業ごとに整理したりできます。[設定とプライバシー](../provider-setup.md#mlx-whisper)

## Star History

Mimi が役に立ったら、ぜひ **Star** で応援してください！

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
