import { effectiveUiLanguage, I18N } from "../../../../lib/i18n";
import { defaultQwenMtModelName } from "../../../../lib/providers/providerCapabilities";
import type { QwenMTModel, ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
import { SettingsSelect } from "../../controls/SettingsPrimitives";
import { SettingsHelp } from "../../feedback/SettingsHelp";
import { useSettingsToast } from "../../feedback/useSettingsToast";
import { ModelOverrideField } from "./SpeechModelOverrideSettings";

const tiers = ["lite", "flash", "plus"] as const;

const copy = {
  zh: { lite: "低延迟·流式", flash: "均衡·流式", plus: "质量优先·整段", label: "翻译模型", help: "Lite、Flash 支持流式出字；Plus 整段返回。停止字幕后可切换。", failed: "翻译模型保存失败，请重试。" },
  "zh-TW": { lite: "低延遲·串流", flash: "均衡·串流", plus: "品質優先·整段", label: "翻譯模型", help: "Lite、Flash 支援串流出字；Plus 整段傳回。停止字幕後可切換。", failed: "翻譯模型儲存失敗，請重試。" },
  en: { lite: "fast · streaming", flash: "balanced · streaming", plus: "quality · full text", label: "Translation model", help: "Lite and Flash stream text; Plus returns a complete translation. Stop subtitles to switch models.", failed: "Could not save the translation model. Try again." },
  ja: { lite: "低遅延・逐次", flash: "バランス・逐次", plus: "高品質・一括", label: "翻訳モデル", help: "Lite と Flash は逐次表示、Plus は翻訳全体を返します。字幕を停止して切り替えてください。", failed: "翻訳モデルを保存できませんでした。再試行してください。" },
  de: { lite: "schnell · Stream", flash: "ausgewogen · Stream", plus: "Qualität · komplett", label: "Übersetzungsmodell", help: "Lite und Flash liefern Text schrittweise; Plus liefert die vollständige Übersetzung. Zum Wechseln Untertitel stoppen.", failed: "Übersetzungsmodell konnte nicht gespeichert werden. Bitte erneut versuchen." },
  ko: { lite: "저지연·스트리밍", flash: "균형·스트리밍", plus: "고품질·전체", label: "번역 모델", help: "Lite와 Flash는 텍스트를 순차적으로 표시하고 Plus는 전체 번역을 반환합니다. 자막을 중지한 후 변경하세요.", failed: "번역 모델을 저장하지 못했습니다. 다시 시도하세요." },
  fr: { lite: "rapide · flux", flash: "équilibré · flux", plus: "qualité · texte entier", label: "Modèle de traduction", help: "Lite et Flash affichent le texte progressivement ; Plus renvoie une traduction complète. Arrêtez les sous-titres pour changer de modèle.", failed: "Impossible d’enregistrer le modèle de traduction. Réessayez." },
  th: { lite: "รวดเร็ว · สตรีม", flash: "สมดุล · สตรีม", plus: "เน้นคุณภาพ · ข้อความทั้งหมด", label: "โมเดลแปล", help: "Lite และ Flash แสดงข้อความทีละส่วน ส่วน Plus ส่งคำแปลทั้งหมดในครั้งเดียว หยุดคำบรรยายก่อนเปลี่ยนโมเดล", failed: "บันทึกโมเดลแปลไม่สำเร็จ ลองอีกครั้ง" },
  ru: { lite: "быстрая · потоковая", flash: "сбалансированная · потоковая", plus: "качество · весь текст", label: "Модель перевода", help: "Lite и Flash выводят текст потоково; Plus возвращает перевод целиком. Остановите субтитры, чтобы сменить модель.", failed: "Не удалось сохранить модель перевода. Повторите попытку." },
  es: { lite: "rápido · en flujo", flash: "equilibrado · en flujo", plus: "calidad · texto completo", label: "Modelo de traducción", help: "Lite y Flash muestran el texto de forma progresiva; Plus devuelve la traducción completa. Detén los subtítulos para cambiar de modelo.", failed: "No se pudo guardar el modelo de traducción. Inténtalo de nuevo." },
  "pt-BR": { lite: "rápido · streaming", flash: "equilibrado · streaming", plus: "qualidade · texto completo", label: "Modelo de tradução", help: "Lite e Flash exibem o texto em streaming; Plus retorna a tradução completa. Pare as legendas para trocar de modelo.", failed: "Não foi possível salvar o modelo de tradução. Tente novamente." },
  it: { lite: "veloce · streaming", flash: "bilanciato · streaming", plus: "qualità · testo completo", label: "Modello di traduzione", help: "Lite e Flash trasmettono il testo in streaming; Plus restituisce la traduzione completa. Ferma i sottotitoli per cambiare modello.", failed: "Impossibile salvare il modello di traduzione. Riprova." },
  vi: { lite: "nhanh · theo luồng", flash: "cân bằng · theo luồng", plus: "chất lượng · toàn đoạn", label: "Mô hình dịch", help: "Lite và Flash hiển thị văn bản theo luồng; Plus trả về bản dịch trọn vẹn. Dừng phụ đề để đổi mô hình.", failed: "Không thể lưu mô hình dịch. Vui lòng thử lại." },
  id: { lite: "cepat · streaming", flash: "seimbang · streaming", plus: "kualitas · teks penuh", label: "Model terjemahan", help: "Lite dan Flash menampilkan teks secara bertahap; Plus mengembalikan terjemahan lengkap. Hentikan subtitel untuk mengganti model.", failed: "Gagal menyimpan model terjemahan. Coba lagi." },
  tr: { lite: "hızlı · akışlı", flash: "dengeli · akışlı", plus: "kalite · tam metin", label: "Çeviri modeli", help: "Lite ve Flash metni akışlı olarak gösterir; Plus tam çeviriyi döndürür. Modeli değiştirmek için altyazıları durdurun.", failed: "Çeviri modeli kaydedilemedi. Tekrar deneyin." },
  pl: { lite: "szybki · strumieniowy", flash: "zrównoważony · strumieniowy", plus: "jakość · pełny tekst", label: "Model tłumaczenia", help: "Lite i Flash przesyłają tekst strumieniowo; Plus zwraca pełne tłumaczenie. Zatrzymaj napisy, aby zmienić model.", failed: "Nie udało się zapisać modelu tłumaczenia. Spróbuj ponownie." },
  nl: { lite: "snel · streaming", flash: "gebalanceerd · streaming", plus: "kwaliteit · volledige tekst", label: "Vertaalmodel", help: "Lite en Flash tonen tekst stap voor stap; Plus geeft een volledige vertaling terug. Stop ondertitels om van model te wisselen.", failed: "Kan vertaalmodel niet opslaan. Probeer het opnieuw." },
  ar: { lite: "سريع · تدريجي", flash: "متوازن · تدريجي", plus: "جودة عالية · نص كامل", label: "نموذج الترجمة", help: "يعرض Lite وFlash الترجمة تدريجيًا، ويعيد Plus النص كاملًا. أوقف الترجمة قبل تبديل النموذج.", failed: "تعذّر حفظ نموذج الترجمة. حاول مجددًا." },
  ms: { lite: "pantas · penstriman", flash: "seimbang · penstriman", plus: "berkualiti · teks penuh", label: "Model terjemahan", help: "Lite dan Flash memaparkan teks sedikit demi sedikit. Plus memberikan terjemahan penuh sekali gus. Hentikan sari kata untuk menukar model.", failed: "Model terjemahan tidak dapat disimpan. Cuba lagi." },
  uk: { lite: "швидка · потокова", flash: "збалансована · потокова", plus: "якість · повний текст", label: "Модель перекладу", help: "Lite і Flash виводять текст потоково; Plus повертає повний переклад. Зупиніть субтитри, щоб змінити модель.", failed: "Не вдалося зберегти модель перекладу. Спробуйте ще раз." },
};

export function QwenMTModelSettings({ profile, disabled, credentialBusy, onSave, onSaveOverride }: {
  profile: ServiceProfile;
  disabled: boolean;
  credentialBusy?: boolean;
  onSave: (model: QwenMTModel) => Promise<unknown>;
  onSaveOverride?: (modelOverride: string, tier?: QwenMTModel) => Promise<SettingsSnapshot>;
}) {
  const strings = copy[effectiveUiLanguage()];
  const { runWithToast } = useSettingsToast();
  const savedOverride = profile.qwenMtModelOverride?.trim() ?? "";
  return <div className="service-stage">
    <div className="settings-field service-stage__selector">
      <span className="service-stage__name-help">{strings.label}<SettingsHelp text={strings.help} label={I18N.settings.helpLabel} /></span>
      <SettingsSelect label={strings.label} value={profile.qwenMtModel ?? "lite"} disabled={disabled || !!savedOverride}
        options={tiers.map(value => ({ value, label: `Qwen-MT ${value[0].toUpperCase()}${value.slice(1)}（${strings[value]}）` }))}
        onChange={value => { if (value !== (profile.qwenMtModel ?? "lite")) void runWithToast(() => onSave(value as QwenMTModel), strings.failed); }} />
    </div>
    {onSaveOverride && (
      <ModelOverrideField
        key={`${profile.id}:qwenMt`}
        inputId={`profile-qwen-mt-model-${profile.id}`}
        label={I18N.provider.qwenMtModelOverrideLabel}
        defaultModel={defaultQwenMtModelName(profile.qwenMtModel)}
        savedValue={savedOverride}
        disabled={disabled}
        profile={profile}
        slot="qwenMt"
        credentialBusy={credentialBusy}
        onCommit={async (normalized) => {
          // Known tiers control streaming, timeouts and language availability,
          // so never pin a Plus model ID on top of the Lite client.
          const tier = tiers.find(value => defaultQwenMtModelName(value) === normalized);
          const updated = tier ? await onSaveOverride("", tier) : await onSaveOverride(normalized);
          const saved = updated.profiles.find((item) => item.id === profile.id);
          if (!saved) return false;
          const override = saved.qwenMtModelOverride?.trim() ?? "";
          return tier ? !override && saved.qwenMtModel === tier : override === normalized;
        }}
      />
    )}
  </div>;
}
