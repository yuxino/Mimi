export interface SessionAudioSegment {
  /** Offsets and sizes count PCM bytes only, excluding both headers. */
  offset: number;
  length: number;
  total: number;
  revision: number;
  bytesPerSecond: number;
}

const PREFIX = 8;
const HEADER = 44;
const MAX_PCM = 8 * 1024 * 1024;

/** The native reader returns two u32s followed by a standalone mono PCM WAV.
 * Never feed the IPC prefix, a partial sample or a different track to media. */
export function readAudioSegment(
  bytes: ArrayBuffer, offset: number, previous: SessionAudioSegment | null, expectedRevision: number | undefined,
) {
  const length = bytes.byteLength - PREFIX - HEADER;
  if (length <= 0 || length > MAX_PCM || length % 2) throw new Error("Invalid segment size");
  const prefix = new DataView(bytes);
  const total = prefix.getUint32(0, true);
  const revision = prefix.getUint32(4, true);
  const wav = new DataView(bytes, PREFIX, HEADER);
  const rate = wav.getUint32(24, true);
  const bytesPerSecond = rate * 2;
  if (total % 2 || offset + length > total || (expectedRevision !== undefined && revision !== expectedRevision)
    || (previous && (previous.total !== total || previous.revision !== revision || previous.bytesPerSecond !== bytesPerSecond))) {
    throw new Error("Recording changed");
  }
  const tag = (at: number, text: string) => [...text].every((letter, i) => wav.getUint8(at + i) === letter.charCodeAt(0));
  if (!tag(0, "RIFF") || !tag(8, "WAVEfmt ") || !tag(36, "data")
    || wav.getUint32(4, true) !== length + 36 || wav.getUint32(16, true) !== 16
    || wav.getUint16(20, true) !== 1 || wav.getUint16(22, true) !== 1
    || (rate !== 16_000 && rate !== 24_000) || wav.getUint32(28, true) !== bytesPerSecond
    || wav.getUint16(32, true) !== 2 || wav.getUint16(34, true) !== 16 || wav.getUint32(40, true) !== length) {
    throw new Error("Invalid recording format");
  }
  return {
    segment: { offset, length, total, revision, bytesPerSecond },
    blob: new Blob([new Uint8Array(bytes, PREFIX)], { type: "audio/wav" }),
  };
}
