// @vitest-environment happy-dom
import { OPENAI_COMPATIBLE_PRESETS } from "../../../../lib/generated/providerCopy";
import { PROVIDER_COPY as EN_PROVIDER_COPY } from "../../../../lib/generated/providerCopy/en";
import { SettingsToastRegion } from "../../feedback/SettingsToast";
import { act } from "react";
import { diagnosticCopy, profileErrorMessage } from "../../../../lib/providers/connectionDiagnostics";
import { I18N, providerDisplayName } from "../../../../lib/i18n";
import { openTextTranslationSetupPage, profileCredentialEditorState, profileRevealCredential, testProfileConnection } from "../../../../lib/ipc";
import { ServiceProfiles } from "../ServiceProfiles";
import type { ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
import { expect, it, vi } from "vitest";
import { createServiceProfilesHarness, profile, settings } from "./serviceProfilesTestHarness";

const actions = vi.hoisted(() => ({
  createProfile: vi.fn(), duplicateProfile: vi.fn(), updateProfile: vi.fn(), selectProfile: vi.fn(),
  saveSettings: vi.fn(), deleteProfile: vi.fn(), saveProfileCredentials: vi.fn(), deleteProfileAPIKey: vi.fn(),
}));
const boot = vi.hoisted(() => ({ initializationStatus: "ready" as "ready" | "loading" | "error", initializationError: null as "timeout" | "unavailable" | null, init: vi.fn(), nativeSettings: null as SettingsSnapshot | null }));
vi.mock("../../../../lib/store", () => ({ useStore: (select: (state: typeof actions & typeof boot & { settings: { windowsAudioSource?: string }; session: { isActive: boolean; isPaused: boolean } }) => unknown) => select({ ...actions, ...boot, settings: boot.nativeSettings ?? { windowsAudioSource: "" }, session: { isActive: false, isPaused: false } }) }));
vi.mock("../../../../lib/ipc", () => ({ isTauri: false, openAlibabaSetupPage: vi.fn(), openTextTranslationSetupPage: vi.fn(), openServiceSetupPage: vi.fn(), getAppleSpeechSupport: vi.fn(), prepareAppleSpeechLanguage: vi.fn(), testProfileConnection: vi.fn(), profileRevealCredential: vi.fn(), profileCredentialEditorState: vi.fn(), setOverlayPointerCursor: vi.fn() }));

const harness = createServiceProfilesHarness(actions, boot);
const { render, renderList, click, change, submit, chooseStageProxy, chooseTranslationPreset, renderPresetEditor } = harness;


it("shows each text preset's brand in the menu and selected value without saving", async () => {
  await renderPresetEditor();
  const picker = () => harness.host.querySelector<HTMLButtonElement>(`.translation-preset-field [aria-label="${EN_PROVIDER_COPY.compatiblePresetLabel}"]`)!;
  expect(picker().querySelector("[data-preset]")?.getAttribute("data-preset")).toBe("openai");
  await act(async () => picker().click());
  const options = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
  expect(options).toHaveLength(OPENAI_COMPATIBLE_PRESETS.length + 1);
  expect(options[0].querySelector(".provider-icon__generic")).not.toBeNull();
  for (const preset of OPENAI_COMPATIBLE_PRESETS) {
    const option = options.find(node => node.textContent === preset.label)!;
    expect(option.querySelector("[data-preset]")?.getAttribute("data-preset")).toBe(preset.id);
    expect(option.querySelector("img")?.getAttribute("alt")).toBe("");
  }
  expect(options.find(node => node.textContent === "Baidu Qianfan")!.querySelector('[data-provider="baiduTranslate"]')).toBeNull();
  await act(async () => options.find(node => node.textContent === "Kimi")!.click());
  expect(picker().querySelector("[data-preset]")?.getAttribute("data-preset")).toBe("kimi");
  await chooseTranslationPreset("custom");
  expect(picker().querySelector("[data-preset]")).toBeNull();
  expect(picker().querySelector(".provider-icon__generic")).not.toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(openTextTranslationSetupPage).not.toHaveBeenCalled();
});

it("offers a single key action when the provider has one setup destination", async () => {
  await renderPresetEditor();
  await chooseTranslationPreset("xindu");
  const links = harness.host.querySelectorAll<HTMLButtonElement>(".service-stage--translation .translation-setup-link");
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute("aria-label")).toBe(`${EN_PROVIDER_COPY.compatibleSetupGetKey}: Xindu`);
  expect(openTextTranslationSetupPage).not.toHaveBeenCalled();
  await act(async () => links[0].click());
  expect(openTextTranslationSetupPage).toHaveBeenCalledExactlyOnceWith("xindu", "apiKey");
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it("keeps preset selection local and preserves unsaved model/key when opening its setup pages", async () => {
  await renderPresetEditor();
  await chooseTranslationPreset("kimi");
  expect(openTextTranslationSetupPage).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  await change('.service-stage--translation input[id$="-model"]', "synthetic-edited-model");
  await change('.service-stage--translation input[id$="-token"]', "synthetic-edited-key");
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stage--translation .translation-setup-link[aria-label^="' + EN_PROVIDER_COPY.compatibleSetupGetKey + '"]')!.click());
  expect(openTextTranslationSetupPage).toHaveBeenLastCalledWith("kimi", "apiKey");
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stage--translation .translation-setup-link[aria-label^="' + EN_PROVIDER_COPY.compatibleSetupGuide + '"]')!.click());
  expect(openTextTranslationSetupPage).toHaveBeenLastCalledWith("kimi", "guide");
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-model"]')!.value).toBe("synthetic-edited-model");
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-token"]')!.value).toBe("synthetic-edited-key");
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it("shows keyless/local guidance and removes provider links for explicit Custom", async () => {
  await renderPresetEditor();
  await chooseTranslationPreset("indexTranslate");
  expect(harness.host.querySelector(".translation-setup-keyless")?.textContent).toBe(EN_PROVIDER_COPY.compatibleSetupNoKey);
  expect([...harness.host.querySelectorAll(".translation-setup-link")].map(node => node.textContent)).toEqual([EN_PROVIDER_COPY.compatibleSetupGuide]);
  await chooseTranslationPreset("ollama");
  expect(harness.host.querySelector(".translation-setup-link")?.textContent).toBe(EN_PROVIDER_COPY.compatibleSetupLocalGuide);
  await chooseTranslationPreset("custom");
  expect(harness.host.querySelector(".translation-setup-link")).toBeNull();
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-endpoint"]')!.value).toBe("http://127.0.0.1:11434/v1");
});

it("prefills a compatible service without saving or probing and only submits its newly entered key", async () => {
  await renderPresetEditor();
  await change('.service-stage--translation input[id$="-token"]', "synthetic-old-token");
  await chooseTranslationPreset("deepseek");
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-endpoint"]')!.value).toBe("https://api.deepseek.com");
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-model"]')!.value).toBe("deepseek-flash");
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-token"]')!.value).toBe("");
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
  await change('.service-stage--translation input[id$="-token"]', "synthetic-new-token");
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stages button[type="submit"]')!.click());
  expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(profile.id, { kind: "alibabaTranslation", apiKey: "", textTranslation: "openAICompatible", endpoint: "https://api.deepseek.com", model: "deepseek-flash", token: "synthetic-new-token" });
});

it.each(OPENAI_COMPATIBLE_PRESETS.filter(preset => preset.setupKind === "cloud"))(
  "keeps the previous destination's draft key out of $label and submits the selected model",
  async preset => {
    await renderPresetEditor("https://previous.example/v1");
    const field = (name: string) => `.service-stage--translation input[id$="-${name}"]`;
    await change(field("token"), "synthetic-previous-key");
    await chooseTranslationPreset(preset.id);
    expect(harness.host.querySelector<HTMLInputElement>(field("token"))!.value).toBe("");
    expect(harness.host.querySelector<HTMLInputElement>(field("model"))!.value).toBe(preset.model);
    expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
    expect(testProfileConnection).not.toHaveBeenCalled();
    expect(profileRevealCredential).not.toHaveBeenCalled();
    if (!preset.model) await change(field("model"), "synthetic-model");
    await change(field("token"), "synthetic-new-key");
    await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stages button[type="submit"]')!.click());
    expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(profile.id, {
      kind: "alibabaTranslation", apiKey: "", textTranslation: "openAICompatible",
      endpoint: preset.endpoint, model: preset.model || "synthetic-model", token: "synthetic-new-key",
    });
  },
);

it("does not resurrect a saved key after switching presets and returning to its old address", async () => {
  await renderPresetEditor();
  await chooseTranslationPreset("deepseek");
  await chooseTranslationPreset("openai");
  const key = harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-token"]')!;
  expect(key.value).toBe("");
  expect(key.disabled).toBe(false);
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stages button[type="submit"]')!.click());
  expect(actions.saveProfileCredentials.mock.calls[0]?.[1]).toMatchObject({ endpoint: "", token: "", clearToken: true });
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it("keeps a typed key for an equivalent destination and leaves fields editable in Custom", async () => {
  await renderPresetEditor("https://api.openai.com/v1/chat/completions/");
  await chooseTranslationPreset("custom");
  await chooseTranslationPreset("openai");
  expect(harness.host.querySelector('.service-stage--translation .saved-credential-input__toggle')).not.toBeNull();
  await chooseTranslationPreset("custom");
  await change('.service-stage--translation input[id$="-token"]', "synthetic-same-token");
  await chooseTranslationPreset("openai");
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-token"]')!.value).toBe("synthetic-same-token");
  await chooseTranslationPreset("custom");
  expect(harness.host.querySelector('.translation-preset-field [role="combobox"]')!.textContent).toBe(EN_PROVIDER_COPY.compatiblePresetCustom);
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-endpoint"]')!.value).toBe("https://api.openai.com/v1/chat/completions/");
});

it("keeps the saved local model when returning from Custom to the same Ollama server", async () => {
  await renderPresetEditor("http://127.0.0.1:11434/v1");
  await chooseTranslationPreset("custom");
  await chooseTranslationPreset("ollama");
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-model"]')!.value).toBe("saved-model");
  expect(harness.host.querySelector('.service-stages button[type="submit"]')).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it("keeps an edited model instead of restoring an example when the destination is unchanged", async () => {
  await renderPresetEditor("https://api.openai.com/v1/chat/completions/");
  await chooseTranslationPreset("custom");
  await change('.service-stage--translation input[id$="-model"]', "synthetic-edited-model");
  await chooseTranslationPreset("openai");
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-model"]')!.value).toBe("synthetic-edited-model");
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stages button[type="submit"]')!.click());
  expect(actions.saveProfileCredentials.mock.calls[0]?.[1]).toMatchObject({ endpoint: "", model: "synthetic-edited-model" });
});

it("still fills the example at the same destination when the model field is empty", async () => {
  await renderPresetEditor();
  await chooseTranslationPreset("custom");
  await change('.service-stage--translation input[id$="-model"]', "");
  await chooseTranslationPreset("openai");
  const preset = OPENAI_COMPATIBLE_PRESETS.find(item => item.id === "openai")!;
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-model"]')!.value).toBe(preset.model);
});

it("requires a local model ID after choosing Ollama and can save it without a key", async () => {
  await renderPresetEditor();
  await chooseTranslationPreset("ollama");
  const save = () => harness.host.querySelector<HTMLButtonElement>('.service-stages button[type="submit"]')!;
  await act(async () => save().click());
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-model"]')!.validity.valueMissing).toBe(true);
  await change('.service-stage--translation input[id$="-model"]', "synthetic-local-model");
  await act(async () => save().click());
  expect(actions.saveProfileCredentials.mock.calls[0]?.[1]).toMatchObject({ endpoint: "http://127.0.0.1:11434/v1", model: "synthetic-local-model", token: "", clearToken: true });
});

it("saves only the chosen stage with its profile and restores saved choices when switching editors", async () => {
  const other = { ...profile, id: "other", name: "Other", speechNetworkProxy: { mode: "direct" as const, url: null } };
  const snapshot = { ...settings, profiles: [profile, other] };
  actions.updateProfile.mockResolvedValue(snapshot);
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const selectors = harness.host.querySelectorAll('.service-proxies [role="combobox"]');
  expect(selectors.length).toBe(2);
  expect(selectors[0]!.getAttribute("aria-label")).toBe(I18N.settings.speechRecognition);
  expect(selectors[1]!.getAttribute("aria-label")).toBe(I18N.settings.textTranslationLabel);
  await change(".service-detail__name input", "Unsaved name");
  await chooseStageProxy(1, I18N.settings.networkProxyDirect);
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, undefined, { textNetworkProxy: { mode: "direct", url: null } });
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Unsaved name");
  await chooseStageProxy(0, I18N.settings.networkProxyCustom);
  await click(I18N.settings.backToServices);
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1]!.click());
  expect(harness.host.querySelector('.service-proxies [role="combobox"]')?.textContent).toContain(I18N.settings.networkProxyDirect);
  expect(harness.host.querySelector('.service-proxies input')).toBeNull();
  await click(I18N.settings.backToServices);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector('.service-proxies [role="combobox"]')?.textContent).toContain(I18N.settings.networkProxySystem);
  expect(harness.host.querySelector('.service-proxies input')).toBeNull();
});

it("keeps recognition check results when only the text route changes, and rejects a stale text result", async () => {
  vi.mocked(testProfileConnection).mockResolvedValueOnce({ credential: "present", service: "available", reason: null });
  const snapshot = { ...settings, profiles: [{ ...profile, credentialState: "present" as const }] };
  await render(snapshot); await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.checkSpeechRecognition);
  let finish!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  vi.mocked(testProfileConnection).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await click(I18N.settings.checkTextTranslation);
  await render({ ...snapshot, profiles: [{ ...snapshot.profiles[0]!, textNetworkProxy: { mode: "direct", url: null } }] });
  await act(async () => { finish({ credential: "present", service: "available", reason: null }); });
  const results = harness.host.querySelectorAll('.connection-check .settings-feedback');
  expect(results.length).toBe(1);
  expect(results[0]!.textContent).toBe(diagnosticCopy().available);
  expect(testProfileConnection).toHaveBeenCalledTimes(2);
});

it("shows only one effective proxy for an integrated realtime service and locks profile proxies during a paused session", async () => {
  await render({ ...settings, profiles: [{ ...profile, provider: "openAIRealtime" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelectorAll('.service-proxies [role="combobox"]').length).toBe(1);
  expect(harness.host.querySelector('.service-proxies .settings-help-control__description')?.textContent).toContain(I18N.settings.networkProxyIntegratedScope);
  await act(async () => harness.root.render(<><ServiceProfiles settings={settings} sessionIsActive={false} sessionIsPaused /><SettingsToastRegion /></>));
  for (const selector of harness.host.querySelectorAll<HTMLButtonElement>('.service-proxies [role="combobox"]')) expect(selector.disabled).toBe(true);
  expect(actions.updateProfile).not.toHaveBeenCalled();
});


it("prefills Azure nonsecret fields without reading its key and preserves an edited field against late metadata", async () => {
  let finish!: (value: Awaited<ReturnType<typeof profileCredentialEditorState>>) => void;
  vi.mocked(profileCredentialEditorState).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const azure: ServiceProfile = { ...profile, provider: "azureOpenAIRealtime", credentialState: "present" };
  const snapshot = { ...settings, profiles: [azure] };
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('input[id$="-deployment"]', "edited-deployment");
  await act(async () => finish({ savedFields: ["apiKey"], endpoint: "https://synthetic.openai.azure.com", deployment: "stored-deployment", transcriptionDeployment: "stored-transcription" }));
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-endpoint"]')!.value).toBe("https://synthetic.openai.azure.com");
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-deployment"]')!.value).toBe("edited-deployment");
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-transcriptionDeployment"]')!.value).toBe("stored-transcription");
  expect(profileRevealCredential).not.toHaveBeenCalled();
  await change('input[id$="-apiKey"]', "synthetic-new-key");
  actions.saveProfileCredentials.mockResolvedValue(snapshot);
  actions.selectProfile.mockResolvedValue(snapshot);
  await submit();
  expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(profile.id, { kind: "azureOpenAI", endpoint: "https://synthetic.openai.azure.com", deployment: "edited-deployment", transcriptionDeployment: "stored-transcription", apiKey: "synthetic-new-key" });
});

it("repairs an Azure simultaneous deployment while leaving the saved API key native", async () => {
  vi.mocked(profileCredentialEditorState).mockResolvedValue({ savedFields: ["apiKey"], endpoint: "https://synthetic.openai.azure.com", deployment: "", transcriptionDeployment: "stored-transcription" });
  const azure: ServiceProfile = { ...profile, provider: "azureOpenAIRealtime", speechTranslationMode: "simultaneous", credentialState: "unavailable" };
  const snapshot = { ...settings, profiles: [azure] };
  const repaired = { ...snapshot, profiles: [{ ...azure, credentialState: "present" as const }] };
  actions.saveProfileCredentials.mockResolvedValue(repaired);
  actions.selectProfile.mockResolvedValue(repaired);
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('input[id$="-deployment"]', "new-translation");
  expect(harness.host.querySelector<HTMLButtonElement>('.credential-form button[type="submit"]')!.disabled).toBe(false);
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-apiKey"]')!.value).toBe("");
  await submit();
  expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(profile.id, {
    kind: "azureOpenAI", endpoint: "https://synthetic.openai.azure.com", deployment: "new-translation", transcriptionDeployment: "stored-transcription", apiKey: "",
  });
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it("expands long Azure configuration values and checks the edited deployment without saving or revealing its key", async () => {
  const endpoint = `https://${"synthetic-resource-".repeat(3)}one.openai.azure.com`;
  const deployment = `synthetic-${"translation-".repeat(12)}deployment`;
  const transcriptionDeployment = `synthetic-${"recognition-".repeat(12)}deployment`;
  vi.mocked(profileCredentialEditorState).mockResolvedValue({ savedFields: ["apiKey"], endpoint, deployment, transcriptionDeployment });
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  await render({ ...settings, profiles: [{ ...profile, provider: "azureOpenAIRealtime", credentialState: "present" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  for (const [field, value] of [["endpoint", endpoint], ["deployment", deployment], ["transcriptionDeployment", transcriptionDeployment]] as const) {
    const group = harness.host.querySelector(`input[id$="-${field}"]`)!.closest(".config-input-group")!;
    await act(() => group.querySelector<HTMLButtonElement>(".config-input__expand")!.click());
    expect(group.querySelector<HTMLTextAreaElement>("textarea")!.value).toBe(value);
    expect(group.querySelector<HTMLTextAreaElement>("textarea")!.readOnly).toBe(false);
  }
  expect(testProfileConnection).not.toHaveBeenCalled();
  await change('textarea[id$="-deployment"]', `${deployment}-edited`);
  await click(diagnosticCopy().test);
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith(profile.id, undefined, {
    kind: "azureOpenAI", endpoint, deployment: `${deployment}-edited`, transcriptionDeployment, apiKey: "",
  });
  expect(harness.host.querySelector<HTMLTextAreaElement>('textarea[id$="-deployment"]')!.value).toBe(`${deployment}-edited`);
  expect(profileRevealCredential).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(harness.host.querySelector('input[id$="-apiKey"]')!.closest(".config-input-group")!.querySelector(".config-input__expand")).toBeNull();
});

it("keeps a new generic key while toggling visibility and discards a late saved read after leaving its profile", async () => {
  const configured: ServiceProfile = { ...profile, provider: "openAIRealtime", credentialState: "present" };
  await renderList({ ...settings, profiles: [configured] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('.credential-form input', "synthetic-unsaved-key");
  await click(I18N.settings.showCredential);
  expect(harness.host.querySelector<HTMLInputElement>('.credential-form input')!.value).toBe("synthetic-unsaved-key");
  expect(profileRevealCredential).not.toHaveBeenCalled();
  await click(I18N.settings.cancel);
  let finish!: (value: string | null) => void;
  vi.mocked(profileRevealCredential).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await click(I18N.settings.revealSavedCredential);
  await click(I18N.settings.backToServices);
  await act(async () => finish("synthetic-late-key"));
  expect(harness.host.textContent).not.toContain("synthetic-late-key");
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector<HTMLInputElement>('.credential-form input')!.value).toBe("");
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});


it("waits for saved configuration before submitting a replacement key and keeps that draft through retry", async () => {
  let reject!: (reason: unknown) => void;
  vi.mocked(profileCredentialEditorState).mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }));
  const configured: ServiceProfile = { ...profile, provider: "openAIRealtime", credentialState: "present" };
  const snapshot = { ...settings, profiles: [configured] };
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('.credential-form input', "synthetic-unsaved-key");
  expect(harness.host.querySelector<HTMLButtonElement>('.credential-form button[type="submit"]')!.disabled).toBe(true);
  await submit();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  await act(async () => reject("synthetic-private-read-error"));
  expect(harness.host.querySelector('.credential-form [role="alert"]')?.textContent).toContain(I18N.settings.profileActionFailed);
  expect(harness.host.textContent).not.toContain("synthetic-private-read-error");
  await submit();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  await click(I18N.settings.retryLoadingSettings);
  expect(harness.host.querySelector<HTMLInputElement>('.credential-form input')!.value).toBe("synthetic-unsaved-key");
  actions.saveProfileCredentials.mockResolvedValue(snapshot);
  actions.selectProfile.mockResolvedValue(snapshot);
  await submit();
  expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(profile.id, { kind: "apiKey", apiKey: "synthetic-unsaved-key" });
});

it.each([
  { provider: "openAIRealtime", fields: { apiKey: "synthetic-new-key" }, expected: { kind: "apiKey", apiKey: "synthetic-new-key" } },
  { provider: "azureOpenAIRealtime", fields: { endpoint: "https://synthetic.openai.azure.com", deployment: "translate", transcriptionDeployment: "transcribe", apiKey: "synthetic-new-key" },
    expected: { kind: "azureOpenAI", endpoint: "https://synthetic.openai.azure.com", deployment: "translate", transcriptionDeployment: "transcribe", apiKey: "synthetic-new-key" } },
  { provider: "tencentCloud", fields: { appId: "123", secretId: "synthetic-id", secretKey: "synthetic-key" },
    expected: { kind: "tencentCloud", appId: "123", secretId: "synthetic-id", secretKey: "synthetic-key" } },
  { provider: "baiduTranslate", fields: { appId: "123", appKey: "synthetic-key" }, expected: { kind: "baiduTranslate", appId: "123", appKey: "synthetic-key" } },
] as const)("checks an explicit complete $provider replacement while saved metadata is unavailable", async ({ provider, fields, expected }) => {
  let reject!: (reason: unknown) => void;
  vi.mocked(profileCredentialEditorState).mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }));
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  await render({ ...settings, profiles: [{ ...profile, provider, credentialState: "present" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const entries = Object.entries(fields);
  for (const [index, [field, value]] of entries.entries()) {
    await change(`.credential-form input[id$="-${field}"]`, value);
    expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(index < entries.length - 1);
  }
  await act(async () => reject("credential_store_unavailable"));
  expect(harness.host.querySelector('.credential-form [role="alert"]')).not.toBeNull();
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(false);
  await click(diagnosticCopy().test);
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith(profile.id, undefined, expected);
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it.each(["unavailable", "present"] as const)("saves an explicit complete custom speech replacement after a metadata read failure (%s)", async state => {
  const custom: ServiceProfile = { ...profile, provider: "customOpenAIASR", credentialState: state, speechCredentialState: state,
    textTranslation: "followService", textCredentialState: "missing" };
  const snapshot = { ...settings, profiles: [custom] };
  vi.mocked(profileCredentialEditorState).mockRejectedValue("credential_store_unavailable");
  actions.saveProfileCredentials.mockRejectedValueOnce("credential_store_unavailable");
  actions.selectProfile.mockResolvedValue(snapshot);
  await render(snapshot);
  await change('input[id$="-speech-endpoint"]', "wss://replacement.example/inference");
  await change('input[id$="-speech-model"]', "replacement-model");
  await change('input[id$="-speech-key"]', "synthetic-replacement-key");
  const button = [...harness.host.querySelectorAll<HTMLButtonElement>("button")].find(node => node.textContent === I18N.settings.saveSpeechConfiguration)!;
  expect(button.disabled).toBe(false);
  await act(async () => button.click());
  const credentials = { kind: "customSpeech", endpoint: "wss://replacement.example/inference", model: "replacement-model", apiKey: "synthetic-replacement-key" };
  expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(profile.id, credentials);
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-speech-key"]')!.value).toBe("synthetic-replacement-key");
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-speech-endpoint"]')!.value).toBe("wss://replacement.example/inference");
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-speech-model"]')!.value).toBe("replacement-model");
  expect(harness.host.textContent).toContain(profileErrorMessage("credential_store_unavailable"));
  expect(actions.selectProfile).not.toHaveBeenCalled();
  actions.saveProfileCredentials.mockResolvedValueOnce(snapshot);
  await act(async () => button.click());
  expect(actions.saveProfileCredentials).toHaveBeenCalledTimes(2);
  expect(actions.saveProfileCredentials).toHaveBeenLastCalledWith(profile.id, credentials);
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it("shows independent translation names in the profile list and route picker without changing protocol icons", async () => {
  const named: ServiceProfile = { ...profile, credentialState: "present", textTranslation: "openAICompatible",
    textTranslationNames: { openAICompatible: "Office translator", deepLX: "Local translator" } };
  await renderList({ ...settings, profiles: [named] });
  expect(harness.host.querySelector(".service-row__translation")?.textContent).toBe(`→Office translator`);
  expect(harness.host.querySelector(".service-row__translation")?.getAttribute("aria-label")).toBe(`${I18N.settings.textTranslationLabel}: Office translator`);
  expect(harness.host.querySelector(".service-row__main")?.getAttribute("aria-label")).toContain("Office translator");
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const picker = harness.host.querySelector<HTMLButtonElement>('.service-stage--translation [role="combobox"]')!;
  expect(picker.textContent).toBe("Office translator");
  await act(async () => picker.click());
  const local = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(option => option.textContent === "Local translator")!;
  expect(local.querySelector(".provider-icon")?.getAttribute("data-provider")).toBe("deepLX");
  await act(async () => local.click());
  expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.value).toBe("Local translator");
  expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.placeholder).toBe("DeepLX");
  expect(actions.updateProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it.each(["alibabaCloud", "customDashScopeASR", "customOpenAIASR"] as const)(
  "saves and clears a %s translation name independently of pending credentials and profile-name edits", async provider => {
    const named: ServiceProfile = { ...profile, provider, credentialState: "present", speechCredentialState: "present", textCredentialState: "present",
      textTranslation: "openAICompatible", textTranslationNames: { openAICompatible: "Old name" } };
    const snapshot = { ...settings, profiles: [named] };
    vi.mocked(profileCredentialEditorState).mockImplementation(async request => request.textTranslation
      ? { savedFields: ["token"], endpoint: "https://synthetic.example/v1", model: "saved-model" }
      : { savedFields: ["apiKey"] });
    const renamed: SettingsSnapshot = { ...snapshot, profiles: [{ ...named, textTranslationNames: { openAICompatible: "Office translator" } }] };
    actions.updateProfile.mockResolvedValueOnce(renamed);
    await render(snapshot);
    await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
    expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-endpoint"]')!.value).toBe("https://synthetic.example/v1");
    expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-model"]')!.value).toBe("saved-model");
    await change(".service-detail__name input", "Unsaved configuration name");
    await change('.service-stage--translation input[id$="-token"]', "synthetic-unsaved-token");
    await change(".translation-name-field input", "  Office translator  ");
    await act(async () => harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, undefined, {
      textTranslationName: { route: "openAICompatible", name: "Office translator" },
    });
    expect(harness.host.querySelector('.settings-toast[role="status"]')).toBeNull();
    expect(harness.host.querySelector(".translation-name-field .settings-button")).toBeNull();
    await render(renamed);
    expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-token"]')!.value).toBe("synthetic-unsaved-token");
    expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Unsaved configuration name");
    expect(harness.host.querySelector('.service-stage--translation [role="combobox"]')?.textContent).toBe("Office translator");
    expect(profileRevealCredential).not.toHaveBeenCalled();

    const cleared: SettingsSnapshot = { ...snapshot, profiles: [{ ...named, textTranslationNames: {} }] };
    actions.updateProfile.mockResolvedValueOnce(cleared);
    await change(".translation-name-field input", "   ");
    await act(async () => harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    expect(actions.updateProfile).toHaveBeenLastCalledWith(profile.id, undefined, {
      textTranslationName: { route: "openAICompatible", name: "" },
    });
    await render(cleared);
    expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.value.trim()).toBe("");
    expect(harness.host.querySelector('.service-stage--translation [role="combobox"]')?.textContent).toBe(I18N.settings.textTranslationOpenAICompatible);
    expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-token"]')!.value).toBe("synthetic-unsaved-token");
    expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
    expect(actions.selectProfile).not.toHaveBeenCalled();
  },
);

it.each(["customDashScopeASR", "customOpenAIASR"] as const)(
  "shows and saves a %s recognition name independently of configuration, translation, and credential drafts", async provider => {
    vi.useFakeTimers();
    const named: ServiceProfile = { ...profile, provider, name: "Whisper · Index", credentialState: "present", speechCredentialState: "present", textCredentialState: "present",
      speechRecognitionName: "Old recognizer", textTranslation: "openAICompatible", textTranslationNames: { openAICompatible: "Index · Local" } };
    const snapshot = { ...settings, profiles: [named] };
    vi.mocked(profileCredentialEditorState).mockImplementation(async request => request.textTranslation
      ? { savedFields: ["token"], endpoint: "https://synthetic.example/v1", model: "saved-translation-model" }
      : { savedFields: ["apiKey"], endpoint: "wss://synthetic.example/speech", model: "saved-speech-model" });
    const renamed = { ...snapshot, profiles: [{ ...named, speechRecognitionName: "Whisper" }] };
    actions.updateProfile.mockResolvedValueOnce(renamed);
    await renderList(snapshot);
    expect(harness.host.querySelector(".service-row__copy strong")?.textContent).toBe(named.name);
    expect(harness.host.querySelector(".service-row__provider")?.textContent).toBe("Old recognizer");
    expect(harness.host.querySelector(".service-row__translation")?.textContent).toBe(`→Index · Local`);
    expect(harness.host.querySelector(".service-row .provider-icon")?.getAttribute("data-provider")).toBe(provider);
    expect(harness.host.querySelector(".service-row__main")?.getAttribute("aria-label")).toContain("Old recognizer");
    await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
    const nameField = harness.host.querySelector<HTMLInputElement>(".recognition-name-field input")!;
    expect(harness.host.querySelector(".recognition-name-field label")?.textContent).toBe(I18N.settings.speechRecognitionName);
    expect(nameField.value).toBe("Old recognizer");
    expect(nameField.placeholder).toBe(providerDisplayName(provider));
    expect(harness.host.querySelector('input[id$="-speech-key"]')).not.toBeNull();
    await change(".service-detail__name input", "Unsaved configuration name");
    await change(".translation-name-field input", "Unsaved translator");
    await change('input[id$="-speech-key"]', "synthetic-unsaved-speech-key");
    await change('.service-stage--translation input[id$="-token"]', "synthetic-unsaved-translation-token");
    await change(".recognition-name-field input", "  Whisper  ");
    await act(async () => nameField.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, undefined, { speechRecognitionName: "Whisper" });
    await renderList(renamed);
    expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Unsaved configuration name");
    expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.value).toBe("Unsaved translator");
    expect(harness.host.querySelector<HTMLInputElement>('input[id$="-speech-key"]')!.value).toBe("synthetic-unsaved-speech-key");
    expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-token"]')!.value).toBe("synthetic-unsaved-translation-token");
    expect(harness.host.querySelector('.service-stage--translation [role="combobox"]')?.textContent).toBe("Index · Local");

    const cleared = { ...snapshot, profiles: [{ ...named, speechRecognitionName: undefined }] };
    actions.updateProfile.mockResolvedValueOnce(cleared);
    await change(".recognition-name-field input", "   ");
    await act(async () => nameField.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    expect(actions.updateProfile).toHaveBeenCalledTimes(2);
    expect(actions.updateProfile).toHaveBeenLastCalledWith(profile.id, undefined, { speechRecognitionName: "" });
    await renderList(cleared);
    expect(nameField.value.trim()).toBe("");
    expect(nameField.placeholder).toBe(providerDisplayName(provider));
    expect(harness.host.querySelector<HTMLInputElement>('input[id$="-speech-key"]')!.value).toBe("synthetic-unsaved-speech-key");
    expect(harness.host.querySelector('.settings-toast[role="status"]')).toBeNull();
    expect(harness.host.querySelector(".recognition-name-field .settings-button")).toBeNull();
    expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
    expect(actions.selectProfile).not.toHaveBeenCalled();
    expect(profileRevealCredential).not.toHaveBeenCalled();
  },
);

it("keeps a failed recognition-name draft available for retry without touching credentials", async () => {
  const named: ServiceProfile = { ...profile, provider: "customOpenAIASR", credentialState: "present", speechCredentialState: "present", speechRecognitionName: "Old recognizer" };
  const snapshot = { ...settings, profiles: [named] };
  actions.updateProfile.mockRejectedValueOnce(new Error("synthetic-private-save-error"));
  await renderList(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change(".recognition-name-field input", "Whisper");
  await act(async () => harness.host.querySelector<HTMLInputElement>(".recognition-name-field input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
  expect(harness.host.querySelector<HTMLInputElement>(".recognition-name-field input")!.value).toBe("Whisper");
  expect(harness.host.querySelector('.recognition-name-field [role="alert"]')?.textContent).toContain(I18N.settings.profileActionFailed);
  expect(harness.host.textContent).not.toContain("synthetic-private-save-error");
  expect(harness.host.querySelector<HTMLInputElement>(".recognition-name-field input")!.disabled).toBe(false);
  actions.updateProfile.mockResolvedValueOnce({ ...snapshot, profiles: [{ ...named, speechRecognitionName: "Whisper" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".recognition-name-field .auto-save-name-field__error button")!.click());
  expect(actions.updateProfile).toHaveBeenCalledTimes(2);
  expect(actions.updateProfile).toHaveBeenLastCalledWith(profile.id, undefined, { speechRecognitionName: "Whisper" });
  expect(harness.host.querySelector('.recognition-name-field [role="alert"]')).toBeNull();
  expect(harness.host.querySelector('.settings-toast[role="status"]')).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it.each([
  [".service-detail__name", "Unsaved configuration", "profile"],
  [".recognition-name-field", "Unsaved recognizer", "recognition"],
  [".translation-name-field", "Unsaved translator", "translation"],
] as const)("retains a failed %s name after leaving its editor and returns with an explicit retry", async (field, draft, kind) => {
  vi.useFakeTimers();
  const named: ServiceProfile = { ...profile, provider: "customOpenAIASR", credentialState: "present", speechCredentialState: "present",
    speechRecognitionName: "Recognizer", textTranslation: "deepLX", textTranslationNames: { deepLX: "Translator" } };
  const snapshot = { ...settings, profiles: [named] };
  let rejectSave!: (reason: unknown) => void;
  actions.updateProfile.mockImplementationOnce(() => new Promise((_, reject) => { rejectSave = reject; }));
  await renderList(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  await change(`${field} input`, draft);
  await click(I18N.settings.backToServices);
  const args = kind === "profile" ? [profile.id, draft] : [profile.id, undefined,
    kind === "recognition" ? { speechRecognitionName: draft } : { textTranslationName: { route: "deepLX", name: draft } }];
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(...args);
  await act(async () => rejectSave(new Error("synthetic-private-save-failure")));
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Other configuration");
  expect(harness.host.querySelector('[role="alert"]')).toBeNull();
  await click(I18N.settings.backToServices);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  expect(harness.host.querySelector<HTMLInputElement>(`${field} input`)!.value).toBe(draft);
  expect(harness.host.querySelector(`${field} [role="alert"]`)?.textContent).toContain(I18N.settings.profileActionFailed);
  expect(harness.host.textContent).not.toContain("synthetic-private-save-failure");
  await act(async () => vi.advanceTimersByTimeAsync(700));
  expect(actions.updateProfile).toHaveBeenCalledTimes(1);
  actions.updateProfile.mockResolvedValueOnce(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(`${field} .auto-save-name-field__error button`)!.click());
  expect(actions.updateProfile).toHaveBeenCalledTimes(2);
  expect(actions.updateProfile).toHaveBeenLastCalledWith(...args);
  expect(harness.host.querySelector(`${field} [role="alert"]`)).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it("disables recognition-name editing during an active session", async () => {
  const named: ServiceProfile = { ...profile, provider: "customDashScopeASR", credentialState: "present", speechCredentialState: "present", speechRecognitionName: "Whisper",
    credentialStorage: "localFile" as const };
  const snapshot = { ...settings, profiles: [named] };
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await act(async () => harness.root.render(<><ServiceProfiles settings={snapshot} sessionIsActive /><SettingsToastRegion /></>));
  const nameField = harness.host.querySelector<HTMLInputElement>(".recognition-name-field input")!;
  expect(nameField.value).toBe("Whisper");
  expect(nameField.readOnly).toBe(false);
  expect(nameField.disabled).toBe(true);
  expect(actions.updateProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it("keeps a failed translation-name edit beside its field and retries without credential writes", async () => {
  const named: ServiceProfile = { ...profile, credentialState: "present", textTranslation: "deepLX", textTranslationNames: { deepLX: "Old translator" } };
  const snapshot = { ...settings, profiles: [named] };
  actions.updateProfile.mockRejectedValueOnce(new Error("synthetic-private-save-error"));
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change(".translation-name-field input", "Unsaved translator");
  await act(async () => harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
  expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.value).toBe("Unsaved translator");
  expect(harness.host.querySelector('.translation-name-field [role="alert"]')?.textContent).toContain(I18N.settings.profileActionFailed);
  expect(harness.host.querySelector('.settings-toast[role="status"]')).toBeNull();
  expect(harness.host.textContent).not.toContain("synthetic-private-save-error");
  expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.disabled).toBe(false);
  actions.updateProfile.mockResolvedValueOnce({ ...snapshot, profiles: [{ ...named, textTranslationNames: { deepLX: "Unsaved translator" } }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".auto-save-name-field__error button")!.click());
  expect(actions.updateProfile).toHaveBeenCalledTimes(2);
  expect(actions.updateProfile).toHaveBeenLastCalledWith(profile.id, undefined, {
    textTranslationName: { route: "deepLX", name: "Unsaved translator" },
  });
  expect(harness.host.querySelector('.translation-name-field [role="alert"]')).toBeNull();
  expect(harness.host.querySelector('.settings-toast[role="status"]')).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it("keeps both name fields editable while independent autosaves finish in either order", async () => {
  vi.useFakeTimers();
  const named: ServiceProfile = { ...profile, credentialState: "present", textTranslation: "deepLX", textTranslationNames: { deepLX: "Old translator" } };
  const snapshot = { ...settings, profiles: [named] };
  let finishProfile!: (value: SettingsSnapshot) => void;
  let finishTranslation!: (value: SettingsSnapshot) => void;
  actions.updateProfile.mockImplementation((_id, name) => new Promise(resolve => {
    if (name === undefined) finishTranslation = resolve;
    else finishProfile = resolve;
  }));
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change(".service-detail__name input", "Configuration B 站");
  await change(".translation-name-field input", "B 站 · @home / (测试) 😀");
  await act(async () => vi.advanceTimersByTimeAsync(400));
  expect(actions.updateProfile).toHaveBeenCalledWith(profile.id, "Configuration B 站");
  expect(actions.updateProfile).toHaveBeenCalledWith(profile.id, undefined, { textTranslationName: { route: "deepLX", name: "B 站 · @home / (测试) 😀" } });
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.disabled).toBe(false);
  expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.disabled).toBe(false);
  const translated = { ...snapshot, profiles: [{ ...named, textTranslationNames: { deepLX: "B 站 · @home / (测试) 😀" } }] };
  await act(async () => finishTranslation(translated));
  await render(translated);
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Configuration B 站");
  const both = { ...translated, profiles: [{ ...translated.profiles[0], name: "Configuration B 站" }] };
  await act(async () => finishProfile(both));
  await render(both);
  expect(harness.host.querySelector(".service-detail__title h2")?.textContent).toBe("Configuration B 站");
  expect(harness.host.querySelector('.service-stage--translation [role="combobox"]')?.textContent).toBe("B 站 · @home / (测试) 😀");
  expect(harness.host.querySelector('.settings-toast[role="status"]')).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it("checks a new OpenAI key draft directly without saving or selecting the profile", async () => {
  const unconfigured: ServiceProfile = { ...profile, provider: "openAIRealtime", credentialState: "missing" };
  vi.mocked(profileCredentialEditorState).mockResolvedValue({ savedFields: [] });
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  await render({ ...settings, profiles: [unconfigured] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('.credential-form input[id$="-apiKey"]', "  synthetic-new-api-key  ");
  await click(diagnosticCopy().test);
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith(profile.id, undefined, {
    kind: "apiKey", apiKey: "synthetic-new-api-key",
  });
  expect(harness.host.querySelector('.connection-check [data-tone="success"]')?.textContent).toBe(diagnosticCopy().available);
  expect(harness.host.querySelector<HTMLInputElement>('.credential-form input[id$="-apiKey"]')!.value).toBe("  synthetic-new-api-key  ");
  expect(harness.host.querySelector(".credential-badge")?.getAttribute("aria-label")).toBe(I18N.settings.credentialMissing);
  expect(profileRevealCredential).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.updateProfile).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it("checks saved OpenAI credentials after reveal, then checks an actual secret edit as a separate draft", async () => {
  const configured: ServiceProfile = { ...profile, provider: "openAIRealtime", credentialState: "present" };
  vi.mocked(profileRevealCredential).mockResolvedValue("synthetic-stored-api-key");
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  await render({ ...settings, profiles: [configured] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.revealSavedCredential);
  expect(profileRevealCredential).toHaveBeenCalledExactlyOnceWith({ profileId: profile.id, field: "apiKey" });
  expect(harness.host.querySelector<HTMLInputElement>('.credential-form input[id$="-apiKey"]')!.value).toBe("synthetic-stored-api-key");
  await click(diagnosticCopy().test);
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith(profile.id);
  expect(harness.host.querySelector('.connection-check [data-tone="success"]')).not.toBeNull();

  await change('.credential-form input[id$="-apiKey"]', "synthetic-replacement-api-key");
  expect(harness.host.querySelector(".connection-check .settings-feedback")).toBeNull();
  await click(diagnosticCopy().test);
  expect(testProfileConnection).toHaveBeenNthCalledWith(2, profile.id, undefined, {
    kind: "apiKey", apiKey: "synthetic-replacement-api-key",
  });
  expect(harness.host.querySelector<HTMLInputElement>('.credential-form input[id$="-apiKey"]')!.value).toBe("synthetic-replacement-api-key");
  expect(harness.host.querySelector('.connection-check [data-tone="success"]')).not.toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.updateProfile).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
});


