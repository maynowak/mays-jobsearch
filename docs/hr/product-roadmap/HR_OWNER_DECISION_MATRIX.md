# HR- und Produktentscheidungsmatrix (Owner)

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `GOVERNANCE_RECONCILIATION` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_RECONCILIATION` |
| Datum | 2026-12-31 |
| Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Maschinenlesbar | [`HR_OWNER_DECISIONS.json`](HR_OWNER_DECISIONS.json) |
| Entscheidungsstatus (12 Produktentscheidungen) | **3 `APPROVED`** (`OD-HR-01`, `OD-HR-05`, `OD-HR-12`); **9 `PENDING_OWNER`** (`OD-HR-02`, `OD-HR-03`, `OD-HR-04`, `OD-HR-06`, `OD-HR-07`, `OD-HR-08`, `OD-HR-09`, `OD-HR-10`, `OD-HR-11`) |
| Separate Wave-A-Abnahme | **`OD-HR-WAVE-A-ACCEPTANCE-01` — `ACCEPT_WAVE_A` / `APPROVED` (2026-12-31)**; nicht Teil der 12 Produktentscheidungen; `WAVE_A: OWNER_ACCEPTED` |
| Separate Wave-B-Scope-Planung | **`OD-HR-WAVE-B-SCOPE-01` — `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS` / `APPROVED` (2026-12-31)**; nicht Teil der 12 Produktentscheidungen; Scope `WB-S01`, `WB-S02`, `WB-S03`, `WB-S05`; `implementationAuthorized: false`; `WAVE_B_DISCOVERY: COMPLETE`; `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED`; `SCREENREADER_TEST: NOT_RUN` |

> **Verbindlichkeit:** Dieses Dokument dokumentiert Fragen, Optionen, Empfehlungen und die drei ausdrücklich erteilten Owner-Freigaben. Alle anderen Entscheidungen sind weiterhin offen; keine Zustimmung wird impliziert. Zusätzlich ist die separate Wave-B-Scope-Planungsentscheidung `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31) außerhalb der 12 Produktentscheidungen dokumentiert; sie ändert deren Zählung und Status nicht.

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
| `OD-HR-08` | HR-MOCEF-Vertrag und späteren Export/Import-/Doku-/Viz-Scope | Draft/unpubliziert lassen; spätere Export-Planung; jetzt freigeben (nicht empfohlen) | Draft/unpubliziert lassen; kein Export/Import in Target A; spätere Entscheidung mit Redaktions-/Konfliktregeln | `PENDING_OWNER` | P2 | Wave E, Data-Workspace-Export, MOCEF-Publikation | HR-DATA-01, HR-MOCEF-01, HR-DOC-01, HR-VIZ-01; Wave A/E |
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

OD-HR-12:
  status: APPROVED
  decision: EXISTING_DETERMINISTIC_ANALYSIS_ONLY
  external_ai_calls: false
  additional_ai_billing: false
