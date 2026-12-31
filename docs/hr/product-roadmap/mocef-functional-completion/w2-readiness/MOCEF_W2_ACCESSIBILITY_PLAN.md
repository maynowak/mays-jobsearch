# MOCEF W2 Accessibility & Responsive Plan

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

## 1. Ausgangslage und Grenzen

Bestehende HR-Evidenz umfasst synthetische Komponenten-/Browserprüfungen (u. a. Wave-B: TA 16 PARTIAL, TB 12/12 PASS, TC 10/10 PASS; manuelle Screenreader-Matrix nicht vollständig, keine WCAG-Konformitätsbehauptung; F05/WB-EV-FOCUS-01 bleiben dokumentierte Beobachtungen). Bestehende HR-Datenbereichs-Controls nutzen `role="group"`, `aria-pressed`, `fieldset`/`legend`, Checkboxen mit Labels und Fokus-Styles. W2 muss diese Muster erweitern, nicht ersetzen.

**Kein Test wird in diesem Auftrag ausgeführt; keine Browser-/Build-Ausführung; keine WCAG-Behauptung.** Alle folgenden Prüfungen sind geplant/`NOT_RUN`.

## 2. Viewports und Sprachen

- Viewports: `320`, `390`, `430`, `768`, `1024`, `1440` px.
- Sprachen: Deutsch (`de`) und Englisch (`en`) für jeden Viewport.
- Keine horizontale Überlaufbreite; Touch-Ziele und Bedienbarkeit gemäß bestehendem Design-System/HR-Responsive-Standard prüfen; Safe-Area/kleine Höhen berücksichtigen.

## 3. Geplante Testmatrix

| ID | Bereich | Geplante Prüfung | Status |
| --- | --- | --- | --- |
| `W2-A11Y-01` | Kategorieauswahl | 9 Kategorien per Tastatur (Tab/Shift+Tab, Enter/Space), `aria-pressed`/Gruppenlabel, „Alle 9 auswählen“ bewusst, kein Auto-Select, Fokus sichtbar, DE/EN | `NOT_RUN` |
| `W2-A11Y-02` | Dataset-Auswahl | Checkboxen/Labels, Gruppierung nach Kategorie, kein Auto-Dataset durch Kategorie, Fokusreihenfolge, DE/EN | `NOT_RUN` |
| `W2-A11Y-03` | Feldauswahl | `fieldset`/`legend`, Checkboxen, leere Feldauswahl verständlich, keine versteckten Pflichtfelder, DE/EN | `NOT_RUN` |
| `W2-A11Y-04` | Bestätigungsdialog | Fokusfalle/Initialfokus, `Zeit`/`Escape`, Rückgabe des Fokus, Checkbox + Dialog, Abbruch ohne Download, Screenreader-Kontext, DE/EN | `NOT_RUN` |
| `W2-A11Y-05` | Exportvorschau | Überschriftenstruktur, semantische Listen/Definitionen, Status-/Fehlermeldungen, ausgeschlossene Inhalte/Privacy-Hinweise, keine überflüssige Tab-Falle, DE/EN | `NOT_RUN` |
| `W2-A11Y-06` | Validierungsmeldungen | `role="alert"`/Status, Fokus-/Ansage-Kontext, keine sensiblen Werte, DE/EN, kein reines Farb-Signal | `NOT_RUN` |
| `W2-A11Y-07` | Download-Button | Eindeutige accessible Names, Aktivierung per Tastatur, deaktivierter Zustand erklärt, kein Auto-Download, Fokus bleibt kontrolliert, DE/EN | `NOT_RUN` |
| `W2-A11Y-08` | Tastaturbedienung | Kompletter Ablauf Kategorie→Dataset→Feld→Vorschau→Opt-in→Dialog→Download ohne Maus; keine Fokusfallen; Escape/Return sinnvoll | `NOT_RUN` |
| `W2-A11Y-09` | Responsive | 320/390/430/768/1024/1440 × DE/EN: kein Overflow, keine abgeschnittenen Labels/Buttons, Checkboxen/Dialoge/Vorschau scrollbar/erreichbar | `NOT_RUN` |
| `W2-A11Y-10` | Screenreader-Kontext | Geplanter Smoke (z. B. Orca/Firefox) für Kategorien, Felder, Privacy-Hinweis, Dialog, Validierungsmeldung, Download-Button; vollständige manuelle Matrix separat; keine WCAG-Behauptung | `NOT_RUN` |
| `W2-A11Y-11` | Fehler-/Fokusführung | Fehlerfokus/Ankündigung nach ungültiger Auswahl/Downloadfehler, `aria-describedby`/Status, Fokus bleibt nicht in verstecktem/inert Inhalt | `NOT_RUN` |
| `W2-A11Y-12` | DE/EN-Konsistenz | Alle neuen Labels/Fehler/Dialoge/Status in beiden Sprachen vollständig; keine hartcodierten deutschen Texte in EN | `NOT_RUN` |

## 4. Fokus- und Dialogregeln (Planung)

- Kategorie-/Dataset-/Feld-Controls bleiben native Buttons/Checkboxen in semantischen Gruppen/Fields; sichtbarer Fokus über bestehende CSS-Regeln.
- Privacy-Bestätigung nutzt die vorhandene `useAccessibleDialog`-Muster (Initialfokus, Fokus-Rückgabe, Escape/Abbruch, `aria-modal`/Titel/Beschreibung) ohne neue Dialogarchitektur.
- Fehler werden über `role="alert"`/Status angekündigt; Download-Button bleibt fokussierbar/deaktiviert mit Textbegründung; kein stiller Download.
- Nach Modul-/Reset-/Stale-Änderung wird der Status „Auswahl aktualisiert“ angekündigt; Fokus bleibt an einem sinnvollen, sichtbaren Control.
- Bestehende F05-/WB-EV-FOCUS-01-Beobachtungen werden nicht als durch W2 behoben behauptet; separate manuelle Accessibility-Prüfung bleibt möglich.

## 5. Test- und Evidenzregeln

- W2-Tests nur nach separater Implementierungsfreigabe; Browser-/Viewport-/Tastatur-/Screenreader-Tests gemäß bestehender Playwright-/HR-Testinfrastruktur.
- Evidenz mit Viewport, Sprache, Schritte, Erwartung/Beobachtung, Ergebnis, Screenshot (synthetische Daten), keine PII.
- Keine WCAG-Konformitätsbehauptung ohne vollständige Prüfung; `W2-AC-16/17/18` bleiben zunächst `PROPOSED_NOT_EXECUTED`.
