// JM-CONSENT-MOBILE-UX-01 — reines Statusmodell für Einwilligungsflächen.
//
// Die fünf Zustände der Aufgabenstellung (Schritt 1) werden aus den
// tatsächlichen technischen Signalen abgeleitet — nie geraten:
//
// - "unknown" (Status unbekannt) ist NICHT "required" (Zustimmung fehlt)
//   und NICHT "not-released" (Funktion nicht freigegeben).
// - Ein bekannter zuletzt bestätigter Status bleibt erhalten, auch wenn eine
//   nachfolgende Statusabfrage fehlschlägt.
//
// Die Zustände werden auf das bereits vorhandene Modell aus PR #90
// (`src/lib/profileStatus.ts`, `ProfileStatusState`) abgebildet, damit
// Statusübersicht und Einwilligungsflächen dieselbe Sprache sprechen.

import type { ProfileStatusState } from "./profileStatus";

export type ConsentPurposeStatus =
  | "checking"
  | "required"
  | "granted"
  | "unknown"
  | "not-released";

export interface ConsentStatusSignal {
  /** Funktion ist für dieses Konto freigegeben (Env-Flag + Identität). */
  released: boolean;
  /** Statusabfrage läuft gerade. */
  loading: boolean;
  /** Statusabfrage fehlgeschlagen. */
  error: boolean;
  /** Eine definitive Antwort liegt vor. */
  checked: boolean;
  /** Bekannter Serverstatus; `null` = unbekannt. */
  status: "GRANTED" | "NOT_GRANTED" | "WITHDRAWN" | null;
}

/** Leitet den Einwilligungsstatus aus den Signalen ab. */
export function deriveConsentPurposeStatus(signal: ConsentStatusSignal): ConsentPurposeStatus {
  if (!signal.released) return "not-released";
  if (signal.loading) return "checking";
  // Ein zuletzt bestätigter Status bleibt gültig, auch wenn eine nachfolgende
  // Abfrage fehlschlägt — der Fehler wird über die Fehlermeldung kommuniziert.
  if (signal.status === "GRANTED") return "granted";
  if (signal.status === "NOT_GRANTED" || signal.status === "WITHDRAWN") return "required";
  if (!signal.checked && !signal.error) return "checking";
  return "unknown";
}

/**
 * Abbildung auf das gemeinsame Statusmodell aus PR #90, damit die
 * Statusübersicht und die Einwilligungsflächen konsistent bleiben.
 */
export function consentPurposeToProfileState(status: ConsentPurposeStatus): ProfileStatusState {
  switch (status) {
    case "checking":
      return "loading";
    case "required":
      return "consent-required";
    case "granted":
      return "consent-granted";
    case "unknown":
      return "unavailable";
    case "not-released":
      return "not-available";
  }
}

/** i18n-Schlüssel für die Kurzbezeichnung (Label) eines Status. */
export function consentStatusLabelKey(status: ConsentPurposeStatus): string {
  return `consentStatus.label.${status}`;
}

/** i18n-Schlüssel für den Erklärungssatz eines Status. */
export function consentStatusTextKey(status: ConsentPurposeStatus): string {
  return `consentStatus.${status}`;
}
