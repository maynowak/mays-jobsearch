# MOCEF Discovery — Executive Report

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
## 1. Auftrag und Ergebnis

Diese Discovery prüft die tatsächliche Funktionsfähigkeit des bestehenden MOCEF-Datenaustauschs im Mays-HR-Workspace und erstellt eine wiederverwendungsorientierte Completion-Planung. Sie ist **reine Dokumentation und lesende Quellcode-/Evidenzanalyse**. Es wurden keine Produkt-, UI-, Backend-, Persistenz-, RIS-, AWS- oder Terraform-Änderungen und keine neuen Tests/Browser-/AI-Aufrufe ausgeführt.

**Kernergebnis:** Der HR-MOCEF-**Vertrag** (`mays.hr-workspace-exchange`, Schema v1, neun Kategorien, strenger Validator, deterministischer JSON-/Markdown-Serializer, synthetische Fixture) sowie ein **lokales Read-Model** und eine **read-only Auswahlvorschau** sind vorhanden. Ein **Export-Dokument-Builder**, eine **Produkt-Importstrecke**, eine **Apply-/Roundtrip-Logik** und ein **Export-/Import-UI** fehlen. Die aktuelle Produktoberfläche sagt dies ausdrücklich: „Der MOCEF-Export ist hier nicht aktiviert.“ / „MOCEF export is not enabled here.“

## 2. Preflight

| Prüfung | Ergebnis |
| --- | --- |
| Docs-Branch | `docs/m-hr-product-roadmap-01` — PASS |
| Docs-HEAD | `2b6a5d76d405ec791820fed174ffe622a5c48b6f` — PASS |
| Docs-Tree | `e1c6506e2ac6562aa2378827763d5257f9a104ff` — PASS |
| Worktree zu Beginn | clean — PASS |
| SSH-Signatur | gültig verifiziert (`git verify-commit` mit vorhandenem Signer) — PASS |
| Remote-HEAD | `c7a44cdcd532e65c47dfade66eeb41479341244e` — erwartet, unverändert |
| Produkt-Quellworktree | `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef` — clean, nur lesend verwendet |
| Main / Integration | `main 5ad627eaaf4287553759372afe8165bd567e2f36` / `integration 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` — unverändert |
| Neue Tests/Browser/AI | keine ausgeführt — PASS |
| Bestehende Owner-Entscheidungen | gelesen; nicht verändert; `OD-HR-06`, `OD-HR-07`, `OD-HR-08` bleiben `PENDING_OWNER`; `OD-HR-WAVE-B-SCOPE-01` bleibt unverändert |

## 3. Tatsächlicher Funktionsstand

| Bereich | Befund |
| --- | --- |
| HR-MOCEF-Vertrag | `src/lib/mocef/hr/types.ts`: Format `mays.hr-workspace-exchange`, Schema-ID `.../v1`, SchemaVersion `1`, 9 Kategorien `HR-JOB`, `HR-REQ`, `HR-NW`, `HR-INT`, `HR-PROC`, `HR-DEAD`, `HR-COM`, `HR-APP`, `HR-REP`; Limits 1 MiB, 250 Datasets, 500 Relationships, 500 Items/Dataset, 50.000 Zeichen; Kontextmetadaten `documentContext`, `visualizationContext`, `aiTransportContext` (inert). |
| Validator/Parser/Serializer | `src/lib/mocef/hr/validator.ts`: `validateHrMocefExchange`, `parseHrMocefJson`, `parseHrMocefMarkdown`; nutzt `parseJsonStrict` (Duplicate-Key/Depth/Trailing-Data) und Allowlist/Struktur-/Referenzprüfungen. `src/lib/mocef/hr/serializer.ts`: `serializeHrMocefJson` (bestehendes `stableStringify`), `serializeHrMocefMarkdown` (ein `## Maschinendaten`-Block mit `json`-Fence). |
| Read-Model | `src/lib/hrWorkspaceData.ts`: `buildHrWorkspaceReadModel(snapshot)` erzeugt DTO-förmige `datasets` und `relationships` aus den lokalen React-Snapshots; keine Persistenz, kein Netzwerk, keine Validator-Ausführung. |
| Auswahl/Preview-UI | `src/components/HrDataWorkspace.tsx`: 9 Kategorien, Kategorie-/Dataset-/Feldauswahl, lokale Vorschau, Beziehungen, Missing-Data-Hinweise, „Auswahl zurücksetzen“, expliziter Hinweis „kein MOCEF-Export“; Auswahl ist interner React-State. |
| Quelle der HR-Daten | `HrWorkspaceShell.tsx` hält Jobbeschreibung, Requirements-, Interview-, Prozess- und Kommunikations-Snapshots in React-State; kein HR-API-/Repository-/Persistenzpfad; Reset invalidiert betroffene Auswahlen. |
| Export | **Nicht implementiert**: kein Builder von Read-Model + Auswahl zu `HrMocefExchangeV1`, kein Aufruf von `serializeHrMocefJson`/`markdown` außerhalb der Bibliothek/Tests, kein Download/Export-Button. |
| Import | **Nicht implementiert**: keine Datei-/Text-/JSON-/Markdown-Importstrecke in HR; `parseHrMocef*` ist nicht an UI/Apply angebunden; bestehende `exchangeImportDetection` kennt nur `mocef` und `career-context`; `parseMocefMarkdown` lehnt HR ab. |
| Roundtrip | **Nicht implementiert im Produkt**: nur vertraglicher Fixture-Test (JSON/Markdown-Roundtrip des synthetischen 9-Kategorien-Fixtures); kein Produkt-Export→Import→Vergleich/Apply und keine Modul-State-Übernahme. |

