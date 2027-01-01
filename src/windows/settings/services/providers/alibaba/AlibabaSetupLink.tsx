import { Icon } from "../../../../../components/Icon";
import { effectiveUiLanguage } from "../../../../../lib/i18n";
import { openAlibabaSetupPage, type AlibabaSetupPage } from "../../../../../lib/ipc";
import { useSettingsToast } from "../../../feedback/useSettingsToast";

const copy = {
  zh: { guide: "配置指南", apiKey: "获取 API Key", workspace: "获取业务空间 ID", failed: "无法打开百炼设置页，请重试。" },
  "zh-TW": { guide: "設定指南", apiKey: "取得 API Key", workspace: "取得業務空間 ID", failed: "無法開啟百煉設定頁，請重試。" },
  en: { guide: "Setup guide", apiKey: "Get API key", workspace: "Get workspace ID", failed: "Could not open the Model Studio setup page. Try again." },
  ja: { guide: "設定ガイド", apiKey: "API キーを取得", workspace: "ワークスペース ID を取得", failed: "Model Studio 設定ページを開けませんでした。再試行してください。" },
  de: { guide: "Anleitung", apiKey: "API-Schlüssel abrufen", workspace: "Workspace-ID abrufen", failed: "Model Studio-Einrichtung konnte nicht geöffnet werden. Bitte erneut versuchen." },
  ko: { guide: "설정 안내", apiKey: "API 키 가져오기", workspace: "워크스페이스 ID 가져오기", failed: "Model Studio 설정 페이지를 열지 못했습니다. 다시 시도하세요." },
  fr: { guide: "Guide de configuration", apiKey: "Obtenir la clé API", workspace: "Obtenir l’ID d’espace", failed: "Impossible d’ouvrir la configuration Model Studio. Réessayez." },
  th: { guide: "คู่มือการตั้งค่า", apiKey: "รับ API Key", workspace: "รับ ID เวิร์กสเปซ", failed: "เปิดหน้าการตั้งค่า Model Studio ไม่ได้ ลองอีกครั้ง" },
  ru: { guide: "Руководство по настройке", apiKey: "Получить ключ API", workspace: "Получить ID рабочей области", failed: "Не удалось открыть страницу настройки Model Studio. Повторите попытку." },
  es: { guide: "Guía de configuración", apiKey: "Obtener clave API", workspace: "Obtener ID de espacio", failed: "No se pudo abrir la página de configuración de Model Studio. Inténtalo de nuevo." },
  "pt-BR": { guide: "Guia de configuração", apiKey: "Obter chave de API", workspace: "Obter ID do workspace", failed: "Não foi possível abrir a página de configuração do Model Studio. Tente novamente." },
  it: { guide: "Guida alla configurazione", apiKey: "Ottieni chiave API", workspace: "Ottieni ID workspace", failed: "Impossibile aprire la pagina di configurazione di Model Studio. Riprova." },
  vi: { guide: "Hướng dẫn thiết lập", apiKey: "Lấy API Key", workspace: "Lấy ID không gian làm việc", failed: "Không thể mở trang thiết lập Model Studio. Vui lòng thử lại." },
  id: { guide: "Panduan pengaturan", apiKey: "Dapatkan kunci API", workspace: "Dapatkan ID workspace", failed: "Tidak dapat membuka halaman pengaturan Model Studio. Coba lagi." },
  tr: { guide: "Kurulum kılavuzu", apiKey: "API anahtarı al", workspace: "Çalışma alanı kimliği al", failed: "Model Studio kurulum sayfası açılamadı. Tekrar deneyin." },
  pl: { guide: "Instrukcja konfiguracji", apiKey: "Uzyskaj klucz API", workspace: "Uzyskaj ID obszaru roboczego", failed: "Nie udało się otworzyć strony konfiguracji Model Studio. Spróbuj ponownie." },
  nl: { guide: "Installatiehandleiding", apiKey: "API-sleutel ophalen", workspace: "Werkruimte-ID ophalen", failed: "Kan de instellingenpagina van Model Studio niet openen. Probeer het opnieuw." },
  ar: { guide: "دليل الإعداد", apiKey: "الحصول على مفتاح API", workspace: "الحصول على معرّف مساحة العمل", failed: "تعذّر فتح صفحة إعداد Model Studio. حاول مجددًا." },
  ms: { guide: "Panduan persediaan", apiKey: "Dapatkan kunci API", workspace: "Dapatkan ID ruang kerja", failed: "Halaman persediaan Model Studio tidak dapat dibuka. Cuba lagi." },
  uk: { guide: "Посібник із налаштування", apiKey: "Отримати ключ API", workspace: "Отримати ID робочої області", failed: "Не вдалося відкрити сторінку налаштування Model Studio. Спробуйте ще раз." },
};

/** Native code permits only these fixed public setup destinations. */
export function AlibabaSetupLink({ page, disabled = false }: { page: AlibabaSetupPage; disabled?: boolean }) {
  const strings = copy[effectiveUiLanguage()];
  const { runWithToast } = useSettingsToast();
  return <button type="button" className="settings-link alibaba-setup-link" disabled={disabled}
    onClick={() => { void runWithToast(() => openAlibabaSetupPage(page), strings.failed); }}>
    {strings[page]}<Icon name="chevron-right" />
  </button>;
}
