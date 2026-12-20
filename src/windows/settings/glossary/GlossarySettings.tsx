import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "../../../components/Icon";
import { Switch } from "../../../components/inputs/Switch";
import { writeClipboardText } from "../../../lib/clipboard/clipboard";
import { glossaryExportSet, glossaryGet, glossarySave, isTauri, listenGlossaryChanged } from "../../../lib/ipc";
import { useStore } from "../../../lib/store";
import type { GlossaryCatalog, GlossaryEntry, GlossarySet } from "../../../lib/types";
import { SettingsActionMenu } from "../controls/SettingsActionMenu";
import { SettingsConfirmation } from "../controls/SettingsConfirmation";
import { InlineFeedback, SettingsSection } from "../controls/SettingsPrimitives";
import { SettingsHelp } from "../feedback/SettingsHelp";
import { useSettingsToast } from "../feedback/useSettingsToast";
import { glossaryCopy } from "./glossaryCopy";
import { GlossaryImportDialog, type GlossaryImportResult } from "./GlossaryImportDialog";
import {
  charCount,
  createGlossaryId,
  exportGlossarySetJson,
  hasControlCharacters,
  matchGlossaryInText,
  MAX_CONTEXT_CHARS,
  MAX_ENTRIES_PER_SET,
  MAX_GLOSSARY_SETS,
  MAX_SET_NAME_CHARS,
  MAX_TERM_CHARS,
  mergeImportedEntries,
  resolveActiveTermsWithOrigin,
  resolveGlossarySupport,
  summarizeActiveGlossary,
  type ActiveGlossaryTermWithOrigin,
} from "./glossaryModel";
import "./glossary.css";

const EMPTY_CATALOG: GlossaryCatalog = {
  schemaVersion: 1,
  enabled: true,
  includeRecentContext: true,
  sets: [],
};

function renderHighlightedMatch(text: string, query: string): ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let matchIndex = lowerText.indexOf(lowerQuery, cursor);
  let key = 0;
  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      parts.push(text.slice(cursor, matchIndex));
    }
    parts.push(
      <mark key={key} className="glossary-mark">
        {text.slice(matchIndex, matchIndex + trimmed.length)}
      </mark>,
    );
    key += 1;
    cursor = matchIndex + trimmed.length;
    matchIndex = lowerText.indexOf(lowerQuery, cursor);
  }
  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }
  return parts;
}

