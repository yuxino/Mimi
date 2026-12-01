import languageCatalogs from "../../../shared/provider-language-catalogs.json";
import type { ResolvedUiLanguage } from "../i18n";
import {
  AUDIO3_RECOGNITION_LANGUAGE_CODES,
  QWEN_MT_LITE_TRANSLATION_LANGUAGE_CODES,
  SOURCE_LANGUAGE_CODES,
  TARGET_LANGUAGE_CODES,
  TRANSLATION_MODE_CASES,
  type ProviderCapabilities,
  type CredentialState,
  type ServiceProfile,
  type ServiceProvider,
  type SettingsSnapshot,
  type SourceLanguage,
  type TargetLanguage,
  type TextTranslation,
  type TranslationMode,
} from "../types";

type LanguageSettings = Pick<SettingsSnapshot, "profiles" | "activeProfileId"> &
  Partial<Pick<SettingsSnapshot, "targetLanguage" | "languageCapabilities">>;

const LITE_LANGUAGE_CODES = new Set<string>(QWEN_MT_LITE_TRANSLATION_LANGUAGE_CODES);
// Protocol values Mimi can encode. This is not any custom endpoint's model catalog.
const CUSTOM_CONFIGURABLE_SOURCES: readonly SourceLanguage[] = ["auto", ...SOURCE_LANGUAGE_CODES];
const ALIBABA_RECOGNITION_SOURCES: readonly SourceLanguage[] = ["auto", ...AUDIO3_RECOGNITION_LANGUAGE_CODES];
const ALIBABA_TRANSLATION_SOURCES: readonly SourceLanguage[] = [
  "auto", ...AUDIO3_RECOGNITION_LANGUAGE_CODES.filter((code) => LITE_LANGUAGE_CODES.has(code)),
];
export const OPENAI_TRANSLATION_TARGETS = languageCatalogs.openAIRealtime.targetLanguages as readonly TargetLanguage[];
export const GEMINI_TRANSLATION_TARGETS = languageCatalogs.googleGeminiLive.targetLanguages as readonly TargetLanguage[];
export const OPENAI_ASR_RECOGNITION_SOURCES = languageCatalogs.openAIASR.sourceLanguages as readonly SourceLanguage[];
export const GEMINI_ASR_RECOGNITION_SOURCES = languageCatalogs.googleGeminiASR.sourceLanguages as readonly SourceLanguage[];
export const XAI_STT_RECOGNITION_SOURCES = languageCatalogs.xAIStt.sourceLanguages as readonly SourceLanguage[];
export const XAI_RECOGNITION_SOURCES = languageCatalogs.xAIRealtime.sourceLanguages as readonly SourceLanguage[];
const ALIBABA_TARGETS: readonly TargetLanguage[] = ["original", ...QWEN_MT_LITE_TRANSLATION_LANGUAGE_CODES];
const CUSTOM_CONFIGURABLE_TARGETS: readonly TargetLanguage[] = ["original", ...TARGET_LANGUAGE_CODES];
const SOURCE_CODES = new Set<string>(CUSTOM_CONFIGURABLE_SOURCES);
const TARGET_CODES = new Set<string>(CUSTOM_CONFIGURABLE_TARGETS);

export function textTranslationSourceLanguages(route: "deepL" | "deepLX"): readonly SourceLanguage[] {
  return ["auto", ...languageCatalogs[route].sourceLanguages as SourceLanguage[]];
}

function textTranslationTargetLanguages(route: "deepL" | "deepLX", original: boolean): readonly TargetLanguage[] {
  return [...(original ? ["original" as const] : []), ...languageCatalogs[route].targetLanguages as TargetLanguage[]];
}

function intersectTranslationSources(sources: readonly SourceLanguage[], route: "deepL" | "deepLX"): readonly SourceLanguage[] {
  const supported = textTranslationSourceLanguages(route);
  return sources.filter(source => supported.includes(source));
}

export type ServiceProviderGroupId = "global" | "local" | "chinaMainland" | "custom";

export interface ServiceProviderGroup {
  readonly id: ServiceProviderGroupId;
  readonly providers: readonly ServiceProvider[];
}

const GLOBAL_SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  "openAIRealtime",
  "googleGeminiLive",
  "xAIRealtime",
  "azureOpenAIRealtime",
];

