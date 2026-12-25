<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Sottotitoli tradotti in tempo reale per video, dirette e lezioni online.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Ultima versione"></a>
    <a href="https://github.com/yuxino/mimi/stargazers"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Download totali"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Stato CI su main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Licenza MIT"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Scarica Mimi</strong></a> · <a href="https://mimi.yuxino.cn/it/">Sito web</a> · <a href="../usage.it.md">Guida utente</a> · <a href="../provider-setup.md#choose">Configurazione servizi</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md"><strong>Italiano</strong></a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a>
  </p>
</div>

<p align="center"><strong>Desktop</strong></p>

<!-- mimi-preview:start -->
![Mimi — dialogo in inglese con sottotitoli in italiano](../assets/readme-preview-it.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/it/?lang=it#android-setup">Visualizza la schermata iniziale di Mimi</a></p>

<p align="center" dir="ltr">
  <img width="648" src="../assets/android/it-overlay.webp" alt="Sottotitoli bilingui in sovrimpressione in orizzontale">
  <img width="164" src="../assets/android/it-style.webp" alt="Impostazioni dello stile dei sottotitoli">
</p>

<p align="center"><em>Le schermate Android provengono da un emulatore Android 15. Entrambe le anteprime usano un dialogo di esempio.</em></p>

## Download

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/macos.svg" height="90" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/windows.svg" height="90" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/linux.svg" height="90" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="../assets/platforms/android.svg" height="90" alt="Android 10+ (APK)"></a>
</p>

[Configurazione servizi](../provider-setup.md#choose) · [Guida utente](../usage.it.md) · [Contribuisci](../../.github/CONTRIBUTING.md) · [Sicurezza](../../.github/SECURITY.md)

## Funzionalità

- **Sottotitoli bilingue dal vivo**: bilingue, solo traduzione o originale, finestra fissa e click-through
- **Audio per singola app**: singola app (macOS / Win 11), singolo flusso (Linux), microfono o entrambi
- **Gratuito e open source.** Per i servizi cloud servono le tue credenziali e possono essere applicati costi in base all’uso. Sui Mac con chip Apple e macOS 26 o successivo, i pacchetti di lingua compatibili consentono il riconoscimento vocale e la traduzione in locale.
- **Il salvataggio dei sottotitoli è disattivato per impostazione predefinita.** Su desktop e Android puoi salvarli ed esportarli in TXT o Markdown. Su desktop anche la registrazione audio è disattivata per impostazione predefinita. L’audio di sistema e quello del microfono condividono un limite di 1 GiB per sessione e si possono esportare in file WAV separati.

## Provider

Due modi semplici per usare Mimi:

- **Traduzione diretta**: `Audio → Originale + Traduzione` con un solo servizio, la via più rapida
- **Riconoscimento + Traduzione**: `Audio → Riconoscimento vocale → Traduzione testo`, abbina liberamente i modelli o mostra solo l’originale

**Servizi vocali**

Seleziona un logo per le istruzioni di configurazione. Le modalità e le lingue disponibili dipendono dal servizio.

<p>
  <a href="../provider-setup.md#openai-realtime"><img src="../assets/providers/openai.svg" height="48" alt="OpenAI"></a>
  <a href="../provider-setup.md#google-gemini"><img src="../assets/providers/gemini.svg" height="48" alt="Google Gemini"></a>
  <a href="../provider-setup.md#xai-grok"><img src="../assets/providers/xai.svg" height="48" alt="xAI Grok"></a>
  <a href="../provider-setup.md#openrouter"><img src="../assets/providers/openrouter.svg" height="48" alt="OpenRouter"></a>
  <a href="../provider-setup.md#azure-openai"><img src="../assets/providers/azure.svg" height="48" alt="Azure OpenAI"></a>
  <a href="../provider-setup.md#alibaba-cloud"><img src="../assets/providers/alibaba-cloud.svg" height="48" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.md#volcano-engine"><img src="../assets/providers/volcano-engine.svg" height="48" alt="Volcano Engine"></a>
  <a href="../provider-setup.md#tencent-cloud"><img src="../assets/providers/tencent-cloud.svg" height="48" alt="Tencent Cloud"></a>
  <a href="../provider-setup.md#baidu-translate"><img src="../assets/providers/baidu-translate.svg" height="48" alt="Baidu Translate"></a>
  <a href="../provider-setup.md#apple-speech"><img src="../assets/providers/apple-speech.svg" height="48" alt="Apple Speech"></a>
</p>

Supporta anche il [riconoscimento personalizzato](../provider-setup.md#custom-recognition) (HTTP compatibile OpenAI: OpenAI / OpenRouter / Groq / SiliconFlow / Faster-Whisper locale, e Realtime / DashScope WS) e gli [endpoint personalizzati](../provider-setup.md#custom-endpoint).

**Traduzione testo** (da abbinare a Riconoscimento + Traduzione)

<p>
  <a href="../provider-setup.md#deepl"><img src="../assets/providers/deepl.svg" height="48" alt="DeepL"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/deepseek.svg" height="48" alt="DeepSeek"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qwen.svg" height="48" alt="Qwen"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/kimi.svg" height="48" alt="Kimi"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/siliconflow.svg" height="48" alt="SiliconFlow"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/index-translate.svg" height="48" alt="Index-Translate"></a>
  <a href="../provider-setup.md#apple-translation"><img src="../assets/providers/apple-translate.svg" height="48" alt="Apple Translate"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/ollama.svg" height="48" alt="Ollama"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/lm-studio.svg" height="48" alt="LM Studio"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/tokenhub.svg" height="48" alt="TokenHub"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qianfan.svg" height="48" alt="Qianfan"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/volcano-ark.svg" height="48" alt="Volcano Ark"></a>
</p>

Supporta anche OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) e qualsiasi [API compatibile OpenAI](../provider-setup.md#openai-compatible).

## Star History

Se Mimi ti è utile, lascia una **Star** per supportarlo!

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
