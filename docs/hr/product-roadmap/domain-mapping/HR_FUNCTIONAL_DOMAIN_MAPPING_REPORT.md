# HR Functional Domain Mapping & Product Gap Analysis — Report

| Feld | Wert |
| --- | --- |
| Task ID | `HR-FUNCTIONAL-DOMAIN-MAPPING-01` |
| Mission | `HR_DOMAIN_MAPPING_AND_PRODUCT_GAP_ANALYSIS` |
| Ausführungsmodus | `DISCOVERY_AND_DOCUMENTATION_ONLY` |
| Commander / tatsächliches Modell | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash) |
| Tatsächliche Ausführungsform | Sequenzielle Discovery/Dokumentation durch den Commander; keine Subagenten/Managed Loops; `MAX_CONCURRENT_WORKSTREAMS: 2` nicht ausgeschöpft; `ALLOW_EXTRA_BILLING: false`, keine Zusatzkosten |
| Datum | 2026-12-31 |
| Baseline | `docs/m-hr-product-roadmap-01` @ `50eea6ba745d68e52cc36d117f0230c040a3eeb5` |
| Product Target | `A_LOCAL_HR_ASSISTANT` — unverändert |
| Daten-/AI-Modell | `IN_MEMORY_ONLY` / `EXISTING_DETERMINISTIC_ANALYSIS_ONLY` — unverändert |
| Maschinenlesbare Matrix | [`HR_FUNCTIONAL_DOMAIN_MAPPING.json`](HR_FUNCTIONAL_DOMAIN_MAPPING.json) |
| Status | `DISCOVERY_COMPLETE / READY_FOR_OWNER_REVIEW` (keine Produkt-/Scope-Freigabe) |

> **Grenzen:** Keine Produktcode-, Backend-, Persistenz-, RIS-, AWS-, Terraform-, Test-, Browser-, Build-, Push-, PR-, Merge-, Release-, Tag- oder Deployment-Aktion. Die 24 bestehenden Feature-Einträge, Feature-Klassifikation, Owner-Entscheidungen, Wave-A-Acceptance und R05 werden nicht verändert.

## 1. Baseline Verification

| Prüfpunkt | Ergebnis |
| --- | --- |
| Branch/HEAD | `docs/m-hr-product-roadmap-01` @ `50eea6ba745d68e52cc36d117f0230c040a3eeb5` — erwarteter HEAD bestätigt |
| Abstammung | `593cf63d…`, `a88c2f7a…`, `9a72dab7…`, `5ad627ea…`, `368672c9…` sind Vorfahren des HEAD |
| SSH-Signatur | gültig (`Good "git" signature ... ED25519 key SHA256:Hu2gnLzluIvhwGuHD9toeQQDFmLq4voRaJu8jSQ4jRs`) |
| Worktree | sauber zu Beginn der Discovery |
| Remote-Referenzen | unverändert: Feature `a88c2f7a…`, Integration `9a72dab7…`, Main `5ad627ea…`; kein Remote-Docs-Branch |
| Feature-Inventar | 24 Einträge; Klassifikation 14 `IMPLEMENTED_AND_TESTED`, 2 `IMPLEMENTED_PARTIAL`, 1 `LOCAL_DEMO_ONLY`, 1 `UI_PLACEHOLDER`, 3 `DOCUMENTED_ONLY`, 3 `NOT_IMPLEMENTED`, 0 `NOT_VERIFIED`; unverändert |
| Owner-Entscheidungen | OD-HR-01/05/12 `APPROVED`; 9 weitere `PENDING_OWNER`; unverändert |
| Wave A im Repository | `PRODUCT_DEFINITION_COMPLETE / PENDING_VALIDATION`; `OWNER_ACCEPTANCE: PENDING_OWNER`; Acceptance-Matrix 18/18 PASS; **unverändert**. Die Owner-Direktive nennt `OD-HR-WAVE-A-ACCEPTANCE-01`, im Repository-Baseline ist jedoch keine formale lokale Abnahme dokumentiert (`OWNER_ACCEPTED_IF_VERIFIED = nicht bestätigt` / Repo `PENDING_OWNER`) |
| Wave B–F | `PLANNED_NOT_AUTHORIZED` — unverändert |
| R05 | `WAITING_FOR_OWNER`; 0/42; Reviewer `UNASSIGNED`; Ziel `368672c941757c622619c4a97632d0237239af7d`; unverändert |
| Main/Release | Main `5ad627ea…` / 2.17.5; `RELEASE: NOT_AUTHORIZED`; unverändert |
| Produktänderungen seit Baseline | keine; Produktdateien unverändert |

