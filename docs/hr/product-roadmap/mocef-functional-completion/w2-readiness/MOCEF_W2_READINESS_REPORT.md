# MOCEF W2 Readiness Report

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

## 1. Executive Summary

Die W2-Readiness ist **DOCS-ONLY ABGESCHLOSSEN**. Die vorhandene W1-Bibliothek (`resolveHrMocefSelection`, `buildHrMocefExchange`, `serializeHrMocefJson/Markdown`, `validateHrMocefExchange`) ist auf Feature-Commit `40e77d77…` mit dokumentierten Residuals abgenommen. W2 kann als kontrollierte Erweiterung des bestehenden `HrDataWorkspace` geplant werden: vorhandene Kategorie-/Dataset-/Feldauswahl, HR-Read-Model, W1-Builder/Validator/Serializer, Design-System und Blob-/Download-Muster werden wiederverwendet; keine zweite MOCEF-Architektur, keine Persistenz, kein Backend, kein RIS, keine externe AI.

**Wichtige offene Voraussetzungen vor W2-Implementierung:**
1. `MOCEF-W1-FIND-01`: W1-Dokumentationskorrektur zu `includeSensitiveValues` vorbereiten/angleichen; W2-Bestätigung für sensible HR-COM-Platzhalterwerte.
2. `MOCEF-W1-RES-01`/`MOCEF-GAP-05`: W2-Reference-Integrity-Policy (Option A/B/C/D) entscheiden; W3/W4-Semantikklärung bleibt separat.
3. `MOCEF-W1-FIND-02/03`: Testhärtung nur mit späterer Freigabe; Immutabilitäts-/Kopiervertrag vor mutierender Nutzung.
4. Owner-Entscheidungen `OD-HR-MOCEF-W2-01` (W2-Implementierung/Reference-Policy) und `OD-HR-MOCEF-W2-PRIVACY-01` (Privacy-Opt-in/Labels) sind `PENDING_OWNER`.

## 2. Ist-Stand der HR-Datenaustauschoberfläche

- `HrDataWorkspace.tsx`: 9 Kategorien aus `HR_MOCEF_CATEGORIES`, lokale `selectedCategories`/`selectedDatasetIds`/`selectedFields`, Kategorie-/Dataset-/Feld-Checkboxen, Preview/Beziehungen, `selectionResetRequest`-Bereinigung, `noExportYet`; **kein Export/Download**.
- `HrWorkspaceShell.tsx`: hält Job-/Requirements-/Interview-/Prozess-/Kommunikations-Snapshots, memoisiertes Read-Model, Modulwechsel hidden/inert, Reset-Invalidierung; keine HR-Persistenz/API.
- `HrWorkspaceData`: Read-Model liefert Datasets/Relationships; W1-Builder arbeitet direkt darauf.
- Aktueller `toggleDataset` initialisiert standardmäßig alle `includedFields`; W2-Plan empfiehlt explizite Feldauswahl (Checkboxen leer starten) und dokumentiert die nötige Verhaltensänderung/Regression.

## 3. Deliverables

- [MOCEF_W2_ARCHITECTURE_REUSE.md](MOCEF_W2_ARCHITECTURE_REUSE.md)
- [MOCEF_W2_W1_INTEGRATION_PLAN.md](MOCEF_W2_W1_INTEGRATION_PLAN.md)
- [MOCEF_W2_EXPORT_UX_SPECIFICATION.md](MOCEF_W2_EXPORT_UX_SPECIFICATION.md)
- [MOCEF_W2_PRIVACY_AND_OPT_IN.md](MOCEF_W2_PRIVACY_AND_OPT_IN.md)
- [MOCEF_W2_REFERENCE_INTEGRITY_POLICY.md](MOCEF_W2_REFERENCE_INTEGRITY_POLICY.md)
- [MOCEF_W2_IMMUTABILITY_CONTRACT.md](MOCEF_W2_IMMUTABILITY_CONTRACT.md)
- [MOCEF_W2_ERROR_HANDLING.md](MOCEF_W2_ERROR_HANDLING.md)
- [MOCEF_W2_ACCESSIBILITY_PLAN.md](MOCEF_W2_ACCESSIBILITY_PLAN.md)
- [MOCEF_W2_ACCEPTANCE_PROPOSAL.md](MOCEF_W2_ACCEPTANCE_PROPOSAL.md)
- [MOCEF_W2_IMPLEMENTATION_PLAN.md](MOCEF_W2_IMPLEMENTATION_PLAN.md)
- [MOCEF_W2_OWNER_DECISION_PROPOSAL.md](MOCEF_W2_OWNER_DECISION_PROPOSAL.md)

## 4. Kernentscheidungen und Policies (Vorschau)

