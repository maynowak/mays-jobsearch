# HR- und Produktentscheidungsmatrix (Owner)

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` (letzte Review: `M-HR-MOCEF-W3-OWNER-REVIEW-01`; W3-Readiness: `M-HR-MOCEF-W3-READINESS-01`) |
| Phase | `GOVERNANCE_RECONCILIATION` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_RECONCILIATION` |
| Datum | 2026-12-31 |
| Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Maschinenlesbar | [`HR_OWNER_DECISIONS.json`](HR_OWNER_DECISIONS.json) |
| Entscheidungsstatus (12 Produktentscheidungen) | **4 `APPROVED`** (`OD-HR-01`, `OD-HR-05`, `OD-HR-08`, `OD-HR-12`); **8 `PENDING_OWNER`** (`OD-HR-02`, `OD-HR-03`, `OD-HR-04`, `OD-HR-06`, `OD-HR-07`, `OD-HR-09`, `OD-HR-10`, `OD-HR-11`) |
| Separate Wave-A-Abnahme | **`OD-HR-WAVE-A-ACCEPTANCE-01` — `ACCEPT_WAVE_A` / `APPROVED` (2026-12-31)**; nicht Teil der 12 Produktentscheidungen; `WAVE_A: OWNER_ACCEPTED` |
| Separate Wave-B-Scope-Planung | **`OD-HR-WAVE-B-SCOPE-01` — `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS` / `APPROVED` (2026-12-31)**; nicht Teil der 12 Produktentscheidungen; Scope `WB-S01`, `WB-S02`, `WB-S03`, `WB-S05`; `implementationAuthorized: false`; `WAVE_B_DISCOVERY: COMPLETE`; `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED`; `SCREENREADER_TEST: NOT_RUN` |
| Separate MOCEF-Scope-/Strategieentscheidung | **`OD-HR-MOCEF-SCOPE-APPROVAL-01`** (2026-12-31): `OD-HR-08` **`APPROVED_SCOPE_REFINEMENT`**; `OD-HR-MOCEF-FC-01` **Option A `APPROVED`** als Entwicklungsstrategie W1–W5; `OD-HR-MOCEF-W1-01` **`PENDING_OWNER`**; Vertrag `DRAFT_UNPUBLISHED`; W1–W5 `NOT_AUTHORIZED`; W6 `FUTURE_DISCOVERY_ONLY`; nicht Teil der 12 Produktentscheidungen |
| Separate W1 Owner Acceptance | **`OD-HR-MOCEF-W1-ACCEPTANCE`** (2026-12-31): **`ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`** / `APPROVED_WITH_RESIDUALS`; Feature-Commit `40e77d77…`; **11/12 `SUPPORTED`**, `W1-AC-09` **`PARTIAL`**, 0 `UNSUPPORTED`, 0 `BLOCKING`, 0 `HIGH`; W2–W5 weiter `NOT_AUTHORIZED` |
| Separate W2 Owner Approval | **`OD-HR-MOCEF-W2-OWNER-APPROVAL-01`** (2026-12-31): `OD-HR-MOCEF-W2-PRIVACY-01` **`APPROVED_P1`** (Checkbox + Bestätigungsdialog, finale DE/EN-Labels festgelegt); `OD-HR-MOCEF-W2-01` **`APPROVED_PHASED_STRATEGY`**; Reference Integrity **`OPTION_A — WARN_AND_DISCLOSE`**; `W2_IMPLEMENTATION: REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`; W2-AC 20 `PROPOSED_NOT_EXECUTED`; MC-01–18 `NOT_RUN` |
| Separate W2 Owner Acceptance | **`OD-HR-MOCEF-W2-ACCEPTANCE`** (2026-12-31): **`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS`** / `APPROVED_WITH_RESIDUALS`; Feature-Commit `ad16e8c9…`; **18/20 `SUPPORTED`**, `W2-AC-18`/`W2-AC-19` **`PARTIAL`**, 0 `UNSUPPORTED`; 4 `LOW` + 1 `INFORMATIONAL` Findings offen; `W2_PRODUCT_SCOPE: LOCAL_HR_MOCEF_EXPORT_ACCEPTED_WITH_RESIDUALS`, `PRODUCTION_ACCEPTANCE: NOT_GRANTED`; W2-Targeted-Correction geplant, nicht autorisiert; W3–W5 `NOT_AUTHORIZED` (historischer Snapshot) |
| Separate W2 Targeted Correction Acceptance | **`OD-HR-MOCEF-W2-TARGETED-CORRECTION-ACCEPTANCE`** (2026-12-31): **`ACCEPT_TARGETED_CORRECTION_WITH_RESIDUALS`** / `APPROVED_WITH_RESIDUALS`; Feature `1ff250da…` / Tree `7bdb042d…`; fünf Findings **`VERIFIED_CLOSED — OWNER_ACCEPTED`**; technische Neubewertung **19/20 `SUPPORTED`**, `W2-AC-18` **`PARTIAL`**, 0 `UNSUPPORTED`; historische W2-Abnahme `18/2` unverändert; `MOCEF-GAP-05` offen; W3–W5 `NOT_AUTHORIZED` |
| Separate W3 Readiness (Dokumentation) | **`M-HR-MOCEF-W3-READINESS-01`** (2026-12-31): `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED` / `DOCS_ONLY_COMPLETE`; 13 W3-Readiness-Deliverables; 24 W3-AC `PROPOSED_NOT_EXECUTED`; 5 separate W3-Owner-Entscheidungsvorlagen `OD-HR-MOCEF-W3-01`..`-05` **`PENDING_OWNER`**; `MOCEF-GAP-05: OPEN`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W4/W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`; 12 Produktentscheidungen unverändert 4/8 |

> **Verbindlichkeit:** Dieses Dokument dokumentiert Fragen, Optionen, Empfehlungen und die **vier** ausdrücklich erteilten Owner-Freigaben (`OD-HR-01`, `OD-HR-05`, `OD-HR-08`, `OD-HR-12`). Acht Produktentscheidungen bleiben `PENDING_OWNER`; keine Zustimmung wird impliziert. Zusätzlich sind die separate Wave-B-Scope-Planungsentscheidung `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31), die separate MOCEF-Scope-/Strategieentscheidung `OD-HR-MOCEF-SCOPE-APPROVAL-01` (`OD-HR-08` Scope-Präzisierung, `OD-HR-MOCEF-FC-01` Option A), die separate W1-Abnahme **`OD-HR-MOCEF-W1-ACCEPTANCE`** (`ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`), die separate W2-Genehmigung **`OD-HR-MOCEF-W2-OWNER-APPROVAL-01`** (P1 Privacy, W2-Strategie, Option A Warn/Disclose), die separate W2-Abnahme **`OD-HR-MOCEF-W2-ACCEPTANCE`** (`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS`, `APPROVED_WITH_RESIDUALS`), die separate W2-Targeted-Correction-Abnahme **`OD-HR-MOCEF-W2-TARGETED-CORRECTION-ACCEPTANCE`** (`ACCEPT_TARGETED_CORRECTION_WITH_RESIDUALS`, `APPROVED_WITH_RESIDUALS`) und die separate W3-Readiness-Dokumentation **`M-HR-MOCEF-W3-READINESS-01`** (`DOCS_ONLY_COMPLETE`; fünf W3-Entscheidungsvorlagen `OD-HR-MOCEF-W3-01`..`-05` `PENDING_OWNER`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`) außerhalb der 12 Produktentscheidungen dokumentiert. Historische `3/9`-Snapshots in früheren Dokumenten bleiben als Historie erhalten.

## 1. Entscheidungsmatrix

| ID | Entscheidung | Optionen (Kurzform) | Empfehlung | Status | Prio | Blockiert | Betroffene Features / Waves |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `OD-HR-01` | Zielbild A (Local HR Assistant) als Produktziel und Scope bestätigen | A bestätigen; A mit geändertem Scope bestätigen; nicht bestätigen | A mit dokumentiertem Scope bestätigen; Wave A als Spezifikation beauftragen | `APPROVED` — `A_LOCAL_HR_ASSISTANT` (2026-12-31) | P0 | Wave A/B/C, HR-Release-Scope | alle Target-A-Features; Wave A/B/C |
| `OD-HR-02` | Zielbild B (HR Team Workspace) weiterverfolgen oder zurückstellen | Zurückstellen/optional; Planungsauftrag B (keine Implementierung); verwerfen | Vorläufig zurückstellen; keine Persistenz-/Backend-Freigabe | `PENDING_OWNER` | P2 | Wave D | HR-BACKEND-01, HR-COLLAB-01, HR-AI-01; Wave D |
| `OD-HR-03` | Zielbild C (Recruiting/ATS) abgrenzen | Nicht autorisierte Langfristoption bestätigen; separate Produktcharta/Discovery; entfernen | Als nicht autorisierte Langfristoption bestätigen | `PENDING_OWNER` | P3 | Wave F | HR-ATS-01; Wave F |
| `OD-HR-04` | HR-internen Einstellungen-Platzhalter beibehalten oder spezifizieren | Platzhalter behalten/Text klären; HR-Settings später spezifizieren; Eintrag entfernen | Platzhalter behalten, Text klären, keine Settings-Funktion versprechen | `PENDING_OWNER` | P2 | Wave A/B | HR-SETTINGS-01, HR-WM-01, HR-NAV-01; Wave A/B |
| `OD-HR-05` | Persistenzgrenze von Target A bestätigen (In-Memory only) | In-Memory-only bestätigen; Persistenz beauftragen (Scope-Änderung) | In-Memory-only bestätigen und klar kommunizieren | `APPROVED` — `IN_MEMORY_ONLY_FOR_TARGET_A` (2026-12-31) | P0 | Wave A/B/D | HR-WM-01, HR-JOB-01, HR-OVERVIEW-01, HR-DATA-01, HR-BACKEND-01; Wave A/B/D |
| `OD-HR-06` | F05 (editierbare Vorschau, LOW) bewerten | Als akzeptierten Restpunkt belassen/gezielt prüfen; Korrektur in Wave B; vor Target A schließen | In Wave B gezielt reproduzieren/bewerten; kein Fix ohne Befund | `PENDING_OWNER` | P1 | Wave B, Target-A-Abnahme | HR-INT-01, HR-INT-SAFE-01; Wave B |
| `OD-HR-07` | Back-to-Top/Demo-Reset-Überdeckung + Demo-Reset-Abgrenzung | Gezielter Reproduktionstest/Textklarheit; als Restpunkt schließen; Sofort-Layoutänderung (nicht empfohlen) | Gezielter Reproduktionstest in Wave B; kein Layoutfix ohne Reproduktion; lokale Reset-Abgrenzung dokumentieren | `PENDING_OWNER` | P2 | Wave B UX-Gate | HR-NAV-01, HR-OVERVIEW-01, HR-SEARCH-01; Wave B |
| `OD-HR-08` | HR-MOCEF-Vertrag und späteren Export/Import-/Doku-/Viz-Scope | Draft/unpubliziert lassen; spätere Export-Planung; jetzt freigeben (nicht empfohlen) | Historische Empfehlung: Draft/unpubliziert lassen; **genehmigte Scope-Präzisierung (2026-12-31):** interne deterministische In-Memory-Bibliotheksfunktionen nur nach separater Wellenfreigabe; user-facing Export/Import/Download/Apply/Konflikte/Veröffentlichung eigene Freigaben | `APPROVED` — `APPROVED_SCOPE_REFINEMENT` (2026-12-31) | P2 | Wave E, Data-Workspace-Export, MOCEF-Publikation (nur soweit nicht durch Scope-Präzisierung/Wellenfreigabe gedeckt) | HR-DATA-01, HR-MOCEF-01, HR-DOC-01, HR-VIZ-01; Wave A/E |
| `OD-HR-09` | Versions-/Release-Fahrzeug | Noch nicht festlegen; Aufnahme in 2.18.0-Kandidat nach R05; eigenständiges HR-Release-Fahrzeug | Jetzt nicht festlegen; 2.18.0-Previews sind keine Aufnahmefreigabe; nach R05/Wave A/B entscheiden | `PENDING_OWNER` | P2 | Wave C, Release-Vorbereitung | HR-WM-01, HR-NAV-01, HR-MOCEF-01; Wave C |
| `OD-HR-10` | Unabhängige R05-Reviewperson und Ausführung | Reviewer/in gemäß OD-R05-01 benennen + R05 autorisieren; weiter WAITING_FOR_OWNER; Selbstbewertung (unzulässig) | Unabhängige Person benennen; R05 nur nach Unabhängigkeitsbestätigung autorisieren; keine Selbstbewertung | `PENDING_OWNER` | P0 | Wave C, Integration, Release | R05-Paket; Wave C |
| `OD-HR-11` | Integration, main-Merge, Production-Deployment | Jetzt nicht autorisieren; Integrations-Merge nach R05; Main/Production jetzt (nicht empfohlen) | Jetzt keine Freigabe; getrennte spätere Gates nach R05/Review | `PENDING_OWNER` | P0 | Wave C, Release, Production | HR-WM-01, HR-NAV-01; Wave C |
| `OD-HR-12` | AI-Grenze: Target A deterministisch lokal | Bestätigen: Target A ohne externe AI, B/C nur separat; externe AI in A (nicht empfohlen); AI ausklammern | Bestätigen; AI nicht Teil von Target A; B/C nur mit separater Datenschutz-/Consent-/Kosten-/Sicherheitsfreigabe | `APPROVED` — `EXISTING_DETERMINISTIC_ANALYSIS_ONLY`; `external_ai_calls: false`; `additional_ai_billing: false` (2026-12-31) | P1 | Wave A/E/F | HR-AI-01, HR-INT-01, HR-INT-SAFE-01, HR-COMM-01; Wave A/E/F |

## 1.1 Genehmigte Owner-Entscheidungen — Evidenz

**Quelle:** Owner-Direktive `M-HR-PRODUCT-ROADMAP-01 — Owner Decisions & Wave A — Product Definition`, Phase `OWNER_DECISIONS_AND_WAVE_A`, Datum **2026-12-31**.

```yaml
OD-HR-01:
  status: APPROVED
  decision: A_LOCAL_HR_ASSISTANT

OD-HR-05:
  status: APPROVED
  decision: IN_MEMORY_ONLY_FOR_TARGET_A

OD-HR-08:
  status: APPROVED
  decision: APPROVED_SCOPE_REFINEMENT
  approved_at: 2026-12-31
  contract_publication: DRAFT_UNPUBLISHED
  historical_recommendation_preserved: true

OD-HR-12:
  status: APPROVED
  decision: EXISTING_DETERMINISTIC_ANALYSIS_ONLY
  external_ai_calls: false
  additional_ai_billing: false
```

**Quelle der Ergänzung:** Owner Approval `OD-HR-MOCEF-SCOPE-APPROVAL-01` (2026-12-31) ergänzt die ausdrückliche `OD-HR-08`-Scope-Präzisierung; ursprüngliche Frage, Optionen und Empfehlung bleiben im Register erhalten.

**Ausdrücklich weiter offen (`PENDING_OWNER`):** `OD-HR-02`, `OD-HR-03`, `OD-HR-04`, `OD-HR-06`, `OD-HR-07`, `OD-HR-09`, `OD-HR-10`, `OD-HR-11`. Es gibt keine weiteren Genehmigungen der 12 Produktentscheidungen.

## 1.2 Separate Wave-A-Abnahmeentscheidung (Governance Reconciliation)

| Feld | Wert |
| --- | --- |
| `decisionId` | `OD-HR-WAVE-A-ACCEPTANCE-01` |
| `decisionType` | `WAVE_ACCEPTANCE` |
| `decision` | `ACCEPT_WAVE_A` |
| `status` | `APPROVED` |
| `decisionDate` | `2026-12-31` |
| `scope.productTarget` | `A_LOCAL_HR_ASSISTANT` |
| `scope.dataModel` | `IN_MEMORY_ONLY` |
| `scope.aiModel` | `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` |
| `scope.wave` | `A` |
| `scope.acceptanceType` | `PRODUCT_SPECIFICATION` |
| `evidence.acceptanceCriteriaTotal` | 18 |
| `evidence.acceptanceCriteriaPassed` | 18 |
| `evidence.acceptanceCriteriaFailed` | 0 |
| `evidence.acceptanceCriteriaNotVerified` | 0 |
| `evidence.blockingFindings` | 0 |
| `authorization.documentationReconciliation` | `true` |
| `authorization.productImplementation` | `false` |
| `authorization.waveBImplementation` | `false` |
| `authorization.gitPush` | `false` |
| `authorization.merge` | `false` |
| `authorization.release` | `false` |
| `authorization.deployment` | `false` |

**Owner-Evidenz:** Owner-Direktive `OD-HR-WAVE-A-ACCEPTANCE-01 — Wave A Owner Acceptance — Governance Reconciliation`: `OWNER_DECISION: ACCEPT_WAVE_A`, `OWNER_DECISION_STATUS: APPROVED`, `OWNER_DECISION_DATE: 2026-12-31`, `PRODUCT_TARGET: A_LOCAL_HR_ASSISTANT`, `DATA_MODEL: IN_MEMORY_ONLY`, `AI_MODEL: EXISTING_DETERMINISTIC_ANALYSIS_ONLY`, `EXPECTED_WAVE_A_STATUS: OWNER_ACCEPTED`.

**Abgrenzung:** Diese separate Abnahme bestätigt die Wave-A-Produktdefinition (`WAVE_A: OWNER_ACCEPTED`); sie änderte zum damaligen Zeitpunkt **nicht** die 12 Produktentscheidungen (historischer Stand 3 `APPROVED` / 9 `PENDING_OWNER`; nach der späteren `OD-HR-08`-Scope-Präzisierung aktuell 4/8), schließt **keine** Findings/Residuals, autorisiert **keine** Produktimplementierung/Wave B–F und berührt **nicht** R05, Main oder Release. Die Findings bleiben unverändert offen.

## 1.3 Separate Wave-B-Scope-Planungsentscheidung (Owner Decision Reconciliation)

| Feld | Wert |
| --- | --- |
| `decisionId` | `OD-HR-WAVE-B-SCOPE-01` |
| `decisionType` | `WAVE_B_SCOPE_PLANNING` |
| `decision` | `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS` |
| `status` | `APPROVED` |
| `decisionDate` | `2026-12-31` |
| `scope` | `WB-S01`, `WB-S02`, `WB-S03`, `WB-S05` |
| `implementationAuthorized` | `false` |
| `productChangesAuthorized` | `false` |
| `browserExecutionAuthorized` | `false` |
| `releaseAuthorized` | `false` |

| Unterentscheidung | Scope | Aktueller Owner-Beschluss | Approved Action | Bestehender Befund/Gap | implementationAuthorized |
| --- | --- | --- | --- | --- | --- |
| `WB-OD-03` | `WB-S01` | `APPROVED` | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | `F05 LOW / OPEN` (nicht geschlossen; keine Editierfunktion) | `false` |
| `WB-OD-04` | `WB-S02` | `APPROVED` | `REQUEST_MORE_EVIDENCE` | `OBSERVED_NOT_REPRODUCED` (kein Defekt deklariert) | `false` |
| `WB-OD-05` | `WB-S03` | `APPROVED` | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | `SCREENREADER_TEST: NOT_RUN` (Testausführung separat; keine WCAG-Behauptung) | `false` |
| `WB-OD-07` | `WB-S05` | `APPROVED` | `REQUEST_MORE_EVIDENCE` | `CG-A01 LOW / PARTIAL` (keine neue KI/Analyse-Engine) | `false` |

**Owner-Evidenz:** Owner-Direktive `OD-HR-WAVE-B-SCOPE-01 — Wave B — Owner Decision Reconciliation` (2026-12-31).

**Abgrenzung:** Ein gemeinsamer Owner-Beschluss mit vier Unterentscheidungen; **keine** vier neuen ursprünglichen Produktentscheidungen. Zum Zeitpunkt der Wave-B-Entscheidung blieben die zwölf Produktentscheidungen `3 APPROVED / 9 PENDING_OWNER` (historischer Snapshot; nach der späteren `OD-HR-08`-Scope-Präzisierung aktuell 4 `APPROVED` / 8 `PENDING_OWNER`; `OD-HR-06` und `OD-HR-07` bleiben `PENDING_OWNER`). Keine Implementierungs-/Browser-/Produkt-/Release-Freigabe; `implementationAuthorizations: 0`. Dokumente: [`HR_WAVE_B_OWNER_SCOPE_DECISION.md`](wave-b/owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md), [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md`](wave-b/owner-review/HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md), [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json`](wave-b/owner-review/HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json).

## 1.4 Separate MOCEF-Scope-/Strategieentscheidung (Owner Approval Reconciliation)

| Feld | Wert |
| --- | --- |
| `taskId` | `OD-HR-MOCEF-SCOPE-APPROVAL-01` |
| `OD-HR-08` | `APPROVED` — `APPROVED_SCOPE_REFINEMENT` (2026-12-31) |
| `OD-HR-MOCEF-FC-01` | `APPROVED` — Option A `AUTHORIZE_PHASED_IN_MEMORY_MOCEF_FUNCTIONAL_COMPLETION` (Entwicklungsstrategie W1–W5) |
| `OD-HR-MOCEF-W1-01` | `PENDING_OWNER` — konkrete W1-Implementierung nicht autorisiert |
| Vertrag | `mays.hr-workspace-exchange` v1 Alpha bleibt `DRAFT_UNPUBLISHED` |
| Interne Bibliotheksfunktionen | Zulässig nur für separat autorisierte Implementierungswellen |
| Eigene Freigaben erforderlich | User-facing Export/Import/Download/Apply/Konfliktbehandlung/Veröffentlichung |
| Implementierung | `W1_IMPLEMENTATION: NOT_AUTHORIZED`; W2–W5 `NOT_AUTHORIZED`; W6 `FUTURE_DISCOVERY_ONLY`; `implementationAuthorized: false` |
| Weitere Governance | `OD-HR-05` `IN_MEMORY_ONLY_FOR_TARGET_A`; `OD-HR-11` `PENDING_OWNER`; `HR_PERSISTENCE: NOT_AUTHORIZED`; externe AI/RIS `NOT_AUTHORIZED` |
| Historie | Frühere Decision-Vorlage, Optionen und Empfehlung erhalten; frühere 3/9-Snapshots bleiben Historie; aktuelle Zählung 12 = **4 `APPROVED` / 8 `PENDING_OWNER`** |
| Dokument | [`MOCEF_SCOPE_APPROVAL_RECONCILIATION.md`](mocef-functional-completion/MOCEF_SCOPE_APPROVAL_RECONCILIATION.md) |

**Abgrenzung:** `OD-HR-MOCEF-FC-01` und `OD-HR-MOCEF-W1-01` sind keine zusätzlichen ursprünglichen Produktentscheidungen. Die Strategieentscheidung genehmigt keine Implementierung und keine Tests; jede Welle braucht eine separate Freigabe. Die historische `OD-HR-08`-Empfehlung bleibt nachvollziehbar, wird aber durch die ausdrückliche Scope-Präzisierung ergänzt. **Zum Zeitpunkt dieser Scope-Genehmigung war W1 noch `PENDING_OWNER`; die spätere W1-Implementierung und W1-Abnahme sind in Abschnitt 1.5 dokumentiert (historischer Snapshot bleibt erhalten).**

## 1.5 W1 Owner Acceptance (2026-12-31)

| Feld | Wert |
| --- | --- |
| `taskId` | `OD-HR-MOCEF-W1-ACCEPTANCE` |
| `decision` | **`ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`** |
| `status` | **`APPROVED_WITH_RESIDUALS`** |
| W1-Gegenstand | HR Export Builder & Selection Projection; `W1_SCOPE: IN_MEMORY_LIBRARY_ONLY` |
| Feature-Branch / Commit / Tree | `feature/jm-mocef-w1-export-builder-01` / `40e77d7780566a1db816dddda30c4141f247cefe` / `9d98c75ad89ccbabb557dc53a70376e8618196df` |
| Base / Tree | `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` / `a1faad6cd06c2a2cb8806877165638c141660cae` |
| W1-AC | **12 gesamt: 11 `SUPPORTED`, 1 `PARTIAL` (`W1-AC-09`), 0 `UNSUPPORTED`**; `BLOCKING: 0`, `HIGH: 0` |
| Tests | 22/22 fokussierte Tests PASS; 102/102 MOCEF-Tests PASS (aus Review; keine neue Testausführung in dieser Reconciliation) |
| Review-Unabhängigkeit | `NON_INDEPENDENT_SELF_REVIEW` (gleiches Modell/dieselbe Sitzung wie Implementierung) |
| Verbindliche Findings | `MOCEF-W1-FIND-01` (vor W2), `MOCEF-W1-FIND-02` (spätere Testhärtung nur mit Freigabe), `MOCEF-W1-FIND-03` (Immutabilitätsvertrag vor mutierender Nutzung) |
| Residual | `MOCEF-W1-RES-01` / `MOCEF-GAP-05` — `DOCUMENTED_DEFERRED_LIMITATION`; vor W3/W4 semantische Referenzintegrität klären und Härtung separat autorisieren; keine automatische Vertrags-/Validatoränderung |
| Abhängigkeiten | W2: FIND-01-Spezifikationsabgleich + ausdrückliche Benutzerbestätigung für sensible HR-COM-Platzhalterwerte; W3/W4: RES-01/GAP-05 klären; W2–W5 `NOT_AUTHORIZED` |
| Vertrag | `V1_ALPHA` / `DRAFT_UNPUBLISHED` unverändert |
| Historien | historische W1-Akzeptanzzeilen (`PROPOSED_NOT_EXECUTED`) und Teststände bleiben unverändert; Abnahme ergänzt |
| Dokumente | [`MOCEF_W1_OWNER_REVIEW_REPORT.md`](mocef-functional-completion/MOCEF_W1_OWNER_REVIEW_REPORT.md), [`MOCEF_W1_OWNER_ACCEPTANCE_RECONCILIATION.md`](mocef-functional-completion/MOCEF_W1_OWNER_ACCEPTANCE_RECONCILIATION.md) |

**Abgrenzung:** Die W1-Abnahme ist keine W2-/W3-/W4-/W5-Autorisierung, keine Produkt-/UI-Abnahme und keine Datenschutz-Gesamtfreigabe. `W2–W5` bleiben `NOT_AUTHORIZED`; `W6` bleibt `FUTURE_DISCOVERY_ONLY`; `W1_IMPLEMENTATION: COMPLETE_REPORTED`.

## 1.6 W2 Owner Approval (2026-12-31)

| Feld | Wert |
| --- | --- |
| `taskId` | `OD-HR-MOCEF-W2-OWNER-APPROVAL-01` |
| `OD-HR-MOCEF-W2-PRIVACY-01` | **`APPROVED`** — `APPROVE_OPTION_P1`; Checkbox + Bestätigungsdialog; `includeSensitiveValues` default `false`; Auswahländerung invalidiert Bestätigung; finale DE/EN-Labels in [`MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md`](mocef-functional-completion/MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md) und [`MOCEF_W2_PRIVACY_AND_OPT_IN.md`](mocef-functional-completion/w2-readiness/MOCEF_W2_PRIVACY_AND_OPT_IN.md) festgelegt |
| `OD-HR-MOCEF-W2-01` | **`APPROVED`** — `APPROVE_PHASED_W2_IMPLEMENTATION_STRATEGY`; Reference Integrity **`OPTION_A — WARN_AND_DISCLOSE`** |
| W2-Implementierung | **`REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`**; `implementationAuthorized: false`; keine Produkt-/Test-/Browser-/Build-Ausführung |
| W2-Akzeptanz | `NOT_STARTED`; `W2-AC-01`–`W2-AC-20` alle `PROPOSED_NOT_EXECUTED`; `MC-01`–`MC-18` `NOT_RUN` |
| Reference Integrity | Warnpflicht vor Download; keine Behauptung vollständiger semantischer Integrität; keine automatische Vertrags-/Validatoränderung; keine stille Dataset-Ergänzung; `MOCEF-GAP-05` nicht geschlossen; Klärung/Härtung vor W3/W4 |
| W1 | `APPROVED_WITH_RESIDUALS`; 11 SUPPORTED / 1 PARTIAL (`W1-AC-09`); FIND-01 Privacy-API-Klärung in aktueller W1-Spezifikation umgesetzt, historische Aussagen erhalten |
| Governance | `W3_W5`: `NOT_AUTHORIZED`; `W6`: `FUTURE_DISCOVERY_ONLY`; `HR_PERSISTENCE/NEW_BACKEND/RIS/EXTERNAL_AI`: nicht autorisiert; 12 Produktentscheidungen 4/8; Wave B/R05 unverändert |
| Dokumente | [`MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md`](mocef-functional-completion/MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md), [`MOCEF_W2_PRIVACY_AND_OPT_IN.md`](mocef-functional-completion/w2-readiness/MOCEF_W2_PRIVACY_AND_OPT_IN.md), [`MOCEF_W2_REFERENCE_INTEGRITY_POLICY.md`](mocef-functional-completion/w2-readiness/MOCEF_W2_REFERENCE_INTEGRITY_POLICY.md) |

**Historischer Snapshot:** Zum Zeitpunkt der W2-Genehmigung war die Implementierung `REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`; die spätere W2-Implementierung und W2-Abnahme sind in Abschnitt 1.7 dokumentiert. Die historischen Statuswerte bleiben erhalten.

## 1.7 W2 Owner Acceptance (2026-12-31)

| Feld | Wert |
| --- | --- |
| `taskId` | `OD-HR-MOCEF-W2-ACCEPTANCE` |
| `decision` | **`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS`** |
| `status` | **`APPROVED_WITH_RESIDUALS`** |
| W2-Gegenstand | Lokale HR-MOCEF-Export-UI und JSON-/Markdown-Downloads; `W2_PRODUCT_SCOPE: LOCAL_HR_MOCEF_EXPORT_ACCEPTED_WITH_RESIDUALS`; `PRODUCTION_ACCEPTANCE: NOT_GRANTED` |
| Feature-Branch / Commit / Tree | `feature/jm-mocef-w2-export-ui-01` / `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` / `eb170e5c0b96cc6774e252c8a0fdf257cbbe7ea3` |
| W1-Basis | `40e77d7780566a1db816dddda30c4141f247cefe` / Tree `9d98c75ad89ccbabb557dc53a70376e8618196df` |
| W2-AC | **20 gesamt: 18 `SUPPORTED`, 2 `PARTIAL` (`W2-AC-18`, `W2-AC-19`), 0 `UNSUPPORTED`** |
| Findings | `BLOCKING: 0`, `HIGH: 0`, `MEDIUM: 0`, `LOW: 4` (`FIND-01`–`FIND-04`), `INFORMATIONAL: 1` (`FIND-05`); alle offen |
| Review-Unabhängigkeit | `NON_INDEPENDENT_SELF_REVIEW` (gleiches Modell/dieselbe Sitzung wie Implementierung); keine unabhängige Produkt-/Security-/Produktionsabnahme |
| Accessibility | `W2-AC-18: PARTIAL`; `W2-A11Y-10` manueller Screenreader `NOT_RUN`; keine WCAG-Behauptung |
| Verbindliche Residuals | Privacy-Opt-in-Reset bei Modul-/Workspace-Wechsel (`FIND-01`), Kategorie/Referenzfeld in Referenzwarnung (`FIND-02`), Stale-Prune-Statusmeldung (`FIND-03`), Dateiendung in Vorschau (`FIND-04`), Testhärtung (`FIND-05`) |
| W2-Targeted-Correction | `M-HR-MOCEF-W2-TARGETED-CORRECTION-01`: `PLANNED`, `implementationAuthorized: false`; separate Owner-Direktive erforderlich |
| Governance | `W3_W5_IMPLEMENTATION: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`; `MOCEF_CONTRACT: V1_ALPHA / DRAFT_UNPUBLISHED`; `HR_PERSISTENCE/EXTERNAL_AI/RIS: NOT_AUTHORIZED`; `WAVE_B: UNCHANGED`; `R05: WAITING_FOR_OWNER (0/42)`; 12 Produktentscheidungen unverändert 4/8 |
| Historien | Historische W2-Implementierungsmatrix (`MOCEF_W2_IMPLEMENTATION_REPORT.md`, `19 PASS / 1 PARTIAL`) und W2-Readiness-`PROPOSED_NOT_EXECUTED`-Werte bleiben unverändert; korrigierte Abnahmematrix `18/2` in der Reconciliation |
| Dokumente | [`MOCEF_W2_OWNER_REVIEW_REPORT.md`](mocef-functional-completion/MOCEF_W2_OWNER_REVIEW_REPORT.md), [`MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md`](mocef-functional-completion/MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md), [`MOCEF_W2_TARGETED_CORRECTION_PREPARATION.md`](mocef-functional-completion/w2-targeted-correction/MOCEF_W2_TARGETED_CORRECTION_PREPARATION.md) |

**Abgrenzung:** Die W2-Abnahme ist eine separate technische Owner-Entscheidung außerhalb der 12 Produktentscheidungen, keine Produktions-/Security-/Datenschutz-Gesamtfreigabe und keine W3-/W4-/W5-Autorisierung. `W2_TARGETED_CORRECTIONS` bleibt historisch `PLANNED` / nicht autorisiert. Der spätere Targeted-Correction-Ablauf ist in Abschnitt 1.8 dokumentiert; die historischen Werte dieses Abschnitts bleiben erhalten.

## 1.8 W2 Targeted Correction Acceptance (2026-12-31)

| Feld | Wert |
| --- | --- |
| `taskId` | `OD-HR-MOCEF-W2-TARGETED-CORRECTION-ACCEPTANCE` |
| `decision` | **`ACCEPT_TARGETED_CORRECTION_WITH_RESIDUALS`** |
| `status` | **`APPROVED_WITH_RESIDUALS`** |
| Gegenstand | TC-01 bis TC-05: Privacy-State-Reset, vollständige Referenzwarnung, Stale-State-Statusmeldung, Dateiendungen in der Vorschau, Regressionstest-Härtung |
| Feature-Branch / Commit / Tree | `feature/jm-mocef-w2-targeted-correction-01` / `1ff250da65955e36356b20ee01fe07950bc672fd` / `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91` |
| Parent | `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` (`feature/jm-mocef-w2-export-ui-01`) |
| Finding-Closure | `MOCEF-W2-REVIEW-FIND-01`–`05`: **`VERIFIED_CLOSED — OWNER_ACCEPTED`**; historische Review-Ergebnisse bleiben nachvollziehbar |
| Technische Neubewertung | **20 AC: 19 `SUPPORTED`, 1 `PARTIAL` (`W2-AC-18`), 0 `UNSUPPORTED`**; `W2-AC-19: TECHNICALLY_SUPPORTED` |
| Historische W2-Abnahme | Unverändert `OD-HR-MOCEF-W2-ACCEPTANCE` `APPROVED_WITH_RESIDUALS` (18 SUPPORTED / 2 PARTIAL); historische W2-Implementierungsmatrix `19 PASS / 1 PARTIAL` bleibt erhalten |
| Residuals | `W2-AC-18: PARTIAL`; `W2-A11Y-10`/`MANUAL_SCREENREADER: NOT_RUN/NOT_COMPLETED`; `MOCEF-GAP-05`/`MOCEF-W1-RES-01: OPEN`; `MOCEF-W1-FIND-02`/`03: OPEN`; `INDEPENDENT_REVIEW: NOT_COMPLETED`; `PRODUCTION_ACCEPTANCE: NOT_GRANTED` |
| Review-Unabhängigkeit | `NON_INDEPENDENT_REVIEW` (gleiches Modell/dieselbe Sitzung wie Implementierung) |
| W3-Abhängigkeit | `MOCEF-GAP-05`/`MOCEF-W1-RES-01` vor W3/W4 klären; W3-Discovery `FUTURE_SEPARATE_AUTHORIZATION`; W3–W5 `NOT_AUTHORIZED` |
| Governance | `W6: FUTURE_DISCOVERY_ONLY`; `MOCEF_CONTRACT: V1_ALPHA / DRAFT_UNPUBLISHED`; `HR_PERSISTENCE/EXTERNAL_AI/RIS: NOT_AUTHORIZED`; `WAVE_B: UNCHANGED`; `R05: WAITING_FOR_OWNER`; 12 Produktentscheidungen unverändert 4/8 |
| Dokumente | [`MOCEF_W2_TARGETED_CORRECTION_REVIEW_REPORT.md`](mocef-functional-completion/MOCEF_W2_TARGETED_CORRECTION_REVIEW_REPORT.md), [`MOCEF_W2_TARGETED_CORRECTION_ACCEPTANCE_RECONCILIATION.md`](mocef-functional-completion/MOCEF_W2_TARGETED_CORRECTION_ACCEPTANCE_RECONCILIATION.md), [`MOCEF_W2_TARGETED_CORRECTION_PREPARATION.md`](mocef-functional-completion/w2-targeted-correction/MOCEF_W2_TARGETED_CORRECTION_PREPARATION.md) |

**Abgrenzung:** Die Targeted-Correction-Abnahme ist eine separate technische Owner-Entscheidung außerhalb der 12 Produktentscheidungen. Sie ändert die historische W2-Abnahme nicht rückwirkend und autorisiert keine W3-/W4-/W5-Implementierung. Der daraus folgende Readiness-Auftrag ist in Abschnitt 1.9 dokumentiert; die historischen Werte dieses Abschnitts bleiben erhalten.

## 1.9 W3 Readiness (2026-12-31, Dokumentation)

| Feld | Wert |
| --- | --- |
| `taskId` | `M-HR-MOCEF-W3-READINESS-01` |
| Phase / Modus | `W3_IMPORT_READINESS` / `DOCS_ONLY_DISCOVERY_AND_PLANNING` |
| Status | **`DOCS_ONLY_COMPLETE`** — `W3_READINESS: AUTHORIZED`; **`W3_IMPLEMENTATION: NOT_AUTHORIZED`**; `W4/W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY` |
| Docs-Baseline | `docs/m-hr-product-roadmap-01` @ `25e80cf6d02a3fbf9bfb85eafa6f78f5a4f0815f` / Tree `709eb6c7960d33c160fc59b1aaa9647d08401e2f` (vor dieser Änderung) |
| Read-only W2-Baseline | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91`; Parent `ad16e8c9…`; W1 `40e77d77…` |
| Vertrag | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED`; keine Vertragsänderung |
| Ergebnis | 13 Readiness-Deliverables unter `docs/hr/product-roadmap/mocef-functional-completion/w3-readiness/`; Reuse-Matrix, Format-/File-Safety-/Validation-Spezifikation, Referenzmatrix, UX, Privacy/Security, State Isolation, Accessibility-Plan, 24 W3-AC, W3-01..W3-11-Planung und 5 Owner-Entscheidungsvorlagen |
| W3-Akzeptanz | **24 W3-AC: `PROPOSED_NOT_EXECUTED`**; 12 W3-A11Y-Punkte `PROPOSED_NOT_EXECUTED`; keine Tests/Browser/Build ausgeführt; MC-01..18 unverändert `NOT_RUN` |
| `MOCEF-GAP-05` | **`OPEN`**; Optionen A–D für `OD-HR-MOCEF-W3-02` dokumentiert; Empfehlung Option C (Limited import policy) nur für Read-only-W3-Preview; W4 bis separater Härtung blockiert |
| W3-Owner-Entscheidungen | `OD-HR-MOCEF-W3-01`..`-05` **`PENDING_OWNER`** (separat, nicht Teil der 12 Produktentscheidungen): Scope; Semantic Reference Integrity; File Safety & Resource Limits; Preview Privacy & State Lifecycle; Invalid Document Handling |
| Historische Erhaltung | W1-/W2-/Targeted-Correction-Abnahmen und Residuals unverändert; `W2-AC-18: PARTIAL`, `W2-A11Y-10: NOT_RUN`, `MOCEF-W1-RES-01`/`FIND-02`/`FIND-03: OPEN`, `INDEPENDENT_REVIEW: NOT_COMPLETED`, `PRODUCTION_ACCEPTANCE: NOT_GRANTED` |
| Governance | 12 Produktentscheidungen unverändert 4 `APPROVED` / 8 `PENDING_OWNER`; `WAVE_B: UNCHANGED`; `R05: WAITING_FOR_OWNER`; `HR_PERSISTENCE/NEW_BACKEND/RIS/EXTERNAL_AI: FORBIDDEN/NOT_AUTHORIZED` |
| Nächster Schritt | **`OWNER_DECISION_ON_W3_01_TO_W3_05`**; W3-Implementierung erst nach separater Owner-Direktive |
| Dokumente | [`MOCEF_W3_READINESS_REPORT.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_READINESS_REPORT.md), [`MOCEF_W3_OWNER_DECISION_PROPOSAL.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_OWNER_DECISION_PROPOSAL.md), [`MOCEF_W3_SEMANTIC_REFERENCE_MATRIX.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_SEMANTIC_REFERENCE_MATRIX.md), [`MOCEF_W3_OWNER_READINESS_REVIEW.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_OWNER_READINESS_REVIEW.md) |

**Abgrenzung:** W3 Readiness ist Dokumentation, keine W3-Implementierung, kein Import, keine HR-Persistenz und keine automatische Schließung von `MOCEF-GAP-05`. Die fünf W3-Entscheidungen sind getrennt von den 12 Produktentscheidungen und alle `PENDING_OWNER`.

## 1.10 W3 Owner Readiness Review (2026-12-31, Dokumentation)

| Feld | Wert |
| --- | --- |
| `taskId` | `M-HR-MOCEF-W3-OWNER-REVIEW-01` |
| Phase / Modus | `OWNER_REVIEW_OF_W3_READINESS_AND_SEMANTIC_REFERENCE_POLICY` / `DOCS_ONLY_REVIEW` |
| Geprüfte Baselines | Docs `66d82de0b1bbd6b838461f5e0941969d8e625c16` / Tree `25cc39e88109887c949f6d02af31363b3d8fe4b7`; W2 feature `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91` |
| Reviewer / Unabhängigkeit | `openai/gpt-6-luna` / `NON_INDEPENDENT_REVIEW`; keine unabhängige externe Reviewperson |
| Ergebnis | **`REVIEW_COMPLETE_RECOMMENDATION_ONLY`**; Readiness als Owner-Entscheidungspaket brauchbar, aber keine Owner-Genehmigung/Implementierungsfreigabe |
| Parser-Reuse | Bestehende HR-JSON-/Markdown-Parser, V3-Validator und Typen/Limits wiederverwenden; kein neuer Parser; File-Reader/Detection/UI fehlen; Error-Message nicht roh ausgeben |
| Semantik / `MOCEF-GAP-05` | Empfehlung `OPTION_C_LIMITED_IMPORT_POLICY`; W3 zeigt `VALID` nur für benannte geprüfte Klassen, `WARNING` für bekannte unvollständige Bedingung, `INVALID` nur für bindend geprüfte Verletzung, `NOT_FULLY_VERIFIED` für unzureichend geprüfte Klassen. `MOCEF-GAP-05: OPEN`; W4-Härtung `REQUIRED_BEFORE_APPLY`, nicht autorisiert |
| File Safety | Empfehlung `LOCAL_STRICT_LIMITED_IMPORT`; raw/decoded 1 MiB, fatal UTF-8, Inhalt autoritativ; BOM- und Extension-Mismatch-Regel ausdrücklich zur Owner-Entscheidung; gefährliche JSON-Objekt-Keys **`NOT_VERIFIED`** |
| Preview-State | Empfehlung `EPHEMERAL_IN_MEMORY_ONLY`; konkrete Machine/Transitions in `MOCEF_W3_STATE_LIFECYCLE_DECISION.md`; keine HR-Draft-/W2-Exportmutation, kein Cross-Workspace-Restore |
| Ungültige Dokumente | Empfehlung `FAIL_CLOSED_WITH_SAFE_ERROR_PREVIEW`; V1/V2/V3-Fehler ohne Dokumentinhaltsvorschau; V4-Warnungen/`NOT_FULLY_VERIFIED` read-only mit Kennzeichnung |
| W3-Akzeptanz | `W3-AC-01`..`W3-AC-24`: `PROPOSED_NOT_EXECUTED`, executed `0`; tatsächliche W2-JSON-/Markdown-Wiedereinlesung und Roundtrip-Erfolg nicht behauptet. 12 A11Y-Kriterien ebenfalls `PROPOSED_NOT_EXECUTED` |
| Entscheidungen | `OD-HR-MOCEF-W3-01`..`-05`: **`PENDING_OWNER`**; `OWNER_DECISIONS_APPROVED: NONE_AUTOMATICALLY`; ursprüngliche 12 Produktentscheidungen unverändert 4/8 |
| Governance / Residuals | W1/W2-Akzeptanzen unverändert; `W2-AC-18: PARTIAL`; `W2-A11Y-10: NOT_RUN`; manuelle Screenreader-Prüfung offen; unabhängige Review offen; `W3/W4/W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`; `WAVE_B: UNCHANGED`; `R05: WAITING_FOR_OWNER` |
| Dokumente | [`MOCEF_W3_OWNER_READINESS_REVIEW.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_OWNER_READINESS_REVIEW.md), [`MOCEF_W3_SEMANTIC_POLICY_DECISION.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_SEMANTIC_POLICY_DECISION.md), [`MOCEF_W3_FILE_SAFETY_DECISION.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_FILE_SAFETY_DECISION.md), [`MOCEF_W3_STATE_LIFECYCLE_DECISION.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_STATE_LIFECYCLE_DECISION.md), [`MOCEF_W3_INVALID_DOCUMENT_POLICY.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_INVALID_DOCUMENT_POLICY.md), [`MOCEF_W3_OWNER_DECISION_MATRIX.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_OWNER_DECISION_MATRIX.md), [`MOCEF_W3_ACCEPTANCE_REVIEW_MATRIX.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_ACCEPTANCE_REVIEW_MATRIX.md), [`MOCEF_W3_IMPLEMENTATION_AUTHORIZATION_PROPOSAL.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_IMPLEMENTATION_AUTHORIZATION_PROPOSAL.md) |
| Nächster Schritt | **`OWNER_DECISION_ON_W3_01_TO_W3_05`**; danach separate Execution-Direktive erforderlich |

**Abgrenzung:** Diese Review bewertet die Readiness-Dokumentation und den Quellcode read-only. Sie genehmigt keine der fünf Entscheidungen, autorisiert keine W3-Implementierung und schließt `MOCEF-GAP-05` nicht. `__proto__`/`constructor`/`prototype`-Verhalten des Strict-Parsers bleibt `NOT_VERIFIED`; gegebenenfalls nötige Parser-Härtung braucht eine separate Genehmigung.

## 1.11 Explizite W3/W4/W5 Owner Authorization (2026-12-31)

| Feld | Wert |
| --- | --- |
| `taskId` | `M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01` |
| Owner evidence | Explizite Owner-Direktive, 2026-12-31 |
| W3-01 | **`APPROVED`** — `READ_ONLY_IMPORT_PREVIEW` |
| W3-02 | **`APPROVED`** — `OPTION_C_LIMITED_IMPORT_POLICY`; W3 Preview alone does not authorize Apply |
| W3-03 | **`APPROVED`** — `STRICT_LOCAL_FILE_SAFETY`: local only, 1 MiB raw/decode, fatal UTF-8, one leading BOM normalize, extension/content mismatch reject, ambiguous/unsupported reject, no content logging/render execution |
| W3-04 | **`APPROVED`** — `EPHEMERAL_IN_MEMORY_ONLY`; clear on new file/cancel/close/leave HR/Career↔HR/identity/demo reset/unmount; no import/export or HR draft mixing |
| W3-05 | **`APPROVED`** — `FAIL_CLOSED_INVALID_DOCUMENT_HANDLING`; invalid file/format/contract no structured preview; semantic warnings may be shown read-only |
| W3/W4/W5 | **Authorized within this task's exact scope**; W4 Apply requires verified relevant references, contract validity, conflict review and explicit confirmation |
| Security gate | Dangerous JSON object keys must be tested. Narrow input/parser hardening is authorized only if reproducible, contract-compatible, regression-tested and confined to this path; stop for shared contract/out-of-scope change. |
| `MOCEF-GAP-05` | `OPEN_UNTIL_EVIDENCE_AND_OWNER_REVIEW`; W3-02 Option C is not full semantic integrity or apply clearance |
| Governance | HR persistence forbidden; no backend/RIS/AI/AWS/Terraform; no extra billing; no push/PR/merge/release/tag/deployment |
| Original 12 decisions | Unchanged: 4 `APPROVED` / 8 `PENDING_OWNER` |
| Document | [`MOCEF_W3_OWNER_AUTHORIZATION_DECISION_RECORD.md`](mocef-functional-completion/w3-readiness/MOCEF_W3_OWNER_AUTHORIZATION_DECISION_RECORD.md) |

**Abgrenzung:** W3 decisions were previously pending in the historical readiness/review snapshot; the explicit later directive above now approves them. This is not a retrospective change to W1/W2 acceptance matrices and is not production acceptance.

## 2. Bestehende, nicht zu überschreibende Entscheidungen und Gates

Diese Roadmap ersetzt keine bestehenden Governance-Entscheidungen; sie referenziert sie nur:

- **R05:** `WAITING_FOR_OWNER`; `0/42` Fälle; Reviewer `UNASSIGNED`; Ziel `368672c941757c622619c4a97632d0237239af7d`; `R05_TARGET_CHANGE: FORBIDDEN`. Bestehende Entscheidungen `OD-R05-01` (Human-Review-Pfad) und `OD-R05-02A` (Zielbestätigung) bleiben unverändert. Siehe [`HR_RELEASE_DEPENDENCIES.md`](HR_RELEASE_DEPENDENCIES.md).
- **MOCEF-HR-Vertrag:** Die dortigen offenen Detailentscheidungen `OD-01` bis `OD-06` (Session-only vs. lokaler Store; Kategorien/Feldauswahl/Redaktion; Konfliktlösung; Dokumentvorlagen; Output-/Transportformate; Visualisierung) bleiben bestehen und sind in `docs/architecture/hr-intelligence/MAYS-HR-MOCEF-EXCHANGE-CONTRACT-V1.md` dokumentiert. `OD-HR-08` ist als `APPROVED_SCOPE_REFINEMENT` genehmigt (Vertrag `DRAFT_UNPUBLISHED`; interne In-Memory-Bibliotheksfunktionen nur nach separater Wellenfreigabe; user-facing Funktionen eigene Freigaben); `OD-HR-MOCEF-FC-01` Option A ist Strategie genehmigt; `OD-HR-MOCEF-W1-01` ist implementiert und über `OD-HR-MOCEF-W1-ACCEPTANCE` mit Residuals abgenommen; W2 ist über `OD-HR-MOCEF-W2-ACCEPTANCE` mit Residuals abgenommen; die W2-Targeted-Correction ist über `OD-HR-MOCEF-W2-TARGETED-CORRECTION-ACCEPTANCE` mit Residuals abgenommen (technische Neubewertung 19/1; historische W2-Werte 18/2 erhalten); W3-Readiness ist über `M-HR-MOCEF-W3-READINESS-01` docs-only abgeschlossen (`DOCS_ONLY_COMPLETE`; 24 W3-AC `PROPOSED_NOT_EXECUTED`; fünf separate W3-Entscheidungsvorlagen `OD-HR-MOCEF-W3-01`..`-05` `PENDING_OWNER`); W3-Implementierung und W4/W5 bleiben `NOT_AUTHORIZED`.
- **Governance-Grenzen:** `R05_TARGET_CHANGE: FORBIDDEN`; `FEATURE_INTEGRATION: NOT_AUTHORIZED`; `MAIN_MERGE: NOT_AUTHORIZED`; `PRODUCTION_DEPLOYMENT: NOT_AUTHORIZED`; `RELEASE: NOT_AUTHORIZED`; `TAG: NOT_AUTHORIZED`; RIS-/AWS-Änderungen ohne separate Freigabe unzulässig; `ALLOW_EXTRA_BILLING=false`.

## 3. Empfohlene Owner-Antwortreihenfolge

> Hinweis: Die separate Wave-B-Scope-Planungsentscheidung `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31) ist in Abschnitt 1.3 dokumentiert; die Reihenfolge der 12 Produktentscheidungen bleibt unverändert.

