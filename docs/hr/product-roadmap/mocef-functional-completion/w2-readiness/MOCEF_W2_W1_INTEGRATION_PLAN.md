# MOCEF W2 W1 Integration Plan

> **Owner Approval Reconciliation (2026-12-31):** `OD-HR-MOCEF-W2-OWNER-APPROVAL-01` genehmigt `OD-HR-MOCEF-W2-PRIVACY-01` als **P1** (Checkbox + Bestätigungsdialog; `includeSensitiveValues` default `false`), `OD-HR-MOCEF-W2-01` als **staged W2 strategy** und Reference Integrity **OPTION_A (`WARN_AND_DISCLOSE`)**. `W2_IMPLEMENTATION` bleibt **`REQUIRES_SEPARATE_EXECUTION_DIRECTIVE`**; alle W2-AC bleiben `PROPOSED_NOT_EXECUTED`; MC-01–18 `NOT_RUN`. Historische Readiness-/Proposal-Inhalte bleiben erhalten. Aktuelle Reconciliation: [MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md](../MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md).

> **W2 Owner Acceptance (2026-12-31):** `OD-HR-MOCEF-W2-ACCEPTANCE` — **`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS` / `APPROVED_WITH_RESIDUALS`** on `feature/jm-mocef-w2-export-ui-01` @ `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` / Tree `eb170e5c0b96cc6774e252c8a0fdf257cbbe7ea3`; W2-AC **18 SUPPORTED / 2 PARTIAL (`W2-AC-18`, `W2-AC-19`) / 0 UNSUPPORTED**; 4 LOW + 1 INFORMATIONAL findings remain open; W2 targeted correction `PLANNED`, not authorized; W3–W5 `NOT_AUTHORIZED`; historical implementation matrix/content preserved. Current record: [MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md](../MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md).
| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W2-READINESS-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W2_EXPORT_UI_READINESS` |
| Execution Mode | `DOCS_ONLY_DISCOVERY_AND_PLANNING` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `17e89a2e81d5dc3b8ee36d2b66101824804fffe4` · Tree `a3a17f76d10cb83007750bf586efcdd2f99574e3` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| W1 Feature Baseline | `feature/jm-mocef-w1-export-builder-01` · `40e77d7780566a1db816dddda30c4141f247cefe` · Tree `9d98c75ad89ccbabb557dc53a70376e8618196df` · Base `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` |
| Product Target | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| W1 Acceptance | `APPROVED_WITH_RESIDUALS` / `ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`; 12 AC: 11 SUPPORTED / 1 PARTIAL (`W1-AC-09`) / 0 UNSUPPORTED; Findings `MOCEF-W1-FIND-01/02/03`; Residual `MOCEF-W1-RES-01`/`MOCEF-GAP-05` |
| Governance | `W2_READINESS: AUTHORIZED`; `W2_IMPLEMENTATION: NOT_AUTHORIZED` / `PENDING_OWNER`; `W3_W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`; `MOCEF_CONTRACT: V1_ALPHA / DRAFT_UNPUBLISHED`; `HR_PERSISTENCE/EXTERNAL_AI/RIS: NOT_AUTHORIZED`; `WAVE_B: UNCHANGED`; `R05: WAITING_FOR_OWNER`; Production-Entscheidungen 12 = 4 APPROVED / 8 PENDING_OWNER |
| Grenzen | Docs-only Readiness/Planung; keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine Tests, kein Browser, kein Build; keine W1-Integration; kein Push/PR/Merge/Release/Deployment. |

## 1. Vorhandene W1-Export-APIs

Der W1-Feature-Branch `feature/jm-mocef-w1-export-builder-01` steht auf Commit `40e77d7780566a1db816dddda30c4141f247cefe` (Tree `9d98c75ad89ccbabb557dc53a70376e8618196df`) über Base `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`. Er ist **noch nicht** in den Integrationsstand übernommen.

### 1.1 `resolveHrMocefSelection`

```yaml
apiName: resolveHrMocefSelection(readModel, selection)
inputTypes:
- 'HrMocefReadModelInput { datasets: readonly HrMocefDataset[]; relationships: readonly HrMocefRelationship[] }'
- 'HrMocefExportSelection { datasets: readonly { datasetId: string; fields: readonly string[]; includeSensitiveValues?: boolean }[] }'
outputTypes:
- 'HrMocefResolvedSelection { items: readonly { dataset: HrMocefDataset; fields: string[]; includeSensitiveValues: boolean }[]; datasetIds: ReadonlySet<string>
  }'
