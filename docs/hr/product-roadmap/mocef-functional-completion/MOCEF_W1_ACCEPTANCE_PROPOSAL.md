# MOCEF W1 Acceptance Proposal

> **Privacy API Clarification (W2-Approval, 2026-12-31):** Die aktuelle W1-Spezifikation stellt klar, dass `HR-COM.templates[].placeholderValues` standardmäßig ausgeschlossen sind und nur bei explizitem `includeSensitiveValues: true` in der Selection exportiert werden. Die historischen Zeilen (insbesondere `PROPOSED_NOT_EXECUTED` und die ursprüngliche `W1-AC-10`-Formulierung) bleiben unverändert als Snapshot erhalten; aktuelle Klarstellung siehe [`MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md`](MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md) und [`MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md`](MOCEF_W2_OWNER_APPROVAL_RECONCILIATION.md).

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

## 1. Statusregel

Dieser Vorschlag definiert konkrete W1-Akzeptanzkriterien für die spätere reine Export-Builder-/Selection-Projection-Implementierung. **Alle W1-Kriterien stehen auf `PROPOSED_NOT_EXECUTED`; es wurden keine Tests ausgeführt.** Die übergreifenden vorgeschlagenen Akzeptanzfälle `MC-01`–`MC-18` bleiben unverändert **`NOT_RUN`** (siehe [MOCEF_ACCEPTANCE_PROPOSAL.md](MOCEF_ACCEPTANCE_PROPOSAL.md)). W1-Erfüllung ist keine Produkt-/UI-/Export-/Roundtrip-Abnahme.

- Testdaten: ausschließlich synthetisch (Read-Model-Fixtures, Contract-Fixture); keine echten HR-/Bewerberdaten.
- Kein UI-, Download-, Import-, Apply-, Persistenz- oder Netzwerktest in W1; diese gehören zu W2–W5.
- Statuswerte: `PROPOSED_NOT_EXECUTED`, `PASS`, `FAIL`, `PARTIAL`, `BLOCKED`, `NOT_RUN`.
- Vor jeder späteren Ausführung ist die separate Owner-Autorisierung `OD-HR-MOCEF-W1-01` erforderlich; `implementationAuthorized: false` bleibt bis dahin gültig.

## 2. W1-Akzeptanzkriterien (`PROPOSED_NOT_EXECUTED`)