const ZH_GLOBAL_SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  "googleGeminiLive",
  "openAIRealtime",
  "xAIRealtime",
  "azureOpenAIRealtime",
];

const CHINA_MAINLAND_SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  "alibabaCloud",
  "volcanoEngine",
  "tencentCloud",
  "baiduTranslate",
];

const GLOBAL_CUSTOM_SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  "customOpenAIASR",
  "customDashScopeASR",
];

const ZH_CUSTOM_SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  "customDashScopeASR",
  "customOpenAIASR",
];

export const SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  ...GLOBAL_SERVICE_PROVIDERS,
  "appleSpeech",
  ...CHINA_MAINLAND_SERVICE_PROVIDERS,
  ...GLOBAL_CUSTOM_SERVICE_PROVIDERS,
];

/** Present region-bound services separately and order built-ins for the active UI language. */
export function serviceProviderGroups(
  language: ResolvedUiLanguage,
  options?: { includeAppleSpeech?: boolean },
): readonly ServiceProviderGroup[] {
  const includeApple = options?.includeAppleSpeech ?? false;
  const local: ServiceProviderGroup[] = includeApple
    ? [{ id: "local", providers: ["appleSpeech"] }]
    : [];
  if (language === "zh") {
    return [
      { id: "chinaMainland", providers: CHINA_MAINLAND_SERVICE_PROVIDERS },
      { id: "global", providers: ZH_GLOBAL_SERVICE_PROVIDERS },
      ...local,
      { id: "custom", providers: ZH_CUSTOM_SERVICE_PROVIDERS },
    ];
  }
  return [
    { id: "global", providers: GLOBAL_SERVICE_PROVIDERS },
    ...local,
    { id: "chinaMainland", providers: CHINA_MAINLAND_SERVICE_PROVIDERS },
    { id: "custom", providers: GLOBAL_CUSTOM_SERVICE_PROVIDERS },
  ];
}

const PROVIDER_CAPABILITIES: Readonly<
  Record<ServiceProvider, ProviderCapabilities>
> = {
  appleSpeech: { sourceLanguages: [], targetLanguages: ["original"], translationModes: ["turbo"] },
  customDashScopeASR: { sourceLanguages: CUSTOM_CONFIGURABLE_SOURCES, targetLanguages: ["original"], translationModes: ["turbo"] },
  customOpenAIASR: { sourceLanguages: CUSTOM_CONFIGURABLE_SOURCES, targetLanguages: ["original"], translationModes: ["turbo"] },
  deepLX: { sourceLanguages: intersectTranslationSources(ALIBABA_RECOGNITION_SOURCES, "deepLX"), targetLanguages: textTranslationTargetLanguages("deepLX", false), translationModes: ["turbo"] },
  alibabaCloud: {
    sourceLanguages: ALIBABA_TRANSLATION_SOURCES,
    targetLanguages: ALIBABA_TARGETS,
    translationModes: TRANSLATION_MODE_CASES,
  },
  openAIRealtime: {
    sourceLanguages: ["auto"],
    targetLanguages: OPENAI_TRANSLATION_TARGETS,
    translationModes: ["turbo"],
  },
  googleGeminiLive: {
    sourceLanguages: ["auto"],
    targetLanguages: GEMINI_TRANSLATION_TARGETS,
    translationModes: ["turbo"],
  },
  azureOpenAIRealtime: {
    sourceLanguages: ["auto"],
    targetLanguages: OPENAI_TRANSLATION_TARGETS,
    translationModes: ["turbo"],
  },
  volcanoEngine: {
    sourceLanguages: languageCatalogs.volcanoEngine.sourceLanguages as SourceLanguage[],
    targetLanguages: languageCatalogs.volcanoEngine.targetLanguages as TargetLanguage[],
    translationModes: ["turbo"],
  },
  tencentCloud: {
    sourceLanguages: languageCatalogs.tencentCloud.sourceLanguages as SourceLanguage[],
    targetLanguages: languageCatalogs.tencentCloud.targetLanguages as TargetLanguage[],
    translationModes: ["turbo"],
  },
  baiduTranslate: {
    sourceLanguages: languageCatalogs.baiduTranslate.sourceLanguages as SourceLanguage[],
    targetLanguages: languageCatalogs.baiduTranslate.targetLanguages as TargetLanguage[],
    translationModes: ["turbo"],
  },
  xAIRealtime: {
    sourceLanguages: XAI_RECOGNITION_SOURCES,
    targetLanguages: languageCatalogs.xAIRealtime.targetLanguages as TargetLanguage[],
    translationModes: ["turbo"],
  },
};

