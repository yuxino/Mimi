// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi, type Mock } from "vitest";
import { applicationAudioCopy } from "../../../lib/audio/applicationAudio";
import { audio3ErrorMessage, audio3ErrorSummary } from "../../../lib/providers/audio3Errors";
import type { OverlayControlMode } from "../../../lib/ipc";
import { localizedSessionErrorSummary } from "../../../lib/session/sessionErrorPresentation";
import { diagnosticCopy } from "../../../lib/providers/connectionDiagnostics";
import { I18N, setStoredUiLanguage, UI_LANGUAGES } from "../../../lib/i18n";
import { useStore } from "../../../lib/store";
import { OverlayWindow } from "../../../windows/overlay/OverlayWindow";
import { OverlayControlWindow } from "../../../windows/overlay-control/OverlayControlWindow";
import { SubtitleSessionControls } from "../../../windows/settings/session/SubtitleSessionControls";

const native = vi.hoisted(() => ({
  enabled: false,
  mode: "island" as OverlayControlMode,
  listeners: new Set<(mode: OverlayControlMode) => void>(),
}));
vi.mock("../../../lib/ipc", async original => ({
  ...await original<typeof import("../../../lib/ipc")>(),
  get isTauri() { return native.enabled; },
  overlayControlGetState: async () => native.mode,
  overlayControlSetIslandWidth: async () => {},
  overlayControlSetPanelHeight: async () => {},
  listenOverlayPointerMotion: async () => () => {},
  listenOverlayControlMode: async (handler: (mode: OverlayControlMode) => void) => {
    native.listeners.add(handler);
    return () => { native.listeners.delete(handler); };
  },
}));
vi.mock("@tauri-apps/api/window", async original => ({
  ...await original<typeof import("@tauri-apps/api/window")>(),
  getCurrentWindow: () => ({ setSize: async () => {} }),
}));
vi.mock("../../../windows/overlay/status/PulseRing", () => ({ PulseRing: () => null }));
vi.mock("../../../windows/overlay/interaction/ResizeHandles", () => ({ ResizeHandles: () => null }));
vi.mock("../../../windows/overlay-control/panel/CaptureStatusRow", () => ({ CaptureStatusRow: () => null }));
vi.mock("../../../lib/shortcuts/useDesktopShortcuts", () => ({ useDesktopShortcuts: () => ({ nativeShortcuts: true, commands: null }) }));
vi.mock("../../../windows/overlay/timeline/Timeline", () => ({ Timeline: ({ blocks }: { blocks: { source: string | null }[] }) =>
  <div data-testid="retained-subtitles">{blocks.map(block => block.source).join(" ")}</div> }));

const initial = useStore.getState();
const unsupportedLanguage = "audio3_error.setup.unsupported_language.UNSUPPORTED_LANGUAGE";
const timeout = "audio3_error.recognition.timeout.LOCAL_TIMEOUT";
const surfaces = ["overlay", "history", "immersive", "collapsed", "locked", "control", "settings", "compact-settings"] as const;
type Surface = typeof surfaces[number];
const isOverlaySurface = (surface: Surface) => ["overlay", "history", "immersive", "collapsed", "locked"].includes(surface);
let host: HTMLDivElement, root: Root;
let start: Mock<typeof initial.start>, showSettings: Mock<typeof initial.showSettings>, setOverlayCollapsed: Mock<typeof initial.setOverlayCollapsed>;

beforeEach(() => {
  native.enabled = false; native.mode = "island"; native.listeners.clear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  window.history.replaceState(null, "", "?mode=panel");
  start = vi.fn<typeof initial.start>().mockResolvedValue(undefined);
  showSettings = vi.fn<typeof initial.showSettings>().mockResolvedValue(undefined);
  setOverlayCollapsed = vi.fn<typeof initial.setOverlayCollapsed>().mockResolvedValue(undefined);
  useStore.setState({ ...initial, start, showSettings, setOverlayCollapsed,
    settings: { ...initial.settings, pulseAnimation: false, subtitleAnimation: false, subtitleDisplayMode: "original",
      activeProfileId: "custom", targetLanguage: "original", sourceLanguage: "ja",
      profiles: [{ id: "custom", provider: "customDashScopeASR", name: "Speech fixture", credentialState: "present" }] },
    session: { ...initial.session, isActive: false, isPaused: false, status: { kind: "error", message: unsupportedLanguage } },
  }, true);
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount()); host.remove();
  useStore.setState(initial, true); setStoredUiLanguage("system");
  window.history.replaceState(null, "", window.location.pathname);
  vi.unstubAllGlobals();
});

