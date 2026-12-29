// @vitest-environment happy-dom
import { SettingsToastRegion } from "../../feedback/SettingsToast";
import { act } from "react";
import { diagnosticCopy, profileErrorMessage } from "../../../../lib/providers/connectionDiagnostics";
import { I18N, providerDisplayName, setStoredUiLanguage } from "../../../../lib/i18n";
import { openAlibabaSetupPage, openServiceSetupPage, getAppleSpeechSupport, prepareAppleSpeechLanguage, profileCredentialEditorState, profileRevealCredential, testProfileConnection } from "../../../../lib/ipc";
import { serviceProviderGroups } from "../../../../lib/providers/providerCapabilities";
import { SOURCE_LANGUAGE_DISPLAY_NAMES } from "../../../../lib/types";
import { textTranslationDisplayName } from "../../../../lib/providers/textTranslationName";
import { ServiceProfiles } from "../ServiceProfiles";
import type { ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
import { expect, it, vi } from "vitest";
import { appleProfile, appleSettings, appleSupport, createServiceProfilesHarness, profile, settings } from "./serviceProfilesTestHarness";

const actions = vi.hoisted(() => ({
  createProfile: vi.fn(), duplicateProfile: vi.fn(), updateProfile: vi.fn(), selectProfile: vi.fn(),
  saveSettings: vi.fn(), deleteProfile: vi.fn(), saveProfileCredentials: vi.fn(), deleteProfileAPIKey: vi.fn(),
}));
const boot = vi.hoisted(() => ({ initializationStatus: "ready" as "ready" | "loading" | "error", initializationError: null as "timeout" | "unavailable" | null, init: vi.fn(), nativeSettings: null as SettingsSnapshot | null }));
vi.mock("../../../../lib/store", () => ({ useStore: (select: (state: typeof actions & typeof boot & { settings: { windowsAudioSource?: string }; session: { isActive: boolean; isPaused: boolean } }) => unknown) => select({ ...actions, ...boot, settings: boot.nativeSettings ?? { windowsAudioSource: "" }, session: { isActive: false, isPaused: false } }) }));
vi.mock("../../../../lib/ipc", () => ({ isTauri: false, openAlibabaSetupPage: vi.fn(), openTextTranslationSetupPage: vi.fn(), openServiceSetupPage: vi.fn(), getAppleSpeechSupport: vi.fn(), prepareAppleSpeechLanguage: vi.fn(), testProfileConnection: vi.fn(), profileRevealCredential: vi.fn(), profileCredentialEditorState: vi.fn(), setOverlayPointerCursor: vi.fn() }));

const harness = createServiceProfilesHarness(actions, boot);
const { render, renderList, clickRowAction, click, change, submit } = harness;

it.each([true, false])("saves a declaration and reports normalized recognition when event-first is %s", async eventFirst => {
  const custom: ServiceProfile = { ...profile, provider: "customDashScopeASR", textTranslation: "openAICompatible", customSpeechSourceLanguages: ["en", "fr"] };
  const before: SettingsSnapshot = { ...settings, profiles: [custom], sourceLanguage: "fr" };
  const after: SettingsSnapshot = { ...before, sourceLanguage: "auto", profiles: [{ ...custom, customSpeechSourceLanguages: ["en"] }] };
  let resolve!: (value: SettingsSnapshot) => void;
  actions.updateProfile.mockImplementationOnce(() => new Promise(value => { resolve = value; }));
  await render(before);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const button = (label: string) => [...harness.host.querySelectorAll<HTMLButtonElement>(".custom-speech-languages button")].find(item => item.textContent === label)!;
  await act(async () => button(I18N.settings.customSpeechLanguagesEdit).click());
  await act(async () => [...harness.host.querySelectorAll<HTMLButtonElement>(".custom-speech-languages__choices button")].find(item => item.textContent === "Frenchfr")!.click());
  await act(async () => button(I18N.settings.customSpeechLanguagesSave).click());
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(custom.id, undefined, { customSpeechSourceLanguages: ["en"] });
  if (eventFirst) await render(after);
  expect(harness.host.textContent).not.toContain(I18N.settings.recognitionLanguageAdjusted("French", I18N.settings.recognitionServiceDefault));
  await act(async () => resolve(after));
  if (!eventFirst) await render(after);
  expect(harness.host.textContent).toContain(I18N.settings.recognitionLanguageAdjusted("French", I18N.settings.recognitionServiceDefault));
  expect(harness.host.querySelector(".custom-speech-languages__expanded")).toBeNull();
  expect(harness.host.querySelector(".custom-speech-languages__summary")?.textContent).toBe(I18N.settings.customSpeechLanguagesCount(1));
});

it("keeps language declaration edits locked during an active session", async () => {
  const snapshot: SettingsSnapshot = { ...settings, profiles: [{ ...profile, provider: "customOpenAIASR" }] };
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await act(async () => harness.root.render(<><ServiceProfiles settings={snapshot} sessionIsActive={true} sessionStatusKind="listening" /><SettingsToastRegion /></>));
  expect(harness.host.querySelector<HTMLButtonElement>(".custom-speech-languages .settings-button")?.disabled).toBe(true);
  expect(actions.updateProfile).not.toHaveBeenCalled();
});

it.each([false, true])("switches saved services while live or paused without unlocking edits (paused=%s)", async paused => {
  const other = { ...profile, id: "other", name: "Other model", credentialState: "present" as const };
  const snapshot = { ...settings, profiles: [profile, other] };
  let finish!: (value: SettingsSnapshot) => void;
  actions.selectProfile.mockReturnValue(new Promise<SettingsSnapshot>(resolve => { finish = resolve; }));
  await act(async () => harness.root.render(<><ServiceProfiles settings={snapshot} sessionIsActive={!paused} sessionIsPaused={paused} sessionStatusKind="listening" /><SettingsToastRegion /></>));
  const choices = harness.host.querySelectorAll<HTMLButtonElement>(".service-row__use");
  expect(choices[1].disabled).toBe(false);
  const add = [...harness.host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent?.includes(I18N.settings.addProfile))!;
  expect(add.disabled).toBe(true);
  await act(async () => { choices[1].click(); choices[1].click(); });
  expect(actions.selectProfile).toHaveBeenCalledExactlyOnceWith(other.id);
  expect(choices[1].disabled).toBe(true);
  await act(async () => finish({ ...snapshot, activeProfileId: other.id }));
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-name-${profile.id}`)?.disabled).toBe(true);
});

it.each(["connecting", "stopping"] as const)("blocks service selection during %s", async status => {
  await act(async () => harness.root.render(<ServiceProfiles settings={{ ...settings, profiles: [profile, { ...profile, id: "other" }] }} sessionIsActive sessionStatusKind={status} />));
  for (const button of harness.host.querySelectorAll<HTMLButtonElement>(".service-row__use")) expect(button.disabled).toBe(true);
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it("keeps the current service and shows a sanitized recording restriction when switching fails", async () => {
  actions.selectProfile.mockRejectedValue("profile_switch_recording_requires_stop");
  await act(async () => harness.root.render(<><ServiceProfiles settings={{ ...settings, profiles: [profile, { ...profile, id: "other", credentialState: "present" }] }} sessionIsActive sessionStatusKind="listening" /><SettingsToastRegion /></>));
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__use")[1].click());
  expect(harness.host.querySelector('.service-row[data-active="true"]')).toBe(harness.host.querySelector(".service-row"));
  expect(harness.host.querySelector(".settings-toast")?.textContent).toContain(I18N.settings.profileSwitchRecordingRequiresStop);
  expect(harness.host.querySelectorAll<HTMLButtonElement>(".service-row__use")[1].disabled).toBe(false);
});


it("reports reconnect failure after the selected profile is already saved without a success toast", async () => {
  const other: ServiceProfile = { ...profile, id: "other", credentialState: "present" };
  const snapshot = { ...settings, profiles: [profile, other] };
  const saved = { ...snapshot, activeProfileId: other.id };
  const error = "audio3_error.setup.unsupported_language.UNSUPPORTED_LANGUAGE";
  let reject!: (reason: string) => void;
  actions.selectProfile.mockReturnValue(new Promise<SettingsSnapshot>((_resolve, failure) => { reject = failure; }));
  await act(async () => harness.root.render(<><ServiceProfiles settings={snapshot} sessionIsActive sessionStatusKind="listening" /><SettingsToastRegion /></>));
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__use")[1].click());
  await render(saved, "error");
  await act(async () => reject(error));
  expect(harness.host.querySelector('.service-row[data-active="true"]')).toBe(harness.host.querySelectorAll(".service-row")[1]);
  expect(harness.host.querySelector('.settings-toast[data-tone="error"]')?.textContent).toContain(profileErrorMessage(error));
  expect(harness.host.querySelector('.settings-toast[data-tone="success"]')).toBeNull();
  expect(harness.host.textContent).not.toContain(error);
  expect(actions.selectProfile).toHaveBeenCalledExactlyOnceWith(other.id);
});

it("opens and focuses the active Apple resource editor from another profile without selecting or downloading anything", async () => {
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  const snapshot = { ...appleSettings(), profiles: [profile, appleProfile] };
  const show = async (request: number, visible = true) => act(async () => harness.root.render(
    <ServiceProfiles settings={snapshot} sessionIsActive={false} visible={visible} appleResourcesRequest={request} />,
  ));
  await show(0);
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-row[data-active="false"] .service-row__edit')!.click());
  expect(harness.host.querySelector(".service-detail__title")?.textContent).toContain(profile.name);
  await show(1);
  const resources = harness.host.querySelector<HTMLElement>("#apple-speech-resources")!;
  expect(resources).not.toBeNull();
  expect(harness.host.querySelector(".service-detail__title")?.textContent).toContain(appleProfile.name);
  expect(document.activeElement).toBe(resources);
  expect(resources.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
  await click(I18N.settings.backToServices);
  await show(1);
  expect(harness.host.querySelector(".service-detail")).toBeNull();
  await show(2, false);
  expect(harness.host.querySelector(".service-detail")).toBeNull();
  await show(2);
  expect(document.activeElement).toBe(harness.host.querySelector("#apple-speech-resources"));
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(actions.saveSettings).not.toHaveBeenCalled();
  expect(prepareAppleSpeechLanguage).not.toHaveBeenCalled();
});

it.each([false, true])("waits for preparation without reviving a cancelled resource intent (cancelled=%s)", async cancelled => {
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  const otherApple = { ...appleProfile, id: "other-apple", name: "Other Apple" };
  const snapshot = { ...appleSettings(), profiles: [appleProfile, otherApple] };
  const show = async (request: number) => act(async () => harness.root.render(
    <ServiceProfiles settings={snapshot} sessionIsActive={false} appleResourcesRequest={request} />,
  ));
  let prepared!: (value: typeof appleSupport) => void;
  vi.mocked(prepareAppleSpeechLanguage).mockReturnValue(new Promise(resolve => { prepared = resolve; }));
  await show(0);
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  await click(I18N.settings.appleSpeechDownloadAndUse);
  await show(1);
  expect(harness.host.querySelector(".service-detail__title")?.textContent).toContain(otherApple.name);
  if (cancelled) await show(0);
  await act(async () => prepared({ ...appleSupport, languages: appleSupport.languages.map(item => ({ ...item, installed: true, status: "installed" as const })) }));
  expect(harness.host.querySelector(".service-detail__title")?.textContent).toContain(cancelled ? otherApple.name : appleProfile.name);
  if (!cancelled) expect(document.activeElement).toBe(harness.host.querySelector("#apple-speech-resources"));
  expect(prepareAppleSpeechLanguage).toHaveBeenCalledOnce();
});

it("waits for initialized Apple settings and does not revive a resource intent received for a non-Apple profile", async () => {
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  const show = async (snapshot: SettingsSnapshot, request: number) => act(async () => harness.root.render(
    <ServiceProfiles settings={snapshot} sessionIsActive={false} appleResourcesRequest={request} />,
  ));
  boot.initializationStatus = "loading";
  await show(settings, 1);
  expect(harness.host.querySelector("#apple-speech-resources")).toBeNull();
  boot.initializationStatus = "ready";
  await show(appleSettings(), 1);
  expect(document.activeElement).toBe(harness.host.querySelector("#apple-speech-resources"));
  await show(settings, 2);
  await show(appleSettings(), 2);
  const scroller = vi.mocked(Element.prototype.scrollIntoView);
  scroller.mockClear();
  await act(async () => document.body.focus());
  await show(appleSettings(), 2);
  expect(scroller).not.toHaveBeenCalled();
});


it("checks the displayed Apple language on an inactive profile without saving it", async () => {
  const readySupport = { ...appleSupport, languages: appleSupport.languages.map(language => ({ ...language, installed: true, status: "installed" as const })) };
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(readySupport);
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null, elapsedMs: 95 });
  await render({ ...settings, profiles: [profile, appleProfile], sourceLanguage: "auto" });
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  await click(I18N.settings.checkSpeechRecognition);
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith(appleProfile.id, "speech", undefined, "en");
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(actions.saveSettings).not.toHaveBeenCalled();
  expect(harness.host.querySelector(".connection-check__elapsed")?.textContent).toContain("95 ms");
  await act(async () => harness.host.querySelector<HTMLButtonElement>(`[role="combobox"][aria-label="${I18N.settings.sourceLanguage}"]`)!.click());
  await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === SOURCE_LANGUAGE_DISPLAY_NAMES.ja)!.click());
  expect(harness.host.querySelector(".connection-check__elapsed")).toBeNull();
  await click(I18N.settings.checkSpeechRecognition);
  expect(testProfileConnection).toHaveBeenLastCalledWith(appleProfile.id, "speech", undefined, "ja");
});

it("applies an inactive Apple profile and selected language in one action and surfaces failure", async () => {
  vi.mocked(getAppleSpeechSupport).mockResolvedValue({ ...appleSupport, languages: appleSupport.languages.map(language => ({ ...language, installed: true, status: "installed" as const })) });
  actions.selectProfile.mockRejectedValue(new Error("apple_speech_assets_missing"));
  await render({ ...settings, profiles: [profile, appleProfile], sourceLanguage: "en" });
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  await click(I18N.settings.appleSpeechUseLanguage);
  expect(actions.selectProfile).toHaveBeenCalledExactlyOnceWith(appleProfile.id, "en");
  expect(actions.saveSettings).not.toHaveBeenCalled();
  expect(document.body.textContent).toContain(I18N.settings.appleSpeechAssetsMissing);
  expect(harness.host.querySelector<HTMLButtonElement>(`[role="combobox"][aria-label="${I18N.settings.sourceLanguage}"]`)!.disabled).toBe(false);
});

it("opens the current configuration instead of the previously viewed editor on every navigation request", async () => {
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  const current = { ...profile, id: "current", name: "Current configuration", credentialState: "present" as const };
  const other = { ...profile, id: "other", name: "Another configuration", credentialState: "present" as const };
  const snapshot = { ...settings, profiles: [current, other], activeProfileId: current.id };
  await render(snapshot);
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(other.name);
  const navigate = async (request: number) => act(async () => harness.root.render(<><ServiceProfiles settings={snapshot} sessionIsActive={true} sessionStatusKind="listening" profileEditorRequest={request} /><SettingsToastRegion /></>));
  await navigate(1);
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(current.name);
  expect(document.activeElement).toBe(harness.host.querySelector(".service-detail h2"));
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-name-${current.id}`)?.disabled).toBe(true);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-back")!.click());
  expect(harness.host.querySelector(".service-detail")).toBeNull();
  await navigate(2);
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(current.name);
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it("waits for settings initialization before consuming a current-configuration navigation request", async () => {
  boot.initializationStatus = "loading";
  const draw = () => harness.root.render(<ServiceProfiles settings={settings} sessionIsActive={false} profileEditorRequest={1} />);
  await act(async () => draw());
  expect(harness.host.querySelector(".service-detail")).toBeNull();
  boot.initializationStatus = "ready";
  await act(async () => draw());
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(profile.name);
});

it.each([true, false])("defers current-configuration navigation until a pending save ends, keeping a failed draft when success=%s", async success => {
  const current = { ...profile, id: "current", name: "Current", credentialState: "present" as const };
  const other: ServiceProfile = { ...profile, id: "other", name: "Other", provider: "customDashScopeASR", textTranslation: "openAICompatible", customSpeechSourceLanguages: ["en", "fr"] };
  const snapshot = { ...settings, profiles: [current, other], activeProfileId: current.id };
  let resolve!: (value: SettingsSnapshot) => void, reject!: (error: Error) => void;
  actions.updateProfile.mockImplementationOnce(() => new Promise((done, failed) => { resolve = done; reject = failed; }));
  await render(snapshot);
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  const declarationButton = (label: string) => [...harness.host.querySelectorAll<HTMLButtonElement>(".custom-speech-languages button")].find(item => item.textContent === label)!;
  await act(async () => declarationButton(I18N.settings.customSpeechLanguagesEdit).click());
  await act(async () => [...harness.host.querySelectorAll<HTMLButtonElement>(".custom-speech-languages__choices button")].find(item => item.textContent === "Frenchfr")!.click());
  await act(async () => declarationButton(I18N.settings.customSpeechLanguagesSave).click());
  const navigate = (request: number) => harness.root.render(<><ServiceProfiles settings={snapshot} sessionIsActive={false} profileEditorRequest={request} /><SettingsToastRegion /></>);
  await act(async () => navigate(1));
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(other.name);
  await act(async () => success ? resolve(snapshot) : reject(new Error("synthetic save failure")));
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(success ? current.name : other.name);
  if (!success) {
    expect(harness.host.querySelector(".custom-speech-languages__expanded")).not.toBeNull();
    expect(harness.host.querySelector('.custom-speech-languages [role="alert"]')).not.toBeNull();
    await act(async () => navigate(2));
    expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(current.name);
  }
});


it("shows LiveTranslate as the single integrated opt-in mode and hides independent MT", async () => {
  const mode = "liveTranslate";
  const realtime: ServiceProfile = { ...profile, credentialState: "present", speechCredentialState: "present", alibabaRealtimeMode: mode, alibabaWorkspaceId: "test-workspace", textTranslation: "deepLX" };
  await render({ ...settings, profiles: [realtime] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector(".alibaba-realtime-settings")?.textContent).toContain("Simultaneous translation");
  expect(harness.host.querySelector(".service-stage--translation")).toBeNull();
  expect(harness.host.querySelector(".service-proxies")?.textContent).not.toContain(I18N.settings.textTranslationLabel);
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-workspace-${profile.id}`)?.value).toBe("test-workspace");
  expect(actions.updateProfile).not.toHaveBeenCalled();
});

it.each(["", "https://ws.ap-southeast-1.maas.aliyuncs.com"])("requires a workspace only without an endpoint (%s)", async speechEndpointOverride => {
  const ready = { ...profile, speechEndpointOverride, credentialState: "present" as const };
  await render({ ...settings, profiles: [ready] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const select = harness.host.querySelector<HTMLButtonElement>('.alibaba-realtime-settings [role="combobox"]')!;
  await act(async () => select.click());
  const live = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.querySelector(".mimi-select__label")?.textContent === "Simultaneous translation")!;
  await act(async () => live.click());
  const save = [...harness.host.querySelectorAll<HTMLButtonElement>('.alibaba-realtime-settings button')].find(node => node.textContent === "Save")!;
  expect(save.disabled).toBe(!speechEndpointOverride);
  expect(actions.updateProfile).not.toHaveBeenCalled();
  const alibabaWorkspaceId = speechEndpointOverride ? "" : "test-workspace";
  if (alibabaWorkspaceId) await change(`#profile-workspace-${profile.id}`, alibabaWorkspaceId);
  actions.updateProfile.mockResolvedValue({ ...settings, profiles: [{ ...ready, alibabaRealtimeMode: "liveTranslate", alibabaWorkspaceId }] });
  await act(async () => save.click());
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, undefined, { alibabaRealtimeMode: "liveTranslate", alibabaWorkspaceId });
});


it("retains a failed realtime workspace edit for retry and hides provider errors", async () => {
  const realtime: ServiceProfile = { ...profile, credentialState: "present", alibabaRealtimeMode: "liveTranslate", alibabaWorkspaceId: "saved-workspace" };
  await render({ ...settings, profiles: [realtime] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await change(`#profile-workspace-${profile.id}`, "edited-workspace");
  actions.updateProfile.mockRejectedValueOnce(new Error("private-provider-detail"));
  const save = () => [...harness.host.querySelectorAll<HTMLButtonElement>('.alibaba-realtime-settings button')].find(node => node.textContent === "Save")!;
  await act(async () => save().click());
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-workspace-${profile.id}`)?.value).toBe("edited-workspace");
  expect(harness.host.querySelector('.alibaba-realtime-settings [role="alert"]')?.textContent).toContain("Check the workspace ID");
  expect(document.body.textContent).not.toContain("private-provider-detail");
  actions.updateProfile.mockResolvedValue({ ...settings, profiles: [{ ...realtime, alibabaWorkspaceId: "edited-workspace" }] });
  await act(async () => save().click());
  expect(actions.updateProfile).toHaveBeenCalledTimes(2);
});

it.each([false, true])("blocks realtime mode edits during active or paused subtitles (paused=%s)", async paused => {
  const realtime: ServiceProfile = { ...profile, credentialState: "present", alibabaRealtimeMode: "liveTranslate", alibabaWorkspaceId: "saved-workspace" };
  await act(async () => harness.root.render(<ServiceProfiles settings={{ ...settings, profiles: [realtime] }} sessionIsActive={!paused} sessionIsPaused={paused} profileEditorRequest={1} />));
  expect(harness.host.querySelector<HTMLButtonElement>('.alibaba-realtime-settings [role="combobox"]')?.disabled).toBe(true);
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-workspace-${profile.id}`)?.disabled).toBe(true);
  expect(actions.updateProfile).not.toHaveBeenCalled();
});


it("keeps Alibaba configuration links next to their controls without provider requests", async () => {
  const realtime: ServiceProfile = { ...profile, credentialState: "present", speechCredentialState: "present", alibabaRealtimeMode: "liveTranslate", alibabaWorkspaceId: "saved-workspace" };
  await render({ ...settings, profiles: [realtime] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(openAlibabaSetupPage).not.toHaveBeenCalled();
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.alibaba-realtime-settings .settings-field:not(.service-stage__selector) .alibaba-setup-link')!.click());
  expect(openAlibabaSetupPage).toHaveBeenLastCalledWith("workspace");
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.credential-panel .alibaba-setup-control .alibaba-setup-link')!.click());
  expect(openAlibabaSetupPage).toHaveBeenLastCalledWith("apiKey");
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(actions.updateProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});


it.each(["", "https://ws.ap-southeast-1.maas.aliyuncs.com"])("gates LiveTranslate selection and diagnostics on the saved endpoint (%s)", async speechEndpointOverride => {
  const liveProfile: ServiceProfile = { ...profile, speechEndpointOverride, credentialState: "present", alibabaRealtimeMode: "liveTranslate", alibabaWorkspaceId: "" };
  await render({ ...settings, activeProfileId: "other", profiles: [liveProfile, { ...liveProfile, id: "other", alibabaRealtimeMode: "disabled" }] });
  expect(harness.host.querySelector<HTMLButtonElement>('.service-row[data-active="false"] .service-row__use')?.disabled).toBe(!speechEndpointOverride);
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-row[data-active="false"] .service-row__edit')!.click());
  expect([...harness.host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.checkSpeechRecognition)?.disabled).toBe(!speechEndpointOverride);
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it.each(["alibabaCloud", "googleGeminiLive"] as const)("saves a replacement for an inactive configured %s profile without selecting it", async provider => {
  const other = { ...profile, id: "other", name: "Other", provider, credentialState: "present" as const, speechCredentialState: "present" as const };
  const snapshot = { ...settings, profiles: [profile, other] };
  actions.saveProfileCredentials.mockResolvedValue(snapshot);
  await render(snapshot);
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  expect(profileRevealCredential).not.toHaveBeenCalled();
  await change('input[type="password"]', "synthetic-replacement");
  await submit();
  expect(actions.saveProfileCredentials).toHaveBeenCalledOnce();
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe("");
});


it("enters details at the top and returns to the original list position and action", async () => {
  harness.host.className = "settings-console__scroll";
  await renderList();
  harness.host.scrollTop = 640;
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.scrollTop).toBe(0);
  expect(document.activeElement).toBe(harness.host.querySelector(".service-detail h2"));
  harness.host.scrollTop = 480;
  // A metadata refresh must not interrupt reading the editor.
  await renderList({ ...settings, profiles: [{ ...profile, name: "Renamed configuration" }] });
  expect(harness.host.scrollTop).toBe(480);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-back")!.click());
  expect(harness.host.scrollTop).toBe(640);
  expect(document.activeElement).toBe(harness.host.querySelector(".service-row__edit"));
});

it("opens the provider picker at the top, keeps modal cancellation in place and restores the editor on cancel", async () => {
  harness.host.className = "settings-console__scroll";
  await render();
  harness.host.scrollTop = 360;
  await act(async () => harness.host.querySelector<HTMLButtonElement>("#service-add-profile")!.click());
  expect(harness.host.scrollTop).toBe(0);
  expect(document.activeElement).toBe(harness.host.querySelector("[data-service-page-heading]"));
  harness.host.scrollTop = 220;
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.provider-option[data-provider="tencentCloud"]')!.click());
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  await act(async () => document.querySelector('[role="dialog"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  expect(harness.host.scrollTop).toBe(220);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".provider-picker__heading button.settings-link")!.click());
  expect(harness.host.scrollTop).toBe(360);
  expect(document.activeElement).toBe(harness.host.querySelector("#service-add-profile"));
});


it("clears list operation feedback when explicitly navigating into an editor", async () => {
  actions.duplicateProfile.mockRejectedValue(new Error("synthetic failure"));
  await renderList();
  await clickRowAction("duplicate");
  expect(harness.host.querySelector('.settings-toast[role="alert"]')).not.toBeNull();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector(".settings-toast")).toBeNull();
});


it.each(["present", "missing"] as const)("opens the sole %s configuration directly without reading secrets or changing it", async credentialState => {
  await render({ ...settings, profiles: [{ ...profile, credentialState }] });
  expect(harness.host.querySelector(".service-rows")).toBeNull();
  expect(harness.host.querySelector(".service-back")).toBeNull();
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe(profile.name);
  expect(harness.host.querySelector<HTMLButtonElement>("#service-add-profile")!.disabled).toBe(false);
  expect(profileRevealCredential).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(actions.updateProfile).not.toHaveBeenCalled();
});

it("opens the sole profile when settings finish loading and after deleting its last peer", async () => {
  boot.initializationStatus = "loading";
  await render({ ...settings, profiles: [] });
  boot.initializationStatus = "ready";
  await render();
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe(profile.name);
  await renderList();
  await click(I18N.settings.backToServices);
  await render({ ...settings, profiles: [{ ...profile, id: "remaining", name: "Remaining" }], activeProfileId: "remaining" });
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Remaining");
  expect(harness.host.querySelector(".service-back")).toBeNull();
});

it("preserves an unsaved replacement and its editor when adding is cancelled or a second profile arrives", async () => {
  harness.host.className = "settings-console__scroll";
  await render();
  await change('input[type="password"]', "synthetic-unsaved-replacement");
  const editor = harness.host.querySelector(".service-detail");
  harness.host.scrollTop = 320;
  await click(I18N.settings.addProfile);
  expect(harness.host.querySelector(".service-detail")!.hasAttribute("hidden")).toBe(true);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".provider-picker__heading button.settings-link")!.click());
  expect(harness.host.scrollTop).toBe(320);
  expect(document.activeElement).toBe(harness.host.querySelector("#service-add-profile"));
  expect(harness.host.querySelector(".service-detail")).toBe(editor);
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe("synthetic-unsaved-replacement");
  await renderList();
  expect(harness.host.querySelector(".service-detail")).toBe(editor);
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe("synthetic-unsaved-replacement");
  expect(harness.host.querySelector(".service-back")).not.toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});


it("hides a revealed saved key when opening Add and does not reveal it again on cancel", async () => {
  await render({ ...settings, profiles: [{ ...profile, provider: "openAIRealtime", credentialState: "present" }] });
  vi.mocked(profileRevealCredential).mockResolvedValue("synthetic-stored-key");
  await click(I18N.settings.revealSavedCredential);
  expect(harness.host.querySelector<HTMLInputElement>(".credential-form input")!.value).toBe("synthetic-stored-key");
  await click(I18N.settings.addProfile);
  expect(harness.host.querySelector<HTMLInputElement>(".credential-form input")!.value).toBe("");
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".provider-picker__heading button.settings-link")!.click());
  expect(harness.host.querySelector<HTMLInputElement>(".credential-form input")!.value).toBe("");
  expect(harness.host.querySelector<HTMLInputElement>(".credential-form input")!.type).toBe("password");
  expect(profileRevealCredential).toHaveBeenCalledOnce();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});


it("keeps first-time setup available after failed creation and restores the chosen service on cancellation", async () => {
  actions.createProfile.mockRejectedValue("synthetic-private-create-error");
  await render({ ...settings, profiles: [], activeProfileId: "" });
  const option = harness.host.querySelector<HTMLButtonElement>('.provider-option[data-provider="alibabaCloud"]')!;
  option.focus();
  await act(async () => option.click());
  await click(I18N.settings.confirmAddProfile);
  expect(actions.createProfile).toHaveBeenCalledOnce();
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  expect(document.body.textContent).not.toContain("synthetic-private-create-error");
  await click(I18N.settings.cancel);
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(document.activeElement).toBe(option);
  expect(harness.host.querySelectorAll(".provider-option")).toHaveLength(serviceProviderGroups().flatMap(group => group.providers).length);
  expect(harness.host.querySelector(".service-detail")).toBeNull();
  expect(harness.host.querySelector(".provider-picker__heading button.settings-link")).toBeNull();
});

it("keeps legacy xAI Voice until explicitly switched and then shows the shared text-service selector", async () => {
  const xai: ServiceProfile = { id: "xai", name: "xAI", provider: "xAIRealtime", credentialState: "present" };
  const snapshot = { ...settings, profiles: [xai], activeProfileId: xai.id };
  actions.updateProfile.mockResolvedValue({ ...snapshot, profiles: [{ ...xai, xaiSpeechMode: "asrMt", textTranslation: "xAI" }] });
  await render(snapshot);
  expect(harness.host.querySelector('.xai-speech-settings [role="combobox"]')?.textContent).toBe("Grok Voice");
  expect(harness.host.querySelector('.service-stage--translation')).toBeNull();
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.xai-speech-settings [role="combobox"]')!.click());
  await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "Streaming speech recognition (ASR)")!.click());
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(xai.id, undefined, { xaiSpeechMode: "asrMt" });
  await render({ ...snapshot, profiles: [{ ...xai, xaiSpeechMode: "asrMt", textTranslation: "xAI", speechCredentialState: "present", textCredentialState: "present" }] });
  expect(harness.host.querySelector('.service-stage--translation [role="combobox"]')?.textContent).toBe("xAI Grok");
  expect(harness.host.querySelector('#profile-xai-model-xai')).toBeNull();
  expect(harness.host.querySelectorAll('.connection-check button')).toHaveLength(2);
  expect(harness.host.querySelectorAll('.service-proxies .network-proxy-form')).toHaveLength(2);
});

