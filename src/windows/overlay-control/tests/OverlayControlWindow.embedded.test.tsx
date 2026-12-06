// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Select } from "../../../components/inputs/Select";
import type { OverlayControlMode } from "../../../lib/ipc";
import { OverlayControlWindow } from "../OverlayControlWindow";
import { SettingsToastRegion } from "../../settings/feedback/SettingsToast";
import { useSettingsToast } from "../../settings/feedback/useSettingsToast";
import { useStore } from "../../../lib/store";

const native = vi.hoisted(() => ({
  listeners: new Set<(mode: OverlayControlMode) => void>(),
  hide: vi.fn(), toggle: vi.fn(), bounds: vi.fn(), choose: vi.fn(), failure: false,
}));
vi.mock("../../../lib/ipc", async original => ({
  ...await original<typeof import("../../../lib/ipc")>(),
  isTauri: true,
  overlayControlGetState: async () => "island",
  overlayControlSetIslandWidth: async () => {},
  overlayControlSetPopupBounds: native.bounds,
  overlayPopoverToggle: native.toggle,
  overlayPopoverHide: native.hide,
  listenOverlayControlMode: async (listener: (mode: OverlayControlMode) => void) => {
    native.listeners.add(listener);
    return () => native.listeners.delete(listener);
  },
}));
vi.mock("../panel/OverlayControlPanel", () => ({
  OverlayControlPanel: () => {
    const { beginToast } = useSettingsToast();
    return <section className="overlay-control-panel">
      <SettingsToastRegion />
      <button data-testid="notify" onClick={() => beginToast()("Language adjusted", native.failure)}>Notify</button>
      <Select label="Language" value="en" options={[{ value: "en", label: "English" }, { value: "zh", label: "Chinese" }]} onChange={native.choose} />
    </section>;
  },
}));
let host: HTMLDivElement, root: Root;
let frames: Map<number, FrameRequestCallback>, frameId: number;
let wasLocked: boolean;
const mode = (value: OverlayControlMode) => native.listeners.forEach(listener => listener(value));
beforeEach(() => {
  wasLocked = useStore.getState().settings.isOverlayLocked;
  useStore.setState(state => ({ settings: { ...state.settings, isOverlayLocked: false } }));
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  frames = new Map(); frameId = 0;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { frames.set(++frameId, callback); return frameId; });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(id => { frames.delete(id); });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("settings-toast")
      ? { x: 260, y: 400, width: 360, height: 62, top: 400, left: 260, right: 620, bottom: 462 } as DOMRect
      : { x: 18, y: 16, width: 180, height: 30, top: 16, left: 18, right: 198, bottom: 46 } as DOMRect;
  });
  native.hide.mockReset().mockImplementation(async () => mode("island"));
  native.toggle.mockReset().mockImplementation(async () => mode("panel"));
  native.bounds.mockReset().mockResolvedValue(undefined); native.choose.mockReset();
  native.failure = false;
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  useStore.setState(state => ({ settings: { ...state.settings, isOverlayLocked: wasLocked } }));
  host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals();
});

it.each([false, true])("shows current streamed translation phase in the capsule (embedded=%s)", async embedded => {
  const previous = useStore.getState();
  const source = { text: "Hello world", isFinal: false };
  try {
    useStore.setState({
      settings: { ...previous.settings, sourceLanguage: "auto", targetLanguage: "zh" },
      session: { ...previous.session, status: { kind: "listening" }, isActive: true, isPaused: false,
        detectedLanguage: "en", isTranslationPending: false, isTranslationPreviewPending: false,
        subtitles: { source, translation: { text: "你好", isFinal: false }, history: [],
          realtimePreview: { source, translation: { text: "你好", isFinal: false } },
        },
      },
    });
    await act(async () => root.render(<OverlayControlWindow embedded={embedded} />));
    expect(host.querySelector(".sound-light")?.getAttribute("data-phase")).toBe("translating");
    expect(host.querySelector(".overlay-control-island__phase")).toBeNull();
    await act(async () => useStore.setState(state => ({ session: { ...state.session,
      subtitles: { ...state.session.subtitles, realtimePreview: null,
        source: { ...source, isFinal: true }, translation: { text: "你好", isFinal: true },
      },
    } })));
    expect(host.querySelector(".sound-light")?.getAttribute("data-phase")).toBe("listening");
    expect(host.querySelector(".overlay-control-island__phase")).toBeNull();
  } finally {
    await act(async () => useStore.setState({ settings: previous.settings, session: previous.session }));
  }
});

