// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { audio3ErrorMessage } from "../../../lib/providers/audio3Errors";
import { I18N, setStoredUiLanguage } from "../../../lib/i18n";
import { shareUnchangedSubtitleHistory } from "../../../lib/session/sessionSnapshot";
import { useStore } from "../../../lib/store";
import type { SessionStateEvent, SettingsSnapshot, SubtitleDisplayMode, SubtitleSnapshot } from "../../../lib/types";
import { OverlayWindow } from "../OverlayWindow";

// Keep the real projection, stabilizers, sentence blocks and Timeline DOM.
// These unrelated native affordances have no bearing on reading-mode output.
vi.mock("../status/PulseRing", () => ({ PulseRing: () => null }));
vi.mock("../interaction/ResizeHandles", () => ({ ResizeHandles: () => null }));

const original = useStore.getState();
const originalRect = HTMLElement.prototype.getBoundingClientRect;
const originalScrollTo = HTMLElement.prototype.scrollTo;
const clientHeightDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
const modes: SubtitleDisplayMode[] = ["original", "translation", "bilingual"];
const customProviders = ["customDashScopeASR", "customOpenAIASR"] as const;
const empty: SubtitleSnapshot = {
  source: { text: "", isFinal: false }, translation: { text: "", isFinal: false },
  history: [], previewPair: null,
};
const confirmed = { source: "Confirmed original.", translation: "已确认译文。", createdAt: 10 };
let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  HTMLElement.prototype.scrollTo = vi.fn();
  HTMLElement.prototype.getBoundingClientRect = () => ({ top: 0, bottom: 24, height: 24 } as DOMRect);
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get(this: HTMLElement) { return Number.parseFloat(this.style.height) || 100; },
  });
  setStoredUiLanguage("en");
  useStore.setState({ ...original,
    session: snapshot(empty),
    settings: { ...original.settings, profiles: [{ id: "atomic", name: "Alibaba Cloud", provider: "alibabaCloud", credentialState: "present" }],
      activeProfileId: "atomic", sourceLanguage: "auto", targetLanguage: "zh", subtitleDisplayMode: "bilingual",
      pulseAnimation: false, subtitleAnimation: false, subtitleBlendsWithBackground: false, isOverlayLocked: false },
  }, true);
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove(); useStore.setState(original, true); setStoredUiLanguage("system");
  HTMLElement.prototype.getBoundingClientRect = originalRect;
  HTMLElement.prototype.scrollTo = originalScrollTo;
  if (clientHeightDescriptor) Object.defineProperty(HTMLElement.prototype, "clientHeight", clientHeightDescriptor);
  else Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
  vi.useRealTimers(); vi.unstubAllGlobals();
});

function snapshot(subtitles: SubtitleSnapshot, patch: Partial<SessionStateEvent> = {}): SessionStateEvent {
  return { ...original.session, status: { kind: "listening" }, isActive: true, isPaused: false,
    isTranslationPending: true, detectedLanguage: "ja", subtitles, ...patch };
}

function mount(subtitles: SubtitleSnapshot, mode: SubtitleDisplayMode = "bilingual", settings: Partial<SettingsSnapshot> = {}) {
  return act(() => {
    useStore.setState(state => ({
      session: snapshot(subtitles),
      settings: { ...state.settings, ...settings, subtitleDisplayMode: mode },
    }));
    root.render(<OverlayWindow />);
  });
}

function publish(subtitles: SubtitleSnapshot, patch: Partial<SessionStateEvent> = {}) {
  return act(() => useStore.setState(state => ({ session: shareUnchangedSubtitleHistory(state.session, snapshot(subtitles, patch)) })));
}

async function mode(value: SubtitleDisplayMode) {
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, subtitleDisplayMode: value } })));
}

function visibleLanes(): string[] {
  return Array.from(host.querySelectorAll<HTMLElement>("[data-utterance-id]")).flatMap(row => {
    const compact = Array.from(row.querySelectorAll<HTMLElement>("[aria-label]:not([role])"))
      .filter(lane => !lane.hidden && lane.getAttribute("aria-hidden") !== "true" && lane.style.display !== "none");
    if (compact.length > 0) {
      return compact.map(lane => {
        expect(Number.parseFloat(lane.style.height)).toBeGreaterThan(0);
        return lane.firstElementChild?.textContent ?? "";
      });
    }
    // A display-mode change opens the current sentence in full, so its text
    // is the lane itself rather than a bottom-clipped compact viewport.
    return Array.from(row.querySelectorAll<HTMLElement>("span.block"))
      .filter(lane => !lane.hidden && lane.style.display !== "none")
      .map(lane => lane.textContent ?? "");
  });
}

it("pairs streamed OpenAI translation activity with the existing API time until the draft finishes", async () => {
  const source = { text: "The train is arriving.", isFinal: false };
  const translation = { text: "列车即将", isFinal: false };
  const draft = { ...empty, source, translation, realtimePreview: { source, translation } };
  const observations = { apiLatencyMs: 205, isTranslationPending: false, isTranslationPreviewPending: false };
  await mount(empty, "bilingual", { profiles: [{ id: "live", name: "Realtime", provider: "openAIRealtime",
    credentialState: "present" }], activeProfileId: "live" });
  await publish(draft, observations);
  const hoverRow = () => host.querySelector(".overlay-status-row .overlay-hover-control");
  expect(hoverRow()?.querySelector('[role="status"]')?.textContent).toBe(I18N.overlay.translating);
  expect([...hoverRow()!.querySelectorAll(".overlay-latency__measurement strong")].map(node => node.textContent)).toEqual(["205 ms"]);
  await publish({ ...empty, history: [{ source: source.text, translation: "列车即将到站。", createdAt: 1 }] }, observations);
  expect(hoverRow()?.querySelector('[role="status"]')).toBeNull();
  expect(hoverRow()?.querySelector("strong")?.textContent).toBe("205 ms");
});

it.each(["en"] as const)("uses one status line for a pending or failed control action in %s", async (language) => {
  setStoredUiLanguage(language);
  let reject!: (error: Error) => void;
  const togglePaused = vi.fn().mockImplementationOnce(() => new Promise<void>((_resolve, failed) => { reject = failed; }))
    .mockResolvedValue(undefined);
  useStore.setState({ togglePaused });
  await mount(empty);
  expect(host.querySelector('.overlay-status-row [role="status"]')).toBeNull();
  expect(host.querySelector(".overlay-latency__measurement")).toBeNull();
  const pause = host.querySelector<HTMLButtonElement>(`button[aria-label="${I18N.overlay.pause}"]`)!;
  await act(async () => pause.click());
  expect(host.querySelector('[data-testid="overlay-latency"]')).toBeNull();
  expect(host.querySelector(".overlay-action-feedback")?.getAttribute("role")).toBe("status");
  await act(async () => reject(new Error("synthetic-action-failure")));
  expect(host.querySelector('[data-testid="overlay-latency"]')).toBeNull();
  expect(host.querySelector(".overlay-action-feedback")?.textContent).toBe(I18N.overlay.controlActionFailed);
  await act(async () => host.querySelector<HTMLButtonElement>(`button[aria-label="${I18N.overlay.pause}"]`)!.click());
  expect(togglePaused).toHaveBeenCalledTimes(2);
  expect(host.querySelector(".overlay-action-feedback")).toBeNull();
  expect(host.querySelector('.overlay-status-row [role="status"]')).toBeNull();
  expect(host.querySelector(".overlay-latency__measurement")).toBeNull();
});

