# MOCEF Import/Export Gap Analysis

> **Owner Decision Reconciliation (2026-12-31):** `OD-HR-08` is **`APPROVED`** (`APPROVED_SCOPE_REFINEMENT`; contract remains `DRAFT_UNPUBLISHED`); `OD-HR-MOCEF-FC-01` Option A is **`APPROVED`** as the phased in-memory development strategy; `OD-HR-MOCEF-W1-01` remains **`PENDING_OWNER`** and W1 implementation is **`NOT_AUTHORIZED`**; W2–W5 implementation is **`NOT_AUTHORIZED`**; W6 is `FUTURE_DISCOVERY_ONLY`. Historical discovery/proposal content below remains preserved as a snapshot. Current record: [MOCEF_SCOPE_APPROVAL_RECONCILIATION.md](MOCEF_SCOPE_APPROVAL_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `FUNCTIONAL_DISCOVERY_AND_COMPLETION_PLANNING` |
| Execution Mode | `DISCOVERY_ONLY` |
| Datum | 2026-12-31 |
| Docs-Branch | `docs/m-hr-product-roadmap-01` |
| Docs-Baseline | `2b6a5d76d405ec791820fed174ffe622a5c48b6f` · Tree `e1c6506e2ac6562aa2378827763d5257f9a104ff` (erwartet, sauber) |
| Remote Docs | `c7a44cdcd532e65c47dfade66eeb41479341244e` (unverändert, kein Push) |
| Analysierte Produktquelle | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` — ausschließlich lesend |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` · `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Produktziel | `A_LOCAL_HR_ASSISTANT` (`IN_MEMORY_ONLY`) |
| Governance | `WAVE_A: OWNER_ACCEPTED` · `WAVE_B planning: APPROVED` · `WAVE_B implementation: NOT_AUTHORIZED` · `WAVE_B acceptance: NOT_STARTED` · `MOCEF_IMPLEMENTATION: authorized=false` · `HR_PERSISTENCE: authorized=false` · `R05: WAITING_FOR_OWNER` |
| Grenzen | Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Produkt-/Browser-/Testausführungen; keine externe AI; kein Push/PR/Merge/Release/Deployment. |
## 1. Ausgangslage

Der HR-Vertrag ist vollständig genug für ein eigenständiges In-Memory-Austauschformat: neun Kategorien, ausgewählte Felder (`includedFields` exakt gleich den Content-Keys), Relationships, optionale Kontextblöcke, strikte Validierung, deterministischer JSON-/Markdown-Serializer. Die Produktquelle enthält jedoch **keinen** Pfad, der aus der aktuellen HR-Arbeitsfläche ein gültiges Exchange-Dokument erzeugt oder ein solches Dokument importiert und anwendet.

## 2. Exportstrecke — Ist vs. Soll (Planung)

| Schritt | Vorhanden | Fehlt / beobachtet | Beleg |
| --- | --- | --- | --- |
| Quelle | Lokale HR-Snapshots in `HrWorkspaceShell` (Job, Requirements, Interview, Prozess, Deadline, Kommunikation) | – | `HrWorkspaceShell.tsx`: React-State, `useMemo` |
| Read-Model | `buildHrWorkspaceReadModel` erzeugt `datasets`/`relationships` (9 Kategorien möglich; Bedingungen pro Kategorie) | – | `src/lib/hrWorkspaceData.ts`, `hrWorkspaceData.test.ts` |
| Auswahl | `HrDataWorkspace` erlaubt Kategorie-/Dataset-/Feldauswahl lokal; Reset-Invalidierung | Auswahl wird nicht als stabile Dokumentprojektion exportiert; kein Callback/State für Export | `HrDataWorkspace.tsx` |
| Dokument-Builder | HR-Typen `HrMocefExchangeV1` vorhanden | **Kein Builder**: kein `format/schemaVersion/exchangeId/generatedAt/sourceSystem/supportedCategories`-Zusammenbau aus Auswahl, keine Feldprojektion, keine gefilterten Relationships, keine SourceRevision/ContentHash-Logik | grep: nur Typdefinition/Tests; keine Builder-Funktion |
| Validierung | `validateHrMocefExchange` vorhanden | Read-Model/Selection wird nicht validiert; kein Export-Gate/keine Fehlermeldung | keine Aufrufer außerhalb `serializer.ts`/Tests |
| Serialisierung | `serializeHrMocefJson`, `serializeHrMocefMarkdown` vorhanden | kein Produktaufruf; kein Exportieren/Download | `src/lib/mocef/hr/serializer.ts`; UI-Hinweis |
| UI/Download | bestehendes Download-/Datei-Muster im Career-MOCEF vorhanden | kein HR-Export-Button, keine Datei-Erzeugung, keine Vorschau der zu exportierenden Version | `HrDataWorkspace.tsx`: `noExportYet`; `MOCEF_IMPORT...` |

**Folge:** `SINGLE_CATEGORY_EXPORT`, `COMBINED_CATEGORY_EXPORT`, `FULL_HR_PACKAGE_SUPPORT` sind im Produkt `NOT_IMPLEMENTED`; nur `validateHrMocefExchange`/`serializeHrMocef*` existieren als reine Bibliotheksfunktionen.

## 3. Importstrecke — Ist vs. Soll (Planung)

| Schritt | Vorhanden | Fehlt / beobachtet | Beleg |
| --- | --- | --- | --- |
| Datei-/Texteingabe | Datei-/Textmuster im Career-MOCEF | Kein HR-Dateiinput, keine Textarea, kein Drag-and-drop in HR | `HrDataWorkspace.tsx` enthält keinen `input type=file`/Handler |
| Content-Erkennung | `exchangeImportDetection.ts` erkennt Anwendung/Career-Context inhaltsbasiert | Nur Targets `mocef`/`career-context`; HR nicht enthalten; keine HR-Fehlerzuordnung | Typ `ExchangeImportTarget`; `detectExchangeImport` |
| Parser | `parseHrMocefJson`/`parseHrMocefMarkdown` vorhanden | Nicht in `exchangeImportDetection`/Importdialog verdrahtet; `parseMocefMarkdown` lehnt HR ab; JSON- und Markdown-Erkennung müssen künftig beide ohne Dateinamen-Heuristik erfolgen | `validator.ts`, `parser.ts`, `validator.test.ts` |
| Validierung | strikter HR-Validator vorhanden | Keine UI-Anzeige/Fehlercode-Mapping/i18n für `hr_mocef_*` | `validator.ts`; i18n enthält keine HR-MOCEF-Importfehlertexte |
| Vorschau/Konflikt | Career-/Career-Context-Previewmuster vorhanden | Keine HR-Preview, kein Before/After, keine Kategorie-/Dataset-Konfliktübersicht, keine Bestätigung | `MocefExchangeWorkspace`/`CareerContextExchange` nur für andere Semantik |
| Explizites Apply | Application-MOCEF-Apply/Career-Context-Apply vorhanden | Kein HR-Apply, keine Zuordnung zu HR-Modul-Snapshots, keine Recompute-Regel für abgeleitete Kategorien, kein Stale-Schutz, keine Konflikt-/Konfliktlösungspolitik | Read-Model kennt nur Snapshot->Dataset; keine inverse Funktion |
| Reset/Stale | Reset-Invalidierung für Quellen vorhanden | Import-/Preview-spezifische Invalidierung, `contentHash`/`sourceRevision`-Bindung, Doppel-Apply-Schutz fehlen | `HrWorkspaceShell`/`HrDataWorkspace`; Vertrag erlaubt optionale Provenienzhinweise, Read-Model setzt sie nicht |
| Roundtrip/Vergleich | Fixture-Test JSON<->Markdown im Contract | Kein Produkt-Export→Import→Compare/Recompute; kein `sourceDatasetIds`/Referenzvergleich | `validator.test.ts`; keine inverse Mapping-Funktion |

**Folge:** `SINGLE_CATEGORY_IMPORT`, `COMBINED_CATEGORY_IMPORT`, `SINGLE_CATEGORY_ROUNDTRIP`, `COMBINED_CATEGORY_ROUNDTRIP`, `FULL_HR_PACKAGE_SUPPORT` sind im Produkt `NOT_IMPLEMENTED`; nur der contractliche Fixture-Roundtrip ist als Bibliotheks-/Testevidenz vorhanden.

## 4. Format- und Funktionsmatrix

| Fähigkeit | JSON | Markdown | Produktstatus |
| --- | --- | --- | --- |
| HR-Dokument validieren | `validateHrMocefExchange`/`parseHrMocefJson` vorhanden | `parseHrMocefMarkdown` vorhanden (genau eine `## Maschinendaten`-Sektion, genau ein `json`-Fence) | Nur Bibliothek/Tests; kein UI/Apply |
| HR-Dokument serialisieren | `serializeHrMocefJson` vorhanden | `serializeHrMocefMarkdown` vorhanden | Nur Bibliothek/Tests; kein Builder/Download |
| Content-only-Erkennung | nicht für HR vorhanden | nicht für HR vorhanden | `exchangeImportDetection` kennt HR nicht |
| Datei-/Größenprüfung | Vertrag 1 MiB + `parseJsonStrict` maxDepth 32 | Vertrag 1 MiB + Parser | Kein HR-Dateiinput |
| Teilauswahl Felder | `includedFields` exakt = Content-Keys | gleich | Auswahl nur Preview; kein Builder |
| Relationships | validiert Ziel-IDs | gleich | Read-Model erzeugt Relationships; kein Export |
| Unbekannte Felder/Versionen | fail-closed | fail-closed | Nur Contract-Tests; kein UI-Fehlertext |
| Roundtrip-Fixture | Test vorhanden (statisch; nicht neu ausgeführt) | Test vorhanden (statisch; nicht neu ausgeführt) | Kein Produkt-Roundtrip |

## 5. Bedingte Verfügbarkeit im Read-Model

Das Read-Model erzeugt nicht jede Kategorie unter allen Umständen; ein künftiger Export-Builder muss leere/fehlende Quellen explizit behandeln, statt Kategorien zu erfinden:

| Kategorie | Read-Model-Bedingung | Quelle/Beleg |
| --- | --- | --- |
| `HR-JOB` | mindestens ein nichtleeres Job-Feld | `hrWorkspaceData.ts` `hasText`, `jobContent` |
| `HR-REQ` | Requirements-Snapshot vorhanden und mindestens ein Requirement oder Issue | `hrWorkspaceData.ts` Bedingung |
| `HR-NW` | immer ergänzt (auch bei leerem Job mit `missingData`) | `hrWorkspaceData.ts`; Test „leere job draft“ |
| `HR-INT` | Interview-Snapshot vorhanden und Fragen oder Agenda nichtleer | `hrWorkspaceData.ts` Bedingung |
| `HR-PROC` | Prozess-Snapshot vorhanden (Original + Proposal) | `hrWorkspaceData.ts` |
| `HR-DEAD` | Prozess-Snapshot vorhanden (Deadline-Draft) | `hrWorkspaceData.ts` |
| `HR-APP` | Prozess-Snapshot und `approval` vorhanden | `hrWorkspaceData.ts` |
| `HR-REP` | Prozess-Snapshot vorhanden | `hrWorkspaceData.ts` |
| `HR-COM` | Kommunikations-Snapshot vorhanden (ein Dataset pro Template) | `hrWorkspaceData.ts` |

## 6. Datenschutz-/Sicherheitsbeobachtungen

- Der HR-Validator prüft **Struktur** und **erlaubte Felder**, aber keine Auth-/Eigentümer-/Consent-Tokens (bewusst nicht im Dokument) und keine fachliche Freigabe.
- `HR-COM`: `placeholderValues` können personenbezogene Daten enthalten; Read-Model setzt Sensitivität `personal` bei Edit oder vorhandenem Wert, Content enthält das Feld aber (ggf. leer) und UI zeigt Werte in Vorschau. Ein späterer Export muss Platzhalter standardmäßig ausschließen/redigieren oder ausdrücklich opt-in verlangen (`OD-02`/Owner-Policy); noch nicht implementiert (`MOCEF-GAP-06`).
- Freitext kann sensible HR-/Unternehmensdaten enthalten; künftiger Export braucht Feldauswahl + Vorschau + Bestätigung; kein automatischer Upload/Versand/AI.
- Import ist untrusted content: kein Shell-/HTML-/AI-Ausführen; keine externen Requests; keine automatische Übernahme; `aiTransportContext` bleibt inert; Importgrößen-/Tiefenbegrenzungen vorhanden.
- Derzeit keine HR-Persistenz/kein HR-API/kein Storage; `OD-HR-05` in-memory bleibt; Career-/CV-Storage wird nicht berührt.

## 7. Abgeleitete Gaps und Tests

- Zugehörige Gap-Register-Einträge: `MOCEF-GAP-01` (Export-Builder), `MOCEF-GAP-02` (Import/Apply), `MOCEF-GAP-03` (Roundtrip/Reconciliation), `MOCEF-GAP-04` (combined/full), `MOCEF-GAP-05` (Validatorhärtung), `MOCEF-GAP-06` (Privacy/Placeholder), `MOCEF-GAP-07` (Validierungsintegration), `MOCEF-GAP-08` (Dokument-/Viz-/AI-Adapter P3). Vollständig in [MOCEF_FUNCTIONAL_GAP_REGISTER.md](MOCEF_FUNCTIONAL_GAP_REGISTER.md).
- Vorgeschlagene Akzeptanzgruppen `MC-01`–`MC-18`: [MOCEF_ACCEPTANCE_PROPOSAL.md](MOCEF_ACCEPTANCE_PROPOSAL.md).
- **Kein Ergebnis dieses Dokuments ist ein PASS ausgeführter Tests.** Vorhandene Contract-Tests sind statisch gelesen; neue Tests wurden nicht ausgeführt.
