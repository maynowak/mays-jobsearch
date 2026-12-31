# MOCEF W1 Implementation Specification

> **Privacy API Clarification (W2-Approval, 2026-12-31):** Die aktuelle W1-Spezifikation verwendet für HR-COM die Selection-Option `includeSensitiveValues: true` (Default `false`). `HR-COM.templates[].placeholderValues` werden standardmäßig ausgeschlossen und nur nach expliziter Auswahl dieser Option in der Selection übernommen. Die frühere Formulierung „explizite Feldauswahl“ war mit dem verschachtelten Schema nicht präzise; sie bleibt als historischer Wortlaut in Abschnitt 9 aufbewahrt. Keine Code-/API-Änderung.

> **W1 Follow-up (2026-12-31):** `OD-HR-MOCEF-W1-01` implementation was subsequently authorized and completed on `feature/jm-mocef-w1-export-builder-01` at `40e77d7780566a1db816dddda30c4141f247cefe`; `OD-HR-MOCEF-W1-ACCEPTANCE` is **`APPROVED_WITH_RESIDUALS`** (`ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`; W1-AC 11 SUPPORTED / 1 PARTIAL `W1-AC-09` / 0 UNSUPPORTED; findings/residuals preserved; W2–W5 `NOT_AUTHORIZED`). Historical content below remains preserved. Current record: [MOCEF_W1_OWNER_ACCEPTANCE_RECONCILIATION.md](MOCEF_W1_OWNER_ACCEPTANCE_RECONCILIATION.md).

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-08` is **`APPROVED`** (`APPROVED_SCOPE_REFINEMENT`; contract remains `DRAFT_UNPUBLISHED`); `OD-HR-MOCEF-FC-01` Option A is **`APPROVED`** as the phased in-memory development strategy; `OD-HR-MOCEF-W1-01` remains **`PENDING_OWNER`** and W1 implementation is **`NOT_AUTHORIZED`**; W2–W5 implementation is **`NOT_AUTHORIZED`**; W6 is `FUTURE_DISCOVERY_ONLY`. Historical discovery/proposal content below remains preserved as a snapshot. Current record: [MOCEF_SCOPE_APPROVAL_RECONCILIATION.md](MOCEF_SCOPE_APPROVAL_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-MOCEF-FC-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `OWNER_DECISION_AND_W1_READINESS` |
| Execution Mode | `DOCS_ONLY` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `7046a8d40b5dabed607afc5978771a2f1d675c8a` · Tree `631f54c5e32c1dd4d4b4262471fbaebe8cdb874f` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| Analysierte Produktquelle | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` · Tree `a1faad6cd06c2a2cb8806877165638c141660cae` — ausschließlich lesend |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Produktziel | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Governance | `MOCEF_DISCOVERY: COMPLETE` · `MOCEF_PRODUCT_EXCHANGE: NOT_OPERATIONAL` · `OD-HR-08: APPROVED_SCOPE_REFINEMENT` · `OD-HR-MOCEF-FC-01: APPROVED_OPTION_A` · `OD-HR-MOCEF-W1-01: PENDING_OWNER` · `W1_IMPLEMENTATION: NOT_AUTHORIZED` · `W2–W5: NOT_AUTHORIZED` · `W6: FUTURE_DISCOVERY_ONLY` · `HR_PERSISTENCE: NOT_AUTHORIZED` · `R05: WAITING_FOR_OWNER` |
| Grenzen | Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-/AI-Änderung; keine Tests/Browser-/AI-Ausführung; keine automatische Owner-Genehmigung; kein Push/PR/Merge/Release/Deployment. |

## 1. Status und Scope

**W1 – HR Export Builder / Selection Projection** · `workpackageId: M-HR-MOCEF-W1-EXPORT-BUILDER-01` · **`implementationAuthorized: false`**.

W1 ist eine **reine, deterministische In-Memory-Bibliotheksfunktion**. Sie projiziert eine explizite Auswahl aus dem bestehenden `HrWorkspaceReadModel` auf ein gültiges `HrMocefExchangeV1`, filtert Top-Level-Referenzen/Relationships auf ausgewählte Endpunkte, ordnet Datasets/Felder/Relationships kanonisch und validiert das Ergebnis mit `validateHrMocefExchange`. Die bestehenden Vertrags-/Validator-/Serializer-/Read-Model-/UI-Komponenten werden wiederverwendet; es entsteht keine zweite MOCEF-Architektur.

**Nicht Bestandteil von W1:** UI-Download, Import, Import-Apply, Persistenz, Career-/CV-Speicherung, neue Backend-APIs, externe KI, RIS-Erweiterungen, Deployment, Dokument-/Diagramm-/AI-Adapter. W2–W6 bleiben separat unautorisiert.

## 2. Lesende Quellcode- und Vertragsanalyse