it.each(["Latest corrected English source.", "最新の修正された原文。", "최근에 수정된 원문입니다."])("switches modes using raw %s for original and one complete same-source preview for translated modes", async (source) => {
  const subtitles: SubtitleSnapshot = {
    ...empty, source: { text: source, isFinal: false, utteranceId: "raw-next" },
    translation: { text: "tiny SSE prefix", isFinal: false, utteranceId: "raw-next" },
    previewPair: { source: "Stable paired source.", translation: "完整配对译文。" },
  };
  await mount(subtitles, "original");
  expect(visibleLanes()).toEqual([source]);
  await mode("bilingual");
  expect(visibleLanes()).toEqual(["Stable paired source.", "完整配对译文。"]);
  await mode("translation");
  expect(visibleLanes()).toEqual(["完整配对译文。"]);
  await mode("original");
  expect(visibleLanes()).toEqual([source]);
  expect(host.querySelector("[data-utterance-id]")?.textContent).not.toContain("tiny SSE prefix");
  expect(useStore.getState().session.subtitles.history).toEqual([]);
});

it("keeps the first raw recognition visible in original and bilingual mode while suppressing unpaired SSE prefixes", async () => {
  const subtitles: SubtitleSnapshot = { ...empty,
    source: { text: "First original before MT.", isFinal: false },
    translation: { text: "unpaired tiny prefix", isFinal: false },
  };
  await mount(subtitles);
  expect(visibleLanes()).toEqual(["First original before MT."]);
  await mode("translation");
  expect(visibleLanes()).toEqual([]);
  await mode("original");
  expect(visibleLanes()).toEqual(["First original before MT."]);
  expect(host.querySelector("[data-utterance-id]")?.textContent).not.toContain("unpaired tiny prefix");
});

it.each(["alibabaCloud", "openAIRealtime", "customOpenAIASR"] as const)("keeps all three modes working for legacy %s snapshots without an atomic-preview field", async (provider) => {
  const subtitles: SubtitleSnapshot = {
    source: { text: "Legacy current original.", isFinal: false, utteranceId: "same-source" },
    translation: { text: "旧协议当前译文。", isFinal: false, utteranceId: "same-source" }, history: [],
  };
  await mount(subtitles, "bilingual", { profiles: [{ id: "legacy", name: "Legacy", provider, credentialState: "present" }], activeProfileId: "legacy" });
  expect(visibleLanes()).toEqual(["Legacy current original.", "旧协议当前译文。"]);
  await mode("original");
  expect(visibleLanes()).toEqual(["Legacy current original."]);
  await mode("translation");
  expect(visibleLanes()).toEqual(["旧协议当前译文。"]);
});

it.each(["openAIRealtime", "googleGeminiLive"] as const)("does not use an unrelated atomic-preview field for %s identified live streams", async (provider) => {
  await mount({ ...empty, source: { text: "Identified provider original.", isFinal: false, utteranceId: "identified" },
    translation: { text: "相同句子身份的译文。", isFinal: false, utteranceId: "identified" },
    previewPair: { source: "Unrelated stale Alibaba original.", translation: "Unrelated stale Alibaba translation." } }, "bilingual", {
    profiles: [{ id: "identified", name: "Streaming provider", provider, credentialState: "present" }], activeProfileId: "identified",
  });
  expect(visibleLanes()).toEqual(["Identified provider original.", "相同句子身份的译文。"]);
  await mode("original");
  expect(visibleLanes()).toEqual(["Identified provider original."]);
  await mode("translation");
  expect(visibleLanes()).toEqual(["相同句子身份的译文。"]);
});

it.each(customProviders)("shows the complete owned %s preview in bilingual mode and preserves it through a shorter raw prefix", async provider => {
  const subtitles: SubtitleSnapshot = { ...empty,
    source: { text: "Owned synthetic custom source.", isFinal: false, utteranceId: "custom-owner-B" },
    translation: { text: "合成自定义完整译文。", isFinal: false },
    previewPair: { source: "Owned synthetic custom source.", translation: "合成自定义完整译文。", utteranceId: "custom-owner-B" },
    history: [confirmed],
  };
  await mount(subtitles, "bilingual", { profiles: [{ id: "custom", name: "Custom recognition", provider, credentialState: "present" }], activeProfileId: "custom" });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, subtitles.previewPair!.source, subtitles.previewPair!.translation]);
  const liveRow = host.querySelector('[data-utterance-id="live-utterance-custom-owner-B"]');
  expect(liveRow).not.toBeNull();
  const nextRaw = { ...subtitles, source: { text: "Revised synthetic custom source.", isFinal: false, utteranceId: "custom-owner-B" },
    translation: { text: "下", isFinal: false } };
  await publish(nextRaw);
  await act(async () => { await vi.advanceTimersByTimeAsync(1_800); });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, subtitles.previewPair!.source, subtitles.previewPair!.translation]);
  expect(host.querySelector('[data-utterance-id="live-utterance-custom-owner-B"]')).toBe(liveRow);
  await mode("translation");
  expect(visibleLanes()).toEqual([confirmed.translation, subtitles.previewPair!.translation]);
  await publish({ ...nextRaw, translation: { text: "再", isFinal: false } });
  await act(async () => { await vi.advanceTimersByTimeAsync(1_800); });
  expect(visibleLanes()).toEqual([confirmed.translation, subtitles.previewPair!.translation]);
  expect(useStore.getState().session.subtitles.history).toEqual([confirmed]);
  await mode("original");
  expect(visibleLanes()).toEqual([confirmed.source, nextRaw.source.text]);
});

it.each(customProviders)("keeps %s confirmed history durable when a later draft and incomplete translation arrive", async provider => {
  const pair = { source: "Second synthetic custom source.", translation: "第二句合成自定义译文。", createdAt: 11 };
  await mount({ ...empty, source: { text: pair.source, isFinal: false, utteranceId: "custom-owner-B" },
    translation: { text: pair.translation, isFinal: false },
    previewPair: { ...pair, utteranceId: "custom-owner-B" }, history: [confirmed] }, "bilingual", {
    profiles: [{ id: "custom", name: "Custom recognition", provider, credentialState: "present" }], activeProfileId: "custom",
  });
  await publish({ ...empty, source: { text: pair.source, isFinal: true },
    translation: { text: pair.translation, isFinal: true }, history: [confirmed, pair] }, { isTranslationPending: false });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, pair.source, pair.translation]);
  expect(host.querySelector('[data-utterance-id^="live"]')).toBeNull();
  const historyRow = host.querySelector('[data-utterance-id="history-11"]');
  await publish({ ...empty, source: { text: "Third synthetic raw source.", isFinal: false, utteranceId: "custom-owner-C" },
    translation: { text: "短", isFinal: false }, history: [confirmed, pair] });
  await act(async () => { await vi.advanceTimersByTimeAsync(1_800); });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, pair.source, pair.translation, "Third synthetic raw source."]);
  expect(host.querySelector('[data-utterance-id="history-11"]')).toBe(historyRow);
  await mode("translation");
  expect(visibleLanes()).toEqual([confirmed.translation, pair.translation]);
  expect(useStore.getState().session.subtitles.history).toEqual([confirmed, pair]);
});

