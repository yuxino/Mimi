// @vitest-environment happy-dom
import { SettingsToastRegion } from "../feedback/SettingsToast";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectiveUiLanguage, I18N } from "../../../lib/i18n";
import { SessionExport } from "./SessionExport";
import { sessionWorkspaceCopy } from "./sessionWorkspaceCopy";

const ipc = vi.hoisted(() => ({
  sessionArchiveState: vi.fn(), sessionArchiveClear: vi.fn(), sessionExport: vi.fn(),
  sessionTranscriptPage: vi.fn(), sessionHistoryList: vi.fn(), sessionHistoryPage: vi.fn(),
  sessionHistoryAudio: vi.fn(), sessionArchiveAudio: vi.fn(), sessionHistoryDelete: vi.fn(), sessionHistoryDeleteMany: vi.fn(), sessionHistoryRename: vi.fn(),
}));
const clipboard = vi.hoisted(() => ({ write: vi.fn() }));
const store = vi.hoisted(() => ({ session: { isActive: false }, settings: { retainSessionHistory: true, recordSessionAudio: false, audioInput: "system" }, saveSettings: vi.fn() }));
vi.mock("../../../lib/ipc", () => ({ isTauri: true, setOverlayPointerCursor: vi.fn(), ...ipc }));
vi.mock("../../../lib/clipboard/diagnosticClipboard", () => ({ writeDiagnosticClipboard: clipboard.write }));
vi.mock("../../../lib/store", () => {
  return { useStore: Object.assign((select: (state: unknown) => unknown) => select(store), { getState: () => store }) };
});
let host: HTMLDivElement;
let root: Root;
const page = (id = "current", index = 0) => ({ total: 61, page: index, entries: [{ index: index * 30 + 1, source: `Synthetic ${id}`, translation: `Fixture ${id}`, createdAtMs: 1_700_000_000_000 }] });
const catalog = (hasAudio = false) => ["A", "B"].map((id, n) => ({ id, count: 61, hasAudio, startedAtMs: 1_700_000_000_000 + n * 3600000 }));
function deletedCatalog(hasAudio = false) { ipc.sessionHistoryList.mockResolvedValue(catalog(hasAudio).filter(item => item.id !== "A")); }
function renamedCatalog(title: string) { ipc.sessionHistoryList.mockResolvedValue(catalog().map(item => item.id === "A" ? { ...item, title } : item)); }
// Only allocate the requested silent segment, never the virtual track length.
function silentPacket(rate = 16_000, seconds = 1, total = seconds, revision = 0) {
  const size = seconds * rate * 2;
  const buffer = new ArrayBuffer(8 + 44 + size);
  const view = new DataView(buffer);
  view.setUint32(0, total * rate * 2, true);
  view.setUint32(4, revision, true);
  const wav = new DataView(buffer, 8);
  for (const [offset, text] of [[0, "RIFF"], [8, "WAVEfmt "], [36, "data"]] as const) {
    new Uint8Array(buffer, 8 + offset, text.length).set(new TextEncoder().encode(text));
  }
  wav.setUint32(4, size + 36, true);
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, rate, true);
  wav.setUint32(28, rate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  wav.setUint32(40, size, true);
  return buffer;
}
function deferred() {
  let resolve!: (value?: unknown) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
async function flush(ms = 0) { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); }
function button(label: string) {
  const scope = document.querySelector(".settings-confirmation") ?? document.querySelector(".settings-action-menu") ?? host;
  const found = [...scope.querySelectorAll("button")].find((node) => node.textContent === label || node.getAttribute("aria-label") === label);
  if (!found) throw new Error(`Button missing: ${label}`);
  return found;
}
async function click(node: HTMLElement) { await act(async () => node.click()); await flush(); }
async function library() {
  const back = host.querySelector<HTMLButtonElement>(".session-workspace__back");
  if (back) await click(back);
}
async function select(index: number) {
  await library();
  const item = host.querySelectorAll<HTMLButtonElement>(".session-history__item")[index];
  if (!item) throw new Error(`Session missing: ${index}`);
  await click(item);
}
async function more(label: string) {
  const trigger = host.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]');
  if (!trigger) throw new Error("More menu missing");
  await click(trigger);
  await click(button(label));
}
async function confirm() { await more(I18N.settings.historyDelete); }
const copy = () => sessionWorkspaceCopy[effectiveUiLanguage()];
const defaultExportOptions = { format: "txt", content: "bilingual", includeTimestamps: false };
function input(label: string) {
  const found = [...document.querySelectorAll<HTMLInputElement>("input")].find(node => node.getAttribute("aria-label") === label);
  if (!found) throw new Error(`Input missing: ${label}`);
  return found;
}
async function type(input: HTMLInputElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function search(value: string) {
  await type(input(I18N.settings.transcriptSearch), value);
  await flush(180);
}
async function exportRecording() {
  await click(button(copy().export));
  await choose(copy().format, copy().wav);
  await click(button(copy().chooseFile));
}
async function exportTranscript() {
  await click(button(copy().export));
  await click(button(copy().chooseFile));
}
async function choose(label: string, option: string) {
  const scope = () => document.querySelector(".settings-confirmation") ?? host;
  const control = [...scope().querySelectorAll<HTMLElement>('[role="combobox"]')].find(node => node.getAttribute("aria-label") === label);
  if (!control) throw new Error(`Select missing: ${label}`);
  await click(control);
  const item = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === option);
  if (!item) throw new Error(`Option missing: ${option}`);
  await click(item);
  const current = [...scope().querySelectorAll<HTMLElement>('[role="combobox"]')].find(node => node.getAttribute("aria-label") === label);
  expect(current?.textContent).toBe(option);
}
async function render(visible = true) {
  await act(async () => root.render(<><SessionExport visible={visible} /><SettingsToastRegion /></>));
  await flush();
}
beforeEach(async () => {
  vi.useFakeTimers(); vi.clearAllMocks();
  store.session.isActive = false;
  store.settings.retainSessionHistory = true;
  store.settings.recordSessionAudio = false;
  store.settings.audioInput = "system";
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 61, audioBytes: 0 });
  ipc.sessionArchiveClear.mockReset().mockResolvedValue(undefined);
  ipc.sessionHistoryList.mockReset().mockResolvedValue(catalog());
  ipc.sessionTranscriptPage.mockImplementation((_query, index) => Promise.resolve(page("current", index)));
  ipc.sessionHistoryPage.mockImplementation((id, _query, index) => Promise.resolve(page(id, index)));
  ipc.sessionExport.mockResolvedValue(false);
  ipc.sessionHistoryDelete.mockReset().mockImplementation(async () => deletedCatalog());
  ipc.sessionHistoryDeleteMany.mockReset().mockImplementation(async (ids: string[]) => ({ deleted: ids, failed: [] }));
  ipc.sessionHistoryRename.mockReset().mockImplementation(async (_id: string, title: string) => renamedCatalog(title));
  ipc.sessionArchiveAudio.mockReset().mockResolvedValue(silentPacket());
  clipboard.write.mockReset().mockResolvedValue(undefined);
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  host = document.createElement("div"); host.className = "settings-console__scroll"; document.body.append(host); root = createRoot(host);
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  await select(0);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.useRealTimers(); });

it.each([0, 1])("debounces search edits but requests the next matching page immediately (session %s)", async index => {
  await select(index);
  const read = index === 0 ? ipc.sessionTranscriptPage : ipc.sessionHistoryPage;
  read.mockClear();
  await type(input(I18N.settings.transcriptSearch), "Syn");
  await flush(100);
  await type(input(I18N.settings.transcriptSearch), "Synthetic");
  await flush(179);
  expect(read).not.toHaveBeenCalled();
  await flush(1);
  expect(read).toHaveBeenCalledOnce();
  await click(button(I18N.settings.transcriptNext));
  expect(read).toHaveBeenCalledTimes(2);
  expect(read).toHaveBeenLastCalledWith(...(index === 0 ? ["Synthetic", 1] : ["A", "Synthetic", 1]));
  expect(host.textContent).toContain(I18N.settings.transcriptPage(2, 3));
  await click(button(I18N.settings.transcriptPrevious));
  expect(read).toHaveBeenCalledTimes(3);
  expect(read).toHaveBeenLastCalledWith(...(index === 0 ? ["Synthetic", 0] : ["A", "Synthetic", 0]));
});

it("shows loading until a search returns an empty result", async () => {
  const pending = deferred();
  ipc.sessionTranscriptPage.mockReturnValueOnce(pending.promise);
  await type(input(I18N.settings.transcriptSearch), "Missing");
  expect(host.textContent).toContain(I18N.settings.transcriptLoading);
  expect(host.textContent).not.toContain(I18N.settings.transcriptNoMatches);
  await flush(180);
  expect(host.textContent).toContain(I18N.settings.transcriptLoading);
  await act(async () => pending.resolve({ total: 0, page: 0, entries: [] }));
  expect(host.textContent).toContain(I18N.settings.transcriptNoMatches);
});

it("retries an unchanged search immediately and rejects its late reply after clearing the query", async () => {
  ipc.sessionTranscriptPage.mockRejectedValueOnce(new Error("synthetic failure"));
  await search("Synthetic");
  expect(host.textContent).toContain(I18N.settings.transcriptReadFailed);
  const pending = deferred();
  ipc.sessionTranscriptPage.mockReturnValueOnce(pending.promise);
  const reads = ipc.sessionTranscriptPage.mock.calls.length;
  await click(button(I18N.settings.retryUpdate));
  expect(ipc.sessionTranscriptPage).toHaveBeenCalledTimes(reads + 1);
  expect(button(I18N.settings.retryUpdate).disabled).toBe(true);
  await type(input(I18N.settings.transcriptSearch), "");
  await flush();
  expect(ipc.sessionTranscriptPage).toHaveBeenLastCalledWith("", 0);
  expect(host.textContent).toContain("Synthetic current");
  await act(async () => pending.resolve(page("stale")));
  expect(host.textContent).not.toContain("Synthetic stale");
  expect(host.textContent).not.toContain(I18N.settings.transcriptReadFailed);
});

it("recovers an archive read failure even when the next status is identical", async () => {
  ipc.sessionArchiveState.mockRejectedValueOnce(new Error("synthetic metadata failure"));
  await flush(1000);
  expect(host.textContent).toContain(I18N.settings.sessionArchiveReadFailed);
  expect(button(copy().export).disabled).toBe(true);
  await flush(1000);
  expect(host.textContent).not.toContain(I18N.settings.sessionArchiveReadFailed);
  expect(button(copy().export).disabled).toBe(false);
  expect(host.textContent).toContain("Synthetic current");
});

it("opens the library without reading content and restores its scroll and selected entry after reading", async () => {
  await act(() => root.render(null));
  ipc.sessionTranscriptPage.mockClear(); ipc.sessionHistoryPage.mockClear();
  await render();
  expect(host.querySelector(".session-transcript")).toBeNull();
  expect(host.querySelectorAll(".session-history__item")).toHaveLength(3);
  expect(ipc.sessionTranscriptPage).not.toHaveBeenCalled();
  expect(ipc.sessionHistoryPage).not.toHaveBeenCalled();
  host.scrollTop = 230;
  host.querySelector(".session-workspace__catalog")!.scrollTop = 72;
  await select(1);
  expect(host.scrollTop).toBe(0);
  expect(document.activeElement).toBe(host.querySelector(".session-transcript__heading h3"));
  expect(host.querySelector(".session-history")).toBeNull();
  expect(host.querySelectorAll(".session-workspace__reader-actions button")).toHaveLength(2);
  expect(host.querySelector('.session-workspace__reader-actions [aria-haspopup="menu"]')).not.toBeNull();
  expect(host.querySelector(".session-workspace__reader-actions")?.textContent).not.toContain(I18N.settings.historyDelete);
  await library();
  expect(host.scrollTop).toBe(230);
  expect(host.querySelector(".session-workspace__catalog")!.scrollTop).toBe(72);
  const selected = host.querySelector('[data-history-id="A"]');
  expect(selected?.getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(selected);
});

it("keeps the same reader's query, page and reading mode when returning from the library", async () => {
  await select(1); await search("Synthetic"); await choose(copy().reading, copy().translation);
  await click(button(I18N.settings.transcriptNext)); await flush(180);
  await library();
  await select(1); await flush(180);
  expect(input(I18N.settings.transcriptSearch).value).toBe("Synthetic");
  expect(host.textContent).toContain(I18N.settings.transcriptPage(2, 3));
  expect(host.querySelector(".session-transcript__pair")?.textContent).toContain("Fixture A");
  expect(host.querySelector(".session-transcript__pair")?.textContent).not.toContain("Synthetic A");
});

it("refreshes the current transcript across a new session even when the count stays unchanged", async () => {
  expect(host.textContent).toContain("Synthetic current");
  const reads = ipc.sessionTranscriptPage.mock.calls.length;
  ipc.sessionTranscriptPage.mockResolvedValue(page("new-session"));
  store.session.isActive = true;
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  expect(ipc.sessionTranscriptPage).toHaveBeenCalledTimes(reads + 1);
  expect(host.textContent).toContain("Synthetic new-session");
  expect(host.textContent).not.toContain("Synthetic current");
});

it("rejects a transcript request from before the session changed", async () => {
  const old = deferred();
  ipc.sessionTranscriptPage.mockReturnValueOnce(old.promise);
  await click(button(I18N.settings.transcriptNext));
  ipc.sessionTranscriptPage.mockResolvedValue(page("new-session", 1));
  store.session.isActive = true;
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  await act(async () => old.resolve(page("old-session", 1)));
  expect(host.textContent).toContain("Synthetic new-session");
  expect(host.textContent).not.toContain("Synthetic old-session");
});

it("clears the current transcript when retention is disabled and reloads a reenabled archive with the same count", async () => {
  store.settings.retainSessionHistory = false;
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  expect(host.textContent).not.toContain("Synthetic current");
  ipc.sessionTranscriptPage.mockResolvedValue(page("reenabled"));
  store.settings.retainSessionHistory = true;
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  expect(host.textContent).toContain("Synthetic reenabled");
});

it("preserves a selected historical transcript across current-session lifecycle and retention changes", async () => {
  await select(1);
  const reads = ipc.sessionHistoryPage.mock.calls.length;
  store.session.isActive = true;
  store.settings.retainSessionHistory = false;
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  expect(host.textContent).toContain("Synthetic A");
  expect(ipc.sessionHistoryPage).toHaveBeenCalledTimes(reads);
});

it("pauses document-hidden archive polling without treating an unfocused window as hidden", async () => {
  await act(async () => window.dispatchEvent(new Event("blur")));
  const beforeBlur = ipc.sessionArchiveState.mock.calls.length;
  await flush(2000);
  expect(ipc.sessionArchiveState).toHaveBeenCalledTimes(beforeBlur + 2);
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  const reads = ipc.sessionArchiveState.mock.calls.length;
  await flush(5000);
  expect(ipc.sessionArchiveState).toHaveBeenCalledTimes(reads);
  hidden.mockReturnValue(false);
  await act(async () => document.dispatchEvent(new Event("visibilitychange"))); await flush();
  expect(ipc.sessionArchiveState).toHaveBeenCalledTimes(reads + 1);
});

it("pauses archive polling while its page is hidden and refreshes immediately on return", async () => {
  await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
  const reads = ipc.sessionArchiveState.mock.calls.length;
  await flush(5000);
  expect(ipc.sessionArchiveState).toHaveBeenCalledTimes(reads);
  ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 7, audioBytes: 0 });
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  expect(ipc.sessionArchiveState).toHaveBeenCalledTimes(reads + 1);
  expect(host.querySelector(".session-transcript__heading")?.textContent).toContain(I18N.settings.transcriptCount(7));
});

