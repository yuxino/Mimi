import { useCallback, useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "../../../components/Icon";
import type { SessionAudioTrack } from "../../../lib/types";
import { timeLabel, trackDuration } from "./audioTrackInfo";
import type { SessionAudioSegment } from "./sessionAudioSegment";
import "./session-audio-player.css";

const PLAY_START_TIMEOUT_MS = 10_000;
const PREFETCH_SECONDS = 2;

export interface SessionAudioPlayerLabels {
  play: string;
  pause: string;
  loading: string;
  retry: string;
  seek: string;
  playFailed: string;
  ready: string;
  label: string;
}

export interface SessionAudioPlayerProps {
  src: string | null;
  segment?: SessionAudioSegment | null;
  track?: SessionAudioTrack;
  loading: boolean;
  readError: boolean;
  disabled: boolean;
  onLoad: (offset?: number, mode?: "prefetch") => void;
  sourceControl?: ReactNode;
  labels: SessionAudioPlayerLabels;
}

/** The parent owns the bounded file read and object URL. Key this component by
 * session/source so an unloaded play request cannot transfer to another track. */
export function SessionAudioPlayer({ src, segment, track, loading, readError, disabled, onLoad, sourceControl, labels }: SessionAudioPlayerProps) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const requested = useRef(false);
  const attempt = useRef(0);
  const pending = useRef(false);
  const playAllowed = useRef(false);
  const playTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [resuming, setResuming] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [starting, setStarting] = useState(false);
  const [playError, setPlayError] = useState(false);
  const [mediaDuration, setMediaDuration] = useState<number | null>(null);
  const [localTime, setLocalTime] = useState(0);
  const dragging = useRef<number | null>(null);
  const [previewTime, setPreviewTime] = useState<number | null>(null);
  const duration = segment ? segment.total / segment.bytesPerSecond : trackDuration(track) ?? mediaDuration;
  const seekDisabled = disabled || duration === null || (loading && !segment);
  const nextOffset = segment && segment.offset + segment.length < segment.total
    ? segment.offset + segment.length : null;
  const position = segment
    ? (segment.offset + Math.min(segment.length, Math.round(localTime * segment.bytesPerSecond))) / segment.bytesPerSecond
    : localTime;
  const [renderedOwner, setRenderedOwner] = useState({ src, disabled, readError });
  if (renderedOwner.src !== src || renderedOwner.disabled !== disabled || renderedOwner.readError !== readError) {
    setRenderedOwner({ src, disabled, readError });
    if (renderedOwner.src !== src) {
      setPlaying(false);
      setStarting(false);
      setPlayError(false);
      setLocalTime(0);
      setMediaDuration(null);
    }
    if (src || disabled || readError) setResuming(false);
    if (disabled || readError) {
      setPlaying(false);
      setStarting(false);
    }
  }

  const clearPlayTimer = useCallback(() => {
    if (playTimer.current !== null) clearTimeout(playTimer.current);
    playTimer.current = null;
  }, []);

  const attachAudio = useCallback((element: HTMLAudioElement | null) => {
    const previous = audio.current;
    audio.current = element;
    if (previous && previous !== element) {
      attempt.current += 1;
      pending.current = false;
      playAllowed.current = false;
      clearPlayTimer();
      // Releasing a Blob URL or removing the node does not stop its buffer.
      previous.pause();
      previous.removeAttribute("src");
      previous.load();
    }
    // StrictMode can detach and reattach this same DOM node without writing its
    // props again. Restore the source removed by the symmetric release above.
    if (element && src && element.getAttribute("src") !== src) element.setAttribute("src", src);
  }, [clearPlayTimer, src]);

  useEffect(() => {
    if (!disabled && !readError) return;
    requested.current = false;
    attempt.current += 1;
    pending.current = false;
    playAllowed.current = false;
    clearPlayTimer();
    audio.current?.pause();
  }, [clearPlayTimer, disabled, readError]);

  function updateTime(element: HTMLAudioElement, advancing = false) {
    if (element !== audio.current || !src) return;
    const length = segment ? segment.length / segment.bytesPerSecond
      : Number.isFinite(element.duration) && element.duration > 0 ? element.duration : null;
    const current = Number.isFinite(element.currentTime) ? Math.max(0, element.currentTime) : 0;
    setMediaDuration(length);
    setLocalTime(length === null ? 0 : Math.min(current, length));
    if (advancing && playing && playAllowed.current && dragging.current === null && !element.seeking && nextOffset !== null
      && length !== null && current > 0 && current < length && length - current <= PREFETCH_SECONDS) {
      onLoad(nextOffset, "prefetch");
    }
  }

  const start = useCallback((element: HTMLAudioElement) => {
    if (disabled || !src || element !== audio.current || !requested.current || pending.current) return;
    requested.current = false;
    pending.current = true;
    playAllowed.current = true;
    const currentAttempt = ++attempt.current;
    setStarting(true);
    setPlayError(false);
    const current = () => currentAttempt === attempt.current && element === audio.current;
    const failed = () => {
      if (!current()) return;
      clearPlayTimer();
      attempt.current += 1;
      pending.current = false;
      playAllowed.current = false;
      setStarting(false);
      setPlaying(false);
      setPlayError(true);
      element.pause();
    };
    // A native media promise can remain pending without an error event. Return
    // control to the same retry action and reject any late playback afterward.
    playTimer.current = setTimeout(failed, PLAY_START_TIMEOUT_MS);
    try {
      // A browser may reject an attempt made after the IPC read. Keep the same
      // button retryable; never claim playback from the click alone.
      void Promise.resolve(element.play()).then(() => {
        if (!current()) return;
        clearPlayTimer();
        pending.current = false;
        setStarting(false);
      }, failed);
    } catch { failed(); }
  }, [clearPlayTimer, disabled, src]);

  useEffect(() => {
    // WKWebView may defer metadata until play() initiates loading. The user's
    // request survives the IPC read, so do not make playback wait for preload.
    // Let this commit finish its StrictMode ref replay before consuming it.
    const element = audio.current;
    if (element) queueMicrotask(() => start(element));
  }, [start]);

  function jump(offset: number, resume: boolean) {
    requested.current = resume;
    setResuming(resume);
    setPlayError(false);
    onLoad(offset);
  }

  const canPauseRead = loading && resuming && !!segment;
  function togglePlayback() {
    if (disabled || pending.current) return;
    if (canPauseRead) {
      requested.current = false;
      setResuming(false);
      return;
    }
    if (loading) return;
    const element = audio.current;
    if (playing && element) {
      requested.current = false;
      attempt.current += 1;
      playAllowed.current = false;
      clearPlayTimer();
      setPlaying(false);
      if (element.ended && segment) setLocalTime(segment.length / segment.bytesPerSecond);
      element.pause();
      return;
    }
    if (!src) {
      if (segment) {
        jump(segment.offset === segment.total ? 0 : segment.offset, true);
        return;
      }
      if (requested.current && !readError) return;
      requested.current = true;
      setPlayError(false);
      try {
        const offset = track ? 2 * Math.round(position * track.sampleRate) : 0;
        if (track && offset > 0 && offset < track.pcmBytes) onLoad(offset);
        else onLoad();
      } catch {
        requested.current = false;
        setPlayError(true);
      }
      return;
    }
    if (!element) return;
    requested.current = true;
    setPlayError(false);
    if (element.ended && nextOffset !== null) {
      jump(nextOffset, true);
      return;
    }
    if (element.ended || (duration !== null && position >= duration)) {
      if (segment?.offset) {
        jump(0, true);
        return;
      }
      element.currentTime = 0;
      setLocalTime(0);
    }
    if (element.error) element.load();
    start(element);
  }

  function seek(next: number) {
    const element = audio.current;
    if (seekDisabled || !element || duration === null || !Number.isFinite(next)) return;
    let clamped = Math.min(duration, Math.max(0, next));
    if (segment) {
      const offset = 2 * Math.round(clamped * segment.bytesPerSecond / 2);
      if (!src || offset < segment.offset || offset >= segment.offset + segment.length) {
        jump(offset, offset < segment.total && (playAllowed.current || requested.current));
        return;
      }
      clamped = (offset - segment.offset) / segment.bytesPerSecond;
    }
    // A saved recording's duration can be known before the first play. Merely
    // moving its slider must not fetch audio or start playback.
    if (src) element.currentTime = clamped;
    setLocalTime(clamped);
  }

  // Native range controls may release the pointer outside the slider. Let
  // the browser own the thumb and commit only once for the initiating pointer.
  const endDrag = useEffectEvent((event?: PointerEvent) => {
    if (dragging.current === null || (event && event.pointerId !== dragging.current)) return;
    dragging.current = null;
    setPreviewTime(null);
    if (event?.type === "pointerup" && previewTime !== null) seek(previewTime);
  });
  useEffect(() => {
    const release = (event: PointerEvent) => endDrag(event);
    const cancel = () => endDrag();
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointercancel", release, true);
      window.removeEventListener("blur", cancel);
    };
  }, []);

  function seekByKey(event: KeyboardEvent<HTMLInputElement>) {
    if (seekDisabled || duration === null || event.altKey || event.metaKey || event.ctrlKey || dragging.current !== null) return;
    const step = duration >= 60 ? 5 : 1;
    let target: number;
    switch (event.key) {
      case "Home": target = 0; break;
      case "End": target = duration; break;
      case "PageUp": target = position + 60; break;
      case "PageDown": target = position - 60; break;
      case "ArrowUp": target = position + step; break;
      case "ArrowDown": target = position - step; break;
      case "ArrowRight":
      case "ArrowLeft": {
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        target = position + ((event.key === "ArrowRight") !== rtl ? step : -step);
        break;
      }
      default: return;
    }
    event.preventDefault();
    seek(target);
  }

  const failed = readError || playError;
  const busy = (loading && !canPauseRead) || starting;
  const showPause = playing || canPauseRead;
  const buttonLabel = busy ? labels.loading : failed ? labels.retry : showPause ? labels.pause : labels.play;
  const hours = duration !== null && duration >= 3600;
  const time = `${timeLabel(previewTime ?? position, hours)} / ${duration === null ? "—:—" : timeLabel(duration, hours)}`;

  return (
    <div className="session-audio-player" role="group" aria-label={labels.label}>
      <audio key={src ?? "unloaded"} hidden ref={attachAudio} src={src ?? undefined} preload="metadata"
        onLoadedMetadata={event => { updateTime(event.currentTarget); start(event.currentTarget); }}
        onDurationChange={event => updateTime(event.currentTarget)}
        onTimeUpdate={event => updateTime(event.currentTarget, true)}
        onPlaying={event => {
          if (event.currentTarget !== audio.current) return;
          if (disabled || !playAllowed.current) { event.currentTarget.pause(); return; }
          clearPlayTimer();
          attempt.current += 1;
          pending.current = false;
          setStarting(false);
          setPlaying(true);
          setPlayError(false);
        }}
        onPause={event => {
          // Native playback dispatches pause before ended at a WAV boundary.
          if (event.currentTarget !== audio.current || event.currentTarget.ended) return;
          clearPlayTimer();
          requested.current = false;
          attempt.current += 1;
          pending.current = false;
          playAllowed.current = false;
          setStarting(false);
          setPlaying(false);
        }}
        onEnded={event => {
          if (event.currentTarget !== audio.current || !playAllowed.current) return;
          if (nextOffset !== null) {
            jump(nextOffset, true);
            return;
          }
          requested.current = false;
          attempt.current += 1;
          pending.current = false;
          playAllowed.current = false;
          clearPlayTimer();
          setPlaying(false);
          setStarting(false);
          if (segment) setLocalTime(segment.length / segment.bytesPerSecond);
          else updateTime(event.currentTarget);
        }}
        onError={event => {
          if (event.currentTarget !== audio.current) return;
          requested.current = false;
          attempt.current += 1;
          pending.current = false;
          playAllowed.current = false;
          clearPlayTimer();
          setStarting(false);
          setPlaying(false);
          setPlayError(true);
        }}
      />
      <button type="button" className="session-audio-player__toggle" disabled={disabled || busy}
        aria-label={buttonLabel} title={buttonLabel} aria-busy={loading || starting} onClick={togglePlayback}>
        {busy ? <span className="session-audio-player__spinner" aria-hidden="true" /> : <Icon name={showPause ? "pause" : "play"} />}
      </button>
      <div className="session-audio-player__timeline">
        <input type="range" min={0} max={duration ?? 0} step="any" value={previewTime ?? position}
          disabled={seekDisabled} aria-label={labels.seek} aria-valuetext={time}
          onPointerDown={event => {
            if (event.button === 0 && dragging.current === null) dragging.current = event.pointerId;
          }}
          onKeyDown={seekByKey}
          onChange={event => {
            const next = Number(event.currentTarget.value);
            if (dragging.current !== null) setPreviewTime(next);
            else seek(next);
          }} />
        <output className="session-audio-player__time" aria-live="off">{time}</output>
      </div>
      {sourceControl && <div className="session-audio-player__source">{sourceControl}</div>}
      {failed && <p className="session-audio-player__error" role="status">{labels.playFailed}</p>}
      {!failed && <span className="settings-sr-only" role="status">{loading || starting ? labels.loading : src && !playing ? labels.ready : ""}</span>}
    </div>
  );
}