| Untersuchungspunkt | Befund in der Produktquelle `a88c2f7` | W1-Folge |
| --- | --- | --- |
| Vorhandenes HR-Read-Model | `src/lib/hrWorkspaceData.ts` exportiert `HrWorkspaceReadModel { datasets; relationships }` und `buildHrWorkspaceReadModel(snapshot)`. Datasets werden aus Job-/Requirements-/Interview-/Prozess-/Kommunikations-Snapshots memoisiert; Relationships werden aus `origin.sourceDatasetIds` abgeleitet. | W1 nimmt das Read-Model als unveränderliche Eingabe; kein Zugriff auf Snapshots/Shell-State; keine Persistenz. |
| Aktuelle Kategorie-/Feldauswahl | `HrDataWorkspace.tsx` hält `selectedCategories`, `selectedDatasetIds`, `selectedFields` als internen React-State; Auswahl ist nicht nach außen exportiert und nur Preview. | W1 definiert eine explizite, UI-unabhängige Selektionsstruktur; W2 wird die UI-Auswahl später anbinden. Keine UI-Änderung in W1. |
| Bestehende Typen/Schemas | `src/lib/mocef/hr/types.ts`: `HR_MOCEF_CATEGORIES` (9), `HR_MOCEF_FORMAT`, `HR_MOCEF_SCHEMA_VERSION = 1`, Limits (1 MiB, 250 Datasets, 500 Relationships, 500 Items, 50.000 Zeichen), Datensatz-/Origin-/Relationship-Typen. JSON-Schema und Registry bleiben Draft/unpubliziert. | Typen/Schema unverändert wiederverwenden; keine Format-/Version-/Registry-Änderung oder Publikation. |
| Bestehende Serializer | `src/lib/mocef/hr/serializer.ts` nutzt `stableStringify` (JSON/serializer.ts) und erzeugt JSON/Markdown; 1-MiB-Grenze. | W1 implementiert keinen Serializer; gibt validiertes `HrMocefExchangeV1` zurück; Tests nutzen existing `serializeHrMocefJson`/`serializeHrMocefMarkdown`. |
| Validierungsanforderungen | `validator.ts`: Allowlist/Content-Keys, `includedFields` exakt gleich Content-Keys, Format/Version/sourceSystem, `supportedCategories` nichtleer und each dataset category enthalten, eindeutige Dataset-/Relationship-IDs, `origin.sourceDatasetIds` müssen in Output-Datasets existieren, Relationship-Endpunkte müssen existieren, Category-spezifische Keys/Enums/Datums-/Zahlen-/Referenzregeln. | W1 muss vor Rückgabe `validateHrMocefExchange` aufrufen; Selection/Referenzfilterung muss diese Invarianten erfüllen; Validator bleibt unverändert. |
| Leere Kategorien/Quellen | Read-Model erzeugt Datasets nur bei verfügbaren Quellen (HR-REQ/INT/PROC/DEAD/APP/COM bedingt; HR-NW auch bei leerem Job mit `missingData`). `HrDataWorkspace` zeigt leere Kategorien mit Empty-State und erzeugt keine Beispieldatensätze. | W1 erfindet keine Datasets/leeren Kategorien; selektiert nur vorhandene Datasets; leere Auswahl ist Fehler; Kategorien ohne Datasets werden ausgelassen. |
| Kategorieübergreifende Referenzen | `origin.sourceDatasetIds` und `relationships` können auf nicht ausgewählte Quellen zeigen; Validator verlangt gültige Endpunkte in Output-Datasets. | W1 filtert `origin.sourceDatasetIds` auf ausgewählte Dataset-IDs (omit wenn leer) und Relationships nur mit beiden Endpunkten; Content-Felder werden nicht umgeschrieben (dokumentierte Gap-05-Grenze). |
| Stabile IDs/Reihenfolge | Read-Model-Reihenfolge entsteht aus Snapshot-Generierung; Selection-/Objekt-Reihenfolge kann variieren. `strict` Validator prüft keine Sortierung. | W1 normalisiert: Datasets nach Kategorie-Rang (`HR_MOCEF_CATEGORIES`) + `datasetId`; Felder lexikalisch; Relationships nach `relationshipId`; `supportedCategories` in Kategorie-Rang; `exchangeId`/`generatedAt` ausschließlich von Caller; keine Uhr/Zufall im Builder. |
| Sensible/synthetische Inhalte | Read-Model setzt `origin.kind` (`synthetic`/`user-authored`/`derived`) und `sensitivity` (`synthetic`/`internal`/`personal`/`sensitive`); `HR-COM` enthält verschachtelte `templates[].placeholderValues` (potenziell personal). | W1 übernimmt `origin`/`sensitivity` unverändert; keine implizite Feldauswahl; `HR-COM.templates[].placeholderValues` standardmäßig ausgeschlossen und nur bei expliziter Selection-Option `includeSensitiveValues: true` enthalten; keine Redaktion/keine Umbenennung; keine Tokens/Contexts. |
| Bestehende Tests/Wiederverwendung | `validator.test.ts` (7 Fälle statisch), `hrWorkspaceData.test.ts` (3 Fälle), `HrWorkspaceNavigation.test.tsx` (Datenbereich/Preview/Reset); keine HR-Export-Builder-Tests; nichts in diesem Auftrag neu ausgeführt. | W1 erhält neue reine Unit-Tests (Vorschlag W1-UT-01..12); bestehende Tests bleiben gültig; keine Produkt-/Browser-Tests in W1. |

