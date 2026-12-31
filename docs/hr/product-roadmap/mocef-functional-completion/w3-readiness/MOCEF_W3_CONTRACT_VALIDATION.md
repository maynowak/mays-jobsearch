# MOCEF W3 Contract Validation Architecture

> **W3 Readiness Authorization (2026-12-31):** `M-HR-MOCEF-W3-READINESS-01` — `DOCS_ONLY_DISCOVERY_AND_PLANNING`; `W3_READINESS: AUTHORIZED`; `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W3_AC: PROPOSED_NOT_EXECUTED`; keine Tests/Browser/Build.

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

## 1. Vorgesehene Validierungsstufen

W3 trennt vier Stufen sichtbar. Ein Erfolg auf V3 ist **keine** Aussage über V4; V4 darf nicht stillschweigend mit `validateHrMocefExchange` gleichgesetzt werden.

```text
V1 File Validation
   ↓ (nur bei Erfolg)
V2 Format Validation
   ↓ (nur bei Erfolg)
V3 Contract Validation — bestehender validateHrMocefExchange
   ↓ (separat)
V4 Semantic Validation — zu beschließende Tiefe (OD-HR-MOCEF-W3-02)
```

### V1 — File Validation

| Prüfung | Geplante Regel | Vorhandener Baustein | Fehlerstatus / Meldung |
| --- | --- | --- | --- |
| Datei vorhanden | `File` mit Größe/Name vorhanden | native Dateiauswahl | `INVALID`; keine Datei-/State-Änderung außer Fehlermeldung |
| Dateigröße | raw `File.size <= 1 MiB`; dekodierter UTF-8-Text `<= 1 MiB` | `HR_MOCEF_MAX_BYTES`; bestehende Parser prüfen String-Bytes; Datei-Snippets prüfen `file.size > 1024 * 1024` | `INVALID`; `hr_mocef_too_large`-ähnlich; kein Parseraufruf |
| Dekodierung | `TextDecoder('utf-8', { fatal: true })`; Fehler bei ungültigem UTF-8; BOM-Regel gemäß W3-03 | **neu zu planen** (bestehende File-Snippets nutzen `file.text()` ohne fatalen Decoder) | `INVALID`; keine Rohdaten/Stacktraces |
| Leerheit | nach Trim/Whitespace-Prüfung nicht leer | Muster `emptyFile` in bestehenden Dialogen | `INVALID`; keine Vorschau |
| Dateityp-Hinweis | `.json`/`.md`/MIME nur Metadatum; Inhalt entscheidet | `exchangeImportDetection`-Prinzip „filename never inspected“ | Widerspruch gemäß W3-03 sichtbar/abgelehnt |

V1 darf keine Datei an einen Server, Worker mit Upload, externe AI oder Storage weitergeben. Die Datei bleibt für die Dauer der Vorschau im In-Memory-State; siehe State-Isolation.

### V2 — Format Validation

