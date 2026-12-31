# HR Wave B — Proposed Acceptance Matrix

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-DISCOVERY` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `c7a44cdcd532e65c47dfade66eeb41479341244e` |
| Wave B Acceptance | **`NOT_STARTED`** |
| Wave B Implementation | **`NOT_AUTHORIZED`** |
| Wave B Owner Scope Planning | **`APPROVED`** (`OD-HR-WAVE-B-SCOPE-01`, 2026-12-31; Planung/Evidenz, `implementationAuthorized: false`) |
| Screenreader-Test | **`NOT_RUN`** |
| Implementierungsautorisierung | **`implementationAuthorized: false` für alle Kriterien** |

> **Keine vorweggenommenen PASS-Werte:** Diese Matrix ist ein **Vorschlag**. Alle Kriterien stehen auf `NOT_STARTED` / `PENDING_VERIFICATION`; keine Prüfung wurde in dieser Discovery neu ausgeführt. Frühere Evidence wird nur als `currentEvidence` referenziert, nicht als Wave-B-Akzeptanz umgedeutet.

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-WAVE-B-SCOPE-01` (`WAVE_B_SCOPE_PLANNING`, `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`) bestätigt vier Planungs-/Evidenzaktionen (`WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07`; `implementationAuthorized: false`). Aktueller Status: `WAVE_B_DISCOVERY: COMPLETE`, `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `AC_TOTAL: 12 / AC_PASS: 0 / AC_FAIL: 0 / AC_NOT_STARTED: 12`, `SCREENREADER_TEST: NOT_RUN`; zwölf Produktentscheidungen unverändert `3 APPROVED / 9 PENDING_OWNER`. Historische Discovery-/Proposal-Snapshots unten bleiben erhalten; aktuelle Entscheidung siehe [`owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md`](owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md).

> **Unabhängige Browser-Evidenz (2026-12-31, nachgelagert):** Der Browserbericht [`browser-evidence/HR_WAVE_B_BROWSER_SOURCE_REGISTER.md`](browser-evidence/HR_WAVE_B_BROWSER_SOURCE_REGISTER.md) (10 S.; Preview `a88c2f7`) wurde als nachgelagerte Stichprobe eingeordnet: 12 Browser-Tests (5 `PASS_STICHPROBE`, 5 `PARTIAL`, 2 `NOT_RUN`), 4 Befunde, 16 konservative Zuordnungszeilen. **Diese Akzeptanzvorschlagsmatrix und ihre zwölf Kriterien bleiben unverändert**; `OFFICIAL_AC_STATUS: 12 / 0 PASS / 0 FAIL / 12 NOT_STARTED`. Details: [`browser-evidence/HR_WAVE_B_ACCEPTANCE_EVIDENCE_MAPPING.md`](browser-evidence/HR_WAVE_B_ACCEPTANCE_EVIDENCE_MAPPING.md) · [`browser-evidence/HR_WAVE_B_BROWSER_RECONCILIATION_REPORT.md`](browser-evidence/HR_WAVE_B_BROWSER_RECONCILIATION_REPORT.md).

> **Ausgeführte Testkampagne (2026-12-31, nachgelagert):** Autorisierte Tests gegen die Preview `a88c2f7` ergaben TA **16 PARTIAL** (Tastatur/Fokus/Visuell ausgeführt; vollständige Screenreader-Matrix offen), TB **12/12 PASS** und TC **10/10 PASS** (Chromium; Firefox-Supplement). Die zwölf Kriterien und `OFFICIAL_WAVE_B_AC: 12 / 0 PASS / 0 FAIL / 12 NOT_STARTED` bleiben unverändert; keine formale Abnahme. Details: [`evidence-tests/HR_WAVE_B_TEST_EXECUTION_REPORT.md`](evidence-tests/HR_WAVE_B_TEST_EXECUTION_REPORT.md) · [`evidence-tests/HR_WAVE_B_ACCEPTANCE_EVIDENCE_UPDATE.md`](evidence-tests/HR_WAVE_B_ACCEPTANCE_EVIDENCE_UPDATE.md).

## 1. Vorgeschlagene Akzeptanzkriterien

| acceptanceId | requirement | currentEvidence | missingEvidence | verificationMethod | priority | ownerDecisionRequired | implementationAuthorized |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `WB-AC-01` | F05: Verhältnis zwischen Label „Bearbeitbare Vorschau“ und tatsächlich schreibgeschützter Vorschau ist geklärt und dokumentiert/behoben oder als akzeptierter Restpunkt entschieden. | `HR_WAVE_A_FINDINGS_REGISTER.md` F05 LOW/OPEN; `src/i18n.tsx` Label; `HrJobDescriptionWorkspace` Read-only-`<section>`/`<dl>`; Bestätigungsdialoge | Reproduktion/Bewertung im aktuellen Stand, Disposition `OD-HR-06`, ggf. Änderungs- und Regressionsevidenz | Gezielte UI-/Quellprüfung + Browser nur nach Freigabe; Text-/Verhaltensabgleich; Screenshot optional | HIGH | true | false |
| `WB-AC-02` | Back-to-Top/Demo-Reset: Überdeckung ist reproduziert oder als nicht reproduziert dokumentiert; keine Änderung ohne reproduzierten Befund. | Owner-Produktbewertung S. 7 (`OBSERVED_NOT_REPRODUCED`); Quellprüfung lokaler Demo-Reset | Gezielte Reproduktion bei 320/390/430/768/1024/1440 px, DE/EN, Scrollpositionen, Safe-Area/Zoom, Fokus; Disposition `OD-HR-07` | Browser-Verifikation nach Freigabe; Messung von Bounding-Boxen/Overlap, Fokus/Scroll | HIGH | true | false |
| `WB-AC-03` | Tastaturnavigation: alle HR-Bereiche, Schnellnavigation, Suche, Filter, Formulare, Dialoge und Ergebnisgruppen sind ohne Maus bedienbar; Fokus sichtbar. | Bestehende Layout-/Komponentenevidenz; `useAccessibleDialog`; Fokus-/Keyboard-Tests | Manuelle Tastaturprüfung mit Ergebnisprotokoll | Manuelle Tastaturprüfung + ggf. Browser-Evidenz | HIGH | true | false |
| `WB-AC-04` | Fokusführung: Bereichswechsel, Suche→Fundstelle, Dialog öffnen/schließen/Escape, Rückkehr zum Auslöser, kein Fokus in verdeckten/inerten Bereichen. | Bestehende Komponenten-/Preview-Evidenz (NAV-02-Fokusfixes) | Manuelle Bestätigung über alle relevanten Pfade | Manuelle Prüfung mit Browser/Fokusprotokoll | HIGH | true | false |
| `WB-AC-05` | Screenreader: Landmarks, Überschriften, Labels, Formulargruppen, Safety-/Block-/Review-Status, Suchergebniszähler und Dialoge sind verständlich; **`SCREENREADER_TEST: NOT_RUN`** bleibt bis zur Prüfung bestehen. | `HR_UX_ACCESSIBILITY_REGISTER.md`; keine manuelle Screenreader-Evidenz | Vollständiger manueller Screenreader-Test (z. B. NVDA/VoiceOver je nach Umgebung) | Manuelle Screenreader-Prüfung nach separater Freigabe; keine WCAG-Behauptung | HIGH | true | false |
| `WB-AC-06` | Semantische Struktur: Überschriftenhierarchie, native Controls, korrekte `aria-*`, keine rein farbliche Bedeutung. | Bestehende Quell-/Komponenten-Evidenz; keine vollständige manuelle Prüfung | Manuelle Semantikprüfung + ggf. AXTree-Stichprobe | Manuelle Prüfung/DevTools nach Freigabe | MEDIUM | true | false |
| `WB-AC-07` | Suchergebnisse: Gruppierung, Zähler, Filter, Aufklapplimit, Hervorhebung, Fokus nach Navigation und Stale-Hinweis sind zugänglich und verständlich. | Preview-Evidenz UX01–UX16 16/16 (+UX03b/UX05b); Live-Bericht bestätigt Umlaut-/Digraph-Varianten, Nulltreffer, Safety-Filter, Ziel-Fokus, Stale-Hinweis | Gezielte Screenreader-/Tastaturprüfung der Suchergebnisse; unabhängige mobile Live-Prüfung 320/390 | Manuelle/Preview-Prüfung nach Freigabe; keine unnötige Wiederholung grüner Matrix | MEDIUM | true | false |
| `WB-AC-08` | Responsive Navigation/DE-EN: 320/390/430/768/1024/1440 px, DE/EN, keine Überdeckung/Overflow, 44-px-Ziele, lange deutsche Labels. | Bestehende responsive 12/12 je Preview; Layout L01–L18 18/18; DE/EN-Evidenz | Unabhängige mobile Live-Prüfung 320/390 (sofern als erforderlich entschieden) | Gezielte Browser-/Screenshot-Prüfung nach Freigabe | MEDIUM | true | false |
| `WB-AC-09` | Zoom/Kontrast: Textskalierung/Zoom ohne Verlust; Kontrastwerte gemessen, nicht geschätzt; keine WCAG-Behauptung ohne vollständige Prüfung. | Live-Bericht: Kontrast/Zoom **nicht gemessen**; bestehende CSS-Hinweise | Kontrastmessung, Zoom-/Textskalierungstest | Manuelle Messung/Prüfung nach Freigabe | MEDIUM | true | false |
| `WB-AC-10` | Human-Centered-Erklärbarkeit: Basis/Unsicherheiten/Grenzen deterministischer Analysen sind konsistent sichtbar; menschliche Letztentscheidung und Korrekturwege sind klar. | Kompetenzmapping `COMP-GAP-A01` LOW/PARTIAL; bestehende Quellen-/Basisangaben und Bestätigungsdialoge | Frische Konsistenzprüfung über alle HR-Module; ggf. Doku-/UI-Klärung | Dokumentations-/UI-Review + ggf. Browser nur nach Freigabe | MEDIUM | true | false |
| `WB-AC-11` | Menschliche Kompetenzen/KI-Grenzen: keine Kompetenzsimulation, keine automatische Personenentscheidung, keine externe AI, keine Persistenz; Doku/UI benennen Grenzen klar. | Kompetenzmapping (30/30; AI-Grenzen); Target-A-In-Memory-/No-AI-/No-Send-Grenzen; `OD-HR-12` | Keine Implementierung; Klarstellung nur als Doku-Vorschlag (`WB-S04`) | Dokumenten-/Textprüfung; kein Produkttest | HIGH | true | false |
| `WB-AC-12` | Keine unautorisierte Scope-/Governance-Änderung: Wave B bleibt `PLANNED_NOT_AUTHORIZED`; 24 Features/7 Domänen/50 Mappings/17 Gaps/15 Empfehlungen/12 Entscheidungen/R05 unverändert; keine Tests/Builds/Pushes. | Diese Discovery; Git-Diff; bestehende Governance-Artefakte | Owner-Review und separate Freigabe | Governance-Validatoren + Diff-/Secret-Scan | HIGH | true | false |

## 2. Statuszusammenfassung

| Kennzahl | Wert |
| --- | ---: |
| Kriterien gesamt | 12 |
| `PASS` | 0 |
| `FAIL` | 0 |
| `NOT_STARTED` / `PENDING_VERIFICATION` | 12 |
| `implementationAuthorized: false` | 12 / 12 |
| **`SCREENREADER_TEST`** | **`NOT_RUN`** |
| **`WAVE_B_IMPLEMENTATION`** | **`NOT_AUTHORIZED`** |
| **`WAVE_B_ACCEPTANCE`** | **`NOT_STARTED`** |

> **Keine Wave-B-Akzeptanz:** Es wird kein Kriterium als bestanden markiert. Bestehende Preview-Evidenz bleibt Evidenz der früheren Wave-A-/UX-Arbeit und ersetzt keine neue Wave-B-Verifikation.
