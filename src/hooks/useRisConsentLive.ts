import { useCallback, useEffect, useState } from "react";
import { fetchRisConsent, type RisConsentStatus } from "../lib/risConsentApi";

// JM-PROFILE-LOADING-UX-01: serverseitiger Einwilligungs-Status für den
// Bewerbungs-Speicherbereich. Der Status wird bewusst NICHT im Speicher gehalten
// oder geratet: ein Fehler bedeutet "unbekannt", nie "nicht eingewilligt".
// Späte Antworten nach Navigation oder Kontowechsel werden verworfen
// (active-Flag im Effekt), genau wie in den bestehenden Speicher-Hooks.

export interface RisConsentLiveState {
  /** Abfrage läuft gerade. */
  loading: boolean;
  /** Abfrage fehlgeschlagen (keine definitive Antwort). */
  error: boolean;
  /** Eine definitive Antwort liegt vor. */
  checked: boolean;
  /** Status der letzten erfolgreichen Antwort; `null` = unbekannt. */
  status: RisConsentStatus | null;
  /** Einwilligung erneut abfragen (gezielter Retry). */
  reload: () => void;
}

const INITIAL_STATE = {
  loading: false,
  error: false,
  checked: false,
  status: null,
} as const;

export function useRisConsentLive(token: string, enabled: boolean): RisConsentLiveState {
  const [state, setState] = useState<Omit<RisConsentLiveState, "reload">>({ ...INITIAL_STATE });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!enabled || !token) {
      setState({ ...INITIAL_STATE });
      return;
    }
    let active = true;
    setState((current) => ({ ...current, loading: true, error: false }));
    fetchRisConsent(token)
      .then((value) => {
        if (!active) return;
        setState({
          loading: false,
          error: false,
          checked: true,
          status: value.consent?.status ?? null,
        });
      })
      .catch(() => {
        if (!active) return;
        // Keine Antwort: "unbekannt" statt eines geratenen Status.
        setState({ loading: false, error: true, checked: false, status: null });
      });
    return () => {
      active = false;
    };
  }, [enabled, token, reloadToken]);

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);

  return { ...state, reload };
}
