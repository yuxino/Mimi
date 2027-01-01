import { useLayoutEffect, useRef, useState } from "react";
import { sessionArchiveAudio, sessionHistoryAudio } from "../../../lib/ipc";
import { useStore } from "../../../lib/store";
import type { AudioSource } from "../../../lib/types";
import { readAudioSegment, type SessionAudioSegment } from "./sessionAudioSegment";

type AudioPacket = ReturnType<typeof readAudioSegment>;

interface SessionAudioPreviewContext {
  active: boolean;
  pageVisible: boolean;
  readerOpen: boolean;
  selectedId: string | null;
  audioSource: AudioSource | undefined;
  archiveRevision: number | undefined;
  recordAudio: boolean;
}

export function useSessionAudioPreview({
  active, pageVisible, readerOpen, selectedId, audioSource, archiveRevision, recordAudio,
}: SessionAudioPreviewContext) {
  const [segment, setSegment] = useState<SessionAudioSegment | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [readError, setReadError] = useState(false);
  const [loading, setLoading] = useState(false);
  const requestGeneration = useRef(0);
  const inFlight = useRef(false);
  const queued = useRef<(() => void) | null>(null);
  const objectUrl = useRef<string | null>(null);
  const prepared = useRef<{ offset: number; packet?: AudioPacket } | null>(null);
  const available = !active && pageVisible && readerOpen;
  const currentRecording = !selectedId && recordAudio;
  const [owner, setOwner] = useState({ available, selectedId, audioSource, currentRecording, archiveRevision });
  if (owner.available !== available || owner.selectedId !== selectedId || owner.audioSource !== audioSource
    || owner.currentRecording !== currentRecording || owner.archiveRevision !== archiveRevision) {
    setOwner({ available, selectedId, audioSource, currentRecording, archiveRevision });
    setSegment(null);
    setUrl(null);
    setReadError(false);
  }

  function retire(keepRead = false) {
    if (!keepRead) requestGeneration.current += 1;
    prepared.current = null;
    queued.current = null;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }

  useLayoutEffect(() => retire, [available, selectedId, audioSource, currentRecording, archiveRevision]);

  function clear() {
    retire();
    setSegment(null);
    setUrl(null);
    setReadError(false);
  }

  function present(packet: AudioPacket) {
    try {
      objectUrl.current = URL.createObjectURL(packet.blob);
      setSegment(packet.segment);
      setUrl(objectUrl.current);
    } catch { setReadError(true); }
  }

  function load(offset = 0, mode?: "prefetch") {
    if (!available || useStore.getState().session.isActive) return;
    if (mode === "prefetch") {
      // Keep one bounded Blob without a URL. A failed attempt stays marked
      // until the boundary so repeated timeupdate events cannot retry it.
      if (inFlight.current || prepared.current || !segment || !url
        || offset !== segment.offset + segment.length || offset >= segment.total) return;
      prepared.current = { offset };
    } else {
      const match = prepared.current?.offset === offset ? prepared.current : null;
      const reuse = !!match && inFlight.current;
      retire(reuse);
      setUrl(null);
      setReadError(false);
      if (segment) {
        // Retain the real duration and seek target through a read or retry.
        setSegment({ ...segment, offset, length: 0 });
        if (offset === segment.total) return; // End position has no PCM to read.
      }
      if (match?.packet) return present(match.packet);
      setLoading(true);
      if (reuse) return; // The same in-flight read now feeds the player.
    }
    const request = requestGeneration.current;
    const current = () => request === requestGeneration.current && !useStore.getState().session.isActive;
    async function read() {
      inFlight.current = true;
      try {
        // Start/stop can complete between polls. Pin even offset zero to the
        // displayed archive, while saved tracks remain bound to their id.
        const continuation = segment || archiveRevision !== undefined || (selectedId && offset > 0)
          ? [{ offset, revision: segment?.revision ?? archiveRevision ?? 0 }] as const : [] as const;
        const bytes = selectedId
          ? await sessionHistoryAudio(selectedId, audioSource, ...continuation)
          : await sessionArchiveAudio(audioSource, ...continuation);
        if (!current()) return;
        const packet = readAudioSegment(bytes, offset, segment, selectedId ? 0 : archiveRevision);
        if (prepared.current) prepared.current.packet = packet;
        else present(packet);
      } catch {
        if (current() && !prepared.current) setReadError(true);
      } finally {
        inFlight.current = false;
        const next = queued.current;
        queued.current = null;
        if (next && !useStore.getState().session.isActive) next();
        else setLoading(false);
      }
    }
    // IPC cannot be cancelled. Coalesce scrubbing to one outstanding transfer
    // and the latest target only, even if a previous owner is still draining.
    if (inFlight.current) queued.current = read;
    else void read();
  }

  return { url, segment, readError, loading, load, clear, archiveRevision };
}
