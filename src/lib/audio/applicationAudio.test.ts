import { afterEach, expect, it, vi } from "vitest";
import { UI_LANGUAGES } from "../i18n";
import { applicationAudioCopy } from "./applicationAudio";

afterEach(() => vi.unstubAllGlobals());

it.each(UI_LANGUAGES)("keeps recovery within the selected app or playback stream in %s", language => {
  for (const userAgent of ["Macintosh", "Linux"]) {
    vi.stubGlobal("navigator", { userAgent });
    const text = applicationAudioCopy(language);
    expect(text.unavailable.toLowerCase()).not.toContain(text.all.toLowerCase());
  }
});

it("offers a direct retry for a running app and reselection after relaunch", () => {
  vi.stubGlobal("navigator", { userAgent: "Windows" });
  expect(applicationAudioCopy("zh").unavailable).toMatch(/仍在运行.*重试.*重新打开.*重新选择/);
  expect(applicationAudioCopy("en").unavailable).toMatch(/still open.*retry.*reopen.*select/i);
  expect(applicationAudioCopy("ja").unavailable).toMatch(/起動中.*再接続.*開き直.*選び直/);
});