it("embeds island/panel in one surface and keeps portaled picker selections inside the panel interaction", async () => {
  await act(async () => root.render(<OverlayControlWindow embedded />));
  const surface = host.querySelector(".overlay-control-embedded")!;
  expect(surface.getAttribute("data-mode")).toBe("island");
  await act(async () => host.querySelector<HTMLButtonElement>(".overlay-control-island")!.click());
  expect(surface.getAttribute("data-mode")).toBe("panel");
  await act(async () => host.querySelector<HTMLButtonElement>('[role="combobox"]')!.click());
  const menu = document.querySelector(".mimi-select__menu")!;
  expect(surface.contains(menu)).toBe(false);
  await act(async () => {
    const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(0));
  });
  expect(native.bounds).toHaveBeenLastCalledWith({ x: 18, y: 16, width: 180, height: 30 }, null);
  const option = menu.querySelectorAll<HTMLElement>('[role="option"]')[1];
  await act(async () => {
    option.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    option.click();
  });
  expect(native.choose).toHaveBeenCalledWith("zh");
  expect(native.hide).not.toHaveBeenCalled();
  await act(async () => {
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  });
  expect(native.hide).toHaveBeenCalledOnce();
  expect(surface.getAttribute("data-mode")).toBe("island");
  expect(document.querySelector(".mimi-select__menu")).toBeNull();
  await act(async () => mode("hidden"));
  expect(surface.getAttribute("data-mode")).toBe("hidden");
  expect(host.querySelector(".overlay-control-panel")).toBeNull();
  expect(native.bounds).toHaveBeenLastCalledWith(null);
});

it("consumes the complete outside gesture before allowing a separate underlying action", async () => {
  const outside = document.createElement("button");
  const pointerDown = vi.fn(), action = vi.fn();
  outside.addEventListener("pointerdown", pointerDown);
  outside.addEventListener("click", action);
  document.body.append(outside);
  try {
    await act(async () => root.render(<OverlayControlWindow embedded />));
    await act(async () => mode("panel"));
    const firstPress = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });
    await act(async () => {
      outside.dispatchEvent(firstPress);
      outside.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    });
    expect(firstPress.defaultPrevented).toBe(true);
    expect(pointerDown).not.toHaveBeenCalled();
    expect(action).not.toHaveBeenCalled();
    expect(native.hide).toHaveBeenCalledOnce();
    expect(host.querySelector(".overlay-control-embedded")?.getAttribute("data-mode")).toBe("island");

    await act(async () => {
      outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
      outside.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    });
    expect(action).toHaveBeenCalledOnce();
    expect(native.hide).toHaveBeenCalledOnce();
  } finally {
    outside.remove();
  }
});

it("leaves keyboard actions alone and retires an outside press that produced no click", async () => {
  const outside = document.createElement("button");
  const action = vi.fn();
  outside.addEventListener("click", action);
  document.body.append(outside);
  try {
    await act(async () => root.render(<OverlayControlWindow embedded />));
    await act(async () => mode("panel"));
    await act(async () => outside.click());
    expect(action).toHaveBeenCalledOnce();
    expect(native.hide).not.toHaveBeenCalled();

    action.mockClear();
    await act(async () => outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })));
    expect(native.hide).toHaveBeenCalledOnce();
    expect(action).not.toHaveBeenCalled();
    await act(async () => {
      outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
      outside.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    });
    expect(action).toHaveBeenCalledOnce();
    expect(native.hide).toHaveBeenCalledOnce();
  } finally {
    outside.remove();
  }
});

it("does not install embedded dismissal or input-region reporting for a separate control window", async () => {
  await act(async () => root.render(<OverlayControlWindow />));
  await act(async () => mode("panel"));
  await act(async () => document.body.dispatchEvent(new Event("pointerdown", { bubbles: true })));
  expect(native.hide).not.toHaveBeenCalled();
  expect(native.bounds).not.toHaveBeenCalled();
  expect(host.querySelector(".overlay-control-embedded")).toBeNull();
});

