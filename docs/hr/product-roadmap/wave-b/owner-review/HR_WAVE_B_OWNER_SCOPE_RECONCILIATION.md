# HR Wave B — Owner Scope Reconciliation

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-SCOPE-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_DECISION_RECONCILIATION` |
| Ausführungsmodus | `DOCS_ONLY` |
| Datum | `2026-12-31` |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `7abf34dfddab346d1d773265ba9d601b00c7f25f` (Tree `43aa25fb26e9a570e6d7fa4ae0cb51ea3b139590`) |
| Expected Remote | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert, kein Push |
| Owner Decision | **`OD-HR-WAVE-B-SCOPE-01` — `APPROVE_FOUR_SCOPE_PLANNING_ACTIONS` / `APPROVED` (2026-12-31)** |
| Maschinenlesbar | [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json`](HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json) |

> **Grenzen:** Reine Dokumentations-Reconciliation. Keine Produkt-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine Browser-/Produkttests; kein Build; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI; keine zusätzlichen Kosten.

## 1. Preflight (vor jeder Änderung)

| Prüfung | Ergebnis |
| --- | --- |
| Branch | `docs/m-hr-product-roadmap-01` — **PASS** |
| Lokaler HEAD | exakt `7abf34dfddab346d1d773265ba9d601b00c7f25f` — **PASS** |
| Remote-Tracking `origin/docs/m-hr-product-roadmap-01` | `c7a44cdcd532e65c47dfade66eeb41479341244e` — **PASS**, unverändert |
| Worktree zu Beginn | clean — **PASS** |
| SSH-Signatur des lokalen Checkpoints | vorhanden und gültig verifiziert (ED25519, Signer bestätigt) — **PASS** |
| Neun Wave-B-Scope-Vorschläge | `WB-S01`–`WB-S09` vorhanden — **PASS** |
| Vier Entscheidungsvorlagen | `WB-OD-03`, `WB-OD-04`, `WB-OD-05`, `WB-OD-07` vollständig — **PASS** |
| Zwölf Akzeptanzkriterien | `WB-AC-01`–`WB-AC-12` unverändert vorhanden — **PASS** |
| Main / Integration | `5ad627ea…` / `9a72dab7…` — unverändert — **PASS** |

## 2. Owner-Beschluss (ein gemeinsamer Beschluss, vier Unterentscheidungen)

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

**Zählregel:** Die vier Unterentscheidungen gehören zu einem gemeinsamen Owner-Beschluss. Sie werden **nicht** als vier neue ursprüngliche Produktentscheidungen gezählt; die zwölf Produktentscheidungen bleiben unverändert `3 APPROVED / 9 PENDING_OWNER`.

## 3. Decision Reconciliation — historische Empfehlung vs. aktueller Owner-Beschluss