it("does not start archive polling for an initially hidden page", async () => {
  await act(async () => root.render(null));
  ipc.sessionArchiveState.mockClear();
  await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
  await flush(5000);
  expect(ipc.sessionArchiveState).not.toHaveBeenCalled();
});

it("discards an archive read from the previous page visit", async () => {
  const old = deferred();
  ipc.sessionArchiveState.mockReturnValueOnce(old.promise);
  await flush(1000);
  await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
  ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 7, audioBytes: 0 });
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  await act(async () => old.resolve({ transcriptCount: 99, audioBytes: 0 }));
  expect(host.querySelector(".session-transcript__heading")?.textContent).toContain(I18N.settings.transcriptCount(7));
});

it("bounds playback reads across repeated clicks and permits retry after failure", async () => {
  const objectUrl = vi.fn(() => "blob:synthetic-A");
  vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: objectUrl, revokeObjectURL: vi.fn() }));
  try {
    ipc.sessionHistoryList.mockResolvedValue([{ id: "A", count: 1, hasAudio: true, startedAtMs: 1_700_000_000_000 }]);
    await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
    await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
    await select(1);
    const pending = deferred();
    ipc.sessionHistoryAudio.mockReturnValue(pending.promise);
    const play = button(I18N.settings.historyPlayAudio);
    await act(async () => { play.click(); play.click(); });
    await click(play);
    expect(ipc.sessionHistoryAudio).toHaveBeenCalledTimes(1);
    expect(play.disabled).toBe(true);
    expect(play.getAttribute("aria-busy")).toBe("true");
    await act(async () => pending.reject(new Error("synthetic failure")));
    expect(play.disabled).toBe(false);
    expect(host.textContent).toContain(copy().playFailed);
    ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket());
    await click(play);
    expect(ipc.sessionHistoryAudio).toHaveBeenCalledTimes(2);
    expect(host.querySelector("audio")?.src).toBe("blob:synthetic-A");
    expect(host.textContent).not.toContain(copy().playFailed);
  } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
});

it("finishes a stale playback read before allowing another selection to load", async () => {
  const objectUrl = vi.fn(() => "blob:synthetic-B");
  vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: objectUrl, revokeObjectURL: vi.fn() }));
  try {
    ipc.sessionHistoryList.mockResolvedValue(["A", "B"].map(id => ({ id, count: 1, hasAudio: true, startedAtMs: 1_700_000_000_000 })));
    await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
    await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
    await select(1);
    const old = deferred();
    ipc.sessionHistoryAudio.mockReturnValueOnce(old.promise);
    await click(button(I18N.settings.historyPlayAudio));
    await select(2);
    const play = button(copy().loadingAudio);
    expect(play.disabled).toBe(true);
    await click(play);
    expect(ipc.sessionHistoryAudio).toHaveBeenCalledTimes(1);
    await act(async () => old.resolve(silentPacket()));
    expect(objectUrl).not.toHaveBeenCalled();
    expect(play.disabled).toBe(false);
    ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket());
    await click(play);
    expect(ipc.sessionHistoryAudio).toHaveBeenLastCalledWith("B", "system");
    expect(host.querySelector("audio")?.src).toBe("blob:synthetic-B");
  } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
});

describe("history operation state", () => {
  it.each([false, null, true, "failure"])("retains query, page and transcript after export outcome %s", async (outcome) => {
    await select(1); await search("Synthetic"); await click(button(I18N.settings.transcriptNext)); await flush(180);
    if (outcome === "failure") ipc.sessionExport.mockRejectedValueOnce(new Error("synthetic failure"));
    else ipc.sessionExport.mockResolvedValueOnce(outcome);
    const reads = ipc.sessionHistoryPage.mock.calls.length;
    await exportTranscript();
    expect(host.textContent).toContain("Synthetic A");
    expect(input(I18N.settings.transcriptSearch).value).toBe("Synthetic");
    expect(host.textContent).toContain(I18N.settings.transcriptPage(2, 3));
    expect(ipc.sessionHistoryPage).toHaveBeenLastCalledWith("A", "Synthetic", 1);
    expect(ipc.sessionHistoryPage).toHaveBeenCalledTimes(reads);
    expect(ipc.sessionExport).toHaveBeenCalledWith("transcript", "A", undefined, defaultExportOptions);
    if (outcome === true) {
      expect(host.querySelector(".settings-toast")?.textContent).toContain(I18N.settings.sessionExportSaved);
      await flush(3000);
      expect(host.querySelector(".settings-toast")).toBeNull();
    }
    if (outcome === "failure") expect(host.textContent).toContain(I18N.settings.sessionExportFailed);
  });
  it("retains current transcript and repeated selection", async () => {
    await select(0); await exportTranscript(); await flush(5000);
    expect(host.textContent).toContain("Synthetic current");
  });
  it("keeps a pending transcript read valid during canceled export", async () => {
    const read = deferred(); ipc.sessionHistoryPage.mockReturnValueOnce(read.promise);
    await select(1); await exportTranscript();
    await act(async () => read.resolve(page("A")));
    expect(host.textContent).toContain("Synthetic A");
  });
  it("dispatches deletion once even for two clicks in the same event turn and preserves B", async () => {
    const pending = deferred(); ipc.sessionHistoryDelete.mockReturnValueOnce(pending.promise);
    await select(1); await confirm();
    const deleteButton = button(I18N.settings.historyDelete);
    await act(async () => { deleteButton.click(); deleteButton.click(); });
    expect(ipc.sessionHistoryDelete).toHaveBeenCalledTimes(1);
    expect(deleteButton.disabled).toBe(true);
    expect(host.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.disabled).toBe(true);
    await click(button(I18N.settings.cancel)); await select(2);
    deletedCatalog();
    await act(async () => pending.resolve()); await flush();
    expect(host.textContent).toContain("Synthetic B");
    await library();
    expect(host.querySelectorAll(".session-history__item")).toHaveLength(2);
    expect(host.querySelector(".is-selected")!.textContent).not.toBe(I18N.settings.historyCurrent);
  });
  it("reports delete failure, permits retry and returns to the library after confirmed success", async () => {
    await select(1); await confirm(); ipc.sessionHistoryDelete.mockRejectedValueOnce(new Error("fixture"));
    await click(button(I18N.settings.historyDelete));
    expect(document.querySelector(".settings-confirmation .settings-toast")?.textContent).toBe(I18N.settings.historyDeleteFailed);
    expect(host.querySelector(".settings-feedback")).toBeNull();
    expect(button(I18N.settings.historyDelete).disabled).toBe(false);
    await click(button(I18N.settings.historyDelete));
    expect(ipc.sessionHistoryDelete).toHaveBeenCalledTimes(2);
    expect(host.querySelector(".session-transcript")).toBeNull();
    await select(0);
    expect(host.textContent).toContain("Synthetic current");
    expect(host.textContent).not.toContain(I18N.settings.historyDeleteFailed);
  });
  it.each(["delete", "export"])("ignores stale %s feedback after navigating to B", async (kind) => {
    const pending = deferred(); await select(1);
    if (kind === "delete") { ipc.sessionHistoryDelete.mockReturnValueOnce(pending.promise); await confirm(); await click(button(I18N.settings.historyDelete)); }
    else { ipc.sessionExport.mockReturnValueOnce(pending.promise); await exportTranscript(); }
    if (kind === "delete") await click(button(I18N.settings.cancel));
    await select(2); await act(async () => pending.reject(new Error("fixture"))); await flush();
    expect(host.textContent).toContain("Synthetic B");
    expect(host.textContent).not.toContain(I18N.settings.historyDeleteFailed);
    expect(host.textContent).not.toContain(I18N.settings.sessionExportFailed);
  });
  it("removes a deleted selection after leaving and returning during deletion", async () => {
    const pending = deferred(); await select(1); await confirm(); ipc.sessionHistoryDelete.mockReturnValueOnce(pending.promise);
    await click(button(I18N.settings.historyDelete));
    await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
    deletedCatalog();
    await act(async () => pending.resolve()); await flush();
    expect(host.querySelectorAll(".session-history__item")).toHaveLength(2);
    expect(host.querySelector(".is-selected")?.textContent).toContain(I18N.settings.historyCurrent);
    expect(host.textContent).not.toContain("Synthetic A");
    await select(0);
    expect(host.textContent).toContain("Synthetic current");
    expect(host.querySelector(".settings-toast")).toBeNull();
  });
  it("does not restore a deleted session from a list captured before deletion finished", async () => {
    const deletion = deferred(); const listing = deferred();
    await select(1); await confirm(); ipc.sessionHistoryDelete.mockReturnValueOnce(deletion.promise);
    await click(button(I18N.settings.historyDelete));
    await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
    ipc.sessionHistoryList.mockReturnValueOnce(listing.promise);
    await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
    deletedCatalog();
    await act(async () => deletion.resolve()); await flush();
    await act(async () => listing.resolve(["A", "B"].map((id, n) => ({ id, count: 61, hasAudio: false, startedAtMs: 1_700_000_000_000 + n * 3600000 }))));
    await flush();
    expect(host.querySelectorAll(".session-history__item")).toHaveLength(2);
    expect(host.textContent).not.toContain("Synthetic A");
    await select(1);
    expect(ipc.sessionHistoryPage).toHaveBeenLastCalledWith("B", "", 0);
  });
  it("discards pending transcript and playback for the deleted selection", async () => {
    const objectUrl = vi.fn(() => "blob:synthetic-A");
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: objectUrl, revokeObjectURL: vi.fn() }));
    try {
      ipc.sessionHistoryList.mockResolvedValue(["A", "B"].map((id, n) => ({ id, count: 61, hasAudio: true, startedAtMs: 1_700_000_000_000 + n * 3600000 })));
      await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
      await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
      const transcript = deferred(); const playback = deferred(); const deletion = deferred(); const currentRead = deferred();
      ipc.sessionHistoryPage.mockReturnValueOnce(transcript.promise);
      await select(1);
      ipc.sessionHistoryAudio.mockReturnValueOnce(playback.promise);
      await click(button(I18N.settings.historyPlayAudio));
      await confirm(); ipc.sessionHistoryDelete.mockReturnValueOnce(deletion.promise);
      await click(button(I18N.settings.historyDelete));
      ipc.sessionTranscriptPage.mockReturnValueOnce(currentRead.promise);
      deletedCatalog(true);
      await act(async () => {
        deletion.resolve();
        transcript.resolve(page("A"));
        playback.resolve(silentPacket());
      });
      await flush();
      expect(host.textContent).not.toContain("Synthetic A");
      expect(host.querySelector("audio")).toBeNull();
      expect(objectUrl).not.toHaveBeenCalled();
      expect(host.querySelector(".settings-toast")?.textContent).toContain(copy().deletedSessions(1));
      await select(0);
      await act(async () => currentRead.resolve(page("current")));
      expect(host.textContent).toContain("Synthetic current");
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });
  it.each([false, true])("preserves B's recording when deletion finishes after navigation (playback pending: %s)", async (playbackPending) => {
    const objectUrl = vi.fn(() => "blob:synthetic-B");
    const revokeObjectUrl = vi.fn();
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: objectUrl, revokeObjectURL: revokeObjectUrl }));
    try {
      ipc.sessionHistoryList.mockResolvedValue(["A", "B"].map((id, n) => ({ id, count: 61, hasAudio: true, startedAtMs: 1_700_000_000_000 + n * 3600000 })));
      await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
      await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
      const deletion = deferred(); const playback = deferred();
      await select(1); await confirm(); ipc.sessionHistoryDelete.mockReturnValueOnce(deletion.promise);
      await click(button(I18N.settings.historyDelete)); await click(button(I18N.settings.cancel)); await select(2);
      ipc.sessionHistoryAudio.mockReturnValueOnce(playbackPending ? playback.promise : Promise.resolve(silentPacket()));
      await click(button(I18N.settings.historyPlayAudio));
      deletedCatalog(true);
      await act(async () => deletion.resolve()); await flush();
      if (playbackPending) await act(async () => playback.resolve(silentPacket()));
      expect(host.textContent).toContain("Synthetic B");
      expect(host.querySelector("audio")?.src).toBe("blob:synthetic-B");
      expect(revokeObjectUrl).not.toHaveBeenCalled();
      expect(host.querySelector(".settings-toast")).toBeNull();
      await library();
      expect(host.querySelectorAll(".session-history__item")).toHaveLength(2);
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });
  it("keeps the reopened selection and suppresses stale feedback when deletion fails", async () => {
    const deletion = deferred(); await select(1); await confirm(); ipc.sessionHistoryDelete.mockReturnValueOnce(deletion.promise);
    await click(button(I18N.settings.historyDelete));
    await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
    await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
    await act(async () => deletion.reject(new Error("synthetic deletion failure"))); await flush();
    expect(host.textContent).toContain("Synthetic A");
    expect(host.querySelector(".settings-toast")).toBeNull();
    await click(button(I18N.settings.cancel));
    await library();
    expect(host.querySelectorAll(".session-history__item")).toHaveLength(3);
    expect(host.querySelector('[aria-pressed="true"]')?.getAttribute("data-history-id")).toBe("A");
  });
  it("retains transcript after clear failure, then hides content after successful clear", async () => {
    ipc.sessionArchiveClear.mockRejectedValueOnce(new Error("fixture"));
    await more(I18N.settings.clearSessionArchive);
    expect(host.textContent).toContain("Synthetic current");
    ipc.sessionArchiveClear.mockImplementationOnce(async () => {
      ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 0, audioBytes: 0 });
    });
    await more(I18N.settings.clearSessionArchive); await flush();
    expect(host.textContent).not.toContain("Synthetic current");
    expect(host.textContent).toContain(I18N.settings.sessionArchiveCleared);
  });
  it("ignores successful export feedback after changing selection", async () => {
    const pending = deferred(); ipc.sessionExport.mockReturnValueOnce(pending.promise);
    await select(1); await exportTranscript(); await select(2);
    await act(async () => pending.resolve(true)); await flush();
    expect(host.textContent).toContain("Synthetic B");
    expect(host.textContent).not.toContain(I18N.settings.sessionExportSaved);
  });
  it("canceling delete confirmation makes no deletion request", async () => {
    await select(1); await confirm(); await click(button(I18N.settings.historyCancel));
    expect(ipc.sessionHistoryDelete).not.toHaveBeenCalled();
    expect(host.textContent).toContain("Synthetic A");
  });
  it("uses a modal for history deletion and blocks navigation until canceled", async () => {
    await select(1); await confirm();
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(I18N.settings.historyDeleteConfirm);
    expect(host.querySelector(".session-history__confirm")).toBeNull();
    await click(host.querySelector<HTMLButtonElement>(".session-workspace__back")!);
    expect(host.querySelector(".session-history")).toBeNull();
    expect(host.textContent).toContain("Synthetic A");
    await click(button(I18N.settings.cancel)); await select(2);
    expect(host.textContent).toContain("Synthetic B");
    expect(ipc.sessionHistoryDelete).not.toHaveBeenCalled();
  });
  it("ignores pending export completion after closing and reopening", async () => {
    const pending = deferred(); ipc.sessionExport.mockReturnValueOnce(pending.promise);
    await exportTranscript();
    await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
    await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
    await act(async () => pending.resolve(true)); await flush();
    expect(host.textContent).not.toContain(I18N.settings.sessionExportSaved);
    expect(host.textContent).toContain("Synthetic current");
  });
  it("shows read failure and recovers through a new query", async () => {
    ipc.sessionHistoryPage.mockRejectedValueOnce(new Error("fixture")); await select(1);
    expect(host.textContent).toContain(I18N.settings.transcriptReadFailed);
    await search("Synthetic"); expect(host.textContent).toContain("Synthetic A");
  });
  it("retries a failed transcript page in place without changing its query, page or reading mode", async () => {
    await select(1); await search("Synthetic"); await choose(copy().reading, copy().translation);
    ipc.sessionHistoryPage.mockRejectedValueOnce(new Error("private transcript read failure"));
    await click(button(I18N.settings.transcriptNext)); await flush(180);
    expect(host.textContent).toContain(I18N.settings.transcriptReadFailed);
    const pending = deferred();
    ipc.sessionHistoryPage.mockReturnValueOnce(pending.promise);
    const reads = ipc.sessionHistoryPage.mock.calls.length;
    await click(button(I18N.settings.retryUpdate)); await flush(180);
    expect(button(I18N.settings.retryUpdate).disabled).toBe(true);
    await click(button(I18N.settings.retryUpdate));
    expect(ipc.sessionHistoryPage).toHaveBeenCalledTimes(reads + 1);
    expect(ipc.sessionHistoryPage).toHaveBeenLastCalledWith("A", "Synthetic", 1);
    await act(async () => pending.resolve(page("A", 1)));
    expect(host.textContent).not.toContain(I18N.settings.transcriptReadFailed);
    expect(host.textContent).not.toContain("private transcript read failure");
    expect(input(I18N.settings.transcriptSearch).value).toBe("Synthetic");
    expect(host.textContent).toContain(I18N.settings.transcriptPage(2, 3));
    expect(host.querySelector(".session-transcript__pair")?.textContent).toContain("Fixture A");
    expect(host.querySelector(".session-transcript__pair")?.textContent).not.toContain("Synthetic A");
  });
  it("retries a failed history listing in place and preserves its filters", async () => {
    await library();
    await type(input(copy().search), "Review");
    await choose(copy().filter, copy().text);
    ipc.sessionHistoryList.mockRejectedValueOnce(new Error("private history read failure"));
    await render(false); await render();
    expect(host.textContent).toContain(I18N.settings.historyReadFailed);
    const pending = deferred();
    ipc.sessionHistoryList.mockReturnValueOnce(pending.promise);
    const reads = ipc.sessionHistoryList.mock.calls.length;
    await click(button(I18N.settings.retryUpdate));
    expect(button(I18N.settings.retryUpdate).disabled).toBe(true);
    await click(button(I18N.settings.retryUpdate));
    expect(ipc.sessionHistoryList).toHaveBeenCalledTimes(reads + 1);
    await act(async () => pending.resolve(catalog().map(item => ({ ...item, title: `Review ${item.id}` }))));
    expect(host.textContent).not.toContain(I18N.settings.historyReadFailed);
    expect(host.textContent).not.toContain("private history read failure");
    expect(input(copy().search).value).toBe("Review");
    expect(host.querySelector('[role="combobox"]')?.textContent).toBe(copy().text);
    expect(host.querySelector('[data-history-id="A"]')?.textContent).toContain("Review A");
  });
  it("keeps a failed catalog refresh visible after opening an existing session and returning", async () => {
    await library();
    ipc.sessionHistoryList.mockRejectedValueOnce(new Error("private catalog refresh failure"));
    await render(false); await render();
    expect(host.textContent).toContain(I18N.settings.historyReadFailed);
    const reads = ipc.sessionHistoryList.mock.calls.length;
    await select(1); await library();
    expect(ipc.sessionHistoryList).toHaveBeenCalledTimes(reads);
    expect(host.textContent).toContain(I18N.settings.historyReadFailed);
    expect(button(I18N.settings.retryUpdate).disabled).toBe(false);
    await click(button(I18N.settings.retryUpdate));
    expect(host.textContent).not.toContain(I18N.settings.historyReadFailed);
  });
  it.each(["rename", "delete"] as const)("does not dismiss a catalog-read failure when an unrelated %s fails", async action => {
    await library();
    ipc.sessionHistoryList.mockRejectedValueOnce(new Error("private catalog refresh failure"));
    await render(false); await render();
    await select(1);
    if (action === "rename") {
      await more(copy().rename);
      ipc.sessionHistoryRename.mockRejectedValueOnce(new Error("private rename failure"));
      await click(button(copy().save));
    } else {
      await confirm();
      expect(document.querySelector(".settings-confirmation")?.textContent).not.toContain(I18N.settings.historyReadFailed);
      ipc.sessionHistoryDelete.mockRejectedValueOnce(new Error("private delete failure"));
      await click(button(I18N.settings.historyDelete));
    }
    await click(button(I18N.settings.cancel));
    await library();
    expect(host.textContent).toContain(I18N.settings.historyReadFailed);
    expect(button(I18N.settings.retryUpdate).disabled).toBe(false);
  });
  it.each(["current", "saved"] as const)("keeps a failed %s transcript retry available until a read succeeds", async kind => {
    const read = kind === "current" ? ipc.sessionTranscriptPage : ipc.sessionHistoryPage;
    read.mockRejectedValueOnce(new Error("first private read failure"));
    if (kind === "current") await click(button(I18N.settings.transcriptNext));
    else await select(1);
    read.mockRejectedValueOnce(new Error("second private read failure"));
    await click(button(I18N.settings.retryUpdate));
    expect(host.textContent).toContain(I18N.settings.transcriptReadFailed);
    expect(host.textContent).not.toContain("private read failure");
    expect(button(I18N.settings.retryUpdate).disabled).toBe(false);
    await click(button(I18N.settings.retryUpdate));
    expect(host.textContent).not.toContain(I18N.settings.transcriptReadFailed);
    expect(host.textContent).toContain(kind === "current" ? "Synthetic current" : "Synthetic A");
  });
  it("keeps an initially failed history list retryable without presenting an empty library", async () => {
    await act(() => root.render(null));
    ipc.sessionHistoryList.mockRejectedValueOnce(new Error("first private listing failure"));
    await render();
    expect(host.textContent).toContain(I18N.settings.historyReadFailed);
    expect(host.textContent).not.toContain(I18N.settings.historyEmpty);
    ipc.sessionHistoryList.mockRejectedValueOnce(new Error("second private listing failure"));
    await click(button(I18N.settings.retryUpdate));
    expect(host.textContent).toContain(I18N.settings.historyReadFailed);
    expect(button(I18N.settings.retryUpdate).disabled).toBe(false);
    await click(button(I18N.settings.retryUpdate));
    expect(host.textContent).not.toContain(I18N.settings.historyReadFailed);
    expect(host.querySelector('[data-history-id="A"]')).not.toBeNull();
  });
  it.each(["resolve", "reject"] as const)("ignores an old transcript retry that later %s after selecting another session", async outcome => {
    ipc.sessionHistoryPage.mockRejectedValueOnce(new Error("initial read failure"));
    await select(1);
    const pending = deferred();
    ipc.sessionHistoryPage.mockReturnValueOnce(pending.promise);
    await click(button(I18N.settings.retryUpdate));
    await select(2);
    await act(async () => {
      if (outcome === "resolve") pending.resolve(page("outdated-A"));
      else pending.reject(new Error("private old retry failure"));
    });
    expect(host.textContent).toContain("Synthetic B");
    expect(host.textContent).not.toContain("outdated-A");
    expect(host.textContent).not.toContain(I18N.settings.transcriptReadFailed);
  });
  it.each(["resolve", "reject"] as const)("ignores an old history retry that later %s after reopening the page", async outcome => {
    await library();
    ipc.sessionHistoryList.mockRejectedValueOnce(new Error("initial listing failure"));
    await render(false); await render();
    const pending = deferred();
    ipc.sessionHistoryList.mockReturnValueOnce(pending.promise);
    await click(button(I18N.settings.retryUpdate));
    await render(false);
    expect(button(I18N.settings.retryUpdate).disabled).toBe(true);
    const reads = ipc.sessionHistoryList.mock.calls.length;
    await click(button(I18N.settings.retryUpdate));
    expect(ipc.sessionHistoryList).toHaveBeenCalledTimes(reads);
    ipc.sessionHistoryList.mockResolvedValue(catalog().map(item => ({ ...item, title: `Current ${item.id}` })));
    await render();
    await act(async () => {
      if (outcome === "resolve") pending.resolve(catalog().map(item => ({ ...item, title: `Outdated ${item.id}` })));
      else pending.reject(new Error("private old listing failure"));
    });
    expect(host.querySelector('[data-history-id="A"]')?.textContent).toContain("Current A");
    expect(host.textContent).not.toContain("Outdated");
    expect(host.textContent).not.toContain(I18N.settings.historyReadFailed);
  });
});