```

**Ausdrücklich weiter offen (`PENDING_OWNER`):** `OD-HR-02`, `OD-HR-03`, `OD-HR-04`, `OD-HR-06`, `OD-HR-07`, `OD-HR-08`, `OD-HR-09`, `OD-HR-10`, `OD-HR-11`. Es gibt keine weiteren Genehmigungen der 12 Produktentscheidungen.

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

**Abgrenzung:** Diese separate Abnahme bestätigt die Wave-A-Produktdefinition (`WAVE_A: OWNER_ACCEPTED`); sie ändert **nicht** die 12 Produktentscheidungen, schließt **keine** Findings/Residuals, autorisiert **keine** Produktimplementierung/Wave B–F und berührt **nicht** R05, Main oder Release. Die Findings bleiben unverändert offen.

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

**Abgrenzung:** Ein gemeinsamer Owner-Beschluss mit vier Unterentscheidungen; **keine** vier neuen ursprünglichen Produktentscheidungen. Die zwölf Produktentscheidungen bleiben unverändert `3 APPROVED / 9 PENDING_OWNER` (insbesondere `OD-HR-06` und `OD-HR-07` bleiben `PENDING_OWNER`). Keine Implementierungs-/Browser-/Produkt-/Release-Freigabe; `implementationAuthorizations: 0`. Dokumente: [`HR_WAVE_B_OWNER_SCOPE_DECISION.md`](wave-b/owner-review/HR_WAVE_B_OWNER_SCOPE_DECISION.md), [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md`](wave-b/owner-review/HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md), [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json`](wave-b/owner-review/HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json).

## 2. Bestehende, nicht zu überschreibende Entscheidungen und Gates

Diese Roadmap ersetzt keine bestehenden Governance-Entscheidungen; sie referenziert sie nur:

- **R05:** `WAITING_FOR_OWNER`; `0/42` Fälle; Reviewer `UNASSIGNED`; Ziel `368672c941757c622619c4a97632d0237239af7d`; `R05_TARGET_CHANGE: FORBIDDEN`. Bestehende Entscheidungen `OD-R05-01` (Human-Review-Pfad) und `OD-R05-02A` (Zielbestätigung) bleiben unverändert. Siehe [`HR_RELEASE_DEPENDENCIES.md`](HR_RELEASE_DEPENDENCIES.md).
- **MOCEF-HR-Vertrag:** Die dortigen offenen Entscheidungen `OD-01` bis `OD-06` (Session-only vs. lokaler Store; Kategorien/Feldauswahl/Redaktion; Konfliktlösung; Dokumentvorlagen; Output-/Transportformate; Visualisierung) bleiben bestehen und sind in `docs/architecture/hr-intelligence/MAYS-HR-MOCEF-EXCHANGE-CONTRACT-V1.md` dokumentiert. `OD-HR-08` bündelt die produktseitige Vorentscheidung, ersetzt aber nicht diese Detailentscheidungen.
- **Governance-Grenzen:** `R05_TARGET_CHANGE: FORBIDDEN`; `FEATURE_INTEGRATION: NOT_AUTHORIZED`; `MAIN_MERGE: NOT_AUTHORIZED`; `PRODUCTION_DEPLOYMENT: NOT_AUTHORIZED`; `RELEASE: NOT_AUTHORIZED`; `TAG: NOT_AUTHORIZED`; RIS-/AWS-Änderungen ohne separate Freigabe unzulässig; `ALLOW_EXTRA_BILLING=false`.

## 3. Empfohlene Owner-Antwortreihenfolge

> Hinweis: Die separate Wave-B-Scope-Planungsentscheidung `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31) ist in Abschnitt 1.3 dokumentiert; die Reihenfolge der 12 Produktentscheidungen bleibt unverändert.

1. **Bereits erledigt:** `OD-HR-01` (Zielbild A), `OD-HR-05` (In-Memory-only), `OD-HR-12` (AI-Grenze) — **APPROVED am 2026-12-31**; definieren den Target-A-Scope.
2. **Nächste offene Entscheidungen:** `OD-HR-04` (Settings-Platzhalter), `OD-HR-06` (F05), `OD-HR-07` (Back-to-Top/Demo-Reset) — schließen Wave-A/B-Entscheidungen.
3. **Unabhängig davon, aber vor jedem Release:** `OD-HR-08` (MOCEF/Export), `OD-HR-09` (Version/Release-Fahrzeug), `OD-HR-10` (R05-Reviewperson), `OD-HR-11` (Integration/Main/Production).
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
| `OD-HR-08` |  |  |  | `PENDING_OWNER` |
| `OD-HR-09` |  |  |  | `PENDING_OWNER` |
| `OD-HR-10` |  |  |  | `PENDING_OWNER` |
| `OD-HR-11` |  |  |  | `PENDING_OWNER` |
| `OD-HR-12` | `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` (`external_ai_calls: false`, `additional_ai_billing: false`) | 2026-12-31 | Owner-Direktive `M-HR-PRODUCT-ROADMAP-01 — Owner Decisions & Wave A — Product Definition` | `APPROVED` |
