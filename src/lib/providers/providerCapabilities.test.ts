import languageCatalogs from "../../../shared/provider-language-catalogs.json";
import contract from "../../../shared/translation-contracts.json";
import audio3 from "../../../shared/mimi-runtime/src/core/protocols/recognition/audio3.rs?raw";
import xaiStt from "../../../shared/mimi-runtime/src/core/protocols/recognition/xai_stt.rs?raw";
import qwenMt from "../../../shared/mimi-runtime/src/core/protocols/translation/qwen_mt.rs?raw";
import { describe, expect, it } from "vitest";
import { AUDIO3_RECOGNITION_LANGUAGE_CODES, QWEN_MT_LITE_TRANSLATION_LANGUAGE_CODES, SOURCE_LANGUAGE_CODES, TARGET_LANGUAGE_CODES, type SettingsSnapshot } from "../types";
import {
  SERVICE_PROVIDERS,
  capabilitiesForProvider,
  OPENAI_TRANSLATION_TARGETS,
  effectiveProviderForProfile,
  textTranslationForProfile,
  activeServiceProfile,
  capabilitiesForProfile,
  credentialStateForTarget,
  defaultSpeechEndpointBase,
  isValidSpeechEndpointOverride,
  serviceProviderGroups,
  sourceLanguagesForSettings,
  subtitlePreferencesChanged,
  targetLanguageAfterSourceSwitch,
  targetLanguagesForSettings,
  translationModesForSettings,
} from "./providerCapabilities";
import { OPENAI_COMPATIBLE_PRESETS } from "../generated/providerCopy";

it("treats no selected profile as setup required and preserves genuine storage failures", () => {
  expect(credentialStateForTarget(undefined, "zh")).toBe("missing");
  expect(credentialStateForTarget({ id: "saved", name: "Saved", provider: "alibabaCloud", credentialState: "unavailable" }, "zh")).toBe("unavailable");
});

it("requires only custom speech credentials for Original while translated targets require both stages", () => {
  const profile = { id: "custom", name: "Custom", provider: "customOpenAIASR", credentialState: "missing", speechCredentialState: "present", textCredentialState: "missing", textTranslation: "deepL" } as const;
  expect(credentialStateForTarget(profile, "original")).toBe("present");
  expect(credentialStateForTarget(profile, "zh")).toBe("missing");
  expect(capabilitiesForProfile(profile).targetLanguages).toEqual(["original", ...languageCatalogs.deepL.targetLanguages]);
  expect(capabilitiesForProfile({ ...profile, textTranslation: "followService" }).targetLanguages).toEqual(["original"]);
});

const BASE_SETTINGS: SettingsSnapshot = {
  profiles: [
    {
      id: "ali",
      name: "Alibaba Cloud",
      provider: "alibabaCloud",
      credentialState: "present",
    },
    {
      id: "openai",
      name: "OpenAI Realtime",
      provider: "openAIRealtime",
      credentialState: "missing",
    },
  ],
  activeProfileId: "ali",
  sourceLanguage: "auto",
  targetLanguage: "zh",
  translationMode: "highQuality",
  fontSize: 18,
  subtitleBackgroundOpacity: 80,
  subtitleColor: "white",
  subtitleAlignment: "center",
  subtitleDisplayMode: "translation",
  showSubtitleDividers: false,
  pulseAnimation: null,
  pulseStyle: "ribbon",
  subtitleAnimation: null,
  subtitleBlendsWithBackground: false,
  isOverlayLocked: false,
  uiLanguage: null,
  retainSessionHistory: false,
  recordSessionAudio: false, audioInput: "system",
  windowsAudioSource: "",
  systemAudioTarget: { kind: "system" },
  showInDock: false,
  networkProxy: { mode: "system", url: null },
};

it("uses only a matching native Apple text catalog, including an empty catalog", () => {
  const profile = { id: "ali", name: "Alibaba", provider: "alibabaCloud", textTranslation: "apple", credentialState: "present" } as const;
  const base = { ...BASE_SETTINGS, profiles: [profile], activeProfileId: profile.id };
  expect(sourceLanguagesForSettings(base)).toEqual([]);
  expect(targetLanguagesForSettings(base)).toEqual(["original"]);
  const languageCapabilities = { profileId: profile.id, provider: profile.provider, textTranslation: "apple", targetLanguage: "zh", sourceLanguages: ["en", "ja"], targetLanguages: ["original", "zh", "en", "ja"] } as const;
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities })).toEqual(["en", "ja"]);
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities: { ...languageCapabilities, sourceLanguages: ["auto"] } })).toEqual([]);
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities: { ...languageCapabilities, sourceLanguages: [] } })).toEqual([]);
  expect(targetLanguagesForSettings({ ...base, languageCapabilities: { ...languageCapabilities, textTranslation: "deepL" } })).toEqual(["original"]);
  expect(sourceLanguagesForSettings({ ...base, targetLanguage: "original" })).toContain("auto");
});

