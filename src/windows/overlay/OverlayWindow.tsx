import { isSystemAudioPermissionDenied } from "../../lib/audio/systemAudioPermissions";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isLightSubtitleBackground, subtitleBackgroundColor } from "../../lib/subtitles/subtitleColor";
import { needsSubtitleContrast } from "../../lib/subtitles/subtitleTypography";
import { effectiveUiLanguage, I18N } from "../../lib/i18n";
import { isIndependentAsrProfile } from "../../lib/providers/providerCapabilities";
import { limitRecentSubtitles } from "../../lib/subtitles/subtitleDisplay";
import { AudioInputIndicator } from "../../components/audio/AudioInputIndicator";
import { RecordingIndicator } from "../../components/audio/RecordingIndicator";
import { recordingStatusLabel } from "../../lib/audio/recordingStatus";
import { SessionErrorFeedback } from "../../components/feedback/session/SessionErrorFeedback";
import { sessionErrorRecovery, sessionErrorSettingsLabel } from "../../lib/session/sessionErrorPresentation";
import { audioInputLabel } from "../../lib/audio/audioInput";
import { hasEmbeddedOverlayControls, isTauri, listenOverlayPointerMotion } from "../../lib/ipc";
import { OverlayControlWindow } from "../overlay-control/OverlayControlWindow";
import { useOverlayControlMode } from "../../lib/overlay/useOverlayControlMode";
import { useDesktopShortcuts } from "../../lib/shortcuts/useDesktopShortcuts";
import { selectSessionErrorMessage, selectSessionErrorSummary, useStore } from "../../lib/store";
import { DevelopmentOverlayTrace } from "./development/DevelopmentOverlayTrace";
import { OVERLAY_ACTIVITY_PHASES } from "../../lib/types";
import { ControlButton } from "./controls/ControlButton";
import { OverlayOpacitySlider } from "./controls/OverlayOpacitySlider";
import { OverlayDragArea } from "./interaction/OverlayDragArea";
import { startOverlayContentDrag } from "./interaction/overlayContentDrag";
import { PulseRing } from "./status/PulseRing";
import { OverlayLatency } from "./status/OverlayLatency";
import { ResizeHandles } from "./interaction/ResizeHandles";
import { Timeline } from "./timeline/Timeline";
import { useResolvedMotion } from "./timeline/animation";
import { useSubtitleTail } from "./timeline/useSubtitleTail";
import type { SourceSubtitleSnapshot } from "../../lib/types";
import { OVERLAY_INSET, overlaySessionChromeLayout, TIMING_INSET_BESIDE_ACTIONS } from "./layout/overlayChromeLayout";
import { minimumOverlayHeight } from "./layout/overlayMinimumHeight";
import { useOverlayChromePeers } from "./controls/useOverlayChromePeers";
import { useSessionAction } from "./controls/useSessionAction";
import { publishOverlayPointerMotion } from "../../lib/overlay/overlayPointer";
import {
  buildSubtitleBlocks,
  buildMultiSourceSubtitleBlocks,
  computeActivityPhase,
  emptyStateDensity,
  emptyStateText,
  hasSubtitleContent,
  usesAtomicSubtitlePreview,
  usesStreamingSubtitlePreview,
} from "./timeline/overlayModel";
import "./layout/overlayChrome.css";

const EMPTY_MICROPHONE: SourceSubtitleSnapshot = {
  audioSource: "microphone", source: { text: "", isFinal: false }, translation: { text: "", isFinal: false },
  history: [], detectedLanguage: null, isTranslationPending: false, isTranslationTimedOut: false,
};
const EMPTY_SYSTEM: SourceSubtitleSnapshot = { ...EMPTY_MICROPHONE, audioSource: "system" };
type ControlAction = "collapse" | "clear" | "immersive" | "lock" | "settings" | "close";