export function GlossarySettings({
  visible,
  onOpenModels,
}: {
  visible: boolean;
  onOpenModels: () => void;
}) {
  const copy = glossaryCopy();
  const settings = useStore((state) => state.settings);
  const sessionIsActive = useStore((state) => state.session.isActive);
  const sessionIsPaused = useStore((state) => state.session.isPaused);
  const activeProfile =
    settings.profiles.find((profile) => profile.id === settings.activeProfileId)
    ?? settings.profiles[0];
  const support = resolveGlossarySupport(activeProfile, settings.targetLanguage);
  const sessionRunning = sessionIsActive || sessionIsPaused;

  const [catalog, setCatalog] = useState<GlossaryCatalog>(EMPTY_CATALOG);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Quick-add bar state
  const [newSource, setNewSource] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [entryError, setEntryError] = useState<string | null>(null);
  const sourceInputRef = useRef<HTMLInputElement>(null);
  const targetInputRef = useRef<HTMLInputElement>(null);

  // Set rename state
  const [renamingSetId, setRenamingSetId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Context textarea draft (synced with selected set)
  const [contextDraft, setContextDraft] = useState("");
  const [contextSetId, setContextSetId] = useState<string | null>(null);
  const [contextSyncedValue, setContextSyncedValue] = useState("");
  const [contextError, setContextError] = useState<string | null>(null);

  // Inline entry editing state
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editSource, setEditSource] = useState("");
  const [editTarget, setEditTarget] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  // Search, live highlight tester, flash feedback & dialogs
  const [searchQuery, setSearchQuery] = useState("");
  const [testSentence, setTestSentence] = useState("");
  const [flashedEntryIds, setFlashedEntryIds] = useState<ReadonlySet<string>>(() => new Set());
  const flashTimerRef = useRef<number | null>(null);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [pendingDeleteSet, setPendingDeleteSet] = useState<GlossarySet | null>(null);

  const mounted = useRef(true);
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const { beginToast } = useSettingsToast();

  const flashEntries = useCallback((ids: readonly string[]) => {
    if (ids.length === 0) return;
    setFlashedEntryIds(new Set(ids));
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      if (mounted.current) setFlashedEntryIds(new Set());
      flashTimerRef.current = null;
    }, 1800);
  }, []);

  const applyLoadedCatalog = useCallback((loaded: GlossaryCatalog) => {
    setCatalog(loaded);
    setSelectedSetId((current) =>
      current && loaded.sets.some((set) => set.id === current)
        ? current
        : loaded.sets[0]?.id ?? null,
    );
    setLoadState("ready");
  }, []);

  const retryLoadCatalog = useCallback(() => {
    setLoadState("loading");
    void glossaryGet()
      .then((loaded) => {
        if (mounted.current) applyLoadedCatalog(loaded);
      })
      .catch(() => {
        if (mounted.current) setLoadState("error");
      });
  }, [applyLoadedCatalog]);

  useEffect(() => {
    mounted.current = true;
    let disposed = false;
    void glossaryGet()
      .then((loaded) => {
        if (!disposed && mounted.current) applyLoadedCatalog(loaded);
      })
      .catch(() => {
        if (!disposed && mounted.current) setLoadState("error");
      });
    if (!isTauri) {
      return () => {
        disposed = true;
        mounted.current = false;
        if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      };
    }
    let unlisten: (() => void) | undefined;
    void listenGlossaryChanged((next) => {
      if (!disposed && mounted.current) applyLoadedCatalog(next);
    })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch(() => {});
    return () => {
      disposed = true;
      mounted.current = false;
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      unlisten?.();
    };
  }, [applyLoadedCatalog]);

  const selectedSet = useMemo(
    () => catalog.sets.find((set) => set.id === selectedSetId) ?? catalog.sets[0] ?? null,
    [catalog.sets, selectedSetId],
  );

  // Sync context draft whenever selected set changes or external saved context updates
  if (selectedSet && selectedSet.id !== contextSetId) {
    setContextSetId(selectedSet.id);
    setContextDraft(selectedSet.context);
    setContextSyncedValue(selectedSet.context);
    setContextError(null);
    setEditingEntryId(null);
    setEditError(null);
    setEntryError(null);
    setSearchQuery("");
  } else if (selectedSet && selectedSet.context !== contextSyncedValue) {
    if (contextDraft.trim() === contextSyncedValue.trim()) {
      setContextDraft(selectedSet.context);
    }
    setContextSyncedValue(selectedSet.context);
  } else if (!selectedSet && contextSetId !== null) {
    setContextSetId(null);
    setContextDraft("");
    setContextSyncedValue("");
    setContextError(null);
  }

  useEffect(() => {
    if (renamingSetId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingSetId]);

  const summary = useMemo(() => summarizeActiveGlossary(catalog), [catalog]);
  const activeTerms = useMemo(() => resolveActiveTermsWithOrigin(catalog), [catalog]);
  const testSegments = useMemo(
    () => matchGlossaryInText(testSentence, activeTerms),
    [activeTerms, testSentence],
  );
  const testHits = useMemo(() => {
    const unique: ActiveGlossaryTermWithOrigin[] = [];
    const seen = new Set<string>();
    let totalCount = 0;
    for (const seg of testSegments) {
      if (!seg.match) continue;
      totalCount += 1;
      if (!seen.has(seg.match.source)) {
        seen.add(seg.match.source);
        unique.push(seg.match);
      }
    }
    return { unique, totalCount };
  }, [testSegments]);

  const persistCatalog = useCallback(
    (
      nextCatalog: GlossaryCatalog,
      options?: { toastMessage?: string; silent?: boolean; selectSetId?: string | null },
    ): Promise<boolean> => {
      const notify = beginToast();
      let succeeded = false;
      const run = async () => {
        if (mounted.current) setSaving(true);
        try {
          const saved = await glossarySave(nextCatalog);
          succeeded = true;
          if (!mounted.current) return;
          setCatalog(saved);
          if (options?.selectSetId !== undefined) {
            setSelectedSetId(options.selectSetId);
          } else {
            setSelectedSetId((current) =>
              current && saved.sets.some((set) => set.id === current)
                ? current
                : saved.sets[0]?.id ?? null,
            );
          }
          if (!options?.silent) {
            const defaultToast =
              sessionRunning && !support.liveUpdate && support.level !== "unsupported" && support.level !== "originalOnly"
                ? copy.savedReconnectToast
                : copy.savedLiveToast;
            notify(options?.toastMessage ?? defaultToast);
          }
        } catch {
          if (mounted.current) notify(copy.saveFailedToast, true);
        } finally {
          if (mounted.current) setSaving(false);
        }
      };
      const queued = saveChain.current.then(run, run);
      saveChain.current = queued;
      return queued.then(() => succeeded);
    },
    [beginToast, copy.saveFailedToast, copy.savedLiveToast, copy.savedReconnectToast, sessionRunning, support.level, support.liveUpdate],
  );

  const createSet = useCallback(
    async (initial?: { name?: string; context?: string; entries?: GlossaryEntry[] }) => {
      if (catalog.sets.length >= MAX_GLOSSARY_SETS) {
        const notify = beginToast();
        notify(copy.setLimitReached(MAX_GLOSSARY_SETS), true);
        return;
      }
      const id = createGlossaryId("set");
      const name = (initial?.name?.trim() || copy.defaultSetName(catalog.sets.length + 1))
        .slice(0, MAX_SET_NAME_CHARS);
      const nextSet: GlossarySet = {
        id,
        name,
        enabled: true,
        context: initial?.context ?? "",
        entries: initial?.entries ?? [],
      };
      const nextCatalog: GlossaryCatalog = {
        ...catalog,
        sets: [...catalog.sets, nextSet],
      };
      const ok = await persistCatalog(nextCatalog, { selectSetId: id });
      if (ok && mounted.current) {
        setContextSetId(id);
        setContextDraft(nextSet.context);
        window.requestAnimationFrame(() => sourceInputRef.current?.focus());
      }
    },
    [beginToast, catalog, copy, persistCatalog],
  );

  const duplicateSelectedSet = useCallback(async () => {
    if (!selectedSet) return;
    if (catalog.sets.length >= MAX_GLOSSARY_SETS) {
      const notify = beginToast();
      notify(copy.setLimitReached(MAX_GLOSSARY_SETS), true);
      return;
    }
    const id = createGlossaryId("set");
    const clonedName = [...copy.copyName(selectedSet.name)].slice(0, MAX_SET_NAME_CHARS).join("");
    const cloned: GlossarySet = {
      ...selectedSet,
      id,
      name: clonedName,
      entries: selectedSet.entries.map((entry) => ({
        ...entry,
        id: createGlossaryId("term"),
      })),
    };
    const index = catalog.sets.findIndex((set) => set.id === selectedSet.id);
    const sets = [...catalog.sets];
    sets.splice(index + 1, 0, cloned);
    await persistCatalog({ ...catalog, sets }, { selectSetId: id });
  }, [beginToast, catalog, copy, persistCatalog, selectedSet]);

  const deleteSet = useCallback(
    async (set: GlossarySet) => {
      const sets = catalog.sets.filter((item) => item.id !== set.id);
      const nextSelected = sets[0]?.id ?? null;
      setPendingDeleteSet(null);
      await persistCatalog({ ...catalog, sets }, { selectSetId: nextSelected });
    },
    [catalog, persistCatalog],
  );

  const commitRename = useCallback(async () => {
    if (!renamingSetId) return;
    const targetSet = catalog.sets.find((set) => set.id === renamingSetId);
    setRenamingSetId(null);
    if (!targetSet) return;
    const trimmed = renameDraft.trim();
    if (!trimmed || trimmed === targetSet.name || hasControlCharacters(trimmed)) return;
    const safeName = [...trimmed].slice(0, MAX_SET_NAME_CHARS).join("");
    const sets = catalog.sets.map((set) =>
      set.id === targetSet.id ? { ...set, name: safeName } : set,
    );
    await persistCatalog({ ...catalog, sets });
  }, [catalog, persistCatalog, renameDraft, renamingSetId]);

  const contextDirty = selectedSet !== null && contextDraft.trim() !== selectedSet.context.trim();

  const saveContext = useCallback(async () => {
    if (!selectedSet) return;
    const normalized = contextDraft.replace(/\r\n?/g, "\n").trim();
    if (hasControlCharacters(normalized, true)) {
      setContextError(copy.invalidControlChars);
      return;
    }
    if (charCount(normalized) > MAX_CONTEXT_CHARS) {
      setContextError(copy.contextTooLong(MAX_CONTEXT_CHARS));
      return;
    }
    setContextError(null);
    if (normalized === selectedSet.context) return;
    const sets = catalog.sets.map((set) =>
      set.id === selectedSet.id ? { ...set, context: normalized } : set,
    );
    const ok = await persistCatalog({ ...catalog, sets });
    if (ok && mounted.current) {
      setContextDraft(normalized);
      setContextSyncedValue(normalized);
    }
  }, [catalog, contextDraft, copy, persistCatalog, selectedSet]);

  const duplicateInSelectedSet = useMemo(() => {
    if (!selectedSet) return null;
    const trimmed = newSource.trim();
    if (!trimmed) return null;
    return selectedSet.entries.find((entry) => entry.source === trimmed) ?? null;
  }, [newSource, selectedSet]);

  const handleAddTerm = useCallback(async () => {
    if (!selectedSet) return;
    const source = newSource.trim();
    const target = newTarget.trim();
    if (!source || !target) return;
    if (hasControlCharacters(source) || hasControlCharacters(target)) {
      setEntryError(copy.invalidControlChars);
      return;
    }
    if (charCount(source) > MAX_TERM_CHARS || charCount(target) > MAX_TERM_CHARS) {
      setEntryError(copy.termTooLong(MAX_TERM_CHARS));
      return;
    }
    const existingIndex = selectedSet.entries.findIndex((entry) => entry.source === source);
    if (existingIndex === -1 && selectedSet.entries.length >= MAX_ENTRIES_PER_SET) {
      setEntryError(copy.entryLimitReached(MAX_ENTRIES_PER_SET));
      return;
    }
    setEntryError(null);
    const nextEntries = [...selectedSet.entries];
    let affectedId: string;
    if (existingIndex !== -1) {
      affectedId = nextEntries[existingIndex].id;
      nextEntries[existingIndex] = {
        ...nextEntries[existingIndex],
        target,
        enabled: true,
      };
    } else {
      affectedId = createGlossaryId("term");
      nextEntries.unshift({
        id: affectedId,
        source,
        target,
        enabled: true,
      });
    }
    const sets = catalog.sets.map((set) =>
      set.id === selectedSet.id ? { ...set, entries: nextEntries } : set,
    );
    const ok = await persistCatalog({ ...catalog, sets });
    if (ok && mounted.current) {
      flashEntries([affectedId]);
      setNewSource("");
      setNewTarget("");
      sourceInputRef.current?.focus();
    }
  }, [catalog, copy, flashEntries, newSource, newTarget, persistCatalog, selectedSet]);

  const handleSourceKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (!newSource.trim()) return;
      if (newTarget.trim()) {
        void handleAddTerm();
      } else {
        targetInputRef.current?.focus();
      }
    }
  };

  const handleTargetKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter") {
      event.preventDefault();
      void handleAddTerm();
    }
  };

  const toggleEntry = useCallback(
    async (entryId: string, enabled: boolean) => {
      if (!selectedSet) return;
      const sets = catalog.sets.map((set) =>
        set.id === selectedSet.id
          ? {
            ...set,
            entries: set.entries.map((entry) =>
              entry.id === entryId ? { ...entry, enabled } : entry,
            ),
          }
          : set,
      );
      await persistCatalog({ ...catalog, sets });
    },
    [catalog, persistCatalog, selectedSet],
  );

  const deleteEntry = useCallback(
    async (entryId: string) => {
      if (!selectedSet) return;
      if (editingEntryId === entryId) {
        setEditingEntryId(null);
        setEditError(null);
      }
      const sets = catalog.sets.map((set) =>
        set.id === selectedSet.id
          ? { ...set, entries: set.entries.filter((entry) => entry.id !== entryId) }
          : set,
      );
      await persistCatalog({ ...catalog, sets });
    },
    [catalog, editingEntryId, persistCatalog, selectedSet],
  );

  const startEditingEntry = (entry: GlossaryEntry) => {
    setEditingEntryId(entry.id);
    setEditSource(entry.source);
    setEditTarget(entry.target);
    setEditError(null);
  };

  const commitEditingEntry = useCallback(async () => {
    if (!selectedSet || !editingEntryId) return;
    const source = editSource.trim();
    const target = editTarget.trim();
    if (!source || !target) return;
    if (hasControlCharacters(source) || hasControlCharacters(target)) {
      setEditError(copy.invalidControlChars);
      return;
    }
    if (charCount(source) > MAX_TERM_CHARS || charCount(target) > MAX_TERM_CHARS) {
      setEditError(copy.termTooLong(MAX_TERM_CHARS));
      return;
    }
    if (selectedSet.entries.some((entry) => entry.id !== editingEntryId && entry.source === source)) {
      setEditError(copy.duplicateSourceError);
      return;
    }
    setEditError(null);
    const editedId = editingEntryId;
    const sets = catalog.sets.map((set) =>
      set.id === selectedSet.id
        ? {
          ...set,
          entries: set.entries.map((entry) =>
            entry.id === editedId ? { ...entry, source, target } : entry,
          ),
        }
        : set,
    );
    const ok = await persistCatalog({ ...catalog, sets });
    if (ok && mounted.current) {
      setEditingEntryId(null);
      flashEntries([editedId]);
    }
  }, [catalog, copy, editSource, editTarget, editingEntryId, flashEntries, persistCatalog, selectedSet]);

  const handleImportConfirm = useCallback(
    async ({ parsed, conflictMode, includeContext }: GlossaryImportResult) => {
      setShowImportDialog(false);
      const importedContext =
        includeContext && parsed.context
          ? [...parsed.context.replace(/\r\n?/g, "\n").trim()].slice(0, MAX_CONTEXT_CHARS).join("")
          : undefined;

      if (!selectedSet) {
        const merged = mergeImportedEntries([], parsed.entries, conflictMode);
        const id = createGlossaryId("set");
        const name = (parsed.name?.trim() || copy.defaultSetName(1)).slice(0, MAX_SET_NAME_CHARS);
        const nextSet: GlossarySet = {
          id,
          name,
          enabled: true,
          context: importedContext ?? "",
          entries: merged.entries,
        };
        const ok = await persistCatalog(
          { ...catalog, sets: [...catalog.sets, nextSet] },
          {
            selectSetId: id,
            toastMessage: copy.importedToast(merged.addedCount, merged.updatedCount),
          },
        );
        if (ok && mounted.current) {
          setContextSetId(id);
          setContextDraft(nextSet.context);
          flashEntries(merged.entries.map((entry) => entry.id));
        }
        return;
      }

      const prevById = new Map(selectedSet.entries.map((entry) => [entry.id, entry]));
      const merged = mergeImportedEntries(selectedSet.entries, parsed.entries, conflictMode);
      const changedIds = merged.entries
        .filter((entry) => {
          const prev = prevById.get(entry.id);
          return !prev || prev.target !== entry.target || prev.enabled !== entry.enabled;
        })
        .map((entry) => entry.id);

      const nextContext = importedContext ?? selectedSet.context;
      const sets = catalog.sets.map((set) =>
        set.id === selectedSet.id
          ? { ...set, entries: merged.entries, context: nextContext }
          : set,
      );
      const ok = await persistCatalog(
        { ...catalog, sets },
        { toastMessage: copy.importedToast(merged.addedCount, merged.updatedCount) },
      );
      if (ok && mounted.current) {
        if (importedContext !== undefined) {
          setContextDraft(nextContext);
        }
        flashEntries(changedIds);
      }
    },
    [catalog, copy, flashEntries, persistCatalog, selectedSet],
  );

  const handleCopyJson = useCallback(async () => {
    if (!selectedSet) return;
    const notify = beginToast();
    try {
      await writeClipboardText(exportGlossarySetJson(selectedSet));
      notify(copy.copiedToast);
    } catch {
      notify(copy.saveFailedToast, true);
    }
  }, [beginToast, copy, selectedSet]);

  const handleExportJson = useCallback(async () => {
    if (!selectedSet) return;
    const notify = beginToast();
    try {
      if (isTauri) {
        const exported = await glossaryExportSet(selectedSet.id);
        if (exported) notify(copy.exportedToast);
        return;
      }
      const json = exportGlossarySetJson(selectedSet);
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const safeFilename = selectedSet.name
        .replace(/[\\/:*?"<>|]/g, "-")
        .trim() || "glossary";
      link.href = url;
      link.download = `${safeFilename}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify(copy.exportedToast);
    } catch {
      notify(copy.saveFailedToast, true);
    }
  }, [beginToast, copy, selectedSet]);

  const filteredEntries = useMemo(() => {
    if (!selectedSet) return [];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return selectedSet.entries;
    return selectedSet.entries.filter(
      (entry) =>
        entry.source.toLowerCase().includes(query)
        || entry.target.toLowerCase().includes(query),
    );
  }, [searchQuery, selectedSet]);

  const supportBannerMessage = useMemo(() => {
    const profileName = activeProfile?.name ?? "";
    switch (support.level) {
      case "full":
        return support.liveUpdate
          ? copy.supportFullLive(profileName)
          : copy.supportFullReconnect(profileName);
      case "termsOnly":
        return support.liveUpdate
          ? copy.supportTermsLive(profileName)
          : copy.supportTermsReconnect(profileName);
      case "contextOnly":
        return copy.supportContextLive(profileName);
      case "originalOnly":
        return copy.supportOriginalOnly;
      case "unsupported":
        return activeProfile ? copy.supportUnsupported(profileName) : copy.supportNoProfile;
    }
  }, [activeProfile, copy, support]);

  if (!visible) return null;

  if (loadState === "error") {
    return (
      <div className="glossary-settings">
        <SettingsSection id="glossary-error" title={copy.setsTitle} hideHeading>
          <div className="glossary-error-state">
            <InlineFeedback tone="error">{copy.loadFailed}</InlineFeedback>
            <button
              type="button"
              className="settings-button settings-button--quiet"
              onClick={retryLoadCatalog}
            >
              {copy.retryLoad}
            </button>
          </div>
        </SettingsSection>
      </div>
    );
  }

  return (
    <div className="glossary-settings" aria-busy={saving || loadState === "loading"}>
      <div
        className="glossary-support-banner"
        data-level={support.level}
        role="status"
      >
        <Icon
          name={
            support.level === "unsupported" || support.level === "originalOnly"
              ? "exclamation-triangle"
              : "checkmark-circle"
          }
        />
        <span className="glossary-support-banner__text">{supportBannerMessage}</span>
        {support.level === "unsupported" && (
          <button
            type="button"
            className="settings-link glossary-support-banner__link"
            onClick={onOpenModels}
          >
            {copy.openModels}
          </button>
        )}
      </div>

      {loadState === "ready" && catalog.sets.length === 0 ? (
        <section className="glossary-empty" aria-labelledby="glossary-empty-title">
          <div className="glossary-empty__icon">
            <Icon name="book-open" />
          </div>
          <h2 id="glossary-empty-title">{copy.emptyTitle}</h2>
          <p>{copy.emptyDescription}</p>
          <div className="glossary-empty__demo" aria-hidden="true">
            <span className="glossary-empty__demo-line">
              <mark className="glossary-hit-mark">{copy.emptySamplePair1[0]}</mark>
              {copy.emptySampleConnector[0]}
              <mark className="glossary-hit-mark">{copy.emptySamplePair2[0]}</mark>
            </span>
            <Icon name="arrow-right" className="glossary-empty__demo-arrow" />
            <span className="glossary-empty__demo-line">
              <mark className="glossary-hit-mark glossary-hit-mark--target">
                {copy.emptySamplePair1[1]}
              </mark>
              {copy.emptySampleConnector[1]}
              <mark className="glossary-hit-mark glossary-hit-mark--target">
                {copy.emptySamplePair2[1]}
              </mark>
            </span>
          </div>
          <div className="glossary-empty__actions">
            <button
              type="button"
              className="settings-button settings-button--primary"
              disabled={saving}
              onClick={() => void createSet()}
            >
              <Icon name="plus" />
              {copy.emptyCreateAction}
            </button>
            <button
              type="button"
              className="settings-button settings-button--quiet"
              disabled={saving}
              onClick={() => setShowImportDialog(true)}
            >
              <Icon name="upload" />
              {copy.emptyImportAction}
            </button>
          </div>
        </section>
      ) : selectedSet ? (
        <div className="glossary-workspace">
          <div className="glossary-control-bar">
            <div className="glossary-control-bar__switches">
              <label className="glossary-control-bar__item">
                <span>{copy.enableAll}</span>
                <SettingsHelp text={copy.enableAllHelp} label={copy.enableAll} />
                <Switch
                  checked={catalog.enabled}
                  aria-label={copy.enableAll}
                  disabled={saving}
                  onChange={(enabled) => void persistCatalog({ ...catalog, enabled })}
                />
              </label>
              <label
                className={`glossary-control-bar__item${!catalog.enabled ? " is-disabled" : ""}`}
              >
                <span>{copy.recentContextLabel}</span>
                <SettingsHelp text={copy.recentContextHelp} label={copy.recentContextLabel} />
                <Switch
                  checked={catalog.includeRecentContext}
                  aria-label={copy.recentContextLabel}
                  disabled={saving || !catalog.enabled}
                  onChange={(includeRecentContext) =>
                    void persistCatalog({ ...catalog, includeRecentContext })
                  }
                />
              </label>
            </div>
            <span
              className="glossary-live-pill"
              data-active={catalog.enabled && summary.activeTermCount > 0 ? "true" : "false"}
            >
              <span className="glossary-live-pill__dot" aria-hidden="true" />
              {copy.activeCount(summary.activeTermCount, summary.enabledSetCount)}
            </span>
          </div>

          <div className="glossary-sets-bar" role="tablist" aria-label={copy.setsTitle}>
            <div className="glossary-sets-bar__tabs">
              {catalog.sets.map((set) => {
                const isSelected = set.id === selectedSet.id;
                return (
                  <button
                    key={set.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`glossary-set-tab${isSelected ? " is-selected" : ""}${!set.enabled ? " is-disabled" : ""}`}
                    onClick={() => setSelectedSetId(set.id)}
                  >
                    <span
                      className="glossary-set-tab__dot"
                      data-enabled={catalog.enabled && set.enabled ? "true" : "false"}
                      aria-hidden="true"
                    />
                    <span className="glossary-set-tab__name">{set.name}</span>
                    <span className="glossary-set-tab__count">{set.entries.length}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="settings-button settings-button--quiet settings-button--compact glossary-sets-bar__add"
              disabled={saving || catalog.sets.length >= MAX_GLOSSARY_SETS}
              onClick={() => void createSet()}
            >
              <Icon name="plus" />
              {copy.newSet}
            </button>
          </div>

          <section className="glossary-editor" aria-label={selectedSet.name}>
            <header className="glossary-editor__header">
              <div className="glossary-editor__title-group">
                {renamingSetId === selectedSet.id ? (
                  <input
                    ref={renameInputRef}
                    type="text"
                    className="glossary-inline-rename"
                    value={renameDraft}
                    maxLength={MAX_SET_NAME_CHARS}
                    aria-label={copy.renameSet}
                    onChange={(event) => setRenameDraft(event.target.value)}
                    onBlur={() => void commitRename()}
                    onKeyDown={(event) => {
                      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void commitRename();
                      } else if (event.key === "Escape") {
                        event.preventDefault();
                        setRenamingSetId(null);
                      }
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="glossary-editor__title-button"
                    title={copy.renameSet}
                    onClick={() => {
                      setRenamingSetId(selectedSet.id);
                      setRenameDraft(selectedSet.name);
                    }}
                  >
                    <h2>{selectedSet.name}</h2>
                    <Icon name="pencil" className="glossary-editor__rename-icon" />
                  </button>
                )}
              </div>

              <div className="glossary-editor__actions">
                <label className="glossary-editor__toggle">
                  <span>{copy.setEnabledLabel}</span>
                  <Switch
                    checked={selectedSet.enabled}
                    aria-label={copy.setEnabledLabel}
                    disabled={saving}
                    onChange={(enabled) => {
                      const sets = catalog.sets.map((set) =>
                        set.id === selectedSet.id ? { ...set, enabled } : set,
                      );
                      void persistCatalog({ ...catalog, sets });
                    }}
                  />
                </label>

                <SettingsActionMenu
                  label={copy.moreActions}
                  name={selectedSet.name}
                  disabled={saving}
                  actions={[
                    {
                      id: "rename",
                      label: copy.renameSet,
                      icon: "pencil",
                      onSelect: () => {
                        setRenamingSetId(selectedSet.id);
                        setRenameDraft(selectedSet.name);
                      },
                    },
                    {
                      id: "duplicate",
                      label: copy.duplicateSet,
                      icon: "copy",
                      disabled: catalog.sets.length >= MAX_GLOSSARY_SETS,
                      onSelect: () => {
                        void duplicateSelectedSet();
                      },
                    },
                    {
                      id: "import",
                      label: copy.importAction,
                      icon: "upload",
                      onSelect: () => setShowImportDialog(true),
                    },
                    {
                      id: "copy-json",
                      label: copy.copyJsonAction,
                      icon: "clipboard",
                      onSelect: () => {
                        void handleCopyJson();
                      },
                    },
                    {
                      id: "export",
                      label: copy.exportAction,
                      icon: "download",
                      onSelect: () => {
                        void handleExportJson();
                      },
                    },
                    {
                      id: "delete",
                      label: copy.deleteSet,
                      icon: "trash",
                      destructive: true,
                      onSelect: () => setPendingDeleteSet(selectedSet),
                    },
                  ]}
                />
              </div>
            </header>

            <div className="glossary-context">
              <div className="glossary-context__header">
                <label htmlFor="glossary-context-input" className="glossary-section-label">
                  {copy.contextTitle}
                  <SettingsHelp text={copy.contextHelp} label={copy.contextTitle} />
                </label>
                <div className="glossary-context__meta">
                  {contextDirty && (
                    <button
                      type="button"
                      className="settings-button settings-button--quiet settings-button--compact"
                      disabled={saving}
                      onClick={() => void saveContext()}
                    >
                      {copy.saveContext}
                    </button>
                  )}
                  <span
                    className="glossary-char-count"
                    data-over={charCount(contextDraft) > MAX_CONTEXT_CHARS ? "true" : undefined}
                  >
                    {charCount(contextDraft)} / {MAX_CONTEXT_CHARS}
                  </span>
                </div>
              </div>
              <textarea
                id="glossary-context-input"
                className="glossary-textarea"
                rows={contextDraft.includes("\n") || contextDraft.length > 80 ? 3 : 2}
                value={contextDraft}
                placeholder={copy.contextPlaceholder}
                onChange={(event) => {
                  setContextDraft(event.target.value);
                  if (contextError) setContextError(null);
                }}
                onBlur={() => {
                  if (contextDirty) void saveContext();
                }}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                    event.preventDefault();
                    void saveContext();
                  }
                }}
              />
              {contextError && <InlineFeedback tone="error">{contextError}</InlineFeedback>}
            </div>

            <div className="glossary-terms">
              <div className="glossary-terms__toolbar">
                <div className="glossary-section-label">
                  <span>{copy.termsTitle}</span>
                  <span className="glossary-terms__count">
                    {selectedSet.entries.length} / {MAX_ENTRIES_PER_SET}
                  </span>
                </div>
                <div className="glossary-terms__tools">
                  {(selectedSet.entries.length >= 4 || searchQuery.length > 0) && (
                    <div className="glossary-search">
                      <Icon name="search" className="glossary-search__icon" />
                      <input
                        type="search"
                        value={searchQuery}
                        placeholder={copy.searchPlaceholder}
                        aria-label={copy.searchPlaceholder}
                        onChange={(event) => setSearchQuery(event.target.value)}
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    className="settings-button settings-button--quiet settings-button--compact"
                    disabled={saving}
                    onClick={() => setShowImportDialog(true)}
                  >
                    <Icon name="upload" />
                    {copy.importAction}
                  </button>
                </div>
              </div>

              <div
                className="glossary-quick-add"
                data-duplicate={duplicateInSelectedSet ? "true" : undefined}
              >
                <input
                  ref={sourceInputRef}
                  type="text"
                  className="glossary-input"
                  value={newSource}
                  placeholder={copy.sourcePlaceholder}
                  aria-label={copy.sourcePlaceholder}
                  maxLength={MAX_TERM_CHARS}
                  onChange={(event) => {
                    setNewSource(event.target.value);
                    if (entryError) setEntryError(null);
                  }}
                  onKeyDown={handleSourceKeyDown}
                />
                <Icon name="arrow-right" className="glossary-quick-add__arrow" />
                <div className="glossary-quick-add__target-wrap">
                  <input
                    ref={targetInputRef}
                    type="text"
                    className="glossary-input glossary-input--with-kbd"
                    value={newTarget}
                    placeholder={copy.targetPlaceholder}
                    aria-label={copy.targetPlaceholder}
                    maxLength={MAX_TERM_CHARS}
                    onChange={(event) => {
                      setNewTarget(event.target.value);
                      if (entryError) setEntryError(null);
                    }}
                    onKeyDown={handleTargetKeyDown}
                  />
                  <kbd className="glossary-kbd" aria-hidden="true">↵</kbd>
                </div>
                <button
                  type="button"
                  className="settings-button settings-button--primary settings-button--compact"
                  disabled={saving || !newSource.trim() || !newTarget.trim()}
                  onClick={() => void handleAddTerm()}
                >
                  <Icon name={duplicateInSelectedSet ? "checkmark" : "plus"} />
                  {duplicateInSelectedSet ? copy.updateExistingTerm : copy.addTerm}
                </button>
              </div>

              {duplicateInSelectedSet && (
                <p className="glossary-inline-hint" role="status">
                  <span className="glossary-inline-hint__dot" aria-hidden="true" />
                  {copy.duplicateSourceHint(duplicateInSelectedSet.target)}
                </p>
              )}
              {entryError && <InlineFeedback tone="error">{entryError}</InlineFeedback>}

              {selectedSet.entries.length === 0 ? (
                <p className="glossary-terms__empty">{copy.noTermsHint}</p>
              ) : filteredEntries.length === 0 ? (
                <p className="glossary-terms__empty">{copy.noSearchResults}</p>
              ) : (
                <div className="glossary-term-table">
                  <div className="glossary-term-header" aria-hidden="true">
                    <span>{copy.sourceColumn}</span>
                    <span />
                    <span>{copy.targetColumn}</span>
                  </div>
                  <ul className="glossary-term-list">
                    {filteredEntries.map((entry) => {
                      const isEditing = editingEntryId === entry.id;
                      const isOverridden = summary.overriddenEntryIds.has(entry.id);
                      const isTruncated = summary.truncatedEntryIds.has(entry.id);
                      const isDuplicateTarget = duplicateInSelectedSet?.id === entry.id;
                      const isFlashed = flashedEntryIds.has(entry.id);
                      return (
                        <li
                          key={entry.id}
                          className={`glossary-term-row${!entry.enabled ? " is-disabled" : ""}${isEditing ? " is-editing" : ""}`}
                          data-duplicate-target={isDuplicateTarget ? "true" : undefined}
                          data-flash={isFlashed ? "true" : undefined}
                        >
                          {isEditing ? (
                            <div className="glossary-term-row__edit">
                              <div className="glossary-term-row__edit-inputs">
                                <input
                                  type="text"
                                  className="glossary-input"
                                  value={editSource}
                                  aria-label={copy.sourcePlaceholder}
                                  maxLength={MAX_TERM_CHARS}
                                  autoFocus
                                  onChange={(event) => setEditSource(event.target.value)}
                                  onKeyDown={(event) => {
                                    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                                    if (event.key === "Enter") {
                                      event.preventDefault();
                                      void commitEditingEntry();
                                    } else if (event.key === "Escape") {
                                      event.preventDefault();
                                      setEditingEntryId(null);
                                      setEditError(null);
                                    }
                                  }}
                                />
                                <Icon name="arrow-right" className="glossary-quick-add__arrow" />
                                <input
                                  type="text"
                                  className="glossary-input"
                                  value={editTarget}
                                  aria-label={copy.targetPlaceholder}
                                  maxLength={MAX_TERM_CHARS}
                                  onChange={(event) => setEditTarget(event.target.value)}
                                  onKeyDown={(event) => {
                                    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                                    if (event.key === "Enter") {
                                      event.preventDefault();
                                      void commitEditingEntry();
                                    } else if (event.key === "Escape") {
                                      event.preventDefault();
                                      setEditingEntryId(null);
                                      setEditError(null);
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  className="settings-button settings-button--primary settings-button--compact"
                                  disabled={saving || !editSource.trim() || !editTarget.trim()}
                                  onClick={() => void commitEditingEntry()}
                                >
                                  {copy.saveEdit}
                                </button>
                                <button
                                  type="button"
                                  className="settings-button settings-button--quiet settings-button--compact"
                                  onClick={() => {
                                    setEditingEntryId(null);
                                    setEditError(null);
                                  }}
                                >
                                  {copy.cancelEdit}
                                </button>
                              </div>
                              {editError && <InlineFeedback tone="error">{editError}</InlineFeedback>}
                            </div>
                          ) : (
                            <>
                              <input
                                type="checkbox"
                                className="glossary-term-row__check"
                                checked={entry.enabled}
                                aria-label={copy.termEnabledLabel(entry.source)}
                                disabled={saving}
                                onChange={(event) => void toggleEntry(entry.id, event.target.checked)}
                              />
                              <button
                                type="button"
                                className="glossary-term-row__pair"
                                onClick={() => startEditingEntry(entry)}
                              >
                                <span className="glossary-term-row__source">
                                  {renderHighlightedMatch(entry.source, searchQuery)}
                                </span>
                                <Icon name="arrow-right" className="glossary-term-row__arrow" />
                                <span className="glossary-term-row__target">
                                  {renderHighlightedMatch(entry.target, searchQuery)}
                                </span>
                              </button>
                              <div className="glossary-term-row__badges">
                                {isDuplicateTarget && (
                                  <span className="glossary-badge" data-tone="warning">
                                    {copy.willUpdateBadge}
                                  </span>
                                )}
                                {isOverridden && (
                                  <span className="glossary-badge" data-tone="warning">
                                    {copy.overriddenBadge}
                                    <SettingsHelp text={copy.overriddenHelp} label={copy.overriddenBadge} />
                                  </span>
                                )}
                                {isTruncated && (
                                  <span className="glossary-badge" data-tone="danger">
                                    {copy.truncatedBadge}
                                  </span>
                                )}
                              </div>
                              <div className="glossary-term-row__actions">
                                <button
                                  type="button"
                                  className="glossary-icon-button"
                                  aria-label={copy.editTerm(entry.source)}
                                  disabled={saving}
                                  onClick={() => startEditingEntry(entry)}
                                >
                                  <Icon name="pencil" />
                                </button>
                                <button
                                  type="button"
                                  className="glossary-icon-button glossary-icon-button--danger"
                                  aria-label={copy.deleteTerm(entry.source)}
                                  disabled={saving}
                                  onClick={() => void deleteEntry(entry.id)}
                                >
                                  <Icon name="trash" />
                                </button>
                              </div>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {(selectedSet.entries.length > 0 || activeTerms.length > 0) && (
                <div className="glossary-match-tester">
                  <div className="glossary-match-tester__header">
                    <label htmlFor="glossary-match-input" className="glossary-section-label">
                      <Icon name="sparkles" className="glossary-match-tester__icon" />
                      {copy.testMatchLabel}
                    </label>
                    {testSentence.trim() && (
                      <span
                        className="glossary-pill"
                        data-tone={testHits.totalCount > 0 ? "success" : "muted"}
                      >
                        {testHits.totalCount > 0
                          ? copy.testMatchHits(testHits.totalCount)
                          : copy.testMatchNoHits}
                      </span>
                    )}
                  </div>
                  <input
                    id="glossary-match-input"
                    type="text"
                    className="glossary-input glossary-match-tester__input"
                    value={testSentence}
                    placeholder={copy.testMatchPlaceholder}
                    onChange={(event) => setTestSentence(event.target.value)}
                  />
                  {testSentence.trim() && (
                    <div className="glossary-match-tester__result" aria-live="polite">
                      <p className="glossary-match-tester__preview">
                        {testSegments.map((segment, index) =>
                          segment.match ? (
                            <mark
                              key={`${segment.match.source}-${index}`}
                              className="glossary-hit-mark"
                              title={`${segment.match.source} → ${segment.match.target} (${segment.match.setName})`}
                            >
                              {segment.text}
                            </mark>
                          ) : (
                            <span key={index}>{segment.text}</span>
                          ),
                        )}
                      </p>
                      {testHits.unique.length > 0 && (
                        <div className="glossary-match-tester__chips">
                          {testHits.unique.map((hit) => (
                            <span key={`${hit.setId}-${hit.source}`} className="glossary-hit-chip">
                              <span className="glossary-hit-chip__source">{hit.source}</span>
                              <Icon name="arrow-right" className="glossary-hit-chip__arrow" />
                              <span className="glossary-hit-chip__target">{hit.target}</span>
                              {summary.enabledSetCount > 1 && (
                                <span className="glossary-hit-chip__set">{hit.setName}</span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}

      {showImportDialog && (
        <GlossaryImportDialog
          existingEntries={selectedSet?.entries ?? []}
          onCancel={() => setShowImportDialog(false)}
          onConfirm={(result) => void handleImportConfirm(result)}
        />
      )}

      {pendingDeleteSet && (
        <SettingsConfirmation
          message={copy.deleteSetConfirm(pendingDeleteSet.name)}
          disabled={saving}
          onCancel={() => setPendingDeleteSet(null)}
          onConfirm={() => void deleteSet(pendingDeleteSet)}
        />
      )}
    </div>
  );
}
