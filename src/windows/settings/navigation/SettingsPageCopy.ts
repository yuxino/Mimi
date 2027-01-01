import { effectiveUiLanguage } from "../../../lib/i18n";

const copy = {
  zh: { voice: "声音与语言", glossary: "词库", models: "模型与服务", selection: "使用的配置" },
  "zh-TW": { voice: "聲音與語言", glossary: "詞庫", models: "模型與服務", selection: "使用的設定" },
  en: { voice: "Audio & Languages", glossary: "Glossary", models: "Models & Services", selection: "Active configuration" },
  ja: { voice: "音声と言語", glossary: "用語集", models: "モデルとサービス", selection: "使用する設定" },
  ko: { voice: "오디오 및 언어", glossary: "용어집", models: "모델 및 서비스", selection: "사용할 구성" },
  de: { voice: "Audio & Sprachen", glossary: "Glossar", models: "Modelle & Dienste", selection: "Aktive Konfiguration" },
  fr: { voice: "Audio et langues", glossary: "Glossaire", models: "Modèles et services", selection: "Configuration active" },
  th: { voice: "เสียงและภาษา", glossary: "คำศัพท์", models: "โมเดลและบริการ", selection: "การตั้งค่าที่ใช้" },
  ru: { voice: "Звук и языки", glossary: "Глоссарий", models: "Модели и сервисы", selection: "Активная конфигурация" },
  es: { voice: "Audio e idiomas", glossary: "Glosario", models: "Modelos y servicios", selection: "Configuración activa" },
  "pt-BR": { voice: "Áudio e idiomas", glossary: "Glossário", models: "Modelos e serviços", selection: "Configuração ativa" },
  it: { voice: "Audio e lingue", glossary: "Glossario", models: "Modelli e servizi", selection: "Configurazione attiva" },
  vi: { voice: "Âm thanh & Ngôn ngữ", glossary: "Thuật ngữ", models: "Mô hình & Dịch vụ", selection: "Cấu hình đang dùng" },
  id: { voice: "Audio & Bahasa", glossary: "Glosarium", models: "Model & Layanan", selection: "Konfigurasi aktif" },
  tr: { voice: "Ses ve Diller", glossary: "Sözlük", models: "Modeller ve Hizmetler", selection: "Etkin yapılandırma" },
  pl: { voice: "Dźwięk i języki", glossary: "Słownik", models: "Modele i usługi", selection: "Aktywna konfiguracja" },
  nl: { voice: "Audio en talen", glossary: "Woordenlijst", models: "Modellen en diensten", selection: "Actieve configuratie" },
  ar: { voice: "الصوت واللغات", glossary: "المسرد", models: "النماذج والخدمات", selection: "الإعداد النشط" },
  ms: { voice: "Audio & Bahasa", glossary: "Glosari", models: "Model & Perkhidmatan", selection: "Konfigurasi aktif" },
  uk: { voice: "Звук і мови", glossary: "Глосарій", models: "Моделі та сервіси", selection: "Активна конфігурація" },
};
export function settingsPageCopy() { return copy[effectiveUiLanguage()]; }
