import { useEffect, useRef, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useLang } from "../i18n";
import {
  fetchRisConsent,
  fetchRisConsentHistory,
  grantRisConsent,
  withdrawRisConsent,
  type RisConsent,
  type RisConsentState,
  type RisConsentStatus,
} from "../lib/risConsentApi";
import {
  APPLICATION_STORAGE_CONSENT_PARAGRAPHS,
  APPLICATION_STORAGE_CONSENT_RIS_NOTICE_VERSION,
  APPLICATION_STORAGE_CONSENT_STATE,
  APPLICATION_STORAGE_CONSENT_TEXT_SHA256,
  APPLICATION_STORAGE_CONSENT_TEXT_VERSION,
} from "../lib/applicationStorageConsent";
import { deriveConsentPurposeStatus } from "../lib/consentStatus";
import {
  consentResultMessageKey,
  consentStatusLoadMessageKey,
  isAmbiguousConsentError,
} from "../lib/consentResult";
import ConsentStatusLine from "./ConsentStatusLine";
import PrivacyPolicyDialog from "./PrivacyPolicyDialog";
import { useCrossTabRefresh } from "../lib/useCrossTabRefresh";
import { broadcastConsentChanged } from "../lib/tabSession";

export interface StorageConsentLiveState {
  status: RisConsentStatus;
  loaded: boolean;
  error: boolean;
}

interface Props {
  /**
   * Lets the parent surface the same server-side status in the summary card
   * and storage categories without duplicating the consent request.
   */
  onStateChange?: (state: StorageConsentLiveState) => void;
}

/**
 * JM-CONSENT-MOBILE-UX-01: Einwilligungsdialog für die dauerhafte
 * Bewerbungsspeicherung (getrennt von der CV-Speicherfreigabe).
 *
 * - Schritt 1: sofortiger Datenschutzstatus (Prüfung/Zustimmung fehlt/
 *   vorhanden/unbekannt/nicht freigegeben), nie geraten.
 * - Schritt 2: vollständige Datenschutzerklärung als Dialog (kein Seitenwechsel,
 *   Scrollposition und Zustand bleiben erhalten).
 * - Schritt 3: sichtbare Verarbeitung, Mehrfachklicks blockiert.
 * - Schritt 4: Erfolg erst nach bestätigter Speicherung; bei unklares
 *   Schreibergebnis wird zuerst der tatsächliche Status abgefragt.
 */
