<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Субтитры с переводом в реальном времени для видео, трансляций и онлайн-занятий.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Последний релиз"></a>
    <a href="https://github.com/yuxino/mimi/stargazers"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Всего загрузок"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Статус CI в main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Лицензия MIT"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Скачать Mimi</strong></a> · <a href="https://mimi.yuxino.cn/ru/">Сайт</a> · <a href="../usage.ru.md">Руководство пользователя</a> · <a href="../provider-setup.md#choose">Настройка сервисов</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md"><strong>Русский</strong></a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a>
  </p>
</div>

<p align="center"><strong>На компьютере</strong></p>

<!-- mimi-preview:start -->
![Mimi — английские диалоги с русскими субтитрами](../assets/readme-preview-ru.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/ru/?lang=ru#android-setup">Открыть снимок главного экрана</a></p>

<p align="center" dir="ltr">
  <img width="648" src="../assets/android/ru-overlay.webp" alt="Двуязычные субтитры поверх видео в альбомной ориентации">
  <img width="164" src="../assets/android/ru-style.webp" alt="Настройки оформления субтитров">
</p>

<p align="center"><em>Снимки экрана Android сделаны в эмуляторе Android 15. В обеих версиях показан пример диалога.</em></p>

## Скачать

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/macos.svg" height="90" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/windows.svg" height="90" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/linux.svg" height="90" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="../assets/platforms/android.svg" height="90" alt="Android 10+ (APK)"></a>
</p>

[Настройка сервисов](../provider-setup.md#choose) · [Руководство](../usage.ru.md) · [Участие](../../.github/CONTRIBUTING.md) · [Безопасность](../../.github/SECURITY.md)

## Возможности

- **Двуязычные субтитры на лету**: два языка, только перевод или оригинал, поверх окон и сквозной клик
- **Захват по приложению**: одно приложение (macOS / Win 11), один поток (Linux), микрофон или оба сразу
- **Бесплатное приложение с открытым исходным кодом.** Для облачных сервисов нужны ваши учётные данные. За использование может взиматься плата. На Mac с чипом Apple и macOS 26 или новее распознавание и перевод работают локально при наличии подходящих языковых пакетов.
- **Сохранение субтитров по умолчанию отключено.** На компьютере и в Android можно сохранять субтитры и экспортировать их в TXT или Markdown. На компьютере запись звука тоже отключена по умолчанию. Для системного звука и микрофона действует общий лимит 1 GiB на сеанс. Каждую дорожку можно экспортировать в отдельный файл WAV.

## Провайдеры

Два простых способа работы — выберите удобный:

- **Прямой синхронный перевод**: `Аудио → Оригинал + Перевод` через один сервис, проще всего
- **Распознавание + Перевод**: `Аудио → Распознавание речи → Текстовый перевод`, любая связка или только оригинал

**Голосовые сервисы**

Выберите логотип, чтобы открыть инструкцию по настройке. Доступные режимы и языки зависят от сервиса.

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

Также поддерживается [своё распознавание речи](../provider-setup.md#custom-recognition) (OpenAI-совместимый HTTP: OpenAI / OpenRouter / Groq / SiliconFlow / локальный Faster-Whisper, и Realtime / DashScope WS) и [свои адреса API](../provider-setup.md#custom-endpoint).

**Текстовый перевод** (для связки «Распознавание + Перевод»)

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

Также поддерживается OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) и любой [OpenAI-совместимый API](../provider-setup.md#openai-compatible).

## Star History

Если Mimi оказался полезен, поддержите проект звездой **Star**!

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
