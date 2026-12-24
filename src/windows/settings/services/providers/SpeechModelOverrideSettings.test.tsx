// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18N, setStoredUiLanguage } from "../../../../lib/i18n";
import { listProviderModels } from "../../../../lib/ipc";
import { activeSpeechModelConfig } from "../../../../lib/providers/providerCapabilities";
import type { ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
import { QwenMTModelSettings } from "./QwenMTModelSettings";
import { SpeechModelOverrideSettings } from "./SpeechModelOverrideSettings";

vi.mock("../../../../lib/ipc", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../lib/ipc")>()),
  listProviderModels: vi.fn(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function geminiProfile(overrides: Partial<ServiceProfile> = {}): ServiceProfile {
  return {
    id: "gemini-1",
    name: "Google Gemini",
    provider: "googleGeminiLive",
    speechTranslationMode: "simultaneous",
    credentialState: "present",
    ...overrides,
  };
}

function snapshotWith(profile: ServiceProfile): SettingsSnapshot {
  return {
    profiles: [profile],
    activeProfileId: profile.id,
    sourceLanguage: "auto",
    targetLanguage: "zh",
    translationMode: "turbo",
    fontSize: 22,
    subtitleBackgroundOpacity: 75,
    subtitleColor: "white",
    subtitleAlignment: "center",
    subtitleDisplayMode: "bilingual",
    showSubtitleDividers: true,
    pulseAnimation: null,
    pulseStyle: "syllable",
    subtitleAnimation: null,
    subtitleBlendsWithBackground: false,
    isOverlayLocked: false,
    uiLanguage: "en",
    retainSessionHistory: false,
    recordSessionAudio: false,
    audioInput: "system",
    windowsAudioSource: "default",
    systemAudioTarget: { kind: "system" },
    showInDock: false,
    networkProxy: { mode: "system", url: null },
  };
}

describe("SpeechModelOverrideSettings", () => {
  let host: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(() => {
    if (root) act(() => root!.unmount());
    host?.remove();
    host = null;
    root = null;
    setStoredUiLanguage("system");
  });

  function mount(profile: ServiceProfile, onSave = vi.fn(async (options) => snapshotWith({ ...profile, ...options }))) {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(<SpeechModelOverrideSettings profile={profile} disabled={false} onSave={onSave} />);
    });
    return { host, onSave };
  }

  function setInputValue(input: HTMLInputElement, value: string) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    act(() => {
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  it("shows Gemini 4 Live Translate as default placeholder and preserves the other slot on save", async () => {
    setStoredUiLanguage("en");
    const profile = geminiProfile({
      speechModelOverrides: { recognition: "gemini-4-transcribe-live" },
    });
    const { host, onSave } = mount(profile);

    const input = host.querySelector<HTMLInputElement>("input")!;
    expect(input.placeholder).toBe("Default: gemini-4-live-translate");
    expect(input.value).toBe("");

    setInputValue(input, "  gemini-3.5-live-translate-preview  ");
    const saveButton = host.querySelector<HTMLButtonElement>("button.settings-button--primary")!;
    expect(saveButton.disabled).toBe(false);

    await act(async () => {
      saveButton.click();
    });

    expect(onSave).toHaveBeenCalledWith({
      speechModelOverrides: {
        recognition: "gemini-4-transcribe-live",
        translation: "gemini-3.5-live-translate-preview",
      },
    });
  });

  it("rejects invalid model prefixes before saving and resets an active override back to default", async () => {
    setStoredUiLanguage("en");
    const profile = geminiProfile({
      speechModelOverrides: { translation: "gemini-3.5-live-translate-preview" },
    });
    const { host, onSave } = mount(profile);

    const input = host.querySelector<HTMLInputElement>("input")!;
    expect(input.value).toBe("gemini-3.5-live-translate-preview");

    setInputValue(input, "models/gemini-4-live-translate");
    const saveButton = host.querySelector<HTMLButtonElement>("button.settings-button--primary")!;
    expect(saveButton.disabled).toBe(true);
    expect(host.textContent).toContain("without prefixes like models/");

    // Cancel restores saved value and reveals Use default action.
    const quietButtons = () => Array.from(host.querySelectorAll<HTMLButtonElement>("button.settings-button--quiet"));
    const cancelButton = quietButtons().find((button) => button.textContent?.includes("Cancel"))!;
    act(() => cancelButton.click());
    expect(input.value).toBe("gemini-3.5-live-translate-preview");

    const resetButton = quietButtons().find((button) => button.textContent?.includes("Use default"))!;
    await act(async () => {
      resetButton.click();
    });
    expect(onSave).toHaveBeenCalledWith({ speechModelOverrides: {} });
  });

  it("fetches the built-in provider model list for the active slot", async () => {
    setStoredUiLanguage("en");
    vi.mocked(listProviderModels).mockReset().mockResolvedValue(["gemini-4-live-translate", "gemini-3.5-live-translate-preview"]);
    const { host } = mount(geminiProfile());
    const fetch = host.querySelector<HTMLButtonElement>(
      `button[aria-label="${I18N.settings.speechFetchModels}"]`,
    )!;
    expect(fetch).toBeTruthy();
    await act(async () => {
      fetch.click();
      await Promise.resolve();
    });
    expect(listProviderModels).toHaveBeenCalledWith("gemini-1", "translation");
    // The fetched list replaces the manual input instead of stacking a second box.
    expect(host.querySelectorAll<HTMLInputElement>(".speech-model-override-field input")).toHaveLength(0);
    const trigger = host.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
    expect(trigger).toBeTruthy();
    act(() => trigger.click());
    expect(document.body.textContent).toContain("gemini-3.5-live-translate-preview");
    expect(Array.from(document.querySelectorAll('[role="option"]'))
      .filter(option => option.textContent?.includes("gemini-4-live-translate"))).toHaveLength(1);
  });

  it("keeps one model control across manual entry, cancel, save and reset", async () => {
    setStoredUiLanguage("en");
    const model = "gemini-3.5-live-translate-preview";
    vi.mocked(listProviderModels).mockReset().mockResolvedValue([model]);
    const { host, onSave } = mount(geminiProfile());
    const open = () => act(() => host.querySelector<HTMLButtonElement>('button[role="combobox"]')!.click());
    const choose = (label: string) => act(() => {
      Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'))
        .find(option => option.textContent === label)!.click();
    });
    await act(async () => host.querySelector<HTMLButtonElement>(`[aria-label="${I18N.settings.speechFetchModels}"]`)!.click());
    open();
    choose(I18N.settings.speechCustomModel);
    expect(host.querySelector('[role="combobox"]')).toBeNull();
    const input = host.querySelector<HTMLInputElement>("input")!;
    setInputValue(input, "my-custom-model");
    act(() => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(host.querySelector("input")).toBeNull();
    open();
    choose(model);
    await act(async () => host.querySelector<HTMLButtonElement>(".settings-button--primary")!.click());
    expect(onSave).toHaveBeenCalledWith({ speechModelOverrides: { translation: model } });
    const saved = geminiProfile({ speechModelOverrides: { translation: model } });
    act(() => root!.render(<SpeechModelOverrideSettings profile={saved} disabled={false} onSave={onSave} />));
    expect(host.querySelector('[role="combobox"]')?.textContent).toContain(model);
    await act(async () => host.querySelector<HTMLButtonElement>(".credential-form__actions button")!.click());
    act(() => root!.render(<SpeechModelOverrideSettings profile={geminiProfile()} disabled={false} onSave={onSave} />));
    expect(host.querySelector('[role="combobox"]')?.textContent).toContain("Default:");
    expect(listProviderModels).toHaveBeenCalledTimes(1);
  });

  it("ignores late responses when the saved endpoint or credentials change", async () => {
    setStoredUiLanguage("en");
    const profile = geminiProfile();
    const { host, onSave } = mount(profile);
    const render = (profile: ServiceProfile, credentialBusy = false) => act(() =>
      root!.render(<SpeechModelOverrideSettings profile={profile} disabled={false} credentialBusy={credentialBusy} onSave={onSave} />));
    const endpoint = { ...profile, speechEndpointOverride: "https://example.test" };
    for (const change of [() => render(endpoint), () => render(endpoint, true)]) {
      let finish!: (models: string[]) => void;
      vi.mocked(listProviderModels).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
      act(() => host.querySelector<HTMLButtonElement>(`[aria-label="${I18N.settings.speechFetchModels}"]`)!.click());
      change();
      await act(async () => finish(["obsolete-model"]));
      expect(host.querySelector('[role="combobox"]')).toBeNull();
    }
  });

  it("keeps typing during a fetch and lets the user retry an empty or failed request", async () => {
    setStoredUiLanguage("en");
    let finish!: (models: string[]) => void;
    vi.mocked(listProviderModels).mockReset().mockResolvedValueOnce([]).mockRejectedValueOnce("custom_speech_rate_limited")
      .mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const { host } = mount(geminiProfile());
    const fetch = () => host.querySelector<HTMLButtonElement>(`[aria-label="${I18N.settings.speechFetchModels}"]`)!.click();
    await act(async () => fetch());
    expect(host.textContent).toContain(I18N.settings.speechModelsEmpty);
    await act(async () => fetch());
    expect(host.querySelector('[role="alert"]')).toBeTruthy();
    act(fetch);
    const input = host.querySelector<HTMLInputElement>("input")!;
    setInputValue(input, "still-typing");
    await act(async () => finish(["gemini-4-live-translate"]));
    expect(host.querySelector<HTMLInputElement>("input")?.value).toBe("still-typing");
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it("resolves mode-specific slots across supported providers and hides unsupported ones", () => {
    expect(activeSpeechModelConfig(geminiProfile())?.defaultModel).toBe("gemini-4-live-translate");
    expect(activeSpeechModelConfig(geminiProfile({ speechTranslationMode: "asrMt" }))?.defaultModel).toBe(
      "gemini-3.5-transcribe-live",
    );
    expect(
      activeSpeechModelConfig({
        id: "tencent-1",
        name: "Tencent",
        provider: "tencentCloud",
        credentialState: "present",
      }),
    ).toEqual({
      slot: "translation",
      defaultModel: "hunyuan-translation-lite",
      overrideModel: "",
    });
    expect(
      activeSpeechModelConfig({
        id: "volcano-1",
        name: "Volcano",
        provider: "volcanoEngine",
        credentialState: "present",
      }),
    ).toBeNull();
  });

  it("shows and saves simultaneous source-transcription overrides for OpenAI without clearing translation", async () => {
    setStoredUiLanguage("en");
    const profile: ServiceProfile = {
      id: "openai-1",
      name: "OpenAI",
      provider: "openAIRealtime",
      speechTranslationMode: "simultaneous",
      speechModelOverrides: { translation: "gpt-realtime-translate-2" },
      credentialState: "present",
    };
    const { host, onSave } = mount(profile);
    const inputs = host.querySelectorAll<HTMLInputElement>("input");
    expect(inputs).toHaveLength(2);
    expect(inputs[0].placeholder).toBe("Default: gpt-realtime-translate");
    expect(inputs[1].placeholder).toBe("Default: gpt-realtime-whisper");

    setInputValue(inputs[1], "gpt-realtime-whisper-2");
    const saveButton = inputs[1]
      .closest(".speech-model-override-field")!
      .querySelector<HTMLButtonElement>("button.settings-button--primary")!;
    await act(async () => {
      saveButton.click();
    });
    expect(onSave).toHaveBeenCalledWith({
      speechModelOverrides: {
        translation: "gpt-realtime-translate-2",
        sourceTranscription: "gpt-realtime-whisper-2",
      },
    });
  });

  it("renders and saves a custom Qwen-MT model override beside the Alibaba tier selector", async () => {
    setStoredUiLanguage("en");
    const profile: ServiceProfile = {
      id: "alibaba-default",
      name: "Alibaba Cloud",
      provider: "alibabaCloud",
      qwenMtModel: "flash",
      credentialState: "present",
    };
    const onSaveOverride = vi.fn(async (qwenMtModelOverride: string) =>
      snapshotWith({ ...profile, qwenMtModelOverride: qwenMtModelOverride || undefined }),
    );
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <QwenMTModelSettings
          profile={profile}
          disabled={false}
          onSave={vi.fn(async () => undefined)}
          onSaveOverride={onSaveOverride}
        />,
      );
    });
    const input = host.querySelector<HTMLInputElement>("input")!;
    expect(input.placeholder).toBe("Default: qwen-mt-flash");
    const field = input.closest(".service-stage .settings-field");
    expect(field).not.toBeNull();
    const catalog = field?.querySelector(":scope > .model-catalog-picker");
    expect(catalog?.contains(input)).toBe(true);
    expect(catalog?.querySelector(":scope > button.settings-button")).toBeTruthy();
    setInputValue(input, "qwen-mt-turbo");
    const saveButton = host.querySelector<HTMLButtonElement>("button.settings-button--primary")!;
    await act(async () => {
      saveButton.click();
    });
    expect(onSaveOverride).toHaveBeenCalledWith("qwen-mt-turbo");
    setInputValue(input, "qwen-mt-plus");
    await act(async () => saveButton.click());
    expect(onSaveOverride).toHaveBeenLastCalledWith("", "plus");
  });
});
