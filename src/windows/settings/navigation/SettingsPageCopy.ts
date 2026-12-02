import { effectiveUiLanguage } from "../../../lib/i18n";

const copy = {
  zh: { voice: "声音与语言", models: "模型与服务", selection: "使用的配置" },
  "zh-TW": { voice: "聲音與語言", models: "模型與服務", selection: "使用的設定" },
  en: { voice: "Audio & Languages", models: "Models & Services", selection: "Active configuration" },
  ja: { voice: "音声と言語", models: "モデルとサービス", selection: "使用する設定" },
  ko: { voice: "오디오 및 언어", models: "모델 및 서비스", selection: "사용할 구성" },
  de: { voice: "Audio & Sprachen", models: "Modelle & Dienste", selection: "Aktive Konfiguration" },
  fr: { voice: "Audio et langues", models: "Modèles et services", selection: "Configuration active" },
  th: { voice: "เสียงและภาษา", models: "โมเดลและบริการ", selection: "การตั้งค่าที่ใช้" },
  ru: { voice: "Звук и языки", models: "Модели и сервисы", selection: "Активная конфигурация" },
  es: { voice: "Audio e idiomas", models: "Modelos y servicios", selection: "Configuración activa" },
  "pt-BR": { voice: "Áudio e idiomas", models: "Modelos e serviços", selection: "Configuração ativa" },
  it: { voice: "Audio e lingue", models: "Modelli e servizi", selection: "Configurazione attiva" },
  vi: { voice: "Âm thanh & Ngôn ngữ", models: "Mô hình & Dịch vụ", selection: "Cấu hình đang dùng" },
  id: { voice: "Audio & Bahasa", models: "Model & Layanan", selection: "Konfigurasi aktif" },
  tr: { voice: "Ses ve Diller", models: "Modeller ve Hizmetler", selection: "Etkin yapılandırma" },
  pl: { voice: "Dźwięk i języki", models: "Modele i usługi", selection: "Aktywna konfiguracja" },
  nl: { voice: "Audio en talen", models: "Modellen en diensten", selection: "Actieve configuratie" },
  uk: { voice: "Звук і мови", models: "Моделі та сервіси", selection: "Активна конфігурація" },
};
export function settingsPageCopy() { return copy[effectiveUiLanguage()]; }
