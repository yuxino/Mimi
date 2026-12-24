// @vitest-environment happy-dom
import { appOpenAudioPrivacySettings } from "../../../lib/ipc";
import { systemAudioPermissionCopy } from "../../../lib/audio/systemAudioPermissions";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { I18N, setStoredUiLanguage } from "../../../lib/i18n";
import { useStore } from "../../../lib/store";
import { SettingsView } from "../SettingsView";
import { settingsPageCopy } from "../navigation/SettingsPageCopy";

vi.mock("../../../lib/ipc", async importOriginal => ({
  ...await importOriginal<typeof import("../../../lib/ipc")>(),
  appOpenAudioPrivacySettings: vi.fn(),
}));

let host: HTMLDivElement;
let root: Root;
const initial = useStore.getState();
const start = vi.fn().mockResolvedValue(undefined);
const saveSettings = vi.fn().mockResolvedValue(undefined);
const saveProfileCredentials = vi.fn().mockResolvedValue(undefined);

beforeEach(() => {
  vi.mocked(appOpenAudioPrivacySettings).mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
  Element.prototype.scrollTo = vi.fn();
  window.history.replaceState(null, "", "#subtitle-settings");
  setStoredUiLanguage("en");
  useStore.setState({ ...initial, start, saveSettings, saveProfileCredentials }, true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  useStore.setState(initial, true);
  setStoredUiLanguage("system");
  window.history.replaceState(null, "", window.location.pathname);
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function mount() { await act(async () => root.render(<SettingsView />)); }
async function clickGuide() {
  await act(async () => host.querySelector<HTMLButtonElement>(".settings-guide-entry")!.click());
}

it.each(["en"] as const)("offers sentence dividers off by default and saves an explicit choice in %s", async (language) => {
  setStoredUiLanguage(language);
  await mount();
  const divider = host.querySelector<HTMLButtonElement>(`[role="switch"][aria-label="${I18N.settings.subtitleDividers}"]`)!;
  expect(divider.getAttribute("aria-checked")).toBe("false");
  expect(host.textContent).toContain(I18N.settings.subtitleDividersHelp);
  expect(saveSettings).not.toHaveBeenCalled();
  await act(async () => divider.click());
  expect(saveSettings).toHaveBeenCalledExactlyOnceWith({ showSubtitleDividers: true });
  await act(async () => useStore.setState({ settings: { ...initial.settings, showSubtitleDividers: true } }));
  expect(divider.getAttribute("aria-checked")).toBe("true");
  await act(async () => divider.click());
  expect(saveSettings).toHaveBeenLastCalledWith({ showSubtitleDividers: false });
  expect(start).not.toHaveBeenCalled();
  expect(saveProfileCredentials).not.toHaveBeenCalled();
});

it("keeps the guide reachable across categories without starting capture or saving credentials", async () => {
  await mount();
  for (const category of ["subtitles", "service", "general", "export", "diagnostics"]) {
    await act(async () => host.querySelector<HTMLButtonElement>(`#settings-category-${category}`)!.click());
    expect(host.querySelector(".settings-guide-entry")?.textContent).toContain(I18N.settings.quickStartNav);
    await clickGuide();
    expect(host.querySelector(".settings-page-header h1")?.textContent).toBe(I18N.settings.quickStartTitle);
    expect(host.querySelectorAll(".quick-start-guide > li")).toHaveLength(3);
    expect(window.location.hash).toBe("#getting-started");
    expect(host.querySelector(".settings-session-card")).toBeNull();
  }
  expect(start).not.toHaveBeenCalled();
  expect(saveSettings).not.toHaveBeenCalled();
  expect(saveProfileCredentials).not.toHaveBeenCalled();
});

it("opens the existing service and subtitle pages only after clicking their guide actions", async () => {
  await mount();
  await clickGuide();
  await act(async () => host.querySelector<HTMLButtonElement>(".quick-start-guide li:first-child button")!.click());
  expect(window.location.hash).toBe("#service-profiles");
  expect(host.querySelector("#service-profiles-panel")).not.toBeNull();
  await clickGuide();
  await act(async () => host.querySelector<HTMLButtonElement>(".quick-start-guide li:last-child button")!.click());
  expect(window.location.hash).toBe("#subtitle-settings");
  expect(host.querySelector("#subtitle-settings-panel")).not.toBeNull();
  expect(start).not.toHaveBeenCalled();
  expect(saveSettings).not.toHaveBeenCalled();
  expect(saveProfileCredentials).not.toHaveBeenCalled();
});

it.each(["en"] as const)("restores the guide deep link and labels in %s", async (language) => {
  setStoredUiLanguage(language);
  window.history.replaceState(null, "", "#getting-started");
  await mount();
  expect(host.querySelector(".settings-page-header h1")?.textContent).toBe(I18N.settings.quickStartTitle);
  expect(host.querySelector(".settings-guide-entry")?.getAttribute("aria-current")).toBe("page");
  expect([...host.querySelectorAll(".quick-start-guide h2")].map((heading) => heading.textContent)).toEqual([
    I18N.settings.quickStartServiceTitle, settingsPageCopy().voice, I18N.settings.quickStartAudioTitle,
  ]);
  expect(start).not.toHaveBeenCalled();
  expect(saveSettings).not.toHaveBeenCalled();
});

it("keeps the service settings header passive when the session has failed", async () => {
  window.history.replaceState(null, "", "#service-profiles");
  useStore.setState({
    settings: { ...initial.settings, profiles: initial.settings.profiles.map(profile => ({ ...profile, credentialState: "present" })) },
    session: { ...initial.session, status: { kind: "error", message: "Synthetic error" }, isActive: false },
  });
  await mount();
  expect(host.querySelector(".settings-session-card, #settings-session-status, .settings-session-control__actions")).toBeNull();
  expect(host.querySelector(".service-detail")).not.toBeNull();
  expect(start).not.toHaveBeenCalled();
  await act(() => useStore.setState({ session: { ...initial.session, status: { kind: "listening" }, isActive: true } }));
  expect(host.querySelector(".settings-session-card, #settings-session-status")).toBeNull();
  expect(host.querySelector(".service-detail")).not.toBeNull();
  expect(host.querySelector<HTMLInputElement>('[id^="profile-name-"]')?.disabled).toBe(true);
  expect(start).not.toHaveBeenCalled();
});

it.each(["en"] as const)("keeps session recovery out of the settings header in %s", async (language) => {
  setStoredUiLanguage(language);
  window.history.replaceState(null, "", "#service-profiles");
  useStore.setState({
    settings: { ...initial.settings, profiles: initial.settings.profiles.map((profile) => ({ ...profile, credentialState: "present" })) },
    session: { ...initial.session, status: { kind: "listening" }, isActive: true, translationRecovery: { reason: "rateLimited", retryAfterMs: 900 } },
  });
  await mount();
  expect(host.querySelector("#settings-session-status, .settings-session-card")).toBeNull();
  await act(async () => useStore.setState({ session: { ...useStore.getState().session, translationRecovery: { reason: "temporarilyUnavailable", retryAfterMs: 600 } } }));
  expect(host.querySelector("#settings-session-status, .settings-session-card")).toBeNull();
  await act(async () => useStore.setState({ session: { ...useStore.getState().session, isPaused: true } }));
  expect(host.querySelector("#settings-session-status, .settings-session-card")).toBeNull();
  await act(async () => useStore.setState({ session: { ...useStore.getState().session, isPaused: false, translationRecovery: null } }));
  expect(host.querySelector("#settings-session-status, .settings-session-card")).toBeNull();
  expect(start).not.toHaveBeenCalled();
});

it.each(["en", "zh"] as const)("explains macOS audio-only and existing grants without starting a session in %s", async language => {
  setStoredUiLanguage(language);
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Macintosh");
  window.history.replaceState(null, "", "#getting-started");
  await mount();
  expect(host.textContent).toContain(systemAudioPermissionCopy().guide);
  expect(host.textContent).toContain("14.2");
  const button = host.querySelector<HTMLButtonElement>(".quick-start-guide li:nth-child(2) button:nth-of-type(2)")!;
  expect(button.textContent).toBe(systemAudioPermissionCopy().open);
  expect(appOpenAudioPrivacySettings).not.toHaveBeenCalled();
  await act(async () => button.click());
  expect(appOpenAudioPrivacySettings).toHaveBeenCalledExactlyOnceWith();
  expect(saveProfileCredentials).not.toHaveBeenCalled();
  expect(start).not.toHaveBeenCalled();
  expect(saveSettings).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

it.each(["Windows NT 10.0", "Linux"])("omits the macOS permission guide on %s", async userAgent => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  window.history.replaceState(null, "", "#getting-started");
  await mount();
  expect(host.textContent).not.toContain(systemAudioPermissionCopy().guide);
  expect(host.querySelector(".quick-start-guide li:nth-child(2) button:nth-of-type(2)")).toBeNull();
  expect(start).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

it("keeps a manual privacy path if opening settings from the guide fails", async () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Macintosh");
  vi.mocked(appOpenAudioPrivacySettings).mockRejectedValueOnce(new Error("private-opener-detail"));
  window.history.replaceState(null, "", "#getting-started");
  await mount();
  const button = host.querySelector<HTMLButtonElement>(".quick-start-guide li:nth-child(2) button:nth-of-type(2)")!;
  await act(async () => button.click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(systemAudioPermissionCopy().failed);
  expect(host.textContent).not.toContain("private-opener-detail");
  expect(button.disabled).toBe(false);
  expect(start).not.toHaveBeenCalled();
  expect(saveSettings).not.toHaveBeenCalled();
  expect(saveProfileCredentials).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

it.each([false, true])("routes to actual settings pages with keyboard focus without starting capture, configured=%s", async configured => {
  setStoredUiLanguage(configured ? "ar" : "zh");
  const settings = configured
    ? { ...initial.settings, profiles: initial.settings.profiles.map(profile => ({ ...profile, credentialState: "present" as const })) }
    : { ...initial.settings, profiles: [], activeProfileId: "" };
  useStore.setState({ settings });
  await mount();
  for (const [step, category, panel] of [
    [1, "service", "service-profiles"], [2, "voice", "voice-settings"], [3, "subtitles", "subtitle-settings"],
  ] as const) {
    await clickGuide();
    const button = host.querySelector<HTMLButtonElement>(`.quick-start-guide li:nth-child(${step}) button`)!;
    expect(button.tabIndex).toBe(0);
    if (step === 2) expect(button.textContent).toBe(I18N.settings.openSpeechSettings);
    if (step === 3) expect(button.textContent).toContain(I18N.settings.liveSubtitles);
    await act(async () => { button.focus(); button.click(); });
    expect(window.location.hash).toBe(`#${panel}`);
    expect(document.activeElement).toBe(host.querySelector(`#settings-category-${category}`));
    expect(document.activeElement?.getAttribute("aria-current")).toBe("page");
    if (step === 2) {
      expect(host.querySelector(".settings-page-header h1")?.textContent).toBe(settingsPageCopy().voice);
      expect(host.querySelector(".voice-settings")).not.toBeNull();
      expect(Boolean(host.querySelector("#translation-languages"))).toBe(configured);
    }
    if (step === 3) {
      const toggle = host.querySelector<HTMLButtonElement>('.settings-session-card [role="switch"]')!;
      expect(toggle.getAttribute("aria-label")).toBe(I18N.settings.liveSubtitles);
      expect(toggle.disabled).toBe(!configured);
    }
  }
  expect(start).not.toHaveBeenCalled();
  expect(saveProfileCredentials).not.toHaveBeenCalled();
  expect(saveSettings).not.toHaveBeenCalled();
  expect(appOpenAudioPrivacySettings).not.toHaveBeenCalled();
});

it("shows only the selected audio path and explains independent usage for both sources", async () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Macintosh");
  window.history.replaceState(null, "", "#getting-started");
  const settings = { ...initial.settings, sourceLanguage: "ja" as const, targetLanguage: "original" as const,
    activeProfileId: "local", profiles: [{ id: "local", provider: "customOpenAIHttpASR" as const,
      name: "Local fixture", credentialState: "missing" as const, speechCredentialState: "present" as const }] };
  useStore.setState({ settings: { ...settings, audioInput: "microphone" } });
  await mount();
  const guide = host.querySelector(".quick-start-guide")!;
  expect(guide.textContent).toContain(I18N.settings.audioInputMicrophoneHelp);
  expect(guide.textContent).toContain(I18N.settings.skipTranslation);
  expect(guide.textContent).not.toContain(systemAudioPermissionCopy().guide);
  expect(guide.textContent).not.toContain(I18N.settings.quickStartAudioBody);
  await act(async () => useStore.setState({ settings: { ...settings, audioInput: "both" } }));
  expect(guide.textContent).toContain(I18N.settings.audioInputHelp);
  expect(guide.textContent).toContain(systemAudioPermissionCopy().guide);
  expect(start).not.toHaveBeenCalled();
  expect(saveSettings).not.toHaveBeenCalled();
  expect(appOpenAudioPrivacySettings).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});
