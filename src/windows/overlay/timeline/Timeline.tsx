import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { effectiveUiLanguage, I18N, subscribeUiLanguage } from "../../../lib/i18n";
import { subtitleFontFamily } from "../../../lib/subtitles/subtitleFont";
import { captionDirection, LOW_OPACITY_DARK_TEXT_SHADOW, LOW_OPACITY_LIGHT_TEXT_SHADOW, subtitleLineHeight, subtitleTextStyle } from "../../../lib/subtitles/subtitleTypography";
import type { CaptionLanguage, SettingsSnapshot, SubtitleAlignment, SubtitleColor } from "../../../lib/types";
import { observeTimelineResize } from "./timelineResize";
import { hitsVerticalScrollbar } from "../interaction/overlayContentDrag";
import { TimelineScroll } from "./timelineScroll";
import { Icon } from "../../../components/Icon";
import { compactRepetition } from "./compactRepetition";
import {
  subtitleLaneBudget,
  timelineClassName,
  type SubtitleBlock,
} from "./overlayModel";

// SVG strokes do not receive text-shadow. Keep small source icons legible
// over light video frames without adding a background to immersive subtitles.
const DARK_ICON_EDGE = "drop-shadow(0 0 1px #000) drop-shadow(0 1px 1px #000)";
const LIGHT_ICON_EDGE = "drop-shadow(0 0 1px #fff) drop-shadow(0 1px 1px #fff)";
const LANE_INK_BLEED = 3;
/** Vertical rhythm: lines of one utterance sit close, sentences breathe. */
const LANE_GAP = 2;
const BLOCK_PADDING_Y = 2;
const LAST_BLOCK_PADDING_Y = 3;
/** Separator gap for the card presentation; immersive mode uses space only. */
const SEPARATOR_MARGIN_Y = 7;
const IMMERSIVE_BLOCK_GAP = 6;
const METADATA_HEIGHT = 22;
interface TimelineProps {
  blocks: SubtitleBlock[];
  fontSize: number;
  fontFamily?: string;
  alignment: SubtitleAlignment;
  color: SubtitleColor;
  /** Lane hierarchy follows the display mode: bilingual keeps the recognized
   * original as a neutral reference lane, single-language modes read in the
   * user's subtitle color. */
  displayMode: SettingsSnapshot["subtitleDisplayMode"];
  /** Optional metadata; hidden by default so sentence boundaries lead. */
  showTimestamps?: boolean;
  /** Source icons follow the selected inputs; old mic identity stays inline when time is off. */
  audioInput?: SettingsSnapshot["audioInput"];
  showSubtitleDividers?: boolean;
  /** Fixed-opacity debugger replay; not a persisted product setting. */
  keepTextOpaque?: boolean;
  microphoneColor?: SubtitleColor;
  /** Display-only sentence breaks belong to the Gemini live tail. */
  preserveLiveLineBreaks?: boolean;
  blendsWithBackground?: boolean;
  /** Light opaque background switches neutral reference text and timestamps to dark ink. */
  lightBackground?: boolean;
  /** Give text a contrasting edge over video showing through the card. */
  lowOpacityBackground?: boolean;
  /** Resolved motion setting: gates the roll-up glide. */
  motionEnabled?: boolean;
  /** A new request explicitly returns a history reader to the live tail. */
  followTailRequest?: number;
  onReadingHistoryChange?: (reading: boolean) => void;
}

/** Scrolling sentence blocks; auto-scrolls to the newest block. Memoized:
 * during live streaming the overlay re-renders on every session-state event,
 * but the timeline DOM only needs rebuilding when its blocks actually
 * change. */