it("selects a separate recording for playback and export, and discards stale playback after switching sources", async () => {
  const objectUrl = vi.fn(() => "blob:synthetic-microphone");
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: objectUrl, revokeObjectURL: vi.fn() }));
  Element.prototype.scrollIntoView = vi.fn();
  ipc.sessionHistoryList.mockResolvedValue([{ id: "dual", count: 1, hasAudio: true, audioSources: ["system", "microphone"], startedAtMs: 1_700_000_000_000 }]);
  await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  await select(1);
  const pending = deferred();
  ipc.sessionHistoryAudio.mockReturnValueOnce(pending.promise);
  await click(button(I18N.settings.historyPlayAudio));
  expect(ipc.sessionHistoryAudio).toHaveBeenCalledWith("dual", "system");
  await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
  await act(async () => pending.resolve(silentPacket()));
  expect(objectUrl).not.toHaveBeenCalled();
  ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket());
  await click(button(I18N.settings.historyPlayAudio));
  expect(ipc.sessionHistoryAudio).toHaveBeenLastCalledWith("dual", "microphone");
  expect(host.querySelector("audio")?.src).toBe("blob:synthetic-microphone");
  await exportRecording();
  expect(ipc.sessionExport).toHaveBeenLastCalledWith("audio", "dual", "microphone", undefined);
  vi.unstubAllGlobals();
});

it("automatically uses the actual single microphone recording instead of assuming system audio", async () => {
  ipc.sessionHistoryList.mockResolvedValue([{ id: "mic", count: 1, hasAudio: true, audioSources: ["microphone"], startedAtMs: 1_700_000_000_000 }]);
  await act(async () => root.render(<><SessionExport visible={false} /><SettingsToastRegion /></>));
  await act(async () => root.render(<><SessionExport visible /><SettingsToastRegion /></>)); await flush();
  await select(1);
  expect([...host.querySelectorAll('[role="combobox"]')].some(node => node.getAttribute("aria-label") === I18N.settings.recordingSource)).toBe(false);
  await exportRecording();
  expect(ipc.sessionExport).toHaveBeenLastCalledWith("audio", "mic", "microphone", undefined);
});

