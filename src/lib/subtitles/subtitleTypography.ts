import { isLightHexColor, subtitleColorHex } from "./subtitleColor";
import { hexToRgba, type CaptionLanguage, type SubtitleColor, type SubtitleDisplayMode } from "../types";

export function captionDirection(language?: CaptionLanguage): "ltr" | "rtl" | "auto" {
  return language === "fa" ? "rtl" : language === "en" ? "ltr" : "auto";
}

export const MIN_SUBTITLE_FONT_SIZE = 14;
export const MAX_SUBTITLE_FONT_SIZE = 48;
export const DEFAULT_SUBTITLE_FONT_SIZE = 16;
export const SUBTITLE_LINE_HEIGHT = 1.32;
export const SUBTITLE_SOURCE_SCALE = 0.9;

/** Match the toolbar's contrast threshold and the 80% legacy card default. */
export function needsSubtitleContrast(opacity = 80): boolean {
  return opacity < 70;
}

// Paint behind the glyphs. A centered stroke can swallow fine CJK stems, and
// a wide blurred halo bleeds into the next line of tightly spaced captions.
function inkEdge(rgb: string, width: number): string {
  const ink = `rgba(${rgb},0.9)`;
  return `0 -${width}px ${ink}, 0 ${width}px ${ink}, -${width}px 0 ${ink}, ${width}px 0 ${ink}, 0 0 1px ${ink}`;
}

export const LOW_OPACITY_DARK_TEXT_SHADOW = inkEdge("0,0,0", 1);
export const LOW_OPACITY_LIGHT_TEXT_SHADOW = inkEdge("255,255,255", 1);
const largeDarkEdge = inkEdge("0,0,0", 2);
const largeLightEdge = inkEdge("255,255,255", 2);

export function normalizeSubtitleFontSize(value: number): number {
  return Number.isFinite(value)
    ? Math.min(MAX_SUBTITLE_FONT_SIZE, Math.max(MIN_SUBTITLE_FONT_SIZE, value))
    : DEFAULT_SUBTITLE_FONT_SIZE;
}

export function subtitleLaneFontSize(fontSize: number, displayMode: SubtitleDisplayMode, kind: "source" | "translation"): number {
  return kind === "source" && displayMode === "bilingual"
    ? Math.max(12, fontSize * SUBTITLE_SOURCE_SCALE)
    : fontSize;
}

export function subtitleLineHeight(fontSize: number): number {
  return Math.ceil(fontSize * SUBTITLE_LINE_HEIGHT);
}

interface SubtitleTextStyleOptions {
  fontSize: number;
  /** Resolved CSS family stack, reused while the selected font is unchanged. */
  fontFamily: string;
  displayMode: SubtitleDisplayMode;
  kind: "source" | "translation";
  color: SubtitleColor;
  blendsWithBackground?: boolean;
  tintReference?: boolean;
  keepTextOpaque?: boolean;
  preserveLineBreaks?: boolean;
  lightBackground?: boolean;
  /** The video beneath a translucent card can change contrast at any time. */
  lowOpacityBackground?: boolean;
}

/** The live lanes and settings sample share the same reading typography. */
export function subtitleTextStyle({
  fontSize, fontFamily, displayMode, kind, color, blendsWithBackground = false,
  tintReference = false, keepTextOpaque = false, preserveLineBreaks = false, lightBackground = false,
  lowOpacityBackground = false,
}: SubtitleTextStyleOptions) {
  const isReference = kind === "source" && displayMode === "bilingual";
  const laneFontSize = subtitleLaneFontSize(fontSize, displayMode, kind);
  const referenceNeutral = lightBackground ? "#141414" : "#FFFFFF";
  const resolvedHex = isReference && !tintReference ? referenceNeutral : subtitleColorHex(color);
  const lightInk = isLightHexColor(resolvedHex);
  const needsEdge = blendsWithBackground || lowOpacityBackground || lightInk === lightBackground;
  const textShadow = !needsEdge ? undefined : laneFontSize >= 32
    ? lightInk ? largeDarkEdge : largeLightEdge
    : lightInk ? LOW_OPACITY_DARK_TEXT_SHADOW : LOW_OPACITY_LIGHT_TEXT_SHADOW;
  return {
    fontSize: laneFontSize,
    fontFamily,
    fontWeight: isReference ? 400 : 500,
    color: hexToRgba(resolvedHex, isReference && !keepTextOpaque ? 0.86 : 1),
    lineHeight: `${subtitleLineHeight(laneFontSize)}px`,
    overflowWrap: "anywhere" as const,
    whiteSpace: preserveLineBreaks ? "pre-line" as const : undefined,
    textShadow,
  };
}
