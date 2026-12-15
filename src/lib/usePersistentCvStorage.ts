import { useCallback, useEffect, useRef, useState } from "react";
import {
  CvStorageApiError,
  MAX_PERSISTENT_CVS,
  completeCvUpload,
  createCvDocument,
  deleteCvDocument,
  fetchCvConsent,
  getCvDownloadUrl,
  grantCvConsent as grantCvConsentApi,
  listCvDocuments,
  requestCvUpload,
  uploadCvBytes,
  withdrawCvConsent as withdrawCvConsentApi,
  type CvConsentState,
  type PersistentCv,
} from "./cvStorageApi";
import { useCrossTabRefresh } from "./useCrossTabRefresh";
import { broadcastConsentChanged, broadcastDataChanged } from "./tabSession";
import { clearSessionRecoveryForPurpose } from "./sessionRecovery";

export interface PersistentCvStorageState {
  enabled: boolean;
  loading: boolean;
  consentLoading: boolean;
  /**
   * True once the latest enabled consent fetch attempt has settled (resolved
   * or failed). Session recovery must not finalise consent-gated data while
   * this is false; a settled but missing consent means "unknown/failed".
   */
  consentSettled?: boolean;
  busy: boolean;
  documents: PersistentCv[];
  consent: CvConsentState | null;
  error: string | null;
  notice: string | null;
  refresh: () => Promise<void>;
  upload: (file: File) => Promise<boolean>;
  download: (cvId: string) => Promise<void>;
  remove: (cvId: string) => Promise<boolean>;
  grantConsent: () => Promise<boolean>;
  withdrawConsent: () => Promise<boolean>;
}

export function cvStorageErrorMessage(error: unknown): string {
  if (error instanceof CvStorageApiError) {
    if (error.status === 401) {
      return "Der Lebenslauf konnte nicht geladen werden, weil die Anmeldung abgelaufen ist. Bitte melde dich erneut an.";
    }
    if (error.code === "test_user_not_allowed" || error.status === 403) {
      return "Der Lebenslauf konnte nicht geladen werden, weil dieses Konto für die CV-Speicherung nicht freigegeben ist. Bitte wende dich an den Betreiber.";
    }
    if (error.code === "CV_STORAGE_CONSENT_REQUIRED") {
      return "Der Lebenslauf konnte nicht gespeichert werden, weil die separate CV-Speicherfreigabe fehlt. Bitte erteile sie zuerst in der CV- oder Einstellungsansicht.";
    }
    if (error.code === "upload_failed") {
      return "Der Lebenslauf konnte nicht zu RIS hochgeladen werden. Bitte prüfe die Verbindung und versuche es erneut.";
    }
    if (error.status === 404) {
      return "Der gespeicherte Lebenslauf ist in RIS nicht mehr vorhanden. Die Liste wird aktualisiert; bitte wähle den Lebenslauf erneut aus oder lade ihn neu hoch.";
    }
    if (error.code === "CV_HAS_CHILD_PROFILES") {
      return "Der Lebenslauf wird noch von Such- oder ATS-Profilen verwendet. Bitte lösche zuerst diese Profile; der Lebenslauf bleibt erhalten.";
    }
    if (error.status === 409) {
      return "Der Lebenslauf wurde zwischenzeitlich geändert. Die Liste wird aktualisiert; bitte prüfe den Eintrag erneut.";
    }
    if (error.status === 422) {
      return "Die Lebenslauf-Daten sind ungültig. Bitte prüfe die Datei und versuche es erneut.";
    }
    if (error.code === "consent_disabled") {
      return "Die CV-Speicherfreigabe ist derzeit nicht verfügbar. Bitte öffne die Einwilligungen in den Einstellungen und versuche es später erneut.";
    }
    if (error.code === "cv_storage_disabled") {
      return "Die dauerhafte CV-Speicherung ist derzeit deaktiviert. Bitte verwende die Sitzungsspeicherung oder versuche es später erneut.";
    }
    if (error.code === "missing_config") {
      return "Die dauerhafte CV-Speicherung ist serverseitig nicht vollständig konfiguriert. Bitte informiere den Betreiber.";
    }
    if (error.code === "unavailable" || error.status === 503) {
      return "Der CV-Dienst antwortet derzeit nicht rechtzeitig. Bitte später erneut versuchen.";
    }
  }
  return "Die CV-Speicherfunktion ist derzeit nicht verfügbar. Bitte prüfe die Verbindung und versuche es erneut; bleibt der Fehler bestehen, informiere den Betreiber.";
}

function isMissingCvDocument(error: unknown): boolean {
  return error instanceof CvStorageApiError && error.status === 404;
}

function messageOf(error: unknown): string {
  return cvStorageErrorMessage(error);
}

/**
 * Loads and mutates the durable CV documents through the existing RIS BFF.
 * Session-only uploads are never touched; this hook only manages the separate
 * persistent list.
 */
export interface PersistentCvStorageOptions {
  /**
   * Decision 3: called after a confirmed server-side CV storage withdrawal so
   * the app can purge the affected current-tab recovery data and caches.
   */
  onConsentWithdrawn?: () => void;
}