async function mount(surface: Surface) {
  if (["history", "immersive", "collapsed", "locked"].includes(surface)) {
    useStore.setState(state => ({
      session: { ...state.session, isOverlayCollapsed: surface === "collapsed",
        subtitles: { ...state.session.subtitles, source: { text: "Retained synthetic subtitle", isFinal: true } } },
      settings: { ...state.settings, subtitleBlendsWithBackground: surface === "immersive", isOverlayLocked: surface === "locked" },
    }));
  }
  await act(async () => root.render(
    surface === "control" ? <OverlayControlWindow />
      : surface === "settings" || surface === "compact-settings"
        ? <SubtitleSessionControls compact={surface === "compact-settings"} onConfigure={target => void showSettings(target)} />
        : <OverlayWindow />,
  ));
}

const feedback = () => host.querySelector<HTMLElement>(".session-error-feedback")!;
const configure = () => feedback().querySelector<HTMLButtonElement>("button")!;
const toolbarButtons = () => [...host.querySelectorAll<HTMLButtonElement>(".overlay-action-strip button")];

it.each(["en"] as const)("keeps localized unsupported-language causes and configuration actions visible on every surface in %s", async language => {
  setStoredUiLanguage(language);
  for (const surface of surfaces) {
    await act(async () => root.render(null));
    await mount(surface);
    expect(feedback().getAttribute("role")).toBe("alert");
    expect(feedback().querySelector("p")?.textContent).toBe(isOverlaySurface(surface) ? audio3ErrorSummary(unsupportedLanguage) : audio3ErrorMessage(unsupportedLanguage));
    expect(feedback().closest('[aria-hidden="true"], [role="tooltip"]')).toBeNull();
    expect(host.textContent).not.toContain(unsupportedLanguage);
    expect(configure().textContent).toBe(I18N.settings.openSpeechSettings);
    expect(feedback().querySelectorAll("button")).toHaveLength(1);
    expect([...host.querySelectorAll("button")].some(button => button.textContent === I18N.settings.sessionRetry)).toBe(false);
    if (["history", "immersive", "collapsed", "locked"].includes(surface)) {
      expect(host.querySelector('[data-testid="retained-subtitles"]')?.textContent).toContain("Retained synthetic subtitle");
      expect(host.querySelector(".overlay-swap-collapsed, [data-presentation='background-blend']")).toBeNull();
      expect(host.querySelector<HTMLButtonElement>('[data-testid="overlay-drag-area"]')?.disabled).toBe(false);
    }
    await act(async () => configure().focus());
    expect(document.activeElement).toBe(configure());
    await act(async () => configure().click());
    expect(showSettings).toHaveBeenLastCalledWith("voice");
    expect(start).not.toHaveBeenCalled();
    expect(setOverlayCollapsed).not.toHaveBeenCalled();
  }
});

it.each(surfaces)("clears only the error presentation when %s recovers", async surface => {
  setStoredUiLanguage("en");
  await mount(surface);
  const settings = useStore.getState().settings;
  const subtitles = useStore.getState().session.subtitles;
  await act(async () => useStore.setState(state => ({ session: { ...state.session, status: { kind: "idle" } } })));
  expect(host.querySelector(".session-error-feedback")).toBeNull();
  expect(useStore.getState().settings).toBe(settings);
  expect(useStore.getState().session.subtitles).toBe(subtitles);
  if (surface === "collapsed") expect(host.querySelector(".overlay-swap-collapsed")).not.toBeNull();
  if (surface === "immersive") expect(host.querySelector('[data-presentation="background-blend"]')).not.toBeNull();
});

