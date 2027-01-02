# MOCEF W1 Implementation Report

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-MOCEF-W1-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `W1_EXPORT_BUILDER_IMPLEMENTATION` |
| Datum | 2026-12-31 |
| Owner Decision | `APPROVE_W1_IMPLEMENTATION` — `W1_IMPLEMENTATION: AUTHORIZED`; `W1_TEST_EXECUTION: AUTHORIZED` |
| Feature Branch | `feature/jm-mocef-w1-export-builder-01` |
| Technical Baseline | `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` · Tree `a1faad6cd06c2a2cb8806877165638c141660cae` |
| Product Target | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` (unverändert) |

## 1. Umfang und Ergebnis

W1 implementiert ausschließlich die deterministische In-Memory-Export-Bibliothek für die explizite HR-MOCEF-Auswahl:

- `src/lib/mocef/hr/exportSelection.ts` — explizite Auswahltypen, Validierung und kanonische Auflösung.
- `src/lib/mocef/hr/exportBuilder.ts` — Projektion auf ein gültiges `HrMocefExchangeV1`, gefilterte Top-Level-Referenzen, kanonische Reihenfolge und Validierung mit `validateHrMocefExchange`.
- `src/lib/mocef/hr/exportBuilder.test.ts` — 12 Unit-Tests (`W1-UT-01` bis `W1-UT-12`).

**Wiederverwendet und unverändert:** `src/lib/mocef/hr/types.ts`, `validator.ts`, `serializer.ts`, `fixtures.ts`, `src/lib/hrWorkspaceData.ts` (nur als Typ-/Read-Model-Form), `stableStringify`/Serialize-/Parse-Funktionen des bestehenden MOCEF-Pakets. Keine Änderung an Vertrag, Schema, Registry, Validator, Serializer, Read-Model, UI oder HR-Modulen.

**Nicht implementiert (bewusst ausgeschlossen):** UI, Download, Import, Import-Apply, Konfliktbehandlung, Persistenz, Career-/CV-Storage, neue Backend-API, RIS-Erweiterung, externe AI, Dokument-/Visualisierungsadapter, Deployment.

## 2. Technische Umsetzung

### 2.1 Selection-Projektion (`exportSelection.ts`)

- `resolveHrMocefSelection(readModel, selection)` validiert das Read-Model strukturell (Datasets/Relationships, gültige Kategorien, eindeutige Dataset-IDs) und die explizite Auswahl.
- Akzeptiert werden nur Datasets/Felder, die im Read-Model vorhanden sind; `fields` muss nichtleer, duplikatfrei und Teil von `includedFields` sowie eigenen Content-Keys sein.
- Keine implizite Auswahl; leere Auswahl und ungültige Optionen werden fail-closed mit `HrMocefContractError` abgelehnt.
- Normalisierung: Datasets nach `HR_MOCEF_CATEGORIES`-Rang und `datasetId`, Felder lexikografisch, stabile Code-Unit-Sortierung.
- Privacy-Opt-in: `includeSensitiveValues?: boolean` ist standardmäßig `false`. Für `HR-COM` werden verschachtelte `templates[].placeholderValues` bei `false` aus der Projektion entfernt; nur bei `true` bleiben sie enthalten. Der Input wird dabei nicht mutiert.

### 2.2 Export-Builder (`exportBuilder.ts`)

- `buildHrMocefExchange(readModel, selection, metadata)` ist rein/deterministisch; `metadata` liefert `exchangeId`, `generatedAt`, optional `sourceVersion` (kein `Date.now`/Zufall).
- Projektion nur der ausgewählten Datasets und Felder; `includedFields` entspricht exakt den projizierten Content-Keys.
- `origin`/`sensitivity` werden erhalten; `origin.sourceDatasetIds` wird auf ausgewählte Dataset-IDs gefiltert (bei leerem Ergebnis entfernt); `origin.kind` wird nie umetikettiert.
- Relationships werden nur übernommen, wenn beide Endpunkte ausgewählt sind, und nach `relationshipId` sortiert. Content-interne Referenzen werden nicht umgeschrieben (dokumentierte Gap-05-Grenze).
- `supportedCategories` enthält die eindeutigen Kategorien der ausgewählten Datasets in kanonischer Reihenfolge; keine Kategorie/Dataset wird für leere Quellen erfunden.
- Optionale Kontexte (`documentContext`, `visualizationContext`, `aiTransportContext`) werden nicht erzeugt.
- Vor Rückgabe wird `validateHrMocefExchange(document)` aufgerufen; Validatorfehler werden mit Code/Path propagiert.

### 2.3 Fehlercodes

| Code | Bedingung |
| --- | --- |
| `hr_mocef_selection_empty` | leere/fehlende `selection.datasets` |
| `hr_mocef_selection_dataset_unknown` | Dataset-ID nicht im Read-Model |
| `hr_mocef_selection_dataset_duplicate` | Dataset-ID mehrfach ausgewählt oder im Read-Model doppelt |
| `hr_mocef_selection_fields_empty` | ausgewähltes Dataset ohne Felder |
| `hr_mocef_selection_field_unknown` | Feld nicht in `includedFields` oder Content |
| `hr_mocef_selection_field_duplicate` | Feld mehrfach ausgewählt |
| `hr_mocef_selection_invalid` | strukturell ungültiges Read-Model/Metadata/Optionswert |

## 3. Ausgeführte Tests und Validierung

Alle unten aufgeführten Befehle wurden auf dem Feature-Worktree ausgeführt:

```text
npx vitest run --maxWorkers=1 src/lib/mocef/hr/exportBuilder.test.ts src/lib/mocef/hr/validator.test.ts src/lib/hrWorkspaceData.test.ts
→ Test Files 3 passed (3); Tests 22 passed (22)