metadataRequirements: keine; reine Validierung/Normalisierung gegen das Read-Model
validation: Read-Model-Form, Kategorie, eindeutige Dataset-IDs, nichtleere/duplikatfreie Felder, Feld in includedFields und eigenem Content-Key,
  optionaler boolean includeSensitiveValues; kanonische Sortierung
errorTypes: HrMocefContractError mit hr_mocef_selection_empty / dataset_unknown / dataset_duplicate / fields_empty / field_unknown / field_duplicate
  / selection_invalid
privacyBehavior: includeSensitiveValues default false; HR-COM placeholderValues werden erst im Builder bei false entfernt; Validierung verändert
  keine Werte
mutationBehavior: keine Mutation von readModel/selection; gibt Referenzen auf Read-Model-Datasets zurück; keine Seiteneffekte
serializationOptions: keine (keine Serialisierung in dieser Funktion)
existingTests:
- 'src/lib/mocef/hr/exportBuilder.test.ts: W1-UT-01..12 (statisch vorhanden; nicht in diesem Readiness-Auftrag ausgeführt)'
```

### 1.2 `buildHrMocefExchange`

```yaml
apiName: buildHrMocefExchange(readModel, selection, metadata)
inputTypes:
- HrMocefReadModelInput
- HrMocefExportSelection
- 'HrMocefBuildMetadata { exchangeId: string; generatedAt: string; sourceVersion?: string }'
outputTypes:
- HrMocefExchangeV1 (validiert)
metadataRequirements: Caller-supplied exchangeId (nichtleer), generatedAt (ISO-Date-Time mit explizitem Offset), optional sourceVersion; kein
  Date.now/Zufall im Builder; optionale Kontexte werden nicht erzeugt
validation: zwingender Aufruf validateHrMocefExchange(document) vor Rückgabe; wirft HrMocefContractError mit Code/Path; kein Partial-Dokument
errorTypes: HrMocefContractError aus Selection- und Validatorprüfung (u. a. hr_mocef_selection_*, hr_mocef_type, hr_mocef_required, hr_mocef_date,
  hr_mocef_reference_missing, hr_mocef_limit, hr_mocef_unknown_field)
privacyBehavior: 'explizite Dataset-/Feldauswahl; origin.kind/sensitivity erhalten; HR-COM templates[].placeholderValues standardmäßig entfernt,
  nur bei includeSensitiveValues: true enthalten; optionale Kontexte ausgelassen'
mutationBehavior: keine Eingabemutation; flache Kopien für origin/missingData/Relationships/placeholder-Stripping; verschachtelte Content-Werte
  können per Referenz geteilt werden (FIND-03)
serializationOptions: nicht in der Builder-Funktion; vorhandene serializeHrMocefJson/serializeHrMocefMarkdown werden in W2 separat aufgerufen
existingTests:
- W1-UT-01..12 (Feature-Commit 40e77d77…)
```

### 1.3 Bestehende Serializer

```yaml
apiName: serializeHrMocefJson(document) / serializeHrMocefMarkdown(document)
inputTypes:
- HrMocefExchangeV1
outputTypes:
- 'string (UTF-8 JSON bzw. Markdown mit einem ## Maschinendaten-JSON-Fence)'
metadataRequirements: keine; Dokument enthält bereits format/schemaVersion/exchangeId/generatedAt/sourceSystem
validation: beide rufen validateHrMocefExchange auf; Größenlimit 1 MiB (HR_MOCEF_MAX_BYTES); Fehler HrMocefContractError hr_mocef_too_large /
  Validatorfehler