/** Floating subtitle overlay driven by native session and geometry state. */
export function OverlayWindow() {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const compactReadingRef = useRef<HTMLDivElement>(null);
  const updateNativePointer = useOverlayChromePeers(surfaceRef, "overlay", isTauri && !hasEmbeddedOverlayControls);
  const subtitleRootRef = useRef<HTMLDivElement>(null);
  const session = useStore((state) => state.session);
  const sessionErrorMessage = useStore(selectSessionErrorMessage);
  const sessionErrorSummary = useStore(selectSessionErrorSummary);
  const [controlMode] = useOverlayControlMode();
  const { nativeShortcuts } = useDesktopShortcuts();
  const shortcutPrefix = /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent) ? "⌘⇧" : "Ctrl+Shift+";
  const hasSessionError = session.status.kind === "error";
  const permissionRequired = useStore(state => state.session.status.kind === "error" && isSystemAudioPermissionDenied(state.session.status.message));
  const sessionError = session.status.kind === "error" ? session.status.message : null;
  const settings = useStore((state) => state.settings);
  const { target: errorSettingsTarget, requiresConfiguration: errorRequiresConfiguration } = sessionErrorRecovery(sessionError, settings);
  const togglePaused = useStore((state) => state.togglePaused);
  const start = useStore((state) => state.start);
  const stop = useStore((state) => state.stop);
  const clearSubtitles = useStore((state) => state.clearSubtitles);
  const setOverlayCollapsed = useStore((state) => state.setOverlayCollapsed);
  const saveSettings = useStore((state) => state.saveSettings);
  const setOverlayLocked = useStore((state) => state.setOverlayLocked);
  const showSettings = useStore((state) => state.showSettings);
  const sessionAction = useSessionAction();
  const [pauseRequested, setPauseRequested] = useState(false);
  const controlAction = useSessionAction();
  const sessionFailureKey = `${session.status.kind}:${session.isActive}:${session.isPaused}`;
  const [opacityFailure, setOpacityFailure] = useState<{
    key: string;
    settledOpacity: number | undefined;
  } | null>(null);
  const opacitySaveFailed = opacityFailure !== null
    && opacityFailure.key === sessionFailureKey
    && opacityFailure.settledOpacity === settings.subtitleBackgroundOpacity;
  // Retire superseded failures so returning to an older value or session state
  // cannot revive an alert whose expiry timer was already cancelled.
  if (opacityFailure !== null && !opacitySaveFailed) setOpacityFailure(null);
  const opacityRequestRef = useRef(0);
  const pausedFailure = session.isPaused && !hasSessionError ? sessionErrorMessage : null;
  const actionFailureMessage = pausedFailure ?? sessionAction.failureMessage
    ?? controlAction.failureMessage
    ?? (opacitySaveFailed ? I18N.settings.settingSaveFailed(I18N.overlay.backgroundOpacity) : I18N.overlay.controlActionFailed);
  const { run: runGuardedControl, clearFailure: clearControlFailure } = controlAction;
  const [pendingControl, setPendingControl] = useState<ControlAction | null>(null);
  const { clearFailure } = sessionAction;
  useEffect(() => {
    clearFailure();
    clearControlFailure();
  }, [session.status.kind, session.isActive, session.isPaused, clearFailure, clearControlFailure]);

  useEffect(() => {
    if (!opacitySaveFailed) return;
    const timer = window.setTimeout(() => setOpacityFailure(null), 8000);
    return () => window.clearTimeout(timer);
  }, [opacitySaveFailed, opacityFailure]);

  const handleOverlayOpacityChange = useCallback((nextOpacity: number) => {
    const requestId = ++opacityRequestRef.current;
    const currentSession = useStore.getState().session;
    const failureKey = `${currentSession.status.kind}:${currentSession.isActive}:${currentSession.isPaused}`;
    setOpacityFailure(null);
    void saveSettings({ subtitleBackgroundOpacity: nextOpacity }).catch(() => {
      if (opacityRequestRef.current === requestId) {
        setOpacityFailure({
          key: failureKey,
          settledOpacity: useStore.getState().settings.subtitleBackgroundOpacity,
        });
      }
    });
  }, [saveSettings]);

  const runControlAction = (action: ControlAction, operation: () => Promise<void>) => {
    setOpacityFailure(null);
    void runGuardedControl(async () => {
      setPendingControl(action);
      try {
        await operation();
      } finally {
        setPendingControl(null);
      }
    });
  };

  const [readingHistory, setReadingHistory] = useState(false);
  const [followTailRequest, setFollowTailRequest] = useState(0);
  useEffect(() => {
    let disposed = false;
    let removeListener: (() => void) | undefined;
    const blurWindow = () => publishOverlayPointerMotion(null);
    window.addEventListener("blur", blurWindow);
    if (isTauri) void listenOverlayPointerMotion((point) => {
      if (disposed) return;
      // The first native hit test must see the revealed controls, even
      // when the nonactivating WebView never dispatches mouseenter.
      updateNativePointer(point !== null);
      publishOverlayPointerMotion(point);
    }).then((unlisten) => {
      if (disposed) unlisten();
      else removeListener = unlisten;
    }).catch(() => {});
    return () => {
      disposed = true;
      window.removeEventListener("blur", blurWindow);
      removeListener?.();
      publishOverlayPointerMotion(null);
    };
  }, [updateNativePointer]);
  const [overlaySize, setOverlaySize] = useState(() => ({
    width: typeof window === "undefined" || !isTauri ? 580 : window.innerWidth,
    height:
      typeof window === "undefined" || !isTauri ? 240 : window.innerHeight,
  }));
  const topChromeLayout = overlaySessionChromeLayout(overlaySize.width, session);
  const showSessionControls = topChromeLayout.showControls;

  const collapsed = session.isOverlayCollapsed;
  // Native geometry temporarily expands an error surface too. Preserve both
  // presentation preferences so recovery restores the user's reading mode.
  const blendsWithBackground = settings.subtitleBlendsWithBackground && !hasSessionError;
  const presentationLocked = settings.isOverlayLocked && !hasSessionError;
  // Resolved once per render: an explicit switch overrides the system, and the
  // body class is what the CSS animations key off.
  const pulseOn = useResolvedMotion(settings.pulseAnimation);
  const motionOn = useResolvedMotion(settings.subtitleAnimation);
  useEffect(() => {
    document.body.classList.toggle("motion-reduced", !motionOn);
    document.body.classList.toggle("pulse-off", !pulseOn);
  }, [motionOn, pulseOn]);
  const presentationCollapsed = collapsed && !blendsWithBackground && !hasSessionError;
  const phase = computeActivityPhase(session, settings);
  const activeProfile = settings.profiles.find(profile => profile.id === settings.activeProfileId);
  const atomicProvider = session.atomicPreview ?? ((activeProfile !== undefined && isIndependentAsrProfile(activeProfile)) || usesAtomicSubtitlePreview(activeProfile?.provider));
  const streamingProvider = !atomicProvider && usesStreamingSubtitlePreview(activeProfile?.provider);
  // Disabling an input keeps its confirmed captions and source identity.
  const dual = new Set([
    ...(session.subtitles.tracks ?? []).map(track => track.audioSource),
    ...session.subtitles.history.map(pair => pair.audioSource ?? "system"),
  ]).size > 1;
  const systemTrack = dual ? session.subtitles.tracks?.find(track => track.audioSource === "system") : undefined;
  const microphoneTrack = dual ? session.subtitles.tracks?.find(track => track.audioSource === "microphone") : undefined;
  const primarySubtitles = dual ? systemTrack ?? EMPTY_SYSTEM : session.subtitles;
  const microphoneSubtitles = microphoneTrack ?? EMPTY_MICROPHONE;
  const primaryAudioSource = session.subtitles.tracks?.[0]?.audioSource
    ?? (settings.audioInput === "microphone" ? "microphone" : "system");
  const running = OVERLAY_ACTIVITY_PHASES[phase].animationSpeed > 0;
  const primaryTail = useSubtitleTail(primarySubtitles, settings, dual ? systemTrack ?? EMPTY_SYSTEM : session, running, atomicProvider, "primary", streamingProvider);
  const microphoneTail = useSubtitleTail(microphoneSubtitles, settings, microphoneSubtitles, running, atomicProvider, "microphone", streamingProvider);
  // Limit only live following. Deliberate reading keeps the bounded session
  // history so a new confirmation cannot evict the sentence being read.
  const displayHistory = useMemo(() => readingHistory
    ? session.subtitles.history
    : limitRecentSubtitles(session.subtitles.history, {
      customSubtitleCountEnabled: settings.customSubtitleCountEnabled,
      visibleSubtitleCount: settings.visibleSubtitleCount,
    }),
  [readingHistory, session.subtitles.history, settings.customSubtitleCountEnabled, settings.visibleSubtitleCount]);
  const blocks = useMemo(() => dual
    ? buildMultiSourceSubtitleBlocks(displayHistory, settings.subtitleDisplayMode, [
      { audioSource: "system", history: primarySubtitles.history, tail: primaryTail },
      { audioSource: "microphone", history: microphoneSubtitles.history, tail: microphoneTail },
    ])
    : buildSubtitleBlocks(displayHistory, settings.subtitleDisplayMode, primaryTail)
      .map(block => ({ ...block, audioSource: block.audioSource ?? primaryAudioSource })),
  [dual, displayHistory, settings.subtitleDisplayMode, primarySubtitles.history, primaryTail, primaryAudioSource, microphoneSubtitles.history, microphoneTail]);
  const phaseLabel = session.status.kind === "stopping" ? I18N.overlay.stopping : OVERLAY_ACTIVITY_PHASES[phase].accessibilityLabel;
  // The native pause snapshot can arrive while the IPC still waits for
  // capture and transport cleanup. Show Resume then, keeping it disabled
  // until the original action releases its guard.
  const pendingSessionLabel = pauseRequested
    ? session.isPaused ? null : I18N.overlay.pause
    : sessionAction.pending ? I18N.overlay.connecting : null;
  const sessionActionProgress = session.status.kind === "stopping" ? I18N.overlay.stopping
    : session.status.kind === "connecting" ? I18N.overlay.connecting
    : pendingSessionLabel;
  const sessionActionDisabled = sessionAction.pending || sessionActionProgress !== null || controlAction.pending;
  const sessionActionLabel = sessionActionProgress
    ?? (hasSessionError ? I18N.overlay.retry
      : session.isPaused ? I18N.overlay.resume : I18N.overlay.pause);
  const runSessionAction = () => {
    const resuming = !hasSessionError && session.isPaused;
    void sessionAction.run(async () => {
      if (!hasSessionError && !resuming) setPauseRequested(true);
      try {
        await (hasSessionError ? start() : togglePaused());
      } catch (error) {
        const current = useStore.getState().session;
        if (!resuming || (current.isActive && current.isPaused && !current.pausedTargetUnavailable)) throw error;
      } finally {
        setPauseRequested(false);
      }
    });
  };

  useEffect(() => {
    if (blendsWithBackground && collapsed) {
      void runGuardedControl(() => setOverlayCollapsed(false));
    }
  }, [blendsWithBackground, collapsed, setOverlayCollapsed, runGuardedControl]);

  useEffect(() => {
    if (!isTauri) return;
    const syncViewportSize = () => {
      setOverlaySize({ width: window.innerWidth, height: window.innerHeight });
    };
    syncViewportSize();
    window.addEventListener("resize", syncViewportSize);
    return () => window.removeEventListener("resize", syncViewportSize);
  }, []);

  const handleResize = (width: number, height: number) => {
    setOverlaySize({ width, height });
  };

  const returnToLive = readingHistory && blocks.length > 0 && !presentationCollapsed && (
    <button type="button" className="overlay-return-to-live" onClick={() => {
      setReadingHistory(false);
      setFollowTailRequest(request => request + 1);
    }}>{I18N.overlay.returnToLive}</button>
  );

  const content = (
    <>
      <div ref={subtitleRootRef} className="h-full w-full" style={{ padding: OVERLAY_INSET }}>
        <div
          key={presentationCollapsed ? "collapsed" : "expanded"}
          className={
            presentationCollapsed
              ? "overlay-swap-collapsed"
              : "overlay-swap-expanded"
          }
          style={{ height: "100%", width: "100%" }}
        >
          {presentationCollapsed ? renderCompact() : renderExpanded()}
        </div>
      </div>
      {!settings.isOverlayLocked && !presentationCollapsed && !blendsWithBackground && !hasSessionError && (
        <ResizeHandles disabled={false} onResize={handleResize} minimumHeight={minimumOverlayHeight(settings)} />
      )}
      {__MIMI_DEVELOPMENT_BUILD__ && <DevelopmentOverlayTrace
        subtitleRootRef={subtitleRootRef} session={session} settings={settings} blocks={blocks}
        dual={dual} primarySubtitles={primarySubtitles} microphoneSubtitles={microphoneSubtitles}
        primaryTail={primaryTail} microphoneTail={microphoneTail} atomicProvider={atomicProvider}
        presentationCollapsed={presentationCollapsed}
      />}
    </>
  );

  const surface = <div ref={surfaceRef} className="overlay-surface relative h-full w-full"
    style={isTauri ? undefined : overlaySize}
    data-overlay-chrome-pinned={hasSessionError || controlMode === "panel" ? "" : undefined}
    data-overlay-island-pinned={session.audioRecording && session.audioRecording !== "off" ? "" : undefined}
  >
    {content}
    {(isTauri ? hasEmbeddedOverlayControls : !presentationCollapsed && !blendsWithBackground) &&
      <OverlayControlWindow embedded subtitleRootRef={subtitleRootRef} />}
  </div>;
  if (isTauri) return surface;

  // Plain `vite dev` preview: a fixed box anchored near the bottom-center.
  return (
    <div className="flex h-screen w-screen items-end justify-center pb-[72px]">
      {surface}
    </div>
  );

  function renderStatusLine() {
    const showTiming = session.isActive && !blendsWithBackground;
    const actionFailed = !!pausedFailure || sessionAction.failed || controlAction.failed || opacitySaveFailed;
    if (!showTiming && !pendingSessionLabel && !actionFailed) return null;
    const translationRequired = settings.targetLanguage !== "original";
    const feedback = Boolean(pendingSessionLabel || actionFailed || (translationRequired && session.translationRecovery));
    const inline = !feedback && topChromeLayout.timingsFitBesideActions;
    return <div className="overlay-status-row"
      data-placement={feedback ? "feedback" : inline ? "toolbar" : "below"}
      data-session-details-space={showTiming && !inline && blocks.length > 0 ? "" : undefined}
      style={{
        top: inline ? 9 : `calc(var(--overlay-toolbar-height, ${topChromeLayout.topBandHeight}px) + 3px)`,
        right: inline && !presentationLocked ? TIMING_INSET_BESIDE_ACTIONS : undefined,
      }}>
      {pendingSessionLabel || actionFailed ? <div role={pendingSessionLabel ? "status" : "alert"} className="overlay-action-feedback">
        {pendingSessionLabel ?? actionFailureMessage}
      </div> : (controlMode !== "panel" || feedback) && <OverlayLatency surface="canvas" session={session}
        translationRequired={translationRequired} translating={blocks.length > 0 && phase === "translating"} />}
    </div>;
  }

  function renderExpanded() {
    const { topBandHeight } = topChromeLayout;
    const emptyDensity = emptyStateDensity(overlaySize.height);
    const compactEmptyPulse = emptyDensity === "compact";
    const pulseBaseSize = compactEmptyPulse ? 48 : 80;
    const emptyFontSize = emptyDensity === "minimal" ? 12 : Math.max(12, settings.fontSize * 0.68);
    const emptyGap = emptyDensity === "comfortable" ? 4 : 2;
    const statusLines = overlaySize.width < 480 ? 2 : 1;
    // Subtract the canvas inset, border, padding and the actual status-line
    // budget so the prominent light also fits short native windows.
    const emptyPulseSize = Math.min(pulseBaseSize, Math.max(0,
      overlaySize.height - 24 - topBandHeight - emptyFontSize * 1.25 * statusLines - emptyGap,
    ));
    const showEmptyPulse = session.isActive && emptyDensity !== "minimal" && emptyPulseSize >= 24;

    if (blendsWithBackground) {
      return (
        <div
          className="relative flex h-full w-full overflow-hidden"
          data-presentation="background-blend"
        >
          {renderStatusLine()}
          <div
            className="flex min-h-0 w-full flex-col"
            style={{
              // Keep the same subtitle content origin as the regular canvas.
              // Only its chrome disappears in Immersive Mode; the text must
              // not jump upward when the presentation changes.
              paddingTop: topBandHeight + 5,
              height: "100%",
            }}
          >
            {blocks.length > 0 && (
              <Timeline
                preserveLiveLineBreaks={streamingProvider}
                blocks={blocks}
                fontSize={settings.fontSize}
                fontFamily={settings.subtitleFontFamily}
                color={settings.subtitleColor}
                alignment={settings.subtitleAlignment}
                displayMode={settings.subtitleDisplayMode}
                showSubtitleDividers={settings.showSubtitleDividers}
                showTimestamps={settings.showSubtitleTimestamps}
                audioInput={settings.audioInput}
                microphoneColor={settings.microphoneSubtitleColor}
                motionEnabled={motionOn}
                blendsWithBackground
                followTailRequest={followTailRequest}
                onReadingHistoryChange={setReadingHistory}
              />
            )}
            {returnToLive}
          </div>
        </div>
      );
    }

    const lightSurface = !(hasSessionError && settings.subtitleBlendsWithBackground)
      && isLightSubtitleBackground(settings.subtitleBackgroundColor, settings.subtitleBackgroundOpacity);

    return (
      <div
        className="overlay-expanded-canvas relative h-full w-full overflow-hidden"
        data-overlay-locked={presentationLocked ? "" : undefined}
        data-overlay-draggable={!presentationLocked && !controlAction.pending ? "" : undefined}
        data-overlay-has-captions={blocks.length > 0 ? "" : undefined}
        data-low-opacity={needsSubtitleContrast(settings.subtitleBackgroundOpacity) ? "" : undefined}
        data-light-surface={lightSurface ? "" : undefined}
        onPointerDownCapture={event => startOverlayContentDrag(event, presentationLocked || controlAction.pending)}
        style={{
          borderRadius: 16,
          border: "1px solid var(--overlay-canvas-outline, rgba(255, 255, 255, 0.12))",
          // Ordinary mode keeps the same canvas through errors and retries.
          // The error feedback owns its contrast; only a saved immersive mode
          // needs a temporary opaque canvas while recovery is interactive.
          background: hasSessionError && settings.subtitleBlendsWithBackground
            ? "rgba(16,16,16,0.96)"
            : subtitleBackgroundColor(settings.subtitleBackgroundOpacity, settings.subtitleBackgroundColor),
        }}
      >
        <div className="relative flex h-full flex-col" style={{ padding: 5 }}>
          {renderStatusLine()}
          <div className="overlay-hover-control overlay-drag-layer">
            <OverlayDragArea disabled={presentationLocked || controlAction.pending} />
          </div>
          {!presentationLocked && !hasSessionError && (
            <OverlayOpacitySlider
              opacity={settings.subtitleBackgroundOpacity ?? 80}
              disabled={controlAction.pending}
              onChange={handleOverlayOpacityChange}
            />
          )}

          {showSessionControls &&
            !presentationLocked &&
            topChromeLayout.showPrimaryAction && (
            <div className="overlay-hover-control overlay-action-strip" role="group" aria-label={I18N.overlay.controlPanel}>
              {((topChromeLayout.showSessionAction && !errorRequiresConfiguration) ||
                topChromeLayout.showCollapseAction || topChromeLayout.showClearAction) &&
                <div className="overlay-action-group">
                  {topChromeLayout.showSessionAction && !errorRequiresConfiguration && <ControlButton
                    key={hasSessionError ? "retry" : "pause-resume"}
                    icon={hasSessionError || session.isPaused ? "play" : "pause"}
                    label={sessionActionLabel}
                    onClick={runSessionAction}
                    busy={sessionActionProgress !== null}
                    disabled={sessionActionDisabled}
                  />}
                  {topChromeLayout.showCollapseAction && <ControlButton
                    icon="chevron-up"
                    label={I18N.overlay.collapseSubtitle}
                    onClick={() => runControlAction("collapse", () => setOverlayCollapsed(true))}
                    busy={pendingControl === "collapse"}
                    disabled={controlAction.pending || hasSessionError}
                    data-testid="collapse-subtitles"
                  />}
                  {topChromeLayout.showClearAction && <ControlButton
                    icon="eraser"
                    label={I18N.overlay.clearSubtitles}
                    onClick={() => runControlAction("clear", clearSubtitles)}
                    busy={pendingControl === "clear"}
                    disabled={sessionActionDisabled || !hasSubtitleContent(session.subtitles)}
                  />}
                </div>}
              {topChromeLayout.showPresentationActions && <div className="overlay-action-group overlay-action-group--presentation">
                <ControlButton
                  icon="blend"
                  label={I18N.overlay.enterImmersiveMode}
                  shortcutHint={nativeShortcuts ? `${shortcutPrefix}M` : undefined}
                  onClick={() => runControlAction("immersive", () => saveSettings({ subtitleBlendsWithBackground: true }))}
                  busy={pendingControl === "immersive"}
                  disabled={sessionActionDisabled || hasSessionError}
                />
                <ControlButton
                  icon="lock"
                  label={I18N.overlay.lockPosition}
                  shortcutHint={nativeShortcuts ? `${shortcutPrefix}L` : undefined}
                  onClick={() => runControlAction("lock", () => setOverlayLocked(true))}
                  busy={pendingControl === "lock"}
                  disabled={sessionActionDisabled || hasSessionError}
                />
                {topChromeLayout.showSettingsAction && <ControlButton
                  icon="gear"
                  label={I18N.overlay.openSettings}
                  onClick={() => runControlAction("settings", () => showSettings())}
                  busy={pendingControl === "settings"}
                  disabled={controlAction.pending}
                />}
              </div>}
              <ControlButton
                icon="close"
                label={I18N.overlay.closeSubtitles}
                onClick={() => runControlAction("close", stop)}
                busy={pendingControl === "close"}
                disabled={controlAction.pending || sessionAction.pending || session.status.kind === "stopping"}
              />
            </div>
          )}

          <div
            className={`flex min-h-0 flex-col${hasSessionError ? " overlay-session-error-content" : ""}`}
            style={{
              paddingTop: `calc(var(--overlay-toolbar-height, ${topBandHeight}px) + var(--overlay-status-height, 0px))`,
              height: "100%",
            }}
          >
          {hasSessionError && <SessionErrorFeedback permissionRequired={permissionRequired}
            message={sessionErrorMessage ?? I18N.settings.sessionError}
            summary={sessionErrorSummary ?? I18N.settings.sessionError}
            actionsHidden={controlMode === "panel"}
            configureLabel={sessionErrorSettingsLabel(errorSettingsTarget, !errorRequiresConfiguration)}
            onConfigure={() => runControlAction("settings", () => showSettings(errorSettingsTarget ?? "service"))}
            onRetry={errorRequiresConfiguration ? undefined : runSessionAction}
            disabled={sessionActionDisabled}
          />}
          {blocks.length === 0 ? hasSessionError ? null : (
            <div
              className="flex flex-1 flex-col items-center justify-center"
              style={{ gap: emptyGap }}
            >
              {showEmptyPulse && (
                <div
                  className={`flex shrink-0 items-center justify-center${session.status.kind === "listening" ? " overlay-listening-wave" : ""}`}
                  style={{ height: emptyPulseSize, width: emptyPulseSize }}
                >
                  <div style={{ transform: `scale(${emptyPulseSize / pulseBaseSize})` }}>
                    <PulseRing phase={phase} prominent compact={compactEmptyPulse} motionEnabled={pulseOn} pulseStyle={settings.pulseStyle} />
                  </div>
                </div>
              )}
              <div
                className="overlay-empty-status"
                style={{
                  width: "100%",
                  minWidth: 0,
                  fontSize: emptyFontSize,
                  lineHeight: 1.25,
                  fontWeight: 500,
                  color: "var(--overlay-empty-text, rgba(255,255,255,0.5))",
                  textAlign: settings.subtitleAlignment,
                  padding: "0 24px",
                  whiteSpace: emptyDensity === "minimal" ? "nowrap" : undefined,
                  overflow: emptyDensity === "minimal" ? "hidden" : undefined,
                  textOverflow:
                    emptyDensity === "minimal" ? "ellipsis" : undefined,
                }}
              >
                {emptyStateText(session, settings, phase)}
              </div>
            </div>
          ) : (
            <Timeline
              preserveLiveLineBreaks={streamingProvider}
              blocks={blocks}
              fontSize={settings.fontSize}
              fontFamily={settings.subtitleFontFamily}
              color={settings.subtitleColor}
              alignment={settings.subtitleAlignment}
              displayMode={settings.subtitleDisplayMode}
              showSubtitleDividers={settings.showSubtitleDividers}
              showTimestamps={settings.showSubtitleTimestamps}
              audioInput={settings.audioInput}
              microphoneColor={settings.microphoneSubtitleColor}
              lightBackground={lightSurface}
              lowOpacityBackground={needsSubtitleContrast(settings.subtitleBackgroundOpacity)}
              motionEnabled={motionOn}
              followTailRequest={followTailRequest}
              onReadingHistoryChange={setReadingHistory}
            />
          )}
          {returnToLive}
          </div>
        </div>
      </div>
    );
  }

  function renderCompact() {
    const recordingLabel = recordingStatusLabel(session.audioRecording, effectiveUiLanguage());
    const lightSurface = isLightSubtitleBackground(settings.subtitleBackgroundColor, settings.subtitleBackgroundOpacity);
    return (
      <div
        className="overlay-compact-canvas relative h-full w-full"
        data-low-opacity={needsSubtitleContrast(settings.subtitleBackgroundOpacity) ? "" : undefined}
        data-light-surface={lightSurface ? "" : undefined}
        role="group"
        aria-label={`${I18N.overlay.collapsedAccessibilityPrefix}${phaseLabel} · ${audioInputLabel(settings.audioInput, settings.systemAudioTarget)}${recordingLabel ? ` · ${recordingLabel}` : ""}`}
        style={{
          borderRadius: 14,
          border: "0.75px solid var(--overlay-canvas-outline, rgba(122, 168, 255, 0.16))",
          background: subtitleBackgroundColor(settings.subtitleBackgroundOpacity, settings.subtitleBackgroundColor),
        }}
        onWheel={(event) => {
          if (event.deltaY !== 0) {
            event.preventDefault();
            runControlAction("collapse", () => setOverlayCollapsed(false));
          }
        }}
      >
        <div
          className="relative flex h-full items-center"
          style={{ gap: recordingLabel ? (settings.audioInput === "system" ? 6 : 4) : 8, padding: "0 10px" }}
        >
          <div className="overlay-compact-reading" ref={compactReadingRef}>
            <PulseRing phase={phase} compact motionEnabled={pulseOn} pulseStyle={settings.pulseStyle} />
            <AudioInputIndicator input={settings.audioInput} target={settings.systemAudioTarget} />
            <RecordingIndicator status={session.audioRecording} language={effectiveUiLanguage()} compact />
            <span
              className="truncate"
              role={pausedFailure || sessionAction.failed || controlAction.failed ? "alert" : undefined}
              title={pausedFailure || sessionAction.failed || controlAction.failed ? actionFailureMessage : phaseLabel}
              style={{ minWidth: 0, fontSize: 12, fontWeight: 500, color: lightSurface ? "rgba(0,0,0,0.78)" : "rgba(255,255,255,0.76)" }}
            >
              {pausedFailure || sessionAction.failed || controlAction.failed ? actionFailureMessage : phaseLabel}
            </span>
            <div className="overlay-compact-drag-layer"><OverlayDragArea disabled={presentationLocked || controlAction.pending} /></div>
          </div>
          <ControlButton
            icon={session.isPaused ? "play" : "pause"}
            label={sessionActionLabel}
            tooltipArea={compactReadingRef}
            onClick={runSessionAction}
            busy={sessionActionProgress !== null}
            disabled={sessionActionDisabled}
          />
          <ControlButton
            icon="chevron-down"
            label={I18N.overlay.expandSubtitle}
            tooltipArea={compactReadingRef}
            onClick={() => runControlAction("collapse", () => setOverlayCollapsed(false))}
            busy={pendingControl === "collapse"}
            disabled={controlAction.pending}
            data-testid="expand-subtitles"
          />
          <ControlButton
            icon="close"
            label={I18N.overlay.closeSubtitles}
            tooltipArea={compactReadingRef}
            onClick={() => runControlAction("close", stop)}
            busy={pendingControl === "close"}
            disabled={controlAction.pending || sessionAction.pending || session.status.kind === "stopping"}
          />
        </div>
      </div>
    );
  }
}