npx vitest run --maxWorkers=1 src/lib/mocef
→ Test Files 10 passed (10); Tests 102 passed (102)

npx tsc -b --pretty false
→ PASS (exit 0)

npm run build
→ PASS (exit 0); Vite-Warnungen (configLoader/bestehende Large Chunks) unverändert, kein Fehler
```

- `exportBuilder.test.ts`: 12/12 neue W1-Tests bestanden.
- Bestehende `src/lib/mocef`-Suite: 102/102 bestanden, keine Regression.
- Keine Produkt-UI-/Browser-/Persistenz-/Backend-/RIS-/AI-Tests oder -Änderungen.

## 4. W1-Akzeptanzkriterien

| Kriterium | Status | Nachweis |
| --- | --- | --- |
| `W1-AC-01` Einzelne Kategorie | `PASS` | `W1-UT-01` |
| `W1-AC-02` Mehrere Kategorien | `PASS` | `W1-UT-02` |
| `W1-AC-03` Alle neun Kategorien | `PASS` | `W1-UT-03` |
| `W1-AC-04` Feldauswahl | `PASS` | `W1-UT-04` |
| `W1-AC-05` Leere Auswahl | `PASS` | `W1-UT-05` |
| `W1-AC-06` Ungültige Auswahl | `PASS` | `W1-UT-05`/`W1-UT-08` |
| `W1-AC-07` Deterministische Serialisierung | `PASS` | `W1-UT-07` |
| `W1-AC-08` Validator-Kompatibilität | `PASS` | `W1-UT-08`/`W1-UT-12` |
| `W1-AC-09` Referenzintegrität | `PASS` | `W1-UT-06` |
| `W1-AC-10` Datenschutzgerechte Defaults | `PASS` | `W1-UT-09` |
| `W1-AC-11` Keine Änderung des HR-Zustands / keine Side Effects | `PASS` | `W1-UT-10` |
| `W1-AC-12` Scope-/Bestandsintegrität | `PASS` | `W1-UT-11`/`W1-UT-12` + Dateidiff |

Die übergreifenden `MC-01`–`MC-18` bleiben **`NOT_RUN`**; die W1-Tests sind keine Produkt-/UI-/Import-/Roundtrip-Abnahme.

## 5. Findings und verbleibende Einschränkungen

1. **Privacy-Opt-in für verschachtelte HR-COM-Werte:** Das bestehende Datenschema legt `placeholderValues` innerhalb von `templates[]` ab (nicht als Top-Level-Feld). Deshalb entfernt W1 verschachtelte `placeholderValues` standardmäßig und bietet mit `includeSensitiveValues: true` einen expliziten Opt-in. Die W1-Spezifikation sprach allgemein von explizitem Platzhalter-Opt-in; die konkrete API ist diese boolesche Option. W2 muss Vorschau/Warnung/Redaktion darauf abstimmen.
2. **Content-interne Referenzen:** Top-Level-`origin.sourceDatasetIds` und Relationships werden auf ausgewählte Endpunkte gefiltert; Felder innerhalb des Contents (z. B. `HR-REP.metrics[].sourceDatasetIds`) werden unverändert übernommen, da der v1-Validator sie nicht prüft (`MOCEF-GAP-05`) und W1 keine Inhalte umschreibt.
3. **Keine optionalen Kontextblöcke:** `documentContext`, `visualizationContext`, `aiTransportContext` werden in W1 nicht erzeugt (Dokument-/Diagramm-/AI-Adapter bleiben P3/Future).
4. **Keine Produktstrecke:** W1 liefert nur Bibliothek und Tests; UI/Download (W2), Import/Preview (W3), Apply/Roundtrip (W4), konsolidierte Abnahme (W5) und Career-CV-Storage-Reuse (W6) bleiben unautorisiert.
5. **Keine Vertragsänderung:** `mays.hr-workspace-exchange` bleibt v1 Alpha, `DRAFT_UNPUBLISHED`; Schema/Registry unveröffentlicht.

## 6. Governance und nächster Schritt

- `W1_IMPLEMENTATION`: autorisiert und umgesetzt (nur Feature-Branch, lokal).
- `W1_TEST_EXECUTION`: autorisiert und ausgeführt.
- `W2_W5_IMPLEMENTATION`: `NOT_AUTHORIZED`.
- `W6_CAREER_STORAGE_REUSE`: `FUTURE_DISCOVERY_ONLY`.
- `HR_PERSISTENCE`: `NOT_AUTHORIZED`; `EXTERNAL_AI`: `NOT_AUTHORIZED`; `RIS_EXTENSION`: `NOT_AUTHORIZED`.
- Dokumentationsbranch `docs/m-hr-product-roadmap-01` blieb unverändert.
- Kein Push/PR/Merge/Release/Deployment.

**Nächster Schritt:** `M-HR-MOCEF-W1-IMPLEMENTATION-01 — OWNER_REVIEW_OF_IMPLEMENTATION`.