it("reads the current subtitle ref and schedules mutations for missing, changed or overlapping roots", async () => {
  const ActualMutationObserver = MutationObserver;
  let popup!: { callback: MutationCallback; observer: MutationObserver };
  vi.stubGlobal("MutationObserver", class extends ActualMutationObserver {
    callback: MutationCallback;
    constructor(callback: MutationCallback) { super(callback); this.callback = callback; }
    observe(target: Node, options?: MutationObserverInit) {
      if (target === document.body && options?.characterData) popup = { callback: this.callback, observer: this };
      super.observe(target, options);
    }
  });
  const subtitle = document.createElement("div"); subtitle.textContent = "Synthetic subtitle";
  const replacement = document.createElement("div"); replacement.textContent = "Replacement subtitle";
  document.body.append(subtitle, replacement);
  const subtitleRootRef: { current: HTMLElement | null } = { current: subtitle };
  await act(async () => root.render(<OverlayControlWindow embedded subtitleRootRef={subtitleRootRef} />));
  await act(async () => mode("panel"));
  await act(async () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(0)); });
  const surface = host.querySelector<HTMLElement>(".overlay-control-embedded")!;
  const record = (target: Node, type = "characterData", attributeName: string | null = null) =>
    ({ target, type, attributeName, addedNodes: [], removedNodes: [] }) as unknown as MutationRecord;
  const assertIgnored = (records: MutationRecord[]) => {
    popup.callback(records, popup.observer);
    expect(frames.size).toBe(0);
  };
  // Deliver valid body-observer records through the component callback while refs change.
  assertIgnored([record(subtitle.firstChild!)]);
  const flush = async () => {
    await act(async () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(0)); });
  };
  const check = async (records: MutationRecord[]) => {
    popup.callback(records, popup.observer);
    expect(frames.size).toBeGreaterThan(0);
    await flush();
  };
  subtitleRootRef.current = null;
  await check([record(subtitle.firstChild!)]);
  subtitleRootRef.current = replacement;
  await check([record(subtitle.firstChild!)]);
  assertIgnored([record(replacement.firstChild!)]);
  subtitleRootRef.current = host;
  await check([record(surface, "attributes", "style")]);
  subtitleRootRef.current = surface.firstElementChild as HTMLElement;
  await check([record(subtitleRootRef.current, "attributes", "style")]);
  await act(async () => { subtitle.remove(); replacement.remove(); });
});

it.each([false, true])("keeps a notification dismissible alongside a picker (failure=%s)", async failure => {
  native.failure = failure;
  await act(async () => root.render(<OverlayControlWindow embedded />));
  await act(async () => mode("panel"));
  await act(async () => host.querySelector<HTMLButtonElement>('[data-testid="notify"]')!.click());
  const notice = host.querySelector<HTMLElement>(".settings-toast")!;
  expect(notice.getAttribute("role")).toBe(failure ? "alert" : "status");
  await act(async () => host.querySelector<HTMLButtonElement>('[role="combobox"]')!.click());
  await act(async () => {
    const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(0));
  });
  expect(native.bounds).toHaveBeenLastCalledWith(
    { x: 18, y: 16, width: 180, height: 30 },
    { x: 260, y: 400, width: 360, height: 62 },
  );
  const dismiss = notice.querySelector<HTMLButtonElement>("button")!;
  await act(async () => {
    dismiss.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    dismiss.click();
  });
  expect(host.querySelector(".settings-toast")).toBeNull();
  expect(native.hide).not.toHaveBeenCalled();
  expect(host.querySelector(".overlay-control-embedded")?.getAttribute("data-mode")).toBe("panel");
  await act(async () => {
    const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(0));
  });
  expect(native.bounds).toHaveBeenLastCalledWith(null, null);
  await act(async () => host.querySelector<HTMLButtonElement>('[data-testid="notify"]')!.click());
  await act(async () => mode("hidden"));
  expect(host.querySelector(".settings-toast")).toBeNull();
  expect(native.bounds).toHaveBeenLastCalledWith(null);
});
