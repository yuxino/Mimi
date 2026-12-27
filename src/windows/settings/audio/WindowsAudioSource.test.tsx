// @vitest-environment happy-dom
import { act, Profiler } from "react";
import { SettingsToastRegion } from "../feedback/SettingsToast";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { I18N, setStoredUiLanguage } from "../../../lib/i18n";
import { audioSourceCopy } from "../../../lib/audio/windowsAudioSource";
import { WindowsAudioSource } from "./WindowsAudioSource";

const fixture = vi.hoisted(() => ({
  settings: { windowsAudioSource: "" },
  session: { isActive: false, isPaused: false },
  saveSettings: vi.fn(),
}));
vi.mock("../../../lib/store", () => ({ useStore: (select: (state: typeof fixture) => unknown) => select(fixture) }));
vi.mock("../../../lib/ipc", () => ({ isTauri: true, setOverlayPointerCursor: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

let host: HTMLDivElement, root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Element.prototype.scrollIntoView = vi.fn();
  fixture.settings.windowsAudioSource = "";
  fixture.session.isActive = false;
  fixture.saveSettings.mockReset().mockResolvedValue(undefined);
  vi.mocked(invoke).mockReset().mockResolvedValue({
    devices: [{ id: "speaker-id", name: "Fixture speakers" }], currentDevice: "speaker-id",
    receivingSound: false, receivingAudioData: false,
  });
  setStoredUiLanguage("en");
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount()); host.remove();
  setStoredUiLanguage("en"); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();
});
async function render() { await act(async () => root.render(<><WindowsAudioSource /><SettingsToastRegion /></>)); }
function trigger() { return host.querySelector<HTMLButtonElement>('[role="combobox"]')!; }

it.each([false, true])("keeps stable device polls out of React and clears a read error on identical success (hide=%s)", async hide => {
  vi.useFakeTimers();
  const snapshot = { devices: [{ id: "speaker-id", name: "Fixture speakers" }], currentDevice: "speaker-id", receivingSound: true, receivingAudioData: true };
  vi.mocked(invoke).mockImplementation(async () => structuredClone(snapshot));
  let commits = 0;
  await act(async () => root.render(<Profiler id="windows-audio" onRender={() => { commits++; }}><WindowsAudioSource /></Profiler>));
  const initialCommits = commits;
  for (let poll = 0; poll < 5; poll++) await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(invoke).toHaveBeenCalledTimes(6);
  expect(commits).toBe(initialCommits);
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Windows NT 10.0");
  vi.mocked(invoke).mockRejectedValueOnce(new Error("synthetic-private-read-error"));
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(trigger().disabled).toBe(true);
  expect(host.querySelector('[role="status"]')?.textContent).toBe(audioSourceCopy().failed);
  if (hide) {
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    hidden.mockReturnValue(false);
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  } else {
    await act(async () => vi.advanceTimersByTimeAsync(1000));
  }
  expect(trigger().disabled).toBe(false);
  expect(host.querySelector('[role="status"]')).toBeNull();
  expect(host.textContent).not.toContain("synthetic-private-read-error");
});

it("keeps reordered and renamed devices, active sound and locale changes current", async () => {
  vi.useFakeTimers();
  fixture.settings.windowsAudioSource = "speaker-id";
  await render();
  vi.mocked(invoke).mockResolvedValue({ devices: [
    { id: "headphone-id", name: "Fixture headphones" }, { id: "speaker-id", name: "Renamed speakers" },
  ], currentDevice: "headphone-id", receivingSound: true, receivingAudioData: true });
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(trigger().textContent).toBe("Renamed speakers");
  await act(() => trigger().click());
  expect([...document.querySelectorAll('[role="option"]')].map(node => node.textContent)).toEqual([audioSourceCopy().system, "Fixture headphones", "Renamed speakers"]);
  await act(() => trigger().click());
  fixture.session.isActive = true;
  await render();
  expect(host.querySelector('[role="status"]')?.textContent).toBe(`Fixture headphones · ${audioSourceCopy().receiving}`);
  setStoredUiLanguage("ja");
  await render();
  expect(host.querySelector('[role="status"]')?.textContent).toBe(`Fixture headphones · ${audioSourceCopy().receiving}`);
  vi.mocked(invoke).mockResolvedValue({ devices: [{ id: "headphone-id", name: "Fixture headphones" }], currentDevice: "headphone-id", receivingSound: false, receivingAudioData: true });
  await act(async () => vi.advanceTimersByTimeAsync(1000));
  expect(trigger().textContent).toBe(audioSourceCopy().unavailable);
  expect(host.querySelector('[role="status"]')?.textContent).toBe(`Fixture headphones · ${audioSourceCopy().missing}`);
});

it("pauses output enumeration while the document is hidden and refreshes on return, including initial hide", async () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  await render();
  expect(invoke).not.toHaveBeenCalled();
  hidden.mockReturnValue(false);
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  expect(invoke).toHaveBeenCalledTimes(1);
  await act(async () => window.dispatchEvent(new Event("blur")));
  await act(async () => vi.advanceTimersByTimeAsync(2000));
  expect(invoke).toHaveBeenCalledTimes(3);
  hidden.mockReturnValue(true);
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => vi.advanceTimersByTimeAsync(5000));
  expect(invoke).toHaveBeenCalledTimes(3);
  hidden.mockReturnValue(false);
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  expect(invoke).toHaveBeenCalledTimes(4);
});

