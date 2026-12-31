# MOCEF W3 Implementation Plan (Planning Only — Not Authorized)

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; keine Produkt-/Test-/Browser-/Build-Ausführung. Dieses Dokument ist ein Vorschlag; jede Umsetzung benötigt separate Owner-Entscheidungen und eine separate Execution-Direktive.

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

## 1. Ausführungsprinzipien

- Wiederverwendung bestehender HR-Parser/Validator/`HrDataWorkspace`/i18n/Design-System/Testinfrastruktur; keine zweite Oberfläche, keine Vertrags-/Validator-/Builder-Änderung.
- Keine W3-Implementierung vor Klärung von `OD-HR-MOCEF-W3-01` bis `-05`; insbesondere `OD-HR-MOCEF-W3-02`/`MOCEF-GAP-05` ist ein explizites Gate vor W3-05/W3-06.
- Keine HR-Persistenz, kein Upload/Netzwerk/externer AI, kein Apply/W4, kein RIS/AWS/Terraform, kein Push/Merge/Release/Deployment.
- Alle nachfolgenden Dateipfade/Verhalten sind **Planung**, keine bereits erfolgte Änderung.

## 2. Teilpakete

### W3-01 — Existing Parser & Validator Reuse

```yaml
workpackage: W3-01
purpose: Bestehende HR-Parser/Validator als unveränderte W3-Bausteine inventarisieren und in eine dünne Import-Adaptergrenze einbinden.
dependencies: [OD-HR-MOCEF-W3-01, W2-Targeted-Correction-Acceptance]
existingComponents:
  - src/lib/mocef/hr/validator.ts#parseHrMocefJson
  - src/lib/mocef/hr/validator.ts#parseHrMocefMarkdown
  - src/lib/mocef/hr/validator.ts#validateHrMocefExchange
  - src/lib/mocef/json.ts#parseJsonStrict
  - src/lib/mocef/hr/types.ts#HrMocefContractError, HR_MOCEF_* limits
expectedChangedFiles: [planned new src/lib/mocef/hr/importSession.ts or importAdapter.ts; no validator/types/serializer changes]
acceptanceCriteria: [V2/V3 reuse existing parser/validator; no contract/builder changes; structured errors preserve code/path]
tests: [unit: valid single/multi/all-9 JSON/Markdown, invalid JSON/Markdown/version/unknown fields]
risks: [duplicating parser logic; modifying W1/validator accidentally]
ownerApprovalRequired: true
```

### W3-02 — Local File Selection

```yaml
workpackage: W3-02
purpose: Lokale Dateiauswahl im bestehenden HrDataWorkspace ergänzen; Datei nur lokal lesen; 1-MiB-Grenze/Fehlerbehandlung/Metadaten.
dependencies: [OD-HR-MOCEF-W3-01, OD-HR-MOCEF-W3-03, OD-HR-MOCEF-W3-04]
existingComponents:
  - src/components/HrDataWorkspace.tsx
  - src/lib/fileSize.ts#formatFileSize, fileSizeLocale
  - File-/Epoch-Muster in MocefExchangeWorkspace/CareerContextExchange (nur Muster)
expectedChangedFiles: [src/components/HrDataWorkspace.tsx, planned new src/components/HrMocefImportSection.tsx, src/i18n.tsx, src/styles.css]
acceptanceCriteria: [native file input .json/.md hints; no upload; raw/decoded size limit; empty/invalid/read failure safe; in-flight epoch invalidation; no apply]
tests: [unit/component file change/empty/tooLarge/read failure/epoch; browser input synthetic files]
risks: [File.text invalid UTF-8; filename HTML injection; stale async read; hidden input accessibility]
ownerApprovalRequired: true
```

### W3-03 — Format Detection

```yaml
workpackage: W3-03
purpose: Inhaltsbasierte HR-MOCEF-JSON-/Markdown-Erkennung ohne Dateinamen-Heuristik; bestehende exchangeImportDetection nicht regressiv verändern.
dependencies: [OD-HR-MOCEF-W3-01, OD-HR-MOCEF-W3-03]
existingComponents:
  - parseHrMocefJson / parseHrMocefMarkdown
  - src/lib/import/exchangeImportDetection.ts (Muster / optionaler Erweiterungspunkt)
expectedChangedFiles: [planned new src/lib/mocef/hr/importDetection.ts; optionally src/lib/import/exchangeImportDetection.ts only if owner approves HR extension; no Career parser changes]
acceptanceCriteria: [content-only detection; wrong format/version rejected; extension metadata not trusted; no Career/Application fallback; ambiguous/failed detection fail-closed]
tests: [unit JSON/Markdown/foreign/empty/duplicate heading/fence/BOM/extension mismatch]
risks: [coupling to Career import; false positives; filename heuristic creep]
ownerApprovalRequired: true
```