export function capabilitiesForProvider(
  provider: ServiceProvider,
): ProviderCapabilities {
  return PROVIDER_CAPABILITIES[provider];
}

export function activeServiceProfile(
  settings: Pick<SettingsSnapshot, "profiles" | "activeProfileId">,
): ServiceProfile | undefined {
  return settings.profiles.find(
    (profile) => profile.id === settings.activeProfileId,
  );
}

export function usesAlibabaRealtime(profile: ServiceProfile): boolean {
  return profile.provider === "alibabaCloud" && profile.alibabaRealtimeMode === "liveTranslate";
}

export function usesXaiAsr(profile: ServiceProfile): boolean {
  return profile.provider === "xAIRealtime" && profile.xaiSpeechMode === "asrMt";
}

export function supportsSpeechTranslationMode(provider: ServiceProvider): boolean {
  return provider === "openAIRealtime" || provider === "googleGeminiLive" || provider === "azureOpenAIRealtime";
}

export function usesBuiltinAsr(profile: ServiceProfile): boolean {
  return supportsSpeechTranslationMode(profile.provider) && profile.speechTranslationMode === "asrMt";
}

export function textTranslationForProfile(profile: ServiceProfile): TextTranslation {
  if (usesAlibabaRealtime(profile) || (profile.provider === "xAIRealtime" && !usesXaiAsr(profile)) || (supportsSpeechTranslationMode(profile.provider) && !usesBuiltinAsr(profile))) return "followService";
  return profile.textTranslation ?? (usesXaiAsr(profile) ? "xAI" : usesBuiltinAsr(profile) ? "openAICompatible" : profile.provider === "deepLX" ? "deepLX" : "followService");
}

export function isChatCompletionsTranslation(translation: TextTranslation): translation is "openAICompatible" | "chatMock" {
  return translation === "openAICompatible" || translation === "chatMock";
}

export function isLanguageModelTranslation(translation: TextTranslation): translation is "openAICompatible" | "chatMock" | "xAI" {
  return isChatCompletionsTranslation(translation) || translation === "xAI";
}

export function isIndependentAsrProfile(profile: ServiceProfile): boolean {
  return isStandaloneAsrProvider(profile.provider) || usesXaiAsr(profile) || usesBuiltinAsr(profile);
}

export function isCustomSpeechProvider(provider: ServiceProvider): boolean {
  return provider === "customDashScopeASR" || provider === "customOpenAIASR";
}

function independentRecognitionCapabilities(profile: ServiceProfile): ProviderCapabilities {
  const sourceLanguages = usesXaiAsr(profile) ? XAI_STT_RECOGNITION_SOURCES
    : usesBuiltinAsr(profile) ? profile.provider === "googleGeminiLive" ? GEMINI_ASR_RECOGNITION_SOURCES : OPENAI_ASR_RECOGNITION_SOURCES
      : capabilitiesForProvider(profile.provider).sourceLanguages;
  return { sourceLanguages, targetLanguages: ["original"], translationModes: ["turbo"] };
}

/** User declarations only narrow encodable options; they never certify model support. */
function declaredCustomSources(profile: ServiceProfile, sources: readonly SourceLanguage[]): readonly SourceLanguage[] {
  if (!isCustomSpeechProvider(profile.provider)) return sources;
  const declared = profile.customSpeechSourceLanguages;
  return sources.filter(source => source === "auto" || declared == null || declared.includes(source));
}

export function isStandaloneAsrProvider(provider: ServiceProvider): boolean {
  return provider === "appleSpeech" || isCustomSpeechProvider(provider);
}

export function credentialStateForTarget(profile: ServiceProfile | undefined, target: TargetLanguage): CredentialState {
  return profile && isIndependentAsrProfile(profile) && target === "original"
    ? profile.speechCredentialState ?? profile.credentialState : profile?.credentialState ?? "missing";
}

export function effectiveProviderForProfile(profile: ServiceProfile): ServiceProvider {
  if (profile.provider !== "alibabaCloud" && profile.provider !== "deepLX") return profile.provider;
  return textTranslationForProfile(profile) === "deepLX" ? "deepLX" : "alibabaCloud";
}

