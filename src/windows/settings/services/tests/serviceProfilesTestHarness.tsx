import { OPENAI_COMPATIBLE_PRESETS } from "../../../../lib/generated/providerCopy";
import { PROVIDER_COPY as EN_PROVIDER_COPY } from "../../../../lib/generated/providerCopy/en";
import { SettingsToastRegion } from "../../feedback/SettingsToast";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, vi } from "vitest";
import { diagnosticCopy } from "../../../../lib/providers/connectionDiagnostics";
import { I18N, setStoredUiLanguage } from "../../../../lib/i18n";
import {
  openAlibabaSetupPage,
  openTextTranslationSetupPage,
  openServiceSetupPage,
  getAppleSpeechSupport,
  prepareAppleSpeechLanguage,
  profileCredentialEditorState,
  profileRevealCredential,
  testProfileConnection,
} from "../../../../lib/ipc";
import type { AppleSpeechSupport, ServiceProfile, SettingsSnapshot } from "../../../../lib/types";
import { ServiceProfiles } from "../ServiceProfiles";

export const profile: ServiceProfile = {
  id: "synthetic",
  name: "Alibaba",
  provider: "alibabaCloud",
  credentialState: "unavailable",
};

export const appleSupport: AppleSpeechSupport = {
  available: true,
  languages: [
    { sourceLanguage: "en" as const, locale: "en-US", installed: false, status: "supported" },
    { sourceLanguage: "ja" as const, locale: "ja-JP", installed: true },
  ],
};

export const appleProfile: ServiceProfile = {
  id: "apple",
  name: "Apple Speech",
  provider: "appleSpeech",
  credentialState: "missing",
  speechCredentialState: "missing",
  textCredentialState: "missing",
  textTranslation: "followService",
};

export const settings: SettingsSnapshot = {
  profiles: [profile],
  activeProfileId: profile.id,
  sourceLanguage: "auto",
  targetLanguage: "zh",
  translationMode: "turbo",
  fontSize: 18,
  subtitleBackgroundOpacity: 80,
  subtitleColor: "white",
  subtitleAlignment: "center",
  subtitleDisplayMode: "translation",
  pulseAnimation: null,
  pulseStyle: "ribbon",
  subtitleAnimation: null,
  showSubtitleDividers: false,
  subtitleBlendsWithBackground: false,
  isOverlayLocked: false,
  uiLanguage: "en",
  retainSessionHistory: false,
  recordSessionAudio: false,
  audioInput: "system",
  windowsAudioSource: "",
  systemAudioTarget: { kind: "system" },
  showInDock: false,
  networkProxy: { mode: "system", url: null },
};

export function appleSettings(): SettingsSnapshot {
  return {
    ...settings,
    profiles: [appleProfile],
    activeProfileId: appleProfile.id,
    sourceLanguage: "en",
    targetLanguage: "original",
    languageCapabilities: {
      profileId: appleProfile.id,
      provider: "appleSpeech",
      textTranslation: "followService",
      targetLanguage: "original",
      sourceLanguages: ["en", "ja"],
      targetLanguages: ["original"],
    },
  };
}

export interface ServiceProfileActions {
  createProfile: ReturnType<typeof vi.fn>;
  duplicateProfile: ReturnType<typeof vi.fn>;
  updateProfile: ReturnType<typeof vi.fn>;
  selectProfile: ReturnType<typeof vi.fn>;
  saveSettings: ReturnType<typeof vi.fn>;
  deleteProfile: ReturnType<typeof vi.fn>;
  saveProfileCredentials: ReturnType<typeof vi.fn>;
  deleteProfileAPIKey: ReturnType<typeof vi.fn>;
}

export interface ServiceProfileBoot {
  initializationStatus: "ready" | "loading" | "error";
  initializationError: "timeout" | "unavailable" | null;
  init: ReturnType<typeof vi.fn>;
  nativeSettings: SettingsSnapshot | null;
}