### W3-04 — Contract Validation

```yaml
workpackage: W3-04
purpose: V1–V3 Pipeline und verständliches Fehlercode-Mapping; V3 unverändert validateHrMocefExchange; V4 separat.
dependencies: [W3-01, W3-02, W3-03, OD-HR-MOCEF-W3-05]
existingComponents: [parseHrMocefJson, parseHrMocefMarkdown, validateHrMocefExchange, HrMocefContractError]
expectedChangedFiles: [planned src/lib/mocef/hr/importValidation.ts, src/i18n.tsx; no validator/types changes]
acceptanceCriteria: [V1/V2/V3 precedence; no raw content/stack in errors; unknown fields/version/size/depth reject; V4 not conflated]
tests: [negative cases for each code class/limits/contexts; DE/EN error mapping; no sensitive error text]
risks: [false integration claims; leaking raw errors; changing validator]
ownerApprovalRequired: true
```

### W3-05 — Semantic Reference Analysis

```yaml
workpackage: W3-05
purpose: V4-Statusmodell gemäß OD-HR-MOCEF-W3-02; bekannte Content-Referenzen/ID-/Allowlist-Lücken sichtbar trennen; MOCEF-GAP-05 nicht schließen.
dependencies: [OD-HR-MOCEF-W3-02 (Gate), W3-04]
existingComponents: [collectHrMocefReferenceWarnings, HrMocefExchangeV1 types/fixtures]
expectedChangedFiles: [planned new src/lib/mocef/hr/importSemanticReferences.ts; tests; no validator/builder/contract changes]
acceptanceCriteria: [V4 status VALID/WARNING/INVALID/NOT_FULLY_VERIFIED gemäß gewählter Option; HR-REP warnings + documented uncovered refs; no auto-fill; no false integrity claim]
tests: [HR-REP partial/full; HR-INT/HR-REQ/HR-APP/HR-DEAD refs per policy; duplicate IDs; unsupported/unverified statuses]
risks: [inventing semantic targets not in schema; claiming completeness; scope creep into W4/validator hardening]
ownerApprovalRequired: true
```

### W3-06 — Safe Read-only Preview

```yaml
workpackage: W3-06
purpose: Read-only Preview (Bereiche Dateiinfo/Status/Inhalt/Ergebnis) im HrDataWorkspace; kein Apply-Button/-Callback.
dependencies: [W3-02, W3-04, W3-05, OD-HR-MOCEF-W3-04, OD-HR-MOCEF-W3-05]
existingComponents: [HrDataWorkspace preview/design tokens, Category/Field labels, React text rendering]
expectedChangedFiles: [planned HrDataWorkspace/HrMocefImportSection; styles.css; i18n.tsx]
acceptanceCriteria: [category/dataset/field display; safe text/pre; missing refs marked; no HTML rendering; no HR mutation; no apply button]
tests: [valid/warning/not-fully-verified/invalid states; long values/overflow; no fetch/storage; HR drafts unchanged]
risks: [HTML/Markdown injection; sensitive content exposure in logs; layout overflow; accidentally adding apply]
ownerApprovalRequired: true
```

### W3-07 — Error & Warning UX

```yaml
workpackage: W3-07
purpose: DE/EN-Fehler-/Warn-/Statusmeldungen und Ergebniszusammenfassung; klare NOT_FULLY_VERIFIED-Kennzeichnung.
dependencies: [W3-04, W3-05, W3-06]
existingComponents: [i18n.tsx workspace.hr.dataWorkspace.* / exchangeImport.* patterns; status/alert conventions]
expectedChangedFiles: [src/i18n.tsx, planned HrMocefImportSection, styles.css]
acceptanceCriteria: [all new texts DE/EN; no raw values/stacktraces; role=alert/status; no false integrity claim; no auto actions]
tests: [component DE/EN states; error code mapping; no sensitive text; warnings visible before any hypothetical future action]
risks: [untranslated fallback keys; raw parser messages; misleading success wording]
ownerApprovalRequired: true
```

### W3-08 — State Isolation

