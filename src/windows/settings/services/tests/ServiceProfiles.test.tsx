// @vitest-environment jsdom
import { SettingsToastRegion } from "../../feedback/SettingsToast";
import { act } from "react";
import { diagnosticCopy } from "../../../../lib/providers/connectionDiagnostics";
import { I18N, setStoredUiLanguage } from "../../../../lib/i18n";
import { getAppleSpeechSupport, prepareAppleSpeechLanguage, profileCredentialEditorState, profileRevealCredential, testProfileConnection } from "../../../../lib/ipc";
import { SOURCE_LANGUAGE_DISPLAY_NAMES, TARGET_LANGUAGE_DISPLAY_NAMES } from "../../../../lib/types";
import { ServiceProfiles } from "../ServiceProfiles";
import type { AppleSpeechSupport, ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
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
const { render, withListPeer, renderList, rowMenuAction, clickRowAction, click, previewProvider, change } = harness;

it("keeps the profile heading and owned name aligned after newer settings arrive before an old rename reply", async () => {
  vi.useFakeTimers();
  let finish!: (value: SettingsSnapshot) => void;
  actions.updateProfile.mockImplementationOnce(() => new Promise<SettingsSnapshot>(resolve => { finish = resolve; }));
  const named = (name: string) => withListPeer({ ...settings, profiles: [{ ...profile, name }] });
  await render(named("Original"));
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  await change(".service-detail__name input", "Saved A");
  await act(async () => vi.advanceTimersByTimeAsync(350));
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, "Saved A");
  await render(named("Saved A"));
  await render(named("Newer B"));
  await act(async () => finish(named("Saved A")));
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toBe("Newer B");
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Newer B");
  await click(I18N.settings.backToServices);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")!.click());
  expect(harness.host.querySelector<HTMLInputElement>(".service-detail__name input")!.value).toBe("Newer B");
  await act(async () => vi.advanceTimersByTimeAsync(350));
  expect(actions.updateProfile).toHaveBeenCalledOnce();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it("opens a distinct configuration copy without selecting or revealing credentials", async () => {
  const copy = { ...profile, id: "synthetic-copy", name: "Alibaba (copy)" };
  const snapshot = { ...settings, profiles: [profile, copy] };
  actions.duplicateProfile.mockResolvedValue(snapshot);
  await render();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.duplicateProfile);
  expect(actions.duplicateProfile).toHaveBeenCalledExactlyOnceWith(profile.id, copy.name);
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
  await render(snapshot);
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-name-${copy.id}`)!.value).toBe(copy.name);
  expect(document.body.textContent).toContain(I18N.settings.profileDuplicated);
  await click(I18N.settings.backToServices);
  expect(harness.host.querySelectorAll(".service-row")).toHaveLength(2);
  expect(document.activeElement).toBe(harness.host.querySelector("#service-add-profile"));
});

it("deduplicates a pending configuration copy and keeps the editor on failure", async () => {
  let reject!: (error: Error) => void;
  actions.duplicateProfile.mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }));
  await render();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const button = [...harness.host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.duplicateProfile)!;
  await act(() => { button.click(); button.click(); });
  expect(actions.duplicateProfile).toHaveBeenCalledOnce();
  await act(async () => reject(new Error("private-copy-error")));
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-name-${profile.id}`)!.value).toBe(profile.name);
  expect(document.querySelector('[role="alert"]')).not.toBeNull();
  expect(document.body.textContent).toContain(I18N.settings.profileDuplicateFailed);
  expect(document.body.textContent).not.toContain("private-copy-error");
});

it.each([false, true])("blocks configuration copies during active or paused sessions (paused=%s)", async paused => {
  await act(async () => harness.root.render(<ServiceProfiles settings={settings} sessionIsActive={!paused} sessionIsPaused={paused} profileEditorRequest={1} />));
  const button = [...harness.host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.duplicateProfile)!;
  expect(button.disabled).toBe(true);
  await act(() => button.click());
  expect(actions.duplicateProfile).not.toHaveBeenCalled();
});