export const Timeline = memo(function Timeline({
  blocks,
  fontSize,
  fontFamily,
  alignment,
  color,
  displayMode,
  blendsWithBackground = false,
  lightBackground = false,
  lowOpacityBackground = false,
  motionEnabled = true,
  showTimestamps = false,
  audioInput = "both",
  showSubtitleDividers = false,
  keepTextOpaque = false,
  microphoneColor = "yellow",
  preserveLiveLineBreaks = false,
  followTailRequest = 0,
  onReadingHistoryChange,
}: TimelineProps) {
  useSyncExternalStore(subscribeUiLanguage, effectiveUiLanguage, effectiveUiLanguage);
  const containerRef = useRef<HTMLDivElement>(null);
  // Keep the newest content pinned to the bottom: the block count changes when
  // an utterance is committed, and the live lanes grow while streaming (the
  // last block grows taller without changing the block count).
  const lastTextLength = useMemo(() => {
    const last = blocks[blocks.length - 1];
    return (last?.source?.length ?? 0) + (last?.translation?.length ?? 0);
  }, [blocks]);
  const blockLayoutKey = useMemo(() => JSON.stringify(blocks.map(block => block.id)), [blocks]);
  const liveBlockCount = blocks.filter(block => block.presentation === "live").length;
  const microphoneEnabled = audioInput !== "system";
  const mixedSources = new Set(blocks.map(block => block.audioSource).filter(Boolean)).size > 1;
  const prevBlockCountRef = useRef(blocks.length);
  const previousModeRef = useRef(displayMode);
  const modeChangedRef = useRef(false);
  const [scroll] = useState(() => new TimelineScroll());
  const contentSignature = `${blocks.length}:${lastTextLength}`;
  // A mode switch reveals text that was already spoken. Compact lanes keep the
  // newest words by clipping earlier lines off the top, which leaves only the
  // tail of the current original (for example the last word) in view. Open
  // that sentence from its first line until the next caption arrives. An
  // explicit return to the live tail wins over the same render's mode change.
  const [showLatestFromStart, setShowLatestFromStart] = useState(false);
  const [seenMode, setSeenMode] = useState(displayMode);
  const [seenContent, setSeenContent] = useState(contentSignature);
  const [seenFollowRequest, setSeenFollowRequest] = useState(followTailRequest);
  const [reading, setReading] = useState({ active: false, request: followTailRequest });
  const readingHistory = reading.active && reading.request === followTailRequest;
  const [seenReading, setSeenReading] = useState(readingHistory);
  const modeChanged = seenMode !== displayMode;
  const followRequested = seenFollowRequest !== followTailRequest;
  const captionChanged = seenContent !== contentSignature;
  const resumedFollowing = seenReading && !readingHistory;
  if (modeChanged || followRequested || captionChanged || resumedFollowing || seenReading !== readingHistory) {
    if (modeChanged) setSeenMode(displayMode);
    if (followRequested) setSeenFollowRequest(followTailRequest);
    if (modeChanged || captionChanged) setSeenContent(contentSignature);
    if (seenReading !== readingHistory) setSeenReading(readingHistory);
    if (followRequested || resumedFollowing) {
      if (showLatestFromStart) setShowLatestFromStart(false);
    } else if (modeChanged) {
      const reveal = scroll.isFollowing();
      if (reveal !== showLatestFromStart) setShowLatestFromStart(reveal);
    } else if (captionChanged && showLatestFromStart) {
      setShowLatestFromStart(false);
    }
  }
  const previousFollowRequest = useRef(followTailRequest);
  const setReadingHistory = useCallback((active: boolean) => setReading(previous =>
    previous.active === active && previous.request === followTailRequest
      ? previous : { active, request: followTailRequest }), [followTailRequest]);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const [laneMeasurements, setLaneMeasurements] = useState({ blockId: "", source: 0, translation: 0 });
  const lastBlockId = blocks.at(-1)?.id ?? "";
  const measureLane = useCallback((kind: "source" | "translation", height: number) => {
    setLaneMeasurements(previous => {
      const current = previous.blockId === lastBlockId ? previous : { blockId: lastBlockId, source: 0, translation: 0 };
      return current[kind] === height ? previous : { ...current, [kind]: height };
    });
  }, [lastBlockId]);
  const measureSource = useCallback((height: number) => measureLane("source", height), [measureLane]);
  const measureTranslation = useCallback((height: number) => measureLane("translation", height), [measureLane]);
  const resolvedFontFamily = useMemo(() => subtitleFontFamily(fontFamily), [fontFamily]);
  const touchStartYRef = useRef<number | null>(null);
  const scrollbarPress = useRef<{ id: number; y: number } | null>(null);
  // The owner may expand/trim its history projection. Notify before paint so
  // that replacement shares this reading intent and its existing row anchor.
  useLayoutEffect(() => { onReadingHistoryChange?.(readingHistory); }, [onReadingHistoryChange, readingHistory]);
  useLayoutEffect(() => () => onReadingHistoryChange?.(false), [onReadingHistoryChange]);

  useEffect(() => {
    // A thumb can be released outside this viewport, before its last scroll event.
    const release = (event: Event) => {
      const element = containerRef.current;
      if (!element) return;
      const press = scrollbarPress.current;
      const pointer = event.type === "blur" ? null : event as PointerEvent;
      if (press && pointer?.pointerId !== undefined && pointer.pointerId !== press.id) return;
      scrollbarPress.current = null;
      const releasedDownGutter = !!(press && pointer?.type === "pointerup" && pointer.pointerType === "mouse" &&
        pointer.button === 0 && pointer.clientY > press.y &&
        hitsVerticalScrollbar(element, pointer.clientX, pointer.clientY));
      const wasDraggingScrollbar = scroll.isDraggingScrollbar();
      scroll.pointerUp(element, releasedDownGutter);
      if (wasDraggingScrollbar) setReadingHistory(!scroll.isFollowing());
    };
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointercancel", release, true);
      window.removeEventListener("blur", release);
    };
  }, [scroll, setReadingHistory]);

  useLayoutEffect(() => {
    if (containerRef.current) scroll.reflow(containerRef.current);
  }, [readingHistory, viewportHeight, showSubtitleDividers, showTimestamps, audioInput, scroll]);

  useLayoutEffect(() => {
    if (previousModeRef.current === displayMode) return;
    previousModeRef.current = displayMode;
    modeChangedRef.current = true;
    if (containerRef.current) scroll.displayChanged(containerRef.current);
  }, [displayMode, scroll]);

  // Explicit follow intent wins even if a display-mode change shares this
  // render. Later row-size observations keep it pinned as compact lanes settle.
  useLayoutEffect(() => {
    if (previousFollowRequest.current === followTailRequest) return;
    previousFollowRequest.current = followTailRequest;
    if (containerRef.current) {
      scroll.followTail(containerRef.current);
      containerRef.current.focus({ preventScroll: true });
    }
  }, [followTailRequest, scroll]);

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const newBlock = blocks.length !== prevBlockCountRef.current;
    prevBlockCountRef.current = blocks.length;
    // Do not overwrite the new mode's sentence anchor with a second passive
    // effect in the same render. Real subsequent text still follows the tail.
    if (modeChangedRef.current) { modeChangedRef.current = false; return; }
    scroll.contentChanged(element, newBlock && motionEnabled ? "smooth" : "instant", motionEnabled);
  }, [blocks.length, lastTextLength, fontSize, fontFamily, alignment, blendsWithBackground, motionEnabled, displayMode, scroll]);

  const clippedEdge = useRef<HTMLElement | null>(null);
  const updateClippedEdge = useCallback((element: HTMLElement) => {
    const next = readingHistory ? null : partialLiveEdge(element);
    const previous = clippedEdge.current;
    if (previous && previous !== next?.node) {
      previous.style.clipPath = "";
      previous.style.opacity = "";
      previous.style.pointerEvents = "";
    }
    if (next?.inset) {
      // The same wrapped lane can scroll through several line boundaries.
      const clip = `inset(${next.inset}px -${LANE_INK_BLEED}px 0px)`;
      if (next.node.style.clipPath !== clip) next.node.style.clipPath = clip;
    } else if (next && previous !== next.node) {
      // Hide the whole label, including its hover target and animated clock.
      next.node.style.opacity = "0";
      next.node.style.pointerEvents = "none";
    }
    clippedEdge.current = next?.node ?? null;
  }, [readingHistory]);
  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const resized = () => {
      const height = Math.round(element.clientHeight);
      if (height > 0) setViewportHeight(height);
      scroll.reflow(element);
      updateClippedEdge(element);
    };
    resized();
    return observeTimelineResize(element, resized);
  }, [scroll, blockLayoutKey, updateClippedEdge, audioInput, showTimestamps, displayMode, liveBlockCount]);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onWheel={(event) => {
        scroll.finishScrollbarRelease();
        if (event.deltaY < 0) {
          scroll.beginReading(event.currentTarget);
          setReadingHistory(true);
        } else if (event.deltaY > 0) {
          scroll.userIntent(event.currentTarget, "down");
          // A downward gesture at the bottom also closes history when short
          // content has no scrollbar and would not emit a scroll event.
          scroll.followIfAtTail(event.currentTarget);
          setReadingHistory(!scroll.isFollowing());
        }
      }}
      onTouchStart={(event) => {
        touchStartYRef.current = event.touches[0]?.clientY ?? null;
        scroll.endUserIntent();
      }}
      onTouchMove={(event) => {
        const y = event.touches[0]?.clientY;
        if (touchStartYRef.current !== null && y !== undefined && y - touchStartYRef.current > 2) {
          scroll.beginReading(event.currentTarget);
          setReadingHistory(true);
          touchStartYRef.current = y;
        } else if (touchStartYRef.current !== null && y !== undefined && y - touchStartYRef.current < -2) {
          scroll.userIntent(event.currentTarget, "down");
          scroll.followIfAtTail(event.currentTarget);
          setReadingHistory(!scroll.isFollowing());
          touchStartYRef.current = y;
        }
      }}
      onTouchEnd={() => { touchStartYRef.current = null; scroll.endUserIntent(); }}
      onTouchCancel={() => { touchStartYRef.current = null; scroll.endUserIntent(); }}
      onPointerDown={(event) => {
        const scrollbar = event.target === event.currentTarget && event.pointerType === "mouse" &&
          event.button === 0 && event.isPrimary !== false && hitsVerticalScrollbar(event.currentTarget, event.clientX);
        scrollbarPress.current = scrollbar ? { id: event.pointerId, y: event.clientY } : null;
        scroll.pointerDown(event.currentTarget, scrollbar);
      }}
      onPointerMove={(event) => { if (event.buttons !== 0) scroll.pointerMove(event.currentTarget); }}
      onKeyDown={(event) => {
        scroll.finishScrollbarRelease();
        if (event.key === "Home") {
          event.preventDefault();
          scroll.readFromStart(event.currentTarget);
          setReadingHistory(true);
        } else if (["ArrowUp", "PageUp"].includes(event.key) || (event.key === " " && event.shiftKey)) {
          scroll.beginReading(event.currentTarget);
          setReadingHistory(true);
        } else if (event.key === "End") {
          event.preventDefault();
          scroll.followTail(event.currentTarget);
          setReadingHistory(false);
        } else if (["ArrowDown", "PageDown", " "].includes(event.key)) {
          scroll.userIntent(event.currentTarget, "down");
          scroll.followIfAtTail(event.currentTarget);
          setReadingHistory(!scroll.isFollowing());
        }
      }}
      onScroll={(event) => {
        scroll.scrolled(event.currentTarget);
        updateClippedEdge(event.currentTarget);
        // Hiding the reading footer lengthens the track under the held thumb.
        // Publish the return to live after release, when the track can resize.
        const following = scroll.isFollowing();
        if (!following || !scroll.isDraggingScrollbar()) setReadingHistory(!following);
      }}
      onScrollEnd={() => scroll.finishScrollbarRelease()}
      className={`overlay-timeline ${timelineClassName(blendsWithBackground)}`}
      style={{
        display: "flex", flexDirection: "column",
        overscrollBehavior: "contain", overflowAnchor: "none",
      }}
    >
      {blocks.map((block, index) => {
        // Reading opens every row. A mode switch opens just the newest sentence.
        const isLast = index === blocks.length - 1;
        return (
          <TimelineRow key={block.id}
            sourceLabel={block.audioSource === "system" ? I18N.settings.audioInputSystem : I18N.settings.audioInputMicrophone}
            id={block.id} audioSource={block.audioSource} createdAt={block.createdAt}
            presentation={block.presentation} source={block.source} translation={block.translation}
            sourceLanguage={block.languages?.source} translationLanguage={block.languages?.translation}
            isFirst={index === 0} isLast={isLast} compact={!readingHistory}
            openFromStart={showLatestFromStart && isLast}
            liveBlockCount={liveBlockCount} viewportHeight={viewportHeight}
            microphoneEnabled={microphoneEnabled} mixedSources={mixedSources}
            laneMeasurements={isLast && laneMeasurements.blockId === block.id ? laneMeasurements : null}
            measureSource={isLast ? measureSource : undefined}
            measureTranslation={isLast ? measureTranslation : undefined}
            fontSize={fontSize} fontFamily={resolvedFontFamily} alignment={alignment}
            color={color} microphoneColor={microphoneColor} displayMode={displayMode}
            blendsWithBackground={blendsWithBackground} lightBackground={lightBackground}
            lowOpacityBackground={lowOpacityBackground} motionEnabled={motionEnabled}
            showTimestamps={showTimestamps} showSubtitleDividers={showSubtitleDividers}
            keepTextOpaque={keepTextOpaque} preserveLiveLineBreaks={preserveLiveLineBreaks}
          />
        );
      })}
    </div>
  );
});

