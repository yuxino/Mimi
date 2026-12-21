import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Icon } from "../../../components/Icon";
import type { GlossaryEntry } from "../../../lib/types";
import { SettingsConfirmation } from "../controls/SettingsConfirmation";
import { glossaryCopy } from "./glossaryCopy";
import {
  buildImportPreviewItems,
  charCount,
  hasControlCharacters,
  MAX_CONTEXT_CHARS,
  mergeImportedEntries,
  parseGlossaryImport,
  type GlossaryImportConflictMode,
  type ParsedGlossaryImport,
} from "./glossaryModel";

export interface GlossaryImportResult {
  parsed: ParsedGlossaryImport;
  conflictMode: GlossaryImportConflictMode;
  includeContext: boolean;
}

const MAX_VISIBLE_PREVIEW_ITEMS = 40;
const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

export function GlossaryImportDialog({
  existingEntries,
  saving,
  onCancel,
  onConfirm,
}: {
  saving: boolean;
  existingEntries: readonly GlossaryEntry[];
  onCancel: () => void;
  onConfirm: (result: GlossaryImportResult) => void;
}) {
  const copy = glossaryCopy();
  const [rawText, setRawText] = useState("");
  const [sourceFilename, setSourceFilename] = useState<string | null>(null);
  const [editingSource, setEditingSource] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [conflictMode, setConflictMode] = useState<GlossaryImportConflictMode>("overwrite");
  const [includeContext, setIncludeContext] = useState(true);
  const [fileError, setFileError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const readerRef = useRef<FileReader | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(
    () => (rawText.trim() ? parseGlossaryImport(rawText) : { entries: [], skippedCount: 0 }),
    [rawText],
  );
  const preview = useMemo(
    () => mergeImportedEntries(existingEntries, parsed.entries, conflictMode),
    [existingEntries, parsed.entries, conflictMode],
  );
  const previewItems = useMemo(
    () => buildImportPreviewItems(existingEntries, parsed.entries, conflictMode),
    [existingEntries, parsed.entries, conflictMode],
  );
  const effectiveChanges = preview.addedCount + preview.updatedCount;
  const hasImportableContext = Boolean(parsed.context && includeContext);
  const hasParsedContent = previewItems.length > 0 || Boolean(parsed.context);
  const contextError = hasImportableContext && parsed.context
    ? hasControlCharacters(parsed.context, true) ? copy.invalidControlChars
      : charCount(parsed.context) > MAX_CONTEXT_CHARS ? copy.contextTooLong(MAX_CONTEXT_CHARS) : null
    : null;
  const canSubmit = !saving && !reading && !fileError && !contextError && (effectiveChanges > 0 || hasImportableContext);
  const showRawEditor = !hasParsedContent || editingSource;

  const replaceSource = (value: string, filename: string | null, editing = false) => {
    readerRef.current?.abort();
    readerRef.current = null;
    setReading(false);
    const tooLarge = value.length > MAX_IMPORT_BYTES || new Blob([value]).size > MAX_IMPORT_BYTES;
    setFileError(tooLarge ? copy.importTooLarge : null);
    if (tooLarge) return;
    setRawText(value);
    setSourceFilename(filename);
    setEditingSource(editing);
  };

  const loadFile = (file: File) => {
    replaceSource("", null);
    if (file.size > MAX_IMPORT_BYTES) {
      setFileError(copy.importTooLarge);
      return;
    }
    const reader = new FileReader();
    readerRef.current = reader;
    setReading(true);
    reader.onerror = () => {
      if (readerRef.current !== reader) return;
      setReading(false);
      setFileError(copy.importNoValidEntries);
    };
    reader.onload = () => {
      if (readerRef.current !== reader || typeof reader.result !== "string") return;
      replaceSource(reader.result, file.name);
      if (!reader.result.trim()) setFileError(copy.importNoValidEntries);
    };
    reader.readAsText(file);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    loadFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    if (!draggingFile) setDraggingFile(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDraggingFile(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDraggingFile(false);
    if (saving) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      loadFile(file);
      return;
    }
    const droppedText = event.dataTransfer.getData("text/plain");
    if (droppedText.trim()) {
      replaceSource(droppedText, null);
    }
  };

  const formatLabel = () => {
    switch (parsed.format) {
      case "json":
        return copy.importFormatJson;
      case "csv":
        return copy.importFormatCsv;
      default:
        return copy.importFormatText;
    }
  };

  const statusBadge = (status: "add" | "update" | "skip" | "overflow") => {
    switch (status) {
      case "add":
        return copy.importBadgeAdd;
      case "update":
        return copy.importBadgeUpdate;
      case "skip":
        return copy.importBadgeSkip;
      case "overflow":
        return copy.importBadgeOverflow;
    }
  };

  return (
    <SettingsConfirmation
      message={copy.importDialogTitle}
      variant="default"
      confirmIcon="upload"
      cancelLabel={copy.cancel}
      confirmLabel={effectiveChanges ? copy.importConfirm(effectiveChanges) : copy.importAction}
      disabled={!canSubmit}
      onCancel={onCancel}
      onConfirm={() => {
        if (!canSubmit) return;
        onConfirm({ parsed, conflictMode, includeContext });
      }}
    >
      <div
        className="glossary-import-dialog"
        aria-busy={reading || saving}
        inert={saving}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,.tsv,.txt,text/plain,application/json"
          hidden
          onChange={handleFileChange}
        />

        {fileError && <p className="glossary-import-dialog__error" role="alert">{fileError}</p>}
        {hasParsedContent && (
          <div className="glossary-import-source-bar">
            <div className="glossary-import-source-bar__info">
              <span className="glossary-import-source-bar__format">{formatLabel()}</span>
              <span className="glossary-import-source-bar__name">
                {sourceFilename ?? parsed.name ?? copy.importDialogHint}
              </span>
            </div>
            <div className="glossary-import-source-bar__actions">
              <button
                type="button"
                className="glossary-text-action"
                onClick={() => setEditingSource((open) => !open)}
              >
                {editingSource ? copy.importSourceDone : copy.importSourceEdit}
              </button>
              <button
                type="button"
                className="glossary-text-action"
                onClick={() => {
                  replaceSource("", null);
                }}
              >
                {copy.importSourceClear}
              </button>
            </div>
          </div>
        )}

        {!hasParsedContent && (
          <button
            type="button"
            className="glossary-import-dropzone"
            data-dragging={draggingFile ? "true" : undefined}
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="glossary-import-dropzone__icon">
              <Icon name="upload" />
            </span>
            <span className="glossary-import-dropzone__title">{copy.importDropzoneTitle}</span>
            <span className="glossary-import-dropzone__hint">{copy.importDialogHint}</span>
          </button>
        )}

        {showRawEditor && (
          <div className="glossary-import-paste">
            {!hasParsedContent && (
              <div className="glossary-import-divider">
                <span>{copy.importDropzoneOr}</span>
              </div>
            )}
            <textarea
              className="glossary-textarea glossary-import-dialog__textarea"
              rows={editingSource ? 4 : 3}
              value={rawText}
              placeholder={copy.importPlaceholder}
              aria-label={copy.importDialogTitle}
              onChange={(event) => {
                // Let keyboard and IME input finish before hiding the editor.
                const typed = event.nativeEvent instanceof InputEvent &&
                  !["insertFromPaste", "insertFromDrop"].includes(event.nativeEvent.inputType);
                replaceSource(event.target.value, null, typed || editingSource);
              }}
            />
            {rawText.trim().length > 0 && !hasParsedContent && (
              <p className="glossary-import-dialog__error" role="status">
                {copy.importNoValidEntries}
              </p>
            )}
          </div>
        )}

        {previewItems.length > 0 && (
          <div className="glossary-import-preview" aria-live="polite">
            <div className="glossary-import-preview__stats">
              <span className="glossary-pill" data-tone="success">
                +{preview.addedCount} {copy.importBadgeAdd}
              </span>
              {preview.updatedCount > 0 && (
                <span className="glossary-pill" data-tone="warning">
                  {preview.updatedCount} {copy.importBadgeUpdate}
                </span>
              )}
              {parsed.skippedCount + preview.skippedCount > 0 && (
                <span className="glossary-pill" data-tone="muted">
                  {parsed.skippedCount + preview.skippedCount} {copy.importBadgeSkip}
                </span>
              )}
              {preview.overflowCount > 0 && (
                <span className="glossary-pill" data-tone="warning">
                  {preview.overflowCount} {copy.importBadgeOverflow}
                </span>
              )}
              {parsed.context && (
                <span className="glossary-pill" data-tone="info">
                  {copy.importContextDetected}
                </span>
              )}
            </div>
            <ul className="glossary-import-preview__list">
              {previewItems.slice(0, MAX_VISIBLE_PREVIEW_ITEMS).map((item, idx) => (
                <li
                  key={`${item.source}-${idx}`}
                  className="glossary-import-preview__row"
                  data-status={item.status}
                >
                  <span className="glossary-import-preview__source">{item.source}</span>
                  <Icon name="arrow-right" className="glossary-import-preview__arrow" />
                  <span className="glossary-import-preview__target">
                    {item.previousTarget && item.status === "update" && (
                      <s className="glossary-import-preview__prev">{item.previousTarget}</s>
                    )}
                    <span>{item.target}</span>
                  </span>
                  <span className="glossary-import-preview__badge" data-status={item.status}>
                    {statusBadge(item.status)}
                  </span>
                </li>
              ))}
            </ul>
            {previewItems.length > MAX_VISIBLE_PREVIEW_ITEMS && (
              <p className="glossary-import-preview__more">
                {copy.importMoreItems(previewItems.length - MAX_VISIBLE_PREVIEW_ITEMS)}
              </p>
            )}
          </div>
        )}

        {hasParsedContent && (
          <div className="glossary-import-dialog__options">
            {existingEntries.length > 0 && (
              <div className="glossary-import-dialog__conflict">
                <span>{copy.importConflictLabel}</span>
                <div className="glossary-segmented" role="group" aria-label={copy.importConflictLabel}>
                  <button
                    type="button"
                    aria-pressed={conflictMode === "overwrite"}
                    className={conflictMode === "overwrite" ? "is-selected" : undefined}
                    onClick={() => setConflictMode("overwrite")}
                  >
                    {copy.importConflictOverwrite}
                  </button>
                  <button
                    type="button"
                    aria-pressed={conflictMode === "skip"}
                    className={conflictMode === "skip" ? "is-selected" : undefined}
                    onClick={() => setConflictMode("skip")}
                  >
                    {copy.importConflictSkip}
                  </button>
                </div>
              </div>
            )}

            {contextError && <p role="alert" className="glossary-import-dialog__error">{contextError}</p>}
            {parsed.context && (
              <label className="glossary-import-dialog__checkbox">
                <input
                  type="checkbox"
                  className="glossary-check"
                  checked={includeContext}
                  onChange={(event) => setIncludeContext(event.target.checked)}
                />
                <span className="glossary-import-dialog__context-label">
                  <span>{copy.importIncludeContext}</span>
                  <span className="glossary-import-dialog__context-snippet">{parsed.context}</span>
                </span>
              </label>
            )}
          </div>
        )}
      </div>
    </SettingsConfirmation>
  );
}
