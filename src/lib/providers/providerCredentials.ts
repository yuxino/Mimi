import type {
  ProviderCredentialsInput,
  ServiceProfile,
  TextTranslation,
  ServiceProvider,
  SpeechTranslationMode,
} from "../types";
import { isChatCompletionsTranslation, isCustomSpeechProvider, isIndependentAsrProfile, textTranslationForProfile } from "./providerCapabilities";

/** Dedicated desktop OpenRouter recognition uses the official HTTP transcription API. */
export const OPENROUTER_SPEECH_ENDPOINT = "https://openrouter.ai/api/v1";
export const OPENROUTER_SPEECH_MODEL = "openai/whisper-1";

export type CredentialFieldName =
  | "asrApiKey"
  | "token"
  | "apiKey"
  | "endpoint"
  | "model"
  | "deployment"
  | "transcriptionDeployment"
  | "appId"
  | "secretId"
  | "secretKey"
  | "appKey";

export type CredentialDraft = Record<CredentialFieldName, string>;

export function emptyCredentialDraft(): CredentialDraft {
  return {
    asrApiKey: "",
    token: "",
    apiKey: "",
    endpoint: "",
    model: "",
    deployment: "",
    transcriptionDeployment: "",
    appId: "",
    secretId: "",
    secretKey: "",
    appKey: "",
  };
}

export function credentialFieldsForProvider(
  provider: ServiceProvider,
  speechTranslationMode?: SpeechTranslationMode,
): readonly CredentialFieldName[] {
  switch (provider) {
    case "appleSpeech":
      return [];
    case "customDashScopeASR":
    case "customOpenAIASR":
    case "customOpenAIHttpASR":
    case "openRouter":
      return ["endpoint", "model", "apiKey"];
    case "deepLX":
      return ["asrApiKey", "endpoint", "token"];
    case "azureOpenAIRealtime":
      return [
        "endpoint",
        ...(speechTranslationMode === "asrMt" ? [] : ["deployment" as const]),
        "transcriptionDeployment",
        "apiKey",
      ];
    case "tencentCloud":
      return ["appId", "secretId", "secretKey"];
    case "baiduTranslate":
      return ["appId", "appKey"];
    default:
      return ["apiKey"];
  }
}

export function buildProviderCredentials(
  provider: ServiceProvider,
  draft: CredentialDraft,
  speechTranslationMode?: SpeechTranslationMode,
): ProviderCredentialsInput | null {
  return buildProviderInput(provider, draft, [], speechTranslationMode);
}

/** Empty saved secret slots are resolved natively for a temporary check. */
export function buildProviderProbeCredentials(
  provider: ServiceProvider,
  draft: CredentialDraft,
  savedFields: readonly string[] = [],
  speechTranslationMode?: SpeechTranslationMode,
): ProviderCredentialsInput | null {
  return buildProviderInput(provider, draft, savedFields, speechTranslationMode);
}

function buildProviderInput(provider: ServiceProvider, draft: CredentialDraft, savedFields: readonly string[], speechTranslationMode?: SpeechTranslationMode): ProviderCredentialsInput | null {
  if (provider === "appleSpeech") return null;
  const values = Object.fromEntries(
    Object.entries(draft).map(([key, value]) => [key, value.trim()]),
  ) as CredentialDraft;
  if (provider === "openRouter") {
    if (!values.model) return null;
    if (!values.apiKey && !savedFields.includes("apiKey")) return null;
    return { kind: "customSpeech", endpoint: OPENROUTER_SPEECH_ENDPOINT, model: values.model, apiKey: values.apiKey };
  }
  if (
    credentialFieldsForProvider(provider, speechTranslationMode).some(
      (field) =>
        field !== "token" &&
        !(provider === "customOpenAIHttpASR" && field === "apiKey") &&
        !values[field] &&
        !savedFields.includes(field),
    )
  ) {
    return null;
  }

  switch (provider) {
    case "customDashScopeASR":
    case "customOpenAIASR":
    case "customOpenAIHttpASR":
      return { kind: "customSpeech", endpoint: values.endpoint, model: values.model, apiKey: values.apiKey };
    case "deepLX":
      return { kind: "deepLX", asrApiKey: values.asrApiKey, endpoint: values.endpoint, token: values.token };
    case "azureOpenAIRealtime":
      return {
        kind: "azureOpenAI",
        endpoint: values.endpoint,
        deployment: values.deployment,
        transcriptionDeployment: values.transcriptionDeployment,
        apiKey: values.apiKey,
      };
    case "tencentCloud":
      return {
        kind: "tencentCloud",
        appId: values.appId,
        secretId: values.secretId,
        secretKey: values.secretKey,
      };
    case "baiduTranslate":
      return {
        kind: "baiduTranslate",
        appId: values.appId,
        appKey: values.appKey,
      };
    default:
      return { kind: "apiKey", apiKey: values.apiKey };
  }
}

export const CHATMOCK_DEFAULT_ENDPOINT = "http://127.0.0.1:8000/v1";