1. **Bereits erledigt:** `OD-HR-01` (Zielbild A), `OD-HR-05` (In-Memory-only), `OD-HR-08` (MOCEF-Scope-Präzisierung), `OD-HR-12` (AI-Grenze) — **APPROVED am 2026-12-31**; `OD-HR-MOCEF-FC-01` Option A ist als Entwicklungsstrategie genehmigt; `OD-HR-MOCEF-W1-01` und W1 sind implementiert/abgenommen (`APPROVED_WITH_RESIDUALS`); W2 ist mit Residuals abgenommen (`OD-HR-MOCEF-W2-ACCEPTANCE`); W2-Targeted-Correction ist mit Residuals abgenommen (`OD-HR-MOCEF-W2-TARGETED-CORRECTION-ACCEPTANCE`); W3-Readiness ist docs-only abgeschlossen (`M-HR-MOCEF-W3-READINESS-01`); die fünf W3-Entscheidungsvorlagen `OD-HR-MOCEF-W3-01`..`-05` sind `PENDING_OWNER`; W3-Implementierung und W4/W5 bleiben `NOT_AUTHORIZED`.
2. **Nächste offene Entscheidungen:** `OD-HR-04` (Settings-Platzhalter), `OD-HR-06` (F05), `OD-HR-07` (Back-to-Top/Demo-Reset) — schließen Wave-A/B-Entscheidungen; danach ggf. separate W1-Freigabe.
3. **Unabhängig davon, aber vor jedem Release:** `OD-HR-09` (Version/Release-Fahrzeug), `OD-HR-10` (R05-Reviewperson), `OD-HR-11` (Integration/Main/Production).
4. **Nur falls B/C gewünscht:** `OD-HR-02`, `OD-HR-03`.

