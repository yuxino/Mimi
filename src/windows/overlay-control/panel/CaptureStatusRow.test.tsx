// @vitest-environment happy-dom
import { act, Profiler } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { I18N, setStoredUiLanguage } from "../../../lib/i18n";
import { useStore } from "../../../lib/store";
import { captureSwitchCopy, type CaptureStatus } from "../../../lib/audio/captureStatus";
import { applicationAudioCopy } from "../../../lib/audio/applicationAudio";
import { mergeSettingsSnapshot } from "../../../lib/settings/settingsState";
import type { AudioInput, AudioSource, SessionStateEvent } from "../../../lib/types";
import { CaptureStatusRow } from "./CaptureStatusRow";
import { SettingsToastRegion } from "../../settings/feedback/SettingsToast";
import type { SystemAudioTarget } from "../../../lib/types";

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), switchAudioInput: vi.fn(), switchSystemAudioTarget: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: mocks.invoke }));
vi.mock("../../../lib/ipc", () => ({ isTauri: true, setOverlayPointerCursor: vi.fn() }));
let host: HTMLDivElement;
let root: Root;
const initial = useStore.getState();
const system: CaptureStatus = { kind: "macos_system_mix", strategy: "platform_capture", actualDeviceName: null, observation: { pcmDataRecent: true, soundRecent: true }, systemOutputDeviceName: "Synthetic long headphones name" };
const microphone: CaptureStatus = { kind: "microphone", strategy: "default_input", actualDeviceName: "Synthetic microphone", systemOutputDeviceName: "Unrelated output", observation: { pcmDataRecent: false, soundRecent: false } };
const dual: CaptureStatus = { ...system, kind: "both", sources: [
  { ...system, audioSource: "system" }, { ...microphone, audioSource: "microphone" },
] };

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  setStoredUiLanguage("en");
  useStore.setState({ ...initial, settings: { ...initial.settings, microphoneInputAvailable: true }, initializationStatus: "ready", switchAudioInput: mocks.switchAudioInput, switchSystemAudioTarget: mocks.switchSystemAudioTarget, session: { ...initial.session, status: { kind: "listening" }, isActive: true, isPaused: false } }, true);
  mocks.invoke.mockResolvedValue(system);
  mocks.switchAudioInput.mockImplementation(async (audioInput: AudioInput) => {
    useStore.setState(state => ({ settings: { ...state.settings, audioInput, recordSessionAudio: false } }));
  });
  mocks.switchSystemAudioTarget.mockImplementation(async (target: SystemAudioTarget) => {
    useStore.setState(state => ({ settings: mergeSettingsSnapshot(state.settings, { systemAudioTarget: target }) }));
  });
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount()); host.remove(); useStore.setState(initial, true);
  setStoredUiLanguage("system"); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();
});
async function mount(disabled = false) { await act(async () => root.render(<><SettingsToastRegion /><CaptureStatusRow disabled={disabled} /></>)); }
function row(source: AudioSource) { return host.querySelector<HTMLElement>(`[data-audio-source="${source}"]`)!; }
function toggle(source: AudioSource) { return row(source).querySelector<HTMLButtonElement>('[role="switch"]')!; }
function description(source: AudioSource) { return row(source).querySelector('.settings-help-control__description')?.textContent ?? ""; }
function status(source: AudioSource) { return description(source).split("\n")[0]; }
async function session(patch: Partial<SessionStateEvent>) { await act(async () => useStore.setState(state => ({ session: { ...state.session, ...patch } }))); }

it("keeps stable polls out of React while changed observations and failed reads still recover", async () => {
  vi.useFakeTimers();
  mocks.invoke.mockImplementation(async () => structuredClone(system));
  let commits = 0;
  await act(async () => root.render(<Profiler id="capture-status" onRender={() => { commits++; }}><CaptureStatusRow /></Profiler>));
  const initialCommits = commits;
  for (let poll = 0; poll < 5; poll++) await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(mocks.invoke).toHaveBeenCalledTimes(6);
  expect(commits).toBe(initialCommits);
  expect(status("system")).toBe("Receiving sound");
  mocks.invoke.mockResolvedValueOnce({ ...system, observation: { pcmDataRecent: true, soundRecent: false } });
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(status("system")).toBe("No sound");
  mocks.invoke.mockRejectedValueOnce(new Error("synthetic-private-read-error"));
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(status("system")).toBe("Waiting for audio");
  expect(description("system")).not.toContain("Synthetic long headphones name");
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(status("system")).toBe("Receiving sound");
  expect(description("system")).toContain("Synthetic long headphones name");
  expect(host.textContent).not.toContain("synthetic-private-read-error");
});