it("keeps a completed preview pair together during raw ASR corrections and replaces it atomically", async () => {
  const subtitles: SubtitleSnapshot = { ...empty,
    source: { text: "ASR revision 0", isFinal: false },
    translation: { text: "raw partial 0", isFinal: false },
    previewPair: { source: "Stable first source.", translation: "稳定的第一份译文。" },
  };
  await mount(subtitles);
  for (let revision = 1; revision <= 8; revision += 1) {
    await publish({ ...subtitles, source: { text: `ASR revision ${revision}`, isFinal: false }, translation: { text: `raw partial ${revision}`, isFinal: false } });
    expect(visibleLanes()).toEqual(["Stable first source.", "稳定的第一份译文。"]);
  }
  await mode("original");
  expect(visibleLanes()).toEqual(["ASR revision 8"]);
  await mode("bilingual");
  await publish({ ...subtitles, previewPair: { source: "Stable corrected source.", translation: "修正后的完整译文。" } });
  expect(visibleLanes()).toEqual(["Stable corrected source.", "修正后的完整译文。"]);
  expect(useStore.getState().session.subtitles.history).toEqual([]);
});

it("shows identical atomic bilingual lanes once while preserving repeated utterances and translation mode", async () => {
  const text = "Synthetic repeated line.";
  const first = { source: text, translation: text, createdAt: 10 };
  const second = { ...first, createdAt: 11 };
  const subtitles: SubtitleSnapshot = { ...empty,
    source: { text: text, isFinal: false, utteranceId: "synthetic-owner-B" },
    previewPair: { source: text, translation: text, utteranceId: "synthetic-owner-B" }, history: [first] };
  await mount(subtitles);
  expect(visibleLanes()).toEqual([text, text]);
  expect(host.querySelectorAll("[data-utterance-id]")).toHaveLength(2);
  expect(host.querySelector('[data-utterance-id="live-utterance-synthetic-owner-B"]')).not.toBeNull();
  await mode("translation");
  expect(visibleLanes()).toEqual([text, text]);
  await mode("bilingual");
  await publish({ ...empty, source: { text, isFinal: true }, translation: { text, isFinal: true },
    history: [first, second] }, { isTranslationPending: false });
  expect(visibleLanes()).toEqual([text, text]);
  expect(host.querySelector('[data-utterance-id^="live"]')).toBeNull();
  expect(host.querySelectorAll('[data-utterance-id^="history"]')).toHaveLength(2);
  expect(useStore.getState().session.subtitles.history).toEqual([first, second]);
});

it.each(modes)("retains the actual projected %s owner when an earlier final arrives while raw ASR is ahead", async displayMode => {
  const subtitles: SubtitleSnapshot = { ...empty,
    source: { text: "Latest synthetic raw source C.", isFinal: false, utteranceId: "synthetic-owner-C" },
    previewPair: { source: "Complete synthetic source B.", translation: "完整合成译文 B。", utteranceId: "synthetic-owner-B" } };
  await mount(subtitles, displayMode);
  const liveRow = host.querySelector<HTMLElement>('[data-utterance-id^="live"]')!;
  expect(liveRow.dataset.utteranceId).toBe(`live-utterance-synthetic-owner-${displayMode === "original" ? "C" : "B"}`);
  const text = liveRow.textContent;
  await publish({ ...subtitles, history: [confirmed] });
  expect(host.querySelector('[data-utterance-id^="live"]')).toBe(liveRow);
  expect(liveRow.textContent).toBe(text);
});

it.each(modes)("keeps the original and final history available without a duplicate live row after confirmation in %s mode", async (displayMode) => {
  await mount({ ...empty, source: { text: confirmed.source, isFinal: false },
    previewPair: { source: confirmed.source, translation: confirmed.translation } }, displayMode);
  await publish({ ...empty, source: { text: confirmed.source, isFinal: true },
    translation: { text: confirmed.translation, isFinal: true }, history: [confirmed] }, { isTranslationPending: false });
  const expected = displayMode === "original" ? [confirmed.source] : displayMode === "translation" ? [confirmed.translation] : [confirmed.source, confirmed.translation];
  expect(visibleLanes()).toEqual(expected);
  expect(host.querySelector('[data-utterance-id^="live"]')).toBeNull();
  expect(host.querySelectorAll("[data-utterance-id]")).toHaveLength(1);
  await mode("original");
  expect(visibleLanes()).toEqual([confirmed.source]);
  await mode("bilingual");
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation]);
});

it("retains the previous confirmed original as well as its translation when the next sentence arrives", async () => {
  await mount({ ...empty, source: { text: "Next raw original.", isFinal: false },
    previewPair: { source: "Next paired original.", translation: "下一句完整译文。" }, history: [confirmed] });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, "Next paired original.", "下一句完整译文。"]);
  await mode("original");
  expect(visibleLanes()).toEqual([confirmed.source, "Next raw original."]);
  await mode("translation");
  expect(visibleLanes()).toEqual([confirmed.translation, "下一句完整译文。"]);
});

it.each(["original", "bilingual"] as const)("keeps a confirmed source out of the live %s tail when the next MT request starts", async displayMode => {
  const subtitles = { ...empty, source: { text: confirmed.source, isFinal: true },
    translation: { text: confirmed.translation, isFinal: true }, history: [confirmed] };
  await mount(subtitles, displayMode);
  await publish(subtitles, { isTranslationPending: false });
  const historyRow = host.querySelector('[data-utterance-id="history-10"]');
  await publish(subtitles, { isTranslationPending: true });
  expect(host.querySelector('[data-utterance-id="history-10"]')).toBe(historyRow);
  expect(host.querySelectorAll("[data-utterance-id]")).toHaveLength(1);
  expect(host.querySelector('[data-utterance-id^="live"]')).toBeNull();

  // An actual new recognition cycle may repeat the exact same lyric. Its
  // replaceable source draft remains visible instead of being text-deduped.
  await publish({ ...subtitles, source: { text: confirmed.source, isFinal: false } });
  await act(async () => { await vi.advanceTimersByTimeAsync(180); });
  expect(host.querySelectorAll("[data-utterance-id]")).toHaveLength(2);
  expect(host.querySelector('[data-utterance-id^="live"]')?.textContent).toBe(confirmed.source);
});

