import { applicationAudioError } from "../audio/applicationAudio";
import { audioInputErrorMessage } from "../audio/audioInput";
import { audioSourceErrorMessage } from "../audio/windowsAudioSource";
import { I18N } from "../i18n";
import { isSessionQuotaError, sessionActionErrorMessage, sessionErrorSettingsTarget } from "../providers/connectionDiagnostics";
import { credentialStateForTarget } from "../providers/providerCapabilities";
import type { SettingsNavigationTarget } from "../ipc";
import type { SettingsSnapshot } from "../types";

/**
 * Map a session status label through the same allowlist the settings and
 * control surfaces use. Unknown text, including provider bodies, becomes the
 * generic localized subtitle error instead of being shown verbatim.
 */
export function localizedSessionStatusMessage(message: string): string {
  return sessionActionErrorMessage(message, I18N.settings.sessionError);
}

/** Only call with an already-safe localized message from selectSessionErrorMessage.
 * Older error adapters use complete local sentences: retain the first reason and
 * leave its following recovery instructions in the detailed panel. Never parse
 * arbitrary provider/native text here, and never truncate at a character count.
 */
export function localizedSessionErrorSummary(localizedMessage: string): string {
  const boundary = /[。！？]|[.!?](?=\s|$)/u.exec(localizedMessage);
  return boundary ? localizedMessage.slice(0, boundary.index + 1) : localizedMessage;
}

/** Only offers a manual action. Never start a session on render or after a save. */
export function sessionErrorRecovery(error: string | null,
  settings: Pick<SettingsSnapshot, "profiles" | "activeProfileId" | "targetLanguage">,
): { target: SettingsNavigationTarget | null; requiresConfiguration: boolean } {
  // A lost input is independent of service credentials. Opening a source
  // editor or refreshing its list must never implicitly restart capture.
  if (error && (applicationAudioError(error) || audioInputErrorMessage(error) || audioSourceErrorMessage(error))) {
    return { target: "voice", requiresConfiguration: false };
  }
  const target = sessionErrorSettingsTarget(error);
  if (!error || target === "voice" || target === "appleSpeechResources") {
    return { target, requiresConfiguration: target !== null };
  }
  const profile = settings.profiles.find(item => item.id === settings.activeProfileId);
  const ready = credentialStateForTarget(profile, settings.targetLanguage) === "present";
  if (isSessionQuotaError(error) || !ready) {
    return { target: profile ? "activeProfile" : "service", requiresConfiguration: !ready };
  }
  if (profile && target === "service" && (error === "provider_model_unavailable" || error === "custom_speech_model_invalid")) {
    return { target: "activeProfile", requiresConfiguration: true };
  }
  return { target, requiresConfiguration: target !== null };
}

export function sessionErrorSettingsLabel(target: SettingsNavigationTarget | null | undefined, audioInput = false) {
  if (target === "voice" && audioInput) return I18N.settings.audioInputTitle;
  if (target === "appleSpeechResources") return I18N.settings.appleSpeechOpenResources;
  if (target === "activeProfile") return I18N.overlay.openCurrentProfile;
  if (target === "service") return I18N.settings.configureService;
  return undefined;
}
