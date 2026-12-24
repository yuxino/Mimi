import { connectionDiagnosticMessage, diagnosticCopy, type DiagnosticPlatform } from "../../../../lib/providers/connectionDiagnostics";
import type { ConnectionDiagnostic } from "../../../../lib/ipc";
import { Icon } from "../../../../components/Icon";
import { InlineFeedback } from "../../controls/SettingsPrimitives";
import { SettingsHelp } from "../../feedback/SettingsHelp";
import { I18N } from "../../../../lib/i18n";
import { useMemo, useState } from "react";
import { writeDiagnosticClipboard } from "../../../../lib/clipboard/diagnosticClipboard";
import type { ProviderCredentialsInput } from "../../../../lib/types";

export type DraftCheckOutcome = { input: symbol; result: ConnectionDiagnostic | null; error: string | null };

/** A content-free identity keeps earlier results off a changed draft. Private
 * input comparisons stay local; neither input nor signature enters diagnostics. */
export function DraftConnectionCheck({ draft, context, outcome, onCheck, ...props }: {
  draft?: ProviderCredentialsInput | null;
  context?: string;
  outcome?: DraftCheckOutcome;
  onCheck: (input: symbol) => void;
  pending: boolean;
  disabled: boolean;
  label?: string;
}) {
  const signature = JSON.stringify(draft);
  const identity = useMemo(() => ({ context, token: Symbol(signature === undefined ? "saved" : "draft") }), [signature, context]);
  const input = identity.token;
  const current = outcome?.input === input ? outcome : undefined;
  return <ConnectionCheck {...props} result={current?.result ?? null} error={current?.error ?? null}
    disabled={props.disabled || draft === null} onCheck={() => onCheck(input)} />;
}

function CheckDetails({ code }: { code: string }) {
  const [response, setResponse] = useState<"valueCopied" | "copyFailed" | null>(null);
  async function copy() {
    try {
      await writeDiagnosticClipboard(Promise.resolve(code));
      setResponse("valueCopied");
    } catch {
      setResponse("copyFailed");
    }
  }
  return <details className="connection-check__details">
    <summary>{I18N.settings.diagnosticsTitle}</summary>
    <div>
      <code dir="ltr">{code}</code>
      <button type="button" className="settings-button settings-button--quiet settings-button--compact" onClick={copy}>
        <Icon name="copy" />{I18N.settings.copyValue}
      </button>
      <span role="status">{response && I18N.settings[response]}</span>
    </div>
  </details>;
}

export function ConnectionCheck({ result, error, pending, disabled, onCheck, platform, label }: {
  result: ConnectionDiagnostic | null; error: string | null;
  pending: boolean; disabled: boolean; onCheck: () => void; platform?: DiagnosticPlatform;
  label?: string;
}) {
  const labels = diagnosticCopy(platform);
  const tone = result?.service === "available" ? "success" : result && (result.service === "unavailable" || result.credential !== "present" || result.reason) ? "error" : "info";
  const elapsedMs = result?.service !== "notTested" && typeof result?.elapsedMs === "number" && Number.isFinite(result.elapsedMs) && result.elapsedMs >= 0 ? Math.round(result.elapsedMs) : null;
  // The IPC response may carry future fields. Only copy a recognized local code
  // and bounded numeric timing. Do not serialize the result or user input.
  const code = !pending && result?.service === "unavailable" && result.credential === "present"
    && typeof result.reason === "string" && Object.hasOwn(labels.reasons, result.reason)
    ? ["mimi", result.reason, ...(elapsedMs === null ? [] : [`${elapsedMs} ms`])].join(" · ") : null;
  return <div className="connection-check" data-failure={tone === "error" && !pending || undefined}>
    {result && !pending && <InlineFeedback tone={tone} icon={tone === "info" ? "help" : undefined}>
      {connectionDiagnosticMessage(result, platform)}
      {elapsedMs !== null && <span className="connection-check__elapsed">{labels.elapsed}: <bdi dir="ltr">{elapsedMs} ms</bdi></span>}
    </InlineFeedback>}
    {!pending && error && <InlineFeedback tone="error">{error}</InlineFeedback>}
    {elapsedMs !== null && !pending && <SettingsHelp text={labels.elapsedHelp} label={I18N.settings.helpLabel} />}
    <button type="button" className="settings-button settings-button--quiet settings-button--compact" disabled={disabled || pending} aria-busy={pending || undefined} onClick={onCheck}>{pending ? <span className="settings-spinner" aria-hidden="true" /> : <Icon name="checkmark-circle" />}{pending ? labels.testing : label ?? labels.test}</button>
    {code && <CheckDetails key={code} code={code} />}
  </div>;
}