## 3. W1-Spezifikation (YAML-Kurzvertrag)

```yaml
workpackageId: M-HR-MOCEF-W1-EXPORT-BUILDER-01
filesExpected:
- 'NEW: src/lib/mocef/hr/exportSelection.ts — selection types/helpers/validation (pure, no React/storage)'
- 'NEW: src/lib/mocef/hr/exportBuilder.ts — pure read-model/selection projection + document builder'
- 'NEW: src/lib/mocef/hr/exportBuilder.test.ts — proposed unit tests (synthetic fixtures only)'
- 'UNCHANGED-REUSE: src/lib/mocef/hr/types.ts, validator.ts, serializer.ts, fixtures.ts'
- 'UNCHANGED-REUSE: src/lib/hrWorkspaceData.ts (input shape only; no behavior change expected)'
- 'UNCHANGED-REUSE: src/components/HrDataWorkspace.tsx (no UI/state change in W1)'
- 'FORBIDDEN: UI/download/import/apply/persistence/backend/RIS/AWS/Terraform/external-AI/CV-storage files'
existingComponents:
- 'HrWorkspaceReadModel { datasets: HrMocefDataset[]; relationships: HrMocefRelationship[] } from src/lib/hrWorkspaceData.ts'
- HR_MOCEF_CATEGORIES (9), HR_MOCEF_FORMAT, HR_MOCEF_SCHEMA_VERSION, limits and dataset/origin/relationship types from src/lib/mocef/hr/types.ts
- validateHrMocefExchange + HrMocefContractError from src/lib/mocef/hr/validator.ts
- serializeHrMocefJson/serializeHrMocefMarkdown + stableStringify from src/lib/mocef/hr/serializer.ts / src/lib/mocef/serializer.ts
- SYNTHETIC_HR_MOCEF_EXCHANGE_V1 fixture and existing validator/read-model/navigation tests
- Current HrDataWorkspace selection state (selectedCategories/selectedDatasetIds/selectedFields) as behavioral reference only; not changed in
  W1
reuseStrategy:
- Reuse HrMocefExchangeV1/HR_MOCEF_CATEGORIES/limits unchanged; do not add a second HR exchange format or extend Career/Application MOCEF types.
- Reuse validateHrMocefExchange as mandatory output gate; do not duplicate its key/type/enum/relationship validation rules in a parallel validator.
- Reuse stableStringify/serializeHrMocef* unchanged; W1 returns a validated HrMocefExchangeV1 object and tests call existing serializers; no new
  serializer.
- Reuse buildHrWorkspaceReadModel as the only dataset/relationship source; do not read or mutate HrWorkspaceShell state.
- Keep selection input explicit and UI-independent; W2 is responsible for lifting/adapting HrDataWorkspace UI state and download UI.
- Keep all changes in two small pure library files plus one proposed test file; do not modify existing contract/serializer/validator/read-model/UI
  behavior.
newAdapterResponsibilities:
- 'exportSelection.ts: define HrMocefExportSelectionItem/HrMocefExportSelection/HrMocefBuildMetadata/structural read-model input types (typo-free
  names), validate selection syntax/IDs/fields/duplicates, reject empty/invalid selection with HrMocefContractError.'
- 'exportBuilder.ts: project only selected datasets and selected fields, filter top-level origin/relationship references to selected endpoints,
  derive supportedCategories/canonical ordering, build envelope, call validateHrMocefExchange, return validated document without mutating input.'
- 'exportBuilder.test.ts: prove single/multi/all-nine/field/empty/invalid/determinism/validator/reference/privacy/immutability/no-side-effect
  behavior using synthetic data; no tests executed in this readiness task.'
inputContract: "buildHrMocefExchange(\n  readModel: { datasets: readonly HrMocefDataset[]; relationships: readonly HrMocefRelationship[] },\n\
  \  selection: { datasets: readonly { datasetId: string; fields: readonly string[] }[] },\n  metadata: { exchangeId: string; generatedAt: string;\
  \ sourceVersion?: string }\n): HrMocefExchangeV1\n\n- readModel must be the current buildHrWorkspaceReadModel result (or structurally identical\
  \ clone); read-only, never mutated.\n- selection.datasets is explicit: one entry per selected dataset; at least one dataset; each fields array\
  \ non-empty, unique, and a subset of that dataset's includedFields/content keys. No implicit select-all or default fields.\n- metadata is caller-supplied\
  \ (pure builder; no Date.now/random/external state): exchangeId non-empty; generatedAt valid ISO date-time with explicit offset; sourceVersion\
  \ optional; builder validates through existing validator.\n- No optional documentContext/visualizationContext/aiTransportContext generation\
  \ in W1; contexts remain omitted (future separate scope). No UI/selector component input in W1."
outputContract: "Validated HrMocefExchangeV1:\n- format: \"mays.hr-workspace-exchange\"; schemaVersion: 1; sourceSystem: \"mays-jobsearch\";\n\
  \  exchangeId/generatedAt/sourceVersion from validated metadata; supportedCategories = unique categories present in selected datasets in HR_MOCEF_CATEGORIES\
  \ order.\n- datasets: only selected datasets; canonical order (HR_MOCEF_CATEGORIES rank, then datasetId lexical); clone only metadata fields\
  \ datasetId/category/title/origin/sensitivity/includedFields/missingData; content only selected own fields.\n- includedFields: sorted unique\
  \ selected fields, exactly equal to projected content keys; content values copied unchanged from read model; no new/invented fields, no placeholders,\
  \ no synthetic datasets for empty categories.\n- origin: preserve kind/module/sourceRevision/contentHash; sourceDatasetIds filtered to selected\
  \ dataset IDs (omit property if none); never relabel synthetic/user-authored/derived.\n- sensitivity: preserved verbatim; no automatic downgrade/redaction\
  \ in W1.\n- relationships: only both endpoints selected; cloned; sorted by relationshipId lexical; no invented relationships.\n- optional contexts\
  \ absent; no serialization/download/storage/network/UI in W1; existing serializer must accept output (stableStringify deterministic)."
validationRules:
- 'Selection: at least one dataset; dataset IDs unique and present in readModel.datasets; each selected dataset has >=1 field; field names unique
  and present in dataset.includedFields and as own content key; no duplicate field entries; fields <= contract max per dataset (validator limit
  100).'
- 'Read-model shape: reject missing/invalid datasets array, duplicate datasetId, unknown category, duplicate/invalid relationships, or malformed
  metadata via structured error or existing validator (fail-closed, no partial output).'
- 'Reference integrity: supportedCategories includes exactly every selected dataset category and must be non-empty; origin.sourceDatasetIds filtered
  to selected dataset endpoints; relationships only when both fromDatasetId/toDatasetId selected; all remaining refs must pass validateHrMocefExchange;
  content-level nested refs are never rewritten and remain subject to existing v1 validation/Gap 05.'
- 'Output: call validateHrMocefExchange(document) before returning; propagate HrMocefContractError code/path; enforce 1 MiB serialized limit via
  existing serializer when tests serialize; no second validator.'
- 'Canonical ordering: datasets by HR_MOCEF_CATEGORIES rank then datasetId; fields sorted lexically; relationships sorted by relationshipId; supportedCategories
  in category rank order; no reliance on caller object/DOM/insertion order beyond explicit arrays.'
- 'Immutability/purity: no mutation of readModel/selection/metadata; no clock/random/global/context/network/storage; same inputs => same document
  and same stable serialized JSON.'
errorHandling:
  errorType: Reuse HrMocefContractError (code, message, path) from src/lib/mocef/hr/types.ts; no new error hierarchy; no raw user content in messages.
  codes:
  - code: hr_mocef_selection_empty
    condition: selection.datasets is empty/missing/not an array
    path: $.selection.datasets
  - code: hr_mocef_selection_dataset_unknown
    condition: selected datasetId is not in readModel.datasets
    path: $.selection.datasets[i].datasetId
  - code: hr_mocef_selection_dataset_duplicate
    condition: same datasetId selected more than once
    path: $.selection.datasets[i].datasetId
  - code: hr_mocef_selection_fields_empty
    condition: selected dataset has missing/empty fields array
    path: $.selection.datasets[i].fields
  - code: hr_mocef_selection_field_unknown
    condition: field is not in dataset.includedFields or own content key
    path: $.selection.datasets[i].fields[j]
  - code: hr_mocef_selection_field_duplicate
    condition: same field selected more than once for a dataset
    path: $.selection.datasets[i].fields[j]
  behavior: Fail-closed, return no partial document, never mutate input; metadata/category/relationship/origin errors from validateHrMocefExchange
    retain its stable code/path. Errors are library-level only; W2/W3 later own UI translation/logging without content leakage.
privacyRules:
- 'No implicit dataset or field selection: unlisted fields/datasets never appear; explicit selection is the opt-in boundary (privacy-safe default).'
- 'HR-COM templates[].placeholderValues is excluded by default; selected templates include nested placeholderValues only when the selection item
  explicitly sets includeSensitiveValues: true; this option is bound to the selected HR-COM templates field and is never enabled implicitly. W1
  does not add, merge, infer or redact placeholder values.'
- Preserve origin.kind and sensitivity verbatim; synthetic fixtures remain synthetic and are never relabeled user-authored; derived remains derived.
- No owner/account/auth/consent/token/credential fields added; no logging/console output of content; no AI prompt/instructions/endpoints generated;
  aiTransportContext omitted.
- No persistence, storage, network/API, external AI or telemetry; all work is pure in-memory projection; no W2/W6 behavior.
- Redaction/masking and UI privacy warnings remain future W2/owner policy (MOCEF-GAP-06); W1 only guarantees omission-by-explicit-selection, explicit
  includeSensitiveValues for nested HR-COM placeholderValues, and truthful provenance/sensitivity.
unitTestsProposed:
- W1-UT-01 single selected category projects only that dataset/fields; output validates and serializes deterministically
- W1-UT-02 multiple selected categories projects selected datasets and relationships only; supportedCategories is exact and canonical
- W1-UT-03 all nine categories selection (synthetic fully populated read model) keeps 9 categories, canonical order, validators pass
- 'W1-UT-04 field projection: only explicit fields copied; includedFields equals content keys; unselected fields absent'
- W1-UT-05 empty selection, empty fields, unknown/duplicate dataset, unknown/duplicate field rejected with stable codes and no partial doc
- W1-UT-06 origin.sourceDatasetIds filtered to selected endpoints; relationships with unselected endpoint omitted; no dangling top-level refs
- 'W1-UT-07 deterministic canonical ordering: dataset/field/relationship array order independent of caller ordering; fixed metadata => identical
  output/JSON'
- 'W1-UT-08 validator compatibility: output from valid selections passes validateHrMocefExchange; invalid metadata/shape fails via HrMocefContractError'
- 'W1-UT-09 privacy: HR-COM placeholderValues absent unless includeSensitiveValues: true; sensitivity/origin preserved; synthetic never relabeled'
- 'W1-UT-10 immutability/no side effects: input readModel/selection/metadata unchanged; no fetch/storage/Date/random/console; no optional contexts
  added'
- 'W1-UT-11 empty category/missing source behavior: no synthetic dataset is invented; category omitted; selecting unknown dataset fails'
- 'W1-UT-12 full fixture cross-check: output can be serialized to JSON/Markdown and re-parsed with existing HR parser/validator (synthetic only)'
acceptanceCriteria:
- 'W1-AC-01: single selected category yields a valid HrMocefExchangeV1 with only selected dataset/fields (case/category covered by W1-UT-01)'
- 'W1-AC-02: multiple selected categories yield only selected datasets/fields and valid relationships (W1-UT-02)'
- 'W1-AC-03: all nine categories can be projected in canonical order with truthful supportedCategories (W1-UT-03)'
- 'W1-AC-04: field selection is explicit; includedFields equals content keys; unselected fields absent (W1-UT-04)'
- 'W1-AC-05: empty selection fails closed with structured error and no document (W1-UT-05)'
- 'W1-AC-06: invalid selection (unknown/duplicate dataset/field, invalid metadata) fails closed with stable code/path and no mutation (W1-UT-05/08)'
- 'W1-AC-07: deterministic serialization/canonical order independent of caller order; no clock/random in builder (W1-UT-07)'
- 'W1-AC-08: validator compatibility: every valid output passes validateHrMocefExchange; parse/serialize via existing HR serializer/parser succeeds
  on synthetic cases (W1-UT-08/12)'
- 'W1-AC-09: reference integrity: origins/relationships filtered to selected endpoints; no dangling top-level refs; content-level refs unchanged
  (W1-UT-06)'
- 'W1-AC-10: privacy defaults: no implicit datasets/fields; HR-COM templates[].placeholderValues only with explicit includeSensitiveValues: true;
  origin/sensitivity preserved; no credentials/contexts (W1-UT-09)'
- 'W1-AC-11: pure/in-memory: no input mutation, no HR state/UI change, no persistence, no requests, no external AI, no telemetry (W1-UT-10)'
- 'W1-AC-12: scope integrity: only W1 library/test files; existing contract/validator/serializer/read-model/UI unchanged; no fabricated datasets
  for empty categories (W1-UT-11/12)'
dependencies:
- OD-HR-08 — APPROVED_SCOPE_REFINEMENT (2026-12-31; contract remains DRAFT_UNPUBLISHED; internal deterministic in-memory library functions allowed
  only for separately authorized waves)
- OD-HR-MOCEF-FC-01 — APPROVED_OPTION_A (2026-12-31; development strategy only; W1–W5 remain separately authorization-gated)
- OD-HR-MOCEF-W1-01 — PENDING_OWNER in historical snapshot; subsequently APPROVED and implemented on feature commit 40e77d77…
- 'W1 privacy default confirmation: explicit field opt-in; HR-COM templates[].placeholderValues excluded unless explicit includeSensitiveValues:
  true; no W1 redaction claim'
- Existing OD-HR-05 IN_MEMORY_ONLY and OD-HR-12 deterministic local/no external AI (APPROVED; binding)
- Existing HR contract/schema/validator/serializer/read-model at product source a88c2f7
risks:
- 'Scope boundary: OD-HR-08 scope refinement permits internal in-memory library functions only for separately authorized waves; user-facing export/import/download/apply/conflict/publication
  still require separate Owner approvals.'
- 'Reference filtering may hide unselected provenance: top-level origin/relationship refs are filtered by design; content-level refs are untouched
  and semantic validator gaps (Gap 05) remain documented.'
- 'Privacy expectation mismatch: W1 does not implement redaction/masking; explicit field opt-in plus explicit includeSensitiveValues for HR-COM
  nested placeholderValues prevents accidental inclusion, but W2 still needs warning/confirmation and owner policy.'
- 'Determinism drift: clock/random/caller ordering could break reproducibility; API must require metadata and enforce canonical arrays.'
- 'Scope creep: UI/download/import/apply/persistence or Career-MOCEF reuse could leak into W1; filesExpected/forbidden boundaries and code review
  must reject.'
- 'Validator coupling: a future validator contract change could affect builder; pin schema version v1 and rely on existing tests/Contract.'
- 'False acceptance: unit tests/builder output do not constitute product acceptance or MC-01..MC-18 PASS.'
implementationAuthorized: false
```

