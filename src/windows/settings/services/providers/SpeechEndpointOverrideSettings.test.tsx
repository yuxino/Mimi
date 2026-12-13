// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setStoredUiLanguage } from "../../../../lib/i18n";
import type { ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
import { SpeechEndpointOverrideSettings } from "./SpeechEndpointOverrideSettings";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function openAIProfile(overrides: Partial<ServiceProfile> = {}): ServiceProfile {
  return {
    id: "openai-1",
    name: "OpenAI Realtime",
    provider: "openAIRealtime",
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

describe("SpeechEndpointOverrideSettings", () => {
  let host: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(() => {
    if (root) act(() => root!.unmount());
    host?.remove();
    host = null;
    root = null;
    setStoredUiLanguage("system");
  });

  function mount(
    profile: ServiceProfile,
    onSave = vi.fn(async (options: { speechEndpointOverride: string }) =>
      snapshotWith({
        ...profile,
        speechEndpointOverride: options.speechEndpointOverride || undefined,
      }),
    ),
  ) {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <SpeechEndpointOverrideSettings profile={profile} disabled={false} onSave={onSave} />,
      );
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

  it("shows official base URL placeholder, saves valid HTTPS proxy, and resets to default", async () => {
    setStoredUiLanguage("en");
    const profile = openAIProfile();
    const { host, onSave } = mount(profile);

    const input = host.querySelector<HTMLInputElement>("input")!;
    expect(input.placeholder).toBe("Default: https://api.openai.com/v1");
    expect(input.value).toBe("");

    setInputValue(input, "https://proxy.example.com/v1");
    const saveButton = host.querySelector<HTMLButtonElement>("button.settings-button--primary")!;
    expect(saveButton.disabled).toBe(false);

    await act(async () => {
      saveButton.click();
    });
    expect(onSave).toHaveBeenCalledWith({
      speechEndpointOverride: "https://proxy.example.com/v1",
    });

    // Mount with saved override and reset to official default.
    act(() => root!.unmount());
    host.remove();
    const second = mount(openAIProfile({ speechEndpointOverride: "https://proxy.example.com/v1" }));
    const resetButton = second.host.querySelector<HTMLButtonElement>("button.settings-button--quiet")!;
    await act(async () => {
      resetButton.click();
    });
    expect(second.onSave).toHaveBeenCalledWith({ speechEndpointOverride: "" });
  });

  it("blocks insecure remote HTTP URLs before invoking save", () => {
    setStoredUiLanguage("en");
    const { host, onSave } = mount(openAIProfile());
    const input = host.querySelector<HTMLInputElement>("input")!;

    setInputValue(input, "http://proxy.example.com/v1");
    const saveButton = host.querySelector<HTMLButtonElement>("button.settings-button--primary")!;
    expect(saveButton.disabled).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(onSave).not.toHaveBeenCalled();

    // Localhost HTTP is permitted.
    setInputValue(input, "http://127.0.0.1:8080/v1");
    expect(saveButton.disabled).toBe(false);
    expect(input.getAttribute("aria-invalid")).toBeNull();
  });

  it("returns null for providers without optional custom speech endpoint support", () => {
    setStoredUiLanguage("en");
    const { host } = mount(openAIProfile({ provider: "appleSpeech" }));
    expect(host.innerHTML).toBe("");
  });
});
