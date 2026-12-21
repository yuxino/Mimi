<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Übersetzte Untertitel, während dein Video läuft.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Neueste Version"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Downloads insgesamt"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="CI-Status von main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT-Lizenz"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Mimi herunterladen</strong></a> · <a href="https://mimi.yuxino.cn/de/">Website</a> · <a href="../usage.de.md">Anleitung</a> · <a href="../provider-setup.md#choose">Dienste einrichten</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md"><strong>Deutsch</strong></a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Live übersetzte Untertitel, ohne noch ein Abo.** Mimi ist eine kostenlose Open-Source-Alternative zu kostenpflichtigen Untertitel-Apps. Verbinde deine eigenen Dienste für Spracherkennung und Übersetzung, um Videos, Streams und Onlinekurse mit übersetzten Untertiteln zu verfolgen.

<!-- mimi-preview:start -->
![Mimi — englische Dialoge mit deutschen Untertiteln](../assets/readme-preview-de.webp)
<!-- mimi-preview:end -->

## Kernfunktionen

<table>
  <tr>
    <td width="50%">
      <strong>Zweisprachige Live-Untertitel</strong><br>
      Echtzeit-Untertitel für Videos, Streams und Onlinekurse. Jederzeit zwischen zweisprachig, nur Übersetzung oder nur Original wechseln – mit Sperre und Klick-Durchlass.
    </td>
    <td width="50%">
      <strong>Audio gezielt pro App aufnehmen</strong><br>
      Auf dem Desktop gezielt eine einzelne App (macOS / Windows 11) oder einen Wiedergabestream (Linux) erfassen – oder das Mikrofon, auch beides gleichzeitig.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Eigener Key, kein App-Abo</strong><br>
      Kostenlos und Open Source. Direkt mit Simultanübersetzung starten, Spracherkennung und Textübersetzer frei kombinieren oder auf Apple-Silicon-Macs lokal ohne Key laufen lassen.
    </td>
    <td width="50%">
      <strong>Standardmäßig privat, Notizen nach Bedarf</strong><br>
      Nichts wird ohne dein Zutun gespeichert. Auf dem Desktop kannst du Verlauf oder Audioaufnahme bei Bedarf einschalten, durchsuchen, als TXT / Markdown exportieren oder WAV abspielen.
    </td>
  </tr>
</table>

## Unterstützte Anbieter

Du richtest nur den Dienst ein, den du nutzen möchtest. Ein Klick auf ein Symbol führt zur [Einrichtungsanleitung (Englisch)](../provider-setup.md#choose).

### Spracherkennung & Simultanübersetzung

> **Simultanübersetzung** liefert Original und Übersetzung aus einem Dienst. **Spracherkennung** lässt sich frei mit jedem Textübersetzer unten kombinieren oder nur als Original anzeigen.

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>Live · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>Live · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>Streaming-ASR · MT</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>ASR · Echtzeit · Live</sub>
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
      <a href="../provider-setup.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>Live-Sprachübersetzung</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>Live-Sprachübersetzung</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Mac lokal · Ohne Key</sub>
    </td>
  </tr>
</table>

Unterstützt außerdem **[eigene Spracherkennung](../provider-setup.md#custom-recognition)** (OpenAI-kompatibles HTTP mit Presets für Groq, SiliconFlow und lokales Faster-Whisper sowie OpenAI Realtime / DashScope WebSocket) und [eigene Endpunkte](../provider-setup.md#custom-endpoint) für Cloud-Dienste auf dem Desktop.

### Unabhängige Textübersetzung

> Frei mit Spracherkennungs-Modi kombinierbar (lokale Apple-Dienste und einige benutzerdefinierte Routen nur auf dem Desktop).

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>Offizielle API</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>Schnell-Preset</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>Schnell-Preset</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>Schnell-Preset</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>Schnell-Preset</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>Kostenlose Demo</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Translate"></picture><br><strong>Apple Translate</strong></a><br><sub>Mac lokal · Ohne Key</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>Lokal offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>Lokal offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>Schnell-Preset</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>Schnell-Preset</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>Schnell-Preset</sub>
    </td>
  </tr>
</table>

Unterstützt auch **OpenAI, Gemini, xAI Grok und OpenRouter** für Textübersetzung, **[DeepLX](../provider-setup.md#deeplx)**, **[ChatMock](../provider-setup.md#chatmock)** sowie beliebige **[OpenAI-kompatible Endpunkte](../provider-setup.md#openai-compatible)**.

## In 3 Schritten starten

1. **Herunterladen & installieren**: Passendes Paket unter [Releases](https://github.com/yuxino/mimi/releases/latest) laden (macOS 13+ DMG, Windows x64 EXE / portables ZIP, Linux AppImage / DEB); für Android 10+ siehe [Android-Anleitung](../../android/README.md#start).
2. **Dienst hinzufügen**: Unter **Einstellungen → Modelle & Dienste** einen Anbieter wählen, API-Key speichern – oder auf unterstützten Apple-Silicon-Macs (macOS 26+) [lokale Apple-Dienste](../provider-setup.md#apple-speech) aktivieren.
3. **Untertitel starten**: Audioquelle und Sprachen wählen, **Live-Untertitel** einschalten und Inhalt mit Sprache abspielen.

> Cloud-Dienste benötigen einen eigenen API-Key und können kostenpflichtig sein. Erfasstes Audio oder erkannter Text wird an den gewählten Dienst gesendet. Berechtigungen, Darstellung und Hilfe findest du in der [Anleitung](../usage.de.md) und bei den [Erkennungsfehlern](../usage.de.md#errors).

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
  <a href="../usage.de.md">Anleitung</a> ·
  <a href="../provider-setup.md#choose">Dienste einrichten</a> ·
  <a href="../../.github/CONTRIBUTING.md">Mitwirken</a> ·
  <a href="../../.github/SECURITY.md">Sicherheit</a> ·
  <a href="https://github.com/yuxino/mimi/issues">Problem melden</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
