# MOCEF Acceptance Proposal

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
## 1. Zweck und Statusregel

Dieser Vorschlag bereitet eine **zukünftige Funktionsabnahme** des HR-MOCEF-Datenaustauschs vor. Es sind vorgeschlagene Testgruppen; im HR-Dokumentationsbestand wurden keine bestehenden offiziellen `MC-xx`-IDs gefunden, die dupliziert würden. **Alle Gruppen stehen auf `NOT_RUN`** — es wurden in diesem Auftrag keine Tests ausgeführt. Bestehende Contract-/Read-Model-/UI-Tests sind getrennte historische Evidenz und kein PASS dieser Abnahmegruppen.

- Testdaten: ausschließlich synthetisch; keine echten HR-/Bewerber-/Beschäftigtendaten.
- Umgebung: lokal/Vitest/Component/Playwright/ggf. manuelle Prüfung nur nach separater Freigabe; keine neue Ausführung jetzt.
- Statuswerte: `PASS`, `FAIL`, `PARTIAL`, `NOT_RUN`, `BLOCKED`.
- Nicht Teil der Abnahme: HR-Persistenz, Backend/API, RIS, AWS/Terraform, externe AI, Dokument-/Diagramm-Generierung, CV-Storage-Reuse.

## 2. Akzeptanzmatrix (Vorschlag — alle `NOT_RUN`)

