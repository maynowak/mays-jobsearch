// JM-PROFILE-LOADING-UX-01 — reines Zustandsmodell für die Profil-Statusübersicht.
//
// Die Übersicht leitet fünf Bereiche aus den tatsächlich vorhandenen
// technischen Signalen ab (Auth, CV-Speicher, Suchprofil-Einwilligungen,
// Bewerbungs-Speicherfähigkeit). Die Ableitung ist bewusst rein und
// vollständig unit-getestet:
//
// - Ein unbekannter Consent-Status (Antwort ohne Status, Fehler vor der ersten
//   Antwort) wird NIE als fehlende Einwilligung dargestellt.
// - Signale eines anderen Kontos (ownerKey !== activeOwnerKey) werden als
//   "wird geladen" behandelt, nie als Daten des neuen Kontos gezeigt.
// - "Nicht freigegeben" (Funktion nicht verfügbar) und "vorübergehend nicht
//   verfügbar" sind getrennte Zustände.

export type ProfileStatusState =
  | "not-loaded"
  | "loading"
  | "loaded"
  | "consent-required"
  | "consent-granted"
  | "not-available"
  | "unavailable"
  | "error";

import type { PrivacySectionId } from "./privacyNavigation";

export type ProfileStatusRowId =
  | "account"
  | "profile"
  | "privacy"
  | "cvs"
  | "applications";

export type ProfileConsentStatus = "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;

/** Ergebnis einer einzelnen Einwilligungs-Abfrage. */
export interface ProfileConsentSignal {
  /** Abfrage läuft gerade. */
  loading: boolean;
  /** Abfrage ist fehlgeschlagen (kann auch nach früherem Erfolg auftreten). */
  error: boolean;
  /** Eine definitive Antwort (Erfolg oder Fehler) liegt vor. */
  checked: boolean;
  /** Status aus der letzten erfolgreichen Antwort; `null` = unbekannt. */
  status: ProfileConsentStatus;
}

export interface ProfileStatusSignals {
  /** Identität, der die geladenen Signale gehören (null = noch kein Konto). */
  ownerKey: string | null;
  /** Identität, die aktuell gerendert wird. */
  activeOwnerKey: string | null;
  auth: {
    loading: boolean;
    error: boolean;
    authenticated: boolean;
    /** Profildaten (Kontoangaben) sind vorhanden. */
    profileAvailable: boolean;
  };
  cvStorage: {
    /** Funktion für dieses Konto freigeschaltet (Env-Flag + verifizierte Identität). */
    available: boolean;
    listLoading: boolean;
    /** Fehler aus der letzten CV-Listen-/Einwilligungs-Abfrage. */
    error: boolean;
    consent: ProfileConsentSignal;
  };
  searchProfiles: {
    available: boolean;
    loading: boolean;
    error: boolean;
    consent: ProfileConsentSignal;
  };
  applicationStorage: {
    /** Env-Flag + Einwilligungs-UI + verifizierte Identität. */
    released: boolean;
    /** Env-Flag der Bewerbungs-Speicherung: ohne gibt es nie eine Prüfung. */
    capabilityEnabled: boolean;
    /** Fähigkeits-Abfrage läuft oder ist noch nicht ausgewertet. */
    probing: boolean;
    /** Ergebnis der serverseitigen Fähigkeitsprüfung; null = unbekannt. */
    allowed: boolean | null;
    consent: ProfileConsentSignal;
  };
}

export interface ProfileStatusRow {
  id: ProfileStatusRowId;
  state: ProfileStatusState;
  /** "Erneut laden" anbieten (gezielter Retry betroffener Abfragen). */
  retryable: boolean;
  /** Direkte Navigation zu den Einstellungen anbieten. */
  actionable: boolean;
  /** Zielabschnitt der zentralen Datenschutzfläche, wenn actionable. */
  privacySection?: PrivacySectionId;
}

export const PROFILE_STATUS_ROW_IDS: readonly ProfileStatusRowId[] = [
  "account",
  "profile",
  "privacy",
  "cvs",
  "applications",
];

/** i18n-Schlüssel für den kurzen Status-Label einer Zeile. */
export function profileStatusStateLabelKey(row: ProfileStatusRow): string {
  // Beispielhafte Benutzeranzeige: das Konto ist "Angemeldet", nicht "Geladen".
  if (row.id === "account" && row.state === "loaded") {
    return "profileStatus.account.signedIn";
  }
  return `profileStatus.state.${stateKey(row.state)}`;
}

