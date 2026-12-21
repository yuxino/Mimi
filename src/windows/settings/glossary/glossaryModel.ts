import {
  isIndependentAsrProfile,
  textTranslationForProfile,
  usesAlibabaRealtime,
} from "../../../lib/providers/providerCapabilities";
import type {
  GlossaryCatalog,
  GlossaryEntry,
  GlossarySet,
  ServiceProfile,
  TargetLanguage,
} from "../../../lib/types";

export const MAX_GLOSSARY_SETS = 20;
export const MAX_ENTRIES_PER_SET = 200;
export const MAX_ACTIVE_TERMS = 200;
export const MAX_SET_NAME_CHARS = 80;
export const MAX_TERM_CHARS = 120;
export const MAX_CONTEXT_CHARS = 1_000;
export const MAX_ACTIVE_CONTEXT_CHARS = 1_500;

export type GlossarySupportLevel =
  | "full"
  | "termsOnly"
  | "contextOnly"
  | "originalOnly"
  | "unsupported";

export interface GlossarySupportInfo {
  level: GlossarySupportLevel;
  liveUpdate: boolean;
  supportsRecentContext: boolean;
}

export function resolveGlossarySupport(
  profile: ServiceProfile | undefined,
  targetLanguage: TargetLanguage,
): GlossarySupportInfo {
  if (!profile) {
    return { level: "unsupported", liveUpdate: false, supportsRecentContext: false };
  }
  if (targetLanguage === "original") {
    return { level: "originalOnly", liveUpdate: false, supportsRecentContext: false };
  }
  if (usesAlibabaRealtime(profile)) {
    return { level: "termsOnly", liveUpdate: false, supportsRecentContext: false };
  }
  const route = textTranslationForProfile(profile);
  const alibabaAsr = profile.provider === "alibabaCloud" || profile.provider === "deepLX";
  if (isIndependentAsrProfile(profile) || alibabaAsr) {
    if (route === "openAICompatible" || route === "chatMock" || route === "xAI") {
      return { level: "full", liveUpdate: true, supportsRecentContext: true };
    }
    if (route === "deepL") {
      return { level: "contextOnly", liveUpdate: true, supportsRecentContext: false };
    }
    if (route === "followService" && alibabaAsr) {
      const model = profile.qwenMtModel ?? "lite";
      return {
        level: model === "lite" ? "termsOnly" : "full",
        liveUpdate: true,
        supportsRecentContext: false,
      };
    }
    return { level: "unsupported", liveUpdate: false, supportsRecentContext: false };
  }
  if (profile.provider === "xAIRealtime" || profile.provider === "openRouterRealtime") {
    return { level: "full", liveUpdate: false, supportsRecentContext: false };
  }
  return { level: "unsupported", liveUpdate: false, supportsRecentContext: false };
}

export interface ActiveGlossarySummary {
  enabledSetCount: number;
  activeTermCount: number;
  totalTermCount: number;
  hasActiveContext: boolean;
  contextLength: number;
  /** Enabled entries shadowed by an earlier enabled entry with the same source. */
  overriddenEntryIds: ReadonlySet<string>;
  /** Enabled entries dropped because the global active term limit was reached. */
  truncatedEntryIds: ReadonlySet<string>;
}

export function summarizeActiveGlossary(catalog: GlossaryCatalog): ActiveGlossarySummary {
  let enabledSetCount = 0;
  let activeTermCount = 0;
  let totalTermCount = 0;
  let contextLength = 0;
  const seenSources = new Set<string>();
  const overriddenEntryIds = new Set<string>();
  const truncatedEntryIds = new Set<string>();

  for (const set of catalog.sets) {
    totalTermCount += set.entries.length;
    if (!catalog.enabled || !set.enabled) continue;
    enabledSetCount += 1;
    const context = set.context.trim();
    // Rust separates non-empty notes with two newlines before truncation.
    if (context) contextLength += charCount(context) + (contextLength ? 2 : 0);
    for (const entry of set.entries) {
      if (!entry.enabled) continue;
      const source = entry.source.trim();
      const target = entry.target.trim();
      if (!source || !target) continue;
      if (seenSources.has(source)) {
        overriddenEntryIds.add(entry.id);
        continue;
      }
      if (activeTermCount >= MAX_ACTIVE_TERMS) {
        truncatedEntryIds.add(entry.id);
        continue;
      }
      seenSources.add(source);
      activeTermCount += 1;
    }
  }

  return {
    enabledSetCount,
    activeTermCount,
    totalTermCount,
    hasActiveContext: contextLength > 0,
    contextLength,
    overriddenEntryIds,
    truncatedEntryIds,
  };
}

