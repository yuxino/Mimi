import languageCatalogs from "../../../shared/provider-language-catalogs.json";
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
// OpenRouter's `language` parameter only accepts ISO-639-1 two-letter codes.
// Hide regional, three-letter, and mixed-language catalog values that the
// OpenRouter request serializer would silently omit.
const OPENROUTER_RECOGNITION_SOURCES: readonly SourceLanguage[] = [
  "auto",
  ...SOURCE_LANGUAGE_CODES.filter((code) => /^[a-z]{2}$/.test(code)),
];
const OPENROUTER_SCRIBE_RECOGNITION_SOURCES: readonly SourceLanguage[] = [
  "auto",
  "zh", "en", "ja", "ko", "vi", "th", "id", "ms", "tl", "hi", "ar", "fr", "de", "es", "pt", "ru", "it", "nl",
  "sv", "da", "fi", "no", "el", "pl", "cs", "hu", "ro", "bg", "hr", "sk", "af", "ca", "he", "tr", "uk", "fa",
  "bn", "ta", "te", "ml", "mr", "gu", "kn", "pa", "ur", "sw", "zh_tw", "en-GB", "en-US",
];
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

export type ServiceProviderGroupId = "cloud" | "local" | "moreCloud" | "custom";

export interface ServiceProviderGroup {
  readonly id: ServiceProviderGroupId;
  readonly providers: readonly ServiceProvider[];
}

const CLOUD_SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  "openAIRealtime",
  "googleGeminiLive",
  "xAIRealtime",
  "openRouter",
  "openRouterRealtime",
  "openRouterRealtimeAsr",
  "azureOpenAIRealtime",
];

const MORE_CLOUD_SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  "alibabaCloud",
  "volcanoEngine",
  "tencentCloud",
  "baiduTranslate",
];

const CUSTOM_SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  "customOpenAIHttpASR",
  "customOpenAIASR",
  "customDashScopeASR",
];

export const SERVICE_PROVIDERS: readonly ServiceProvider[] = [
  ...CLOUD_SERVICE_PROVIDERS,
  "appleSpeech",
  ...MORE_CLOUD_SERVICE_PROVIDERS,
  ...CUSTOM_SERVICE_PROVIDERS,
];

/** Present services in one international-first order across every UI language. */
export function serviceProviderGroups(
  options?: { includeAppleSpeech?: boolean },
): readonly ServiceProviderGroup[] {
  const local: ServiceProviderGroup[] = options?.includeAppleSpeech
    ? [{ id: "local", providers: ["appleSpeech"] }]
    : [];
  return [
    // Realtime is selected inside OpenRouter, but remains a distinct saved provider.
    { id: "cloud", providers: CLOUD_SERVICE_PROVIDERS.filter(provider => provider !== "openRouterRealtime" && provider !== "openRouterRealtimeAsr") },
    ...local,
    { id: "moreCloud", providers: MORE_CLOUD_SERVICE_PROVIDERS },
    { id: "custom", providers: CUSTOM_SERVICE_PROVIDERS },
  ];
}

const PROVIDER_CAPABILITIES: Readonly<
  Record<ServiceProvider, ProviderCapabilities>
