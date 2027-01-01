<div align="center">
  <a href="https://github.com/yuxino/Mimi/blob/3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png" width="96" alt="Mimi"></a>
  <h1>Mimi</h1>
  <p>Sottotitoli tradotti in tempo reale per video, dirette e lezioni online.</p>
  <p><a href="https://mimi.yuxino.cn/it/">Sito web</a> · <a href="https://github.com/yuxino/mimi/releases/latest"><strong>Scarica Mimi</strong></a> · <a href="../usage.it.md">Guida utente</a> · <a href="../provider-setup.md#choose">Configurazione servizi (inglese)</a></p>
  <p>
    <a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <strong>Italiano</strong> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a> · <a href="ms.md">Bahasa Melayu</a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Ultima versione"></a>
    <a href="https://github.com/yuxino/mimi"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Download totali"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Stato CI su main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Licenza MIT"></a>
  </p>
</div>

<p align="center"><strong>Desktop</strong></p>

<!-- mimi-preview:start -->
[![Mimi — dialogo in inglese con sottotitoli in italiano](https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/readme-preview-it.webp)](../assets/readme-preview-it.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/it/?lang=it#android-setup">Visualizza la schermata iniziale di Mimi</a></p>

<p align="center" dir="ltr">
  <a href="../assets/android/it-overlay.webp"><img width="648" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/it-overlay.webp" alt="Sottotitoli bilingui in sovrimpressione in orizzontale"></a>
  <a href="../assets/android/it-style.webp"><img width="164" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/it-style.webp" alt="Impostazioni dello stile dei sottotitoli"></a>
</p>

<p align="center"><em>Le schermate Android provengono da un emulatore Android 15. Entrambe le anteprime usano un dialogo di esempio.</em></p>

## Download

<p align="center" dir="ltr">
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/macos.svg" width="144" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/windows.svg" width="144" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/linux.svg" width="144" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/android.svg" width="144" alt="Android 10+ (APK)"></a>
</p>

[Contribuisci](../../.github/CONTRIBUTING.md) · [Sicurezza](../../.github/SECURITY.md)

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

Supporta anche il [riconoscimento personalizzato](../provider-setup.md#custom-recognition) (HTTP compatibile OpenAI: OpenAI / OpenRouter / Groq / SiliconFlow / Faster-Whisper locale, e Realtime / DashScope WS) e gli [endpoint personalizzati](../provider-setup.md#custom-endpoint).

**Traduzione testo** (da abbinare a Riconoscimento + Traduzione)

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

Supporta anche OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) e qualsiasi [API compatibile OpenAI](../provider-setup.md#openai-compatible).

## Strumenti della community

[Mimi Companion](https://github.com/Zou-Zhongyuan/mimi-companion) è un progetto indipendente di [@Zou-Zhongyuan](https://github.com/Zou-Zhongyuan). Sui Mac con chip Apple puoi trascrivere l’audio in locale con MLX-Whisper e organizzare i sottotitoli e le registrazioni per corso. [Configurazione e privacy](../provider-setup.md#mlx-whisper)

## Star History

Se Mimi ti è utile, lascia una **Star** per supportarlo!

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
