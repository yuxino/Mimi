import { DEFAULT_SPEECH_RECOGNITION_MODELS } from "../../../../lib/providers/providerCapabilities";
import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from "react";
import { ProviderIcon } from "../../../../components/providers/ProviderIcon";
import { TextTranslationPresetIcon } from "../../../../components/providers/TextTranslationPresetIcon";
import { Icon } from "../../../../components/Icon";
import { I18N, providerDisplayName } from "../../../../lib/i18n";
import { credentialUnavailableHelp } from "../../../../lib/providers/connectionDiagnostics";
import { listSpeechModels } from "../../../../lib/ipc";
import type { ProviderCredentialsInput } from "../../../../lib/types";
import {
  buildCustomSpeechCredentials,
  CUSTOM_HTTP_ASR_PRESETS,
  customSpeechEndpointIsValidForProvider,
  customSpeechRequiresApiKey,
  emptyCredentialDraft,
  openAICompatibleModelIsValid,
  OPENROUTER_SPEECH_ENDPOINT,
  OPENROUTER_SPEECH_MODEL,
} from "../../../../lib/providers/providerCredentials";
import { SpeechAndTextCredentialEditor, TextTranslationEditor } from "./SpeechAndTextCredentialEditor";
import { SavedCredentialInput } from "./SavedCredentialInput";
import { useCredentialEditorState } from "./useCredentialEditorState";
import { ConfigInput, type ConfigInputElement } from "../../controls/ConfigInput";
import { SettingsHelp } from "../../feedback/SettingsHelp";
import { CredentialStorageHelp } from "./CredentialStorageHelp";
import { InlineFeedback, SettingsSelect } from "../../controls/SettingsPrimitives";
import { SettingsConfirmation } from "../../controls/SettingsConfirmation";
import { OPENAI_COMPATIBLE_PRESETS } from "../../../../lib/generated/providerCopy";
import { TextTranslationSetupLink } from "../providers/TextTranslationSetupLink";
import { AutoSaveNameField } from "../profiles/AutoSaveNameField";

const OPENROUTER_SETUP = OPENAI_COMPATIBLE_PRESETS.find(preset => preset.id === "openrouter");
const CUSTOM_MODEL_OPTION = "__custom_model__";