## 4. Dateien und Verantwortlichkeiten

### 4.1 Vorgesehene spätere Dateien (nicht in diesem Auftrag erstellt/geändert)

| Datei | Status in W1 | Verantwortung |
| --- | --- | --- |
| `src/lib/mocef/hr/exportSelection.ts` | **NEU (nach Freigabe)** | Reine Typen/Helfer für `HrMocefExportSelectionItem`, `HrMocefExportSelection`, `HrMocefBuildMetadata` und strukturellen Read-Model-Input; Syntax-/ID-/Feldvalidierung; keine React-/Storage-Abhängigkeit. |
| `src/lib/mocef/hr/exportBuilder.ts` | **NEU (nach Freigabe)** | `buildHrMocefExchange(...)`; Projektion, Top-Level-Referenzfilterung, kanonische Reihenfolge, Envelope-Aufbau, `validateHrMocefExchange`-Aufruf, strukturierte Fehler. |
| `src/lib/mocef/hr/exportBuilder.test.ts` | **NEU (Vorschlag, Testausführung nur nach Freigabe)** | W1-UT-01..12 mit synthetischen Read-Model-/Fixture-Daten; keine Product-UI-/Browser-/Storage-/Network-Tests. |
| `src/lib/mocef/hr/types.ts`, `validator.ts`, `serializer.ts`, `fixtures.ts` | **UNVERÄNDERT wiederverwenden** | Bestehender Vertrag, Validator, Serializer und Fixture; keine Änderung in W1. |
| `src/lib/hrWorkspaceData.ts` | **UNVERÄNDERT** | Liefert `HrWorkspaceReadModel`; W1 importiert höchstens dessen Typen/Struktur; keine Read-Model-Änderung. |
| `src/components/HrDataWorkspace.tsx`, `HrWorkspaceShell.tsx`, HR-Module | **UNVERÄNDERT / NICHT TEIL VON W1** | Keine UI-/State-/Moduländerung; W2 integriert Auswahl/Export-UI; W3/W4 Import/Apply. |
| Career-/Application-MOCEF, CV-Storage, Backend/RIS/AWS/Terraform | **VERBOTEN** | Keine Änderung, keine Wiederverwendung von Application-Repository/Apply-Semantik. |

