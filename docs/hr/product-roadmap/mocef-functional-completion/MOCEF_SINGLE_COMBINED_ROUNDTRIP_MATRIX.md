# MOCEF Single / Combined / Roundtrip Matrix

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
## 1. Vier Arbeitsweisen — Status

| Arbeitsweise | Definition | Vorhandener Baustein | Tatsächlicher Status | Evidenz / Begründung |
| --- | --- | --- | --- | --- |
| **C1 — Einzelne Kategorie** | Eine HR-Kategorie auswählen/erstellen, validieren und austauschen | Vertrag + Read-Model + Preview für jede der 9 Kategorien; `serializeHrMocef*`/`parseHrMocef*` als Bibliothek | **Teilweise Preview; Austausch `NOT_IMPLEMENTED`** | `HrDataWorkspace` kann eine Kategorie anzeigen/auswählen; kein Builder/Download/Import/Apply |
| **C2 — Mehrere Kategorien** | Zwei oder mehr ausgewählte Kategorien gemeinsam austauschen | Kategorie-/Dataset-/Feldauswahl und Beziehungen in `HrDataWorkspace`; Relationships im Read-Model | **Auswahl/Preview vorhanden; kombiniertes Paket `NOT_IMPLEMENTED`** | `selectedCategories`, `selectedDatasetIds`, `selectedFields` nur lokaler UI-State; keine Dokumentbildung |
| **C3 — Vollständiges Paket** | Alle 9 HR-Kategorien in einem kompatiblen MOCEF-Paket | Contract-Fixture mit allen 9 Kategorien; Validator akzeptiert alle; Read-Model kann bei befüllten Quellen alle 9 liefern | **`CONTRACT_ONLY` — kein Produkt-Export/Import** | Fixture/Validator-Test statisch vorhanden; kein Builder/Download/Import; keine Vollpaket-E2E-Evidenz |
| **C4 — Roundtrip** | Export → Import → Validierung → Datenvergleich/Apply | Fixture-JSON/Markdown-Roundtrip-Test (synthetisch) | **`NOT_IMPLEMENTED` im Produkt** | Kein aktueller Snapshot-Export/Import/Compare/Recompute; nur Contract-Fixture-Roundtrip, nicht neu ausgeführt |

## 2. Anforderungen je Arbeitsweise

### C1 — Einzelne Kategorie

- **Vorhanden:** je Kategorie Content-Typ/Schema; Read-Model-Dataset (mit kategorieabhängigen Bedingungen); Preview-Auswahl; Contract-Validator/-Serializer.
- **Fehlt für funktionalen Austausch:** Selection→Dokument-Builder (Top-Level-Envelope, `exchangeId`, `generatedAt`, `sourceSystem`, `supportedCategories`, Dataset-Filterung auf `includedFields`, Relationships-Filterung); Produkt-Export/Download; Produkt-Import mit Content-Erkennung; Preview/Apply; Tests `MC-01`–`MC-05`.
- **Kategoriebesonderheiten:** `HR-REQ`, `HR-NW`, `HR-APP`, `HR-REP` sind abgeleitet (nicht autoritativ zurückschreiben; recompute); `HR-INT` enthält abgeleitete Fragen/Safety und editierbare Agenda; `HR-COM` enthält potenziell personenbezogene Platzhalterwerte; `HR-PROC` unterscheidet `original`/`proposal`.

### C2 — Mehrere Kategorien

- **Vorhanden:** UI kann mehrere Kategorien/Datasets/Felder auswählen; Read-Model-`relationships` werden aus `origin.sourceDatasetIds` abgeleitet, sofern Quellen im Datensatz vorhanden sind; Preview zeigt ausgewählte Relationships.
- **Fehlt:** konsistente Projektion einer kombinierten Auswahl in einen gültigen Envelope; Umgang mit ausgewählten Relationships, deren Quellen nicht ausgewählt sind; Kategorie-/Dataset-Reihenfolge; `supportedCategories`-Semantik; gemeinsame Feld-/Konflikt-/Importvorschau; Tests `MC-06`–`MC-09`.
- **Risiko:** Auswahl kann lokal leer oder teilweise sein; ohne Builder ist keine Aussage über die Validität eines kombinierten Pakets möglich.

### C3 — Vollständiges HR-Paket

- **Vertragsebene:** `SYNTHETIC_HR_MOCEF_EXCHANGE_V1` enthält alle 9 Kategorien, 4 Relationships, `documentContext`, `visualizationContext`, `aiTransportContext`; `validator.test.ts` prüft die 9-Kategorien-Menge statisch.
- **Read-Model-Ebene:** alle 9 Kategorien sind bei vollständig befüllten Snapshots potenziell erzeugbar (Job, Requirements, Interview, Prozess inkl. Deadline/Approval, Kommunikation); bestehende Tests prüfen Kategorien nicht in einem einzigen All-9-Snapshot; `HR-NW` wird auch ohne Job erzeugt.
- **Produktebene:** kein Vollpaket-Export/Import, keine Vollständigkeits-/Vollständigkeitslücken-Regel (z. B. allowed missing categories/missingData), keine Roundtrip-/Abnahme-Evidenz; Status `CONTRACT_ONLY`; `MC-10` `NOT_RUN`.

