# JM-PRODUCT-ACCEPTANCE-2-15-0 — Browser Acceptance (W11)

Integrations-HEAD `b7979b70` · Branch `integration/jm-product-2-15-0` · lokal, kein Push.

Harness: `tests/e2e/jm-product-acceptance-2-15-0.mjs` (Port 5337, fail-closed, gemockte APIs, Worktree-Marker geprüft).
Roh-Coverage: [coverage.json](assets/JM-PRODUCT-ACCEPTANCE-2-15-0/coverage.json).

| Szenario | 390 | 1440 |
|---|---|---|
| D9_HELP_COPY | PASS | PASS |
| J01_SESSION_RECOVERY | PASS | PASS |
| J02_WATCHLIST | PASS | PASS |
| J03_ATS_COCKPIT | PASS | PASS |
| J04_APPLICATION_HANDOFF | PASS | PASS |
| J05_LETTER_INTEGRATION | PASS | PASS |
| J06_CV_DOWNLOAD | PASS | PASS |
| J07_MOCEF_EXCHANGE | PASS | PASS |
| J08_J16_HISTORY | **FAIL** | **FAIL** |
| J09_PRIVACY | PASS | PASS |
| J13_LETTER_CANCEL | PASS | PASS |
| J14_RETRY | PASS | PASS |
| RESPONSIVE_MATRIX (320/390/430/768/1440) | PASS | PASS |

**J08-Befund:** Rückkehr zur Übersicht (`/profil`) löst `GET /api/ris/consents` aus (Live-Consent-Widget der Übersicht) — kein Back/Forward-Mechanismus, kein Such-/CV-/KI-Aufruf. Als Befund dokumentiert, Harness bleibt streng.

**J10:** dediziertes Harness `jm-ux-job-description-01-acceptance.mjs` fachlich PASS (DE/EN, Kurz/Lang, BA-Enrichment, Adzuna, D01–D10); exit 1 nur wegen veralteter Grid-Erwartung bei 768/390 (D2 erzwingt absichtlich Liste).

**NOT_RUN:** 320/430/768 für Funktionsszenarien; physische Geräte; RIS-Live; Kontrast-Audit.
