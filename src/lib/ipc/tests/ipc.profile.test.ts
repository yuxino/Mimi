import { beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { openAlibabaSetupPage, openTextTranslationSetupPage, profileSelect, profileUpdate, testProfileConnection } from "../../ipc";
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn().mockResolvedValue({}) }));
beforeEach(() => vi.mocked(invoke).mockClear());
it("omits language patches on unrelated profile updates", async () => {
  await profileUpdate("p", "Name", { textTranslationName: { route: "chatMock", name: "Local" } });
  expect(invoke).toHaveBeenCalledExactlyOnceWith("profile_update", { profileId: "p", name: "Name", textTranslationName: { route: "chatMock", name: "Local" } });
});
it.each([{ languages: null }, { languages: [] }, { languages: ["en", "fr"] }] as const)("preserves the explicit language patch $languages", async ({ languages }) => {
  await profileUpdate("p", undefined, { customSpeechSourceLanguages: languages === null ? null : [...languages] });
  expect(invoke).toHaveBeenCalledExactlyOnceWith("profile_update", { profileId: "p", name: undefined, customSpeechLanguagesPatch: { languages } });
});

it("keeps recognition names and language declarations as independent IPC patches", async () => {
  await profileUpdate("p", undefined, { speechRecognitionName: "Recognizer" });
  expect(invoke).toHaveBeenLastCalledWith("profile_update", { profileId: "p", name: undefined, speechRecognitionName: "Recognizer" });
  await profileUpdate("p", undefined, { speechRecognitionName: "Renamed", customSpeechSourceLanguages: ["en"] });
  expect(invoke).toHaveBeenLastCalledWith("profile_update", { profileId: "p", name: undefined, speechRecognitionName: "Renamed", customSpeechLanguagesPatch: { languages: ["en"] } });
});


it("sends explicit Apple language selection in the same profile command", async () => {
  await profileSelect("apple", "ja");
  expect(invoke).toHaveBeenCalledExactlyOnceWith("profile_select", { profileId: "apple", sourceLanguage: "ja" });
});

it("checks a displayed Apple language without submitting a settings mutation", async () => {
  await testProfileConnection("apple", "speech", undefined, "ja");
  expect(invoke).toHaveBeenCalledExactlyOnceWith("profile_test_connection", { profileId: "apple", stage: "speech", sourceLanguage: "ja" });
});

it.each([null, { sourceLanguage: "ja", targetLanguage: "zh" }] as const)("sends an explicit activation-language patch %j", async preset => {
  await profileUpdate("p", undefined, { languagePreset: preset });
  expect(invoke).toHaveBeenCalledExactlyOnceWith("profile_update", { profileId: "p", name: undefined, languagePresetPatch: { preset } });
});


it("saves experimental Alibaba mode and non-secret workspace as metadata", async () => {
  await profileUpdate("p", undefined, { alibabaRealtimeMode: "liveTranslate", alibabaWorkspaceId: "test-workspace" });
  expect(invoke).toHaveBeenCalledExactlyOnceWith("profile_update", { profileId: "p", name: undefined, alibabaRealtimeMode: "liveTranslate", alibabaWorkspaceId: "test-workspace" });
});

it("forwards non-secret speech model overrides on profile updates", async () => {
  await profileUpdate("p", undefined, { speechModelOverrides: { translation: "gemini-3.5-live-translate-preview" } });
  expect(invoke).toHaveBeenCalledExactlyOnceWith("profile_update", {
    profileId: "p",
    name: undefined,
    speechModelOverrides: { translation: "gemini-3.5-live-translate-preview" },
  });
});


it.each(["guide", "apiKey", "workspace"] as const)("opens only the requested Alibaba setup page %s", async page => {
  await openAlibabaSetupPage(page);
  expect(invoke).toHaveBeenCalledExactlyOnceWith("open_alibaba_setup_page", { page });
});

it.each(["guide", "apiKey"] as const)("passes a preset identity without a URL for text setup %s", async page => {
  await openTextTranslationSetupPage("qwen", page);
  expect(invoke).toHaveBeenCalledExactlyOnceWith("open_text_translation_setup_page", { presetId: "qwen", page });
});
