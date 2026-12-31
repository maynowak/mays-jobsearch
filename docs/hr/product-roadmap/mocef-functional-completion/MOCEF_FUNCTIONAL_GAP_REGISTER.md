# MOCEF Functional Gap Register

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
## 1. Registerstatus und Zählung

Dieses Dokument ist das **vorgeschlagene funktionale Gap-Register** der Discovery. Es ersetzt keine bestehenden Feature-/Gap-Register (`HR_FEATURE_INVENTORY.json` mit `HR-DATA-01`/`HR-MOCEF-01`, `HR_GAP_ANALYSIS.md`); es verweist darauf und dokumentiert die aus der lesenden Funktionsanalyse abgeleiteten konkreten Lücken. Alle Einträge haben `implementationAuthorized: false`; kein Eintrag ist eine Implementierungsfreigabe.

| Priorität | Anzahl | Bedeutung nach Auftrag |
| --- | --- | --- |
| `P0` | 2 | Kernfunktion verhindert einen gültigen Datenaustausch: kein Export-Dokument-Builder, keine Import-/Apply-Strecke |
| `P1` | 2 | Wichtige Abläufe nur teilweise funktionsfähig: Roundtrip/Reconciliation, kombinierte/full-Paketprojektion |
| `P2` | 3 | Qualitäts-/Validierungs-/Privacy-Verbesserungen: Validator-Semantik, Platzhalter-/Privacy-Policy, Validator-Integration/Fehler |
| `P3` | 1 | Optionale spätere Erweiterung: Dokument-/Visualisierungs-/AI-Kontextadapter |
| **Gesamt** | **8** | **0 künstliche P0; 0 Implementierungsautorisierungen** |

## 2. Gap-Einträge

```yaml
gapId: MOCEF-GAP-01
component: HrWorkspaceShell / HrDataWorkspace / hrWorkspaceData -> neuer HR-Exchange-Dokument-Builder, HR-Serializer-Anbindung, Export-UI
category: Alle 9 (HR-JOB, HR-REQ, HR-NW, HR-INT, HR-PROC, HR-DEAD, HR-COM, HR-APP, HR-REP); besonders Single-/Combined-/Full-Export
expectedBehavior: Aus der lokalen Read-Model-Auswahl (Kategorien, Datasets, Felder, Beziehungen) wird ein gültiges `HrMocefExchangeV1` erzeugt,
  mit `validateHrMocefExchange` geprüft und über `serializeHrMocefJson`/`serializeHrMocefMarkdown` lokal exportiert (Vorschau/Bestätigung; keine
  Persistenz/Requests).
actualBehavior: Nur Auswahl-/Preview-UI; kein Dokument-Builder, keine Serializer-/Download-Anbindung; `HrDataWorkspace` zeigt `noExportYet` /
  „MOCEF-Export ist hier nicht aktiviert“.
evidence: '`src/components/HrDataWorkspace.tsx` (Auswahl-State, `noExportYet`), `src/lib/hrWorkspaceData.ts`, `src/lib/mocef/hr/serializer.ts`
  (nur Bibliothek), `validator.test.ts` (nur Fixture), `HR_DATA_WORKSPACE_02`-Bericht (kein Export); statische Suche: keine Builder-Funktion.'
impact: Kein gültiger HR-MOCEF-Datenaustausch im Produkt möglich; `MC-01`–`MC-03`, `MC-06`–`MC-07`, `MC-10` blockiert; Benutzer können nur Vorschau
  auswählen.
priority: P0
reuseCandidate: '`HrMocefExchangeV1`, `validateHrMocefExchange`, `serializeHrMocefJson/Markdown`, `buildHrWorkspaceReadModel`, `HrDataWorkspace`-Auswahl,
  `stableStringify`; Download-/Epoch-Muster aus `MocefExchangeWorkspace` nur als Muster.'
estimatedComplexity: M
dependencies:
- OD-HR-08 (Scope, unverändert PENDING_OWNER)
- Freigabe durch separaten Owner-Beschluss
- Privacy-/Feldauswahlpolicy (`MOCEF-GAP-06`)
- ggf. `MOCEF-GAP-04`/`05`
recommendedAction: Einen kleinen reinen Builder + Selection-Callback planen/implementieren (nach Freigabe), danach JSON-/Markdown-Download mit
  Validierung, Vorschau und expliziter Aktion in HR-Data-Workspace integrieren; keine Persistenz/Requests/RIS.
ownerDecisionRequired: true
implementationAuthorized: false
```

