import { useRef, useState } from "react";
import { Icon } from "../../../../components/Icon";
import { effectiveUiLanguage, I18N } from "../../../../lib/i18n";
import {
  DEFAULT_SPEECH_RECOGNITION_MODELS,
  activeSpeechModelConfig,
  activeSpeechSourceTranscriptionConfig,
  isValidSpeechModelOverride,
  supportsProviderModelCatalog,
} from "../../../../lib/providers/providerCapabilities";
import type { SpeechModelSlot } from "../../../../lib/ipc";
import type {
  ServiceProfile,
  SettingsSnapshot,
  SpeechModelOverrides,
} from "../../../../lib/types";
import { ConfigInput } from "../../controls/ConfigInput";
import { InlineFeedback, SettingsSelect } from "../../controls/SettingsPrimitives";
import { SettingsHelp } from "../../feedback/SettingsHelp";
import { useSettingsToast } from "../../feedback/useSettingsToast";
import { useProviderModelCatalog } from "./useProviderModelCatalog";

const CUSTOM_MODEL_OPTION = "\u0001";

type CopyEntry = {
  save: string;
  reset: string;
  saved: string;
  resetSaved: string;
  failed: string;
};

const COPY: Record<ReturnType<typeof effectiveUiLanguage>, CopyEntry> = {
  zh: { save: "保存", reset: "恢复默认", saved: "已保存模型设置。", resetSaved: "已恢复内置默认模型。", failed: "模型设置保存失败，请重试。" },
  "zh-TW": { save: "儲存", reset: "恢復預設", saved: "已儲存模型設定。", resetSaved: "已恢復內建預設模型。", failed: "模型設定儲存失敗，請重試。" },
  en: { save: "Save", reset: "Use default", saved: "Model saved.", resetSaved: "Restored the built-in default model.", failed: "Could not save the model setting. Try again." },
  ja: { save: "保存", reset: "既定に戻す", saved: "モデル設定を保存しました。", resetSaved: "内蔵の既定モデルに戻しました。", failed: "モデル設定を保存できませんでした。再試行してください。" },
  de: { save: "Speichern", reset: "Standard", saved: "Modell gespeichert.", resetSaved: "Standardmodell wiederhergestellt.", failed: "Modell konnte nicht gespeichert werden. Bitte erneut versuchen." },
  ko: { save: "저장", reset: "기본값 복원", saved: "모델 설정을 저장했습니다.", resetSaved: "내장 기본 모델로 복원했습니다.", failed: "모델 설정을 저장하지 못했습니다. 다시 시도하세요." },
  fr: { save: "Enregistrer", reset: "Par défaut", saved: "Modèle enregistré.", resetSaved: "Modèle par défaut rétabli.", failed: "Impossible d’enregistrer le modèle. Réessayez." },
  th: { save: "บันทึก", reset: "ใช้ค่าเริ่มต้น", saved: "บันทึกโมเดลแล้ว", resetSaved: "คืนค่าโมเดลเริ่มต้นแล้ว", failed: "บันทึกโมเดลไม่สำเร็จ ลองอีกครั้ง" },
  ru: { save: "Сохранить", reset: "По умолчанию", saved: "Модель сохранена.", resetSaved: "Восстановлена модель по умолчанию.", failed: "Не удалось сохранить модель. Повторите попытку." },
  es: { save: "Guardar", reset: "Restablecer", saved: "Modelo guardado.", resetSaved: "Se restableció el modelo predeterminado.", failed: "No se pudo guardar el modelo. Inténtalo de nuevo." },
  "pt-BR": { save: "Salvar", reset: "Usar padrão", saved: "Modelo salvo.", resetSaved: "Modelo padrão restaurado.", failed: "Não foi possível salvar o modelo. Tente novamente." },
  it: { save: "Salva", reset: "Ripristina", saved: "Modello salvato.", resetSaved: "Modello predefinito ripristinato.", failed: "Impossibile salvare il modello. Riprova." },
  vi: { save: "Lưu", reset: "Dùng mặc định", saved: "Đã lưu mô hình.", resetSaved: "Đã khôi phục mô hình mặc định.", failed: "Không thể lưu mô hình. Vui lòng thử lại." },
  id: { save: "Simpan", reset: "Gunakan bawaan", saved: "Model disimpan.", resetSaved: "Model bawaan dipulihkan.", failed: "Gagal menyimpan model. Coba lagi." },
  tr: { save: "Kaydet", reset: "Varsayılan", saved: "Model kaydedildi.", resetSaved: "Varsayılan model geri yüklendi.", failed: "Model kaydedilemedi. Tekrar deneyin." },
  pl: { save: "Zapisz", reset: "Domyślny", saved: "Zapisano model.", resetSaved: "Przywrócono model domyślny.", failed: "Nie udało się zapisać modelu. Spróbuj ponownie." },
  nl: { save: "Opslaan", reset: "Standaard", saved: "Model opgeslagen.", resetSaved: "Standaardmodel hersteld.", failed: "Kan het model niet opslaan. Probeer het opnieuw." },
  ar: { save: "حفظ", reset: "استخدام الافتراضي", saved: "حُفظ النموذج.", resetSaved: "استُعيد النموذج الافتراضي المضمّن.", failed: "تعذّر حفظ إعداد النموذج. حاول مجددًا." },
  ms: { save: "Simpan", reset: "Guna lalai", saved: "Model disimpan.", resetSaved: "Model lalai dipulihkan.", failed: "Tetapan model tidak dapat disimpan. Cuba lagi." },
  uk: { save: "Зберегти", reset: "За замовчуванням", saved: "Модель збережено.", resetSaved: "Відновлено модель за замовчуванням.", failed: "Не вдалося зберегти модель. Спробуйте ще раз." },
};