it("checks xAI recognition with only the speech draft and saves independent text model/key only on explicit submit", async () => {
  vi.useFakeTimers();
  const xai: ServiceProfile = { id: "xai", name: "xAI", provider: "xAIRealtime", credentialState: "present", speechCredentialState: "present", textCredentialState: "present", xaiSpeechMode: "asrMt", textTranslation: "xAI" };
  vi.mocked(profileCredentialEditorState).mockImplementation(async request => request.textTranslation
    ? { savedFields: ["token"], model: "grok-4.3" } : { savedFields: ["apiKey"] });
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null, elapsedMs: 90 });
  const snapshot = { ...settings, profiles: [xai], activeProfileId: xai.id };
  actions.saveProfileCredentials.mockResolvedValue(snapshot);
  actions.selectProfile.mockResolvedValue(snapshot);
  await render(snapshot);
  await change('#profile-api-key-xai-apiKey', "synthetic-speech-draft");
  await click(I18N.settings.checkSpeechRecognition);
  expect(testProfileConnection).toHaveBeenLastCalledWith(xai.id, "speech", { kind: "apiKey", apiKey: "synthetic-speech-draft" });
  await change('#profile-api-key-xai-text-model', "custom-text-model");
  await change('#profile-api-key-xai-text-token', "synthetic-text-key");
  await act(async () => vi.advanceTimersByTimeAsync(500));
  expect(actions.updateProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  await click(I18N.settings.checkTextTranslation);
  expect(testProfileConnection).toHaveBeenLastCalledWith(xai.id, "text", { kind: "alibabaTranslation", apiKey: "", textTranslation: "xAI", endpoint: "", model: "custom-text-model", token: "synthetic-text-key" });
  await click(I18N.settings.saveTranslationConfiguration);
  expect(actions.saveProfileCredentials).toHaveBeenLastCalledWith(xai.id, { kind: "alibabaTranslation", apiKey: "", textTranslation: "xAI", endpoint: "", model: "custom-text-model", token: "synthetic-text-key" });
});

