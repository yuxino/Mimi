<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Sottotitoli tradotti in tempo reale per video, dirette e lezioni online.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Ultima versione"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Download totali"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Stato CI su main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Licenza MIT"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Scarica Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Sito web</a> · <a href="../usage.it.md">Guida utente</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md"><strong>Italiano</strong></a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Sottotitoli tradotti in tempo reale senza un altro abbonamento.** Mimi è un'alternativa gratuita e open source alle app a pagamento per i sottotitoli in diretta. Collega i tuoi servizi di riconoscimento vocale e traduzione per aggiungere sottotitoli a video, dirette e lezioni online.

<!-- mimi-preview:start -->
![Mimi — dialogo in inglese con sottotitoli in italiano](../assets/readme-preview-it.webp)
<!-- mimi-preview:end -->

## Cosa puoi fare

- **Leggi entrambe le lingue.** Segui video, dirette e lezioni online con sottotitoli bilingue, oppure mostra solo la traduzione o solo l'originale.
- **Lascia libera l'immagine.** Sposta i sottotitoli e regola dimensione e colore del testo. La Modalità immersiva nasconde i controlli e la modalità click-through ti permette di usare l'app sottostante.
- **Scegli cosa ascoltare.** Su desktop, cattura l'audio di una singola app su macOS / Windows 11 oppure di un singolo flusso di riproduzione su Linux.
- **Salva per dopo.** Su desktop, attiva il salvataggio dei sottotitoli o la registrazione audio per esportare sottotitoli TXT / Markdown o audio WAV. Entrambe le funzioni sono disattivate per impostazione predefinita.

## Per iniziare

I servizi cloud richiedono una propria chiave API e il fornitore potrebbe addebitare i costi di utilizzo. L'audio catturato o il testo riconosciuto viene inviato al servizio che hai scelto.