type TimelineRowProps = Omit<SubtitleBlock, "languages" | "streaming"> &
  Required<Omit<TimelineProps, "blocks" | "audioInput" | "followTailRequest" | "onReadingHistoryChange">> & {
    sourceLabel: string;
    sourceLanguage?: CaptionLanguage;
    translationLanguage?: CaptionLanguage;
    isFirst: boolean;
    isLast: boolean;
    compact: boolean;
    openFromStart: boolean;
    liveBlockCount: number;
    viewportHeight: number | null;
    microphoneEnabled: boolean;
    mixedSources: boolean;
    laneMeasurements: { source: number; translation: number } | null;
    measureSource?: (height: number) => void;
    measureTranslation?: (height: number) => void;
  };

// Projection recreates blocks on every draft. Pass scalar fields so unchanged
// history skips layout calculations, metadata formatting and icon rendering.
const TimelineRow = memo(function TimelineRow({
  sourceLabel, sourceLanguage, translationLanguage, isFirst, isLast, compact, openFromStart,
  liveBlockCount, viewportHeight, microphoneEnabled, mixedSources,
  laneMeasurements, measureSource, measureTranslation,
  fontSize, fontFamily: resolvedFontFamily, alignment, color, microphoneColor, displayMode,
  blendsWithBackground, lightBackground, lowOpacityBackground, motionEnabled,
  showTimestamps, showSubtitleDividers, keepTextOpaque, preserveLiveLineBreaks,
  ...block
}: TimelineRowProps) {
  const tight = viewportHeight !== null && viewportHeight < 80;
  const laneGap = tight ? 1 : LANE_GAP;
  const paddingTop = tight ? 0 : blendsWithBackground ? IMMERSIVE_BLOCK_GAP : BLOCK_PADDING_Y;
  const paddingBottom = tight ? 1 : LAST_BLOCK_PADDING_Y;

  // Only a sentence that appears for the first time animates in. A
  // committed utterance replaces the live row it was already visible as,
  // so animating it again would blink the text the user is reading.
  const sourceColor = block.audioSource === "microphone" ? microphoneColor : color;
  const entering = !keepTextOpaque && block.presentation === "live";
  // Two independent live sources share the visible lane budget, so a
  // long microphone preview cannot push system speech out of view.
  const liveSeparatorHeight = showSubtitleDividers && !blendsWithBackground
    ? Math.max(0, liveBlockCount - 1) * (SEPARATOR_MARGIN_Y * 2 + 1) : 0;
  const blockViewportHeight = viewportHeight === null ? null
    : compact && block.presentation === "live" && liveBlockCount > 1
      ? (viewportHeight - liveSeparatorHeight) / liveBlockCount : viewportHeight;
  const timestamp = showTimestamps && block.createdAt !== null
    ? block.createdAt : null;
  // Source icons follow the input selection; confirmation times follow
  // their own preference. Retained microphone rows keep their identity.
  const showSource = block.audioSource != null && (microphoneEnabled || block.audioSource === "microphone");
  const inlineSource = showSource && timestamp === null
    && (!microphoneEnabled || blockViewportHeight !== null && blockViewportHeight < 80);
  const tintReference = mixedSources && (microphoneEnabled || block.audioSource === "microphone");
  const hasMetadata = (showSource && !inlineSource) || timestamp !== null;
  const protectMetadata = blendsWithBackground || lowOpacityBackground;
  const darkMetadata = lightBackground && !blendsWithBackground;
  const metadataColor = blendsWithBackground ? "rgba(255,255,255,0.95)"
    : darkMetadata ? lowOpacityBackground ? "rgba(0,0,0,0.88)" : "rgba(0,0,0,0.6)"
    : lowOpacityBackground ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.6)";
  const metadataShadow = !protectMetadata ? undefined
    : darkMetadata ? LOW_OPACITY_LIGHT_TEXT_SHADOW : LOW_OPACITY_DARK_TEXT_SHADOW;
  const sourceIndicator = showSource && <span className="subtitle-audio-source" role="img"
    aria-label={sourceLabel}
    title={sourceLabel}
    style={{ display: "inline-flex", alignItems: "center", fontSize: blendsWithBackground ? 16 : 14, flexShrink: 0,
      color: metadataColor }}>
    <Icon name={block.audioSource === "system" ? "speaker" : "microphone"}
      style={{ filter: !protectMetadata ? undefined : darkMetadata ? LIGHT_ICON_EDGE : DARK_ICON_EDGE }} />
  </span>;
  const metadataHeight = hasMetadata ? METADATA_HEIGHT : 0;
  const availableLaneHeight = blockViewportHeight === null ? null
    : blockViewportHeight - paddingTop - paddingBottom - metadataHeight - (block.source !== null && block.translation !== null ? laneGap : 0);
  // When the original has not arrived, the translation owns the full
  // viewport rather than reserving height for an absent reference lane.
  const budgetMode = displayMode === "bilingual" && block.source === null ? "translation" : displayMode;
  const budget = subtitleLaneBudget(budgetMode, block.translation !== null, availableLaneHeight, fontSize,
    laneMeasurements);
  // A new sentence must not collapse the previous phrase to its last
  // word. Every following row keeps the viewport's bounded lane budget;
  // the timeline's outer scroll chooses which rows remain in view.
  return (
    <div
      data-utterance-id={block.id}
      className={entering ? "relative subtitle-block" : "relative"}
      style={{
        // Short output stays at the reading edge instead of hanging
        // beneath the controls. Auto margin yields to zero once the
        // history overflows, keeping every sentence scrollable.
        marginTop: isFirst ? "auto" : undefined,
        flexShrink: 0,
        paddingLeft: 10,
        paddingRight: 10,
        paddingTop,
        paddingBottom: tight ? 1 : isLast ? LAST_BLOCK_PADDING_Y : BLOCK_PADDING_Y,
        // New blocks settle in with a brief rise; the class runs
        // the animation once on mount (the key is stable per block, so
        // streaming text updates do not re-trigger it) and is skipped
        // when motion is off.
      }}
    >
      {hasMetadata && <div className="subtitle-metadata" style={{
        display: "flex", alignItems: "center", gap: 7, height: 18, marginBottom: 4,
        justifyContent: alignment === "center" ? "center" : alignment === "right" ? "flex-end" : "flex-start",
        color: metadataColor,
        textShadow: metadataShadow,
      }}>
        {sourceIndicator}
        {timestamp !== null && <time className="subtitle-timestamp" dateTime={new Date(timestamp).toISOString()}
          style={{ fontSize: blendsWithBackground ? 13 : 12, lineHeight: "18px", fontWeight: blendsWithBackground ? 500 : 400,
            fontFamily: "var(--mimi-ui-font)", fontVariantNumeric: "tabular-nums", letterSpacing: "0.02em" }}>
          {formatTimestamp(timestamp)}
        </time>}
      </div>}
      <div data-past-caption={!isLast && block.presentation === "history" ? "" : undefined}
        style={{ display: "flex", alignItems: "flex-start", gap: inlineSource ? 6 : 0 }}>
      {inlineSource && <span style={{ paddingTop: 4, display: "inline-flex" }}>{sourceIndicator}</span>}
      <div style={{ display: "flex", flexDirection: "column", gap: laneGap, minWidth: 0, flex: 1 }}>
        {block.source !== null && displayMode !== "translation" ? (
          <Lane
            text={block.source}
            language={sourceLanguage}
            kind="source"
            lines={compact && !openFromStart && budget.source > 0 ? budget.source : null}
            fontFamily={resolvedFontFamily}
            fontSize={fontSize}
            alignment={alignment}
            displayMode={displayMode}
            color={sourceColor}
            tintReference={tintReference}
            blendsWithBackground={blendsWithBackground}
            lightBackground={lightBackground}
            lowOpacityBackground={lowOpacityBackground}
            motionEnabled={motionEnabled}
            entering={entering}
            keepTextOpaque={keepTextOpaque}
            preserveLineBreaks={preserveLiveLineBreaks && block.presentation === "live"}
            onMeasure={measureSource}
          />
        ) : null}
        {block.translation !== null && displayMode !== "original" ? (
          <Lane
            text={block.translation}
            language={translationLanguage}
            kind="translation"
            lines={compact && !openFromStart && budget.translation > 0 ? budget.translation : null}
            fontFamily={resolvedFontFamily}
            fontSize={fontSize}
            alignment={alignment}
            displayMode={displayMode}
            color={sourceColor}
            tintReference={tintReference}
            blendsWithBackground={blendsWithBackground}
            lightBackground={lightBackground}
            lowOpacityBackground={lowOpacityBackground}
            motionEnabled={motionEnabled}
            entering={entering}
            keepTextOpaque={keepTextOpaque}
            preserveLineBreaks={preserveLiveLineBreaks && block.presentation === "live"}
            onMeasure={measureTranslation}
          />
        ) : null}
      </div>
      </div>
      {/* The separator scrolls with the sentence above;
          Immersive Mode keeps space only. */}
      {showSubtitleDividers && !isLast && !blendsWithBackground ? (
        <div
          aria-hidden="true"
          className="subtitle-separator"
          style={{
            height: 1,
            width: "100%",
            margin: `${SEPARATOR_MARGIN_Y}px auto`,
          }}
        />
      ) : null}
    </div>
  );
});

