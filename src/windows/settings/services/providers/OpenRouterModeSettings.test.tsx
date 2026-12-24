// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18N, setStoredUiLanguage } from "../../../../lib/i18n";
import type { ServiceProfile, ServiceProvider, SettingsSnapshot } from "../../../../lib/types";
import { settingsToastSnapshot } from "../../feedback/useSettingsToast";
import { OpenRouterModeSettings } from "./OpenRouterModeSettings";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function openRouterProfile(provider: ServiceProvider): ServiceProfile {
  return {
    id: "openrouter-1",
    name: "OpenRouter",
    provider,
    credentialState: "present",
  };
}

function snapshotWith(profile: ServiceProfile): SettingsSnapshot {
  return { profiles: [profile], activeProfileId: profile.id } as SettingsSnapshot;
}

describe("OpenRouterModeSettings", () => {
  let host: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(() => {
    if(root) act(() => root!.unmount());
    host?.remove();
    host = null;
    root = null;
    setStoredUiLanguage("system");
  });

  function mount(profile: ServiceProfile, onSwitch: (provider: ServiceProvider) => Promise<SettingsSnapshot>) {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => {
      root!.render(
        <OpenRouterModeSettings profile={profile} disabled={false} onSwitch={onSwitch} />,
      );
    });
    return host;
  }

  it("offers all three OpenRouter modes and confirms a switch", async () => {
    setStoredUiLanguage("en");
    const onSwitch = vi.fn(async (provider: ServiceProvider) =>
      snapshotWith(openRouterProfile(provider)));
    const container = mount(openRouterProfile("openRouter"), onSwitch);
    const trigger = container.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
    expect(trigger.getAttribute("aria-label")).toBe("Service type");
    act(() => trigger.click());
    const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
    expect(options.map(option => option.textContent)).toEqual([
      I18N.settings.speechRecognition,
      I18N.settings.speechRecognitionRealtime,
      `${I18N.provider.speechTranslationSimultaneousLabel} (Alpha)`,
    ]);

    act(() => options[1].click());
    expect(document.body.textContent).toContain("Switch OpenRouter service type?");
    expect(onSwitch).not.toHaveBeenCalled();
    const confirm = document.querySelector<HTMLButtonElement>(".settings-confirmation__confirm")!;
    await act(async () => {
      confirm.click();
      await Promise.resolve();
    });
    expect(onSwitch).toHaveBeenCalledExactlyOnceWith("openRouterRealtimeAsr");
    expect(settingsToastSnapshot()?.message).toBe("OpenRouter service type switched.");
    expect(settingsToastSnapshot()?.failure).toBe(false);

    // After the snapshot changes provider the control can switch again.
    act(() => {
      root!.render(
        <OpenRouterModeSettings
          profile={openRouterProfile("openRouterRealtimeAsr")}
          disabled={false}
          onSwitch={onSwitch}
        />,
      );
    });
    expect(container.querySelector('button[role="combobox"]')?.textContent).toContain(
      I18N.settings.speechRecognitionRealtime,
    );
  });

  it("keeps the current mode when the confirmation is cancelled", () => {
    setStoredUiLanguage("en");
    const onSwitch = vi.fn();
    const container = mount(openRouterProfile("openRouterRealtime"), onSwitch);
    act(() => container.querySelector<HTMLButtonElement>('button[role="combobox"]')!.click());
    const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
    act(() => options[0].click());
    expect(document.querySelector(".settings-confirmation")).toBeTruthy();
    act(() => document.querySelector<HTMLButtonElement>(".settings-confirmation__cancel")!.click());
    expect(document.querySelector(".settings-confirmation")).toBeNull();
    expect(onSwitch).not.toHaveBeenCalled();
    expect(container.querySelector('button[role="combobox"]')?.textContent).toContain(
      `${I18N.provider.speechTranslationSimultaneousLabel} (Alpha)`,
    );
  });

  it("reports a failed switch without claiming the new mode was saved", async () => {
    setStoredUiLanguage("en");
    const onSwitch = vi.fn(async () => {
      throw new Error("unavailable");
    });
    const container = mount(openRouterProfile("openRouter"), onSwitch);
    act(() => container.querySelector<HTMLButtonElement>('button[role="combobox"]')!.click());
    const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
    act(() => options[1].click());
    await act(async () => {
      document.querySelector<HTMLButtonElement>(".settings-confirmation__confirm")!.click();
      await Promise.resolve();
    });
    expect(onSwitch).toHaveBeenCalledExactlyOnceWith("openRouterRealtimeAsr");
    expect(settingsToastSnapshot()?.message).toBe(
      "Could not switch the OpenRouter service type. Try again.",
    );
    expect(settingsToastSnapshot()?.failure).toBe(true);
  });
});
