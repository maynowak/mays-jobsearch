# MOCEF W2 Architecture & Reuse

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

## 1. Ziel und Leitplanken

W2 macht die vorhandene W1-In-Memory-Exportbibliothek ausschließlich über den bestehenden HR-Datenaustauschbereich zugänglich. Es entsteht **keine zweite MOCEF-Architektur**, keine neue Auswahlkomponente, kein neuer Vertrag, kein Persistenz- oder Backend-Pfad. Die bestehende HR-Datenaustauschfläche (`HrDataWorkspace`), das HR-Read-Model, W1-Builder/Validator/Serializer, Design-System-Primitives und die vorhandenen Blob-/Download-Muster werden bevorzugt wiederverwendet.

**Verbindlicher W1-Rahmen:** `W1 = IN_MEMORY_LIBRARY_ONLY`; `W1_OWNER_ACCEPTANCE = APPROVED_WITH_RESIDUALS`; `W1-AC-09 = PARTIAL`; `MOCEF-W1-FIND-01/02/03`, `MOCEF-W1-RES-01`/`MOCEF-GAP-05` bleiben dokumentiert. W2-Implementierung ist **`NOT_AUTHORIZED`**; dieser Auftrag ist reine Planung.

## 2. Bestehende Komponenten und Wiederverwendung

| Komponente | Ort | Aktueller Zustand | W2-Wiederverwendung | Grenze |
| --- | --- | --- | --- | --- |
| W1 Selection-/Builder | `src/lib/mocef/hr/exportSelection.ts`, `exportBuilder.ts` | implementiert, getestet, auf Feature-Commit `40e77d77…` | **REUSE** der reinen API; noch nicht in den Integrationsstand übernommen | Keine W1-Änderung ohne separate Freigabe; Übernahme nur nach W2-Autorisierung |
| W1 Vertrag/Validator/Serializer | `src/lib/mocef/hr/types.ts`, `validator.ts`, `serializer.ts` | unverändert, v1 Alpha, 1 MiB, fail-closed | **REUSE_AS_IS**; W2 ruft vorhandene Serializer/Validator | Keine Vertrags-/Schema-/Registry-Änderung; `DRAFT_UNPUBLISHED` bleibt |
| HR-Read-Model | `src/lib/hrWorkspaceData.ts` (`buildHrWorkspaceReadModel`) | liefert `datasets`/`relationships` aus lokalen HR-Snapshots | **REUSE_AS_IS** als einzige Datenquelle | Keine Persistenz/API; kein zweites Read-Model |
| HR-Datenbereich | `src/components/HrDataWorkspace.tsx` | 9 Kategorien, Kategorie-/Dataset-/Feldauswahl, lokale Vorschau, Beziehungen, Reset-Invalidierung, `noExportYet` | **REUSE + gezielte Erweiterung** um Export-/Download-/Privacy-Steuerung | Keine zweite Kategorie-/Feldauswahl; bestehende Checkboxen und Datenattribute erhalten |
| HR-Shell/State/Reset | `src/components/HrWorkspaceShell.tsx` | hält HR-Snapshots, memoisiertes Read-Model, `selectionResetRequest`, Modulwechsel hidden/inert | **REUSE_AS_IS/kleine Anbindung** für Export-Metadaten, Selection-Reset und Status | Keine HR-Persistenz, keine HR-API, keine Moduländerung |
| HR-i18n/Styles/Design System | `src/i18n.tsx`, `src/styles.css`, `Card`, `Badge`, `.btn-ghost`, `.letter-btn`, `.field-hint`, `useAccessibleDialog` | DE/EN-Keys, bestehende HR-Workspace-Klassen, zugängliche Dialoge in HR-Modulen | **REUSE** der vorhandenen Stile/Dialog-/Fokusmuster | Keine neue Designsprache; keine WCAG-Behauptung im Voraus |
| Career-Download-Muster | `MocefExchangeWorkspace.tsx` (`downloadFile`), `CareerContextExchange.tsx` (Blob/Objekt-URL), `ApplicationsSection.tsx` (JSON-Download), `cvBuilder/pdfExport.ts` | `Blob` + `URL.createObjectURL` + `<a download>` + `URL.revokeObjectURL` | **PATTERN_ONLY/kleiner gemeinsamer Helfer** für lokalen Download | Career-MOCEF-Parser/Apply/Repository-Semantik wird **nicht** für HR verwendet |
| Career-MOCEF-UI | `MocefExchangeWorkspace.tsx`, `MocefWorkflowPanel.tsx` | Application-Repository/Application-Preview/Import/Export | **nicht direkt wiederverwenden** | Keine ApplicationV1-/RIS-/Import-Apply-Kopplung; kein Career-Format umdeuten |
| Tests/Evidenz | `HrWorkspaceNavigation.test.tsx`, `hrWorkspaceData.test.ts`, W1-Tests `exportBuilder.test.ts`/`validator.test.ts` | bestehende HR-Datenbereichs- und W1-Testbasis | **REUSE** als Regression; W2-Tests später separat autorisieren | Keine neue Testausführung in diesem Auftrag |