| ID | Bereich | Vorgeschlagene Anforderung | Vorgesehene Evidenz | Status |
| --- | --- | --- | --- | --- |
| `W1-AC-01` | Eine ausgewählte Kategorie | Single-Category-Auswahl (z. B. `HR-JOB` oder `HR-REQ`) erzeugt ein valides `HrMocefExchangeV1` mit ausschließlich diesem Dataset und den explizit gewählten Feldern; keine erfundenen Datasets/Kategorien. | W1-UT-01; synthetisches Read-Model; `validateHrMocefExchange`; keine Produkt-UI nötig. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-02` | Mehrere ausgewählte Kategorien | Auswahl mehrerer Kategorien/Datasets/Felder projiziert nur diese; `supportedCategories` entspricht den vorhandenen ausgewählten Kategorien; Relationships nur mit ausgewählten Endpunkten; valide Ausgabe. | W1-UT-02; synthetisches Read-Model mit Relationships/Querverweisen. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-03` | Alle neun Kategorien | Bei vollständig befülltem synthetischem Read-Model werden alle neun Kategorien (`HR-JOB`, `HR-REQ`, `HR-NW`, `HR-INT`, `HR-PROC`, `HR-DEAD`, `HR-COM`, `HR-APP`, `HR-REP`) in kanonischer Reihenfolge projiziert; keine Kategorie fehlt/erfunden; Validierung PASS im späteren Test. | W1-UT-03; synthetischer 9-Kategorien-Read-Model/Contract-Fixture als Referenz. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-04` | Feldauswahl | Nur explizit gewählte Felder erscheinen in Content und `includedFields`; `includedFields` ist sortiert und exakt gleich den Content-Keys; ungewählte Felder fehlen; keine Default-Felder/kein Select-All. | W1-UT-04; mehrere Datasets mit Teilfeldern; Snapshot-Vergleich der Keys. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-05` | Leere Auswahl | Leere `selection.datasets` (oder fehlende/ungültige Auswahl) liefert einen strukturierten Fehler (`hr_mocef_selection_empty`) und kein Dokument; keine Mutation. | W1-UT-05; Fehlercode/Path-Prüfung. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-06` | Ungültige Auswahl | Unbekannte/doppelte Dataset-IDs, leere/unbekannte/doppelte Felder, ungültige Metadaten werden fail-closed mit stabilem `HrMocefContractError`-Code/Path abgelehnt; kein Partial-Dokument; Read-Model/Selection unverändert. | W1-UT-05/08; Parametrisierung über Fehlerfälle. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-07` | Deterministische Serialisierung | Gleiche Eingaben und gleiche Caller-Metadaten (`exchangeId`, `generatedAt`, optional `sourceVersion`) liefern dasselbe Objekt und denselben `serializeHrMocefJson`-String; unabhängig von Caller-Dataset-/Feld-/Relationship-Reihenfolge; kein `Date.now`/Zufall im Builder. | W1-UT-07; Permutationsvergleich + existing `stableStringify`/Serializer. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-08` | Validator-Kompatibilität | Jede valide W1-Ausgabe besteht `validateHrMocefExchange`; nach existing `serializeHrMocefJson`/`serializeHrMocefMarkdown` sind `parseHrMocefJson`/`parseHrMocefMarkdown` auf synthetischen Fällen erfolgreich; `format`/`schemaVersion`/`sourceSystem` sind korrekt. | W1-UT-08/12; bestehender Validator/Parser/Serializer unverändert. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-09` | Referenzintegrität | `origin.sourceDatasetIds` enthält nur ausgewählte Dataset-IDs (oder fehlt bei leer); Relationships nur bei beiden ausgewählten Endpunkten; keine offenen Top-Level-Referenzen; Content-interne Referenzen bleiben unverändert (dokumentierte Gap-05-Grenze); `validateHrMocefExchange` PASS. | W1-UT-06; Einzelkategorie mit Quellbezug sowie Mehrfachauswahl. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-10` | Datenschutzgerechte Defaults | Keine impliziten Datasets/Felder; `HR-COM.placeholderValues` nur bei explizitem Feldeintrag; `origin.kind`/`sensitivity` bleiben verbatim; synthetische Herkunft wird nicht umetikettiert; keine Auth-/Consent-/Owner-Tokens; optionale Kontexte werden nicht erzeugt. | W1-UT-09; Read-Model mit synthetischen/personenbezogenen HR-COM-Daten; Key-/Metadata-Vergleich. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-11` | Keine Änderung des bestehenden HR-Zustands | Builder ist rein: Read-Model/Selection/Metadata werden nicht mutiert; keine UI-/Shell-/Moduländerung; keine Persistenz/Storage-/Netzwerk-/API-/AI-Aufrufe; keine Telemetrie/Console-Inhalte. | W1-UT-10; Eingabe-Deep-Equality vor/nach Aufruf; statische/dynamische Negativprüfung der Abhängigkeiten. | `PROPOSED_NOT_EXECUTED` |
| `W1-AC-12` | Scope- und Bestandsintegrität | Nur die vorgesehenen W1-Bibliotheks-/Testdateien werden später angelegt/geändert; `types.ts`/`validator.ts`/`serializer.ts`/`fixtures.ts`/`hrWorkspaceData.ts`/UI bleiben unverändert; leere Kategorien werden nicht erfunden; bestehende Tests bleiben gültig; keine W2–W6-/Career-/CV-/Persistenz-/Backend-/RIS-/AI-Arbeit. | W1-UT-11/12; Diff-/Dateiprüfung; existing Tests (erst nach Freigabe ausführen). | `PROPOSED_NOT_EXECUTED` |

## 3. Vorgeschlagene Unit-Tests (nicht erstellt/ausgeführt)

| Test-ID | Vorgeschlagener Testfall (synthetisch) | Status |
| --- | --- | --- |
| `W1-UT-01` | Single-Category-Projektion + Validator | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-02` | Multi-Category-Projektion + Relationships/supportedCategories | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-03` | 9-Kategorien-vollständige Projektion + kanonische Reihenfolge | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-04` | Feldprojektion/includedFields-Key-Gleichheit | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-05` | Leere/ungültige Auswahl-Fehlerfälle | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-06` | Origin-/Relationship-Referenzfilterung | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-07` | Determinismus/Permutation/Caller-Reihenfolge | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-08` | Validator-Kompatibilität/Metadatenfehler | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-09` | Privacy/HR-COM/Origin/Sensitivity | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-10` | Immutabilität/keine Side Effects | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-11` | Leere Kategorien/fehlende Quelle/kein Erfinden | `PROPOSED_NOT_EXECUTED` |
| `W1-UT-12` | JSON/Markdown-Serialize-Parse-Roundtrip (Contract) | `PROPOSED_NOT_EXECUTED` |