// Keep layout and accessible text intact. Only the topmost intersecting
// label or past lane can straddle the viewport edge. Never trim a live draft.
function partialLiveEdge(element: HTMLElement) {
  if (element.scrollTop <= 0) return null;
  const edge = element.getBoundingClientRect().top;
  const parts = element.querySelectorAll<HTMLElement>(".subtitle-metadata, [data-past-caption] [data-line-height]");
  for (let i = parts.length - 1; i >= 0; i--) {
    const node = parts[i];
    const { top, bottom } = node.getBoundingClientRect();
    if (top >= edge || bottom <= top) continue;
    if (bottom <= edge) break;
    const line = Number(node.dataset.lineHeight);
    if (!line) return { node, inset: 0 };
    // Compact lanes are bottom-aligned. Leave complete lines untouched,
    // allowing half a CSS pixel for fractional device scaling.
    const visible = bottom - edge;
    const whole = Math.floor((visible + 0.5) / line) * line;
    if (visible - whole <= 0.5) break;
    // Include the inline microphone, if any, in the same cut as its text.
    const body = node.closest<HTMLElement>("[data-past-caption]")!;
    return { node: body, inset: bottom - body.getBoundingClientRect().top - whole };
  }
  return null;
}

interface LaneProps {
  language?: CaptionLanguage;
  text: string;
  kind: "source" | "translation";
  /** Visual lines to keep, newest text first in view; `null` renders the whole
   * confirmed sentence when the user is reading history. */
  lines: number | null;
  fontSize: number;
  fontFamily: string;
  alignment: SubtitleAlignment;
  displayMode: SettingsSnapshot["subtitleDisplayMode"];
  color: SubtitleColor;
  blendsWithBackground: boolean;
  lightBackground: boolean;
  lowOpacityBackground: boolean;
  motionEnabled: boolean;
  /** Runs the lane fade only for text that was not on screen before. */
  entering: boolean;
  hidden?: boolean;
  onMeasure?: (height: number) => void;
  tintReference?: boolean;
  keepTextOpaque?: boolean;
  preserveLineBreaks?: boolean;
}