/** Local fallback for older snapshots and inactive-profile details. Routes keep independent ranges. */
export function capabilitiesForProfile(
  profile: ServiceProfile,
  targetLanguage: TargetLanguage = "zh",
): ProviderCapabilities {
  if (usesAlibabaRealtime(profile)) return { sourceLanguages: ["auto"], targetLanguages: ["original", ...languageCatalogs.alibabaRealtime.targetLanguages as TargetLanguage[]], translationModes: ["turbo"] };
  if (textTranslationForProfile(profile) === "apple" && (isIndependentAsrProfile(profile) || ["alibabaCloud", "deepLX"].includes(profile.provider))) {
    // Only the native runtime can certify Apple's catalog. An unavailable or
    // not-yet-loaded catalog must not borrow a cloud provider's language list.
    return {
      sourceLanguages: targetLanguage === "original" ? declaredCustomSources(profile, isIndependentAsrProfile(profile) ? independentRecognitionCapabilities(profile).sourceLanguages : ALIBABA_RECOGNITION_SOURCES) : [],
      targetLanguages: ["original"],
      translationModes: ["turbo"],
    };
  }
  if (isIndependentAsrProfile(profile)) {
    const capabilities = independentRecognitionCapabilities(profile);
    const route = textTranslationForProfile(profile);
    if (route === "deepL" || route === "deepLX") {
      return {
        ...capabilities,
        sourceLanguages: declaredCustomSources(
          profile,
          targetLanguage === "original"
            ? capabilities.sourceLanguages
            : intersectTranslationSources(capabilities.sourceLanguages, route),
        ),
        targetLanguages: textTranslationTargetLanguages(route, true),
      };
    }
    return {
      ...capabilities,
      sourceLanguages: declaredCustomSources(profile, capabilities.sourceLanguages),
      targetLanguages: isLanguageModelTranslation(route) ? CUSTOM_CONFIGURABLE_TARGETS : capabilities.targetLanguages,
    };
  }
  if (profile.provider !== "alibabaCloud" && profile.provider !== "deepLX") {
    return capabilitiesForProvider(profile.provider);
  }
  const route = textTranslationForProfile(profile);
  if (isLanguageModelTranslation(route)) return { sourceLanguages: ALIBABA_RECOGNITION_SOURCES, targetLanguages: CUSTOM_CONFIGURABLE_TARGETS, translationModes: TRANSLATION_MODE_CASES };
  if (route === "deepL") return { sourceLanguages: targetLanguage === "original" ? ALIBABA_RECOGNITION_SOURCES : intersectTranslationSources(ALIBABA_RECOGNITION_SOURCES, route), targetLanguages: textTranslationTargetLanguages(route, true), translationModes: TRANSLATION_MODE_CASES };
  if (route === "deepLX") return PROVIDER_CAPABILITIES.deepLX;
  if (profile.qwenMtModel === "flash" || profile.qwenMtModel === "plus") return { sourceLanguages: ALIBABA_RECOGNITION_SOURCES, targetLanguages: ["original", ...languageCatalogs.qwenMtFlash.targetLanguages as TargetLanguage[]], translationModes: TRANSLATION_MODE_CASES };
  const capabilities = PROVIDER_CAPABILITIES.alibabaCloud;
  return targetLanguage === "original"
    ? { ...capabilities, sourceLanguages: ALIBABA_RECOGNITION_SOURCES }
    : capabilities;
}

