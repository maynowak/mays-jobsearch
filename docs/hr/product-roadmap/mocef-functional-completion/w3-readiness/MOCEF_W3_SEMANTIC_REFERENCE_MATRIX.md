# MOCEF W3 Semantic Reference Matrix & MOCEF-GAP-05

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W3_AC: PROPOSED_NOT_EXECUTED`; keine Tests/Browser/Build. `MOCEF-GAP-05: OPEN`; keine Vertrags-/Validator-/Builder-Änderung.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-READINESS-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W3_IMPORT_READINESS` |
| Execution Mode | `DOCS_ONLY_DISCOVERY_AND_PLANNING` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `25e80cf6…` / Tree `709eb6c7…` |
| Read-only W2 Source | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da…` / Tree `7bdb042d…` |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` |
| W2 Reference Policy | `OPTION_A_WARN_AND_DISCLOSE` (Export; **keine automatische Importfreigabe**) |

## 1. Ausgangslage

`MOCEF-GAP-05` ist offen. Der v1-Validator prüft Envelope, Typen, Enums, Limits, `includedFields`-Übereinstimmung, Dataset-/Relationship-Existenz, `origin.sourceDatasetIds`, Visualization-Referenzen sowie die lokalen Prozess-/Deadline-Abhängigkeiten. Er prüft **nicht** alle content-internen IDs und Querverweise.

W2 erlaubt beim Export unter `OPTION_A_WARN_AND_DISCLOSE` bestimmte Teilpakete mit Content-Referenzlücken und warnt dafür nur bei `HR-REP.metrics[].sourceDatasetIds` (`collectHrMocefReferenceWarnings`). Diese Exportentscheidung ist **keine** Importfreigabe. W3 muss den Integritätsstatus für Content-Referenzen gesondert behandeln und darf referenzielle Lücken nicht als „vollständig geprüft“ ausgeben.

## 2. Referenzmatrix (aus `src/lib/mocef/hr/types.ts`, Fixtures und Validator abgeleitet)

Legende: `COVERED` = Validator prüft die referenzierte Existenz/Eindeutigkeit tatsächlich; `UNCOVERED` = Validator prüft diese Semantik nicht; `PARTIAL_HELPER` = W2-Helper warnt nur für `HR-REP.metrics[].sourceDatasetIds`; `NOT_VERIFIED` = keine ausreichende Quelle/Prüfung. Bei `targetType` wird „semantic assumption“ ausdrücklich markiert, wo der Vertrag keine explizite Referenzregel definiert.

