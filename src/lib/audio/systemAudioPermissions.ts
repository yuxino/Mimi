import { effectiveUiLanguage } from "../i18n";

const copy = {
  ru: {
    denied: "Нет разрешения на запись системного звука. В «Системных настройках → Конфиденциальность и безопасность → Запись экрана и системного звука» разрешите Mimi записывать системный звук, затем следуйте инструкциям системы по перезапуску и повторите попытку.",
    open: "Открыть разрешения на системный звук",
    failed: "Не удалось открыть системные настройки. Вручную откройте «Конфиденциальность и безопасность → Запись экрана и системного звука».",
    guide: "В macOS 14.2 и новее можно выбрать «Только запись системного звука». Существующее разрешение на запись экрана продолжает работать без повторной авторизации. В более ранних версиях macOS требуется «Запись экрана и системного звука». Mimi захватывает только звук и не сохраняет изображение экрана.",
  },
  th: {
    denied: "ยังไม่ได้รับสิทธิ์บันทึกเสียงระบบ ให้สิทธิ์ Mimi ในการตั้งค่าระบบ → ความเป็นส่วนตัวและความปลอดภัย → การบันทึกหน้าจอและเสียงระบบ จากนั้นเปิดแอปใหม่ตามคำแนะนำของระบบแล้วลองอีกครั้ง",
    open: "เปิดสิทธิ์เสียงระบบ",
    failed: "เปิดการตั้งค่าระบบไม่ได้ โปรดเปิดความเป็นส่วนตัวและความปลอดภัย → การบันทึกหน้าจอและเสียงระบบด้วยตนเอง",
    guide: "macOS 14.2 ขึ้นไปใช้สิทธิ์บันทึกเฉพาะเสียงระบบได้ หากมีสิทธิ์บันทึกหน้าจออยู่แล้ว ไม่ต้องอนุญาตใหม่ macOS รุ่นก่อนหน้านั้นต้องใช้สิทธิ์บันทึกหน้าจอและเสียงระบบ Mimi รับเฉพาะเสียงและไม่บันทึกภาพหน้าจอ",
  },
  "en": {
    "denied": "System audio recording permission is missing. In System Settings → Privacy & Security → Screen & System Audio Recording, allow Mimi to record system audio, then follow the system’s restart instructions and try again.",
    "open": "Open system audio permissions",
    "failed": "Could not open System Settings. Open Privacy & Security → Screen & System Audio Recording manually.",
    "guide": "On macOS 14.2 or later, use System Audio Recording Only. Existing screen-recording grants continue to work without another authorization. Earlier macOS versions require Screen & System Audio Recording. Mimi captures audio without saving screen images."
  },
  "zh": {
    "denied": "未获得系统录音权限。请前往「系统设置 → 隐私与安全性 → 录屏与系统录音」，允许 Mimi 采集系统声音，再按系统提示重新打开后重试。",
    "open": "打开系统录音权限",
    "failed": "无法打开系统设置，请手动前往「隐私与安全性 → 录屏与系统录音」。",
    "guide": "macOS 14.2 及以上可使用「仅系统录音」，已有录屏授权无需重新授权。更早的 macOS 需要「录屏与系统录音」。Mimi 只采集声音，不保存屏幕画面。"
  },
  "ja": {
    "denied": "システム音声の録音が許可されていません。「システム設定 → プライバシーとセキュリティ → 画面収録とシステムオーディオ録音」で Mimi を許可し、システムの案内に従って再起動してから再試行してください。",
    "open": "システム音声の権限を開く",
    "failed": "システム設定を開けません。「プライバシーとセキュリティ → 画面収録とシステムオーディオ録音」を手動で開いてください。",
    "guide": "macOS 14.2 以降では「システムオーディオ録音のみ」を使用できます。既存の画面収録の許可があれば再承認は不要です。それ以前の macOS では「画面収録とシステムオーディオ録音」が必要です。Mimi は音声だけを取得し、画面の画像を保存しません。"
  },
  "zh-TW": {
    "denied": "尚未取得系統錄音權限。請前往「系統設定 → 隱私權與安全性 → 螢幕與系統音訊錄製」，允許 Mimi 擷取系統聲音，再依系統提示重新開啟後重試。",
    "open": "開啟系統錄音權限",
    "failed": "無法開啟系統設定，請手動前往「隱私權與安全性 → 螢幕與系統音訊錄製」。",
    "guide": "macOS 14.2 以上可使用「僅系統音訊錄製」，已有螢幕錄製授權無須重新授權。更早的 macOS 需要「螢幕與系統音訊錄製」。Mimi 只擷取聲音，不儲存螢幕畫面。"
  },
  "de": {
    "denied": "Die Berechtigung für Systemaudioaufnahmen fehlt. Erlaube Mimi unter Systemeinstellungen → Datenschutz & Sicherheit → Bildschirm- und Systemaudioaufnahme den Zugriff auf Systemaudio. Folge den Neustarthinweisen des Systems und versuche es erneut.",
    "open": "Systemaudio-Berechtigungen öffnen",
    "failed": "Systemeinstellungen konnten nicht geöffnet werden. Öffne Datenschutz & Sicherheit → Bildschirm- und Systemaudioaufnahme manuell.",
    "guide": "Ab macOS 14.2 kannst du „Nur Systemaudioaufnahme“ verwenden. Eine bestehende Bildschirmaufnahme-Berechtigung funktioniert ohne erneute Freigabe. Ältere macOS-Versionen benötigen „Bildschirm- und Systemaudioaufnahme“. Mimi erfasst Audio, ohne Bildschirmbilder zu speichern."
  },
  "ko": {
    "denied": "시스템 오디오 녹음 권한이 없습니다. 시스템 설정 → 개인정보 보호 및 보안 → 화면 및 시스템 오디오 녹음에서 Mimi를 허용하고, 시스템의 재시작 안내에 따라 다시 연 후 재시도하세요.",
    "open": "시스템 오디오 권한 열기",
    "failed": "시스템 설정을 열 수 없습니다. 개인정보 보호 및 보안 → 화면 및 시스템 오디오 녹음을 직접 열어 주세요.",
    "guide": "macOS 14.2 이상에서는 시스템 오디오 녹음만 허용할 수 있습니다. 기존 화면 녹음 권한이 있으면 다시 허용할 필요가 없습니다. 이전 macOS에서는 화면 및 시스템 오디오 녹음 권한이 필요합니다. Mimi는 오디오만 캡처하고 화면 이미지를 저장하지 않습니다."
  },
  "fr": {
    "denied": "L’autorisation d’enregistrer l’audio du système manque. Autorisez Mimi dans Réglages Système → Confidentialité et sécurité → Enregistrement de l’écran et de l’audio du système, puis suivez les instructions de redémarrage et réessayez.",
    "open": "Ouvrir les autorisations audio du système",
    "failed": "Impossible d’ouvrir Réglages Système. Ouvrez manuellement Confidentialité et sécurité → Enregistrement de l’écran et de l’audio du système.",
    "guide": "Sous macOS 14.2 ou ultérieur, utilisez « Enregistrement de l’audio du système uniquement ». Une autorisation d’enregistrement de l’écran existante fonctionne sans nouvelle demande. Les versions antérieures de macOS exigent l’enregistrement de l’écran et de l’audio du système. Mimi capture l’audio sans enregistrer d’images de l’écran."
  },
  "es": {
    "denied": "Falta el permiso para grabar el audio del sistema. En Ajustes del Sistema → Privacidad y seguridad → Grabación de pantalla y audio del sistema, permite que Mimi grabe el audio del sistema, sigue las instrucciones de reinicio y vuelve a intentarlo.",
    "open": "Abrir permisos de audio del sistema",
    "failed": "No se pudieron abrir los Ajustes del Sistema. Abre manualmente Privacidad y seguridad → Grabación de pantalla y audio del sistema.",
    "guide": "En macOS 14.2 o posterior, usa «Solo grabación de audio del sistema». Los permisos de grabación de pantalla existentes siguen funcionando sin volver a autorizar. Las versiones anteriores de macOS requieren «Grabación de pantalla y audio del sistema». Mimi solo captura audio y no guarda imágenes de la pantalla."
  },
  "pt-BR": {
    "denied": "Falta a permissão para gravar o áudio do sistema. Em Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela e Áudio do Sistema, permita que o Mimi grave o áudio do sistema, siga as instruções de reinicialização e tente novamente.",
    "open": "Abrir permissões de áudio do sistema",
    "failed": "Não foi possível abrir os Ajustes do Sistema. Abra manualmente Privacidade e Segurança → Gravação de Tela e Áudio do Sistema.",
    "guide": "No macOS 14.2 ou posterior, use «Somente Gravação de Áudio do Sistema». Permissões de gravação de tela existentes continuam funcionando sem nova autorização. Versões anteriores do macOS exigem «Gravação de Tela e Áudio do Sistema». O Mimi captura apenas áudio e não salva imagens da tela."
  },
  "it": {
    "denied": "Manca l’autorizzazione per registrare l’audio di sistema. In Impostazioni di Sistema → Privacy e sicurezza → Registrazione schermo e audio di sistema, consenti a Mimi di registrare l’audio di sistema, quindi segui le istruzioni di riavvio e riprova.",
    "open": "Apri autorizzazioni audio di sistema",
    "failed": "Impossibile aprire Impostazioni di Sistema. Apri manualmente Privacy e sicurezza → Registrazione schermo e audio di sistema.",
    "guide": "Su macOS 14.2 o successivo puoi usare «Solo registrazione audio di sistema». Un’autorizzazione di registrazione schermo già concessa continua a funzionare senza nuova autorizzazione. Le versioni precedenti di macOS richiedono «Registrazione schermo e audio di sistema». Mimi acquisisce solo l’audio senza salvare immagini dello schermo."
  },
  "vi": {
    "denied": "Thiếu quyền ghi âm thanh hệ thống. Trong Cài đặt hệ thống → Quyền riêng tư & Bảo mật → Ghi màn hình & âm thanh hệ thống, hãy cho phép Mimi ghi âm thanh hệ thống, làm theo hướng dẫn khởi động lại rồi thử lại.",
    "open": "Mở quyền âm thanh hệ thống",
    "failed": "Không thể mở Cài đặt hệ thống. Hãy mở thủ công Quyền riêng tư & Bảo mật → Ghi màn hình & âm thanh hệ thống.",
    "guide": "Trên macOS 14.2 trở lên, hãy dùng «Chỉ ghi âm thanh hệ thống». Quyền ghi màn hình đã cấp trước đó vẫn hoạt động mà không cần cấp lại. Các phiên bản macOS cũ hơn yêu cầu «Ghi màn hình & âm thanh hệ thống». Mimi chỉ thu âm thanh và không lưu hình ảnh màn hình."
  },
  "id": {
    "denied": "Izin perekaman audio sistem belum diberikan. Di Pengaturan Sistem → Privasi & Keamanan → Perekaman Layar & Audio Sistem, izinkan Mimi merekam audio sistem, lalu ikuti petunjuk mulai ulang sistem dan coba lagi.",
    "open": "Buka izin audio sistem",
    "failed": "Tidak dapat membuka Pengaturan Sistem. Buka Privasi & Keamanan → Perekaman Layar & Audio Sistem secara manual.",
    "guide": "Pada macOS 14.2 atau lebih baru, gunakan «Hanya Perekaman Audio Sistem». Izin perekaman layar yang sudah ada tetap berfungsi tanpa otorisasi ulang. Versi macOS sebelumnya memerlukan «Perekaman Layar & Audio Sistem». Mimi hanya menangkap audio tanpa menyimpan gambar layar."
  },
  "tr": {
    "denied": "Sistem sesi kaydetme izni eksik. Sistem Ayarları → Gizlilik ve Güvenlik → Ekran ve Sistem Sesi Kaydı bölümünde Mimi’ye sistem sesini kaydetme izni verin, ardından sistemin yeniden başlatma yönergelerini izleyip tekrar deneyin.",
    "open": "Sistem sesi izinlerini aç",
    "failed": "Sistem Ayarları açılamadı. Gizlilik ve Güvenlik → Ekran ve Sistem Sesi Kaydı bölümünü elle açın.",
    "guide": "macOS 14.2 ve üzeri sürümlerde «Yalnızca Sistem Sesi Kaydı» kullanılabilir. Mevcut ekran kaydı izinleri yeniden onay gerektirmeden çalışmaya devam eder. Daha eski macOS sürümlerinde «Ekran ve Sistem Sesi Kaydı» gerekir. Mimi ekran görüntüsü kaydetmeden yalnızca sesi yakalar."
  },
  "pl": {
    "denied": "Brak uprawnienia do nagrywania dźwięku systemowego. W Ustawieniach systemowych → Prywatność i ochrona → Nagrywanie ekranu i dźwięku systemowego zezwól Mimi na nagrywanie dźwięku systemowego, następnie uruchom ponownie aplikację zgodnie z komunikatem systemu i spróbuj ponownie.",
    "open": "Otwórz uprawnienia dźwięku systemowego",
    "failed": "Nie udało się otworzyć Ustawień systemowych. Otwórz ręcznie Prywatność i ochrona → Nagrywanie ekranu i dźwięku systemowego.",
    "guide": "W systemie macOS 14.2 lub nowszym użyj opcji «Tylko nagrywanie dźwięku systemowego». Istniejące uprawnienie nagrywania ekranu nadal działa bez ponownej autoryzacji. Starsze wersje macOS wymagają uprawnienia «Nagrywanie ekranu i dźwięku systemowego». Mimi przechwytuje wyłącznie dźwięk i nie zapisuje obrazu ekranu."
  },
  "nl": {
    "denied": "Toestemming voor het opnemen van systeemaudio ontbreekt. Sta Mimi in Systeeminstellingen → Privacy en beveiliging → Scherm- en systeemaudio-opname toe om systeemaudio op te nemen, volg daarna de herstartinstructies van het systeem en probeer het opnieuw.",
    "open": "Systeemaudio-machtigingen openen",
    "failed": "Kan Systeeminstellingen niet openen. Open handmatig Privacy en beveiliging → Scherm- en systeemaudio-opname.",
    "guide": "Gebruik op macOS 14.2 of nieuwer «Alleen systeemaudio-opname». Bestaande schermopnamemachtigingen blijven werken zonder nieuwe toestemming. Eerdere macOS-versies vereisen «Scherm- en systeemaudio-opname». Mimi legt alleen audio vast en slaat geen schermbeelden op."
  },
  ar: {
    "denied": "لم يُمنح إذن تسجيل صوت النظام. افتح إعدادات النظام ← الخصوصية والأمان ← تسجيل الشاشة وصوت النظام، واسمح لتطبيق Mimi بتسجيل صوت النظام. اتبع تعليمات إعادة التشغيل ثم حاول مجددًا.",
    "open": "فتح أذونات صوت النظام",
    "failed": "تعذّر فتح إعدادات النظام. افتح «الخصوصية والأمان» ثم «تسجيل الشاشة وصوت النظام» يدويًا.",
    "guide": "في macOS 14.2 أو أحدث، اختر «تسجيل صوت النظام فقط». يظل إذن تسجيل الشاشة السابق ساريًا من دون طلب إذن آخر. تتطلب الإصدارات الأقدم إذن تسجيل الشاشة وصوت النظام. يلتقط Mimi الصوت من دون حفظ صور الشاشة."
  },
  "ms": {
    "denied": "Mimi tiada kebenaran untuk merakam audio sistem. Buka Tetapan Sistem → Privasi & Keselamatan → Rakaman Skrin & Audio Sistem dan benarkan Mimi merakam audio sistem. Mulakan semula jika diminta, kemudian cuba lagi.",
    "open": "Buka tetapan kebenaran audio sistem",
    "failed": "Tetapan Sistem tidak dapat dibuka. Buka Privasi & Keselamatan → Rakaman Skrin & Audio Sistem secara manual.",
    "guide": "Pada macOS 14.2 atau lebih baharu, pilih Rakaman Audio Sistem Sahaja. Kebenaran rakaman skrin sedia ada masih sah. Versi macOS yang lebih lama memerlukan kebenaran Rakaman Skrin & Audio Sistem. Mimi hanya menangkap audio dan tidak menyimpan imej skrin."
  },
  "uk": {
    "denied": "Немає дозволу на записування системного звуку. У «Системних параметрах → Приватність і безпека → Запис екрана та системного аудіо» дозвольте Mimi записувати системний звук, потім виконайте вказівки системи щодо перезапуску та спробуйте ще раз.",
    "open": "Відкрити дозволи системного звуку",
    "failed": "Не вдалося відкрити «Системні параметри». Відкрийте вручну «Приватність і безпека → Запис екрана та системного аудіо».",
    "guide": "У macOS 14.2 або новіших версіях використовуйте «Лише запис системного аудіо». Наявний дозвіл на запис екрана й надалі працюватиме без повторного підтвердження. У раніших версіях macOS потрібен «Запис екрана та системного аудіо». Mimi захоплює лише звук і не зберігає зображення екрана."
  }
} as const;

export function systemAudioPermissionCopy(language = effectiveUiLanguage()) { return copy[language]; }

/** Exact native label only; raw OS/provider errors remain hidden. */
export function isSystemAudioPermissionDenied(message: string) {
  return message === "System audio capture permission was denied.";
}