```yaml
gapId: MOCEF-GAP-02
component: HrDataWorkspace / `ExchangeImportDialog` / `exchangeImportDetection.ts` / neuer HR-Import-Adapter
category: Alle 9; Import von JSON/Markdown für Einzel-, kombinierte und vollständige Pakete
expectedBehavior: Lokales HR-Datei-/Text-Importieren erkennt HR-MOCEF inhaltsbasiert, parst/validiert über `parseHrMocefJson`/`parseHrMocefMarkdown`,
  zeigt Fehler/Vorschau ohne Apply und verlangt explizite Bestätigung; unbekannte Versionen/Felder/Referenzen werden fail-closed abgelehnt.
actualBehavior: Kein HR-Dateiinput/-Importpfad; `parseHrMocef*` ist nicht an UI/Detection/Apply angebunden; `exchangeImportDetection` kennt nur
  `mocef`/`career-context`; `parseMocefMarkdown` lehnt HR ab; keine HR-Fehlermeldungen/i18n; kein Apply.
evidence: '`src/components/HrDataWorkspace.tsx` (kein File-/Import-Handler), `src/lib/import/exchangeImportDetection.ts` (`ExchangeImportTarget`
  nur zwei Werte), `src/lib/mocef/parser.ts` Dispatch nur Application/Career, `src/lib/mocef/hr/validator.test.ts` (separater Test), keine HR-Importtests.'
impact: Externe HR-MOCEF-Daten können nicht verarbeitet werden; `MC-04`, `MC-08`, `MC-10` blockiert; keine Fehler-/Sicherheitsstrecke für untrusted
  HR-Dateien.
priority: P0
reuseCandidate: '`parseHrMocefJson`, `parseHrMocefMarkdown`, `validateHrMocefExchange`, `parseJsonStrict`; Content-only-Detection-/Dialogmuster
  und Datei-/Epoch-Muster aus `exchangeImportDetection.ts`/`ExchangeImportDialog.tsx`/`MocefExchangeWorkspace.tsx` (Muster).'
estimatedComplexity: L
dependencies:
- '`MOCEF-GAP-01` (Gegenstück/Builder)'
- OD-HR-08
- Import-/Apply-Semantik `OD-03` und Privacy `OD-02`
- '`MOCEF-GAP-03`'
recommendedAction: HR-Target in gemeinsamer Detection/Dialog vorbereiten, Parser/Validator ohne Dateinamen-Heuristik anbinden, Preview/Fehler/Explizite
  Bestätigung planen; Apply erst mit sauberer Semantik (Gap-03); keine Career-/Application-Parser verwässern.
ownerDecisionRequired: true
implementationAuthorized: false
```

