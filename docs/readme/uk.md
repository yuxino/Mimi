<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Субтитри з перекладом наживо для відео, трансляцій та онлайн-занять.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Останній реліз"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Усього завантажень"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Статус CI у main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Ліцензія MIT"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Завантажити Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Вебсайт</a> · <a href="../usage.uk.md">Посібник користувача</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md"><strong>Українська</strong></a>
  </p>
</div>

<!-- mimi-preview:start -->
![Mimi — англійський діалог з українськими субтитрами](../assets/readme-preview-uk.webp)
<!-- mimi-preview:end -->

**Двомовні субтитри наживо** (дві мови / переклад / оригінал, поверх вікон і прозорість кліків) · **Звук окремої програми** (macOS / Win 11 одна програма, Linux окремий потік, мікрофон або обидва) · **BYOK або локально на Mac** (безкоштовно, open source) · **Приватно за замовчуванням** (збереження й експорт TXT / Markdown / WAV за бажанням).

## Провайдери

**Розпізнавання мовлення та синхронний переклад** (натисніть для налаштування)

<p>
  <a href="../provider-setup.md#openai-realtime"><img src="../assets/providers/openai.svg" height="36" alt="OpenAI"></a>
  <a href="../provider-setup.md#google-gemini"><img src="../assets/providers/gemini.svg" height="36" alt="Google Gemini"></a>
  <a href="../provider-setup.md#xai-grok"><img src="../assets/providers/xai.svg" height="36" alt="xAI Grok"></a>
  <a href="../provider-setup.md#openrouter"><img src="../assets/providers/openrouter.svg" height="36" alt="OpenRouter"></a>
  <a href="../provider-setup.md#azure-openai"><img src="../assets/providers/azure.svg" height="36" alt="Azure OpenAI"></a>
  <a href="../provider-setup.md#alibaba-cloud"><img src="../assets/providers/alibaba-cloud.svg" height="36" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.md#volcano-engine"><img src="../assets/providers/volcano-engine.svg" height="36" alt="Volcano Engine"></a>
  <a href="../provider-setup.md#tencent-cloud"><img src="../assets/providers/tencent-cloud.svg" height="36" alt="Tencent Cloud"></a>
  <a href="../provider-setup.md#baidu-translate"><img src="../assets/providers/baidu-translate.svg" height="36" alt="Baidu Translate"></a>
  <a href="../provider-setup.md#apple-speech"><img src="../assets/providers/apple-speech.svg" height="36" alt="Apple Speech"></a>
</p>

Також підтримується [власне розпізнавання мовлення](../provider-setup.md#custom-recognition) (OpenAI-сумісний HTTP: Groq / SiliconFlow / локальний Faster-Whisper, а також Realtime / DashScope WS) і [власні адреси API](../provider-setup.md#custom-endpoint).

**Текстовий переклад** (вільне поєднання)

<p>
  <a href="../provider-setup.md#deepl"><img src="../assets/providers/deepl.svg" height="36" alt="DeepL"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/deepseek.svg" height="36" alt="DeepSeek"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qwen.svg" height="36" alt="Qwen"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/kimi.svg" height="36" alt="Kimi"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/siliconflow.svg" height="36" alt="SiliconFlow"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/index-translate.svg" height="36" alt="Index-Translate"></a>
  <a href="../provider-setup.md#apple-translation"><img src="../assets/providers/apple-translate.svg" height="36" alt="Apple Translate"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/ollama.svg" height="36" alt="Ollama"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/lm-studio.svg" height="36" alt="LM Studio"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/tokenhub.svg" height="36" alt="TokenHub"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qianfan.svg" height="36" alt="Qianfan"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/volcano-ark.svg" height="36" alt="Volcano Ark"></a>
</p>

Також підтримується OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) і будь-який [OpenAI-сумісний API](../provider-setup.md#openai-compatible).

## Завантажити

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/macos.svg" height="36" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/windows.svg" height="36" alt="Windows x64 (EXE / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/linux.svg" height="36" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="../assets/platforms/android.svg" height="36" alt="Android 10+ (APK)"></a>
</p>

[Налаштування служб](../provider-setup.md#choose) · [Посібник](../usage.uk.md) · [Долучитися](../../.github/CONTRIBUTING.md) · [Безпека](../../.github/SECURITY.md)

## Star History

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
