# MOCEF W2 Implementation Plan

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

## 1. Ausführungsprinzip

W2 wird als **separate, nachgelagerte Implementierung** auf einem eigenen Feature-Branch geplant, der nach Freigabe vom W1-Feature-Commit `40e77d7780566a1db816dddda30c4141f247cefe` (oder einem autorisierten Integrationsbranch) startet. Der Dokumentationsbranch bleibt unverändert; W1-Integration erfolgt ausschließlich im späteren W2-Branch nach separater Freigabe. Keine W2-Implementierung in diesem Readiness-Auftrag.

**Nicht autorisiert:** UI-/Produktänderung, Downloads, neue Tests, Browser-/Build-Ausführung, Persistenz, Backend, RIS, externe AI, W3–W6. Jedes Teilpaket benötigt die unten genannten Freigaben und Evidenz.

## 2. Teilpakete

| Paket | Ziel | Scope | Wiederverwendung | Exit-Kriterien / Tests (später) |
| --- | --- | --- | --- | --- |
| `W2-01` | W1-Integration vorbereiten | W1-Feature-Dateien (exportSelection/exportBuilder + Tests) in separaten W2-Branch übernehmen; Integrations-/Dateidiff; W1-Vertrag unverändert. | Sicherer Ausgangspunkt; W1-Commit-Referenz und W1-Abnahme bekannt; keine Vertragsänderung. | Separate W2-Freigabe; W1-Integration nur auf W2-Branch; W1-Tests/Validator unverändert; keine Docs-Branch-Änderung. |
| `W2-02` | Auswahl mit Export-Builder verbinden | Bestehende HrDataWorkspace-Auswahl (Kategorien/Datasets/Felder) um explizite Feld-/Dataset-Regeln und W1-Selection-Adapter erweitern; „Alle 9 Kategorien“ bewusst; keine zweite Auswahlkomponente. | HrDataWorkspace-State, HR-Read-Model, W1 resolve/build, bestehende i18n/CSS. | Unit-/Komponententests für Einzel-/Mehrfach-/Alle-9, leere/ungültige Auswahl, Reset; Privacy-Flag default false; keine Requests/Storage. |
| `W2-03` | Exportvorschau integrieren | Read-only Preview: Kategorien, Datasets, Felder, Format, Privacy-Hinweise, Validierung, ausgeschlossene Inhalte, ggf. Content-Referenz-Warnung. | W1 build/validate, bestehende Preview-Struktur, Design-System, i18n. | Preview mutiert Read-Model/Dokument nicht; korrekte Umfangsanzeige; Fehler/Warnungen zugänglich; keine Speicherung. |
| `W2-04` | Privacy-Bestätigung integrieren | `includeSensitiveValues` default false; explizite Checkbox/Dialog-Bestätigung gemäß Owner-Entscheidung `OD-HR-MOCEF-W2-PRIVACY-01`; Reset bei Auswahländerung/Reset. | W1 Privacy-Flag, `useAccessibleDialog`-Muster, i18n. | Default ohne Platzhalterwerte; Opt-in nur nach Bestätigung; Abbruch kein Download; keine Redaktionsbehauptung; Tests für FIND-01-Abgleich. |
| `W2-05` | JSON-/Markdown-Download integrieren | Explizite Format-/Download-Aktionen; vorhandene Serializer; Blob/ObjectURL/Anchor/Revoke; sichere Dateinamen; Fehlerbehandlung. | serializeHrMocefJson/Markdown, Career-Download-Muster (`downloadFile`), Browser-URL-API. | Getrennte JSON-/Markdown-Downloads; kein Auto-Download; MIME/UTF-8; 1-MiB-Fehler; Objekt-URL cleanup; keine Requests/Secret-Metadaten. |
| `W2-06` | Fehler- und Stale-State-Verhalten | Fehlercode-Mapping aus `HrMocefContractError`; UI-Fehler ohne sensible Daten; Reset/Prune/Invalidierung bei Modul-/Read-Model-Änderungen; Fokus-/Statusmeldungen. | Bestehende Reset-/Prune-Logik, `HrMocefContractError`, role=alert/Status. | Alle 12 Fehlerfälle aus `MOCEF_W2_ERROR_HANDLING.md`; keine veralteten Exporte; keine Datenlecks in Fehlern. |
| `W2-07` | Unit-/Integrationstests | Gezielte Tests für Selection/Adapter, Preview, Privacy-Opt-in, Download-Helfer, Fehler/Stale, Immutabilität; synthetische Daten. | W1-Testinfrastruktur (Vitest), bestehende HR-/MOCEF-Testmuster. | Nur nach separater Freigabe ausführen; W1-Tests/HR-Regression grün; neue Tests decken W2-AC-01..13/19/20 relevante Teile; keine echten Daten. |
| `W2-08` | Browser-/Responsive-/Accessibility-Tests | Viewports 320–1440 × DE/EN; Tastatur/Fokus/Dialog/Fehler/Download; ggf. Screenreader-Smoke; Evidenz/Screenshots synthetisch. | Bestehende Playwright-/HR-E2E-/Accessibility-Muster; Design-System. | Alle W2-A11Y-Fälle aus Plan; kein Overflow; kein Auto-Download; keine WCAG-Behauptung; keine Produktionsdaten; Browserausführung nur nach separater Freigabe. |
| `W2-09` | Evidence & Owner Acceptance | Testergebnisse, Screenshots, Findings/Residuals, W2-AC-Evidenz dokumentieren; Owner-Abnahme separat vorbereiten; kein Auto-Release. | Bestehende Docs-/Report-/Audit-Konventionen, W1-Evidence-Muster. | Vollständige Evidenz und offene Residuals; Owner-Entscheidung; keine automatische W3-Freigabe; keine Produkt-/Vertragsänderung ohne eigene Freigabe. |

