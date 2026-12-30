const MIN_REPEAT_COUNT = 12;
const MIN_REPEAT_CODE_POINTS = 120;
const MAX_PHRASE_CODE_POINTS = 32;
const SEPARATOR = /^[\s\p{P}]$/u;
const WHITESPACE = /^\s$/u;

// A foldable run has at least 120 - 32 = 88 consecutive matches at
// its period. Any such interval contains a complete aligned 44-point
// chunk. A hit only warrants the exact scan, never a fold by itself.
function mayRepeat(points: string[]): boolean {
  const chunk = Math.floor((MIN_REPEAT_CODE_POINTS - MAX_PHRASE_CODE_POINTS) / 2);
  if (chunk < 1) return true;
  const maxPeriod = Math.min(MAX_PHRASE_CODE_POINTS, Math.floor(points.length / MIN_REPEAT_COUNT));
  for (let start = 0; start + chunk < points.length; start += chunk) {
    const limit = Math.min(maxPeriod, points.length - start - chunk);
    for (let period = 1; period <= limit; period += 1) {
      let offset = 0;
      while (offset < chunk && points[start + offset] === points[start + offset + period]) offset += 1;
      if (offset === chunk) return true;
    }
  }
  return false;
}

// Only invoked for an actual fold. Segmenter offsets are UTF-16, while
// the repetition detector indexes Unicode code points.
function graphemeBreaks(text: string, points: string[]): Uint8Array | null {
  // A partial table is unsafe. Abort the whole projection on missing,
  // interrupted or inconsistent segmentation, without retrying per run.
  try {
    if (typeof Intl === "undefined" || typeof Intl.Segmenter !== "function") return null;
    const breaks = new Uint8Array(points.length + 1);
    let point = 0;
    let offset = 0;
    const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text);
    for (const { index, segment } of segments) {
      if (index !== offset || !segment.length) return null;
      breaks[point] = 1;
      const end = index + segment.length;
      while (offset < end && point < points.length) offset += points[point++].length;
      if (offset !== end) return null;
    }
    if (offset !== text.length) return null;
    breaks[points.length] = 1;
    return breaks;
  } catch {
    return null;
  }
}

// The renderer consumes whole runs from the left. Two candidate periods
// (at most 32) share at least 120 points, so their gcd is also a period
// of that overlap (Fine–Wilf). The shortest period divides every longer
// candidate and covers at least as many whole points. Defer delimiters
// and any unresolved suffix to the ordinary scan.
function leadingRuns(points: string[], periods: Uint8Array, counts: Uint32Array): number {
  let start = 0;
  // Bound the search through plain prefixes and gaps across the entire
  // caption. A miss must rule out every period before we advance.
  let budget = MIN_REPEAT_CODE_POINTS * MAX_PHRASE_CODE_POINTS;
  if (MIN_REPEAT_CODE_POINTS < 2 * MAX_PHRASE_CODE_POINTS) return start;
  while (points.length - start >= MIN_REPEAT_CODE_POINTS) {
    let comparisons = 0;
    let period = 1;
    for (; period <= MAX_PHRASE_CODE_POINTS; period += 1) {
      let end = start + period;
      while (end < points.length && points[end] === points[end - period]) end += 1;
      const count = Math.floor((end - start) / period);
      if (count < MIN_REPEAT_COUNT || count * period < MIN_REPEAT_CODE_POINTS) {
        comparisons += end - start - period + 1;
        continue;
      }
      if (points.slice(start, start + period).some(point => SEPARATOR.test(point))) return start;
      periods[start] = period;
      counts[start] = count;
      start += count * period;
      break;
    }
    if (period > MAX_PHRASE_CODE_POINTS) {
      budget -= comparisons;
      if (budget <= 0) return start;
      start += 1;
    }
  }
  return start;
}

