// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import catalogs from "../../../../../shared/provider-language-catalogs.json";
import { I18N, providerDisplayName, setStoredUiLanguage, UI_LANGUAGES } from "../../../../lib/i18n";
import { useStore } from "../../../../lib/store";
import { TARGET_LANGUAGE_DISPLAY_NAMES, type ServiceProfile, type TargetLanguage } from "../../../../lib/types";
import { ProfileLanguageSettings } from "./ProfileLanguageSettings";
import presets from "./osuPresets.json";

const initial = useStore.getState();

afterEach(() => {
  useStore.setState(initial, true);
  setStoredUiLanguage("system");
  vi.unstubAllGlobals();
});

it("renders exactly the 91 local Osu symbols without accessing private fields or making requests", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const request = vi.fn(() => { throw new Error("Unexpected network request"); });
  for (const api of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"]) vi.stubGlobal(api, request);
  const saveSettings = vi.fn(), selectProfile = vi.fn(), switchTargetLanguage = vi.fn();
  useStore.setState({ saveSettings, selectProfile, switchTargetLanguage });

  const host = document.createElement("div");
  const root = createRoot(host);
  const paths = new Set<string>();
  const keys: string[] = [];
  const help = new Set<string>();
  const qr = () => host.querySelector<SVGSVGElement>('svg[role="img"][viewBox="0 0 33 33"]');
  try {
    for (const provider of ["googleGeminiLive", "openAIRealtime"] as const) {
      const id = "private-profile-id";
      // Only the existing settings selection and capability checks need profile metadata.
      const read = vi.fn((profile: ServiceProfile, field: string) => {
        if (!["id", "provider", "credentialState", "speechTranslationMode", "customSpeechSourceLanguages"].includes(field)) {
          throw new Error(`Unexpected profile read: ${String(field)}`);
        }
        return Reflect.get(profile, field);
      });
      const profile = new Proxy<ServiceProfile>({ id, provider, name: "Private name", credentialState: "present" }, { get: read });
      for (const targetLanguage of catalogs[provider].targetLanguages as TargetLanguage[]) {
        setStoredUiLanguage(UI_LANGUAGES[keys.length % UI_LANGUAGES.length]);
        const settings = { ...initial.settings, activeProfileId: id, profiles: [profile],
          sourceLanguage: "auto" as const, targetLanguage, languageCapabilities: undefined };
        await act(() => root.render(<ProfileLanguageSettings settings={settings} />));
        expect(qr()).toBeNull();
        const button = host.querySelector<HTMLButtonElement>(".osu-language-preset")!;
        expect(button.textContent).toBe(I18N.settings.osuLanguageQr);
        read.mockClear();
        await act(() => button.click());
        expect(read).not.toHaveBeenCalled();
        const code = qr()!;
        expect(code.getAttribute("aria-label")).toBe(`${providerDisplayName(provider)} · ${TARGET_LANGUAGE_DISPLAY_NAMES[targetLanguage]}`);
        expect(host.textContent).toContain(I18N.settings.osuLanguageQrHelp);
        help.add(I18N.settings.osuLanguageQrHelp);
        expect(host.innerHTML).not.toContain(id);
        expect(host.querySelector("a,img,image,canvas,iframe")).toBeNull();
        expect(code.outerHTML).not.toMatch(/href|script|onload|src=|https?:/i);

        const path = code.querySelector("path")!.getAttribute("d")!;
        paths.add(path);
        const key = `${provider} ${targetLanguage}`;
        keys.push(key);
        // Recover the original 25 × 25 bitmap inside the four-module quiet zone.
        const bytes = new Uint8Array(79);
        for (const [, x, y] of path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
          const index = (Number(y) - 4) * 25 + Number(x) - 4;
          bytes[index >> 3] |= 128 >> (index % 8);
        }
        expect(btoa(String.fromCharCode(...bytes))).toBe(presets[key as keyof typeof presets]);
      }
    }
  } finally {
    await act(() => root.unmount());
  }
  expect(keys.sort()).toEqual(Object.keys(presets).sort());
  expect(paths.size).toBe(91);
  expect(help.size).toBe(UI_LANGUAGES.length);
  for (const action of [request, saveSettings, selectProfile, switchTargetLanguage]) expect(action).not.toHaveBeenCalled();
});