/** i18n-Schlüssel für die Erklärungstexte einer Zeile. */
export function profileStatusTextKey(row: ProfileStatusRow): string {
  return `profileStatus.${row.id}.${stateKey(row.state)}`;
}

export function stateKey(state: ProfileStatusState): string {
  switch (state) {
    case "not-loaded":
      return "notLoaded";
    case "loading":
      return "loading";
    case "loaded":
      return "loaded";
    case "consent-required":
      return "consentRequired";
    case "consent-granted":
      return "consentGranted";
    case "not-available":
      return "notAvailable";
    case "unavailable":
      return "unavailable";
    case "error":
      return "error";
  }
}

function consentStatusGranted(status: ProfileConsentStatus): boolean {
  return status === "GRANTED";
}

function consentStatusMissing(status: ProfileConsentStatus): boolean {
  return status === "NOT_GRANTED" || status === "WITHDRAWN";
}

function row(
  id: ProfileStatusRowId,
  state: ProfileStatusState,
  options?: {
    retryable?: boolean;
    actionable?: boolean;
    privacySection?: PrivacySectionId;
  }
): ProfileStatusRow {
  return {
    id,
    state,
    retryable: options?.retryable ?? false,
    actionable: options?.actionable ?? state === "consent-required",
    ...(options?.privacySection ? { privacySection: options.privacySection } : {}),
  };
}

function deriveAccountRow(signals: ProfileStatusSignals): ProfileStatusRow {
  if (signals.auth.loading) return row("account", "loading");
  if (signals.auth.error) return row("account", "error");
  if (signals.auth.authenticated) return row("account", "loaded");
  return row("account", "not-loaded");
}

function deriveProfileRow(signals: ProfileStatusSignals): ProfileStatusRow {
  if (signals.auth.loading) return row("profile", "loading");
  if (signals.auth.error) return row("profile", "error");
  // Veraltete Signale eines anderen Kontos nie als "geladen" zeigen.
  if (signals.ownerKey !== signals.activeOwnerKey) return row("profile", "loading");
  if (signals.auth.authenticated && signals.auth.profileAvailable) {
    return row("profile", "loaded");
  }
  return row("profile", "not-loaded");
}

function derivePrivacyRow(signals: ProfileStatusSignals): ProfileStatusRow {
  // Erst der Auth-Ladezustand: solange das Konto noch lädt, ist auch die
  // Einwilligungs-Prüfung noch nicht abschließend beurteilbar.
  if (signals.auth.loading) return row("privacy", "loading");
  if (!signals.auth.authenticated) return row("privacy", "not-loaded");
  if (signals.ownerKey !== signals.activeOwnerKey) return row("privacy", "loading");

  const cv = signals.cvStorage;
  const search = signals.searchProfiles;
  const app = signals.applicationStorage;

  const anyLoading =
    cv.consent.loading || search.loading || app.consent.loading;
  if (anyLoading) return row("privacy", "loading");

  // Ein Fehler NACH einer definitiven Antwort betrifft nur den betroffenen
  // Bereich (eigene Zeile). Die Datenschutz-Zeile wird erst "nicht verfügbar",
  // wenn die Einwilligungs-Prüfung selbst nie eine Antwort bekommen hat.
  const cvCheckMissing = cv.available && !cv.consent.checked;
  const searchCheckMissing = search.available && !search.consent.checked;
  const appCheckMissing = app.released && !app.consent.checked;
  const checkFailed =
    (cvCheckMissing && cv.error) ||
    (searchCheckMissing && search.error) ||
    (appCheckMissing && app.consent.error);
  if (checkFailed) {
    return row("privacy", "unavailable", { retryable: true });
  }

  if (!cvCheckMissing && !searchCheckMissing && !appCheckMissing) {
    // Available scopes decide the summary: granted only when every active
    // consent is GRANTED; a missing consent is actionable with a direct link.
    const scopes: Array<{
      status: ProfileConsentStatus;
      section: PrivacySectionId;
    }> = [];
    if (cv.available) {
      scopes.push({ status: cv.consent.status, section: "privacy-cv" });
    }
    if (search.available) {
      scopes.push({
        status: search.consent.status,
        section: "privacy-search-profiles",
      });
    }
    if (app.released && app.capabilityEnabled && app.allowed === true) {
      scopes.push({
        status: app.consent.status,
        section: "privacy-application",
      });
    }
    const missing = scopes.find((scope) => consentStatusMissing(scope.status));
    if (missing) {
      return row("privacy", "consent-required", {
        actionable: true,
        privacySection: missing.section,
      });
    }
    if (scopes.length > 0 && scopes.every((scope) => consentStatusGranted(scope.status))) {
      return row("privacy", "consent-granted");
    }
    return row("privacy", "loaded");
  }
  // Noch keine Abfrage gestartet (z. B. erster Render vor dem Effekt).
  return row("privacy", "not-loaded");
}