export default function StorageConsentLive({ onStateChange }: Props = {}) {
  const auth = useAuth();
  const { t } = useLang();
  const token = auth.user?.access_token ?? "";
  const [consent, setConsent] = useState<RisConsent | null>(null);
  const [loaded, setLoaded] = useState(false);
  // Fail-closed: Text-, Mapping- und Sperr-Hinweise werden erst nach einer
  // gültigen Serverantwort gezeigt. `loaded` bleibt dabei Absicht-agnostisch
  // (auch Fehler zählen als "abgefragt"), `statusLoaded` nur für echte Daten.
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [grantAllowed, setGrantAllowed] = useState(false);
  const [noticeVersion, setNoticeVersion] = useState<string | null>(null);
  const [noticeState, setNoticeState] = useState<string | null>(null);
  const [noticeReason, setNoticeReason] = useState<string | null>(null);
  const [textVersion, setTextVersion] = useState<string | null>(null);
  const [textHash, setTextHash] = useState<string | null>(null);
  const [textState, setTextState] = useState<string | null>(null);
  const [textMapped, setTextMapped] = useState(false);
  const [textApproved, setTextApproved] = useState(false);
  const [textReason, setTextReason] = useState<string | null>(null);
  const [specialCategoriesConsent, setSpecialCategoriesConsent] = useState(false);
  const [pendingAction, setPendingAction] = useState<"grant" | "withdraw" | "history" | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<Record<string, unknown>> | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  // SYNCHRONER Mehrfachklick-Schutz: pendingAction wird erst nach dem
  // Render aktualisiert, der Ref verhindert doppelte Schreibvorgänge sofort.
  const submittingRef = useRef(false);
  const busy = pendingAction !== null || rechecking;

  const applyConsentState = (state: RisConsentState) => {
    setConsent(state.consent);
    setGrantAllowed(state.grantAllowed);
    setNoticeVersion(state.noticeVersion);
    setNoticeState(state.noticeState);
    setNoticeReason(state.noticeReason);
    setTextVersion(state.textVersion);
    setTextHash(state.textHash);
    setTextState(state.textState);
    setTextMapped(state.textMapped);
    setTextApproved(state.textApproved);
    setTextReason(state.textReason);
    // Reflect an already granted Art. 9 declaration after a reload instead of
    // presenting an unchecked checkbox as if the declaration were missing.
    if (state.consent?.status === "GRANTED") {
      setSpecialCategoriesConsent(state.consent.specialCategoriesConsent === true);
    } else if (state.consent?.status === "WITHDRAWN") {
      setSpecialCategoriesConsent(false);
    }
  };

  /**
   * JM-CONSENT-REGISTRATION-RECOVERY-01 (HIGH): Setzt sämtliche
   * serverabgeleiteten Zustimmungs-, Grant-, Hinweis- und Textzustände auf
   * sichere Standardwerte zurück (Fail-Closed, nie eine automatische
   * Einwilligung). Ohne diesen Reset blieben bei einem Kontowechsel mit
   * fehlgeschlagener Statusabfrage Nachweis, Grant-Freigabe und
   * Textfreigabe des vorherigen Kontos sichtbar bzw. aktivierbar.
   */
  const clearConsentState = () => {
    setConsent(null);
    setGrantAllowed(false);
    setNoticeVersion(null);
    setNoticeState(null);
    setNoticeReason(null);
    setTextVersion(null);
    setTextHash(null);
    setTextState(null);
    setTextMapped(false);
    setTextApproved(false);
    setTextReason(null);
    setSpecialCategoriesConsent(false);
  };

  useEffect(() => {
    let active = true;
    if (!token) return;
    setLoaded(false);
    setStatusLoaded(false);
    setError(null);
    setSuccessMessage(null);
    // JM-CONSENT-MOBILE-UX-01: Kontowechsel oder Neuladen verwirft laufende
    // Aktionen und Statusmeldungen des vorherigen Kontos.
    setPendingAction(null);
    setRechecking(false);
    setHistory(null);
    submittingRef.current = false;
    // JM-CONSENT-REGISTRATION-RECOVERY-01: Vor dem Abruf werden auch die
    // serverabgeleiteten Zustände des vorherigen Kontos verworfen — sonst
    // könnten Grant-/Widerrufs-UI und Nachweis des alten Kontos sichtbar
    // bleiben, wenn der neue Abruf fehlschlägt (403/503/...).
    clearConsentState();
    fetchRisConsent(token)
      .then((state) => {
        if (!active) return;
        applyConsentState(state);
        setLoaded(true);
        setStatusLoaded(true);
      })
      .catch((err: unknown) => {
        if (!active) return;
        // JM-CONSENT-REGISTRATION-RECOVERY-01: Auch der Fehlerpfad verwirft
        // serverabgeleitete Zustände (Fail-Closed) — eine fehlgeschlagene
        // Statusabfrage darf keinen Nachweis, keine Grant-/Textfreigabe und
        // keine Zustimmung eines (vorherigen) Kontos übrig lassen.
        clearConsentState();
        // Statusabfrage, keine Schreiboperation: eigene, eindeutige Meldung
        // nach Fehlerursache — ohne Aussage über die Textfassung.
        setError(t(consentStatusLoadMessageKey(err)));
        setLoaded(true);
      });
    return () => { active = false; };
    // applyConsentState/t are intentionally local to the current token render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    onStateChange?.({
      status: consent?.status ?? "NOT_GRANTED",
      loaded,
      error: error !== null,
    });
  }, [consent?.status, error, loaded, onStateChange]);

  useEffect(() => {
    setSpecialCategoriesConsent(false);
  }, [token]);

  /**
   * A withdrawal revokes the Art. 9 declaration as well. Clear the checkbox so a
   * regrant in the same mounted UI requires a fresh, explicit check. The
   * initial load and the NOT_GRANTED -> GRANTED grant flow are unaffected
   * because they never transition into WITHDRAWN.
   */
  useEffect(() => {
    if (consent?.status === "WITHDRAWN") setSpecialCategoriesConsent(false);
  }, [consent?.status]);

  /** Fragt den tatsächlichen Status ab (Schritt 4: vor erneutem Absenden). */
  const recheckStatus = async (): Promise<RisConsentStatus | null> => {
    if (!token) return null;
    setRechecking(true);
    try {
      const state = await fetchRisConsent(token);
      applyConsentState(state);
      setLoaded(true);
      setStatusLoaded(true);
      return state.consent?.status ?? null;
    } catch {
      return null;
    } finally {
      setRechecking(false);
    }
  };

  useCrossTabRefresh(() => { void recheckStatus(); }, Boolean(token), true);

  const run = async (
    action: () => Promise<RisConsent>,
    pending: "grant" | "withdraw",
    successKey: string
  ) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPendingAction(pending);
    setError(null);
    setSuccessMessage(null);
    try {
      const result = await action();
      // Erfolg ausschließlich nach bestätigter Speicherung: ein Response-Objekt
      // ohne GRANTED ist keine Bestätigung.
      if (pending === "grant" && result.status !== "GRANTED") {
        await recheckStatus();
        setError(t("consentResult.notConfirmed"));
        return;
      }
      setConsent(result);
      if (result.status === "GRANTED") {
        setSpecialCategoriesConsent(result.specialCategoriesConsent === true);
      }
      setSuccessMessage(t(successKey));
      broadcastConsentChanged();
    } catch (err) {
      if (isAmbiguousConsentError(err)) {
        // Unklares Schreibergebnis (Netzwerk/Timeout/500): erst den
        // tatsächlichen Status abfragen — keine blinde Wiederholung.
        const confirmed = await recheckStatus();
        if (pending === "grant" && confirmed === "GRANTED") {
          setSuccessMessage(t("consentResult.savedConfirmed"));
          broadcastConsentChanged();
          return;
        }
        if (pending === "withdraw" && confirmed !== null && confirmed !== "GRANTED") {
          setSuccessMessage(t("consentResult.withdrawn"));
          broadcastConsentChanged();
          return;
        }
      }
      setError(t(consentResultMessageKey(err)));
    } finally {
      setPendingAction(null);
      submittingRef.current = false;
    }
  };

  const status = consent?.status ?? "NOT_GRANTED";
  const textMappingMatches =
    textVersion === APPLICATION_STORAGE_CONSENT_TEXT_VERSION &&
    textHash === APPLICATION_STORAGE_CONSENT_TEXT_SHA256;
  const textServerApproved = textMapped && textApproved && textState === "APPROVED";
  // Getrennte Ursachen: echte Textprobleme (Zuordnung/Freigabe) gegenüber einer
  // reinen Grant-/Notice-Sperre. Beide bleiben fail-closed gesperrt, aber nur
  // echte Textprobleme dürfen die Textfassung bemängeln.
  const textIssue = !textMappingMatches || !textServerApproved;
  const grantIssue = !grantAllowed;
  const textBlocked = grantIssue || textIssue;
  const art9Missing = !specialCategoriesConsent;
  const canGrant = !textBlocked && !art9Missing && status !== "GRANTED";

  // Schritt 1: Statuszeile aus den tatsächlichen Signalen (PR #90-Modell).
  const consentUiStatus = deriveConsentPurposeStatus({
    released: true,
    loading: !loaded,
    error: error !== null,
    checked: loaded,
    status: consent?.status ?? null,
  });

  const validateGrant = (): string | null => {
    if (!token) return t("consent.validate.noToken");
    if (status === "GRANTED") return t("consent.validate.alreadyGranted");
    if (!grantAllowed) {
      return `${t("consent.validate.noticeBlocked")} ${reasonOf(noticeReason ?? "notice_not_active", t)} ${t("consent.validate.tryLater")}`;
    }
    if (!textMappingMatches || !textServerApproved) return t("consent.validate.textMismatch");
    if (art9Missing) return t("consent.validate.art9Missing");
    return null;
  };

  const handleGrant = () => {
    const validation = validateGrant();
    if (validation) {
      setError(validation);
      setSuccessMessage(null);
      return;
    }
    void run(
      () => grantRisConsent(token, specialCategoriesConsent),
      "grant",
      "consentResult.savedConfirmed"
    );
  };
  const version = consent?.noticeVersion ?? noticeVersion;
  const shortHash = `${APPLICATION_STORAGE_CONSENT_TEXT_SHA256.slice(0, 12)}…${APPLICATION_STORAGE_CONSENT_TEXT_SHA256.slice(-8)}`;
  const proofVersion = consent?.externalTextVersion ?? null;
  const proofHash = consent?.externalTextSha256 ?? null;
  const proofCategories = consent?.specialCategories ?? [];
  const proofConsent = consent?.specialCategoriesConsent === true;

  return (
    <section className="storage-consent__block" aria-labelledby="storage-consent-live-title">
      <h3 id="storage-consent-live-title">{t("consent.applicationStorage.title")}</h3>

      {/* Schritt 1: sofortiger, ehrlicher Datenschutzstatus. */}
      <ConsentStatusLine
        status={consentUiStatus}
        legacyLabel={loaded ? label(status, t) : t("consentStatus.checkingShort")}
      />

      {error && <p role="alert">{error}</p>}
      {rechecking && (
        <p className="field-hint consent-recheck" role="note" aria-live="polite">
          {t("consentResult.statusUpdating")}
        </p>
      )}
      {pendingAction === "grant" && (
        <p className="field-hint consent-processing" role="note" aria-live="polite">
          <span className="consent-status-line__spinner" aria-hidden="true" />
          {t("consentResult.processing")}
        </p>
      )}
      {pendingAction === "withdraw" && (
        <p className="field-hint consent-processing" role="note" aria-live="polite">
          <span className="consent-status-line__spinner" aria-hidden="true" />
          {t("consentResult.withdrawBusy")}
        </p>
      )}
      {successMessage && (
        <p
          className="field-hint storage-consent__success consent-success"
          role="note"
          aria-live="polite"
        >
          <span aria-hidden="true">✓ </span>
          {successMessage}
        </p>
      )}
      {status !== "GRANTED" && statusLoaded && textBlocked && (
        <p className="field-hint" role="note">
          {textIssue ? (
            <>
              {t("consent.blocked.message")}
              {noticeReason ? ` ${reasonOf(noticeReason, t)}` : ""}
              {!textMappingMatches ? ` ${t("consent.blocked.mapping")}` : ""}
              {textReason ? ` ${textReasonOf(textReason, t)}` : ""}
            </>
          ) : (
            // Textfassung und Zuordnung sind freigegeben: nur die Grant-/Notice-
            // Sperre wird genannt — nie "Textfassung noch nicht freigegeben".
            <>
              {t("consent.blocked.grant")}
              {noticeReason ? ` ${reasonOf(noticeReason, t)}` : ""}
            </>
          )}
        </p>
      )}
      {status !== "GRANTED" && statusLoaded && !textBlocked && art9Missing && (
        <p className="field-hint" role="note">
          {t("consent.blocked.art9")}
        </p>
      )}

      {/* Schritt 2: Datenschutzerklärung deutlich erreichbar — als Dialog,
          damit Zustand und Scrollposition der Seite erhalten bleiben. */}
      <p className="field-hint consent-policy">
        <button
          type="button"
          className="link-button consent-policy__open"
          onClick={() => setPolicyOpen(true)}
        >
          {t("consentPolicy.open")}
        </button>
      </p>
      <p className="field-hint consent-policy__hint">{t("consentPolicy.hint")}</p>
      <PrivacyPolicyDialog open={policyOpen} onClose={() => setPolicyOpen(false)} />

      <div
        className="storage-consent__declaration"
        aria-labelledby="storage-consent-declaration-title"
      >
        <h4 id="storage-consent-declaration-title">{t("consent.declaration.title")}</h4>
        {/* Vollständiger Text standardmäßig eingeklappt: auf kleinen Displays
            bleibt die Checkbox ohne langes Scrollen erreichbar. */}
        <details className="storage-consent__declaration-full">
          <summary>{t("consent.declarationFull")}</summary>
          {APPLICATION_STORAGE_CONSENT_PARAGRAPHS.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </details>
      </div>

      {/* Technische Details bleiben erhalten, aber außerhalb der
          allgemeinen Benutzeransicht (Schritt „Technische Details").
          Erst nach einer gültigen Serverantwort — sonst würden Defaultwerte
          (nicht konfiguriert / Zuordnung stimmt nicht) als Befund erscheinen. */}
      {statusLoaded && (
        <details className="storage-consent__diagnostics">
          <summary>{t("consent.diagnostics")}</summary>
          <p className="field-hint storage-consent__text-meta">
            {`Textfassung: ${APPLICATION_STORAGE_CONSENT_TEXT_VERSION}`}
            {` · SHA-256: ${shortHash}`}
            {textState ? ` · Textstatus: ${stateLabel(textState)} (${textState})` : " · Textstatus: nicht konfiguriert"}
            {noticeState ? ` · Hinweis: ${stateLabel(noticeState)} (${noticeState})` : ""}
            {noticeReason ? ` · Grund: ${noticeReason}` : ""}
            {textReason ? ` · Textgrund: ${textReason}` : ""}
            {!textApproved && APPLICATION_STORAGE_CONSENT_STATE === "DRAFT"
              ? ` · ${candidateLabel(APPLICATION_STORAGE_CONSENT_STATE)}`
              : ""}
            {textMappingMatches
              ? " · Version/Hash stimmen überein"
              : " · Version/Hash stimmen nicht überein"}
          </p>
          <p className="field-hint">
            {version ? `Hinweis-Version: ${version} · ` : ""}
            {`Hinweis-Kennung: ${APPLICATION_STORAGE_CONSENT_RIS_NOTICE_VERSION}`}
          </p>
        </details>
      )}

      <label className="storage-consent__special-categories">
        <input
          type="checkbox"
          checked={specialCategoriesConsent}
          disabled={busy || status === "GRANTED" || (loaded && textBlocked)}
          onChange={(event) => setSpecialCategoriesConsent(event.target.checked)}
        />
        <span>{t("consent.art9.checkbox")}</span>
      </label>

      {status === "GRANTED" && (
        <p className="field-hint storage-consent__proof">
          {`${t("consent.proof.art9")} ${proofConsent ? t("consent.proof.granted") : t("consent.proof.notGranted")}`}
          {proofVersion ? ` · ${t("consent.proof.textVersion")}: ${proofVersion}` : ""}
          {proofHash
            ? ` · ${t("consent.proof.hash")}: ${proofHash.slice(0, 12)}…${proofHash.slice(-8)}`
            : ""}
          {proofCategories.length ? ` · ${t("consent.proof.categories")}: ${proofCategories.join(", ")}` : ""}
        </p>
      )}

      <div className="storage-consent__actions">
        <button
          type="button"
          className="btn-ghost consent-action"
          disabled={busy || !canGrant}
          aria-busy={pendingAction === "grant" || undefined}
          onClick={handleGrant}
        >
          {pendingAction === "grant" ? (
            <>
              <span className="consent-status-line__spinner" aria-hidden="true" />
              {t("consentResult.processing")}
            </>
          ) : (
            t("consent.grant")
          )}
        </button>
        <button
          type="button"
          className="btn-ghost consent-action"
          disabled={busy || status !== "GRANTED"}
          aria-busy={pendingAction === "withdraw" || undefined}
          onClick={() =>
            run(() => withdrawRisConsent(token), "withdraw", "consentResult.withdrawn")
          }
        >
          {pendingAction === "withdraw" ? t("consentResult.withdrawBusy") : t("consent.withdraw")}
        </button>
        <button
          type="button"
          className="btn-ghost consent-action"
          disabled={busy || !token}
          aria-busy={pendingAction === "history" || undefined}
          onClick={async () => {
            if (submittingRef.current) return;
            submittingRef.current = true;
            setPendingAction("history");
            setError(null);
            setSuccessMessage(null);
            try {
              setHistory(await fetchRisConsentHistory(token));
            } catch (err) {
              setError(t(consentResultMessageKey(err)));
            } finally {
              setPendingAction(null);
              submittingRef.current = false;
            }
          }}
        >
          {pendingAction === "history" ? t("consent.history.loading") : t("consent.history.show")}
        </button>
      </div>
      {history && (
        <ul aria-label={t("consent.history.label")}>
          {history.map((event, index) => (
            <li key={String(event.eventId ?? index)}>
              {String(event.event ?? "")} · {String(event.occurredAt ?? "")}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function label(status: string, t: (key: string) => string): string {
  if (status === "GRANTED") return t("consent.statusWord.granted");
  if (status === "WITHDRAWN") return t("consent.statusWord.withdrawn");
  return t("consent.statusWord.notGranted");
}

function stateLabel(state: string): string {
  if (state === "ACTIVE") return "freigegeben";
  if (state === "APPROVED") return "rechtlich freigegeben";
  if (state === "DRAFT") return "Entwurf";
  if (state === "SUPERSEDED") return "ersetzt";
  return "unbekannt";
}

/**
 * The client constant describes provenance, not approval. Never present it as a
 * DRAFT "status" next to an approved server state; only call it a candidate
 * while the server has not approved the mapping.
 */
function candidateLabel(state: string): string {
  if (state === "DRAFT") return "Text für Betreiberfreigabe (Entwurf)";
  return "bekannte Textfassung";
}

type Translate = (key: string) => string;

function reasonOf(reason: string, t: Translate): string {
  const key = `consent.reason.${reason}`;
  const translated = t(key);
  return translated === key ? t("consent.reason.unknown") : translated;
}

function textReasonOf(reason: string, t: Translate): string {
  const key = `consent.textReason.${reason}`;
  const translated = t(key);
  return translated === key ? t("consent.textReason.unknown") : translated;
}
