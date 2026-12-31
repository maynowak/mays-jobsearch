# HR-Release-Abhängigkeiten und Governance-Grenzen

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` (Reconciliation: `OD-HR-WAVE-A-ACCEPTANCE-01`) |
| Phase | `GOVERNANCE_RECONCILIATION` |
| Ausführungsmodus | `CONTROLLED_DOCUMENTATION_RECONCILIATION` |
| Datum | 2026-12-31 |
| Aktueller Dokumentations-Worktree | `docs/m-hr-product-roadmap-01` (lokal, kein Push) |
| Verifizierte Baseline | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Main | `5ad627eaaf4287553759372afe8165bd567e2f36` — Version `2.17.5` |
| Integration | `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — Version `2.18.0` |
| R05-Ziel | `368672c941757c622619c4a97632d0237239af7d` — unverändert |
| R05-Status | `WAITING_FOR_OWNER`; `0/42`; Reviewer `UNASSIGNED`; Zielwechsel `FORBIDDEN` |
| Release-/Merge-Status | `NOT_AUTHORIZED`; `MAIN_STATUS: UNCHANGED`; `RELEASE_STATUS: NOT_AUTHORIZED` |

> **Wichtig:** Dies ist eine Discovery-/Planungsaufgabe. Es wurden und werden keine R05-Fälle ausgeführt, keine Reviews ersetzt, keine PRs verändert, nichts gemergt, kein Release/Tag erstellt und kein Production-Deployment ausgelöst.

## 1. Verifizierte Git- und Versionsbasis

| Referenz | SHA / Stand | Version | Verhältnis / Bedeutung |
| --- | --- | --- | --- |
| `origin/main` | `5ad627eaaf4287553759372afe8165bd567e2f36` | `2.17.5` | Production-Baseline; enthält **keinen** HR-Arbeitsbereich. Keine Änderung. |
| `origin/feature/jm-hr-ux-search-navigation-01` | `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` | `2.18.0` | Geprüfte HR-Feature- und Docs-Closure-Basis; 120 Commits vor main; 18 vor Integration. |
| Getesteter Produkt-HEAD | `0d52660762b82913a2ac87b567b09d327a0ac3ee` | `2.18.0` (Preview) | Letzter Produktcode-Commit der HR-Suche/UX; spätere Commits sind Test/Evidence/Report/Audit/Index. |
| Getesteter Preview-HEAD | `828f6b41fed64aa9d1d1f3ce0d9074f0125c6e67` | `2.18.0` | Preview-Akzeptanz (L01–L18, UX01–UX16, responsive 12/12) auf beiden Vercel-Projekten; kein Production-Test. |
| `origin/integration/jm-main-preparation-01` | `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` | `2.18.0` | 102 Commits vor main; Merge-Base des Feature-Branches; keine Änderung. |
| R05-Produktziel | `368672c941757c622619c4a97632d0237239af7d` | `2.18.0`-Kandidat | Bestätigt durch `OD-R05-02A`; 2 Commits vor Integration (Doku), 20 vor Feature-HEAD (enthält die späteren HR-Suche/UX-Product-Commits **nicht**). |
| PR #186 | `758b519c581d660a7d70dd8fffdf1ea690f388f5` | `2.18.0` | Read-only GitHub-Prüfung 2026-12-31: OPEN, Draft, 0 Reviews, mergeState `CLEAN`; nicht gemergt. |
| Aktueller lokaler Docs-Worktree | `docs/m-hr-product-roadmap-01` von `a88c2f7a…` | `2.18.0` | Nur additive Dokumentation unter `docs/hr/product-roadmap/`; lokaler signierter Checkpoint nach Validierung, **kein Push**. |

**Abstammung/Verifikation:** `main` ist Vorfahre von Integration und Feature; `integration/jm-main-preparation-01` ist direkte Merge-Base des Feature-Branches (`0 behind / 18 ahead`). `git merge-tree --write-tree` gegen Integration lieferte keinen Konfliktmarker. Das bedeutet **nicht**, dass ein Merge autorisiert ist.

