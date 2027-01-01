<div align="center">
  <a href="https://github.com/yuxino/Mimi/blob/3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@3c3f0758e8c0820d653ac9746f2123ced17b2262/docs/brand/product-icon.png" width="96" alt="Mimi"></a>
  <h1>Mimi</h1>
  <p>Subtítulos traducidos en directo para vídeos, transmisiones y clases en línea.</p>
  <p><a href="https://mimi.yuxino.cn/es/">Sitio web</a> · <a href="https://github.com/yuxino/mimi/releases/latest"><strong>Descargar Mimi</strong></a> · <a href="../usage.es.md">Guía de usuario</a> · <a href="../provider-setup.md#choose">Configurar servicios (inglés)</a></p>
  <p>
    <a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <strong>Español</strong> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a> · <a href="ms.md">Bahasa Melayu</a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Última versión"></a>
    <a href="https://github.com/yuxino/mimi"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Descargas totales"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Estado de CI en main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Licencia MIT"></a>
  </p>
</div>

<p align="center"><strong>Escritorio</strong></p>

<!-- mimi-preview:start -->
[![Mimi — diálogo en inglés con subtítulos en español](https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/readme-preview-es.webp)](../assets/readme-preview-es.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/es/?lang=es#android-setup">Ver la pantalla de inicio de Mimi</a></p>

<p align="center" dir="ltr">
  <a href="../assets/android/es-overlay.webp"><img width="648" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/es-overlay.webp" alt="Subtítulos flotantes en dos idiomas en modo horizontal"></a>
  <a href="../assets/android/es-style.webp"><img width="164" src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/android/es-style.webp" alt="Ajustes del estilo de los subtítulos"></a>
</p>

<p align="center"><em>Las capturas de Android se hicieron en un emulador de Android 15. Ambas vistas usan un diálogo de ejemplo.</em></p>

## Descargar

<p align="center" dir="ltr">
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/macos.svg" width="144" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/windows.svg" width="144" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/linux.svg" width="144" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/platforms/android.svg" width="144" alt="Android 10+ (APK)"></a>
</p>

[Contribuir](../../.github/CONTRIBUTING.md) · [Seguridad](../../.github/SECURITY.md)

## Características

- **Subtítulos bilingües en directo**: bilingüe, solo traducción u original, ventana fija y clic transparente
- **Audio por aplicación**: una app (macOS / Win 11), un flujo (Linux), micrófono o ambos a la vez
- **Gratis y de código abierto.** Usa tus propias credenciales para los servicios en la nube, que pueden cobrar por uso. En un Mac con chip de Apple y macOS 26 o posterior, los paquetes de idiomas compatibles permiten reconocer y traducir la voz en el dispositivo.
- **El guardado de subtítulos está desactivado por defecto.** En el ordenador y en Android puedes guardarlos y exportarlos en TXT o Markdown. En el ordenador, la grabación también está desactivada por defecto. El audio del sistema y el del micrófono comparten un límite de 1 GiB por sesión y se pueden exportar en archivos WAV separados.

## Proveedores

Dos formas sencillas de usar Mimi:

- **Traducción directa**: `Audio → Original + Traducción` con un solo servicio, lo más fácil
- **Reconocer + Traducir**: `Audio → Voz a texto → Traducción de texto`, combina modelos libremente o muestra solo el original

**Servicios de voz**

Selecciona un logotipo para ver la configuración. Los modos e idiomas disponibles dependen del servicio.

<p align="center" dir="ltr">
  <a href="../provider-setup.md#openai-realtime"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/openai.svg" height="46" alt="OpenAI"></a>
  <a href="../provider-setup.md#google-gemini"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/gemini.svg" height="46" alt="Google Gemini"></a>
  <a href="../provider-setup.md#xai-grok"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/xai.svg" height="46" alt="xAI Grok"></a>
  <a href="../provider-setup.md#openrouter"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/openrouter.svg" height="46" alt="OpenRouter"></a>
  <a href="../provider-setup.md#azure-openai"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/azure.svg" height="46" alt="Azure OpenAI"></a>
  <a href="../provider-setup.md#alibaba-cloud"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/alibaba-cloud.svg" height="46" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.md#volcano-engine"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/volcano-engine.svg" height="46" alt="Volcano Engine"></a>
  <a href="../provider-setup.md#tencent-cloud"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/tencent-cloud.svg" height="46" alt="Tencent Cloud"></a>
  <a href="../provider-setup.md#baidu-translate"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/baidu-translate.svg" height="46" alt="Baidu Translate"></a>
  <a href="../provider-setup.md#apple-speech"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/apple-speech.svg" height="46" alt="Apple Speech"></a>
</p>

También admite [reconocimiento personalizado](../provider-setup.md#custom-recognition) (HTTP compatible con OpenAI: OpenAI / OpenRouter / Groq / SiliconFlow / Faster-Whisper local, y Realtime / DashScope WS) y [endpoints personalizados](../provider-setup.md#custom-endpoint).

**Traducción de texto** (combínala con Reconocer + Traducir)

<p align="center" dir="ltr">
  <a href="../provider-setup.md#deepl"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/deepl.svg" height="46" alt="DeepL"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/deepseek.svg" height="46" alt="DeepSeek"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/qwen.svg" height="46" alt="Qwen"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/kimi.svg" height="46" alt="Kimi"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/siliconflow.svg" height="46" alt="SiliconFlow"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/index-translate.svg" height="46" alt="Index-Translate"></a>
  <a href="../provider-setup.md#apple-translation"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/apple-translate.svg" height="46" alt="Apple Translate"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/ollama.svg" height="46" alt="Ollama"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/lm-studio.svg" height="46" alt="LM Studio"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/tokenhub.svg" height="46" alt="TokenHub"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/qianfan.svg" height="46" alt="Qianfan"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="https://cdn.jsdelivr.net/gh/yuxino/Mimi@main/docs/assets/providers/volcano-ark.svg" height="46" alt="Volcano Ark"></a>
</p>

También admite OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) y cualquier [API compatible con OpenAI](../provider-setup.md#openai-compatible).

## Herramientas de la comunidad

[Mimi Companion](https://github.com/Zou-Zhongyuan/mimi-companion) es un proyecto independiente de [@Zou-Zhongyuan](https://github.com/Zou-Zhongyuan). En un Mac con chip de Apple, permite transcribir audio en local con MLX-Whisper y organizar los subtítulos y las grabaciones por asignatura. [Configuración y privacidad](../provider-setup.md#mlx-whisper)

## Star History

Si Mimi te resulta útil, ¡regálale una **Star**!

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