| category | sourceDataset | referenceField | targetType | targetRequired | crossCategory | allowedWhenMissing | currentValidatorCoverage | proposedW3Handling |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Alle Kategorien | jedes Dataset | `origin.sourceDatasetIds[]` | `HrMocefDataset.datasetId` | optional (Feld optional; Einträge string) | ja | nein (V3 `hr_mocef_reference_missing`) | `COVERED` (Existenz in `datasets`; Unique innerhalb Feld) | V3 `VALID`; W2-Export filtert zusätzlich auf ausgewählte IDs |
| Top-Level | Dokument | `relationships[].fromDatasetId` / `toDatasetId` | `HrMocefDataset.datasetId` | ja (Pflichtfelder) | ja | nein (V3) | `COVERED` (Existenz/ID) | V3 `VALID`; keine automatische Ergänzung |
| Top-Level | `visualizationContext` | `nodes[].datasetId` | `HrMocefDataset.datasetId` | optional | ja | nein (V3) | `COVERED` | V3 `VALID`; Kontext bleibt read-only |
| Top-Level | `visualizationContext` | `edges[].fromNodeId` / `toNodeId` | `nodes[].nodeId` | ja | nein (gleicher Kontext) | nein (V3) | `COVERED` (Node-Existenz) | V3 `VALID` |
| Alle Kategorien | jedes Dataset | `origin.sourceRevision`, `origin.contentHash` | Provenienz-Metadaten (String) | optional | n/a | n/a | `NOT_VERIFIED` (nur String-Länge; keine Hash-/Quellprüfung) | Nicht als verifiziert anzeigen; W3-Status `NOT_FULLY_VERIFIED`/nicht behauptet |
| `HR-JOB` | HR-JOB-Dataset | keine strukturierten Referenzfelder (nur Freitext) | – | – | – | – | n/a | Keine strukturierte Semantikprüfung; Freitext bleibt untrusted/inert |
| `HR-NW` | HR-NW-Dataset | keine strukturierten Referenzfelder (nur Findings/Freitext) | – | – | – | – | n/a | Keine strukturierte Semantikprüfung |
| `HR-PROC` | HR-PROC-Dataset | `steps[].id` (Eindeutigkeit) | Prozess-Step-ID | ja | nein | nein (V3 `hr_mocef_duplicate`) | `COVERED` | V3 `VALID` |
| `HR-PROC` | HR-PROC-Dataset | `steps[].dependsOn[]` | `steps[].id` (gleiches Dataset) | optionales Array | nein | nein (V3 `hr_mocef_reference_missing`) | `COVERED` | V3 `VALID` |
| `HR-DEAD` | HR-DEAD-Dataset | `activities[].id` (Eindeutigkeit) | Deadline-Activity-ID | ja | nein | nein (V3 `hr_mocef_duplicate`) | `COVERED` | V3 `VALID` |
| `HR-DEAD` | HR-DEAD-Dataset | `activities[].dependsOnActivityIds[]` | `activities[].id` (gleiches Dataset) | optionales Array | nein | nein (V3 `hr_mocef_reference_missing`) | `COVERED` | V3 `VALID` |
| `HR-DEAD` | HR-DEAD-Dataset | `activities[].stepId` | HR-PROC-Step-ID (semantic assumption; Fixture `step-intake` verweist auf `dataset-process-01`) | ja (Pflichtstring) | ja | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` (nur nichtleerer String ≤200) | Policy-Entscheidung W3-02: bei HR-PROC-Auswahl prüfen; sonst `WARNING`/`NOT_FULLY_VERIFIED`; kein Auto-Add |
| `HR-INT` | HR-INT-Dataset | `agendaItems[].id` (Eindeutigkeit) | Agenda-ID | ja | nein | n/a | `UNCOVERED` (keine Duplicate-Prüfung) | Semantische ID-Prüfung gemäß W3-02; sonst `NOT_FULLY_VERIFIED` |
| `HR-INT` | HR-INT-Dataset | `agendaItems[].questionIds[]` | `questions[].id` (semantic assumption, gleiches Dataset) | optionales Array | nein | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` | Policy-Entscheidung W3-02; bis dahin `WARNING`/`NOT_FULLY_VERIFIED` |
| `HR-INT` | HR-INT-Dataset | `questions[].id` (Eindeutigkeit) | Question-ID | ja | nein | n/a | `UNCOVERED` | Semantische ID-Prüfung gemäß W3-02; sonst `NOT_FULLY_VERIFIED` |
| `HR-INT` | HR-INT-Dataset | `questions[].requirementId` (optional) | HR-REQ-Requirement-ID (semantic assumption; Cross-Category) | optional | ja | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` | Policy-Entscheidung W3-02; bei HR-REQ-Auswahl prüfen; sonst `WARNING`/`NOT_FULLY_VERIFIED` |
| `HR-INT` | HR-INT-Dataset | `safetyWarnings[].id` (Eindeutigkeit) | Safety-Warning-ID | ja | nein | n/a | `UNCOVERED` | Semantische ID-Prüfung gemäß W3-02 |
| `HR-INT` | HR-INT-Dataset | `safetyWarnings[].requirementId` | HR-REQ-Requirement-ID (semantic assumption; Cross-Category) | ja (Pflichtstring) | ja | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` | Policy-Entscheidung W3-02; sonst `WARNING`/`NOT_FULLY_VERIFIED` |
| `HR-REQ` | HR-REQ-Dataset | `requirements[].id` (Eindeutigkeit) | Requirement-ID | ja | nein | n/a | `UNCOVERED` | Semantische ID-Prüfung gemäß W3-02 |
| `HR-REQ` | HR-REQ-Dataset | `issues[].id` (Eindeutigkeit) | Issue-ID | ja | nein | n/a | `UNCOVERED` | Semantische ID-Prüfung gemäß W3-02 |
| `HR-REQ` | HR-REQ-Dataset | `issues[].affectedRequirementIds[]` | `requirements[].id` (semantic assumption; gleiche Kategorie) | optionales Array | nein | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` | Policy-Entscheidung W3-02; sonst `WARNING`/`NOT_FULLY_VERIFIED` |
| `HR-REQ` | HR-REQ-Dataset | `reviewedIssueIds[]` | HR-REQ-Issue-ID (name-based; nicht schema-erzwungen) | optional | nein | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` | Nicht ohne geklärte Semantik als verifiziert darstellen (`NOT_FULLY_VERIFIED`) |
| `HR-REQ` | HR-REQ-Dataset | `reviewedSafetyRequirementIds[]` | `UNSPECIFIED_TARGET` (Name nennt Safety Requirements; kein dokumentierter Target-Typ im v1-Schema) | optional | unbekannt | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` | `NOT_FULLY_VERIFIED`, keine neue Semantikdefinition ohne Owner-Entscheidung |
| `HR-APP` | HR-APP-Dataset | `stages[].id` (Eindeutigkeit) | Approval-Stage-ID | ja | nein | n/a | `UNCOVERED` | Semantische ID-Prüfung gemäß W3-02 |
| `HR-APP` | HR-APP-Dataset | `stages[].dependsOnStageIds[]` | `stages[].id` (semantic assumption, gleiches Dataset) | optionales Array | nein | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` | Policy-Entscheidung W3-02; sonst `WARNING`/`NOT_FULLY_VERIFIED` |
| `HR-APP` | HR-APP-Dataset | `stages[].sourceStepId` | HR-PROC-Step-ID (semantic assumption; Fixture `step-intake`) | ja (Pflichtstring) | ja | UNSPECIFIED; V3 prüft nicht | `UNCOVERED` | Policy-Entscheidung W3-02; sonst `WARNING`/`NOT_FULLY_VERIFIED` |
| `HR-COM` | HR-COM-Dataset | `templates[].templateId` (Eindeutigkeit/Allowlist) | Template-ID | ja (Pflichtstring) | nein | n/a | `UNCOVERED` (nur nichtleerer String ≤100; keine Template-Allowlist im HR-Vertrag) | Semantische ID-/Allowlist-Frage in W3-02 klären; bis dahin `NOT_FULLY_VERIFIED` |
| `HR-COM` | HR-COM-Dataset | `templates[].placeholderValues` | Key→String-Daten (keine Referenz) | optionales Objekt | n/a | n/a | Typ/String-Länge geprüft | Als sensible Daten behandeln; keine Referenz-/Integritätsbehauptung, keine automatische Redaktion |
| `HR-REP` | HR-REP-Dataset | `metrics[].id` (Eindeutigkeit) | Metric-ID | ja | nein | n/a | `UNCOVERED` | Semantische ID-Prüfung gemäß W3-02 |
| `HR-REP` | HR-REP-Dataset | `metrics[].sourceDatasetIds[]` | `HrMocefDataset.datasetId` | ja (Array-Feld) | ja | W2-Export: YES mit OPTION_A-Warnung; V3 prüft nicht | `PARTIAL_HELPER` (`collectHrMocefReferenceWarnings`; Validator `UNCOVERED`) | Gemäß W3-02: OPTION_A = `WARNING`/`NOT_FULLY_VERIFIED`; strikte Policy = `INVALID`; kein Auto-Add |