it("keeps copying disabled at the profile limit", async () => {
  await render({ ...settings, profiles: Array.from({ length: 20 }, (_, index) => ({ ...profile, id: index === 0 ? profile.id : `p-${index}` })) });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const button = [...harness.host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.duplicateProfile)!;
  expect(button.disabled).toBe(true);
  expect(harness.host.textContent).toContain(I18N.settings.profileLimitReached);
});

it("keeps common actions visible and copies the requested row through More without using it", async () => {
  const other = { ...profile, id: "other", name: "Other", credentialState: "present" as const };
  const copy = { ...other, id: "other-copy", name: "Other (copy)" };
  const initial = { ...settings, profiles: [profile, other] };
  const copied = { ...initial, profiles: [profile, other, copy] };
  actions.duplicateProfile.mockResolvedValue(copied);
  await render(initial);
  const rows = harness.host.querySelectorAll(".service-row");
  for (const row of rows) {
    expect(row.querySelectorAll(".service-row__actions button")).toHaveLength(3);
    expect(row.querySelector(".service-row__duplicate")).toBeNull();
    expect(row.querySelector(".service-row__main")?.tagName).toBe("DIV");
  }
  expect(rows[0].querySelector<HTMLButtonElement>(".service-row__use")!.disabled).toBe(true);
  expect(rows[0].querySelector(".service-row__use")!.textContent).toContain(I18N.settings.activeProfile);
  expect(rows[0].querySelectorAll(".profile-active-badge")).toHaveLength(1);
  expect(rows[0].querySelector(".service-row__heading")!.textContent).not.toContain(I18N.settings.activeProfile);
  await clickRowAction("duplicate", 1);
  expect(actions.duplicateProfile).toHaveBeenCalledExactlyOnceWith(other.id, copy.name);
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
  await render(copied);
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-name-${copy.id}`)!.value).toBe(copy.name);
  expect(harness.host.querySelector(".service-detail__quick-actions")!.textContent).not.toContain(I18N.settings.helpLabel);
});

it("keeps a failed row copy on the list and deduplicates pending actions", async () => {
  let reject!: (reason: Error) => void;
  actions.duplicateProfile.mockReturnValue(new Promise((_, fail) => { reject = fail; }));
  await renderList();
  const button = await rowMenuAction("duplicate");
  await act(() => { button.click(); button.click(); });
  expect(actions.duplicateProfile).toHaveBeenCalledOnce();
  expect([...harness.host.querySelectorAll<HTMLButtonElement>(".service-row__actions button")].every(button => button.disabled)).toBe(true);
  await act(async () => reject(new Error("private-copy-failure")));
  expect(harness.host.querySelector(".service-rows")).not.toBeNull();
  expect(harness.host.querySelector(".service-detail")).toBeNull();
  expect(document.querySelector('[role="alert"]')?.textContent).toContain(I18N.settings.profileDuplicateFailed);
  expect(document.body.textContent).not.toContain("private-copy-failure");
});

it("deletes the requested row after confirmation even when a different editor was last opened", async () => {
  const other = { ...profile, id: "other", name: "Other", credentialState: "present" as const };
  const initial = { ...settings, profiles: [profile, other] };
  actions.deleteProfile.mockResolvedValue(settings);
  await render(initial);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.backToServices);
  const deleteOther = () => clickRowAction("delete", 1);
  await deleteOther();
  expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(I18N.settings.deleteProfileConfirm(other.name));
  expect(actions.deleteProfile).not.toHaveBeenCalled();
  await click(I18N.settings.cancel);
  expect(document.querySelector('[role="alertdialog"]')).toBeNull();
  await deleteOther();
  await click(I18N.settings.confirmDelete);
  expect(actions.deleteProfile).toHaveBeenCalledExactlyOnceWith(other.id);
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(harness.host.querySelector(".service-rows")).not.toBeNull();
});

it("keeps a failed row deletion on the list with a sanitized toast", async () => {
  actions.deleteProfile.mockRejectedValue(new Error("private-delete-failure"));
  await render({ ...settings, profiles: [profile, { ...profile, id: "other", name: "Other" }] });
  await clickRowAction("delete", 1);
  await click(I18N.settings.confirmDelete);
  expect(harness.host.querySelectorAll(".service-row")).toHaveLength(2);
  expect(document.querySelector('[role="alert"]')).not.toBeNull();
  expect(document.body.textContent).not.toContain("private-delete-failure");
});

it.each(["active", "paused", "connecting", "stopping"] as const)("guards list copies and deletions while %s", async status => {
  const initial = { ...settings, profiles: [profile, { ...profile, id: "other" }] };
  await act(async () => harness.root.render(<ServiceProfiles settings={initial} sessionIsActive={status === "active"} sessionIsPaused={status === "paused"}
    sessionStatusKind={status === "active" || status === "paused" ? "listening" : status} />));
  await rowMenuAction("duplicate");
  const menuItems = document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
  expect(menuItems).toHaveLength(2);
  for (const button of menuItems) {
    expect(button.disabled).toBe(true);
    await act(() => button.click());
  }
  expect(actions.duplicateProfile).not.toHaveBeenCalled();
  expect(actions.deleteProfile).not.toHaveBeenCalled();
  expect(document.querySelector('[role="alertdialog"]')).toBeNull();
});

it("keeps row copy limits and the last-profile deletion guard", async () => {
  await render();
  expect(harness.host.querySelector<HTMLButtonElement>(".service-detail__actions .settings-button--danger")!.disabled).toBe(true);
  await render({ ...settings, profiles: Array.from({ length: 20 }, (_, index) => ({ ...profile, id: `p-${index}` })) });
  await click(I18N.settings.backToServices);
  expect((await rowMenuAction("duplicate")).disabled).toBe(true);
});

it("keeps profile order stable when the active profile changes", async () => {
  const profiles = ["First", "Second", "Third"].map((name, index) => ({ ...profile, id: `ordered-${index}`, name, credentialState: "present" as const }));
  const order = () => [...harness.host.querySelectorAll(".service-row__heading strong")].map(node => node.textContent);
  await render({ ...settings, profiles, activeProfileId: profiles[2].id });
  expect(order()).toEqual(["First", "Second", "Third"]);
  expect(harness.host.querySelector('.service-row[data-active="true"] strong')?.textContent).toBe("Third");
  await render({ ...settings, profiles, activeProfileId: profiles[1].id });
  expect(order()).toEqual(["First", "Second", "Third"]);
  expect(harness.host.querySelector('.service-row[data-active="true"] strong')?.textContent).toBe("Second");
  expect(profiles.map(item => item.name)).toEqual(["First", "Second", "Third"]);
  expect(actions.updateProfile).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it("marks the current row while allowing its saved language combination to be applied again", async () => {
  const configured = { ...profile, credentialState: "present" as const, languagePreset: { sourceLanguage: "en" as const, targetLanguage: "ja" as const } };
  const initial = { ...settings, profiles: [configured] };
  actions.selectProfile.mockResolvedValue({ ...initial, sourceLanguage: "en", targetLanguage: "ja" });
  await renderList(initial);
  const use = harness.host.querySelector<HTMLButtonElement>(".service-row__use")!;
  expect(use.disabled).toBe(false);
  expect(harness.host.querySelector(".service-row__heading")!.textContent).toContain(I18N.settings.activeProfile);
  await act(async () => use.click());
  expect(actions.selectProfile).toHaveBeenCalledExactlyOnceWith(profile.id);
});

it("blocks a deletion confirmation if a session starts while the dialog is open", async () => {
  const initial = { ...settings, profiles: [profile, { ...profile, id: "other", name: "Other" }] };
  await render(initial);
  await clickRowAction("delete", 1);
  await act(async () => harness.root.render(<><ServiceProfiles settings={initial} sessionIsActive sessionStatusKind="listening" /><SettingsToastRegion /></>));
  const confirm = [...document.querySelectorAll<HTMLButtonElement>('[role="alertdialog"] button')].find(button => button.textContent === I18N.settings.confirmDelete)!;
  expect(confirm.disabled).toBe(true);
  await act(() => confirm.click());
  expect(actions.deleteProfile).not.toHaveBeenCalled();
});

it.each([undefined, "localFile"] as const)("saves the Alibaba text model for %s profiles without changing credentials", async credentialStorage => {
  const ready = { ...profile, credentialState: "present" as const, credentialStorage };
  const initial = { ...settings, profiles: [ready] };
  const changed = { ...initial, profiles: [{ ...ready, qwenMtModel: "flash" as const }] };
  actions.updateProfile.mockResolvedValue(changed);
  await render(initial);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const picker = harness.host.querySelector<HTMLButtonElement>('[role="combobox"][aria-label="Translation model"]')!;
  expect(picker.textContent).toBe("Qwen-MT Lite（fast · streaming）");
  await act(async () => picker.click());
  const options = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
  expect(options.map(option => option.textContent)).toEqual(["Qwen-MT Lite（fast · streaming）", "Qwen-MT Flash（balanced · streaming）", "Qwen-MT Plus（quality · full text）"]);
  await act(async () => options[1].click());
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(ready.id, undefined, { qwenMtModel: "flash" });
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
  expect(actions.selectProfile).not.toHaveBeenCalled();
  await render(changed);
  expect(harness.host.querySelector('[role="combobox"][aria-label="Translation model"]')!.textContent).toBe("Qwen-MT Flash（balanced · streaming）");
  expect(document.querySelector('.settings-toast')).toBeNull();
});

it("keeps the saved model and reports a failed model save through the toast", async () => {
  actions.updateProfile.mockRejectedValue(new Error("synthetic-private-error"));
  await render({ ...settings, profiles: [{ ...profile, credentialState: "present" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await act(async () => harness.host.querySelector<HTMLButtonElement>('[role="combobox"][aria-label="Translation model"]')!.click());
  const plus = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(option => option.textContent === "Qwen-MT Plus（quality · full text）")!;
  await act(async () => plus.click());
  expect(harness.host.querySelector('[role="combobox"][aria-label="Translation model"]')!.textContent).toBe("Qwen-MT Lite（fast · streaming）");
  expect(document.body.textContent).toContain("Could not save the translation model. Try again.");
  expect(document.body.textContent).not.toContain("synthetic-private-error");
});

it.each([false, true])("disables the model picker while subtitles are active (paused=%s)", async paused => {
  await act(async () => harness.root.render(<ServiceProfiles settings={settings} sessionIsActive={!paused} sessionIsPaused={paused} profileEditorRequest={1} />));
  expect(harness.host.querySelector<HTMLButtonElement>('[role="combobox"][aria-label="Translation model"]')!.disabled).toBe(true);
});

it("remembers current languages without switching and lets the active configuration restore them later", async () => {
  const ready = { ...profile, credentialState: "present" as const };
  const pair = { sourceLanguage: "ja" as const, targetLanguage: "zh" as const };
  const saved = { ...ready, languagePreset: pair };
  const initial = { ...settings, ...pair, profiles: [ready] };
  actions.updateProfile.mockResolvedValue({ ...initial, profiles: [saved] });
  await render(initial);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.profileLanguagesRemember);
  expect(actions.updateProfile).toHaveBeenCalledExactlyOnceWith(ready.id, undefined, { languagePreset: pair });
  expect(actions.selectProfile).not.toHaveBeenCalled();
  expect(actions.saveSettings).not.toHaveBeenCalled();
  const temporary = { ...initial, sourceLanguage: "en" as const, profiles: [saved] };
  actions.selectProfile.mockResolvedValue({ ...initial, profiles: [saved] });
  await render(temporary);
  await click(I18N.settings.useProfile);
  expect(actions.selectProfile).toHaveBeenCalledExactlyOnceWith(ready.id);
  expect(actions.updateProfile).toHaveBeenCalledTimes(1);
});

it("shows no network proxy or credential form for Apple recognition plus Apple translation", async () => {
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  const native = { ...appleProfile, textTranslation: "apple" as const, credentialState: "present" as const, textCredentialState: "present" as const };
  await render({ ...appleSettings(), targetLanguage: "zh", profiles: [native], languageCapabilities: { profileId: native.id, provider: native.provider, textTranslation: "apple", targetLanguage: "zh", sourceLanguages: ["en"], targetLanguages: ["original", "zh", "en"] } });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector(".service-proxies")).toBeNull();
  expect(harness.host.querySelector<HTMLInputElement>('input[type="password"]')?.value ?? "").toBe("");
  expect(profileCredentialEditorState).not.toHaveBeenCalled();
  expect(profileRevealCredential).not.toHaveBeenCalled();
});

it("places the active target language before Apple translation readiness", async () => {
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  const native = { ...appleProfile, textTranslation: "apple" as const, credentialState: "present" as const, textCredentialState: "present" as const };
  await render({ ...appleSettings(), targetLanguage: "zh", profiles: [native], languageCapabilities: { profileId: native.id, provider: native.provider, textTranslation: "apple", targetLanguage: "zh", sourceLanguages: ["en"], targetLanguages: ["original", "zh", "en"] } });
  const controls = harness.host.querySelector(".service-stage--translation .apple-translation-language-controls");
  expect(controls).not.toBeNull();
  expect(controls?.nextElementSibling?.className).toBe("apple-translation-settings");
  expect(controls?.querySelector(`[aria-label="${I18N.settings.translateTo}"]`)?.textContent).toContain(TARGET_LANGUAGE_DISPLAY_NAMES.zh);
});

it("does not bind active language controls to an inactive Apple configuration", async () => {
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  const active = { ...profile, credentialState: "present" as const };
  const inactive = { ...appleProfile, textTranslation: "apple" as const, credentialState: "present" as const, textCredentialState: "present" as const };
  await render({ ...settings, profiles: [active, inactive], activeProfileId: active.id, sourceLanguage: "en", targetLanguage: "zh" });
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  expect(harness.host.querySelector(".service-detail h2")?.textContent).toContain(inactive.name);
  expect(harness.host.querySelector(".apple-translation-settings")).not.toBeNull();
  expect(harness.host.querySelector(".apple-translation-language-controls")).toBeNull();
});

it("retains only the recognition proxy when Alibaba uses local Apple translation", async () => {
  await render({ ...settings, sourceLanguage: "en", profiles: [{ ...profile, credentialState: "present", speechCredentialState: "present", textCredentialState: "present", textTranslation: "apple" }] });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelectorAll(".service-proxies .network-proxy-form")).toHaveLength(1);
  expect(harness.host.querySelector(".service-proxies")?.textContent).toContain(I18N.settings.speechRecognition);
  expect(harness.host.querySelector(".service-proxies")?.textContent).not.toContain(I18N.settings.textTranslationLabel);
});

it("announces a local Apple route save without claiming credentials were stored", async () => {
  const native = { ...profile, credentialState: "missing" as const, speechCredentialState: "present" as const, textTranslation: "apple" as const };
  const snapshot = { ...settings, sourceLanguage: "en" as const, profiles: [native] };
  actions.saveProfileCredentials.mockResolvedValue(snapshot);
  actions.selectProfile.mockResolvedValue(snapshot);
  await render(snapshot);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.saveAndUse);
  expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(native.id, {
    kind: "alibabaTranslation", apiKey: "", textTranslation: "apple", endpoint: "", token: "", model: "",
  });
  expect(document.body.textContent).toContain(I18N.settings.translationConfigurationSaved);
  expect(document.body.textContent).not.toContain(I18N.settings.credentialsSaved);
});

it("offers Apple only after this Mac reports availability and does not create it on preview", async () => {
  let resolve!: (value: typeof appleSupport) => void;
  vi.mocked(getAppleSpeechSupport).mockReturnValue(new Promise(done => { resolve = done; }));
  await render();
  await click(I18N.settings.addProfile);
  expect(harness.host.querySelector('[data-provider="appleSpeech"]')).toBeNull();
  await act(async () => resolve(appleSupport));
  expect(harness.host.querySelector('.provider-option[data-provider="appleSpeech"] img')).not.toBeNull();
  await previewProvider("appleSpeech");
  expect(actions.createProfile).not.toHaveBeenCalled();
  expect(prepareAppleSpeechLanguage).not.toHaveBeenCalled();
});

it("keeps Apple hidden after a failed check and exposes a sanitized retry", async () => {
  vi.mocked(getAppleSpeechSupport).mockRejectedValueOnce(new Error("private-native-detail"));
  await render();
  await click(I18N.settings.addProfile);
  expect(harness.host.querySelector('.provider-option[data-provider="appleSpeech"]')).toBeNull();
  expect(harness.host.textContent).toContain(I18N.settings.appleSpeechLoadFailed);
  expect(document.body.textContent).not.toContain("private-native-detail");
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  await click(I18N.settings.retryLoadingSettings);
  expect(harness.host.querySelector('.provider-option[data-provider="appleSpeech"]')).not.toBeNull();
});

it("keeps a saved Apple profile editable but unusable on an unsupported device", async () => {
  await render({ ...settings, targetLanguage: "original", profiles: [profile, {
    ...appleProfile, credentialState: "present", speechCredentialState: "present",
  }] });
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[1].click());
  expect(harness.host.querySelector(".service-detail__name input")).not.toBeNull();
  expect(harness.host.textContent).toContain(I18N.settings.appleSpeechUnavailable);
  expect(harness.host.querySelector(".service-detail__actions")?.textContent).not.toContain(I18N.settings.useProfile);
  expect(actions.selectProfile).not.toHaveBeenCalled();
});

it.each(["zh", "en", "ja"] as const)("shows local Apple resources and independent stage controls without speech credentials in %s", async language => {
  setStoredUiLanguage(language);
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  await render(appleSettings());
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector('.apple-speech-settings input[type="password"]')).toBeNull();
  expect(harness.host.textContent).toContain(SOURCE_LANGUAGE_DISPLAY_NAMES.en);
  expect(harness.host.textContent).not.toContain("en-US");
  expect(harness.host.textContent).toContain(I18N.settings.appleSpeechNotInstalled);
  expect(harness.host.textContent).toContain(I18N.settings.checkSpeechRecognition);
  expect(harness.host.textContent).not.toContain(I18N.settings.checkTextTranslation);
  expect(harness.host.querySelectorAll(".service-proxies .network-proxy-form").length).toBeLessThanOrEqual(1);
  expect(harness.host.querySelector("#translation-languages")).toBeNull();
  expect(harness.host.querySelectorAll(`[role="combobox"][aria-label="${I18N.settings.sourceLanguage}"]`)).toHaveLength(1);
  expect(harness.host.textContent).toContain(I18N.settings.appleSpeechDownloadAndUse);
  expect(profileRevealCredential).not.toHaveBeenCalled();
  expect(prepareAppleSpeechLanguage).not.toHaveBeenCalled();
  expect(actions.saveSettings).not.toHaveBeenCalled();
});

it("prepares only the explicitly chosen Apple language and blocks duplicate preparation", async () => {
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  let resolve!: (value: typeof appleSupport) => void;
  vi.mocked(prepareAppleSpeechLanguage).mockReturnValue(new Promise(done => { resolve = done; }));
  await render(appleSettings());
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.appleSpeechDownloadAndUse);
  expect(prepareAppleSpeechLanguage).toHaveBeenCalledExactlyOnceWith("en");
  expect(harness.host.textContent).toContain(I18N.settings.appleSpeechPreparing);
  expect(harness.host.querySelector<HTMLButtonElement>("#service-add-profile")?.disabled).toBe(true);
  const prepareButton = [...harness.host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.appleSpeechDownloadAndUse)!;
  expect(prepareButton.disabled).toBe(true);
  await act(async () => prepareButton.click());
  expect(prepareAppleSpeechLanguage).toHaveBeenCalledOnce();
  await act(async () => resolve({ ...appleSupport, languages: appleSupport.languages.map(item => ({ ...item, installed: true, status: "installed" as const })) }));
  expect(harness.host.textContent).toContain(I18N.settings.appleSpeechLanguageInUse);
  expect(harness.host.querySelector<HTMLButtonElement>("#service-add-profile")?.disabled).toBe(false);
  expect(actions.saveSettings).toHaveBeenCalledExactlyOnceWith({ sourceLanguage: "en" });
  expect(actions.saveProfileCredentials).not.toHaveBeenCalled();
});

it("retains a failed Apple preparation as retryable feedback without exposing native errors", async () => {
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  vi.mocked(prepareAppleSpeechLanguage).mockRejectedValue(new Error("private-native-path"));
  await render(appleSettings());
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  await click(I18N.settings.appleSpeechDownloadAndUse);
  expect(harness.host.textContent).toContain(I18N.settings.appleSpeechPrepareFailed);
  expect(document.body.textContent).not.toContain("private-native-path");
  expect(harness.host.querySelector<HTMLButtonElement>("#service-add-profile")?.disabled).toBe(false);
  expect([...harness.host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.appleSpeechRetryDownload)?.disabled).toBe(false);
});

it("keeps a current Apple recognition result when its inventory broadcast changes another locale", async () => {
  const readySupport: AppleSpeechSupport = { ...appleSupport, languages: appleSupport.languages.map(item => ({ ...item, installed: true, status: "installed" })) };
  boot.nativeSettings = { ...appleSettings(), languageCapabilities: { ...appleSettings().languageCapabilities!, appleSpeechSupportRevision: 1 } };
  vi.mocked(getAppleSpeechSupport).mockResolvedValueOnce(readySupport);
  let finishCheck!: (result: Awaited<ReturnType<typeof testProfileConnection>>) => void;
  vi.mocked(testProfileConnection).mockReturnValue(new Promise(done => { finishCheck = done; }));
  await render(boot.nativeSettings);
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  const check = harness.host.querySelector<HTMLButtonElement>(".apple-speech-connection-check button.settings-button")!;
  await act(async () => check.click());
  expect(testProfileConnection).toHaveBeenCalledExactlyOnceWith(appleProfile.id, "speech", undefined, "en");
  let finishRefresh!: (support: AppleSpeechSupport) => void;
  vi.mocked(getAppleSpeechSupport).mockReturnValueOnce(new Promise(done => { finishRefresh = done; }));
  boot.nativeSettings = { ...boot.nativeSettings, languageCapabilities: { ...boot.nativeSettings.languageCapabilities!, appleSpeechSupportRevision: 2 } };
  await render(boot.nativeSettings);
  expect(harness.host.querySelector(".apple-speech-connection-check button.settings-button")).toBe(check);
  expect(check.disabled).toBe(true);
  await act(async () => finishRefresh({ ...readySupport, languages: readySupport.languages.map(item => item.sourceLanguage === "ja" ? { ...item, installed: false, status: "unknown" } : item) }));
  await act(async () => finishCheck({ credential: "present", service: "available", reason: null, elapsedMs: 540 }));
  expect(harness.host.querySelector(".apple-speech-connection-check button.settings-button")).toBe(check);
  expect(harness.host.querySelector(".apple-speech-connection-check")?.textContent).toContain(diagnosticCopy().available);
  expect(harness.host.querySelector(".apple-speech-connection-check")?.textContent).toContain("540 ms");
  expect(check.disabled).toBe(false);
  expect(actions.saveSettings).not.toHaveBeenCalled();
  expect(prepareAppleSpeechLanguage).not.toHaveBeenCalled();
});

it("downloads and applies the language chosen in the single recognition selector", async () => {
  vi.mocked(getAppleSpeechSupport).mockResolvedValue(appleSupport);
  vi.mocked(prepareAppleSpeechLanguage).mockResolvedValue({ ...appleSupport, languages: appleSupport.languages.map(item => ({ ...item, installed: true, status: "installed" as const })) });
  await render({ ...appleSettings(), sourceLanguage: "ja" });
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.textContent).toContain(SOURCE_LANGUAGE_DISPLAY_NAMES.ja);
  expect(harness.host.textContent).not.toContain("ja-JP");
  await act(async () => harness.host.querySelector<HTMLButtonElement>(`[role="combobox"][aria-label="${I18N.settings.sourceLanguage}"]`)!.click());
  await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(item => item.textContent?.startsWith(SOURCE_LANGUAGE_DISPLAY_NAMES.en))!.click());
  expect(harness.host.textContent).toContain(SOURCE_LANGUAGE_DISPLAY_NAMES.en);
  expect(harness.host.textContent).not.toContain("en-US");
  expect(actions.saveSettings).not.toHaveBeenCalled();
  await click(I18N.settings.appleSpeechDownloadAndUse);
  expect(prepareAppleSpeechLanguage).toHaveBeenCalledExactlyOnceWith("en");
  expect(actions.saveSettings).toHaveBeenCalledExactlyOnceWith({ sourceLanguage: "en" });
});

it("discards late Apple support failures after leaving the service surface", async () => {
  let reject!: (error: Error) => void;
  vi.mocked(getAppleSpeechSupport).mockReturnValue(new Promise((_, fail) => { reject = fail; }));
  await render();
  await act(async () => harness.root.render(<><ServiceProfiles settings={settings} sessionIsActive={false} visible={false} /><SettingsToastRegion /></>));
  await act(async () => reject(new Error("late-native-error")));
  expect(harness.host.textContent).not.toContain(I18N.settings.appleSpeechLoadFailed);
  expect(harness.host.querySelector(".settings-toast")).toBeNull();
});
it("shows a custom speech profile as ready for Original even when its independent translation key is missing", async () => {
  const custom: ServiceProfile = { ...profile, provider: "customDashScopeASR", credentialState: "missing", speechCredentialState: "present", textCredentialState: "missing", textTranslation: "deepL" };
  await render({ ...settings, targetLanguage: "original", profiles: [custom] });
  expect(harness.host.querySelector(".service-row__heading .settings-help-control")).toBeNull();
  expect(harness.host.querySelector(".service-row__state")).toBeNull();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector(".service-detail__title .credential-badge")).toBeNull();
  expect(harness.host.querySelector(".service-stage--translation")?.textContent).toContain("DeepL");
  expect(harness.host.querySelector('input[id$="-speech-key"]')).not.toBeNull();
});
it("places a full back button beside the profile title and keeps global input controls in the overview", async () => {
  await act(async () => harness.root.render(<ServiceProfiles settings={withListPeer(settings)} sessionIsActive={false} overview={<div data-testid="audio-overview">Audio input</div>} />));
  expect(harness.host.querySelector('[data-testid="audio-overview"]')).not.toBeNull();
  await act(async () => harness.host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  expect(harness.host.querySelector('[data-testid="audio-overview"]')).toBeNull();
  const back = harness.host.querySelector<HTMLButtonElement>(".service-detail__header .service-back")!;
  expect(back.classList.contains("settings-button")).toBe(true);
  expect(back.textContent).toBe(I18N.settings.backToServices);
  await act(async () => back.click());
  expect(harness.host.querySelector(".service-detail")).toBeNull();
  expect(harness.host.querySelector('[data-testid="audio-overview"]')).not.toBeNull();
});
it("keeps local-file translation configuration editable", async () => {
  const regular: ServiceProfile = { ...profile, id: "regular", credentialStorage: "localFile", credentialState: "present" };
  const snapshot: SettingsSnapshot = { ...settings, credentialStorage: "localFile", activeProfileId: regular.id, profiles: [regular] };
  const saved = { ...snapshot, activeProfileId: regular.id, profiles: [{ ...regular, textTranslation: "chatMock" as const }] };
  actions.saveProfileCredentials.mockResolvedValue(saved);
  actions.selectProfile.mockResolvedValue(saved);
  await render(snapshot);
  await act(async () => harness.host.querySelectorAll<HTMLButtonElement>(".service-row__edit")[0]?.click());
  const picker = harness.host.querySelector<HTMLButtonElement>('.service-stage--translation [role="combobox"]')!;
  expect(picker.disabled).toBe(false);
  expect(harness.host.querySelector('.service-stage__restriction')).toBeNull();
  expect(harness.host.querySelector<HTMLInputElement>(`#profile-name-${regular.id}`)?.readOnly).toBe(false);
  await act(async () => picker.click());
  await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "ChatMock")!.click());
  await change('.service-stage--translation input[id$="-model"]', "synthetic-chat-model");
  const save = harness.host.querySelector<HTMLButtonElement>('.service-stages button[type="submit"]')!;
  expect(save.disabled).toBe(false);
  await act(async () => save.click());
  expect(actions.saveProfileCredentials).toHaveBeenCalledExactlyOnceWith(regular.id, { kind: "alibabaTranslation", apiKey: "", textTranslation: "chatMock", endpoint: "http://127.0.0.1:8000/v1", token: "", model: "synthetic-chat-model" });
  expect(actions.selectProfile).toHaveBeenCalledExactlyOnceWith(regular.id);
});