it("publishes changed metadata for each source without depending on aggregate changes", async () => {
  vi.useFakeTimers();
  useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable: true, audioInput: "both" } });
  mocks.invoke.mockResolvedValue(structuredClone(dual));
  await mount();
  mocks.invoke.mockResolvedValue({ ...dual, sources: [
    { ...microphone, audioSource: "microphone", actualDeviceName: "New synthetic microphone", observation: { pcmDataRecent: true, soundRecent: true } },
    { ...system, audioSource: "system", systemOutputDeviceName: "New synthetic speakers" },
  ] });
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(status("microphone")).toBe("Receiving sound");
  expect(description("microphone")).toContain("Capture device: New synthetic microphone");
  expect(description("system")).toContain("System output: New synthetic speakers");
  mocks.invoke.mockResolvedValue({ ...system, kind: "both" });
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(status("system")).toBe("Waiting for audio");
  expect(status("microphone")).toBe("Waiting for audio");
});

it("refreshes locale copy and invalidates equal observations across lifecycle stamps", async () => {
  vi.useFakeTimers();
  mocks.invoke.mockImplementation(async () => structuredClone(system));
  await mount();
  setStoredUiLanguage("ja");
  await mount();
  expect(toggle("system").textContent).toBe("システム音声");
  expect(status("system")).toBe("音声を受信中");
  await session({ isPaused: true });
  expect(status("system")).toBe("一時停止中");
  let finish!: (value: CaptureStatus) => void;
  mocks.invoke.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await session({ isPaused: false });
  expect(status("system")).toBe("音声待ち");
  expect(description("system")).not.toContain("Synthetic long headphones name");
  await act(async () => finish(structuredClone(system)));
  expect(status("system")).toBe("音声を受信中");
});

it("keeps source hover quiet and reveals details from the heading help", async () => {
  await mount();
  expect(host.querySelectorAll('[role="switch"]')).toHaveLength(2);
  expect(toggle("system").getAttribute("aria-checked")).toBe("true");
  expect(toggle("microphone").getAttribute("aria-checked")).toBe("false");
  expect(toggle("system").disabled).toBe(true);
  expect(toggle("microphone").disabled).toBe(false);
  expect(toggle("system").textContent).toBe("System audio");
  expect(host.querySelectorAll('.settings-help-control__button')).toHaveLength(1);
  expect(host.querySelector('.overlay-control-capture h2')?.textContent).toBe("Audio input");
  expect(host.querySelector('[data-audio-source="system"] .application-audio-picker')).not.toBeNull();
  expect(host.querySelector('[data-audio-source="microphone"] .application-audio-picker')).toBeNull();
  expect(status("system")).toBe("Receiving sound");
  expect(status("microphone")).toBe("Off");
  expect(host.querySelector('[role="status"]')).toBeNull();
  expect(host.querySelector('.overlay-control-capture__settings')).toBeNull();
  expect(description("system")).toContain("System output: Synthetic long headphones name");
  expect(description("system")).toContain("Keep at least one input on");
  expect(description("microphone")).not.toContain("Waiting for audio");
  for (const source of ["system", "microphone"] as const) {
    const control = toggle(source);
    expect(control.hasAttribute("title")).toBe(false);
    const descriptionId = control.getAttribute("aria-describedby");
    expect(descriptionId && document.getElementById(descriptionId)?.textContent).toBe(description(source));
    await act(() => control.dispatchEvent(new MouseEvent("mousemove", { bubbles: true })));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  }
  const button = host.querySelector<HTMLButtonElement>('.settings-help-control__button')!;
  const matches = button.matches.bind(button);
  vi.spyOn(button, "matches").mockImplementation(selector => selector === ":focus-visible" || matches(selector));
  await act(() => button.focus());
  expect(document.querySelector('[role="tooltip"]')?.textContent).toContain("Keep at least one input on");
  expect(document.querySelector('[role="tooltip"]')?.textContent).toContain("Synthetic long headphones name");
  expect(document.querySelector('[role="tooltip"]')?.textContent).toContain("Microphone · Off");
});