it.each(["overlay", "control", "settings", "compact-settings"] as const)("retains retry for a transient failure in %s", async surface => {
  setStoredUiLanguage("en");
  useStore.setState(state => ({ session: { ...state.session, status: { kind: "error", message: timeout } } }));
  await mount(surface);
  const retry = [...host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.sessionRetry)!;
  expect(retry).toBeDefined();
  expect(feedback().querySelector("p")?.textContent).toBe(isOverlaySurface(surface) ? audio3ErrorSummary(timeout) : audio3ErrorMessage(timeout));
  await act(async () => retry.click());
  expect(start).toHaveBeenCalledOnce();
  expect(showSettings).not.toHaveBeenCalled();
});

it.each(["overlay", "control"] as const)("guards configuration actions and sanitizes their failures in %s", async surface => {
  let reject!: (error: Error) => void;
  showSettings.mockImplementationOnce(() => new Promise<void>((_resolve, fail) => { reject = fail; }));
  await mount(surface);
  await act(async () => { configure().click(); configure().click(); });
  expect(showSettings).toHaveBeenCalledOnce();
  expect(configure().disabled).toBe(true);
  await act(async () => reject(new Error("private rejected settings action")));
  expect(configure().disabled).toBe(false);
  expect(host.textContent).not.toContain("private rejected settings action");
  expect(feedback().querySelector("p")?.textContent).toBe(isOverlaySurface(surface) ? audio3ErrorSummary(unsupportedLanguage) : audio3ErrorMessage(unsupportedLanguage));
  await act(async () => configure().click());
  expect(showSettings).toHaveBeenCalledTimes(2);
});

it("routes the settings start switch to configuration while a configuration error remains", async () => {
  await mount("settings");
  const toggle = host.querySelector<HTMLButtonElement>('[role="switch"]')!;
  await act(async () => toggle.click());
  expect(showSettings).toHaveBeenCalledExactlyOnceWith("voice");
  expect(start).not.toHaveBeenCalled();
});

it.each(["overlay", "control", "settings", "compact-settings"] as const)("never exposes an unrecognized provider message in %s", async surface => {
  useStore.setState(state => ({ session: { ...state.session, status: { kind: "error", message: "provider-private-text synthetic-key" } } }));
  await mount(surface);
  expect(feedback().querySelector("p")?.textContent).toBe(I18N.settings.sessionError);
  expect(host.textContent).not.toMatch(/provider-private-text|synthetic-key/);
});

it.each(["en"] as const)("shows an Audio3 startup transport cause and usable retry across surfaces in %s", async language => {
  setStoredUiLanguage(language);
  const error = "The speech recognition transport failed.";
  useStore.setState(state => ({ session: { ...state.session, status: { kind: "error", message: error } } }));
  for (const surface of surfaces) {
    await act(async () => root.render(null));
    start.mockClear();
    await mount(surface);
    expect(feedback().querySelector("p")?.textContent).toBe(isOverlaySurface(surface) ? localizedSessionErrorSummary(diagnosticCopy().speechUnreachable) : diagnosticCopy().speechUnreachable);
    expect(feedback().closest('[aria-hidden="true"], [role="tooltip"]')).toBeNull();
    expect(host.textContent).not.toContain(error);
    expect(feedback().textContent).not.toContain(I18N.settings.sessionError);
    expect(configure().textContent).toBe(isOverlaySurface(surface) ? I18N.settings.sessionRetry : I18N.settings.openSpeechSettings);
    const retry = [...host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.sessionRetry)!;
    expect(retry).toBeDefined();
    await act(async () => retry.click());
    expect(start).toHaveBeenCalledOnce();
    expect(showSettings).not.toHaveBeenCalled();
  }
});

