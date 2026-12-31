# HR Wave B Discovery Report — UX, Accessibility & Human-Centered Workflows

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-DISCOVERY` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `c7a44cdcd532e65c47dfade66eeb41479341244e` |
| Voraussetzung | `HR-COMPETENCY-MAPPING-01` → `COMPETENCY_MAPPING_STATUS: COMPLETE_VERIFIED` |
| Wave A | `OWNER_ACCEPTED` (18/18 PASS; Owner-Entscheidung `OD-HR-WAVE-A-ACCEPTANCE-01`) |
| Wave B Discovery Status | `COMPLETE / READY_FOR_OWNER_REVIEW` |
| Wave B | **`PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`** — Scope-Planung `APPROVED` (`OD-HR-WAVE-B-SCOPE-01`), Implementierung `NOT_AUTHORIZED`, Acceptance `NOT_STARTED` |
| Wave B Acceptance | **`NOT_STARTED`** |
| Screenreader-Test | **`NOT_RUN`** |
| Produkt-/Browser-Tests/Build | **nicht ausgeführt** (verboten/nicht erforderlich) |

> **Grenzen:** Wave-B-Discovery ist reine Dokumentation/Planung. Es wurden keine Produktcode-, Backend-, Persistenz-, RIS-, AWS-, Terraform-, Test-, Browser- oder Build-Aktionen und kein Push/Merge/Release/Tag/Deployment durchgeführt. Wave B bleibt `PLANNED_NOT_AUTHORIZED`.

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-WAVE-B-SCOPE-01` (`WAVE_B_SCOPE_PLANNING`, `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`) bestätigt vier Planungs-/Evidenzaktionen (`WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07`; `implementationAuthorized: false`). Aktueller Status: `WAVE_B_DISCOVERY: COMPLETE`, `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `AC_TOTAL: 12 / AC_PASS: 0 / AC_FAIL: 0 / AC_NOT_STARTED: 12`, `SCREENREADER_TEST: NOT_RUN`; zwölf Produktentscheidungen unverändert `3 APPROVED / 9 PENDING_OWNER`. Historische Discovery-/Proposal-Snapshots unten bleiben erhalten; aktuelle Entscheidung siehe [`owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md`](owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md).

## 1. Entry Gate

| Bedingung | Status | Evidenz |
| --- | --- | --- |
| `COMPETENCY_MAPPING` | `COMPLETE_VERIFIED` | [`HR_COMPETENCY_MAPPING_REPORT.md`](../competency-mapping/HR_COMPETENCY_MAPPING_REPORT.md) |
| `WAVE_A` | `OWNER_ACCEPTED` | `OD-HR-WAVE-A-ACCEPTANCE-01`, `ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31 |
| Dokumentationsintegrität | PASS | bestehende Validatoren/Report-Index; keine Produktänderung |
| Produktcode geändert | `false` | keine `src/`-/`api/`-/Produktänderung |
| Owner-Autorisierung | Discovery-only | Owner-Direktive `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-DISCOVERY` |

## 2. Geprüfte Quellen und Evidenz

- [`HR_WAVE_A_PRODUCT_SPECIFICATION.md`](../HR_WAVE_A_PRODUCT_SPECIFICATION.md) — genehmigte Produktgrenzen, `WA-AC-01..18`.
- [`HR_UX_ACCESSIBILITY_REGISTER.md`](../HR_UX_ACCESSIBILITY_REGISTER.md) — bestehendes UX-/A11y-Register (`UX-HR-01..15`).
- [`HR_WAVE_A_FINDINGS_REGISTER.md`](../HR_WAVE_A_FINDINGS_REGISTER.md) — F05, Back-to-Top/Demo-Reset, manueller Screenreader.
- [`HR_COMPETENCY_MAPPING_REPORT.md`](../competency-mapping/HR_COMPETENCY_MAPPING_REPORT.md) und [`HR_AI_COMPETENCY_BOUNDARIES.md`](../competency-mapping/HR_AI_COMPETENCY_BOUNDARIES.md).
- Bestehende Preview-/Test-Evidenz: Layout L01–L18 18/18 je Preview, Suche UX01–UX16 16/16 je Preview (+UX03b/UX05b), responsive DE/EN 12/12 je Preview, Safety 124/124, HR 404/404, MOCEF 7/7; diese Läufe wurden **nicht wiederholt**.
- Owner-Berichte im Arbeitskontext: `Mays-Jobsearch-HR-Produktbewertung-2026-12-31-1.pdf` (Live-Stichprobe Preview `a88c2f7`, S. 7: beobachtete mögliche Überdeckung; S. 8: P2-Qualitätsprüfung Barrierefreiheit/Kontrast/Tastatur/Screenreader) und `Mays-Jobsearch-HR-Suche-Livebericht-a88c2f7-2026-12-31.pdf` (Umlaute, Nulltreffer, Safety-Filter, Suchnavigation; mobile 320/390 nicht unabhängig live geprüft). Beide Berichte sind Beobachtungsquellen, keine neuen Testläufe.