**Baseline-Ergebnis:** `PASS` — keine widersprüchliche Baseline; kein STOP erforderlich.

## 2. Methode

1. Bestehendes Feature-Inventar (`HR_FEATURE_INVENTORY.json`/`.md`) gelesen; alle 24 Feature-IDs, Namen, Status und Evidenzfelder unverändert übernommen.
2. Sieben vom Owner bereitgestellte HR-Domänen-Überschriften als **externes Orientierungsmodell** erfasst; keine weiteren Artikelinhalte erfunden (Screenshot nicht im Repository).
3. Bestehende Feature-Funktionen, Tests/Evidenz und Produktgrenzen der Wave-A-Spezifikation gelesen; Zuordnung nach den fünf Mapping-Klassifikationen (`DIRECT_FUNCTIONAL_SUPPORT`, `INDIRECT_FUNCTIONAL_SUPPORT`, `CONCEPTUAL_OVERLAP`, `NO_CURRENT_SUPPORT`, `NOT_VERIFIED`) begründet.
4. Lücken nach vier Gap-Klassifikationen getrennt; Empfehlungen in drei Gruppen getrennt; keine automatische Autorisierung neuer Entwicklung.
5. `ROADMAP_RELATION` ausschließlich `REFERENCE_ONLY` für Bestands-/Grenzbezüge oder `DISCOVERY_CANDIDATE` für optionale Erweiterungsideen; keine automatische Aufnahme in eine Wave.
6. Keine Berechnung von Fertigstellungsgraden/Prozentwerten; Mapping-Zählungen sind reine Zeilenzahlen.

## 3. Ergebnisse

| Kennzahl | Wert |
| --- | ---: |
| Referenzdomänen | 7 (`HRD-01`–`HRD-07`) |
| Features inventarisiert | 24 |
| Features gemappt | 24 |
| Features unmapped | 0 |
| Mapping-Zeilen gesamt | 50 |
| `DIRECT_FUNCTIONAL_MAPPINGS` | 6 |
| `INDIRECT_FUNCTIONAL_MAPPINGS` | 31 |
| `CONCEPTUAL_OVERLAPS` | 5 |
| `NO_CURRENT_SUPPORT` | 8 |
| `NOT_VERIFIED` | 0 |
| Gap-Einträge gesamt | 17 |
| Empfehlungen gesamt | 15 |

### 3.1 Aggregierte Domänenübersicht

| HR-Domäne | Direkt | Indirekt | Konzeptionell | Keine aktuelle Unterstützung | Nicht verifiziert | Kernaussage |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `HRD-01` Recruitment and Selection | 6 | 6 | 0 | 1 | 0 | Breite Vorbereitungsunterstützung (Job/Requirements/Interview/Safety/Prozess/Kommunikation/Suche), aber keine Bewerberverwaltung, Auswahlentscheidung, Ranking/Scoring, Versand oder ATS |
| `HRD-02` Performance Management | 0 | 5 | 0 | 0 | 0 | Nur indirekte Prozess-/Organisations-/Arbeitsrahmendiagnose; keine Mitarbeiterleistungsbeurteilung, KPIs, Überwachung oder Zielvereinbarung |
| `HRD-03` Career Counseling | 0 | 0 | 0 | 1 | 0 | Keine HR-Career-Counseling-Funktion; Career Workspace bleibt separates Produkt; keine Übertragung in HR |
| `HRD-04` Employee Relations | 0 | 5 | 0 | 1 | 0 | Kommunikations-/Prozess-/Approval-/Suchhilfen; kein Employee-Relations-Fallmanagement, Konflikt-/Disziplinarverfahren oder Versand |
| `HRD-05` Employment Law Compliance | 0 | 3 | 1 | 0 | 0 | Safety-/Requirements-Hinweise als heuristische Vorbereitungshilfe; keine vollständige arbeitsrechtliche Prüfung, keine Rechtsberatung, keine Rechtskonformitätsbehauptung |
| `HRD-06` Compensation and Benefits | 0 | 3 | 0 | 0 | 0 | Benefits/Arbeitsbedingungen können im Stellenentwurf dokumentiert/geklärt werden; keine Compensation-Engine, kein Payroll/Benefits-Administration/Benchmarking |
| `HRD-07` Administration, Payroll and HR Systems | 0 | 9 | 4 | 5 | 0 | Lokale Analyse/Navigation/Suche/Datenvorschau/MOCEF-Draft; keine HRIS-/ERP-/Payroll-/Zeit-/Abwesenheitsadministration, keine Persistenz/Backend-Rollen, keine Systemintegration |

