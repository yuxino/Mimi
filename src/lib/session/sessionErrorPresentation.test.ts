import { expect, it } from "vitest";
import { I18N, UI_LANGUAGES, setStoredUiLanguage } from "../i18n";
import { localizedSessionErrorSummary, localizedSessionStatusMessage, sessionErrorRecovery, sessionErrorSettingsLabel } from "./sessionErrorPresentation";

it("replaces an unrecognized provider body with the generic subtitle error", () => {
  setStoredUiLanguage("en");
  try {
    const message = localizedSessionStatusMessage("private provider content sk-example");
    expect(message).toBe(I18N.settings.sessionError);
    expect(message).not.toMatch(/private|sk-example/);
  } finally { setStoredUiLanguage("system"); }
});

it.each([
  ["Could not connect to speech recognition. Check the address and network.", "Could not connect to speech recognition."],
  ["无法连接语音识别服务。请检查地址和网络。", "无法连接语音识别服务。"],
  ["音声認識サービスに接続できません。設定を確認してください。", "音声認識サービスに接続できません。"],
  ["Cannot read the local .env. Check its permissions.", "Cannot read the local .env."],
  ["字幕启动失败", "字幕启动失败"],
])("retains the first complete reason from an already localized message", (message, expected) => {
  expect(localizedSessionErrorSummary(message)).toBe(expected);
});

it.each(UI_LANGUAGES)("offers localized recovery only for the selected route in %s", language => {
  setStoredUiLanguage(language);
  try {
    const code = "custom_speech_quota_exhausted";
    const service = { id: "current", name: "Current", provider: "customOpenAIHttpASR",
      credentialState: "missing", speechCredentialState: "present" } as const;
    const settings = { activeProfileId: service.id, profiles: [service], targetLanguage: "original" as const };
    expect(sessionErrorRecovery(code, settings)).toEqual({ target: "activeProfile", requiresConfiguration: false });
    expect(sessionErrorRecovery(code, { ...settings, targetLanguage: "en" }).requiresConfiguration).toBe(true);
    expect(sessionErrorRecovery(code, { ...settings, profiles: [] })).toEqual({ target: "service", requiresConfiguration: true });
    expect(sessionErrorRecovery(code + ": private", settings).target).toBeNull();
    expect(sessionErrorSettingsLabel("activeProfile")).toBe(I18N.overlay.openCurrentProfile);
    expect(I18N.overlay.openCurrentProfile.trim()).toBeTruthy();
    expect(I18N.settings.sessionRetry.trim()).toBeTruthy();
    expect(localizedSessionStatusMessage(code)).not.toBe(I18N.settings.sessionError);
  } finally { setStoredUiLanguage("system"); }
});

it("routes a lost audio target to sound settings and keeps manual retry available", () => {
  const settings = { profiles: [{ id: "active", name: "Fixture", provider: "alibabaCloud", credentialState: "present" } as const],
    activeProfileId: "active", targetLanguage: "en" as const };
  expect(sessionErrorRecovery("application_audio_unavailable", settings)).toEqual({ target: "voice", requiresConfiguration: false });
  expect(sessionErrorRecovery("provider_model_unavailable", settings)).toEqual({ target: "activeProfile", requiresConfiguration: true });
  expect(sessionErrorRecovery("application_audio_unavailable: private", settings).target).toBeNull();
});
