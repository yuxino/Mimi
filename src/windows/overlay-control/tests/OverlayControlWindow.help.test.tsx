// @vitest-environment happy-dom
import { invoke } from "@tauri-apps/api/core";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { systemAudioPermissionCopy } from "../../../lib/audio/systemAudioPermissions";
import { applicationAudioCopy } from "../../../lib/audio/applicationAudio";
import { I18N, setStoredUiLanguage } from "../../../lib/i18n";
import { TARGET_LANGUAGE_DISPLAY_NAMES, type SessionStateEvent, type SettingsSnapshot, type TargetLanguage } from "../../../lib/types";
import type { OverlayControlMode } from "../../../lib/ipc";
import { disposeStoreSnapshotStreams, useStore } from "../../../lib/store";
import { Timeline } from "../../overlay/timeline/Timeline";
import { OverlayControlWindow } from "../OverlayControlWindow";

const native = vi.hoisted(() => ({
  onMode: undefined as ((mode: OverlayControlMode) => void) | undefined,
  onSession: undefined as ((state: SessionStateEvent) => void) | undefined,
  onSettings: undefined as ((settings: SettingsSnapshot) => void) | undefined,
  hide: vi.fn(async () => {}),
}));
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(async () => null) }));
vi.mock("../../../lib/ipc", async original => ({
  ...await original<typeof import("../../../lib/ipc")>(), isTauri: true,
  overlayControlGetState: async () => "panel",
  overlayControlSetIslandWidth: async () => {}, overlayControlSetPanelHeight: async () => {},
  overlayPopoverHide: native.hide,
  listenSettingsChanged: async (callback: (settings: SettingsSnapshot) => void) => {
    native.onSettings = callback; return () => { native.onSettings = undefined; };
  },
  listenSessionState: async (callback: (state: SessionStateEvent) => void) => {
    native.onSession = callback; return () => { native.onSession = undefined; };
  },
  listenOverlayControlMode: async (callback: (mode: OverlayControlMode) => void) => {
    native.onMode = callback; return () => { native.onMode = undefined; };
  },
}));

it("honors the saved divider preference across native immersive changes", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  disposeStoreSnapshotStreams();
  const initial = useStore.getState();
  let savedSettings: SettingsSnapshot = { ...initial.settings, uiLanguage: "en",
    showSubtitleDividers: false, subtitleBlendsWithBackground: false };
  const session = { ...initial.session, status: { kind: "listening" as const }, isActive: true };
  const save = vi.fn();
  vi.mocked(invoke).mockImplementation(async command => {
    if (command === "settings_get") return savedSettings;
    if (command === "session_get_state") return session;
    if (command === "settings_save") return save();
    return null;
  });
  useStore.setState({ ...initial, initialized: false }, true);
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  const subtitleMarkup = () => {
    const settings = useStore.getState().settings;
    return renderToStaticMarkup(<Timeline
      blocks={[
        { id: "first", createdAt: 1, presentation: "history", source: "First fixture", translation: null },
        { id: "second", createdAt: 2, presentation: "history", source: "Second fixture", translation: null },
      ]}
      fontSize={18} alignment="center" color="white" displayMode="original"
      showSubtitleDividers={settings.showSubtitleDividers}
      blendsWithBackground={settings.subtitleBlendsWithBackground}
    />);
  };
  try {
    await act(async () => { await useStore.getState().init(); root.render(<OverlayControlWindow />); });
    expect(useStore.getState().initializationStatus).toBe("ready");
    expect(subtitleMarkup()).not.toContain("subtitle-separator");
    // A preference broadcast from Settings still reaches the timeline.
    await act(async () => {
      savedSettings = { ...savedSettings, showSubtitleDividers: true };
      native.onSettings!(savedSettings);
    });
    expect(useStore.getState().settings.showSubtitleDividers).toBe(true);
    expect(subtitleMarkup()).toContain("subtitle-separator");
    for (const immersive of [true, false]) {
      await act(async () => {
        savedSettings = { ...savedSettings, subtitleBlendsWithBackground: immersive };
        native.onSettings!(savedSettings);
      });
      expect(useStore.getState().settings.showSubtitleDividers).toBe(true);
      expect(subtitleMarkup().includes("subtitle-separator")).toBe(!immersive);
    }
    expect(save).not.toHaveBeenCalled();
    expect(useStore.getState().session).toBe(session);
  } finally {
    await act(async () => root.unmount()); host.remove(); disposeStoreSnapshotStreams();
    useStore.setState(initial, true); setStoredUiLanguage("system"); native.hide.mockClear();
    vi.mocked(invoke).mockImplementation(async () => null); vi.unstubAllGlobals();
  }
});