## 4. Entscheidungsprotokoll der 12 Produktentscheidungen

> Separate Wave-A-Abnahme `OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31) ist in Abschnitt 1.2 dokumentiert und nicht Teil dieser 12 Produktentscheidungen. Die separate Wave-B-Scope-Planungsentscheidung `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31) ist in Abschnitt 1.3 dokumentiert und ebenfalls nicht Teil der 12 Produktentscheidungen.

| ID | Owner-Entscheidung | Datum | Begründung / Scope | Status nach Entscheidung |
| --- | --- | --- | --- | --- |
| `OD-HR-01` | `A_LOCAL_HR_ASSISTANT` | 2026-12-31 | Owner-Direktive `M-HR-PRODUCT-ROADMAP-01 — Owner Decisions & Wave A — Product Definition` | `APPROVED` |
| `OD-HR-02` |  |  |  | `PENDING_OWNER` |
| `OD-HR-03` |  |  |  | `PENDING_OWNER` |
| `OD-HR-04` |  |  |  | `PENDING_OWNER` |
| `OD-HR-05` | `IN_MEMORY_ONLY_FOR_TARGET_A` | 2026-12-31 | Owner-Direktive `M-HR-PRODUCT-ROADMAP-01 — Owner Decisions & Wave A — Product Definition` | `APPROVED` |
| `OD-HR-06` |  |  |  | `PENDING_OWNER` |
| `OD-HR-07` |  |  |  | `PENDING_OWNER` |
| `OD-HR-08` | `APPROVED_SCOPE_REFINEMENT` (`DRAFT_UNPUBLISHED`; interne In-Memory-Bibliotheksfunktionen nur nach separater Wellenfreigabe) | 2026-12-31 | Owner Approval `OD-HR-MOCEF-SCOPE-APPROVAL-01`; historische Vorlage/Empfehlung erhalten | `APPROVED` |
| `OD-HR-09` |  |  |  | `PENDING_OWNER` |
| `OD-HR-10` |  |  |  | `PENDING_OWNER` |
| `OD-HR-11` |  |  |  | `PENDING_OWNER` |
| `OD-HR-12` | `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` (`external_ai_calls: false`, `additional_ai_billing: false`) | 2026-12-31 | Owner-Direktive `M-HR-PRODUCT-ROADMAP-01 — Owner Decisions & Wave A — Product Definition` | `APPROVED` |
