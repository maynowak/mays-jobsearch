# HR Wave B — Controlled Test Execution Report

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-EVIDENCE-TEST-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `WAVE_B_CONTROLLED_EVIDENCE_TESTING` |
| Execution Mode | `CONTROLLED_TEST_EXECUTION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Dokumentations-Baseline | `11530cc598317e9626db0b0c0e2b130df44101fb` |
| Getestete Preview | `Mays Jobsearch` · `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7` · `2.18.0` · `https://mays-jobsearch-imxq558ti-maymilly.vercel.app/` |
| Produktziel | `A_LOCAL_HR_ASSISTANT` |
| Quellenbaseline | `Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31.pdf` · 10 S. · SHA-256 `5e8fba34730964a998876cde9eeed51aad98dac956bd04c0261b59496c745dd2` |
| Offizielle WB-AC | `12` / `0 PASS` / `0 FAIL` / `12 NOT_STARTED` — unverändert |
| Grenzen | DOCS_ONLY Evidence; keine Produkt-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Ergebnisübersicht

| Paket | Fälle | PASS | FAIL | PARTIAL | NOT_RUN | BLOCKED | Ergebnis |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| TA Accessibility & Focus | 16 | 0 | 0 | 16 | 0 | 0 | **PARTIAL** (Tastatur/Fokus/Visuell ausgeführt; vollständige Screenreader-Matrix offen) |
| TB Responsive & UX | 12 | 12 | 0 | 0 | 0 | 0 | **PASS** (12/12 Zellen) |
| TC Technical Isolation | 10 | 10 | 0 | 0 | 0 | 0 | **PASS** (Chromium/Playwright; 10/10) |

> **Wichtig:** Technische Testergebnisse sind keine formale Owner-Akzeptanz. `WAVE_B_ACCEPTANCE: NOT_STARTED`; `FORMAL_WAVE_B_ACCEPTANCE: NOT_GRANTED`; `OFFICIAL_WAVE_B_AC: 12 / 0 PASS / 0 FAIL / 12 NOT_STARTED`.

## 2. Produkt- und Quellenidentität

- **Getestete Preview:** `https://mays-jobsearch-imxq558ti-maymilly.vercel.app/` — Footer verifiziert: `Version 2.18.0 · preview · feature/jm-hr-ux-search-navigation-01 · a88c2f7`; Preview-Version 2.18.0, Branch `feature/jm-hr-ux-search-navigation-01`, Kurz-SHA `a88c2f7` (erwartete Produkt-SHA `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`).
- **Sekundärpreview:** `https://mays-job-matcher-ccehegnfp-maymilly.vercel.app/` — erreichbar (HTTP 200), Footer identisch `Version 2.18.0 · preview · feature/jm-hr-ux-search-navigation-01 · a88c2f7`; **nur Identitätsprüfung**, keine Übertragung von Jobsearch-Testergebnissen; `JOBMATCHER_TEST_STATUS: VERIFIED_IDENTITY_ONLY_NOT_TESTED`.
- **Quellen-PDF:** `/home/dci-student/Downloads/Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31.pdf` — 10 Seiten, 600613 Bytes, SHA-256 `5e8fba34730964a998876cde9eeed51aad98dac956bd04c0261b59496c745dd2` verifiziert; keine neue Browserbericht-Quelle.
- **Keine neue Bereitstellung/Produktion:** keine Vercel-Deployment-Aktion, keine Produktionsadresse getestet, kein Produktcode geändert.

## 3. Testumgebung und Ausführung

- **Chromium/Playwright:** Chromium `153.0.8010.12` mit Playwright `1.63.0`, headless, frische Kontexte ohne Erweiterungen; 1440×1000 für TA/TC; 6 Viewports × 900 px für TB.
- **Firefox-Supplement:** Firefox `155.0` (Playwright headed), Identität/HR/Suche/F05/Fokus/Konsole/Storage-Smoke; keine vollständige zweite 38-Fall-Matrix.
- **Screenreader:** Orca `46.1` + Firefox `155.0` (headed, AT-SPI2 2.52.0, speech-dispatcher) — Smoke tatsächlich ausgeführt; echte Speech-Outputs aus Orca-Debuglog beobachtet; **keine** vollständige 16-Fall-Matrix und **keine** menschliche Audio-Rückhörung.
- **Quelle:** unabhängiger Browserbericht 31.12.2026; Testdaten ausschließlich synthetisch (`WaveB Synthetic HR Specialist`, `No disabilities`, `xyzzy-waveb-927`); keine echten Bewerber-/HR-Daten.
- **Keine externen AI-/kostenpflichtigen Dienste:** keine externen AI-Aufrufe, keine neue Abhängigkeit, keine Produkt-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung.

## 4. TA — Accessibility & Focus (16 Fälle)

