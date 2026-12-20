import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Icon } from "../../../components/Icon";
import type { GlossaryEntry } from "../../../lib/types";
import { SettingsConfirmation } from "../controls/SettingsConfirmation";
import { glossaryCopy } from "./glossaryCopy";
import {
  buildImportPreviewItems,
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

const MAX_VISIBLE_PREVIEW_ITEMS = 30;

export function GlossaryImportDialog({
  existingEntries,
  onCancel,
  onConfirm,
}: {
  existingEntries: readonly GlossaryEntry[];
  onCancel: () => void;
  onConfirm: (result: GlossaryImportResult) => void;
}) {
  const copy = glossaryCopy();
  const [rawText, setRawText] = useState("");
  const [conflictMode, setConflictMode] = useState<GlossaryImportConflictMode>("overwrite");
  const [includeContext, setIncludeContext] = useState(true);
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
  const canSubmit = effectiveChanges > 0 || hasImportableContext;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file);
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
      confirmLabel={copy.importConfirm(effectiveChanges)}
      disabled={!canSubmit}
      onCancel={onCancel}
      onConfirm={() => {
        if (!canSubmit) return;
        onConfirm({ parsed, conflictMode, includeContext });
      }}
    >
      <div className="glossary-import-dialog">
        <div className="glossary-import-dialog__header">
          <p className="glossary-import-dialog__hint">{copy.importDialogHint}</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,.tsv,.txt,text/plain,application/json"
            hidden
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="settings-button settings-button--quiet settings-button--compact"
            onClick={() => fileInputRef.current?.click()}
          >
            <Icon name="upload" />
            {copy.importPickFile}
          </button>
        </div>

        <textarea
          className="glossary-textarea glossary-import-dialog__textarea"
          rows={5}
          value={rawText}
          placeholder={copy.importPlaceholder}
          aria-label={copy.importDialogTitle}
          onChange={(event) => setRawText(event.target.value)}
        />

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
                    {item.target}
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

        <div className="glossary-import-dialog__options">
          <div className="glossary-import-dialog__conflict">
            <span>{copy.importConflictLabel}</span>
            <div className="glossary-segmented" role="radiogroup" aria-label={copy.importConflictLabel}>
              <button
                type="button"
                role="radio"
                aria-checked={conflictMode === "overwrite"}
                className={conflictMode === "overwrite" ? "is-selected" : undefined}
                onClick={() => setConflictMode("overwrite")}
              >
                {copy.importConflictOverwrite}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={conflictMode === "skip"}
                className={conflictMode === "skip" ? "is-selected" : undefined}
                onClick={() => setConflictMode("skip")}
              >
                {copy.importConflictSkip}
              </button>
            </div>
          </div>

          {parsed.context && (
            <label className="glossary-import-dialog__checkbox">
              <input
                type="checkbox"
                checked={includeContext}
                onChange={(event) => setIncludeContext(event.target.checked)}
              />
              <span>{copy.importIncludeContext}</span>
            </label>
          )}
        </div>

        {previewItems.length === 0 && (
          <p className="glossary-import-dialog__summary" role="status" aria-live="polite">
            {parsed.skippedCount > 0
              ? copy.importPreviewSummary(0, 0, 0, parsed.skippedCount)
              : copy.importPreviewEmpty}
          </p>
        )}
      </div>
    </SettingsConfirmation>
  );
}