function capabilitiesForSettings(
  settings: LanguageSettings,
): ProviderCapabilities {
  const profile = activeServiceProfile(settings);
  const target = settings.targetLanguage ?? "zh";
  const fallback = profile
    ? capabilitiesForProfile(profile, target)
    : target === "original"
      ? { ...PROVIDER_CAPABILITIES.alibabaCloud, sourceLanguages: ALIBABA_RECOGNITION_SOURCES }
      : PROVIDER_CAPABILITIES.alibabaCloud;
  // The experimental route has a deliberately fixed catalog. Do not reuse
  // an ASR + MT snapshot stamped before the mode switch.
  if (profile && usesAlibabaRealtime(profile)) return fallback;
  const native = settings.languageCapabilities;
  // A profile can retain its ID while changing providers or text destinations.
  // Never borrow options stamped for a different route/target or stale profile.
  // Apple needs a native catalog even for custom recognition. A declaration
  // stamp prevents an old catalog overriding a newly edited recognition list.
  const appleTranslation = profile && textTranslationForProfile(profile) === "apple";
  const customStampMatches = profile && JSON.stringify(native?.customSpeechSourceLanguages ?? null) === JSON.stringify(profile.customSpeechSourceLanguages ?? null);
  if (
    profile && (!isCustomSpeechProvider(profile.provider) || (appleTranslation && customStampMatches)) && native &&
    native.profileId === profile.id &&
    native.provider === profile.provider &&
    native.textTranslation === textTranslationForProfile(profile) &&
    native.targetLanguage === target &&
    (profile.provider !== "xAIRealtime" || (native.xaiSpeechMode ?? "voice") === (profile.xaiSpeechMode ?? "voice")) &&
    (!supportsSpeechTranslationMode(profile.provider) || (native.speechTranslationMode ?? "simultaneous") === (profile.speechTranslationMode ?? "simultaneous")) &&
    (profile.provider !== "alibabaCloud" || textTranslationForProfile(profile) !== "followService" || (native.qwenMtModel ?? "lite") === (profile.qwenMtModel ?? "lite")) &&
    Array.isArray(native.sourceLanguages) && (profile.provider === "appleSpeech" || appleTranslation || native.sourceLanguages.length > 0) &&
    Array.isArray(native.targetLanguages) && native.targetLanguages.length > 0 &&
    native.sourceLanguages.every((code) => SOURCE_CODES.has(code) && ((profile.provider !== "appleSpeech" && (!appleTranslation || target === "original")) || code !== "auto")) &&
    native.targetLanguages.every((code) => TARGET_CODES.has(code))
  ) {
    return {
      sourceLanguages: declaredCustomSources(profile, [...new Set(native.sourceLanguages)]),
      targetLanguages: [...new Set(native.targetLanguages)],
      translationModes: fallback.translationModes,
    };
  }
  return fallback;
}

export function sourceLanguagesForSettings(
  settings: LanguageSettings,
): readonly SourceLanguage[] {
  return capabilitiesForSettings(settings).sourceLanguages;
}

export function targetLanguagesForSettings(
  settings: LanguageSettings & Pick<SettingsSnapshot, "sourceLanguage">,
): readonly TargetLanguage[] {
  const targetLanguages = capabilitiesForSettings(settings).targetLanguages;
  const provider = activeServiceProfile(settings)?.provider;
  if (provider === "tencentCloud" || provider === "volcanoEngine") {
    const pairs: Readonly<Record<string, readonly string[]>> = languageCatalogs[provider].targetsBySource;
    const supported = pairs[settings.sourceLanguage];
    return supported ? supported as readonly TargetLanguage[] : targetLanguages;
  }
  if (
    settings.sourceLanguage === "auto" ||
    targetLanguages.includes("original")
  ) {
    return targetLanguages;
  }
  return targetLanguages.filter(
    (target) => !sourceMatchesTarget(settings.sourceLanguage, target),
  );
}

function sourceMatchesTarget(
  source: SourceLanguage,
  target: TargetLanguage,
): boolean {
  return source === target;
}

export function targetLanguageAfterSourceSwitch(
  settings: Pick<
    SettingsSnapshot,
    | "profiles"
    | "activeProfileId"
    | "sourceLanguage"
    | "targetLanguage"
  >,
  sourceLanguage: SourceLanguage,
): TargetLanguage {
  const targets = targetLanguagesForSettings({ ...settings, sourceLanguage });
  return targets.includes(settings.targetLanguage)
    ? settings.targetLanguage
    : targets[0] ?? settings.targetLanguage;
}

export function translationModesForSettings(
  settings: Pick<
    SettingsSnapshot,
    "profiles" | "activeProfileId" | "sourceLanguage"
  >,
): readonly TranslationMode[] {
  return capabilitiesForSettings(settings).translationModes;
}

export function subtitlePreferencesChanged(
  before: Pick<
    SettingsSnapshot,
    "sourceLanguage" | "targetLanguage" | "translationMode"
  >,
  after: Pick<
    SettingsSnapshot,
    "sourceLanguage" | "targetLanguage" | "translationMode"
  >,
): boolean {
  return (
    before.sourceLanguage !== after.sourceLanguage ||
    before.targetLanguage !== after.targetLanguage ||
    before.translationMode !== after.translationMode
  );
}