**Wichtig:** Die Tabelle ist keine Fertigstellungs- oder Reifematrix. `DIRECT_FUNCTIONAL_SUPPORT` deckt nur eine Teilaufgabe ab; `HRD-03` hat keine Funktionsunterstützung; die übrigen Domänen haben überwiegend indirekte/konzeptionelle oder gar keine Target-A-Unterstützung.

### 3.2 Fachliche Kernaussagen je Domäne

- **HRD-01 Recruitment and Selection:** `HR-JOB-01`, `HR-REQ-01`, `HR-INT-01`, `HR-INT-SAFE-01`, `HR-PROC-01`, `HR-COMM-01` unterstützen direkt Vorbereitungsaufgaben; `HR-WORK-01`, `HR-RED-01`, `HR-APPR-01`, `HR-DEAD-01`, `HR-SEARCH-01`, `HR-DATA-01` indirekt. **Keine** Bewerberverwaltung, Auswahlentscheidung, Kandidatenrangliste/Scoring oder operative Auswahl.
- **HRD-02 Performance Management:** `HR-WORK-01`, `HR-PROC-01`, `HR-RED-01`, `HR-BUR-01`, `HR-SEARCH-01` sind indirekte Prozess-/Organisations-/Arbeitsrahmendiagnose; **keine** Leistungsbeurteilung, Zielvereinbarung, KPI-Überwachung oder Performance-Reviews.
- **HRD-03 Career Counseling:** `HR-WM-01` trennt CAREER und HR; kein HR-Career-Counseling; **keine** Career-Funktionsübertragung in den HR-Workspace.
- **HRD-04 Employee Relations:** `HR-PROC-01`, `HR-APPR-01`, `HR-COMM-01`, `HR-SEARCH-01`, `HR-DATA-01` sind Vorbereitungs-/Analysehilfen; **kein** Employee-Relations-Fallmanagement, keine Konflikt-/Disziplinarbearbeitung, kein Versand; `HR-COLLAB-01` ist nicht implementiert.
- **HRD-05 Employment Law Compliance:** `HR-REQ-01`, `HR-INT-SAFE-01`, `HR-SEARCH-01` indirekt; `HR-COMM-01` konzeptionell; **keine** vollständige arbeitsrechtliche Prüfung/Rechtsberatung/Rechtskonformitätsbehauptung; Safety-Warnungen sind Heuristiken.
- **HRD-06 Compensation and Benefits:** `HR-JOB-01`, `HR-WORK-01`, `HR-SEARCH-01` indirekt für Benefits-/Arbeitsbedingungen-Dokumentation; **keine** Compensation-/Payroll-/Benefits-Administration, keine Gehaltsbänder/Benchmarking.
- **HRD-07 Administration, Payroll and HR Systems:** lokale Workspace-/Analyse-/Daten-/MOCEF-Draft-Hilfen; **keine** HRIS-/ERP-/Payroll-/Zeit-/Abwesenheitsadministration, keine Persistenz/Backend-Rollen, keine Systemintegration; `HR-SETTINGS-01`, `HR-AI-01`, `HR-BACKEND-01`, `HR-COLLAB-01`, `HR-ATS-01` sind `NO_CURRENT_SUPPORT`-Zuordnungen.

## 4. Gap-Klassifikation (Kurzfassung)

