// JM-PROFILE-LOADING-UX-01 — Tests für das Profil-Statuszustandsmodell.
import { describe, expect, it } from "vitest";
import {
  deriveProfileStatusRows,
  loadingProfileStatusSignals,
  profileStatusStateLabelKey,
  profileStatusTextKey,
  type ProfileConsentSignal,
  type ProfileStatusRow,
  type ProfileStatusSignals,
} from "./profileStatus";

function granted(): ProfileConsentSignal {
  return { loading: false, error: false, checked: true, status: "GRANTED" };
}

function baseSignals(): ProfileStatusSignals {
  return {
    ownerKey: "iss|sub-1",
    activeOwnerKey: "iss|sub-1",
    auth: { loading: false, error: false, authenticated: true, profileAvailable: true },
    cvStorage: {
      available: true,
      listLoading: false,
      error: false,
      consent: granted(),
    },
    searchProfiles: {
      available: true,
      loading: false,
      error: false,
      consent: granted(),
    },
    applicationStorage: {
      released: true,
      capabilityEnabled: true,
      probing: false,
      allowed: true,
      consent: granted(),
    },
  };
}

function rowsWith(mutate: (signals: ProfileStatusSignals) => void): ProfileStatusRow[] {
  const signals = baseSignals();
  mutate(signals);
  return deriveProfileStatusRows(signals);
}

function rowOf(rows: ProfileStatusRow[], id: string): ProfileStatusRow {
  const found = rows.find((row) => row.id === id);
  if (!found) throw new Error(`missing row ${id}`);
  return found;
}

