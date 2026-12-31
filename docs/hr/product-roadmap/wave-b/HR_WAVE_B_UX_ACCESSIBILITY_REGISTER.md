# HR Wave B — UX & Accessibility Register

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-DISCOVERY` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `c7a44cdcd532e65c47dfade66eeb41479341244e` |
| Quellen | bestehende Tests/Preview-Evidenz, `HR_UX_ACCESSIBILITY_REGISTER.md`, Source-Code, Owner-Produktbewertung 2026-12-31 |
| Screenreader-Test | `NOT_RUN` |
| WCAG-Behauptung | keine |
| Wave B | `PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`; `WAVE_B_DISCOVERY: COMPLETE`; `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`; Implementierung `NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED` |

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-WAVE-B-SCOPE-01` (`WAVE_B_SCOPE_PLANNING`, `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`) bestätigt vier Planungs-/Evidenzaktionen (`WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07`; `implementationAuthorized: false`). Aktueller Status: `WAVE_B_DISCOVERY: COMPLETE`, `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`, `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`, `WAVE_B_ACCEPTANCE: NOT_STARTED`, `AC_TOTAL: 12 / AC_PASS: 0 / AC_FAIL: 0 / AC_NOT_STARTED: 12`, `SCREENREADER_TEST: NOT_RUN`; zwölf Produktentscheidungen unverändert `3 APPROVED / 9 PENDING_OWNER`. Historische Discovery-/Proposal-Snapshots unten bleiben erhalten; aktuelle Entscheidung siehe [`owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md`](owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md).

> **Unabhängige Browser-Evidenz (2026-12-31, nachgelagert):** Der Browserbericht bestätigt eine begrenzte Desktop-Stichprobe (Tastatur/Fokus `PARTIAL`, `SCREENREADER_TEST: NOT_RUN`, `INDEPENDENT_RESPONSIVE: NOT_RUN`, `NETWORK_STORAGE_INSTRUMENTATION: NOT_RUN`). F05 bleibt `LOW/OPEN`; B2 wird als neuer Accessibility-Kandidat `WB-EV-FOCUS-01` (`PROPOSED_PENDING_REVIEW`) geführt; Back-to-Top/Demo-Reset bleibt `OBSERVED_NOT_REPRODUCED`; B4 ist eine unattributierte Konsolenbeobachtung (`WB-EV-CONSOLE-01`). Keine Statusänderung oder WCAG-Behauptung. Details: [`browser-evidence/HR_WAVE_B_FINDING_RECONCILIATION.md`](browser-evidence/HR_WAVE_B_FINDING_RECONCILIATION.md) · [`browser-evidence/HR_WAVE_B_ACCESSIBILITY_TEST_PLAN.md`](browser-evidence/HR_WAVE_B_ACCESSIBILITY_TEST_PLAN.md) · [`browser-evidence/HR_WAVE_B_RESPONSIVE_TEST_PLAN.md`](browser-evidence/HR_WAVE_B_RESPONSIVE_TEST_PLAN.md).

## 1. Bestehende Evidenz (referenziert, nicht neu ausgeführt)

| Bereich | Evidenz | Status |
| --- | --- | --- |
| Layout L01–L18 | Preview-Evidenz `JM-HR-UX-SEARCH-NAVIGATION-02` | 18/18 je Preview PASS |
| Suche UX01–UX16 | Preview-Evidenz `JM-HR-UX-SEARCH-NAVIGATION-02` | 16/16 je Preview PASS (+UX03b/UX05b) |
| Responsive DE/EN | `results/responsive-matrix.json` | 12/12 je Preview PASS (320/390/430/768/1024/1440 × DE/EN) |
| Tastatur/Fokus/Dialoge | `useAccessibleDialog` + HR-Komponententests + Preview-Layout-Evidenz | bestehende Evidenz; manuelle Ergänzung offen |
| 44 px / reduced motion | HR-CSS und `HrWorkspaceShell`-Logik | Quell-/Preview-Evidenz |
| Safety/HR/MOCEF-Regression | Evidence-Closure | 124/124, 404/404, 7/7 PASS (bestehend) |
| Browser-/Storage-Grenze | Preview-JSONs / Evidence-Closure | 0 Browserfehler, 0 zusätzliche API-/externe Requests, 0 suchbedingte Storage-Writes (`mj-lang` bestehend) |
| Manueller Screenreader | Live-Bericht/UX-Register | **`NOT_RUN`** |
| Kontrast/Zoom | Live-Bericht S. 5 | **nicht gemessen**; keine Aussage |
| Unabhängige mobile Live-Prüfung 320/390 | Live-Bericht S. 6 | **nicht ausgeführt**; Projektnachweise 12/12 DE/EN PASS |

## 2. Themenregister