it("switches independently while listening, keeping at least one input selected", async () => {
  await mount();
  expect(host.querySelector('.application-audio-picker')).not.toBeNull();
  await act(async () => toggle("system").click());
  expect(mocks.switchAudioInput).not.toHaveBeenCalled();
  await act(async () => toggle("microphone").click());
  expect(mocks.switchAudioInput).toHaveBeenLastCalledWith("both");
  expect(toggle("system").disabled).toBe(false);
  expect(toggle("microphone").getAttribute("aria-checked")).toBe("true");
  await act(async () => toggle("system").click());
  expect(mocks.switchAudioInput).toHaveBeenLastCalledWith("microphone");
  expect(toggle("system").getAttribute("aria-checked")).toBe("false");
  expect(toggle("microphone").disabled).toBe(true);
  expect(host.querySelector('.application-audio-picker')).toBeNull();
  await act(async () => toggle("system").click());
  await act(async () => toggle("microphone").click());
  expect(mocks.switchAudioInput).toHaveBeenLastCalledWith("system");
  expect(toggle("system").disabled).toBe(true);
  expect(host.querySelector('.application-audio-picker')).not.toBeNull();
});

it("locks both switches while a change is pending and ignores repeated clicks", async () => {
  let resolve!: () => void;
  mocks.switchAudioInput.mockImplementationOnce(() => new Promise<void>(done => { resolve = done; }));
  await mount();
  await act(async () => { toggle("microphone").click(); toggle("microphone").click(); });
  expect(mocks.switchAudioInput).toHaveBeenCalledExactlyOnceWith("both");
  expect(toggle("system").disabled).toBe(true);
  expect(toggle("microphone").disabled).toBe(true);
  expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
  expect(toggle("microphone").getAttribute("aria-checked")).toBe("false");
  await act(async () => resolve());
  expect(toggle("microphone").disabled).toBe(false);
});

it.each(["connecting", "stopping"] as const)("disables switching while %s", async kind => {
  useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable: true, audioInput: "both" } });
  await session({ status: { kind } });
  await mount();
  expect(toggle("system").disabled).toBe(true);
  expect(toggle("microphone").disabled).toBe(true);
  await act(async () => toggle("microphone").click());
  expect(mocks.switchAudioInput).not.toHaveBeenCalled();
});

it("waits for settings initialization and honors the panel action lock", async () => {
  useStore.setState({ initializationStatus: "loading" });
  await mount();
  expect(toggle("microphone").disabled).toBe(true);
  await act(async () => useStore.setState({ initializationStatus: "ready" }));
  expect(toggle("microphone").disabled).toBe(false);
  await mount(true);
  expect(toggle("microphone").disabled).toBe(true);
});

it("allows switching while paused without asking to resume the session", async () => {
  await session({ isPaused: true, isActive: false });
  await mount();
  expect(toggle("microphone").disabled).toBe(false);
  await act(async () => toggle("microphone").click());
  expect(mocks.switchAudioInput).toHaveBeenCalledExactlyOnceWith("both");
  expect(useStore.getState().session.isPaused).toBe(true);
  expect(status("microphone")).toBe("Paused");
  expect(description("microphone")).toContain("Paused subtitles stay paused");
});

it("shows a safe actionable failure and lets the user retry without optimistic switch changes", async () => {
  mocks.switchAudioInput.mockRejectedValueOnce(new Error("synthetic-private-server-error"));
  await mount();
  await act(async () => toggle("microphone").click());
  expect(toggle("microphone").getAttribute("aria-checked")).toBe("false");
  expect(toggle("microphone").disabled).toBe(false);
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(captureSwitchCopy().switchFailed);
  expect(host.textContent).not.toContain("synthetic-private-server-error");
  await act(async () => toggle("microphone").click());
  expect(host.querySelector('[role="alert"]')).toBeNull();
  expect(toggle("microphone").getAttribute("aria-checked")).toBe("true");
});

it("explains a known microphone permission failure without exposing raw errors", async () => {
  mocks.switchAudioInput.mockRejectedValueOnce("Microphone capture permission was denied.");
  await mount();
  await act(async () => toggle("microphone").click());
  expect(host.querySelector('[role="alert"]')?.textContent).toContain("system privacy settings");
});