describe("session workspace actions", () => {
  it.each(["cancel", "failure", "success"])("keeps WAV export bound to its selection after navigation on %s", async outcome => {
    const picker = deferred();
    ipc.sessionHistoryList.mockResolvedValue(catalog(true).map((item, index) => ({
      ...item, audioSources: index ? ["system"] : ["microphone"], audioIncomplete: index ? undefined : "writeError",
    })));
    ipc.sessionExport.mockReturnValueOnce(picker.promise);
    await render(false); await render(); await select(1);
    expect(host.textContent).toContain(I18N.settings.historySaveFailed);
    await exportRecording();
    await select(2);
    expect(host.textContent).toContain("Synthetic B");
    expect(host.textContent).not.toContain(I18N.settings.historySaveFailed);
    expect(button(copy().export).disabled).toBe(true);
    await act(async () => {
      if (outcome === "failure") picker.reject(new Error("synthetic error"));
      else picker.resolve(outcome === "success");
    });
    await flush();
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", "A", "microphone", undefined);
    expect(host.textContent).not.toContain(I18N.settings.sessionExportSaved);
    expect(host.textContent).not.toContain(I18N.settings.audioExportFailed);
    expect(store.saveSettings).not.toHaveBeenCalled();
    await exportRecording();
    expect(ipc.sessionExport).toHaveBeenLastCalledWith("audio", "B", "system", undefined);
  });

  it("uses the single export dialog for WAV, with independent source choice and no text controls", async () => {
    ipc.sessionHistoryList.mockResolvedValue([{ id: "dual", count: 1, hasAudio: true,
      audioSources: ["system", "microphone"], startedAtMs: 1_700_000_000_000 }]);
    await render(false); await render(); await select(1);
    await click(button(copy().export));
    await choose(copy().format, copy().wav);
    const dialog = document.querySelector(".settings-confirmation")!;
    expect(dialog.querySelector(`[role="combobox"][aria-label="${copy().content}"]`)).toBeNull();
    expect(dialog.querySelector(`[role="switch"][aria-label="${copy().timestamps}"]`)).toBeNull();
    await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    expect(ipc.sessionHistoryAudio).not.toHaveBeenCalled();
    await click(button(I18N.settings.cancel));
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    await click(button(copy().export));
    await choose(copy().format, copy().wav);
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", "dual", "microphone", undefined);
  });

  it("offers only the available format for an audio-only saved session", async () => {
    ipc.sessionHistoryList.mockResolvedValue([{ id: "audio", count: 0, hasAudio: true,
      audioSources: ["microphone"], startedAtMs: 1_700_000_000_000 }]);
    await render(false); await render(); await select(1);
    expect(host.querySelector(".session-transcript__toolbar")).toBeNull();
    await click(button(copy().export));
    await click(document.querySelector<HTMLElement>(`.settings-confirmation [role="combobox"][aria-label="${copy().format}"]`)!);
    expect([...document.querySelectorAll('[role="option"]')].map(node => node.textContent)).toEqual([copy().wav]);
    await click(document.querySelector<HTMLElement>('[role="option"]')!);
    expect(document.querySelectorAll(".settings-confirmation [role=combobox]")).toHaveLength(1);
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", "audio", "microphone", undefined);
  });

  it("loads current recording only on explicit play and clears it when recording is disabled", async () => {
    const createUrl = vi.fn(() => "blob:synthetic-current");
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: createUrl, revokeObjectURL: revoke }));
    try {
      store.settings.recordSessionAudio = true;
      ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 61, audioBytes: 32_000, audioSources: ["microphone"] });
      await render(); await flush(1000);
      expect(ipc.sessionArchiveAudio).not.toHaveBeenCalled();
      await click(button(I18N.settings.historyPlayAudio));
      expect(ipc.sessionArchiveAudio).toHaveBeenCalledExactlyOnceWith("microphone");
      expect(ipc.sessionHistoryAudio).not.toHaveBeenCalled();
      const audio = host.querySelector("audio")!;
      expect(audio.src).toBe("blob:synthetic-current");
      store.settings.recordSessionAudio = false;
      await render();
      expect(audio.getAttribute("src")).toBeNull();
      expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:synthetic-current");
      expect(host.querySelector("audio")?.getAttribute("src") ?? null).toBeNull();
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });

  it.each(["loaded", "pending"] as const)("retires the %s current recording after clearing its archive", async state => {
    const createUrl = vi.fn(() => "blob:cleared-current"), revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: createUrl, revokeObjectURL: revoke }));
    try {
      store.settings.recordSessionAudio = true;
      ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 61, audioBytes: 32_000 });
      const read = deferred();
      if (state === "pending") ipc.sessionArchiveAudio.mockReturnValueOnce(read.promise);
      await render(); await flush(1000);
      await click(button(I18N.settings.historyPlayAudio));
      const previousAudio = host.querySelector("audio")!;
      const pause = vi.mocked(HTMLMediaElement.prototype.pause);
      const load = vi.mocked(HTMLMediaElement.prototype.load);
      pause.mockClear(); load.mockClear();
      ipc.sessionArchiveClear.mockImplementationOnce(async () => {
        ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 0, audioBytes: 0 });
      });
      await more(I18N.settings.clearSessionArchive);
      expect(ipc.sessionArchiveClear).toHaveBeenCalledOnce();
      if (state === "pending") {
        await act(async () => read.resolve(silentPacket()));
        expect(createUrl).not.toHaveBeenCalled();
      } else {
        expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:cleared-current");
        expect(pause.mock.contexts).toContain(previousAudio);
        expect(load.mock.contexts).toContain(previousAudio);
        expect(previousAudio.getAttribute("src")).toBeNull();
      }
      expect(host.querySelector("audio")).toBeNull();
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });

  it("preserves current playback when clearing the archive fails", async () => {
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: vi.fn(() => "blob:retained-current"), revokeObjectURL: revoke }));
    try {
      store.settings.recordSessionAudio = true;
      ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 61, audioBytes: 32_000 });
      await render(); await flush(1000);
      await click(button(I18N.settings.historyPlayAudio));
      const audio = host.querySelector("audio")!;
      const pause = vi.mocked(HTMLMediaElement.prototype.pause);
      pause.mockClear();
      ipc.sessionArchiveClear.mockRejectedValueOnce(new Error("synthetic clear failure"));
      await more(I18N.settings.clearSessionArchive);
      expect(host.querySelector("audio")).toBe(audio);
      expect(audio.src).toBe("blob:retained-current");
      expect(pause).not.toHaveBeenCalled();
      expect(revoke).not.toHaveBeenCalled();
      expect(host.textContent).toContain(I18N.settings.sessionExportFailed);
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });

  it.each(["saved", "new current"] as const)("does not clear %s playback after an older current clear finishes", async destination => {
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: vi.fn(() => "blob:new-owner"), revokeObjectURL: revoke }));
    try {
      store.settings.recordSessionAudio = true;
      ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 61, audioBytes: 32_000 });
      ipc.sessionHistoryList.mockResolvedValue(catalog(true));
      await render(false); await render();
      const clear = deferred();
      ipc.sessionArchiveClear.mockReturnValueOnce(clear.promise);
      await more(I18N.settings.clearSessionArchive);
      if (destination === "saved") {
        await select(1);
        ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket());
      } else {
        store.session.isActive = true; await render();
        store.session.isActive = false; await render();
      }
      await click(button(I18N.settings.historyPlayAudio));
      const audio = host.querySelector("audio")!;
      expect(audio.src).toBe("blob:new-owner");
      const pause = vi.mocked(HTMLMediaElement.prototype.pause);
      pause.mockClear();
      await act(() => clear.resolve());
      await flush();
      expect(host.querySelector("audio")).toBe(audio);
      expect(audio.src).toBe("blob:new-owner");
      expect(pause).not.toHaveBeenCalled();
      expect(revoke).not.toHaveBeenCalled();
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });

  it.each(["library", "hidden"] as const)("discards a pending recording read after leaving the reader for %s", async destination => {
    const createUrl = vi.fn(() => "blob:stale");
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: createUrl, revokeObjectURL: vi.fn() }));
    try {
      ipc.sessionHistoryList.mockResolvedValue([{ id: "A", count: 1, hasAudio: true, startedAtMs: 1_700_000_000_000 }]);
      await render(false); await render(); await select(1);
      const pending = deferred(); ipc.sessionHistoryAudio.mockReturnValueOnce(pending.promise);
      await click(button(I18N.settings.historyPlayAudio));
      if (destination === "library") await library();
      else await render(false);
      await act(async () => pending.resolve(silentPacket()));
      expect(createUrl).not.toHaveBeenCalled();
      expect(host.querySelector("audio")).toBeNull();
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });

  it("allows saved-session exports during capture while current exports and playback remain disabled", async () => {
    ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 61, audioBytes: 32_000 });
    ipc.sessionHistoryList.mockResolvedValue([{ id: "A", count: 61, hasAudio: true, startedAtMs: 1_700_000_000_000 }]);
    store.session.isActive = true;
    await render();
    expect(button(copy().export).disabled).toBe(true);
    await click(button(copy().export));
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    await select(1);
    expect(button(copy().export).disabled).toBe(false);
    expect(button(I18N.settings.historyPlayAudio).disabled).toBe(true);
    await click(button(I18N.settings.historyPlayAudio));
    expect(ipc.sessionHistoryAudio).not.toHaveBeenCalled();
    await exportTranscript();
    expect(ipc.sessionExport).toHaveBeenLastCalledWith("transcript", "A", undefined, defaultExportOptions);
    await exportRecording();
    expect(ipc.sessionExport).toHaveBeenLastCalledWith("audio", "A", "system", undefined);
    await select(0);
    expect(button(copy().export).disabled).toBe(true);
  });

  it.each(["resolve", "reject"] as const)("discards a pending playback %s after a session starts and permits a fresh stopped read", async outcome => {
    const createUrl = vi.fn(() => "blob:synthetic-stopped");
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: createUrl, revokeObjectURL: vi.fn() }));
    try {
      ipc.sessionHistoryList.mockResolvedValue([{ id: "A", count: 61, hasAudio: true, startedAtMs: 1_700_000_000_000 }]);
      await render(false); await render(); await select(1);
      const pending = deferred();
      ipc.sessionHistoryAudio.mockReturnValueOnce(pending.promise);
      await click(button(I18N.settings.historyPlayAudio));
      store.session.isActive = true;
      await render();
      await act(async () => {
        if (outcome === "resolve") pending.resolve(silentPacket());
        else pending.reject(new Error("old playback failure"));
      });
      expect(createUrl).not.toHaveBeenCalled();
      expect(host.querySelector("audio")?.getAttribute("src")).toBeNull();
      expect(host.textContent).not.toContain(copy().playFailed);
      expect(button(I18N.settings.historyPlayAudio).disabled).toBe(true);
      store.session.isActive = false;
      await render();
      ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket());
      await click(button(I18N.settings.historyPlayAudio));
      expect(ipc.sessionHistoryAudio).toHaveBeenCalledTimes(2);
      expect(host.querySelector("audio")?.src).toBe("blob:synthetic-stopped");
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });

  it.each(["active", "selection", "source", "hidden", "unmount"] as const)("stops already buffered playback when its owner changes: %s", async change => {
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: () => "blob:synthetic-playing", revokeObjectURL: vi.fn() }));
    try {
      ipc.sessionHistoryList.mockResolvedValue(["A", "B"].map(id => ({
        id, count: 61, hasAudio: true, audioSources: ["system", "microphone"], startedAtMs: 1_700_000_000_000,
      })));
      await render(false); await render(); await select(1);
      ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket());
      await click(button(I18N.settings.historyPlayAudio));
      const audio = host.querySelector("audio")!;
      expect(audio.src).toBe("blob:synthetic-playing");
      const pause = vi.mocked(HTMLMediaElement.prototype.pause);
      const load = vi.mocked(HTMLMediaElement.prototype.load);
      pause.mockClear(); load.mockClear();
      if (change === "active") { store.session.isActive = true; await render(); }
      else if (change === "selection") await select(2);
      else if (change === "source") await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
      else if (change === "hidden") await render(false);
      else await act(async () => root.render(null));
      expect(pause.mock.contexts.filter(element => element === audio)).toHaveLength(1);
      expect(audio.getAttribute("src")).toBeNull();
      expect(load).toHaveBeenCalledOnce();
      expect(load.mock.contexts[0]).toBe(audio);
    } finally { await act(() => root.render(null)); vi.unstubAllGlobals(); }
  });

  it.each([
    { label: "active composition", init: { isComposing: true } },
    { label: "WebKit's composition key code", init: { keyCode: 229 } },
  ])("preserves a rename draft when Escape belongs to $label", async ({ init }) => {
    await select(1); await more(copy().rename);
    const name = document.querySelector<HTMLInputElement>(".session-workspace__name-field input")!;
    await type(name, "Draft with unfinished composition");
    name.focus();
    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...init });
    await act(() => { name.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(false);
    expect(document.querySelector(".settings-confirmation")).not.toBeNull();
    expect(name.value).toBe("Draft with unfinished composition");
    expect(ipc.sessionHistoryRename).not.toHaveBeenCalled();
    await click(button(copy().save));
    expect(ipc.sessionHistoryRename).toHaveBeenCalledExactlyOnceWith("A", "Draft with unfinished composition");
    expect(document.querySelector(".settings-confirmation")).toBeNull();
  });

  it("retains a failed rename draft and retries without changing the transcript query or page", async () => {
    await select(1); await search("Synthetic"); await click(button(I18N.settings.transcriptNext)); await flush(180);
    await more(copy().rename);
    const name = document.querySelector<HTMLInputElement>(".session-workspace__name-field input")!;
    await type(name, "  Product review  ");
    ipc.sessionHistoryRename.mockRejectedValueOnce(new Error("synthetic rename failure"));
    await click(button(copy().save));
    expect(ipc.sessionHistoryRename).toHaveBeenLastCalledWith("A", "Product review");
    expect(document.querySelector(".settings-confirmation")?.textContent).toContain(copy().renameFailed);
    expect(name.value).toBe("  Product review  ");
    expect(button(copy().save).disabled).toBe(false);
    await click(button(copy().save));
    expect(ipc.sessionHistoryRename).toHaveBeenCalledTimes(2);
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    expect(host.querySelector(".session-transcript__heading")?.textContent).toContain("Product review");
    expect(input(I18N.settings.transcriptSearch).value).toBe("Synthetic");
    expect(host.textContent).toContain(I18N.settings.transcriptPage(2, 3));
    expect(ipc.sessionHistoryPage).toHaveBeenLastCalledWith("A", "Synthetic", 1);
  });

  it.each(["resolve", "reject"] as const)("keeps B selected when A's pending rename %s finishes", async outcome => {
    await select(1); await more(copy().rename);
    await type(document.querySelector<HTMLInputElement>(".session-workspace__name-field input")!, "Updated A");
    const pending = deferred();
    ipc.sessionHistoryRename.mockReturnValueOnce(pending.promise);
    await click(button(copy().save));
    await click(button(I18N.settings.cancel));
    await select(2);
    const selectedB = host.querySelector(".session-transcript__heading h3")?.textContent;
    expect(selectedB).toBeTruthy();
    if (outcome === "resolve") renamedCatalog("Updated A");
    await act(async () => {
      if (outcome === "resolve") pending.resolve();
      else pending.reject(new Error("old rename failure"));
    });
    await flush();
    expect(host.textContent).toContain("Synthetic B");
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    expect(host.textContent).not.toContain(copy().renamed);
    expect(host.textContent).not.toContain(copy().renameFailed);
    expect(host.querySelector(".session-transcript__heading h3")?.textContent).toBe(selectedB);
    expect(ipc.sessionHistoryPage).toHaveBeenLastCalledWith("B", "", 0);
    if (outcome === "resolve") {
      await select(1);
      expect(host.querySelector(".session-transcript__heading")?.textContent).toContain("Updated A");
    }
  });

  it.each(["rename", "delete"] as const)("refreshes newly archived B after %s completes without accepting an older list", async kind => {
    const [a, b] = catalog();
    ipc.sessionHistoryList.mockResolvedValue([a]);
    store.session.isActive = true;
    await render();
    await select(1);
    const mutation = deferred(), stoppedListing = deferred();
    if (kind === "rename") {
      await more(copy().rename);
      await type(document.querySelector<HTMLInputElement>(".session-workspace__name-field input")!, "Updated A");
      ipc.sessionHistoryRename.mockReturnValueOnce(mutation.promise);
      await click(button(copy().save));
    } else {
      await confirm();
      ipc.sessionHistoryDelete.mockReturnValueOnce(mutation.promise);
      await click(button(I18N.settings.historyDelete));
    }
    ipc.sessionHistoryList.mockReturnValueOnce(stoppedListing.promise);
    store.session.isActive = false;
    await render();
    const readsBeforeCompletion = ipc.sessionHistoryList.mock.calls.length;
    ipc.sessionHistoryList.mockResolvedValue(kind === "rename" ? [{ ...a, title: "Updated A" }, b] : [b]);
    await act(async () => mutation.resolve());
    await flush();
    expect(ipc.sessionHistoryList.mock.calls.length).toBeGreaterThan(readsBeforeCompletion);
    await act(async () => stoppedListing.resolve([{ ...a, title: "Outdated A" }]));
    await flush();
    await library();
    expect(host.querySelector('[data-history-id="B"]')).not.toBeNull();
    expect(host.textContent).not.toContain("Outdated A");
    if (kind === "rename") expect(host.querySelector('[data-history-id="A"]')?.textContent).toContain("Updated A");
    else expect(host.querySelector('[data-history-id="A"]')).toBeNull();
    await select(kind === "rename" ? 2 : 1);
    expect(host.textContent).toContain("Synthetic B");
    expect(ipc.sessionHistoryPage).toHaveBeenLastCalledWith("B", "", 0);
  });

  it("does not overwrite a successful rename with a listing requested before it completed", async () => {
    await select(1); await more(copy().rename);
    await type(document.querySelector<HTMLInputElement>(".session-workspace__name-field input")!, "Updated A");
    const rename = deferred(), listing = deferred();
    ipc.sessionHistoryRename.mockReturnValueOnce(rename.promise);
    await click(button(copy().save));
    await render(false);
    ipc.sessionHistoryList.mockReturnValueOnce(listing.promise);
    await render();
    renamedCatalog("Updated A");
    await act(async () => rename.resolve());
    await act(async () => listing.resolve([
      { id: "A", title: "Outdated A", count: 61, hasAudio: false, startedAtMs: 1_700_000_000_000 },
      { id: "B", count: 61, hasAudio: false, startedAtMs: 1_700_003_600_000 },
    ]));
    await flush();
    expect(host.querySelector(".session-transcript__heading")?.textContent).toContain("Updated A");
    expect(host.textContent).not.toContain("Outdated A");
    await click(button(I18N.settings.cancel));
    await library();
    expect(host.querySelectorAll(".session-history__item")).toHaveLength(3);
  });

  it("filters history by title and content while preserving the selected transcript", async () => {
    ipc.sessionHistoryList.mockResolvedValue([
      { id: "A", title: "Alpha recording", count: 0, hasAudio: true, startedAtMs: 1_700_000_000_000 },
      { id: "B", title: "Beta notes", count: 61, hasAudio: false, startedAtMs: 1_700_003_600_000 },
    ]);
    await render(false); await render(); await select(2); await search("Synthetic"); await library();
    const reads = ipc.sessionHistoryPage.mock.calls.length;
    await type(input(copy().search), "ALPHA");
    expect(host.querySelectorAll(".session-history__group .session-history__item")).toHaveLength(1);
    expect(host.querySelector(".session-history__group")?.textContent).toContain("Alpha recording");
    expect(host.querySelector(".session-transcript")).toBeNull();
    await choose(copy().filter, copy().text);
    expect(host.textContent).toContain(copy().noMatches);
    expect(host.querySelector(".session-transcript")).toBeNull();
    await type(input(copy().search), "");
    expect(host.querySelectorAll(".session-history__group .session-history__item")).toHaveLength(1);
    expect(host.querySelector(".session-history__group")?.textContent).toContain("Beta notes");
    await choose(copy().filter, copy().audio);
    expect(host.querySelector(".session-history__group")?.textContent).toContain("Alpha recording");
    expect(ipc.sessionHistoryPage).toHaveBeenCalledTimes(reads);
    await choose(copy().filter, copy().all);
    await select(2); await flush(180);
    expect(host.textContent).toContain("Synthetic B");
    expect(input(I18N.settings.transcriptSearch).value).toBe("Synthetic");
  });

  it.each(["bilingual", "source", "translation"] as const)("copies only the passage content selected by the %s reading mode", async mode => {
    if (mode !== "bilingual") await choose(copy().reading, copy()[mode]);
    await click(button(`${copy().copy} #1`));
    expect(clipboard.write).toHaveBeenCalledOnce();
    await expect(clipboard.write.mock.calls[0][0]).resolves.toBe(
      mode === "source" ? "Synthetic current" : mode === "translation" ? "Fixture current" : "Synthetic current\nFixture current",
    );
    const text = host.querySelector(".session-transcript__pair")?.textContent ?? "";
    expect(text.includes("Synthetic current")).toBe(mode !== "translation");
    expect(text.includes("Fixture current")).toBe(mode !== "source");
    expect(host.querySelector(".settings-toast")?.textContent).toContain(copy().copied);
  });

  it("offers the exact chosen passage for manual copy after clipboard failure, then permits retry", async () => {
    await choose(copy().reading, copy().translation);
    clipboard.write.mockRejectedValueOnce(new Error("synthetic clipboard failure"));
    await click(button(`${copy().copy} #1`));
    const fallback = document.querySelector<HTMLTextAreaElement>(".session-workspace__manual-copy")!;
    expect(fallback.value).toBe("Fixture current");
    expect(fallback.readOnly).toBe(true);
    expect(document.querySelector(".settings-confirmation")?.textContent).toContain(copy().copyFailed);
    expect(host.textContent).not.toContain(copy().copied);
    await click(button(I18N.settings.cancel));
    await click(button(`${copy().copy} #1`));
    expect(clipboard.write).toHaveBeenCalledTimes(2);
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    expect(host.querySelector(".settings-toast")?.textContent).toContain(copy().copied);
  });

  it("does not reopen failed passage copying after changing the selected session", async () => {
    const pending = deferred();
    clipboard.write.mockReturnValueOnce(pending.promise);
    await click(button(`${copy().copy} #1`));
    await select(1);
    await act(async () => pending.reject(new Error("old clipboard failure")));
    expect(document.querySelector(".session-workspace__manual-copy")).toBeNull();
    expect(host.textContent).toContain("Synthetic A");
  });

  it("exports the selected full session with chosen options and closes the dialog before the native picker completes", async () => {
    await select(1); await search("Synthetic");
    await choose(copy().reading, copy().source);
    await click(button(copy().export));
    expect(document.querySelector(".session-workspace__export-scope")?.textContent).toBe(copy().whole);
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    const content = [...document.querySelectorAll('[role="combobox"]')].find(node => node.getAttribute("aria-label") === copy().content);
    expect(content?.textContent).toBe(copy().source);
    await choose(copy().format, copy().markdown);
    await choose(copy().content, copy().translation);
    await click(document.querySelector<HTMLElement>(`[role="switch"][aria-label="${copy().timestamps}"]`)!);
    const pending = deferred();
    ipc.sessionExport.mockReturnValueOnce(pending.promise);
    await click(button(copy().chooseFile));
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("transcript", "A", undefined,
      { format: "markdown", content: "translation", includeTimestamps: true });
    expect(input(I18N.settings.transcriptSearch).value).toBe("Synthetic");
    expect(ipc.sessionHistoryPage).toHaveBeenLastCalledWith("A", "Synthetic", 0);
    await act(async () => pending.resolve(false));
    expect(host.textContent).not.toContain(I18N.settings.sessionExportSaved);
    expect(host.textContent).toContain("Synthetic A");
  });

  it("canceling export never opens a native picker and a later export belongs to the new selection", async () => {
    await select(1); await click(button(copy().export));
    await choose(copy().format, copy().markdown);
    await click(button(I18N.settings.cancel));
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    await select(2); await exportTranscript();
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("transcript", "B", undefined,
      { format: "markdown", content: "bilingual", includeTimestamps: false });
    expect(host.textContent).toContain("Synthetic B");
  });

  it("never redirects a saved export to the current session when its entry disappears on refresh", async () => {
    await select(1);
    await click(button(copy().export));
    expect(button(copy().chooseFile).disabled).toBe(false);
    deletedCatalog();
    await render(false);
    await render();
    expect(document.querySelector(".session-workspace__export-scope")).toBeNull();
    expect(host.querySelector(".session-workspace__back")).toBeNull();
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    await select(1);
    await exportTranscript();
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("transcript", "B", undefined, defaultExportOptions);
  });

  it("checks the selection at refresh completion so an unrelated removal keeps the new reader open", async () => {
    await select(1);
    const pending = deferred();
    ipc.sessionHistoryList.mockReturnValueOnce(pending.promise);
    await render(false);
    await render();
    await select(2);
    await act(async () => pending.resolve(catalog().filter(item => item.id === "B")));
    expect(host.textContent).toContain("Synthetic B");
    await exportTranscript();
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("transcript", "B", undefined, defaultExportOptions);
  });

  it("blocks a current-session export if capture starts while its options dialog is open", async () => {
    await click(button(copy().export));
    const originalConfirm = button(copy().chooseFile);
    store.session.isActive = true;
    await render();
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    expect(originalConfirm.isConnected).toBe(false);
    await click(originalConfirm);
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    await select(1);
    await exportTranscript();
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("transcript", "A", undefined, defaultExportOptions);
  });
});

