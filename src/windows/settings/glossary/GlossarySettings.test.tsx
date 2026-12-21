// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setStoredUiLanguage, UI_LANGUAGES } from "../../../lib/i18n";
import { glossaryGet, glossarySave } from "../../../lib/ipc";
import { useStore } from "../../../lib/store";
import type { GlossaryCatalog } from "../../../lib/types";
import { GlossarySettings } from "./GlossarySettings";
import { glossaryCopy } from "./glossaryCopy";

vi.mock("../../../lib/ipc", async (original) => ({
  ...(await original<typeof import("../../../lib/ipc")>()),
  glossaryGet: vi.fn(),
  glossarySave: vi.fn(),
  listenGlossaryChanged: vi.fn().mockResolvedValue(() => {}),
}));

const initial = useStore.getState();
let host: HTMLDivElement;
let root: Root;
let storedCatalog: GlossaryCatalog;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { cb(0); return 1; });
  setStoredUiLanguage("zh");
  storedCatalog = {
    schemaVersion: 1,
    enabled: true,
    includeRecentContext: true,
    sets: [],
  };
  vi.mocked(glossaryGet).mockReset().mockImplementation(async () => storedCatalog);
  vi.mocked(glossarySave).mockReset().mockImplementation(async (next) => {
    storedCatalog = next;
    return next;
  });
  useStore.setState({
    ...initial,
    settings: {
      ...initial.settings,
      activeProfileId: "deepseek",
      targetLanguage: "zh",
      profiles: [
        {
          id: "deepseek",
          name: "DeepSeek",
          provider: "customOpenAIHttpASR",
          textTranslation: "openAICompatible",
          credentialState: "present",
        },
      ],
    },
    session: { ...initial.session, isActive: false, isPaused: false },
  }, true);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  useStore.setState(initial, true);
  setStoredUiLanguage("system");
  vi.unstubAllGlobals();
});