| Kandidat | Ablauf | Erfolg | Fehler |
| --- | --- | --- | --- |
| HR-MOCEF JSON | `parseHrMocefJson(text)` → `parseJsonStrict` + `validateHrMocefExchange` | `HrMocefExchangeV1` | `hr_mocef_json_invalid`, `hr_mocef_too_large`, Vertragsfehler |
| HR-MOCEF Markdown | `parseHrMocefMarkdown(text)` → BOM/CRLF-Normalisierung, genau eine `## Maschinendaten`-Sektion, genau ein ` ```json `-Fence, dann `parseHrMocefJson` | `HrMocefExchangeV1` | `hr_mocef_machine_section`, `hr_mocef_machine_block`, JSON-/Vertragsfehler |
| Fremdes/ungültiges Format | kein HR-Format, z. B. Career-/Application-MOCEF oder Prosa | – | `UNSUPPORTED_FORMAT`/`INVALID`; kein Career-Parser-Fallback |
| Mehrdeutiges Format | mehrere Maschinenblöcke, unklare Struktur | – | fail-closed `INVALID` |

Die Formatprüfung ist **inhaltsbasiert**; Dateiendung und MIME-Typ werden nicht als Wahrheit behandelt. Ein Dateiname oder eine `.md`-Endung darf keinen HR-Parser auslösen, wenn der Inhalt kein HR-MOCEF ist.

### V3 — Contract Validation (bestehender Validator, unverändert)

`validateHrMocefExchange` in `src/lib/mocef/hr/validator.ts` wird unverändert wiederverwendet. Tatsächliche Regeln (aus dem Quellcode):

- **Envelope:** `checkKeys` erlaubt nur `format`, `schemaVersion`, `exchangeId`, `generatedAt`, `sourceSystem`, `sourceVersion`, `supportedCategories`, `datasets`, `relationships`, `documentContext`, `visualizationContext`, `aiTransportContext`; `format = "mays.hr-workspace-exchange"`; `schemaVersion = 1`; `exchangeId` nichtleer ≤200; `generatedAt` ISO-DateTime mit Offset; `sourceSystem = "mays-jobsearch"`; `sourceVersion` optional ≤100.
- **Kategorien:** `supportedCategories` nichtleer, nur `HR_MOCEF_CATEGORIES`, keine Duplikate; jede Dataset-Kategorie muss darin enthalten sein.
- **Datasets:** Array max 250; `datasetId` nichtleer eindeutig ≤200; `category` Enum; `title` ≤500; `origin` mit `kind`/`module`/optionalen `sourceDatasetIds` (max 500, eindeutig, **Existenz in `datasets`**)/`sourceRevision` ≤200/`contentHash` ≤128; `sensitivity` Enum; `includedFields` nichtleer ≤100 eindeutig; `missingData` max 500 mit `field`/`reason`; `includedFields` muss **exakt** den Content-Keys entsprechen; mindestens ein Content-Feld.
- **Content je Kategorie:** `HR-JOB` freie Textfelder optional; `HR-REQ` Requirements/Issues/States; `HR-NW` Findings; `HR-INT` Agenda/Questions/SafetyWarnings; `HR-PROC` Schritte mit Step-ID-Eindeutigkeit und `dependsOn`-Prüfung; `HR-DEAD` Aktivitäten mit Activity-ID-Eindeutigkeit und `dependsOnActivityIds`-Prüfung; `HR-COM` Templates inkl. optionaler `placeholderValues`; `HR-APP` Stages; `HR-REP` Metrics/Notes. Unbekannte Content-Keys werden abgelehnt.
- **Relationships:** max 500; `relationshipId` eindeutig; `fromDatasetId`/`toDatasetId` müssen in `datasets` existieren; `kind` Enum; optionales `label` ≤500.
- **Optionale Kontexte:** `documentContext` (Typ, optionale Titel/Sections/OutputHints/MissingData), `visualizationContext` (Nodes/Edges mit Dataset-/Node-Existenzprüfung), `aiTransportContext` (inerte Metadaten; kein Prompt-/Tool-/Endpoint-Feld; wird nicht ausgeführt).
- **Parser-Grenzen:** `parseHrMocefJson`/`parseHrMocefMarkdown` prüfen UTF-8-String-Bytes ≤1 MiB; `parseJsonStrict` prüft Duplikat-Keys, maxDepth 32, Trailing-Data, finite Numbers; `validateHrMocefExchange` allein prüft **nicht** die Gesamtdateigröße.
- **Fehlerobjekt:** `HrMocefContractError` mit stabilem `code` und `path`; Codes umfassen `hr_mocef_format`, `hr_mocef_version`, `hr_mocef_source`, `hr_mocef_type`, `hr_mocef_required`, `hr_mocef_enum`, `hr_mocef_date`, `hr_mocef_number`, `hr_mocef_array`, `hr_mocef_limit`, `hr_mocef_duplicate`, `hr_mocef_unknown_field`, `hr_mocef_category`, `hr_mocef_reference_missing`, `hr_mocef_selection`, `hr_mocef_json_invalid`, `hr_mocef_machine_section`, `hr_mocef_machine_block`, `hr_mocef_too_large` (vollständige Liste aus Validator/Serializern).

**Wichtig:** `validateHrMocefExchange` prüft **nicht** alle Content-IDs/Querverweise; z. B. `HR-REP.metrics[].sourceDatasetIds`, `HR-INT`-Requirement-/Question-Referenzen, `HR-APP`-Stage-/Step-Referenzen und mehrere ID-Eindeutigkeiten sind nicht abgedeckt. Siehe `MOCEF_W3_SEMANTIC_REFERENCE_MATRIX.md`.

### V4 — Semantic Validation (separat, Tiefe offen)

V4 wird als **eigene Statusachse** geführt:

```text
VALID                 — im definierten Prüfumfang vollständig geprüft
WARNING               — bekannte Lücke/Warnung, Dokument technisch lesbar
INVALID               — definierte semantische Regel verletzt (Policy-abhängig)
NOT_FULLY_VERIFIED    — Prüftiefe nicht ausreichend/Policy noch nicht festgelegt
```

- V4 darf nicht durch „Validator erfolgreich“ ersetzt werden.
- Bestehender Helper `collectHrMocefReferenceWarnings` deckt nur `HR-REP.metrics[].sourceDatasetIds` ab; er ist eine **partielle Warnung**, keine vollständige semantische Validierung.
- `MOCEF-GAP-05` bleibt offen; Vertrag, Builder, Validator und Serializer werden in W3-Readiness nicht geändert.
- Die genaue Tiefe (OPTION A/B/C/D) ist `OD-HR-MOCEF-W3-02`; alle W3-ACs bleiben `PROPOSED_NOT_EXECUTED`.

## 2. Validierungsstatus und Fehlerpräzedenz (Vorschlag)

| Stufe | Ergebnis | UI-/Preview-Verhalten (Vorschlag) |
| --- | --- | --- |
| V1 | `INVALID` | Keine Datei-/Dokumentvorschau; lokalisierte Fehlermeldung, Dateimetadaten ggf. nur minimal; keine HR-Datenänderung |
| V2 | `INVALID` | Keine HR-Inhaltsvorschau; Format-/Parsefehler sicher; keine Career-/Application-Fallbackanzeige |
| V3 | `INVALID` | Keine Dokumentvorschau als „gültig“; strukturierte Fehlermeldung (Code/ggf. Pfad, keine Werte); Download/Apply nicht vorhanden |
| V3=V4 | `VALID` / `WARNING` / `NOT_FULLY_VERIFIED` | Read-only Preview mit getrennten Statusanzeigen; bei `WARNING`/`NOT_FULLY_VERIFIED` ausdrücklich keine vollständige Integritätsbehauptung |
| V4 | `INVALID` (nur nach Policy) | Policy-abhängig: Preview ggf. weiter read-only, aber Integritätsstatus `INVALID`; kein Apply; W3-05-Entscheidung |

- Fehlercodes werden über eine W3-Mapping-Tabelle auf DE/EN-Meldungen abgebildet; rohe Parser-/Exception-Texte und Content-Werte werden nicht ausgegeben.
- Eine **teilweise Vorschau** ist nur read-only und klar als ungeprüft/fehlerhaft markiert; kein Button für Import/Apply.

## 3. Fehlercode-Mapping (Planung)

| Quellcode | Kategorie | Vorgeschlagene UI-Meldung (Key) | Sichtbare Inhalte |
| --- | --- | --- | --- |
| `hr_mocef_too_large` | Größe | `workspace.hr.import.error.tooLarge` | keine Dokumentinhalte |
| `hr_mocef_json_invalid` | JSON | `workspace.hr.import.error.json` | keine Rohwerte/Stack |
| `hr_mocef_machine_section` | Markdown | `…error.machineSection` | keine Rohwerte |
| `hr_mocef_machine_block` | Markdown | `…error.machineBlock` | keine Rohwerte |
| `hr_mocef_format` / `hr_mocef_source` | Format/Quelle | `…error.unsupportedFormat` | keine HR-Vorschau |
| `hr_mocef_version` | Version | `…error.unsupportedVersion` | keine HR-Vorschau |
| `hr_mocef_unknown_field` / `hr_mocef_type` / `hr_mocef_required` / `hr_mocef_enum` / `hr_mocef_date` / `hr_mocef_number` / `hr_mocef_array` / `hr_mocef_limit` / `hr_mocef_duplicate` / `hr_mocef_category` / `hr_mocef_selection` / `hr_mocef_reference_missing` | Vertrag | `…error.invalidContract` (ggf. differenziert) | keine rohen Content-Werte; Code/Path optional |
| `hr_mocef_too_large` | Größe | `…error.tooLarge` | keine Vorschau |
| W3-Semantikstatus | V4 | `…semantic.warning` / `…semantic.notFullyVerified` / `…semantic.invalid` | nur read-only, keine Integritätsbehauptung |

Die endgültigen i18n-Keys und Texte werden erst in W3-Implementierung mit Owner-Freigabe festgelegt; keine Änderung in dieser Readiness.

## 4. Testplanung (nur vorgeschlagen, nicht ausgeführt)

- V1: fehlende/leere Datei, ungültige UTF-8-Sequenz, >1 MiB raw/decoded, BOM, CRLF, Abbruch, Read-Fehler, Epoch-/Unmount-Schutz.
- V2: JSON/Markdown gültig; doppelte JSON-Keys; Trailing-Data; Depth >32; fehlende/mehrfache `## Maschinendaten`; falscher Fence; mehrere Fences; Career-/Application-Inhalt; Prosa/HTML; Endungs-Widerspruch.
- V3: alle Validator-Negativfälle (Format/Version/Source/Unknown Fields/Duplicates/Datasets/Fields/Relationships/Contexts/Limits), aber keine Änderung des Validators; `HrMocefContractError`-Mapping und keine Rohdaten in UI.
- V4: mindestens `HR-REP.metrics[].sourceDatasetIds` mit/ohne fehlende Datasets; die in der Referenzmatrix genannten ID-/Cross-Reference-Fälle gemäß gewählter Policy; expliziter Status `NOT_FULLY_VERIFIED` statt falschem PASS.

**Status:** `W3_VALIDATION_ARCHITECTURE_DEFINED` (Dokumentation); `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `MOCEF-GAP-05: OPEN`.