export function createGlossaryId(prefix: "set" | "term"): string {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${random}`;
}

export function hasControlCharacters(value: string, allowNewline = false): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (allowNewline && (code === 10 || code === 13 || code === 9)) continue;
    if (code < 32 || (code >= 127 && code <= 159)) return true;
    // Reject unpaired UTF-16 surrogates before passing JSON to Rust.
    if (code >= 0xd800 && code <= 0xdfff) {
      if ((value.codePointAt(i) ?? 0) <= 0xffff) return true;
      i += 1;
    }
  }
  return false;
}

export function charCount(value: string): number {
  return [...value].length;
}

export interface ParsedGlossaryTerm {
  enabled?: boolean;
  source: string;
  target: string;
}

export type ParsedGlossaryFormat = "json" | "csv" | "text";

export interface ParsedGlossaryImport {
  enabled?: boolean;
  entries: ParsedGlossaryTerm[];
  context?: string;
  name?: string;
  skippedCount: number;
  format?: ParsedGlossaryFormat;
}

const SOURCE_KEYS = ["source", "term", "from", "original", "src", "key"] as const;
const TARGET_KEYS = ["target", "translation", "to", "translated", "dst", "value"] as const;
const HEADER_SOURCES = new Set(["source", "term", "from", "original", "原文", "术语", "原词", "用語"]);
const HEADER_TARGETS = new Set(["target", "translation", "to", "translated", "译文", "译法", "譯文", "訳語"]);

function pickString(record: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string") return value;
  }
  return null;
}

function pushValidPair(
  rawSource: string,
  rawTarget: string,
  out: ParsedGlossaryTerm[],
  seen: Map<string, number>,
  incrementSkipped: () => void,
  enabled = true,
) {
  const source = rawSource.trim();
  const target = rawTarget.trim();
  if (
    !source
    || !target
    || hasControlCharacters(source)
    || hasControlCharacters(target)
    || charCount(source) > MAX_TERM_CHARS
    || charCount(target) > MAX_TERM_CHARS
  ) {
    incrementSkipped();
    return;
  }
  const term = enabled ? { source, target } : { source, target, enabled };
  const existingIndex = seen.get(source);
  if (existingIndex !== undefined) {
    out[existingIndex] = term;
    incrementSkipped();
  } else {
    seen.set(source, out.length);
    out.push(term);
  }
}

function parseJsonImport(raw: string): ParsedGlossaryImport | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    // Never reinterpret broken JSON punctuation as CSV term pairs.
    return { entries: [], skippedCount: 1, format: "json" };
  }
  const entries: ParsedGlossaryTerm[] = [];
  const seen = new Map<string, number>();
  let skippedCount = 0;
  let context: string | undefined;
  let name: string | undefined;
  const skip = () => { skippedCount += 1; };

  const ingestArray = (items: unknown[]) => {
    for (const item of items) {
      if (item && typeof item === "object" && !Array.isArray(item)) {
        const record = item as Record<string, unknown>;
        const source = pickString(record, SOURCE_KEYS);
        const target = pickString(record, TARGET_KEYS);
        if (source !== null && target !== null
          && (record.enabled === undefined || typeof record.enabled === "boolean")) {
          pushValidPair(source, target, entries, seen, skip, record.enabled);
        } else {
          skip();
        }
      } else {
        skip();
      }
    }
  };

  if (Array.isArray(parsed)) {
    ingestArray(parsed);
    return { entries, skippedCount, format: "json" };
  }

  if (parsed && typeof parsed === "object") {
    const record = parsed as Record<string, unknown>;
    if (typeof record.name === "string" && record.name.trim()) {
      name = record.name.trim();
    }
    if (typeof record.context === "string" && record.context.trim()) {
      context = record.context.replace(/\r\n?/g, "\n").trim();
    }
    if (Array.isArray(record.entries)) {
      ingestArray(record.entries);
      return { entries, context, name, enabled: record.enabled !== false, skippedCount, format: "json" };
    }
    if (Array.isArray(record.terms)) {
      ingestArray(record.terms);
      return { entries, context, name, enabled: record.enabled !== false, skippedCount, format: "json" };
    }
    if (Array.isArray(record.sets)) {
      const contexts: string[] = [];
      for (const set of record.sets) {
        if (!set || typeof set !== "object" || Array.isArray(set)) continue;
        const setRecord = set as Record<string, unknown>;
        // Flattening into one set must never activate hidden notes or terms.
        if (setRecord.enabled === false) {
          skippedCount += Array.isArray(setRecord.entries) ? setRecord.entries.length : 0;
          continue;
        }
        if (!name && typeof setRecord.name === "string" && setRecord.name.trim()) {
          name = setRecord.name.trim();
        }
        if (typeof setRecord.context === "string" && setRecord.context.trim()) {
          contexts.push(setRecord.context.replace(/\r\n?/g, "\n").trim());
        }
        if (Array.isArray(setRecord.entries)) {
          ingestArray(setRecord.entries);
        }
      }
      if (!context && contexts.length > 0) {
        context = contexts.join("\n\n");
      }
      return { entries, context, name, enabled: record.enabled !== false, skippedCount, format: "json" };
    }
    // Plain dictionary format: { "みこ": "樱巫女", ... }
    for (const [key, value] of Object.entries(record)) {
      if (typeof value === "string") {
        pushValidPair(key, value, entries, seen, skip);
      } else {
        skip();
      }
    }
    return { entries, skippedCount, format: "json" };
  }
  return null;
}

function splitCsvRow(line: string): [string, string] | null {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current);
  if (inQuotes || fields.length !== 2) return null;
  return [fields[0], fields[1]];
}

function parseLinePair(line: string): [string, string] | null {
  if (line.startsWith('"') && line.includes(",")) return splitCsvRow(line);
  const delimiter = /\t|=>|->|→|=|,/.exec(line);
  if (!delimiter || delimiter.index === 0) return null;
  if (delimiter[0] === ",") return splitCsvRow(line);
  return [line.slice(0, delimiter.index), line.slice(delimiter.index + delimiter[0].length)];
}

export function parseGlossaryImport(raw: string): ParsedGlossaryImport {
  const jsonResult = parseJsonImport(raw);
  if (jsonResult !== null) return jsonResult;

  const entries: ParsedGlossaryTerm[] = [];
  const seen = new Map<string, number>();
  let skippedCount = 0;
  const skip = () => { skippedCount += 1; };
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");

  let sawDelimited = false;
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) continue;
    if (trimmed.includes("\t") || trimmed.includes(",")) sawDelimited = true;
    const pair = parseLinePair(trimmed);
    if (!pair) {
      skip();
      continue;
    }
    if (
      entries.length === 0
      && HEADER_SOURCES.has(pair[0].trim().toLowerCase())
      && HEADER_TARGETS.has(pair[1].trim().toLowerCase())
    ) {
      continue;
    }
    pushValidPair(pair[0], pair[1], entries, seen, skip);
  }

  return { entries, skippedCount, format: sawDelimited ? "csv" : "text" };
}

export type GlossaryImportConflictMode = "overwrite" | "skip";

export function mergeImportedEntries(
  existing: readonly GlossaryEntry[],
  imported: readonly ParsedGlossaryTerm[],
  mode: GlossaryImportConflictMode,
): {
  entries: GlossaryEntry[];
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  overflowCount: number;
} {
  const next = existing.map((entry) => ({ ...entry }));
  const indexBySource = new Map<string, number>();
  next.forEach((entry, index) => {
    const key = entry.source.trim();
    if (!indexBySource.has(key)) indexBySource.set(key, index);
  });

  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let overflowCount = 0;

  for (const item of imported) {
    const source = item.source.trim();
    const target = item.target.trim();
    if (!source || !target) continue;
    const existingIndex = indexBySource.get(source);
    if (existingIndex !== undefined) {
      if (mode === "overwrite") {
        if (next[existingIndex].target !== target || next[existingIndex].enabled !== (item.enabled ?? true)) {
          next[existingIndex] = { ...next[existingIndex], target, enabled: item.enabled ?? true };
          updatedCount += 1;
        } else {
          skippedCount += 1;
        }
      } else {
        skippedCount += 1;
      }
      continue;
    }
    if (next.length >= MAX_ENTRIES_PER_SET) {
      overflowCount += 1;
      continue;
    }
    indexBySource.set(source, next.length);
    next.push({
      id: createGlossaryId("term"),
      source,
      target,
      enabled: item.enabled ?? true,
    });
    addedCount += 1;
  }

  return { entries: next, addedCount, updatedCount, skippedCount, overflowCount };
}

export function exportGlossarySetJson(set: GlossarySet): string {
  return JSON.stringify(
    {
      name: set.name,
      ...(set.enabled ? {} : { enabled: false }),
      ...(set.context.trim() ? { context: set.context } : {}),
      entries: set.entries.map((entry) => ({
        source: entry.source,
        target: entry.target,
        ...(entry.enabled ? {} : { enabled: false }),
      })),
    },
    null,
    2,
  );
}

export interface ActiveGlossaryTermWithOrigin {
  source: string;
  target: string;
  setId: string;
  setName: string;
}

export function resolveActiveTermsWithOrigin(
  catalog: GlossaryCatalog,
): ActiveGlossaryTermWithOrigin[] {
  if (!catalog.enabled) return [];
  const seen = new Set<string>();
  const terms: ActiveGlossaryTermWithOrigin[] = [];
  for (const set of catalog.sets) {
    if (!set.enabled) continue;
    for (const entry of set.entries) {
      if (!entry.enabled || terms.length >= MAX_ACTIVE_TERMS) continue;
      const source = entry.source.trim();
      const target = entry.target.trim();
      if (!source || !target || seen.has(source)) continue;
      seen.add(source);
      terms.push({ source, target, setId: set.id, setName: set.name });
    }
  }
  return terms;
}

export interface GlossaryTextSegment {
  text: string;
  match?: ActiveGlossaryTermWithOrigin;
}

/** Longest-match-first non-overlapping term highlighter for live match preview. */
export function matchGlossaryInText(
  input: string,
  activeTerms: readonly ActiveGlossaryTermWithOrigin[],
): GlossaryTextSegment[] {
  if (!input) return [];
  if (activeTerms.length === 0) return [{ text: input }];

  const sorted = [...activeTerms].sort((a, b) => b.source.length - a.source.length);
  const segments: GlossaryTextSegment[] = [];
  let cursor = 0;
  let plainStart = 0;

  while (cursor < input.length) {
    let matched: ActiveGlossaryTermWithOrigin | undefined;
    for (const term of sorted) {
      if (input.startsWith(term.source, cursor)) {
        matched = term;
        break;
      }
    }
    if (matched) {
      if (cursor > plainStart) {
        segments.push({ text: input.slice(plainStart, cursor) });
      }
      segments.push({ text: matched.source, match: matched });
      cursor += matched.source.length;
      plainStart = cursor;
    } else {
      cursor += 1;
    }
  }
  if (plainStart < input.length) {
    segments.push({ text: input.slice(plainStart) });
  }
  return segments;
}

export interface ImportPreviewItem {
  source: string;
  target: string;
  status: "add" | "update" | "skip" | "overflow";
  previousTarget?: string;
}

export function buildImportPreviewItems(
  existing: readonly GlossaryEntry[],
  imported: readonly ParsedGlossaryTerm[],
  mode: GlossaryImportConflictMode,
): ImportPreviewItem[] {
  const existingBySource = new Map<string, GlossaryEntry>();
  for (const entry of existing) {
    const key = entry.source.trim();
    if (!existingBySource.has(key)) existingBySource.set(key, entry);
  }
  let projectedCount = existing.length;
  const items: ImportPreviewItem[] = [];
  for (const item of imported) {
    const source = item.source.trim();
    const target = item.target.trim();
    if (!source || !target) continue;
    const prev = existingBySource.get(source);
    if (prev) {
      if (mode === "overwrite" && (prev.target !== target || prev.enabled !== (item.enabled ?? true))) {
        items.push({ source, target, status: "update", previousTarget: prev.target });
      } else {
        items.push({ source, target, status: "skip", previousTarget: prev.target });
      }
    } else if (projectedCount >= MAX_ENTRIES_PER_SET) {
      items.push({ source, target, status: "overflow" });
    } else {
      projectedCount += 1;
      items.push({ source, target, status: "add" });
    }
  }
  return items;
}