export function createServiceProfilesHarness(
  actions: ServiceProfileActions,
  boot: ServiceProfileBoot,
) {
  let host!: HTMLDivElement;
  let root!: Root;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    Element.prototype.scrollIntoView = vi.fn();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla Linux");
    for (const action of Object.values(actions)) action.mockReset();
    vi.mocked(openServiceSetupPage).mockReset().mockResolvedValue(undefined);
    vi.mocked(openAlibabaSetupPage).mockReset().mockResolvedValue(undefined);
    vi.mocked(openTextTranslationSetupPage).mockReset().mockResolvedValue(undefined);
    vi.mocked(testProfileConnection).mockReset();
    vi.mocked(profileRevealCredential).mockReset();
    vi.mocked(profileCredentialEditorState).mockReset().mockResolvedValue({ savedFields: ["apiKey"] });
    vi.mocked(getAppleSpeechSupport).mockReset().mockResolvedValue({ available: false, languages: [] });
    vi.mocked(prepareAppleSpeechLanguage).mockReset();
    boot.initializationStatus = "ready";
    boot.initializationError = null;
    boot.init.mockReset().mockResolvedValue(undefined);
    boot.nativeSettings = null;
    setStoredUiLanguage("en");
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    setStoredUiLanguage("en");
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  async function render(snapshot = settings, sessionStatusKind: "idle" | "error" = "idle") {
    await act(async () =>
      root.render(
        <>
          <ServiceProfiles settings={snapshot} sessionIsActive={false} sessionStatusKind={sessionStatusKind} />
          <SettingsToastRegion />
        </>,
      ),
    );
  }

  function withListPeer(snapshot: SettingsSnapshot = settings): SettingsSnapshot {
    return snapshot.profiles.length === 1
      ? { ...snapshot, profiles: [...snapshot.profiles, { ...profile, id: "list-peer", name: "Other configuration" }] }
      : snapshot;
  }

  async function renderList(snapshot = settings) {
    await render(withListPeer(snapshot));
  }

  async function rowMenuAction(action: "duplicate" | "delete", index = 0) {
    await act(async () => host.querySelectorAll<HTMLButtonElement>(".service-row__more")[index].click());
    return document.querySelector<HTMLButtonElement>(`.settings-action-menu .service-row__${action}`)!;
  }

  async function clickRowAction(action: "duplicate" | "delete", index = 0) {
    const button = await rowMenuAction(action, index);
    await act(async () => button.click());
  }

  async function click(label: string) {
    const surface = document.querySelector('[role="alertdialog"], [role="dialog"]') ?? host;
    const button = [...surface.querySelectorAll("button")].find(node => node.textContent === label)
      ?? (label === diagnosticCopy().test ? host.querySelector<HTMLButtonElement>(".connection-check button") : null);
    if (!button) throw new Error(`Button not found: ${label}`);
    await act(async () => button.click());
  }

  async function previewProvider(provider: ServiceProfile["provider"]) {
    const button = host.querySelector<HTMLButtonElement>(`.provider-option[data-provider="${provider}"]`)!;
    expect(button).toBeTruthy();
    await act(async () => button.click());
  }

  async function change(selector: string, value: string) {
    const node = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        node instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
        "value",
      )!.set!.call(node, value);
      node.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  async function chooseCustomTranslation() {
    await act(async () => host.querySelector<HTMLButtonElement>('.service-stage--translation [role="combobox"]')!.click());
    const custom = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
      node => node.textContent === I18N.settings.textTranslationCustom,
    )!;
    await act(async () => custom.click());
  }

  async function submit() {
    await act(async () =>
      host.querySelector(".credential-form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
    );
  }

  async function chooseStageProxy(index: number, label: string) {
    await act(async () => host.querySelectorAll<HTMLButtonElement>('.service-proxies [role="combobox"]')[index]!.click());
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === label)!;
    await act(async () => option.click());
  }

  async function chooseTranslationPreset(id: string) {
    const copy = EN_PROVIDER_COPY;
    const label = id === "custom" ? copy.compatiblePresetCustom : OPENAI_COMPATIBLE_PRESETS.find(item => item.id === id)!.label;
    await act(async () => host.querySelector<HTMLButtonElement>(`.translation-preset-field [aria-label="${copy.compatiblePresetLabel}"]`)!.click());
    await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === label)!.click());
  }

  async function renderPresetEditor(endpoint = "https://api.openai.com/v1") {
    vi.mocked(profileCredentialEditorState).mockImplementation(async ({ textTranslation }) =>
      textTranslation ? { savedFields: ["token"], endpoint, model: "saved-model" } : { savedFields: ["apiKey"] },
    );
    const configured: SettingsSnapshot = {
      ...settings,
      profiles: [{ ...profile, credentialState: "present", textCredentialState: "present", textTranslation: "openAICompatible" }],
    };
    actions.saveProfileCredentials.mockResolvedValue(configured);
    actions.selectProfile.mockResolvedValue(configured);
    await render(configured);
    await act(async () => host.querySelector<HTMLButtonElement>(".service-row__edit")?.click());
  }

  return {
    get host() { return host; },
    get root() { return root; },
    render,
    withListPeer,
    renderList,
    rowMenuAction,
    clickRowAction,
    click,
    previewProvider,
    change,
    chooseCustomTranslation,
    submit,
    chooseStageProxy,
    chooseTranslationPreset,
    renderPresetEditor,
  };
}