describe("deriveProfileStatusRows", () => {
  it("liefert immer alle fünf Zeilen in fester Reihenfolge", () => {
    const rows = deriveProfileStatusRows(baseSignals());
    expect(rows.map((row) => row.id)).toEqual([
      "account",
      "profile",
      "privacy",
      "cvs",
      "applications",
    ]);
  });

  it("zeigt während des Auth-Ladens überall 'wird geladen'", () => {
    const rows = rowsWith((signals) => {
      signals.auth = { loading: true, error: false, authenticated: false, profileAvailable: false };
    });
    for (const row of rows) {
      expect(row.state, row.id).toBe("loading");
    }
  });

  it("unterscheidet Gast, Auth-Fehler und angemeldetes Konto", () => {
    const guest = rowsWith((signals) => {
      signals.auth = { loading: false, error: false, authenticated: false, profileAvailable: false };
    });
    expect(rowOf(guest, "account").state).toBe("not-loaded");
    expect(rowOf(guest, "cvs").state).toBe("not-loaded");

    const failed = rowsWith((signals) => {
      signals.auth = { loading: false, error: true, authenticated: false, profileAvailable: false };
    });
    expect(rowOf(failed, "account").state).toBe("error");
    expect(rowOf(failed, "profile").state).toBe("error");

    const ok = rowsWith(() => undefined);
    expect(rowOf(ok, "account").state).toBe("loaded");
    expect(rowOf(ok, "profile").state).toBe("loaded");
  });

  it("leitet im Grundzustand alle erteilten Einwilligungen als erteilt ab", () => {
    const rows = rowsWith(() => undefined);
    expect(rowOf(rows, "privacy").state).toBe("consent-granted");
    expect(rowOf(rows, "cvs").state).toBe("consent-granted");
    expect(rowOf(rows, "applications").state).toBe("consent-granted");
  });

  it("zeigt fehlende CV-Einwilligung als 'Zustimmung erforderlich' mit Einstellungs-Aktion", () => {
    const rows = rowsWith((signals) => {
      signals.cvStorage.consent = {
        loading: false,
        error: false,
        checked: true,
        status: "NOT_GRANTED",
      };
    });
    const row = rowOf(rows, "cvs");
    expect(row.state).toBe("consent-required");
    expect(row.actionable).toBe(true);
    expect(row.retryable).toBe(false);
    // WITHDRAWN ist ebenfalls eine fehlende, aber widerrufene Einwilligung.
    const withdrawn = rowsWith((signals) => {
      signals.cvStorage.consent = {
        loading: false,
        error: false,
        checked: true,
        status: "WITHDRAWN",
      };
    });
    expect(rowOf(withdrawn, "cvs").state).toBe("consent-required");
  });

  it("verlinkt fehlende Einwilligungen auf den passenden Datenschutzbereich", () => {
    const cvMissing = rowsWith((signals) => {
      signals.cvStorage.consent = {
        loading: false,
        error: false,
        checked: true,
        status: "NOT_GRANTED",
      };
    });
    expect(rowOf(cvMissing, "privacy").privacySection).toBe("privacy-cv");
    expect(rowOf(cvMissing, "cvs").privacySection).toBe("privacy-cv");

    const appMissing = rowsWith((signals) => {
      signals.applicationStorage.consent = {
        loading: false,
        error: false,
        checked: true,
        status: "WITHDRAWN",
      };
    });
    expect(rowOf(appMissing, "privacy").privacySection).toBe("privacy-application");
    expect(rowOf(appMissing, "applications").privacySection).toBe(
      "privacy-application"
    );
  });

  it("deutet einen unbekannten Consent-Status NIE als fehlende Einwilligung", () => {
    const rows = rowsWith((signals) => {
      signals.cvStorage.consent = {
        loading: false,
        error: false,
        checked: true,
        status: null,
      };
      signals.applicationStorage.consent = {
        loading: false,
        error: false,
        checked: true,
        status: null,
      };
    });
    const cvs = rowOf(rows, "cvs");
    expect(cvs.state).toBe("unavailable");
    expect(cvs.state).not.toBe("consent-required");
    expect(cvs.retryable).toBe(true);
    expect(cvs.actionable).toBe(false);
    const applications = rowOf(rows, "applications");
    expect(applications.state).toBe("unavailable");
    expect(applications.state).not.toBe("consent-required");
  });

  it("zeigt einen Consent-Fehler vor der ersten Antwort als technischen Fehler mit Retry", () => {
    const rows = rowsWith((signals) => {
      signals.cvStorage.error = true;
      signals.cvStorage.consent = {
        loading: false,
        error: true,
        checked: false,
        status: null,
      };
    });
    const cvs = rowOf(rows, "cvs");
    expect(cvs.state).toBe("error");
    expect(cvs.retryable).toBe(true);
    expect(cvs.actionable).toBe(false);
  });

  it("zeigt eine laufende CV-Abfrage als Ladezustand", () => {
    const rows = rowsWith((signals) => {
      signals.cvStorage.listLoading = true;
    });
    expect(rowOf(rows, "cvs").state).toBe("loading");
    const consentLoading = rowsWith((signals) => {
      signals.cvStorage.consent.loading = true;
    });
    expect(rowOf(consentLoading, "cvs").state).toBe("loading");
  });

  it("trennt 'Funktion nicht freigegeben' von Fehlern", () => {
    const disabled = rowsWith((signals) => {
      signals.cvStorage.available = false;
    });
    const cvs = rowOf(disabled, "cvs");
    expect(cvs.state).toBe("not-available");
    expect(cvs.retryable).toBe(false);
    expect(cvs.actionable).toBe(false);

    const notReleased = rowsWith((signals) => {
      signals.applicationStorage.released = false;
    });
    expect(rowOf(notReleased, "applications").state).toBe("not-available");

    // Ohne freigeschaltete Speicherung läuft die Prüfung nie an.
    const capabilityOff = rowsWith((signals) => {
      signals.applicationStorage.capabilityEnabled = false;
    });
    const capabilityRow = rowOf(capabilityOff, "applications");
    expect(capabilityRow.state).toBe("not-available");
    expect(capabilityRow.retryable).toBe(false);
  });

  it("fasst laufende Einwilligungs-Prüfungen in der Datenschutz-Zeile zusammen", () => {
    expect(
      rowOf(
        rowsWith((signals) => {
          signals.cvStorage.consent.loading = true;
        }),
        "privacy"
      ).state
    ).toBe("loading");
    expect(
      rowOf(
        rowsWith((signals) => {
          signals.searchProfiles.loading = true;
        }),
        "privacy"
      ).state
    ).toBe("loading");
    expect(
      rowOf(
        rowsWith((signals) => {
          signals.applicationStorage.consent.loading = true;
        }),
        "privacy"
      ).state
    ).toBe("loading");
  });

  it("zeigt einen fehlgeschlagenen Consent-Check als vorübergehend nicht verfügbar", () => {
    const rows = rowsWith((signals) => {
      signals.applicationStorage.consent = {
        loading: false,
        error: true,
        checked: false,
        status: null,
      };
    });
    const privacy = rowOf(rows, "privacy");
    expect(privacy.state).toBe("unavailable");
    expect(privacy.retryable).toBe(true);
    expect(privacy.state).not.toBe("consent-required");
  });

  it("hält die Datenschutz-Zeile erteilt, wenn nur nachgelagerte Listen fehlschlagen", () => {
    const rows = rowsWith((signals) => {
      signals.cvStorage.error = true; // Liste fehlgeschlagen, Consent beantwortet
      signals.searchProfiles.available = false; // 403 = für dieses Konto gesperrt, keine Prüfung nötig
      signals.searchProfiles.consent = { loading: false, error: false, checked: false, status: null };
    });
    expect(rowOf(rows, "privacy").state).toBe("consent-granted");
    // Die betroffene Zeile zeigt den Fehler trotz beantwortetem Consent.
    const cvs = rowOf(rows, "cvs");
    expect(cvs.state).toBe("error");
    expect(cvs.retryable).toBe(true);
  });

  it("behandelt Signale eines anderen Kontos als Ladezustand", () => {
    const rows = rowsWith((signals) => {
      signals.ownerKey = "iss|sub-previous";
      signals.activeOwnerKey = "iss|sub-current";
    });
    expect(rowOf(rows, "profile").state).toBe("loading");
    expect(rowOf(rows, "privacy").state).toBe("loading");
    expect(rowOf(rows, "cvs").state).toBe("loading");
    expect(rowOf(rows, "applications").state).toBe("loading");
    // Das Konto selbst stammt aus dem aktuellen Auth-Zustand.
    expect(rowOf(rows, "account").state).toBe("loaded");
  });

  it("leitet den Bewerbungs-Bereich aus Fähigkeit und Einwilligung ab", () => {
    const probing = rowsWith((signals) => {
      signals.applicationStorage.probing = true;
      signals.applicationStorage.allowed = null;
    });
    expect(rowOf(probing, "applications").state).toBe("loading");

    const denied = rowsWith((signals) => {
      signals.applicationStorage.allowed = false;
    });
    const deniedRow = rowOf(denied, "applications");
    expect(deniedRow.state).toBe("not-available");
    expect(deniedRow.retryable).toBe(true);

    const required = rowsWith((signals) => {
      signals.applicationStorage.consent = {
        loading: false,
        error: false,
        checked: true,
        status: "NOT_GRANTED",
      };
    });
    expect(rowOf(required, "applications").state).toBe("consent-required");

    const consentError = rowsWith((signals) => {
      signals.applicationStorage.consent = {
        loading: false,
        error: true,
        checked: false,
        status: null,
      };
    });
    const errorRow = rowOf(consentError, "applications");
    expect(errorRow.state).toBe("error");
    expect(errorRow.retryable).toBe(true);
  });
});

describe("i18n-Schlüssel", () => {
  it("nutzt für das angemeldete Konto den Label 'Angemeldet'", () => {
    const account = rowOf(deriveProfileStatusRows(baseSignals()), "account");
    expect(profileStatusStateLabelKey(account)).toBe("profileStatus.account.signedIn");
    const privacy = rowOf(deriveProfileStatusRows(baseSignals()), "privacy");
    expect(profileStatusStateLabelKey(privacy)).toBe("profileStatus.state.consentGranted");
  });

  it("bildet jeden Zustand auf einen eindeutigen Textschlüssel ab", () => {
    const required = rowOf(
      rowsWith((signals) => {
        signals.cvStorage.consent = {
          loading: false,
          error: false,
          checked: true,
          status: "NOT_GRANTED",
        };
      }),
      "cvs"
    );
    expect(profileStatusTextKey(required)).toBe("profileStatus.cvs.consentRequired");
  });
});

describe("loadingProfileStatusSignals", () => {
  it("erzeugt ausschließlich Ladezustände", () => {
    const rows = deriveProfileStatusRows(loadingProfileStatusSignals(null, null));
    for (const row of rows) {
      expect(row.state, row.id).toBe("loading");
    }
  });
});
