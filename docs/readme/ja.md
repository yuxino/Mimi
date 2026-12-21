<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>再生中の動画に、リアルタイムの翻訳字幕を。</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="最新リリース"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="総ダウンロード数"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main ブランチの CI 状態"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT ライセンス"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Mimi をダウンロード</strong></a> · <a href="https://mimi.yuxino.cn/ja/">公式サイト</a> · <a href="../usage.ja.md">使い方</a> · <a href="../provider-setup.md#choose">サービス設定</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md"><strong>日本語</strong></a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**字幕アプリの追加サブスクは不要。** Mimi は有料のリアルタイム字幕アプリに代わる、無料のオープンソースアプリです。自分の API キーで音声認識・翻訳サービスをつなぎ、動画や配信、オンライン授業に翻訳字幕を付けられます。

<!-- mimi-preview:start -->
![Mimi — 英語の会話に日本語字幕を表示](../assets/readme-preview-ja.webp)
<!-- mimi-preview:end -->

## 主な機能

<table>
  <tr>
    <td width="50%">
      <strong>リアルタイム二言語字幕</strong><br>
      外国語の動画・配信・オンライン授業に即時字幕を表示。二言語・訳文のみ・原文のみを随時切替でき、ロックやクリック透過にも対応。
    </td>
    <td width="50%">
      <strong>アプリ別に音源を選択</strong><br>
      デスクトップ版では特定アプリ（macOS / Windows 11）や再生ストリーム（Linux）だけを取得可能。マイクや2系統の同時翻訳にも対応。
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>BYOK・無料オープンソース</strong><br>
      自分の API キーを直接つなぐため字幕アプリの月額課金は不要。同時通訳も音声認識＋翻訳の自由な組み合わせも選べ、Mac はローカル無料利用も可能。
    </td>
    <td width="50%">
      <strong>初期設定は非保存、必要時のみ記録</strong><br>
      字幕と音声はデフォルトで保存しません。デスクトップ版では必要なときだけ保存を有効化し、検索・TXT / Markdown 書き出し・WAV 再生ができます。
    </td>
  </tr>
</table>

## 対応サービス

使うサービスを 1 つ選ぶだけで始められます。各アイコンから[設定ガイド（英語）](../provider-setup.md#choose)へ移動できます。

### 音声認識 & 同時通訳

> **同時通訳**は 1 つのサービスで原文と訳文を直接出力します。**音声認識**モードでは下のテキスト翻訳サービスを自由に組み合わせたり、原文のみ表示できます。

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>同時通訳 · 認識</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>同時通訳 · 認識</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>ストリーミング認識 · 翻訳</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>認識 · リアルタイム · 通訳</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#azure-openai"><img src="../../src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>同時通訳 · 認識</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#alibaba-cloud"><img src="../../src/assets/providers/alibaba-cloud.svg" height="24" alt="Alibaba Cloud"><br><strong>Alibaba Cloud</strong></a><br><sub>同時通訳 · 認識</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#volcano-engine"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Engine"><br><strong>Volcano Engine</strong></a><br><sub>同時通訳 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>リアルタイム音声翻訳</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>リアルタイム音声翻訳</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Mac ローカル · キー不要</sub>
    </td>
  </tr>
</table>

**[カスタム音声認識](../provider-setup.md#custom-recognition)**（Groq / SiliconFlow / ローカル Faster-Whisper プリセット付きの OpenAI 互換 HTTP、および OpenAI Realtime / DashScope WebSocket）と、デスクトップ版の[カスタムエンドポイント](../provider-setup.md#custom-endpoint)にも対応しています。

### 独立テキスト翻訳

> 音声認識モードと自由に組み合わせ可能（Apple ローカル機能や一部のカスタム機能はデスクトップ版のみ）。

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>公式 API</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>プリセット</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>プリセット</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>プリセット</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>プリセット</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>無料公開デモ</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple 翻訳"></picture><br><strong>Apple 翻訳</strong></a><br><sub>Mac ローカル · キー不要</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>ローカルオフライン</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>ローカルオフライン</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>プリセット</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>プリセット</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>プリセット</sub>
    </td>
  </tr>
</table>

**OpenAI / Gemini / xAI Grok / OpenRouter** のテキスト翻訳、**[DeepLX](../provider-setup.md#deeplx)**、**[ChatMock](../provider-setup.md#chatmock)**、および任意の **[OpenAI 互換 API](../provider-setup.md#openai-compatible)** にも対応します。

## 3 ステップで開始

1. **ダウンロードしてインストール**：[Releases](https://github.com/yuxino/mimi/releases/latest) から OS 用のパッケージを取得（macOS 13+ DMG、Windows x64 EXE / ポータブル ZIP、Linux AppImage / DEB）。Android 10+ は[専用ガイド](../../android/README.md#start)を参照。
2. **サービスを設定**：「設定 → モデルとサービス」で対応サービスを選び API キーを保存（対応 Apple シリコン Mac / macOS 26+ では [Apple ローカルサービス](../provider-setup.md#apple-speech)も利用可能）。
3. **字幕を開始**：音源と言語を選び、「字幕」ページでライブ字幕をオンにして動画や配信を再生します。

> クラウドサービスにはご自身の API キーが必要で、利用料がかかる場合があります。取得した音声や認識テキストは選択したサービスに送信されます。権限や表示設定、トラブル解決は[使い方ガイド](../usage.ja.md)と[音声認識エラー](../usage.ja.md#errors)をご覧ください。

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
  <a href="../usage.ja.md">使い方ガイド</a> ·
  <a href="../provider-setup.md#choose">サービス設定</a> ·
  <a href="../../.github/CONTRIBUTING.md">コントリビュート</a> ·
  <a href="../../.github/SECURITY.md">セキュリティ</a> ·
  <a href="https://github.com/yuxino/mimi/issues">問題を報告</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