describe("batch delete saved sessions", () => {
  it("withdraws a delete confirmation when a selected session disappears and never reselects it", async () => {
    await library();
    await click(button(copy().select));
    await click(button(copy().selectAll));
    await click(button(copy().deleteSelected(2)));
    expect(document.querySelector('[role="alertdialog"]')).not.toBeNull();
    deletedCatalog();
    await render(false); await render();
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
    expect(host.textContent).toContain(copy().selectedCount(1));
    ipc.sessionHistoryList.mockResolvedValue(catalog());
    await render(false); await render();
    expect(host.querySelector('[data-history-id="A"]')?.getAttribute("aria-checked")).toBe("false");
    expect(host.querySelector('[data-history-id="B"]')?.getAttribute("aria-checked")).toBe("true");
    expect(ipc.sessionHistoryDeleteMany).not.toHaveBeenCalled();
  });

  it("dismisses clear all when the list becomes empty, even if the same number of sessions returns", async () => {
    await library();
    await click(button(copy().clearAll));
    ipc.sessionHistoryList.mockResolvedValue([]);
    await render(false); await render();
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
    ipc.sessionHistoryList.mockResolvedValue(catalog().map(item => ({ ...item, id: item.id + "-new" })));
    await render(false); await render();
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
    expect(ipc.sessionHistoryDeleteMany).not.toHaveBeenCalled();
  });

  it("keeps an unchanged batch snapshot when unrelated sessions arrive during confirmation", async () => {
    await library();
    await click(button(copy().clearAll));
    ipc.sessionHistoryList.mockResolvedValue([...catalog(), { ...catalog()[0], id: "C" }]);
    await render(false); await render();
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(copy().clearAllConfirm(2));
    await click(button(copy().clearAll));
    expect(ipc.sessionHistoryDeleteMany).toHaveBeenCalledExactlyOnceWith(["A", "B"]);
  });

  it("supports multi-select toggle, cancellation, and confirmed deletion without exposing the current session", async () => {
    await library();
    await click(button(copy().select));
    expect(host.querySelector('[data-history-id="current"]')).toBeNull();
    expect(button(copy().deleteSelected(0)).disabled).toBe(true);
    const rowA = host.querySelector<HTMLButtonElement>('[data-history-id="A"]')!;
    expect(rowA.getAttribute("role")).toBe("checkbox");
    expect(rowA.getAttribute("aria-checked")).toBe("false");
    await click(rowA);
    expect(host.querySelector('[data-history-id="A"]')?.getAttribute("aria-checked")).toBe("true");
    expect(host.textContent).toContain(copy().selectedCount(1));
    expect(button(copy().deleteSelected(1)).disabled).toBe(false);

    await click(button(copy().deleteSelected(1)));
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(copy().deleteSelectedConfirm(1));
    await click(button(I18N.settings.cancel));
    expect(ipc.sessionHistoryDeleteMany).not.toHaveBeenCalled();

    ipc.sessionHistoryList.mockResolvedValue(catalog().filter(item => item.id !== "A"));
    await click(button(copy().deleteSelected(1)));
    await click(button(copy().deleteSelected(1)));
    expect(ipc.sessionHistoryDeleteMany).toHaveBeenCalledExactlyOnceWith(["A"]);
    expect(host.querySelector('[data-history-id="A"]')).toBeNull();
    expect(host.querySelector('[data-history-id="B"]')).not.toBeNull();
    expect(host.querySelector('[data-history-id="current"]')).not.toBeNull();
    expect(host.querySelector(".settings-toast")?.textContent).toContain(copy().deletedSessions(1));
  });

  it("scopes select all and deselect all to currently filtered saved sessions", async () => {
    ipc.sessionHistoryList.mockResolvedValue([
      { id: "A", title: "Alpha recording", count: 0, hasAudio: true, startedAtMs: 1_700_000_000_000 },
      { id: "B", title: "Beta notes", count: 61, hasAudio: false, startedAtMs: 1_700_003_600_000 },
      { id: "C", title: "Alpha notes", count: 12, hasAudio: false, startedAtMs: 1_700_007_200_000 },
    ]);
    await render(false); await render(); await library();
    await click(button(copy().select));
    await type(input(copy().search), "Alpha");
    expect(host.querySelectorAll('[role="checkbox"]')).toHaveLength(2);
    await click(button(copy().selectAll));
    expect(host.textContent).toContain(copy().selectedCount(2));
    expect(button(copy().deselectAll)).toBeDefined();
    await click(button(copy().deselectAll));
    expect(host.textContent).toContain(copy().selectedCount(0));
    await click(button(copy().selectAll));

    ipc.sessionHistoryList.mockResolvedValue([
      { id: "B", title: "Beta notes", count: 61, hasAudio: false, startedAtMs: 1_700_003_600_000 },
    ]);
    await click(button(copy().deleteSelected(2)));
    await click(button(copy().deleteSelected(2)));
    expect(ipc.sessionHistoryDeleteMany).toHaveBeenCalledExactlyOnceWith(["A", "C"]);
    await type(input(copy().search), "");
    expect(host.querySelectorAll(".session-history__group .session-history__item")).toHaveLength(1);
    expect(host.querySelector('[data-history-id="B"]')).not.toBeNull();
  });

  it("clears only the snapshotted saved sessions and keeps newly arrived records untouched", async () => {
    await library();
    await click(button(copy().clearAll));
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(copy().clearAllConfirm(2));
    // Simulate a new session appearing before confirmation completes.
    ipc.sessionHistoryList.mockResolvedValue([
      { id: "C", count: 10, hasAudio: false, startedAtMs: 1_700_007_200_000 },
    ]);
    await click(button(copy().clearAll));
    expect(ipc.sessionHistoryDeleteMany).toHaveBeenCalledExactlyOnceWith(["A", "B"]);
    expect(host.querySelector('[data-history-id="A"]')).toBeNull();
    expect(host.querySelector('[data-history-id="B"]')).toBeNull();
    expect(host.querySelector('[data-history-id="C"]')).not.toBeNull();
    expect(host.querySelector(".settings-toast")?.textContent).toContain(copy().deletedSessions(2));
  });

  it("handles partial failure by removing deleted records and narrowing retry to failed ids", async () => {
    await library();
    await click(button(copy().clearAll));
    ipc.sessionHistoryDeleteMany.mockResolvedValueOnce({ deleted: ["A"], failed: ["B"] });
    ipc.sessionHistoryList.mockResolvedValue(catalog().filter(item => item.id !== "A"));
    await click(button(copy().clearAll));
    expect(host.querySelector('[data-history-id="A"]')).toBeNull();
    expect(host.querySelector('[data-history-id="B"]')).not.toBeNull();
    expect(document.querySelector(".settings-confirmation .settings-toast")?.textContent).toBe(copy().deletePartialFailed(1, 1));
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain(copy().clearAllConfirm(1));

    ipc.sessionHistoryDeleteMany.mockResolvedValueOnce({ deleted: ["B"], failed: [] });
    ipc.sessionHistoryList.mockResolvedValue([]);
    await click(button(copy().clearAll));
    expect(ipc.sessionHistoryDeleteMany).toHaveBeenLastCalledWith(["B"]);
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
    expect(host.querySelectorAll(".session-history__group .session-history__item")).toHaveLength(0);
    expect(host.querySelector(".settings-toast")?.textContent).toContain(copy().deletedSessions(1));
  });

  it("dispatches batch deletion once per event turn and rejects stale listings after completion", async () => {
    const deletion = deferred();
    const listing = deferred();
    await library();
    await click(button(copy().clearAll));
    ipc.sessionHistoryDeleteMany.mockReturnValueOnce(deletion.promise);
    const confirmButton = button(copy().clearAll);
    await act(async () => { confirmButton.click(); confirmButton.click(); });
    expect(ipc.sessionHistoryDeleteMany).toHaveBeenCalledTimes(1);
    expect(confirmButton.disabled).toBe(true);

    await render(false);
    ipc.sessionHistoryList.mockReturnValueOnce(listing.promise);
    await render();
    ipc.sessionHistoryList.mockResolvedValue([]);
    await act(async () => deletion.resolve({ deleted: ["A", "B"], failed: [] }));
    await act(async () => listing.resolve(catalog()));
    await flush();
    expect(host.querySelectorAll(".session-history__group .session-history__item")).toHaveLength(0);
    expect(host.querySelector(".settings-toast")).toBeNull();
  });

  it("surfaces sanitized failure reasons for single and batch delete errors without leaking raw paths", async () => {
    await select(1);
    await confirm();
    ipc.sessionHistoryDelete.mockRejectedValueOnce("history_delete_permission_denied");
    await click(button(I18N.settings.historyDelete));
    expect(document.querySelector(".settings-confirmation .settings-toast")?.textContent).toBe(
      copy().deleteFailedWithReason(copy().deleteFailureReasons.permissionDenied),
    );
    await click(button(I18N.settings.cancel));

    await library();
    await click(button(copy().clearAll));
    ipc.sessionHistoryDeleteMany.mockRejectedValueOnce(
      "session_history_delete_many not allowed. Permissions associated with this command: /Users/private/secret",
    );
    await click(button(copy().clearAll));
    const aclToast = document.querySelector(".settings-confirmation .settings-toast")?.textContent;
    expect(aclToast).toBe(copy().deleteFailedWithReason(copy().deleteFailureReasons.commandDenied));
    expect(aclToast).not.toContain("/Users/private/secret");

    ipc.sessionHistoryDeleteMany.mockResolvedValueOnce({
      deleted: [],
      failed: ["A", "B"],
      failureReason: "active_session",
    });
    await click(button(copy().clearAll));
    expect(document.querySelector(".settings-confirmation .settings-toast")?.textContent).toBe(
      copy().deleteFailedWithReason(copy().deleteFailureReasons.activeSession),
    );

    ipc.sessionHistoryDeleteMany.mockResolvedValueOnce({
      deleted: ["A"],
      failed: ["B"],
      failureReason: "not_found",
    });
    ipc.sessionHistoryList.mockResolvedValue(catalog().filter(item => item.id !== "A"));
    await click(button(copy().clearAll));
    expect(document.querySelector(".settings-confirmation .settings-toast")?.textContent).toBe(
      copy().deletePartialFailedWithReason(1, 1, copy().deleteFailureReasons.notFound),
    );
  });
});