export function usePersistentCvStorage(
  token: string,
  enabled: boolean,
  options?: PersistentCvStorageOptions
): PersistentCvStorageState {
  const onConsentWithdrawnRef = useRef(options?.onConsentWithdrawn);
  onConsentWithdrawnRef.current = options?.onConsentWithdrawn;
  const [documents, setDocuments] = useState<PersistentCv[]>([]);
  const [consent, setConsent] = useState<CvConsentState | null>(null);
  const [loading, setLoading] = useState(false);
  const [consentLoading, setConsentLoading] = useState(false);
  const [consentSettled, setConsentSettled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const generationRef = useRef(0);
  const uploadInFlightRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!enabled || !token) {
      setDocuments([]);
      setConsent(null);
      setConsentSettled(true);
      return;
    }
    const generation = generationRef.current;
    setLoading(true);
    setConsentLoading(true);
    setError(null);
    try {
      const [listResult, consentResult] = await Promise.allSettled([
        listCvDocuments(token),
        fetchCvConsent(token),
      ]);
      if (generation !== generationRef.current) return;
      if (listResult.status === "fulfilled") {
        setDocuments(listResult.value.items);
      } else {
        setError(messageOf(listResult.reason));
      }
      if (consentResult.status === "fulfilled") {
        setConsent(consentResult.value);
      } else {
        setError(messageOf(consentResult.reason));
      }
    } finally {
      if (generation === generationRef.current) {
        setLoading(false);
        setConsentLoading(false);
        setConsentSettled(true);
      }
    }
  }, [enabled, token]);

  useCrossTabRefresh(refresh, enabled && Boolean(token), true);

  useEffect(() => {
    if (!enabled || !token) {
      setDocuments([]);
      setConsent(null);
      setLoading(false);
      setConsentLoading(false);
      setConsentSettled(true);
      setError(null);
      return;
    }
    generationRef.current += 1;
    setConsentSettled(false);
    void refresh();
    return () => {
      generationRef.current += 1;
    };
  }, [enabled, token, refresh]);

  const upload = useCallback(async (file: File): Promise<boolean> => {
    if (!enabled || !token) return false;
    if (consent?.consent?.status !== "GRANTED") {
      setError("Bitte erteile zuerst die CV-Speicherfreigabe.");
      return false;
    }
    if (documents.length >= MAX_PERSISTENT_CVS) {
      setError(`Maximal ${MAX_PERSISTENT_CVS} dauerhaft gespeicherte Lebensläufe sind erlaubt.`);
      return false;
    }
    if (uploadInFlightRef.current) return false;
    uploadInFlightRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(`„${file.name}“ wird dauerhaft gespeichert …`);
    try {
      const created = await createCvDocument(token, {
        filename: file.name,
        contentType: "application/pdf",
      });
      const ticket = await requestCvUpload(token, created.cvId);
      await uploadCvBytes(ticket, file);
      await completeCvUpload(token, created.cvId, ticket.documentId);
      setNotice(`„${file.name}“ wurde dauerhaft gespeichert.`);
      await refresh();
      broadcastDataChanged("cv");
      return true;
    } catch (err) {
      const message = messageOf(err);
      setNotice(null);
      await refresh();
      // Keep the failed-upload reason visible; refresh() intentionally clears
      // stale list errors at its start.
      setError(message);
      return false;
    } finally {
      uploadInFlightRef.current = false;
      setBusy(false);
    }
  }, [consent?.consent?.status, documents.length, enabled, refresh, token]);

  const download = useCallback(async (cvId: string): Promise<void> => {
    if (!enabled || !token) return;
    setBusy(true);
    setError(null);
    try {
      const url = await getCvDownloadUrl(token, cvId);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      if (isMissingCvDocument(err)) await refresh();
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }, [enabled, refresh, token]);

  const remove = useCallback(async (cvId: string): Promise<boolean> => {
    if (!enabled || !token) return false;
    setBusy(true);
    setError(null);
    try {
      await deleteCvDocument(token, cvId);
      // Remove the confirmed card immediately; the following refresh remains
      // the authoritative RIS synchronization and never re-adds it on success.
      setDocuments((current) => current.filter((cv) => cv.cvId !== cvId));
      await refresh();
      broadcastDataChanged("cv");
      setNotice("Der gespeicherte Lebenslauf wurde gelöscht.");
      return true;
    } catch (err) {
      // A 409 may mean that the server-side version or a child-profile
      // relationship changed while the card was open. Re-read the list, but
      // never retry the destructive request automatically.
      if (isMissingCvDocument(err)
          || (err instanceof CvStorageApiError && err.status === 409)) {
        await refresh();
      }
      setError(messageOf(err));
      return false;
    } finally {
      setBusy(false);
    }
  }, [enabled, refresh, token]);

  const grantConsent = useCallback(async (): Promise<boolean> => {
    if (!enabled || !token) return false;
    setConsentLoading(true);
    setError(null);
    try {
      await grantCvConsentApi(token);
      await refresh();
      broadcastConsentChanged();
      broadcastDataChanged("cv-consent");
      setNotice("Die CV-Speicherfreigabe wurde erteilt.");
      return true;
    } catch (err) {
      setError(messageOf(err));
      return false;
    } finally {
      setConsentLoading(false);
    }
  }, [enabled, refresh, token]);

  const withdrawConsent = useCallback(async (): Promise<boolean> => {
    if (!enabled || !token) return false;
    setConsentLoading(true);
    setError(null);
    try {
      await withdrawCvConsentApi(token);
      clearSessionRecoveryForPurpose("cv-storage");
      onConsentWithdrawnRef.current?.();
      await refresh();
      broadcastConsentChanged();
      broadcastDataChanged("cv-consent");
      setNotice("Die CV-Speicherfreigabe wurde widerrufen. Neue Uploads sind gesperrt.");
      return true;
    } catch (err) {
      setError(messageOf(err));
      return false;
    } finally {
      setConsentLoading(false);
    }
  }, [enabled, refresh, token]);

  return {
    enabled,
    loading,
    consentLoading,
    consentSettled,
    busy,
    documents,
    consent,
    error,
    notice,
    refresh,
    upload,
    download,
    remove,
    grantConsent,
    withdrawConsent,
  };
}