function scanSuffix(points: string[], unresolved: number, periods: Uint8Array, counts: Uint32Array): void {
  const length = points.length;
  const separatorCounts = new Uint32Array(length + 1);
  const nonWhitespaceCounts = new Uint32Array(length + 1);
  for (let index = 0; index < length; index += 1) {
    separatorCounts[index + 1] = separatorCounts[index] + Number(SEPARATOR.test(points[index]));
    nonWhitespaceCounts[index + 1] = nonWhitespaceCounts[index] + Number(!WHITESPACE.test(points[index]));
  }

  const separated = new Uint8Array(length);
  for (let period = 1; period <= MAX_PHRASE_CODE_POINTS; period += 1) {
    let matching = 0;
    for (let start = length - period - 1; start >= unresolved; start -= 1) {
      matching = points[start] === points[start + period] ? matching + 1 : 0;
      const count = 1 + Math.floor(matching / period);
      const span = count * period;
      if (count < MIN_REPEAT_COUNT || span < MIN_REPEAT_CODE_POINTS
        || nonWhitespaceCounts[start + period] === nonWhitespaceCounts[start]) continue;

      const hasSeparator = Number(separatorCounts[start + period] > separatorCounts[start]);
      // A delimited phrase must end at a separator and start at a real text
      // boundary. Otherwise a partial prefix could rotate the same period
      // into a representative with its words in the wrong order. Quoted or
      // bracketed units at those boundaries still qualify.
      const endsWithSeparator = separatorCounts[start + period] > separatorCounts[start + period - 1];
      const startsAtBoundary = start === 0 || separatorCounts[start] > separatorCounts[start - 1];
      if (hasSeparator && (!endsWithSeparator || !startsAtBoundary)) continue;
      const previousSpan = periods[start] * counts[start];
      // Prefer an actual delimited phrase and its shortest exact period, rather
      // than displaying several copies as one larger invented representative.
      if (hasSeparator > separated[start]
        || (hasSeparator === separated[start]
          && (span > previousSpan || (span === previousSpan && period < periods[start])))) {
        periods[start] = period;
        counts[start] = count;
        separated[start] = hasSeparator;
      }
    }
  }
}

/**
 * A compact-display projection only. The caller retains the unmodified caption
 * for reading, accessibility, translation, and opted-in session history.
 *
 * Each unresolved period (1–32 Unicode code points) gets one backwards comparison pass.
 * A match length gives the exact number of whole repeated units at that offset.
 * This is O(32n) time and O(n) extra space, including adversarial 64 KiB captions;
 * it never searches each suffix again or uses a repetition backtracking regex.
 */
export function compactRepetition(text: string): string {
  if (text.length < MIN_REPEAT_CODE_POINTS) return text;
  const points = Array.from(text);
  const length = points.length;
  if (length < MIN_REPEAT_CODE_POINTS || !mayRepeat(points)) return text;

  const periods = new Uint8Array(length);
  const counts = new Uint32Array(length);
  const unresolved = leadingRuns(points, periods, counts);
  if (length - unresolved >= MIN_REPEAT_CODE_POINTS) scanSuffix(points, unresolved, periods, counts);

  const pieces: string[] = [];
  let copyFrom = 0;
  let breaks: Uint8Array | undefined;
  let needsBreaks: boolean | undefined;
  for (let start = 0; start < length;) {
    const period = periods[start];
    if (period === 0) {
      start += 1;
      continue;
    }
    const end = start + period * counts[start];
    // ASCII only joins CR/LF. For other text verify all splice points,
    // including the position of the counter before trailing whitespace.
    needsBreaks ??= /\P{ASCII}|\r\n/u.test(text);
    if (needsBreaks) {
      if (!breaks) {
        const table = graphemeBreaks(text, points);
        if (!table) return text;
        breaks = table;
      }
      let labelEnd = start + period;
      while (labelEnd > start && WHITESPACE.test(points[labelEnd - 1])) labelEnd -= 1;
      if (!breaks[start] || !breaks[labelEnd] || !breaks[start + period] || !breaks[end]) {
        // Preserve the entire unsafe run rather than rotating to a suffix.
        start = end;
        continue;
      }
    }
    pieces.push(points.slice(copyFrom, start).join(""));
    const phrase = points.slice(start, start + period).join("");
    const trailingWhitespace = phrase.match(/\s+$/u)?.[0] ?? "";
    pieces.push(`${phrase.trimEnd()} ×${counts[start]}${trailingWhitespace}`);
    start = end;
    copyFrom = start;
  }
  if (copyFrom === 0) return text;
  pieces.push(points.slice(copyFrom).join(""));
  return pieces.join("");
}
