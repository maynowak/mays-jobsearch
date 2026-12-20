// JM-CONSENT-MOBILE-UX-01 (Schritt 4): Übersetzung der vorhandenen
// API-Fehler in verständliche Nutzermeldungen — nach dem vorhandenen
// Serververtrag (`api/_lib/ris/*`: 401/403/409/422/503), ohne technische
// Begriffe in der allgemeinen Benutzeransicht.
//
// Zusätzlich wird entschieden, ob ein Schreibfehler **unklar** ist: dann muss
// vor einem erneuten Absenden erst der tatsächliche Status abgefragt werden
// ("keine blinden Wiederholungen von Schreiboperationen").

import { RisConsentApiError } from "./risConsentApi";

const NOTICE_TEXT_CODES = new Set([
  "notice_not_active",
  "notice_not_approved",
  "notice_not_accepted",
  "notice_version_unknown",
  "notice_version_not_mapped",
  "consent_text_not_configured",
  "consent_text_mismatch",
  "consent_text_not_approved",
]);

const SERVICE_CODES = new Set([
  "notice_catalog_unavailable",
  "consent_disabled",
  "missing_config",
  "unavailable",
]);

/** i18n-Schlüssel für die Nutzermeldung eines Consent-Fehlers. */
export function consentResultMessageKey(error: unknown): string {
  if (error instanceof RisConsentApiError) {
    const status = error.status;
    const code = error.code ?? "";
    if (status === 401 || code === "unauthenticated" || code === "invalid_token") {
      return "consentResult.sessionExpired";
    }
    if (status === 403 || code === "test_user_not_allowed" || code === "forbidden") {
      return "consentResult.accountNotAllowed";
    }
    if (code === "special_categories_consent_required") return "consent.validate.art9Missing";
    if (code === "consent_request_timeout") return "consentResult.networkError";
    if (NOTICE_TEXT_CODES.has(code)) return "consentResult.textVersionNotReleased";
    if (SERVICE_CODES.has(code) || status === 503) return "consentResult.serviceUnavailable";
    // 409 ohne bekannten Code (Versionskonflikt) und alle übrigen
    // serverseitigen Ablehnungen: keine Speicherung bestätigt.
    return "consentResult.notConfirmed";
  }
  // Netzwerkfehler, Timeouts und nicht typisierte Abbrüche.
  return "consentResult.networkError";
}

/**
 * i18n-Schlüssel für die Meldung einer fehlgeschlagenen **Statusabfrage**
 * (GET /api/ris/consents).
 *
 * Anders als `consentResultMessageKey` wird hier bewusst KEINE Aussage über
 * die Freigabe der Einwilligungs-Textfassung getroffen: ein abgelehnter
 * Statusabruf (Konto-/Pilot-Gate, abgelaufene Sitzung, Dienst nicht
 * erreichbar) sagt nichts darüber aus, ob die Textfassung freigegeben ist.
 * Unbekannte Fehler fallen auf eine neutrale Lademeldung zurück.
 */
export function consentStatusLoadMessageKey(error: unknown): string {
  if (error instanceof RisConsentApiError) {
    const status = error.status;
    const code = error.code ?? "";
    if (status === 401 || code === "unauthenticated" || code === "invalid_token") {
      return "consentResult.sessionExpired";
    }
    if (status === 403 || code === "test_user_not_allowed" || code === "forbidden") {
      return "consentResult.accountNotAllowed";
    }
    if (code === "consent_request_timeout" || status === 408 || status === 425) {
      return "consentResult.networkError";
    }
    if (SERVICE_CODES.has(code) || status === 503) return "consentResult.serviceUnavailable";
    // 409/500/502 usw. ohne bekannten Code: keine Behauptung über Freigabe
    // oder gespeicherte Zustimmung — nur eine neutrale Lademeldung.
    return "consentResult.loadFailed";
  }
  // Netzwerkfehler, Timeouts und nicht typisierte Abbrüche.
  return "consentResult.networkError";
}

/**
 * true, wenn nach diesem Fehler nicht sicher ist, ob die Schreiboperation
 * stattgefunden hat — dann muss zuerst der tatsächliche Status abgefragt
 * werden, bevor erneut gesendet wird.
 */
export function isAmbiguousConsentError(error: unknown): boolean {
  if (!(error instanceof RisConsentApiError)) return true;
  const code = error.code ?? "";
  if (code === "consent_request_timeout") return true;
  const status = error.status ?? 0;
  if (status === 408 || status === 425) return true;
  // 500/502/504 können nach einem begonnenen Schreibvorgang entstehen;
  // 503 bedeutet "Dienst nicht erreichbar" und ist damit eindeutig.
  if (status === 500 || status === 502 || status === 504) return true;
  return false;
}
