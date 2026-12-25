import type { SessionAudioTrack, SessionHistoryItem } from "../../../lib/types";

export function trackDuration(track?: SessionAudioTrack): number | null {
  if (!track || (track.sampleRate !== 16_000 && track.sampleRate !== 24_000)
    || !Number.isInteger(track.pcmBytes) || track.pcmBytes <= 0
    || track.pcmBytes > 1024 ** 3 || track.pcmBytes % 2 !== 0) return null;
  return track.pcmBytes / (track.sampleRate * 2);
}

export function timeLabel(value: number, hours: boolean) {
  const seconds = Math.floor(Math.max(0, value));
  const pad = (value: number) => value.toString().padStart(2, "0");
  const clock = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
  return hours ? `${pad(Math.floor(seconds / 3600))}:${clock}` : clock;
}

export function recordingSize(bytes: number, language: string) {
  const unit = bytes >= 1024 ** 2 ? "MiB" : bytes >= 1024 ? "KiB" : "B";
  const divisor = unit === "MiB" ? 1024 ** 2 : unit === "KiB" ? 1024 : 1;
  return `${new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(bytes / divisor)} ${unit}`;
}

/** Older native responses lack metadata. An explicit empty array means
 * the files exist but did not pass validation, not that they are playable. */
export function unreadableSources(item: SessionHistoryItem) {
  const tracks = item.audioTracks;
  if (!tracks) return [];
  return (item.audioSources ?? []).filter(source => !tracks.some(track => track.source === source));
}
