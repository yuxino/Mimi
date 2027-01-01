# Uso de Mimi

[Volver al README](readme/es.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

Los enlaces de activación, los campos de credenciales y los modelos actuales están en la [guía de configuración de servicios (inglés)](provider-setup.md#services).

Qué necesitas:

- [Instalar y actualizar](#start)
- [Visualización de subtítulos](#subtitles)
- [Audio y sesiones guardadas](#saving)
- [Errores de reconocimiento](#errors)

Las versiones anteriores llaman a Modelos y servicios «Voz y traducción».

<a id="start"></a>

## Instalar y actualizar

**Android 10+** · En **Servicios**, elige un servicio de voz y guarda la configuración. En **Subtítulos**, elige la entrada de audio y los idiomas. [Guía de Android (inglés)](../android/README.md#start)

**macOS · Windows · Linux**

1. Descarga el DMG de Apple silicon o Intel para macOS, un EXE, MSI o ZIP portable de Windows x64, o un .deb / AppImage de Linux x86_64 desde la [última versión](https://github.com/yuxino/mimi/releases/latest), o compila desde el código.
2. <a id="desktop-service"></a>Abre Ajustes → Modelos y servicios, añade una configuración, introduce las credenciales que pide el servicio y guarda. Elige los idiomas de reconocimiento y de traducción.
3. Reproduce algo y activa Subtítulos en directo en Subtítulos. También puedes empezar desde el menú nativo del icono de mimi en la barra de menús o la bandeja. En macOS 14.2+, capturar Todas las aplicaciones o una aplicación concreta admite Solo grabación de audio del sistema. Los permisos de pantalla ya concedidos se reutilizan sin pedir un permiso aparte solo de audio. macOS 13–14.1 requiere Grabación de pantalla y audio del sistema.

El icono de la bandeja usa el menú del sistema para iniciar o detener subtítulos, el modo de visualización, Ajustes y Salir; en macOS también ofrece Mostrar en el Dock. Configura servicios, idiomas, bloqueo y modo inmersivo en Ajustes. Los Mac compatibles pueden usar el reconocimiento de voz local y gratuito de Apple sin clave de API; prepara sus recursos de idioma y elige la traducción de texto por separado.

Los servicios en la nube necesitan tus propias credenciales de API; el uso puede tener coste. Las credenciales de escritorio se guardan en un archivo de texto privado protegido por los permisos del archivo local.

En macOS, en las copias con instalador de Windows y en AppImage de Linux, abre Ajustes → General → Actualización de software. Mimi descarga la actualización con progreso y luego te deja instalarla. Windows vuelve a abrir Mimi al terminar; macOS y AppImage de Linux ofrecen una acción aparte para reiniciar y terminar la actualización. Las versiones anteriores a v1.3.8 necesitan una instalación manual para activar las actualizaciones dentro de la app.

Consulta [configuración del servicio de voz y parámetros de idioma (inglés)](speech-language-setup.md#english) para ejemplos de WebSocket personalizados, detección automática frente a indicaciones, y el rango de idiomas de cada integración.

### Plataformas

- macOS 13+ (Apple silicon e Intel): elige `_aarch64.dmg` para Apple silicon o `_x64.dmg` para Intel. Los paquetes Intel existen desde v1.4.4; la compilación y la firma se comprobaron, pero la captura y los permisos en hardware Intel siguen sin verificarse. Los DMG no están notarizados por Apple. Si el primer arranque se bloquea, elige Abrir de todos modos en Ajustes del Sistema → Privacidad y seguridad. Al actualizar desde una versión antigua, lee las notas de permisos de abajo.
- Windows x64: hay instaladores EXE / MSI de vista previa sin firmar y, desde v1.4.3, un ZIP portable; SmartScreen puede avisar. Extrae `mimi_<version>_x64-portable.zip` y abre `mimi.exe` sin instalar. WebView2 debe estar instalado (suele estarlo en Windows 11). El ZIP no mueve ajustes, credenciales ni archivos exportados a su carpeta; los ajustes y las credenciales privadas siguen en el directorio de usuario de la app, y las exportaciones donde las guardaste. Actualiza esta copia cerrando Mimi y sustituyéndola por un ZIP nuevo de Releases. La versión portable no ejecuta el actualizador del instalador dentro de la app.

- Linux x86_64 en vista previa (base Ubuntu 22.04+): usa el paquete `.deb` o AppImage. Necesita PulseAudio o PipeWire con `pipewire-pulse`, un dispositivo de salida predeterminado que funcione y acceso al archivo privado de credenciales. Por defecto, el audio del sistema usa el monitor de la salida actual; también puedes elegir un flujo de reproducción. Reinicia la sesión después de cambiar el dispositivo de salida predeterminado. Se recomienda X11; los compositores Wayland pueden limitar la posición, siempre encima y el clic transparente. Para atajos en Wayland, usa los comandos que muestra Ajustes para crear atajos del sistema. Usa Ajustes si el escritorio no muestra un icono de bandeja. Minimízalo para que los subtítulos sigan; cerrarlo sale de Mimi en Linux. No hay paquetes Linux ARM64. Consulta [configuración y verificación de Linux (inglés)](development/linux.md).

### Permisos de audio del sistema en macOS

En Todas las aplicaciones y en una aplicación concreta, en macOS 14.2+, las instalaciones nuevas piden Solo grabación de audio del sistema. Para cambiar una instalación existente, cierra Mimi, quita o desactiva su entrada de Grabación de pantalla y audio del sistema en Ajustes del Sistema → Privacidad y seguridad, vuelve a abrir Mimi e inicia los subtítulos. Permite Solo grabación de audio del sistema cuando se pida, o activa Mimi en esa sección. Reinicia Mimi si macOS lo pide. El cambio es opcional; una autorización de pantalla existente sigue funcionando. Si falta el permiso de audio, abre la página de privacidad del sistema desde el mensaje de error, permite Mimi, sigue las instrucciones de reinicio del sistema y reintenta.

### Permisos de macOS después de una actualización

La publicación exige un certificado autofirmado fijo en todas las compilaciones de macOS. Las versiones hasta v1.4.1 usaban firmas ad hoc que cambiaban en cada compilación; instalar la primera versión con la identidad fija puede pedir un permiso de grabación nuevo. Este cambio del código no altera una app ya instalada. La firma fija evita que la identidad cambie con cada compilación; no promete que macOS no vuelva a pedir consentimiento. Borrar un certificado de firma local no cambia la identidad de la app instalada ni lo corrige. Mantén la app de publicación en `/Applications/mimi.app` y usa `/Applications/mimi-dev.app` para desarrollo. Cada app conserva su anclaje de firma y su autorización de grabación; una compilación de desarrollo no debe heredar la identidad cambiada de la app de publicación.

La grabación está activada, pero Mimi sigue diciendo que el permiso fue denegado: primero cierra y vuelve a abrir Mimi y sigue el aviso normal. Si la captura sigue denegada:

1. Cierra la app afectada. En Ajustes del Sistema → Privacidad y seguridad → Grabación de pantalla y audio del sistema (el nombre varía según la versión de macOS), selecciona y quita solo su entrada antigua: **mimi** para la app de publicación o **mimi-dev** para desarrollo.
2. Usa + para añadir el `/Applications/mimi.app` o `/Applications/mimi-dev.app` correspondiente, activa su permiso y completa tú la autenticación del sistema. Deja en paz la otra app de Mimi y las entradas que no tengan que ver.
3. Vuelve a abrir esa misma app, inicia los subtítulos con el atajo o el control Iniciar, y reproduce audio con voz para comprobar que los subtítulos aparecen de verdad. Un interruptor activado no confirma por sí solo la recuperación.

Esto quita una autorización de grabación antigua, no un certificado ni una clave de API. Si un intento no basta, deja de repetir el restablecimiento y [informa del error](https://github.com/yuxino/mimi/issues), con tus versiones de macOS y de Mimi y el origen de la instalación. No incluyas claves de API ni el texto de los subtítulos.

Las credenciales de escritorio se guardan en un archivo de texto privado protegido por permisos de archivo. Las credenciales antiguas del sistema se importan una vez y se borran después de verificar la copia guardada. Esa importación puede pedir autorización del almacén antiguo; después, cambiar, guardar y actualizar usan solo el archivo. Si faltan o están dañadas las credenciales locales, no se vuelve al Llavero. Una petición de `codesign` de una clave privada de firma es un aviso aparte del momento de compilar.

## Configuraciones de servicio

Cada configuración de servicio de escritorio puede recordar un par de idiomas de reconocimiento y traducción. Activa la configuración y elige los idiomas, abre sus detalles en Ajustes → Modelos y servicios y usa **Recordar idiomas actuales**. Para cambiar o quitar el par guardado, usa de forma explícita **Actualizar con los idiomas actuales** o **Eliminar par guardado**.

Cambiar a una configuración o volver a aplicarla restaura su par guardado. Los cambios temporales de idioma no lo sobrescriben. Los controles flotantes muestran el par guardado bajo el nombre de la configuración. Pulsa la información del servicio en la cabecera de los subtítulos para abrir los detalles de la configuración actual.

<a id="saving"></a>

## Audio y sesiones guardadas

El escritorio usa el audio del sistema de forma predeterminada. En Ajustes o en los controles flotantes, elige audio del sistema, micrófono o ambos. El micrófono usa el micrófono predeterminado del sistema y pide permiso al empezar la captura, si hace falta. Con ambos, cada entrada tiene su propia conexión de reconocimiento, sus subtítulos y su uso del servicio. Cambiar las entradas desactiva la grabación de audio; vuelve a activarla en Guardar y exportar si la necesitas.

<a id="desktop-audio"></a>En macOS y en Windows build 20348+, usa el selector de aplicaciones para traducir el audio de una app. En Linux, el mismo selector elige un flujo de reproducción, mostrado como nombre de la aplicación · nombre del flujo. Empieza la reproducción y actualiza si no aparece; los flujos de la misma app son opciones distintas.

En Ajustes → Guardar y exportar, elige si guardar subtítulos o grabar las entradas de audio seleccionadas. Los dos interruptores están apagados de forma predeterminada. Si se activan, el contenido se escribe de forma incremental en archivos de sesión locales y privados; el audio del sistema y el del micrófono siguen separados. Apagar una opción borra el contenido de la sesión actual; las sesiones ya guardadas hay que borrarlas de forma explícita.

Busca sesiones guardadas por nombre o filtra las que tienen texto o audio. Elige una sesión para abrir la vista de lectura; Atrás restaura la posición de la lista. Busca el texto original y la traducción, lee un idioma o ambos, y copia pasajes sueltos. La vista de lectura tiene Exportar y Más; Más contiene Renombrar y Eliminar para las sesiones guardadas.

Usa Exportar para elegir TXT, Markdown o WAV entre los formatos disponibles. Las exportaciones de texto incluyen toda la sesión seleccionada, independientemente de la búsqueda: elige texto original, traducción o ambos, con marcas de tiempo de confirmación opcionales. Para WAV, elige la fuente de audio cuando se grabaron las dos. Las sesiones guardadas se pueden exportar con los subtítulos en directo en marcha; detén los subtítulos en directo antes de exportar la sesión actual.

Detén los subtítulos en directo antes de reproducir una grabación. Pulsa Reproducir en la vista de lectura para cargar y reproducir el audio, luego pausa, comprueba el tiempo transcurrido y el total, o arrastra el control de progreso para buscar. Reintenta si falla la carga o la reproducción. Una sesión actual detenida también puede reproducir audio que siga disponible; Detener normalmente la mueve a la lista de sesiones guardadas.

Empezar otra sesión de escritorio conserva en pantalla los subtítulos confirmados ya acotados. Borrar los quita. Esto no activa el guardado de la transcripción, no copia líneas antiguas en la transcripción guardada de la sesión nueva, ni restaura subtítulos no guardados después de salir de la app.

Por sesión se guardan hasta 10.000 pares de subtítulos confirmados o 2 MiB de texto, lo que ocurra primero. El audio del sistema y el del micrófono se graban por separado y comparten un límite de 1 GiB. Al alcanzar un límite, solo se deja de guardar ese contenido. Los subtítulos en directo continúan.

Al grabar ambas fuentes a la vez sin interrupciones, caben unas 3 horas y 6 minutos a 24 kHz o 4 horas y 39 minutos a 16 kHz. Con una sola fuente, la duración se duplica aproximadamente. Al finalizar la sesión, la conversión a WAV puede necesitar temporalmente tanto espacio libre en disco como ocupa la grabación. Si falta espacio, la grabación puede terminar antes de tiempo o fallar al guardarse.

Las marcas de tiempo indican cuándo se confirmó cada subtítulo. El archivo WAV omite las pausas y los intervalos de reconexión, por lo que el tiempo de reproducción no coincide directamente con esas marcas.

<a id="subtitles"></a>

## Visualización de subtítulos

Elige el idioma de la interfaz de escritorio en Ajustes → General: chino simplificado, chino tradicional, inglés, japonés, alemán, coreano, francés, tailandés, ruso, español, portugués de Brasil, italiano, vietnamita, indonesio, turco, polaco, neerlandés, ucraniano, árabe o malayo. La opción del sistema sigue el idioma del sistema; cambiar el idioma de la interfaz conserva las ediciones actuales y el estado de los subtítulos. Los idiomas de reconocimiento y de traducción se eligen por separado.

En Ajustes, elige una de las cinco muestras de color de subtítulos (blanco de forma predeterminada), o usa la muestra personalizada que va después para abrir el selector de color del escritorio. El audio del sistema y el micrófono tienen colores distintos. La vista previa y los subtítulos flotantes se actualizan al momento, también en modo inmersivo. En modo bilingüe, el original se ve más suave que la traducción.

Mostrar hora está en los ajustes de subtítulos y en los controles flotantes, y está apagado de forma predeterminada. Activado, muestra la hora local de confirmación (HH:mm:ss) junto a los subtítulos confirmados del audio del sistema y del micrófono, también en modo inmersivo. Marca cuándo se confirmó el subtítulo, no cuándo empezó el habla. Las líneas de micrófono que se conservan mantienen un icono pequeño de origen al volver al audio del sistema. Los controles flotantes también permiten pausar y reanudar.

Elige Solo traducción, Original + traducción o Solo original en Ajustes, el panel de control flotante o la bandeja. Cambia al instante con ⌘⇧B en macOS o Ctrl+Shift+B en Windows/Linux X11. En Wayland, asigna `mimi --cycle-subtitle-display` en los ajustes del escritorio. Esto cambia lo que ves sin reiniciar la traducción. El modo bilingüe empareja las frases confirmadas y muestra por adelantado el original reconocido mientras la traducción está pendiente.

Bloquea o desbloquea la posición de la ventana flotante de subtítulos con ⌘⇧L en macOS o Ctrl+Shift+L en Windows/Linux X11. En Wayland, asigna `mimi --toggle-lock` en los ajustes del escritorio.

Con Mostrar subtítulos antes activado, la ventana muestra borradores que aún pueden cambiar. Desactívalo para esperar resultados confirmados; un habla continua puede tardar más en aparecer. Esta opción de visualización no convierte un borrador en historial guardado.

<a id="errors"></a>

## Errores de reconocimiento

Los errores de reconocimiento siguen visibles en la ventana de subtítulos junto a los subtítulos ya existentes. Abre el panel de control flotante para la explicación completa y las acciones de recuperación. Un error de configuración reconocido ofrece los ajustes de Modelos y servicios; los errores temporales de conexión o de servicio ofrecen Reintentar. Corregir o cambiar la configuración afectada devuelve la sesión fallida a inactiva sin iniciar el audio. Vuelve a activar Subtítulos en directo cuando esté listo.

Ajustes → Diagnóstico muestra una instantánea de la entrada de sonido, el estado de la traducción, mediciones recientes y eventos, con atajos a los ajustes relacionados. Actualízala o copia el informe para enviarlo en GitHub; revísalo antes de enviarlo. Los informes excluyen credenciales y el texto de los subtítulos. Estas observaciones no establecen una causa: los recuentos de eventos no son recuentos de frases, y las mediciones no son el retraso total de los subtítulos.

## Más documentación

[Contribuir](../.github/CONTRIBUTING.md) · [Seguridad y privacidad](../.github/SECURITY.md)
