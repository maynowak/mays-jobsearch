# HR Wave B — Dependencies

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-DISCOVERY` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `c7a44cdcd532e65c47dfade66eeb41479341244e` |
| Wave B | `PLANNED_NOT_AUTHORIZED` |
| Wave B Acceptance | `NOT_STARTED` |

## 1. Entry-Gate-Abhängigkeiten (erfüllt)

| Abhängigkeit | Erwartung | Status / Evidenz |
| --- | --- | --- |
| `HR-COMPETENCY-MAPPING-01` | `COMPLETE_VERIFIED`; 30/30 Kompetenzen belegt/klassifiziert | Erfüllt — [`HR_COMPETENCY_MAPPING_REPORT.md`](../competency-mapping/HR_COMPETENCY_MAPPING_REPORT.md) |
| `WAVE_A` | `OWNER_ACCEPTED`, 18/18 PASS | Erfüllt — `OD-HR-WAVE-A-ACCEPTANCE-01`, 2026-12-31 |
| Dokumentationsintegrität | PASS | Erfüllt vor Checkpoint (Validatoren/Report-Index) |
| Produktcode unverändert | `false` bei `changed` | Erfüllt — nur Docs-Pfade |
| Owner-Autorisierung | Discovery-only | Erfüllt durch Owner-Direktive `M-HR-PRODUCT-ROADMAP-01` |
| Externe AI/Kosten | verboten | Erfüllt — keine Aufrufe, keine zusätzlichen Kosten |

## 2. Offene Abhängigkeiten für spätere Wave-B-Arbeit (nicht erfüllt / nicht autorisiert)

| Abhängigkeit | Aktueller Stand | Auswirkung |
| --- | --- | --- |
| `OD-HR-06` (F05) | `PENDING_OWNER` | Disposition F05 offen; keine Änderung/Akzeptanz ohne Entscheidung |
| `OD-HR-07` (Back-to-Top/Demo-Reset) | `PENDING_OWNER` | Gezielte Reproduktion/Disposition offen |
| Manuelle Screenreader-/A11y-Prüfung | `NOT_RUN` | Wave-B-Akzeptanz nicht möglich; keine WCAG-Behauptung |
| Kontrast-/Zoom-/mobile Live-Prüfung 320/390 | nicht gemessen / nicht unabhängig ausgeführt | Wave-B-Verifikationsplan offen; keine Aussage |
| `COMP-GAP-A01` | LOW / PARTIAL | Konsistenz von Basis/Unsicherheiten über alle HR-Module nicht frisch verifiziert |
| Wave-B-Implementierungsfreigabe | `NOT_AUTHORIZED` | Keine Text-/UI-/Verhaltensänderung; keine Tests/Builds |
| Wave-B-Akzeptanz | `NOT_STARTED` | Alle 12 vorgeschlagenen Kriterien offen |

## 3. Bestehende, unveränderte Governance-Abhängigkeiten

| Bereich | Geschützter Stand | Hinweis |
| --- | --- | --- |
| Produktziel | `A_LOCAL_HR_ASSISTANT` (`OD-HR-01` APPROVED) | Kein Zielwechsel |
| Datenmodell | `IN_MEMORY_ONLY` (`OD-HR-05` APPROVED) | Keine Persistenz/Backend-Ableitung |
| AI | `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` (`OD-HR-12` APPROVED; `external_ai_calls: false`, `additional_ai_billing: false`) | Keine externe AI, kein Prompting |
| Produktentscheidungen | 3 APPROVED / 9 PENDING_OWNER | Unverändert; Wave B erzeugt keine neue Freigabe |
| Feature-Inventar | 24 (14/2/1/1/3/3/0) | Unverändert |
| Domain-Mapping | 7 Domänen / 24 Features / 50 Zeilen / 17 Gaps / 15 Empfehlungen | Unverändert, separat |
| Wave B–F | `PLANNED_NOT_AUTHORIZED` | Wave B bleibt gesperrt |
| R05 | `WAITING_FOR_OWNER`, Reviewer `UNASSIGNED`, 0/42, Target `368672c941757c622619c4a97632d0237239af7d` | Unabhängig, unverändert |
| Residuals | F05 LOW/OPEN; Back-to-Top/Demo-Reset `OBSERVED_NOT_REPRODUCED`; manueller Screenreader `NOT_RUN` | Unverändert |
| Main / Integration | Main `5ad627eaaf4287553759372afe8165bd567e2f36`; Integration `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` | Unverändert |

## 4. Empfohlene Abhängigkeitsreihenfolge (nur nach Owner-Freigabe)

1. Owner-Review Kompetenzmapping + Wave-B-Discovery.
2. Separate Freigabe für Wave-B-Verifikation/Doku-Klärungen (`WB-S01..S05`).
3. Verifikation nur im freigegebenen Umfang; Evidenz mit Umgebung/Status/Grenzen.
4. Bei bestätigten Befunden separate Implementierungsfreigabe; danach erneute Prüfung und Wave-B-Akzeptanz.
5. Out-of-Scope-/Future-Kandidaten (`WB-S06`, `WB-S07`, `WB-S08`) bleiben bei Waves C–F bzw. separaten Entscheidungen.

**Keine dieser späteren Arbeiten ist durch diese Discovery autorisiert.**