it.each([
  { sourceLanguage: "zh", targetLanguage: "zh", detectedLanguage: "zh" },
  { sourceLanguage: "auto", targetLanguage: "zh", detectedLanguage: "zh" },
  { sourceLanguage: "ja", targetLanguage: "original", detectedLanguage: "ja" },
] as const)("uses raw recognition as the reading lane in every mode for $sourceLanguage → $targetLanguage", async ({ sourceLanguage, targetLanguage, detectedLanguage }) => {
  await mount({ ...empty, source: { text: "Same-language current recognition.", isFinal: false },
    previewPair: { source: "Unrelated prior original.", translation: "Unrelated prior translation." } }, "original", { sourceLanguage, targetLanguage });
  await act(() => useStore.setState(state => ({ session: { ...state.session, detectedLanguage } })));
  for (const displayMode of modes) {
    await mode(displayMode);
    expect(visibleLanes()).toEqual(["Same-language current recognition."]);
  }
});

it.each([
  { sourceLanguage: "zh", targetLanguage: "zh", detectedLanguage: "zh" },
  { sourceLanguage: "auto", targetLanguage: "zh", detectedLanguage: "zh" },
  { sourceLanguage: "ja", targetLanguage: "original", detectedLanguage: "ja" },
] as const)("does not show a lagging translation mirror over newer $sourceLanguage → $targetLanguage recognition", async ({ sourceLanguage, targetLanguage, detectedLanguage }) => {
  await mount({ ...empty, source: { text: "Latest corrected recognition.", isFinal: false },
    translation: { text: "Older mirrored recognition.", isFinal: false } }, "original", { sourceLanguage, targetLanguage });
  await act(() => useStore.setState(state => ({ session: { ...state.session, detectedLanguage } })));
  for (const displayMode of modes) {
    await mode(displayMode);
    expect(visibleLanes()).toEqual(["Latest corrected recognition."]);
  }
});

it("does not duplicate committed same-language recognition when a prior translation mirror remains", async () => {
  const sameLanguagePair = { source: "Confirmed same-language text.", translation: "Confirmed same-language text.", createdAt: 20 };
  await mount({ ...empty, source: { text: sameLanguagePair.source, isFinal: true },
    translation: { text: "An older unconfirmed mirror.", isFinal: false }, history: [sameLanguagePair] }, "original", { sourceLanguage: "zh", targetLanguage: "zh" });
  await act(() => useStore.setState(state => ({ session: { ...state.session, detectedLanguage: "zh", isTranslationPending: false } })));
  for (const displayMode of modes) {
    await mode(displayMode);
    expect(visibleLanes()).toEqual([sameLanguagePair.source]);
    expect(host.querySelector('[data-utterance-id^="live"]')).toBeNull();
  }
});

it("removes a complete preview pair when another surface clears captions", async () => {
  await mount({ ...empty, previewPair: { source: "Complete source without raw tail.", translation: "原始尾句为空时的完整译文。" } });
  expect(visibleLanes()).toEqual(["Complete source without raw tail.", "原始尾句为空时的完整译文。"]);
  await act(async () => useStore.getState().clearSubtitles());
  expect(visibleLanes()).toEqual([]);
});

it("keeps paused text readable across modes and resumes with a new complete pair", async () => {
  await mount({ ...empty, source: { text: "Current raw original.", isFinal: false },
    previewPair: { source: "Frozen paired original.", translation: "暂停前完整译文。" } });
  await act(async () => useStore.getState().togglePaused());
  expect(useStore.getState().session.isPaused).toBe(true);
  expect(visibleLanes()).toEqual(["Frozen paired original.", "暂停前完整译文。"]);
  await mode("original");
  expect(visibleLanes()).toEqual(["Current raw original."]);
  await mode("translation");
  expect(visibleLanes()).toEqual(["暂停前完整译文。"]);
  await act(async () => useStore.getState().togglePaused());
  await publish({ ...empty, source: { text: "Resumed raw original.", isFinal: false },
    previewPair: { source: "Resumed paired original.", translation: "继续后的完整译文。" } });
  await mode("bilingual");
  expect(visibleLanes()).toEqual(["Resumed paired original.", "继续后的完整译文。"]);
});

it("clears all three modes through the real clear action without resurrecting a pending draft", async () => {
  await mount({ ...empty, source: { text: "Visible original before clear.", isFinal: false },
    previewPair: { source: "Visible paired original before clear.", translation: "清空前的译文。" }, history: [confirmed] });
  const clear = host.querySelector<HTMLButtonElement>(`button[aria-label="${I18N.overlay.clearSubtitles}"]`)!;
  expect(clear.disabled).toBe(false);
  await act(async () => clear.click());
  for (const displayMode of modes) {
    await mode(displayMode);
    expect(visibleLanes()).toEqual([]);
  }
  await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
  expect(visibleLanes()).toEqual([]);
  expect(useStore.getState().session.subtitles.history).toEqual([]);
});

it("drops the previous generation's live pair on reconnect while preserving confirmed history in all modes", async () => {
  await mount({ ...empty, source: { text: "Old raw original.", isFinal: false },
    previewPair: { source: "Old live paired original.", translation: "旧连接尚未确认的译文。" }, history: [confirmed] });
  await publish({ ...empty, history: [confirmed] }, { status: { kind: "connecting" }, detectedLanguage: null, isTranslationPending: false });
  for (const displayMode of modes) {
    await mode(displayMode);
    expect(visibleLanes()).toEqual(displayMode === "original" ? [confirmed.source] : displayMode === "translation" ? [confirmed.translation] : [confirmed.source, confirmed.translation]);
  }
  await publish({ ...empty, history: [confirmed], source: { text: "New generation original.", isFinal: false, utteranceId: "new-generation" },
    translation: { text: "new unpaired prefix", isFinal: false, utteranceId: "new-generation" } });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, "New generation original."]);
  await mode("translation");
  expect(visibleLanes()).toEqual([confirmed.translation]);
  await mode("original");
  expect(visibleLanes()).toEqual([confirmed.source, "New generation original."]);
  await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
  expect(visibleLanes()).toEqual([confirmed.source, "New generation original."]);
});

function dualSnapshot(): SubtitleSnapshot {
  const track = (audioSource: "system" | "microphone", text: string, translation: string) => ({
    ...empty, audioSource, detectedLanguage: "en", isTranslationPending: true, isTranslationTimedOut: false,
    source: { text, isFinal: false, utteranceId: "shared-provider-id" },
    previewPair: { source: text, translation, utteranceId: "shared-provider-id" },
  });
  return { ...empty, tracks: [track("system", "Synthetic system phrase.", "系统声音合成译文。"),
    track("microphone", "Synthetic microphone phrase.", "麦克风合成译文。")], history: [] };
}

