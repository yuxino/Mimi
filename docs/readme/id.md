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
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Unduh Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Situs web</a> · <a href="../usage.id.md">Panduan pengguna</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md"><strong>Bahasa Indonesia</strong></a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Subtitel terjemahan langsung tanpa langganan tambahan.** Mimi adalah alternatif gratis dan sumber terbuka untuk aplikasi subtitel langsung berbayar. Hubungkan layanan pengenalan suara dan terjemahan Anda sendiri untuk menambahkan subtitel pada video, siaran langsung, dan kelas daring.

<!-- mimi-preview:start -->
![Mimi — dialog bahasa Inggris dengan subtitel bahasa Indonesia](../assets/readme-preview-id.webp)
<!-- mimi-preview:end -->

## Yang bisa Anda lakukan

- **Baca kedua bahasa.** Ikuti video, siaran langsung, dan kelas daring dengan subtitel dwibahasa, atau tampilkan hanya terjemahan maupun teks aslinya saja.
- **Tetap lihat gambar dengan jelas.** Pindahkan posisi subtitel serta atur ukuran dan warna teks. Mode Imersif menyembunyikan kontrol, dan mode klik tembus memungkinkan Anda tetap mengoperasikan aplikasi di bawahnya.
- **Pilih audio yang ingin didengar.** Di desktop, tangkap audio dari satu aplikasi di macOS / Windows 11, atau satu aliran pemutaran tersendiri di Linux.
- **Simpan untuk nanti.** Di desktop, aktifkan penyimpanan subtitel atau perekaman audio untuk mengekspor subtitel TXT / Markdown atau audio WAV. Keduanya nonaktif secara bawaan.

## Mulai cepat

Layanan cloud memerlukan kunci API Anda sendiri dan penyedia layanan mungkin mengenakan biaya pemakaian. Audio yang ditangkap atau teks yang dikenali akan dikirim ke layanan yang Anda pilih.

Mac dengan Apple silicon yang didukung pada macOS 26+ juga dapat menggunakan [layanan lokal Apple (bahasa Inggris)](../provider-setup.md#apple-speech) tanpa kunci API setelah mengunduh sumber daya bahasa yang diperlukan.

**Pengenalan suara OpenRouter:** OpenRouter adalah opsi penyedia terpisah di grup Layanan cloud, dengan ikon mereknya sendiri bersama OpenAI, Gemini, xAI, Azure, dan lainnya. Di desktop dan Android, opsi ini ada di grup tersebut. Masukkan kunci API OpenRouter Anda; model bawaannya `openai/whisper-1`. Endpoint ditetapkan ke `https://openrouter.ai/api/v1`, dan audio dikirim sebagai JSON base64 ke `/api/v1/audio/transcriptions`. Teks yang dikenali diterjemahkan oleh layanan terjemahan teks terpisah (preset teks OpenRouter yang sudah ada tetap dapat dipakai untuk terjemahan).

1. **Unduh dan pasang.** Pilih paket untuk sistem Anda di [halaman unduhan](https://github.com/yuxino/mimi/releases/latest): DMG untuk macOS 13+ (Apple silicon atau Intel), EXE untuk Windows x64, atau AppImage / DEB untuk Linux x86_64. Untuk Android 10+, ikuti [panduan pemasangan (bahasa Inggris)](../../android/README.md#start).
2. **Siapkan layanan.** Buka Pengaturan → Model & Layanan, tambahkan OpenAI, Gemini, xAI, atau layanan lain yang didukung, masukkan kredensialnya, lalu simpan. [Panduan penyiapan (bahasa Inggris)](../provider-setup.md#choose) menjelaskan cara mendapatkannya dan apa yang harus diisi.
3. **Pilih audio dan bahasa.** Buka Audio & Bahasa lalu pilih bahasa lisan dan bahasa terjemahan. Audio komputer dipilih secara bawaan. Pilih Mikrofon untuk menerjemahkan suara Anda sendiri, atau pilih kedua sumber.
4. **Mulai subtitel.** Aktifkan Subtitel Langsung di halaman Subtitel, berikan izin yang diminta, lalu putar video, siaran langsung, atau konten bersuara lainnya.

## Butuh bantuan?

[Panduan pengguna](../usage.id.md) mencakup pemasangan, izin, tampilan, dan penyimpanan. Jika subtitel tidak muncul, mulai dari bagian [kesalahan pengenalan](../usage.id.md#errors). Anda juga dapat [melaporkan masalah](https://github.com/yuxino/mimi/issues).

## Berkontribusi

Pull request dan kontribusi berbantuan AI sangat diterima. Lihat [panduan kontribusi (bahasa Inggris dan Tionghoa)](../../.github/CONTRIBUTING.md) untuk memulai.

<details>
<summary>Kontributor dan komunitas</summary>

## Kontributor

Terima kasih kepada semua orang yang menulis kode, melaporkan masalah, mencoba Mimi, atau membagikannya (๑•̀ㅂ•́)و✧

Terima kasih khusus kepada [@yebuwudong](https://github.com/yebuwudong) atas [aplikasi Android](https://github.com/yuxino/mimi/pull/37), serta [@LLLin000](https://github.com/LLLin000) atas [animasi subtitel](https://github.com/yuxino/mimi/pull/67) dan [peningkatan audio Windows](https://github.com/yuxino/mimi/pull/89).

Terima kasih juga kepada [@Chtholly000](https://github.com/Chtholly000) yang telah meningkatkan [subtitel berkelanjutan Gemini dan rotasi koneksi terencana](https://github.com/yuxino/Mimi/pull/176).

Terima kasih kepada [@EmmetZ](https://github.com/EmmetZ) yang telah memperbaiki [kontrol overlay Wayland](https://github.com/yuxino/Mimi/pull/242) serta menambahkan [penangkapan aliran pemutaran individual di Linux](https://github.com/yuxino/Mimi/pull/275) dan [ikon aplikasi untuk aliran pemutaran](https://github.com/yuxino/Mimi/pull/304).

Terima kasih kepada [@wangmian0](https://github.com/wangmian0) yang telah [menonaktifkan mode berpikir pada terjemahan subtitel langsung DeepSeek](https://github.com/yuxino/Mimi/pull/270).

Terima kasih kepada [@hubumulity](https://github.com/hubumulity) atas [pengaturan jumlah subtitel yang ditampilkan](https://github.com/yuxino/Mimi/pull/303).

Terima kasih kepada [@ryannyui](https://github.com/ryannyui) atas [perbaikan kompatibilitas grafis Linux AppImage dan pembaruan toolchain](https://github.com/yuxino/Mimi/pull/312).

Terima kasih kepada [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) yang meminta pengenalan suara OpenRouter dan membagikan dokumentasi API.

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

[Semua kontributor](https://github.com/yuxino/mimi/graphs/contributors)

## Komunitas

Terima kasih kepada teman-teman di [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305), dan [Eleduck](https://eleduck.com/) yang telah mencoba Mimi, berbagi masukan, dan ikut menyebarkannya.

</details>

[MIT](../../LICENSE) © 2026 yuxino