## 2. R05 — unverändertes separates Release-Gate

| Feld | Stand |
| --- | --- |
| Status | `WAITING_FOR_OWNER` |
| Fälle | `0/42` ausgeführt; 42 vorbereitet; `R05_TESTS: NOT_RUN` |
| Reviewer | `UNASSIGNED` |
| Reviewziel | `368672c941757c622619c4a97632d0237239af7d` (unverändert; `R05_TARGET_CHANGE: FORBIDDEN`) |
| Evidenzrevision | `5bded27f1d8cb4b28f5939ef3e2c3b4c8b9b294b` (laut R05-Paket) |
| Reviewer-Pfad | `OD-R05-01` autorisiert den Human-Review-Pfad; Zuordnung/Ausführung noch ausstehend |
| Zielbestätigung | `OD-R05-02A` bestätigt Ziel `368672c9…` |
| Selbstbewertung | `PROHIBITED`; keine Commander-Selbstabnahme |
| Paket | `docs/evidence/MAYS-JOBSEARCH-MAIN-INTEGRATION-PREPARATION-01/r05-review-package/R05-REVIEW-PACKAGE.md`, `r05-review-package.json`, `OD-R05-*.md`, `r05-review-report.template.md` |
| Produktsicherheitsakzeptanz | `NOT_GRANTED`; Remote-/Security-Residuals bleiben `UNKNOWN`/`PARTIAL` |

**Scope-Warnung:** R05-Ziel `368672c9…` ist ein separater 2.18.0-Kandidatenstand. Der aktuelle HR-Feature-Branch `a88c2f7a…` liegt 18 Commits vor Integration und 20 Commits vor dem R05-Ziel; die HR-Suche/UX-Product-Commits (`c413584a…0d526607`) sind **nicht** Teil des bestätigten R05-Ziels. R05 darf daher weder stillschweigend auf den Feature-Branch ausgedehnt noch als Abnahme der HR-Suche/UX gewertet werden. Eine spätere gemeinsame Release-Betrachtung braucht eine separate Owner-Entscheidung (OD-HR-09/OD-HR-10/OD-HR-11) und ggf. eine ausdrückliche Ziel-/Scope-Klärung; das Ziel wird in dieser Mission nicht geändert.

## 3. Release-Abhängigkeitsgraph

```text
[Discovery M-HR-PRODUCT-ROADMAP-01]  (dieses Paket, nur Doku)
          │
          ├─→ G1 Target A Owner-Entscheidung (OD-HR-01/05/12)                  [APPROVED; WAVE_A OWNER_ACCEPTED via OD-HR-WAVE-A-ACCEPTANCE-01]
          ├─→ G2 Wave B Qualitätsprüfung (F05, Back-to-Top/Demo-Reset, A11y)   [SCOPE_PLANNING_APPROVED via OD-HR-WAVE-B-SCOPE-01; VERIFICATION/IMPLEMENTATION NOT_AUTHORIZED]
          │
          └─→ G3 R05 (unabhängige Reviewerperson; 42 Fälle; Ziel 368672c9)     [WAITING_FOR_OWNER]
                    │
                    ├─→ G4 Unabhängige Reviews PR #186 / Integrationspaket      [OFFEN]
                    ├─→ G5 Release-Klassifikation/Changelog/Version             [OFFEN; OD-HR-09]
                    └─→ G6 Explizite Merge-/Release-/Deployment-Freigabe        [NOT_AUTHORIZED]
                              └─→ nur danach: ggf. automatische Vercel-Production-Beobachtung
```

Kein Gate wird durch dieses Dokument als bestanden erklärt. Feature-Tests und Preview-Akzeptanz sind keine R05-Abnahme und keine Release-Freigabe.

## 4. Release-Checkliste (Vorbereitung; nicht ausgeführt)