it("accepts a custom Apple catalog only for the current recognition declaration and never adds auto", () => {
  const profile = { id: "custom", name: "Custom", provider: "customOpenAIASR", textTranslation: "apple", credentialState: "present", customSpeechSourceLanguages: ["en", "fr"] } as const;
  const base = { ...BASE_SETTINGS, profiles: [{ ...profile, customSpeechSourceLanguages: [...profile.customSpeechSourceLanguages] }], activeProfileId: profile.id };
  const languageCapabilities = { profileId: profile.id, provider: profile.provider, textTranslation: "apple", targetLanguage: "zh", sourceLanguages: ["en", "fr", "ja"], targetLanguages: ["original", "zh", "en"], customSpeechSourceLanguages: profile.customSpeechSourceLanguages } as const;
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities })).toEqual(["en", "fr"]);
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities: { ...languageCapabilities, customSpeechSourceLanguages: ["en"] } })).toEqual([]);
});

it("uses only this Mac's stamped Apple languages without inventing automatic detection or a fallback", () => {
  const apple = { id: "apple", provider: "appleSpeech", name: "Apple Speech", credentialState: "missing", speechCredentialState: "present", textTranslation: "openAICompatible" } as const;
  const base = { ...BASE_SETTINGS, profiles: [apple], activeProfileId: apple.id };
  expect(sourceLanguagesForSettings(base)).toEqual([]);
  const languageCapabilities = { profileId: apple.id, provider: apple.provider, textTranslation: apple.textTranslation, targetLanguage: "zh", sourceLanguages: ["en", "fr"], targetLanguages: ["original", "zh", "en", "ja"] } as const;
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities })).toEqual(["en", "fr"]);
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities: { ...languageCapabilities, sourceLanguages: ["auto"] } })).toEqual([]);
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities: { ...languageCapabilities, sourceLanguages: [] } })).toEqual([]);
  expect(sourceLanguagesForSettings({ ...base, languageCapabilities: { ...languageCapabilities, profileId: "old" } })).toEqual([]);
  expect(credentialStateForTarget(apple, "original")).toBe("present");
  expect(credentialStateForTarget(apple, "zh")).toBe("missing");
});

it.each(["deepL", "deepLX"] as const)("accepts stamped Apple sources for the %s text encoder without a stale legacy filter", route => {
  const profile = { id: "apple", name: "Apple Speech", provider: "appleSpeech", credentialState: "present", textTranslation: route } as const;
  const languageCapabilities = { profileId: profile.id, provider: profile.provider, textTranslation: route, targetLanguage: "en", sourceLanguages: ["en", "fr"], targetLanguages: ["original", "zh", "en", "ja"] } as const;
  const settings = { ...BASE_SETTINGS, profiles: [profile], activeProfileId: profile.id, targetLanguage: "en" as const, languageCapabilities };
  expect(sourceLanguagesForSettings(settings)).toEqual(["en", "fr"]);
  expect(sourceLanguagesForSettings({ ...settings, targetLanguage: "original", languageCapabilities: { ...languageCapabilities, targetLanguage: "original" } })).toEqual(["en", "fr"]);
});

