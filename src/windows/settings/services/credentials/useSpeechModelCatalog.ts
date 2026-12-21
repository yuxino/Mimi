import { useLayoutEffect, useRef, useState } from "react";
import { I18N } from "../../../../lib/i18n";
import { listSpeechModels } from "../../../../lib/ipc";
import { credentialErrorMessage, diagnosticCopy } from "../../../../lib/providers/connectionDiagnostics";
import { deepLXEndpointIsValid } from "../../../../lib/providers/providerCredentials";

const CACHE_MS = 5 * 60_000;
const RETRY_MS = 30_000;

function catalogError(error: unknown) {
  const labels = diagnosticCopy();
  switch (error) {
    case "custom_speech_endpoint_invalid": return I18N.settings.customSpeechEndpointHttpInvalid;
    case "custom_speech_unreachable": return labels.speechUnreachable;
    case "custom_speech_setup_timeout": return labels.speechTimeout;
    default: return credentialErrorMessage(error) ?? I18N.settings.speechModelsUnavailable;
  }
}

const initial = { models: [] as string[], loading: false, empty: false, error: "", retryAt: 0 };

/** Only keep the current editor's results. No persistent cache or credential-derived keys. */
export function useSpeechModelCatalog({ profileId, endpoint, apiKey, scope, enabled }: {
  profileId: string; endpoint: string; apiKey: string; scope: string; enabled: boolean;
}) {
  const [state, setState] = useState(initial);
  const pending = useRef<symbol | null>(null);
  useLayoutEffect(() => {
    setState(initial);
    return () => { pending.current = null; };
  }, [profileId, endpoint, apiKey, scope, enabled]);

  const canFetch = enabled && !!endpoint.trim();
  async function fetchModels(force: boolean) {
    if (!canFetch || pending.current || (!force && Date.now() < state.retryAt)) return;
    if (!deepLXEndpointIsValid(endpoint)) {
      setState({ ...initial, error: I18N.settings.customSpeechEndpointHttpInvalid });
      return;
    }
    const request = Symbol();
    pending.current = request;
    setState(current => ({ ...current, loading: true, empty: false, error: "" }));
    try {
      const models = await listSpeechModels(profileId, endpoint.trim(), apiKey);
      if (pending.current !== request) return;
      setState({ ...initial, models, empty: !models.length, retryAt: Date.now() + (models.length ? CACHE_MS : RETRY_MS) });
    } catch (error) {
      if (pending.current !== request) return;
      setState(current => ({ ...current, loading: false, error: catalogError(error), retryAt: Date.now() + RETRY_MS }));
    } finally {
      if (pending.current === request) pending.current = null;
    }
  }
  return { ...state, canFetch, open: () => void fetchModels(false), refresh: () => void fetchModels(true) };
}