### 4.2 Schnittstellenentwurf (Typen, nur Planung)

```ts
// src/lib/mocef/hr/exportSelection.ts (Entwurf)
export interface HrMocefSelectionItem {
  datasetId: string;
  fields: readonly string[];
}
export interface HrMocefExportSelection {
  datasets: readonly HrMocefSelectionItem[];
}
export interface HrMocefBuildMetadata {
  exchangeId: string;
  generatedAt: string;
  sourceVersion?: string;
}
export interface HrMocefReadModelInput {
  datasets: readonly HrMocefDataset[];
  relationships: readonly HrMocefRelationship[];
}

// src/lib/mocef/hr/exportBuilder.ts (Entwurf)
export function buildHrMocefExchange(
  readModel: HrMocefReadModelInput,
  selection: HrMocefExportSelection,
  metadata: HrMocefBuildMetadata,
): HrMocefExchangeV1;
```

**API-Regeln:** keine implizite Auswahl; `metadata` vom Aufrufer (kein `Date.now()`/Zufall im Builder); keine optionalen Kontexte in W1; `readModel`/`selection`/`metadata` werden nicht mutiert; Rückgabe ist ein frisch aufgebautes, validiertes `HrMocefExchangeV1`; keine `async`-Netzwerk-/Speicheroperation.

