import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Icon } from "../../../components/Icon";
import type { GlossaryEntry } from "../../../lib/types";
import { SettingsConfirmation } from "../controls/SettingsConfirmation";
import { glossaryCopy } from "./glossaryCopy";
import {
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
          rows={7}
          value={rawText}
          placeholder={copy.importPlaceholder}
          aria-label={copy.importDialogTitle}
          onChange={(event) => setRawText(event.target.value)}
        />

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

        <p className="glossary-import-dialog__summary" role="status" aria-live="polite">
          {parsed.entries.length > 0 || parsed.skippedCount > 0
            ? copy.importPreviewSummary(
              parsed.entries.length,
              preview.addedCount,
              preview.updatedCount,
              parsed.skippedCount + preview.skippedCount + preview.overflowCount,
            )
            : copy.importPreviewEmpty}
        </p>
      </div>
    </SettingsConfirmation>
  );
}