it("does not bind xAI ASR to Grok and lets other recognition select Grok in the same editor", async () => {
  for (const provider of ["xAIRealtime", "customOpenAIASR"] as const) {
    const current: ServiceProfile = { id: provider, name: provider, provider, credentialState: "present", speechCredentialState: "present", textCredentialState: "present", xaiSpeechMode: provider === "xAIRealtime" ? "asrMt" : undefined, textTranslation: "deepL" };
    await render({ ...settings, profiles: [current], activeProfileId: current.id });
    await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stage--translation [role="combobox"]')!.click());
    expect([...document.querySelectorAll('[role="option"]')].map(node => node.textContent)).toContain("xAI Grok");
    expect([...document.querySelectorAll('[role="option"]')].map(node => node.getAttribute('data-value'))).not.toContain("voice");
    await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "xAI Grok")!.click());
    expect(harness.host.querySelector<HTMLInputElement>('.service-stage--translation input[id$="-model"]')?.value).toBe("grok-4.3");
    expect(harness.host.querySelector('.service-stage--translation input[id$="-endpoint"]')).toBeNull();
    expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  }
});

it("retains independent Grok drafts on rejected saves and shows the error beside the configuration", async () => {
  const xai: ServiceProfile = { id: "xai", name: "xAI", provider: "xAIRealtime", credentialState: "missing", speechCredentialState: "present", textCredentialState: "missing", xaiSpeechMode: "asrMt", textTranslation: "xAI" };
  vi.mocked(profileCredentialEditorState).mockImplementation(async request => request.textTranslation ? { savedFields: [], model: "grok-4.3" } : { savedFields: ["apiKey"] });
  actions.saveProfileCredentials.mockRejectedValue("credential_store_unavailable");
  await render({ ...settings, profiles: [xai], activeProfileId: xai.id });
  await change('#profile-api-key-xai-text-model', "custom-text-model");
  await change('#profile-api-key-xai-text-token', "synthetic-text-draft");
  await click(I18N.settings.saveTranslationConfiguration);
  expect(harness.host.querySelector<HTMLInputElement>('#profile-api-key-xai-text-model')?.value).toBe("custom-text-model");
  expect(harness.host.querySelector<HTMLInputElement>('#profile-api-key-xai-text-token')?.value).toBe("synthetic-text-draft");
  expect(harness.host.querySelector('[role="alert"]')?.textContent).toContain(diagnosticCopy().storage);
  expect(actions.selectProfile).not.toHaveBeenCalled();
});