> **Hinweis Owner-Scope-Planung:** `OD-HR-WAVE-B-SCOPE-01` (`APPROVED`, 2026-12-31) genehmigt ausschließlich vier Wave-B-Planungs-/Evidenzaktionen (`WB-OD-03/04/05/07`; `implementationAuthorized: false`). Keine Browser-/Screenreader-Testausführung, keine Produktänderung, keine R05-/Merge-/Release-/Deployment-Freigabe; F05 bleibt `LOW/OPEN`, Back-to-Top/Demo-Reset `OBSERVED_NOT_REPRODUCED`, `SCREENREADER_TEST: NOT_RUN`.

| Gate | Erforderliche Evidenz / Entscheidung | Status | Verantwortlich |
| --- | --- | --- | --- |
| G0 Discovery/Planung | Roadmap-Paket konsistent, Quelle/Evidenz verlinkt, keine Produktänderung | lokal validiert (siehe Executive Summary) | Commander |
| G1 Produktziel A | OD-HR-01/05/12 **APPROVED** (`A_LOCAL_HR_ASSISTANT`, `IN_MEMORY_ONLY_FOR_TARGET_A`, `EXISTING_DETERMINISTIC_ANALYSIS_ONLY`); Wave A durch separate `OD-HR-WAVE-A-ACCEPTANCE-01` (`ACCEPT_WAVE_A`, `APPROVED`, 2026-12-31) **OWNER_ACCEPTED** (18/18 PASS); Findings/Residuals und OD-HR-04/06/07 weiter offen | `APPROVED / WAVE_A OWNER_ACCEPTED` | Owner |
| G2 Qualitätsgate | Wave B: F05, Back-to-Top/Demo-Reset, manuelle A11y/Keyboard, Evidenz konsolidiert; Korrekturen nur separat; separate Scope-Planung `OD-HR-WAVE-B-SCOPE-01` (`APPROVE_FOUR_SCOPE_PLANNING_ACTIONS`, `APPROVED`, 2026-12-31) für vier Planungs-/Evidenzaktionen; `SCREENREADER_TEST: NOT_RUN` | `SCOPE_PLANNING_APPROVED / IMPLEMENTATION_NOT_AUTHORIZED` | Owner/QA |
| G3 R05 | Unabhängige Reviewperson benannt; 42 Fälle tatsächlich geprüft; Findings/Report; Owner-Akzeptanz; Ziel unverändert | `WAITING_FOR_OWNER` (0/42, UNASSIGNED) | Owner/Reviewer |
| G4 Unabhängige Reviews | PR-/Integrationsreview, offene Findings geklärt; Abgrenzung HR-Suche/UX zu R05-Ziel geklärt | offen | Owner/Review |
| G5 Version/Release | Versionsfahrzeug (2.18.0-Kandidat vs. eigenständig), Changelog/Release-Klassifikation, Release-Approval | `OWNER_DECISION_REQUIRED` | Owner |
| G6 Merge/Deploy | Separate ausdrückliche Freigabe für Integration/main/Release/Tag/Production; Rollback-/Stop-Kriterien | `NOT_AUTHORIZED` | Owner |

## 5. Offene Release-Entscheidungen

- **OD-HR-09:** Versions-/Release-Fahrzeug; `2.18.0`-Previews sind keine Aufnahmefreigabe.
- **OD-HR-10:** unabhängige R05-Reviewperson und Ausführungsfreigabe; keine Selbstbewertung.
- **OD-HR-11:** Integration/main/Production nur nach R05/Review und separater Freigabe.
- **OD-HR-02/03:** Zielbild B/C bleiben nicht autorisiert und blockieren kein Target-A-Qualitätsgate, dürfen aber auch nicht als Release-Inhalt untergeschoben werden.
- **OD-HR-08:** `APPROVED_SCOPE_REFINEMENT` (2026-12-31): Vertrag bleibt `DRAFT_UNPUBLISHED`; interne deterministische In-Memory-Bibliotheksfunktionen nur nach separater Wellenfreigabe; user-facing Export/Import/Download/Apply/Konflikte/Veröffentlichung benötigen eigene Freigaben; `OD-HR-MOCEF-W1-01` `PENDING_OWNER`.

## 6. Offene Risiken und dokumentierte Residuals (nicht umklassifiziert)