- **TA_TOTAL_EXPECTED:** 16 · **TA_PASS:** 0 · **TA_FAIL:** 0 · **TA_PARTIAL:** 16 · **TA_NOT_RUN:** 0 · **TA_BLOCKED:** 0.
- **Tastatur-/Visuell-Teil:** 14 PASS, 2 PARTIAL, 0 FAIL; alle 16 Fälle haben echte Tastatur-/Fokus-/Dialog-/Such-/DOM-Prüfungen durchlaufen.
- **Warum PARTIAL:** Screenreader-Schritte sind Teil aller 16 geplanten Fälle; nur ein Orca-/Firefox-Smoke mit tatsächlichen Ansagen wurde ausgeführt, nicht die vollständige manuelle Matrix. Keine Ansagen wurden simuliert.
- **Wichtige Beobachtungen:** F05 Bezeichnung in allen getesteten Sprachen/Breiten reproduziert; `WB-EV-FOCUS-01` (`interview:objective`) reproduziert: Zielabschnitt öffnet/markiert, Fokus bleibt auf Suchtreffer; Interviewfragen-Summary erhält Fokus; Escape-Dialogfokus/Rückgabe, Suchfeld, Filter, Kontrastprobe und Reflow-Proxy wurden geprüft.
- **Details:** [`HR_WAVE_B_ACCESSIBILITY_RESULTS.md`](HR_WAVE_B_ACCESSIBILITY_RESULTS.md) · [`HR_WAVE_B_ACCESSIBILITY_RESULTS.json`](HR_WAVE_B_ACCESSIBILITY_RESULTS.json).

## 5. TB — Responsive & UX (12/12 PASS)

- **Viewports:** 320, 390, 430, 768, 1024, 1440 px × DE/EN; Fensterhöhe 900 px; jede Zelle frisch geprüft.
- **Je Zelle geprüft:** Navigation/Module, Suche (Treffer/Nulltreffer), Filter, Dialog (Reset-Dialog), F05 (Label/Quellfelder editierbar/Vorschau read-only/Bestätigungsdialog), Back-to-Top, Demo-Reset, horizontaler Overflow, Fokusindikator.
- **Ergebnis:** 12/12 `PASS`; kein horizontaler Overflow in geprüften Modulen; Fokusindikator 3 px sichtbar; F05 bleibt bekannte Bezeichnungsabweichung; Back-to-Top/Demo-Reset funktional; keine Überdeckung/blockierte Aktion reproduziert.
- **Zusätzlicher Back-to-Top-/Viewport-/Zoom-Proxy-Test:** 320–1440 px × Höhe 500 px + effektive 200 %/400 % CSS-Reflow-Breiten (720/360 px); `BACK_TO_TOP_DEFECT: NOT_REPRODUCED`; bei 400%-Proxy/360 px absolutem Seitenende war der sticky Back-to-Top-Anchor oberhalb des Viewports (Beobachtung, kein Defekt/keine Blockade; kein Demo-Reset-Overlap).
- **Details:** [`HR_WAVE_B_RESPONSIVE_RESULTS.md`](HR_WAVE_B_RESPONSIVE_RESULTS.md) · [`HR_WAVE_B_RESPONSIVE_RESULTS.json`](HR_WAVE_B_RESPONSIVE_RESULTS.json).

## 6. TC — Technical Isolation (10/10 PASS Chromium)

- **Baseline:** 8 unique Requests (16 Events): `/profil`, JS/CSS/Bilder, `GET /api/models` 200; alle same-origin, 0 Foreign, 0 Console-/Page-Errors.
- **HR-Eintritt/Suche/Analyse/Demo-Reset:** 0 neue Requests; 0 Foreign; 0 externe AI-Aufrufe; keine HR-Daten in Session-/Local-Storage; nach Reload HR-Draft leer; Offline-Suche funktionsfähig ohne Fehler/Retry.
- **Workspace-Isolation:** HR → Career → HR: jeweils nur aktiver Bereich sichtbar, anderer hidden+inert; 0 Requests beim Wechsel.
- **Storage-Klassifikation:** bestehende App-Schlüssel (`mj-lang`, `mj-demo-mode-open`, `tour-01a-banner-expanded`, `mj-may-help-open`) sowie Gast-Recovery-Bereinigung; keine Synthetic-/HR-Daten; keine Werte im Bericht.
- **Konsole B4:** exakte Meldung `Error sending browser metadata to extension: [object Object]` — **0 Vorkommen** in sauberem Chromium-Profil und in Firefox-Playwright; Klassifikation `NOT_REPRODUCED` (sauberes Profil), Originalbeobachtung bleibt `UNATTRIBUTED`; kein Anwendungsdefekt bestätigt.
- **Firefox-Supplement:** 3 Foreign-Request-Events an `https://vercel.live` (Vercel-Preview-Toolbar/Infrastruktur) beobachtet; keine HR-Daten/externe AI; Chromium-Kampagne hatte 0 Foreign-Requests. Als Umgebungsbeobachtung, nicht als Produktdefekt dokumentiert.
- **Details:** [`HR_WAVE_B_NETWORK_STORAGE_RESULTS.md`](HR_WAVE_B_NETWORK_STORAGE_RESULTS.md) · [`HR_WAVE_B_NETWORK_STORAGE_RESULTS.json`](HR_WAVE_B_NETWORK_STORAGE_RESULTS.json).