it("rejects a device census that finishes after the document was hidden and shown again", async () => {
  let finish!: (value: unknown) => void;
  vi.mocked(invoke).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await render();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  hidden.mockReturnValue(false);
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => finish({ devices: [], currentDevice: null, receivingSound: false, receivingAudioData: false }));
  expect(host.querySelector('[role="status"]')?.textContent).not.toBe(audioSourceCopy().missing);
  expect(trigger()).toBeTruthy();
});

it("offers follow system and concrete outputs without adding experimental role choices", async () => {
  await render(); await act(() => trigger().click());
  expect([...document.querySelectorAll('[role="option"]')].map(node => node.textContent)).toEqual([audioSourceCopy().system, "Fixture speakers"]);
  await act(() => document.querySelectorAll<HTMLElement>('[role="option"]')[1].click());
  expect(fixture.saveSettings).toHaveBeenCalledExactlyOnceWith({ windowsAudioSource: "speaker-id" });
});

it("keeps persisted legacy choices readable in all three languages without rewriting them", async () => {
  for (const language of ["en", "zh", "ja"] as const) {
    setStoredUiLanguage(language);
    const text = audioSourceCopy();
    for (const [value, label] of [["role:communications", text.communications], ["role:multimedia", text.multimedia], ["follow:audible", text.audible], ["role:console", text.system]]) {
      fixture.settings.windowsAudioSource = value; await render();
      expect(trigger().textContent).toBe(label);
      expect(host.querySelector('[role="status"]')?.textContent).not.toBe(text.missing);
    }
  }
  expect(fixture.saveSettings).not.toHaveBeenCalled();
});

it("keeps a missing manual output visible and locks source changes during capture", async () => {
  fixture.settings.windowsAudioSource = "removed-output"; await render();
  expect(trigger().textContent).toBe(audioSourceCopy().unavailable);
  expect(host.querySelector('[role="status"]')?.textContent).toBe(audioSourceCopy().missing);
  expect(host.querySelector('.settings-row__feedback [role="status"]')).not.toBeNull();
  expect(host.querySelector('.settings-row__control [role="status"]')).toBeNull();
  fixture.session.isActive = true; await render();
  expect(trigger().disabled).toBe(true);
  expect(fixture.saveSettings).not.toHaveBeenCalled();
});

it.each(["en"] as const)("keeps idle guidance in help and ongoing output state below the picker in %s", async language => {
  setStoredUiLanguage(language);
  await render();
  expect(host.querySelector('[role="status"]')).toBeNull();
  expect(host.querySelector('.settings-help-control__description')?.textContent).toContain(audioSourceCopy().idle);
  fixture.session.isActive = true;
  const name = "Fixture headphones / ".repeat(30);
  vi.mocked(invoke).mockResolvedValue({ devices: [{ id: "speaker-id", name }], currentDevice: "speaker-id", receivingSound: false, receivingAudioData: true });
  // Remount so the native snapshot refresh resolves before checking feedback.
  await act(() => root.render(null));
  await render();
  expect(host.querySelector('.settings-row__feedback [role="status"]')?.textContent).toBe(`${name} · ${audioSourceCopy().silent}`);
  expect(host.querySelector('.settings-row__control [role="status"]')).toBeNull();
  expect(trigger().disabled).toBe(true);
});

it("does not render an output picker when the native platform has no output-selection capability", async () => {
  vi.mocked(invoke).mockResolvedValue(null);
  await render();
  expect(host.querySelector('.settings-row')).toBeNull();
});

it("keeps a failed Windows device census visible below the disabled picker", async () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Windows NT 10.0");
  vi.mocked(invoke).mockRejectedValue(new Error("private native details"));
  await render();
  expect(host.querySelector('.settings-row__feedback [role="status"]')?.textContent).toBe(audioSourceCopy().failed);
  expect(trigger().disabled).toBe(true);
  expect(host.textContent).not.toContain("private native details");
});

it("blocks overlapping output changes, reports a safe save failure and permits retry", async () => {
  let fail!: (error: Error) => void;
  fixture.saveSettings.mockImplementationOnce(() => new Promise((_, reject) => { fail = reject; }));
  await render(); await act(async () => trigger().click());
  await act(async () => document.querySelectorAll<HTMLElement>('[role="option"]')[1].click());
  expect(trigger().disabled).toBe(true);
  await act(async () => fail(new Error("private device details")));
  expect(trigger().disabled).toBe(false);
  expect(host.querySelector('.settings-toast[role="alert"]')?.textContent).toBe(I18N.settings.settingSaveFailed(audioSourceCopy().title));
  expect(trigger().textContent).toBe(audioSourceCopy().system);
  expect(host.textContent).not.toContain("private device details");
  await act(async () => trigger().click());
  await act(async () => document.querySelectorAll<HTMLElement>('[role="option"]')[1].click());
  expect(fixture.saveSettings).toHaveBeenCalledTimes(2);
  expect(host.querySelector(".settings-toast")).toBeNull();
});

it("keeps the original output and explains how to export audio after failed finalization", async () => {
  fixture.saveSettings.mockRejectedValueOnce("audio_input_recording_save_failed");
  await render(); await act(async () => trigger().click());
  await act(async () => document.querySelectorAll<HTMLElement>('[role="option"]')[1].click());
  expect(trigger().textContent).toBe(audioSourceCopy().system);
  expect(host.querySelector('.settings-toast[role="alert"]')?.textContent).toBe(I18N.settings.recordingSwitchSaveFailed);
  expect(trigger().disabled).toBe(false);
});