function deriveCvsRow(signals: ProfileStatusSignals): ProfileStatusRow {
  if (signals.auth.loading) return row("cvs", "loading");
  if (!signals.auth.authenticated) return row("cvs", "not-loaded");
  if (signals.ownerKey !== signals.activeOwnerKey) return row("cvs", "loading");

  const cv = signals.cvStorage;
  if (!cv.available) return row("cvs", "not-available");
  if (cv.listLoading || cv.consent.loading) return row("cvs", "loading");
  // Die letzte Abfrage ist fehlgeschlagen: das ist der ehrlichere Zustand als
  // ein älterer Consent-Status aus einer früheren Antwort.
  if (cv.error) return row("cvs", "error", { retryable: true });
  if (consentStatusGranted(cv.consent.status)) return row("cvs", "consent-granted");
  if (consentStatusMissing(cv.consent.status)) {
    return row("cvs", "consent-required", {
      actionable: true,
      privacySection: "privacy-cv",
    });
  }
  // Antwort ohne auswertbaren Status: NICHT als fehlende Einwilligung zeigen.
  if (cv.consent.checked) return row("cvs", "unavailable", { retryable: true });
  return row("cvs", "loading");
}

function deriveApplicationsRow(signals: ProfileStatusSignals): ProfileStatusRow {
  if (signals.auth.loading) return row("applications", "loading");
  if (!signals.auth.authenticated) return row("applications", "not-loaded");
  if (signals.ownerKey !== signals.activeOwnerKey) {
    return row("applications", "loading");
  }

  const app = signals.applicationStorage;
  if (!app.released) return row("applications", "not-available");
  // Ohne freigeschaltete Speicherung läuft die Prüfung nie an — der Zustand
  // ist endgültig "nicht freigegeben", ein Retry wäre sinnlos.
  if (!app.capabilityEnabled) return row("applications", "not-available");
  if (app.probing || app.allowed === null) return row("applications", "loading");
  if (app.allowed === false) {
    // Für dieses Konto freigegeben-prüfung ohne Ergebnis: Funktion nicht
    // freigeschaltet — erneutes Prüfen bleibt möglich.
    return row("applications", "not-available", { retryable: true });
  }
  if (app.consent.loading) return row("applications", "loading");
  if (consentStatusGranted(app.consent.status)) {
    return row("applications", "consent-granted");
  }
  if (consentStatusMissing(app.consent.status)) {
    return row("applications", "consent-required", {
      actionable: true,
      privacySection: "privacy-application",
    });
  }
  if (app.consent.error) return row("applications", "error", { retryable: true });
  if (app.consent.checked) {
    return row("applications", "unavailable", { retryable: true });
  }
  return row("applications", "loading");
}

/** Leitet die fünf Statuszeilen aus den technischen Signalen ab. */
export function deriveProfileStatusRows(signals: ProfileStatusSignals): ProfileStatusRow[] {
  return [
    deriveAccountRow(signals),
    deriveProfileRow(signals),
    derivePrivacyRow(signals),
    deriveCvsRow(signals),
    deriveApplicationsRow(signals),
  ];
}

/** Signale "alles lädt" — für den Auth-Ladezustand vor dem ersten Datensatz. */
export function loadingProfileStatusSignals(
  ownerKey: string | null,
  activeOwnerKey: string | null
): ProfileStatusSignals {
  const pendingConsent: ProfileConsentSignal = {
    loading: true,
    error: false,
    checked: false,
    status: null,
  };
  return {
    ownerKey,
    activeOwnerKey,
    auth: { loading: true, error: false, authenticated: false, profileAvailable: false },
    cvStorage: {
      available: false,
      listLoading: false,
      error: false,
      consent: { ...pendingConsent },
    },
    searchProfiles: {
      available: false,
      loading: false,
      error: false,
      consent: { ...pendingConsent },
    },
    applicationStorage: {
      released: false,
      capabilityEnabled: false,
      probing: false,
      allowed: null,
      consent: { ...pendingConsent },
    },
  };
}