I Mac con Apple silicon supportati su macOS 26+ possono anche usare i [servizi locali Apple (in inglese)](../provider-setup.md#apple-speech) senza chiavi API dopo aver scaricato le risorse linguistiche necessarie.

**Riconoscimento vocale OpenRouter:** OpenRouter è un'opzione di fornitore separata nel gruppo Servizi cloud, con la propria icona del marchio accanto a OpenAI, Gemini, xAI, Azure e altri. Su desktop e Android è disponibile in quel gruppo. Inserisci la tua chiave API OpenRouter; il modello predefinito è `openai/whisper-1`. L'endpoint è fisso su `https://openrouter.ai/api/v1` e l'audio viene inviato come JSON in base64 a `/api/v1/audio/transcriptions`. Il testo riconosciuto viene tradotto da un servizio di traduzione testuale separato (il preset testuale OpenRouter esistente continua a funzionare per la traduzione).

1. **Scarica e installa.** Scegli il pacchetto per il tuo sistema dalla [pagina dei download](https://github.com/yuxino/mimi/releases/latest): DMG per macOS 13+ (Apple silicon o Intel), EXE per Windows x64 o AppImage / DEB per Linux x86_64. Per Android 10+, segui la [guida di configurazione (in inglese)](../../android/README.md#start).
2. **Configura un servizio.** Apri Impostazioni → Modelli e servizi, aggiungi OpenAI, Gemini, xAI o un altro servizio supportato, inserisci le credenziali e salva. La [guida alla configurazione (in inglese)](../provider-setup.md#choose) spiega dove ottenerle e cosa inserire.
3. **Scegli audio e lingue.** Apri Audio e lingue e seleziona la lingua parlata e la lingua di traduzione. L'audio del computer è selezionato per impostazione predefinita. Scegli Microfono per tradurre la tua voce, oppure seleziona entrambe le sorgenti.
4. **Avvia i sottotitoli.** Attiva Sottotitoli in diretta nella pagina Sottotitoli, concedi i permessi richiesti e riproduci un video, una diretta o altri contenuti con parlato.

## Serve aiuto?

La [guida utente](../usage.it.md) illustra installazione, permessi, visualizzazione e salvataggio. Se i sottotitoli non compaiono, parti da [errori di riconoscimento](../usage.it.md#errors). Puoi anche [segnalare un problema](https://github.com/yuxino/mimi/issues).

## Contribuire

Pull request e contributi assistiti da IA sono benvenuti. Consulta la [guida ai contributi (in inglese e cinese)](../../.github/CONTRIBUTING.md) per iniziare.

<details>
<summary>Collaboratori e community</summary>

## Collaboratori

Grazie a tutti coloro che scrivono codice, segnalano problemi, provano Mimi o lo condividono (๑•̀ㅂ•́)و✧

Un ringraziamento speciale a [@yebuwudong](https://github.com/yebuwudong) per l'[app Android](https://github.com/yuxino/mimi/pull/37), e a [@LLLin000](https://github.com/LLLin000) per l'[animazione dei sottotitoli](https://github.com/yuxino/mimi/pull/67) e i [miglioramenti audio su Windows](https://github.com/yuxino/mimi/pull/89).

Grazie anche a [@Chtholly000](https://github.com/Chtholly000) per aver migliorato i [sottotitoli continui di Gemini e la rotazione pianificata delle connessioni](https://github.com/yuxino/Mimi/pull/176).

Grazie a [@EmmetZ](https://github.com/EmmetZ) per aver corretto i [controlli overlay di Wayland](https://github.com/yuxino/Mimi/pull/242) e aggiunto la [cattura di singoli flussi di riproduzione su Linux](https://github.com/yuxino/Mimi/pull/275) e le [icone delle applicazioni per i flussi di riproduzione](https://github.com/yuxino/Mimi/pull/304).

Grazie a [@wangmian0](https://github.com/wangmian0) per aver [disattivato la modalità di ragionamento nella traduzione di sottotitoli in diretta con DeepSeek](https://github.com/yuxino/Mimi/pull/270).

Grazie a [@hubumulity](https://github.com/hubumulity) per l'[impostazione del numero di sottotitoli visibili](https://github.com/yuxino/Mimi/pull/303).

Grazie a [@ryannyui](https://github.com/ryannyui) per le [correzioni di compatibilità grafica di Linux AppImage e l'aggiornamento della toolchain](https://github.com/yuxino/Mimi/pull/312).

Grazie a [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) per aver richiesto il riconoscimento vocale OpenRouter e condiviso la documentazione API.

<p>
  <a href="https://github.com/yuxino"><img src="../assets/contributors/yuxino.svg" width="40" height="40" alt="@yuxino"></a>
  <a href="https://github.com/LLLin000"><img src="../assets/contributors/LLLin000.svg" width="40" height="40" alt="@LLLin000"></a>
  <a href="https://github.com/yebuwudong"><img src="../assets/contributors/yebuwudong.svg" width="40" height="40" alt="@yebuwudong"></a>
  <a href="https://github.com/Chtholly000"><img src="../assets/contributors/Chtholly000.svg" width="40" height="40" alt="@Chtholly000"></a>
  <a href="https://github.com/inhome"><img src="../assets/contributors/inhome.svg" width="40" height="40" alt="@inhome"></a>
  <a href="https://github.com/EmmetZ"><img src="../assets/contributors/EmmetZ.svg" width="40" height="40" alt="@EmmetZ"></a>
  <a href="https://github.com/wangmian0"><img src="../assets/contributors/wangmian0.svg" width="40" height="40" alt="@wangmian0"></a>
  <a href="https://github.com/hubumulity"><img src="../assets/contributors/hubumulity.svg" width="40" height="40" alt="@hubumulity"></a>
  <a href="https://github.com/ryannyui"><img src="../assets/contributors/ryannyui.svg" width="40" height="40" alt="@ryannyui"></a>
  <a href="https://github.com/djdjfjfkeocj"><img src="../assets/contributors/djdjfjfkeocj.svg" width="40" height="40" alt="@djdjfjfkeocj"></a>
</p>

[Tutti i collaboratori](https://github.com/yuxino/mimi/graphs/contributors)

## Community

Grazie alle persone di [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305) ed [Eleduck](https://eleduck.com/) per aver provato Mimi, condiviso feedback e fatto passaparola.

</details>

[MIT](../../LICENSE) © 2026 yuxino