it.each([
  { audioSource: "system" as const, withTrack: false },
  { audioSource: "microphone" as const, withTrack: false },
  { audioSource: "system" as const, withTrack: true },
  { audioSource: "microphone" as const, withTrack: true },
])("preserves single-source $audioSource colors when metadata follows input selection (track=$withTrack)", async ({ audioSource, withTrack }) => {
  const history = [{ ...confirmed, audioSource }];
  const track = { ...empty, audioSource, history, detectedLanguage: "en", isTranslationPending: false, isTranslationTimedOut: false,
    source: { text: "Single live source.", isFinal: false }, previewPair: { source: "Single live source.", translation: "单路实时译文。" } };
  await mount({ ...track, tracks: withTrack ? [track] : undefined }, "bilingual", {
    audioInput: withTrack ? "system" : audioSource,
    subtitleColor: "#123456", microphoneSubtitleColor: "#abcdef", showSubtitleTimestamps: false,
  });
  expect(host.querySelectorAll(".subtitle-audio-source")).toHaveLength(audioSource === "microphone" ? 2 : 0);
  expect(host.querySelectorAll(".subtitle-metadata")).toHaveLength(audioSource === "microphone" && !withTrack ? 2 : 0);
  const expected = audioSource === "microphone" ? "rgb(171, 205, 239)" : "rgb(18, 52, 86)";
  for (const text of [confirmed.translation, "单路实时译文。"]) {
    expect(host.querySelector<HTMLElement>(`[data-utterance-id] [aria-label="${text}"] > span`)?.style.color).toBe(expected);
  }
  for (const text of [confirmed.source, "Single live source."]) {
    expect(host.querySelector<HTMLElement>(`[data-utterance-id] [aria-label="${text}"] > span`)?.style.color).toBe("rgba(255, 255, 255, 0.86)");
  }
});

it.each(modes)("keeps both source tails and labels independent in %s mode, including identical provider ids", async displayMode => {
  const dual = dualSnapshot();
  await mount(dual, displayMode, { audioInput: "both" });
  expect([...host.querySelectorAll(".subtitle-audio-source")].map(label => label.getAttribute("aria-label")))
    .toEqual([I18N.settings.audioInputSystem, I18N.settings.audioInputMicrophone]);
  const ids = [...host.querySelectorAll("[data-utterance-id]")].map(row => row.getAttribute("data-utterance-id"));
  expect(new Set(ids).size).toBe(2);
  const expected = displayMode === "original" ? ["Synthetic system phrase.", "Synthetic microphone phrase."]
    : displayMode === "translation" ? ["系统声音合成译文。", "麦克风合成译文。"]
    : ["Synthetic system phrase.", "系统声音合成译文。", "Synthetic microphone phrase.", "麦克风合成译文。"];
  expect(visibleLanes()).toEqual(expected);
  const microphoneRow = host.querySelector('[data-utterance-id^="microphone:"]');
  const revised = { ...dual, tracks: dual.tracks!.map(track => track.audioSource === "system" ? {
    ...track, source: { text: "Revised synthetic system.", isFinal: false, utteranceId: "next" },
    previewPair: { source: "Revised synthetic system.", translation: "修改后的系统声音。", utteranceId: "next" },
  } : track) };
  await publish(revised); await act(async () => vi.advanceTimersByTime(800));
  expect(host.querySelector('[data-utterance-id^="microphone:"]')).toBe(microphoneRow);
  expect(visibleLanes()).toContain(displayMode === "original" ? "Synthetic microphone phrase." : "麦克风合成译文。");
});

it("preserves source identity for simultaneous finals and a lagging other-source preview", async () => {
  const dual = dualSnapshot();
  const sameTime = [
    { audioSource: "system" as const, source: "System confirmed.", translation: "系统已确认。", createdAt: 40 },
    { audioSource: "microphone" as const, source: "Microphone confirmed.", translation: "麦克风已确认。", createdAt: 40 },
  ];
  await mount({ ...dual, history: sameTime }, "bilingual", { audioInput: "both" });
  const rows = [...host.querySelectorAll('[data-utterance-id]')];
  expect(rows).toHaveLength(4);
  expect(new Set(rows.map(row => row.getAttribute("data-utterance-id"))).size).toBe(4);
  expect(rows[0].querySelector(".subtitle-audio-source")?.getAttribute("aria-label")).toBe(I18N.settings.audioInputSystem);
  expect(rows[1].querySelector(".subtitle-audio-source")?.getAttribute("aria-label")).toBe(I18N.settings.audioInputMicrophone);
  await publish({ ...empty, history: sameTime, tracks: dual.tracks!.map(track => ({ ...track,
    source: { text: "", isFinal: false }, previewPair: null, isTranslationPending: false })) }, { status: { kind: "connecting" } });
  expect(host.querySelectorAll('[data-utterance-id]')).toHaveLength(2);
  expect(visibleLanes()).not.toContain("麦克风合成译文。");
});

it("uses each source's detected language when the other source does not need translation", async () => {
  const dual = dualSnapshot();
  dual.tracks![0].detectedLanguage = "zh";
  await mount(dual, "translation", { audioInput: "both" });
  expect(visibleLanes()).toEqual(["Synthetic system phrase.", "麦克风合成译文。"]);
});

it.each(["system", "microphone"] as const)("keeps history identity but only the %s live tail after disabling the other input", async enabled => {
  const dual = dualSnapshot();
  const history = [
    { audioSource: "system" as const, source: "System confirmed.", translation: "系统已确认。", createdAt: 40 },
    { audioSource: "microphone" as const, source: "Microphone confirmed.", translation: "麦克风已确认。", createdAt: 41 },
  ];
  const remaining = dual.tracks!.find(track => track.audioSource === enabled)!;
  await mount({ ...remaining, history, tracks: [remaining] }, "bilingual", { audioInput: enabled });
  const rows = [...host.querySelectorAll('[data-utterance-id]')];
  expect(rows).toHaveLength(3);
  expect(rows[0].querySelector(".subtitle-audio-source")?.getAttribute("aria-label")).toBe(enabled === "system" ? undefined : I18N.settings.audioInputSystem);
  expect(rows[1].querySelector(".subtitle-audio-source")?.getAttribute("aria-label")).toBe(I18N.settings.audioInputMicrophone);
  expect(rows[2].getAttribute("data-utterance-id")).toMatch(new RegExp(`^${enabled}:`));
  expect(visibleLanes()).not.toContain(enabled === "system" ? "麦克风合成译文。" : "系统声音合成译文。");
});