## 3. Reihenfolge und Gates

1. **Voraussetzungen vor W2-Start:** Owner-Entscheidungen `OD-HR-MOCEF-W2-01` und `OD-HR-MOCEF-W2-PRIVACY-01`; W1-FIND-01-Dokumentationskorrektur (vor W2-Implementierung) und Reference-Integrity-Policy-Option (A/B/C/D) geklärt; getrennte W2-Implementierungsfreigabe. Keine automatische Ableitung aus W1-Abnahme.
2. **W2-01 → W2-02 → W2-03/W2-04 (parallel/sequenziell nach Ressourcen) → W2-05 → W2-06 → W2-07 → W2-08 → W2-09.** UI-Implementierung beginnt erst nach bestandenem Integrations-/Selektionstest; Privacy-Dialog vor Download-Freigabe; Fehler/Stale vor Abnahme.
3. **Keine W3/W4-Autorisierung:** W3/W4 bleiben bis zur separaten Klärung von `MOCEF-W1-RES-01`/`MOCEF-GAP-05` und separater Freigabe `NOT_AUTHORIZED`.
4. **Dokumentation/Evidenz:** W2-09 dokumentiert nur tatsächlich ausgeführte Prüfungen; MC-01–MC-18 bleiben bis zu einem separaten Abnahmelauf `NOT_RUN`.

## 4. Risiken / Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
| --- | --- |
| W1-Integration wird mit Docs-Branch/Main vermischt | Separater W2-Branch nach Freigabe; kein Merge in diesem Auftrag; W1-Commit unverändert |
| Privacy-Opt-in wird umgangen/automatisch aktiviert | Default false, Selection-gebunden, Dialog + Reset, Tests/Review; FIND-01 vorher angleichen |
| Content-Referenzen bleiben verwaist | gewählte Reference-Policy (A/B/C/D) vor W2-Implementierung; W3/W4-Gate bleibt |
| Gemeinsame Referenzen mutieren Read-Model | Immutabilitätsvertrag; read-only Preview, defensive Kopie vor Mutation; Tests |
| Scope Creep zu Import/Apply/Persistenz/Backend | Files-/Scope-Grenzen, getrennte Freigaben, keine Career-/RIS-/AI-Änderung |
| UI-/Accessibility-Regression | bestehende HR-Tests, W2-A11Y-Plan, keine WCAG-Behauptung vor Prüfung |
| Unklare Referenz-/Privacy-Anforderungen | Owner-Entscheidungsvorlagen vor Implementierung; keine automatische Vertrags-/Validatoränderung |

## 5. Aktueller Status

`W2_IMPLEMENTATION: NOT_AUTHORIZED`; `W2_ACCEPTANCE: NOT_STARTED`; `W1_FEATURE_BASELINE` bleibt unverändert; `W3_W5: NOT_AUTHORIZED`; `W6: FUTURE_DISCOVERY_ONLY`.