> = {
  appleSpeech: { sourceLanguages: [], targetLanguages: ["original"], translationModes: ["turbo"] },
  customDashScopeASR: { sourceLanguages: CUSTOM_CONFIGURABLE_SOURCES, targetLanguages: ["original"], translationModes: ["turbo"] },
  customOpenAIASR: { sourceLanguages: CUSTOM_CONFIGURABLE_SOURCES, targetLanguages: ["original"], translationModes: ["turbo"] },
  customOpenAIHttpASR: { sourceLanguages: CUSTOM_CONFIGURABLE_SOURCES, targetLanguages: ["original"], translationModes: ["turbo"] },
  openRouter: { sourceLanguages: OPENROUTER_RECOGNITION_SOURCES, targetLanguages: ["original"], translationModes: ["turbo"] },
  openRouterRealtime: { sourceLanguages: ["auto"], targetLanguages: OPENAI_TRANSLATION_TARGETS, translationModes: ["turbo"] },
  openRouterRealtimeAsr: { sourceLanguages: OPENROUTER_SCRIBE_RECOGNITION_SOURCES, targetLanguages: ["original"], translationModes: ["turbo"] },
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

export function missingAlibabaEndpoint(profile: ServiceProfile): boolean {
  return usesAlibabaRealtime(profile) && !profile.alibabaWorkspaceId?.trim() && !profile.speechEndpointOverride?.trim();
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

export type SpeechModelOverrideSlot = "translation" | "recognition";

export interface ActiveSpeechModelConfig {
  slot: SpeechModelOverrideSlot;
  defaultModel: string;
  overrideModel: string;
}

export const DEFAULT_SPEECH_TRANSLATION_MODELS: Readonly<Partial<Record<ServiceProvider, string>>> = {
  googleGeminiLive: "gemini-4-live-translate",
  openAIRealtime: "gpt-realtime-translate",
  openRouterRealtime: "x-ai/grok-voice",
  alibabaCloud: "qwen3.8-livetranslate-flash-realtime",
  xAIRealtime: "grok-voice-latest",
  tencentCloud: "hunyuan-translation-lite",
};

export const DEFAULT_SPEECH_RECOGNITION_MODELS: Readonly<Partial<Record<ServiceProvider, string>>> = {
  googleGeminiLive: "gemini-3.5-transcribe-live",
  openAIRealtime: "gpt-live-transcribe",
  alibabaCloud: "qwen-audio-3.0-asr-flash-streaming",
  deepLX: "qwen-audio-3.0-asr-flash-streaming",
  xAIRealtime: "grok-voice-transcribe-2.0",
  openRouterRealtimeAsr: "elevenlabs/scribe-v3-live",
};

export const DEFAULT_SPEECH_SOURCE_TRANSCRIPTION_MODELS: Readonly<Partial<Record<ServiceProvider, string>>> = {
  openAIRealtime: "gpt-realtime-whisper",
  xAIRealtime: "grok-transcribe",
};

export function defaultQwenMtModelName(model?: ServiceProfile["qwenMtModel"]): string {
  if (model === "flash") return "qwen-mt-flash";
  if (model === "plus") return "qwen-mt-plus";
  return "qwen-mt-lite";
}

const SPEECH_MODEL_OVERRIDE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const NAMESPACED_SPEECH_MODEL_OVERRIDE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$/;

export function isValidSpeechModelOverride(value: string, allowNamespaced = false): boolean {
  const trimmed = value.trim();
  return trimmed.length === 0 || (allowNamespaced ? NAMESPACED_SPEECH_MODEL_OVERRIDE_PATTERN : SPEECH_MODEL_OVERRIDE_PATTERN).test(trimmed);
}

export const DEFAULT_SPEECH_ENDPOINT_BASES: Readonly<Partial<Record<ServiceProvider, string>>> = {
  openAIRealtime: "https://api.openai.com/v1",
  googleGeminiLive: "https://generativelanguage.googleapis.com",
  xAIRealtime: "https://api.x.ai/v1",
  alibabaCloud: "https://dashscope.aliyuncs.com",
  deepLX: "https://dashscope.aliyuncs.com",
};

export function defaultSpeechEndpointBase(provider: ServiceProvider): string | null {
  return DEFAULT_SPEECH_ENDPOINT_BASES[provider] ?? null;
}

export function isValidSpeechEndpointOverride(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length === 0) return true;
  if (
    new TextEncoder().encode(trimmed).length > 2048 ||
    Array.from(trimmed).some((char) => {
      const code = char.codePointAt(0)!;
      return code < 32 || (code >= 127 && code <= 159);
    })
  ) {
    return false;
  }
  try {
    const url = new URL(trimmed);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    const schemeOk =
      url.protocol === "https:" ||
      url.protocol === "wss:" ||
      ((url.protocol === "http:" || url.protocol === "ws:") && local);
    return (
      schemeOk &&
      !!url.hostname &&
      !url.username &&
      !url.password &&
      !trimmed.includes("?") &&
      !trimmed.includes("#")
    );
  } catch {
    return false;
  }
}

/** Resolve the editable built-in speech model slot for a profile's active mode. */
export function activeSpeechModelConfig(profile: ServiceProfile): ActiveSpeechModelConfig | null {
  const usesRecognitionSlot =
    usesBuiltinAsr(profile) ||
    usesXaiAsr(profile) ||
    profile.provider === "deepLX" ||
    (profile.provider === "alibabaCloud" && !usesAlibabaRealtime(profile));
  if (usesRecognitionSlot) {
    const defaultModel = DEFAULT_SPEECH_RECOGNITION_MODELS[profile.provider];
    if (!defaultModel) return null;
    return {
      slot: "recognition",
      defaultModel,
      overrideModel: profile.speechModelOverrides?.recognition?.trim() ?? "",
    };
  }
  const defaultModel = DEFAULT_SPEECH_TRANSLATION_MODELS[profile.provider];
  if (!defaultModel) return null;
  return {
    slot: "translation",
    defaultModel,
    overrideModel: profile.speechModelOverrides?.translation?.trim() ?? "",
  };
}

/** Resolve the editable simultaneous-session source transcription sub-model, if supported. */
export function activeSpeechSourceTranscriptionConfig(
  profile: ServiceProfile,
): { defaultModel: string; overrideModel: string } | null {
  if (usesBuiltinAsr(profile) || usesXaiAsr(profile)) return null;
  const defaultModel = DEFAULT_SPEECH_SOURCE_TRANSCRIPTION_MODELS[profile.provider];
  if (!defaultModel) return null;
  return {
    defaultModel,
    overrideModel: profile.speechModelOverrides?.sourceTranscription?.trim() ?? "",
  };
}

const PROVIDERS_WITH_MODEL_CATALOG: ReadonlySet<ServiceProvider> = new Set([
  "openAIRealtime",
  "googleGeminiLive",
  "xAIRealtime",
  "alibabaCloud",
  "deepLX",
  "openRouterRealtime",
]);

/** Built-in speech providers whose model override field can pull a live list. */
export function supportsProviderModelCatalog(provider: ServiceProvider): boolean {
  return PROVIDERS_WITH_MODEL_CATALOG.has(provider);
}

export function textTranslationForProfile(profile: ServiceProfile): TextTranslation {
  if (profile.provider === "openRouterRealtime" || usesAlibabaRealtime(profile) || (profile.provider === "xAIRealtime" && !usesXaiAsr(profile)) || (supportsSpeechTranslationMode(profile.provider) && !usesBuiltinAsr(profile))) return "followService";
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
  return (
    provider === "customDashScopeASR" ||
    provider === "customOpenAIASR" ||
    provider === "customOpenAIHttpASR" ||
    provider === "openRouter"
  );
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
  return provider === "appleSpeech" || provider === "openRouterRealtimeAsr" || isCustomSpeechProvider(provider);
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