describe("saved recording notices", () => {
  it.each(["limit", "writeError"] as const)("scopes the %s notice to the selected incomplete recording", async reason => {
    const [partial, complete] = catalog(true);
    ipc.sessionHistoryList.mockResolvedValue([{ ...partial, audioIncomplete: reason }, complete]);
    await render(false); await render(); await select(1);
    const limit = I18N.settings.sessionAudioLimit;
    const failure = I18N.settings.historySaveFailed;
    expect(host.textContent).toContain(reason === "limit" ? limit : failure);
    expect(host.textContent).not.toContain(reason === "limit" ? failure : limit);
    expect(button(I18N.settings.historyPlayAudio).disabled).toBe(false);
    await library();
    expect(host.textContent).not.toContain(limit);
    expect(host.textContent).not.toContain(failure);
    await select(2);
    expect(host.textContent).not.toContain(limit);
    expect(host.textContent).not.toContain(failure);
    expect(ipc.sessionHistoryAudio).not.toHaveBeenCalled();
  });

  it("restores current notices in the library without attributing them to a complete saved recording", async () => {
    ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 1, audioBytes: 32_000, audioLimited: true, historySaveError: true });
    ipc.sessionHistoryList.mockResolvedValue(catalog(true));
    await render(false); await render(); await select(1);
    expect(host.textContent).not.toContain(I18N.settings.sessionAudioLimit);
    expect(host.textContent).not.toContain(I18N.settings.historySaveFailed);
    await library();
    expect(host.textContent).toContain(I18N.settings.sessionAudioLimit);
    expect(host.textContent).toContain(I18N.settings.historySaveFailed);
  });
});

describe("bounded recording playback", () => {
  const createUrl = vi.fn<(blob: Blob) => string>((): string => "blob:chunk-" + createUrl.mock.calls.length);
  const revoke = vi.fn();
  const media = () => host.querySelector("audio")!;
  async function fire(name: string, audio = media()) {
    await act(async () => audio.dispatchEvent(new Event(name)));
  }
  async function openCurrent() {
    store.settings.recordSessionAudio = true;
    ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 61, audioBytes: 3601 * 48000 });
    await render(false); await render(); await select(0);
    await click(button(I18N.settings.historyPlayAudio));
  }
  beforeEach(() => {
    vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: createUrl, revokeObjectURL: revoke }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each(["loaded", "pending"])("retires %s current audio if a full session passes between polls", async state => {
    const archive = { transcriptCount: 1, audioBytes: 32_000, audioSources: ["microphone"] };
    store.settings.recordSessionAudio = true;
    ipc.sessionArchiveState.mockResolvedValue({ ...archive, revision: 21 });
    const first = deferred();
    ipc.sessionArchiveAudio.mockReturnValueOnce(first.promise);
    await render();
    await click(button(I18N.settings.historyPlayAudio));
    if (state === "loaded") {
      await act(async () => first.resolve(silentPacket(16_000, 1, 1, 21)));
      expect(media().src).toBe("blob:chunk-1");
    }
    ipc.sessionArchiveState.mockResolvedValue({ ...archive, revision: 22 });
    await flush(1_000);
    if (state === "pending") await act(async () => first.resolve(silentPacket(16_000, 1, 1, 21)));
    expect(media()?.getAttribute("src") ?? null).toBeNull();
    expect(createUrl).toHaveBeenCalledTimes(state === "loaded" ? 1 : 0);
    if (state === "loaded") expect(revoke).toHaveBeenCalledWith("blob:chunk-1");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(1);
    ipc.sessionArchiveAudio.mockResolvedValueOnce(silentPacket(16_000, 1, 1, 22));
    await click(button(I18N.settings.historyPlayAudio));
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("microphone", { offset: 0, revision: 22 });
    expect(media().src).toBe(state === "loaded" ? "blob:chunk-2" : "blob:chunk-1");
  });

  it("pins the first current audio read to the displayed revision, including zero", async () => {
    store.settings.recordSessionAudio = true;
    ipc.sessionArchiveState.mockResolvedValue({ revision: 0, transcriptCount: 0, audioBytes: 32_000, audioSources: ["system"] });
    ipc.sessionArchiveAudio.mockResolvedValueOnce(silentPacket(16_000, 1, 1, 1));
    await render();
    await click(button(I18N.settings.historyPlayAudio));
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledExactlyOnceWith("system", { offset: 0, revision: 0 });
    expect(createUrl).not.toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    expect(button(copy().retryAudio).disabled).toBe(false);
  });

  it("keeps saved playback independent of current archive revisions", async () => {
    ipc.sessionHistoryList.mockResolvedValue(catalog(true));
    ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket());
    ipc.sessionArchiveState.mockResolvedValue({ revision: 21, transcriptCount: 1, audioBytes: 32_000 });
    await render(false); await render(); await select(1);
    await click(button(I18N.settings.historyPlayAudio));
    expect(media().src).toBe("blob:chunk-1");
    ipc.sessionArchiveState.mockResolvedValue({ revision: 22, transcriptCount: 1, audioBytes: 32_000 });
    await flush(1_000);
    expect(media().src).toBe("blob:chunk-1");
    expect(revoke).not.toHaveBeenCalled();
    expect(ipc.sessionHistoryAudio).toHaveBeenCalledExactlyOnceWith("A", "system");
    expect(ipc.sessionArchiveAudio).not.toHaveBeenCalled();
  });

  it("keeps the IPC prefix out of the WAV, advances on natural pause/ended and replays from the real start", async () => {
    ipc.sessionArchiveAudio.mockResolvedValueOnce(silentPacket(24_000, 1, 2, 37))
      .mockResolvedValueOnce(silentPacket(24_000, 1, 2, 37))
      .mockResolvedValueOnce(silentPacket(24_000, 1, 2, 37));
    await openCurrent();
    expect(createUrl.mock.calls[0][0].size).toBe(48_000 + 44);
    expect(await createUrl.mock.calls[0][0].slice(0, 4).text()).toBe("RIFF");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledExactlyOnceWith("system");
    expect(input(copy().seek).max).toBe("2");
    await fire("playing");
    const first = media();
    Object.defineProperty(first, "ended", { value: true });
    await fire("pause");
    await fire("ended");
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 48_000, revision: 37 });
    expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:chunk-1");
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    expect(input(copy().seek).getAttribute("aria-valuetext")).toBe("00:01 / 00:02");
    await fire("playing");
    await fire("ended", first);
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    await fire("ended");
    expect(input(copy().seek).value).toBe("2");
    await click(button(I18N.settings.historyPlayAudio));
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 0, revision: 37 });
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(3);
  });

  it("seeks across hours, coalesces pending reads and retries the last target without playing a stale clip", async () => {
    const slow = deferred();
    ipc.sessionArchiveAudio.mockResolvedValueOnce(silentPacket(24_000, 1, 3601, 12))
      .mockReturnValueOnce(slow.promise)
      .mockRejectedValueOnce(new Error("read failed"))
      .mockResolvedValueOnce(silentPacket(24_000, 1, 3601, 12));
    await openCurrent();
    await fire("playing");
    await click(button(copy().pause));
    await fire("pause");
    const seek = input(copy().seek);
    expect(seek.getAttribute("aria-valuetext")).toBe("00:00:00 / 01:00:01");
    await type(seek, "30");
    await type(seek, "600");
    await type(seek, "3600");
    expect(seek.value).toBe("3600");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    await act(async () => slow.resolve(silentPacket(24_000, 1, 3601, 12)));
    expect(createUrl).toHaveBeenCalledOnce();
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(3);
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 3600 * 48000, revision: 12 });
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    await click(button(copy().retryAudio));
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(4);
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 3600 * 48000, revision: 12 });
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    expect(seek.getAttribute("aria-valuetext")).toBe("01:00:00 / 01:00:01");
  });

  it("continues on the microphone sample boundary, allows pause while reading and seeks relative to its new WAV", async () => {
    const pending = deferred();
    const bytes = 8 * 1024 * 1024;
    ipc.sessionHistoryList.mockResolvedValue([{ id: "mic", count: 1, hasAudio: true, audioSources: ["microphone"],
      startedAtMs: 1_700_000_000_000 }]);
    ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket(16_000, bytes / 32_000, 7200))
      .mockReturnValueOnce(pending.promise);
    await render(false); await render(); await select(1);
    await click(button(I18N.settings.historyPlayAudio));
    expect(ipc.sessionHistoryAudio).toHaveBeenCalledExactlyOnceWith("mic", "microphone");
    expect(createUrl.mock.calls[0][0].size).toBe(bytes + 44);
    await fire("playing");
    await fire("ended");
    expect(ipc.sessionHistoryAudio).toHaveBeenLastCalledWith("mic", "microphone", { offset: bytes, revision: 0 });
    await click(button(copy().pause));
    await act(async () => pending.resolve(silentPacket(16_000, 2, 7200)));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    const seek = input(copy().seek);
    await type(seek, "263.2");
    expect(media().currentTime).toBeCloseTo(263.2 - bytes / 32_000, 5);
    expect(ipc.sessionHistoryAudio).toHaveBeenCalledTimes(2);
    expect(seek.getAttribute("aria-valuetext")).toBe("00:04:23 / 02:00:00");
    await click(button(I18N.settings.historyPlayAudio));
    await fire("playing");
    media().currentTime = 1.9;
    await fire("timeupdate");
    expect(seek.getAttribute("aria-valuetext")).toBe("00:04:24 / 02:00:00");
  });

  it("honors a pause clicked at the exact segment edge and continues from that edge on the next play", async () => {
    ipc.sessionArchiveAudio.mockResolvedValue(silentPacket(16_000, 1, 3, 27));
    await openCurrent();
    await fire("playing");
    Object.defineProperty(media(), "ended", { value: true });
    await click(button(copy().pause));
    await fire("pause");
    await fire("ended");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledOnce();
    await click(button(I18N.settings.historyPlayAudio));
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 32_000, revision: 27 });
  });

  it("seeks during playback, stops at the exact end without a past-end IPC and explicitly restarts", async () => {
    ipc.sessionArchiveAudio.mockResolvedValue(silentPacket(16_000, 1, 4000, 5));
    await openCurrent();
    await fire("playing");
    const seek = input(copy().seek);
    await type(seek, "3961.2");
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 126_758_400, revision: 5 });
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    await fire("playing");
    await type(seek, "4000");
    expect(seek.value).toBe("4000");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    expect(revoke).toHaveBeenCalledTimes(2);
    expect(media().getAttribute("src")).toBeNull();
    await click(button(I18N.settings.historyPlayAudio));
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 0, revision: 5 });
    expect(seek.value).toBe("0");
  });

  it.each(["source", "selection", "restart", "hidden"])("discards the active and queued continuation on %s", async change => {
    const pending = deferred();
    ipc.sessionHistoryList.mockResolvedValue(catalog(true).map(item => ({ ...item, audioSources: ["system", "microphone"] })));
    ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket(16_000, 1, 4000)).mockReturnValueOnce(pending.promise);
    await render(false); await render(); await select(1);
    await click(button(I18N.settings.historyPlayAudio));
    await fire("playing");
    await fire("ended");
    await type(input(copy().seek), "3800");
    if (change === "source") await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    else if (change === "selection") await select(2);
    else if (change === "restart") {
      store.session.isActive = true; await render();
      store.session.isActive = false; await render();
    } else { await render(false); await render(); }
    await act(async () => pending.resolve(silentPacket(16_000, 1, 4000)));
    expect(ipc.sessionHistoryAudio).toHaveBeenCalledTimes(2);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    expect(createUrl).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:chunk-1");
    expect(media()?.getAttribute("src") ?? null).toBeNull();
    expect(host.textContent).not.toContain(copy().playFailed);
  });

  it.each(["version", "total", "rate", "truncated", "oversized", "odd", "wav"])("rejects %s mismatches before decoding", async error => {
    const bad = silentPacket(error === "rate" ? 24_000 : 16_000, error === "oversized" ? 263 : 1,
      error === "total" ? 401 : 400, error === "version" ? 43 : 42);
    if (error === "wav") new DataView(bad).setUint16(8 + 22, 2, true);
    ipc.sessionArchiveAudio.mockResolvedValueOnce(silentPacket(16_000, 1, 400, 42))
      .mockResolvedValueOnce(error === "truncated" ? new ArrayBuffer(4) : error === "odd" ? bad.slice(0, -1) : bad);
    await openCurrent();
    await fire("playing");
    await fire("ended");
    expect(createUrl).toHaveBeenCalledOnce();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    expect(button(copy().retryAudio).disabled).toBe(false);
    expect(input(copy().seek).value).toBe("1");
    expect(media().getAttribute("src")).toBeNull();
  });

  it.each(["ready", "pending", "failure"])("prepares a single next segment near the end and handles a %s read", async status => {
    const next = deferred();
    ipc.sessionArchiveAudio.mockResolvedValueOnce(silentPacket(16_000, 10, 20, 37))
      .mockReturnValueOnce(next.promise).mockResolvedValueOnce(silentPacket(16_000, 10, 20, 37));
    await openCurrent();
    const first = media();
    first.currentTime = 9;
    await fire("timeupdate");
    await fire("playing");
    first.currentTime = 7;
    await fire("timeupdate");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledOnce();
    first.currentTime = 9;
    await fire("timeupdate");
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 320_000, revision: 37 });
    if (status === "ready") await act(async () => next.resolve(silentPacket(16_000, 10, 20, 37)));
    if (status === "failure") await act(async () => next.reject(new Error("interrupted")));
    await fire("timeupdate");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    expect(createUrl).toHaveBeenCalledOnce();
    expect(revoke).not.toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    expect(button(copy().pause).getAttribute("aria-busy")).toBe("false");
    expect(host.textContent).not.toContain(copy().playFailed);
    await fire("ended");
    if (status === "pending") await act(async () => next.resolve(silentPacket(16_000, 10, 20, 37)));
    expect(media()).not.toBe(first);
    expect(input(copy().seek).value).toBe("10");
    expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:chunk-1");
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    await fire("playing");
    media().currentTime = 9;
    await fire("timeupdate");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(status === "failure" ? 3 : 2);
  });

  it("uses the selected saved track for initial duration and waits for explicit play after seeking", async () => {
    ipc.sessionHistoryList.mockResolvedValue([{ id: "dual", count: 1, hasAudio: true,
      audioSources: ["system", "microphone"], startedAtMs: 1_700_000_000_000,
      audioTracks: [{ source: "microphone", sampleRate: 24_000, pcmBytes: 3605 * 48_000 },
        { source: "system", sampleRate: 16_000, pcmBytes: 7201 * 32_000 }] }]);
    ipc.sessionHistoryAudio.mockResolvedValueOnce(silentPacket(24_000, 1, 3605));
    await render(false); await render(); await select(1);
    expect(input(copy().seek).getAttribute("aria-valuetext")).toBe("00:00:00 / 02:00:01");
    await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    const seek = input(copy().seek);
    await type(seek, "3603.5");
    expect(seek.getAttribute("aria-valuetext")).toBe("01:00:03 / 01:00:05");
    expect(ipc.sessionHistoryAudio).not.toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    await click(button(I18N.settings.historyPlayAudio));
    expect(ipc.sessionHistoryAudio).toHaveBeenCalledExactlyOnceWith("dual", "microphone", { offset: 3603.5 * 48000, revision: 0 });
    expect(seek.value).toBe("3603.5");
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
  });

  it("commits only the last pointer target, skips cancelled drags and respects keyboard seek boundaries", async () => {
    ipc.sessionArchiveAudio.mockResolvedValue(silentPacket(16_000, 10, 7200.025, 23));
    await openCurrent();
    await fire("playing");
    const seek = input(copy().seek);
    async function pointer(name: string) {
      await act(async () => seek.dispatchEvent(new PointerEvent(name, { bubbles: true, pointerId: 1, button: 0 })));
    }
    async function key(key: string) {
      await act(async () => seek.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key })));
    }
    await pointer("pointerdown");
    await type(seek, "300");
    await type(seek, "1200");
    expect(seek.value).toBe("1200");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledOnce();
    await pointer("pointercancel");
    expect(seek.value).toBe("0");
    await pointer("pointerdown");
    await type(seek, "2300");
    await type(seek, "3600");
    await pointer("pointerup");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 3600 * 32_000, revision: 23 });
    await key("ArrowRight");
    expect(seek.value).toBe("3605");
    expect(media().currentTime).toBe(5);
    await key("End");
    expect(seek.value).toBe("7200.025");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    await key("Home");
    expect(seek.value).toBe("0");
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 0, revision: 23 });
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
  });

  it("finishes a drag released outside the slider only for the original pointer", async () => {
    ipc.sessionArchiveAudio.mockResolvedValue(silentPacket(16_000, 10, 300, 23));
    await openCurrent();
    const seek = input(copy().seek);
    await act(async () => seek.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 4, button: 0 })));
    await type(seek, "102");
    await act(async () => window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 7 })));
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledOnce();
    await act(async () => window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 4 })));
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 102 * 32_000, revision: 23 });
  });

  it.each(["seek", "restart"])("drops a late prefetch on %s without letting it start or block the requested pause", async change => {
    const pending = deferred();
    ipc.sessionArchiveAudio.mockResolvedValueOnce(silentPacket(16_000, 10, 500, 7))
      .mockReturnValueOnce(pending.promise).mockResolvedValueOnce(silentPacket(16_000, 5, 500, 7));
    await openCurrent();
    await fire("playing");
    media().currentTime = 9;
    await fire("timeupdate");
    expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    if (change === "seek") {
      await type(input(copy().seek), "420");
      expect(button(copy().pause).getAttribute("aria-busy")).toBe("true");
      await click(button(copy().pause));
    } else {
      store.session.isActive = true; await render();
      store.session.isActive = false; await render();
    }
    await act(async () => pending.resolve(silentPacket(16_000, 10, 500, 7)));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    if (change === "seek") {
      expect(input(copy().seek).value).toBe("420");
      expect(ipc.sessionArchiveAudio).toHaveBeenLastCalledWith("system", { offset: 420 * 32_000, revision: 7 });
      expect(createUrl).toHaveBeenCalledTimes(2);
    } else {
      expect(createUrl).toHaveBeenCalledOnce();
      expect(media().getAttribute("src")).toBeNull();
      expect(ipc.sessionArchiveAudio).toHaveBeenCalledTimes(2);
    }
  });
});

