# HR Wave B — Owner Scope Decision

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-SCOPE-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_DECISION_RECONCILIATION` |
| Ausführungsmodus | `DOCS_ONLY` |
| Datum | `2026-12-31` |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `7abf34dfddab346d1d773265ba9d601b00c7f25f` (Tree `43aa25fb26e9a570e6d7fa4ae0cb51ea3b139590`) |
| Baseline remote | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert, kein Push |
| Owner Decision | **`OD-HR-WAVE-B-SCOPE-01` — `APPROVED` (2026-12-31)** |
| Maschinenlesbare Reconciliation | [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json`](HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json) |

> **Verbindlichkeit:** Dieser Eintrag dokumentiert ausschließlich den ausdrücklich erteilten Owner-Beschluss und seine Scope-/Planungsgrenzen. Er ist **keine** Produkt-, Implementierungs-, Browser-/Test-, Build-, Release- oder Deployment-Freigabe. Die zwölf ursprünglichen Produktentscheidungen bleiben unverändert; `OD-HR-06` und `OD-HR-07` bleiben weiterhin `PENDING_OWNER`.

## 1. Revisionssicherer Owner-Beschluss

```yaml
decisionId: OD-HR-WAVE-B-SCOPE-01
decisionType: WAVE_B_SCOPE_PLANNING
decision: APPROVE_FOUR_SCOPE_PLANNING_ACTIONS
status: APPROVED
decisionDate: 2026-12-31

scope:
  - WB-S01
  - WB-S02
  - WB-S03
  - WB-S05

implementationAuthorized: false
productChangesAuthorized: false
browserExecutionAuthorized: false
releaseAuthorized: false
```

**Entscheidungscharakter:** Ein gemeinsamer Owner-Beschluss mit **vier Unterentscheidungen** (`WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07`) für vier Scope-Vorschläge (`WB-S01`, `WB-S02`, `WB-S03`, `WB-S05`). Die vier Unterentscheidungen sind **keine vier neuen ursprünglichen Produktentscheidungen**; die Zählung bleibt `12 Produktentscheidungen = 3 APPROVED / 9 PENDING_OWNER`.

**Owner-Evidenz:** Owner-Direktive `OD-HR-WAVE-B-SCOPE-01 — Wave B — Owner Decision Reconciliation`: `OWNER_DECISION_ID: OD-HR-WAVE-B-SCOPE-01`, `DECISION: APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `STATUS: APPROVED`, `DECISION_DATE: 2026-12-31`, `MODE: OWNER_DECISION_RECONCILIATION_ONLY`, `DOCS_ONLY`.

## 2. Vier Unterentscheidungen (Planung/Evidenz — keine Implementierung)

| Unterentscheidung | Scope | Thema | Historischer Vorschlag / Empfehlung | Aktueller Owner-Beschluss | Genehmigte Aktion | Bestehender Befund / Gap | implementationAuthorized |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `WB-OD-03` | `WB-S01` | F05 — Read-only-Vorschau vs. Label „Bearbeitbare Vorschau“ | `RECOMMENDED: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` (historischer Status `PENDING_OWNER`) | **`APPROVED`** | **`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`** | `F05` · `LOW` · **`OPEN`** | **`false`** |
| `WB-OD-04` | `WB-S02` | Back-to-Top / Demo-Reset | `RECOMMENDED: REQUEST_MORE_EVIDENCE` (historischer Status `PENDING_OWNER`) | **`APPROVED`** | **`REQUEST_MORE_EVIDENCE`** | Back-to-Top/Demo-Reset · **`OBSERVED_NOT_REPRODUCED`** | **`false`** |
| `WB-OD-05` | `WB-S03` | Manuelle Accessibility-Prüfung | `RECOMMENDED: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` (historischer Status `PENDING_OWNER`) | **`APPROVED`** | **`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`** | Manueller Screenreader · **`NOT_RUN`** | **`false`** |
| `WB-OD-07` | `WB-S05` | Erklärbarkeit / Unsicherheiten | `RECOMMENDED: REQUEST_MORE_EVIDENCE` (historischer Status `PENDING_OWNER`) | **`APPROVED`** | **`REQUEST_MORE_EVIDENCE`** | `CG-A01` · `LOW` · **`PARTIAL`** (kein bestätigter Defekt) | **`false`** |

## 3. Entscheidungsdetails und ausdrückliche Grenzen

### WB-OD-03 / WB-S01 — F05

```yaml
ownerDecision: APPROVED
approvedAction: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING

existingFinding:
  id: F05
  severity: LOW
  status: OPEN

implementationAuthorized: false
```

Die bestehende Vorschau darf für eine spätere Qualitätsverbesserung eingeplant werden. **Keine neue Editierfunktion** autorisieren. **F05 nicht schließen.** `OD-HR-06` bleibt `PENDING_OWNER`.

### WB-OD-04 / WB-S02 — Back-to-Top / Demo-Reset

```yaml
ownerDecision: APPROVED
approvedAction: REQUEST_MORE_EVIDENCE

