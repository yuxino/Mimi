// @vitest-environment happy-dom
import { SettingsToastRegion } from "../../feedback/SettingsToast";
import { act } from "react";
import { diagnosticCopy, profileErrorMessage } from "../../../../lib/providers/connectionDiagnostics";
import { speechLanguageGuidance, targetLanguageOptionLabel } from "../../../../lib/providers/speechLanguageGuidance";
import { I18N, providerDisplayName, setStoredUiLanguage, UI_LANGUAGES } from "../../../../lib/i18n";
import { getAppleSpeechSupport, prepareAppleSpeechLanguage, profileCredentialEditorState, profileRevealCredential, testProfileConnection } from "../../../../lib/ipc";
import { serviceProviderGroups, sourceLanguagesForSettings, targetLanguagesForSettings } from "../../../../lib/providers/providerCapabilities";
import { TARGET_LANGUAGE_DISPLAY_NAMES } from "../../../../lib/types";
import { ProfileLanguageSettings } from "../languages/ProfileLanguageSettings";
import { ServiceProfiles } from "../ServiceProfiles";
import type { ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
import { expect, it, vi } from "vitest";
import { appleSupport, createServiceProfilesHarness, profile, settings } from "./serviceProfilesTestHarness";

const actions = vi.hoisted(() => ({
  createProfile: vi.fn(), duplicateProfile: vi.fn(), updateProfile: vi.fn(), selectProfile: vi.fn(),
  saveSettings: vi.fn(), deleteProfile: vi.fn(), saveProfileCredentials: vi.fn(), deleteProfileAPIKey: vi.fn(),
}));
const boot = vi.hoisted(() => ({ initializationStatus: "ready" as "ready" | "loading" | "error", initializationError: null as "timeout" | "unavailable" | null, init: vi.fn(), nativeSettings: null as SettingsSnapshot | null }));
vi.mock("../../../../lib/store", () => ({ useStore: (select: (state: typeof actions & typeof boot & { settings: { windowsAudioSource?: string }; session: { isActive: boolean; isPaused: boolean } }) => unknown) => select({ ...actions, ...boot, settings: boot.nativeSettings ?? { windowsAudioSource: "" }, session: { isActive: false, isPaused: false } }) }));
vi.mock("../../../../lib/ipc", () => ({ isTauri: false, openAlibabaSetupPage: vi.fn(), openTextTranslationSetupPage: vi.fn(), openServiceSetupPage: vi.fn(), getAppleSpeechSupport: vi.fn(), prepareAppleSpeechLanguage: vi.fn(), testProfileConnection: vi.fn(), profileRevealCredential: vi.fn(), profileCredentialEditorState: vi.fn(), setOverlayPointerCursor: vi.fn() }));

const harness = createServiceProfilesHarness(actions, boot);
const { render, withListPeer, renderList, clickRowAction, click, previewProvider, change, chooseCustomTranslation, submit } = harness;

it.each(["en"] as const)("omits normal credential status and keeps actionable credential problems visible in %s", async language => {
  setStoredUiLanguage(language);
  for (const [credentialState, label] of [["present", I18N.settings.credentialPresent], ["missing", I18N.settings.credentialMissing], ["unavailable", I18N.settings.credentialUnavailable]] as const) {
    await renderList({ ...settings, profiles: [{ ...profile, credentialState }] });
    const badge = harness.host.querySelector<HTMLElement>(".service-row:first-child .credential-badge")!;
    if (credentialState === "present") {
      expect(badge).toBeNull();
      expect(harness.host.querySelector(".service-row__heading .settings-help-control")).toBeNull();
      expect(harness.host.querySelector(".service-row__main")?.getAttribute("aria-label")).not.toContain(label);
    } else {
      expect(badge.textContent).toBe(label);
      expect(badge.getAttribute("aria-label")).toBe(label);
      expect(badge.tabIndex).toBe(-1);
    }
    const selected = credentialState === "present" ? I18N.settings.activeProfile : I18N.settings.currentProfile;
    expect(harness.host.querySelector(".service-row .profile-active-badge")?.textContent).toBe(selected);
    expect(harness.host.querySelector(".service-row .service-row__use")?.getAttribute("aria-label")).toBe(`${selected}: ${profile.name}`);
    expect(actions.selectProfile).not.toHaveBeenCalled();
    expect(actions.updateProfile).not.toHaveBeenCalled();
    expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  }
});

it.each(["timeout", "unavailable"] as const)("shows loading or a retryable %s without claiming a fresh install", async error => {
  const empty = { ...settings, profiles: [], activeProfileId: "" };
  boot.initializationStatus = "loading";
  await render(empty);
  expect(harness.host.textContent).toContain(I18N.settings.settingsSnapshotLoading);
  expect(harness.host.textContent).not.toContain(I18N.settings.credentialUnavailable);
  expect(harness.host.textContent).not.toContain(I18N.settings.firstProfileTitle);
  expect(harness.host.querySelector(".service-rows")).toBeNull();
  boot.initializationStatus = "error"; boot.initializationError = error;
  await render(empty);
  expect(harness.host.textContent).toContain(error === "timeout" ? I18N.settings.settingsSnapshotTimeout : I18N.settings.settingsSnapshotFailed);
  expect(harness.host.textContent).not.toContain(I18N.settings.firstProfileTitle);
  await click(I18N.settings.retryLoadingSettings);
  expect(boot.init).toHaveBeenCalledOnce();
  expect(testProfileConnection).not.toHaveBeenCalled();
});

it.each(["en"] as const)("previews a provider and leaves settings unchanged when cancelled in %s", async language => {
  setStoredUiLanguage(language);
  await render();
  await click(I18N.settings.addProfile);
  const expectedGroups = serviceProviderGroups({ includeAppleSpeech: false });
  const renderedGroups = [...harness.host.querySelectorAll<HTMLElement>(".provider-picker__group")];
  expect(renderedGroups.map(group => group.dataset.providerGroup)).toEqual(expectedGroups.map(group => group.id));
  expect(harness.host.querySelector('[data-provider-group="moreCloud"] .settings-help-control__description')?.textContent).toBe(I18N.provider.providerGroupMoreCloudHelp);
  const options = [...harness.host.querySelectorAll<HTMLButtonElement>(".provider-option")];
  expect(options.map(option => option.dataset.provider)).toEqual(expectedGroups.flatMap(group => group.providers));
  expect(options.slice(-2).map(option => option.dataset.provider)).toEqual(["customOpenAIASR", "customDashScopeASR"]);
  expect(harness.host.querySelector(".provider-picker small, .provider-picker p")).toBeNull();
  expect(harness.host.querySelector(".provider-picker__heading .settings-help-control")).toBeNull();
  expect(harness.host.querySelector('.provider-option[data-provider="customOpenAIASR"]')?.parentElement?.querySelector(".settings-help-control__description")?.textContent).toBe(I18N.settings.customSpeechDescription);
  await previewProvider("customOpenAIASR");
  expect(document.querySelector(".provider-picker__preview h3")?.textContent).toBe(providerDisplayName("customOpenAIASR"));
  expect(document.querySelector(".provider-picker__preview .settings-help-control__description")?.textContent).toBe(`${I18N.settings.customSpeechRequirementsOpenAI}\n${I18N.settings.customSpeechLanguages}`);
  expect(actions.createProfile).not.toHaveBeenCalled();
  await click(I18N.settings.cancel);
  expect(document.querySelector(".provider-picker__preview")).toBeNull();
  expect(harness.host.querySelectorAll(".provider-option")).toHaveLength(serviceProviderGroups().flatMap(group => group.providers).length);
  await previewProvider("alibabaCloud");
  await click(I18N.settings.cancel);
  expect(document.querySelector('[role="alertdialog"], [role="dialog"]')).toBeNull();
  expect(actions.createProfile).not.toHaveBeenCalled();
  await click(I18N.settings.cancel);
  expect(harness.host.querySelector(".provider-picker")).toBeNull();
  expect(harness.host.querySelector(".service-detail:not([hidden])")).not.toBeNull();
  expect(actions.createProfile).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it.each(["openRouter", "openRouterRealtimeAsr", "openRouterRealtime"] as const)("creates %s only after confirming the OpenRouter mode", async provider => {
  await render({ ...settings, profiles: [], activeProfileId: "" });
  expect(harness.host.querySelectorAll('.provider-option[data-provider^="openRouter"]')).toHaveLength(1);
  await previewProvider("openRouter");
  const mode = (value: string) => document.querySelector<HTMLInputElement>(`[role="dialog"] input[value="${value}"]`)!;
  expect(mode("openRouter").checked).toBe(true);
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain(I18N.settings.providerOpenRouterRealtimeDescription);
  await act(async () => mode("openRouterRealtime").click());
  await click(I18N.settings.cancel);
  expect(actions.createProfile).not.toHaveBeenCalled();
  await previewProvider("openRouter");
  expect(mode("openRouter").checked).toBe(true);
  if (provider !== "openRouter") await act(async () => mode(provider).click());
  expect(mode(provider).checked).toBe(true);
  const created = { ...settings, profiles: [{ ...profile, credentialState: "missing" as const, provider, name: providerDisplayName(provider) }] };
  actions.createProfile.mockResolvedValueOnce(created);
  await click(I18N.settings.confirmAddProfile);
  expect(actions.createProfile).toHaveBeenCalledExactlyOnceWith(provider, providerDisplayName(provider));
  await render(created);
  expect(harness.host.querySelector(".service-stage--translation") !== null).toBe(provider === "openRouter" || provider === "openRouterRealtimeAsr");
  expect(harness.host.querySelector(".model-catalog-picker") !== null).toBe(provider === "openRouter" || provider === "openRouterRealtime");
  if (provider === "openRouterRealtime") expect(harness.host.textContent).toContain(I18N.provider.openRouterRealtimeModelHelp);
  if (provider === "openRouterRealtimeAsr") expect(harness.host.textContent).toContain("elevenlabs/scribe-v3-live");
});

it.each([
  ["active", true, false, "listening"],
  ["paused", false, true, "listening"],
  ["connecting", false, false, "connecting"],
  ["stopping", false, false, "stopping"],
] as const)("keeps provider-picker cancellation available when the session becomes %s", async (_state, active, paused, status) => {
  await render();
  await click(I18N.settings.addProfile);
  await act(async () => harness.root.render(<><ServiceProfiles settings={settings} sessionIsActive={active} sessionIsPaused={paused} sessionStatusKind={status} /><SettingsToastRegion /></>));
  const picker = harness.host.querySelector(".provider-picker")!;
  for (const button of picker.querySelectorAll<HTMLButtonElement>(".provider-option")) {
    expect(button.disabled).toBe(true);
    await act(async () => button.click());
  }
  const hint = picker.querySelector('.settings-feedback[data-tone="info"]')!;
  expect(hint.textContent).toBe(I18N.settings.profileCreateRequiresStop);
  expect(hint.closest('[role="tooltip"], [aria-hidden="true"]')).toBeNull();
  const cancel = picker.querySelector<HTMLButtonElement>(".provider-picker__heading button.settings-link")!;
  expect(cancel.disabled).toBe(false);
  await act(async () => cancel.click());
  expect(harness.host.querySelector(".provider-picker")).toBeNull();
  expect(harness.host.querySelector(".service-detail:not([hidden])")).not.toBeNull();
  expect(harness.host.querySelector<HTMLButtonElement>("#service-add-profile")?.disabled).toBe(true);
  expect(actions.createProfile).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it("keeps name failure and retry across category hiding and Add cancellation without retaining a replaced secret editor", async () => {
  vi.useFakeTimers();
  const snapshot: SettingsSnapshot = { ...settings, profiles: [{ ...profile, provider: "openAIRealtime", credentialState: "present" }] };
  let rejectSave!: (reason: unknown) => void;
  actions.updateProfile.mockImplementationOnce(() => new Promise((_, reject) => { rejectSave = reject; }));
  await render(snapshot);
  await change('.credential-panel input[type="password"]', "synthetic-unsaved-key");
  await change(".service-detail__name input", "Unsaved hidden name");
  await act(async () => vi.advanceTimersByTimeAsync(350));
  const show = async (visible: boolean) => act(async () => harness.root.render(<><ServiceProfiles settings={snapshot} sessionIsActive={false} visible={visible} /><SettingsToastRegion /></>));
  await show(false);
  await act(async () => rejectSave(new Error("private-hidden-failure")));
  await show(true);
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Unsaved hidden name");
  expect(harness.host.querySelector('.service-detail__name [role="alert"]')).not.toBeNull();
  const nameField = harness.host.querySelector(".service-detail__name input");
  await click(I18N.settings.addProfile);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".provider-picker__heading button.settings-link")!.click());
  expect(harness.host.querySelector(".service-detail__name input")).toBe(nameField);
  expect(harness.host.querySelector('.service-detail__name [role="alert"]')).not.toBeNull();
  expect(harness.host.querySelector<HTMLInputElement>('.credential-panel input[type="password"]')!.value).toBe("synthetic-unsaved-key");
  await renderList(snapshot);
  await click(I18N.settings.backToServices);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Unsaved hidden name");
  expect(harness.host.querySelector<HTMLInputElement>('.credential-panel input[type="password"]')!.value).toBe("");
  expect(actions.updateProfile).toHaveBeenCalledTimes(1);
  expect(harness.host.querySelector('.settings-toast')).toBeNull();
});

it("keeps pending and failed translation names separate when changing routes and returning", async () => {
  vi.useFakeTimers();
  const named: ServiceProfile = { ...profile, credentialState: "present", textTranslation: "openAICompatible",
    textTranslationNames: { openAICompatible: "Office translator", deepLX: "Local translator" } };
  let rejectSave!: (reason: unknown) => void;
  actions.updateProfile.mockImplementationOnce(() => new Promise((_, reject) => { rejectSave = reject; }));
  await render({ ...settings, profiles: [named] });
  await change(".translation-name-field input", "Failed office name");
  const choose = async (name: string) => {
    await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stage--translation [role="combobox"]')!.click());
    await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(option => option.textContent === name)!.click());
  };
  await choose("Local translator");
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, undefined, { textTranslationName: { route: "openAICompatible", name: "Failed office name" } });
  expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.value).toBe("Local translator");
  await act(async () => rejectSave(new Error("private-old-route-failure")));
  expect(harness.host.querySelector('.translation-name-field [role="alert"]')).toBeNull();
  await choose("Office translator");
  expect(harness.host.querySelector<HTMLInputElement>(".translation-name-field input")!.value).toBe("Failed office name");
  expect(harness.host.querySelector('.translation-name-field [role="alert"]')).not.toBeNull();
  actions.updateProfile.mockResolvedValueOnce({ ...settings, profiles: [named] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.translation-name-field .auto-save-name-field__error button')!.click());
  expect(actions.updateProfile).toHaveBeenLastCalledWith(profile.id, undefined, { textTranslationName: { route: "openAICompatible", name: "Failed office name" } });
  expect(actions.updateProfile).toHaveBeenCalledTimes(2);
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it.each(["success", "failure"] as const)("cancels queued name writes after confirmed profile deletion before late %s", async outcome => {
  vi.useFakeTimers();
  const snapshot = withListPeer({ ...settings, profiles: [{ ...profile, credentialState: "present" }] });
  let resolveSave!: (value: unknown) => void, rejectSave!: (reason: unknown) => void;
  actions.updateProfile.mockImplementationOnce(() => new Promise((resolve, reject) => { resolveSave = resolve; rejectSave = reject; }));
  const remaining = { ...snapshot, activeProfileId: snapshot.profiles[1].id, profiles: [snapshot.profiles[1]] };
  actions.deleteProfile.mockResolvedValueOnce(remaining);
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  await change(".service-detail__name input", "First pending name");
  await act(async () => vi.advanceTimersByTimeAsync(350));
  await change(".service-detail__name input", "Queued deleted name");
  await click(I18N.settings.backToServices);
  await clickRowAction("delete");
  await click(I18N.settings.confirmDelete);
  await render(remaining);
  await act(async () => outcome === "success" ? resolveSave(snapshot) : rejectSave(new Error("private-deleted-name-failure")));
  await act(async () => vi.advanceTimersByTimeAsync(700));
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, "First pending name");
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Other configuration");
  expect(harness.host.querySelector('.service-detail__name [role="alert"]')).toBeNull();
});

it("retains a name draft after failed profile deletion and a late name-save failure", async () => {
  vi.useFakeTimers();
  let rejectSave!: (reason: unknown) => void;
  actions.updateProfile.mockImplementationOnce(() => new Promise((_, reject) => { rejectSave = reject; }));
  actions.deleteProfile.mockRejectedValueOnce(new Error("private-delete-failure"));
  await renderList();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  await change(".service-detail__name input", "Failed retained name");
  await click(I18N.settings.backToServices);
  await clickRowAction("delete");
  await click(I18N.settings.confirmDelete);
  await act(async () => rejectSave(new Error("private-save-failure")));
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Failed retained name");
  expect(harness.host.querySelector('.service-detail__name .auto-save-name-field__error button')).not.toBeNull();
  expect(actions.updateProfile).toHaveBeenCalledTimes(1);
});

it("discards an unflushed name when a settings event removes its profile before editor cleanup", async () => {
  vi.useFakeTimers();
  const snapshot = withListPeer();
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  await change(".service-detail__name input", "Deleted profile draft");
  await render({ ...snapshot, activeProfileId: snapshot.profiles[1].id, profiles: [snapshot.profiles[1]] });
  await act(async () => vi.advanceTimersByTimeAsync(700));
  expect(actions.updateProfile).not.toHaveBeenCalled();
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Other configuration");
});

it("allows cancelling a provider preview after the session starts while keeping creation blocked", async () => {
  await render();
  await click(I18N.settings.addProfile);
  await previewProvider("alibabaCloud");
  await act(async () => harness.root.render(<><ServiceProfiles settings={settings} sessionIsActive sessionStatusKind="listening" /><SettingsToastRegion /></>));
  const dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.querySelector('.settings-feedback[data-tone="info"]')?.textContent).toBe(I18N.settings.profileCreateRequiresStop);
  const confirm = dialog.querySelector<HTMLButtonElement>(".settings-confirmation__confirm")!;
  expect(confirm.disabled).toBe(true);
  await act(async () => confirm.click());
  expect(actions.createProfile).not.toHaveBeenCalled();
  await click(I18N.settings.cancel);
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(harness.host.querySelector(".provider-picker")).not.toBeNull();
  await click(I18N.settings.cancel);
  expect(harness.host.querySelector(".provider-picker")).toBeNull();
});

it("keeps provider-picker and preview cancellation blocked only while creation is pending", async () => {
  let reject!: (error: unknown) => void;
  actions.createProfile.mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }));
  await render();
  await click(I18N.settings.addProfile);
  await previewProvider("alibabaCloud");
  await click(I18N.settings.confirmAddProfile);
  expect(harness.host.querySelector<HTMLButtonElement>(".provider-picker__heading button.settings-link")?.disabled).toBe(true);
  expect(document.querySelector('.settings-feedback[data-tone="info"]')).toBeNull();
  await click(I18N.settings.cancel);
  expect(document.querySelector(".provider-picker__preview")).not.toBeNull();
  await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  expect(document.querySelector(".provider-picker__preview")).not.toBeNull();
  expect(actions.createProfile).toHaveBeenCalledOnce();
  await act(async () => reject("synthetic-failed-create"));
  await click(I18N.settings.cancel);
  expect(document.querySelector(".provider-picker__preview")).toBeNull();
  expect(harness.host.querySelector<HTMLButtonElement>(".provider-picker__heading button.settings-link")?.disabled).toBe(false);
  await click(I18N.settings.cancel);
  expect(harness.host.querySelector(".provider-picker")).toBeNull();
});