| ID | Testgruppe | Vorgeschlagene Prüfung / Erwartung | Aktueller Funktionsstand (lesend) | Status |
| --- | --- | --- | --- | --- |
| `MC-01` | Einzelkategorie erstellen | Quelleneingabe in einem HR-Modul/Read-Model erzeugt ein kategoriebezogenes Dataset; keine Erfindung leerer Kategorien; Provenienz/Sensitivität korrekt. | Vertrag/Read-Model/Preview vorhanden; kein Austausch; nur statische/ältere Evidenz. | `NOT_RUN` |
| `MC-02` | Einzelkategorie validieren | Ein gültiges Einzelkategorie-Dokument wird von `validateHrMocefExchange` angenommen; ungültige Variante mit erwartetem Fehlercode abgelehnt; Builder/Import ruft Validator auf. | Contract-Validator vorhanden; Produktintegration fehlt; Gap `05`/`07`. | `NOT_RUN` |
| `MC-03` | Einzelkategorie exportieren | Ausgewählte Kategorie/Dataset/Feld wird zu gültigem Exchange-Dokument (JSON/Markdown) serialisiert und lokal herunterladbar; keine Requests/Persistenz. | `NOT_IMPLEMENTED`; Gap `01`. | `NOT_RUN` |
| `MC-04` | Einzelkategorie importieren | JSON/Markdown wird inhaltsbasiert erkannt, validiert, ohne Apply angezeigt; explizite Bestätigung/Bootstrapping erforderlich; ungültige Eingaben sicher abgelehnt. | `NOT_IMPLEMENTED`; Gap `02`. | `NOT_RUN` |
| `MC-05` | Einzelkategorie Roundtrip | Export→Import→Validierung→Vergleich erhält definierte Werte/Reihenfolge/Provenienz; Abweichungen werden sichtbar; kein automatischer Datenverlust. | `NOT_IMPLEMENTED`; nur synthetischer Fixture-Roundtrip-Test; Gap `03`. | `NOT_RUN` |
| `MC-06` | Mehrere Kategorien auswählen | Mehrere Kategorien/Datasets/Felder sind auswählbar; sichtbarer Umfang/Beziehungen/Missing Data; keine implizite Auswahl nicht markierter Kategorien. | Auswahl/Preview teilweise vorhanden; kein Export; Gap `01`/`04`. | `NOT_RUN` |
| `MC-07` | Kombiniertes Paket erzeugen | Builder erzeugt gültiges kombiniertes Dokument mit korrekten `supportedCategories`, Content, `includedFields`, Relationships für die Auswahl. | `NOT_IMPLEMENTED`; Gap `01`/`04`. | `NOT_RUN` |
| `MC-08` | Kombiniertes Paket importieren | Kombiniertes JSON/Markdown wird validiert und kategorieweise/vorschauend dargestellt; unbekannte/ungültige Bestandteile blockieren sicher. | `NOT_IMPLEMENTED`; Gap `02`. | `NOT_RUN` |
| `MC-09` | Kombiniertes Paket Roundtrip | Kombinierter Export/Import/Vergleich/Apply erhält Semantik je Kategorie und beachtet Recompute-/Draft-Grenzen. | `NOT_IMPLEMENTED`; Gap `03`/`04`. | `NOT_RUN` |
| `MC-10` | Vollständiges HR-Paket | Alle 9 Kategorien können in einem kompatiblen Dokument exportiert/importiert/geprüft werden; fehlende Quellen werden explizit als Missing/leer behandelt, nicht erfunden. | nur `CONTRACT_ONLY`/Fixture; kein Produktpfad; Gap `01`–`04`; kein Test. | `NOT_RUN` |
| `MC-11` | Ungültige Eingaben | Leere/falsche Strukturen, falsche Typen, Duplikate, unbekannte Felder/Versionen, ungültige Referenzen, zu große Dateien/Tiefe werden sicher abgelehnt; Fehler reproduzierbar. | Contract-Negativtests vorhanden; kein HR-UI-Import; Gap `05`/`07`. | `NOT_RUN` |
| `MC-12` | Versionskompatibilität | `schemaVersion:1` wird akzeptiert; unbekannte Major-Version (z. B. 2) fail-closed; keine stillschweigende Migration; Registry-Status berücksichtigt. | Contract-Test prüft Version 2; keine Produkt-/Migrationsstrecke; Gap `05`/`08`. | `NOT_RUN` |
| `MC-13` | Unbekannte Felder | Unbekannte Envelope-/Content-/Kontextfelder werden abgelehnt (Allowlist), auch bei gültig aussehendem HR-Dokument. | Contract-Test vorhanden; kein UI-Fehlerpfad. | `NOT_RUN` |
| `MC-14` | DE/EN und Sonderzeichen | Umlaute/Sonderzeichen/mehrsprachige Strings bleiben in Export/Import/Roundtrip erhalten; DE/EN-Fehler-/UI-Texte konsistent; keine unbeabsichtigte Normalisierung. | String-Typen/UI-Lokalisierung vorhanden; keine HR-MOCEF-Roundtrip-/Sonderzeichenprüfung gefunden; `NOT_RUN`. | `NOT_RUN` |
| `MC-15` | Datenisolation Career/HR | HR-MOCEF-Daten werden nicht als Application-/Career-MOCEF akzeptiert/angewendet; Career-Daten/Storage/RIS bleiben unberührt; getrennte Namespaces/Contracts. | Getrennte Contracts/Read-Model; statischer Test `parseMocefMarkdown` lehnt HR ab; kein HR-Exchange-E2E; `NOT_RUN`. | `NOT_RUN` |
| `MC-16` | Keine unautorisierte Persistenz | HR-MOCEF-Export/Import/Apply/Preview schreibt keine HR-Daten in localStorage/sessionStorage/IndexedDB/Backend/HR-Repository; Reload/Identity-Reset entfernt In-Memory-State wie definiert. | Aktuelle HR-State-/Preview-Strecke in-memory; kein Exchange-Apply; keine Persistenzprüfung für neue Strecke; `NOT_RUN`. | `NOT_RUN` |
| `MC-17` | Keine neuen externen Requests | Export/Import/Apply/Preview lösen keine HR-API-/RIS-/AI-/Fremdnetzwerk-Requests aus; keine externen AI-Aufrufe. | Aktuelle Read-Model-/Preview-Strecke ohne HR-API/Netzwerk; neue Strecke nicht vorhanden; `NOT_RUN`. | `NOT_RUN` |
| `MC-18` | Reproduzierbare Fehlermeldungen | Validierungs-/Import-/Builder-Fehler nutzen stabile Codes/Pfade und verständliche DE/EN-Texte; kein rohes ungeschütztes Fehlerleck; gleiche Eingabe ergibt gleiche Kategorie/Code. | `HrMocefContractError` mit Code/Path im Validator; keine UI-Mapping-/i18n-Strecke; Gap `02`/`07`. | `NOT_RUN` |

