# HR Wave A — Findings & Residual Register

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `WAVE_A_OWNER_ACCEPTANCE` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_REVIEW` |
| Datum | 2026-12-31 |
| Acceptance-Matrix | [`HR_WAVE_A_ACCEPTANCE_MATRIX.json`](HR_WAVE_A_ACCEPTANCE_MATRIX.json) |
| Acceptance Report | [`HR_WAVE_A_ACCEPTANCE_REPORT.md`](HR_WAVE_A_ACCEPTANCE_REPORT.md) |
| Blockierende Findings | **0** |
| Owner-Acceptance | **`PENDING_OWNER`** |

> **Bewertung:** Das Register enthält ausschließlich dokumentierte Beobachtungen, bereits bestehende Residuals und Grenzen; es werden **keine neuen Sicherheits-/Produktbefunde** behauptet und keine UX-/Produktkorrektur implementiert. Keines der Findings ändert die Bewertung der 18 Akzeptanzkriterien: **18 PASS / 0 FAIL / 0 NOT_VERIFIED**.

## Findings

| ID | Kategorie | Schwere | Status | Beschreibung | Evidenz | Auswirkung auf Wave-A-Acceptance | Owner-Relevanz | Maßnahme |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `WAF-01` | Evidence-Boundary / Observation | Info | `DOCUMENTED` | Die Abnahme stützt sich auf bestehende Tests/Preview-Evidenz (Produkt-HEAD `0d526607…`, Preview-HEAD `828f6b41…`) und read-only Quell-/Git-Prüfung; es wurden **keine** neuen Browser-/Produkttests ausgeführt. Der Laufzeit-Produktcode ist seit `0d526607…` unverändert; ein E2E-Testskript wurde in einem früheren Test-/Evidence-Commit geändert. | Acceptance Report §1–2; `git diff` gegen `0d526607…`; Evidence-Closure `JM-HR-UX-SEARCH-NAVIGATION-02` | Keine Abweichung; Evidence-Basis transparent; keine automatische PASS-Vergabe allein aus Prosa | Nein | Keine neue Testausführung in dieser Phase; bei späterer Produktänderung Evidenz neu bewerten. |
| `WAF-02` | Residual / UX-/Safety | Low (bestehend) | `LOW / OPEN` | F05 (editierbare Vorschau) bleibt der in der Safety-Remediation dokumentierte LOW-Restpunkt; in dieser Review nicht neu bewertet oder behoben. | `docs/reports/JM-HR-INTERVIEW-SAFETY-REMEDIATION-01-EXECUTION-LOG.md` (F05 mehrfach als unverändert dokumentiert); `HR_UX_ACCESSIBILITY_REGISTER.md` (`UX-HR-02`) | Kein Failure der WA-AC; `WA-AC-15` verlangt ausdrücklich, dass der Restpunkt dokumentiert bleibt und vor Release/Wave B geprüft wird | **Ja** — `OD-HR-06` | In separat autorisierter Wave B gezielt reproduzieren/bewerten oder als Restpunkt entscheiden; kein Fix ohne Befund/Freigabe. |
| `WAF-03` | Residual / UX | Offen (nicht reproduziert) | `OBSERVED_NOT_REPRODUCED` | Mögliche Überdeckung zwischen „Nach oben“ und „Demo zurücksetzen“ wurde beobachtet, aber nicht reproduziert; Separate Klarstellung: lokaler HR-Demo-Reset setzt nur den Overview-Snapshot, nicht den globalen Demo-Modus. | `HR_UX_ACCESSIBILITY_REGISTER.md` (`UX-HR-01`, `UX-HR-06`); `src/components/HrDemoOverview.tsx`; `docs/reports/MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md` | Kein Failure der WA-AC; `WA-AC-15` verlangt dokumentierte Residualbehandlung; keine Layoutänderung ohne reproduzierten Befund | **Ja** — `OD-HR-07` | Gezielter Reproduktionstest in Wave B über 320–1440 px; bei Reproduktion separaten Fix beantragen, sonst als nicht reproduziert schließen. |
| `WAF-04` | Residual / Accessibility | Offen (nicht ausgeführt) | `NOT_RUN` | Manueller Screenreader-Test wurde nicht ausgeführt; es wird keine WCAG-Konformität behauptet. Bestehende automatisierte UX-/A11y-Evidenz (Fokus/Escape/44 px/responsive/reduced-motion-Code) ist vorhanden. | `HR_UX_ACCESSIBILITY_REGISTER.md` (`UX-HR-03`, `UX-HR-04`); Preview-Evidenz `JM-HR-UX-SEARCH-NAVIGATION-02`; `src/lib/useAccessibleDialog.test.tsx`; `src/styles.css` | Kein Failure; `WA-AC-15` verlangt ausdrücklich, dass der manuelle Test offen dokumentiert und vor Release in Wave B geprüft wird | **Ja** — Wave B/Release-Gate | Gezielte manuelle Screenreader-/Tastaturprüfung in separat autorisierter Wave B planen; keine WCAG-Aussage ableiten. |
| `WAF-05` | Governance / Observation | Info | `VERIFIED` | Feature-Klassifikation ist unverändert: 24 Einträge (14 `IMPLEMENTED_AND_TESTED`, 2 `IMPLEMENTED_PARTIAL`, 1 `LOCAL_DEMO_ONLY`, 1 `UI_PLACEHOLDER`, 3 `DOCUMENTED_ONLY`, 3 `NOT_IMPLEMENTED`, 0 `NOT_VERIFIED`). | `git diff 593cf63d… -- docs/hr/product-roadmap/HR_FEATURE_INVENTORY.json docs/hr/product-roadmap/HR_FEATURE_INVENTORY.md` (leer); `HR_FEATURE_INVENTORY.json`; Acceptance Matrix `WA-AC-16` | Stützt `WA-AC-01`/`WA-AC-16`; keine Statusaufwertung | Nein | Keine Änderung; Klassifikation nur mit neuer technischer Evidenz und separatem Verfahren ändern. |
| `WAF-06` | Product boundary / Placeholder | Info | `UI_PLACEHOLDER` | Der HR-interne Einstellungen-Bereich bleibt ein explizit als nicht implementiert gekennzeichneter Platzhalter; `OD-HR-04` ist nicht entschieden. Keine HR-Settings-Funktion wird versprochen. | `src/components/HrWorkspaceShell.tsx`; `src/components/HrWorkspaceNavigation.test.tsx`; `HR_OWNER_DECISIONS.json` | Stützt `WA-AC-13`; korrekte Grenze | **Ja** — `OD-HR-04` | Platzhalter beibehalten; Owner-Entscheidung über spätere Settings-Funktion abwarten. |
| `WAF-07` | Product boundary / Partial feature | Info | `IMPLEMENTED_PARTIAL` | Data Workspace bleibt read-only Preview von 9 MOCEF-HR-Kategorien; kein Export/Import/Apply, keine Redaktion/Konfliktlösung; MOCEF-v1-Vertrag/Registry bleibt Draft/unpubliziert. | `src/components/HrDataWorkspace.tsx`; `src/lib/mocef/hr/validator.test.ts`; `MAYS-HR-MOCEF-SCHEMA-REGISTRY-V1.json`; `HR_FEATURE_INVENTORY.json` | Stützt `WA-AC-12`; keine Export-/Apply-Behauptung | **Ja** — `OD-HR-08` | Keine Export-/Import-Freigabe in Target A; spätere Scope-/Redaktionsentscheidung durch Owner. |
| `WAF-08` | Release/R05-Isolation | Info | `VERIFIED / ISOLATED` | `main` bleibt `5ad627ea…` / 2.17.5; R05 bleibt `WAITING_FOR_OWNER` (0/42, `UNASSIGNED`, Ziel `368672c9…`); Preview-Version `2.18.0` ist keine Release-Aufnahmefreigabe; keine Merge-/Release-/Deployment-Freigabe. | `HR_RELEASE_DEPENDENCIES.md`; R05-Paket `r05-review-package.json`; `git ls-remote origin` | Stützt `WA-AC-17` | **Ja** — `OD-HR-09/10/11` | R05-Reviewperson/Ziel und Release-/Merge-Freigaben bleiben separaten Owner-Gates vorbehalten. |
| `WAF-09` | Evidence history / Observation | Info | `HISTORICAL_NOT_VERIFIED` (nicht Wave-A-kritisch) | Der historische Bericht `JM-HR-WORKSPACE-ISOLATION-ACCEPTANCE-01-EXECUTION_LOG.md` dokumentiert einen 600-s-Timeout der serialisierten Vollsuite (`NOT_VERIFIED`); fokussierte Tests (114/114) und Browser-Isolation (320–1440, Tastatur, DE/EN, keine zusätzlichen Requests) waren PASS. Für `WA-AC-03` sind genau diese fokussierten/browserbasierten Nachweise einschlägig; eine neue Vollsuite wurde nicht beauftragt/ausgeführt. | `docs/reports/JM-HR-WORKSPACE-ISOLATION-ACCEPTANCE-01-EXECUTION_LOG.md`; Acceptance Matrix `WA-AC-03` | Keine Abweichung der Acceptance-Kriterien; Transparenz über Evidenzgrenze | Nein | Keine neue Vollsuite in dieser Phase; bei späterer Produktänderung separate evidenzbasierte Prüfung. |
| `WAF-10` | Terminology / Boundary | Info | `REVIEWED_NO_DEFECT` | Begriffe „Workflow“, „Approval“, „Intelligence“ in Komponenten-/Dateinamen könnten operativ missverstanden werden; UI-/i18n-Texte und Spezifikation stellen jedoch klar: lokale Analyse/Vorbereitung, keine Ausführung, kein Versand, keine freigabeerteilende Wirkung. | `src/i18n.tsx` (Prozess-/Approval-/Interview-/Kommunikations-Hinweise); `HR_WAVE_A_PRODUCT_SPECIFICATION.md` §2/5; `src/lib/hrApprovalWorkflow.ts`; `src/lib/hrProcessRedundancy.ts` | Stützt `WA-AC-01`/`WA-AC-09`; keine unzulässige Produktbehauptung | Nein | Disclaimer in Doku/UI beibehalten; neue Texte nur mit gleicher Abgrenzung. |
| `WAF-11` | Documentation Reference Correction | Info | `CORRECTED_NO_CLASSIFICATION_CHANGE` | Dokumentationsprüfung fand in `HR_FEATURE_INVENTORY.json` vier nicht auflösbare Evidence-Pfadstrings (drei Berichtsdateinamen mit Bindestrich statt Unterstrich; ein Schema-Pfad ohne `schemas/`). Die Pfade wurden als reine Dokumentationskorrektur auf existierende Dateien korrigiert; **keine** Änderung an Feature-Status, Zählung oder Klassifikation. | `HR_FEATURE_INVENTORY.json` (Evidence-Felder `HR-WM-01`, `HR-NAV-01`, `HR-MOCEF-01`); vorhandene Zieldateien unter `docs/reports/` und `docs/architecture/hr-intelligence/schemas/`; Matrix `WA-AC-16` | Stützt `WA-AC-16`; Klassifikation bleibt 24 = 14/2/1/1/3/3/0; alle Evidence-Pfade jetzt auflösbar | Nein | Keine weitere Maßnahme; Feature-Klassifikation bleibt eingefroren. |

## Zusammenfassung

```text
BLOCKING_FINDINGS: 0
ACCEPTANCE_RESULT: 18 PASS / 0 FAIL / 0 NOT_VERIFIED
OPEN_RESIDUALS:
- F05 LOW / OPEN (OD-HR-06, Wave B)
- BACK_TO_TOP_DEMO_RESET OBSERVED_NOT_REPRODUCED (OD-HR-07, Wave B)
- MANUAL_SCREENREADER NOT_RUN (Wave B)
OPEN_OWNER_DECISIONS: 9 PENDING_OWNER (OD-HR-02/03/04/06/07/08/09/10/11)
OWNER_ACCEPTANCE: PENDING_OWNER
```

**Keine Produkt-/UX-Korrektur, keine Testausführung, kein Push, Merge, Release oder Deployment durch dieses Register.**