it.each([false, true])("applies the time switch immediately across input modes without replacing subtitles (immersive=%s)", async immersive => {
  const history = [
    { ...confirmed, audioSource: "system" as const },
    { source: "Microphone confirmed.", translation: "麦克风已确认。", createdAt: 41, audioSource: "microphone" as const },
  ];
  await mount({ ...empty, history }, "bilingual", { audioInput: "system", showSubtitleTimestamps: false,
    subtitleBlendsWithBackground: immersive, subtitleColor: "#123456", microphoneSubtitleColor: "#abcdef" });
  const rows = [...host.querySelectorAll('[data-utterance-id]')];
  const lanes = visibleLanes();
  const retained = useStore.getState().session.subtitles.history;
  expect(host.querySelectorAll('.subtitle-timestamp')).toHaveLength(0);
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, showSubtitleTimestamps: true } })));
  expect(host.querySelectorAll('.subtitle-timestamp')).toHaveLength(2);
  for (const audioInput of ["system", "both", "system", "microphone", "system"] as const) {
    await act(() => useStore.setState(state => ({ settings: { ...state.settings, audioInput } })));
    const microphoneEnabled = audioInput !== "system";
    expect([...host.querySelectorAll('[data-utterance-id]')]).toEqual(rows);
    expect(visibleLanes()).toEqual(lanes);
    expect(useStore.getState().session.subtitles.history).toBe(retained);
    expect(useStore.getState().settings.showSubtitleTimestamps).toBe(true);
    expect(host.querySelectorAll('.subtitle-timestamp')).toHaveLength(2);
    expect(host.querySelectorAll('.subtitle-metadata')).toHaveLength(2);
    expect(rows[0].querySelector('.subtitle-audio-source') !== null).toBe(microphoneEnabled);
    expect(rows[1].querySelector('.subtitle-audio-source')?.getAttribute('aria-label')).toBe(I18N.settings.audioInputMicrophone);
    const originalLane = rows[0].querySelector<HTMLElement>(`[aria-label="${confirmed.source}"] > span`)!;
    expect(originalLane.style.color).toBe(microphoneEnabled ? "rgba(18, 52, 86, 0.86)" : "rgba(255, 255, 255, 0.86)");
  }
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, showSubtitleTimestamps: false } })));
  expect(host.querySelectorAll('.subtitle-timestamp')).toHaveLength(0);
  expect(host.querySelectorAll('.subtitle-metadata')).toHaveLength(0);
  expect([...host.querySelectorAll('[data-utterance-id]')]).toEqual(rows);
  expect(visibleLanes()).toEqual(lanes);
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, audioInput: "both" } })));
  expect(host.querySelectorAll('.subtitle-audio-source')).toHaveLength(2);
});

it("applies background opacity to expanded and collapsed cards and restores it after immersive mode", async () => {
  await mount(empty, "translation", { subtitleBackgroundOpacity: 35 });
  const backgrounds = () => [...host.querySelectorAll<HTMLElement>("[style]")].map(node => node.style.background);
  expect(backgrounds()).toContain("rgba(0, 0, 0, 0.35)");
  await act(() => useStore.setState(state => ({ session: { ...state.session, isOverlayCollapsed: true } })));
  expect(backgrounds()).toContain("rgba(0, 0, 0, 0.35)");
  await act(() => useStore.setState(state => ({ session: { ...state.session, isOverlayCollapsed: false }, settings: { ...state.settings, subtitleBlendsWithBackground: true } })));
  expect(backgrounds()).not.toContain("rgba(0, 0, 0, 0.35)");
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, subtitleBlendsWithBackground: false } })));
  expect(backgrounds()).toContain("rgba(0, 0, 0, 0.35)");
});

it("protects both languages across mid-opacity frames without replacing text or changing the saved color", async () => {
  await mount({ ...empty, history: [confirmed] }, "bilingual", {
    subtitleBackgroundOpacity: 36, subtitleBackgroundColor: "#000000", subtitleColor: "white",
  });
  const lanes = () => Array.from(host.querySelectorAll<HTMLElement>("[data-utterance-id] [aria-label]:not([role]) > span"));
  const originalLanes = lanes();
  expect(originalLanes).toHaveLength(2);
  expect(originalLanes.every(lane => lane.style.textShadow.length > 0)).toBe(true);
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, subtitleBackgroundOpacity: 80 } })));
  expect(lanes().every((lane, index) => lane === originalLanes[index] && !lane.style.textShadow)).toBe(true);
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation]);
  expect(useStore.getState().settings.subtitleColor).toBe("white");
});


it.each(modes)("removes completed and raw previews immediately in %s and does not resurrect timer work", async displayMode => {
  const pair = { source: "Replaceable source.", translation: "会替换的预览。", utteranceId: "draft-1" };
  const draft: SubtitleSnapshot = { ...empty,
    source: { text: pair.source, isFinal: false, utteranceId: pair.utteranceId },
    translation: { text: pair.translation, isFinal: false, utteranceId: pair.utteranceId },
    displayPair: pair, displayPairFinal: false, previewPair: pair, history: [confirmed] };
  await mount(draft, displayMode);
  expect(visibleLanes().join()).toContain(displayMode === "original" ? pair.source : pair.translation);
  const historyBefore = useStore.getState().session.subtitles.history;
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, showIntermediateSubtitles: false } })));
  expect(visibleLanes().join()).not.toContain(pair.source);
  expect(visibleLanes().join()).not.toContain(pair.translation);
  await act(() => vi.advanceTimersByTime(2_000));
  expect(visibleLanes().join()).not.toContain(pair.translation);
  expect(useStore.getState().session.subtitles.history).toBe(historyBefore);
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, showIntermediateSubtitles: true } })));
  expect(visibleLanes().join()).toContain(displayMode === "original" ? pair.source : pair.translation);
});

it.each(["alibabaCloud", "googleGeminiLive", "customOpenAIASR"] as const)("shows confirmations immediately with previews off for %s, including Stop tails", async provider => {
  await mount({ ...empty, source: { text: "Unconfirmed original.", isFinal: false },
    translation: { text: "未确认译文。", isFinal: false } }, "bilingual", {
    showIntermediateSubtitles: false,
    profiles: [{ id: "route", name: "Synthetic", provider, credentialState: "present" }], activeProfileId: "route" });
  expect(visibleLanes()).toEqual([]);
  await publish({ ...empty, source: { text: confirmed.source, isFinal: true },
    translation: { text: confirmed.translation, isFinal: true }, history: [confirmed] }, {
    status: { kind: "idle" }, isActive: false, isTranslationPending: false });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation]);
});

it("preserves two identical confirmations, a delayed final and a newer preview owner while off", async () => {
  const repeated = { ...confirmed, createdAt: 11 };
  const preview = { source: "Newer draft.", translation: "较新的预览。", utteranceId: "newer" };
  await mount({ ...empty, displayPair: preview, displayPairFinal: false, previewPair: preview,
    source: { text: preview.source, isFinal: false }, history: [confirmed] }, "bilingual", { showIntermediateSubtitles: false });
  await publish({ ...useStore.getState().session.subtitles, history: [confirmed, repeated] }, { isPaused: true });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, repeated.source, repeated.translation]);
  const ids = [...host.querySelectorAll("[data-utterance-id]")].map(node => node.getAttribute("data-utterance-id"));
  expect(new Set(ids).size).toBe(ids.length);
  await publish({ ...empty, history: [confirmed, repeated] }, { status: { kind: "connecting" } });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, repeated.source, repeated.translation]);
});

it.each(modes)("preserves a confirmed display pair without history in %s mode", async displayMode => {
  const pair = { source: confirmed.source, translation: confirmed.translation, utteranceId: "final" };
  await mount({ ...empty, source: { text: pair.source, isFinal: true, utteranceId: "final" },
    translation: { text: pair.translation, isFinal: true, utteranceId: "final" }, displayPair: pair, displayPairFinal: true },
    displayMode, { showIntermediateSubtitles: false });
  expect(visibleLanes()).toEqual(displayMode === "original" ? [pair.source]
    : displayMode === "translation" ? [pair.translation] : [pair.source, pair.translation]);
});