errorTypes: HrMocefContractError (einschließlich hr_mocef_too_large)
privacyBehavior: keine zusätzliche Filterung/Redaktion; Content/Provenienz bleiben wie validiert; Markdown-Text ist untrusted/inert
mutationBehavior: keine Mutation des Dokuments; stableStringify/JSON.parse/JSON.stringify nur lesend
serializationOptions:
- 'JSON: deterministischer stableStringify + 1-MiB-Limit'
- 'Markdown: Header-/Hinweistext + ## Maschinendaten + json-Fence + 1-MiB-Limit; Inhalt nicht als HTML ausführen'
existingTests:
- 'validator.test.ts: JSON/Markdown-Roundtrip-Fixture (7 HR-Validator-Tests, nicht in diesem Auftrag ausgeführt)'
```

## 2. W1-Feature-Dateien und Abhängigkeiten

| Kategorie | Dateien / Inhalt |
| --- | --- |
| Benötigte W1-Feature-Dateien | `src/lib/mocef/hr/exportSelection.ts`, `src/lib/mocef/hr/exportBuilder.ts`; optional zugehöriger Nachweis `docs/hr/product-roadmap/mocef-functional-completion/MOCEF_W1_IMPLEMENTATION_REPORT.md` (Feature-Commit) |
| Bestehende Abhängigkeiten (unverändert) | `src/lib/mocef/hr/types.ts`, `validator.ts`, `serializer.ts`, `fixtures.ts`; `src/lib/mocef/serializer.ts` (`stableStringify`); `src/lib/hrWorkspaceData.ts` (nur struktureller Read-Model-Typ) |
| W2-Ausgangsbasis | Produktstand `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` plus W1-Commit `40e77d77…`; keine W2-Änderung in diesem Auftrag |
| Vertrag/Schema | **keine Änderung**; v1 Alpha `DRAFT_UNPUBLISHED`; keine neuen Typen im Vertrag; W2 verwendet `includeSensitiveValues` nur als Selection-Option |
| Tests | W1-Tests `exportBuilder.test.ts` (12 Fälle), bestehende `validator.test.ts` (7) und `hrWorkspaceData.test.ts` (3) bleiben Regressionsbasis; W2-Tests werden separat geplant/autorisiert |

## 3. Integrationsplan (nur Planung — keine Übernahme)

1. **Separater W2-Implementierungsbranch:** Nach ausdrücklicher W2-Freigabe einen eigenen Branch (Vorschlag `feature/jm-mocef-w2-export-ui-01`) vom W1-Feature-Commit `40e77d77…` (oder von einem separat autorisierten Integrationsbranch mit W1-Commit) erstellen. **Kein Merge** in `feature/jm-hr-ux-search-navigation-01`, `main` oder `docs/m-hr-product-roadmap-01` in diesem Auftrag.
2. **W1-Übernahme prüfen:** W1-Feature-Dateien sind neu gegenüber `a88c2f7`; Konfliktpotenzial mit bestehenden Dateien ist gering, weil keine bestehenden Dateien geändert wurden. Vor Übernahme `git diff`/Dateiprüfung und W1-Report/Abnahme abgleichen; keine W1-Datei „nachbessern“ ohne separate Freigabe.
3. **W2-UI-Anbindung:** Bestehende `HrDataWorkspace`-Auswahl um Export-Selektion (Dataset/Feld/Privacy-Opt-in), Vorschau und Download-Aktion erweitern; `HrWorkspaceShell` liefert weiterhin Read-Model/Reset; keine API/Persistenz.
4. **Regressionstests:** W1-Tests und bestehende HR-Data-Workspace-/HR-Workspace-Navigation-Tests müssen nach W2-Implementierung unverändert grün bleiben (soweit nicht eine bewusst beschlossene UI-Verhaltensänderung dokumentierte Testanpassungen erfordert); neue W2-Tests gemäß Akzeptanzplan.
5. **Freigabeschritte:** (a) Owner-Entscheidung W2/Privacy/Referenz-Policy; (b) ggf. separate W1-Dokumentationskorrektur `FIND-01`; (c) getrennte W2-Implementierungsfreigabe; (d) W1-Integration in W2-Branch; (e) W2-Tests/Evidenz; (f) separate Owner-Abnahme. Keine automatische W3-/W4-Freigabe.

## 4. Konflikt- und Risikobewertung

| Bereich | Bewertung |
| --- | --- |
| Merge-/Integrationskonflikt | Niedrig: W1 ändert nur neue Dateien unter `src/lib/mocef/hr`; W2 wird in separatem Branch auf W1 aufgesetzt. Docs-Branch enthält keine W1-Quelldateien und bleibt unberührt. |
| Vertragskompatibilität | Erwartet hoch: W2 nutzt bestehende `HrMocefExchangeV1`- und `HrMocefSelection`-Typen; keine Vertrags-/Schemaänderung; `includeSensitiveValues` ist keine Vertragsausgabe. |
| Read-Model-Kompatibilität | Erwartet hoch: `buildHrWorkspaceReadModel` liefert dieselbe Struktur; W1-API wurde für diese Struktur entworfen/getestet. |
| Hauptrisiko | `includeSensitiveValues`-Spezifikationsdrift (`FIND-01`), Content-Referenzen (`GAP-05`) und gemeinsame Referenzen (`FIND-03`) müssen vor W2-Implementierung durch Policy/Entscheidung abgedeckt sein. |
| Rollback | W2 bleibt in separatem Branch; W1-Commit bleibt unverändert; keine Daten-/Vertrags-/Persistenzänderung. |

## 5. Freigabegrenze

`W1_INTEGRATION_READINESS: PLANNED_NOT_EXECUTED`. Keine Datei aus dem W1-Feature-Branch wurde in diesem Auftrag in den Dokumentations- oder Integrationsstand übernommen. W2-Implementierung bleibt bis zur ausdrücklichen Owner-Freigabe `NOT_AUTHORIZED`.
