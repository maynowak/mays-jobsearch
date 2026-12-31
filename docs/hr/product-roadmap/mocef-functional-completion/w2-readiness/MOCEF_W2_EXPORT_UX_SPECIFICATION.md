# MOCEF W2 Export UX Specification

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

## 1. Bestehender HR-Datenbereich — Ist-Aufnahme

Quelle: `src/components/HrDataWorkspace.tsx`, `src/components/HrWorkspaceShell.tsx`, `src/lib/hrWorkspaceData.ts` (gelesen auf W1-Feature-Baseline).

| Bereich | Ist-Verhalten |
| --- | --- |
| Aufbau | `HrDataWorkspace` ist eine Sektion (`data-hr-data-workspace`) im HR-Shell-Modul `dataExchange` mit Titel, lokalem Hinweis, Themen-Gruppe, Dataset-/Feldlisten, Auswahlvorschau/Beziehungen und `noExportYet`-Hinweis. |
| Kategorien | Neun Kategorien aus `HR_MOCEF_CATEGORIES` (`HR-JOB`, `HR-REQ`, `HR-NW`, `HR-INT`, `HR-PROC`, `HR-DEAD`, `HR-COM`, `HR-APP`, `HR-REP`); `selectedCategories` ist lokaler React-State; Kategorie-Buttons `aria-pressed`, `data-hr-data-category`, `data-hr-data-available-count`. |
| Datasets | Read-Model liefert Datasets aus `datasetsByCategory`; `selectedDatasetIds` ist lokaler State; Checkbox pro Dataset; Read-Model/Dataset-Auswahl wird bei nicht mehr vorhandenen IDs bereinigt (`useEffect`). |
| Felder | `selectedFields: Record<datasetId, Set<field>>`; nach Dataset-Auswahl werden derzeit **alle `includedFields`** in `selectedFields` gesetzt (`toggleDataset`); Checkboxen/Feldset mit Legende; Feldfilterung im Preview. |
| Vorschau | `selectedDatasets` und `selectedRelationships`; `<article>` je Dataset mit Herkunft/Werten/Missing-Data; Relationships nur mit beiden Endpunkten; kein Export. |
| Modul-/Zustandsänderungen | HR-Shell hält Snapshots/Read-Model in `useMemo`; `selectionResetRequest` mit `generation`/`datasetIds` leert betroffene Auswahlen bei Prozess-/Interview-/Kommunikations-Reset; Modulwechsel lässt Datenbereich gemountet (hidden/inert); Reload/Identity-Reset entfernt HR-State (bestehende HR-Grenzen). |
| Ungültige/leere Auswahl | `clearSelection`, `selectionEmpty`-Hinweis, `emptyCategory`/`noSyntheticData`, keine automatische Dataset-Erzeugung; Kategoriewechsel allein selektiert keine Datasets. |
| Design-System | `Card`/`Badge` in Shell; `.hr-alpha-workspace`/`.hr-data-workspace__*`, `.btn-ghost`, `.letter-btn`, `.field-hint`; `useAccessibleDialog` in HR-Modulen; i18n-Keys `workspace.hr.dataWorkspace.*`. |
| Download | Bisher nicht vorhanden; `data-hr-data-workspace-no-export`-Hinweis und `noExportYet` sagen ausdrücklich, dass Export nicht aktiviert ist. |

**W2-Konsequenz:** Die vorhandenen Kategorie-/Dataset-/Feld-Checkboxen, Fieldset-Struktur, Preview und Reset-Mechanik werden erweitert; es wird **keine zweite Auswahlkomponente** gebaut.

## 2. W2-UX-Ablauf

### Schritt 1 — Kategorieauswahl

- Alle neun tatsächlichen Kategorien werden unverändert präsentiert; keine erfundenen Kategorien/Aliase.
- Nutzende können **eine**, **mehrere** oder **alle neun** Kategorien auswählen.
- Eine bewusste Aktion **„Alle 9 Kategorien auswählen“ / „Select all 9 categories“** setzt ausschließlich die Kategorien-Auswahl (keine automatischen Datasets, keine automatische Download-Aktion). Gegenaktion „Kategorien abwählen“ bzw. bestehendes „Auswahl zurücksetzen“ setzt die Auswahl zurück.
- Keine ungefragte Vollauswahl beim Öffnen/Betreten des Datenbereichs; initial bleibt die Auswahl leer.
- Leere Kategorien bleiben als „keine Datenquelle verbunden“ sichtbar und werden nicht künstlich befüllt. Eine Kategorie ohne Dataset kann nicht allein exportiert werden.

### Schritt 2 — Dataset-Auswahl

- Für ausgewählte Kategorien werden die tatsächlich vorhandenen Datasets gezeigt (bei mehreren Kategorien gruppiert; vorhandene `data-hr-dataset`-/Checkbox-Semantik erweitern, kein neues Auswahlwidget).
- Keine automatische Hinzufügung von Datasets; die Auswahl „Alle Kategorien“ selektiert keine Datasets.
- Optional kann eine bewusste separate Aktion **„Alle verfügbaren Datasets auswählen“** die derzeit verfügbaren Datasets explizit markieren; sie darf nie still ausgelöst werden und keine leeren Kategorien erfinden. (Owner-Bestätigung der endgültigen Beschriftung in `MOCEF_W2_OWNER_DECISION_PROPOSAL.md`.)
- Ein Dataset ohne ausgewählte Felder bleibt aus der Export-Selektion ausgeschlossen und wird in der Vorschau als unvollständig erklärt.