it.each(["en", "zh"] as const)("keeps xAI recognition identity in every independent translation description in %s", async language => {
  setStoredUiLanguage(language);
  for (const route of ["deepL", "deepLX", "chatMock", "openAICompatible", "xAI", "followService"] as const) {
    const xai: ServiceProfile = { id: "xai", name: "xAI", provider: "xAIRealtime", credentialState: "present", speechCredentialState: "present", textCredentialState: "present", xaiSpeechMode: "asrMt", textTranslation: route };
    await render({ ...settings, profiles: [xai], activeProfileId: xai.id });
    const description = harness.host.querySelector('.service-detail__name-help .settings-help-control__description')?.textContent;
    expect(description).toContain(`${I18N.settings.speechRecognition}: ${providerDisplayName("xAIRealtime")}`);
    expect(description).toContain(I18N.settings.customSpeechTranslationHelp);
    expect(description).not.toContain(I18N.settings.deepLChain);
    expect(description).not.toContain(I18N.settings.deepLXChain);
    expect(description).not.toContain(I18N.settings.openAICompatibleChain);
    expect(description).toContain(`${I18N.settings.textTranslationLabel}: ${route === "followService" ? I18N.settings.customSpeechNoTranslation : textTranslationDisplayName(xai)}`);
    const voice = { ...xai, xaiSpeechMode: "voice" as const };
    await render({ ...settings, profiles: [voice], activeProfileId: voice.id });
    expect(harness.host.querySelector('.service-detail__name-help .settings-help-control__description')?.textContent).toBe(I18N.settings.providerXAIDescription);
  }
});