type ModelFieldProps = {
  inputId: string;
  label: string;
  defaultModel: string;
  savedValue: string;
  disabled: boolean;
  profile: ServiceProfile;
  slot: SpeechModelSlot;
  credentialBusy?: boolean;
  allowNamespaced?: boolean;
  onCommit: (normalized: string) => Promise<boolean>;
};

export function ModelOverrideField(props: ModelFieldProps) {
  const { profile, slot, credentialBusy } = props;
  const catalogEnabled = supportsProviderModelCatalog(profile.provider);
  const catalog = useProviderModelCatalog({
    profileId: profile.id,
    slot,
    enabled: catalogEnabled && !credentialBusy,
    scope: JSON.stringify([
      profile.provider, profile.speechEndpointOverride, profile.speechCredentialState ?? profile.credentialState,
      slot === "qwenMt" ? profile.textNetworkProxy : profile.speechNetworkProxy,
    ]),
  });
  // A save resets the draft, but the catalog still belongs to this account and slot.
  return <ModelFieldEditor key={JSON.stringify([props.defaultModel, props.savedValue])} {...props} catalog={catalog} catalogEnabled={catalogEnabled} />;
}

function ModelFieldEditor({
  inputId, label, defaultModel, savedValue, disabled, slot, allowNamespaced = false,
  onCommit, catalog, catalogEnabled,
}: ModelFieldProps & {
  catalog: ReturnType<typeof useProviderModelCatalog>;
  catalogEnabled: boolean;
}) {
  const shared = I18N.provider;
  const strings = {
    ...COPY[effectiveUiLanguage()],
    placeholderPrefix: shared.speechModelPlaceholderPrefix,
    help: allowNamespaced ? shared.openRouterRealtimeModelHelp : shared.speechModelOverrideHelp,
    invalid: allowNamespaced ? shared.openRouterRealtimeModelHelp : shared.speechModelOverrideInvalid,
  };
  const { beginToast } = useSettingsToast();
  const [draft, setDraft] = useState(savedValue);
  const [saveError, setSaveError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const inFlight = useRef(false);
  const cancel = () => {
    setDraft(savedValue);
    setCustomMode(false);
    setSaveError(false);
  };

  const trimmed = draft.trim();
  const dirty = trimmed !== savedValue;
  const wrongMode = allowNamespaced && trimmed === DEFAULT_SPEECH_RECOGNITION_MODELS.openRouterRealtimeAsr;
  const valid = !wrongMode && isValidSpeechModelOverride(trimmed, allowNamespaced);
  const fetchLabel = catalog.loading ? I18N.settings.speechFetchingModels : I18N.settings.speechFetchModels;
  const hasCatalog = catalogEnabled && catalog.models.length > 0;
  const inputVisible = !hasCatalog || customMode || !valid;
  const catalogOptions = Array.from(new Set([
    "",
    ...catalog.models.filter(model => model !== defaultModel),
    ...(savedValue ? [savedValue] : []),
    ...(valid && trimmed ? [trimmed] : []),
  ])).map((id) => ({
    value: id,
    label: id === "" ? `${strings.placeholderPrefix}${defaultModel}` : id,
  }));

  const commit = async (nextValue: string) => {
    if (disabled || inFlight.current) return;
    const normalized = nextValue.trim();
    if ((normalized && !valid) || normalized === savedValue) return;
    const notify = beginToast();
    inFlight.current = true;
    setBusy(true);
    setSaveError(false);
    try {
      const acknowledged = await onCommit(normalized);
      if (!acknowledged) throw new Error("model_override_not_saved");
      setDraft(slot === "qwenMt" && normalized === defaultModel ? "" : normalized);
      setCustomMode(false);
      notify(normalized ? strings.saved : strings.resetSaved);
    } catch {
      setSaveError(true);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const modelInput = (
    <ConfigInput
      id={inputId}
      autoFocus={customMode && hasCatalog}
      type="text"
      autoComplete="off"
      spellCheck={false}
      maxLength={128}
      disabled={disabled || busy}
      value={draft}
      placeholder={`${strings.placeholderPrefix}${defaultModel}`}
      aria-invalid={!valid || saveError || undefined}
      onValueChange={(value) => {
        if (catalog.loading) setCustomMode(true);
        setDraft(value);
        setSaveError(false);
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === "Escape" && (dirty || customMode)) {
          event.preventDefault();
          event.stopPropagation();
          cancel();
          return;
        }
        if (event.key === "Enter" && dirty && valid && !disabled && !busy) {
          event.preventDefault();
          void commit(draft);
        }
      }}
    />
  );
  const fetchButton = catalogEnabled ? (
    <button
      type="button"
      className="settings-button settings-button--quiet settings-button--compact"
      aria-label={fetchLabel}
      title={fetchLabel}
      aria-busy={catalog.loading || undefined}
      disabled={disabled || busy || catalog.loading}
      onClick={catalog.refresh}
    >
      {catalog.loading ? <span className="settings-spinner" aria-hidden="true" /> : <Icon name="download" />}
    </button>
  ) : null;

  return (
    <div className="speech-model-override-field">
      <div className={hasCatalog ? "settings-field model-catalog-field" : "settings-field"}>
        <span className="service-stage__field-label">
          <label htmlFor={inputVisible ? inputId : undefined}>{label}</label>
          <SettingsHelp text={strings.help} label={I18N.settings.helpLabel} />
        </span>
        {!inputVisible ? (
          <div className="model-catalog-picker">
            <SettingsSelect
              label={label}
              disabled={disabled || busy}
              value={trimmed}
              options={[
                ...catalogOptions,
                { value: CUSTOM_MODEL_OPTION, label: I18N.settings.speechCustomModel },
              ]}
              valueLabel={I18N.settings.speechModelsChoose}
              searchLabel={I18N.settings.speechSearchModels}
              emptyMessage={I18N.settings.speechModelsEmpty}
              loadingMessage={catalog.loading ? I18N.settings.speechFetchingModels : undefined}
              onOpen={catalog.open}
              onChange={(value) => {
                if (value === CUSTOM_MODEL_OPTION) {
                  setCustomMode(true);
                } else {
                  setCustomMode(false);
                  setDraft(value);
                }
                setSaveError(false);
              }}
            />
            {fetchButton}
          </div>
        ) : (
          <div className={catalogEnabled ? "model-catalog-picker" : undefined}>
            {modelInput}
            {hasCatalog && (
              <button
                type="button"
                className="settings-button settings-button--quiet settings-button--compact"
                aria-label={I18N.settings.speechModelsChoose}
                title={I18N.settings.speechModelsChoose}
                disabled={disabled || busy}
                onClick={() => {
                  if (!valid) cancel();
                  else setCustomMode(false);
                }}
              >
                <Icon name="chevron-down" />
              </button>
            )}
            {fetchButton}
          </div>
        )}
      </div>
      {catalogEnabled && catalog.empty && (
        <span className="credential-unavailable" role="status">{I18N.settings.speechModelsEmpty}</span>
      )}
      {catalogEnabled && catalog.error && (
        <span className="credential-unavailable" role="alert">{catalog.error}</span>
      )}
      {!valid && <InlineFeedback tone="error">{wrongMode ? shared.openRouterScribeWrongMode : strings.invalid}</InlineFeedback>}
      {valid && saveError && <InlineFeedback tone="error">{strings.failed}</InlineFeedback>}
      {(dirty || savedValue.length > 0) && (
        <span className="credential-form__actions">
          {dirty ? (
            <>
              <button
                type="button"
                className="settings-button settings-button--quiet settings-button--compact"
                disabled={disabled || busy}
                onClick={cancel}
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
  );
}

export function SpeechModelOverrideSettings({
  profile,
  disabled,
  credentialBusy,
  onSave,
}: {
  profile: ServiceProfile;
  disabled: boolean;
  credentialBusy?: boolean;
  onSave: (options: { speechModelOverrides: SpeechModelOverrides }) => Promise<SettingsSnapshot>;
}) {
  const config = activeSpeechModelConfig(profile);
  const sourceTranscription = activeSpeechSourceTranscriptionConfig(profile);
  if (!config) return null;
  const shared = I18N.provider;
  const primaryLabel =
    config.slot === "translation" ? shared.speechTranslationModelLabel : shared.speechRecognitionModelLabel;

  const commitSlot = async (
    slot: "translation" | "recognition" | "sourceTranscription",
    normalized: string,
  ) => {
    const nextOverrides: SpeechModelOverrides = {
      ...(profile.speechModelOverrides ?? {}),
      [slot]: normalized.length > 0 ? normalized : null,
    };
    if (!nextOverrides.translation) delete nextOverrides.translation;
    if (!nextOverrides.recognition) delete nextOverrides.recognition;
    if (!nextOverrides.sourceTranscription) delete nextOverrides.sourceTranscription;
    const updated = await onSave({ speechModelOverrides: nextOverrides });
    const saved = updated.profiles.find((item) => item.id === profile.id);
    return saved?.provider === profile.provider && (saved.speechModelOverrides?.[slot]?.trim() ?? "") === normalized;
  };

  return (
    <section className="service-stage speech-model-override-settings">
      <ModelOverrideField
        key={`${profile.id}:${config.slot}`}
        inputId={`profile-speech-model-${profile.id}-${config.slot}`}
        label={primaryLabel}
        defaultModel={config.defaultModel}
        savedValue={config.overrideModel}
        disabled={disabled}
        profile={profile}
        slot={config.slot}
        credentialBusy={credentialBusy}
        allowNamespaced={profile.provider === "openRouterRealtime"}
        onCommit={(normalized) => commitSlot(config.slot, normalized)}
      />
      {sourceTranscription && (
        <ModelOverrideField
          key={`${profile.id}:sourceTranscription`}
          inputId={`profile-speech-model-${profile.id}-sourceTranscription`}
          label={shared.speechSourceTranscriptionModelLabel}
          defaultModel={sourceTranscription.defaultModel}
          savedValue={sourceTranscription.overrideModel}
          disabled={disabled}
          profile={profile}
          slot="sourceTranscription"
          credentialBusy={credentialBusy}
          allowNamespaced={profile.provider === "openRouterRealtime"}
          onCommit={(normalized) => commitSlot("sourceTranscription", normalized)}
        />
      )}
    </section>
  );
}
