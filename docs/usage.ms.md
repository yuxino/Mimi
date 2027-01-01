# Panduan pengguna Mimi

[Kembali ke halaman Mimi](readme/ms.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

- [Pasang dan kemas kini Mimi](#start)
- [Sediakan perkhidmatan dan bahasa](#desktop-service)
- [Pilih audio daripada aplikasi](#desktop-audio)
- [Simpan dan eksport sesi](#saving)
- [Laraskan paparan sari kata](#subtitles)
- [Atasi ralat pengecaman](#errors)

Untuk pautan pengaktifan, maklumat akses dan model yang disokong, lihat [panduan persediaan perkhidmatan dalam bahasa Inggeris](provider-setup.md#services).

<a id="start"></a>
<a id="install-and-update"></a>

## Pasang dan kemas kini Mimi

**Android 10 atau lebih baharu**

Pasang APK. Buka **Perkhidmatan**, pilih perkhidmatan pengecaman pertuturan dan simpan tetapannya. Di halaman **Sari kata**, pilih input audio dan bahasa, kemudian ketik **Mulakan sari kata**. Benarkan rakaman audio dan paparan di atas apl lain apabila diminta. Jika anda memilih audio sistem atau kedua-dua input, benarkan juga tangkapan audio main balik. Lihat [panduan Android dalam bahasa Inggeris](../android/README.md#start).

**macOS, Windows dan Linux**

1. Muat turun pakej untuk komputer anda daripada [keluaran terkini](https://github.com/yuxino/mimi/releases/latest). Anda juga boleh membina Mimi daripada kod sumber.
2. <a id="desktop-service"></a>Buka **Tetapan → Model & Perkhidmatan** dan tambah konfigurasi. Masukkan maklumat akses yang diminta dan simpan. Pilih bahasa pertuturan dalam **Audio & Bahasa**. Jika anda mahukan terjemahan, pilih juga bahasa sasaran.
3. Mainkan video yang mengandungi dialog. Di halaman **Sari kata**, hidupkan **Sari kata langsung**. Anda juga boleh memulakan sari kata melalui ikon Mimi pada bar menu atau dulang sistem.

Menu ikon Mimi membolehkan anda memulakan atau menghentikan sari kata, menukar paparan, membuka Tetapan dan keluar daripada Mimi. Pada macOS, anda juga boleh memilih **Tunjukkan dalam Dock**. Untuk mengunci kedudukan sari kata atau mengaktifkan mod imersif, buka **Tetapan → Sari kata**.

### Pakej mengikut platform

- **macOS 13 atau lebih baharu.** Pilih fail `_aarch64.dmg` untuk cip Apple silicon atau `_x64.dmg` untuk Intel. Versi Intel tersedia sejak v1.4.4 dan telah lulus semakan binaan serta tandatangan. Tangkapan audio dan kebenaran pada Mac Intel sebenar belum disahkan. Pemasang DMG belum dinotarikan oleh Apple. Jika macOS menyekat pelancaran pertama, semak sumber muat turun sebelum memilih **Open Anyway** dalam **System Settings → Privacy & Security**.
- **Windows x64.** Pemasang EXE dan MSI versi pratonton tidak mempunyai tandatangan digital. SmartScreen mungkin memaparkan amaran. Untuk menggunakan Mimi tanpa pemasangan, ekstrak `mimi_<version>_x64-portable.zip` dan jalankan `mimi.exe`. Versi ZIP tersedia sejak v1.4.3 dan memerlukan WebView2, yang biasanya sudah dipasang pada Windows 11. Tetapan dan maklumat akses kekal dalam direktori pengguna aplikasi. Fail eksport kekal di lokasi simpanan pilihan anda.
- **Linux x86_64.** Versi pratonton menyasarkan Ubuntu 22.04 atau lebih baharu. Pilih pakej `.deb` atau AppImage. Anda memerlukan PulseAudio atau PipeWire dengan `pipewire-pulse`, peranti output lalai yang berfungsi dan akses kepada fail maklumat akses peribadi Mimi. Pakej Linux ARM64 belum tersedia. Lihat [panduan Linux dalam bahasa Inggeris](development/linux.md).

Pada Linux, X11 disyorkan. Wayland mungkin mengehadkan kedudukan tetingkap, paparan di atas aplikasi lain dan penghantaran klik ke aplikasi di belakang. Untuk menggunakan pintasan pada Wayland, salin arahan yang dipaparkan dalam Tetapan dan tetapkan pintasan dalam tetapan papan kekunci sistem. Jika ikon dulang tidak muncul, gunakan tetingkap Tetapan. Minimumkan tetingkap itu untuk meneruskan sari kata. Menutupnya akan menamatkan Mimi pada Linux.

### Kemas kini

Pada macOS, Windows yang menggunakan pemasang dan Linux AppImage, buka **Tetapan → Umum → Kemas kini perisian**. Muat turun kemas kini dan tunggu hingga selesai. Pasang apabila anda sudah bersedia. Pada Windows, Mimi dibuka semula selepas pemasangan. Pada macOS dan Linux AppImage, pilih **Mulakan semula dan lengkapkan kemas kini**. Versi sebelum v1.3.8 memerlukan satu pemasangan manual untuk mengaktifkan kemas kini dalam aplikasi.

Jika anda menggunakan ZIP Windows, keluar daripada Mimi dan gantikan salinan lama dengan kandungan ZIP baharu. Untuk Linux `.deb`, gunakan pemasang pakej sistem. Kedua-duanya perlu dimuat turun daripada halaman keluaran.

### Kebenaran audio sistem pada macOS

Pada macOS 14.2 atau lebih baharu, pemasangan baharu meminta kebenaran **System Audio Recording Only** untuk menangkap audio semua aplikasi atau satu aplikasi pilihan. Jika anda sudah membenarkan rakaman skrin, Mimi boleh terus menggunakan kebenaran itu. Pada macOS 13 hingga 14.1, Mimi memerlukan **Screen & System Audio Recording**.

Jika anda mahu beralih kepada rakaman audio sistem sahaja, keluar daripada Mimi. Dalam **System Settings → Privacy & Security**, matikan atau alih keluar kebenaran **Screen & System Audio Recording** untuk Mimi. Buka semula Mimi, mulakan sari kata dan benarkan **System Audio Recording Only** apabila diminta. Anda juga boleh mengaktifkan Mimi dalam bahagian tersebut. Mulakan semula Mimi jika diminta oleh macOS.

<a id="macos-permissions-after-an-update"></a>

### Jika kebenaran ditolak selepas kemas kini macOS atau Mimi

Sehingga v1.4.1, tandatangan aplikasi berubah pada setiap binaan. Keluaran seterusnya menggunakan sijil tandatangan kendiri yang tetap. Kali pertama anda beralih kepada versi ini, macOS mungkin meminta kebenaran rakaman sekali lagi. Simpan aplikasi biasa di `/Applications/mimi.app`. Versi pembangunan menggunakan `/Applications/mimi-dev.app` dan mempunyai tandatangan serta kebenaran tersendiri.

Jika kebenaran sudah diaktifkan tetapi Mimi masih melaporkan ralat, keluar dan buka semula Mimi. Ikut arahan macOS. Jika masalah berterusan, cuba langkah berikut sekali.

1. Keluar daripada aplikasi yang terjejas. Buka **System Settings → Privacy & Security → Screen & System Audio Recording**. Nama bahagian ini mungkin berbeza mengikut versi macOS. Alih keluar entri lama untuk **mimi** atau **mimi-dev** yang terjejas sahaja.
2. Klik **+** untuk menambah semula aplikasi yang sama dari laluan di atas. Aktifkan kebenaran dan lengkapkan pengesahan sistem sendiri. Biarkan entri lain seperti sedia ada.
3. Buka semula aplikasi itu, mulakan sari kata dan mainkan audio yang mengandungi pertuturan. Pastikan sari kata benar-benar muncul.

Langkah ini hanya menukar kebenaran rakaman. Biarkan sijil dan kunci API anda seperti sedia ada. Jika masalah masih berlaku, [laporkan ralat](https://github.com/yuxino/mimi/issues) bersama versi macOS, versi Mimi dan sumber pemasangan. Jangan sertakan kunci API atau kandungan sari kata.

## Perkhidmatan dan bahasa

**Perkhidmatan awan** memerlukan maklumat akses API anda sendiri dan mungkin mengenakan caj mengikut penggunaan. Perkhidmatan pengecaman menerima audio. Jika anda memilih penterjemah teks jarak jauh, perkhidmatan itu menerima teks yang dicam.

**Pada Mac dengan cip Apple silicon dan macOS 26 atau lebih baharu**, anda boleh menggunakan [Apple Speech](provider-setup.md#apple-speech) tanpa kunci API jika bahasa yang diperlukan disokong. Pilih bahasa pertuturan dan muat turun pek bahasanya dahulu. Untuk terjemahan pada peranti, pilih [Apple Translation](provider-setup.md#apple-translation) dan sediakan pek terjemahan secara berasingan. Untuk teks asal sahaja, pilih **Tiada terjemahan (teks asal sahaja)**.

Untuk contoh WebSocket tersuai, pengesanan automatik, petunjuk bahasa dan pilihan bahasa bagi setiap perkhidmatan, lihat [panduan bahasa pengecaman dalam bahasa Inggeris](speech-language-setup.md#english).

### Simpan pasangan bahasa

Setiap konfigurasi pada komputer boleh mengingati pasangan bahasa pengecaman dan terjemahannya sendiri. Aktifkan konfigurasi, pilih bahasa, kemudian buka butiran konfigurasi di **Tetapan → Model & Perkhidmatan**. Pilih **Ingat bahasa semasa**.

Mimi memulihkan pasangan itu setiap kali anda mengaktifkan semula konfigurasi. Perubahan bahasa sementara tidak menimpa pasangan yang disimpan. Untuk menukar atau membuangnya, pilih **Kemas kini kepada bahasa semasa** atau **Padam pasangan tersimpan**.

Panel kawalan terapung memaparkan pasangan bahasa di bawah nama konfigurasi. Klik maklumat perkhidmatan di bahagian atas tetingkap sari kata untuk membuka butiran konfigurasi semasa.

### Maklumat akses pada komputer

Mimi menyimpan maklumat akses dalam fail teks biasa yang dilindungi oleh kebenaran fail setempat. Jika anda menggunakan versi lama, Mimi mengimport maklumat akses daripada storan sistem sekali sahaja. Sistem mungkin meminta kebenaran untuk proses ini. Mimi memadamkan salinan lama selepas mengesahkan salinan baharu.

Selepas itu, Mimi menggunakan fail setempat untuk menukar konfigurasi, menyimpan tetapan dan mengemas kini aplikasi. Jika fail itu hilang atau rosak, Mimi tidak beralih semula kepada Keychain. Permintaan kunci peribadi daripada `codesign` berkaitan dengan proses menandatangani binaan aplikasi.

<a id="saving"></a>

## Audio dan sesi yang disimpan

Pada komputer, Mimi menggunakan **Audio sistem** secara lalai. Dalam **Tetapan → Audio & Bahasa** atau panel kawalan terapung, pilih audio sistem, mikrofon atau kedua-duanya. Jika anda memilih mikrofon, Mimi menggunakan mikrofon lalai sistem dan meminta kebenaran apabila tangkapan bermula jika perlu. Setiap input mempunyai sambungan pengecaman, sari kata dan pengiraan penggunaan tersendiri.

<a id="desktop-audio"></a>

### Tangkap audio daripada aplikasi tertentu

- Pada macOS dan Windows binaan 20348 atau lebih baharu, buka **Audio & Bahasa → Tangkap bunyi daripada**. Pilih aplikasi yang memainkan audio. Pilih **Semua aplikasi** untuk kembali kepada audio sistem biasa. Jika aplikasi tiada dalam senarai, buka aplikasi itu dan klik **Muat semula senarai aplikasi**.
- Pada Linux, Mimi menggunakan pemantau output semasa secara lalai. Dalam **Tangkap strim audio**, anda boleh memilih satu strim main balik. Setiap strim dipaparkan sebagai *nama aplikasi · nama strim*. Jika strim tidak muncul, mainkan audio dan muat semula senarai. Mulakan semula sesi selepas menukar peranti output lalai.

**Sebelum menukar input semasa merakam**, hentikan sari kata dan pastikan rakaman telah disimpan. Menukar input akan mematikan rakaman. Jika perlu, hidupkan semula **Rakam audio sesi** dalam **Simpan & eksport**.

### Simpan, baca dan eksport

Dalam **Tetapan → Simpan & eksport**, pilih **Simpan sari kata**, **Rakam audio sesi** atau kedua-duanya sebelum memulakan sesi. Kedua-dua pilihan dimatikan secara lalai. Jika diaktifkan, Mimi menulis data sedikit demi sedikit ke dalam fail sesi peribadi pada komputer anda. Audio sistem dan mikrofon disimpan secara berasingan.

Mematikan salah satu pilihan akan memadamkan kandungan berkaitan yang belum disimpan dalam sesi semasa. Sesi terdahulu kekal sehingga anda sendiri memadamkannya.

1. Cari sesi mengikut nama atau tapis sesi yang mempunyai teks atau audio. Pilih sesi untuk membuka paparan bacaan. Pilih **Semua sesi** untuk kembali ke kedudukan sebelumnya dalam senarai.
2. Cari dalam teks asal dan terjemahan. Anda boleh membaca satu bahasa atau kedua-duanya, menyalin petikan, menamakan semula sesi yang disimpan atau memadamkannya.
3. Pilih **Eksport**. Untuk TXT atau Markdown, pilih teks asal, terjemahan atau kedua-duanya. Anda boleh menyertakan masa pengesahan setiap baris. Eksport merangkumi seluruh sesi yang dipilih walaupun carian sedang aktif. Untuk WAV, pilih sumber audio jika kedua-duanya dirakam.

Anda boleh mengeksport sesi yang disimpan semasa sari kata langsung berjalan. Hentikan sari kata sebelum mengeksport sesi semasa atau memainkan rakaman.

### Mainkan rakaman

Buka sesi dalam paparan bacaan dan pilih **Mainkan audio**. Anda boleh menjeda audio, melihat masa berlalu dan tempoh keseluruhan, atau menyeret peluncur untuk melompat ke bahagian lain. Jika audio gagal dimuatkan atau dimainkan, pilih **Cuba semula**. Selepas sesi dihentikan, Mimi biasanya memindahkan rakaman ke senarai sesi yang disimpan. Audio yang masih tersedia dalam sesi semasa juga boleh dimainkan.

Cap masa sari kata menunjukkan waktu setiap baris disahkan. Fail WAV tidak menyertakan tempoh jeda atau gangguan semasa penyambungan semula. Oleh itu, kedudukan main balik mungkin berbeza daripada cap masa sari kata.

### Had setiap sesi pada komputer

- **Teks.** Sehingga 10,000 pasangan sari kata yang disahkan atau 2 MiB teks, mengikut had yang dicapai dahulu.
- **Audio.** Rakaman audio sistem dan mikrofon berkongsi had 1 GiB. Jika kedua-duanya dirakam tanpa henti, tempohnya kira-kira 3 jam 6 minit pada 24 kHz atau 4 jam 39 minit pada 16 kHz. Dengan satu input sahaja, tempohnya kira-kira dua kali ganda.

Apabila satu had dicapai, Mimi berhenti menyimpan kandungan itu sahaja. Sari kata langsung diteruskan. Sediakan ruang cakera tambahan untuk penukaran WAV pada akhir sesi. Fail sementara boleh menggunakan ruang sebesar rakaman itu sendiri. Kekurangan ruang boleh menyebabkan rakaman terhenti awal atau gagal disimpan.

Apabila sesi baharu bermula, sari kata yang telah disahkan dan masih kelihatan pada skrin dikekalkan sehingga anda mengosongkannya atau mencapai had paparan. Baris lama tidak disalin ke dalam rekod sesi baharu. Paparan ini tidak mengaktifkan penyimpanan dan sari kata yang tidak disimpan akan hilang apabila anda keluar daripada Mimi.

<a id="subtitles"></a>

## Paparan sari kata

Untuk menukar bahasa antara muka, buka **Tetapan → Umum → Bahasa antara muka**. Pilih **Bahasa Melayu** atau **Ikut sistem**. Mimi menyokong 20 bahasa antara muka, termasuk bahasa Cina ringkas dan tradisional, Inggeris, Jepun, Jerman, Korea, Perancis, Thai, Rusia, Sepanyol, Portugis Brazil, Itali, Vietnam, Indonesia, Turki, Poland, Belanda, Ukraine, Arab dan Melayu. Perubahan ini mengekalkan suntingan dan status sari kata semasa. Bahasa pengecaman dan bahasa terjemahan dipilih secara berasingan.

Dalam **Tetapan → Sari kata**, pilih satu daripada lima warna atau buka pemilih warna tersuai. Warna lalai ialah putih. Anda boleh menggunakan warna berlainan untuk audio sistem dan mikrofon. Perubahan terus kelihatan dalam pratonton dan tetingkap terapung, termasuk dalam mod imersif. Dalam paparan dwibahasa, warna teks asal lebih lembut daripada warna terjemahan.

**Tunjukkan masa** dimatikan secara lalai. Aktifkannya dalam tetapan sari kata atau panel kawalan terapung untuk melihat waktu tempatan setiap baris disahkan dalam format `HH:mm:ss`. Masa ini mungkin berbeza daripada waktu penutur mula bercakap. Ia dipaparkan untuk kedua-dua sumber, termasuk dalam mod imersif. Apabila anda beralih semula kepada audio sistem, baris mikrofon yang masih dipaparkan mengekalkan ikon sumbernya.

Pilih **Terjemahan sahaja**, **Teks asal + terjemahan** atau **Teks asal sahaja** dalam Tetapan, panel kawalan terapung atau menu ikon Mimi. Menukar paparan tidak memulakan semula terjemahan. Dalam paparan dwibahasa, Mimi memadankan ayat yang disahkan dan memaparkan teks asal sementara menunggu terjemahan. Panel kawalan juga membolehkan anda menjeda dan menyambung semula sari kata.

| Tindakan | macOS | Windows dan Linux X11 | Arahan untuk pintasan Wayland |
| --- | --- | --- | --- |
| Tukar paparan sari kata | ⌘⇧B | Ctrl+Shift+B | `mimi --cycle-subtitle-display` |
| Kunci atau buka kunci kedudukan | ⌘⇧L | Ctrl+Shift+L | `mimi --toggle-lock` |

Jika **Paparkan sari kata lebih awal** diaktifkan, Mimi memaparkan draf yang masih boleh berubah. Matikan pilihan ini jika anda mahu menunggu teks yang disahkan. Sari kata mungkin mengambil masa lebih lama untuk muncul apabila penutur bercakap tanpa henti. Draf tidak disimpan dalam sejarah.

<a id="errors"></a>

## Ralat pengecaman

Ralat kekal kelihatan dalam tetingkap bersama sari kata yang sedia ada. Buka panel kawalan terapung untuk membaca penjelasan penuh. Jika terdapat masalah konfigurasi, buka **Model & Perkhidmatan**. Untuk gangguan sambungan atau perkhidmatan sementara, pilih **Cuba sambung semula**.

Selepas anda membetulkan atau menukar konfigurasi, sesi kembali ke keadaan belum bermula. Hidupkan semula **Sari kata langsung** apabila anda bersedia.

**Tetapan → Diagnostik** menunjukkan input audio, status terjemahan, ukuran dan peristiwa terkini serta pautan ke tetapan berkaitan. Muat semula maklumat atau salin laporan untuk maklum balas di GitHub. Laporan tidak menyertakan maklumat akses atau teks sari kata. Semak laporan sebelum menghantarnya. Bilangan peristiwa tidak semestinya sama dengan bilangan ayat. Ukuran yang dipaparkan juga tidak mewakili keseluruhan kelewatan sari kata.

[Cara menyumbang](../.github/CONTRIBUTING.md) · [Keselamatan dan privasi](../.github/SECURITY.md)
