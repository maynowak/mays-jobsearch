// JM-CONSENT-MOBILE-UX-01 — Tests für das Einwilligungs-Statusmodell.
import { describe, expect, it } from "vitest";
import {
  consentPurposeToProfileState,
  consentStatusLabelKey,
  consentStatusTextKey,
  deriveConsentPurposeStatus,
  type ConsentStatusSignal,
} from "./consentStatus";

function signal(overrides: Partial<ConsentStatusSignal> = {}): ConsentStatusSignal {
  return {
    released: true,
    loading: false,
    error: false,
    checked: true,
    status: "NOT_GRANTED",
    ...overrides,
  };
}

describe("deriveConsentPurposeStatus", () => {
  it("leitet alle fünf Zustände der Aufgabenstellung ab", () => {
    expect(deriveConsentPurposeStatus(signal({ loading: true, checked: false }))).toBe("checking");
    expect(deriveConsentPurposeStatus(signal({ status: "NOT_GRANTED" }))).toBe("required");
    expect(deriveConsentPurposeStatus(signal({ status: "GRANTED" }))).toBe("granted");
    expect(deriveConsentPurposeStatus(signal({ status: null, error: true }))).toBe("unknown");
    expect(deriveConsentPurposeStatus(signal({ released: false }))).toBe("not-released");
  });

  it("behandelt eine noch nicht gestartete Abfrage als Prüfung, nicht als fehlend", () => {
    expect(
      deriveConsentPurposeStatus(signal({ loading: false, checked: false, error: false, status: null }))
    ).toBe("checking");
  });

  it("unterscheidet unbekannten Status klar von fehlender Zustimmung", () => {
    const unknown = deriveConsentPurposeStatus(signal({ status: null, checked: true }));
    const required = deriveConsentPurposeStatus(signal({ status: "NOT_GRANTED" }));
    expect(unknown).toBe("unknown");
    expect(required).toBe("required");
    expect(unknown).not.toBe(required);
    // Ein leeres Antwort-Objekt (kein Status) darf nie als fehlend gelten.
    expect(deriveConsentPurposeStatus(signal({ status: null, checked: true, error: false }))).toBe(
      "unknown"
    );
  });

  it("unterscheidet unbekannten Status von fehlender Kontoberechtigung", () => {
    expect(deriveConsentPurposeStatus(signal({ released: false, status: null }))).toBe("not-released");
    expect(deriveConsentPurposeStatus(signal({ released: false, status: "GRANTED" }))).toBe(
      "not-released"
    );
    expect(deriveConsentPurposeStatus(signal({ status: null, error: true }))).toBe("unknown");
  });

  it("behält einen zuletzt bestätigten Status trotz nachfolgendem Abfragefehler", () => {
    expect(
      deriveConsentPurposeStatus(signal({ status: "GRANTED", error: true, loading: false }))
    ).toBe("granted");
    expect(
      deriveConsentPurposeStatus(signal({ status: "NOT_GRANTED", error: true, checked: true }))
    ).toBe("required");
  });

  it("zeigt WITHDRAWN als fehlende Zustimmung (Widerruf), nicht als unbekannt", () => {
    expect(deriveConsentPurposeStatus(signal({ status: "WITHDRAWN" }))).toBe("required");
  });

  it("bevorzugt den Ladezustand gegenüber allen anderen Angaben", () => {
    expect(
      deriveConsentPurposeStatus(signal({ loading: true, status: "GRANTED", checked: true }))
    ).toBe("checking");
    expect(
      deriveConsentPurposeStatus(signal({ loading: true, released: false, status: null }))
    ).toBe("not-released");
  });
});

describe("consentPurposeToProfileState", () => {
  it("bildet konsistent auf das Statusmodell aus PR #90 ab", () => {
    expect(consentPurposeToProfileState("checking")).toBe("loading");
    expect(consentPurposeToProfileState("required")).toBe("consent-required");
    expect(consentPurposeToProfileState("granted")).toBe("consent-granted");
    expect(consentPurposeToProfileState("unknown")).toBe("unavailable");
    expect(consentPurposeToProfileState("not-released")).toBe("not-available");
  });
});

describe("i18n-Schlüssel", () => {
  it("liefert Label- und Textschlüssel je Status", () => {
    expect(consentStatusLabelKey("required")).toBe("consentStatus.label.required");
    expect(consentStatusTextKey("unknown")).toBe("consentStatus.unknown");
    expect(consentStatusTextKey("not-released")).toBe("consentStatus.not-released");
  });
});