it("closes focused source help before Escape dismisses the actual control panel", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  // Complete the panel's opening autofocus before the user tabs to help.
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const initial = useStore.getState();
  useStore.setState({ settings: { ...initial.settings, audioInput: "both" } });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<OverlayControlWindow />));
    expect(host.querySelector('[role="dialog"]')).not.toBeNull();
    const help = host.querySelector<HTMLButtonElement>('.overlay-control-capture .settings-help-control__button')!;
    await act(async () => help.focus());
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
    const escape = () => help.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await act(async () => { escape(); });
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    expect(document.activeElement).toBe(help);
    expect(native.hide).not.toHaveBeenCalled();
    await act(async () => { escape(); });
    expect(native.hide).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount()); host.remove();
    useStore.setState(initial, true); native.hide.mockClear(); vi.unstubAllGlobals();
  }
});

it("retains Original across panel reopen and sends the manually chosen translation target", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const initial = useStore.getState();
  const switchTargetLanguage = vi.fn(async (targetLanguage: TargetLanguage) => {
    useStore.setState({ settings: { ...useStore.getState().settings, targetLanguage } });
  });
  useStore.setState({ settings: { ...initial.settings, sourceLanguage: "en", targetLanguage: "ja", languageCapabilities: undefined,
    activeProfileId: "ali", profiles: [{ id: "ali", name: "Alibaba", provider: "alibabaCloud", credentialState: "present" }] },
    session: { ...initial.session, status: { kind: "listening" }, isActive: true }, switchTargetLanguage });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<OverlayControlWindow />));
    const target = () => host.querySelector<HTMLButtonElement>(`[role="combobox"][aria-label="${I18N.settings.translateTo}"]`)!;
    const choose = async (language: TargetLanguage) => {
      await act(async () => target().click());
      const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
        .find(choice => choice.textContent === TARGET_LANGUAGE_DISPLAY_NAMES[language])!;
      await act(async () => option.click());
    };
    await choose("original");
    expect(switchTargetLanguage).toHaveBeenCalledExactlyOnceWith("original");
    expect(target().textContent).toBe(TARGET_LANGUAGE_DISPLAY_NAMES.original);
    await act(async () => native.onMode!("island"));
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    await act(async () => native.onMode!("panel"));
    expect(target().textContent).toBe(TARGET_LANGUAGE_DISPLAY_NAMES.original);
    await choose("ja");
    expect(switchTargetLanguage).toHaveBeenLastCalledWith("ja");
    expect(target().textContent).toBe(TARGET_LANGUAGE_DISPLAY_NAMES.ja);
  } finally {
    await act(async () => root.unmount()); host.remove();
    useStore.setState(initial, true); native.hide.mockClear(); vi.unstubAllGlobals();
  }
});


it("switches saved profiles through the shared store from the paused floating panel", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const initial = useStore.getState();
  const session = { ...initial.session, status: { kind: "listening" as const }, isActive: true, isPaused: true };
  const settings: SettingsSnapshot = { ...initial.settings, activeProfileId: "first", sourceLanguage: "en", targetLanguage: "zh", languageCapabilities: undefined,
    profiles: [
      { id: "first", name: "First model", provider: "alibabaCloud", credentialState: "present" },
      { id: "second", name: "Second model", provider: "openAIRealtime", credentialState: "present" },
    ] };
  const selectProfile = vi.fn(async (activeProfileId: string) => {
    const snapshot = { ...settings, activeProfileId };
    useStore.setState({ settings: snapshot });
    return snapshot;
  });
  useStore.setState({ settings, session, selectProfile });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<OverlayControlWindow />));
    const picker = () => host.querySelector<HTMLButtonElement>(`.overlay-control-picker--profile [role="combobox"]`)!;
    expect(picker().textContent).toBe("First model");
    expect(picker().disabled).toBe(false);
    await act(async () => picker().click());
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "Second model")!;
    await act(async () => option.click());
    expect(selectProfile).toHaveBeenCalledExactlyOnceWith("second");
    expect(picker().textContent).toBe("Second model");
    expect(useStore.getState().session).toBe(session);
    expect(native.hide).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount()); host.remove();
    useStore.setState(initial, true); native.hide.mockClear(); vi.unstubAllGlobals();
  }
});