| Thema | Ergebnis |
| --- | --- |
| W1-Integration | Separater W2-Branch nach Freigabe; W1-Feature-Dateien unverändert übernehmen; kein Merge in Docs-Branch/Main; kein Vertragswechsel. |
| Export-UX | Einzelne/mehrere/alle 9 Kategorien; explizite Dataset-/Feldauswahl; keine automatische Vollauswahl; Preview mit Umfang/Format/Privacy/Validierung/Warnungen; Download nur nach bewusster Aktion. |
| JSON-Download | `serializeHrMocefJson`, `.json`, `application/json;charset=utf-8`, sichere Dateinamen, Blob/Object-URL/Anchor/Revoke, 1-MiB-Fehler. |
| MOCEF-Markdown | `serializeHrMocefMarkdown`, `.md`, `text/markdown;charset=utf-8`, ein `## Maschinendaten`-JSON-Fence, Blob/Object-URL/Anchor/Revoke. |
| Privacy | `defaultIncludeSensitiveValues: false`; explizite Benutzerbestätigung für `HR-COM.templates[].placeholderValues`; keine automatische Redaktion aller Freitexte; keine DSGVO-Behauptung. |
| Reference Integrity | Empfehlung `OPTION_A` (Warnung/transparente Anzeige möglicher Content-Referenzlücken); Alternativen B/C/D in Policy-Dokument; keine automatische Builder-/Validatoränderung; W3/W4-Gate bleibt. |
| Immutability | Read Model/Selection/Metadata/Dokument read-only; Preview/Download ohne Mutation; defensive Tiefenkopie vor späterer Mutation; W1 FIND-03 dokumentiert. |
| Accessibility | Plan für 320–1440 × DE/EN, Kategorien/Datasets/Felder/Dialog/Preview/Fehler/Download/Tastatur/Fokus/Screenreader; keine WCAG-Behauptung; alle geplanten Tests `NOT_RUN`. |

## 5. W2-Akzeptanz und Implementierungsplan

- **20 W2-ACs** (`W2-AC-01`..`W2-AC-20`) sind in `MOCEF_W2_ACCEPTANCE_PROPOSAL.md` als **`PROPOSED_NOT_EXECUTED`** definiert; `MC-01`–`MC-18` bleiben `NOT_RUN`.
- **9 Teilpakete** `W2-01` bis `W2-09` in `MOCEF_W2_IMPLEMENTATION_PLAN.md`: W1-Integration, Selection-Anbindung, Preview, Privacy-Bestätigung, JSON-/Markdown-Download, Fehler/Stale, Unit-/Integrationstests, Browser-/Responsive-/Accessibility-Tests, Evidence & Owner Acceptance.
- W2-Implementierung ist **nicht autorisiert**; jede Implementierungs-/Test-/Browserstufe benötigt separate Freigabe.

## 6. Preflight und Governance-Erhaltung

| Prüfung | Ergebnis |
| --- | --- |
| Docs-Branch | `docs/m-hr-product-roadmap-01` @ `17e89a2e81d5dc3b8ee36d2b66101824804fffe4`; Tree `a3a17f76d10cb83007750bf586efcdd2f99574e3`; sauber; SSH-Signatur gültig |
| W1-Feature | `feature/jm-mocef-w1-export-builder-01` @ `40e77d7780566a1db816dddda30c4141f247cefe`; Tree `9d98c75ad89ccbabb557dc53a70376e8618196df`; sauber; Signatur vorhanden; Base `a88c2f7…` |
| W1-Abnahme | `APPROVED_WITH_RESIDUALS` / `ACCEPT_W1_WITH_DOCUMENTED_RESIDUALS`; 11 SUPPORTED / 1 PARTIAL (`W1-AC-09`) / 0 UNSUPPORTED; 0 BLOCKING/HIGH |
| Produktentscheidungen | 12 gesamt: 4 `APPROVED` / 8 `PENDING_OWNER` (unverändert) |
| W2/W3–W5 | W2 Readiness `AUTHORIZED`; W2/W3–W5 Implementierung `NOT_AUTHORIZED`; W2 `PENDING_OWNER` |
| Persistenz/AI/RIS | `NOT_AUTHORIZED`/`FUTURE_DISCOVERY_ONLY` gemäß Governance; keine Änderung |
| Wave B / R05 | unverändert; R05 `WAITING_FOR_OWNER` (0/42, `UNASSIGNED`) |
| Neue Tests/Browser/Build | **keine** ausgeführt (FORBIDDEN) |
| Produktdateien | **keine** geändert; nur Dokumentation unter `w2-readiness/` + Report-Index |

## 7. Nächster Schritt

**`OWNER_REVIEW_OF_W2_READINESS_AND_IMPLEMENTATION_AUTHORIZATION`** — Owner prüft die Readiness, entscheidet über `OD-HR-MOCEF-W2-01` und `OD-HR-MOCEF-W2-PRIVACY-01`; W2-Implementierung bleibt bis dahin `NOT_AUTHORIZED`. Keine automatische W2-/W3-/W4-Implementierung; kein Push/Merge/Release/Deployment.