// Error presentation is interactive even when the saved reading mode is locked.
it.each(["overlay", "history", "immersive", "collapsed", "locked"] as const)("keeps movement, close and explicit recovery usable through %s configuration errors", async surface => {
  await mount(surface);
  const drag = host.querySelector<HTMLButtonElement>('[data-testid="overlay-drag-area"]')!;
  expect(drag.disabled).toBe(false);
  expect(drag.tabIndex).toBe(-1);
  expect(host.querySelector(".overlay-surface")?.hasAttribute("data-overlay-chrome-pinned")).toBe(true);
  const topActions = toolbarButtons();
  expect(topActions.map(button => button.getAttribute("aria-label"))).toEqual([
    I18N.overlay.collapseSubtitle, I18N.overlay.clearSubtitles, I18N.overlay.enterImmersiveMode,
    I18N.overlay.lockPosition, I18N.overlay.openSettings, I18N.overlay.closeSubtitles,
  ]);
  expect(topActions.map(button => button.disabled)).toEqual([true, surface === "overlay", true, true, false, false]);
  expect(configure().textContent).toBe(I18N.settings.openSpeechSettings);
  expect(configure().disabled).toBe(false);
  await act(async () => configure().click());
  expect(showSettings).toHaveBeenCalledExactlyOnceWith("voice");
  expect(setOverlayCollapsed).not.toHaveBeenCalled();
  const settings = useStore.getState().settings;
  await act(async () => useStore.setState(state => ({ session: { ...state.session, isActive: true, status: { kind: "listening" } } })));
  expect(useStore.getState().settings).toBe(settings);
  expect(host.querySelector(".session-error-feedback")).toBeNull();
  if (surface === "locked" || surface === "immersive") {
    expect(host.querySelector(".overlay-control-button")).toBeNull();
  } else if (surface === "collapsed") {
    expect(host.querySelector<HTMLButtonElement>('[data-testid="expand-subtitles"]')?.disabled).toBe(false);
  } else {
    expect(host.querySelector<HTMLButtonElement>('[data-testid="collapse-subtitles"]')?.disabled).toBe(false);
  }
});

it.each(["en"] as const)("assigns detailed %s recovery to the open overlay control panel", async language => {
  setStoredUiLanguage(language);
  native.enabled = true;
  useStore.setState(state => ({ session: { ...state.session, status: { kind: "error", message: timeout } } }));
  await mount("overlay");
  const summary = audio3ErrorSummary(timeout);
  const fullMessage = audio3ErrorMessage(timeout);
  expect(feedback().querySelector("p")?.textContent).toBe(summary);
  expect(feedback().querySelectorAll("button")).toHaveLength(1);
  expect(feedback().querySelector("button")?.textContent).toBe(I18N.settings.sessionRetry);
  expect(feedback().textContent).not.toContain(fullMessage);

  native.mode = "panel";
  await act(async () => { for (const listener of native.listeners) listener(native.mode); });
  expect(feedback().querySelector("p")?.textContent).toBe(summary);
  expect(feedback().querySelector("button")).toBeNull();
  const actions = toolbarButtons();
  expect(actions.map(button => button.getAttribute("aria-label"))).toEqual([
    I18N.overlay.retry, I18N.overlay.collapseSubtitle, I18N.overlay.clearSubtitles,
    I18N.overlay.enterImmersiveMode, I18N.overlay.lockPosition, I18N.overlay.openSettings, I18N.overlay.closeSubtitles,
  ]);
  expect(actions.map(button => button.disabled)).toEqual([false, true, true, true, true, false, false]);
  expect(host.querySelector<HTMLButtonElement>('[data-testid="overlay-drag-area"]')?.disabled).toBe(false);

  await mount("control");
  expect(feedback().querySelector("p")?.textContent).toBe(fullMessage);
  expect([...feedback().querySelectorAll("button")].map(button => button.textContent)).toEqual([
    I18N.settings.openSpeechSettings, I18N.settings.sessionRetry,
  ]);

  await mount("overlay");
  expect(feedback().querySelector("button")).toBeNull();
  native.mode = "island";
  await act(async () => { for (const listener of native.listeners) listener(native.mode); });
  const retry = feedback().querySelector<HTMLButtonElement>("button")!;
  expect(retry.textContent).toBe(I18N.settings.sessionRetry);
  await act(async () => retry.click());
  expect(start).toHaveBeenCalledOnce();
  expect(showSettings).not.toHaveBeenCalled();
});