### Schritt 3 — Feldauswahl

- Für jedes ausgewählte Dataset werden die vorhandenen `includedFields` als Checkboxen/Feldset gezeigt; W1 verlangt pro exportiertem Dataset mindestens ein Feld.
- **W2-Empfehlung für explizite Feldauswahl:** Beim Anhaken eines Datasets werden vorhandene Felder nicht mehr automatisch alle exportiert; die Checkboxen starten leer und Nutzende wählen Felder bewusst aus. Das weicht vom derzeitigen `toggleDataset`-Verhalten (alle Felder werden gesetzt) ab und muss in W2 als bewusste Verhaltensänderung mit Regressionstest/Freigabe dokumentiert werden. Bestehende Feldcheckboxes bleiben die einzige Auswahlkomponente.
- Felder, die nicht in `dataset.includedFields`/Content vorhanden sind, sind nicht auswählbar.
- Für `HR-COM` wird `placeholderValues` nicht als separates Top-Level-Feld angeboten; die Privacy-Steuerung (Schritt 4) betrifft die verschachtelten Template-Werte und verwendet die W1-Option `includeSensitiveValues`.

### Schritt 4 — Exportvorschau

Vor jedem Download zeigt die Vorschau read-only:

1. **Ausgewählte Kategorien** (Labels/IDs) und **Anzahl Datasets**.
2. **Ausgewählte Felder** je Dataset sowie Gesamtzahl.
3. **Dokumentformat** (JSON oder MOCEF-Markdown; bewusste Formatwahl).
4. **Datenschutzrelevante Hinweise** (Sensitivitätsstufen, HR-COM-Platzhalterstandard, ggf. ausgeschlossene Werte).
5. **Validierungsergebnis** (W1-Builder + `validateHrMocefExchange`; Fehler/Warnungen ohne sensible Werte).
6. **Eventuell ausgeschlossene Inhalte** (nicht ausgewählte Felder/Datasets, standardmäßig entfernte `placeholderValues`, optionale Kontexte, Content-Referenz-Warnungen gemäß Policy).
7. **Referenz-/Teilpaket-Hinweise** gemäß gewählter W2-Referenzintegritätsoption.

Die Vorschau erzeugt **keine** Speicherung, keine Requests, keinen Download und keine Mutation des Read-Models; sie darf das W1-Dokument nur lesend betrachten (oder gemäß Immutabilitätsvertrag defensiv kopieren).

### Schritt 5 — Download

- Der Dateidownload erfolgt ausschließlich durch bewusste Betätigung von **„JSON herunterladen“** bzw. **„MOCEF-Markdown herunterladen“** (zwei getrennte, klar beschriftete Aktionen oder eine Formatwahl + Download-Aktion; keine Auto-Downloads).
- Vor Download wird das Dokument mit `buildHrMocefExchange` gebaut und mit `validateHrMocefExchange` validiert; die Serialisierung erfolgt mit den vorhandenen Serializern.
- Keine Hintergrundübertragung, kein Server-Export, keine Speicherung außer der vom Browser ausgelösten Datei; Fehler werden ohne sensible Daten angezeigt.
- Download-Erfolg zeigt einen knappen Status („Datei vorbereitet/Download ausgelöst“); keine Behauptung einer Server-/Cloud-Speicherung.

## 3. Zustände und Interaktionen

| Zustand | UI-Verhalten |
| --- | --- |
| Leere Auswahl | Hinweis, Download deaktiviert; keine automatische Vollauswahl |
| Kategorie ohne Dataset | Empty-State/Modul-Link; nicht exportierbar |
| Dataset ohne Felder | Vorschau-/Validierungshinweis „Feld auswählen“; Download deaktiviert |
| Stale Selection | Nach Read-Model-Änderung/Reset werden nicht mehr vorhandene IDs entfernt; Preview wird invalidiert/neu berechnet; Statusmeldung |
| Privacy-Opt-in aus | HR-COM-Platzhalterwerte werden ausgeschlossen; Hinweis sichtbar |
| Privacy-Opt-in an | Erst nach ausdrücklicher Bestätigung; sonst Download blockiert |
| Formatwahl | JSON oder Markdown; Vorschau zeigt gewähltes Format/Dateiendung |
| Validierungsfehler | Fehlermeldung `role="alert"`, Download deaktiviert, keine Rohdaten |
| Download-Fehler | Fehlermeldung mit sicherem Text, Objekt-URL aufgeräumt, Auswahl bleibt erhalten |

## 4. Bestehende Tests und Bezug

- Bestehende `HrWorkspaceNavigation.test.tsx`-Datenbereichstests prüfen 9 Themen, Auswahl/Preview, Reset für Prozess/Interview/Kommunikation; W2 muss diese Semantik erhalten bzw. bewusste Änderungen separat begründen/testen.
- `HrWorkspaceSearch` schließt `data-hr-data-workspace` aus der Suche aus; W2 soll keine sensiblen Exportwerte in die Suche indexieren.
- Keine UI-Implementierung oder Browserausführung in diesem Readiness-Auftrag.
