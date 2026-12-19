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
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Mimi downloaden</strong></a> · <a href="https://mimi.yuxino.cn/en/">Website</a> · <a href="../usage.nl.md">Gebruikershandleiding</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md"><strong>Nederlands</strong></a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Live vertaalde ondertitels zonder nóg een abonnement.** Mimi is een gratis, opensource alternatief voor betaalde apps voor live ondertiteling. Koppel je eigen spraakherkennings- en vertaaldiensten om ondertitels toe te voegen aan video’s, streams en online lessen.

<!-- mimi-preview:start -->
![Mimi — Engelse dialoog met Nederlandse ondertitels](../assets/readme-preview-nl.webp)
<!-- mimi-preview:end -->

## Wat je kunt doen

- **Lees beide talen.** Volg video’s, streams en online lessen met tweetalige ondertitels, of toon alleen de vertaling of alleen het origineel.
- **Houd het beeld vrij.** Verplaats de ondertitels en pas tekstgrootte en kleur aan. Immersieve modus verbergt de bedieningselementen en doorklikken laat je de app eronder gewoon gebruiken.
- **Kies wat je wilt horen.** Op desktop neem je audio op van één app op macOS / Windows 11, of van een afzonderlijke afspeelstream op Linux.
- **Bewaar voor later.** Schakel op desktop ondertitelopslag of audio-opname in om TXT / Markdown-ondertitels of WAV-audio te exporteren. Beide staan standaard uit.

## Aan de slag

Clouddiensten vereisen je eigen API-sleutel en de aanbieder kan gebruikskosten in rekening brengen. Opgenomen audio of herkende tekst wordt verzonden naar de dienst die je kiest.

Ondersteunde Macs met Apple silicon op macOS 26+ kunnen na het downloaden van de vereiste taalpakketten ook [lokale Apple-diensten (Engels)](../provider-setup.md#apple-speech) gebruiken zonder API-sleutels.

**OpenRouter-spraakherkenning:** OpenRouter is een aparte aanbiederoptie in de groep Clouddiensten, met een eigen merkpictogram naast OpenAI, Gemini, xAI, Azure en anderen. Op desktop en Android staat deze optie in die groep. Vul je OpenRouter-API-sleutel in; het standaardmodel is `openai/whisper-1`. Het endpoint staat vast op `https://openrouter.ai/api/v1` en audio wordt als base64-JSON naar `/api/v1/audio/transcriptions` gestuurd. De herkende tekst wordt vertaald door een aparte tekstvertaaldienst (de bestaande OpenRouter-tekstvoorinstelling werkt nog steeds voor vertaling).

1. **Downloaden en installeren.** Kies het pakket voor jouw systeem op de [downloadpagina](https://github.com/yuxino/mimi/releases/latest): DMG voor macOS 13+ (Apple silicon of Intel), EXE voor Windows x64 of AppImage / DEB voor Linux x86_64. Volg voor Android 10+ de [installatiehandleiding (Engels)](../../android/README.md#start).
2. **Een dienst instellen.** Open Instellingen → Modellen en diensten, voeg OpenAI, Gemini, xAI of een andere ondersteunde dienst toe, vul je toegangsgegevens in en sla op. De [configuratiehandleiding (Engels)](../provider-setup.md#choose) legt uit waar je die krijgt en wat je moet invullen.
3. **Audio en talen kiezen.** Open Audio en talen en kies de gesproken taal en de vertaaltaal. Computeraudio is standaard geselecteerd. Kies Microfoon om je eigen spraak te vertalen, of selecteer beide bronnen.
4. **Ondertitels starten.** Zet Live ondertitels aan op de pagina Ondertitels, geef de gevraagde machtigingen en speel een video, stream of andere inhoud met spraak af.

## Hulp nodig?

De [gebruikershandleiding](../usage.nl.md) behandelt installatie, machtigingen, weergave en opslaan. Als ondertitels ontbreken, begin dan bij [herkenningsfouten](../usage.nl.md#errors). Je kunt ook [een probleem melden](https://github.com/yuxino/mimi/issues).

## Bijdragen

Pull requests en AI-ondersteunde bijdragen zijn welkom. Bekijk de [bijdragehandleiding (Engels en Chinees)](../../.github/CONTRIBUTING.md) om te beginnen.

<details>
<summary>Bijdragers en community</summary>

## Bijdragers

Bedankt aan iedereen die code schrijft, problemen meldt, Mimi uitprobeert of het deelt (๑•̀ㅂ•́)و✧

Speciale dank aan [@yebuwudong](https://github.com/yebuwudong) voor de [Android-app](https://github.com/yuxino/mimi/pull/37), en aan [@LLLin000](https://github.com/LLLin000) voor de [ondertitelanimatie](https://github.com/yuxino/mimi/pull/67) en [audioverbeteringen voor Windows](https://github.com/yuxino/mimi/pull/89).

Ook bedankt aan [@Chtholly000](https://github.com/Chtholly000) voor het verbeteren van [Gemini’s doorlopende ondertitels en geplande verbindingsrotatie](https://github.com/yuxino/Mimi/pull/176).

Bedankt aan [@EmmetZ](https://github.com/EmmetZ) voor het oplossen van [Wayland-overlaybediening](https://github.com/yuxino/Mimi/pull/242) en het toevoegen van [opname van afzonderlijke afspeelstreams op Linux](https://github.com/yuxino/Mimi/pull/275) en [app-pictogrammen voor afspeelstreams](https://github.com/yuxino/Mimi/pull/304).

Bedankt aan [@wangmian0](https://github.com/wangmian0) voor het [uitschakelen van de denkmodus bij live ondertitelvertaling met DeepSeek](https://github.com/yuxino/Mimi/pull/270).

Bedankt aan [@hubumulity](https://github.com/hubumulity) voor de [instelling voor het aantal zichtbare ondertitels](https://github.com/yuxino/Mimi/pull/303).

Bedankt aan [@ryannyui](https://github.com/ryannyui) voor de [grafische compatibiliteitsoplossingen voor Linux AppImage en de toolchain-upgrade](https://github.com/yuxino/Mimi/pull/312).

Dank aan [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) voor het aanvragen van OpenRouter-spraakherkenning en het delen van de API-documentatie.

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

[Alle bijdragers](https://github.com/yuxino/mimi/graphs/contributors)

## Community

Bedankt aan de mensen bij [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305) en [Eleduck](https://eleduck.com/) voor het uitproberen van Mimi, het delen van feedback en het verder vertellen.

</details>

[MIT](../../LICENSE) © 2026 yuxino