```yaml
workpackage: W3-08
purpose: Flüchtiger Import-State getrennt von HR-Drafts/Export; Resets bei Modul-/Workspace-/Identitätswechsel/Demo-Reset/neuer Datei/Abbruch.
dependencies: [OD-HR-MOCEF-W3-04, W3-02, W3-06]
existingComponents: [HrDataWorkspace active-Prop, HrWorkspaceShell active/reset, DashboardV2 workspaceIdentityKey]
expectedChangedFiles: [HrDataWorkspace/HrMocefImportSection; optionally no shell change if active prop sufficient]
acceptanceCriteria: [no persistence; no HR mutation; stale read invalidation; reset matrix per W3-04; no state leaking across workspaces]
tests: [component lifecycle sequences; browser module/workspace/identity/remount/reset; no unexpected storage/API]
risks: [stale async updates; preserving sensitive preview too long; cross-workspace leakage]
ownerApprovalRequired: true
```

### W3-09 — Unit & Integration Tests

```yaml
workpackage: W3-09
purpose: Synthetische Tests für Parser-Reuse, Detection, V1–V4, Error-Mapping, Preview, State Isolation, Security-Negatives.
dependencies: [W3-01..W3-08]
existingComponents: [Vitest/jsdom, src/lib/mocef/hr/*tests, HrDataWorkspace.export.test.tsx, HrWorkspaceNavigation.test.tsx, W2 harness patterns]
expectedChangedFiles: [planned new tests under src/lib/mocef/hr and src/components; no W1 source changes]
acceptanceCriteria: [all W3-ACs covered where testable; fail-closed negatives; DE/EN; no network/storage; HR/export unchanged]
tests: [unit/integration; no real PII; synthetic fixtures/w2-generated files]
risks: [false PASS from mocked parsers; incomplete negative cases; missing static/tamper checks]
ownerApprovalRequired: true
```

### W3-10 — Browser & Accessibility Acceptance

```yaml
workpackage: W3-10
purpose: Lokale Browser-Abnahme 320–1440 × DE/EN, Tastatur/Fokus/Status, sichere Darstellung, keine Requests/Storage; W3-A11Y geplant.
dependencies: [W3-02..W3-09]
existingComponents: [Playwright/Chromium, hr-mocef-w2-export-harness / real-shell e2e patterns, W3-01..08]
expectedChangedFiles: [planned tests/e2e/hr-mocef-w3-import-harness.*, tests/e2e/hr-mocef-w3-import.mjs, evidence files]
acceptanceCriteria: [W3-AC-13..24 browser evidence; 0 overflow; 0 unexpected API/external/storage; keyboard/focus; safe text; no Vercel/production]
tests: [synthetic files valid/invalid/warning; DE/EN; responsive matrix; keyboard/a11y; reset]
risks: [harness-only evidence mistaken for full shell; missing manual screenreader; file input automation gaps]
ownerApprovalRequired: true
```

### W3-11 — Evidence & Owner Review

```yaml
workpackage: W3-11
purpose: Implementierungsbericht, Findings/Acceptance-Matrix, ausgewählte synthetische Screenshots, getrennte W3-AC-Statuswerte und Owner-Review-Vorbereitung.
dependencies: [W3-09, W3-10]
existingComponents: [W2/W3 readiness/acceptance docs conventions, report index]
expectedChangedFiles: [planned docs/hr/product-roadmap/mocef-functional-completion/w3-readiness/w3-evidence/*, W3 report; report index]
acceptanceCriteria: [only actual evidence as PASS; residuals documented; no automatic W3/W4 acceptance; no historical overwrite]
tests: [docs validation/reference/secret/diff checks only]
risks: [claiming unexecuted tests; confusing W3 preview with W4 apply]
ownerApprovalRequired: true
```

## 3. Reihenfolge und Gates

1. **Vor W3-Implementierung:** Owner-Entscheidungen `OD-HR-MOCEF-W3-01`..`-05` müssen vorliegen; `OD-HR-MOCEF-W3-02`/`MOCEF-GAP-05` ist ein explizites Gate vor W3-05/W3-06.
2. W3-01 → W3-02/W3-03 → W3-04 → W3-05 → W3-06/W3-07/W3-08 → W3-09 → W3-10 → W3-11; keine W4-/Apply-Implementierung.
3. Jede W3-Implementierung benötigt eine separate Owner-Execution-Direktive; W3-Readiness autorisiert keine Produkt-, Test-, Browser- oder Build-Ausführung.

**Status:** `W3_IMPLEMENTATION_PLAN_PROPOSED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W4_W5: NOT_AUTHORIZED`; `MOCEF-GAP-05: OPEN`.
