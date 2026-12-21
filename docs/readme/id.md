<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Subtitel terjemahan langsung untuk video, siaran langsung, dan kelas daring.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Rilis terbaru"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Total unduhan"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Status CI pada main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Lisensi MIT"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Unduh Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Situs web</a> · <a href="../usage.id.md">Panduan pengguna</a> · <a href="../provider-setup.md#choose">Pengaturan layanan</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md"><strong>Bahasa Indonesia</strong></a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Subtitel terjemahan langsung tanpa langganan tambahan.** Mimi adalah alternatif gratis dan sumber terbuka untuk aplikasi subtitel langsung berbayar. Hubungkan layanan pengenalan suara dan terjemahan Anda sendiri untuk menambahkan subtitel pada video, siaran langsung, dan kelas daring.

<!-- mimi-preview:start -->
![Mimi — dialog bahasa Inggris dengan subtitel bahasa Indonesia](../assets/readme-preview-id.webp)
<!-- mimi-preview:end -->

## Fitur Utama

<table>
  <tr>
    <td width="50%">
      <strong>Subtitel dwibahasa langsung</strong><br>
      Subtitel real-time untuk video, siaran langsung, dan kelas daring. Beralih antara dwibahasa, terjemahan saja, atau asli saja kapan saja, dengan kunci jendela dan click-through.
    </td>
    <td width="50%">
      <strong>Tangkap audio per aplikasi</strong><br>
      Di desktop, tangkap audio dari satu aplikasi saja (macOS / Windows 11) atau satu aliran pemutaran (Linux)—atau terjemahkan mikrofon, atau kedua sumber sekaligus.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Bawa API key sendiri, tanpa langganan</strong><br>
      Gratis dan sumber terbuka. Gunakan terjemahan simultan langsung, gabungkan pengenalan suara dengan penerjemah teks pilihan, atau jalankan secara lokal di Mac Apple Silicon.
    </td>
    <td width="50%">
      <strong>Privat secara bawaan, catat bila perlu</strong><br>
      Tidak ada yang disimpan tanpa persetujuan Anda. Di desktop, aktifkan riwayat atau rekaman audio kapan saja untuk mencari, ekspor TXT / Markdown, atau putar ulang WAV.
    </td>
  </tr>
</table>

## Penyedia yang Didukung

Cukup siapkan satu layanan yang ingin digunakan. Klik ikon mana saja untuk membuka [panduan konfigurasi (Inggris)](../provider-setup.md#choose).

### Pengenalan Suara & Terjemahan Langsung

> **Terjemahan langsung** menghasilkan teks asli dan terjemahan dari satu layanan. Mode **pengenalan suara** dapat dipasangkan bebas dengan penerjemah teks di bawah, atau tampilkan teks asli saja.

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>Langsung · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>Langsung · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>ASR streaming · MT</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>ASR · Realtime · Langsung</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#azure-openai"><img src="../../src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>Langsung · ASR</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#alibaba-cloud"><img src="../../src/assets/providers/alibaba-cloud.svg" height="24" alt="Alibaba Cloud"><br><strong>Alibaba Cloud</strong></a><br><sub>Langsung · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#volcano-engine"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Engine"><br><strong>Volcano Engine</strong></a><br><sub>Terjemahan 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>Terjemahan Suara</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>Terjemahan Suara</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Lokal Mac · Tanpa Key</sub>
    </td>
  </tr>
</table>

Juga mendukung **[pengenalan suara kustom](../provider-setup.md#custom-recognition)** (HTTP kompatibel OpenAI dengan preset Groq, SiliconFlow, dan Faster-Whisper lokal, serta WebSocket OpenAI Realtime / DashScope) dan [endpoint kustom](../provider-setup.md#custom-endpoint) di desktop.

### Terjemahan Teks Independen

> Padukan secara bebas dengan mode pengenalan suara (layanan lokal Apple dan beberapa rute kustom khusus desktop).

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>API resmi</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>Preset cepat</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>Preset cepat</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>Preset cepat</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>Preset cepat</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>Demo publik gratis</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Translate"></picture><br><strong>Apple Translate</strong></a><br><sub>Lokal Mac · Tanpa Key</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>Lokal luring</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>Lokal luring</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>Preset cepat</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>Preset cepat</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>Preset cepat</sub>
    </td>
  </tr>
</table>

Mendukung pula terjemahan teks **OpenAI, Gemini, xAI Grok, dan OpenRouter**, **[DeepLX](../provider-setup.md#deeplx)**, **[ChatMock](../provider-setup.md#chatmock)**, serta **[endpoint kompatibel OpenAI](../provider-setup.md#openai-compatible)** apa pun.

## Mulai dalam 3 Langkah

1. **Unduh dan pasang**: pilih paket untuk sistem Anda di [Releases](https://github.com/yuxino/mimi/releases/latest) (macOS 13+ DMG, Windows x64 EXE / ZIP portabel, Linux AppImage / DEB), atau lihat [panduan Android 10+](../../android/README.md#start).
2. **Tambahkan layanan**: buka **Pengaturan → Model & Layanan**, pilih penyedia lalu simpan API key Anda—atau aktifkan [layanan lokal Apple](../provider-setup.md#apple-speech) di Mac Apple Silicon (macOS 26+).
3. **Mulai subtitel**: pilih sumber audio dan bahasa, nyalakan **Subtitel Langsung**, lalu putar konten bersuara.

> Layanan cloud memerlukan API key sendiri dan dapat dikenakan biaya; audio atau teks hasil pengenalan dikirim ke layanan pilihan Anda. Lihat izin dan pemecahan masalah di [panduan pengguna](../usage.id.md) dan [kesalahan pengenalan](../usage.id.md#errors).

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
  <a href="../usage.id.md">Panduan pengguna</a> ·
  <a href="../provider-setup.md#choose">Pengaturan layanan</a> ·
  <a href="../../.github/CONTRIBUTING.md">Berkontribusi</a> ·
  <a href="../../.github/SECURITY.md">Keamanan</a> ·
  <a href="https://github.com/yuxino/mimi/issues">Laporkan masalah</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