describe("saved recording metadata", () => {
  const system = { source: "system", sampleRate: 16_000, pcmBytes: 345_600_000 };
  const mic = { source: "microphone", sampleRate: 24_000, pcmBytes: 12_582_912 };
  const item = { id: "dual", count: 1, hasAudio: true, audioSources: ["system", "microphone"], startedAtMs: 1_700_000_000_000 };
  it("shows per-track time and WAV size before the first audio read", async () => {
    ipc.sessionHistoryList.mockResolvedValue([{ ...item, audioTracks: [system, mic] }]);
    await act(() => root.render(null)); await render();
    expect(host.querySelector('[data-history-id="dual"]')?.textContent).toContain("03:00:00");
    expect(host.querySelector('[data-history-id="dual"]')?.textContent).toContain("04:22");
    await select(1);
    await click(button(copy().export)); await choose(copy().format, copy().wav);
    const info = () => document.querySelector(".session-workspace__wav-info")?.textContent;
    expect(info()).toContain("03:00:00");
    await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    expect(info()).toContain("04:22");
    expect(info()).toContain("12 MiB");
    expect(document.querySelector(".session-workspace__export-scope")?.textContent).toBe(I18N.settings.sessionAudioTiming);
    expect(ipc.sessionHistoryAudio).not.toHaveBeenCalled();
    await click(button(I18N.settings.cancel));
    expect(ipc.sessionExport).not.toHaveBeenCalled();
  });

  it.each([system, mic])("cancels a pending $source WAV export if only the other track stays readable", async track => {
    const remaining = track === system ? mic : system;
    ipc.sessionHistoryList.mockResolvedValue([{ ...item, audioTracks: [system, mic] }]);
    await render(false); await render(); await select(1);
    await click(button(copy().export)); await choose(copy().format, copy().wav);
    if (track === mic) await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    ipc.sessionHistoryList.mockResolvedValue([{ ...item, audioTracks: [remaining] }]);
    await render(false); await render();
    expect(document.querySelector(".session-workspace__export-scope")).toBeNull();
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    expect(host.textContent).toContain(I18N.settings.audioTrackUnreadable);
    await exportRecording();
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", "dual", remaining.source, undefined);
  });

  it.each([0, 1])("keeps a pending microphone WAV when the system track returns (text rows: %i)", async count => {
    ipc.sessionHistoryList.mockResolvedValue([{ ...item, count, audioTracks: [mic] }]);
    await render(false); await render(); await select(1);
    await click(button(copy().export));
    if (count) await choose(copy().format, copy().wav);
    ipc.sessionHistoryList.mockResolvedValue([{ ...item, count, audioTracks: [system, mic] }]);
    await render(false); await render();
    expect(document.querySelector(".session-workspace__wav-info")?.textContent).toContain("04:22");
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", "dual", "microphone", undefined);
  });

  it("cancels a live archive WAV if its audio source changes during polling", async () => {
    const current = { transcriptCount: 1, audioBytes: 32_000 };
    ipc.sessionArchiveState.mockResolvedValue({ ...current, audioSources: ["system"] });
    await flush(1000);
    await click(button(copy().export)); await choose(copy().format, copy().wav);
    ipc.sessionArchiveState.mockResolvedValue({ ...current, audioSources: ["microphone"] });
    await flush(1000);
    expect(document.querySelector(".session-workspace__export-scope")).toBeNull();
    expect(ipc.sessionExport).not.toHaveBeenCalled();
  });

  it("names a damaged track, keeps the good one and shows safe WAV error guidance", async () => {
    ipc.sessionHistoryList.mockResolvedValue([{ ...item, audioTracks: [mic] }]);
    await render(false); await render(); await select(1);
    expect(host.textContent).toContain(I18N.settings.audioTrackUnreadable);
    expect(host.textContent).toContain(I18N.settings.audioInputSystem);
    expect(host.querySelector(".session-workspace__audio-source")?.textContent).toBe(I18N.settings.audioInputMicrophone);
    ipc.sessionExport.mockRejectedValueOnce(new Error("private path must never appear"));
    await exportRecording();
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", "dual", "microphone", undefined);
    expect(document.body.textContent).toContain(I18N.settings.audioExportFailed);
    expect(document.body.textContent).not.toContain("private path");
  });

  it("keeps the transcript accessible when no track passes validation", async () => {
    ipc.sessionHistoryList.mockResolvedValue([{ ...item, audioTracks: [] }]);
    await render(false); await render(); await select(1);
    expect(host.querySelector("audio")).toBeNull();
    expect(host.textContent).toContain(I18N.settings.audioTrackUnreadable);
    await click(button(copy().export)); await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("transcript", "dual", undefined, defaultExportOptions);
  });
});

it("identifies both sources before opt-in and never reports recording enabled after cutoff", async () => {
  store.settings.audioInput = "both";
  await act(() => root.render(null)); await render();
  const toggle = host.querySelector('button[role="switch"][aria-label="' + I18N.settings.recordSessionAudio + '"]')!;
  expect(toggle.getAttribute("aria-checked")).toBe("false");
  const summary = document.getElementById(toggle.getAttribute("aria-describedby")!)!;
  expect(summary.textContent).toContain(I18N.settings.audioInputSystem);
  expect(summary.textContent).toContain(I18N.settings.audioInputMicrophone);
  expect(summary.textContent).toContain("1 GiB");
  expect(ipc.sessionArchiveAudio).not.toHaveBeenCalled();
  store.settings.recordSessionAudio = true;
  store.session.isActive = true;
  await render();
  expect(host.textContent).toContain(I18N.settings.sessionBothAudioEnabled);
  ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 2, audioBytes: 1024 ** 3, audioLimited: true });
  await flush(1_000);
  expect(host.textContent).not.toContain(I18N.settings.sessionBothAudioEnabled);
  expect(host.textContent).toContain(I18N.settings.sessionAudioLimit);
});

it("shows a recording archived by the panel while the session remains stopped", async () => {
  await library();
  store.settings.recordSessionAudio = true;
  ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 61, audioBytes: 8, historySaveError: true });
  await render();
  expect(host.querySelector('[data-history-id="current"]')).not.toBeNull();
  expect(host.textContent).toContain(I18N.settings.historySaveFailed);
  expect(host.textContent).toContain(I18N.settings.pendingRecordingWarning);

  // Changing source in another window retries the previous failed stop.
  store.settings.recordSessionAudio = false;
  ipc.sessionHistoryList.mockResolvedValue([{ ...catalog(true)[0], id: "recovered" }, ...catalog()]);
  ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 0, audioBytes: 0 });
  const reads = ipc.sessionHistoryList.mock.calls.length;
  await render();
  await flush(2_000);
  expect(host.querySelector('[data-history-id="current"]')).toBeNull();
  expect(host.querySelector('[data-history-id="recovered"]')).not.toBeNull();
  expect(host.textContent).not.toContain(I18N.settings.pendingRecordingWarning);
  expect(ipc.sessionHistoryList).toHaveBeenCalledTimes(reads + 1);
});

