import { applicationAudioError } from "../audio/applicationAudio";
import { audioInputErrorMessage } from "../audio/audioInput";
import { audioSourceErrorMessage } from "../audio/windowsAudioSource";
import { I18N } from "../i18n";
import { credentialErrorMessage } from "../providers/connectionDiagnostics";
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
