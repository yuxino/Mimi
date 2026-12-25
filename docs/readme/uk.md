<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Субтитри з перекладом наживо для відео, трансляцій та онлайн-занять.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Останній реліз"></a>
    <a href="https://github.com/yuxino/mimi/stargazers"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Усього завантажень"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Статус CI у main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Ліцензія MIT"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Завантажити Mimi</strong></a> · <a href="https://mimi.yuxino.cn/uk/">Вебсайт</a> · <a href="../usage.uk.md">Посібник користувача</a> · <a href="../provider-setup.md#choose">Налаштування служб</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md"><strong>Українська</strong></a> · <a href="ar.md" dir="rtl">العربية</a>
  </p>
</div>

<p align="center"><strong>На комп’ютері</strong></p>

<!-- mimi-preview:start -->
![Mimi — англійський діалог з українськими субтитрами](../assets/readme-preview-uk.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/uk/?lang=uk#android-setup">Переглянути знімок головного екрана</a></p>

<p align="center" dir="ltr">
  <img width="648" src="../assets/android/uk-overlay.webp" alt="Двомовні субтитри поверх відео в альбомній орієнтації">
  <img width="164" src="../assets/android/uk-style.webp" alt="Налаштування вигляду субтитрів">
</p>

<p align="center"><em>Знімки екрана Android зроблено в емуляторі Android 15. В обох версіях наведено приклад діалогу.</em></p>

## Завантажити

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/macos.svg" height="90" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/windows.svg" height="90" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/linux.svg" height="90" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="../assets/platforms/android.svg" height="90" alt="Android 10+ (APK)"></a>
</p>

[Налаштування служб](../provider-setup.md#choose) · [Посібник](../usage.uk.md) · [Долучитися](../../.github/CONTRIBUTING.md) · [Безпека](../../.github/SECURITY.md)

## Можливості

- **Двомовні субтитри наживо**: два мови, лише переклад або оригінал, поверх вікон і прозорість кліків
- **Звук окремої програми**: одна програма (macOS / Win 11), один потік (Linux), мікрофон або обидва
- **Безплатна програма з відкритим кодом.** Для хмарних сервісів потрібні ваші облікові дані. За користування може стягуватися плата. На Mac із чипом Apple і macOS 26 або новішої версії розпізнавання й переклад працюють локально за наявності відповідних мовних пакетів.
- **Збереження субтитрів типово вимкнено.** На комп’ютері та в Android можна зберігати субтитри й експортувати їх у TXT або Markdown. На комп’ютері запис звуку також типово вимкнено. Для системного звуку та мікрофона діє спільний ліміт 1 GiB на сеанс. Кожну доріжку можна експортувати в окремий файл WAV.

## Провайдери

Два прості способи роботи — оберіть зручний:

- **Прямий синхронний переклад**: `Аудіо → Оригінал + Переклад` через одну службу, найпростіше
- **Розпізнавання + Переклад**: `Аудіо → Розпізнавання мовлення → Текстовий переклад`, вільне поєднання або лише оригінал

**Голосові служби**

Виберіть логотип, щоб відкрити інструкцію з налаштування. Доступні режими й мови залежать від сервісу.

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

Також підтримується [власне розпізнавання мовлення](../provider-setup.md#custom-recognition) (OpenAI-сумісний HTTP: OpenAI / OpenRouter / Groq / SiliconFlow / локальний Faster-Whisper, а також Realtime / DashScope WS) і [власні адреси API](../provider-setup.md#custom-endpoint).

**Текстовий переклад** (для режиму «Розпізнавання + Переклад»)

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

Також підтримується OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) і будь-який [OpenAI-сумісний API](../provider-setup.md#openai-compatible).

## Star History

Якщо Mimi став у пригоді, підтримайте проєкт зіркою **Star**!

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