**Nicht als Referenzfelder erfunden:** `HrJobContent`, `HrNewWorkContent`, `HrCommunicationContent`-Freitexte, `sourceField`-Enums, `documentContext`/`aiTransportContext` enthalten keine zusätzlichen strukturierten Content-Referenzen; Freitext wird nicht auf IDs durchsucht. `relationships` und `origin.sourceDatasetIds` sind Top-Level-Referenzen und nicht Teil der Content-Lücke.

## 3. Abdeckungszusammenfassung

- **Vollständig durch V3 abgedeckt:** `origin.sourceDatasetIds`, `relationships`-Endpunkte, `visualizationContext`-Dataset-/Node-Referenzen, `HR-PROC`-Step-IDs/`dependsOn`, `HR-DEAD`-Activity-IDs/`dependsOnActivityIds`.
- **Teilweise (nur Export-Warnung):** `HR-REP.metrics[].sourceDatasetIds` (`collectHrMocefReferenceWarnings`); V3 akzeptiert Lücken weiterhin.
- **Nicht abgedeckt (`MOCEF-GAP-05`):** Content-Referenzen und ID-Eindeutigkeiten in `HR-REQ`, `HR-INT`, `HR-DEAD.stepId`, `HR-APP`, `HR-COM.templateId`, `HR-REP.metrics[].id`; Provenienz `contentHash` nicht verifiziert.
- **Keine vollständige semantische Integritätsbehauptung:** Ein erfolgreicher `validateHrMocefExchange`-Lauf bedeutet nicht, dass alle Content-Referenzen geprüft sind.

