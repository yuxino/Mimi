import { useState } from "react";
import { Icon } from "../../../../components/Icon";
import { ProviderIcon } from "../../../../components/providers/ProviderIcon";
import { I18N, providerDisplayName } from "../../../../lib/i18n";
import {
  isCustomSpeechProvider,
  serviceProviderGroups,
  type ServiceProviderGroupId,
} from "../../../../lib/providers/providerCapabilities";
import { diagnosticPlatform } from "../../../../lib/providers/connectionDiagnostics";
import type { ServiceProvider } from "../../../../lib/types";
import { SettingsConfirmation } from "../../controls/SettingsConfirmation";
import { SettingsHelp } from "../../feedback/SettingsHelp";
import { InlineFeedback } from "../../controls/SettingsPrimitives";
import type { useAppleSpeechSupport } from "../providers/apple/useAppleSpeechSupport";
import {
  openRouterModeLabel,
  OPENROUTER_MODE_PROVIDERS,
  providerDescription,
} from "./serviceProfilePresentation";

function groupHeading(id: ServiceProviderGroupId): { label: string; help?: string } {
  switch (id) {
    case "cloud":
      return { label: I18N.provider.providerGroupCloud };
    case "local":
      return { label: I18N.provider.providerGroupLocal };
    case "moreCloud":
      return {
        label: I18N.provider.providerGroupMoreCloud,
        help: I18N.provider.providerGroupMoreCloudHelp,
      };
    case "custom":
      return { label: I18N.provider.providerGroupCustom };
  }
}

function openRouterModes() {
  return OPENROUTER_MODE_PROVIDERS.map(provider => ({
    provider,
    title: openRouterModeLabel(provider),
  }));
}

/** A chosen provider stays local until the explicit Add confirmation. */
export function ProviderPicker(
  {
    initialSetup,
    apple,
    disabled,
    cancelDisabled,
    requiresStop,
    feedback,
    onChoose,
    onCancel,
  }: {
    initialSetup: boolean;
    apple: ReturnType<typeof useAppleSpeechSupport>;
    disabled: boolean;
    cancelDisabled: boolean;
    requiresStop: boolean;
    feedback: { tone: "success" | "error" | "info"; message: string } | null;
    onChoose: (provider: ServiceProvider) => void;
    onCancel: () => void;
  }
) {
  const [selectedProvider, setSelectedProvider] = useState<ServiceProvider | null>(null);
  const openRouter = selectedProvider === "openRouter" || selectedProvider === "openRouterRealtime" || selectedProvider === "openRouterRealtimeAsr";
  const groups = serviceProviderGroups({
    includeAppleSpeech: Boolean(apple.support?.available),
  });
  return (
    <div className="provider-picker settings-panel" data-initial-setup={initialSetup}>
      <div className="provider-picker__heading">
        <span>
          <h2 tabIndex={-1} data-service-page-heading>
            {initialSetup ? I18N.settings.firstProfileTitle : I18N.settings.chooseProvider}
          </h2>
        </span>
        {!initialSetup && (
          <button type="button" className="settings-link" disabled={cancelDisabled} onClick={onCancel}>
            {I18N.settings.cancel}
          </button>
        )}
      </div>
      {initialSetup && <div className="provider-picker__intro">
        <p>{I18N.settings.quickStartServiceBody}</p>
        {diagnosticPlatform() === "macos" && !apple.loading && apple.support?.available
          && <p>{I18N.settings.quickStartAppleBody}</p>}
        <p>{I18N.settings.quickStartLocalBody}</p>
        <div>
          <button type="button" className="settings-button settings-button--quiet settings-button--compact"
            data-local-recognition-start disabled={disabled} onClick={() => setSelectedProvider("customOpenAIHttpASR")}>
            {providerDisplayName("customOpenAIHttpASR")}
          </button>
        </div>
      </div>}
      {!selectedProvider && requiresStop
        && <InlineFeedback tone="info">{I18N.settings.profileCreateRequiresStop}</InlineFeedback>}
      {!selectedProvider && feedback
        && <InlineFeedback tone={feedback.tone}>{feedback.message}</InlineFeedback>}
      {apple.failed
        && <InlineFeedback tone="error">{I18N.settings.appleSpeechLoadFailed} <button
          type="button"
          className="settings-link"
          disabled={disabled || apple.loading}
          onClick={() => void apple.refresh()}
        >{I18N.settings.retryLoadingSettings}</button></InlineFeedback>}
      <div className="provider-picker__groups">
        {groups.map((group) => {
          const { label, help } = groupHeading(group.id);
          const headingId = `provider-group-${group.id}`;
          return (
            <section className="provider-picker__group" key={group.id} data-provider-group={group.id} aria-labelledby={headingId}>
              <div className="provider-picker__group-heading">
                <h3 id={headingId}>{label}</h3>
                {help && <SettingsHelp text={help} label={`${label}: ${I18N.settings.helpLabel}`} />}
              </div>
              <div className="provider-picker__options">
                {group.providers.map((provider) => (
                  <div className="provider-picker__option-row" key={provider}>
                    <button
                      type="button"
                      className="provider-option"
                      data-provider={provider}
                      disabled={disabled}
                      onClick={() => setSelectedProvider(provider)}
                    >
                      <ProviderIcon provider={provider} size={24} />
                      <span><strong>{providerDisplayName(provider)}</strong></span>
                      <Icon name="chevron-right" />
                    </button>
                    <SettingsHelp
                      text={provider === "openRouter"
                        ? openRouterModes().map(mode => `${mode.title} · ${providerDescription(mode.provider)}`).join("\n")
                        : initialSetup && provider === "customOpenAIHttpASR" ? I18N.settings.customSpeechRequirementsOpenAIHttp
                        : isCustomSpeechProvider(provider) ? I18N.settings.customSpeechDescription : providerDescription(provider)}
                      label={`${providerDisplayName(provider)}: ${I18N.settings.helpLabel}`}
                    />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {selectedProvider
        && <SettingsConfirmation
          message={I18N.settings.confirmAddProfile}
          disabled={disabled}
          variant="default"
          confirmLabel={I18N.settings.confirmAddProfile}
          confirmIcon="plus"
          onCancel={() => { if(!cancelDisabled) setSelectedProvider(null); }}
          onConfirm={() => onChoose(selectedProvider)}
        >
          <div className="provider-picker__preview">
            <ProviderIcon provider={selectedProvider} />
            <div className="provider-picker__name-help">
              <h3>{providerDisplayName(openRouter ? "openRouter" : selectedProvider)}</h3>
              {!openRouter && <SettingsHelp text={providerDescription(selectedProvider)} label={I18N.settings.helpLabel} />}
            </div>
          </div>
          {openRouter && (
            <div className="provider-picker__modes" role="radiogroup" aria-label={I18N.provider.speechTranslationModeLabel}>
              {openRouterModes().map(({ provider, title }) => (
                <label key={provider} className="provider-picker__mode">
                  <input type="radio" name="openrouter-mode" value={provider}
                    checked={selectedProvider === provider} disabled={disabled}
                    tabIndex={selectedProvider === provider ? 0 : -1}
                    onChange={() => setSelectedProvider(provider)} />
                  <span>
                    <strong>{title}</strong>
                    <span>{providerDescription(provider)}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {requiresStop
            && <InlineFeedback tone="info">{I18N.settings.profileCreateRequiresStop}</InlineFeedback>}
          {feedback && <InlineFeedback tone={feedback.tone}>{feedback.message}</InlineFeedback>}
        </SettingsConfirmation>}
    </div>
  );
}