### 4.3 Kanonische Projektionsregeln

1. **Datasets:** nur in `selection.datasets` genannte IDs; jede ID genau einmal; jede muss in `readModel.datasets` existieren; `allowed` Feldliste muss nichtleer, duplikatfrei und Teil von `dataset.includedFields` **und** eigenen Content-Keys sein. Sortierung: Rang in `HR_MOCEF_CATEGORIES`, danach `datasetId` lexikografisch.
2. **Content:** neues Objekt nur mit ausgewählten Feldern; Werte aus `dataset.content[field]` unverändert kopiert (keine Typänderung/Ergänzung/Redaktion); `includedFields` lexikalisch sortiert und exakt gleich den Content-Keys; `missingData` als Kopie erhalten (wenn vorhanden), keine neue Missing-Data erfinden.
3. **Origin:** `origin.kind`, `module`, optionale `sourceRevision`/`contentHash` übernehmen; `sourceDatasetIds` auf ausgewählte Dataset-IDs filtern und bei leerem Ergebnis auslassen; nie `synthetic` in `user-authored` umetikettieren; keine neuen Provenienz-IDs.
4. **Relationships:** nur übernehmen, wenn `fromDatasetId` **und** `toDatasetId` ausgewählt sind; sonst weglassen; geklont; nach `relationshipId` sortiert; keine Relationships erfinden oder umschreiben. (Content-interne Referenzen wie `HR-REP.metrics[].sourceDatasetIds` werden nicht verändert; siehe Abschnitt 5.)
5. **Envelope:** `format: "mays.hr-workspace-exchange"`; `schemaVersion: 1`; `sourceSystem: "mays-jobsearch"`; `exchangeId`/`generatedAt`/optional `sourceVersion` aus validierten Metadaten; `supportedCategories` = eindeutige Kategorien der ausgewählten Datasets in `HR_MOCEF_CATEGORIES`-Reihenfolge; `documentContext`, `visualizationContext`, `aiTransportContext` werden in W1 **ausgelassen**.
6. **Validierung:** `validateHrMocefExchange(document)` vor Rückgabe; Validator-Fehler werden nicht abgefangen/verändert außer Propagierung; keine zweite Validierung/Serialisierung im Builder.

