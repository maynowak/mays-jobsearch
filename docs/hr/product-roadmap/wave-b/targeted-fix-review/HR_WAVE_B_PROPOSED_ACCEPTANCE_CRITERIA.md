# HR Wave B — Proposed Acceptance Criteria (Fix/Review Preparation)

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-TARGETED-FIX-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_REVIEW_AND_FIX_DECISION_PREPARATION` |
| Execution Mode | `DOCS_ONLY_DECISION_PREPARATION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `f76556ed71a9d351f3a5419dba0e4bc4e9693f01` · Tree `ba155464f55f9d32fc37da63a9dacf5b981a178f` |
| Expected Remote | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert, kein Push |
| Getestetes Produkt | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7` (erwartete SHA `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`) |
| Produktziel | `A_LOCAL_HR_ASSISTANT` |
| Wave B | `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED` · `WAVE_B_FORMAL_ACCEPTANCE: NOT_GRANTED` |
| Grenzen | Nur Dokumentation/Entscheidungsvorbereitung. Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Browser-/Produkt-/Screenreader-Tests; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Statusregel

Diese Kriterien sind **Vorschläge** für spätere gezielte Maßnahmen. Alle stehen auf **`PROPOSED_NOT_EXECUTED`**; sie sind nicht die zwölf offiziellen Wave-B-Akzeptanzkriterien. **Offizielle WB-AC bleiben `12 / 0 PASS / 0 FAIL / 12 NOT_STARTED`; keine formale Abnahme.**

## 2. F05 — vorgeschlagene Kriterien

| ID | Vorgeschlagenes Kriterium | Status | Aktuelle Evidenz | Fehlende Evidenz / spätere Verifikation |
| --- | --- | --- | --- | --- |
| `F05-AC-01` | DE-Beschriftung beschreibt das tatsächliche Verhalten. | `PROPOSED_NOT_EXECUTED` | Ist: „Bearbeitbare Vorschau“ vs. read-only Vorschau; Reproduktion 12/12 Zellen. | Nach späterer Freigabe: DE-Text/aria-label auf Konsistenz testen. |
| `F05-AC-02` | EN-Beschriftung beschreibt das tatsächliche Verhalten. | `PROPOSED_NOT_EXECUTED` | Ist: „Editable preview“ vs. read-only Vorschau; Reproduktion 12/12 Zellen. | Nach späterer Freigabe: EN-Text/aria-label testen. |
| `F05-AC-03` | Quellfelder bleiben unverändert editierbar. | `PROPOSED_NOT_EXECUTED` | Bestehende Komponententests/Browserzellen: Quellfelder editierbar. | Nach späterer Freigabe: Regressionstest Quellfelder/Editorgruppen. |
| `F05-AC-04` | Vorschau bleibt schreibgeschützt. | `PROPOSED_NOT_EXECUTED` | `previewControls=0`; bestehende Tests prüfen keine input/textarea. | Nach späterer Freigabe: Test Vorschau ohne Eingabefelder. |
| `F05-AC-05` | Keine Änderung von Persistenz, Requests oder Bestätigungslogik. | `PROPOSED_NOT_EXECUTED` | Bestehende Tests: kein fetch/Storage; Bestätigungsdialog unverändert. | Nach späterer Freigabe: Test/Diff-Nachweis unveränderte Logik. |
| `F05-AC-06` | Bestehende Tests und i18n-Prüfungen bleiben gültig. | `PROPOSED_NOT_EXECUTED` | Bestehende Komponenten-/i18n-Prüfungen vorhanden; keine Änderung ausgeführt. | Nach späterer Freigabe: vollständige relevante Tests/Prüfungen. |

## 3. Fokus — vorgeschlagene Kriterien

| ID | Vorgeschlagenes Kriterium | Status | Aktuelle Evidenz | Fehlende Evidenz / spätere Verifikation |
| --- | --- | --- | --- | --- |
| `FOCUS-AC-01` | Zielabschnitt ist nach Navigation eindeutig erkennbar. | `PROPOSED_NOT_EXECUTED` | Ziel sichtbar + temporär markiert; manuelle Orientierung offen. | Manuelle Tastatur-/Screenreaderprüfung (B1/C1). |
| `FOCUS-AC-02` | Tastaturnutzende können sich am Ziel zuverlässig orientieren. | `PROPOSED_NOT_EXECUTED` | Fokus bleibt am Suchtreffer; Ziel sichtbar. | Manuelle Tastatur-/Screenreaderprüfung; ggf. Planung B2. |
| `FOCUS-AC-03` | Screenreader-Nutzende erhalten ausreichenden Kontext. | `PROPOSED_NOT_EXECUTED` | Orca-Smoke nur Teil; `accessibilityConformance.verified: false`. | Vollständige manuelle Screenreaderprüfung; keine WCAG-Behauptung. |
| `FOCUS-AC-04` | Editierbare Suchziele behalten ihre bisherige Funktion. | `PROPOSED_NOT_EXECUTED` | TA: editierbares Zielfeld erhält Fokus/Selektion. | Regressionstest nach späterer Freigabe. |
| `FOCUS-AC-05` | Dialog- und Escape-Verhalten bleibt unverändert korrekt. | `PROPOSED_NOT_EXECUTED` | TA `WB-A11Y-04`: Dialog/Escape/Fokus zurück; geprüft. | Bei späterer Änderung erneut testen. |
| `FOCUS-AC-06` | DE/EN-Verhalten ist konsistent. | `PROPOSED_NOT_EXECUTED` | DE/EN-TA-Fälle im Wesentlichen bestanden; Objective-Fokus in beiden Sprachen nicht separat abschließend geprüft. | DE/EN manuelle Vergleichsprüfung. |
| `FOCUS-AC-07` | Keine zusätzlichen API- oder Storage-Operationen. | `PROPOSED_NOT_EXECUTED` | TC: 0 neue HR-Requests/Storage; Baseline erhalten. | Nach späterer Änderung erneut TC/Storage prüfen. |

## 4. Manuelle Screenreader-Vervollständigung — vorgeschlagene Kriterien

| ID | Vorgeschlagenes Kriterium | Status | Aktuelle Evidenz | Fehlende Evidenz / spätere Verifikation |
| --- | --- | --- | --- | --- |
| `SR-COMP-AC-01` | Alle 16 TA-Fälle werden in einer separat freigegebenen manuellen Screenreader-Sitzung mit menschlicher Verifikation geprüft; echte Ansagen beobachtet. | `PROPOSED_NOT_EXECUTED` | Orca-Smoke mit echten Speech-Outputs; 16 Fälle nur PARTIAL. | Vollständige manuelle Matrix (C1) nach Owner-Beschluss. |
| `SR-COMP-AC-02` | Ergebnisprotokoll enthält Umgebung/Version/OS, Schritte, Ansagen, Status und Einschränkungen je Fall; keine Simulation, keine PII. | `PROPOSED_NOT_EXECUTED` | Testplan/Templates vorhanden. | Durchführung/Protokoll nach separater Freigabe. |
| `SR-COMP-AC-03` | Fokus-/Orientierungskandidat `WB-EV-FOCUS-01` wird mit `interview:objective`, Fragen-Summary und editierbarem Ziel vergleichend bewertet. | `PROPOSED_NOT_EXECUTED` | Reproduktion Objective-Fokus; Smoke nur Teil. | Manuelle Screenreader-/Tastaturprüfung. |
| `SR-COMP-AC-04` | Keine WCAG-Konformitäts-/Verletzungsbehauptung ohne vollständige fachliche Prüfung; formale Wave-B-Abnahme bleibt NOT_STARTED. | `PROPOSED_NOT_EXECUTED` | Aktuelle Governance: WCAG nicht verifiziert; 12/0/0/12. | Formale Abnahme wäre separater Owner-Prozess. |

## 5. Zuordnung zu offiziellen WB-AC (nur Kontext, keine Statusänderung)

| Vorgeschlagenes Kriterium | Bezug zu offiziellen WB-AC | Offizieller Status |
| --- | --- | --- |
| F05-AC-01..06 | insbesondere `WB-AC-01`; ggf. `WB-AC-10` (Verständlichkeit) | `NOT_STARTED` |
| FOCUS-AC-01..07 | insbesondere `WB-AC-03`, `WB-AC-04`, `WB-AC-05`, `WB-AC-07` | `NOT_STARTED` |
| SR-COMP-AC-01..04 | insbesondere `WB-AC-05`, `WB-AC-06`; Governance `WB-AC-12` | `NOT_STARTED` |

**Keine formale Abnahme:** Technische Evidenz, vorgeschlagene Fix-/Review-Kriterien und formale Owner-Akzeptanz sind getrennt.