## 3. Discovery-Ergebnisse

### WB-01 — Editierbare Vorschau (F05)

- **Status:** `F05 LOW / OPEN` (unverändert).
- **Befund:** Die Quelle beschreibt den Restpunkt als frühere Bezeichnung „Bearbeitbare Vorschau“ in einer schreibgeschützten Ansicht, die im Retest nicht abschließend bewertet wurde. Die Quellprüfung bestätigt die Labels `hrAlpha.job.preview` = „Bearbeitbare Vorschau“ / „Editable preview“ in `src/i18n.tsx`, während die Vorschau in `HrJobDescriptionWorkspace` als schreibgeschützte `<section>`/`<dl>`-Darstellung ohne Eingabefelder gerendert wird. Die Bearbeitung erfolgt außerhalb der Vorschau in den Editorfeldern; Änderungen an Vorschlägen erfordern einen expliziten Bestätigungsdialog.
- **Bewertung:** Kein neuer Sicherheitsbefund; mögliche Begriffs-/Erwartungsabweichung zwischen Label und tatsächlicher Read-only-Vorschau. Reproduktion/Bewertung und Disposition bleiben `OD-HR-06`/Wave B; **keine Änderung implementiert**.

### WB-02 — Back-to-Top / Demo-Reset

- **Status:** `OBSERVED_NOT_REPRODUCED` (unverändert).
- **Befund:** Der Produktbewertungsbericht (S. 7) beobachtet in einem aufgenommenen Scrollzustand, dass „Nach oben“ teilweise über dem Rand der Schaltfläche „Demo zurücksetzen“ liegt; die Bedienbarkeit wurde nicht systematisch gemessen. Die bestehende UI-/Quellprüfung zeigt: Der lokale Demo-Reset setzt nur den synthetischen HR-Overview-Snapshot zurück, nicht den globalen Demo-Modus.
- **Bewertung:** Nicht als reproduzierter Defekt klassifizieren. Gezielter Reproduktionstest in Wave B über 320/390/430/768/1024/1440 px, Scrollpositionen, Safe-Area/Zoom und Fokus; **keine Layoutänderung ohne Befund**; `OD-HR-07` bleibt offen.

### WB-03 — Accessibility

- **Status:** `MANUAL_SCREENREADER: NOT_RUN`; keine WCAG-Konformitätsbehauptung.
- **Vorhandene Evidenz:** Bestehende Preview-/Layout-Tests (L01–L18, UX01–UX16, responsive 12/12 je Preview) sowie Quell-/Testbelege für semantische Strukturen, native Controls, Dialog-Fokus/Escape (`useAccessibleDialog`), 44-px-Ziele, Fokus-visible und `prefers-reduced-motion`-Regeln. Kontrast, Zoom und Screenreader-Verhalten wurden laut Live-Bericht nicht gemessen.
- **Bewertung:** Automatisierte Basis vorhanden; manuelle Prüfungen fehlen weiterhin. Plan in [`HR_WAVE_B_UX_ACCESSIBILITY_REGISTER.md`](HR_WAVE_B_UX_ACCESSIBILITY_REGISTER.md); keine Implementierung.

### WB-04 — HR Search & Navigation