## 4. Kategorien und Funktionsklassifikation

**MOCEF_CATEGORIES_TOTAL: 9.** Alle neun IDs wurden aus `HR_MOCEF_CATEGORIES` im Repository übernommen; keine Kategorie erfunden:

| ID | Tatsächliche Bezeichnung / Quelle | Datenmodell + Read-Model + Preview | Import | Export | Roundtrip | Gesamtstatus |
| --- | --- | --- | --- | --- | --- | --- |
| `HR-JOB` | Jobbeschreibung (Recruiting) — user-authored | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |
| `HR-REQ` | Requirements-Analyse (HR Intelligence) — derived | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |
| `HR-NW` | New-Work-Findings (Recruiting) — derived | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |
| `HR-INT` | Interviewvorbereitung/Agenda — derived/user-authored | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |
| `HR-PROC` | Prozessentwurf original/proposal (Prozessmanagement) — synthetic/user-authored | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |
| `HR-DEAD` | Fristen/Aktivitäten (Prozessmanagement) — synthetic/user-authored/derived | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |
| `HR-COM` | Kommunikationsvorlagen (Kommunikation) — synthetic/user-authored | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |
| `HR-APP` | Freigabeprozess-Analyse (Prozessmanagement) — derived | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |
| `HR-REP` | Bürokratie-Dashboard-Snapshot (Prozessmanagement) — derived | vorhanden | nicht implementiert | nicht implementiert | nicht implementiert | `IMPLEMENTED_PARTIAL` |

**Zählweise:** `CATEGORIES_IMPLEMENTED = 0` (keine Kategorie hat einen vollständigen Produkt-Datenaustausch); `CATEGORIES_PARTIAL = 9` (Vertrag + Read-Model + Preview, aber Import/Export/Roundtrip fehlen); `CATEGORIES_PREVIEW_ONLY = 0` (alle neun sind zusätzlich typisiert/validiert/read-model-fähig); `CATEGORIES_NOT_IMPLEMENTED = 0` auf Kategorieexistenz-Ebene (die Austauschfunktion ist dagegen für alle neun nicht implementiert). Details: [MOCEF_CATEGORY_CAPABILITY_MATRIX.md](MOCEF_CATEGORY_CAPABILITY_MATRIX.md).

## 5. Single / Combined / Full / Roundtrip

| Arbeitsweise | Status | Begründung |
| --- | --- | --- |
| Einzelne Kategorie exportieren | `NOT_IMPLEMENTED` | Kein Export-Builder/Download; Contract-Serializer vorhanden, aber nicht verdrahtet. |
| Einzelne Kategorie importieren | `NOT_IMPLEMENTED` | Kein HR-Import-Dialog/-Apply; `parseHrMocef*` nur Bibliothek. |
| Einzelne Kategorie Roundtrip | `NOT_IMPLEMENTED` | Nur synthetischer Contract-Fixture-Roundtrip-Test; kein aktueller Modul-Snapshot-Roundtrip. |
| Mehrere Kategorien auswählen | Teilweise vorhanden | UI erlaubt mehrere Datasets/Kategorien/Felder und zeigt Beziehungen; kein kombiniertes Paket. |
| Kombiniertes Paket Export/Import/Roundtrip | `NOT_IMPLEMENTED` | Keine Dokumentbildung/Import-/Apply-Strecke. |
| Vollständiges HR-Paket | `CONTRACT_ONLY` | Fixture/Validator unterstützen alle 9 Kategorien; kein Produkt-Builder, kein Vollpaket-Export/Import; Read-Model kann bei befüllten Quellen alle 9 erzeugen. |
| Produktweiter Roundtrip/Apply | `NOT_IMPLEMENTED` | Keine Mapping-/Konflikt-/Stale-/Recompute-Logik. |