it.each(["en"] as const)("opens Apple resources instead of retrying missing resources across %s surfaces", async language => {
  setStoredUiLanguage(language);
  useStore.setState(state => ({
    settings: { ...state.settings, activeProfileId: "apple", profiles: [{ id: "apple", provider: "appleSpeech", name: "Apple Speech", credentialState: "missing" }] },
    session: { ...state.session, status: { kind: "error", message: "apple_speech_assets_missing" } },
  }));
  for (const surface of surfaces) {
    await act(async () => root.render(null));
    showSettings.mockClear();
    await mount(surface);
    expect(feedback().querySelector("p")?.textContent).toBe(isOverlaySurface(surface) ? localizedSessionErrorSummary(I18N.settings.appleSpeechAssetsMissing) : I18N.settings.appleSpeechAssetsMissing);
    expect(configure().textContent).toBe(I18N.settings.appleSpeechOpenResources);
    expect(feedback().querySelectorAll("button")).toHaveLength(1);
    expect([...host.querySelectorAll("button")].some(button => button.textContent === I18N.settings.sessionRetry)).toBe(false);
    expect(host.textContent).not.toContain("apple_speech_assets_missing");
    await act(async () => configure().click());
    expect(showSettings).toHaveBeenCalledExactlyOnceWith("appleSpeechResources");
    expect(start).not.toHaveBeenCalled();
  }
});

it.each(["apple_speech_preparing", "apple_speech_prepare_failed"])("opens the resource state for %s without starting subtitles", async message => {
  useStore.setState(state => ({ session: { ...state.session, status: { kind: "error", message } } }));
  await mount("settings");
  expect(configure().textContent).toBe(I18N.settings.appleSpeechOpenResources);
  await act(async () => host.querySelector<HTMLButtonElement>('[role="switch"]')!.click());
  expect(showSettings).toHaveBeenCalledExactlyOnceWith("appleSpeechResources");
  expect(start).not.toHaveBeenCalled();
});

it.each(["control"] as const)("keeps Apple resources discoverable with zero or one ready language in %s", async surface => {
  const stop = vi.fn().mockResolvedValue(undefined);
  const switchSourceLanguage = vi.fn().mockResolvedValue(undefined);
  const saveSettings = vi.fn().mockResolvedValue(undefined);
  useStore.setState(state => ({ stop, switchSourceLanguage, saveSettings,
    settings: { ...state.settings, sourceLanguage: "en", targetLanguage: "original", activeProfileId: "apple",
      profiles: [{ id: "apple", provider: "appleSpeech", name: "Apple Speech", credentialState: "missing" }] },
    session: { ...state.session, status: { kind: "listening" }, isActive: true, isPaused: true },
  }));
  for (const sourceLanguages of [[], ["en"]] as const) {
    await act(async () => root.render(null));
    useStore.setState(state => ({ settings: { ...state.settings,
      languageCapabilities: { profileId: "apple", provider: "appleSpeech", textTranslation: "followService", targetLanguage: "original", sourceLanguages, targetLanguages: ["original"] },
    } }));
    showSettings.mockClear();
    await mount(surface);
    const button = host.querySelector<HTMLButtonElement>(".speech-resources-link")!;
    expect(button.textContent).toBe(I18N.settings.appleSpeechResources);
    expect(button.disabled).toBe(false);
    if (surface === "control") expect(host.querySelector<HTMLButtonElement>(`[role="combobox"][aria-label="${I18N.overlay.sourceLanguage}"]`)?.disabled).toBe(true);
    await act(async () => button.click());
    expect(showSettings).toHaveBeenCalledExactlyOnceWith("appleSpeechResources");
    expect(start).not.toHaveBeenCalled();
    expect(stop).not.toHaveBeenCalled();
    expect(switchSourceLanguage).not.toHaveBeenCalled();
    expect(saveSettings).not.toHaveBeenCalled();
  }
});

it.each(["control"] as const)("shows the compact resource entry only for Apple and handles a failed open in %s", async surface => {
  await mount(surface);
  expect(host.querySelector(".speech-resources-link")).toBeNull();
  await act(async () => useStore.setState(state => ({ settings: { ...state.settings,
    activeProfileId: "apple", profiles: [{ id: "apple", provider: "appleSpeech", name: "Apple Speech", credentialState: "missing" }],
  } })));
  let reject!: (error: Error) => void;
  showSettings.mockImplementationOnce(() => new Promise<void>((_resolve, fail) => { reject = fail; }));
  const button = host.querySelector<HTMLButtonElement>(".speech-resources-link")!;
  await act(async () => { button.click(); button.click(); });
  expect(showSettings).toHaveBeenCalledExactlyOnceWith("appleSpeechResources");
  expect(button.disabled).toBe(true);
  await act(async () => reject(new Error("private-resource-navigation-failure")));
  expect(button.disabled).toBe(false);
  expect(host.textContent).not.toContain("private-resource-navigation-failure");
  expect(host.querySelectorAll('[role="alert"]').length).toBeGreaterThan(1);
});


