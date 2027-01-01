# Menggunakan Mimi

[Kembali ke README](readme/id.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

Tautan aktivasi, bidang kredensial, dan model saat ini ada di [panduan penyiapan layanan (bahasa Inggris)](provider-setup.md#services).

Yang Anda butuhkan:

- [Memasang dan memperbarui](#start)
- [Tampilan subtitel](#subtitles)
- [Audio dan sesi tersimpan](#saving)
- [Kesalahan pengenalan](#errors)

Versi lama menyebut Model & Layanan sebagai «Ucapan & Terjemahan».

<a id="start"></a>

## Memasang dan memperbarui

**Android 10+** · Pilih layanan suara di **Layanan** dan simpan pengaturannya. Lalu pilih input audio dan bahasa di **Subtitle**. [Panduan Android (bahasa Inggris)](../android/README.md#start)

**macOS · Windows · Linux**

1. Unduh DMG Apple silicon atau Intel untuk macOS, EXE, MSI, atau ZIP portabel untuk Windows x64, atau .deb / AppImage untuk Linux x86_64 dari [rilis terbaru](https://github.com/yuxino/mimi/releases/latest), atau bangun dari kode sumber.
2. <a id="desktop-service"></a>Buka Pengaturan → Model & Layanan, tambahkan konfigurasi, masukkan kredensial yang diminta layanan, lalu simpan. Pilih bahasa pengenalan dan bahasa terjemahan.
3. Putar sesuatu dan aktifkan Subtitel Langsung di Subtitel. Anda juga bisa memulai dari menu asli ikon mimi di bilah menu atau baki. Di macOS 14.2+, menangkap Semua aplikasi atau satu aplikasi mendukung Hanya rekaman audio sistem. Izin layar yang sudah diberikan dipakai kembali tanpa permintaan terpisah hanya untuk audio. macOS 13–14.1 memerlukan Rekaman Layar dan Audio Sistem.

Ikon baki memakai menu sistem untuk mulai atau berhenti subtitel, mode tampilan, Pengaturan, dan Keluar; di macOS juga ada Tampilkan di Dock. Atur layanan, bahasa, kunci, dan Mode Imersif di Pengaturan. Mac yang didukung dapat memakai pengenalan ucapan lokal Apple yang gratis tanpa kunci API; siapkan sumber daya bahasanya dan pilih terjemahan teks secara terpisah.

Layanan cloud membutuhkan kredensial API Anda sendiri; pemakaian dapat dikenai biaya. Kredensial desktop disimpan dalam berkas teks pribadi yang dilindungi izin berkas lokal.

Di macOS, salinan penginstal Windows, dan AppImage Linux, buka Pengaturan → Umum → Pembaruan Perangkat Lunak. Mimi mengunduh pembaruan dengan progres, lalu membiarkan Anda memasangnya. Windows membuka kembali Mimi setelah selesai; macOS dan AppImage Linux menawarkan tindakan terpisah untuk memulai ulang dan menyelesaikan pembaruan. Versi sebelum v1.3.8 perlu satu pemasangan manual agar pembaruan dalam aplikasi aktif.

Lihat [penyiapan layanan ucapan dan parameter bahasa (bahasa Inggris)](speech-language-setup.md#english) untuk contoh WebSocket kustom, deteksi otomatis versus petunjuk, dan rentang bahasa tiap integrasi.

### Platform

- macOS 13+ (Apple silicon dan Intel): pilih `_aarch64.dmg` untuk Apple silicon atau `_x64.dmg` untuk Intel. Paket Intel tersedia sejak v1.4.4; pemeriksaan bangun dan penandatanganan lulus, tetapi perilaku tangkapan dan izin di perangkat Intel belum diverifikasi. Penginstal DMG tidak dinotariskan Apple. Jika peluncuran pertama diblokir, pilih Tetap Buka di Pengaturan Sistem → Privasi & Keamanan. Saat meningkatkan dari versi lama, baca catatan izin di bawah.
- Windows x64: tersedia penginstal EXE / MSI pratinjau tanpa tanda tangan dan, sejak v1.4.3, ZIP portabel; SmartScreen dapat memperingatkan. Ekstrak `mimi_<version>_x64-portable.zip` dan jalankan `mimi.exe` tanpa memasang. WebView2 harus sudah terpasang (biasanya ada di Windows 11). ZIP tidak memindahkan pengaturan, kredensial, atau berkas ekspor ke foldernya; pengaturan dan kredensial pribadi tetap di direktori pengguna aplikasi, dan ekspor tetap di tempat Anda menyimpannya. Perbarui salinan ini dengan menutup Mimi lalu menggantinya dengan ZIP baru dari Releases. Versi portabel tidak menjalankan pembaru penginstal di dalam aplikasi.

- Linux x86_64 pratinjau (dasar Ubuntu 22.04+): gunakan paket `.deb` atau AppImage. Memerlukan PulseAudio atau PipeWire dengan `pipewire-pulse`, perangkat keluaran bawaan yang berfungsi, dan akses ke berkas kredensial pribadi. Secara bawaan, audio sistem memakai monitor keluaran saat ini; Anda juga dapat memilih satu aliran pemutaran. Mulai ulang sesi setelah mengubah perangkat keluaran bawaan. X11 disarankan; kompositor Wayland dapat membatasi posisi, selalu di atas, dan klik tembus. Untuk pintasan Wayland, gunakan perintah yang ditampilkan di Pengaturan untuk membuat pintasan sistem. Gunakan Pengaturan jika desktop tidak menampilkan ikon baki. Minimalkan agar subtitel tetap berjalan; menutupnya keluar dari Mimi di Linux. Paket Linux ARM64 tidak disediakan. Lihat [penyiapan dan verifikasi Linux (bahasa Inggris)](development/linux.md).

### Izin audio sistem di macOS

Untuk Semua aplikasi dan aplikasi yang dipilih, di macOS 14.2+, pemasangan baru meminta Hanya rekaman audio sistem. Untuk beralih dari pemasangan yang ada, keluar dari Mimi, hapus atau nonaktifkan entri Rekaman Layar dan Audio Sistem di Pengaturan Sistem → Privasi & Keamanan, buka lagi Mimi, lalu mulai subtitel. Izinkan Hanya rekaman audio sistem saat diminta, atau aktifkan Mimi di bagian itu. Mulai ulang Mimi jika macOS memintanya. Peralihan ini opsional; otorisasi layar yang ada tetap berfungsi. Jika izin audio tidak ada, buka halaman privasi sistem dari pesan kesalahan, izinkan Mimi, ikuti petunjuk mulai ulang sistem, lalu coba lagi.

### Izin macOS setelah pembaruan

Alur rilis mengharuskan satu sertifikat yang ditandatangani sendiri dan tetap untuk semua build macOS. Rilis sampai v1.4.1 memakai tanda tangan ad hoc yang berubah setiap build; memasang rilis pertama dengan identitas tetap dapat meminta satu izin rekaman baru. Perubahan sumber ini tidak mengubah aplikasi yang sudah terpasang. Penandatanganan tetap mencegah identitas berubah menurut build; tidak menjanjikan bahwa macOS tidak akan pernah meminta persetujuan lagi. Menghapus sertifikat penandatanganan lokal tidak mengubah identitas aplikasi terpasang dan tidak memperbaiki hal ini. Simpan aplikasi rilis di `/Applications/mimi.app`; gunakan `/Applications/mimi-dev.app` untuk pengembangan. Setiap aplikasi menyimpan pin penandatanganan dan otorisasi rekamannya sendiri; build pengembangan tidak boleh mewarisi identitas aplikasi rilis yang berubah.

Rekaman sudah diaktifkan, tetapi Mimi masih melaporkan izin ditolak: terlebih dahulu keluar dan buka lagi Mimi, lalu ikuti permintaan biasa. Jika tangkapan masih ditolak:

1. Keluar dari aplikasi yang terpengaruh. Di Pengaturan Sistem → Privasi & Keamanan → Rekaman Layar dan Audio Sistem (label berbeda menurut versi macOS), pilih dan hapus hanya entri lamanya: **mimi** untuk aplikasi rilis atau **mimi-dev** untuk pengembangan.
2. Gunakan + untuk menambahkan `/Applications/mimi.app` atau `/Applications/mimi-dev.app` yang sesuai, aktifkan izinnya, dan selesaikan sendiri autentikasi sistem. Biarkan aplikasi Mimi yang lain dan entri yang tidak terkait.
3. Buka lagi aplikasi yang sama, mulai subtitel dengan pintasan atau kontrol Mulai, dan putar audio yang berisi ucapan untuk memastikan subtitel benar-benar muncul. Sakelar yang aktif saja tidak membuktikan pemulihan.

Ini menghapus otorisasi rekaman lama, bukan sertifikat atau kunci API. Jika satu percobaan tidak membantu, berhenti mengulang pengaturan ulang dan [laporkan kesalahan](https://github.com/yuxino/mimi/issues), termasuk versi macOS dan Mimi serta sumber pemasangan. Jangan sertakan kunci API atau teks subtitel.

Kredensial desktop disimpan dalam berkas teks pribadi yang dilindungi izin berkas. Kredensial sistem yang lama diimpor sekali dan dihapus setelah salinan tersimpan diverifikasi. Impor itu dapat membutuhkan otorisasi penyimpanan lama; setelah selesai, beralih, menyimpan, dan memperbarui hanya memakai berkas. Kredensial lokal yang hilang atau rusak tidak kembali ke Keychain. Permintaan `codesign` untuk kunci pribadi penandatanganan adalah permintaan terpisah saat membangun.

## Konfigurasi layanan

Setiap konfigurasi layanan desktop dapat mengingat pasangan bahasa pengenalan dan terjemahan. Aktifkan konfigurasi dan pilih bahasa, lalu buka detailnya di Pengaturan → Model & Layanan dan gunakan **Ingat bahasa saat ini**. Untuk mengubah atau menghapus pasangan tersimpan, gunakan secara eksplisit **Perbarui ke bahasa saat ini** atau **Hapus pasangan tersimpan**.

Beralih ke atau menerapkan ulang konfigurasi memulihkan pasangan tersimpannya. Perubahan bahasa sementara tidak menimpanya. Kontrol mengambang menampilkan pasangan tersimpan di bawah nama konfigurasi. Klik informasi layanan di header subtitel untuk membuka detail konfigurasi saat ini.

<a id="saving"></a>

## Audio dan sesi tersimpan

Desktop memakai audio sistem secara bawaan. Di Pengaturan atau kontrol mengambang, pilih audio sistem, mikrofon, atau keduanya. Mikrofon memakai mikrofon bawaan sistem dan meminta izin saat tangkapan dimulai, jika perlu. Jika keduanya dipilih, tiap masukan punya koneksi pengenalan, subtitel, dan pemakaian layanan sendiri. Mengubah masukan mematikan rekaman audio; aktifkan lagi di Simpan & ekspor jika diperlukan.

<a id="desktop-audio"></a>Di macOS dan Windows build 20348+, gunakan pemilih aplikasi untuk menerjemahkan audio satu aplikasi. Di Linux, pemilih yang sama memilih satu aliran pemutaran, ditampilkan sebagai nama aplikasi · nama aliran. Mulai pemutaran dan segarkan jika belum ada; aliran dari aplikasi yang sama adalah pilihan terpisah.

Di Pengaturan → Simpan & ekspor, pilih apakah menyimpan subtitel atau merekam masukan audio yang dipilih. Kedua sakelar mati secara bawaan. Saat diaktifkan, konten ditulis secara bertahap ke berkas sesi lokal pribadi; audio sistem dan mikrofon tetap terpisah. Mematikan satu opsi menghapus konten sesi saat ini; sesi yang sudah disimpan harus dihapus secara eksplisit.

Cari sesi tersimpan menurut nama atau saring sesi yang berisi teks atau audio. Pilih sesi untuk membuka tampilan baca; Kembali memulihkan posisi daftar. Cari teks asli dan terjemahan, baca salah satu bahasa atau keduanya, dan salin bagian tertentu. Tampilan baca punya Ekspor dan Lainnya; Lainnya berisi Ganti nama dan Hapus untuk sesi tersimpan.

Gunakan Ekspor untuk memilih TXT, Markdown, atau WAV dari format yang tersedia. Ekspor teks mencakup seluruh sesi yang dipilih, terlepas dari hasil pencarian: pilih teks asli, terjemahan, atau keduanya, dengan stempel waktu konfirmasi opsional. Untuk WAV, pilih sumber audio jika keduanya direkam. Sesi tersimpan dapat diekspor saat subtitel langsung sedang berjalan; hentikan subtitel langsung sebelum mengekspor sesi saat ini.

Hentikan subtitel langsung sebelum memutar rekaman. Tekan Putar di tampilan baca untuk memuat dan memutar audio, lalu jeda, periksa waktu berjalan dan total, atau seret penggeser progres untuk mencari. Coba lagi jika pemuatan atau pemutaran gagal. Sesi saat ini yang sudah dihentikan juga dapat memutar audio yang masih tersedia; Berhenti biasanya memindahkannya ke daftar sesi tersimpan.

Memulai sesi desktop lain mempertahankan subtitel terkonfirmasi yang sudah dibatasi di layar. Hapus akan menyingkirkannya. Ini tidak mengaktifkan penyimpanan transkrip, tidak menyalin baris lama ke transkrip tersimpan sesi baru, dan tidak memulihkan subtitel yang belum disimpan setelah keluar dari aplikasi.

Setiap sesi menyimpan hingga 10.000 pasang subtitel yang telah dikonfirmasi atau 2 MiB teks, mana yang tercapai lebih dahulu. Audio sistem dan mikrofon direkam terpisah dengan batas gabungan 1 GiB. Hanya penyimpanan konten yang mencapai batas yang berhenti. Subtitel langsung tetap tampil.

Jika kedua sumber direkam bersamaan tanpa jeda, durasinya sekitar 3 jam 6 menit pada 24 kHz atau 4 jam 39 menit pada 16 kHz. Dengan satu sumber, durasinya sekitar dua kali lipat. Saat sesi berakhir, konversi ke WAV mungkin memerlukan ruang kosong tambahan sementara sebesar ukuran rekaman. Jika ruang penyimpanan tidak cukup, perekaman dapat berhenti lebih awal atau rekaman gagal disimpan.

Stempel waktu menunjukkan kapan setiap subtitel dikonfirmasi. Berkas WAV tidak menyertakan jeda dan waktu penyambungan ulang, sehingga waktu pemutaran tidak persis sesuai dengan stempel waktu subtitel.

<a id="subtitles"></a>

## Tampilan subtitel

Pilih bahasa antarmuka desktop di Pengaturan → Umum: Tionghoa Sederhana, Tionghoa Tradisional, Inggris, Jepang, Jerman, Korea, Prancis, Thai, Rusia, Spanyol, Portugis Brasil, Italia, Vietnam, Indonesia, Turki, Polandia, Belanda, Ukraina, Arab, atau Melayu. Opsi sistem mengikuti bahasa sistem; mengubah bahasa antarmuka mempertahankan suntingan saat ini dan status subtitel. Bahasa pengenalan dan bahasa terjemahan dipilih terpisah.

Di Pengaturan, pilih salah satu dari lima contoh warna subtitel (putih secara bawaan), atau gunakan contoh kustom sesudahnya untuk membuka pemilih warna desktop. Audio sistem dan mikrofon punya pengaturan warna terpisah. Pratinjau dan subtitel mengambang diperbarui segera, termasuk Mode Imersif. Dalam mode dwibahasa, teks asli tampak lebih lembut daripada terjemahan.

Tampilkan waktu ada di pengaturan subtitel dan kontrol mengambang, dan mati secara bawaan. Saat aktif, ia menampilkan waktu lokal konfirmasi (HH:mm:ss) di samping subtitel terkonfirmasi dari audio sistem dan mikrofon, termasuk dalam Mode Imersif. Ini menandai kapan subtitel dikonfirmasi, bukan kapan ucapan dimulai. Baris mikrofon yang tersisa menyimpan ikon sumber kecil saat kembali ke audio sistem. Kontrol mengambang juga menyediakan jeda/lanjutkan.

Pilih Hanya terjemahan, Asli + terjemahan, atau Hanya teks asli di Pengaturan, panel kontrol mengambang, atau baki. Beralih seketika dengan ⌘⇧B di macOS atau Ctrl+Shift+B di Windows/Linux X11. Di Wayland, kaitkan `mimi --cycle-subtitle-display` di pengaturan desktop. Ini mengubah yang Anda lihat tanpa memulai ulang terjemahan. Mode dwibahasa memasangkan kalimat terkonfirmasi dan menampilkan pratinjau teks asli yang dikenali selagi terjemahan tertunda.

Kunci atau buka kunci posisi jendela subtitel mengambang dengan ⌘⇧L di macOS atau Ctrl+Shift+L di Windows/Linux X11. Di Wayland, kaitkan `mimi --toggle-lock` di pengaturan desktop.

Saat Tampilkan subtitel lebih cepat aktif, jendela menampilkan draf yang masih dapat berubah. Matikan untuk menunggu hasil terkonfirmasi; ucapan yang terus-menerus dapat membuatnya muncul lebih lama. Pilihan tampilan ini tidak mengubah draf menjadi riwayat tersimpan.

<a id="errors"></a>

## Kesalahan pengenalan

Kesalahan pengenalan tetap terlihat di jendela subtitel di samping subtitel yang sudah ada. Buka panel kontrol mengambang untuk penjelasan lengkap dan tindakan pemulihan. Kesalahan konfigurasi yang dikenali menawarkan pengaturan Model & Layanan; kesalahan koneksi atau layanan sementara menawarkan Coba lagi. Memperbaiki atau mengganti konfigurasi yang terpengaruh mengembalikan sesi gagal ke keadaan siaga tanpa memulai audio. Aktifkan lagi Subtitel Langsung saat siap.

Pengaturan → Diagnostik menampilkan cuplikan masukan suara, status terjemahan, pengukuran terbaru, dan peristiwa, dengan pintasan ke pengaturan terkait. Segarkan atau salin laporan untuk umpan balik GitHub; tinjau sebelum mengirim. Laporan tidak memuat kredensial dan teks subtitel. Pengamatan ini tidak menetapkan penyebab: jumlah peristiwa bukan jumlah kalimat, dan pengukuran bukan total penundaan subtitel.

## Dokumentasi lain

[Berkontribusi](../.github/CONTRIBUTING.md) · [Keamanan dan privasi](../.github/SECURITY.md)
