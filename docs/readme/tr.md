<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Videolar, canlı yayınlar ve çevrimiçi dersler için gerçek zamanlı çevrilmiş altyazılar.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Son sürüm"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Toplam indirme"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main dalındaki CI durumu"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT lisansı"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Mimi’yi İndir</strong></a> · <a href="https://mimi.yuxino.cn/en/">Web sitesi</a> · <a href="../usage.tr.md">Kullanım kılavuzu</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md"><strong>Türkçe</strong></a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Yeni bir abonelik olmadan gerçek zamanlı çevrilmiş altyazılar.** Mimi, ücretli canlı altyazı uygulamalarına ücretsiz ve açık kaynaklı bir alternatiftir. Videolara, canlı yayınlara ve çevrimiçi derslere altyazı eklemek için kendi konuşma tanıma ve çeviri hizmetlerinizi bağlayın.

<!-- mimi-preview:start -->
![Mimi — Türkçe altyazılı İngilizce diyalog](../assets/readme-preview-tr.webp)
<!-- mimi-preview:end -->

## Neler yapabilirsiniz

- **İki dili birden okuyun.** Videoları, canlı yayınları ve çevrimiçi dersleri çift dilli altyazılarla takip edin veya yalnızca çeviriyi ya da yalnızca orijinal metni gösterin.
- **Görüntüyü engellemeyin.** Altyazıları taşıyın, yazı boyutunu ve rengini ayarlayın. Odak modu denetimleri gizler; tıklama geçirgenliği ise alttaki uygulamayı kullanmaya devam etmenizi sağlar.
- **Ne duyacağınızı seçin.** Masaüstünde macOS / Windows 11 üzerinde tek bir uygulamanın sesini, Linux üzerinde ise tek bir oynatma akışını yakalayın.
- **Sonra için kaydedin.** Masaüstünde altyazı kaydetmeyi veya ses kaydını açarak TXT / Markdown altyazıları ya da WAV ses dosyaları dışa aktarın. Her iki özellik de varsayılan olarak kapalıdır.

## Başlarken

Bulut hizmetleri kendi API anahtarınızı gerektirir ve sağlayıcı kullanım ücreti alabilir. Yakalanan ses veya tanınan metin seçtiğiniz hizmete gönderilir.

macOS 26+ çalıştıran desteklenen Apple silicon Mac’lerde, gerekli dil kaynaklarını indirdikten sonra API anahtarı olmadan [Apple yerel hizmetlerini (İngilizce)](../provider-setup.md#apple-speech) de kullanabilirsiniz.

**OpenRouter konuşma tanıma:** OpenRouter, Bulut hizmetleri grubunda kendi marka simgesine sahip ayrı bir sağlayıcı seçeneğidir; OpenAI, Gemini, xAI, Azure ve diğerlerinin yanında yer alır. Masaüstünde ve Android’de bu seçenek aynı gruptadır. OpenRouter API anahtarınızı girin; varsayılan model `openai/whisper-1`’dir. Uç nokta `https://openrouter.ai/api/v1` olarak sabittir ve ses, base64 JSON olarak `/api/v1/audio/transcriptions` adresine gönderilir. Tanınan metin ayrı bir metin çeviri hizmetiyle çevrilir (mevcut OpenRouter metin ön ayarı çeviri için hâlâ kullanılabilir).

1. **İndirin ve kurun.** [İndirme sayfasından](https://github.com/yuxino/mimi/releases/latest) sisteminize uygun paketi seçin: macOS 13+ (Apple silicon veya Intel) için DMG, Windows x64 için EXE veya Linux x86_64 için AppImage / DEB. Android 10+ için [kurulum kılavuzunu (İngilizce)](../../android/README.md#start) izleyin.
2. **Bir hizmet ayarlayın.** Ayarlar → Modeller ve hizmetler bölümünü açın, OpenAI, Gemini, xAI veya desteklenen başka bir hizmeti ekleyin, kimlik bilgilerini girip kaydedin. [Kurulum kılavuzu (İngilizce)](../provider-setup.md#choose) bunları nereden alacağınızı ve ne gireceğinizi açıklar.
3. **Ses ve dilleri seçin.** Ses ve diller bölümünü açıp konuşulan dili ve çeviri dilini seçin. Bilgisayar sesi varsayılan olarak seçilidir. Kendi konuşmanızı çevirmek için Mikrofon’u seçin veya her iki kaynağı birden etkinleştirin.
4. **Altyazıları başlatın.** Altyazılar sayfasında Canlı altyazılar’ı açın, istenen izinleri verin ve konuşma içeren bir video, canlı yayın veya başka bir içeriği oynatın.

## Yardıma mı ihtiyacınız var?

[Kullanım kılavuzu](../usage.tr.md) kurulum, izinler, görünüm ve kaydetme konularını kapsar. Altyazılar görünmüyorsa [tanıma hataları](../usage.tr.md#errors) bölümüyle başlayın. Ayrıca [bir sorun bildirebilirsiniz](https://github.com/yuxino/mimi/issues).

## Katkıda bulunma

Pull request’ler ve yapay zeka destekli katkılar memnuniyetle karşılanır. Başlamak için [katkı kılavuzuna (İngilizce ve Çince)](../../.github/CONTRIBUTING.md) göz atın.

<details>
<summary>Katkıda bulunanlar ve topluluk</summary>

## Katkıda bulunanlar

Kod yazan, sorun bildiren, Mimi’yi deneyen veya paylaşan herkese teşekkürler (๑•̀ㅂ•́)و✧

[Android uygulaması](https://github.com/yuxino/mimi/pull/37) için [@yebuwudong](https://github.com/yebuwudong)’a, [altyazı animasyonu](https://github.com/yuxino/mimi/pull/67) ve [Windows ses iyileştirmeleri](https://github.com/yuxino/mimi/pull/89) için [@LLLin000](https://github.com/LLLin000)’a özel teşekkürler.

[Gemini’nin kesintisiz altyazılarını ve planlı bağlantı değişimini](https://github.com/yuxino/Mimi/pull/176) iyileştirdiği için [@Chtholly000](https://github.com/Chtholly000)’a da teşekkürler.

[Wayland katman denetimlerini](https://github.com/yuxino/Mimi/pull/242) düzelttiği, [Linux’ta tekil oynatma akışı yakalama](https://github.com/yuxino/Mimi/pull/275) ve [oynatma akışları için uygulama simgeleri](https://github.com/yuxino/Mimi/pull/304) eklediği için [@EmmetZ](https://github.com/EmmetZ)’e teşekkürler.

[DeepSeek canlı altyazı çevirisinde düşünme modunu devre dışı bıraktığı](https://github.com/yuxino/Mimi/pull/270) için [@wangmian0](https://github.com/wangmian0)’a teşekkürler.

[Görünür altyazı sayısı ayarı](https://github.com/yuxino/Mimi/pull/303) için [@hubumulity](https://github.com/hubumulity)’ye teşekkürler.

[Linux AppImage grafik uyumluluğu düzeltmeleri ve araç zinciri yükseltmesi](https://github.com/yuxino/Mimi/pull/312) için [@ryannyui](https://github.com/ryannyui)’ye teşekkürler.

OpenRouter konuşma tanımayı talep ettiği ve API belgelerini paylaştığı için [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) teşekkürler.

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

[Tüm katkıda bulunanlar](https://github.com/yuxino/mimi/graphs/contributors)

## Topluluk

Mimi’yi deneyen, geri bildirim paylaşan ve duyuran [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305) ve [Eleduck](https://eleduck.com/) topluluklarına teşekkürler.

</details>

[MIT](../../LICENSE) © 2026 yuxino