| Gap-Klassifikation | Anzahl | Beispiele |
| --- | ---: | --- |
| `EXISTING_TARGET_A_GAP` | 3 | F05 `LOW / OPEN`; Back-to-Top/Demo-Reset `OBSERVED_NOT_REPRODUCED`; manueller Screenreader `NOT_RUN` |
| `DOCUMENTATION_CLARIFICATION` | 4 | Settings-Platzhalter; Workflow-/Approval-/Intelligence-Terminologie; Career-/HR-Trennung; Safety-/Hinweis-Disclaimer |
| `OUT_OF_SCOPE_DOMAIN_CAPABILITY` | 7 | operative Bewerberverwaltung/ATS; Performance-Management; Career Counseling; Employee-Relations-Fallmanagement/Versand; vollständige Rechts-Compliance; Compensation/Payroll/Benefits-Administration; HRIS/ERP/Systemadministration/Persistenz |
| `FUTURE_DISCOVERY_CANDIDATE` | 3 | optionale Doku-/Diagramm-/Export-, Team-Workspace-, Integrationskandidaten – **nicht autorisiert** |

**Wichtig:** Nicht jede fehlende HR-Funktion ist ein Entwicklungsdefekt. Eine fehlende Payroll- oder Performance-Management-Funktion ist eine bewusste Produktgrenze von Target A, kein Fehler des lokalen HR-Assistenzprototyps. Vollständiges Register: [`HR_FUNCTIONAL_GAP_REGISTER.md`](HR_FUNCTIONAL_GAP_REGISTER.md).

## 5. Empfehlungen (Kurzfassung)

| Gruppe | Anzahl | Charakter |
| --- | ---: | --- |
| Target A Clarifications | 5 (`REC-01`–`REC-05`) | Dokumentations-/Kommunikations-/Qualitätsklärung innerhalb des genehmigten Target-A-Rahmens; keine automatische Produktänderung |
| Future Discovery Candidates | 3 (`REC-06`–`REC-08`) | Optionale Wave-D/E/F-Discovery-Kandidaten; jede benötigt separate Owner-Freigabe |
| Explicitly Out of Scope | 7 (`REC-09`–`REC-15`) | Ausdrücklich nicht Target A; keine Implementierung/Freigabe |

Vollständige Felder je Empfehlung: [`HR_FUNCTIONAL_RECOMMENDATIONS.md`](HR_FUNCTIONAL_RECOMMENDATIONS.md). Keine Kosten-/Aufwandsschätzungen ohne belastbare Grundlage.

## 6. Roadmap- und Governance-Abgleich

- **Wave A:** Repo-Baseline `PRODUCT_DEFINITION_COMPLETE / PENDING_VALIDATION`, `OWNER_ACCEPTANCE: PENDING_OWNER`; **unverändert**. Die neue Owner-Direktive referenziert `OD-HR-WAVE-A-ACCEPTANCE-01`; im Repository liegt keine formale lokale Bestätigung/neuer Commit vor, daher wird Wave A nicht als lokal bestätigt behauptet und nicht verändert (`OWNER_ACCEPTED_IF_VERIFIED = nicht bestätigt`).
- **Wave B–F:** unverändert `PLANNED_NOT_AUTHORIZED`; keine neue Domäne wird automatisch aufgenommen.
- **ROADMAP_RELATION:** alle 50 Mapping-Zeilen `REFERENCE_ONLY`; optionale Kandidaten in Gap-Register/Empfehlungen `DISCOVERY_CANDIDATE`; keine neue Entwicklungsarbeit autorisiert.
- **Owner-Entscheidungen:** OD-HR-01/05/12 `APPROVED`, 9 `PENDING_OWNER`; keine Änderung; keine neuen Entscheidungen im Namen des Owners.
- **R05:** unverändert `WAITING_FOR_OWNER`, 0/42, `UNASSIGNED`, Ziel `368672c941757c622619c4a97632d0237239af7d`; Wave-A-Acceptance/Domain-Mapping ersetzen R05 nicht.
- **Main/Release:** Main `5ad627ea…` (2.17.5) unverändert; kein Push/Merge/Release/Tag/Deployment; Feature bleibt `2.18.0`-Previewstand ohne Release-Freigabe.

## 7. Governance & Validierung

