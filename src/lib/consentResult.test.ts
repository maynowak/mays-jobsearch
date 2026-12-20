// JM-CONSENT-MOBILE-UX-01 — Tests für Consent-Ergebnis- und Fehlerzuordnung.
import { describe, expect, it } from "vitest";
import {
  consentResultMessageKey,
  consentStatusLoadMessageKey,
  isAmbiguousConsentError,
} from "./consentResult";
import { RisConsentApiError } from "./risConsentApi";

function apiError(status?: number, code?: string): RisConsentApiError {
  return new RisConsentApiError(code ?? "error", status, code);
}

describe("consentResultMessageKey", () => {
  it("mappt den vorhandenen API-Vertrag auf verständliche Meldungen", () => {
    expect(consentResultMessageKey(apiError(401, "unauthenticated"))).toBe(
      "consentResult.sessionExpired"
    );
    expect(consentResultMessageKey(apiError(403, "test_user_not_allowed"))).toBe(
      "consentResult.accountNotAllowed"
    );
    expect(consentResultMessageKey(apiError(409, "notice_not_active"))).toBe(
      "consentResult.textVersionNotReleased"
    );
    expect(consentResultMessageKey(apiError(409, "consent_text_not_approved"))).toBe(
      "consentResult.textVersionNotReleased"
    );
    expect(consentResultMessageKey(apiError(503, "unavailable"))).toBe(
      "consentResult.serviceUnavailable"
    );
    expect(consentResultMessageKey(apiError(422, "special_categories_consent_required"))).toBe(
      "consent.validate.art9Missing"
    );
  });

  it("unterscheidet Speicherung-nicht-bestätigt von fehlender Verbindung", () => {
    expect(consentResultMessageKey(apiError(409, "upstream_conflict"))).toBe(
      "consentResult.notConfirmed"
    );
    expect(consentResultMessageKey(apiError(500, "internal"))).toBe("consentResult.notConfirmed");
    // Typischer Netzwerkabbruch: fetch wirft einen TypeError.
    expect(consentResultMessageKey(new TypeError("Failed to fetch"))).toBe(
      "consentResult.networkError"
    );
    // Client-Timeout aus dem API-Client.
    expect(consentResultMessageKey(apiError(undefined, "consent_request_timeout"))).toBe(
      "consentResult.networkError"
    );
  });
});

describe("consentStatusLoadMessageKey", () => {
  it("ordnet Fehler der Statusabfrage nach ihrer Ursache zu", () => {
    expect(consentStatusLoadMessageKey(apiError(401, "unauthenticated"))).toBe(
      "consentResult.sessionExpired"
    );
    expect(consentStatusLoadMessageKey(apiError(401, "invalid_token"))).toBe(
      "consentResult.sessionExpired"
    );
    expect(consentStatusLoadMessageKey(apiError(403, "test_user_not_allowed"))).toBe(
      "consentResult.accountNotAllowed"
    );
    expect(consentStatusLoadMessageKey(apiError(403, "forbidden"))).toBe(
      "consentResult.accountNotAllowed"
    );
    expect(consentStatusLoadMessageKey(apiError(503, "unavailable"))).toBe(
      "consentResult.serviceUnavailable"
    );
    expect(consentStatusLoadMessageKey(apiError(undefined, "notice_catalog_unavailable"))).toBe(
      "consentResult.serviceUnavailable"
    );
    expect(consentStatusLoadMessageKey(apiError(undefined, "consent_request_timeout"))).toBe(
      "consentResult.networkError"
    );
    expect(consentStatusLoadMessageKey(new TypeError("Failed to fetch"))).toBe(
      "consentResult.networkError"
    );
  });

  it("behauptet bei unbekannten Statusfehlern keine Freigabe der Textfassung", () => {
    // Neutraler Lade-Text statt einer Freigabe-/Speicherbehauptung.
    expect(consentStatusLoadMessageKey(apiError(500, "internal"))).toBe(
      "consentResult.loadFailed"
    );
    expect(consentStatusLoadMessageKey(apiError(404, "not_found"))).toBe(
      "consentResult.loadFailed"
    );
    expect(consentStatusLoadMessageKey(apiError(409, "notice_not_active"))).toBe(
      "consentResult.loadFailed"
    );
    // Das Schreibfehler-Mapping bleibt unverändert.
    expect(consentResultMessageKey(apiError(409, "notice_not_active"))).toBe(
      "consentResult.textVersionNotReleased"
    );
    expect(consentResultMessageKey(apiError(403, "test_user_not_allowed"))).toBe(
      "consentResult.accountNotAllowed"
    );
  });
});

describe("isAmbiguousConsentError", () => {
  it("markiert Netzwerk-, Timeout- und 500er-Fehler als unklar", () => {
    expect(isAmbiguousConsentError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isAmbiguousConsentError(apiError(undefined, "consent_request_timeout"))).toBe(true);
    expect(isAmbiguousConsentError(apiError(500, "internal"))).toBe(true);
    expect(isAmbiguousConsentError(apiError(502, "bad_gateway"))).toBe(true);
    expect(isAmbiguousConsentError(apiError(504, "gateway_timeout"))).toBe(true);
    expect(isAmbiguousConsentError(apiError(408, "request_timeout"))).toBe(true);
  });

  it("behandelt eindeutige Ablehnungen nicht als unklar", () => {
    expect(isAmbiguousConsentError(apiError(401, "unauthenticated"))).toBe(false);
    expect(isAmbiguousConsentError(apiError(403, "forbidden"))).toBe(false);
    expect(isAmbiguousConsentError(apiError(409, "notice_not_active"))).toBe(false);
    expect(isAmbiguousConsentError(apiError(409, "upstream_conflict"))).toBe(false);
    expect(isAmbiguousConsentError(apiError(503, "unavailable"))).toBe(false);
    expect(isAmbiguousConsentError(apiError(422, "invalid_body"))).toBe(false);
  });
});