it.each(["openAIRealtime", "googleGeminiLive", "azureOpenAIRealtime"] as const)("defaults %s to simultaneous and preserves its independent translator through mode switches", async provider => {
  const current: ServiceProfile = { id: provider, name: provider, provider, credentialState: "present", speechCredentialState: "present", textCredentialState: "present", textTranslation: "deepL" };
  const snapshot = { ...settings, profiles: [current], activeProfileId: current.id };
  actions.updateProfile.mockImplementation(async (_id, _name, options) => ({ ...snapshot, profiles: [{ ...current, ...options }] }));
  await render(snapshot);
  expect(harness.host.querySelector('.speech-translation-mode-settings [role="combobox"]')?.textContent).toBe("Simultaneous translation");
  expect(harness.host.querySelector('.service-stage--translation')).toBeNull();
  expect(harness.host.querySelectorAll('.service-proxies .network-proxy-form')).toHaveLength(1);
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.speech-translation-mode-settings [role="combobox"]')!.click());
  await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "ASR + MT")!.click());
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(current.id, undefined, { speechTranslationMode: "asrMt" });
  await render({ ...snapshot, profiles: [{ ...current, speechTranslationMode: "asrMt" }] });
  expect(harness.host.querySelector('.service-stage--translation [role="combobox"]')?.textContent).toBe("DeepL");
  expect(harness.host.querySelectorAll('.connection-check button')).toHaveLength(2);
  expect(harness.host.querySelectorAll('.service-proxies .network-proxy-form')).toHaveLength(2);
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.speech-translation-mode-settings [role="combobox"]')!.click());
  await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "Simultaneous translation")!.click());
  expect(actions.updateProfile).toHaveBeenLastCalledWith(current.id, undefined, { speechTranslationMode: "simultaneous" });
  await render({ ...snapshot, profiles: [{ ...current, speechTranslationMode: "simultaneous" }] });
  expect(harness.host.querySelector('.service-stage--translation')).toBeNull();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it.each(["rejected", "unacknowledged"])("reports a %s mode save in the transient toast and keeps the selected mode", async failure => {
  const current: ServiceProfile = { id: "openai", name: "OpenAI", provider: "openAIRealtime", credentialState: "present" };
  const snapshot = { ...settings, profiles: [current], activeProfileId: current.id };
  if (failure === "rejected") actions.updateProfile.mockRejectedValue(new Error("sanitized-mode-failure"));
  else actions.updateProfile.mockResolvedValue(snapshot);
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.speech-translation-mode-settings [role="combobox"]')!.click());
  await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "ASR + MT")!.click());
  expect(harness.host.querySelector('.speech-translation-mode-settings [role="combobox"]')?.textContent).toBe("Simultaneous translation");
  expect(document.querySelector('.settings-toast')?.textContent).toContain("Could not save the translation mode");
});

