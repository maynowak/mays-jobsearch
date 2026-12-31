# MOCEF W2 Acceptance Proposal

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

## 1. Statusregel

Dies sind **vorgeschlagene** W2-Akzeptanzkriterien. **Alle `W2-AC-01` bis `W2-AC-20` stehen auf `PROPOSED_NOT_EXECUTED`; es wurden keine W2-Tests ausgeführt.** Die übergreifenden `MC-01`–`MC-18` bleiben unverändert **`NOT_RUN`**. W2-Implementierung ist **`NOT_AUTHORIZED`**; formale Abnahme bleibt ein separater Owner-Beschluss.

## 2. W2-Akzeptanzmatrix

| ID | Kriterium | Vorgeschlagene Prüfung / Erwartung | Status |
| --- | --- | --- | --- |
| `W2-AC-01` | Einzelkategorie-Export über UI | Eine ausgewählte Kategorie mit ausgewähltem Dataset und mindestens einem Feld kann über die bestehende HR-Datenbereichs-UI als valides Exportdokument vorbereitet/heruntergeladen werden; nur diese Auswahl enthalten. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-02` | Mehrkategorie-Export | Mehrere Kategorien/Datasets/Felder können explizit ausgewählt und gemeinsam exportiert werden; Beziehungen/Top-Level-Referenzen gemäß W1-Verhalten; Vorschau zeigt Umfang. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-03` | Alle neun HR-Kategorien | Bewusste Aktion „Alle 9 Kategorien“ plus explizite Dataset-/Feldauswahl ermöglicht ein gültiges 9-Kategorien-Dokument; keine automatische Vollauswahl/keine erfundenen Datasets. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-04` | Explizite Dataset-Auswahl | Dataset-Checkboxen der bestehenden UI steuern die W1-Selection; keine automatische Hinzufügung nicht ausgewählter Datasets; unvollständige/leere Auswahl wird verständlich blockiert. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-05` | Explizite Feldauswahl | Nur ausgewählte Felder werden exportiert; `includedFields` entspricht Content-Keys; Feldauswahl ist pro Dataset sichtbar und prüfbar; leere Feldauswahl wird erklärt. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-06` | JSON-Download | Lokaler JSON-Download erzeugt UTF-8-Datei mit `serializeHrMocefJson`; korrekte Dateiendung; Validierung/1-MiB-Grenze; kein Auto-Download; Objekt-URL wird freigegeben. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-07` | MOCEF-Markdown-Download | Lokaler Markdown-Download erzeugt UTF-8-Markdown mit `serializeHrMocefMarkdown` (genau `## Maschinendaten`/JSON-Fence); korrekte Dateiendung; kein Auto-Download; Objekt-URL wird freigegeben. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-08` | Validator-Kompatibilität | Jedes herunterladbare Dokument besteht `validateHrMocefExchange` und ist mit bestehendem Parser/Serializer kompatibel; Validierungsfehler blockieren Download. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-09` | Privacy-Default | Ohne Opt-in werden `HR-COM.templates[].placeholderValues` weder in Vorschau noch Download exportiert; `includeSensitiveValues` default false; bestehende Herkunfts-/Sensitivitätsmetadaten bleiben erhalten. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-10` | Sensible Werte nur mit Opt-in | Nur nach ausdrücklicher Benutzerbestätigung darf `includeSensitiveValues: true` verwendet werden; Opt-in ist an die Selection gebunden und wird bei Änderung/Reset zurückgesetzt; Abbruch verhindert Download. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-11` | Fehlerbehandlung | Leere/unvollständige/ungültige Auswahl, Validator-/Serialisierungs-/Downloadfehler und fehlende Privacy-Bestätigung werden verständlich, zugänglich und ohne sensible Daten angezeigt; Download bleibt blockiert. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-12` | Stale Selection Handling | Änderungen/Reset in HR-Modulen bereinigen betroffene Selektionen über bestehende Reset-/Prune-Mechanik; veraltete Vorschau wird invalidiert; kein Export veralteter Daten; erneute Benutzeraktion erforderlich. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-13` | Kein unbeabsichtigter State-Mutation | Read-Model, Selection, Metadata und Exportdokument werden durch Vorschau/Download nicht mutiert; Immutabilitätsvertrag (FIND-03) wird eingehalten/getestet. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-14` | Keine Persistenz | W2 schreibt keine HR-Daten in localStorage/sessionStorage/IndexedDB/Backend/Dateien außer dem ausdrücklich angeforderten Download; Reload/Identity-Reset entfernt In-Memory-State wie bestehend. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-15` | Keine zusätzlichen HR-Backend-Requests | Exportvorschau/-download löst keine HR-API-, RIS-, externe AI- oder Fremdnetzwerk-Requests aus; nur lokale Verarbeitung/synthetische Testdaten. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-16` | DE/EN | Alle neuen Labels, Hinweise, Dialoge, Fehler und Vorschauinhalte sind vollständig auf Deutsch und Englisch verfügbar und konsistent; Fallback/fehlende Keys werden geprüft. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-17` | Responsive | Alle neuen/erweiterten UI-Zustände funktionieren bei 320/390/430/768/1024/1440 px in DE/EN ohne horizontales Overflow, abgeschnittene Controls oder unerreichbare Aktionen. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-18` | Tastatur/Accessibility | Kategorie-, Dataset-, Feldauswahl, Privacy-Bestätigung, Vorschau, Fehlermeldungen und Download sind per Tastatur bedienbar; Fokusführung/Dialog-Escape/Rückgabe und Screenreader-Kontext gemäß Accessibility-Plan; keine WCAG-Behauptung. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-19` | Referenzintegrität und Teilpakete | Gemäß gewählter Reference-Integrity-Policy (Option A/B/C/D): Top-Level-Referenzen bleiben W1-konform; mögliche content-interne Lücken werden transparent gewarnt, blockiert oder separat geprüft; kein stilles Ignorieren von `MOCEF-GAP-05`. | `PROPOSED_NOT_EXECUTED` |
| `W2-AC-20` | Bestehende HR-Module unverändert | Bestehende HR-Module, Vertrag/Validator/Serializer, Read-Model-Semantik und nicht betroffene Tests bleiben unverändert; W2 ändert nur die autorisierten Datenbereichs-/Export-UI-/Testpfade; keine W3-W6-Funktion. | `PROPOSED_NOT_EXECUTED` |