describe("provider capabilities", () => {
  it("keeps language controls and only Turbo for manual Alibaba input", () => {
    const settings = { ...BASE_SETTINGS, sourceLanguage: "ja" as const };
    expect(sourceLanguagesForSettings(settings)).toHaveLength(25);
    expect(sourceLanguagesForSettings(settings)).toContain("fr");
    expect(sourceLanguagesForSettings(settings)).not.toContain("no");
    expect(targetLanguagesForSettings(settings)).toEqual(["original", ...QWEN_MT_LITE_TRANSLATION_LANGUAGE_CODES]);
    expect(translationModesForSettings(settings)).toEqual(["turbo"]);
  });

  it("normalizes legacy Alibaba preferences to Turbo for automatic detection", () => {
    expect(translationModesForSettings(BASE_SETTINGS)).toEqual(["turbo"]);
  });

  it("limits OpenAI Realtime to auto, supported targets, and turbo", () => {
    const settings = { ...BASE_SETTINGS, activeProfileId: "openai" };

    expect(activeServiceProfile(settings)?.provider).toBe("openAIRealtime");
    expect(sourceLanguagesForSettings(settings)).toEqual(["auto"]);
    expect(targetLanguagesForSettings(settings)).toEqual(OPENAI_TRANSLATION_TARGETS);
    expect(translationModesForSettings(settings)).toEqual(["turbo"]);
  });

  it("keeps the full target set for Alibaba and OpenAI automatic input", () => {
    expect(targetLanguagesForSettings(BASE_SETTINGS)).toEqual(["original", ...QWEN_MT_LITE_TRANSLATION_LANGUAGE_CODES]);
    expect(
      targetLanguagesForSettings({
        ...BASE_SETTINGS,
        activeProfileId: "openai",
        sourceLanguage: "auto",
      }),
    ).toEqual(OPENAI_TRANSLATION_TARGETS);
  });

  it.each([
    ["zh", ["zh", "en", "ja", "ko", "yue", "id", "th"]],
    ["en", ["zh", "en", "ja", "ko", "yue", "id", "th"]],
    ["ja", ["zh", "en", "ja", "ko", "yue"]],
  ] as const)(
    "offers Tencent’s documented target pairs for %s, including recognition-only pairs",
    (sourceLanguage, expectedTargets) => {
      expect(
        targetLanguagesForSettings({
          ...BASE_SETTINGS,
          profiles: [
            {
              id: "tencent",
              name: "Tencent Cloud",
              provider: "tencentCloud",
              credentialState: "missing",
            },
          ],
          activeProfileId: "tencent",
          sourceLanguage,
        }),
      ).toEqual(expectedTargets);
    },
  );

  it("lists every provider exactly once with custom recognition protocols after built-in services", () => {
    expect(new Set(SERVICE_PROVIDERS).size).toBe(15);
    expect(SERVICE_PROVIDERS).toEqual([
      "openAIRealtime",
      "googleGeminiLive",
      "xAIRealtime",
      "openRouter",
      "openRouterRealtime",
      "openRouterRealtimeAsr",
      "azureOpenAIRealtime",
      "appleSpeech",
      "alibabaCloud",
      "volcanoEngine",
      "tencentCloud",
      "baiduTranslate",
      "customOpenAIHttpASR",
      "customOpenAIASR",
      "customDashScopeASR",
    ]);
  });

  it("validates optional built-in custom speech endpoint overrides and exposes official defaults", () => {
    expect(defaultSpeechEndpointBase("openAIRealtime")).toBe("https://api.openai.com/v1");
    expect(defaultSpeechEndpointBase("googleGeminiLive")).toBe("https://generativelanguage.googleapis.com");
    expect(defaultSpeechEndpointBase("xAIRealtime")).toBe("https://api.x.ai/v1");
    expect(defaultSpeechEndpointBase("alibabaCloud")).toBe("https://dashscope.aliyuncs.com");
    expect(defaultSpeechEndpointBase("appleSpeech")).toBeNull();

    expect(isValidSpeechEndpointOverride("")).toBe(true);
    expect(isValidSpeechEndpointOverride("https://proxy.example.com/v1")).toBe(true);
    expect(isValidSpeechEndpointOverride("wss://proxy.example.com/v1")).toBe(true);
    expect(isValidSpeechEndpointOverride("http://127.0.0.1:8080/v1")).toBe(true);
    expect(isValidSpeechEndpointOverride("ws://localhost:8080")).toBe(true);
    expect(isValidSpeechEndpointOverride("http://proxy.example.com/v1")).toBe(false);
    expect(isValidSpeechEndpointOverride("ws://proxy.example.com/v1")).toBe(false);
    expect(isValidSpeechEndpointOverride("https://user:pass@proxy.example.com/v1")).toBe(false);
    expect(isValidSpeechEndpointOverride("https://proxy.example.com/v1?key=1")).toBe(false);
    expect(isValidSpeechEndpointOverride("https://proxy.example.com/v1#frag")).toBe(false);
  });

  it("groups speech services in one international-first order across every UI language", () => {
    const withApple = serviceProviderGroups({ includeAppleSpeech: true });
    expect(withApple.map(group => group.id)).toEqual(["cloud", "local", "moreCloud", "custom"]);
    expect(withApple.flatMap(group => group.providers)).toEqual(SERVICE_PROVIDERS.filter(provider => provider !== "openRouterRealtime" && provider !== "openRouterRealtimeAsr"));

    const withoutApple = serviceProviderGroups({ includeAppleSpeech: false });
    expect(withoutApple.map(group => group.id)).toEqual(["cloud", "moreCloud", "custom"]);
    expect(withoutApple.flatMap(group => group.providers)).not.toContain("appleSpeech");
  });

  it("orders OpenAI-compatible text presets international-first", () => {
    const ids = OPENAI_COMPATIBLE_PRESETS.map(preset => preset.id);
    expect(ids.slice(0, 6)).toEqual(["openai", "gemini", "openrouter", "deepseek", "ollama", "lmStudio"]);
  });

  it("offers AI/ML API as the first cloud preset after the pinned international group", () => {
    const ids = OPENAI_COMPATIBLE_PRESETS.map(preset => preset.id);
    expect(ids.indexOf("aimlapi")).toBe(6);
    const preset = OPENAI_COMPATIBLE_PRESETS.find(item => item.id === "aimlapi");
    expect(preset).toMatchObject({ label: "AI/ML API", endpoint: "https://api.aimlapi.com/v1", model: "openai/gpt-4o-mini", setupKind: "cloud", setupHelpKey: "compatibleSetupAimlapiHelp" });
  });

  it("uses automatic recognition only where the official protocol supports it", () => {
    const automatic = {
      ...BASE_SETTINGS,
      profiles: [
        {
          id: "google",
          name: "Google Gemini",
          provider: "googleGeminiLive" as const,
          credentialState: "missing" as const,
        },
      ],
      activeProfileId: "google",
    };
    expect(sourceLanguagesForSettings(automatic)).toEqual(["auto"]);

    const explicit = {
      ...automatic,
      profiles: [
        {
          ...automatic.profiles[0],
          provider: "volcanoEngine" as const,
        },
      ],
    };
    expect(sourceLanguagesForSettings(explicit)).toEqual(languageCatalogs.volcanoEngine.sourceLanguages);

    for (const provider of ["tencentCloud", "baiduTranslate"] as const) {
      expect(
        sourceLanguagesForSettings({
          ...automatic,
          profiles: [{ ...automatic.profiles[0], provider }],
        }),
      ).toEqual(languageCatalogs[provider].sourceLanguages);
    }
  });

  it("preserves Tencent’s supported target after an explicit source switch", () => {
    const settings = {
      ...BASE_SETTINGS,
      profiles: [
        {
          id: "tencent",
          name: "Tencent Cloud",
          provider: "tencentCloud" as const,
          credentialState: "missing" as const,
        },
      ],
      activeProfileId: "tencent",
      sourceLanguage: "ja" as const,
      targetLanguage: "en" as const,
    };

    expect(targetLanguageAfterSourceSwitch(settings, "zh")).toBe("en");
    expect(
      targetLanguageAfterSourceSwitch(
        { ...settings, targetLanguage: "zh" },
        "zh",
      ),
    ).toBe("zh");
  });

  it("falls back to Alibaba capabilities when the active id is stale", () => {
    const settings = { ...BASE_SETTINGS, activeProfileId: "missing" };
    expect(activeServiceProfile(settings)).toBeUndefined();
    expect(sourceLanguagesForSettings(settings)).toContain("ko");
  });

  it("reports when profile selection normalizes subtitle preferences", () => {
    expect(
      subtitlePreferencesChanged(BASE_SETTINGS, {
        ...BASE_SETTINGS,
        sourceLanguage: "auto",
        targetLanguage: "zh",
        translationMode: "turbo",
      }),
    ).toBe(true);
    expect(subtitlePreferencesChanged(BASE_SETTINGS, { ...BASE_SETTINGS })).toBe(
      false,
    );
  });
});