```yaml
gapId: MOCEF-GAP-03
component: HR-Import-Apply / Roundtrip-/Reconciliation-Adapter zwischen `HrMocefExchangeV1` und HR-Modul-Snapshots
category: Alle 9; insbesondere `HR-JOB`, `HR-INT` (Agenda), `HR-PROC` (original/proposal), `HR-DEAD`, `HR-COM`; abgeleitete `HR-REQ`/`HR-NW`/`HR-APP`/`HR-REP`
  nur recompute
expectedBehavior: Export→Import→Validierung→Vergleich erhält definierte Daten/Reihenfolge/Provenienz; explizite, bestätigte Übernahme in passende
  lokale Drafts; abgeleitete Kategorien werden neu berechnet statt als Fakten übernommen; Stale-/Konflikt-/Doppel-Apply-Fälle werden reproduzierbar
  blockiert oder gekennzeichnet.
actualBehavior: Kein Apply-/Roundtrip-Adapter, keine inverse Abbildung, keine Konflikt-/Stale-/Recompute-Policy, keine `sourceRevision`/`contentHash`-Bindung
  im Read-Model; nur synthetischer Fixture-JSON/Markdown-Roundtrip-Test im Vertrag.
evidence: '`src/lib/hrWorkspaceData.ts` (einseitig Snapshot->Dataset; Provenienz nur kind/module/sourceDatasetIds), `validator.test.ts` (Fixture-Roundtrip),
  keine Apply-Funktion, keine #Roundtrip-Tests; `validator.ts` prüft nicht alle internen/kreuzkategorialen Referenzen.'
impact: '`MC-05`, `MC-09`, `MC-10`, `MC-18` blockiert; ungeklärte Datenverlust-/Konflikt-/Rechtefragen; Import darf ohne diese Semantik nicht
  schreibend wirken.'
priority: P1
reuseCandidate: '`HrMocefExchangeV1`, Validator/Parser, `hrWorkspaceData`-Typen, HR-Modul-Snapshot-Typen, Reset-/Selection-Invalidierung; Career-`preview`-/`importPresentation`-Muster
  nur als Referenz (andere Semantik).'
estimatedComplexity: L
dependencies:
- '`MOCEF-GAP-01`'
- '`MOCEF-GAP-02`'
- OD-HR-08
- Vertragsdoku OD-02/OD-03
- Privacy `MOCEF-GAP-06`
- Validatorhärtung `MOCEF-GAP-05` nach Bedarf
recommendedAction: Vor Implementierung explizite Kategorie-Mapping-Tabelle (editable vs derived/recompute), Konflikt-/Stale-Policy und Akzeptanztests
  `MC-05/09/10/18` festlegen; danach kleiner inkrementeller Apply-Adapter ohne HR-Persistenz.
ownerDecisionRequired: true
implementationAuthorized: false
```

```yaml
gapId: MOCEF-GAP-04
component: HR-Exchange-Dokument-Builder / Relationships-/Paketprojektion
category: Kombinierte Kategorien und vollständiges 9-Kategorien-Paket; Relationships, `supportedCategories`, Field-Projektion
expectedBehavior: Builder kann eine Auswahl mehrerer Kategorien und ein vollständiges HR-Paket konsistent bilden; `supportedCategories`/`includedFields`/Content/Relationships
  sind regelkonform; nicht ausgewählte/fehlende Kategorien werden nachvollziehbar behandelt (kein Erfinden).
actualBehavior: Auswahl kann lokal mehrere Kategorien markieren; Read-Model liefert Beziehungen; Contract-Fixture enthält alle 9; kein Produkt-Builder,
  keine Vollpaket-/Teilauswahlregeln, keine Vollpaket-E2E-Evidenz; kategoriebedingte Read-Model-Lücken (HR-REQ/INT/APP/COM) nicht als Paketlogik
  behandelt.
evidence: '`HrDataWorkspace.tsx` (Mehrfachauswahl/Preview), `hrWorkspaceData.ts` (Relationships aus `origin.sourceDatasetIds`, bedingte Datasets),
  `fixtures.ts` (9 Kategorien), `validator.test.ts` (Fixture-Kategorien), kein Builder; `hrWorkspaceData.test.ts` prüft nicht alle 9 in einem
  Snapshot.'
impact: '`MC-06`–`MC-10` (combined/full) nicht erfüllbar; unklare `supportedCategories`-/leere-Kategorie-Semantik kann zu Validierungs- oder Datenvollständigkeitsfehlern
  führen.'
priority: P1
reuseCandidate: '`HrMocefExchangeV1`, `buildHrWorkspaceReadModel`, `HR_MOCEF_CATEGORIES`, Validator/Serializer, Fixture als Referenz; keine Career-Portfolio-Logik.'
estimatedComplexity: M
dependencies:
- '`MOCEF-GAP-01`'
- '`MOCEF-GAP-06` (Privacy/Fields)'
- OD-HR-08; ggf. OD-02 Kategorien-/Feldauswahl
recommendedAction: Im Builder Selection-/Full-Package-Regeln definieren (leere Kategorien, Missing Data, Relationships-Filter, Kategorienreihenfolge),
  mit kombinierten/full Tests abdecken; keine automatische Kategorieanreicherung.
ownerDecisionRequired: true
implementationAuthorized: false
```