it("prevents mode changes while subtitles are active", async () => {
  const current: ServiceProfile = { id: "gemini", name: "Gemini", provider: "googleGeminiLive", credentialState: "present" };
  await act(async () => harness.root.render(<ServiceProfiles settings={{ ...settings, profiles: [current], activeProfileId: current.id }} sessionIsActive />));
  expect(harness.host.querySelector<HTMLButtonElement>('.speech-translation-mode-settings [role="combobox"]')?.disabled).toBe(true);
  expect(actions.updateProfile).not.toHaveBeenCalled();
});

it("lets Azure ASR check recognition without a translation deployment or text credentials", async () => {
  const current: ServiceProfile = { id: "azure-asr", name: "Azure", provider: "azureOpenAIRealtime", speechTranslationMode: "asrMt", credentialState: "missing", speechCredentialState: "missing", textCredentialState: "missing" };
  vi.mocked(profileCredentialEditorState).mockResolvedValue({ savedFields: [] });
  vi.mocked(testProfileConnection).mockResolvedValue({ credential: "present", service: "available", reason: null, elapsedMs: 90 });
  await render({ ...settings, profiles: [current], activeProfileId: current.id });
  expect(harness.host.querySelector('#profile-api-key-azure-asr-deployment')).toBeNull();
  await change('#profile-api-key-azure-asr-endpoint', "https://synthetic.openai.azure.com");
  await change('#profile-api-key-azure-asr-transcriptionDeployment', "transcribe");
  await change('#profile-api-key-azure-asr-apiKey', "synthetic-speech-key");
  await click(I18N.settings.checkSpeechRecognition);
  expect(testProfileConnection).toHaveBeenLastCalledWith(current.id, "speech", {
    kind: "azureOpenAI", endpoint: "https://synthetic.openai.azure.com", deployment: "", transcriptionDeployment: "transcribe", apiKey: "synthetic-speech-key",
  });
  expect(harness.host.querySelector('.service-stage--translation [role="combobox"]')?.textContent).toBe(I18N.settings.textTranslationOpenAICompatible);
});