| Risiko/Residual | Stand | Konsequenz |
| --- | --- | --- |
| F05 (editierbare Vorschau) | dokumentierter `LOW`-Restpunkt; in dieser Mission nicht neu bewertet | Vor Target-A-Abnahme in Wave B prüfen/entscheiden (OD-HR-06) |
| Back-to-Top/Demo-Reset | beobachtet, **nicht reproduziert** | Kein Produktfix ohne reproduzierten Befund (OD-HR-07) |
| Manueller Screenreader/Real-Device | `NOT_RUN` | Keine WCAG-/A11y-Konformitätsbehauptung; Wave B gezielt prüfen |
| Remote-/Production-Sicherheitsresiduals | laut R05-Paket `UNKNOWN`/`PARTIAL`; Production Security Acceptance `NOT_GRANTED` | Keine Production-Freigabe; keine Umdeutung durch Feature-Tests |
| PR #186 / Reviews | OPEN, Draft, 0 Reviews; Klassifikation/Changelog/Approval offen | Kein Merge/Release ohne separate Klärung |
| HR-Feature vs. R05-Ziel | Feature 20 Commits vor R05-Ziel (Produktänderungen HR-Suche/UX nicht enthalten) | R05-Wirkung nicht stillschweigend ausdehnen; separate Scope-/Release-Entscheidung |
| Keine Persistenz | Target-A-Grenze durch `OD-HR-05` **APPROVED** (`IN_MEMORY_ONLY_FOR_TARGET_A`) | Entwürfe gehen bei Reload/Unmount verloren; klar kommunizieren; jede Persistenz wäre separate B-Entscheidung |
| Externe AI/Kosten | Target A durch `OD-HR-12` **APPROVED** (`EXISTING_DETERMINISTIC_ANALYSIS_ONLY`; `external_ai_calls: false`; `additional_ai_billing: false`) | Keine AI-/API-Freigabe in Target A; B/C nur separat |

## 7. Stop-Bedingungen

Sofort stoppen und eskalieren bei: unerwarteten Produktcodeänderungen; unautorisierter API-/Backend-/RIS-/AWS-Aktion; neuer Persistenz von HR-/Bewerberdaten; Änderung oder Umgehung von R05; Merge/Release/Tag/Production ohne explizite Freigabe; Versuch, ohne unabhängige Reviewperson eine Freigabe abzuleiten; unklarer Baseline; zusätzlichen kostenpflichtigen Diensten.

## 8. Aktueller Statusblock

```text
TASK_ID: M-HR-PRODUCT-ROADMAP-01 (Reconciliation: OD-HR-WAVE-A-ACCEPTANCE-01)
EXECUTION_MODE: CONTROLLED_DOCUMENTATION_RECONCILIATION
PHASE: GOVERNANCE_RECONCILIATION
OWNER_DECISIONS_APPROVED: OD-HR-01, OD-HR-05, OD-HR-12
OWNER_DECISION: OD-HR-WAVE-A-ACCEPTANCE-01 — ACCEPT_WAVE_A — APPROVED (2026-12-31)
WAVE_A: OWNER_ACCEPTED
BASELINE_FEATURE_HEAD: a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef
MAIN_STATUS: UNCHANGED (5ad627eaaf4287553759372afe8165bd567e2f36, 2.17.5)
INTEGRATION_STATUS: UNCHANGED (9a72dab7cf1d6d97aa27ae81b2999e137009cbbe, 2.18.0)
R05_STATUS: WAITING_FOR_OWNER (0/42, UNASSIGNED, target 368672c941757c622619c4a97632d0237239af7d)
RELEASE_STATUS: NOT_AUTHORIZED
FEATURE_INTEGRATION: NOT_AUTHORIZED
MAIN_MERGE: NOT_AUTHORIZED
PRODUCTION_DEPLOYMENT: NOT_AUTHORIZED
TAG: NOT_AUTHORIZED
PUSH_STATUS: NOT_AUTHORIZED
NEXT_ACTION: OWNER_REVIEW_OF_RECONCILED_DOCUMENTATION
```
