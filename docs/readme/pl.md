<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Tłumaczone napisy na żywo do filmów, transmisji i zajęć online.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Najnowsze wydanie"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Łączna liczba pobrań"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Status CI w gałęzi main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Licencja MIT"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Pobierz Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Strona internetowa</a> · <a href="../usage.pl.md">Podręcznik użytkownika</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md"><strong>Polski</strong></a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Tłumaczone napisy na żywo bez kolejnej subskrypcji.** Mimi to darmowa alternatywa open source dla płatnych aplikacji do napisów na żywo. Podłącz własne usługi rozpoznawania mowy i tłumaczenia, aby dodawać napisy do filmów, transmisji i zajęć online.

<!-- mimi-preview:start -->
![Mimi — dialog po angielsku z polskimi napisami](../assets/readme-preview-pl.webp)
<!-- mimi-preview:end -->

## Możliwości

- **Czytaj w dwóch językach.** Oglądaj filmy, transmisje i zajęcia online z napisami dwujęzycznymi albo wyświetlaj wyłącznie tłumaczenie lub sam oryginał.
- **Nie zasłaniaj obrazu.** Przesuwaj napisy oraz dostosuj rozmiar i kolor tekstu. Tryb immersyjny ukrywa przyciski sterujące, a przepuszczanie kliknięć pozwala korzystać z aplikacji pod spodem.
- **Wybierz źródło dźwięku.** Na komputerze przechwytuj dźwięk z jednej aplikacji w macOS / Windows 11 lub pojedynczego strumienia odtwarzania w systemie Linux.
- **Zapisz na później.** Na komputerze włącz zapisywanie napisów lub nagrywanie dźwięku, aby eksportować napisy do TXT / Markdown lub dźwięk do WAV. Obie funkcje są domyślnie wyłączone.

## Pierwsze kroki

Usługi chmurowe wymagają własnego klucza API, a dostawca może pobierać opłaty za użycie. Przechwycony dźwięk lub rozpoznany tekst jest wysyłany do wybranej usługi.

Obsługiwane komputery Mac z procesorem Apple Silicon i systemem macOS 26+ mogą również korzystać z [lokalnych usług Apple (po angielsku)](../provider-setup.md#apple-speech) bez kluczy API po pobraniu wymaganych zasobów językowych.

**Rozpoznawanie mowy OpenRouter:** OpenRouter to osobna opcja dostawcy w grupie Usługi w chmurze, z własną ikoną marki obok OpenAI, Gemini, xAI, Azure i innych. Na komputerze i Androidzie jest dostępny w tej grupie. Wpisz swój klucz API OpenRouter; domyślny model to `openai/whisper-1`. Punkt końcowy jest stały: `https://openrouter.ai/api/v1`, a dźwięk jest wysyłany jako JSON w base64 do `/api/v1/audio/transcriptions`. Rozpoznany tekst jest tłumaczony przez osobną usługę tłumaczenia tekstu (dotychczasowy tekstowy preset OpenRouter nadal działa do tłumaczenia).

1. **Pobierz i zainstaluj.** Wybierz pakiet dla swojego systemu na [stronie pobierania](https://github.com/yuxino/mimi/releases/latest): DMG dla macOS 13+ (Apple Silicon lub Intel), EXE dla Windows x64 albo AppImage / DEB dla Linux x86_64. Dla systemu Android 10+ skorzystaj z [instrukcji instalacji (po angielsku)](../../android/README.md#start).
2. **Skonfiguruj usługę.** Otwórz Ustawienia → Modele i usługi, dodaj OpenAI, Gemini, xAI lub inną obsługiwaną usługę, wpisz dane uwierzytelniające i zapisz. [Przewodnik konfiguracji (po angielsku)](../provider-setup.md#choose) wyjaśnia, skąd je wziąć i co wpisać.
3. **Wybierz dźwięk i języki.** Otwórz Dźwięk i języki i wybierz język mowy oraz język tłumaczenia. Domyślnie wybrany jest dźwięk komputera. Wybierz Mikrofon, aby tłumaczyć własną mowę, lub zaznacz oba źródła.
4. **Uruchom napisy.** Włącz Napisy na żywo na stronie Napisy, przyznaj wymagane uprawnienia i odtwórz film, transmisję lub inną treść z mową.

## Potrzebujesz pomocy?

[Podręcznik użytkownika](../usage.pl.md) omawia instalację, uprawnienia, wyświetlanie i zapisywanie. Jeśli napisy się nie pojawiają, zacznij od sekcji [błędów rozpoznawania](../usage.pl.md#errors). Możesz też [zgłosić problem](https://github.com/yuxino/mimi/issues).

## Współtworzenie

Pull requesty i wkład wspomagany przez AI są mile widziane. Na początek zobacz [przewodnik dla współtwórców (po angielsku i chińsku)](../../.github/CONTRIBUTING.md).

<details>
<summary>Współtwórcy i społeczność</summary>

## Współtwórcy

Dziękujemy wszystkim, którzy piszą kod, zgłaszają błędy, testują Mimi lub polecają go innym (๑•̀ㅂ•́)و✧

Szczególne podziękowania dla [@yebuwudong](https://github.com/yebuwudong) za [aplikację na Androida](https://github.com/yuxino/mimi/pull/37) oraz dla [@LLLin000](https://github.com/LLLin000) za [animację napisów](https://github.com/yuxino/mimi/pull/67) i [usprawnienia dźwięku w Windows](https://github.com/yuxino/mimi/pull/89).

Dziękujemy również [@Chtholly000](https://github.com/Chtholly000) za usprawnienie [ciągłych napisów Gemini i planowanej rotacji połączeń](https://github.com/yuxino/Mimi/pull/176).

Dziękujemy [@EmmetZ](https://github.com/EmmetZ) za naprawienie [elementów sterujących nakładki Wayland](https://github.com/yuxino/Mimi/pull/242) oraz dodanie [przechwytywania pojedynczych strumieni odtwarzania w Linuxie](https://github.com/yuxino/Mimi/pull/275) i [ikon aplikacji dla strumieni odtwarzania](https://github.com/yuxino/Mimi/pull/304).

Dziękujemy [@wangmian0](https://github.com/wangmian0) za [wyłączenie trybu myślenia w tłumaczeniu napisów na żywo w DeepSeek](https://github.com/yuxino/Mimi/pull/270).

Dziękujemy [@hubumulity](https://github.com/hubumulity) za [ustawienie liczby widocznych napisów](https://github.com/yuxino/Mimi/pull/303).

Dziękujemy [@ryannyui](https://github.com/ryannyui) za [poprawki kompatybilności grafiki Linux AppImage oraz aktualizację narzędzi budowania](https://github.com/yuxino/Mimi/pull/312).

Dziękujemy [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) za zgłoszenie potrzeby obsługi rozpoznawania mowy OpenRouter i udostępnienie dokumentacji API.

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

[Wszyscy współtwórcy](https://github.com/yuxino/mimi/graphs/contributors)

## Społeczność

Dziękujemy społecznościom [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305) oraz [Eleduck](https://eleduck.com/) za wypróbowanie Mimi, dzielenie się opiniami i polecanie aplikacji.

</details>

[MIT](../../LICENSE) © 2026 yuxino