it("creates the selected provider only after confirmation and opens the created profile", async () => {
  const provider = "customDashScopeASR" as const;
  const created: ServiceProfile = { id: "created-synthetic", provider, name: providerDisplayName(provider), credentialState: "missing" };
  const next = { ...settings, profiles: [...settings.profiles, created] };
  actions.createProfile.mockResolvedValue(next);
  await render(); await click(I18N.settings.addProfile); await previewProvider(provider);
  expect(actions.createProfile).not.toHaveBeenCalled();
  await click(I18N.settings.confirmAddProfile);
  expect(actions.createProfile).toHaveBeenCalledExactlyOnceWith(provider, providerDisplayName(provider));
  expect(harness.host.querySelector(".provider-picker")).toBeNull();
  await render(next);
  expect(harness.host.querySelector(".service-detail__identity h2")?.textContent).toBe(created.name);
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it("opens its own newly appended profile when another profile was added while creation waited", async () => {
  const provider = "googleGeminiLive" as const;
  const concurrent: ServiceProfile = { id: "concurrent", provider: "openAIRealtime", name: "Concurrent profile", credentialState: "missing" };
  const created: ServiceProfile = { id: "requested", provider, name: providerDisplayName(provider), credentialState: "missing" };
  const next = { ...settings, profiles: [...settings.profiles, concurrent, created] };
  actions.createProfile.mockResolvedValue(next);
  await render(); await click(I18N.settings.addProfile); await previewProvider(provider);
  await click(I18N.settings.confirmAddProfile);
  await render(next);
  expect(harness.host.querySelector(".service-detail__identity h2")?.textContent).toBe(created.name);
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it("starts with no service and creates the first chosen provider only after confirmation", async () => {
  const empty = { ...settings, profiles: [], activeProfileId: "" };
  const created: ServiceProfile = { id: "first", provider: "googleGeminiLive", name: providerDisplayName("googleGeminiLive"), credentialState: "missing" };
  const next = { ...empty, profiles: [created], activeProfileId: created.id };
  actions.createProfile.mockResolvedValue(next);
  await render(empty);
  expect(harness.host.querySelector(".service-row")).toBeNull();
  expect(harness.host.textContent).toContain(I18N.settings.firstProfileTitle);
  expect(actions.createProfile).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(harness.host.querySelector("#service-add-profile")).toBeNull();
  expect(harness.host.querySelector(".provider-picker__heading button.settings-link")).toBeNull();
  await previewProvider(created.provider);
  expect(actions.createProfile).not.toHaveBeenCalled();
  await click(I18N.settings.cancel);
  expect(harness.host.querySelector(".service-row")).toBeNull();
  await previewProvider(created.provider);
  await click(I18N.settings.confirmAddProfile);
  await render(next);
  expect(actions.createProfile).toHaveBeenCalledExactlyOnceWith(created.provider, created.name);
  expect(harness.host.querySelector(".service-detail__identity h2")?.textContent).toBe(created.name);
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(harness.host.querySelector(".service-back")).toBeNull();
  expect(harness.host.querySelector("#service-add-profile")).not.toBeNull();
  expect(harness.host.textContent).not.toContain(I18N.settings.firstProfileTitle);
});

it.each(["en", "zh", "ms"] as const)("offers a single local HTTP option with setup help and requires confirmation in %s", async language => {
  setStoredUiLanguage(language);
  const empty = { ...settings, profiles: [], activeProfileId: "" };
  const provider = "customOpenAIHttpASR" as const;
  const created: ServiceProfile = { id: "local", provider, name: providerDisplayName(provider), credentialState: "missing" };
  const next = { ...empty, profiles: [created], activeProfileId: created.id };
  actions.createProfile.mockResolvedValue(next);
  await render(empty);
  expect(harness.host.querySelector('[data-provider-group="custom"] .provider-picker__group-heading .settings-help-control__description')?.textContent)
    .toBe(I18N.settings.quickStartLocalBody);
  const options = Array.from(harness.host.querySelectorAll<HTMLButtonElement>(".provider-picker button"))
    .filter(button => button.textContent?.trim() === providerDisplayName(provider));
  expect(options).toHaveLength(1);
  const option = options[0]!;
  await act(async () => option.click());
  expect(document.querySelector(".provider-picker__preview h3")?.textContent).toBe(providerDisplayName(provider));
  expect(actions.createProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  await click(I18N.settings.cancel);
  expect(document.querySelector(".provider-picker__preview")).toBeNull();
  for (const action of Object.values(actions)) expect(action).not.toHaveBeenCalled();
  await act(async () => option.click());
  await click(I18N.settings.confirmAddProfile);
  expect(actions.createProfile).toHaveBeenCalledExactlyOnceWith(provider, created.name);
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  await render(next);
  expect(harness.host.querySelector(".provider-picker")).toBeNull();
});

it("guards duplicate confirmation synchronously and keeps a failed provider preview available for retry", async () => {
  let reject!: (error: unknown) => void;
  actions.createProfile.mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }));
  await render(); await click(I18N.settings.addProfile); await previewProvider("customOpenAIASR");
  const confirmation = [...document.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.confirmAddProfile)!;
  await act(async () => { confirmation.click(); confirmation.click(); });
  expect(actions.createProfile).toHaveBeenCalledExactlyOnceWith("customOpenAIASR", providerDisplayName("customOpenAIASR"));
  expect(confirmation.disabled).toBe(true);
  await act(async () => { reject("synthetic-private-provider-failure"); });
  expect(document.querySelector(".provider-picker__preview h3")?.textContent).toBe(providerDisplayName("customOpenAIASR"));
  const dialog = document.querySelector('[role="alertdialog"], [role="dialog"]')!;
  expect(dialog.querySelector('.settings-toast[role="alert"]')?.textContent).toBe(I18N.settings.profileActionFailed);
  expect(dialog.querySelector(".settings-feedback")).toBeNull();
  expect(dialog.textContent).not.toContain("synthetic-private-provider-failure");
  expect(confirmation.disabled).toBe(false);
  const created: ServiceProfile = { id: "retry-created", provider: "customOpenAIASR", name: providerDisplayName("customOpenAIASR"), credentialState: "missing" };
  actions.createProfile.mockResolvedValueOnce({ ...settings, profiles: [...settings.profiles, created] });
  await click(I18N.settings.confirmAddProfile);
  expect(actions.createProfile).toHaveBeenCalledTimes(2);
  expect(actions.createProfile).toHaveBeenLastCalledWith("customOpenAIASR", providerDisplayName("customOpenAIASR"));
  expect(harness.host.querySelector(".provider-picker")).toBeNull();
});

it.each(["alibabaCloud", "customDashScopeASR", "customOpenAIASR"] as const)("checks %s recognition and translation separately and retains each stage's own outcome", async provider => {
  const configured: ServiceProfile = { ...profile, provider, credentialState: "present", speechCredentialState: "present", textCredentialState: "present", textTranslation: "deepLX" };
  vi.mocked(testProfileConnection).mockResolvedValueOnce({ credential: "present", service: "available", reason: null, elapsedMs: 123 })
    .mockResolvedValueOnce({ credential: "present", service: "unavailable", reason: "authenticationRejected", elapsedMs: 456 });
  await render({ ...settings, profiles: [configured] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const checks = [...harness.host.querySelectorAll<HTMLDivElement>(".connection-check")];
  expect(checks).toHaveLength(2);
  await click(I18N.settings.checkSpeechRecognition);
  expect(testProfileConnection).toHaveBeenNthCalledWith(1, profile.id, "speech");
  expect(checks[0].querySelector('[data-tone="success"]')?.textContent).toContain(diagnosticCopy().available);
  expect(checks[1].querySelector(".settings-feedback")).toBeNull();
  await click(I18N.settings.checkTextTranslation);
  expect(testProfileConnection).toHaveBeenNthCalledWith(2, profile.id, "text");
  expect(checks[0].querySelector('[data-tone="success"]')?.textContent).toContain(diagnosticCopy().available);
  expect(checks[0].querySelector('[data-tone="error"]')).toBeNull();
  expect(checks[1].querySelector('[data-tone="error"]')?.textContent).toContain(diagnosticCopy().reasons.authenticationRejected);
  expect(checks[1].querySelector('[data-tone="success"]')).toBeNull();
});

it("does not publish a late translation check into a subsequent recognition check", async () => {
  vi.useFakeTimers();
  let finishText!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  let finishSpeech!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  vi.mocked(testProfileConnection).mockImplementationOnce(() => new Promise(resolve => { finishText = resolve; }))
    .mockImplementationOnce(() => new Promise(resolve => { finishSpeech = resolve; }));
  await render({ ...settings, profiles: [{ ...profile, credentialState: "present", textTranslation: "deepLX" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.checkTextTranslation);
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  const checks = [...harness.host.querySelectorAll<HTMLDivElement>(".connection-check")];
  expect(checks[1].querySelector('[role="alert"]')?.textContent).toBe(I18N.settings.profileCheckTimedOut);
  await click(I18N.settings.checkSpeechRecognition);
  await act(async () => { finishText({ credential: "present", service: "available", reason: null, elapsedMs: 999 }); });
  expect(checks[0].querySelector(".settings-feedback")).toBeNull();
  expect(checks[0].querySelector("button")?.getAttribute("aria-busy")).toBe("true");
  expect(checks[1].querySelector('[role="alert"]')?.textContent).toBe(I18N.settings.profileCheckTimedOut);
  await act(async () => { finishSpeech({ credential: "present", service: "available", reason: null, elapsedMs: 100 }); });
  expect(checks[0].querySelector('[data-tone="success"]')?.textContent).toContain(diagnosticCopy().available);
  expect(checks[1].querySelector('[data-tone="success"]')).toBeNull();
  expect(testProfileConnection).toHaveBeenNthCalledWith(1, profile.id, "text");
  expect(testProfileConnection).toHaveBeenNthCalledWith(2, profile.id, "speech");
});

it("waits for required draft fields and checks them without saving while leaving recognition available", async () => {
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  await render({ ...settings, profiles: [{ ...profile, credentialState: "present", textTranslation: "deepLX" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.checkTextTranslation);
  const textCheck = harness.host.querySelector<HTMLDivElement>(".service-stage--translation .connection-check")!;
  expect(textCheck.querySelector('[data-tone="success"]')).not.toBeNull();
  const selector = harness.host.querySelector<HTMLButtonElement>('.service-stage--translation [role="combobox"]')!;
  await act(async () => selector.click());
  const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "DeepL")!;
  await act(async () => option.click());
  expect(textCheck.querySelector<HTMLButtonElement>("button.settings-button")!.disabled).toBe(true);
  expect(textCheck.querySelector(".settings-help-control__description")).toBeNull();
  expect(textCheck.querySelector(".settings-feedback")).toBeNull();
  await act(async () => textCheck.querySelector<HTMLButtonElement>("button.settings-button")!.click());
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith(profile.id, "text");
  await click(I18N.settings.checkSpeechRecognition);
  expect(testProfileConnection).toHaveBeenLastCalledWith(profile.id, "speech");
  expect(testProfileConnection).toHaveBeenCalledTimes(2);
  await change('input[id$="-token"]', "synthetic-draft-key");
  expect(textCheck.querySelector<HTMLButtonElement>("button.settings-button")!.disabled).toBe(false);
  await click(I18N.settings.checkTextTranslation);
  expect(testProfileConnection).toHaveBeenLastCalledWith(profile.id, "text", {
    kind: "alibabaTranslation", apiKey: "", textTranslation: "deepL", endpoint: "", token: "synthetic-draft-key", model: "",
  });
  expect(textCheck.querySelector('[data-tone="success"]')).not.toBeNull();
  await change('input[id$="-token"]', "synthetic-new-key");
  expect(textCheck.querySelector(".settings-feedback")).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it("releases a hung connection check after 30 seconds and ignores its late result during a manual retry", async () => {
  vi.useFakeTimers();
  let finishFirst!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  let finishRetry!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  vi.mocked(testProfileConnection).mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve; }))
    .mockImplementationOnce(() => new Promise((resolve) => { finishRetry = resolve; }));
  await render();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(diagnosticCopy().test);
  await act(async () => { await vi.advanceTimersByTimeAsync(29_999); });
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(true);
  await act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(harness.host.querySelector(".connection-check .settings-feedback")?.textContent).toBe(I18N.settings.profileCheckTimedOut);
  expect(harness.host.querySelector(".connection-check")?.textContent).not.toContain(diagnosticCopy().unavailable);
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(false);
  await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
  expect(testProfileConnection).toHaveBeenCalledOnce();
  await click(diagnosticCopy().test);
  await act(async () => { finishFirst({ credential: "present", service: "available", reason: null }); });
  expect(harness.host.querySelector(".connection-check .settings-feedback")).toBeNull();
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(true);
  await act(async () => { finishRetry({ credential: "present", service: "available", reason: null }); });
  expect(harness.host.querySelector(".connection-check .settings-feedback")?.textContent).toBe(diagnosticCopy().available);
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(false);
  expect(testProfileConnection).toHaveBeenCalledTimes(2);
});

it("guards repeated clicks synchronously and clears the deadline when the check finishes", async () => {
  vi.useFakeTimers();
  let finish!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  vi.mocked(testProfileConnection).mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  await render(); await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const button = harness.host.querySelector<HTMLButtonElement>(".connection-check button")!;
  await act(async () => { button.click(); button.click(); });
  expect(testProfileConnection).toHaveBeenCalledOnce();
  await act(async () => { finish({ credential: "present", service: "available", reason: null }); });
  await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
  expect(harness.host.querySelector(".connection-check .settings-feedback")?.textContent).toBe(diagnosticCopy().available);
  expect(testProfileConnection).toHaveBeenCalledOnce();
});

it("clears an old-route connection result without replacing an unsaved credential or name draft", async () => {
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  const snapshot = { ...settings, profiles: [{ ...profile, credentialState: "present" as const }] };
  await render(snapshot); await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(diagnosticCopy().test);
  expect(harness.host.querySelector(".connection-check .settings-feedback")?.textContent).toBe(diagnosticCopy().available);
  await change('.credential-panel input[type="password"]', "synthetic-unsaved-key");
  await change(".service-detail__name input", "Unsaved name");
  await render({ ...snapshot, networkProxy: { mode: "direct", url: null } });
  expect(harness.host.querySelector(".connection-check .settings-feedback")).toBeNull();
  expect(harness.host.querySelector<HTMLInputElement>('.credential-panel input[type="password"]')!.value).toBe("synthetic-unsaved-key");
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Unsaved name");
  expect(testProfileConnection).toHaveBeenCalledOnce();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it("rejects a late check from the old proxy and only checks the new route after a manual retry", async () => {
  let finish!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  vi.mocked(testProfileConnection).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce({ credential: "present", service: "available", reason: null });
  await render(); await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(diagnosticCopy().test);
  await render({ ...settings, networkProxy: { mode: "direct", url: null } });
  await act(async () => { finish({ credential: "present", service: "unavailable", reason: "unreachable" }); });
  expect(harness.host.querySelector(".connection-check .settings-feedback")).toBeNull();
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(false);
  expect(testProfileConnection).toHaveBeenCalledOnce();
  await click(diagnosticCopy().test);
  expect(harness.host.querySelector(".connection-check .settings-feedback")?.textContent).toBe(diagnosticCopy().available);
  expect(testProfileConnection).toHaveBeenCalledTimes(2);
});

it("releases a timed-out old-route check without claiming the new proxy timed out", async () => {
  vi.useFakeTimers(); vi.mocked(testProfileConnection).mockImplementation(() => new Promise(() => {}));
  await render(); await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(diagnosticCopy().test); await render({ ...settings, networkProxy: { mode: "direct", url: null } });
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  expect(harness.host.querySelector(".connection-check .settings-feedback")).toBeNull();
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(false);
  expect(testProfileConnection).toHaveBeenCalledOnce();
});

it.each(["en"] as const)("groups the service identity, credential state and existing actions without hiding them in %s", async (language) => {
  setStoredUiLanguage(language);
  await render({ ...settings, profiles: [{ ...profile, provider: "openAIRealtime", credentialState: "present" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const identity = harness.host.querySelector(".service-detail__identity")!;
  expect(identity.querySelector('.provider-icon[data-provider="openAIRealtime"]')).not.toBeNull();
  expect(identity.querySelector("h2")?.textContent).toBe(profile.name);
  expect(identity.querySelector(".service-detail__title .credential-badge")).toBeNull();
  expect(identity.querySelector(".service-detail__title .profile-active-badge")?.textContent).toBe(I18N.settings.activeProfile);
  expect(identity.querySelector(".service-detail__name-help .settings-help-control__description")?.textContent).toContain(I18N.settings.providerOpenAIDescription);
  expect(harness.host.querySelector(".credential-storage-help > span")?.textContent).toBe(I18N.settings.credentials);
  expect(identity.querySelector(".service-detail__copy > p")).toBeNull();
  expect(identity.querySelector(".service-language-support")).toBeNull();
  expect(harness.host.querySelector(".service-detail__configuration #translation-languages")).toBeNull();
  const connection = harness.host.querySelector(".service-detail__connection")!;
  expect(connection.querySelector(".connection-check")).not.toBeNull();
  expect(connection.querySelector(".credential-form button[type=submit]")).toBeNull();
  expect(connection.querySelector('input[type="password"]')).not.toBeNull();
  expect(connection.querySelector(".settings-advanced, details")).toBeNull();
  const integratedStage = connection.querySelector(".service-stage--integrated")!;
  expect(integratedStage.querySelector("h3")?.textContent).toBe(I18N.settings.voiceTranslation);
  expect(identity.querySelector('.provider-icon[data-provider="openAIRealtime"]')).not.toBeNull();
  expect(integratedStage.querySelector(".settings-help-control__description")?.textContent).toBe((await import(`../../../../lib/generated/providerCopy/${language}.ts`)).PROVIDER_COPY.speechTranslationModeHelp);
  expect(integratedStage.querySelector('.speech-translation-mode-settings [role="combobox"]')).not.toBeNull();
  expect(integratedStage.querySelector("p")).toBeNull();
  expect(harness.host.querySelector(".service-detail__name label")?.textContent).toBe(I18N.settings.profileName);
  expect(harness.host.querySelector(".service-detail__name")?.closest("details")).toBeNull();
  expect(harness.host.querySelector(".service-detail__save-name")).toBeNull();
  expect(harness.host.querySelector(".service-detail__configuration .credential-panel")).not.toBeNull();
  expect(harness.host.querySelector(".service-detail__actions")?.textContent).toContain(I18N.settings.deleteProfile);
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.deleteProfileAPIKey).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it.each(["en"] as const)("shows a default provider name once and keeps custom names distinct in %s", async (language) => {
  setStoredUiLanguage(language);
  const providerName = providerDisplayName("alibabaCloud");
  await renderList({ ...settings, profiles: [{ ...profile, name: providerName }, { ...profile, id: "custom", name: "Custom configuration" }] });
  const rows = [...harness.host.querySelectorAll(".service-row")];
  expect(rows[0].querySelector(".service-row__copy strong")?.textContent).toBe(providerName);
  expect(rows[0].querySelector(".service-row__provider")).toBeNull();
  expect(rows[1].querySelector(".service-row__copy strong")?.textContent).toBe("Custom configuration");
  expect(rows[1].querySelector(".service-row__provider")).toBeNull();
  expect(rows[1].querySelector(".provider-icon")?.getAttribute("data-provider")).toBe("alibabaCloud");
  expect(rows.some(row => !!row.querySelector(".service-row__copy small"))).toBe(false);
  expect(rows.every((row) => !!row.querySelector(".service-row__main") && !!row.querySelector(".service-row__edit"))).toBe(true);
  await renderList({ ...settings, profiles: [{ ...profile, name: providerName, textTranslation: "deepL" }] });
  expect(harness.host.querySelector(".service-row__provider")).toBeNull();
  expect(harness.host.querySelector(".service-row__translation")?.textContent).toContain("DeepL");
});

it("autosaves a name without a save button, stealing focus or touching a credential draft", async () => {
  vi.useFakeTimers();
  const snapshot = { ...settings, profiles: [{ ...profile, credentialState: "present" as const }] };
  actions.updateProfile.mockResolvedValue(snapshot);
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('input[type="password"]', "synthetic-replacement");
  const name = harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!;
  name.focus();
  await change(".service-detail__name input", "Other name · 空格 & (2)");
  expect(harness.host.querySelector(".service-detail__save-name")).toBeNull();
  await act(async () => vi.advanceTimersByTimeAsync(400));
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, "Other name · 空格 & (2)");
  expect(document.activeElement).toBe(name);
  expect(name.disabled).toBe(false);
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe("synthetic-replacement");
  expect(harness.host.querySelector('.settings-toast[role="status"]')).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it.each(["openAIRealtime", "volcanoEngine", "tencentCloud", "baiduTranslate"] as const)("makes supported %s languages directly selectable in the active service", async (provider) => {
  const snapshot = { ...settings, profiles: [{ ...profile, provider }] };
  await act(async () => harness.root.render(<ProfileLanguageSettings settings={snapshot} />));
  for (const [label, names] of [
    [I18N.settings.sourceLanguage, sourceLanguagesForSettings(snapshot).map(speechLanguageGuidance(snapshot).optionLabel)],
    [I18N.settings.translateTo, targetLanguagesForSettings(snapshot).map(language => targetLanguageOptionLabel(snapshot, language))],
  ] as const) {
    const picker = harness.host.querySelector<HTMLButtonElement>(`#translation-languages [role="combobox"][aria-label="${label}"]`)!;
    if (names.length === 1) {
      expect(picker.textContent).toBe(names[0]);
      expect(picker.disabled).toBe(true);
    } else {
      await act(async () => picker.click());
      expect([...document.querySelectorAll('[role="option"]')].map(option => option.textContent)).toEqual(names);
      await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    }
  }
  expect(harness.host.querySelector(".service-language-more")).toBeNull();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it.each(["deepL", "deepLX", "openAICompatible", "chatMock"] as const)("keeps %s choices scoped to the actual translation route", async (textTranslation) => {
  const snapshot = { ...settings, profiles: [{ ...profile, textTranslation }] };
  await act(async () => harness.root.render(<ProfileLanguageSettings settings={snapshot} />));
  const targets = targetLanguagesForSettings(snapshot).map(language => targetLanguageOptionLabel(snapshot, language));
  expect(harness.host.querySelectorAll("#translation-languages [role=combobox]")).toHaveLength(2);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(`#translation-languages [role="combobox"][aria-label="${I18N.settings.translateTo}"]`)!.click());
  expect([...document.querySelectorAll('[role="option"]')].map(option => option.textContent)).toEqual(targets);
  expect(targets).toContain(TARGET_LANGUAGE_DISPLAY_NAMES.fr);
  expect(testProfileConnection).not.toHaveBeenCalled();
});

it("does not edit the active service's global languages from another profile's detail", async () => {
  await render({ ...settings, profiles: [profile, { ...profile, id: "other", name: "Other", credentialState: "present" }] });
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  expect(harness.host.querySelector("#translation-languages")).toBeNull();
  expect(harness.host.querySelector(".service-detail__language-note")).toBeNull();
  expect(harness.host.querySelectorAll(".service-detail__quick-actions .settings-help-control__description")[0]?.textContent).toBe(I18N.settings.profileSwitchHelp);
  expect(harness.host.querySelector(".service-detail__quick-actions")?.textContent).toContain(I18N.settings.useProfile);
  expect(actions.saveSettings).not.toHaveBeenCalled();
});

it("keeps profile rename and delete actions reachable without opening another panel", async () => {
  const other = { ...profile, id: "other", name: "Other", credentialState: "present" as const };
  const snapshot = { ...settings, profiles: [{ ...profile, credentialState: "present" as const }, other] };
  actions.updateProfile.mockResolvedValue(snapshot);
  await render(snapshot);
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  await change(".service-detail__name input", "Renamed");
  await act(async () => { harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); });
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith("other", "Renamed");
  const management = harness.host.querySelector(".service-detail__actions")!;
  expect(harness.host.querySelector(".service-detail__quick-actions")!.textContent).toContain(I18N.settings.useProfile);
  expect(management.textContent).toContain(I18N.settings.deleteProfile);
  const deleteButton = [...management.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.deleteProfile)!;
  expect(deleteButton.classList.contains("settings-button--danger")).toBe(true);
  await click(I18N.settings.deleteProfile);
  expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(I18N.settings.deleteProfileConfirm("Other"));
  expect(document.querySelector('[role="alertdialog"] small')).toBeNull();
  expect(actions.deleteProfile).not.toHaveBeenCalled();
  await click(I18N.settings.cancel);
  expect(document.querySelector('[role="alertdialog"]')).toBeNull();
  expect(actions.deleteProfile).not.toHaveBeenCalled();
  actions.deleteProfile.mockResolvedValue({ ...snapshot, profiles: [snapshot.profiles[0]] });
  await click(I18N.settings.deleteProfile);
  await click(I18N.settings.confirmDelete);
  expect(actions.deleteProfile).toHaveBeenCalledExactlyOnceWith("other");
});

it("reveals an existing key in its original editable input without treating viewing as a replacement", async () => {
  const configured = { ...settings, profiles: [{ ...profile, provider: "openAIRealtime" as const, credentialState: "present" as const }] };
  await render(configured);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(profileRevealCredential).not.toHaveBeenCalled();
  vi.mocked(profileRevealCredential).mockResolvedValue("synthetic-stored-key");
  await click(I18N.settings.revealSavedCredential);
  expect(profileRevealCredential).toHaveBeenCalledExactlyOnceWith({ profileId: profile.id, field: "apiKey" });
  expect(harness.host.querySelector<HTMLInputElement>('.credential-form input')!.value).toBe("synthetic-stored-key");
  expect(harness.host.querySelector<HTMLInputElement>('.credential-form input')!.readOnly).toBe(false);
  expect(harness.host.querySelectorAll(".credential-form input")).toHaveLength(1);
  expect(harness.host.querySelector('.credential-form button[type="submit"]')).toBeNull();
  await act(() => window.dispatchEvent(new Event("blur")));
  expect(harness.host.querySelector('.credential-form input[type="text"]')).toBeNull();
  expect(harness.host.querySelector('.credential-form input[type="text"]')).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it.each(["credential_service_unavailable", "credential_store_access_denied", "credential_store_unavailable"])("retains unsaved Alibaba edits after %s and subsequent connection checks", async (error) => {
  actions.saveProfileCredentials.mockRejectedValue(error);
  await render();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('input[type="password"]', "synthetic-asr");
  await chooseCustomTranslation();
  await change('.service-stage--translation input[id$="-endpoint"]', "https://example.com/translate");
  await change('input[id$="-token"]', "synthetic-token");
  await submit();
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(harness.host.querySelector('.settings-feedback[data-tone="error"]')?.textContent).toBe(profileErrorMessage(error));

  for (const [credential, reason] of [["serviceUnavailable", "credentialsServiceUnavailable"], ["accessDenied", "credentialsAccessDenied"], ["missing", "credentialsMissing"]] as const) {
    vi.mocked(testProfileConnection).mockResolvedValue({ credential, service: "unavailable", reason });
    await click(diagnosticCopy("linux").test);
    expect(testProfileConnection).toHaveBeenLastCalledWith(profile.id, "speech", {
      kind: "alibabaTranslation", apiKey: "synthetic-asr", textTranslation: "followService", endpoint: "", token: "", model: "",
    });
    expect(harness.host.querySelector(".connection-check .settings-feedback")?.textContent).toBe(`${diagnosticCopy("linux").unavailable}: ${diagnosticCopy("linux").reasons[reason]}`);
    expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe("synthetic-asr");
    expect(harness.host.querySelector<HTMLInputElement>('input[id$="-token"]')!.value).toBe("synthetic-token");
    expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-endpoint"]')!.value).toBe("https://example.com/translate");
    expect(harness.host.querySelector('.service-stage--translation [role="combobox"]')!.textContent).toBe(I18N.settings.textTranslationCustom);
    expect(harness.host.querySelector("select")).toBeNull();
    expect(harness.host.querySelector<HTMLButtonElement>('.credential-form button[type="submit"]')!.disabled).toBe(false);
  }

  // A recoverable status refresh must also keep the existing write-only draft.
  await render({ ...settings, profiles: [{ ...profile, credentialState: "missing" }] });
  await submit();
  expect(actions.saveProfileCredentials).toHaveBeenLastCalledWith(profile.id, {
    kind: "alibabaTranslation", model: "", apiKey: "synthetic-asr", textTranslation: "deepLX",
    endpoint: "https://example.com/translate", token: "synthetic-token",
  });
  expect(actions.saveProfileCredentials).toHaveBeenCalledTimes(2);
  expect(harness.host.textContent).not.toContain("synthetic-asr");
  expect(harness.host.textContent).not.toContain("synthetic-token");
});

it("shows the same platform-aware storage guidance for other service profiles", async () => {
  await render({ ...settings, profiles: [{ ...profile, provider: "openAIRealtime" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector('.credential-unavailable[role="status"]')?.textContent).toBe(diagnosticCopy("linux").storage);
  expect(harness.host.querySelector(".credential-badge")?.getAttribute("aria-label")).toBe(I18N.settings.credentialUnavailable);
});

it("replaces generic storage guidance with the failed save error", async () => {
  await render({ ...settings, profiles: [{ ...profile, provider: "openAIRealtime" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('input[type="password"]', "synthetic-key");
  actions.saveProfileCredentials.mockRejectedValueOnce("credential_service_unavailable");
  await act(async () => harness.host.querySelector<HTMLFormElement>(".credential-form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(harness.host.textContent).toContain(profileErrorMessage("credential_service_unavailable"));
  expect(harness.host.querySelector('.credential-unavailable[role="status"]')).toBeNull();
});

it.each(["alibabaCloud", "openAIRealtime"] as const)("keeps an unsaved %s key visible when a connection check recovers stored credentials", async (provider) => {
  await render({ ...settings, profiles: [{ ...profile, provider }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('input[type="password"]', "synthetic-unsaved-replacement");
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();

  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  await click(diagnosticCopy("linux").test);
  // The native connection check also emits this recovered settings snapshot.
  const recovered = { ...settings, profiles: [{ ...profile, provider, credentialState: "present" as const }] };
  await render(recovered);
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe("synthetic-unsaved-replacement");
  expect(harness.host.querySelector<HTMLButtonElement>('.credential-form button[type="submit"]')!.disabled).toBe(false);

  actions.saveProfileCredentials.mockResolvedValue(recovered);
  actions.selectProfile.mockResolvedValue(recovered);
  await submit();
  expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(profile.id, provider === "alibabaCloud" ? {
    kind: "alibabaTranslation", model: "", apiKey: "synthetic-unsaved-replacement", textTranslation: "followService", endpoint: "", token: "",
  } : { kind: "apiKey", apiKey: "synthetic-unsaved-replacement" });
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')?.value ?? "").toBe("");
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe("");
});

it("clears a generic replacement draft before confirmed credential deletion", async () => {
  await render({ ...settings, profiles: [{ ...profile, provider: "openAIRealtime", credentialState: "present" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change('input[type="password"]', "synthetic-unsaved-replacement");
  await click(I18N.settings.deleteCredentials);
  actions.deleteProfileAPIKey.mockRejectedValue("credential_store_access_denied");
  await click(I18N.settings.confirmDelete);
  expect(actions.deleteProfileAPIKey).toHaveBeenCalledExactlyOnceWith(profile.id);
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')?.value ?? "").toBe("");
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe("");
  expect(harness.host.querySelector('.settings-toast[data-tone="error"]')?.textContent).toBe(profileErrorMessage("credential_store_access_denied"));
});

it("clears an active profile's previous check on session failure and discards its in-flight result", async () => {
  const configured = { ...settings, profiles: [{ ...profile, credentialState: "present" as const }] };
  await render(configured);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  await click(diagnosticCopy().test);
  expect(harness.host.querySelector('.connection-check [data-tone="success"]')?.textContent).toBe(diagnosticCopy().available);
  await render(configured, "error");
  expect(harness.host.querySelector(".connection-check .settings-feedback")).toBeNull();

  await render(configured);
  let complete!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  vi.mocked(testProfileConnection).mockImplementation(() => new Promise((resolve) => { complete = resolve; }));
  await click(diagnosticCopy().test);
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(true);
  await render(configured, "error");
  await act(async () => complete({ credential: "present", service: "available", reason: null }));
  expect(harness.host.querySelector(".connection-check .settings-feedback")).toBeNull();
  expect(harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.disabled).toBe(false);
  expect(testProfileConnection).toHaveBeenCalledTimes(2);
});

it("keeps an independent check for another profile when the active session fails", async () => {
  const configured = { ...settings, profiles: [
    { ...profile, credentialState: "present" as const },
    { ...profile, id: "other-synthetic", name: "Other service", credentialState: "present" as const },
  ] };
  await render(configured);
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null });
  await click(diagnosticCopy().test);
  await render(configured, "error");
  expect(harness.host.querySelector('.connection-check [data-tone="success"]')?.textContent).toBe(diagnosticCopy().available);
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith("other-synthetic", "speech");
});



it.each(["missing", "unavailable"] as const)("does not claim that the selected profile is in use when credentials are %s", async (credentialState) => {
  setStoredUiLanguage("zh");
  await render({ ...settings, profiles: [{ ...profile, credentialState }] });
  const status = harness.host.querySelector(".service-detail__status")!;
  expect(status.querySelector(".profile-active-badge")?.textContent).toBe(I18N.settings.currentProfile);
  expect(status.querySelector(".credential-badge")).not.toBeNull();
  expect(status.textContent).not.toContain(I18N.settings.activeProfile);
  expect(status.querySelector(".profile-active-badge svg")).toBeNull();
});

it.each(UI_LANGUAGES)("explains costs and verified Mac resources before the first service in %s", async language => {
  setStoredUiLanguage(language);
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Macintosh");
  let finish!: (value: typeof appleSupport) => void;
  vi.mocked(getAppleSpeechSupport).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  await render({ ...settings, profiles: [], activeProfileId: "" });
  const groupHelp = (id: string) => harness.host.querySelector(
    `[data-provider-group="${id}"] .provider-picker__group-heading .settings-help-control__description`,
  )?.textContent;
  expect(harness.host.querySelector(".provider-picker p")).toBeNull();
  expect(groupHelp("cloud")).toBe(I18N.settings.quickStartServiceBody);
  expect(groupHelp("local")).toBeUndefined();
  await act(async () => finish(appleSupport));
  expect(groupHelp("local")).toBe(I18N.settings.quickStartAppleBody);
  expect(harness.host.querySelector('[data-provider="appleSpeech"]')).not.toBeNull();
  expect(harness.host.querySelector('[data-provider="customOpenAIHttpASR"]')?.parentElement
    ?.querySelector(".settings-help-control__description")?.textContent).toBe(I18N.settings.customSpeechRequirementsOpenAIHttp);
  await previewProvider("appleSpeech");
  await click(I18N.settings.cancel);
  expect(actions.createProfile).not.toHaveBeenCalled();
  expect(prepareAppleSpeechLanguage).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it.each(["Linux", "Windows NT 10.0", "Macintosh"])("does not promise Apple or repeat first-use copy when adding a second service on %s", async agent => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(agent);
  if (agent === "Macintosh") vi.mocked(getAppleSpeechSupport).mockRejectedValueOnce(new Error("synthetic-failure"));
  await render({ ...settings, profiles: [], activeProfileId: "" });
  expect(harness.host.textContent).not.toContain(I18N.settings.quickStartAppleBody);
  expect(harness.host.textContent).not.toContain("synthetic-failure");
  await render();
  await click(I18N.settings.addProfile);
  for (const copy of [I18N.settings.quickStartServiceBody, I18N.settings.quickStartLocalBody, I18N.settings.quickStartAppleBody]) {
    expect(harness.host.textContent).not.toContain(copy);
  }
  expect(actions.createProfile).not.toHaveBeenCalled();
  expect(prepareAppleSpeechLanguage).not.toHaveBeenCalled();
});

it("reopens an existing keyless HTTP profile after cancelling Add without changing the default", async () => {
  const local: ServiceProfile = { id: "local", name: "Faster-Whisper", provider: "customOpenAIHttpASR",
    credentialState: "present", speechCredentialState: "present", textTranslation: "followService" };
  const endpoint = "http://127.0.0.1:8000/v1";
  vi.mocked(profileCredentialEditorState).mockResolvedValue({ savedFields: [], endpoint, model: "whisper-1" });
  const snapshot = { ...settings, profiles: [profile, local], activeProfileId: profile.id };
  await render(snapshot);
  await click(I18N.settings.addProfile);
  await previewProvider(local.provider);
  await click(I18N.settings.cancel);
  await click(I18N.settings.cancel);
  const row = [...harness.host.querySelectorAll(".service-row")].find(node => node.textContent?.includes(local.name))!;
  await act(async () => row.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")?.value).toBe(local.name);
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-speech-endpoint"]')?.value).toBe(endpoint);
  expect(harness.host.querySelector<HTMLInputElement>('input[id$="-speech-key"]')?.required).toBe(false);
  expect(testProfileConnection).not.toHaveBeenCalled();
  for (const action of Object.values(actions)) expect(action).not.toHaveBeenCalled();
});

it("reports an unreachable local HTTP recognizer without saving or activating it", async () => {
  const local: ServiceProfile = { id: "local", name: "Faster-Whisper", provider: "customOpenAIHttpASR",
    credentialState: "missing", speechCredentialState: "missing", textTranslation: "followService" };
  vi.mocked(testProfileConnection).mockResolvedValueOnce({ credential: "present", service: "unavailable", reason: "unreachable" });
  vi.mocked(profileCredentialEditorState).mockResolvedValue({ savedFields: [] });
  await render({ ...settings, profiles: [local], activeProfileId: local.id });
  await change('input[id$="-speech-endpoint"]', "http://127.0.0.1:8000/v1");
  const picker = harness.host.querySelector<HTMLButtonElement>(`button[role="combobox"][aria-label="${I18N.settings.customSpeechModel}"]`)!;
  await act(async () => picker.click());
  const custom = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.querySelector(".mimi-select__label")?.textContent === I18N.settings.speechCustomModel)!;
  await act(async () => custom.click());
  await change('input[id$="-speech-model"]', "whisper-1");
  expect(testProfileConnection).not.toHaveBeenCalled();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".connection-check button")!.click());
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith(local.id, "speech", expect.objectContaining({
    endpoint: "http://127.0.0.1:8000/v1", model: "whisper-1", apiKey: "",
  }));
  const message = harness.host.querySelector(".connection-check .settings-feedback")?.textContent;
  expect(message).toContain(diagnosticCopy().unavailable);
  expect(message).not.toBe(diagnosticCopy().available);
  for (const action of Object.values(actions)) expect(action).not.toHaveBeenCalled();
});