it("reports a failed panel refresh outside the input row and announces a successful retry", async () => {
  vi.stubGlobal("navigator", { userAgent: "Macintosh" });
  const list = vi.fn()
    .mockRejectedValueOnce(new Error("synthetic-private-error"))
    .mockResolvedValueOnce({ supported: true, applications: [{ id: "test.player", name: "Player" }] });
  mocks.invoke.mockImplementation(async command => command === "audio_applications" ? list() : system);
  await mount();
  const refresh = host.querySelector<HTMLButtonElement>(".application-audio-picker__refresh")!;
  await act(async () => refresh.click());
  expect(host.querySelector(".settings-toast[role=alert]")?.textContent).toBe(applicationAudioCopy().failed);
  expect(row("system").querySelector("[role=alert]")).toBeNull();
  expect(host.textContent).not.toContain("synthetic-private-error");
  await act(async () => refresh.click());
  expect(host.querySelectorAll(".settings-toast")).toHaveLength(1);
  expect(host.querySelector(".settings-toast[role=status]")?.textContent).toBe(applicationAudioCopy().refreshed);
  expect(list).toHaveBeenCalledTimes(2);
  expect(mocks.switchSystemAudioTarget).not.toHaveBeenCalled();
  expect(mocks.switchAudioInput).not.toHaveBeenCalled();
});

it.each([false, true])("selects a real application from the floating panel while paused=%s", async isPaused => {
  vi.stubGlobal("navigator", { userAgent: "Macintosh" });
  Element.prototype.scrollIntoView = vi.fn();
  mocks.invoke.mockImplementation(async command => command === "audio_applications"
    ? { supported: true, applications: [{ id: "example.player", name: "Player" }] } : system);
  await session({ isPaused, isActive: !isPaused });
  await mount();
  expect(mocks.invoke).not.toHaveBeenCalledWith("audio_applications");
  const target = host.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
  expect(target.disabled).toBe(false);
  await act(async () => target.click());
  const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "Player")!;
  await act(async () => option.click());
  expect(mocks.switchSystemAudioTarget).toHaveBeenCalledExactlyOnceWith({ kind: "application", id: "example.player", name: "Player" });
  expect(useStore.getState().session.isPaused).toBe(isPaused);
  expect(target.textContent).toContain("Player");
  expect(mocks.switchAudioInput).not.toHaveBeenCalled();
  expect(host.querySelector(".settings-toast")).toBeNull();
});

it.each(["en"] as const)("searches applications by text in the floating panel in %s", async language => {
  setStoredUiLanguage(language);
  vi.stubGlobal("navigator", { userAgent: "Macintosh" });
  mocks.invoke.mockImplementation(async command => command === "audio_applications"
    ? { supported: true, applications: [
      { id: "example.player", name: "Player", iconDataUrl: "data:image/png;base64,c3ludGhldGlj" },
      { id: "example.chat", name: "Chat" },
    ] } : system);
  await mount();
  const target = host.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
  await act(async () => target.click());
  const input = document.querySelector<HTMLInputElement>('.mimi-select__search')!;
  expect(input.getAttribute("aria-label")).toBe(applicationAudioCopy().search);
  expect(document.activeElement).toBe(input);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "play");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect([...document.querySelectorAll('[role="option"]')].map(node => node.textContent)).toEqual(["Player"]);
  expect(document.querySelector('[role="option"] .mimi-select__icon img')).not.toBeNull();
  await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
  expect(mocks.switchSystemAudioTarget).toHaveBeenCalledExactlyOnceWith({ kind: "application", id: "example.player", name: "Player" });
  expect(target.textContent).toBe("Player");
  expect(target.querySelector('.mimi-select__icon img')).not.toBeNull();
});

it("locks the input switches while an application change is pending and maps known target failures", async () => {
  vi.stubGlobal("navigator", { userAgent: "Macintosh" });
  Element.prototype.scrollIntoView = vi.fn();
  mocks.invoke.mockImplementation(async command => command === "audio_applications"
    ? { supported: true, applications: [{ id: "example.player", name: "Player" }] } : system);
  let reject!: (reason: unknown) => void;
  mocks.switchSystemAudioTarget.mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }));
  await mount();
  const target = host.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
  await act(async () => target.click());
  const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === "Player")!;
  await act(async () => option.click());
  expect(toggle("microphone").disabled).toBe(true);
  await act(async () => toggle("microphone").click());
  expect(mocks.switchAudioInput).not.toHaveBeenCalled();
  await act(async () => reject("application_audio_unavailable"));
  expect(toggle("microphone").disabled).toBe(false);
  expect(host.querySelector('.settings-toast[role="alert"]')?.textContent).toBe(applicationAudioCopy().unavailable);
  expect(target.textContent).toContain(applicationAudioCopy().all);
});

