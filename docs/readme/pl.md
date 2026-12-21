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
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Pobierz Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Strona internetowa</a> · <a href="../usage.pl.md">Podręcznik użytkownika</a> · <a href="../provider-setup.md#choose">Konfiguracja usług</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md"><strong>Polski</strong></a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Tłumaczone napisy na żywo bez kolejnej subskrypcji.** Mimi to darmowa alternatywa open source dla płatnych aplikacji do napisów na żywo. Podłącz własne usługi rozpoznawania mowy i tłumaczenia, aby dodawać napisy do filmów, transmisji i zajęć online.

<!-- mimi-preview:start -->
![Mimi — dialog po angielsku z polskimi napisami](../assets/readme-preview-pl.webp)
<!-- mimi-preview:end -->

## Najważniejsze funkcje

<table>
  <tr>
    <td width="50%">
      <strong>Dwujęzyczne napisy na żywo</strong><br>
      Napisy w czasie rzeczywistym dla filmów, transmisji i zajęć online. Przełączaj tryb dwujęzyczny, samo tłumaczenie lub oryginał, blokuj okno i klikaj przez nakładkę.
    </td>
    <td width="50%">
      <strong>Przechwytywanie dźwięku wybranej aplikacji</strong><br>
      Na komputerze nasłuchuj jednej aplikacji (macOS / Windows 11) lub pojedynczego strumienia (Linux) — albo mikrofonu, lub obu źródeł jednocześnie.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Własny klucz, bez abonamentu</strong><br>
      Darmowa i otwarta aplikacja. Korzystaj z tłumaczenia symultanicznego, dowolnie łącz rozpoznawanie mowy z tłumaczem tekstu lub działaj lokalnie na Macu Apple Silicon.
    </td>
    <td width="50%">
      <strong>Prywatnie domyślnie, notatki na życzenie</strong><br>
      Nic nie jest zapisywane bez Twojej zgody. Na komputerze możesz włączyć historię lub nagrywanie, przeszukiwać ją, eksportować TXT / Markdown i odtwarzać WAV.
    </td>
  </tr>
</table>

## Obsługiwani dostawcy

Wystarczy skonfigurować jedną usługę, z której chcesz korzystać. Kliknij ikonę, aby otworzyć [przewodnik konfiguracji (ang.)](../provider-setup.md#choose).

### Rozpoznawanie mowy i tłumaczenie na żywo

> **Tłumaczenie symultaniczne** zwraca oryginał i tłumaczenie z jednej usługi. Tryby **rozpoznawania mowy** można dowolnie łączyć z tłumaczami tekstu poniżej lub używać tylko dla oryginału.

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>Na żywo · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>Na żywo · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>Strumieniowy ASR · MT</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>ASR · Realtime · Na żywo</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#azure-openai"><img src="../../src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>Na żywo · ASR</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#alibaba-cloud"><img src="../../src/assets/providers/alibaba-cloud.svg" height="24" alt="Alibaba Cloud"><br><strong>Alibaba Cloud</strong></a><br><sub>Na żywo · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#volcano-engine"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Engine"><br><strong>Volcano Engine</strong></a><br><sub>Symultaniczne 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>Tłumaczenie mowy</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>Tłumaczenie mowy</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Lokalnie Mac · Bez klucza</sub>
    </td>
  </tr>
</table>

Obsługuje też **[własne rozpoznawanie mowy](../provider-setup.md#custom-recognition)** (HTTP zgodne z OpenAI z presetami Groq, SiliconFlow i lokalnego Faster-Whisper oraz WebSocket OpenAI Realtime / DashScope) i [własne punkty końcowe](../provider-setup.md#custom-endpoint) na komputerze.

### Niezależne tłumaczenie tekstu

> Dowolnie łącz z trybami rozpoznawania mowy (lokalne usługi Apple i część własnych tras działają tylko na komputerze).

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>Oficjalne API</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>Szybki preset</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>Szybki preset</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>Szybki preset</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>Szybki preset</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>Darmowe publiczne demo</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Translate"></picture><br><strong>Apple Translate</strong></a><br><sub>Lokalnie Mac · Bez klucza</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>Lokalnie offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>Lokalnie offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>Szybki preset</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>Szybki preset</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>Szybki preset</sub>
    </td>
  </tr>
</table>

Obsługuje również tłumaczenie tekstu **OpenAI, Gemini, xAI Grok i OpenRouter**, **[DeepLX](../provider-setup.md#deeplx)**, **[ChatMock](../provider-setup.md#chatmock)** oraz dowolny **[endpoint zgodny z OpenAI](../provider-setup.md#openai-compatible)**.

## Start w 3 krokach

1. **Pobierz i zainstaluj**: wybierz pakiet dla swojego systemu w [Releases](https://github.com/yuxino/mimi/releases/latest) (macOS 13+ DMG, Windows x64 EXE / przenośny ZIP, Linux AppImage / DEB); dla Androida 10+ zobacz [instrukcję](../../android/README.md#start).
2. **Dodaj usługę**: otwórz **Ustawienia → Modele i usługi**, wybierz dostawcę i zapisz klucz API — albo włącz [lokalne usługi Apple](../provider-setup.md#apple-speech) na Macu Apple Silicon (macOS 26+).
3. **Włącz napisy**: wybierz źródło dźwięku i języki, włącz **Napisy na żywo** i odtwórz materiał z mową.

> Usługi w chmurze wymagają własnego klucza API i mogą być płatne; przechwycony dźwięk lub rozpoznany tekst trafia do wybranej usługi. Uprawnienia i rozwiązywanie problemów znajdziesz w [podręczniku użytkownika](../usage.pl.md) i sekcji [błędów rozpoznawania](../usage.pl.md#errors).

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
  <a href="../usage.pl.md">Podręcznik użytkownika</a> ·
  <a href="../provider-setup.md#choose">Konfiguracja usług</a> ·
  <a href="../../.github/CONTRIBUTING.md">Współtworzenie</a> ·
  <a href="../../.github/SECURITY.md">Bezpieczeństwo</a> ·
  <a href="https://github.com/yuxino/mimi/issues">Zgłoś problem</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