## 3. Ziel-Datenfluss (Planung, keine Implementierung)

```text
HrWorkspaceShell (lokale In-Memory-Snapshots)
        │
        ▼
buildHrWorkspaceReadModel  (vorhanden)
        │  datasets / relationships
        ▼
HrDataWorkspace  (vorhandene Kategorien-/Dataset-/Feldauswahl + W2-Steuerung)
        │  explizite Selection (datasetIds + fields; optional includeSensitiveValues)
        ▼
buildHrMocefExchange(readModel, selection, metadata)   [W1, Feature 40e77d77…]
        │  validiertes HrMocefExchangeV1
        ▼
W2 Exportvorschau (read-only Summary/Warnungen/Privacy-Hinweise)
        │  bewusste Benutzeraktion; ggf. explizite Privacy-Bestätigung
        ▼
serializeHrMocefJson / serializeHrMocefMarkdown   [vorhanden]
        │  UTF-8 String
        ▼
Lokaler Download (Blob, Object-URL, Anchor, Revoke)
```

Keine Speicherung, kein Server-Upload, kein Import/Apply, keine externe AI, kein RIS.

## 4. Architektur- und Integrationsrisiken

| Risiko | Auswirkung | Gegenmaßnahme (Planung) |
| --- | --- | --- |
| W1 ist noch nicht in den Integrationsstand übernommen | W2-Code kann nicht auf Basis `a88c2f7` direkt importieren | Getrennter Integrationsschritt gemäß `MOCEF_W2_W1_INTEGRATION_PLAN.md` nach separater Freigabe; kein Merge in Docs-Branch |
| Bestehende Auswahl koppelt Kategorie/Dataset und initialisiert Felder automatisch | Explizite Feldauswahl/Privacy-Defaults könnten uneindeutig sein | Bestehende Controls erweitern; Feldauswahlregeln explizit in UX-Spec festlegen; Regressionstests in W2 |
| `includeSensitiveValues` ist noch nicht in W1-Spezifikation abgeglichen | W2 könnte Privacy-Opt-in falsch anbinden | `MOCEF_W2_PRIVACY_AND_OPT_IN.md` und `MOCEF-W1-FIND-01`-Korrektur vor W2-Umsetzung |
| Content-Referenzen können bei Teilselektion verwaist bleiben (`GAP-05`) | W2-Download könnte scheinbar gültige, aber semantisch unvollständige Dokumente liefern | `MOCEF_W2_REFERENCE_INTEGRITY_POLICY.md`; explizite Warn-/Blockentscheidung des Owners |
| Gemeinsame verschachtelte Objekt-Referenzen (FIND-03) | Preview/Download-Code könnte Input-Read-Model unbeabsichtigt beeinflussen | Immutabilitätsvertrag (`MOCEF_W2_IMMUTABILITY_CONTRACT.md`); read-only Preview/defensive Kopie nur nach Vertrag |
| Bestehende Career-Download-Helfer sind komponentenlokal | Duplizierung oder falsche Kopplung möglich | Kleiner lokaler/ggf. gemeinsam extrahierter Download-Helfer nur mit W2-Freigabe; keine Career-State-Abhängigkeit |

## 5. Wiederverwendungsentscheidung

**Empfehlung:** W2 als kontrollierte Erweiterung von `HrDataWorkspace` + separater W1-Übernahme in einen W2-Feature-Branch planen; keine neue Austausch-UI und keinen zweiten Vertrag bauen. Bestehende Selektions-Controls, Read-Model, W1-Builder, Validator, Serializer und Design-System-Klassen sind die verbindliche Grundlage.

**Weitere Dokumente:** [MOCEF_W2_W1_INTEGRATION_PLAN.md](MOCEF_W2_W1_INTEGRATION_PLAN.md) · [MOCEF_W2_EXPORT_UX_SPECIFICATION.md](MOCEF_W2_EXPORT_UX_SPECIFICATION.md) · [MOCEF_W2_ACCEPTANCE_PROPOSAL.md](MOCEF_W2_ACCEPTANCE_PROPOSAL.md)