| Unterentscheidung | Scope | Thema | Historische Empfehlung | Historischer Vorschlagsstatus | Aktueller Owner-Beschluss | Approved Action | Bestehender Befund / Gap | implementationAuthorized |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `WB-OD-03` | `WB-S01` | F05 — Read-only-Vorschau vs. Label | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | `PENDING_OWNER` (historisch) | **`APPROVED`** | **`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`** | `F05 LOW / OPEN` | **`false`** |
| `WB-OD-04` | `WB-S02` | Back-to-Top / Demo-Reset | `REQUEST_MORE_EVIDENCE` | `PENDING_OWNER` (historisch) | **`APPROVED`** | **`REQUEST_MORE_EVIDENCE`** | `OBSERVED_NOT_REPRODUCED` | **`false`** |
| `WB-OD-05` | `WB-S03` | Manuelle Accessibility-Prüfung | `APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | `PENDING_OWNER` (historisch) | **`APPROVED`** | **`APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING`** | `SCREENREADER_TEST: NOT_RUN` | **`false`** |
| `WB-OD-07` | `WB-S05` | Erklärbarkeit / Unsicherheiten | `REQUEST_MORE_EVIDENCE` | `PENDING_OWNER` (historisch) | **`APPROVED`** | **`REQUEST_MORE_EVIDENCE`** | `CG-A01 LOW / PARTIAL` | **`false`** |

### Wirkung der vier genehmigten Aktionen

- **WB-S01 / F05:** Spätere Qualitätsverbesserung der bestehenden Vorschau darf eingeplant werden; **keine** neue Editierfunktion; **F05 bleibt `LOW/OPEN`** (nicht geschlossen).
- **WB-S02 / Back-to-Top/Demo-Reset:** Ausschließlich spätere Evidenzgewinnung genehmigt; **kein Defekt als reproduziert deklariert**; Status bleibt `OBSERVED_NOT_REPRODUCED`; keine Layoutänderung.
- **WB-S03 / Accessibility:** Manuelle Accessibility-Verifikation darf geplant werden; **tatsächliche Browser- und Screenreader-Testausführung bleibt separat freigabepflichtig**; `SCREENREADER_TEST: NOT_RUN`; keine WCAG-Konformitätsbehauptung.
- **WB-S05 / Erklärbarkeit:** Weitere fachliche Evidenzklärung genehmigt; **keine neue KI-Funktion oder Analyse-Engine**; `CG-A01` bleibt `LOW/PARTIAL`.

**Nicht Teil des Beschlusses:** `WB-OD-01`, `WB-OD-02`, `WB-OD-06`, `WB-OD-08` bleiben unverändert `PROPOSED_NOT_APPROVED`; die vier genehmigten Unterentscheidungen sind keine Implementierungsautorisierung.

## 4. Governance-Reconciliation — aktualisierte Referenzen

| Artefakt | Änderung |
| --- | --- |
| [`HR_WAVE_B_OWNER_SCOPE_DECISION.md`](HR_WAVE_B_OWNER_SCOPE_DECISION.md) | Neuer revisionssicherer Entscheidungseintrag mit YAML-Block, vier Unterentscheidungen, Status und Schutzgrenzen |
| [`HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json`](HR_WAVE_B_OWNER_SCOPE_RECONCILIATION.json) | Maschinenlesbare Reconciliation inkl. historischer Empfehlungen, aktueller Aktionen, Wave-B-Status und geschützter Baseline |
| [`../../HR_OWNER_DECISIONS.json`](../../HR_OWNER_DECISIONS.json) | Separater Eintrag `waveBScopeDecision` ergänzt; `decisions` (12 Produktentscheidungen) und `waveAcceptanceDecision` unverändert |
| [`../../HR_OWNER_DECISION_MATRIX.md`](../../HR_OWNER_DECISION_MATRIX.md) | Neue separate Wave-B-Scope-Planungssektion ergänzt; 12 Produktentscheidungen und Wave-A-Abnahme unverändert |
| [`../../HR_ROADMAP.json`](../../HR_ROADMAP.json) | Wave-B-Status-/Owner-Scope-Planungsfelder ergänzt; Wave-B `PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`; Wave A und C–F unverändert |
| [`../../HR_ROADMAP_WAVES_A_F.md`](../../HR_ROADMAP_WAVES_A_F.md) | Wave-B-Steckbrief um Owner-Scope-Planung/Status ergänzt; Wave A und C–F unverändert |
| [`../../HR_PRODUCT_ROADMAP_EXECUTIVE_SUMMARY.md`](../../HR_PRODUCT_ROADMAP_EXECUTIVE_SUMMARY.md) | Aktuelle Wave-B-/Owner-Beschluss-Referenz und Next Action aktualisiert; Schutzwerte unverändert |
| [`../../HR_PRODUCT_VISION.md`](../../HR_PRODUCT_VISION.md) | Reconciliationshinweis zur separaten Wave-B-Scope-Planung ergänzt; 12 Produktentscheidungen unverändert |
| [`../../HR_RELEASE_DEPENDENCIES.md`](../../HR_RELEASE_DEPENDENCIES.md) | G2-Status um genehmigte Scope-Planung ergänzt; Verifikation/Implementierung/R05/Merge/Release/Deployment unverändert nicht autorisiert |
| [`../HR_WAVE_B_OWNER_DECISION_PROPOSAL.md`](../HR_WAVE_B_OWNER_DECISION_PROPOSAL.md) | Historische Vorbereitungsstände erhalten; aktueller Owner-Beschluss und Reconciliationshinweis ergänzt |
| `../owner-review/HR_WAVE_B_*.md` (9 Review-Dokumente) | Historische Empfehlungen/Snapshots erhalten; aktuelle Owner-Entscheidung per Reconciliationshinweis und Header-Status klar ausgewiesen |
| [`../../../../release-management/REPORT_INDEX.json`](../../../../release-management/REPORT_INDEX.json) | Ausschließlich über bestehenden Generator `node scripts/release-management/build-report-index.mjs --write` synchronisiert |

## 5. Unveränderte geschützte Baseline

| Bereich | Status | Unverändert |
| --- | --- | --- |
| Wave A | `OWNER_ACCEPTED` / `18/18 PASS` (separate `OD-HR-WAVE-A-ACCEPTANCE-01`) | **Ja** |
| Feature-Inventar | 24 Features (14/2/1/1/3/3/0) | **Ja** |
| Domain-Mapping | 7 Domänen / 50 Mapping-Zeilen / 17 Gaps / 15 Empfehlungen | **Ja** |
| Kompetenzmapping | 30 Kompetenzen / 115 Domain-Mappings / 69 Feature-Mappings / 35 Gaps | **Ja** |
| Ursprüngliche Produktentscheidungen | 3 `APPROVED` / 9 `PENDING_OWNER` (12 gesamt) | **Ja** |
| Wave-B-Unterentscheidungen | 4 `APPROVED` (Planung/Evidenz), 0 Implementierungsautorisierungen | **Ja** |
| Wave-B-Status | `WAVE_B_DISCOVERY: COMPLETE`; `WAVE_B_OWNER_SCOPE_PLANNING: APPROVED`; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED` | **Ja** |
| Acceptance | `AC_TOTAL: 12`, `AC_PASS: 0`, `AC_FAIL: 0`, `AC_NOT_STARTED: 12` | **Ja** |
| Screenreader | `SCREENREADER_TEST: NOT_RUN`; keine WCAG-Behauptung | **Ja** |
| R05 | `WAITING_FOR_OWNER`, `0/42`, Reviewer `UNASSIGNED`, Target `368672c941757c622619c4a97632d0237239af7d` | **Ja** |
| Waves C–F | `PLANNED_NOT_AUTHORIZED` | **Ja** |
| Main / Integration | `5ad627eaaf4287553759372afe8165bd567e2f36` / `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` | **Ja** |