## 7. Findings und Acceptance-Auswirkung

- **F05:** `LOW / OPEN` unverändert; Label-/Read-only-Abweichung bestätigt; keine Schließung, keine Implementierung; kleinste Option = Terminologie-/Erklärungsklärung.
- **WB-EV-FOCUS-01:** Repro im kontrollierten Lauf bestätigt (`interview:objective` Fokus bleibt auf Suchtreffer; Frage-Summary fokussiert); weiter `PROPOSED_PENDING_REVIEW` / `USABILITY_IMPROVEMENT_CANDIDATE`, `accessibilityConformance.verified: false`, keine WCAG-Aussage.
- **Back-to-Top/Demo-Reset:** `OBSERVED_NOT_REPRODUCED` unverändert; kein Defekt deklariert.
- **WB-EV-CONSOLE-01:** in sauberem Chromium/Firefox `NOT_REPRODUCED`; Original bleibt unattributiert; kein Produktdefekt.
- **Offizielle WB-AC:** 12 / 0 PASS / 0 FAIL / 12 NOT_STARTED; technische Evidenz wurde nur verknüpft/aktualisiert, keine formale Abnahme; [`HR_WAVE_B_ACCEPTANCE_EVIDENCE_UPDATE.md`](HR_WAVE_B_ACCEPTANCE_EVIDENCE_UPDATE.md).
- **Neue Findings:** keine zusätzlichen bestätigten Produktdefekte; Details im [`HR_WAVE_B_FINDINGS_REGISTER.md`](HR_WAVE_B_FINDINGS_REGISTER.md).

## 8. Ausgewählte Screenshots (lokal im Evidence-Checkpoint)

| Evidence-ID | Datei | Test | Viewport | Sprache | Beobachtung | Finding |
| --- | --- | --- | --- | --- | --- | --- |
| `WB-IMG-001` | [`a11y-06-readonly-objective-focus.png`](screenshots/a11y-06-readonly-objective-focus.png) | `WB-A11Y-06` | 1440x1000 | de | Interviewziel sichtbar und temporär markiert; Tastaturfokus blieb auf dem Suchtreffer-Button; Frage-Summary-Fokus separat positiv beobachtet | WB-EV-FOCUS-01 |
| `WB-IMG-002` | [`tb-320-de-overview.png`](screenshots/tb-320-de-overview.png) | `TB-320-DE` | 320x900 | de | HR-Shell/Übersicht sichtbar, kein horizontaler Overflow, 44-px-Ziele und Demo-Reset in Zelle geprüft | TB 320 DE |
| `WB-IMG-003` | [`backtotop-1440x500-recruiting-bottom.png`](screenshots/backtotop-1440x500-recruiting-bottom.png) | `WB-B3-EXTRA` | 1440x500 | de | Back-to-Top sichtbar und bedienbar; keine Überdeckung/blockierte Aktion in den getesteten Bedingungen reproduziert | WAF-03 / WB-02 |

**Screenshot-Auswahl:** 3 aussagekräftige, synthetische Ansichten; kein Screenshot-Dump; keine Binärquelle des PDFs; Metadaten in [`HR_WAVE_B_TEST_ENVIRONMENT.md`](HR_WAVE_B_TEST_ENVIRONMENT.md).

## 9. Validierung

- JSON-/Markdown-/Link-/Governance-Validierung: **PASS** (nach Erstellung geprüft).
- Report-Index: **drift none**; `release:check` PASS; `release:references` PASS (0 neue Regressionen); `audit:check` PASS (0 Findings); `validate-report-index` PASS; `release:verify` PASS (6/6); Secret-Scan PASS; `git diff --cached --check` PASS.
- Keine Produkt-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; kein Push/PR/Merge/Release/Tag/Deployment.

## 10. Nächster Schritt

**`OWNER_REVIEW_OF_TEST_RESULTS_AND_TARGETED_FIX_DECISIONS`** — Owner Review; keine automatische Implementierung, keine formale Abnahme, keine R05-Freigabe. Nach lokalem signiertem Docs-only-Evidence-Commit **STOP**.