it("shows same-language confirmations once and permits a final original while translation is pending", async () => {
  await mount({ ...empty, source: { text: "Final recognition.", isFinal: true } }, "bilingual", { showIntermediateSubtitles: false });
  expect(visibleLanes()).toEqual(["Final recognition."]);
  await mount({ ...empty, source: { text: "同语言确认。", isFinal: true },
    translation: { text: "同语言草稿", isFinal: false } }, "bilingual", {
    sourceLanguage: "zh", targetLanguage: "zh", showIntermediateSubtitles: false });
  expect(visibleLanes()).toEqual(["同语言确认。"]);
  await publish(useStore.getState().session.subtitles, { detectedLanguage: "zh" });
  await mode("translation");
  expect(visibleLanes()).toEqual(["同语言确认。"]);
});


it.each([false, true])("keeps resume errors safe and ignores a newer successful resume=%s", async superseded => {
  const error = "audio3_error.setup.unsupported_language.UNSUPPORTED_LANGUAGE";
  let reject!: (reason: string) => void;
  useStore.setState({ togglePaused: () => new Promise<void>((_resolve, failure) => { reject = failure; }) });
  await mount(empty);
  await publish(empty, { isPaused: true });
  await act(async () => host.querySelector<HTMLButtonElement>(`button[aria-label="${I18N.overlay.resume}"]`)!.click());
  if (superseded) await publish(empty, { isPaused: false });
  await act(async () => reject(error));
  expect(host.querySelector(".overlay-action-feedback")?.textContent ?? null).toBe(superseded ? null : audio3ErrorMessage(error));
  expect(host.textContent).not.toContain(error);
});

const geminiSettings: Partial<SettingsSnapshot> = {
  profiles: [{ id: "gemini", name: "Synthetic Gemini", provider: "googleGeminiLive", credentialState: "present" }],
  activeProfileId: "gemini", showIntermediateSubtitles: true,
};
const geminiConfirmed: SubtitleSnapshot = { ...empty,
  source: { text: confirmed.source, isFinal: true }, translation: { text: confirmed.translation, isFinal: true },
  displayPair: confirmed, displayPairFinal: true, history: [confirmed] };

it.each(["translation", "bilingual"] as const)("advances continuous Gemini %s output by 250ms while keeping history durable", async displayMode => {
  await mount(geminiConfirmed, displayMode, geminiSettings);
  const historyRow = host.querySelector('[data-utterance-id="history-10"]');
  const draft = { ...geminiConfirmed, source: { text: "Synthetic continuous source.", isFinal: false },
    translation: { text: "A", isFinal: false } };
  await publish(draft);
  for (const text of ["AB", "ABC", "ABCD", "ABCDE"]) {
    await act(() => vi.advanceTimersByTime(50));
    await publish({ ...draft, translation: { text, isFinal: false } });
  }
  await act(() => vi.advanceTimersByTime(49));
  expect(visibleLanes()).not.toContain("ABCDE");
  await act(() => vi.advanceTimersByTime(1));
  expect(visibleLanes()).toContain("ABCDE");
  expect(host.querySelector('[data-utterance-id="history-10"]')).toBe(historyRow);
  expect(useStore.getState().session.subtitles.history).toEqual([confirmed]);
  for (let revision = 1; revision <= 4; revision++) {
    await publish({ ...draft, source: { text: `Synthetic source revision ${revision}.`, isFinal: false },
      translation: { text: "ABCDE", isFinal: false } });
    expect(visibleLanes()).toContain("ABCDE");
    await act(() => vi.advanceTimersByTime(50));
  }
  const next = { source: "Synthetic final source.", translation: "Synthetic final translation.", createdAt: 11 };
  await publish({ ...empty, source: { text: next.source, isFinal: true }, translation: { text: next.translation, isFinal: true },
    displayPair: next, displayPairFinal: true, history: [confirmed, next] });
  expect(visibleLanes()).toContain(next.translation);
  expect(host.querySelector('[data-utterance-id^="live"]')).toBeNull();
  expect(useStore.getState().session.subtitles.history).toEqual([confirmed, next]);
});

it("settles Gemini output after 100ms and keeps an earlier final source out of the new bilingual line", async () => {
  await mount({ ...geminiConfirmed, history: [] }, "bilingual", geminiSettings);
  await publish({ ...geminiConfirmed, history: [], translation: { text: "Synthetic early output.", isFinal: false } });
  await act(() => vi.advanceTimersByTime(99));
  expect(visibleLanes()).not.toContain("Synthetic early output.");
  await act(() => vi.advanceTimersByTime(1));
  expect(visibleLanes()).toEqual(["Synthetic early output."]);
  expect(useStore.getState().session.subtitles.source.text).toBe(confirmed.source);
  expect(useStore.getState().session.subtitles.history).toEqual([]);
});

it("cancels pending Gemini preview work when previews are hidden or the session is cleared", async () => {
  const draft = { ...geminiConfirmed, source: { text: "Synthetic current source.", isFinal: false },
    translation: { text: "Synthetic preview A.", isFinal: false } };
  await mount(draft, "translation", geminiSettings);
  await publish({ ...draft, translation: { text: "Synthetic preview B.", isFinal: false } });
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, showIntermediateSubtitles: false } })));
  await act(() => vi.advanceTimersByTime(1_000));
  expect(visibleLanes()).toEqual([confirmed.translation]);
  expect(useStore.getState().session.subtitles.history).toEqual([confirmed]);
  await act(() => useStore.setState(state => ({ settings: { ...state.settings, showIntermediateSubtitles: true } })));
  await act(() => vi.advanceTimersByTime(100));
  expect(visibleLanes()).toContain("Synthetic preview B.");
  await publish({ ...draft, translation: { text: "Synthetic preview C.", isFinal: false } });
  await publish(empty);
  await act(() => vi.advanceTimersByTime(1_000));
  expect(visibleLanes()).toEqual([]);
  await publish(geminiConfirmed, { status: { kind: "connecting" } });
  expect(visibleLanes()).toEqual([confirmed.translation]);
});

it("keeps Alibaba's complete-pair priority under the same post-confirmation draft sequence", async () => {
  await mount(geminiConfirmed);
  const draft = { ...geminiConfirmed, source: { text: "Synthetic new Alibaba source.", isFinal: false },
    translation: { text: "Synthetic partial.", isFinal: false } };
  await publish(draft);
  await act(() => vi.advanceTimersByTime(250));
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation]);
  const pair = { source: draft.source.text, translation: "Synthetic complete Alibaba translation." };
  await publish({ ...draft, previewPair: pair, displayPair: pair, displayPairFinal: false });
  expect(visibleLanes()).toEqual([confirmed.source, confirmed.translation, pair.source, pair.translation]);
  expect(useStore.getState().session.subtitles.history).toEqual([confirmed]);
});

