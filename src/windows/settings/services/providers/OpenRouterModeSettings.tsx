import { useRef, useState } from "react";
import { effectiveUiLanguage, I18N } from "../../../../lib/i18n";
import type { ServiceProfile, ServiceProvider, SettingsSnapshot } from "../../../../lib/types";
import { SettingsConfirmation } from "../../controls/SettingsConfirmation";
import { SettingsSelect } from "../../controls/SettingsPrimitives";
import { SettingsHelp } from "../../feedback/SettingsHelp";
import { useSettingsToast } from "../../feedback/useSettingsToast";
import {
  isOpenRouterModeProvider,
  openRouterModeLabel,
  OPENROUTER_MODE_PROVIDERS,
  type OpenRouterModeProvider,
} from "../profiles/serviceProfilePresentation";

const copy = {
  zh: {
    label: "服务类型",
    help: "切换 OpenRouter 的语音识别、实时语音识别或同声传译方式。会保留 API Key；不适用于新模式的模型覆盖和其他设置会被清除。停止字幕后可切换。",
    confirmTitle: "切换 OpenRouter 服务类型？",
    confirmBody: "切换后会保留 API Key；与新模式不兼容的模型覆盖和其他设置会被重置。",
    confirmAction: "切换",
    success: "已切换 OpenRouter 服务类型。",
    failed: "切换 OpenRouter 服务类型失败，请重试。",
  },
  "zh-TW": {
    label: "服務類型",
    help: "切換 OpenRouter 的語音辨識、即時語音辨識或同聲傳譯方式。會保留 API Key；不適用於新模式的模型覆寫和其他設定會被清除。停止字幕後可切換。",
    confirmTitle: "切換 OpenRouter 服務類型？",
    confirmBody: "切換後會保留 API Key；與新模式不相容的模型覆寫和其他設定會被重設。",
    confirmAction: "切換",
    success: "已切換 OpenRouter 服務類型。",
    failed: "切換 OpenRouter 服務類型失敗，請重試。",
  },
  en: {
    label: "Service type",
    help: "Switch OpenRouter between speech recognition, realtime speech recognition and simultaneous translation. The API key is kept; model overrides and other settings that do not apply to the new mode are cleared. Stop subtitles to switch.",
    confirmTitle: "Switch OpenRouter service type?",
    confirmBody: "The API key is kept. Model overrides and other settings that are not compatible with the new mode will be reset.",
    confirmAction: "Switch",
    success: "OpenRouter service type switched.",
    failed: "Could not switch the OpenRouter service type. Try again.",
  },
  ja: {
    label: "サービスの種類",
    help: "OpenRouter の音声認識、リアルタイム音声認識、同時通訳を切り替えます。API キーは保持されます。新しいモードに対応しないモデル上書きやその他の設定は消去されます。字幕を停止してから切り替えてください。",
    confirmTitle: "OpenRouter のサービスの種類を切り替えますか？",
    confirmBody: "API キーは保持されます。新しいモードと互換性のないモデル上書きやその他の設定はリセットされます。",
    confirmAction: "切り替え",
    success: "OpenRouter のサービスの種類を切り替えました。",
    failed: "OpenRouter のサービスの種類を切り替えられませんでした。もう一度お試しください。",
  },
  de: {
    label: "Diensttyp",
    help: "Zwischen Spracherkennung, Echtzeit-Spracherkennung und Simultanübersetzung wechseln. Der API-Schlüssel bleibt erhalten; Modellüberschreibungen und andere Einstellungen, die nicht zum neuen Modus passen, werden entfernt. Zum Wechseln Untertitel stoppen.",
    confirmTitle: "OpenRouter-Diensttyp wechseln?",
    confirmBody: "Der API-Schlüssel bleibt erhalten. Modellüberschreibungen und andere Einstellungen, die nicht mit dem neuen Modus kompatibel sind, werden zurückgesetzt.",
    confirmAction: "Wechseln",
    success: "OpenRouter-Diensttyp gewechselt.",
    failed: "Der OpenRouter-Diensttyp konnte nicht gewechselt werden. Bitte erneut versuchen.",
  },
  ko: {
    label: "서비스 유형",
    help: "OpenRouter의 음성 인식, 실시간 음성 인식, 동시 통역을 전환합니다. API 키는 유지되며 새 모드에 맞지 않는 모델 덮어쓰기와 기타 설정은 지워집니다. 자막을 중지한 후 전환하세요.",
    confirmTitle: "OpenRouter 서비스 유형을 전환할까요?",
    confirmBody: "API 키는 유지됩니다. 새 모드와 호환되지 않는 모델 덮어쓰기와 기타 설정은 재설정됩니다.",
    confirmAction: "전환",
    success: "OpenRouter 서비스 유형을 전환했습니다.",
    failed: "OpenRouter 서비스 유형을 전환하지 못했습니다. 다시 시도하세요.",
  },
  fr: {
    label: "Type de service",
    help: "Basculer entre reconnaissance vocale, reconnaissance vocale en temps réel et traduction simultanée. La clé API est conservée ; les remplacements de modèle et autres réglages incompatibles avec le nouveau mode sont effacés. Arrêtez les sous-titres pour changer.",
    confirmTitle: "Changer le type de service OpenRouter ?",
    confirmBody: "La clé API est conservée. Les remplacements de modèle et autres réglages incompatibles avec le nouveau mode seront réinitialisés.",
    confirmAction: "Changer",
    success: "Type de service OpenRouter changé.",
    failed: "Impossible de changer le type de service OpenRouter. Réessayez.",
  },
  th: {
    label: "ประเภทบริการ",
    help: "สลับระหว่างการรู้จำเสียง การรู้จำเสียงแบบเรียลไทม์ และการแปลพร้อมเสียงของ OpenRouter คีย์ API จะถูกเก็บไว้; การแทนที่โมเดลและการตั้งค่าอื่นที่ไม่เข้ากับโหมดใหม่จะถูกล้าง หยุดคำบรรยายก่อนเปลี่ยน",
    confirmTitle: "เปลี่ยนประเภทบริการ OpenRouter หรือไม่",
    confirmBody: "คีย์ API จะถูกเก็บไว้; การแทนที่โมเดลและการตั้งค่าอื่นที่ไม่เข้ากันกับโหมดใหม่จะถูกรีเซ็ต",
    confirmAction: "เปลี่ยน",
    success: "เปลี่ยนประเภทบริการ OpenRouter แล้ว",
    failed: "เปลี่ยนประเภทบริการ OpenRouter ไม่สำเร็จ ลองอีกครั้ง",
  },
  ru: {
    label: "Тип сервиса",
    help: "Переключение между распознаванием речи, потоковым распознаванием речи и синхронным переводом OpenRouter. API-ключ сохраняется; переопределения моделей и другие настройки, не подходящие новому режиму, удаляются. Остановите субтитры, чтобы сменить режим.",
    confirmTitle: "Сменить тип сервиса OpenRouter?",
    confirmBody: "API-ключ сохранится. Переопределения моделей и другие настройки, несовместимые с новым режимом, будут сброшены.",
    confirmAction: "Сменить",
    success: "Тип сервиса OpenRouter изменён.",
    failed: "Не удалось сменить тип сервиса OpenRouter. Повторите попытку.",
  },
  es: {
    label: "Tipo de servicio",
    help: "Cambia entre reconocimiento de voz, reconocimiento de voz en tiempo real y traducción simultánea de OpenRouter. La clave API se conserva; las sustituciones de modelo y otros ajustes incompatibles con el nuevo modo se borran. Detén los subtítulos para cambiar.",
    confirmTitle: "¿Cambiar el tipo de servicio de OpenRouter?",
    confirmBody: "La clave API se conserva. Las sustituciones de modelo y otros ajustes incompatibles con el nuevo modo se restablecerán.",
    confirmAction: "Cambiar",
    success: "Tipo de servicio de OpenRouter cambiado.",
    failed: "No se pudo cambiar el tipo de servicio de OpenRouter. Inténtalo de nuevo.",
  },
  "pt-BR": {
    label: "Tipo de serviço",
    help: "Alterne entre reconhecimento de fala, reconhecimento de fala em tempo real e tradução simultânea do OpenRouter. A chave de API é mantida; substituições de modelo e outras configurações incompatíveis com o novo modo são apagadas. Pare as legendas para alternar.",
    confirmTitle: "Alterar o tipo de serviço do OpenRouter?",
    confirmBody: "A chave de API é mantida. Substituições de modelo e outras configurações incompatíveis com o novo modo serão redefinidas.",
    confirmAction: "Alterar",
    success: "Tipo de serviço do OpenRouter alterado.",
    failed: "Não foi possível alterar o tipo de serviço do OpenRouter. Tente novamente.",
  },
  it: {
    label: "Tipo di servizio",
    help: "Passa tra riconoscimento vocale, riconoscimento vocale in tempo reale e traduzione simultanea di OpenRouter. La chiave API viene mantenuta; le sostituzioni del modello e altre impostazioni non adatte alla nuova modalità vengono cancellate. Ferma i sottotitoli per cambiare.",
    confirmTitle: "Cambiare il tipo di servizio OpenRouter?",
    confirmBody: "La chiave API viene mantenuta. Le sostituzioni del modello e altre impostazioni non compatibili con la nuova modalità verranno reimpostate.",
    confirmAction: "Cambia",
    success: "Tipo di servizio OpenRouter cambiato.",
    failed: "Impossibile cambiare il tipo di servizio OpenRouter. Riprova.",
  },
  vi: {
    label: "Loại dịch vụ",
    help: "Chuyển đổi OpenRouter giữa nhận dạng giọng nói, nhận dạng giọng nói theo thời gian thực và dịch đồng thời. Khóa API được giữ lại; ghi đè mô hình và các cài đặt khác không phù hợp với chế độ mới sẽ bị xóa. Dừng phụ đề để chuyển đổi.",
    confirmTitle: "Chuyển loại dịch vụ OpenRouter?",
    confirmBody: "Khóa API được giữ lại. Ghi đè mô hình và các cài đặt khác không tương thích với chế độ mới sẽ được đặt lại.",
    confirmAction: "Chuyển đổi",
    success: "Đã chuyển loại dịch vụ OpenRouter.",
    failed: "Không thể chuyển loại dịch vụ OpenRouter. Vui lòng thử lại.",
  },
  id: {
    label: "Jenis layanan",
    help: "Beralih antara pengenalan ucapan, pengenalan ucapan real-time, dan terjemahan simultan OpenRouter. Kunci API dipertahankan; penggantian model dan pengaturan lain yang tidak sesuai dengan mode baru akan dihapus. Hentikan subtitel untuk beralih.",
    confirmTitle: "Ganti jenis layanan OpenRouter?",
    confirmBody: "Kunci API dipertahankan. Penggantian model dan pengaturan lain yang tidak kompatibel dengan mode baru akan diatur ulang.",
    confirmAction: "Ganti",
    success: "Jenis layanan OpenRouter diganti.",
    failed: "Gagal mengganti jenis layanan OpenRouter. Coba lagi.",
  },
  tr: {
    label: "Hizmet türü",
    help: "OpenRouter'ı konuşma tanıma, gerçek zamanlı konuşma tanıma ve eşzamanlı çeviri arasında değiştirin. API anahtarı korunur; yeni moda uymayan model geçersiz kılmaları ve diğer ayarlar temizlenir. Değiştirmek için altyazıları durdurun.",
    confirmTitle: "OpenRouter hizmet türü değiştirilsin mi?",
    confirmBody: "API anahtarı korunur. Yeni modla uyumlu olmayan model geçersiz kılmaları ve diğer ayarlar sıfırlanır.",
    confirmAction: "Değiştir",
    success: "OpenRouter hizmet türü değiştirildi.",
    failed: "OpenRouter hizmet türü değiştirilemedi. Tekrar deneyin.",
  },
  pl: {
    label: "Typ usługi",
    help: "Przełączaj OpenRouter między rozpoznawaniem mowy, rozpoznawaniem w czasie rzeczywistym i tłumaczeniem symultanicznym. Klucz API zostaje zachowany; nadpisania modelu i inne ustawienia niezgodne z nowym trybem zostaną usunięte. Zatrzymaj napisy, aby zmienić tryb.",
    confirmTitle: "Zmienić typ usługi OpenRouter?",
    confirmBody: "Klucz API zostanie zachowany. Nadpisania modelu i inne ustawienia niezgodne z nowym trybem zostaną zresetowane.",
    confirmAction: "Zmień",
    success: "Zmieniono typ usługi OpenRouter.",
    failed: "Nie udało się zmienić typu usługi OpenRouter. Spróbuj ponownie.",
  },
  nl: {
    label: "Servicetype",
    help: "Wissel tussen spraakherkenning, realtime spraakherkenning en simultaanvertaling van OpenRouter. De API-sleutel blijft behouden; modeloverschrijvingen en andere instellingen die niet bij de nieuwe modus passen, worden gewist. Stop de ondertitels om te wisselen.",
    confirmTitle: "OpenRouter-servicetype wisselen?",
    confirmBody: "De API-sleutel blijft behouden. Modeloverschrijvingen en andere instellingen die niet compatibel zijn met de nieuwe modus worden hersteld.",
    confirmAction: "Wisselen",
    success: "OpenRouter-servicetype gewisseld.",
    failed: "Kan het OpenRouter-servicetype niet wisselen. Probeer het opnieuw.",
  },
  ar: {
    label: "نوع الخدمة",
    help: "بدّل خدمة OpenRouter بين التعرّف على الكلام والتعرّف الفوري عليه والترجمة الفورية. سيُحتفظ بمفتاح API وتُزال النماذج المخصّصة والإعدادات التي لا تتوافق مع الوضع الجديد. أوقف الترجمة للتبديل.",
    confirmTitle: "هل تريد تغيير نوع خدمة OpenRouter؟",
    confirmBody: "سيُحتفظ بمفتاح API وتُعاد النماذج المخصّصة والإعدادات غير المتوافقة مع الوضع الجديد إلى قيمها الافتراضية.",
    confirmAction: "تبديل",
    success: "تغيّر نوع خدمة OpenRouter.",
    failed: "تعذّر تغيير نوع خدمة OpenRouter. حاول مجددًا.",
  },
  ms: {
    label: "Jenis perkhidmatan",
    help: "Pilih pengecaman pertuturan, pengecaman masa nyata atau terjemahan serentak untuk OpenRouter. Kunci API dikekalkan. Model tersuai dan tetapan lain yang tidak serasi akan dipadamkan. Hentikan sari kata untuk menukar mod.",
    confirmTitle: "Tukar jenis perkhidmatan OpenRouter?",
    confirmBody: "Kunci API dikekalkan. Model tersuai dan tetapan lain yang tidak serasi dengan mod baharu akan ditetapkan semula.",
    confirmAction: "Tukar",
    success: "Jenis perkhidmatan OpenRouter ditukar.",
    failed: "Jenis perkhidmatan OpenRouter tidak dapat ditukar. Cuba lagi.",
  },
  uk: {
    label: "Тип сервісу",
    help: "Перемикайте OpenRouter між розпізнаванням мовлення, розпізнаванням у реальному часі та синхронним перекладом. API-ключ зберігається; перевизначення моделей та інші налаштування, що не відповідають новому режиму, буде очищено. Зупиніть субтитри, щоб змінити режим.",
    confirmTitle: "Змінити тип сервісу OpenRouter?",
    confirmBody: "API-ключ буде збережено. Перевизначення моделей та інші налаштування, несумісні з новим режимом, буде скинуто.",
    confirmAction: "Змінити",
    success: "Тип сервісу OpenRouter змінено.",
    failed: "Не вдалося змінити тип сервісу OpenRouter. Спробуйте ще раз.",
  },
};