it.each(["en"] as const)("opens service settings for fixed authentication and configuration failures across %s surfaces", async language => {
  setStoredUiLanguage(language);
  const labels = diagnosticCopy();
  for (const [error, message] of [
    ["credential_authentication_failed", labels.auth],
    ["custom_speech_authentication_failed", labels.auth],
    ["custom_speech_credentials_missing", labels.missing],
    ["custom_speech_endpoint_invalid", I18N.settings.customSpeechEndpointInvalid],
    ["custom_speech_model_invalid", I18N.settings.customSpeechModelInvalid],
    ["text_translation_credentials_missing", labels.missing],
    ["Add a Google Gemini API key in Settings.", labels.missing],
    ["Enter a valid Azure OpenAI resource endpoint in Settings.", labels.reasons.invalidConfiguration],
    ["Baidu realtime translation requires an explicit supported source language.", I18N.settings.languageSwitchUnsupported],
  ]) {
    const target = error === "custom_speech_model_invalid" ? "activeProfile"
      : message === I18N.settings.languageSwitchUnsupported ? "voice" : "service";
    for (const surface of surfaces) {
      await act(async () => root.render(null));
      useStore.setState(state => ({ session: { ...state.session, status: { kind: "error", message: error } } }));
      showSettings.mockClear();
      await mount(surface);
      expect(feedback().querySelector("p")?.textContent).toBe(isOverlaySurface(surface) ? localizedSessionErrorSummary(message) : message);
      expect(configure().textContent).toBe(target === "activeProfile" ? I18N.overlay.openCurrentProfile
        : target === "voice" ? I18N.settings.openSpeechSettings : I18N.settings.configureService);
      expect(feedback().querySelectorAll("button")).toHaveLength(1);
      expect([...host.querySelectorAll("button")].some(button => button.textContent === I18N.settings.sessionRetry)).toBe(false);
      await act(async () => configure().click());
      expect(showSettings).toHaveBeenCalledExactlyOnceWith(target);
      expect(start).not.toHaveBeenCalled();
      if (surface === "settings" || surface === "compact-settings") {
        showSettings.mockClear();
        await act(async () => host.querySelector<HTMLButtonElement>('[role="switch"]')!.click());
        expect(showSettings).toHaveBeenCalledExactlyOnceWith(target);
        expect(start).not.toHaveBeenCalled();
      }
    }
  }
});

it.each(["en"] as const)("retains retry for built-in timeouts and unclassified rejections across %s surfaces", async language => {
  setStoredUiLanguage(language);
  for (const error of [
    "Gemini Live Translation did not confirm the session configuration in time.",
    "Baidu realtime translation rejected the session configuration.",
    "Baidu realtime translation rejected the session configuration (code 31003).",
  ]) {
    for (const surface of ["overlay", "control", "settings", "compact-settings"] as const) {
      await act(async () => root.render(null));
      useStore.setState(state => ({ session: { ...state.session, status: { kind: "error", message: error } } }));
      start.mockClear();
      await mount(surface);
      const retry = [...host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === I18N.settings.sessionRetry)!;
      expect(retry).toBeDefined();
      await act(async () => retry.click());
      expect(start).toHaveBeenCalledOnce();
      expect(showSettings).not.toHaveBeenCalled();
    }
  }
});

const quotaErrors = [
  "openai_realtime_quota_exhausted", "custom_speech_quota_exhausted", "translation_quota_exhausted",
  "openrouter_scribe_quota_exhausted", "tencent_quota_exhausted",
] as const;

const retryButton = () => [...host.querySelectorAll<HTMLButtonElement>("button")]
  .find(button => button.textContent === I18N.settings.sessionRetry);