/** Independent destinations cannot read or submit a recognition key. */
export function buildTextTranslationCredentials(profile: ServiceProfile, draft: CredentialDraft, translation: TextTranslation, clearToken = false, hasSavedDestination?: boolean): ProviderCredentialsInput | null {
  const custom = isIndependentAsrProfile(profile);
  if (!custom && profile.provider !== "alibabaCloud" && profile.provider !== "deepLX") return null;
  if (!custom && !draft.apiKey.trim() && (profile.speechCredentialState ?? profile.credentialState) !== "present") return null;
  const savedTranslation = textTranslationForProfile(profile);
  const keepsSavedDestination = hasSavedDestination ?? ((custom ? profile.textCredentialState : profile.credentialState) === "present" && translation === savedTranslation);
  if (translation === "deepLX" && !draft.endpoint.trim() && !keepsSavedDestination) return null;
  if (translation === "deepL" && !draft.token.trim() && !keepsSavedDestination) return null;
  if (translation === "xAI" && !keepsSavedDestination && (!draft.token.trim() || !draft.model.trim())) return null;
  if (isChatCompletionsTranslation(translation) && !keepsSavedDestination && (!draft.endpoint.trim() || !draft.model.trim())) return null;
  return {
    kind: "alibabaTranslation",
    apiKey: custom ? "" : draft.apiKey.trim(),
    textTranslation: translation,
    endpoint: translation === "deepLX" || isChatCompletionsTranslation(translation) ? draft.endpoint.trim() : "",
    token: translation === "followService" || translation === "apple" || (isChatCompletionsTranslation(translation) && clearToken) ? "" : draft.token.trim(),
    model: isChatCompletionsTranslation(translation) || translation === "xAI" ? draft.model.trim() : "",
    ...(isChatCompletionsTranslation(translation) && clearToken ? { clearToken: true } : {}),
  };
}

export interface CustomHttpAsrPreset {
  readonly id: string;
  readonly label: string;
  readonly endpoint: string;
  readonly model: string;
  readonly local?: boolean;
}

export const CUSTOM_HTTP_ASR_PRESETS: readonly CustomHttpAsrPreset[] = [
  {
    id: "groq",
    label: "Groq",
    endpoint: "https://api.groq.com/openai/v1",
    model: "whisper-large-v3-turbo",
  },
  {
    id: "siliconflow",
    label: "SiliconFlow",
    endpoint: "https://api.siliconflow.cn/v1",
    model: "FunAudioLLM/SenseVoiceSmall",
  },
  {
    id: "openai",
    label: "OpenAI",
    endpoint: "https://api.openai.com/v1",
    model: "gpt-4o-mini-transcribe",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    endpoint: "https://openrouter.ai/api/v1",
    model: "openai/whisper-1",
  },
  {
    id: "fasterWhisperLocal",
    label: "Faster-Whisper (Local)",
    endpoint: "http://127.0.0.1:8000/v1",
    model: "whisper-1",
    local: true,
  },
];

export function customSpeechEndpointIsLoopback(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}

export function customSpeechRequiresApiKey(provider: ServiceProvider, endpoint: string): boolean {
  if (provider === "openRouter") return true;
  if (provider === "customOpenAIHttpASR") return false;
  if (endpoint.trim() && customSpeechEndpointIsLoopback(endpoint)) return false;
  return true;
}

export function buildCustomSpeechCredentials(profile: ServiceProfile, draft: Pick<CredentialDraft, "endpoint" | "model" | "apiKey">): ProviderCredentialsInput | null {
  if (!isCustomSpeechProvider(profile.provider)) return null;
  const model = draft.model.trim(), apiKey = draft.apiKey.trim();
  const saved = profile.speechCredentialState === "present";
  if (profile.provider === "openRouter") {
    if (!saved && (!model || !apiKey)) return null;
    if (saved && !model && !apiKey) return null;
    return { kind: "customSpeech", endpoint: OPENROUTER_SPEECH_ENDPOINT, model, apiKey };
  }
  const endpoint = draft.endpoint.trim();
  const needsKey = customSpeechRequiresApiKey(profile.provider, endpoint);
  if ((!saved && (!endpoint || !model || (needsKey && !apiKey))) || (endpoint && (!model || (needsKey && !apiKey)))) return null;
  if (saved && !endpoint && !model && !apiKey) return null;
  return { kind: "customSpeech", endpoint, model, apiKey };
}

/** A full credential-free WebSocket URL; plaintext is restricted to loopback. */
export function customSpeechEndpointIsValid(value: string): boolean {
  if (new TextEncoder().encode(value).length > 2048 || Array.from(value).some(char => { const code = char.codePointAt(0)!; return code < 32 || (code >= 127 && code <= 159); })) return false;
  try {
    const url = new URL(value.trim());
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return (url.protocol === "wss:" || (url.protocol === "ws:" && local)) && !!url.hostname &&
      !url.username && !url.password && !value.includes("?") && !value.includes("#");
  } catch { return false; }
}

export function customSpeechEndpointIsValidForProvider(provider: ServiceProvider, value: string): boolean {
  return provider === "customOpenAIHttpASR" || provider === "openRouter"
    ? deepLXEndpointIsValid(value)
    : customSpeechEndpointIsValid(value);
}

/** Mirrors native text translation endpoint safety checks before credential I/O. */
export function deepLXEndpointIsValid(value: string): boolean {
  if (new TextEncoder().encode(value).length > 2048 || Array.from(value).some((char) => { const code = char.codePointAt(0)!; return code < 32 || (code >= 127 && code <= 159); })) return false;
  try {
    const url = new URL(value.trim());
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return (url.protocol === "https:" || (url.protocol === "http:" && local)) &&
      !!url.hostname && !url.username && !url.password && !value.includes("?") && !value.includes("#");
  } catch {
    return false;
  }
}

export function openAICompatibleModelIsValid(value: string): boolean {
  return !!value.trim() && new TextEncoder().encode(value).length <= 256 &&
    !Array.from(value).some((char) => { const code = char.codePointAt(0)!; return code < 32 || (code >= 127 && code <= 159); });
}