## 3. Ausführungs- und Evidenzregeln für eine spätere Abnahme

1. Jede Gruppe nur nach separater Owner-Freigabe ausführen; Ergebnis mit Datum, Commit/Tree, Umgebung, Testdatei/Testfall, synthetischen Fixtures, Kommando und Output dokumentieren.
2. Ein `PASS` erfordert tatsächlich beobachtetes Verhalten; Codeinspektion, Fixture-Existenz oder UI-Präsenz sind kein `PASS`.
3. Vor `MC-03`–`MC-10` müssen Gaps `MOCEF-GAP-01`/`02`/`03`/`04` implementiert und separat freigegeben sein; vorher `BLOCKED`/`NOT_RUN`, nicht als Fehler der Testausführung werten.
4. Negative Tests (`MC-11`–`MC-13`, `MC-18`) müssen sichere Ablehnung und reproduzierbare Meldungen prüfen; keine Netzwerk-/Speicher-/AI-Nebenwirkungen.
5. `MC-15`–`MC-17` müssen Career-/HR-Isolation, In-Memory-Grenze und fehlende neue Requests belegen; bestehende Wave-B-Isolationsevidenz ist hilfreich, aber kein Ersatz für MOCEF-spezifische Prüfung.
6. `MC-14` muss DE/EN-Texte und Sonderzeichen in Export/Import/Roundtrip prüfen, nicht nur die statische Anwesenheit von i18n-Keys.

## 4. Abnahmekriterien / Exit-Gate (Vorschlag)

- **Minimaler Funktionsumfang:** `MC-01`–`MC-13`, `MC-15`–`MC-18` für Einzel-/kombinierte Kategorien und `MC-10`/`MC-14` soweit im vereinbarten Paket enthalten; alle Ergebnisse mit Nachweis.
- **Kein PASS ohne vollständige Evidenz:** Offene `PARTIAL`/`BLOCKED`/`NOT_RUN`-Punkte werden nicht als PASS umetikettiert.
- **Governance:** Formale Abnahme bleibt ein separater Owner-Beschluss; technische Testresultate sind keine automatische Produktabnahme. Wave-B-/R05-/Originalentscheidungen bleiben unverändert.
- **Risiko-Gates:** Privacy-Policy (`MOCEF-GAP-06`), Validator-Semantik (`MOCEF-GAP-05`) und Konflikt-/Stale-Semantik (`MOCEF-GAP-03`) müssen vor einer Freigabe geklärt sein.

## 5. Bezug zu bestehenden Testartefakten

- Vorhandene Contract-Tests: `src/lib/mocef/hr/validator.test.ts` (7 statische Fälle) — Contract-Evidenz, **nicht neu ausgeführt**.
- Vorhandene Read-Model-Tests: `src/lib/hrWorkspaceData.test.ts` (3 statische Fälle) — Read-Model-Evidenz, **nicht neu ausgeführt**.
- Vorhandene UI-/Lifecycle-Evidenz: `src/components/HrWorkspaceNavigation.test.tsx`-Datenbereichsfälle und `docs/reports/MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md` (historischer 16-Datei-Lauf 144 PASS u. a.; kein HR-Exchange-Test).
- **Keine** HR-MOCEF-Import-/Export-/Apply-/Roundtrip-Tests vorhanden; alle 18 vorgeschlagenen Gruppen bleiben daher `NOT_RUN`.