it("keeps DeepLX out of speech-service choices while preserving legacy configurations", () => {
  expect(SERVICE_PROVIDERS).not.toContain("deepLX");
  const legacy = { id: "old", name: "Existing", provider: "deepLX", credentialState: "present" } as const;
  expect(textTranslationForProfile(legacy)).toBe("deepLX");
  expect(effectiveProviderForProfile(legacy)).toBe("deepLX");
  expect(effectiveProviderForProfile({ ...legacy, textTranslation: "followService" })).toBe("alibabaCloud");
});

it("applies actual Audio3+DeepLX capabilities only when selected", () => {
  const settings: SettingsSnapshot = { ...BASE_SETTINGS, profiles: [{ ...BASE_SETTINGS.profiles[0], textTranslation: "deepLX" }] };
  expect(targetLanguagesForSettings(settings)).toEqual(languageCatalogs.deepLX.targetLanguages);
  expect(translationModesForSettings(settings)).toEqual(["turbo"]);
  expect(effectiveProviderForProfile({ ...BASE_SETTINGS.profiles[1], textTranslation: "deepLX" })).toBe("openAIRealtime");
});

it("keeps Alibaba recognition and Original mode when using official DeepL", () => {
  const profile = { ...BASE_SETTINGS.profiles[0], textTranslation: "deepL" as const };
  const settings: SettingsSnapshot = { ...BASE_SETTINGS, profiles: [profile] };
  expect(textTranslationForProfile(profile)).toBe("deepL");
  expect(effectiveProviderForProfile(profile)).toBe("alibabaCloud");
  expect(sourceLanguagesForSettings(settings)).toEqual(["auto", ...AUDIO3_RECOGNITION_LANGUAGE_CODES]);
  expect(targetLanguagesForSettings(settings)).toEqual(["original", ...languageCatalogs.deepL.targetLanguages]);
  expect(targetLanguagesForSettings(settings)).toContain("original");
});

it("offers all recognition hints only for Original and validates the translated intersection separately", () => {
  const original = { ...BASE_SETTINGS, targetLanguage: "original" as const };
  expect(sourceLanguagesForSettings(original)).toEqual(["auto", ...AUDIO3_RECOGNITION_LANGUAGE_CODES]);
  for (const code of ["no", "el", "ro", "bg", "hr", "sk"] as const) {
    expect(sourceLanguagesForSettings(original)).toContain(code);
    expect(sourceLanguagesForSettings(BASE_SETTINGS)).not.toContain(code);
  }
  for (const code of ["zh_tw", "he", "ur", "bn", "tr", "km", "fa"] as const) {
    expect(targetLanguagesForSettings(BASE_SETTINGS)).toContain(code);
    expect(sourceLanguagesForSettings(original)).not.toContain(code);
  }
});

it("allows explicit Chinese to English and keeps the full Alibaba target set", () => {
  const settings = { ...BASE_SETTINGS, sourceLanguage: "zh" as const, targetLanguage: "en" as const };
  expect(targetLanguagesForSettings(settings)).toEqual(["original", ...QWEN_MT_LITE_TRANSLATION_LANGUAGE_CODES]);
  expect(targetLanguagesForSettings(settings)).toContain("en");
  expect(targetLanguagesForSettings(settings)).toContain("zh_tw");
});

it("keeps inactive profile routes isolated, including migrated legacy DeepLX profiles", () => {
  for (const provider of ["alibabaCloud", "deepLX"] as const) {
    const profile = { ...BASE_SETTINGS.profiles[0], provider };
    expect(capabilitiesForProfile({ ...profile, textTranslation: "deepL" }).sourceLanguages).toEqual(["auto", ...AUDIO3_RECOGNITION_LANGUAGE_CODES]);
    expect(capabilitiesForProfile({ ...profile, textTranslation: "deepL" }).targetLanguages).toEqual(["original", ...languageCatalogs.deepL.targetLanguages]);
    expect(capabilitiesForProfile({ ...profile, textTranslation: "deepLX" }).targetLanguages).toEqual(languageCatalogs.deepLX.targetLanguages);
    expect(capabilitiesForProfile({ ...profile, textTranslation: "openAICompatible" }).sourceLanguages).toEqual(["auto", ...AUDIO3_RECOGNITION_LANGUAGE_CODES]);
    expect(capabilitiesForProfile({ ...profile, textTranslation: "openAICompatible" }).targetLanguages).toEqual(["original", ...TARGET_LANGUAGE_CODES]);
    expect(capabilitiesForProfile({ ...profile, textTranslation: "followService" }).targetLanguages).toHaveLength(32);
  }
});

