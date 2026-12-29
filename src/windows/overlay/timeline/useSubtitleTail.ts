import { useMemo } from "react";
import type { SessionStateEvent, SettingsSnapshot, SubtitleSnapshot } from "../../../lib/types";
import { subtitleStreamKey, useStableText } from "./animation";
import { visibleLiveSubtitles, type LiveTail } from "./overlayModel";
import { formatGeminiTranscriptForDisplay } from "./geminiTranscriptDisplay";

type TranslationSignals = Pick<SessionStateEvent, "detectedLanguage" | "isTranslationPending" | "isTranslationTimedOut">;

function useDisplayText(text: string, streamingProvider: boolean): string {
  return useMemo(() => streamingProvider ? formatGeminiTranscriptForDisplay(text) : text,
    [text, streamingProvider]);
}

/** Every input has its own stabilization state; another input cannot replace it. */
export function useSubtitleTail(subtitles: SubtitleSnapshot, settings: SettingsSnapshot,
  signals: TranslationSignals, running: boolean, atomicProvider: boolean, sourceIdentity: string,
  streamingProvider = false): LiveTail {
  const previews = useMemo(() => visibleLiveSubtitles(subtitles, settings, signals.detectedLanguage,
    signals.isTranslationPending, signals.isTranslationTimedOut,
    atomicProvider && subtitles.previewPair !== undefined),
  [subtitles, settings, signals.detectedLanguage, signals.isTranslationPending, signals.isTranslationTimedOut, atomicProvider]);
  const source = previews.find(preview => preview.kind === "source");
  const translation = previews.find(preview => preview.kind === "translation");
  const latestCommittedAt = subtitles.history.at(-1)?.createdAt ?? null;
  // A delayed draft must never borrow a direction from its replacement.
  const sourceLanguage = source?.language;
  const translationLanguage = translation?.language;
  const streamIdentity = `${sourceIdentity}:${streamingProvider}`;
  const displaySource = useDisplayText(source?.text ?? "", streamingProvider);
  const displayTranslation = useDisplayText(translation?.text ?? "", streamingProvider);
  const showFirstFromEmpty = subtitles.history.length === 0 && !subtitles.displayPairFinal;
  const sourceText = useStableText(displaySource, source === undefined || source.isFinal || source.isStable ? 0 : 180, 750,
    `${streamIdentity}:${sourceLanguage ?? "auto"}:${subtitleStreamKey(settings.subtitleDisplayMode, "source", source?.utteranceId, latestCommittedAt)}`, showFirstFromEmpty);
  // Continuous output transcription is already translated. Keep a short
  // coalescing window with a non-resetting maximum, independent of source
  // activity and the backend's durable confirmation heuristic.
  const translationText = useStableText(displayTranslation, translation === undefined || translation.isFinal || translation.isStable ? 0 : streamingProvider ? 100 : 400,
    streamingProvider ? 250 : 1_500,
    `${streamIdentity}:${translationLanguage ?? "auto"}:${subtitleStreamKey(settings.subtitleDisplayMode, "translation", translation?.utteranceId, latestCommittedAt)}`, showFirstFromEmpty);
  const isStreaming = running && ((source !== undefined && !source.isFinal && !source.isStable) ||
    (translation !== undefined && !translation.isFinal && !translation.isStable));
  return useMemo(() => ({ source: sourceText || null, translation: translationText || null,
    ...(sourceLanguage || translationLanguage ? { languages: { source: sourceLanguage, translation: translationLanguage } } : {}),
    utteranceId: source?.utteranceId ?? translation?.utteranceId, isStreaming }),
  [sourceText, translationText, sourceLanguage, translationLanguage, source?.utteranceId, translation?.utteranceId, isStreaming]);
}