it("keeps the floating panel open when Escape belongs to composition or a child control", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("navigator", { userAgent: "Macintosh" });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.mocked(invoke).mockImplementation(async command => command === "audio_applications" ? { supported: true, applications: [] } : null);
  const initial = useStore.getState();
  useStore.setState({ initializationStatus: "ready", settings: { ...initial.settings, systemAudioTarget: { kind: "system" } } });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<OverlayControlWindow />));
    const trigger = host.querySelector<HTMLButtonElement>(`button[aria-label="${applicationAudioCopy().title}"]`)!;
    await act(async () => trigger.click());
    const input = document.querySelector<HTMLInputElement>('.mimi-select__search')!;
    expect(document.activeElement).toBe(input);
    const escape = (options: KeyboardEventInit = {}) =>
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...options });
    for (const composition of [{ isComposing: true }, { keyCode: 229 }]) {
      await act(() => { input.dispatchEvent(escape(composition)); });
      expect(document.querySelector('.mimi-select__search')).toBe(input);
      expect(host.querySelector('[role="dialog"]')).not.toBeNull();
      expect(native.hide).not.toHaveBeenCalled();
    }
    await act(() => { input.dispatchEvent(escape()); });
    expect(document.querySelector('.mimi-select__search')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(native.hide).not.toHaveBeenCalled();
    trigger.addEventListener("keydown", (event) => event.preventDefault(), { once: true });
    await act(() => { trigger.dispatchEvent(escape()); });
    expect(native.hide).not.toHaveBeenCalled();
    await act(() => { trigger.dispatchEvent(escape()); });
    expect(native.hide).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount()); host.remove();
    useStore.setState(initial, true); native.hide.mockClear(); vi.mocked(invoke).mockImplementation(async () => null); vi.unstubAllGlobals();
  }
});