const NATIVE_CAPABILITIES = {
  profileId: "ali", provider: "alibabaCloud", textTranslation: "followService", targetLanguage: "zh",
  sourceLanguages: ["auto", "fr"], targetLanguages: ["original", "zh", "fr"],
} as const;

it("uses actual stamped native options instead of an older local fallback", () => {
  const settings = { ...BASE_SETTINGS, languageCapabilities: NATIVE_CAPABILITIES };
  expect(sourceLanguagesForSettings(settings)).toEqual(["auto", "fr"]);
  expect(targetLanguagesForSettings(settings)).toEqual(["original", "zh", "fr"]);
  expect(translationModesForSettings(settings)).toEqual(["turbo"]);
});

it.each([
  { profileId: "old-profile" },
  { provider: "deepLX" as const },
  { textTranslation: "deepL" as const },
  { targetLanguage: "original" as const },
])("rejects native options with an expired %j stamp", (changedStamp) => {
  const settings = { ...BASE_SETTINGS, languageCapabilities: { ...NATIVE_CAPABILITIES, ...changedStamp } };
  expect(sourceLanguagesForSettings(settings)).toEqual(sourceLanguagesForSettings(BASE_SETTINGS));
  expect(targetLanguagesForSettings(settings)).toEqual(targetLanguagesForSettings(BASE_SETTINGS));
});

it("does not retain a matching-target snapshot across a saved route change", () => {
  const settings = { ...BASE_SETTINGS,
    profiles: [{ ...BASE_SETTINGS.profiles[0], textTranslation: "deepLX" as const }],
    languageCapabilities: NATIVE_CAPABILITIES,
  };
  expect(sourceLanguagesForSettings(settings)).toEqual(["auto", ...AUDIO3_RECOGNITION_LANGUAGE_CODES.filter(code => languageCatalogs.deepLX.sourceLanguages.includes(code))]);
  expect(targetLanguagesForSettings(settings)).toEqual(languageCatalogs.deepLX.targetLanguages);
});

it("falls back atomically for malformed native options and deduplicates valid lists", () => {
  for (const broken of [
    { sourceLanguages: [] }, { targetLanguages: [] },
    { sourceLanguages: ["unverified"] }, { targetLanguages: ["unverified"] },
  ]) {
    const settings = { ...BASE_SETTINGS, languageCapabilities: { ...NATIVE_CAPABILITIES, ...broken } } as SettingsSnapshot;
    expect(sourceLanguagesForSettings(settings)).toEqual(sourceLanguagesForSettings(BASE_SETTINGS));
    expect(targetLanguagesForSettings(settings)).toEqual(targetLanguagesForSettings(BASE_SETTINGS));
  }
  const settings = { ...BASE_SETTINGS, languageCapabilities: { ...NATIVE_CAPABILITIES, sourceLanguages: ["auto", "fr", "fr"] as const } };
  expect(sourceLanguagesForSettings(settings)).toEqual(["auto", "fr"]);
});

it("preserves an explicit Alibaba translation target when choosing Chinese", () => {
  const settings = { ...BASE_SETTINGS, sourceLanguage: "auto" as const, targetLanguage: "en" as const };
  expect(targetLanguageAfterSourceSwitch(settings, "zh")).toBe("en");
});

it("keeps Original when choosing a supported recognition language after Chinese", () => {
  const settings = { ...BASE_SETTINGS, sourceLanguage: "zh" as const, targetLanguage: "original" as const };
  expect(sourceLanguagesForSettings(settings)).toContain("no");
  expect(targetLanguageAfterSourceSwitch(settings, "no")).toBe("original");
});

