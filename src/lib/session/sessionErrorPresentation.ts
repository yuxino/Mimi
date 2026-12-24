import { applicationAudioError } from "../audio/applicationAudio";
import { audioInputErrorMessage } from "../audio/audioInput";
import { audioSourceErrorMessage } from "../audio/windowsAudioSource";
import { I18N } from "../i18n";
import { credentialErrorMessage, isSessionQuotaError, sessionErrorSettingsTarget } from "../providers/connectionDiagnostics";
import { credentialStateForTarget } from "../providers/providerCapabilities";
import type { SettingsNavigationTarget } from "../ipc";
import type { SettingsSnapshot } from "../types";
import { audio3ErrorMessage } from "../providers/audio3Errors";

/**
 * Map a session status label through the same allowlist the settings and
 * control surfaces use. Unknown text, including provider bodies, becomes the
 * generic localized subtitle error instead of being shown verbatim.
 */
export function localizedSessionStatusMessage(message: string): string {
  return credentialErrorMessage(message)
    ?? applicationAudioError(message)
    ?? audioInputErrorMessage(message)
    ?? audioSourceErrorMessage(message)
    ?? audio3ErrorMessage(message)
    ?? I18N.settings.sessionError;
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
  const target = sessionErrorSettingsTarget(error);
  if (!error || target === "voice" || target === "appleSpeechResources") {
    return { target, requiresConfiguration: target !== null };
  }
  const profile = settings.profiles.find(item => item.id === settings.activeProfileId);
  const ready = credentialStateForTarget(profile, settings.targetLanguage) === "present";
  if (isSessionQuotaError(error) || !ready) {
    return { target: profile ? "activeProfile" : "service", requiresConfiguration: !ready };
  }
  return { target, requiresConfiguration: target !== null };
}

export function sessionErrorSettingsLabel(target: SettingsNavigationTarget | null | undefined) {
  if (target === "appleSpeechResources") return I18N.settings.appleSpeechOpenResources;
  if (target === "activeProfile") return I18N.overlay.openCurrentProfile;
  if (target === "service") return I18N.settings.configureService;
  return undefined;
}