```yaml
gapId: MOCEF-GAP-05
component: '`src/lib/mocef/hr/validator.ts` / HR-Vertrag v1 (Draft)'
category: 'Mehrere: `HR-REQ`, `HR-INT`, `HR-APP`, `HR-REP`, `HR-COM`; ggf. `HR-JOB`; Querverweise/IDs/Template-Allowlist'
expectedBehavior: 'Import-/Export-Validierung lehnt semantisch ungültige Dokumente reproduzierbar ab: doppelte interne IDs, unbekannte Cross-References
  (z. B. Agenda-`questionIds`, Requirement-`affectedRequirementIds`, Approval-`dependsOnStageIds`/`sourceStepId`, Report-`sourceDatasetIds`, Communication-`templateId`/Duplicate),
  leere Pflichtinhalte wo fachlich nötig.'
actualBehavior: Validator prüft Envelope/Content-Keys/Typen/Enums, Limits, Dataset-/Relationship- und Prozess-/Deadline-Binnenreferenzen; mehrere
  interne IDs/Querverweise und Template-IDs werden nicht geprüft; HR-JOB-Felder sind alle optional (auch leere Strings); `contentHash` ist nur
  optionaler String ohne Verifikation.
evidence: '`src/lib/mocef/hr/validator.ts` (`validateRequirementItems`, `validateInterviewContent`, `validateApprovalContent`, `validateCommunicationContent`,
  `validateReportContent`, `validateJobContent`), `types.ts` (optionale Felder/Strings), `validator.test.ts` (allgemeine Negativtests, keine o.
  g. Semantikfälle).'
impact: Strukturell gültige, aber semantisch inkonsistente Pakete könnten Import/Apply erreichen; Fehlzuordnung/verwaiste Referenzen; Qualitäts-/Sicherheitsrisiko
  für spätere Konfliktauflösung.
priority: P2
reuseCandidate: Bestehender `validateHrMocefExchange`; Contract-Tests; `HrRequirementExchangeItem`/`HrInterview...`/etc. Typen.
estimatedComplexity: M
dependencies:
- '`MOCEF-GAP-02`/`03` (Import/Apply)'
- OD-HR-08/Contract-Governance
- Versionierungsentscheidung; keine eigenmächtige Vertragsänderung
recommendedAction: Zunächst dokumentieren, welche Lockerungen absichtliche Partial-Snapshot-Semantik sind; dann benötigte Härtungen (v1 kompatibel
  oder v2 nach Owner-Entscheidung) mit Negativtests planen; keine stillschweigende Formatänderung.
ownerDecisionRequired: true
implementationAuthorized: false
```