## 4. Owner-Entscheidungsoptionen für W3 (OD-HR-MOCEF-W3-02)

| Option | Beschreibung | Sicherheit | Kompatibilität | Aufwand | W4-Auswirkung | Bewertung |
| --- | --- | --- | --- | --- | --- | --- |
| **A — Warning only** | Bekannte Content-Referenzlücken werden nur angezeigt (W2-OPTION_A-Stil), keine Vollständigkeitsbehauptung. | Niedrig–mittel: Lücken bleiben sichtbar, aber nicht blockierend. | Hoch für W2-Exportdateien. | Niedrig (Helper erweitern/ergänzen). | W4 kann nicht auf „geprüft“ aufbauen; zusätzliche W4-Prüfung nötig. | Als Minimal-Lesbarkeit möglich, aber für W3-Integritätsstatus allein zu schwach. |
| **B — Strict import-preview validation** | Jede verletzte bekannte Content-Referenz/ID-Regel führt zu `INVALID`; technische Read-only-Vorschau ggf. weiter sichtbar, aber kein „gültig“. | Hoch für definierte Regeln; Unbekanntes bleibt außerhalb der Regeln. | Mittel: Teilpakete aus W2 mit Lücken werden als ungültig markiert. | Mittel–hoch (vollständige Taxonomie/Tests). | Gute Basis für W4, sofern Semantik vollständig geklärt. | Sicher, aber ohne vollständige Taxonomie droht Scheinpräzision. |
| **C — Limited import policy** | Nur eindeutig definierte Referenztypen (V3-abgedeckte Top-Level-/In-Prozess-/Deadline-Referenzen) gelten als `VALID`; bekannte, nicht abgedeckte Content-Referenzen werden `WARNING`/`NOT_FULLY_VERIFIED`; keine Integritätsbehauptung. | Mittel: klare Trennung zwischen geprüft und ungeprüft; keine falsche Sicherheit. | Hoch für reine W3-Lesevorschau; W2-Teilpakete bleiben lesbar. | Mittel (Statusmodell + partielle Analyzer). | W4 bleibt blockiert, bis strenge Policy/Hardening separat beschlossen ist. | **Empfehlung für W3-Lesevorschau:** transparent und kompatibel, solange W4 nicht als geprüft gilt. |
| **D — Separate reference-hardening wave** | W3-Implementierung wartet auf gesonderte semantische Referenzprüfung/Härtung; W3 bleibt vorerst Readiness/Planung. | Höchste Klarheit vor Implementierung. | Verzögert W3; keine W2-Teilpaketvorschau vor Entscheidung. | Hoch/zeitlich getrennt (eigene Wave). | W4 erhält später definierte Grundlage. | Sicher, wenn Owner zuerst vollständige Taxonomie/Härtung will; verzögert W3-Read-only-Nutzen. |

**Empfehlung der Readiness:** **Option C (Limited import policy)** für die reine W3-Read-only-Vorschau: V3-abgedeckte Referenzen dürfen als `VALID` gelten; bekannte, nicht abgedeckte Content-Referenzen und ID-/Allowlist-Fragen werden als `WARNING`/`NOT_FULLY_VERIFIED` angezeigt, nicht als geprüfte Integrität. W4-Apply bleibt unabhängig davon blockiert, bis eine separate Härtung/Policy (Option B oder D) beschlossen ist. Keine automatische Änderung von Vertrag, Builder oder Validator; `MOCEF-GAP-05` bleibt bis zur Owner-Entscheidung offen.

**Status:** `MOCEF_GAP_05_OWNER_OPTIONS_DEFINED` (Dokumentation); `OD-HR-MOCEF-W3-02: PENDING_OWNER`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`.