/** Independent ASR and text credentials; neither form can write the other's key. */
export function CustomSpeechCredentialEditor(props: ComponentProps<typeof SpeechAndTextCredentialEditor> & {
  onSaveRecognitionName?: (name: string) => Promise<unknown>;
}) {
  const { profile, inputId, disabled, busy, feedback, onSave, onRequestDelete, onConfirmDelete, confirmingDelete, onCancelDelete, connectionCheck } = props;
  const [draft, setDraft] = useState(emptyCredentialDraft);
  const [changedFields, setChangedFields] = useState<{ endpoint?: true; model?: true }>({});
  const [speechEpoch, setSpeechEpoch] = useState(0);
  const [translationEpoch, setTranslationEpoch] = useState(0);
  const [invalid, setInvalid] = useState<"endpoint" | "model" | null>(null);
  const [customPresetSelected, setCustomPresetSelected] = useState(false);
  const [modelChoices, setModelChoices] = useState<string[]>([]);
  const [modelFetchState, setModelFetchState] = useState<"idle" | "loading" | "error" | "empty">("idle");
  const [customModelMode, setCustomModelMode] = useState(false);
  const modelFetchRequest = useRef(0);
  const modelFetchAlive = useRef(true);
  const saved = profile.speechCredentialState === "present";
  const editorState = useCredentialEditorState(profile.id, undefined, props.visible !== false, speechEpoch);
  const savedValues = editorState.state;
  const isOpenRouter = profile.provider === "openRouter";
  const savedEndpoint = savedValues?.endpoint ?? "";
  const savedModel = savedValues?.model ?? "";
  const endpoint = isOpenRouter ? OPENROUTER_SPEECH_ENDPOINT : changedFields.endpoint ? draft.endpoint : savedEndpoint;
  const model = changedFields.model ? draft.model : savedModel || (isOpenRouter ? OPENROUTER_SPEECH_MODEL : "");
  const wrongMode = isOpenRouter && model.trim() === DEFAULT_SPEECH_RECOGNITION_MODELS.openRouterRealtimeAsr;
  const changedEndpoint = !isOpenRouter && changedFields.endpoint && endpoint.trim() !== savedEndpoint;
  const changedModel = changedFields.model && model.trim() !== (savedModel || (isOpenRouter ? OPENROUTER_SPEECH_MODEL : ""));
  const speechDraft = {
    apiKey: draft.apiKey,
    endpoint: changedEndpoint || !saved ? endpoint : "",
    model: changedModel || changedEndpoint || !saved ? model : "",
  };
  // A complete explicit replacement owns every speech field and may attempt a
  // save without old metadata. Partial drafts still require that saved read.
  const completeSpeechDraft = buildCustomSpeechCredentials({ ...profile, speechCredentialState: "missing" }, draft);
  const credentials = saved && (editorState.loading || editorState.error) ? completeSpeechDraft : buildCustomSpeechCredentials(profile, speechDraft);
  const speechChanged = !!changedEndpoint || !!changedModel || !!draft.apiKey.trim();
  const retrySavedSpeech = (profile.speechCredentialState ?? profile.credentialState) === "unavailable" && !changedFields.endpoint && !changedFields.model && !draft.apiKey;
  const endpointValid = (value: string) => customSpeechEndpointIsValidForProvider(profile.provider, value);
  const invalidSpeechDraft = ((changedFields.endpoint || !saved) && !endpointValid(endpoint)) || ((changedFields.model || !saved) && !openAICompatibleModelIsValid(model));
  const speechCheckDraft: ProviderCredentialsInput | null | undefined = wrongMode ? null : retrySavedSpeech || (saved && !speechChanged)
    ? undefined : invalidSpeechDraft ? null : credentials ?? completeSpeechDraft;
  const endpointRef = useRef<ConfigInputElement>(null);
  const modelRef = useRef<ConfigInputElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const speechId = `${inputId}-speech`;
  const noteId = `${inputId}-storage-note`;
  const helpId = `${speechId}-requirements`;
  const openAI = profile.provider === "customOpenAIASR";
  const openAIHttp = profile.provider === "customOpenAIHttpASR";
  const httpAsr = openAIHttp || isOpenRouter;
  const keyRequired = customSpeechRequiresApiKey(profile.provider, endpoint);
  const matchedHttpPreset = openAIHttp
    ? CUSTOM_HTTP_ASR_PRESETS.find((item) => {
        const current = endpoint.trim().replace(/\/+$/, "");
        return (
          current === item.endpoint ||
          current === `${item.endpoint}/audio/transcriptions`
        );
      })
    : undefined;
  const requirements = isOpenRouter
    ? [I18N.settings.speechOpenRouterHelp, I18N.settings.customSpeechLanguages].join("\n")
    : [
        I18N.settings.customSpeechSetupSteps,
        openAIHttp
          ? I18N.settings.customSpeechRequirementsOpenAIHttp
          : openAI
            ? I18N.settings.customSpeechRequirementsOpenAI
            : I18N.settings.customSpeechRequirementsDashScope,
        I18N.settings.customSpeechLanguages,
      ].join("\n");
  const resetModelChoices = () => {
    modelFetchRequest.current += 1;
    setModelChoices([]);
    setModelFetchState("idle");
  };
  const fetchModels = () => {
    if (disabled || !httpAsr || !endpoint.trim() || modelFetchState === "loading") return;
    const requestId = ++modelFetchRequest.current;
    setModelFetchState("loading");
    setModelChoices([]);
    void listSpeechModels(profile.id, endpoint.trim(), draft.apiKey).then(
      (models) => {
        if (!modelFetchAlive.current || requestId !== modelFetchRequest.current) return;
        setModelChoices(models);
        setModelFetchState(models.length ? "idle" : "empty");
      },
      () => {
        if (!modelFetchAlive.current || requestId !== modelFetchRequest.current) return;
        setModelChoices([]);
        setModelFetchState("error");
      },
    );
  };
  useEffect(() => {
    modelFetchAlive.current = true;
    return () => { modelFetchAlive.current = false; };
  }, []);
  const discard = () => {
    setDraft(emptyCredentialDraft());
    setChangedFields({});
    setCustomPresetSelected(false);
    setSpeechEpoch(current => current + 1);
    setInvalid(null);
    setCustomModelMode(false);
    resetModelChoices();
  };
  useEffect(() => {
    const ref = invalid === "endpoint" ? endpointRef : invalid === "model" ? modelRef : null;
    ref?.current?.focus({ preventScroll: true });
    ref?.current?.closest("label")?.scrollIntoView({ block: "center" });
  }, [invalid]);
  useEffect(() => {
    if (feedback?.tone === "error") {
      feedbackRef.current?.scrollIntoView({ block: "center" });
      feedbackRef.current?.focus({ preventScroll: true });
    }
  }, [feedback]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!credentials || disabled || wrongMode) return;
    if ((changedFields.endpoint || !saved) && !endpointValid(endpoint)) { setInvalid("endpoint"); return; }
    if ((changedFields.model || !saved) && !openAICompatibleModelIsValid(model)) { setInvalid("model"); return; }
    setInvalid(null);
    void onSave(credentials).then(result => { if (result) discard(); });
  };
  return <div className="credential-panel" aria-busy={busy}>
    <div className="service-credential-toolbar">
      <CredentialStorageHelp id={noteId} profile={profile} />
      {saved && <span className="credential-panel__saved-actions">
        <button type="button" className="settings-button settings-button--quiet settings-button--compact" disabled={disabled || confirmingDelete} onClick={onRequestDelete}><Icon name="trash" />{I18N.settings.deleteCredentials}</button>
      </span>}

      {typeof connectionCheck === "function" ? connectionCheck(speechCheckDraft) : connectionCheck}</div>
    {profile.credentialState === "unavailable" && !feedback && <p role="status" className="credential-unavailable">{credentialUnavailableHelp()}</p>}
    <section className="service-stage" aria-labelledby={`${speechId}-title`}>
      <header className="service-stage__heading"><div className="service-stage__name-help"><h3 id={`${speechId}-title`}>{I18N.settings.speechRecognition}</h3><SettingsHelp id={helpId} text={requirements} label={I18N.settings.helpLabel} /></div>
      </header>
      <div className="settings-field service-stage__selector"><span>{I18N.settings.serviceProvider}</span><span className="service-stage__provider"><ProviderIcon provider={profile.provider} size={32} />{isOpenRouter ? providerDisplayName(profile.provider) : openAIHttp ? "OpenAI-Compatible HTTP ASR" : openAI ? "OpenAI Realtime ASR" : "DashScope ASR"}</span></div>
      {props.onSaveRecognitionName && <AutoSaveNameField key={profile.id} id={`${speechId}-name`} draftKey="recognition"
        className="recognition-name-field" label={I18N.settings.speechRecognitionName}
        value={profile.speechRecognitionName ?? ""} placeholder={providerDisplayName(profile.provider)}
        disabled={disabled} allowEmpty onSave={props.onSaveRecognitionName} />}
      {<form className="credential-form" onSubmit={submit}>
        {editorState.error && <InlineFeedback tone="error">{editorState.error}<button type="button" className="settings-link" disabled={disabled} onClick={() => setSpeechEpoch(current => current + 1)}>{I18N.settings.retryLoadingSettings}</button></InlineFeedback>}
        <div className="credential-form__fields">
          {openAIHttp && <div className="settings-field service-stage__selector translation-preset-field">
            <span className="service-stage__name-help">{I18N.provider.compatiblePresetLabel}</span>
            <SettingsSelect
              label={I18N.provider.compatiblePresetLabel}
              disabled={disabled || editorState.loading}
              value={customPresetSelected ? "custom" : matchedHttpPreset?.id ?? "custom"}
              options={[
                { value: "custom", label: I18N.provider.compatiblePresetCustom, icon: <ProviderIcon provider="customOpenAIHttpASR" size={32} /> },
                ...CUSTOM_HTTP_ASR_PRESETS.map((item) => ({
                  value: item.id,
                  label: item.label,
                  icon: item.id === "openrouter" || item.id === "siliconflow" || item.id === "openai"
                    ? <TextTranslationPresetIcon presetId={item.id} />
                    : <ProviderIcon provider="customOpenAIHttpASR" size={32} />,
                })),
              ]}
              onChange={(presetId) => {
                if (presetId === "custom") {
                  setCustomPresetSelected(true);
                  return;
                }
                const chosen = CUSTOM_HTTP_ASR_PRESETS.find((item) => item.id === presetId);
                if (!chosen) return;
                setCustomPresetSelected(false);
                setChangedFields({ endpoint: true, model: true });
                setDraft((current) => ({ ...current, endpoint: chosen.endpoint, model: chosen.model, apiKey: "" }));
                setInvalid(null);
                setCustomModelMode(false);
                resetModelChoices();
              }}
            />
          </div>}
          {!isOpenRouter && <label className="settings-field" htmlFor={`${speechId}-endpoint`}>
            <span className="service-stage__field-label">{openAIHttp ? I18N.settings.openAICompatibleEndpoint : I18N.settings.customSpeechEndpoint}<SettingsHelp text={openAIHttp ? I18N.settings.customSpeechEndpointHttpHelp : I18N.settings.customSpeechEndpointHelp} label={I18N.settings.helpLabel} /></span>
            <ConfigInput copyable expandable ref={endpointRef} id={`${speechId}-endpoint`} type="text" autoComplete="off" spellCheck={false} disabled={disabled} required value={endpoint} placeholder={openAIHttp ? "https://api.openai.com/v1" : openAI ? "wss://api.openai.com/v1/realtime" : "wss://dashscope.aliyuncs.com/api-ws/v1/inference"} aria-describedby={invalid === "endpoint" ? `${speechId}-endpoint-error ${helpId}` : helpId} aria-invalid={invalid === "endpoint" || undefined} onValueChange={endpoint => { setChangedFields(current => ({ ...current, endpoint: true })); setDraft(current => ({ ...current, endpoint })); if (invalid === "endpoint" && endpointValid(endpoint)) setInvalid(null); resetModelChoices(); }} />
            {invalid === "endpoint" && <span id={`${speechId}-endpoint-error`} role="alert" className="credential-unavailable">{openAIHttp ? I18N.settings.customSpeechEndpointHttpInvalid : I18N.settings.customSpeechEndpointInvalid}</span>}
          </label>}
          {!httpAsr && <label className="settings-field" htmlFor={`${speechId}-model`}>
            <span className="service-stage__field-label">{I18N.settings.customSpeechModel}<SettingsHelp text={I18N.settings.customSpeechModelHelp} label={I18N.settings.helpLabel} /></span>
            <ConfigInput copyable expandable ref={modelRef} id={`${speechId}-model`} type="text" autoComplete="off" spellCheck={false} disabled={disabled} required value={model} placeholder={isOpenRouter ? OPENROUTER_SPEECH_MODEL : openAIHttp ? (matchedHttpPreset?.id === "openrouter" && !customPresetSelected ? OPENROUTER_SPEECH_MODEL : "whisper-large-v3-turbo") : openAI ? "gpt-4o-mini-transcribe" : "qwen-audio-3.0-asr-flash-streaming"} aria-describedby={invalid === "model" ? `${speechId}-model-error ${helpId}` : helpId} aria-invalid={invalid === "model" || undefined} onValueChange={model => { setChangedFields(current => ({ ...current, model: true })); setDraft(current => ({ ...current, model })); if (invalid === "model" && openAICompatibleModelIsValid(model)) setInvalid(null); }} />
            {invalid === "model" && <span id={`${speechId}-model-error`} role="alert" className="credential-unavailable">{I18N.settings.customSpeechModelInvalid}</span>}
          </label>}
          {httpAsr && <div className="settings-field model-catalog-field">
            <span className="service-stage__field-label">{I18N.settings.customSpeechModel}<SettingsHelp text={I18N.settings.customSpeechModelHelp} label={I18N.settings.helpLabel} /></span>
            <div className="model-catalog-picker">
              <SettingsSelect
                label={I18N.settings.customSpeechModel}
                disabled={disabled || editorState.loading}
                value={customModelMode ? CUSTOM_MODEL_OPTION : model}
                options={[
                  ...Array.from(new Set([...(model ? [model] : []), ...modelChoices])).map((id) => ({ value: id, label: id })),
                  { value: CUSTOM_MODEL_OPTION, label: I18N.settings.speechCustomModel },
                ]}
                valueLabel={I18N.settings.speechModelsChoose}
                searchLabel={I18N.settings.speechSearchModels}
                emptyMessage={I18N.settings.speechModelsEmpty}
                loadingMessage={modelFetchState === "loading" ? I18N.settings.speechFetchingModels : undefined}
                onOpen={() => { if (modelFetchState !== "loading" && (modelChoices.length === 0 || modelFetchState === "error")) void fetchModels(); }}
                onChange={(value) => {
                  if (value === CUSTOM_MODEL_OPTION) { setCustomModelMode(true); return; }
                  setCustomModelMode(false);
                  setChangedFields((current) => ({ ...current, model: true }));
                  setDraft((current) => ({ ...current, model: value }));
                  if (invalid === "model" && openAICompatibleModelIsValid(value)) setInvalid(null);
                }}
              />
              <button type="button" className="settings-button settings-button--quiet settings-button--compact" aria-label={I18N.settings.speechFetchModels} title={I18N.settings.speechFetchModels} disabled={disabled || editorState.loading || !endpoint.trim() || modelFetchState === "loading"} onClick={fetchModels}><Icon name="download" /></button>
            </div>
            {customModelMode && <div className="model-catalog-custom">
              <ConfigInput copyable expandable ref={modelRef} id={`${speechId}-model`} type="text" autoComplete="off" spellCheck={false} disabled={disabled} required value={model} placeholder={isOpenRouter ? OPENROUTER_SPEECH_MODEL : openAIHttp ? (matchedHttpPreset?.id === "openrouter" && !customPresetSelected ? OPENROUTER_SPEECH_MODEL : "whisper-large-v3-turbo") : openAI ? "gpt-4o-mini-transcribe" : "qwen-audio-3.0-asr-flash-streaming"} aria-describedby={invalid === "model" ? `${speechId}-model-error ${helpId}` : helpId} aria-invalid={invalid === "model" || undefined} onValueChange={model => { setChangedFields(current => ({ ...current, model: true })); setDraft(current => ({ ...current, model })); if (invalid === "model" && openAICompatibleModelIsValid(model)) setInvalid(null); }} />
            </div>}
            {invalid === "model" && <span id={`${speechId}-model-error`} role="alert" className="credential-unavailable">{I18N.settings.customSpeechModelInvalid}</span>}
            {wrongMode && <span role="alert" className="credential-unavailable">{I18N.provider.openRouterScribeWrongMode}</span>}
            {modelFetchState === "empty" && <span className="credential-unavailable" role="status">{I18N.settings.speechModelsEmpty}</span>}
            {modelFetchState === "error" && <span className="credential-unavailable" role="alert">{I18N.settings.speechModelsUnavailable}</span>}
          </div>}
          <div className="settings-field">
            <span className="service-stage__field-label"><label htmlFor={`${speechId}-key`}>{I18N.settings.apiKey}</label><SettingsHelp id={`${speechId}-address-key`} text={I18N.settings.customSpeechAddressKey} label={I18N.settings.helpLabel} /></span>
            <div className="service-setup-control">
              <SavedCredentialInput key={`${profile.id}:${speechEpoch}`} id={`${speechId}-key`} profileId={profile.id} field="apiKey" label={I18N.settings.apiKey} hasSavedValue={(savedValues?.savedFields.includes("apiKey") ?? false) && !changedEndpoint} active={props.visible !== false && !busy && !confirmingDelete} autoComplete="new-password" spellCheck={false} disabled={disabled} required={keyRequired && (!saved || !!changedEndpoint)} value={draft.apiKey} placeholder={saved && !changedEndpoint && (savedValues?.savedFields.includes("apiKey") ?? false) ? I18N.settings.savedTranslationKeyPlaceholder : keyRequired ? I18N.settings.apiKeyPlaceholder : I18N.settings.optionalTranslationKeyPlaceholder} aria-describedby={`${speechId}-address-key ${noteId}`} onValueChange={value => setDraft(current => ({ ...current, apiKey: value }))} />
              {isOpenRouter && OPENROUTER_SETUP && <TextTranslationSetupLink preset={OPENROUTER_SETUP} page="apiKey" disabled={disabled || busy} />}
            </div>
          </div>
        </div>
        {(!saved || speechChanged) && <span className="credential-form__actions">
          {saved && <button type="button" className="settings-button settings-button--quiet settings-button--compact" disabled={disabled} onClick={discard}>{I18N.settings.cancel}</button>}
          <button type="submit" className="settings-button settings-button--primary settings-button--compact" disabled={disabled || !credentials || wrongMode}><Icon name="key" />{I18N.settings.saveSpeechConfiguration}</button>
        </span>}
      </form>}
    </section>
    <TextTranslationEditor key={translationEpoch} {...props} inputId={`${inputId}-text`} storageNoteId={noteId} feedback={null} connectionCheck={undefined} />
    {feedback && <div ref={feedbackRef} tabIndex={-1}><InlineFeedback tone={feedback.tone}>{feedback.message}</InlineFeedback></div>}
    {confirmingDelete && <SettingsConfirmation message={I18N.settings.deleteCredentialsConfirm} disabled={disabled} onCancel={onCancelDelete} onConfirm={() => { discard(); setTranslationEpoch(current => current + 1); void onConfirmDelete(); }} />}
  </div>;
}