**Testdatei (Vorschlag, nicht vorhanden):** `src/lib/mocef/hr/exportBuilder.test.ts` (siehe [MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md](MOCEF_W1_IMPLEMENTATION_SPECIFICATION.md)). Typischer späterer Befehl nach Freigabe: `npx vitest run src/lib/mocef/hr/exportBuilder.test.ts` — **in diesem Auftrag nicht ausgeführt**.

## 4. Abdeckung der geforderten Akzeptanzaspekte

| Geforderter Aspekt | Abgedeckt durch |
| --- | --- |
| Eine ausgewählte Kategorie | `W1-AC-01`, `W1-UT-01` |
| Mehrere ausgewählte Kategorien | `W1-AC-02`, `W1-UT-02` |
| Alle neun Kategorien | `W1-AC-03`, `W1-UT-03` |
| Feldauswahl | `W1-AC-04`, `W1-UT-04` |
| Leere Auswahl | `W1-AC-05`, `W1-UT-05` |
| Ungültige Auswahl | `W1-AC-06`, `W1-UT-05/08` |
| Deterministische Serialisierung | `W1-AC-07`, `W1-UT-07` |
| Validator-Kompatibilität | `W1-AC-08`, `W1-UT-08/12` |
| Referenzintegrität | `W1-AC-09`, `W1-UT-06` |
| Datenschutzgerechte Defaults | `W1-AC-10`, `W1-UT-09` |
| Keine Änderung des bestehenden HR-Zustands | `W1-AC-11`, `W1-UT-10` |
| Scope-/Bestandsschutz/leere Kategorien | `W1-AC-12`, `W1-UT-11/12` |

## 5. Zuordnung zu den übergreifenden MC-Gruppen (nur Kontext; keine Statusänderung)

W1 liefert später Bausteine für Teile von `MC-01`/`MC-02`/`MC-03` (Builder-/Validierungs-/Serialisierungsvoraussetzungen), `MC-06`/`MC-07` (Auswahl/kombiniertes Dokument), `MC-10` (Vollpaket-Dokument) sowie negative/Referenz-/Privacy-Aspekte von `MC-11`–`MC-13` und `MC-15`–`MC-18`. **MC-01 bis MC-18 bleiben `NOT_RUN`**, weil W1 weder UI/Download noch Import/Apply/Roundtrip umfasst und keine Tests ausgeführt wurden.

## 6. Spätere Ausführungs- und Nachweisregeln

1. Vor Ausführung: `OD-HR-08` `APPROVED_SCOPE_REFINEMENT` und `OD-HR-MOCEF-FC-01` Option A `APPROVED` (2026-12-31) sind geklärt; `OD-HR-MOCEF-W1-01` ist weiterhin `PENDING_OWNER` und muss ausdrücklich separat erteilt werden; Privacy-Defaults bestätigt.
2. Jeder W1-UT-Fall dokumentiert Datum/Commit/Tree, Umgebung, synthetische Testdaten, Kommando und Output; kein PASS aus Codeinspektion allein.
3. Ein `FAIL` wird nicht durch Umdeutung zu `PARTIAL`/PASS; Korrekturen erfordern eine neue Prüfung.
4. Nach erfolgreicher W1-Prüfung wird nur W1 als technisch verifiziert dokumentiert; W2–W6, MC-01–18, Wave B, R05 und formale Abnahmen bleiben unverändert.
5. Keine Produkt-/Browser-/Persistenz-/Netzwerk-/AI-Tests in W1; keine zusätzlichen Kosten.

## 7. Exit-Gate (Vorschlag)

- Alle `W1-AC-01`–`W1-AC-12` mit tatsächlicher Evidenz belegt (erst nach Freigabe).
- Keine Änderung außerhalb der in W1 spezifizierten Library-/Testdateien; bestehende Vertrags-/Validator-/Serializer-/Read-Model-/UI-Dateien unverändert.
- Kein Scope Creep zu W2–W6, Persistenz, Backend, RIS, CV-Storage, externer AI oder Deployment.
- Formale W1-Abnahme bleibt ein separater Owner-Schritt; **derzeit `PROPOSED_NOT_EXECUTED` und nicht autorisiert**.