describe("recording opt-out notice", () => {
  function recordingToggle() {
    return host.querySelector<HTMLButtonElement>(`button[role="switch"][aria-label="${I18N.settings.recordSessionAudio}"]`)!;
  }
  function exportButton() {
    return [...recordingToggle().closest(".settings-row")!.querySelectorAll("button")]
      .find(item => item.textContent === I18N.settings.exportAudio);
  }
  const pending = { revision: 21, transcriptCount: 0, audioBytes: 8, audioSources: ["system", "microphone"] };

  it.each(["first visit", "return", "stop", "failed read"])("warns before immediate opt-out on %s", async timing => {
    await library();
    if (timing === "first visit") await act(() => root.render(null));
    if (timing === "return") await render(false);
    store.settings.recordSessionAudio = true;
    if (timing === "stop") {
      store.session.isActive = true;
      await render(); // Cached zero, last frames not observed yet.
      store.session.isActive = false;
    }
    const delayed = deferred();
    if (timing === "failed read") ipc.sessionArchiveState.mockRejectedValue(new Error("mock read failure"));
    else ipc.sessionArchiveState.mockReturnValue(delayed.promise);
    await render();
    await flush(timing === "failed read" ? 2_000 : 350);
    const toggle = recordingToggle();
    const warning = toggle.closest(".settings-row")!.querySelector('[role="status"]')!;
    expect(warning.textContent).toContain(I18N.settings.recordingStateUnknown);
    expect(warning.textContent).toContain(I18N.settings.pendingRecordingWarning);
    expect(toggle.getAttribute("aria-describedby")!.split(" ")[0]).toBe(warning.id);
    expect(toggle.disabled).toBe(false);
    expect(exportButton()).toBeUndefined();
    await click(toggle);
    expect(store.saveSettings).toHaveBeenCalledExactlyOnceWith({ recordSessionAudio: false });
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    store.settings.recordSessionAudio = false;
    await render();
    delayed.resolve(pending);
    await flush();
    expect(warning.textContent).toBe("");
  });

  it("removes uncertainty after a successful retry even if the zero-byte snapshot is identical", async () => {
    await library();
    store.settings.recordSessionAudio = true;
    await render();
    const toggle = recordingToggle();
    toggle.focus();
    ipc.sessionArchiveState.mockRejectedValueOnce(new Error("mock read failure"));
    await flush(1_000);
    expect(host.textContent).toContain(I18N.settings.recordingStateUnknown);
    await flush(1_000);
    expect(host.textContent).not.toContain(I18N.settings.recordingStateUnknown);
    expect(host.textContent).not.toContain(I18N.settings.pendingRecordingWarning);
    expect(document.activeElement).toBe(toggle);
  });

  it.each(["reader", "shortcut"])("expires a %s WAV on a revision change with identical counts and tracks", async entry => {
    store.settings.recordSessionAudio = true;
    ipc.sessionArchiveState.mockResolvedValue(pending);
    await render();
    if (entry === "shortcut") await library();
    const open = () => click(entry === "reader" ? button(copy().export) : exportButton()!);
    await open();
    await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    const previous = button(copy().chooseFile);
    ipc.sessionArchiveState.mockResolvedValue({ ...pending, revision: 22 });
    await flush(1_000);
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    await click(previous);
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    await open();
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", { revision: 22 }, "microphone", undefined);
  });

  it("drops a current reader WAV during a delayed poll, before a new failed stop", async () => {
    store.settings.recordSessionAudio = true;
    ipc.sessionArchiveState.mockResolvedValue(pending);
    await render();
    await click(button(copy().export));
    await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    const previous = button(copy().chooseFile);
    const lag = deferred();
    ipc.sessionArchiveState.mockReturnValueOnce(lag.promise);
    store.session.isActive = true;
    await render();
    expect(previous.isConnected).toBe(false);
    store.session.isActive = false;
    ipc.sessionArchiveState.mockResolvedValue({ ...pending, revision: 22, historySaveError: true });
    await render();
    expect(button(copy().export).disabled).toBe(true);
    lag.resolve(pending);
    await flush();
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    expect(button(copy().export).disabled).toBe(false);
    expect(ipc.sessionExport).not.toHaveBeenCalled();
  });

  it("reports a native session change without suggesting a disk error or retrying another session", async () => {
    store.settings.recordSessionAudio = true;
    ipc.sessionArchiveState.mockResolvedValue(pending);
    await render();
    await click(button(copy().export));
    ipc.sessionArchiveState.mockResolvedValue({ ...pending, revision: 22 });
    ipc.sessionExport.mockRejectedValueOnce("session_export_stale");
    await click(button(copy().chooseFile));
    await flush(1_000);
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", { revision: 21 }, "system", undefined);
    expect(host.textContent).toContain(I18N.settings.sessionExportStale);
    expect(host.textContent).not.toContain(I18N.settings.audioExportFailed);
    expect(host.textContent).not.toContain("session_export_stale");
  });

  it("keeps an explicitly selected saved WAV independent of live archive revisions", async () => {
    ipc.sessionHistoryList.mockResolvedValue(catalog(true));
    await render(false);
    await render();
    await select(1);
    await click(button(copy().export));
    await choose(copy().format, copy().wav);
    store.session.isActive = true;
    ipc.sessionArchiveState.mockResolvedValue({ ...pending, revision: 22 });
    await render();
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", "A", "system", undefined);
  });

  it.each([false, true])("warns before switching off and keeps both tracks accessible after a save error=%s", async historySaveError => {
    await select(1); // A saved reader must never become the quick export target.
    await library();
    store.settings.recordSessionAudio = true;
    ipc.sessionArchiveState.mockResolvedValue({ ...pending, historySaveError });
    await render();
    const toggle = recordingToggle();
    const row = toggle.closest(".settings-row")!;
    const warning = row.querySelector<HTMLElement>('[role="status"]');
    expect(warning).not.toBeNull();
    expect(warning!.textContent).toBe(I18N.settings.pendingRecordingWarning);
    expect(warning!.closest("details, [hidden], [aria-hidden=true]")).toBeNull();
    const descriptions = toggle.getAttribute("aria-describedby")!.split(/\s+/);
    expect(descriptions).toContain(warning!.id);
    expect(descriptions.some(id => document.getElementById(id)?.textContent?.includes("1 GiB"))).toBe(true);
    expect(toggle.disabled).toBe(false);
    const action = exportButton()!;
    expect(action.disabled).toBe(false);
    action.focus();
    await click(action);
    expect(document.activeElement).toBe(button(I18N.settings.cancel));
    await act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    expect(document.activeElement).toBe(action);
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    expect(store.saveSettings).not.toHaveBeenCalled();
    expect(ipc.sessionArchiveClear).not.toHaveBeenCalled();

    await click(action);
    await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    ipc.sessionExport.mockRejectedValueOnce(new Error("sensitive file path"));
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", { revision: 21 }, "microphone", undefined);
    expect(host.textContent).toContain(I18N.settings.audioExportFailed);
    expect(host.textContent).not.toContain("sensitive file path");
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(warning!.isConnected).toBe(true);
    expect(exportButton()!.disabled).toBe(false);
    expect(store.saveSettings).not.toHaveBeenCalled();

    ipc.sessionExport.mockResolvedValueOnce(true);
    await click(exportButton()!);
    const source = document.querySelector(`.settings-confirmation [role="combobox"][aria-label="${I18N.settings.recordingSource}"]`);
    expect(source?.textContent).toBe(I18N.settings.audioInputMicrophone);
    await choose(I18N.settings.recordingSource, I18N.settings.audioInputSystem);
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenLastCalledWith("audio", { revision: 21 }, "system", undefined);
    expect(store.saveSettings).not.toHaveBeenCalled();
    expect(warning!.isConnected).toBe(true);
    expect(warning!.textContent).toBe(I18N.settings.pendingRecordingWarning);
    expect(host.querySelector('.settings-toast[role="status"]')?.textContent)
      .toBe(`${I18N.settings.audioInputSystem} · ${I18N.settings.sessionExportSaved}`);
    await click(toggle);
    expect(store.saveSettings).toHaveBeenCalledExactlyOnceWith({ recordSessionAudio: false });
    expect(ipc.sessionArchiveClear).not.toHaveBeenCalled();
  });

  describe("native WAV picker", () => {
    const dual = { ...pending, transcriptCount: 2 };
    beforeEach(async () => {
      store.settings.recordSessionAudio = true;
      store.settings.audioInput = "both";
      ipc.sessionArchiveState.mockResolvedValue(dual);
      await render();
    });

    async function openPicker(entry: "reader" | "shortcut") {
      const picker = deferred();
      ipc.sessionExport.mockReturnValueOnce(picker.promise);
      if (entry === "reader") {
        await exportRecording();
      } else {
        await library();
        await click(exportButton()!);
        await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
        await click(button(copy().chooseFile));
      }
      expect(ipc.sessionExport).toHaveBeenLastCalledWith("audio", { revision: 21 },
        entry === "reader" ? "system" : "microphone", undefined);
      await act(() => { window.dispatchEvent(new Event("blur")); });
      return async (outcome: "success" | "cancel" | "failure") => {
        await act(() => { window.dispatchEvent(new Event("focus")); });
        await act(async () => {
          if (outcome === "failure") picker.reject(new Error("synthetic write failure"));
          else picker.resolve(outcome === "success");
        });
        await flush();
      };
    }

    it.each(["shortcut", "reader"] as const)("shows the saved track after focus returns to the %s", async entry => {
      const finish = await openPicker(entry);
      await finish("success");
      await flush(1_000);
      const source = entry === "reader" ? I18N.settings.audioInputSystem : I18N.settings.audioInputMicrophone;
      expect(host.querySelector('.settings-toast[role="status"]')?.textContent)
        .toBe(`${source} · ${I18N.settings.sessionExportSaved}`);
    });

    it("keeps the shortcut's default system track after leaving a saved microphone", async () => {
      ipc.sessionHistoryList.mockResolvedValue(catalog(true).map(item => ({
        ...item, audioSources: ["system", "microphone"],
      })));
      await render(false);
      await render();
      await select(1);
      await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
      await library();
      await click(exportButton()!);
      const picker = deferred();
      ipc.sessionExport.mockReturnValueOnce(picker.promise);
      await click(button(copy().chooseFile));
      expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", { revision: 21 }, "system", undefined);
      await act(() => { window.dispatchEvent(new Event("blur")); });
      await act(() => { window.dispatchEvent(new Event("focus")); });
      await act(async () => { picker.resolve(true); });
      await flush();
      expect(host.querySelector('.settings-toast[role="status"]')?.textContent)
        .toBe(`${I18N.settings.audioInputSystem} · ${I18N.settings.sessionExportSaved}`);
      expect(store.saveSettings).not.toHaveBeenCalled();
    });

    it("clears the saved track when the reader switches source", async () => {
      const finish = await openPicker("reader");
      await finish("success");
      expect(host.querySelector(".settings-toast")?.textContent).toContain(I18N.settings.audioInputSystem);
      await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
      expect(host.querySelector(".settings-toast")).toBeNull();
    });

    it("stays silent on cancel and permits retry after a failed save", async () => {
      const cancel = await openPicker("shortcut");
      await cancel("cancel");
      expect(host.querySelector(".settings-toast")).toBeNull();
      const fail = await openPicker("shortcut");
      await fail("failure");
      expect(host.querySelector('.settings-toast[role="alert"]')?.textContent).toBe(I18N.settings.audioExportFailed);
      const retry = await openPicker("shortcut");
      await retry("success");
      expect(ipc.sessionExport).toHaveBeenCalledTimes(3);
      expect(host.querySelector('.settings-toast[role="status"]')?.textContent)
        .toBe(`${I18N.settings.audioInputMicrophone} · ${I18N.settings.sessionExportSaved}`);
      expect(host.textContent).toContain(I18N.settings.pendingRecordingWarning);
    });

    it("does not replace or later clear newer copy feedback", async () => {
      const finish = await openPicker("reader");
      await click(button(`${copy().copy} #1`));
      await finish("success");
      expect(host.querySelector(".settings-toast")?.textContent).toBe(copy().copied);
      ipc.sessionArchiveState.mockResolvedValue({ ...dual, revision: 22 });
      await flush(1_000);
      expect(host.querySelector(".settings-toast")?.textContent).toBe(copy().copied);
    });

    it.each(["page", "recording", "source"])("discards feedback after the %s changes while blurred", async change => {
      const finish = await openPicker("shortcut");
      if (change === "page") {
        await render(false);
        await render();
      } else {
        ipc.sessionArchiveState.mockResolvedValue(change === "source"
          ? { ...dual, audioSources: ["system"] } : { ...dual, revision: 22 });
        await flush(1_000);
      }
      await finish("success");
      expect(host.querySelector(".settings-toast")).toBeNull();
      expect(exportButton()!.disabled).toBe(false);
    });
  });

  it.each((["current", "replacement", "restart", "history"] as const).flatMap(scenario =>
    (["cancel", "failure", "success"] as const).map(outcome => ({ scenario, outcome })),
  ))(
    "routes delayed WAV feedback to its owner $scenario $outcome", async ({ scenario, outcome }) => {
      store.settings.recordSessionAudio = true;
      store.settings.audioInput = "both";
      ipc.sessionArchiveState.mockResolvedValue(pending);
      const history = scenario === "history";
      if (history) {
        ipc.sessionHistoryList.mockResolvedValue(catalog(true));
        await render(false);
        await render();
        await select(1);
      } else {
        await library();
        await render();
      }
      const picker = deferred();
      ipc.sessionExport.mockReturnValueOnce(picker.promise);
      if (history) {
        await click(button(copy().export));
        await choose(copy().format, copy().wav);
      } else {
        await click(exportButton()!);
        await choose(I18N.settings.recordingSource, I18N.settings.audioInputSystem);
      }
      await click(button(copy().chooseFile));
      expect(ipc.sessionExport).toHaveBeenLastCalledWith("audio", history ? "A" : { revision: 21 }, "system", undefined);
      if (scenario === "restart") {
        store.session.isActive = true;
        await render();
        store.session.isActive = false;
        await render();
      }
      if (scenario === "replacement" || history) {
        ipc.sessionArchiveState.mockResolvedValue({ ...pending, revision: 22 });
        await flush(1_000);
      }
      await act(async () => {
        if (outcome === "failure") picker.reject(new Error("synthetic write failure"));
        else picker.resolve(outcome === "success");
      });
      await flush();
      const visible = scenario === "current" || history;
      const text = host.textContent ?? "";
      expect(text.includes(I18N.settings.audioExportFailed)).toBe(visible && outcome === "failure");
      expect(text.includes(I18N.settings.sessionExportSaved)).toBe(visible && outcome === "success");
      if (visible && outcome === "success") {
        expect(text).toContain(`${I18N.settings.audioInputSystem} · ${I18N.settings.sessionExportSaved}`);
      }
      if (!history) {
        expect(text).toContain(I18N.settings.pendingRecordingWarning);
        expect(exportButton()!.disabled).toBe(false);
      }
      expect(store.saveSettings).not.toHaveBeenCalled();
      expect(ipc.sessionArchiveClear).not.toHaveBeenCalled();
    },
  );

  it.each(["replacement", "unchanged", "history"] as const)(
    "keeps visible WAV feedback with its source after refresh: %s", async scenario => {
      store.settings.recordSessionAudio = true;
      store.settings.audioInput = "both";
      ipc.sessionArchiveState.mockResolvedValue(pending);
      if (scenario === "history") {
        ipc.sessionHistoryList.mockResolvedValue(catalog(true));
        await render(false);
        await render();
        await select(1);
        await click(button(copy().export));
        await choose(copy().format, copy().wav);
      } else {
        await library();
        await render();
        await click(exportButton()!);
        await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
      }
      ipc.sessionExport.mockResolvedValueOnce(true);
      await click(button(copy().chooseFile));
      const saved = () => host.querySelector(".settings-toast")?.textContent ?? "";
      expect(saved()).toContain(I18N.settings.sessionExportSaved);
      if (scenario !== "unchanged") ipc.sessionArchiveState.mockResolvedValue({ ...pending, revision: 22 });
      await flush(1_000);
      expect(saved().includes(I18N.settings.sessionExportSaved)).toBe(scenario !== "replacement");
      if (scenario !== "history") {
        expect(host.textContent).toContain(I18N.settings.pendingRecordingWarning);
        expect(exportButton()!.disabled).toBe(false);
      }
      expect(store.saveSettings).not.toHaveBeenCalled();
      expect(ipc.sessionArchiveClear).not.toHaveBeenCalled();
    },
  );

  it("names the saved microphone WAV without losing the opt-out warning on a failed refresh", async () => {
    await library();
    store.settings.recordSessionAudio = true;
    store.settings.audioInput = "both";
    ipc.sessionArchiveState.mockResolvedValue(pending);
    await render();
    const toggle = recordingToggle();
    const warning = toggle.closest(".settings-row")!.querySelector('[role="status"]')!;
    await click(exportButton()!);
    await choose(I18N.settings.recordingSource, I18N.settings.audioInputMicrophone);
    ipc.sessionExport.mockResolvedValueOnce(true);
    ipc.sessionArchiveState.mockRejectedValueOnce(new Error("synthetic read failure"));
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", { revision: 21 }, "microphone", undefined);
    expect(host.querySelector('.settings-toast[role="status"][aria-live="polite"][aria-atomic="true"]')?.textContent)
      .toBe(`${I18N.settings.audioInputMicrophone} · ${I18N.settings.sessionExportSaved}`);
    expect(toggle.getAttribute("aria-describedby")!.split(" ")[0]).toBe(warning.id);
    expect(warning.textContent).toContain(I18N.settings.recordingStateUnknown);
    expect(warning.textContent).toContain(I18N.settings.pendingRecordingWarning);
    expect(toggle.disabled).toBe(false);
    expect(exportButton()).toBeUndefined();
    await flush(1_000);
    expect(warning.textContent).toBe(I18N.settings.pendingRecordingWarning);
    expect(exportButton()!.getAttribute("aria-describedby")).toBe(warning.id);
    expect(exportButton()!.disabled).toBe(false);
    expect(store.saveSettings).not.toHaveBeenCalled();
    expect(ipc.sessionArchiveClear).not.toHaveBeenCalled();
  });

  it("does not warn for archived audio, an empty session or a failed write with no audio", async () => {
    await library();
    store.settings.recordSessionAudio = true;
    ipc.sessionHistoryList.mockResolvedValue(catalog(true));
    ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 0, audioBytes: 0 });
    await render(false);
    await render();
    await select(0);
    expect(host.querySelector(".session-workspace__audio-source")).not.toBeNull();
    await library();
    expect(host.textContent).not.toContain(I18N.settings.pendingRecordingWarning);
    expect(exportButton()).toBeUndefined();

    ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 1, audioBytes: 0, historySaveError: true });
    await flush(1_000);
    expect(host.textContent).toContain(I18N.settings.historySaveFailed);
    expect(host.textContent).not.toContain(I18N.settings.pendingRecordingWarning);
    expect(exportButton()).toBeUndefined();
  });

  it("follows the pending track and dismisses the shortcut when the session changes", async () => {
    await library();
    store.settings.recordSessionAudio = true;
    store.session.isActive = true;
    ipc.sessionArchiveState.mockResolvedValue({ ...pending, transcriptCount: 2, audioSources: ["microphone"] });
    await render();
    expect(recordingToggle().disabled).toBe(true);
    expect(exportButton()).toBeUndefined();
    store.session.isActive = false;
    await render();
    const warning = recordingToggle().closest(".settings-row")!.querySelector('[role="status"]')!;
    await click(exportButton()!);
    await click(button(copy().chooseFile));
    expect(ipc.sessionExport).toHaveBeenCalledExactlyOnceWith("audio", { revision: 21 }, "microphone", undefined);
    expect(warning.isConnected).toBe(true); // Native file chooser cancelled.
    await click(exportButton()!);
    store.session.isActive = true;
    await render();
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    store.session.isActive = false;
    ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 0, audioBytes: 0, audioSources: [] });
    await render();
    expect(exportButton()).toBeUndefined();
    expect(recordingToggle().getAttribute("aria-describedby")).not.toContain(warning.id);
    expect(store.saveSettings).not.toHaveBeenCalled();
  });

  it("describes late audio to a focused switch and drops the warning after archival", async () => {
    await library();
    store.settings.recordSessionAudio = true;
    await render();
    const toggle = recordingToggle();
    toggle.focus();
    const status = toggle.closest(".settings-row")!.querySelector('[role="status"]')!;
    expect(status.textContent).toBe("");
    ipc.sessionArchiveState.mockResolvedValue(pending);
    await flush(1_000);
    expect(status.textContent).toBe(I18N.settings.pendingRecordingWarning);
    expect(toggle.getAttribute("aria-describedby")!.split(" ")[0]).toBe(status.id);
    expect(document.activeElement).toBe(toggle);
    ipc.sessionArchiveState.mockResolvedValue({ transcriptCount: 0, audioBytes: 0 });
    await flush(1_000);
    expect(status.textContent).toBe("");
    expect(toggle.getAttribute("aria-describedby")).not.toContain(status.id);
    expect(exportButton()).toBeUndefined();
    expect(document.activeElement).toBe(toggle);
  });

  it("allows immediate opt-out even when the failed recording cannot be exported", async () => {
    await library();
    store.settings.recordSessionAudio = true;
    ipc.sessionArchiveState.mockResolvedValue({ ...pending, historySaveError: true, audioSources: [] });
    await render();
    expect(host.textContent).toContain(I18N.settings.pendingRecordingWarning);
    expect(exportButton()!.disabled).toBe(true);
    await click(recordingToggle());
    expect(store.saveSettings).toHaveBeenCalledExactlyOnceWith({ recordSessionAudio: false });
    expect(ipc.sessionExport).not.toHaveBeenCalled();
    expect(ipc.sessionArchiveClear).not.toHaveBeenCalled();
    store.settings.recordSessionAudio = false;
    await render();
    expect(host.textContent).not.toContain(I18N.settings.pendingRecordingWarning);
  });
});
