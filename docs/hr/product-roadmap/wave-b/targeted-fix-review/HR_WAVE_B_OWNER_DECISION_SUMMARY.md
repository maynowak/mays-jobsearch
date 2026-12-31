# HR Wave B — Owner Decision Summary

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

## 1. Entscheidungsvorlagen (nicht erteilt)

| Decision-ID | Finding | Optionen | Empfehlung | Status | implementationAuthorized |
| --- | --- | --- | --- | --- | --- |
| `OD-HR-WB-F05-01` | F05 / WAF-02 / B1 | A1 `APPROVE_MINIMAL_LABEL_FIX_FOR_LATER_IMPLEMENTATION` · A2 `REQUEST_ADDITIONAL_DESIGN_REVIEW` · A3 `DEFER` | **A1** | `PENDING_OWNER` | `false` |
| `OD-HR-WB-FOCUS-01` | WB-EV-FOCUS-01 / B2 | B1 `REQUEST_FULL_MANUAL_SCREENREADER_VERIFICATION_FIRST` · B2 `APPROVE_FOCUSED_UX_FIX_PLANNING` · B3 `ACCEPT_CURRENT_BEHAVIOR_WITH_EVIDENCE` · B4 `DEFER` | **B1** | `PENDING_OWNER` | `false` |
| `OD-HR-WB-SCREENREADER-01` | TA 16 PARTIAL / Orca-Smoke / WB-AC-05 | C1 `AUTHORIZE_SEPARATE_MANUAL_SCREENREADER_TEST` · C2 `REQUEST_EXTERNAL_ACCESSIBILITY_REVIEW` · C3 `DEFER_WITH_DOCUMENTED_RISK` | **C1** | `PENDING_OWNER` | `false` |

**Alle drei Vorlagen: `ownerApprovalRequired: true`; keine Option autorisiert Implementierung; keine bestehende Entscheidung wird ersetzt/geändert.**

## 2. Nicht-Fix-Kandidaten

| Kandidat | Status | Empfehlung |
| --- | --- | --- |
| Back-to-Top/Demo-Reset | `OBSERVED_NOT_REPRODUCED` | `NO_FIX_WITHOUT_REPRODUCED_DEFECT`; OD-HR-07/WB-OD-04 unverändert |
| Browserkonsole `WB-EV-CONSOLE-01` | in sauberem Chromium/Firefox `NOT_REPRODUCED`; Original `UNATTRIBUTED` | `NO_APPLICATION_FIX_WITHOUT_ATTRIBUTION` |
| Technische Isolation | `TC 10/10 PASS` | Baseline erhalten; keine Backend-/Persistenzarbeit |

## 3. Geschützte Baseline

| Bereich | Wert |
| --- | --- |
| Wave A | `OWNER_ACCEPTED` / 18/18 PASS |
| Feature-Inventar | 24 unverändert |
| Domain-Mapping | 7 / 50 / 17 / 15 unverändert |
| Kompetenzmapping | 30 / 115 / 69 / 35 unverändert |
| Produktentscheidungen | 3 APPROVED / 9 PENDING_OWNER (inkl. OD-HR-06/07 unverändert) |
| Wave-B-Scope-Planung | `OD-HR-WAVE-B-SCOPE-01` APPROVED; 4 Planungsaktionen; 0 Implementierungsautorisierungen |
| Formale Wave-B-Abnahme | `NOT_STARTED`; 12 / 0 PASS / 0 FAIL / 12 NOT_STARTED |
| Wave-B-Implementierung | `NOT_AUTHORIZED` |
| R05 | `WAITING_FOR_OWNER`; 0/42; `UNASSIGNED` |

## 4. Vorgeschlagene Akzeptanzkriterien

- F05: `F05-AC-01`..`F05-AC-06` — alle `PROPOSED_NOT_EXECUTED`.
- Fokus: `FOCUS-AC-01`..`FOCUS-AC-07` — alle `PROPOSED_NOT_EXECUTED`.
- Screenreader-Vervollständigung: `SR-COMP-AC-01`..`SR-COMP-AC-04` — alle `PROPOSED_NOT_EXECUTED`.
- Details: [`HR_WAVE_B_PROPOSED_ACCEPTANCE_CRITERIA.md`](HR_WAVE_B_PROPOSED_ACCEPTANCE_CRITERIA.md).

## 5. Dokumente

- [HR_WAVE_B_TARGETED_FIX_REVIEW.md](HR_WAVE_B_TARGETED_FIX_REVIEW.md)
- [HR_WAVE_B_TARGETED_FIX_DECISION_MATRIX.md](HR_WAVE_B_TARGETED_FIX_DECISION_MATRIX.md)
- [HR_WAVE_B_F05_FIX_PROPOSAL.md](HR_WAVE_B_F05_FIX_PROPOSAL.md)
- [HR_WAVE_B_FOCUS_FIX_PROPOSAL.md](HR_WAVE_B_FOCUS_FIX_PROPOSAL.md)
- [HR_WAVE_B_SCREENREADER_COMPLETION_PROPOSAL.md](HR_WAVE_B_SCREENREADER_COMPLETION_PROPOSAL.md)
- [HR_WAVE_B_NO_FIX_RATIONALE.md](HR_WAVE_B_NO_FIX_RATIONALE.md)
- [HR_WAVE_B_PROPOSED_ACCEPTANCE_CRITERIA.md](HR_WAVE_B_PROPOSED_ACCEPTANCE_CRITERIA.md)
- [HR_WAVE_B_IMPLEMENTATION_BOUNDARIES.md](HR_WAVE_B_IMPLEMENTATION_BOUNDARIES.md)
- [HR_WAVE_B_OWNER_DECISION_SUMMARY.md](HR_WAVE_B_OWNER_DECISION_SUMMARY.md)

## 6. Nächster Schritt

`OWNER_DECISION_ON_TARGETED_FIX_AND_MANUAL_ACCESSIBILITY` — Owner Review/Entscheidung; keine automatische Implementierung, keine formale Abnahme, kein R05-PASS, kein Push/Merge/Release/Deployment.