const Lane = memo(function Lane({
  language,
  text,
  kind,
  lines,
  fontSize,
  fontFamily,
  alignment,
  displayMode,
  color,
  blendsWithBackground,
  lightBackground,
  lowOpacityBackground,
  motionEnabled,
  entering,
  hidden = false,
  onMeasure,
  tintReference = false,
  keepTextOpaque = false,
  preserveLineBreaks = false,
}: LaneProps) {
  const textStyle = subtitleTextStyle({ fontSize, fontFamily, displayMode, kind, color,
    blendsWithBackground, lightBackground, lowOpacityBackground, tintReference, keepTextOpaque, preserveLineBreaks });
  const lineHeightPx = subtitleLineHeight(textStyle.fontSize);
  const direction = captionDirection(language);

  if (lines === null) {
    return (
      <span
        {...(__MIMI_DEVELOPMENT_BUILD__ ? { "data-debug-lane": kind } : {})}
        dir={direction}
        className={entering ? "block min-w-0 subtitle-lane" : "block min-w-0"}
        hidden={hidden}
        style={{ textAlign: alignment, ...textStyle, display: hidden ? "none" : undefined }}
      >
        {text}
      </span>
    );
  }

  return (
    <CompactLane
      direction={direction}
      text={text}
      kind={kind}
      lines={lines}
      lineHeightPx={lineHeightPx}
      alignment={alignment}
      textStyle={textStyle}
      motionEnabled={motionEnabled}
      entering={entering}
      hidden={hidden}
      onMeasure={onMeasure}
    />
  );
});

