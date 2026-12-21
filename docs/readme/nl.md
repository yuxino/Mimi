<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Live vertaalde ondertitels voor video’s, streams en online lessen.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Nieuwste versie"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Totaal aantal downloads"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="CI-status op main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT-licentie"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Mimi downloaden</strong></a> · <a href="https://mimi.yuxino.cn/en/">Website</a> · <a href="../usage.nl.md">Gebruikershandleiding</a> · <a href="../provider-setup.md#choose">Diensten instellen</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md"><strong>Nederlands</strong></a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Live vertaalde ondertitels zonder nóg een abonnement.** Mimi is een gratis, opensource alternatief voor betaalde apps voor live ondertiteling. Koppel je eigen spraakherkennings- en vertaaldiensten om ondertitels toe te voegen aan video’s, streams en online lessen.

<!-- mimi-preview:start -->
![Mimi — Engelse dialoog met Nederlandse ondertitels](../assets/readme-preview-nl.webp)
<!-- mimi-preview:end -->

## Kernfuncties

<table>
  <tr>
    <td width="50%">
      <strong>Tweetalige live ondertitels</strong><br>
      Realtime ondertitels voor video’s, streams en online lessen. Schakel op elk moment tussen tweetalig, alleen vertaling of alleen origineel, met vergrendeling en doorklikken.
    </td>
    <td width="50%">
      <strong>Audio per app opnemen</strong><br>
      Op desktop luister je gericht naar één app (macOS / Windows 11) of één afspeelstream (Linux) — of naar je microfoon, of beide bronnen tegelijk.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Eigen sleutel, geen abonnement</strong><br>
      Gratis en open source. Gebruik directe simultaanvertaling, combineer spraakherkenning vrij met tekstvertaling of draai lokaal op Apple Silicon-Macs zonder API-sleutel.
    </td>
    <td width="50%">
      <strong>Standaard privé, notities op verzoek</strong><br>
      Niets wordt opgeslagen tenzij jij het aanzet. Op desktop schakel je geschiedenis of audio-opname naar wens in om te zoeken, TXT / Markdown te exporteren of WAV af te spelen.
    </td>
  </tr>
</table>

## Ondersteunde aanbieders

Je hoeft alleen de dienst in te stellen die je wilt gebruiken. Klik op een pictogram voor de [instelgids (Engels)](../provider-setup.md#choose).

### Spraakherkenning & live vertaling

> **Live vertaling** levert origineel en vertaling vanuit één dienst. **Spraakherkenning** combineer je vrij met elke tekstvertaler hieronder, of gebruik je voor alleen originele ondertitels.

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>Live · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>Live · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>Streaming ASR · MT</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>ASR · Realtime · Live</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#azure-openai"><img src="../../src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>Live · ASR</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#alibaba-cloud"><img src="../../src/assets/providers/alibaba-cloud.svg" height="24" alt="Alibaba Cloud"><br><strong>Alibaba Cloud</strong></a><br><sub>Live · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#volcano-engine"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Engine"><br><strong>Volcano Engine</strong></a><br><sub>Live Translate 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>Live spraakvertaling</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>Live spraakvertaling</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Mac lokaal · Geen sleutel</sub>
    </td>
  </tr>
</table>

Ondersteunt ook **[aangepaste spraakherkenning](../provider-setup.md#custom-recognition)** (OpenAI-compatibele HTTP met presets voor Groq, SiliconFlow en lokale Faster-Whisper, plus OpenAI Realtime / DashScope WebSocket) en [aangepaste endpoints](../provider-setup.md#custom-endpoint) op desktop.

### Onafhankelijke tekstvertaling

> Vrij te combineren met spraakherkenning (lokale Apple-diensten en enkele aangepaste routes zijn alleen voor desktop).

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>Officiële API</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>Snelle preset</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>Snelle preset</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>Snelle preset</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>Snelle preset</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>Gratis publieke demo</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Translate"></picture><br><strong>Apple Translate</strong></a><br><sub>Mac lokaal · Geen sleutel</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>Lokaal offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>Lokaal offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>Snelle preset</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>Snelle preset</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>Snelle preset</sub>
    </td>
  </tr>
</table>

Ondersteunt ook **OpenAI, Gemini, xAI Grok en OpenRouter** voor tekstvertaling, **[DeepLX](../provider-setup.md#deeplx)**, **[ChatMock](../provider-setup.md#chatmock)** en elk **[OpenAI-compatibel endpoint](../provider-setup.md#openai-compatible)**.

## In 3 stappen aan de slag

1. **Downloaden en installeren**: kies het pakket voor jouw systeem bij [Releases](https://github.com/yuxino/mimi/releases/latest) (macOS 13+ DMG, Windows x64 EXE / portable ZIP, Linux AppImage / DEB); voor Android 10+ zie de [installatiegids](../../android/README.md#start).
2. **Dienst toevoegen**: open **Instellingen → Modellen & Diensten**, kies een aanbieder en sla je API-sleutel op — of schakel [lokale Apple-diensten](../provider-setup.md#apple-speech) in op Apple Silicon-Macs (macOS 26+).
3. **Ondertitels starten**: kies je audiobron en talen, zet **Live ondertitels** aan en speel inhoud met spraak af.

> Clouddiensten vereisen een eigen API-sleutel en kunnen kosten in rekening brengen; vastgelegde audio of herkende tekst wordt naar de gekozen dienst gestuurd. Zie de [gebruikershandleiding](../usage.nl.md) en [herkenningsfouten](../usage.nl.md#errors) voor machtigingen en probleemoplossing.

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
  <a href="../usage.nl.md">Gebruikershandleiding</a> ·
  <a href="../provider-setup.md#choose">Diensten instellen</a> ·
  <a href="../../.github/CONTRIBUTING.md">Bijdragen</a> ·
  <a href="../../.github/SECURITY.md">Beveiliging</a> ·
  <a href="https://github.com/yuxino/mimi/issues">Probleem melden</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