it.each([
  "event first", "reply first", "stopped", "no state update",
  "same copy", "same turn", "visible before churn", "repeated snapshot",
] as const)(
  "keeps retry feedback scoped to the failed session (%s)", async order => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    disposeStoreSnapshotStreams();
    const initial = useStore.getState();
    const settings: SettingsSnapshot = { ...initial.settings, uiLanguage: "zh", audioInput: "system",
      systemAudioTarget: { kind: "application", id: "example.player", name: "Player" },
      sourceLanguage: "en", targetLanguage: "zh", activeProfileId: "example", languageCapabilities: undefined,
      profiles: [{ id: "example", provider: "alibabaCloud", name: "Example", credentialState: "present" }] };
    const lost: SessionStateEvent = { ...initial.session, isPaused: false, isActive: false,
      status: { kind: "error", message: order === "same copy"
        ? "The live translation connection could not be established in time." : "application_audio_unavailable" } };
    const denied = "System audio capture permission was denied.";
    let fail!: (reason: string) => void;
    const invokeMock = vi.mocked(invoke).mockReset().mockImplementation(async command => {
      if (command === "settings_get") return settings;
      if (command === "session_get_state") return lost;
      if (command === "session_start") return new Promise<never>((_, reject) => { fail = reject; });
      return null;
    });
    const host = document.createElement("div"); document.body.append(host);
    const root = createRoot(host);
    const alerts = () => [...host.querySelectorAll('[role="alert"]')].map(el => el.textContent);
    const publish = (status: SessionStateEvent["status"], isPaused = false) => act(async () => {
      native.onSession!({ ...lost, status, isActive: status.kind !== "idle" && status.kind !== "error", isPaused });
    });
    try {
      useStore.setState({ ...initial, initialized: false }, true);
      await act(async () => { await useStore.getState().init(); root.render(<OverlayControlWindow />); });
      const retry = [...host.querySelectorAll("button")].find(b => b.textContent === I18N.settings.sessionRetry)!;
      const initialMessage = order === "same copy" ? "连接超时" : applicationAudioCopy().unavailable;
      expect(alerts()[0]).toContain(initialMessage);
      await act(async () => { retry.click(); retry.click(); });
      if (order === "same copy") {
        await publish({ kind: "error", message: "The live translation connection stopped responding." });
        await act(async () => fail(denied));
        expect(alerts()).toHaveLength(1);
        expect(alerts()[0]).toContain(initialMessage);
      } else if (order === "same turn" || order === "visible before churn") {
        if (order === "visible before churn") {
          await act(async () => fail(denied));
          expect(alerts()[1]).toContain(systemAudioPermissionCopy().denied);
        }
        await act(async () => {
          native.onSession!({ ...lost, status: { kind: "connecting" }, isActive: true });
          native.onSession!({ ...lost, status: { kind: "listening" }, isActive: true });
          native.onSession!({ ...lost, status: { ...lost.status } });
        });
        if (order === "same turn") await act(async () => fail(denied));
        expect(alerts()).toHaveLength(1);
        expect(alerts()[0]).toContain(initialMessage);
      } else if (order === "repeated snapshot") {
        await publish({ ...lost.status });
        await act(async () => fail(denied));
        await publish({ ...lost.status });
        expect(alerts()[1]).toContain(systemAudioPermissionCopy().denied);
      } else if (order === "no state update") {
        await act(async () => fail("private diagnostic"));
        expect(host.textContent).not.toContain("private diagnostic");
        expect(host.textContent).toContain(I18N.overlay.controlActionFailed);
        expect(host.textContent).toContain(applicationAudioCopy().unavailable);
      } else {
        if (order !== "reply first") await publish({ kind: "connecting" });
        if (order === "stopped") {
          await publish({ kind: "stopping" });
          await publish({ kind: "idle" });
          await act(async () => fail("The session start was superseded by a newer request."));
        } else {
          if (order === "reply first") {
            await act(async () => fail(denied));
            expect(host.textContent).toContain(systemAudioPermissionCopy().denied);
          }
          await publish({ kind: "error", message: denied });
          if (order === "event first") await act(async () => fail(denied));
          expect.soft(alerts()).toHaveLength(1);
          expect(alerts()[0]).toContain(systemAudioPermissionCopy().denied);
          expect(host.textContent).toContain(systemAudioPermissionCopy().open);
          expect(host.textContent).not.toContain(denied);
        }
      }
      // A new start or stop from another surface need not close this panel.
      if (order !== "stopped") await publish({ kind: "connecting" });
      expect.soft(alerts()).toEqual([]);
      await publish({ kind: "listening" });
      expect.soft(alerts()).toEqual([]);
      await publish({ kind: "listening" }, true);
      expect(host.querySelector(".overlay-control-header")?.textContent).toContain("暂停");
      expect.soft(alerts()).toEqual([]);
      await publish({ kind: "listening" });
      await publish({ kind: "idle" });
      expect.soft(alerts()).toEqual([]);
      await publish(lost.status);
      expect.soft(alerts()).toHaveLength(1);
      expect(alerts()[0]).toContain(initialMessage);
      expect(native.hide).not.toHaveBeenCalled();
      expect(useStore.getState().settings.systemAudioTarget).toEqual(settings.systemAudioTarget);
      expect(invokeMock.mock.calls.map(([name]) => name).filter(name =>
        (name.startsWith("session_") && name !== "session_get_state") || name === "app_open_audio_privacy_settings")).toEqual(["session_start"]);
    } finally {
      await act(async () => root.unmount()); host.remove(); disposeStoreSnapshotStreams();
      useStore.setState(initial, true); setStoredUiLanguage("system"); native.hide.mockClear();
      invokeMock.mockReset().mockImplementation(async () => null); vi.unstubAllGlobals();
    }
  },
);