```yaml
gapId: MOCEF-GAP-06
component: '`HrDataWorkspace` / `hrWorkspaceData` / künftiger Export-Builder (Privacy-/Placeholder-Policy)'
category: '`HR-COM` primär; alle Kategorien mit `internal`/`personal`/`sensitive`-Inhalten und Freitext'
expectedBehavior: Export enthält nur ausdrücklich ausgewählte Felder; `HR-COM`-Platzhalterwerte sind standardmäßig ausgeschlossen oder redigiert
  und nur mit ausdrücklicher Freigabe enthalten; Nutzer sehen Sensitivität/Umfang vor Export; keine unbeabsichtigte Offenlegung in Datei/Preview/AI.
actualBehavior: Sensitivitätslabels und Feldauswahl vorhanden; Read-Model baut `placeholderValues` in Content (auch leer) und Preview zeigt ausgewählte
  Werte unmaskiert; keine Export-/Redaktions-/Default-Ausschluss-/Warnlogik; kein Export existiert.
evidence: '`src/lib/hrWorkspaceData.ts` (`hr-communication-*`, `placeholderValues`, `sensitivity=personal`), `HrDataWorkspace.tsx` (Feldauswahl/Preview,
  `labelField`), Vertragsdoku Abschnitt 7 („future export UI must omit them by default“), keine Redaktionsfunktion.'
impact: Bei späterem Export Datenschutzrisiko für personenbezogene Platzhalter/Freitexte; blockiert Privacy-Freigabe und `OD-02`; nicht automatisch
  als sicher behandelt.
priority: P2
reuseCandidate: Sensitivity-Labels, Feld-/Dataset-Selektion, Preview, bestehende HR-Communications-/Workspace-Grenzen; Privacy-/Export-Preview-Muster
  aus bestehendem MOCEF nur als Referenz.
estimatedComplexity: M
dependencies:
- '`MOCEF-GAP-01`'
- OD-HR-08
- OD-02/Privacy-Policy
- bestehende `OD-HR-05`/`OD-HR-12`-Grenzen
recommendedAction: Export-Default-Policy (Platzhalter omit/redigieren, Opt-in pro Feld, Warnung/Vorschau, keine Persistenz/Requests) vor Implementierung
  mit Owner/Privacy abstimmen und testen; keine HR-Kommunikation senden.
ownerDecisionRequired: true
implementationAuthorized: false
```

```yaml
gapId: MOCEF-GAP-07
component: '`hrWorkspaceData` / `HrDataWorkspace` / künftiger Builder-Validator-Pfad'
category: Alle 9; Validierungsintegration/Fehler-UI
expectedBehavior: Jedes zu exportierende oder importierte HR-Dokument wird vor Anzeige/Download/Apply mit `validateHrMocefExchange` geprüft; Fehler
  werden strukturiert angezeigt und blockieren Aktion; Parität zwischen Read-Model-Daten und Schema wird getestet.
actualBehavior: Read-Model erzeugt DTO-förmige Datasets ohne Validatoraufruf; `HrDataWorkspace` zeigt keine Validierungsfehler; Validator ist
  ausschließlich Bibliotheks-/Testaufruf; keine Schema-/Builder-Paritätstests.
evidence: '`hrWorkspaceData.ts` (kein `validateHrMocefExchange`-Import), `HrDataWorkspace.tsx` (keine Validator-/Fehlerpfade), `validator.test.ts`
  (Fixture, nicht Read-Model), `hrWorkspaceData.test.ts` (Read-Model ohne Validator).'
impact: Künftige Exporte/Importe könnten ungültige Dokumente erst spät oder gar nicht erkennen; Fehler nicht reproduzierbar für Nutzer; Zusicherung
  „gültiges MOCEF-Dokument“ nur bei Pflichtvalidierung verlässlich.
priority: P2
reuseCandidate: '`validateHrMocefExchange`, `HrMocefContractError` (Code/Path), i18n-/Fehlermuster aus bestehendem MOCEF-Import; `hrWorkspaceData`-Read-Model.'
estimatedComplexity: S
dependencies:
- '`MOCEF-GAP-01`/`02`'
- '`MOCEF-GAP-05` soweit Semantik geändert wird'
recommendedAction: Builder/Import müssen Validator zwingend aufrufen; strukturierte Fehler (Code/Path) auf DE/EN-UI abbilden; Tests für valide
  und absichtlich ungültige Auswahl-/Importfälle vorsehen.
ownerDecisionRequired: false
implementationAuthorized: false
```