it("explains unavailable application failures from an input toggle", async () => {
  mocks.switchAudioInput.mockRejectedValueOnce("application_audio_unavailable");
  await mount();
  await act(async () => toggle("microphone").click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(applicationAudioCopy().unavailable);
});

it.each([
  ["zh", "收到声音", "未收到音频"], ["en", "Receiving sound", "No audio data"], ["ja", "音声を受信中", "データなし"],
] as const)("keeps truthful independent observations in the accessible descriptions in %s", async (language, sound, noData) => {
  setStoredUiLanguage(language);
  useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable: true, audioInput: "both" } });
  mocks.invoke.mockResolvedValue(dual);
  await mount();
  expect(status("system")).toBe(sound);
  expect(status("microphone")).toBe(noData);
  expect(description("microphone")).toContain("Synthetic microphone");
  expect(description("microphone")).not.toContain("Unrelated output");
  expect(description("microphone")).toContain({ zh: "默认麦克风", en: "default microphone", ja: "既定のマイク" }[language]);
  expect(description("microphone")).toContain({ zh: "用量分别计算", en: "separate recognition and usage", ja: "利用量も個別" }[language]);
  const heading = host.querySelector<HTMLButtonElement>(".settings-help-control__button")!;
  const help = document.getElementById(heading.getAttribute("aria-describedby")!)!.textContent!;
  expect(help).toContain(sound);
  expect(help).toContain(noData);
  expect(help).toContain("Synthetic microphone");
  expect(help).toContain("Synthetic long headphones name");
  const { minimum, switchHelp, dualHelp } = captureSwitchCopy(language);
  for (const shared of [minimum, switchHelp, dualHelp]) {
    expect(help.split(shared)).toHaveLength(2);
  }
});

it("keeps switching available when capture status is unavailable", async () => {
  mocks.invoke.mockRejectedValue(new Error("synthetic-status-failure"));
  await mount();
  expect(status("system")).toBe("Waiting for audio");
  expect(status("microphone")).toBe("Off");
  await act(async () => toggle("microphone").click());
  expect(mocks.switchAudioInput).toHaveBeenCalledExactlyOnceWith("both");
});

it("does not invent per-source sound for a legacy aggregate both response", async () => {
  useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable: true, audioInput: "both" } });
  mocks.invoke.mockResolvedValue({ ...dual, sources: undefined });
  await mount();
  expect(status("system")).toBe("Waiting for audio");
  expect(status("microphone")).toBe("Waiting for audio");
});

it.each([
  [{ status: { kind: "connecting" } }, "Connecting"],
  [{ status: { kind: "stopping" } }, "Stopping"],
  [{ isPaused: true, isActive: false }, "Paused"],
  [{ status: { kind: "error", message: "synthetic-error" }, isActive: false }, "Error"],
  [{ status: { kind: "idle" }, isActive: false }, "Not capturing"],
] satisfies [Partial<SessionStateEvent>, string][])("gives lifecycle %j priority over old sound", async (patch, label) => {
  useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable: true, audioInput: "both" } });
  mocks.invoke.mockResolvedValue(dual);
  await mount();
  mocks.invoke.mockImplementationOnce(() => new Promise(() => {}));
  await session(patch);
  expect(status("system")).toBe(label);
  expect(status("microphone")).toBe(label);
  expect(description("system")).not.toContain("Synthetic long headphones name");
});

it("ignores pending reads from old source and lifecycle stamps, including returning to listening", async () => {
  let finishOld!: (value: CaptureStatus) => void;
  mocks.invoke.mockImplementationOnce(() => new Promise(resolve => { finishOld = resolve; }));
  await mount();
  mocks.invoke.mockResolvedValueOnce(microphone);
  await act(async () => useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable: true, audioInput: "microphone" } }));
  await act(async () => finishOld(system));
  expect(status("microphone")).toBe("No audio data");
  expect(status("system")).toBe("Off");
  expect(description("microphone")).not.toContain("Synthetic long headphones name");
  mocks.invoke.mockImplementationOnce(() => new Promise(() => {}));
  await session({ status: { kind: "connecting" } });
  let finishNew!: (value: CaptureStatus) => void;
  mocks.invoke.mockImplementationOnce(() => new Promise(resolve => { finishNew = resolve; }));
  await session({ status: { kind: "listening" } });
  expect(status("microphone")).toBe("Waiting for audio");
  await act(async () => finishNew({ ...microphone, observation: { pcmDataRecent: true, soundRecent: false } }));
  expect(status("microphone")).toBe("No sound");
});


