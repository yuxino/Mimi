import { useRef, useState } from "react";
import { Icon } from "../../../../components/Icon";
import { effectiveUiLanguage, I18N } from "../../../../lib/i18n";
import {
  defaultSpeechEndpointBase,
  isValidSpeechEndpointOverride,
} from "../../../../lib/providers/providerCapabilities";
import type { ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
import { ConfigInput } from "../../controls/ConfigInput";
import { InlineFeedback } from "../../controls/SettingsPrimitives";
import { SettingsHelp } from "../../feedback/SettingsHelp";
import { useSettingsToast } from "../../feedback/useSettingsToast";

type CopyEntry = {
  save: string;
  reset: string;
  saved: string;
  resetSaved: string;
  failed: string;
};

const COPY: Record<ReturnType<typeof effectiveUiLanguage>, CopyEntry> = {
  zh: { save: "保存", reset: "恢复默认", saved: "已保存自定义接口地址。", resetSaved: "已恢复官方默认地址。", failed: "接口地址保存失败，请重试。" },
  "zh-TW": { save: "儲存", reset: "恢復預設", saved: "已儲存自訂介面位址。", resetSaved: "已恢復官方預設位址。", failed: "介面位址儲存失敗，請重試。" },
  en: { save: "Save", reset: "Use default", saved: "Custom endpoint saved.", resetSaved: "Restored the official default endpoint.", failed: "Could not save the endpoint. Try again." },
  ja: { save: "保存", reset: "既定に戻す", saved: "カスタムエンドポイントを保存しました。", resetSaved: "公式の既定エンドポイントに戻しました。", failed: "エンドポイントを保存できませんでした。再試行してください。" },
  de: { save: "Speichern", reset: "Standard", saved: "Endpunkt gespeichert.", resetSaved: "Offizieller Standard-Endpunkt wiederhergestellt.", failed: "Endpunkt konnte nicht gespeichert werden. Bitte erneut versuchen." },
  ko: { save: "저장", reset: "기본값 복원", saved: "사용자 지정 엔드포인트를 저장했습니다.", resetSaved: "공식 기본 엔드포인트로 복원했습니다.", failed: "엔드포인트를 저장하지 못했습니다. 다시 시도하세요." },
  fr: { save: "Enregistrer", reset: "Par défaut", saved: "Point de terminaison enregistré.", resetSaved: "Point de terminaison officiel rétabli.", failed: "Impossible d’enregistrer le point de terminaison. Réessayez." },
  th: { save: "บันทึก", reset: "ใช้ค่าเริ่มต้น", saved: "บันทึกปลายทางแล้ว", resetSaved: "คืนค่าปลายทางทางการแล้ว", failed: "บันทึกปลายทางไม่สำเร็จ ลองอีกครั้ง" },
  ru: { save: "Сохранить", reset: "По умолчанию", saved: "Адрес API сохранён.", resetSaved: "Восстановлен официальный адрес по умолчанию.", failed: "Не удалось сохранить адрес API. Повторите попытку." },
  es: { save: "Guardar", reset: "Restablecer", saved: "Punto de conexión guardado.", resetSaved: "Se restableció el punto de conexión oficial.", failed: "No se pudo guardar el punto de conexión. Inténtalo de nuevo." },
  "pt-BR": { save: "Salvar", reset: "Usar padrão", saved: "Endpoint salvo.", resetSaved: "Endpoint oficial padrão restaurado.", failed: "Não foi possível salvar o endpoint. Tente novamente." },
  it: { save: "Salva", reset: "Ripristina", saved: "Endpoint salvato.", resetSaved: "Endpoint ufficiale predefinito ripristinato.", failed: "Impossibile salvare l’endpoint. Riprova." },
  vi: { save: "Lưu", reset: "Dùng mặc định", saved: "Đã lưu điểm cuối.", resetSaved: "Đã khôi phục điểm cuối chính thức.", failed: "Không thể lưu điểm cuối. Vui lòng thử lại." },
  id: { save: "Simpan", reset: "Gunakan bawaan", saved: "Endpoint disimpan.", resetSaved: "Endpoint resmi bawaan dipulihkan.", failed: "Gagal menyimpan endpoint. Coba lagi." },
  tr: { save: "Kaydet", reset: "Varsayılan", saved: "Uç nokta kaydedildi.", resetSaved: "Resmî varsayılan uç nokta geri yüklendi.", failed: "Uç nokta kaydedilemedi. Tekrar deneyin." },
  pl: { save: "Zapisz", reset: "Domyślny", saved: "Zapisano punkt końcowy.", resetSaved: "Przywrócono oficjalny punkt końcowy.", failed: "Nie udało się zapisać punktu końcowego. Spróbuj ponownie." },
  nl: { save: "Opslaan", reset: "Standaard", saved: "Eindpunt opgeslagen.", resetSaved: "Officieel standaardeindpunt hersteld.", failed: "Kan het eindpunt niet opslaan. Probeer het opnieuw." },
  ar: { save: "حفظ", reset: "استخدام الافتراضي", saved: "حُفظ عنوان الخدمة المخصّص.", resetSaved: "استُعيد عنوان الخدمة الرسمي الافتراضي.", failed: "تعذّر حفظ عنوان الخدمة. حاول مجددًا." },
  ms: { save: "Simpan", reset: "Guna lalai", saved: "Alamat tersuai disimpan.", resetSaved: "Alamat rasmi lalai dipulihkan.", failed: "Alamat tidak dapat disimpan. Cuba lagi." },
  uk: { save: "Зберегти", reset: "За замовчуванням", saved: "Адресу API збережено.", resetSaved: "Відновлено офіційну адресу за замовчуванням.", failed: "Не вдалося зберегти адресу API. Спробуйте ще раз." },
};

export function SpeechEndpointOverrideSettings({
  profile,
  disabled,
  onSave,
}: {
  profile: ServiceProfile;
  disabled: boolean;
  onSave: (options: { speechEndpointOverride: string }) => Promise<SettingsSnapshot>;
}) {
  const defaultBase = defaultSpeechEndpointBase(profile.provider);
  const savedValue = profile.speechEndpointOverride?.trim() ?? "";
  const shared = I18N.provider;
  const strings = {
    ...COPY[effectiveUiLanguage()],
    label: shared.speechEndpointOverrideLabel,
    placeholderPrefix: shared.speechModelPlaceholderPrefix,
    help: shared.speechEndpointOverrideHelp,
    invalid: shared.speechEndpointOverrideInvalid,
  };
  const { beginToast } = useSettingsToast();
  const [draft, setDraft] = useState(savedValue);
  const [saveError, setSaveError] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  if (!defaultBase) return null;

  const trimmed = draft.trim();
  const dirty = trimmed !== savedValue;
  const valid = isValidSpeechEndpointOverride(trimmed);
  const inputId = `profile-speech-endpoint-${profile.id}`;

  const commit = async (nextValue: string) => {
    if (disabled || inFlight.current) return;
    const normalized = nextValue.trim();
    if (!isValidSpeechEndpointOverride(normalized) || normalized === savedValue) return;
    const notify = beginToast();
    inFlight.current = true;
    setBusy(true);
    setSaveError(false);
    try {
      const updated = await onSave({ speechEndpointOverride: normalized });
      const acknowledged =
        updated.profiles.find((item) => item.id === profile.id)?.speechEndpointOverride?.trim() ?? "";
      const expected = normalized.replace(/\/+$/, "");
      if (acknowledged !== normalized && acknowledged !== expected) {
        throw new Error("endpoint_override_not_saved");
      }
      setDraft(acknowledged);
      notify(acknowledged ? strings.saved : strings.resetSaved);
    } catch {
      setSaveError(true);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return (
    <section className="service-stage speech-endpoint-override-settings">
      <div className="speech-model-override-field">
        <div className="settings-field">
          <span className="service-stage__field-label">
            <label htmlFor={inputId}>{strings.label}</label>
            <SettingsHelp text={strings.help} label={I18N.settings.helpLabel} />
          </span>
          <ConfigInput
            copyable
            expandable
            id={inputId}
            type="text"
            autoComplete="off"
            spellCheck={false}
            disabled={disabled || busy}
            value={draft}
            placeholder={`${strings.placeholderPrefix}${defaultBase}`}
            aria-invalid={!valid || saveError || undefined}
            onValueChange={(value) => {
              setDraft(value);
              setSaveError(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && dirty && valid && !disabled && !busy) {
                event.preventDefault();
                void commit(draft);
              }
            }}
          />
        </div>
        {!valid && <InlineFeedback tone="error">{strings.invalid}</InlineFeedback>}
        {valid && saveError && <InlineFeedback tone="error">{strings.failed}</InlineFeedback>}
        {(dirty || savedValue.length > 0) && (
          <span className="credential-form__actions">
            {dirty ? (
              <>
                <button
                  type="button"
                  className="settings-button settings-button--quiet settings-button--compact"
                  disabled={disabled || busy}
                  onClick={() => {
                    setDraft(savedValue);
                    setSaveError(false);
                  }}
                >
                  {I18N.settings.cancel}
                </button>
                <button
                  type="button"
                  className="settings-button settings-button--primary settings-button--compact"
                  disabled={disabled || busy || !valid}
                  aria-busy={busy || undefined}
                  onClick={() => void commit(draft)}
                >
                  <Icon name="checkmark" />
                  {strings.save}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="settings-button settings-button--quiet settings-button--compact"
                disabled={disabled || busy}
                aria-busy={busy || undefined}
                onClick={() => void commit("")}
              >
                {strings.reset}
              </button>
            )}
          </span>
        )}
      </div>
    </section>
  );
}