function setInputValue(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = input instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  descriptor?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("GlossarySettings", () => {
  it("creates a glossary, adds/updates terms via keyboard flow, saves context, and bulk-imports JSON", async () => {
    const copy = glossaryCopy();
    await act(async () => {
      root.render(<GlossarySettings visible onOpenModels={vi.fn()} />);
    });

    // Support banner reflects OpenAI-compatible live support
    expect(host.querySelector(".glossary-support-banner")?.textContent).toContain("DeepSeek");
    expect(host.querySelector(".glossary-empty")).not.toBeNull();

    // Create first glossary
    const createButton = [...host.querySelectorAll("button")].find(
      (btn) => btn.textContent?.includes(copy.emptyCreateAction),
    )!;
    await act(async () => createButton.click());
    expect(storedCatalog.sets).toHaveLength(1);

    // Quick-add a term via Enter keyboard flow
    const sourceInput = host.querySelector<HTMLInputElement>(`input[placeholder="${copy.sourcePlaceholder}"]`)!;
    const targetInput = host.querySelector<HTMLInputElement>(`input[placeholder="${copy.targetPlaceholder}"]`)!;
    await act(async () => {
      setInputValue(sourceInput, "さくらみこ");
      setInputValue(targetInput, "樱巫女");
    });
    await act(async () => {
      targetInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(storedCatalog.sets[0].entries).toHaveLength(1);
    expect(storedCatalog.sets[0].entries[0].source).toBe("さくらみこ");
    expect(storedCatalog.sets[0].entries[0].target).toBe("樱巫女");

    // Duplicate source shows hint, highlights the matching row, and updates target instead of duplicating
    await act(async () => {
      setInputValue(sourceInput, "さくらみこ");
      setInputValue(targetInput, "樱巫女(Miko)");
    });
    expect(host.querySelector(".glossary-inline-hint")?.textContent).toContain("樱巫女");
    expect(host.querySelector('.glossary-term-row[data-duplicate-target="true"]')).not.toBeNull();
    await act(async () => {
      targetInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(storedCatalog.sets[0].entries).toHaveLength(1);
    expect(storedCatalog.sets[0].entries[0].target).toBe("樱巫女(Miko)");

    // Open bulk import dialog, verify auto-collapsed source bar + structured preview diff, and import a JSON dictionary
    const importButton = [...host.querySelectorAll("button")].find(
      (btn) => btn.textContent?.includes(copy.importAction),
    )!;
    await act(async () => importButton.click());
    const importTextarea = document.querySelector<HTMLTextAreaElement>(".glossary-import-dialog__textarea")!;
    await act(async () => {
      setInputValue(importTextarea, '{"さくらみこ": "樱巫女", "配信": "直播", "リスナー": "观众", "てぇてぇ": "贴贴"}');
    });
    expect(document.querySelector(".glossary-import-source-bar__format")?.textContent).toBe(copy.importFormatJson);
    expect(document.querySelector(".glossary-import-dialog__textarea")).toBeNull();
    expect(document.querySelectorAll('.glossary-import-preview__row[data-status="add"]')).toHaveLength(3);
    expect(document.querySelectorAll('.glossary-import-preview__row[data-status="update"]')).toHaveLength(1);
    const confirmImport = document.querySelector<HTMLButtonElement>(".settings-confirmation__confirm")!;
    expect(confirmImport.disabled).toBe(false);
    await act(async () => confirmImport.click());
    expect(storedCatalog.sets[0].entries).toHaveLength(4);

    // Search highlights matched text with <mark>
    const searchInput = host.querySelector<HTMLInputElement>(".glossary-search input")!;
    await act(async () => {
      setInputValue(searchInput, "樱巫");
    });
    expect(host.querySelector("mark.glossary-mark")?.textContent).toBe("樱巫");

    // Live match tester highlights active glossary terms inline and shows hit chips
    const matchInput = host.querySelector<HTMLInputElement>("#glossary-match-input")!;
    await act(async () => {
      setInputValue(matchInput, "さくらみこ今日の配信てぇてぇ");
    });
    const hitMarks = [...host.querySelectorAll("mark.glossary-hit-mark")].map((el) => el.textContent);
    expect(hitMarks).toEqual(["さくらみこ", "配信", "てぇてぇ"]);
    expect(host.querySelectorAll(".glossary-hit-chip")).toHaveLength(3);
  });

  it("shows unsupported notice and model settings link for providers without glossary support", async () => {
    const onOpenModels = vi.fn();
    useStore.setState({
      settings: {
        ...useStore.getState().settings,
        activeProfileId: "apple",
        profiles: [
          {
            id: "apple",
            name: "Apple",
            provider: "appleSpeech",
            textTranslation: "apple",
            credentialState: "present",
          },
        ],
      },
    });
    await act(async () => {
      root.render(<GlossarySettings visible onOpenModels={onOpenModels} />);
    });
    const banner = host.querySelector(".glossary-support-banner")!;
    expect(banner.getAttribute("data-level")).toBe("unsupported");
    const link = host.querySelector<HTMLButtonElement>(".glossary-support-banner__link")!;
    await act(async () => link.click());
    expect(onOpenModels).toHaveBeenCalledOnce();
  });
});

describe("glossary workspace boundaries", () => {
  it("does not overwrite the next tab's context when a blur save finishes late", async () => {
    storedCatalog.sets = ["first", "second"].map((id) => ({
      id, name: id, enabled: true, context: id, entries: [],
    }));
    let finish!: () => void;
    vi.mocked(glossarySave).mockImplementationOnce((next) =>
      new Promise((resolve) => { finish = () => resolve(next); }));
    await act(async () => root.render(<GlossarySettings visible onOpenModels={vi.fn()} />));
    const context = host.querySelector<HTMLTextAreaElement>("#glossary-context-input")!;
    await act(async () => {
      context.focus();
      setInputValue(context, "new first");
    });
    await act(async () => context.blur());
    const tabs = host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    await act(async () => {
      tabs[0].dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    });
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(context.value).toBe("second");
    await act(async () => finish());
    expect(context.value).toBe("second");
    expect(glossarySave).toHaveBeenCalledTimes(1);
    await act(async () => tabs[0].click());
    expect(context.value).toBe("new first");
  });

  it("prevents duplicate rapid submissions and disables unsupported recent context", async () => {
    storedCatalog.sets = [{ id: "s", name: "demo", enabled: true, context: "", entries: [] }];
    useStore.setState({ settings: { ...useStore.getState().settings, targetLanguage: "original" } });
    await act(async () => root.render(<GlossarySettings visible onOpenModels={vi.fn()} />));
    const toggle = host.querySelectorAll<HTMLButtonElement>('[role="switch"]')[1];
    expect(toggle.disabled).toBe(true);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    const [source, target] = host.querySelectorAll<HTMLInputElement>(".glossary-quick-add input");
    await act(async () => {
      setInputValue(source, "😀".repeat(120));
      setInputValue(target, "A");
    });
    await act(async () => {
      for (let i = 0; i < 2; i++) {
        target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      }
    });
    expect(glossarySave).toHaveBeenCalledTimes(1);
    expect(storedCatalog.sets[0].entries[0].source).toBe("😀".repeat(120));
  });

  it("keeps the import preview on save failure and blocks overlong context", async () => {
    await act(async () => root.render(<GlossarySettings visible onOpenModels={vi.fn()} />));
    await act(async () => host.querySelector<HTMLButtonElement>(".glossary-empty__actions button:last-child")!.click());
    const editor = document.querySelector<HTMLTextAreaElement>(".glossary-import-dialog__textarea")!;
    await act(async () => setInputValue(editor, JSON.stringify({
      context: "字".repeat(1001), entries: [{ source: "s", target: "t" }],
    })));
    const confirm = document.querySelector<HTMLButtonElement>(".settings-confirmation__confirm")!;
    expect(confirm.disabled).toBe(true);
    await act(async () => document.querySelector<HTMLInputElement>(".glossary-import-dialog__checkbox input")!.click());
    expect(confirm.disabled).toBe(false);
    vi.mocked(glossarySave).mockRejectedValueOnce(new Error("unavailable"));
    await act(async () => confirm.click());
    expect(document.querySelector(".glossary-import-preview")).not.toBeNull();
    await act(async () => confirm.click());
    expect(storedCatalog.sets[0].context).toBe("");
    expect(document.querySelector(".glossary-import-preview")).toBeNull();
  });
});

it("provides localized guidance, validation and actions for all 18 UI languages", () => {
  expect(UI_LANGUAGES).toHaveLength(18);
  setStoredUiLanguage("en");
  const en = glossaryCopy();
  for (const language of UI_LANGUAGES) {
    setStoredUiLanguage(language);
    const copy = glossaryCopy();
    expect(copy.supportFullLive("demo")).toContain("demo");
    expect(copy.termTooLong(120)).toContain("120");
    if (language === "en") continue;
    for (const key of ["emptyTitle", "recentContextHelp", "saveFailedToast", "importTooLarge", "testMatchLabel"] as const) {
      expect(copy[key], language + " " + key).not.toBe(en[key]);
    }
  }
});

it("retains failed drafts per set and warns about combined context truncation", async () => {
  storedCatalog.sets = ["a", "b"].map((id) => ({
    id, name: id, enabled: true, context: "😀".repeat(750), entries: [],
  }));
  await act(async () => root.render(<GlossarySettings visible onOpenModels={vi.fn()} />));
  expect(host.querySelector(".glossary-context-box [role=status]")?.textContent).toContain("1502 / 1500");
  const context = host.querySelector<HTMLTextAreaElement>("#glossary-context-input")!;
  await act(async () => {
    context.focus();
    setInputValue(context, "retry this");
  });
  vi.mocked(glossarySave).mockRejectedValueOnce(new Error("unavailable"));
  await act(async () => context.blur());
  const tabs = host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  await act(async () => tabs[1].click());
  expect(context.value).toBe("😀".repeat(750));
  await act(async () => tabs[0].click());
  expect(context.value).toBe("retry this");
  await act(async () => host.querySelector<HTMLButtonElement>(".glossary-context-box__meta button")!.click());
  expect(storedCatalog.sets[0].context).toBe("retry this");
  expect(host.querySelector(".glossary-context-box [role=status]")).toBeNull();
});

it("preserves an immediate control click while a context blur save is in flight", async () => {
  storedCatalog.sets = [{
    id: "live",
    name: "Stream",
    enabled: true,
    context: "",
    entries: [{ id: "e1", source: "配信", target: "直播", enabled: true }],
  }];
  let finishBlurSave!: () => void;
  vi.mocked(glossarySave).mockImplementationOnce((next) =>
    new Promise((resolve) => {
      finishBlurSave = () => {
        storedCatalog = structuredClone(next);
        resolve(structuredClone(next));
      };
    }));
  await act(async () => root.render(<GlossarySettings visible onOpenModels={vi.fn()} />));

  const context = host.querySelector<HTMLTextAreaElement>("#glossary-context-input")!;
  await act(async () => {
    context.focus();
    setInputValue(context, "VTuber livestream");
  });
  await act(async () => context.blur());

  const entryToggle = host.querySelector<HTMLInputElement>(".glossary-term-row input[type=checkbox]")!;
  expect(entryToggle.disabled).toBe(false);
  await act(async () => entryToggle.click());

  await act(async () => {
    finishBlurSave();
    await Promise.resolve();
  });

  expect(glossarySave).toHaveBeenCalledTimes(2);
  expect(storedCatalog.sets[0].context).toBe("VTuber livestream");
  expect(storedCatalog.sets[0].entries[0].enabled).toBe(false);
});