it("keeps source descriptions brief and provides the full device name in heading help", async () => {
  const device = "Synthetic headphones " + "耳機".repeat(40);
  mocks.invoke.mockResolvedValueOnce({ ...system, systemOutputDeviceName: device });
  await mount();
  expect(description("system")).not.toContain(device);
  expect(description("system")).toContain(`${Array.from(device).slice(0, 39).join("")}…`);
  const heading = host.querySelector<HTMLButtonElement>(".settings-help-control__button")!;
  expect(document.getElementById(heading.getAttribute("aria-describedby")!)?.textContent).toContain(`System output: ${device}`);
});

it("keeps restrictions in the relevant source help without repeating dual-input advice", async () => {
  await mount();
  expect(description("system")).toContain("Keep at least one input on");
  expect(description("system")).not.toContain("separate recognition and usage");
  expect(description("microphone")).toContain("separate recognition and usage");
  expect(description("microphone")).not.toContain("Keep at least one input on");
  await act(async () => useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable: true, audioInput: "microphone" } }));
  expect(description("microphone")).toContain("Keep at least one input on");
  expect(description("microphone")).not.toContain("separate recognition and usage");
  expect(description("system")).not.toContain("Keep at least one input on");
});


it.each([false, undefined])("keeps only the system row and application picker when microphone availability is %s", async microphoneInputAvailable => {
  useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable } });
  await mount();
  expect(host.querySelector('[data-audio-source="microphone"]')).toBeNull();
  expect(host.querySelector('[role="switch"]')).toBeNull();
  expect(host.querySelector('button[role="combobox"]')).not.toBeNull();
  expect(description("system")).not.toContain(captureSwitchCopy().minimum);
  expect(mocks.switchAudioInput).not.toHaveBeenCalled();
});

it("selects a Linux playback stream using native capability and retains the independent microphone", async () => {
  vi.stubGlobal("navigator", { userAgent: "Linux" });
  const stream = { id: "opaque-stream", name: "Player · Media #7" };
  mocks.invoke.mockResolvedValue({ supported: true, applications: [stream] });
  useStore.setState({ settings: { ...initial.settings,
    audioInput: "both", microphoneInputAvailable: true, systemAudioTarget: { kind: "system" } } });
  await mount();
  const text = applicationAudioCopy();
  const trigger = host.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
  expect(trigger.getAttribute("aria-label")).toBe(text.title);
  expect(mocks.invoke).not.toHaveBeenCalledWith("audio_applications");
  await act(async () => trigger.click());
  const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === stream.name)!;
  await act(async () => option.click());
  expect(mocks.switchSystemAudioTarget).toHaveBeenCalledExactlyOnceWith({ kind: "application", ...stream });
  expect(mocks.switchAudioInput).not.toHaveBeenCalled();
});

it("shows separate live observations without opening help and retires them when paused or failed", async () => {
  useStore.setState({ settings: { ...initial.settings, microphoneInputAvailable: true, audioInput: "both" } });
  mocks.invoke.mockResolvedValue(dual);
  await mount();
  const observed = (source: AudioSource) => row(source).querySelector(".overlay-control-capture__observation")?.textContent ?? null;
  expect(observed("system")).toBe("Receiving sound");
  expect(observed("microphone")).toBe("No audio data");
  await session({ isPaused: true });
  expect(observed("system")).toBe("Paused");
  await session({ status: { kind: "error", message: "application_audio_unavailable" }, isActive: false, isPaused: false });
  expect(observed("system")).toBeNull();
  expect(observed("microphone")).toBeNull();
  expect(mocks.switchSystemAudioTarget).not.toHaveBeenCalled();
});

const player = { kind: "application", id: "org.fixture.player", name: "Player" } as const;
const application: CaptureStatus = { ...system, kind: "application", strategy: "selected_application", actualDeviceName: player.name, systemOutputDeviceName: null };
function setTarget(target: SystemAudioTarget) {
  useStore.setState(state => ({ settings: { ...state.settings, systemAudioTarget: target } }));
}