```yaml
gapId: MOCEF-GAP-08
component: '`documentContext` / `visualizationContext` / `aiTransportContext` (bestehende Vertragsmetadaten); künftige Adapter'
category: Nicht-datenkernbezogene Kontextmetadaten; alle Kategorien optional
expectedBehavior: 'Falls später gewünscht: kontrollierte Dokument-/Diagramm-/AI-Adapter; heute ausdrücklich nicht Teil des funktionalen In-Memory-Austauschs.'
actualBehavior: Nur inerte Vertragsmetadaten/Validatorfelder; kein Generator, Renderer, externer AI-/Provider-Aufruf oder Transport; `aiTransportContext`
  ohne Prompt/Tools/Endpoint; UI/Export existiert nicht.
evidence: '`src/lib/mocef/hr/types.ts` (`HrMocefDocumentContext`, `HrMocefVisualizationContext`, `HrMocefAiTransportContext`), `validator.ts`
  (Allowlist/keine AI-Ausführung), Vertragsdoku Abschnitt 4, `HR_FEATURE_INVENTORY.json` `HR-DOC-01`/`HR-VIZ-01`/`HR-AI-01`, keine Adapterdateien.'
impact: Kein Einfluss auf Kern-Datenaustausch (keine P0/P1-Funktionsblockade); optionale künftige Produkt-/Rechte-/Kostenfragen; externe AI ist
  für Target A ausgeschlossen.
priority: P3
reuseCandidate: Vertragsmetadaten und Validator; sonst keine Wiederverwendung ohne eigenen Adapter/Entscheid.
estimatedComplexity: M
dependencies:
- OD-04/05/06
- OD-HR-12 (keine externe AI in Target A)
- separate Privacy/Consent/Kosten-Freigabe; nicht Teil erster Wellen
recommendedAction: In erster MOCEF-Funktionsvervollständigung nicht implementieren; nur als optionale spätere Discovery führen; keine AI-/Dokument-/Diagramm-Implementierung
  ableiten.
ownerDecisionRequired: true
implementationAuthorized: false
```

## 3. Zuordnung zu Akzeptanzgruppen und Wellen

| Gap | Blockierte/berührte Akzeptanzgruppen | Mögliche Welle (Planung, unautorisiert) |
| --- | --- | --- |
| `MOCEF-GAP-01` | `MC-01`–`MC-03`, `MC-06`–`MC-07`, `MC-10` | W1/W2 Export-Builder/UI |
| `MOCEF-GAP-02` | `MC-04`, `MC-08`, `MC-10`, `MC-11`–`MC-13`, `MC-18` | W3 Import-Detection/Preview (+ W4 Apply) |
| `MOCEF-GAP-03` | `MC-05`, `MC-09`, `MC-10`, `MC-18` | W4 Apply/Roundtrip |
| `MOCEF-GAP-04` | `MC-06`–`MC-10`, `MC-12`–`MC-14` | W1/W2/W5 Selection-/Full-Package |
| `MOCEF-GAP-05` | `MC-02`, `MC-04`, `MC-08`, `MC-11`–`MC-13`, `MC-18` | Vertrags-/Validator-Härtung vor Apply |
| `MOCEF-GAP-06` | `MC-03`, `MC-07`, `MC-10`, `MC-16`–`MC-17` | W2/W4 Privacy-/Export-Defaults |
| `MOCEF-GAP-07` | `MC-02`–`MC-04`, `MC-08`, `MC-11`, `MC-18` | W1–W4 Validierungsintegration |
| `MOCEF-GAP-08` | optional `MC-10`/Dokumentkontext; kein Kern-MC | nicht Teil erster MOCEF-Funktionsvervollständigung |

## 4. Nicht als Gap geführt

- Bestehende HR-Module, HR-Safety-Grenzen und lokale Analysatoren werden nicht als MOCEF-Fehler klassifiziert; sie sind Quellen bzw. Vorbedingungen.
- Fehlende Career-/CV-Speicherwiederverwendung ist keine Lücke der ersten MOCEF-Funktionsvervollständigung, sondern eine nachrangige Zukunftsfrage (`FUTURE_DISCOVERY_ONLY`).
- Fehlende externe AI-/RIS-/Backend-Integration ist für Target A ausdrücklich kein umzusetzender Scope (`OD-HR-05`, `OD-HR-12`).
