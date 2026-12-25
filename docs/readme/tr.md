<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Videolar, canlı yayınlar ve çevrimiçi dersler için gerçek zamanlı çevrilmiş altyazılar.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Son sürüm"></a>
    <a href="https://github.com/yuxino/mimi/stargazers"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Toplam indirme"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main dalındaki CI durumu"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT lisansı"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Mimi’yi İndir</strong></a> · <a href="https://mimi.yuxino.cn/tr/">Web sitesi</a> · <a href="../usage.tr.md">Kullanım kılavuzu</a> · <a href="../provider-setup.md#choose">Hizmet kurulumu</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md"><strong>Türkçe</strong></a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a>
  </p>
</div>

<p align="center"><strong>Masaüstü</strong></p>

<!-- mimi-preview:start -->
![Mimi — Türkçe altyazılı İngilizce diyalog](../assets/readme-preview-tr.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/tr/?lang=tr#android-setup">Mimi ana ekranını görüntüle</a></p>

<p align="center" dir="ltr">
  <img width="648" src="../assets/android/tr-overlay.webp" alt="Yatay ekranda iki dilde kayan altyazılar">
  <img width="164" src="../assets/android/tr-style.webp" alt="Altyazı stili ayarları">
</p>

<p align="center"><em>Android görüntüleri Android 15 emülatöründe alındı. Her iki önizlemede de örnek diyalog kullanılıyor.</em></p>

## İndir

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/macos.svg" height="90" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/windows.svg" height="90" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/linux.svg" height="90" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="../assets/platforms/android.svg" height="90" alt="Android 10+ (APK)"></a>
</p>

[Hizmet kurulumu](../provider-setup.md#choose) · [Kullanım kılavuzu](../usage.tr.md) · [Katkıda bulun](../../.github/CONTRIBUTING.md) · [Güvenlik](../../.github/SECURITY.md)

## Özellikler

- **Canlı çift dilli altyazılar**: çift dil / çeviri / orijinal anında geçiş, üstte sabitleme ve tıklama geçişi
- **Uygulama bazlı ses yakalama**: tek uygulama (macOS / Win 11), tek akış (Linux), mikrofon veya ikisi birden
- **Ücretsiz ve açık kaynaklıdır.** Bulut hizmetleri için kendi erişim bilgilerinizi kullanırsınız. Kullanıma göre ücret alınabilir. Apple çipli ve macOS 26 veya üzeri bir Mac’te uygun dil paketleriyle konuşmayı cihazda tanıyıp çevirebilirsiniz.
- **Altyazı kaydı varsayılan olarak kapalıdır.** Masaüstünde ve Android’de altyazıları kaydedip TXT veya Markdown biçiminde dışa aktarabilirsiniz. Masaüstünde ses kaydı da varsayılan olarak kapalıdır. Sistem sesi ve mikrofon kayıtları için oturum başına toplam sınır 1 GiB’dir. Her iki kaydı ayrı WAV dosyaları olarak dışa aktarabilirsiniz.

## Sağlayıcılar

Mimi’yi kullanmanın iki basit yolu:

- **Doğrudan Eşzamanlı Çeviri**: `Ses → Orijinal + Çeviri` tek hizmetle, en kolay kurulum
- **Tanı + Çevir**: `Ses → Konuşma Tanıma → Metin Çevirisi`, modelleri özgürce eşleştirin veya yalnızca orijinali gösterin

**Ses Hizmetleri**

Kurulum yönergeleri için logoyu seçin. Desteklenen modlar ve diller hizmete göre değişir.

<p>
  <a href="../provider-setup.md#openai-realtime"><img src="../assets/providers/openai.svg" height="48" alt="OpenAI"></a>
  <a href="../provider-setup.md#google-gemini"><img src="../assets/providers/gemini.svg" height="48" alt="Google Gemini"></a>
  <a href="../provider-setup.md#xai-grok"><img src="../assets/providers/xai.svg" height="48" alt="xAI Grok"></a>
  <a href="../provider-setup.md#openrouter"><img src="../assets/providers/openrouter.svg" height="48" alt="OpenRouter"></a>
  <a href="../provider-setup.md#azure-openai"><img src="../assets/providers/azure.svg" height="48" alt="Azure OpenAI"></a>
  <a href="../provider-setup.md#alibaba-cloud"><img src="../assets/providers/alibaba-cloud.svg" height="48" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.md#volcano-engine"><img src="../assets/providers/volcano-engine.svg" height="48" alt="Volcano Engine"></a>
  <a href="../provider-setup.md#tencent-cloud"><img src="../assets/providers/tencent-cloud.svg" height="48" alt="Tencent Cloud"></a>
  <a href="../provider-setup.md#baidu-translate"><img src="../assets/providers/baidu-translate.svg" height="48" alt="Baidu Translate"></a>
  <a href="../provider-setup.md#apple-speech"><img src="../assets/providers/apple-speech.svg" height="48" alt="Apple Speech"></a>
</p>

Ayrıca [özel konuşma tanıma](../provider-setup.md#custom-recognition) (OpenAI uyumlu HTTP: OpenAI / OpenRouter / Groq / SiliconFlow / yerel Faster-Whisper ve Realtime / DashScope WS) ve [özel uç noktalar](../provider-setup.md#custom-endpoint) desteklenir.

**Metin Çevirisi** (Tanı + Çevir ile özgürce eşleştirin)

<p>
  <a href="../provider-setup.md#deepl"><img src="../assets/providers/deepl.svg" height="48" alt="DeepL"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/deepseek.svg" height="48" alt="DeepSeek"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qwen.svg" height="48" alt="Qwen"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/kimi.svg" height="48" alt="Kimi"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/siliconflow.svg" height="48" alt="SiliconFlow"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/index-translate.svg" height="48" alt="Index-Translate"></a>
  <a href="../provider-setup.md#apple-translation"><img src="../assets/providers/apple-translate.svg" height="48" alt="Apple Translate"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/ollama.svg" height="48" alt="Ollama"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/lm-studio.svg" height="48" alt="LM Studio"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/tokenhub.svg" height="48" alt="TokenHub"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qianfan.svg" height="48" alt="Qianfan"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/volcano-ark.svg" height="48" alt="Volcano Ark"></a>
</p>

OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) ve tüm [OpenAI uyumlu API’ler](../provider-setup.md#openai-compatible) de desteklenir.

## Star History

Mimi işinize yaradıysa projeye bir **Star** vererek destek olabilirsiniz!

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