## 5. Grenzfälle und Referenzintegrität

| Fall | W1-Verhalten |
| --- | --- |
| Leere Auswahl | `hr_mocef_selection_empty`; kein Dokument; keine Mutation. |
| Ausgewählte Kategorie ohne Dataset | Nicht auswählbar über Dataset-ID; kein künstliches Dataset; eine leere Kategorie wird nicht in `supportedCategories`/Datasets aufgenommen. |
| Einzelkategorie mit Quellreferenz (z. B. `HR-REQ` ohne `HR-JOB`) | `origin.sourceDatasetIds` wird auf ausgewählte IDs gefiltert (leer -> ausgelassen); Relationships mit unausgewählten Endpunkten entfallen; Dokument bleibt valide; keine Ergänzung von `HR-JOB`. |
| Mehrere Kategorien | Nur explizit gewählte Datasets/Felder; Relationships nur bei beiden Endpunkten; kanonische Reihenfolge unabhängig von Caller-Reihenfolge. |
| Alle neun Kategorien | Bei synthetischem vollständigem Read-Model alle 9 Datasets; `supportedCategories` enthält alle 9 in Kategorie-Reihenfolge; Ausgabe validiert. |
| Feldfehler | Unbekanntes/dupliziertes/leeres Feld -> strukturierter Fehler; kein Teil-Dokument; Pfad zeigt `$.selection.datasets[i].fields[j]`. |
| Metadatenfehler | `validateHrMocefExchange`/Builder lehnt ungültige `exchangeId`/`generatedAt`/`sourceVersion` ab; stabile `HrMocefContractError`-Codes. |
| Content-Referenzen über Kategorien | Nicht umgeschrieben: z. B. `HR-REP`-Metriken können `sourceDatasetIds` mit unselektierten IDs im Content behalten; v1-Validator prüft diese nicht. Dokumentierte Grenze (`MOCEF-GAP-05`), nicht stillschweigend „reparieren“; W1-AC-09 prüft Top-Level-Integrität. |
| Optionale Kontexte | In W1 nicht erzeugt/übernommen; kein Dokument-/Diagramm-/AI-Adapter. |
| `HR-COM`-Platzhalter | `templates[].placeholderValues` sind standardmäßig ausgeschlossen; nur bei explizitem `includeSensitiveValues: true` in der Selection bleiben sie im ausgewählten `templates`-Feld enthalten; `sensitivity`/`origin` bleiben unverändert; keine Redaktionsbehauptung. |

