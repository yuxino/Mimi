# Mimi’yi kullanma

[README’ye dön](readme/tr.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

Etkinleştirme bağlantıları, kimlik bilgisi alanları ve güncel modeller [hizmet kurulum kılavuzunda (İngilizce)](provider-setup.md#services) bulunur.

İhtiyacınız olanlar:

- [Kurma ve güncelleme](#start)
- [Altyazı görünümü](#subtitles)
- [Ses ve kayıtlı oturumlar](#saving)
- [Tanıma hataları](#errors)

Eski sürümler Modeller ve hizmetler’e «Konuşma ve çeviri» der.

<a id="start"></a>

## Kurma ve güncelleme

**Android 10+** · **Hizmetler** bölümünde bir ses hizmeti seçip ayarları kaydedin. Ardından **Altyazılar** bölümünde ses girişini ve dilleri seçin. [Android kılavuzu (İngilizce)](../android/README.md#start)

**macOS · Windows · Linux**

1. [En son sürümden](https://github.com/yuxino/mimi/releases/latest) macOS için Apple silicon veya Intel DMG, Windows x64 için EXE, MSI veya taşınabilir ZIP, ya da Linux x86_64 için .deb / AppImage indirin veya kaynaktan derleyin.
2. <a id="desktop-service"></a>Ayarlar → Modeller ve hizmetler’i açın, bir yapılandırma ekleyin, hizmetin istediği kimlik bilgilerini girin ve kaydedin. Tanıma ve çeviri dillerini seçin.
3. Bir şey oynatın ve Altyazılar’da Canlı altyazılar’ı açın. mimi menü çubuğu veya sistem tepsisi simgesinin yerel menüsünden de başlatabilirsiniz. macOS 14.2+ üzerinde Tüm uygulamalar veya seçili bir uygulama, Yalnızca sistem sesi kaydı’nı destekler. Var olan ekran izinleri, ayrı bir yalnızca ses izni istenmeden yeniden kullanılır. macOS 13–14.1 Ekran ve Sistem Sesi Kaydı ister.

Tepsi simgesi altyazıları başlatmak veya durdurmak, görüntüleme modu, Ayarlar ve Çıkış için sistem menüsünü kullanır; macOS’ta Dock’ta göster de vardır. Hizmetleri, dilleri, kilidi ve Odak modunu Ayarlar’da yapılandırın. Desteklenen Mac’ler API anahtarı olmadan ücretsiz yerel Apple konuşma tanımayı kullanabilir; dil kaynaklarını hazırlayın ve metin çevirisini ayrı seçin.

Bulut hizmetleri kendi API kimlik bilgilerinizi gerektirir; kullanım ücretli olabilir. Masaüstü kimlik bilgileri, yerel dosya izinleriyle korunan özel bir düz metin dosyasında saklanır.

macOS’ta, Windows yükleyici kopyalarında ve Linux AppImage’da Ayarlar → Genel → Yazılım güncellemesi’ni açın. Mimi güncellemeyi ilerlemeyle indirir, sonra yüklemenize izin verir. Windows yükleme bitince Mimi’yi yeniden açar; macOS ve Linux AppImage ayrı bir yeniden başlatıp güncellemeyi bitirme eylemi sunar. v1.3.8’den eski sürümlerin uygulama içi güncellemeyi açmak için bir kez elle yüklenmesi gerekir.

Özel WebSocket örnekleri, otomatik algılama ile ipuçları ve her bütünleştirmenin güncel dil aralığı için [konuşma hizmeti kurulumu ve dil parametrelerine (İngilizce)](speech-language-setup.md#english) bakın.

### Platformlar

- macOS 13+ (Apple silicon ve Intel): Apple silicon için `_aarch64.dmg`, Intel için `_x64.dmg` seçin. Intel paketleri v1.4.4’ten beri vardır; derleme ve imza denetimleri geçti, ancak Intel donanımında yakalama ve izin davranışı doğrulanmadı. DMG yükleyicileri Apple tarafından noter onaylı değildir. İlk açılış engellenirse Sistem Ayarları → Gizlilik ve Güvenlik’te Yine de aç’ı seçin. Eski bir yapıdan yükseltirken aşağıdaki izin notlarını okuyun.
- Windows x64: İmzalanmamış önizleme EXE / MSI yükleyicileri ve v1.4.3’ten beri taşınabilir bir ZIP vardır; SmartScreen uyarabilir. `mimi_<version>_x64-portable.zip` dosyasını çıkarın ve yüklemeden `mimi.exe` dosyasını açın. WebView2 önceden yüklü olmalıdır (Windows 11’de normalde vardır). ZIP, ayarları, kimlik bilgilerini veya dışa aktarılan dosyaları kendi klasörüne taşımaz; ayarlar ve özel kimlik bilgileri uygulamanın kullanıcı dizininde, dışa aktarmalar kaydettiğiniz yerde kalır. Bu kopyayı Mimi’yi kapatıp Releases’teki yeni bir ZIP ile değiştirerek güncelleyin. Taşınabilir yapı, uygulama içi yükleyici güncelleyicisini çalıştırmaz.

- Linux x86_64 önizleme (Ubuntu 22.04+ tabanı): `.deb` paketini veya AppImage’ı kullanın. PulseAudio veya `pipewire-pulse` ile PipeWire, çalışan bir varsayılan çıkış aygıtı ve özel kimlik bilgisi dosyasına erişim gerekir. Varsayılan olarak sistem sesi geçerli çıkışın izleyicisini kullanır; tek bir oynatma akışı da seçebilirsiniz. Varsayılan çıkış aygıtını değiştirdikten sonra oturumu yeniden başlatın. X11 önerilir; Wayland birleştiricileri konumu, her zaman üstte olmayı ve tıklamayı geçirmeyi kısıtlayabilir. Wayland kısayolları için Ayarlar’da gösterilen komutlarla sistem kısayolları oluşturun. Masaüstünüz tepsi simgesi göstermiyorsa Ayarlar’ı kullanın. Altyazıların sürmesi için simge durumuna küçültün; kapatmak Linux’ta Mimi’den çıkar. Linux ARM64 paketi yoktur. [Linux kurulumu ve doğrulamasına (İngilizce)](development/linux.md) bakın.

### macOS’ta sistem sesi izinleri

Tüm uygulamalar ve seçili uygulamalar için macOS 14.2+ üzerindeki yeni kurulumlar Yalnızca sistem sesi kaydı ister. Var olan bir kurulumu değiştirmek için Mimi’den çıkın, Sistem Ayarları → Gizlilik ve Güvenlik’teki Ekran ve Sistem Sesi Kaydı girişini kaldırın veya kapatın, Mimi’yi yeniden açın ve altyazıları başlatın. İstendiğinde Yalnızca sistem sesi kaydına izin verin veya Mimi’yi o bölümde açın. macOS isterse Mimi’yi yeniden başlatın. Geçiş isteğe bağlıdır; var olan ekran yetkisi çalışmaya devam eder. Ses izni yoksa hata iletisinden sistem gizlilik sayfasını açın, Mimi’ye izin verin, sistemin yeniden başlatma yönergelerini izleyin ve yeniden deneyin.

### Güncellemeden sonra macOS izinleri

Yayın hattı tüm macOS derlemelerinde tek bir sabit kendinden imzalı sertifika ister. v1.4.1’e kadar olan sürümler her derlemede değişen geçici imzalar kullanırdı; sabit kimlikli ilk sürümü yüklemek bir kez yeni kayıt izni isteyebilir. Bu kaynak değişikliği zaten yüklü bir uygulamayı değiştirmez. Sabit imzalama, derlemeye özgü kimlik değişimini önler; macOS’un bir daha onay istemeyeceğini vaat etmez. Yerel bir imzalama sertifikasını silmek yüklü uygulamanın kimliğini değiştirmez ve bunu düzeltmez. Yayın uygulamasını `/Applications/mimi.app` konumunda tutun; geliştirme için `/Applications/mimi-dev.app` kullanın. Her uygulama kendi imza iğnesini ve kayıt yetkisini saklar; bir geliştirme derlemesi yayın uygulamasının değişmiş kimliğini devralmamalıdır.

Kayıt açıktır ama Mimi hâlâ iznin reddedildiğini bildirir: önce Mimi’den çıkıp yeniden açın ve normal izin istemini izleyin. Yakalama hâlâ reddediliyorsa:

1. Etkilenen uygulamadan çıkın. Sistem Ayarları → Gizlilik ve Güvenlik → Ekran ve Sistem Sesi Kaydı’nda (etiket macOS sürümüne göre değişir) yalnızca eski girişini seçip kaldırın: yayın uygulaması için **mimi**, geliştirme için **mimi-dev**.
2. + ile eşleşen `/Applications/mimi.app` veya `/Applications/mimi-dev.app` dosyasını ekleyin, iznini açın ve sistem kimlik doğrulamasını kendiniz tamamlayın. Diğer Mimi uygulamasını ve ilgisiz girişleri olduğu gibi bırakın.
3. Aynı uygulamayı yeniden açın, kısayol veya Başlat denetimiyle altyazıları başlatın ve altyazıların gerçekten göründüğünü denetlemek için konuşma içeren ses oynatın. Yalnızca açık bir anahtar kurtarmayı doğrulamaz.

Bu, eski bir kayıt yetkisini kaldırır; bir sertifikayı veya API anahtarını değil. Bir deneme yetmezse sıfırlamayı tekrarlamayı bırakın ve macOS ile Mimi sürümlerinizi ve kurulum kaynağını belirterek [hatayı bildirin](https://github.com/yuxino/mimi/issues). API anahtarı veya altyazı metni eklemeyin.

Masaüstü kimlik bilgileri, dosya izinleriyle korunan özel bir düz metin dosyasında saklanır. Var olan işletim sistemi kimlik bilgileri bir kez içe aktarılır ve kayıtlı kopya doğrulandıktan sonra silinir. Bu içe aktarma eski deponun yetkisini isteyebilir; sonrasında geçiş, kaydetme ve güncelleme yalnızca dosyayı kullanır. Eksik veya bozuk yerel kimlik bilgileri Keychain’e geri dönmez. Bir imzalama özel anahtarı için `codesign` isteği, derleme zamanına ait ayrı bir istemdir.

## Hizmet yapılandırmaları

Her masaüstü hizmet yapılandırması bir tanıma/çeviri dili çifti hatırlayabilir. Yapılandırmayı etkinleştirip dilleri seçin, ardından Ayarlar → Modeller ve hizmetler’de ayrıntılarını açın ve **Geçerli dilleri hatırla**’yı kullanın. Kayıtlı çifti değiştirmek veya kaldırmak için açıkça **Geçerli dillerle güncelle** veya **Kayıtlı çifti kaldır** kullanın.

Bir yapılandırmaya geçmek veya yeniden uygulamak kayıtlı çiftini geri yükler. Geçici dil değişiklikleri üzerine yazmaz. Yüzen denetimler, kayıtlı çifti yapılandırma adının altında gösterir. Geçerli yapılandırma ayrıntılarını açmak için altyazı başlığındaki hizmet bilgisine tıklayın.

<a id="saving"></a>

## Ses ve kayıtlı oturumlar

Masaüstü varsayılan olarak sistem sesini kullanır. Ayarlar’da veya yüzen denetimlerde sistem sesi, mikrofon veya ikisini seçin. Mikrofon, sistemin varsayılan mikrofonunu kullanır ve gerekirse yakalama başlarken izin ister. İkisi de seçiliyken her girişin kendi tanıma bağlantısı, altyazısı ve hizmet kullanımı vardır. Girişleri değiştirmek ses kaydını kapatır; gerekirse Kaydet ve dışa aktar’da yeniden açın.

<a id="desktop-audio"></a>macOS ve Windows build 20348+ üzerinde bir uygulamanın sesini çevirmek için uygulama seçiciyi kullanın. Linux’ta aynı seçici, uygulama adı · akış adı olarak listelenen bir oynatma akışı seçer. Eksikse oynatmayı başlatıp yenileyin; aynı uygulamanın akışları ayrı seçeneklerdir.

Ayarlar → Kaydet ve dışa aktar altında altyazı kaydedilip kaydedilmeyeceğini veya seçili ses girişlerinin kaydedilip kaydedilmeyeceğini seçin. İki anahtar da varsayılan olarak kapalıdır. Açıldığında içerik, özel yerel oturum dosyalarına artımlı yazılır; sistem ve mikrofon sesi ayrı kalır. Bir seçeneği kapatmak geçerli oturumun içeriğini temizler; kayıtlı oturumların açıkça silinmesi gerekir.

Kayıtlı oturumları ada göre bulun veya metin ya da ses içerenleri süzün. Okuma görünümünü açmak için bir oturum seçin; Geri, liste konumunu geri yükler. Özgün metni ve çeviriyi arayın, bir dili veya ikisini okuyun ve tek tek pasajları kopyalayın. Okuma görünümünde Dışa aktar ve Daha fazla vardır; Daha fazla, kayıtlı oturumlar için Yeniden adlandır ve Sil içerir.

Kullanılabilir biçimler arasından TXT, Markdown veya WAV seçmek için Dışa aktar’ı kullanın. Metin dışa aktarmaları, arama sonuçlarından bağımsız olarak seçili oturumun tamamını içerir: özgün metin, çeviri veya ikisini, isteğe bağlı onay zamanlarıyla seçin. WAV için ikisi de kaydedildiyse ses kaynağını seçin. Kayıtlı oturumlar canlı altyazılar çalışırken dışa aktarılabilir; geçerli oturumu dışa aktarmadan önce canlı altyazıları durdurun.

Bir kaydı oynatmadan önce canlı altyazıları durdurun. Sesi yükleyip oynatmak için okuma görünümünde Oynat’a basın, sonra duraklatın, geçen ve toplam süreyi denetleyin veya aramak için ilerleme kaydırıcısını sürükleyin. Yükleme veya oynatma başarısız olursa yeniden deneyin. Durdurulmuş geçerli bir oturum, hâlâ kullanılabilen sesi de oynatabilir; normal Durdur genellikle onu kayıtlı oturum listesine taşır.

Başka bir masaüstü oturumu başlatmak, ekranda zaten bulunan sınırlı onaylı altyazıları korur. Temizle onları kaldırır. Bu, döküm kaydını açmaz, eski satırları yeni oturumun kayıtlı dökümüne kopyalamaz ve uygulamadan çıktıktan sonra kaydedilmemiş altyazıları geri yüklemez.

Her oturumda 10.000 onaylı altyazı çifti veya 2 MiB metin sınırından hangisine önce ulaşılırsa altyazı kaydı o noktada durur. Sistem sesi ve mikrofon ayrı kaydedilir ve toplam 1 GiB sınırını paylaşır. Yalnızca sınırına ulaşan içeriğin kaydı durur. Canlı altyazılar devam eder.

İki kaynağı aynı anda kesintisiz kaydettiğinizde 24 kHz’de yaklaşık 3 saat 6 dakika, 16 kHz’de ise 4 saat 39 dakika kayıt yapabilirsiniz. Tek kaynakta süre yaklaşık iki katına çıkar. Oturum sonunda WAV’a dönüştürme işlemi geçici olarak kayıt boyutu kadar ek boş disk alanı gerektirebilir. Disk alanı yetersizse kayıt erken durabilir veya dosya kaydedilemeyebilir.

Altyazıların zaman damgaları onay anını gösterir. WAV dosyası duraklamaları ve yeniden bağlanma aralıklarını içermez. Bu nedenle oynatma süresi zaman damgalarıyla bire bir örtüşmez.

<a id="subtitles"></a>

## Altyazı görünümü

Masaüstü arayüz dilini Ayarlar → Genel’de seçin: Basitleştirilmiş Çince, Geleneksel Çince, İngilizce, Japonca, Almanca, Korece, Fransızca, Tayca, Rusça, İspanyolca, Brezilya Portekizcesi, İtalyanca, Vietnamca, Endonezce, Türkçe, Lehçe, Felemenkçe, Ukraynaca, Arapça veya Malayca. Sistem seçeneği sistem dilini izler; arayüz dilini değiştirmek geçerli düzenlemeleri ve altyazı durumunu korur. Tanıma ve çeviri dilleri ayrı seçilir.

Ayarlar’da beş altyazı renk örneğinden birini seçin (varsayılan beyaz) veya ardından gelen özel örneği kullanarak masaüstü renk seçicisini açın. Sistem sesi ve mikrofonun ayrı renk ayarları vardır. Önizleme ve yüzen altyazılar, Odak modu dahil hemen güncellenir. İki dilli modda özgün metin çeviriden görsel olarak daha yumuşak kalır.

Saati göster, altyazı ayarlarında ve yüzen denetimlerde bulunur ve varsayılan olarak kapalıdır. Açıkken, Odak modu dahil, sistem sesi ve mikrofondan onaylanan altyazıların yanında yerel onay saatini (HH:mm:ss) gösterir. Konuşmanın başladığı anı değil, altyazının onaylandığı anı işaretler. Sistem sesine geri dönünce kalan mikrofon satırları küçük bir kaynak simgesi tutar. Yüzen denetimler duraklatma ve sürdürme de sağlar.

Ayarlar’da, yüzen denetim panelinde veya tepside Yalnızca çeviri, Orijinal + çeviri veya Yalnızca orijinal’i seçin. macOS’ta ⌘⇧B veya Windows/Linux X11’de Ctrl+Shift+B ile anında geçin. Wayland’da masaüstü ayarlarında `mimi --cycle-subtitle-display` komutunu bağlayın. Bu, çeviriyi yeniden başlatmadan gördüğünüzü değiştirir. İki dilli mod onaylı cümleleri eşler ve çeviri beklenirken tanınan özgün metni önceden gösterir.

Yüzen altyazı penceresinin konumunu macOS’ta ⌘⇧L veya Windows/Linux X11’de Ctrl+Shift+L ile kilitleyin veya kilidini açın. Wayland’da masaüstü ayarlarında `mimi --toggle-lock` komutunu bağlayın.

Altyazıları daha erken göster açıkken pencere hâlâ değişebilecek taslakları gösterir. Onaylı sonuçları beklemek için kapatın; kesintisiz konuşmanın görünmesi daha uzun sürebilir. Bu görüntüleme seçimi bir taslağı kayıtlı geçmişe dönüştürmez.

<a id="errors"></a>

## Tanıma hataları

Tanıma hataları, var olan altyazıların yanında altyazı penceresinde görünür kalır. Tam açıklama ve kurtarma eylemleri için yüzen denetim panelini açın. Tanınan bir yapılandırma hatası Modeller ve hizmetler ayarlarını sunar; geçici bağlantı veya hizmet hataları Yeniden dene sunar. Etkilenen yapılandırmayı düzeltmek veya değiştirmek, ses başlatmadan başarısız oturumu boşta duruma döndürür. Hazır olunca Canlı altyazılar’ı yeniden başlatın.

Ayarlar → Tanılama, ses girişi, çeviri durumu, son ölçümler ve olayların anlık görüntüsünü, ilgili ayarlara kısayollarla gösterir. GitHub geri bildirimi için yenileyin veya raporu kopyalayın; göndermeden önce gözden geçirin. Raporlar kimlik bilgilerini ve altyazı metnini içermez. Bu gözlemler bir neden oluşturmaz: olay sayıları cümle sayıları değildir ve ölçümler toplam altyazı gecikmesi değildir.

## Diğer belgeler

[Katkıda bulunma](../.github/CONTRIBUTING.md) · [Güvenlik ve gizlilik](../.github/SECURITY.md)