| ID | Thema | Status | Evidenz / Beobachtung | Vorgeschlagene Wave-B-Aktion (nur Planung) | Owner-Relevanz |
| --- | --- | --- | --- | --- | --- |
| `WB-01` | Editierbare Vorschau (F05) | `LOW / OPEN` | Safety-Report: F05 dokumentiert LOW, Bezeichnung „Bearbeitbare Vorschau“ in schreibgeschützter Ansicht im Retest nicht abschließend bewertet; `src/i18n.tsx` hat `hrAlpha.job.preview` = „Bearbeitbare Vorschau“/„Editable preview“; `HrJobDescriptionWorkspace` rendert Vorschau als `<section>`/`<dl>` ohne Eingabefelder; Änderungen nur in Editor/Bestätigungsdialog | Reproduzieren und Begriff-/Erwartungsabgleich prüfen; Disposition über `OD-HR-06`; keine Änderung ohne separate Freigabe | **Ja** (`OD-HR-06`) |
| `WB-02` | Back-to-Top / Demo-Reset | `OBSERVED_NOT_REPRODUCED` | Owner-Produktbewertung S. 7: in aufgenommenem Scrollzustand liegt „Nach oben“ teilweise über dem Rand von „Demo zurücksetzen“; nicht systematisch gemessen. Quellprüfung: lokaler Reset betrifft nur Overview-Snapshot | Gezielter Reproduktionstest bei 320/390/430/768/1024/1440 px, DE/EN, Scrollpositionen, Safe-Area/Zoom, Fokus; keine Layoutänderung ohne Befund | **Ja** (`OD-HR-07`) |
| `WB-03` | Manuelle Accessibility | `MANUAL_SCREENREADER: NOT_RUN` | Bestehende automatisierte/Preview-Evidenz und Quellbelege; Kontrast/Zoom/Screenreader nicht gemessen | Plan für Tastatur, Fokus, Screenreader, Semantik, Dialoge, Suchergebnisse, responsive Navigation, Zoom/Kontrast; keine WCAG-Behauptung | **Ja** (separate Wave-B-Freigabe) |
| `WB-04` | HR-Suche & Navigation | Bestehende Akzeptanz PASS; mobile Live-Prüfung offen | L01–L18 18/18, UX01–UX16 16/16, responsive 12/12 je Preview; Live-Bericht bestätigt Umlaute, Nulltreffer, Safety-Filter, Fokus, Stale-Hinweis; 320/390 nicht unabhängig live geprüft | Keine Wiederholung grüner Tests ohne Anlass; bei Bedarf gezielte unabhängige mobile Live-Prüfung (DE/EN) | Nein / bei Bedarf Wave B |
| `WB-05` | Human-Centered Workflows | `COMP-GAP-A01: LOW / PARTIAL` (zu verifizieren) | Kompetenzmapping: menschliche Kompetenzen bleiben menschlich; bestehende Ansätze: Editierbarkeit, explizite Bestätigung, Originalerhalt, Quellen, lokale Grenzen. Konsistente Sichtbarkeit von Unsicherheiten/Grenzen über alle Module nicht frisch verifiziert | Dokumentations-/UI-Klarheit zu Unsicherheiten, Grenzen und menschlicher Letztentscheidung prüfen; keine Automatisierung, keine externe AI, keine Änderung ohne Freigabe | **Ja** (Wave B Scope) |
| `WB-06` | Vergrößerung & Kontrast | `NOT_VERIFIED` | Nicht gemessen; keine Pixel-/WCAG-Prüfung in dieser Discovery | Gezielte manuelle Zoom-/Kontrastprüfung in Wave B nach separater Autorisierung; keine Konformitätsbehauptung | **Ja** (Wave B A11y) |
| `WB-07` | DE/EN & lange deutsche Labels | Bestehende Evidenz PASS | Lokalisierungstests, responsive 12/12 je Preview; NAV-02-Layoutfixes | Beibehalten; neue Texte nur mit DE/EN-Paritätstest | Nein |
| `WB-08` | Leere Zustände, Analyse-Frische, Fehlermeldungen | Bestehende Komponententests PASS | Requirements stale/current, DE/EN, lokale Hinweise, Bestätigungsdialoge | Bestehende Muster beibehalten; bei neuen Texten/Fällen Evidenz ergänzen | Nein |
| `WB-09` | Sensible Inhalte & Datenschutzgrenzen | Bestehende Grenzen dokumentiert; keine neue Messung | Lokale In-Memory-/No-AI-/No-Send-Grenzen; Kommunikations-Platzhalter nicht indexiert; lokale Hinweise; sensible Freitexte möglich | Grenzen klar kommunizieren; keine externe AI/Persistenz/Rechtskonformitätsbehauptung | Nein (bestehende Grenze) |

## 3. Vorgeschlagener manueller Accessibility-Prüfplan (nicht ausgeführt)

1. **Tastaturnavigation:** alle HR-Bereiche, Schnellnavigation, Suche, Filter, Modulwechsel, Formulare, Dialoge und Ergebnisgruppen nur per Tastatur; sichtbarer Fokus.
2. **Fokusführung:** Fokus nach Bereichswechsel, Suche → Fundstelle, Dialog öffnen/schließen/Escape, Rückkehr zu Auslöser; kein Fokus in `hidden`/`inert`-Bereichen.
3. **Screenreader:** Landmarks/Überschriften, Labels, `fieldset`/`legend`, Fehler-/Statusmeldungen, Safety/BLOCK/REVIEW-Kennzeichnung, Suchergebniszähler, Dialoge.
4. **Semantische Struktur:** Überschriftenhierarchie, native Controls, `aria-*` korrekt, keine rein farbliche Bedeutung.
5. **Suchergebnisse:** Gruppierung, Zähler, Filter, Aufklapplimit, Hervorhebung, Navigation/Fokus, Stale-Fall.
6. **Responsive Navigation:** 320/390/430/768/1024/1440 px DE/EN, mobile Auswahl, keine Überdeckung/Overflow, 44-px-Ziele.
7. **Vergrößerung/Kontrast:** Zoom/Textskalierung, Kontrastwerte messen (nicht schätzen), sichere Fokus-/Zustandsindikatoren.
8. **Dokumentation:** Ergebnis, Umgebung, Nicht-PASS-Punkte und Grenzen festhalten; **keine WCAG-Konformitätsbehauptung** ohne vollständige Prüfung.

**Status:** `SCREENREADER_TEST: NOT_RUN`; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED`.
