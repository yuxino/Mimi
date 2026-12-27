import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { capturePresentation, captureStatusForSource, captureSwitchCopy, sameCaptureStatus, type CaptureStatus } from "../../../lib/audio/captureStatus";
import { audioInputErrorMessage } from "../../../lib/audio/audioInput";
import { applicationAudioError } from "../../../lib/audio/applicationAudio";
import { audioSourceErrorMessage } from "../../../lib/audio/windowsAudioSource";
import { isTauri } from "../../../lib/ipc";
import { selectSessionErrorCode, useStore } from "../../../lib/store";
import { Icon } from "../../../components/Icon";
import { ApplicationAudioPicker } from "../../../components/audio/ApplicationAudioPicker";
import { effectiveUiLanguage, I18N } from "../../../lib/i18n";
import type { AudioInput, AudioSource } from "../../../lib/types";
import { SettingsHelp } from "../../settings/feedback/SettingsHelp";

// Match the native send pipeline's two-second activity window.
const STATUS_TTL_MS = 2_000;
const POLL_MS = 1_000;
const SOURCES: AudioSource[] = ["system", "microphone"];

/** Only the expanded panel polls for observations. Device details stay in help. */
export function CaptureStatusRow({ disabled = false, busy = false, onBusyChange }: {
  disabled?: boolean;
  busy?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const id = useId();
  // A confirmed disappearance invalidates system observations, including
  // reads still in flight. The microphone keeps its independent evidence.
  const [presence, setPresence] = useState({ missing: false });
  const presenceRef = useRef(presence);
  const onMissingChange = useCallback((missing: boolean) => {
    presenceRef.current = { missing };
    setPresence(presenceRef.current);
  }, []);
  const [snapshot, setSnapshot] = useState<{ stamp: object; presence: object; value: CaptureStatus | null } | null>(null);
  const [pending, setPending] = useState(false);
  const [targetPending, setTargetPending] = useState(false);
  useEffect(() => {
    onBusyChange?.(pending || targetPending);
    return () => onBusyChange?.(false);
  }, [pending, targetPending, onBusyChange]);
  const [operationError, setOperationError] = useState<{ text: string; stamp?: object } | null>(null);
  const switching = useRef(false);
  const disposed = useRef(false);
  const ready = useStore(state => state.initializationStatus === "ready");
  const active = useStore(state => state.session.isActive);
  const paused = useStore(state => state.session.isPaused);
  const kind = useStore(state => state.session.status.kind);
  const missingMessageShown = useStore(state => selectSessionErrorCode(state) === "application_audio_unavailable");
  const input = useStore(state => state.settings.audioInput) ?? "system";
  const microphoneAvailable = useStore(state => state.settings.microphoneInputAvailable === true);
  const target = useStore(state => state.settings.systemAudioTarget);
  const switchAudioInput = useStore(state => state.switchAudioInput);
  const targetId = target?.kind === "application" ? target.id : null;
  const outputId = useStore(state => state.settings.windowsAudioSource);
  const stamp = useMemo(() => ({ input, targetId, outputId, kind, active, paused }),
    [input, targetId, outputId, kind, active, paused]);
  useEffect(() => {
    disposed.current = false;
    return () => { disposed.current = true; };
  }, []);
  useEffect(() => {
    if (!isTauri) return;
    let disposed = false;
    let previous: CaptureStatus | null = null;
    let lastPresence = presenceRef.current;
    let timer: ReturnType<typeof setTimeout>;
    const expire = () => {
      if (disposed) return;
      previous = null;
      setSnapshot({ stamp, presence: presenceRef.current, value: null });
    };
    // Expire independently of IPC completion. Tauri reads are not cancellable,
    // so wait for settlement before polling again instead of racing new reads.
    let expiry = setTimeout(expire, STATUS_TTL_MS);
    const refresh = async () => {
      const started = Date.now();
      const atStart = presenceRef.current;
      try {
        const value = await invoke<CaptureStatus>("capture_status");
        if (disposed) return;
        const age = Date.now() - started;
        clearTimeout(expiry);
        if (age < 0 || age >= STATUS_TTL_MS) {
          expire();
        } else {
          expiry = setTimeout(expire, STATUS_TTL_MS - age);
          if (lastPresence !== atStart || !sameCaptureStatus(previous, value)) {
            lastPresence = atStart;
            previous = value;
            setSnapshot({ stamp, presence: atStart, value });
          }
        }
      } catch {
        if (disposed) return;
        previous = null;
        if (Date.now() - started >= STATUS_TTL_MS) expire();
        else setSnapshot(null);
      }
      timer = setTimeout(() => void refresh(), POLL_MS);
    };
    void refresh();
    return () => { disposed = true; clearTimeout(timer); clearTimeout(expiry); };
  }, [stamp]);
  // Only a timed-out observation has a matching stamp and a null value.
  const current = snapshot?.stamp === stamp ? snapshot : null;
  const language = effectiveUiLanguage();
  const copy = captureSwitchCopy(language);
  const lifecycle = { status: kind === "error" ? { kind, message: "" } : { kind }, isActive: active, isPaused: paused };
  const unavailable = !ready || disabled;
  const changing = busy || pending || targetPending || kind === "connecting" || kind === "stopping";
  const locked = unavailable || changing;
  const toggle = async (source: AudioSource) => {
    if (locked || switching.current || input === source) return;
    const next: AudioInput = input === "both" ? source === "system" ? "microphone" : "system" : "both";
    switching.current = true;
    setPending(true);
    setOperationError(null);
    try {
      await switchAudioInput(next);
    } catch (error) {
      const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
      if (!disposed.current) setOperationError({
        text: applicationAudioError(message) ?? audioInputErrorMessage(message) ?? audioSourceErrorMessage(message) ?? copy.switchFailed,
        // A stop or a switch from another window resolves this instruction.
        stamp: message.startsWith("audio_input_recording_") ? stamp : undefined,
      });
    } finally {
      switching.current = false;
      if (!disposed.current) setPending(false);
    }
  };
  const sources = SOURCES.filter(source => microphoneAvailable || source === "system").map(source => {
    const enabled = input === "both" || input === source;
    const invalidated = source === "system" && targetId !== null && (presence.missing || current?.presence !== presence);
    const details = captureStatusForSource(invalidated ? null : current?.value ?? null, input, source, target ?? { kind: "system" });
    // A stale or mismatched response cannot describe the route. Keep the
    // selected app's guidance without attributing any activity to it.
    const route = !details && source === "system" && target?.kind === "application"
      ? { kind: "application", strategy: "selected_application", actualDeviceName: target.name, observation: null } as const
      : details;
    const text = capturePresentation(route, lifecycle, language, source, enabled);
    if ((current?.value === null || (invalidated && current)) && enabled && active && !paused && kind === "listening") {
      text.observation = I18N.settings.appleSpeechStatusUnknown;
    }
    const help = [text.observation, text.help, microphoneAvailable && input === source ? copy.minimum : null, microphoneAvailable ? copy.switchHelp : null,
      source === "microphone" && input !== "microphone" ? copy.dualHelp : null].filter(Boolean).join("\n");
    return { source, enabled, text, help };
  });
  const groupHelpId = `${id}-help`;
  const groupHelp = [
    ...sources.flatMap(({ enabled, text }) => [
      `${text.source} · ${text.observation}`,
      enabled ? text.deviceDescription ?? text.help : null,
    ]),
    ...(microphoneAvailable ? [copy.minimum, copy.switchHelp, copy.dualHelp] : []),
  ].filter(Boolean).join("\n");
  return <section className="overlay-control-section overlay-control-capture" aria-labelledby={id} aria-busy={changing}>
    <div className="overlay-control-section__heading">
      <h2 className="overlay-control-section__title" id={id}>{I18N.settings.audioInputTitle}</h2>
      <SettingsHelp id={groupHelpId} text={groupHelp} label={`${I18N.settings.audioInputTitle} · ${I18N.settings.helpLabel}`} />
    </div>
    <div className="overlay-control-capture__sources" role="group" aria-label={I18N.settings.audioInputTitle}>
      {sources.map(({ source, enabled, text, help }) => {
        const helpId = `${id}-${source}-help`;
        return <div className="overlay-control-capture__source" key={source} data-audio-source={source}>
          <div className="overlay-control-capture__line">
            {microphoneAvailable && <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={text.source}
              aria-describedby={helpId}
              disabled={locked || input === source}
              data-required={!unavailable && input === source || undefined}
              data-busy-disabled={!unavailable && changing || undefined}
              className="overlay-control-capture__toggle"
              onClick={() => void toggle(source)}
            >
              <Icon name={source === "system" ? "speaker" : "microphone"} />
              <span>{text.source}</span>
              <span className="overlay-control-capture__track" aria-hidden="true" />
            </button>}
            {enabled && kind !== "error" && <span className="overlay-control-capture__observation" aria-hidden={microphoneAvailable}>{text.observation}</span>}
          </div>
          <span id={helpId} className="settings-help-control__description">{help}</span>
          {source === "system" && enabled && <div className="overlay-control-capture__application">
            <ApplicationAudioPicker disabled={unavailable} busy={changing} onBusyChange={setTargetPending}
              missingMessageShown={missingMessageShown} onMissingChange={onMissingChange} />
          </div>}
        </div>;
      })}
    </div>
    {operationError && (!operationError.stamp || operationError.stamp === stamp) && <div className="overlay-control-alert" role="alert"><Icon name="exclamation-triangle" /><span>{operationError.text}</span></div>}
  </section>;
}