| Prüfung | Ergebnis |
| --- | --- |
| `DOMAIN_COUNT` | **PASS** — 7 (`HRD-01`–`HRD-07`); externe Orientierungsreferenz, kein verbindlicher Standard |
| `FEATURE_COUNT` | **PASS** — 24 inventarisiert; 24 gemappt; 0 unmapped; Klassifikation unverändert 14/2/1/1/3/3/0 |
| JSON-/Markdown-Konsistenz | **PASS** — Mapping-JSON gültig; 50 Mapping-Zeilen, 7 Domänen-Coverage, 17 Gaps, 15 Empfehlungen; Zählwerte konsistent; alle 24 Feature-IDs/Namen/Status mit Inventar abgeglichen; Coverage-Markdown enthält alle Mapping-Zeilen/Feature-IDs |
| Interne Links & Evidence-Referenzen | **PASS** — alle Evidence-Pfade in Mapping-JSON/Gaps existieren; alle relativen Markdown-Links gültig |
| Geschützte Bestandsartefakte | **PASS** — Feature-Inventar, Owner-Entscheidungen, Roadmap, Wave-A-Spec/Acceptance-Matrix/Report/Findings/Proposal unverändert gegenüber `50eea6ba…` |
| Audit/Report-Index | **PASS** — `report:index` aktualisiert; `npm run audit:check`: 969 Einträge, 0 findings, 0 orphans |
| `npm run release:check` | **PASS** — Version 2.18.0/Konsistenz, Footer, Changelog 48 Einträge |
| `npm run release:references` | **PASS** — keine neuen Link-/Referenzregressionen (`new: 0`) |
| `npm run release:verify` | **PASS 6/6** — version consistency, build metadata, release readiness, report index, reference integrity, SEO build artifacts (bestehende unveränderte `dist/`-Artefakte; kein neuer Build) |
| Secret-Scan | **PASS** — 0 Treffer in `docs/hr/product-roadmap/domain-mapping/**` |
| `git diff --check` | **PASS** — keine Whitespace-Fehler |
| Produkt-/Browser-Tests/Build | **NICHT AUSGEFÜHRT** — `BROWSER_TESTS: FORBIDDEN`, `PRODUCT_TESTS: FORBIDDEN`, `NEW_PRODUCT_BUILD: NOT_REQUIRED`; keine neue Testausführung/Build |
| Produkt-/RIS-/AWS-/Terraform-Änderungen | **0** — keine Produkt-/Backend-/RIS-/AWS-/Terraform-Datei geändert; keine neue Persistenz |
| Remote-/R05-Status | **PASS** — Remote-Referenzen unverändert; R05 `WAITING_FOR_OWNER` (0/42, `UNASSIGNED`, Ziel `368672c9…`); Main unverändert |
| Lokaler signierter Docs-only-Commit | nach Validierung erstellt; **kein Push**; exakter SHA im finalen Handoff |

## 8. Abschlussstatus

```text
TASK_ID: HR-FUNCTIONAL-DOMAIN-MAPPING-01
EXECUTION_MODE: DISCOVERY_AND_DOCUMENTATION_ONLY
BASELINE_BRANCH: docs/m-hr-product-roadmap-01
BASELINE_HEAD: 50eea6ba745d68e52cc36d117f0230c040a3eeb5
REFERENCE_DOMAINS: 7
FEATURES_INVENTORIED: 24
FEATURES_MAPPED: 24
FEATURES_UNMAPPED: 0
DIRECT_FUNCTIONAL_MAPPINGS: 6
INDIRECT_FUNCTIONAL_MAPPINGS: 31
CONCEPTUAL_OVERLAPS: 5
NO_CURRENT_SUPPORT: 8
NOT_VERIFIED: 0
TARGET_A_GAPS: 3
OUT_OF_SCOPE_CAPABILITIES: 7
FUTURE_DISCOVERY_CANDIDATES: 3
DOCUMENTATION_CLARIFICATIONS: 4
OWNER_DECISIONS_CHANGED: 0
PRODUCT_TARGET: A_LOCAL_HR_ASSISTANT
WAVE_A_STATUS: OWNER_ACCEPTED_IF_VERIFIED — Repo-Baseline: PENDING_OWNER / nicht lokal bestätigt; unverändert
WAVES_B_F: PLANNED_NOT_AUTHORIZED
PUSH_STATUS: NOT_AUTHORIZED
R05_STATUS: WAITING_FOR_OWNER
MAIN_STATUS: UNCHANGED
RELEASE_STATUS: NOT_AUTHORIZED
NEXT_ACTION: OWNER_REVIEW_OF_HR_FUNCTIONAL_DOMAIN_MAPPING
```

**STOP:** Keine Implementierung, kein Push, kein Merge, kein Release, kein Tag, kein Deployment; keine Produkt-/Browser-Tests oder neue Builds.