interface CompactLaneProps {
  direction: "ltr" | "rtl" | "auto";
  text: string;
  kind: "source" | "translation";
  lines: number;
  lineHeightPx: number;
  motionEnabled: boolean;
  entering: boolean;
  alignment: SubtitleAlignment;
  hidden?: boolean;
  onMeasure?: (height: number) => void;
  textStyle: ReturnType<typeof subtitleTextStyle>;
}

/**
 * A lane that keeps only its newest `lines` visual lines. The full text is laid
 * out by the browser and anchored to the bottom, so the line breaker, CJK
 * wrapping, and font metrics stay the platform's job; the viewport clips the
 * old content from the top. The accessible name stays the full sentence.
 */
function CompactLane({
  direction,
  text,
  kind,
  lines,
  lineHeightPx,
  motionEnabled,
  entering,
  alignment,
  textStyle,
  hidden = false,
  onMeasure,
}: CompactLaneProps) {
  // Compact presentation can abbreviate extreme exact repetition. Keep the
  // original text for accessibility and the unabridged reading-mode lane.
  const displayText = useMemo(() => compactRepetition(text), [text]);
  const viewportRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const { overflowed, innerHeight } = useLaneOverflow(viewportRef, onMeasure);
  const maximumHeight = Math.round(lines * lineHeightPx);
  // Let the text glide upward when a new line pushes it instead of jumping.
  useRollupGlide(innerRef, innerHeight, maximumHeight, motionEnabled);
  return (
    <div
      ref={viewportRef}
      data-line-height={lineHeightPx}
      {...(__MIMI_DEVELOPMENT_BUILD__ ? { "data-debug-lane": kind } : {})}
      aria-label={text}
      aria-hidden={hidden || undefined}
      hidden={hidden}
      style={{
        display: hidden ? "none" : "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        position: "relative",
        // Before measurement, normal flow gives short text its actual height;
        // the same bottom-aligned limit already clips long text from the top.
        // Later measurements retain the existing explicit clipping/glide path.
        height: innerHeight > 0 ? Math.min(innerHeight, maximumHeight) : undefined,
        maxHeight: maximumHeight,
        // Borrow a few pixels from the row gutter for glyph overhang and the
        // contrast edge. Matching padding below keeps line breaks unchanged.
        marginInline: -LANE_INK_BLEED,
        overflow: "hidden",
      }}
    >
      <span
        ref={innerRef}
        dir={direction}
        className={entering ? "subtitle-lane" : undefined}
        aria-hidden="true"
        style={{
          position: innerHeight > 0 ? "absolute" : "relative",
          flexShrink: 0,
          left: 0,
          right: 0,
          paddingInline: LANE_INK_BLEED,
          // Text starts on the first line while it fits; once it fills the
          // budget the same element stays pinned to the bottom so new content
          // grows upward and the old content rolls off the top.
          ...(overflowed ? { bottom: 0 } : { top: 0 }),
          textAlign: alignment,
          ...textStyle,
        }}
      >
        {displayText}
      </span>
    </div>
  );
}