## 6. Validierung (vor lokalem Checkpoint)

| Prüfung | Ergebnis |
| --- | --- |
| JSON-Validierung / Reconciliation-JSON | **PASS** — `HR_OWNER_DECISIONS.json`, `HR_ROADMAP.json`, neues Reconciliation-JSON gültig; 12 Produktentscheidungen unverändert |
| Dokumenten-/Governance-Validierung | **PASS** — Owner-Beschluss in Registern und Review-Dokumenten widerspruchsfrei; historische Empfehlungen erhalten |
| Report-Index | **PASS** — über bestehenden Generator aktualisiert; `drift: none (index in sync)` |
| `release:check` | **PASS** |
| `release:references` | **PASS** — 0 neue Referenz-/Link-Regressionen |
| `audit:check` | **PASS** — 0 neue Findings/Orphans |
| `validate-report-index` | **PASS** |
| `release:verify` | **PASS (6/6)** |
| Secret-Scan | **PASS** |
| `git diff --check` | **PASS** |
| Produkt-/Browser-/Build-Tests | **nicht ausgeführt** (verboten/keine Produktänderung) |

## 7. Governance-/Stop-Grenzen

- Keine Produktcode-, Backend-, Persistenz-, RIS-, AWS- oder Terraform-Änderung; keine Tests/Builds.
- Keine automatische Scope-Erweiterung; `WB-S06`–`WB-S09` bleiben außerhalb der vier genehmigten Planungsaktionen.
- `WB-OD-03/04/05/07` erteilen **keine** Implementierungs-, Browser-, Produkt- oder Release-Freigabe; `implementationAuthorizations: 0`.
- Keine Änderung an Wave A, Feature-Klassifikationen, Domain-/Kompetenz-Mappings, R05, Main oder Integration.
- Kein Push, keine PR, kein Merge, keine Release, kein Tag, kein Deployment.

**Next Action:** `OWNER_REVIEW_OF_RECONCILED_WAVE_B_SCOPE`. **STOP** nach lokalem signiertem Docs-only-Checkpoint.