it("clears sound immediately when refresh loses the app and requires a fresh read on return", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", { userAgent: "Macintosh" });
  setTarget(player);
  let present = true;
  let reads = 0;
  let finish!: (value: CaptureStatus) => void;
  mocks.invoke.mockImplementation(async command => command === "audio_applications"
    ? { supported: true, applications: present ? [player] : [] }
    : ++reads === 2 ? new Promise<CaptureStatus>(resolve => { finish = resolve; }) : application);
  const refresh = async () => act(async () => host.querySelector<HTMLButtonElement>(".application-audio-picker__refresh")!.click());
  await mount();
  expect(status("system")).toBe("Receiving sound");
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  present = false;
  await refresh();
  expect(host.textContent).toContain(applicationAudioCopy().unavailable);
  expect(status("system")).not.toBe("Receiving sound");
  expect(host.querySelector(".overlay-control-capture__observation")?.textContent).toBe(status("system"));
  present = true;
  await refresh();
  await act(async () => finish(application));
  expect(status("system")).not.toBe("Receiving sound");
  expect(reads).toBe(2);
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(status("system")).toBe("Receiving sound");
  expect(mocks.switchSystemAudioTarget).not.toHaveBeenCalled();
});

it.each([1, 2])("expires a stalled read at poll %i and recovers without overlapping requests", async delayed => {
  vi.useFakeTimers();
  let reads = 0;
  let finish!: (value: CaptureStatus) => void;
  mocks.invoke.mockImplementation(async () => ++reads === delayed
    ? new Promise<CaptureStatus>(resolve => { finish = resolve; }) : system);
  await mount();
  if (delayed === 2) expect(status("system")).toBe("Receiving sound");
  await act(async () => vi.advanceTimersByTimeAsync(2000));
  expect(status("system")).toBe("Status unconfirmed");
  await act(async () => vi.advanceTimersByTimeAsync(58_000));
  expect(reads).toBe(delayed);
  await act(async () => finish(system));
  expect(status("system")).toBe("Status unconfirmed");
  expect(description("system")).not.toContain(system.systemOutputDeviceName);
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(reads).toBe(delayed + 1);
  expect(status("system")).toBe("Receiving sound");
});

it.each([true, false])("keeps help and activity on the new route when switching to application=%s", async toApp => {
  const mix = { kind: "system" } as const;
  setTarget(toApp ? mix : player);
  mocks.invoke.mockImplementation(async command => command === "audio_applications"
    ? { supported: true, applications: [player] } : toApp ? system : application);
  await mount();
  expect(status("system")).toBe("Receiving sound");
  await act(async () => setTarget(toApp ? player : mix));
  expect(status("system")).not.toBe("Receiving sound");
  expect(description("system").includes(applicationAudioCopy().help)).toBe(toApp);
});

it("rejects a different app's observation without dropping the independent microphone", async () => {
  setTarget(player);
  useStore.setState(state => ({ settings: { ...state.settings, audioInput: "both" } }));
  mocks.invoke.mockImplementation(async command => command === "audio_applications"
    ? { supported: true, applications: [player] } : { ...dual, sources: [
      { ...application, audioSource: "system", actualDeviceName: "Different player" },
      { ...microphone, audioSource: "microphone", observation: system.observation },
    ] });
  await mount();
  expect(status("system")).not.toBe("Receiving sound");
  expect(description("system")).not.toContain("Different player");
  expect(status("microphone")).toBe("Receiving sound");
});

it.each([false, true])("keeps recording on a blocked switch and clears the advice after stop (paused=%s)", async isPaused => {
  useStore.setState(state => ({ settings: { ...state.settings, recordSessionAudio: true } }));
  await session({ isPaused });
  mocks.switchAudioInput.mockRejectedValueOnce("audio_input_recording_requires_stop");
  await mount();
  await act(async () => toggle("microphone").click());
  expect(host.querySelector('[role="alert"]')?.textContent).toBe(I18N.settings.recordingSwitchStop);
  expect(toggle("microphone").getAttribute("aria-checked")).toBe("false");
  expect(useStore.getState().settings.recordSessionAudio).toBe(true);
  expect(useStore.getState().session.isPaused).toBe(isPaused);
  await session({ status: { kind: "idle" }, isPaused: false, isActive: false });
  expect(host.querySelector('[role="alert"]')).toBeNull();
});