- **Status:** Bestehende Preview-Akzeptanz: Layout 18/18, Suche 16/16, responsive 12/12 je Preview; Live-Bericht bestätigt Umlaut-/Digraph-Varianten, Original-Highlighting, Safety-Filter, Ziel-Fokus und Stale-Hinweis in geprüften Beispielen.
- **Offen:** Unabhängige mobile Live-Prüfung bei 320/390 px war mit der verfügbaren Browsersteuerung nicht möglich; keine vollständige Wiederholung der erfolgreichen Matrix ohne Anlass. Bestehende Tests werden referenziert, nicht unnötig wiederholt.
- **Bewertung:** Keine neue Änderung vorgeschlagen; Wave-B-Umfang prüft nur konkrete, neue Hinweise (z. B. mobile Sichtprüfung) nach separater Freigabe.

### WB-05 — Human-Centered HR Workflows

- **Ergebnis aus dem Kompetenzmapping:** 23 Kompetenzen sind primär menschliche Fähigkeiten (keine Softwareeigenschaft); 30 Kompetenzen wurden klassifiziert, 69 Feature-Mapping-Zeilen und 30 Summaries erstellt; 16/30 Kompetenzen haben mindestens indirekte Produktunterstützung (2 direkt, 14 indirekt), 5/30 gar keine, 9/30 nur konzeptionelle Überschneidung. Keine Kompetenz wird als automatisierte Eigenschaft behauptet.
- **Vorhandene Ansätze:** editierbare Entwürfe, explizite Bestätigungsdialoge, Erhalt von Originaltexten, sichtbare Quell-/Basisangaben, lokale Hinweise, keine automatischen Entscheidungen, keine externe AI.
- **Offener Prüfbedarf:** Konsistente Sichtbarkeit von Unsicherheiten/Grenzen deterministischer Analysen (`COMP-GAP-A01`, LOW/PARTIAL) sowie klare Kommunikation, welche Kompetenzen menschlich bleiben; Details in [`HR_WAVE_B_COMPETENCY_IMPLICATIONS.md`](HR_WAVE_B_COMPETENCY_IMPLICATIONS.md). Kein bestätigter Defekt.

## 4. Ergebnis/Grenzen

- **Keine Implementierung, keine Testausführung, keine externe AI.**
- **Residuals unverändert:** F05 `LOW/OPEN`, Back-to-Top/Demo-Reset `OBSERVED_NOT_REPRODUCED`, manueller Screenreader `NOT_RUN`; keine WCAG-Behauptung.
- **Geschützte Governance-Werte unverändert:** Feature-Inventar 24 (14/2/1/1/3/3/0), Domain-Mapping 7/24/50/17/15, Produktentscheidungen 3 APPROVED / 9 PENDING_OWNER, `OD-HR-WAVE-A-ACCEPTANCE-01` APPROVED, R05 WAITING_FOR_OWNER (0/42), Main/Integration unverändert, Waves B–F `PLANNED_NOT_AUTHORIZED`.
- **Nächster Schritt:** `OWNER_REVIEW_OF_COMPETENCY_MAPPING_AND_WAVE_B_DISCOVERY`; Wave B bleibt bis zu einer separaten ausdrücklichen Owner-Freigabe `PLANNED_NOT_AUTHORIZED`.

## 5. Wave-B-Deliverables

- [`HR_WAVE_B_UX_ACCESSIBILITY_REGISTER.md`](HR_WAVE_B_UX_ACCESSIBILITY_REGISTER.md)
- [`HR_WAVE_B_COMPETENCY_IMPLICATIONS.md`](HR_WAVE_B_COMPETENCY_IMPLICATIONS.md)
- [`HR_WAVE_B_PROPOSED_SCOPE.md`](HR_WAVE_B_PROPOSED_SCOPE.md)
- [`HR_WAVE_B_ACCEPTANCE_PROPOSAL.md`](HR_WAVE_B_ACCEPTANCE_PROPOSAL.md)
- [`HR_WAVE_B_DEPENDENCIES.md`](HR_WAVE_B_DEPENDENCIES.md)
- [`HR_WAVE_B_OWNER_DECISION_PROPOSAL.md`](HR_WAVE_B_OWNER_DECISION_PROPOSAL.md)
- [`../competency-mapping/HR_COMPETENCY_MAPPING_REPORT.md`](../competency-mapping/HR_COMPETENCY_MAPPING_REPORT.md)