it.each(["overlay", "control", "settings", "compact-settings"] as const)(
  "keeps an explicit retry and the current profile accessible after a top-up in %s", async surface => {
    for (const [index, message] of quotaErrors.entries()) {
      await act(async () => root.render(null));
      setStoredUiLanguage((["zh", "ar", "en", "ja", "uk"] as const)[index]);
      showSettings.mockClear();
      start.mockClear();
      useStore.setState(state => ({ session: { ...state.session, status: { kind: "error", message } } }));
      const { settings, session } = useStore.getState();
      await mount(surface);
      expect(feedback().textContent).not.toContain(message);
      expect(retryButton(), message).toBeDefined();
      expect(configure().textContent).toBe(I18N.overlay.openCurrentProfile);
      expect(start).not.toHaveBeenCalled();
      await act(async () => { retryButton()!.click(); retryButton()!.click(); });
      expect(start).toHaveBeenCalledOnce();
      expect(showSettings).not.toHaveBeenCalled();
      expect(useStore.getState().settings).toBe(settings);
      expect(useStore.getState().session.subtitles).toBe(session.subtitles);
    }
  },
);

it.each(["overlay", "control", "settings"] as const)(
  "opens only the current configuration for quota errors until the required credentials are available in %s", async surface => {
    for (const credentialState of ["missing", "unavailable", "present"] as const) {
      await act(async () => root.render(null));
      showSettings.mockClear();
      useStore.setState(state => ({
        settings: { ...state.settings, targetLanguage: "en", profiles: [
          { id: "other", provider: "openAIRealtime", name: "Other", credentialState: "present" },
          { id: "custom", provider: "customOpenAIHttpASR", name: "Current", speechCredentialState: "present", credentialState },
        ] },
        session: { ...state.session, status: { kind: "error", message: "translation_quota_exhausted" } },
      }));
      await mount(surface);
      expect(Boolean(retryButton())).toBe(credentialState === "present");
      await act(async () => configure().click());
      expect(showSettings).toHaveBeenCalledExactlyOnceWith("activeProfile");
      expect(start).not.toHaveBeenCalled();
    }
  },
);

it.each(UI_LANGUAGES)("retries the current app only on explicit action in %s", async language => {
  setStoredUiLanguage(language);
  vi.stubGlobal("navigator", { userAgent: "Macintosh" });
  const target = { kind: "application" as const, id: "example.player", name: "Player" };
  const switchSystemAudioTarget = vi.fn();
  useStore.setState(state => ({ switchSystemAudioTarget,
    settings: { ...state.settings, audioInput: "both", systemAudioTarget: target },
    session: { ...state.session, status: { kind: "error", message: "application_audio_unavailable" } },
  }));
  await mount("control");
  expect(feedback().textContent).toContain(applicationAudioCopy(language).unavailable);
  expect(configure().textContent).toBe(I18N.settings.audioInputTitle);
  expect(start).not.toHaveBeenCalled();
  const retry = retryButton()!;
  expect(retry.disabled).toBe(false);
  await act(async () => { retry.click(); retry.click(); });
  expect(start).toHaveBeenCalledOnce();
  expect(showSettings).not.toHaveBeenCalled();
  expect(switchSystemAudioTarget).not.toHaveBeenCalled();
  expect(useStore.getState().settings.systemAudioTarget).toEqual(target);
});

it.each(surfaces)("retains source recovery on %s without starting a paused session", async surface => {
  useStore.setState(state => ({ session: { ...state.session, isActive: true, isPaused: true,
    status: { kind: "listening" }, pausedTargetUnavailable: true } }));
  await mount(surface);
  expect(host.textContent).toContain(applicationAudioCopy().unavailable);
  expect([...host.querySelectorAll("button")].some(button => button.textContent === I18N.settings.sessionRetry)).toBe(false);
  if (!isOverlaySurface(surface)) {
    expect(configure().textContent).toBe(I18N.settings.audioInputTitle);
    await act(async () => configure().click());
    expect(showSettings).toHaveBeenCalledExactlyOnceWith("voice");
  }
  expect(start).not.toHaveBeenCalled();
  await act(async () => useStore.setState(state => ({ session: { ...state.session, pausedTargetUnavailable: false } })));
  expect(host.textContent).not.toContain(applicationAudioCopy().unavailable);
});