it("keeps the selectable language catalogs aligned with the Rust realtime models", () => {
  expect(audio3).toMatch(/pub const MODEL:\s*&'static str\s*=\s*"qwen-audio-3\.0-asr-flash-streaming";/);
  expect(qwenMt).toMatch(/pub const REALTIME_MT_MODEL:\s*QwenMTModel\s*=\s*QwenMTModel::Lite;/);
  const table = qwenMt.match(/pub const QWEN_MT_LITE_LANGUAGE_CODES:[\s\S]*?=\s*&\[([\s\S]*?)\];/)?.[1];
  expect(table).toBeDefined();
  expect(Array.from(table!.matchAll(/"([a-z_]+)"/g), match => match[1])).toEqual(QWEN_MT_LITE_TRANSLATION_LANGUAGE_CODES);
});

it("uses the same official language catalogs as the Rust and Android encoders", () => {
  for (const entry of contract.speechLanguageCatalogs) {
    const provider = SERVICE_PROVIDERS.find(provider => provider === entry.provider)!;
    const capabilities = capabilitiesForProvider(provider);
    expect(capabilities.sourceLanguages, entry.id).toEqual(entry.expected.sourceLanguages);
    expect(capabilities.targetLanguages, entry.id).toEqual(entry.expected.targetLanguages);
  }
});
it.each(["customDashScopeASR", "customOpenAIASR"] as const)("exposes protocol codes for %s without bypassing the independent text encoder", provider => {
  const profile = { id: "custom", name: "Custom", provider, credentialState: "present", textTranslation: "deepL" } as const;
  expect(capabilitiesForProfile(profile, "original").sourceLanguages).toEqual(["auto", ...SOURCE_LANGUAGE_CODES]);
  expect(capabilitiesForProfile(profile, "zh").sourceLanguages).toContain("fr");
  expect(capabilitiesForProfile(profile, "zh").sourceLanguages).not.toContain("ak");
});


it.each(["customDashScopeASR", "customOpenAIASR"] as const)("filters %s by declaration and text encoder without inferring model support", provider => {
  const profile = { id: "custom", name: "Any model", provider, credentialState: "present" as const, customSpeechSourceLanguages: ["en", "fr"] as const };
  const declared = { ...profile, customSpeechSourceLanguages: [...profile.customSpeechSourceLanguages] };
  for (const textTranslation of ["openAICompatible", "chatMock"] as const) {
    expect(capabilitiesForProfile({ ...declared, textTranslation }).sourceLanguages).toEqual(["auto", "en", "fr"]);
    expect(capabilitiesForProfile({ ...declared, textTranslation }).targetLanguages).toEqual(["original", ...TARGET_LANGUAGE_CODES]);
  }
  expect(capabilitiesForProfile({ ...declared, textTranslation: "deepL" }).sourceLanguages).toEqual(["auto", "en", "fr"]);
  expect(capabilitiesForProfile({ ...declared, customSpeechSourceLanguages: [] }).sourceLanguages).toEqual(["auto"]);
});

it.each([undefined, null, ["en", "fr"] as const])("does not let a stale native custom list hide expanded or cleared declarations: %j", declaration => {
  const profile = { id: "custom", name: "Custom", provider: "customDashScopeASR" as const, credentialState: "present" as const, textTranslation: "openAICompatible" as const,
    customSpeechSourceLanguages: declaration ? [...declaration] : declaration };
  const snapshot: SettingsSnapshot = { ...BASE_SETTINGS, activeProfileId: profile.id, profiles: [profile], languageCapabilities: {
    profileId: profile.id, provider: profile.provider, textTranslation: profile.textTranslation, targetLanguage: "zh",
    sourceLanguages: ["auto", "en"], targetLanguages: ["original", "zh", "en", "ja"],
  } };
  expect(sourceLanguagesForSettings(snapshot)).toEqual(declaration ? ["auto", "en", "fr"] : ["auto", ...SOURCE_LANGUAGE_CODES]);
  expect(targetLanguagesForSettings(snapshot)).toEqual(["original", ...TARGET_LANGUAGE_CODES]);
});


it("accepts native catalog codes outside Alibaba without treating a complete snapshot as malformed", () => {
  const profile = { id: "google", provider: "googleGeminiLive", name: "Google", credentialState: "present" } as const;
  const settings = { ...BASE_SETTINGS, activeProfileId: profile.id, profiles: [profile], languageCapabilities: {
    profileId: profile.id, provider: profile.provider, textTranslation: "followService", targetLanguage: "zh",
    sourceLanguages: ["auto"], targetLanguages: ["zh", "uk", "pt-BR", "pt-PT"],
  } } as const;
  expect(targetLanguagesForSettings({ ...settings, profiles: [...settings.profiles] })).toEqual(["zh", "uk", "pt-BR", "pt-PT"]);
});

it("keeps every audited provider catalog code serializable and localized", () => {
  for (const catalog of Object.values(languageCatalogs)) {
    expect(catalog.sourceLanguages.every(code => code === "auto" || SOURCE_LANGUAGE_CODES.includes(code as typeof SOURCE_LANGUAGE_CODES[number]))).toBe(true);
    expect(catalog.targetLanguages.every(code => TARGET_LANGUAGE_CODES.includes(code as typeof TARGET_LANGUAGE_CODES[number]))).toBe(true);
  }
});

it("filters Tencent pairs and changes only an incompatible target when changing its source", () => {
  const profile = { id: "tencent", provider: "tencentCloud", name: "Tencent", credentialState: "present" } as const;
  const settings = { ...BASE_SETTINGS, activeProfileId: profile.id, profiles: [profile], sourceLanguage: "zh" as const, targetLanguage: "ja" as const };
  expect(targetLanguagesForSettings({ ...settings, sourceLanguage: "ru" })).toEqual(["zh", "en", "ru"]);
  expect(targetLanguageAfterSourceSwitch(settings, "ru")).toBe("zh");
  expect(targetLanguageAfterSourceSwitch({ ...settings, targetLanguage: "en" }, "ru")).toBe("en");
  expect(targetLanguagesForSettings({ ...settings, sourceLanguage: "zh_en" })).toContain("zh_en");
  expect(targetLanguageAfterSourceSwitch({ ...settings, targetLanguage: "zh_en" }, "zh_en")).toBe("zh_en");
});

it("removes equal targets for other dedicated providers across the expanded registry", () => {
  const profile = { id: "baidu", provider: "baiduTranslate", name: "Baidu", credentialState: "present" } as const;
  const settings = { ...BASE_SETTINGS, activeProfileId: profile.id, profiles: [profile], sourceLanguage: "fr" as const };
  expect(targetLanguagesForSettings(settings)).toContain("uk");
  expect(targetLanguagesForSettings(settings)).not.toContain("fr");
});

it("does not reuse a Tencent target list stamped before a source switch", () => {
  const profile = { id: "tencent", provider: "tencentCloud", name: "Tencent", credentialState: "present" } as const;
  const settings = { ...BASE_SETTINGS, activeProfileId: profile.id, profiles: [profile], sourceLanguage: "ru" as const, targetLanguage: "en" as const,
    languageCapabilities: { profileId: profile.id, provider: profile.provider, textTranslation: "followService", targetLanguage: "en", sourceLanguages: ["zh", "en", "ru"], targetLanguages: ["zh", "en", "ru"] } as const };
  expect(targetLanguageAfterSourceSwitch({ ...settings, targetLanguage: "ja" }, "zh")).toBe("ja");
  expect(targetLanguagesForSettings({ ...settings, sourceLanguage: "zh" })).toContain("ja");
});


it("keeps Volcano’s hub-language pairs and bilingual reversal separate from automatic detection", () => {
  const profile = { id: "volcano", provider: "volcanoEngine", name: "Volcano", credentialState: "present" } as const;
  const settings = { ...BASE_SETTINGS, activeProfileId: profile.id, profiles: [profile], sourceLanguage: "ja" as const, targetLanguage: "en" as const };
  expect(sourceLanguagesForSettings(settings)).not.toContain("auto");
  expect(sourceLanguagesForSettings(settings)).toContain("wuu");
  expect(targetLanguagesForSettings(settings)).toEqual(["zh", "en"]);
  expect(targetLanguagesForSettings({ ...settings, sourceLanguage: "zh" })).toHaveLength(20);
  expect(targetLanguagesForSettings({ ...settings, sourceLanguage: "zh_en" })).toEqual(["zh_en"]);
  expect(targetLanguageAfterSourceSwitch(settings, "zh_en")).toBe("zh_en");
  expect(targetLanguageAfterSourceSwitch({ ...settings, targetLanguage: "zh_en" }, "ja")).toBe("zh");
});


it("exposes all documented LiveTranslate text targets without changing old profiles", () => {
  const legacy = { id: "legacy", name: "Alibaba", provider: "alibabaCloud" as const, credentialState: "present" as const };
  expect(capabilitiesForProfile(legacy).sourceLanguages).toContain("en");
  const realtime = { ...legacy, alibabaRealtimeMode: "liveTranslate" as const, textTranslation: "deepLX" as const };
  expect(capabilitiesForProfile(realtime)).toEqual({ sourceLanguages: ["auto"], targetLanguages: ["original", ...languageCatalogs.alibabaRealtime.targetLanguages], translationModes: ["turbo"] });
});

it("uses the selected Qwen model catalog even when a previous native snapshot has the same profile ID", () => {
  const profile = { ...BASE_SETTINGS.profiles[0], qwenMtModel: "flash" as const };
  const settings = { ...BASE_SETTINGS, profiles: [profile], sourceLanguage: "no" as const,
    languageCapabilities: { profileId: profile.id, provider: profile.provider, textTranslation: "followService" as const,
      targetLanguage: "zh" as const, sourceLanguages: ["auto", "en"] as ("auto" | "en")[], targetLanguages: ["zh"] as "zh"[] } };
  expect(targetLanguagesForSettings(settings)).toContain("no");
  expect(sourceLanguagesForSettings(settings)).toContain("no");
  expect(capabilitiesForProfile(profile).targetLanguages).toHaveLength(81);
  expect(capabilitiesForProfile({ ...profile, qwenMtModel: "plus" }).targetLanguages).toEqual(capabilitiesForProfile(profile).targetLanguages);
  expect(targetLanguagesForSettings({ ...settings, sourceLanguage: "auto", profiles: [{ ...profile, qwenMtModel: "lite" }] })).not.toContain("no");
  const flash = qwenMt.match(/QWEN_MT_FLASH_LANGUAGE_CODES:[\s\S]*?= &\[([\s\S]*?)\];/)![1];
  const codes = [...flash.matchAll(/"([\w-]+)"/g)].map(match => match[1] === "nb" ? "no" : match[1]);
  expect(languageCatalogs.qwenMtFlash.targetLanguages).toEqual(codes.filter(code => (TARGET_LANGUAGE_CODES as readonly string[]).includes(code)));
});

it("keeps legacy xAI Voice separate from ASR + text and rejects a stale native mode catalog", () => {
  const profile = { id: "xai", name: "xAI", provider: "xAIRealtime", credentialState: "present" } as const;
  expect(capabilitiesForProfile(profile).targetLanguages).not.toContain("original");
  const asr = { ...profile, xaiSpeechMode: "asrMt" } as const;
  expect(capabilitiesForProfile(asr).sourceLanguages).toEqual(languageCatalogs.xAIStt.sourceLanguages);
  expect(capabilitiesForProfile(asr).sourceLanguages).toContain("yue");
  expect(capabilitiesForProfile(asr).sourceLanguages).not.toContain("bn");
  const codes = xaiStt.match(/pub const LANGUAGE_CODES: &\[&str\] = &\[([\s\S]*?)\];/)![1];
  expect(languageCatalogs.xAIStt.sourceLanguages).toEqual(["auto", ...Array.from(codes.matchAll(/"([^"]+)"/g), match => match[1])]);
  expect(capabilitiesForProfile(asr).targetLanguages).toEqual(["original", ...TARGET_LANGUAGE_CODES]);
  const settings = { profiles: [asr], activeProfileId: asr.id, sourceLanguage: "auto", targetLanguage: "zh",
    languageCapabilities: { profileId: asr.id, provider: asr.provider, textTranslation: "xAI", targetLanguage: "zh",
      xaiSpeechMode: "voice", sourceLanguages: ["auto"], targetLanguages: ["en"] } } satisfies Pick<SettingsSnapshot, "profiles" | "activeProfileId" | "sourceLanguage" | "targetLanguage" | "languageCapabilities">;
  expect(targetLanguagesForSettings(settings)).toContain("original");
  expect(targetLanguagesForSettings({ ...settings, languageCapabilities: { ...settings.languageCapabilities, xaiSpeechMode: "asrMt", targetLanguages: ["original", "zh"] } })).toEqual(["original", "zh"]);
});


it("combines xAI recognition with each independent route and makes followService original-only", () => {
  const profile = { id: "xai", name: "xAI", provider: "xAIRealtime", xaiSpeechMode: "asrMt", credentialState: "missing", speechCredentialState: "present", textCredentialState: "missing" } as const;
  expect(capabilitiesForProfile({ ...profile, textTranslation: "followService" }).targetLanguages).toEqual(["original"]);
  expect(capabilitiesForProfile({ ...profile, textTranslation: "deepL" }).targetLanguages).toEqual(["original", ...languageCatalogs.deepL.targetLanguages]);
  expect(capabilitiesForProfile({ ...profile, textTranslation: "deepL" }).sourceLanguages).toEqual(languageCatalogs.xAIStt.sourceLanguages.filter(code => code === "auto" || (languageCatalogs.deepL.sourceLanguages as readonly string[]).includes(code)));
  expect(capabilitiesForProfile({ ...profile, textTranslation: "deepL" }, "original").sourceLanguages).toEqual(languageCatalogs.xAIStt.sourceLanguages);
  expect(capabilitiesForProfile({ ...profile, textTranslation: "xAI" }).targetLanguages).toEqual(["original", ...TARGET_LANGUAGE_CODES]);
  expect(credentialStateForTarget(profile, "original")).toBe("present");
  expect(credentialStateForTarget(profile, "zh")).toBe("missing");
  expect(textTranslationForProfile({ ...profile, xaiSpeechMode: "voice", textTranslation: "deepL" })).toBe("followService");
});

it.each(["openAIRealtime", "googleGeminiLive", "azureOpenAIRealtime"] as const)("keeps %s integrated by default and derives independent ASR capabilities from its selected translator", provider => {
  const profile = { id: provider, name: provider, provider, credentialState: "missing", speechCredentialState: "present", textCredentialState: "missing", textTranslation: "deepL" } as const;
  expect(textTranslationForProfile(profile)).toBe("followService");
  expect(capabilitiesForProfile(profile)).toEqual(capabilitiesForProvider(provider));
  const asr = { ...profile, speechTranslationMode: "asrMt" } as const;
  const sources = (provider === "googleGeminiLive" ? languageCatalogs.googleGeminiASR : languageCatalogs.openAIASR).sourceLanguages;
  expect(capabilitiesForProfile(asr).sourceLanguages).toEqual(sources.filter(code => code === "auto" || (languageCatalogs.deepL.sourceLanguages as readonly string[]).includes(code)));
  expect(capabilitiesForProfile(asr).targetLanguages).toEqual(["original", ...languageCatalogs.deepL.targetLanguages]);
  expect(capabilitiesForProfile(asr, "original").sourceLanguages).toEqual(sources);
  expect(credentialStateForTarget(asr, "original")).toBe("present");
  expect(credentialStateForTarget(asr, "zh")).toBe("missing");
  expect(textTranslationForProfile({ ...asr, textTranslation: undefined })).toBe("openAICompatible");
  expect(capabilitiesForProfile({ ...asr, textTranslation: undefined }).targetLanguages).toEqual(["original", ...TARGET_LANGUAGE_CODES]);
  expect(capabilitiesForProfile({ ...asr, textTranslation: "followService" }).targetLanguages).toEqual(["original"]);
});

it("rejects stale native catalogs from a previous speech translation mode", () => {
  const profile = { id: "openai", name: "OpenAI", provider: "openAIRealtime", speechTranslationMode: "asrMt", textTranslation: "followService", credentialState: "present" } as const;
  const snapshot = { ...BASE_SETTINGS, profiles: [profile], activeProfileId: profile.id, targetLanguage: "original" as const,
    languageCapabilities: { profileId: profile.id, provider: profile.provider, textTranslation: "followService" as const, targetLanguage: "original" as const, sourceLanguages: ["auto"] as const, targetLanguages: ["zh"] as const } };
  expect(sourceLanguagesForSettings(snapshot)).toEqual(languageCatalogs.openAIASR.sourceLanguages);
  expect(targetLanguagesForSettings(snapshot)).toEqual(["original"]);
});

it("offers OpenRouter only the ISO-639-1 language codes its API accepts", () => {
  const capabilities = capabilitiesForProfile({ id: "openrouter", name: "OpenRouter", provider: "openRouter", credentialState: "missing" });
  expect(capabilities.sourceLanguages[0]).toBe("auto");
  expect(capabilities.sourceLanguages).toContain("en");
  expect(capabilities.sourceLanguages).toContain("zh");
  expect(capabilities.sourceLanguages).toContain("ja");
  expect(capabilities.sourceLanguages.every(code => code === "auto" || /^[a-z]{2}$/.test(code))).toBe(true);
  for (const omitted of ["en-US", "pt-BR", "zh_tw", "zh_en", "yue", "wuu", "ast"]) {
    expect(capabilities.sourceLanguages).not.toContain(omitted);
  }
});