## 3. Abhängigkeiten / Vorbedingungen

- **W1 FIND-01:** Spezifikationskorrektur zu `includeSensitiveValues` vor W2-Implementierung; W2-Bestätigungslogik folgt der tatsächlichen W1-Option (siehe `MOCEF_W2_PRIVACY_AND_OPT_IN.md`).
- **W1 RES-01 / GAP-05:** W2-Referenz-Policy (Option A/B/C/D) muss vor W2-Implementierung entschieden werden; W3/W4-Semantikklärung bleibt bestehen.
- **W1 FIND-02:** Testhärtung nur mit separater Ausführungsfreigabe; W2-Tests werden separat autorisiert.
- **W1 FIND-03:** Immutabilitäts-/Kopiervertrag vor mutierender Nutzung; W2-Preview/Download sind read-only geplant.
- **W1-Integration:** W1-Feature-Commit `40e77d77…` muss gemäß Integrationsplan in einen W2-Branch übernommen werden; kein Merge in Docs-Branch/Main ohne separate Freigabe.
- **Kein W3/W4:** Import/Apply/Roundtrip werden nicht durch W2-ACs abgedeckt.

## 4. Exit-Gate (Vorschlag)

- Alle `W2-AC-01`–`W2-AC-20` mit tatsächlicher Evidenz belegt (nach separater W2-Implementierung/Testausführung); Abhängigkeiten FIND-01/03/RES-01 dokumentiert/geklärt.
- Bestehende W1- und HR-Modul-Tests weiterhin grün; keine Scope-Überschreitung zu W3–W6.
- Formale W2-Abnahme durch Owner separat; **derzeit `PROPOSED_NOT_EXECUTED` und `W2_IMPLEMENTATION: NOT_AUTHORIZED`.**