it("updates Gemini system and microphone drafts independently after their confirmed pairs", async () => {
  const tracks = dualSnapshot().tracks!.map((track, index) => {
    const pair = { source: `Synthetic prior ${track.audioSource} source.`, translation: `Synthetic prior ${track.audioSource} translation.`,
      createdAt: 20 + index, audioSource: track.audioSource };
    return { ...track, source: { text: pair.source, isFinal: true }, translation: { text: pair.translation, isFinal: true },
      displayPair: pair, displayPairFinal: true, previewPair: null, history: [pair] };
  });
  const state = { ...empty, history: tracks.flatMap(track => track.history), tracks };
  await mount(state, "bilingual", { ...geminiSettings, audioInput: "both" });
  const drafts = tracks.map(track => ({ ...track,
    source: { text: `Synthetic current ${track.audioSource} source.`, isFinal: false },
    translation: { text: `Synthetic current ${track.audioSource} translation.`, isFinal: false } }));
  await publish({ ...state, tracks: drafts });
  await act(() => vi.advanceTimersByTime(250));
  for (const track of drafts) expect(visibleLanes()).toContain(track.translation.text);
  await publish({ ...state, tracks: drafts.map(track => track.audioSource === "system"
    ? { ...track, translation: { text: "Synthetic revised system translation.", isFinal: false } } : track) });
  await act(() => vi.advanceTimersByTime(100));
  expect(visibleLanes()).toContain("Synthetic revised system translation.");
  expect(visibleLanes()).toContain("Synthetic current microphone translation.");
  expect(useStore.getState().session.subtitles.history).toEqual(state.history);
});

it("breaks Gemini live display lines without changing raw drafts or committed history", async () => {
  const raw = "这是足够长的合成字幕用于验证实时显示换行行为。下一段仍然属于同一个实时草稿。";
  const draft = { ...geminiConfirmed, source: { text: "Synthetic current source", isFinal: false },
    translation: { text: raw, isFinal: false } };
  await mount(draft, "translation", geminiSettings);
  await act(() => vi.advanceTimersByTime(250));
  expect(visibleLanes()).toEqual([confirmed.translation,
    "这是足够长的合成字幕用于验证实时显示换行行为。\n下一段仍然属于同一个实时草稿。"]);
  expect(useStore.getState().session.subtitles.translation.text).toBe(raw);
  expect(useStore.getState().session.subtitles.history).toEqual([confirmed]);
  const liveLane = Array.from(host.querySelectorAll<HTMLElement>('[data-utterance-id] [aria-label]'))
    .find(lane => lane.getAttribute("aria-label")?.includes("\n"));
  expect((liveLane?.firstElementChild as HTMLElement | null)?.style.whiteSpace).toBe("pre-line");
  const historyLane = host.querySelector<HTMLElement>('[data-utterance-id="history-10"] [aria-label] > span');
  expect(historyLane?.style.whiteSpace).not.toBe("pre-line");
});

it.for([true, false])("keeps 445 Gemini drafts visible across 18 confirmations with history retained=%s", { timeout: 15_000 }, async (retainHistory, { signal }) => {
  await mount(empty, "translation", geminiSettings);
  signal.throwIfAborted();
  let drafts = 0;
  let liveUpdates = 0;
  const finals: SubtitleSnapshot["history"] = [];
  for (let block = 0; block < 18; block++) {
    const count = block === 17 ? 20 : 25;
    const source = `Synthetic source block ${block}`;
    const history = retainHistory ? [...finals] : [];
    let previousLive = "";
    let lastSeenAt = Date.now();
    let translation = "";
    for (let index = 0; index < count; index++) {
      translation = `合成字幕${block}：${"字".repeat(index + 1)}`;
      const priorPair = finals.at(-1);
      // Commit each draft before advancing its fake clock so the display
      // effect has installed its timer. Both steps flush synchronously.
      publish({ ...empty, history,
        ...(priorPair ? { displayPair: priorPair, displayPairFinal: true } : {}),
        source: { text: source, isFinal: false }, translation: { text: translation, isFinal: false } });
      drafts++;
      act(() => { vi.advanceTimersByTime(50); });
      const live = visibleLanes().find(text => text.startsWith(`合成字幕${block}：`)) ?? "";
      if (live && live !== previousLive) {
        liveUpdates++;
        previousLive = live;
        lastSeenAt = Date.now();
      }
      expect(Date.now() - lastSeenAt).toBeLessThanOrEqual(250);
      expect(useStore.getState().session.subtitles.history).toEqual(history);
    }
    act(() => { vi.advanceTimersByTime(100); });
    expect(visibleLanes()).toContain(translation);
    // No confirmation has been published yet: all counted changes are drafts.
    const pair = { source, translation, createdAt: 1_000 + block };
    finals.push(pair);
    await publish({ ...empty, history: retainHistory ? [...finals] : [],
      displayPair: pair, displayPairFinal: true,
      source: { text: source, isFinal: true }, translation: { text: translation, isFinal: true } });
    // A timed-out replay can resume after teardown. Leave the next test's
    // store, DOM and clock alone when yielding between confirmations.
    signal.throwIfAborted();
    expect(visibleLanes()).toContain(translation);
    expect(useStore.getState().session.subtitles.history).toHaveLength(retainHistory ? block + 1 : 0);
  }
  expect(drafts).toBe(445);
  expect(finals).toHaveLength(18);
  expect(liveUpdates).toBeGreaterThanOrEqual(89);
  publish(empty);
  act(() => { vi.advanceTimersByTime(2_000); });
  expect(visibleLanes()).toEqual([]);
});


it.each(["alibabaCloud", "openAIRealtime"] as const)("preserves existing %s whitespace presentation", async provider => {
  const raw = "Synthetic provider sentence.\nAnother sentence.";
  await mount({ history: [],
    source: { text: "Synthetic source", isFinal: false },
    translation: { text: raw, isFinal: false } }, "translation", {
    profiles: [{ id: "other", name: "Synthetic other provider", provider, credentialState: "present" }],
    activeProfileId: "other", showIntermediateSubtitles: true,
  });
  await act(() => vi.advanceTimersByTime(1_500));
  expect(visibleLanes()).toEqual([raw]);
  const liveLane = host.querySelector<HTMLElement>('[data-utterance-id] [aria-label] > span');
  expect(liveLane?.style.whiteSpace).not.toBe("pre-line");
});

it.each(["openAIRealtime", "googleGeminiLive", "azureOpenAIRealtime"] as const)("uses complete ASR plus MT previews for %s without applying simultaneous draft behavior", async provider => {
  const subtitles: SubtitleSnapshot = { ...empty,
    source: { text: "New raw recognition prefix.", isFinal: false },
    translation: { text: "译", isFinal: false },
    previewPair: { source: "Complete recognized phrase.", translation: "完整翻译短句。", utteranceId: "independent-preview" },
  };
  await mount(subtitles, "bilingual", { profiles: [{ id: provider, name: provider, provider, speechTranslationMode: "asrMt", textTranslation: "deepL", credentialState: "present" }], activeProfileId: provider });
  expect(visibleLanes()).toEqual([subtitles.previewPair!.source, subtitles.previewPair!.translation]);
  await mode("original");
  expect(visibleLanes()).toEqual([subtitles.source.text]);
  await mode("translation");
  expect(visibleLanes()).toEqual([subtitles.previewPair!.translation]);
});