it.each(["openAIRealtime", "googleGeminiLive", "azureOpenAIRealtime", "volcanoEngine", "baiduTranslate", "xAIRealtime"] as const)("opens the %s speech key page without discarding drafts or running services", async provider => {
  await render({ ...settings, profiles: [{ ...profile, provider, credentialState: "missing" }] });
  const field = provider === "baiduTranslate" ? "appKey" : "apiKey";
  const selector = `.credential-form input[id$="-${field}"]`;
  await change(selector, "synthetic-unsaved-key");
  const button = harness.host.querySelector<HTMLButtonElement>('.service-stage--integrated .translation-setup-link')!;
  expect(button).not.toBeNull();
  expect(openServiceSetupPage).not.toHaveBeenCalled();
  await act(async () => button.click());
  expect(openServiceSetupPage).toHaveBeenCalledExactlyOnceWith(provider, "apiKey");
  expect(harness.host.querySelector<HTMLInputElement>(selector)!.value).toBe("synthetic-unsaved-key");
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it.each(["deepL", "xAI"] as const)("opens the dedicated %s translation key page and preserves its unsaved key", async translation => {
  await render({ ...settings, profiles: [{ ...profile, credentialState: "present", textTranslation: translation }] });
  const selector = '.service-stage--translation input[id$="-token"]';
  await change(selector, "synthetic-unsaved-text-key");
  await act(async () => harness.host.querySelector<HTMLButtonElement>('.service-stage--translation .translation-setup-link')!.click());
  expect(openServiceSetupPage).toHaveBeenCalledExactlyOnceWith(translation === "xAI" ? "xAIRealtime" : "deepL", "apiKey");
  expect(harness.host.querySelector<HTMLInputElement>(selector)!.value).toBe("synthetic-unsaved-text-key");
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(testProfileConnection).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});


it("keeps Alibaba recognition key access in legacy DeepLX configurations", async () => {
  await render({ ...settings, profiles: [{ ...profile, provider: "deepLX", credentialState: "missing" }] });
  const selector = '.credential-form input[id$="-apiKey"]';
  await change(selector, "synthetic-legacy-recognition-key");
  const link = harness.host.querySelector<HTMLButtonElement>('.service-stage .alibaba-setup-link')!;
  expect(link).not.toBeNull();
  await act(async () => link.click());
  expect(openAlibabaSetupPage).toHaveBeenCalledExactlyOnceWith("apiKey");
  expect(harness.host.querySelector<HTMLInputElement>(selector)!.value).toBe("synthetic-legacy-recognition-key");
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it("keeps an unrelated draft until the user chooses to leave it during error recovery", async () => {
  const other = { ...profile, id: "other", name: "Other" };
  const snapshot = { ...settings, profiles: [profile, other], activeProfileId: profile.id };
  const draw = (request: number) => harness.root.render(<ServiceProfiles settings={snapshot} sessionIsActive={false}
    sessionStatusKind="error" profileEditorRequest={request} />);
  await act(async () => draw(0));
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  await change('input[type="password"]', "synthetic-draft");
  await act(async () => draw(1));
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')?.value).toBe("synthetic-draft");
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(other.name);
  await click(I18N.overlay.openCurrentProfile);
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe(profile.name);
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});