export function OpenRouterModeSettings({
  profile,
  disabled,
  onSwitch,
}: {
  profile: ServiceProfile;
  disabled: boolean;
  onSwitch: (provider: ServiceProvider) => Promise<SettingsSnapshot>;
}) {
  const strings = copy[effectiveUiLanguage()];
  const { beginToast } = useSettingsToast();
  const [pending, setPending] = useState<OpenRouterModeProvider | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const current = profile.provider;
  if (!isOpenRouterModeProvider(current)) return null;
  const options = OPENROUTER_MODE_PROVIDERS.map(provider => ({
    value: provider,
    label: openRouterModeLabel(provider),
  }));

  const switchMode = async (target: OpenRouterModeProvider) => {
    if (disabled || inFlight.current || target === current) return;
    inFlight.current = true;
    setBusy(true);
    const notify = beginToast();
    try {
      const snapshot = await onSwitch(target);
      if (snapshot.profiles.find(candidate => candidate.id === profile.id)?.provider !== target) {
        throw new Error("openrouter_mode_not_saved");
      }
      notify(strings.success);
    } catch {
      notify(strings.failed, true);
    } finally {
      inFlight.current = false;
      setBusy(false);
      setPending(null);
    }
  };

  return (
    <section className="service-stage openrouter-mode-settings">
      <div className="settings-field service-stage__selector">
        <span className="service-stage__name-help">
          {strings.label}
          <SettingsHelp text={strings.help} label={I18N.settings.helpLabel} />
        </span>
        <SettingsSelect
          label={strings.label}
          value={current}
          disabled={disabled || busy}
          options={options}
          onChange={value => {
            if (value === current || disabled || busy) return;
            setPending(value as OpenRouterModeProvider);
          }}
        />
      </div>
      {pending && (
        <SettingsConfirmation
          message={strings.confirmTitle}
          confirmLabel={strings.confirmAction}
          confirmIcon="checkmark"
          variant="default"
          disabled={busy || disabled}
          onCancel={() => { if (!busy) setPending(null); }}
          onConfirm={() => void switchMode(pending)}
        >
          <p>{strings.confirmBody}</p>
          <p><strong>{openRouterModeLabel(pending)}</strong></p>
        </SettingsConfirmation>
      )}
    </section>
  );
}
