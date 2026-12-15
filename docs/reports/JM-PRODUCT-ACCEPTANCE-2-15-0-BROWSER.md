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

---

## W12 — Acceptance-Vertrag und finale Browser-Abdeckung

Basis: `ac810a9f` · Branch `integration/jm-product-2-15-0` · lokal, kein Push, kein Deployment, kein Produktcode geändert.

### J08/J16 — Präzisierung des Consent-Vertrags (Owner-Entscheidung)

Der ursprüngliche Befund bleibt gültig: **J08_J16_HISTORY war FAIL**, weil die Rückkehr zur
Profil-Übersicht (`/profil`) durch Browser-Back `GET /api/ris/consents` auslöst
(Live-Consent-Status-Widget `StorageConsentOverview`/`DashboardV2`-Übersicht).

Owner-Entscheidung: Dieser funktional erforderliche Consent-Status-Read beim Öffnen der
Profil-Übersicht wird als bestehender Widget-Aufruf **akzeptiert** — kein Throttling, kein
Deaktivieren, keine Änderung der Consent-Funktion.

Vertrag im Harness (kein pauschales API-Allow):
- Erlaubt ist **ausschließlich** ein einzelner `GET /api/ris/consents` **beim Öffnen der Profil-Übersicht** (Mount von `StorageConsentOverview`, nachgewiesen über DOM-Snapshot zum Anfragezeitpunkt: `/profil` ohne Applications-Tab, `.dashboard-v2__storage-notice` vorhanden, `.dashboard-v2--applications` nicht aktiv, `.dashboard-v2__profile-card` vorhanden).
- Timing: der Read muss innerhalb des Zeitfensters des Übersicht-Öffnungs-Schritts liegen.
- Count: **genau 1** Read pro Übersicht-Öffnung; >1 oder ein Read außerhalb der Übersicht (z. B. Back/Forward zu `/profil?tab=applications`) → FAIL.
- Render-Loop-Guard: nach dem Übersicht-Öffnen wird 700 ms (Back/Forward) bzw. 350 ms (Navigation) auf weitere API-Aufrufe geprüft → jeder weitere Aufruf FAIL.
- Weiterhin strikt verboten: jeder andere API-Aufruf (u. a. `/api/jobs`, `/api/profile`, `/api/cover-letter`, `/api/ats-analysis`), Provider-Aufrufe, Landing-Redirect, State-Verlust. Alle Schritte vor/nach der Übersicht sowie die Forward-Schritte müssen 0 API-Aufrufe haben.

Nachweis je Breite (alle PASS): genau 1/1 Consent-Read im Schritt `after-goBack-2` bei
`/profil`, Delta ab Schrittbeginn 28 ms (320), 28 ms (390), 28 ms (430), 29 ms (768), 31 ms (1440);
`storageNotice=true`, `applicationsActive=false`, `quietLoop=ok`. Die Forward-Schritte
(`after-goForward-1/2`) und `after-open-applications`/`after-mocef-link`/`baseline` blieben bei 0 API-Aufrufen.
`after-nav-profile` (Klick auf Profil) zeigt ebenfalls genau 1 Consent-Read am Übersicht-Mount; kein weiterer API-Aufruf.

### J10 — D2-Vertrag im Harness abgeglichen

`tests/e2e/jm-ux-job-description-01-acceptance.mjs`: veraltete Grid-Erwartung bei 768/390
ersetzt durch den genehmigten **D2-Vertrag** (gemessene Results-Containerbreite, nicht Viewport):
- Container < 760 px → effektiv Liste, Grid-Option ausgeblendet/deaktiviert, `#results-layout-hint` vorhanden, aktiver List-Toggle `aria-pressed=true`, `data-grid-available=false`, kein horizontales Overflow.
- Container ≥ 760 px (1440) mit gespeicherter Grid-Präferenz → Grid (`match-list--grid`), Grid-Toggle sichtbar/aktiv.
- Nach Zurückverbreitern auf 1440 wird die gespeicherte Grid-Präferenz wiederhergestellt (kein Überschreiben durch schmale Container).
- Alle Inhaltsprüfungen unverändert erhalten: Kurz-/Langbeschreibung, BA-Enrichment, Adzuna-Verhalten, D09-Dialogmatrix, D01–D10, DE/EN, Overflow-Messungen.

Ergebnis: `node tests/e2e/jm-ux-job-description-01-acceptance.mjs` **EXIT 0** (DE/EN, alle Matrixzeilen PASS, D01–D10 PASS, Dialog-responsiv 320/390/430/768/1440 PASS).

### Finale Coverage-Matrix (Funktionsszenarien × Breite)

Harness: `node tests/e2e/jm-product-acceptance-2-15-0.mjs` → **EXIT 0 / ACCEPTANCE PASS**.
Rohdaten: [coverage.json](assets/JM-PRODUCT-ACCEPTANCE-2-15-0/coverage.json).

| Szenario | 320 | 390 | 430 | 768 | 1440 |
|---|---|---|---|---|---|
| D9_HELP_COPY | PASS | PASS | PASS | PASS | PASS |
| J01_SESSION_RECOVERY | PASS | PASS | PASS | PASS | PASS |
| J02_WATCHLIST | PASS | PASS | PASS | PASS | PASS |
| J03_ATS_COCKPIT | PASS | PASS | PASS | PASS | PASS |
| J04_APPLICATION_HANDOFF | PASS | PASS | PASS | PASS | PASS |
| J05_LETTER_INTEGRATION | PASS | PASS | PASS | PASS | PASS |
| J06_CV_DOWNLOAD | PASS | PASS | PASS | PASS | PASS |
| J07_MOCEF_EXCHANGE | PASS | PASS | PASS | PASS | PASS |
| J08_J16_HISTORY | PASS | PASS | PASS | PASS | PASS |
| J09_PRIVACY | PASS | PASS | PASS | PASS | PASS |
| J13_LETTER_CANCEL | PASS | PASS | PASS | PASS | PASS |
| J14_RETRY | PASS | PASS | PASS | PASS | PASS |
| J14_RETRY_UNAVAILABLE | NOT_RUN | NOT_RUN | NOT_RUN | NOT_RUN | PASS |
| RESPONSIVE_MATRIX | PASS | PASS | PASS | PASS | PASS |

### Gates (serialisiert)

- `npx vitest run src/components/ContextualUserHelp.test.tsx src/i18n.test.tsx --maxWorkers=1` → 2 Testdateien, 31 Tests PASS.
- `npx tsc -b --pretty false` → EXIT 0.
- `npm run build` → **NOT_RUN**, da ausschließlich Harness-/Reportdateien geändert wurden (kein Produktcode; kein Rebuild erforderlich).
- `node tests/e2e/jm-ux-job-description-01-acceptance.mjs` → EXIT 0.
- `node tests/e2e/jm-product-acceptance-2-15-0.mjs` → EXIT 0.

### NOT_RUN

- Physische Geräte (nur Playwright-Touch-Emulation).
- RIS-Live / externe Provider / Cognito (LOCAL_FIRST, alle APIs gemockt).
- Kontrast-Audit.
- `npm run build` (siehe oben, harness-/doc-only).