## 6. Fehler- und Privacy-Regeln (Kurzfassung)

- **Fehler:** `HrMocefContractError` mit stabilen Codes `hr_mocef_selection_empty`, `hr_mocef_selection_dataset_unknown`, `hr_mocef_selection_dataset_duplicate`, `hr_mocef_selection_fields_empty`, `hr_mocef_selection_field_unknown`, `hr_mocef_selection_field_duplicate` (Pfade gemäß Spezifikations-YAML); Validator-Fehler werden mit Code/Path propagiert; keine Rohdaten in Fehlermeldungen; kein Partial-Dokument.
- **Privacy:** keine implizite Auswahl; sensible Felder nur explizit; `HR-COM`-Platzhalter nur bei explizitem `includeSensitiveValues: true`; `origin.kind`/`sensitivity` verbatim; keine Auth-/Consent-/Owner-Tokens; kein Logging/Console; keine Persistenz/Netzwerk/AI; optionale Kontexte ausgelassen; Redaktion/Maskierung bleibt W2/Policy (`MOCEF-GAP-06`).
- **Keine HR-Zustandsänderung:** keine Mutation des Read-Model-/Snapshot-Inputs; keine `HrWorkspaceShell`-/Modul-/UI-Änderung; keine Requests/Storage.

## 7. Abhängigkeiten und Risiken

| Kategorie | Inhalt |
| --- | --- |
| Voraussetzungen | `OD-HR-08` `APPROVED_SCOPE_REFINEMENT` und `OD-HR-MOCEF-FC-01` Option A `APPROVED` (2026-12-31); `OD-HR-MOCEF-W1-01` weiter `PENDING_OWNER`/separate Freigabe erforderlich; Privacy-Default-Bestätigung für W1; `OD-HR-05`/`OD-HR-12` bindend; Produktquelle `a88c2f7` als lesende Basis. |
| Technisch | Bestehende Typen/Validator/Serializer müssen unverändert bleiben; Referenzfilterung und kanonische Reihenfolge müssen mit Validator-Invarianten übereinstimmen; Top-Level-Referenzfilterung vs. Content-Referenzen dokumentieren; keine neue Validator-Semantik in W1. |
| Risiken | Scope Creep zu UI/Import/Apply/Persistence; falsche Privacy-Erwartung (W1 redigiert nicht); unbemerkte Provenienzverluste durch Filterung; Abhängigkeit von späterer `OD-HR-08`-Scope-Klärung; Tests dürfen nicht als Produkt-/MC-Abnahme gelten. |
| Gegenmaßnahmen | `filesExpected`/Non-Goals strikt prüfen; explizite Testfälle W1-UT-01..12; `validateHrMocefExchange` als Pflichtgate; keine `Date`/`Math.random`; Code-Review auf unveränderte Bestandsdateien; separate Akzeptanz-/Owner-Gates. |

## 8. Ausdrücklicher Status

`W1_IMPLEMENTATION: NOT_AUTHORIZED` · `implementationAuthorized: false` · `W1_ACCEPTANCE: PROPOSED_NOT_EXECUTED` · keine Datei in `src/` geändert · keine Tests ausgeführt.

## 9. Historische Privacy-Formulierung (vor W2-Korrektur, aufbewahrt)

Zur Nachvollziehbarkeit bleiben die ursprünglichen Formulierungen vor der W2-Genehmigung erhalten; sie beschreiben nicht mehr die aktuelle Spezifikation:

- Ursprüngliche Tabellenzeile `Sensible/synthetische Inhalte`: „W1 übernimmt `origin`/`sensitivity` unverändert; keine implizite Feldauswahl; `HR-COM.placeholderValues` nur bei expliziter Feldauswahl; keine Redaktion/keine Umbenennung; keine Tokens/Contexts.“
- Ursprüngliche YAML-Regel: „HR-COM placeholderValues is never auto-included; caller must explicitly list it in the dataset field selection; W1 does not add, merge, infer or redact placeholder values.“
- Ursprüngliche `HR-COM`-Zeile: „`placeholderValues` nur bei expliziter Nennung in `fields`; sonst fehlt das Feld in Content/`includedFields`; `sensitivity`/`origin` bleiben unverändert; keine Redaktionsbehauptung.“
- Ursprüngliche Kriterienformulierung `W1-AC-10`: „privacy defaults: no implicit datasets/fields; HR-COM placeholderValues only explicit; origin/sensitivity preserved; no credentials/contexts.“

**Aktuelle Auslegung:** `HR-COM.templates[].placeholderValues` werden standardmäßig ausgeschlossen und nur bei explizitem `includeSensitiveValues: true` in der Selection exportiert. Der W1-Code/Feature-Commit `40e77d77…` bleibt unverändert.