/** Whether the lane's text overflows its budget, plus its laid-out height. */
function useLaneOverflow(viewportRef: RefObject<HTMLDivElement | null>, onMeasure?: (height: number) => void): {
  overflowed: boolean;
  innerHeight: number;
} {
  const [measured, setMeasured] = useState({ overflowed: false, innerHeight: 0 });
  const reportHeight = useRef(onMeasure);
  useLayoutEffect(() => { reportHeight.current = onMeasure; });
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (viewport === null) return;
    const measure = () => {
      const inner = viewport.firstElementChild;
      if (inner === null) return;
      const height = Math.round(inner.getBoundingClientRect().height);
      reportHeight.current?.(height);
      // Two pixels of tolerance avoid switching the clipping alignment on
      // the exact boundary while the text streams in.
      const overflowed = height > viewport.clientHeight + 2;
      setMeasured(previous => previous.innerHeight === height && previous.overflowed === overflowed
        ? previous
        : { overflowed, innerHeight: height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    // The viewport pins the height, so streaming text growth shows up on the
    // inner element; a font or width change shows up on the viewport.
    observer.observe(viewport);
    const inner = viewport.firstElementChild;
    if (inner !== null) observer.observe(inner);
    return () => observer.disconnect();
  }, [viewportRef]);
  return measured;
}

/**
 * Bottom-anchored text moves up by one line whenever it grows past the
 * budget. Shifting it back by the growth and releasing that offset turns the
 * jump into a short glide, which is what makes a roll-up feel continuous.
 */
function useRollupGlide(
  innerRef: RefObject<HTMLSpanElement | null>,
  innerHeight: number,
  maximumHeight: number,
  enabled: boolean,
): void {
  const previousSizeRef = useRef({ height: 0, maximumHeight });
  useLayoutEffect(() => {
    const inner = innerRef.current;
    const previous = previousSizeRef.current;
    previousSizeRef.current = { height: innerHeight, maximumHeight };
    if (inner === null) return;
    if (!enabled || innerHeight <= maximumHeight + 2 || previous.maximumHeight !== maximumHeight) {
      inner.style.transition = "none";
      inner.style.transform = "translateY(0)";
      return;
    }
    if (previous.height === 0 || innerHeight <= previous.height) return;
    // Only growth beyond the clip budget moves existing text. A chunk can
    // cross from one fitting line to several overflowing lines at once.
    // Restore its previous position with a positive offset, then slide up.
    const shift = Math.max(0, innerHeight - maximumHeight)
      - Math.max(0, previous.height - maximumHeight);
    inner.style.transition = "none";
    inner.style.transform = `translateY(${shift}px)`;
    void inner.offsetHeight;
    inner.style.transition = "transform 180ms ease-out";
    inner.style.transform = "translateY(0)";
  }, [innerRef, innerHeight, maximumHeight, enabled]);
}

/** Confirmed subtitle time, in local HH:mm:ss; never a fabricated live clock. */
function formatTimestamp(createdAt: number): string {
  const date = new Date(createdAt);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}