existingFinding:
  status: OBSERVED_NOT_REPRODUCED

implementationAuthorized: false
```

Genehmigt wird ausschließlich die spätere Evidenzgewinnung. **Keinen Defekt als reproduziert deklarieren.** `OD-HR-07` bleibt `PENDING_OWNER`.

### WB-OD-05 / WB-S03 — Accessibility

```yaml
ownerDecision: APPROVED
approvedAction: APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING

manualScreenreader:
  status: NOT_RUN

implementationAuthorized: false
```

Die manuelle Accessibility-Verifikation darf geplant werden. **Die tatsächliche Browser- und Screenreader-Testausführung bleibt separat freigabepflichtig.** Keine WCAG-Konformität behaupten. `SCREENREADER_TEST: NOT_RUN`.

### WB-OD-07 / WB-S05 — Erklärbarkeit

```yaml
ownerDecision: APPROVED
approvedAction: REQUEST_MORE_EVIDENCE

competencyGap:
  id: CG-A01
  severity: LOW
  evidenceStatus: PARTIAL

implementationAuthorized: false
```

Genehmigt wird die weitere fachliche Evidenzklärung. **Keine neue KI-Funktion oder Analyse-Engine** autorisieren. `CG-A01` bleibt `LOW / PARTIAL`.

## 4. Wave-B-Status nach Reconciliation

```yaml
WAVE_B_DISCOVERY: COMPLETE
WAVE_B_OWNER_SCOPE_PLANNING: APPROVED
WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED
WAVE_B_ACCEPTANCE: NOT_STARTED

AC_TOTAL: 12
AC_PASS: 0
AC_FAIL: 0
AC_NOT_STARTED: 12

SCREENREADER_TEST: NOT_RUN
```

Der Beschluss löst **keine** Tests, Builds, Produktänderungen oder Implementierung aus.

## 5. Unveränderte geschützte Baseline

| Bereich | Unveränderter Status |
| --- | --- |
| Wave A | `OWNER_ACCEPTED` / `18/18 PASS` (`OD-HR-WAVE-A-ACCEPTANCE-01` APPROVED, separat) |
| Produktfeatures | 24 (`14 IMPLEMENTED_AND_TESTED`, `2 IMPLEMENTED_PARTIAL`, `1 LOCAL_DEMO_ONLY`, `1 UI_PLACEHOLDER`, `3 DOCUMENTED_ONLY`, `3 NOT_IMPLEMENTED`, `0 NOT_VERIFIED`) |
| Domain-Mapping | 7 Domänen / 50 Mapping-Zeilen / 17 Gaps / 15 Empfehlungen |
| Kompetenzmapping | 30 Kompetenzen / 115 Domain-Mappings / 69 Feature-Mappings / 35 Gaps |
| Ursprüngliche Produktentscheidungen | `3 APPROVED` (`OD-HR-01`, `OD-HR-05`, `OD-HR-12`) / `9 PENDING_OWNER` (`OD-HR-02/03/04/06/07/08/09/10/11`) |
| R05 | `WAITING_FOR_OWNER`, `0/42`, Reviewer `UNASSIGNED`, Target `368672c941757c622619c4a97632d0237239af7d` |
| Waves C–F | `PLANNED_NOT_AUTHORIZED` |
| Main / Integration | `5ad627eaaf4287553759372afe8165bd567e2f36` / `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` |
| Residuals | F05 `LOW/OPEN`; Back-to-Top/Demo-Reset `OBSERVED_NOT_REPRODUCED`; manueller Screenreader `NOT_RUN`; keine WCAG-Behauptung |

## 6. Governance-Integration

- **Owner-Register:** `docs/hr/product-roadmap/HR_OWNER_DECISIONS.json` enthält den separaten Eintrag `waveBScopeDecision`; `docs/hr/product-roadmap/HR_OWNER_DECISION_MATRIX.md` dokumentiert die separate Wave-B-Scope-Planungsentscheidung außerhalb der 12 Produktentscheidungen.
- **Roadmap-Referenzen:** `docs/hr/product-roadmap/HR_ROADMAP.json`, `HR_ROADMAP_WAVES_A_F.md`, `HR_PRODUCT_ROADMAP_EXECUTIVE_SUMMARY.md`, `HR_PRODUCT_VISION.md` und `HR_RELEASE_DEPENDENCIES.md` enthalten die aktualisierten Statusreferenzen, ohne Wave A, R05 oder Schutzwerte zu verändern.
- **Wave-B-Review-Dokumente:** Die historischen Empfehlungen/Statuswerte bleiben in den Review-Dokumenten erhalten; aktuelle Owner-Beschlüsse sind in [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md`](HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.md) und in den jeweiligen Reconciliationshinweisen ausgewiesen.
- **Keine Implementierungsautorisierung:** `implementationAuthorizations: 0`; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED`.

**Next Action:** `OWNER_REVIEW_OF_RECONCILED_WAVE_B_SCOPE`. **STOP** nach lokalem signiertem Docs-only-Checkpoint; kein Push/Merge/Release/Deployment.
