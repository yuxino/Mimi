import { useRef, useState } from "react";
import { effectiveUiLanguage, I18N } from "../../../../../lib/i18n";
import type { AlibabaRealtimeMode, ServiceProfile } from "../../../../../lib/types";
import { AlibabaSetupLink } from "./AlibabaSetupLink";
import { Icon } from "../../../../../components/Icon";
import { ConfigInput } from "../../../controls/ConfigInput";
import { SettingsHelp } from "../../../feedback/SettingsHelp";
import { InlineFeedback, SettingsSelect } from "../../../controls/SettingsPrimitives";

const copy = {
  zh: { saved: "已保存。", save: "保存", failed: "保存失败，请检查业务空间 ID 后重试。" },
  "zh-TW": { saved: "已儲存。", save: "儲存", failed: "儲存失敗，請檢查業務空間 ID 後重試。" },
  en: { saved: "Saved.", save: "Save", failed: "Could not save. Check the workspace ID and retry." },
  ja: { saved: "保存しました。", save: "保存", failed: "保存できませんでした。ワークスペース ID を確認して再試行してください。" },
  de: { saved: "Gespeichert.", save: "Speichern", failed: "Speichern fehlgeschlagen. Workspace-ID prüfen und erneut versuchen." },
  ko: { saved: "저장했습니다.", save: "저장", failed: "저장하지 못했습니다. 워크스페이스 ID를 확인한 후 다시 시도하세요." },
  fr: { saved: "Enregistré.", save: "Enregistrer", failed: "Échec de l’enregistrement. Vérifiez l’ID d’espace et réessayez." },
  th: { saved: "บันทึกแล้ว", save: "บันทึก", failed: "บันทึกไม่ได้ ตรวจสอบ ID เวิร์กสเปซแล้วลองอีกครั้ง" },
  ru: { saved: "Сохранено.", save: "Сохранить", failed: "Не удалось сохранить. Проверьте ID рабочей области и повторите попытку." },
  es: { saved: "Guardado.", save: "Guardar", failed: "No se pudo guardar. Comprueba el ID de espacio de trabajo y vuelve a intentarlo." },
  "pt-BR": { saved: "Salvo.", save: "Salvar", failed: "Não foi possível salvar. Verifique o ID do workspace e tente novamente." },
  it: { saved: "Salvato.", save: "Salva", failed: "Impossibile salvare. Controlla l’ID workspace e riprova." },
  vi: { saved: "Đã lưu.", save: "Lưu", failed: "Không thể lưu. Hãy kiểm tra ID không gian làm việc rồi thử lại." },
  id: { saved: "Tersimpan.", save: "Simpan", failed: "Gagal menyimpan. Periksa ID workspace lalu coba lagi." },
  tr: { saved: "Kaydedildi.", save: "Kaydet", failed: "Kaydedilemedi. Çalışma alanı kimliğini kontrol edip tekrar deneyin." },
  pl: { saved: "Zapisano.", save: "Zapisz", failed: "Nie udało się zapisać. Sprawdź ID obszaru roboczego i spróbuj ponownie." },
  nl: { saved: "Opgeslagen.", save: "Opslaan", failed: "Kan niet opslaan. Controleer de werkruimte-ID en probeer het opnieuw." },
  ar: { saved: "تم الحفظ.", save: "حفظ", failed: "تعذّر الحفظ. تحقّق من معرّف مساحة العمل وحاول مجددًا." },
  ms: { saved: "Disimpan.", save: "Simpan", failed: "Gagal menyimpan. Semak ID ruang kerja dan cuba lagi." },
  uk: { saved: "Збережено.", save: "Зберегти", failed: "Не вдалося зберегти. Перевірте ID робочої області й спробуйте ще раз." },
};

export function AlibabaRealtimeSettings({ profile, disabled, onSave }: {
  profile: ServiceProfile;
  disabled: boolean;
  onSave: (mode: AlibabaRealtimeMode, workspaceId: string, savedMessage: string) => Promise<unknown>;
}) {
  const language = effectiveUiLanguage();
  const common = I18N.provider;
  const strings = {
    ...copy[language],
    chainDescription: common.alibabaAsrMtDescription,
    liveTranslateDescription: common.alibabaLiveDescription,
    label: common.alibabaModeLabel,
    chain: common.alibabaAsrMtLabel,
    simultaneous: common.alibabaLiveLabel,
    workspace: common.alibabaWorkspaceLabel,
    help: common.alibabaModeHelp,
    workspaceHelp: common.alibabaWorkspaceHelp,
  };
  const savedMode: AlibabaRealtimeMode = profile.alibabaRealtimeMode === "liveTranslate" ? "liveTranslate" : "disabled";
  const savedWorkspace = profile.alibabaWorkspaceId ?? "";
  const [mode, setMode] = useState<AlibabaRealtimeMode>(savedMode);
  const [workspace, setWorkspace] = useState(savedWorkspace);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const dirty = mode !== savedMode || workspace.trim() !== savedWorkspace;
  const hasEndpoint = !!profile.speechEndpointOverride?.trim();
  const validWorkspace = !workspace.trim() ? hasEndpoint : workspace.trim().length <= 63 && /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(workspace.trim());
  const save = async () => {
    if (disabled || inFlight.current || !dirty || (mode !== "disabled" && !validWorkspace)) return;
    inFlight.current = true;
    setBusy(true); setError(false);
    try { await onSave(mode, workspace.trim(), strings.saved); }
    catch { setError(true); }
    finally { inFlight.current = false; setBusy(false); }
  };
  return <section className="service-stage alibaba-realtime-settings">
    <div className="settings-field service-stage__selector">
      <span className="service-stage__field-label">{strings.label}<SettingsHelp text={strings.help} label={I18N.settings.helpLabel} /></span>
      <SettingsSelect label={strings.label} value={mode} disabled={disabled || busy}
        options={[{ value: "liveTranslate", label: strings.simultaneous, description: strings.liveTranslateDescription }, { value: "disabled", label: strings.chain, description: strings.chainDescription }]}
        onChange={value => { setMode(value as AlibabaRealtimeMode); if (value === "disabled") setWorkspace(savedWorkspace); setError(false); }} />
    </div>
    {mode !== "disabled" && <div className="settings-field">
      <span className="service-stage__field-label"><label htmlFor={`profile-workspace-${profile.id}`}>{strings.workspace}</label><SettingsHelp text={strings.workspaceHelp} label={I18N.settings.helpLabel} /></span>
      <div className="alibaba-setup-control"><ConfigInput id={`profile-workspace-${profile.id}`} type="text" autoComplete="off" spellCheck={false} required={!hasEndpoint}
        disabled={disabled || busy} value={workspace} onValueChange={value => { setWorkspace(value); setError(false); }} />
        <AlibabaSetupLink page="workspace" disabled={disabled || busy} />
      </div>
    </div>}
    {error && <InlineFeedback tone="error">{strings.failed}</InlineFeedback>}
    {dirty && <span className="credential-form__actions">
      <button type="button" className="settings-button settings-button--quiet settings-button--compact" disabled={disabled || busy}
        onClick={() => { setMode(savedMode); setWorkspace(savedWorkspace); setError(false); }}>{I18N.settings.cancel}</button>
      <button type="button" className="settings-button settings-button--primary settings-button--compact" disabled={disabled || busy || (mode !== "disabled" && !validWorkspace)}
        aria-busy={busy || undefined} onClick={() => void save()}><Icon name="checkmark" />{strings.save}</button>
    </span>}
  </section>;
}
