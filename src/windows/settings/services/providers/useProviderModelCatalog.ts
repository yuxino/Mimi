import { useLayoutEffect, useRef, useState } from "react";
import { listProviderModels, type SpeechModelSlot } from "../../../../lib/ipc";
import { I18N } from "../../../../lib/i18n";
import { credentialErrorMessage } from "../../../../lib/providers/connectionDiagnostics";

const CACHE_MS = 5 * 60_000;
const RETRY_MS = 30_000;
const initial = { models: [] as string[], loading: false, empty: false, error: "", retryAt: 0 };

function catalogError(error: unknown) {
  return credentialErrorMessage(error) ?? I18N.settings.speechModelsUnavailable;
}

/** Lazily fetches a built-in provider's model IDs for one override slot. */
export function useProviderModelCatalog({
  profileId,
  slot,
  enabled,
  scope,
}: {
  profileId: string;
  slot: SpeechModelSlot;
  enabled: boolean;
  scope: string;
}) {
  const [state, setState] = useState(initial);
  const pending = useRef<symbol | null>(null);
  useLayoutEffect(() => {
    setState(initial);
    return () => {
      pending.current = null;
    };
  }, [profileId, slot, enabled, scope]);

  async function fetchModels(force: boolean) {
    if (!enabled || pending.current || (!force && Date.now() < state.retryAt)) return;
    const request = Symbol();
    pending.current = request;
    setState((current) => ({ ...current, loading: true, empty: false, error: "" }));
    try {
      const models = await listProviderModels(profileId, slot);
      if (pending.current !== request) return;
      setState({
        ...initial,
        models,
        empty: !models.length,
        retryAt: Date.now() + (models.length ? CACHE_MS : RETRY_MS),
      });
    } catch (error) {
      if (pending.current !== request) return;
      setState((current) => ({
        ...current,
        loading: false,
        error: catalogError(error),
        retryAt: Date.now() + RETRY_MS,
      }));
    } finally {
      if (pending.current === request) pending.current = null;
    }
  }

  return {
    ...state,
    open: () => void fetchModels(false),
    refresh: () => void fetchModels(true),
  };
}
