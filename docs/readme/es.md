<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Subtítulos traducidos en directo para vídeos, transmisiones y clases en línea.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Última versión"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Descargas totales"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Estado de CI en main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Licencia MIT"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Descargar Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Sitio web</a> · <a href="../usage.es.md">Guía de usuario</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md"><strong>Español</strong></a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Subtítulos traducidos en directo sin otra suscripción más.** Mimi es una alternativa gratuita y de código abierto a las aplicaciones de subtítulos en directo de pago. Conecta tus propios servicios de reconocimiento de voz y traducción para añadir subtítulos a vídeos, transmisiones y clases en línea.

<!-- mimi-preview:start -->
![Mimi — diálogo en inglés con subtítulos en español](../assets/readme-preview-es.webp)
<!-- mimi-preview:end -->

## Qué puedes hacer

- **Lee ambos idiomas.** Sigue vídeos, transmisiones y clases en línea con subtítulos bilingües, o muestra solo la traducción o solo el texto original.
- **Mantén la imagen despejada.** Mueve los subtítulos y ajusta el tamaño y el color del texto. El Modo inmersivo oculta los controles y el modo de clics transparentes te permite usar la aplicación que está debajo.
- **Elige qué escuchar.** En escritorio, captura el audio de una sola aplicación en macOS / Windows 11 o un flujo de reproducción individual en Linux.
- **Guarda para después.** En escritorio, activa el guardado de subtítulos o la grabación de audio para exportar subtítulos en TXT / Markdown o audio en WAV. Ambas funciones están desactivadas de forma predeterminada.

## Primeros pasos

Los servicios en la nube requieren tu propia clave de API y el proveedor puede cobrar por su uso. El audio capturado o el texto reconocido se envía al servicio que elijas.

Los Mac compatibles con chip de Apple y macOS 26+ también pueden usar los [servicios locales de Apple (en inglés)](../provider-setup.md#apple-speech) sin claves de API tras descargar los recursos de idioma necesarios.

**Reconocimiento de voz de OpenRouter:** OpenRouter es una opción de proveedor independiente dentro del grupo Servicios en la nube, con su propio icono de marca junto a OpenAI, Gemini, xAI, Azure y otros. Tanto en escritorio como en Android aparece en ese grupo. Introduce tu clave de API de OpenRouter; el modelo predeterminado es `openai/whisper-1`. El extremo está fijado en `https://openrouter.ai/api/v1` y el audio se envía como JSON en base64 a `/api/v1/audio/transcriptions`. El texto reconocido se traduce con un servicio de traducción de texto aparte (el preajuste de texto OpenRouter existente sigue sirviendo para traducir).

1. **Descarga e instala.** Elige el paquete para tu sistema en la [página de descargas](https://github.com/yuxino/mimi/releases/latest): DMG para macOS 13+ (Apple silicon o Intel), EXE para Windows x64 o AppImage / DEB para Linux x86_64. Para Android 10+, sigue la [guía de instalación (en inglés)](../../android/README.md#start).
2. **Configura un servicio.** Abre Ajustes → Modelos y servicios, añade OpenAI, Gemini, xAI u otro servicio compatible, introduce sus credenciales y guarda. La [guía de configuración (en inglés)](../provider-setup.md#choose) explica dónde obtenerlas y qué introducir.
3. **Elige el audio y los idiomas.** Abre Audio e idiomas y selecciona el idioma hablado y el idioma de traducción. El audio del ordenador está seleccionado de forma predeterminada. Elige Micrófono para traducir tu propia voz, o selecciona ambas fuentes.
4. **Inicia los subtítulos.** Activa Subtítulos en directo en la página Subtítulos, concede los permisos solicitados y reproduce un vídeo, una transmisión u otro contenido con voz.

## ¿Necesitas ayuda?

La [guía de usuario](../usage.es.md) cubre la instalación, los permisos, la visualización y el guardado. Si no aparecen subtítulos, empieza por [errores de reconocimiento](../usage.es.md#errors). También puedes [informar de un problema](https://github.com/yuxino/mimi/issues).

## Contribuir

Los pull requests y las contribuciones asistidas por IA son bienvenidos. Consulta la [guía de contribución (en inglés y chino)](../../.github/CONTRIBUTING.md) para empezar.

<details>
<summary>Colaboradores y comunidad</summary>

## Colaboradores

Gracias a todos los que escriben código, informan de problemas, prueban Mimi o lo comparten (๑•̀ㅂ•́)و✧

Un agradecimiento especial a [@yebuwudong](https://github.com/yebuwudong) por la [aplicación de Android](https://github.com/yuxino/mimi/pull/37), y a [@LLLin000](https://github.com/LLLin000) por la [animación de subtítulos](https://github.com/yuxino/mimi/pull/67) y las [mejoras de audio en Windows](https://github.com/yuxino/mimi/pull/89).

Gracias también a [@Chtholly000](https://github.com/Chtholly000) por mejorar los [subtítulos continuos de Gemini y la rotación planificada de conexiones](https://github.com/yuxino/Mimi/pull/176).

Gracias a [@EmmetZ](https://github.com/EmmetZ) por corregir los [controles superpuestos de Wayland](https://github.com/yuxino/Mimi/pull/242) y añadir la [captura de flujos de reproducción individuales en Linux](https://github.com/yuxino/Mimi/pull/275) y los [iconos de aplicación para flujos de reproducción](https://github.com/yuxino/Mimi/pull/304).

Gracias a [@wangmian0](https://github.com/wangmian0) por [desactivar el modo de razonamiento en la traducción de subtítulos en directo con DeepSeek](https://github.com/yuxino/Mimi/pull/270).

Gracias a [@hubumulity](https://github.com/hubumulity) por el [ajuste de cantidad de subtítulos visibles](https://github.com/yuxino/Mimi/pull/303).

Gracias a [@ryannyui](https://github.com/ryannyui) por las [correcciones de compatibilidad gráfica de Linux AppImage y la actualización de la cadena de herramientas](https://github.com/yuxino/Mimi/pull/312).

Gracias a [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) por solicitar el reconocimiento de voz de OpenRouter y compartir la documentación de la API.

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

[Todos los colaboradores](https://github.com/yuxino/mimi/graphs/contributors)

## Comunidad

Gracias a las personas de [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305) y [Eleduck](https://eleduck.com/) por probar Mimi, compartir comentarios y correr la voz.

</details>

[MIT](../../LICENSE) © 2026 yuxino
