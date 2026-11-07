# RG-09 METRICS PRIVACY ASSESSMENT — JOBSEARCH SIDE

**Status:** PARTIAL — technical evidence local; RIS-side report not modified
**Date:** 2026-11-07
**Scope:** Jobsearch BFF path `GET /api/ris/applications?action=metrics`

## 1. Technical evidence

| Prüfung | Befund | Status |
|---|---|---|
| Endpoint | BFF action `metrics` forwards to RIS `/metrics` | `VERIFIED LOCAL` |
| Authentifizierung | Bearer-JWT, RS256/JWKS, Issuer/Client | `VERIFIED LOCAL` |
| Allowlist | serverseitige Testbenutzer-Allowlist, fail-closed | `VERIFIED LOCAL` |
| Response | aggregierte `metrics`-Struktur | `VERIFIED LOCAL` |
| Cache | `Cache-Control: no-store, private` | `VERIFIED LOCAL` |
| CV-Rohinhalt | kein CV-Text im Jobsearch-Metrics-Pfad | `VERIFIED LOCAL` |
| Credentials | kein Credential in der Antwort | `VERIFIED LOCAL` |
| Cross-User-/Tenant-Isolation | RIS-seitig zu belegen | `RIS_EVIDENCE_REQUIRED` |
| Tatsächlich ausgelieferte Felder | RIS-Schema nicht in diesem Repo | `RIS_EVIDENCE_REQUIRED` |
| Live-Deployment | in diesem Auftrag nicht getestet | `NOT TESTED` |

## 2. Purpose and necessity

Metrics dienen der aggregierten Anzeige des eigenen Bewerbungsfortschritts.
Sie sind nicht erforderlich für die Stellensuche, die KI-Aufbereitung oder die
Consent-Erteilung.

Rechtsgrundlage, Erforderlichkeit und Datenminimierung sind gesondert zu
bewerten: `LEGAL_DECISION_REQUIRED`.

## 3. Data minimization

- Keine neuen personenbezogenen Kennzahlen hinzufügen.
- Keine CV-Rohinhalte, Anschreibeninhalte oder Credentials in Metrics.
- Keine gemeinsame Cache-Nutzung für personenbezogene Kennzahlen.
- Aggregation und Tenant-Isolation müssen durch RIS belegt werden.

## 4. Responsibilities

| Bereich | Verantwortung |
|---|---|
| Anzeige/Client | Jobsearch |
| Metrics-Berechnung, Aggregation, Isolation | RIS |
| Rechtsgrundlage/Informationspflichten | Betreiberin/Legal |
| Live-Nachweis | RIS/Jobsearch mit synthetischem Test |

## 5. Acceptance

- Technisch: `PARTIAL` (Jobsearch-Pfad lokal verifiziert; RIS-Felder/Isolation offen).
- Live: `NOT TESTED`.
- Rechtlich: `REVIEW_REQUIRED`.
- Ein PASS ist erst zulässig, wenn RIS-Felder, Isolation, Logging und
  Rechtsgrundlage dokumentiert sind.