Alle vorgeschlagenen Abnahmegruppen `MC-01`–`MC-18` stehen auf **`NOT_RUN`**; siehe [MOCEF_ACCEPTANCE_PROPOSAL.md](MOCEF_ACCEPTANCE_PROPOSAL.md) und [MOCEF_SINGLE_COMBINED_ROUNDTRIP_MATRIX.md](MOCEF_SINGLE_COMBINED_ROUNDTRIP_MATRIX.md).

## 6. Wiederverwendung und neue Adapter

- **Direkt wiederverwendbar:** HR-Typen/Schema/Registry (Draft), HR-Validator/Parser, HR-Serializer, `parseJsonStrict`, `stableStringify`, HR-Read-Model, HR-Fixture/Testmuster; die HR-Module bleiben Quellen für lokale Snapshots.
- **Mit kleiner Anpassung/Adapter:** `HrDataWorkspace` (Auswahl-Callback/Export-/Import-Aktionen), `exchangeImportDetection.ts` + `ExchangeImportDialog.tsx` (neuer HR-Target und Content-Erkennung für JSON/Markdown), Datei-/Download-/Epoch-/Fehler-UX-Muster aus bestehendem MOCEF (nicht dessen Application-Semantik).
- **Nur als Muster, nicht direkt:** `MocefExchangeWorkspace.tsx`, `MocefWorkflowPanel.tsx`, `CareerContextExchange.tsx`; diese sind an `ApplicationRepository`/Application-Operationen bzw. Career-Context gebunden.
- **Nicht für HR-Semantik wiederverwenden:** `MocefApplicationDocument`, `MocefCareerDocument`, `validateApplicationDocument`, `validateCareerDocument`, `previewMocefImport`, `applyMocefImport`, Application-Repository/Workflow-Engine, RIS/CV-Storage.
- **Benötigte neue Adapter (Planung, nicht Implementierung):** (1) Export-Dokument-Builder/Selection-Projektion, (2) Export-UI/Serialisierung/Download, (3) HR-Import-Erkennung im gemeinsamen Dialog, (4) Import-Preview/Validierungs-/Fehleradapter, (5) expliziter Apply-/Roundtrip-/Reconciliation-Adapter. Details: [MOCEF_ARCHITECTURE_REUSE_REPORT.md](MOCEF_ARCHITECTURE_REUSE_REPORT.md).

## 7. Funktionale Lücken

Vorgeschlagener Gap-Register-Stand: **8 Lücken** — `P0: 2`, `P1: 2`, `P2: 3`, `P3: 1`. Kein künstlicher P0: die beiden P0-Lücken sind die fehlende Export-Dokumentbildung und die fehlende Import-/Apply-Strecke, ohne die kein gültiger Datenaustausch im Produkt möglich ist. Vollständige YAML-Einträge: [MOCEF_FUNCTIONAL_GAP_REGISTER.md](MOCEF_FUNCTIONAL_GAP_REGISTER.md).

## 8. Bestehende Tests und Evidenz

- `src/lib/mocef/hr/validator.test.ts` (statisch 7 `it()`-Fälle, vorhandene Evidenz; **nicht neu ausgeführt**): 9-Kategorien-Validierung, deterministischer JSON-/Markdown-Roundtrip mit Fixture, Auswahlfeld-/Included-Fields-Kohärenz, unbekannte Formate/Versionen/Properties, doppelte IDs/fehlende Referenzen, malformed/ambiguous/oversized Inputs, Trennung von Career-MOCEF und inerter AI-Kontext.
- `src/lib/hrWorkspaceData.test.ts` (statisch 3 Fälle): Read-Model aus lokalen Snapshots, keine Persistenz, leere Job-Quelle, Provenance-Unterscheidung.
- `src/components/HrWorkspaceNavigation.test.tsx`: Datenbereichsauswahl/Preview/Reset-Fälle (u. a. Prozess-, Interview-, Kommunikation-Reset).
- Bestehender Funktionsnachweis `docs/reports/MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md` (lokal vorhanden; kein neuer Lauf): 16-Datei-Gruppe HR/Career/MOCEF mit 144 PASS, E2E-Annahmen, Build PASS; ausdrücklich keine Export-/Import-Implementierung und kein vollständiger Suite-PASS.
- **Keine** vorhandenen HR-Import-/Export-/Apply-/Roundtrip-Tests oder HR-MOCEF-E2E-Tests gefunden. Keine Tests wurden in diesem Auftrag neu ausgeführt; statische Existenz ist kein PASS.

