# MOCEF W2 Error Handling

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

## 1. Fehlermodell

W2 verwendet für Bibliotheks-/Vertragsfehler weiterhin **`HrMocefContractError`** (Code, Message, Path) aus W1. Die UI übersetzt Fehler in verständliche DE/EN-Texte und zeigt **keine vertraulichen Inhalte**, keine Stacktraces, keine Rohdaten aus HR-Quellen. Stabile Fehlercodes dürfen als technischer Diagnosehinweis erscheinen; sensible Werte nicht. Download wird bei jedem blockierenden Fehler deaktiviert; es entsteht kein Teil-Dokument und keine automatische Übertragung.

## 2. Fehlerfälle und UI-Verhalten

| # | Fall | Ursache/Erkennung | Erwartetes UI-Verhalten | Fehlercode / Quelle | Kategorie |
| --- | --- | --- | --- | --- | --- |
| 1 | keine Kategorie ausgewählt | UI-Vorzustand: `selectedCategories` leer | Keine Exportvorschau/Download; Hinweis „Kategorie auswählen“; kein Builder-Aufruf; Download deaktiviert | — | Selection leer; keine Validierung nötig |
| 2 | kein Dataset ausgewählt | Kategorien gewählt, aber keine Datasets/keine Felder | Hinweis „Mindestens ein Dataset auswählen“; Download deaktiviert; keine automatische Dataset-Auswahl | hr_mocef_selection_empty (falls Builder aufgerufen) | Selection leer |
| 3 | kein Feld ausgewählt | Dataset(s) ausgewählt, Felder leer | Feldhinweis pro Dataset; Vorschau zeigt unvollständig; Download deaktiviert | hr_mocef_selection_fields_empty | Feldauswahl unvollständig |
| 4 | unbekannte Dataset-ID | Stale Selection/Programmfehler/Read-Model geändert | Selection bereinigen/Preview invalidieren; falls weiter vorhanden: Fehlermeldung ohne Rohdaten; Download deaktiviert | hr_mocef_selection_dataset_unknown | Stale/ungültige Auswahl |
| 5 | unbekannte Feld-ID | Feld nicht mehr in `includedFields`/Content | Feld aus Selection entfernen, Preview invalidieren; verständlicher Hinweis; Download erst mit gültigen Feldern | hr_mocef_selection_field_unknown | Stale/ungültige Auswahl |
| 6 | ungültige Metadaten | Caller-generierte `exchangeId`/`generatedAt`/`sourceVersion` ungültig | Generierung interner Fehler; keine Rohwerte anzeigen; Download deaktiviert; erneut versuchen nur durch Benutzeraktion | hr_mocef_type / hr_mocef_required / hr_mocef_date | Build-/Validierungsfehler |
| 7 | Validatorfehler | W1 `validateHrMocefExchange` lehnt Dokument ab | Lokalisierte generische Fehlermeldung mit stabilem Code/ggf. Pfad ohne Content-Werte; Download deaktiviert; keine Datei erzeugt | hr_mocef_* (Validator) | Validierung |
| 8 | ungültige Beziehungen | Relationship-Endpunkt fehlt/duplikat/ungültiges Feld | Validator-/Selektionsfehler anzeigen; Selection bereinigen/neu aufbauen; kein Download | hr_mocef_reference_missing / hr_mocef_duplicate | Referenz-/Beziehungsfehler |
| 9 | veraltete Auswahl nach HR-Moduländerung | Read-Model/Reset invalidiert Datasets/Felder | Bestehende `selectionResetRequest`-Bereinigung; Preview invalidiert; Status „Auswahl wurde aktualisiert“; keine automatische Wiederverwendung eines alten Dokuments; erneute bewusste Exportaktion nötig | — (UI-State) / ggf. selection_* | Stale Selection |
| 10 | fehlgeschlagene Serialisierung | Serializer wirft z. B. `hr_mocef_too_large` oder unerwarteten Fehler | Lokalisierte Fehlermeldung ohne Inhalt/Stack; Download deaktiviert; Auswahl bleibt erhalten; kein Fallback auf Server/Netzwerk | hr_mocef_too_large / hr_mocef_* | Serialisierung |
| 11 | fehlgeschlagener Download | Blob/ObjectURL/Anchor nicht verfügbar oder Browserfehler | Fehlermeldung `role=alert` ohne sensible Daten; temporäre Objekt-URL freigeben; Auswahl bleibt; kein automatischer Retry/Request | — (W2-Downloadfehler) | Download |
| 12 | sensible Inhalte ohne Bestätigung | HR-COM `includeSensitiveValues` angefordert/erforderlich, aber Bestätigung fehlt | Download blockiert; Opt-in bleibt false/ohne Bestätigung; Hinweis auf Bestätigung; Dialog/Escape/Abbruch lässt keine Datei entstehen | — (W2-Privacy-Gate; W1 default exkludiert) | Privacy-Opt-in |

## 3. Grundsätze

- **Keine automatischen Downloads/Retries**, kein Server-Fallback, keine Persistenz von Fehlerdaten.
- Fehleranzeigen mit `role="alert"` (bzw. bestehende Status-/Dialog-Komponenten) und Fokusführung gemäß `MOCEF_W2_ACCESSIBILITY_PLAN.md`.
- `Escape`/Abbrechen in Bestätigungsdialogen darf niemals einen Download auslösen; temporäre Blob-URLs werden freigegeben.
- Validierungsfehler blockieren Download, nicht die Korrektur der Auswahl; Nutzer können Felder/Datasets anpassen und erneut bewusst exportieren.
- Fehlermeldungen dürfen keine ausgewählten Freitexte, Platzhalterwerte, Dateiinhalte oder Tokens enthalten.

## 4. Bezug zu bestehenden Komponenten

Bestehende `HrMocefContractError`-Codes aus `src/lib/mocef/hr/validator.ts`/`exportSelection.ts` und vorhandene i18n-/Dialog-/Alert-Muster (`role="alert"`, `useAccessibleDialog`) werden wiederverwendet; keine neue Fehlerarchitektur. Konkrete W2-Fehlertexte werden erst in W2-Implementierung ergänzt und getestet.