### C4 — Roundtrip

Ein produktiver Roundtrip müsste mindestens: (1) aktuelle HR-Drafts inkl. Provenienz/Sensitivität exportieren, (2) gültiges JSON/Markdown validieren, (3) per Import erneut parsen/validieren, (4) Feld-/ID-/Relationships-/Kategorievergleich gegen Ausgangsdaten durchführen, (5) bei explizit bestätigter Anwendung Quell-Drafts aktualisieren bzw. Ableitungen neu berechnen und (6) Stale-/Konfliktfälle fail-closed behandeln. Vorhanden ist nur Schritt 2/4 auf Fixture-Ebene als Contract-Test; kein Produktpfad für Schritte 1, 3, 5, 6. Details und Entscheidungen in `MOCEF-GAP-03`, `MOCEF_IMPLEMENTATION_WAVES.md` und `MOCEF_OWNER_DECISION_PROPOSAL.md`.

## 3. Testgruppen-Zuordnung (Akzeptanzstatus)

Alle folgenden vorgeschlagenen Akzeptanzgruppen sind **`NOT_RUN`**; sie sind nicht mit den vorhandenen Contract-Tests identisch, auch wenn diese einzelne Bausteine belegen.

| Gruppe | Arbeitsweise | Aktueller Funktionsstatus | Akzeptanzstatus |
| --- | --- | --- | --- |
| `MC-01` Einzelkategorie erstellen | C1 | Quelle/Read-Model vorhanden; kein Exchange-Dokument | `NOT_RUN` |
| `MC-02` Einzelkategorie validieren | C1 | Contract-Validator vorhanden, nicht im Produktpfad | `NOT_RUN` |
| `MC-03` Einzelkategorie exportieren | C1 | `NOT_IMPLEMENTED` | `NOT_RUN` |
| `MC-04` Einzelkategorie importieren | C1 | `NOT_IMPLEMENTED` | `NOT_RUN` |
| `MC-05` Einzelkategorie Roundtrip | C1 | `NOT_IMPLEMENTED` | `NOT_RUN` |
| `MC-06` Mehrere Kategorien auswählen | C2 | lokale Auswahl/Preview vorhanden; kein Paket | `NOT_RUN` |
| `MC-07` Kombiniertes Paket erzeugen | C2 | `NOT_IMPLEMENTED` | `NOT_RUN` |
| `MC-08` Kombiniertes Paket importieren | C2 | `NOT_IMPLEMENTED` | `NOT_RUN` |
| `MC-09` Kombiniertes Paket Roundtrip | C2 | `NOT_IMPLEMENTED` | `NOT_RUN` |
| `MC-10` Vollständiges HR-Paket | C3 | `CONTRACT_ONLY`, kein Produktpfad | `NOT_RUN` |
| `MC-11` Ungültige Eingaben | C1–C3 | Contract-Negativtests vorhanden; kein UI-Importpfad | `NOT_RUN` |
| `MC-12` Versionskompatibilität | C1–C4 | v1-Validator lehnt fremde Major-Version ab; keine UI/Migrationsstrecke | `NOT_RUN` |
| `MC-13` Unbekannte Felder | C1–C4 | Contract-Validator lehnt unbekannte Felder ab; kein UI-Fehlerpfad | `NOT_RUN` |
| `MC-14` DE/EN und Sonderzeichen | C1–C4 | Strings im Vertrag/UI DE/EN; keine Roundtrip-/Sonderzeichenprüfung im HR-MOCEF | `NOT_RUN` |
| `MC-15` Datenisolation Career/HR | C1–C4 | getrennte Contracts/Read-Model; `parseMocefMarkdown` lehnt HR ab (Test statisch) | `NOT_RUN` |
| `MC-16` Keine unautorisierte Persistenz | C1–C4 | aktuelle HR-State-/Read-Model-Strecke in-memory; kein Exchange-Apply vorhanden | `NOT_RUN` |
| `MC-17` Keine neuen externen Requests | C1–C4 | aktuelle HR-Strecke ohne HR-API/Netzwerk; kein Exchange-UI | `NOT_RUN` |
| `MC-18` Reproduzierbare Fehlermeldungen | C1–C4 | stabile `hr_mocef_*`-Codes im Validator; keine UI-i18n-/Mappingstrecke | `NOT_RUN` |

## 4. Grenzen

- Keine Aussage über Datenverlustfreiheit eines nicht implementierten Produkt-Roundtrips.
- Der Fixture-Test ist Evidenz für den **Vertrag** (synthetische Daten), nicht für aktuelle HR-Drafts oder UI-Verhalten.
- Reihenfolge semantisch relevanter Felder (z. B. Steps/Agenda/Metriken) wird im Vertrag als Array transportiert, aber ohne Produkt-Roundtrip nicht als erhalten verifiziert.
- Unbekannte Felder, Schema-Versionen und fehlerhafte Referenzen werden auf Contract-Ebene geprüft; die vollständige Acceptance-Matrix bleibt `NOT_RUN`.