## 9. Governance- und Datenschutzgrenzen

- `OD-HR-05` (`APPROVED`): Target A bleibt `IN_MEMORY_ONLY`; keine HR-Persistenz, kein Backend, keine Datenbank, kein HR-Storage-Schlüssel.
- `OD-HR-12` (`APPROVED`): deterministisch lokal; keine externen AI-Dienste/Aufrufe; `aiTransportContext` ist inerte Daten, kein Prompt/Tool/Endpoint.
- `OD-HR-08` bleibt `PENDING_OWNER`; diese Discovery ändert die ursprüngliche Entscheidung nicht. Ein separater Vorschlag `OD-HR-MOCEF-FC-01` wird in [MOCEF_OWNER_DECISION_PROPOSAL.md](MOCEF_OWNER_DECISION_PROPOSAL.md) zur Owner-Entscheidung vorbereitet.
- **Storage-Abhängigkeit:** `CAREER_CV_STORAGE_REUSE` ist ausschließlich **`FUTURE_DISCOVERY_ONLY`** und nachrangig **nach** funktionaler MOCEF-Completion; bestehende CV-Speicherroutinen werden nicht verändert, bestehende Benutzerisolation wird nicht automatisch als nachgewiesen behandelt. Details in [MOCEF_IMPLEMENTATION_WAVES.md](MOCEF_IMPLEMENTATION_WAVES.md) und [MOCEF_ARCHITECTURE_REUSE_REPORT.md](MOCEF_ARCHITECTURE_REUSE_REPORT.md).
- Geschützte Baseline unverändert: Wave A `OWNER_ACCEPTED` (18/18), Feature-Inventar 24, Domain-Mapping 7/50/17/15, Kompetenzmapping 30/115/69/35, Produktentscheidungen 3 `APPROVED` / 9 `PENDING_OWNER`, Wave-B-Planung `APPROVED` mit 0 Implementierungsautorisierungen, formale Wave-B-Abnahme 12 / 0 / 0 / 12 `NOT_STARTED`, R05 `WAITING_FOR_OWNER` (0/42, `UNASSIGNED`).

## 10. Deliverables

- [MOCEF_COMPONENT_INVENTORY.md](MOCEF_COMPONENT_INVENTORY.md)
- [MOCEF_CATEGORY_CAPABILITY_MATRIX.md](MOCEF_CATEGORY_CAPABILITY_MATRIX.md)
- [MOCEF_IMPORT_EXPORT_GAP_ANALYSIS.md](MOCEF_IMPORT_EXPORT_GAP_ANALYSIS.md)
- [MOCEF_SINGLE_COMBINED_ROUNDTRIP_MATRIX.md](MOCEF_SINGLE_COMBINED_ROUNDTRIP_MATRIX.md)
- [MOCEF_ARCHITECTURE_REUSE_REPORT.md](MOCEF_ARCHITECTURE_REUSE_REPORT.md)
- [MOCEF_FUNCTIONAL_GAP_REGISTER.md](MOCEF_FUNCTIONAL_GAP_REGISTER.md)
- [MOCEF_ACCEPTANCE_PROPOSAL.md](MOCEF_ACCEPTANCE_PROPOSAL.md)
- [MOCEF_IMPLEMENTATION_WAVES.md](MOCEF_IMPLEMENTATION_WAVES.md)
- [MOCEF_OWNER_DECISION_PROPOSAL.md](MOCEF_OWNER_DECISION_PROPOSAL.md)

**Nächster Schritt:** `OWNER_REVIEW_OF_MOCEF_FUNCTIONAL_COMPLETION_PLAN` — Owner entscheidet über Scope/Reihenfolge; keine automatische Implementierung, keine neue Abnahme, kein Push/Merge/Release/Deployment.
