# MOCEF W2 Owner Review Report

> **W2 Targeted Correction Follow-up (2026-12-31):** `OD-HR-MOCEF-W2-TARGETED-CORRECTION-ACCEPTANCE` — **`ACCEPT_TARGETED_CORRECTION_WITH_RESIDUALS` / `APPROVED_WITH_RESIDUALS`** auf `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91`; alle fünf Findings `VERIFIED_CLOSED — OWNER_ACCEPTED`; technische Kandidatenbewertung 19 SUPPORTED / 1 PARTIAL (`W2-AC-18`, manueller Screenreader `NOT_RUN`); historische W2-Abnahme `18/2` unverändert; `MOCEF-GAP-05` offen; W3–W5 `NOT_AUTHORIZED`; nächster Schritt `M-HR-MOCEF-W3-READINESS-01`. Historical content below remains preserved. Current record: [MOCEF_W2_TARGETED_CORRECTION_ACCEPTANCE_RECONCILIATION.md](MOCEF_W2_TARGETED_CORRECTION_ACCEPTANCE_RECONCILIATION.md).

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W2-OWNER-REVIEW-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `OWNER_REVIEW_OF_W2_IMPLEMENTATION` |
| Datum | 2026-12-31 |
| Feature-Branch | `feature/jm-mocef-w2-export-ui-01` |
| Feature-Commit / Tree | `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` / `eb170e5c0b96cc6774e252c8a0fdf257cbbe7ea3` |
| W1-Parent | `feature/jm-mocef-w1-export-builder-01` @ `40e77d7780566a1db816dddda30c4141f247cefe` / Tree `9d98c75ad89ccbabb557dc53a70376e8618196df` |
| Review-Dokumentationsbaseline | `7a75ebdba428bd19acaaed3979e9d6812117dc42` / Tree `866468f6fd2960c7fd9ce9a127a275bd28c0e6f8` |
| Reviewer Identity | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214) |
| Review Independence | **`NON_INDEPENDENT_SELF_REVIEW`** — gleiches Modell/dieselbe Sitzung wie die W2-Implementierung; kein unabhängiger externer Reviewer |
| Owner-Entscheidungen | `OD-HR-MOCEF-W2-PRIVACY-01` `APPROVED_P1`; `OD-HR-MOCEF-W2-01` `APPROVED_PHASED_W2_IMPLEMENTATION_STRATEGY`; Reference Integrity `OPTION_A_WARN_AND_DISCLOSE` |
| Contract | `mays.hr-workspace-exchange` v1 Alpha — `DRAFT_UNPUBLISHED` unverändert |
| Review-Ergebnis | **`ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS`** empfohlen; `W2_ACCEPTANCE: 18 SUPPORTED / 2 PARTIAL / 0 UNSUPPORTED`; `0 BLOCKING / 0 HIGH / 0 MEDIUM / 4 LOW / 1 INFORMATIONAL` |

## 1. Preflight

- Feature-HEAD, Tree, SSH-Signatur und Worktree-Cleanliness waren PASS; Feature-Commit `ad16e8c9…` basiert direkt auf dem W1-Commit `40e77d77…`.
- 17 Dateien im W2-Scope geändert; geschützte W1-/Vertragsdateien (`types.ts`, `validator.ts`, `serializer.ts`, `fixtures.ts`, `exportSelection.ts`, `exportBuilder.ts`, `exportBuilder.test.ts`) und `HrWorkspaceShell.tsx` unverändert.
- Dokumentationsbranch blieb auf `7a75ebdba428bd19acaaed3979e9d6812117dc42`; keine Produktdateien wurden im Review geändert.
- Review-Tests und lokale Browserproben wurden read-only ausgeführt; temporäre Review-Proben lagen ausschließlich außerhalb des Repositories unter `/tmp/opencode`.

## 2. Review-Ergebnis A–H

| Bereich | Ergebnis | Nachweis / Grenze |
| --- | --- | --- |
| A — Exportauswahl | `PASS` | Einzel-, Mehrfach- und Alle-9-Auswahl über bestehende Kategorien/Datasets/Felder; keine automatische Vollauswahl; explizite Felder starten leer; W1-Projektion und Relationships korrekt; 510 HR-/MOCEF-Regressionstests grün |
| B — Vorschau & Downloads | `PASS` mit Testgrenzen | Tatsächliche JSON-/Markdown-Dateien in regulärer HR-Shell geladen und validiert; UTF-8, MIME, Endungen, Dateinamen, Objekt-URL-Freigabe und 1-MiB-Serializer-Probe bestätigt; bestehende Tests assertieren Oversize-/`too_large`-UI-Pfad und `revokeObjectURL` nicht vollständig (`NOT_VERIFIED durch bestehende Tests`, Reviewer-Probe PASS) |
| C — Privacy P1 | `PASS` mit LOW-Finding | Default `includeSensitiveValues=false`; Platzhalter weder Default-Vorschau noch Default-Download; Checkbox + Dialog, Escape/Abbruch ohne Download, Bestätigung enthält Werte; Auswahl-/Datenänderung setzt Opt-in zurück; Modul-/Career↔HR-Wechsel lässt Checkbox angehakt, Dialog bleibt Pflicht (`MOCEF-W2-REVIEW-FIND-01`) |
| D — Referential Integrity | `PARTIAL` (OPTION_A) | Top-Level-Referenzen `VERIFIED`; bekannte `HR-REP.metrics[].sourceDatasetIds`-Erkennung/Warnung `VERIFIED_WITH_DISCLOSURE_GAP`; Kategorie/Referenzfeld fehlen in UI-Warnung (`MOCEF-W2-REVIEW-FIND-02`); alle Content-Referenzen `NOT_FULLY_VERIFIED`; `MOCEF-GAP-05` offen |
| E — Immutability & Stale State | `PASS` mit LOW-Finding | Keine Mutation von Read-Model/Selection/Metadata/Dokument; `MOCEF-W1-FIND-03` bleibt Residual; HR-Datenänderung aktualisiert Vorschau und setzt Opt-in zurück; Prune entfernt ungültige Auswahl und blockiert Download; Statusmeldung fehlt beim Read-Model-Prune (`MOCEF-W2-REVIEW-FIND-03`) |
| F — Browser Evidence | `PASS` | Harness: 12 Viewport-/Sprachzellen, 10 Interaktionschecks, 8 Downloads, 0 Overflow/Console-/Page-/API-/External-Requests; zusätzlicher regulärer HR-Shell-Smoke lokal PASS (Demo → Einstellungen → HR → Datenaustausch → Export → Privacy-Dialog → Download → Rückkehr zu HR-Modulen); keine Produktions-/Vercel-Prüfung; weitere LOW-Befunde siehe unten |
| G — Accessibility | `PARTIAL` | 9 PASS (`W2-A11Y-01/02/03/05/06/07/08/09/12`), 2 PARTIAL (`04`, `11`), 1 NOT_RUN (`10` manueller Screenreader); Tastatur-/Tab-Loop-/Escape-/Fokusrückgabe-/DE-EN-/Responsive-Prüfungen bestanden; keine simulierten Screenreader-Ergebnisse, keine WCAG-Behauptung |
| H — Test Reconciliation | `PASS` | W2-Targeted 11/11 PASS; fokussiert 69/69 PASS; HR-/MOCEF-Regression 510/510 PASS; tatsächliche Datei-/Validator-/Privacy-/Fokus-/Responsive-Proben zusätzlich im Review bestätigt |

### 2.1 Tatsächliche Download-Evidenz aus dem lokalen HR-Shell-Smoke

- **JSON:** 1.038 Byte, UTF-8, `.json`, `application/json;charset=utf-8`, MOCEF-v1-Validator PASS, `supportedCategories: ["HR-COM"]`, `fields: ["templates"]`, keine `placeholderValues` ohne Opt-in, keine optionalen Kontexte, Dateiname `hr-mocef-export-<UTC>.json`, Objekt-URL nach Freigabe widerrufen.
- **MOCEF-Markdown:** 1.477 Byte, UTF-8, `.md`, `text/markdown;charset=utf-8`, genau eine `## Maschinendaten`-Sektion, JSON-Block über `parseHrMocefMarkdown` geparst und validiert, keine `placeholderValues` ohne Opt-in.
- **Privacy-Flow:** Checkbox + Dialog; Escape/Abbruch erzeugen keinen Download; Bestätigung exportiert synthetische Platzhalterwerte; Auswahl- und HR-Datenänderung invalidieren den Opt-in; Modul-/Workspace-Wechsel nicht (`FIND-01`).
- **Sicherheitsgrenzen:** keine API-/External-Requests, keine Storage-Writes außer bestehender Sprachpräferenz, keine Console-/Page-Errors; 1-MiB-Probe: 22×50.000-Zeichen-Dokument führt bei JSON und Markdown zu `hr_mocef_too_large`; 501.438-Byte-Dokument bleibt unter Limit.

## 3. W2-AC-Reconciliation

| W2-AC | Bewertung | Nachweis / Einschränkung |
| --- | --- | --- |
| `W2-AC-01` Einzelkategorie-Export | `SUPPORTED` | Komponententest + Harness + tatsächlicher JSON-Download |
| `W2-AC-02` Mehrkategorie-Export | `SUPPORTED` | Komponententest kombinierte Auswahl; Relationship-Erhalt |
| `W2-AC-03` Alle neun Kategorien | `SUPPORTED` | Explizite All-9-Aktionen; 9 Datasets; Markdown-Download DE/EN |
| `W2-AC-04` Explizite Dataset-Auswahl | `SUPPORTED` | Keine Auto-Datasets; leere/unvollständige Auswahl blockiert |
| `W2-AC-05` Explizite Feldauswahl | `SUPPORTED` | Felder starten leer; leere Feldauswahl erklärt/blockiert |
| `W2-AC-06` JSON-Download | `SUPPORTED` | Tatsächliche Datei/UTF-8/MIME/Validator/Dateiname; 1-MiB-Grenze über Serializer, Oversize-Testlücke in FIND-05 |
| `W2-AC-07` Markdown-Download | `SUPPORTED` | Tatsächliche Datei; genau eine Maschinendaten-Sektion; Parse/Validator PASS |
| `W2-AC-08` Validator-Kompatibilität | `SUPPORTED` | W1-Validator-/Parser-Tests + Download-Validierung |
| `W2-AC-09` Privacy-Default | `SUPPORTED` | Default-Preview/-Download ohne `placeholderValues` |
| `W2-AC-10` Sensible Werte nur mit Opt-in | `SUPPORTED` | P1-Checkbox + Dialog, Escape/Abbruch ohne Download, Bestätigung enthält Werte; LOW-Restpunkt FIND-01 |
| `W2-AC-11` Fehlerbehandlung | `SUPPORTED` | Blockierende Feldauswahl und Downloadfehler sichtbar; keine sensiblen Fehlerdaten |
| `W2-AC-12` Stale Selection | `SUPPORTED` | Read-Model-Prune/Reset bereinigen Auswahl; Preview invalidiert; kein Stale-Download; Statusmeldungslücke FIND-03 |
| `W2-AC-13` Kein State-Mutation | `SUPPORTED` | W1-UT-10/W2-Deep-Equality + Quellprüfung; FIND-03-Alias bleibt dokumentiert |
| `W2-AC-14` Keine Persistenz | `SUPPORTED` | Keine HR-Storage-Keys/Writes; Reload-State bleibt In-Memory |
| `W2-AC-15` Keine Backend-Requests | `SUPPORTED` | 0 API-/External-Requests im Harness und HR-Shell-Smoke |
| `W2-AC-16` DE/EN | `SUPPORTED` | Alle neuen Keys in beiden Sprachen; Dialog-/Privacy-Texte exakt |
| `W2-AC-17` Responsive | `SUPPORTED` | Harness-Matrix + Reviewer-Probe aller neuen Zustände in 320/390/430/768/1024/1440 × DE/EN: 0 Overflow, Dialog passt |
| `W2-AC-18` Tastatur/Accessibility | **`PARTIAL`** | Tastatur/Fokus/Dialog/Responsive autom. PASS; manueller Screenreader `NOT_RUN`; keine WCAG-Behauptung |
| `W2-AC-19` Referenzintegrität/Teilpakete | **`PARTIAL`** | OPTION_A-Warnung sichtbar/Validator unverändert; Warnung nennt Kategorie und Referenzfeld nicht (`FIND-02`); `MOCEF-GAP-05` offen |
| `W2-AC-20` Bestehende HR-Module unverändert | `SUPPORTED` | Geschützte Dateien/HR-Module unverändert; 41 HR-/MOCEF-Testdateien (510 Tests) PASS |

**Summe:** `TOTAL: 20` · `SUPPORTED: 18` · `PARTIAL: 2` (`W2-AC-18`, `W2-AC-19`) · `UNSUPPORTED: 0`.
Die Implementierungsmeldung auf dem Feature-Branch meldete `19 PASS / 1 PARTIAL`; der Review stufte `W2-AC-19` wegen der fehlenden Kategorie-/Referenzfeld-Anzeige auf `PARTIAL` herab. Die historische Implementierungsmatrix bleibt auf dem Feature-Branch unverändert.

## 4. W2-Accessibility-Status

| ID | Status | Kurzgrund |
| --- | --- | --- |
| `W2-A11Y-01` | `PASS` | 9 Kategorien, `aria-pressed`, Gruppenlabel, Tastatur-Enter, DE/EN |
| `W2-A11Y-02` | `PASS` | Dataset-Checkboxen/Labels, keine Auto-Auswahl, Tastatur-Space |
| `W2-A11Y-03` | `PASS` | `fieldset`/`legend`, Feld-Checkboxen, leere Auswahl blockiert |
| `W2-A11Y-04` | `PARTIAL` | Initialfokus, Tab-Loop, Escape, Fokus-Rückgabe, DE/EN autom. PASS; manueller Screenreader-Kontext fehlt |
| `W2-A11Y-05` | `PASS` | Semantische Überschriften/Listen/DL/Status, kein Overflow |
| `W2-A11Y-06` | `PASS` | `role="alert"`/Status, keine sensiblen Werte, kein reines Farbsignal |
| `W2-A11Y-07` | `PASS` | Klare Download-Namen, deaktivierter Zustand erklärt, Tastatur-Enter |
| `W2-A11Y-08` | `PASS` | Kompletter Tastaturfluss inkl. Privacy-Opt-in und Dialogbestätigung |
| `W2-A11Y-09` | `PASS` | 320–1440 × DE/EN, alle Zustände ohne Overflow, Dialog sichtbar |
| `W2-A11Y-10` | **`NOT_RUN`** | Kein manueller Orca-/Screenreader-Smoke; keine simulierten Ergebnisse |
| `W2-A11Y-11` | `PARTIAL` | Fehler-/Fokusverhalten autom. PASS; vollständige Screenreader-Fokusansagen nicht geprüft |
| `W2-A11Y-12` | `PASS` | Alle neuen Labels/Fehler/Dialoge DE/EN konsistent |

**Summe:** `PASS: 9` · `PARTIAL: 2` (`04`, `11`) · `NOT_RUN: 1` (`10`) · `FAIL: 0`. Keine WCAG-Konformitätsbehauptung.

## 5. Findings

```yaml
- findingId: MOCEF-W2-REVIEW-FIND-01
  severity: LOW
  component: HrDataWorkspace / HrWorkspaceShell
  affectedAcceptanceCriterion: W2-AC-10 / Privacy-Policy Modul- und Workspace-Wechsel
  expectedBehavior: Opt-in-Checkbox wird bei HR-Modulwechsel und Career-/HR-Workspace-Wechsel auf false zurückgesetzt.
  actualBehavior: Checkbox bleibt nach HR-Modulwechsel und Career↔HR-Wechsel angehakt; jeder Download öffnet weiterhin den Bestätigungsdialog.
  evidence: Lokaler HR-Shell-Smoke: privacyOptInAfterModuleSwitch=true; optInStillChecked=true nach Career↔HR; dialogStillRequiredForDownload=true.
  impact: Privacy-State-Hygiene weicht von der Readiness-Policy ab; keine unbestätigte Exportfreigabe, da keine Bestätigung persistiert und jeder Download den Dialog erfordert.
  recommendedAction: Opt-in/Reset an Modul-/Workspace-Sichtbarkeit koppeln oder Shell-Remount erwägen; als Residual akzeptieren oder gezielt korrigieren.
  ownerDecisionRequired: true

- findingId: MOCEF-W2-REVIEW-FIND-02
  severity: LOW
  component: HrDataWorkspace / collectHrMocefReferenceWarnings
  affectedAcceptanceCriterion: W2-AC-19
  expectedBehavior: Warnung nennt betroffene Kategorie, Dataset und Referenzfeld (z. B. HR-REP, metrics[].sourceDatasetIds), ohne sensible Inhalte.
  actualBehavior: Warnung zeigt Dataset-ID und fehlende Dataset-IDs, aber weder Kategorie noch Referenzfeld.
  evidence: HrDataWorkspace.tsx nutzt warning.datasetId und missingDatasetIds, nicht warning.category/field; Helper-Test bestätigt Rückgabe von category/field.
  impact: Warnung ist sichtbar und transparent, aber weniger präzise als die genehmigte Policy; W2-AC-19 daher PARTIAL.
  recommendedAction: category- und field-Label in die Warnung aufnehmen.
  ownerDecisionRequired: true

- findingId: MOCEF-W2-REVIEW-FIND-03
  severity: LOW
  component: HrDataWorkspace Prune-Effekt
  affectedAcceptanceCriterion: W2-AC-12 / UX-/Error-Handling-Spezifikation
  expectedBehavior: Nach Read-Model-Prune wird „Auswahl aktualisiert“ als Status angekündigt.
  actualBehavior: Selektion wird bereinigt und Download deaktiviert, aber ohne Statusmeldung; Status erscheint nur bei selectionResetRequest.
  evidence: Reale Shell-Probe mit geleertem Job-Titel: previewRemoved=true, selectionEmpty=true, downloadDisabled=true, selectionNoticeVisible=false.
  impact: Stiller Verlust der Auswahl; kein Stale-Export, kein Datenleck.
  recommendedAction: Bei tatsächlichem Prune eine Statusmeldung setzen.
  ownerDecisionRequired: true

- findingId: MOCEF-W2-REVIEW-FIND-04
  severity: LOW
  component: HrDataWorkspace Exportvorschau
  affectedAcceptanceCriterion: W2-AC-06/07 / UX-Spezifikation
  expectedBehavior: Vorschau zeigt gewähltes Format und Dateiendung.
  actualBehavior: Vorschau zeigt „JSON“ bzw. „MOCEF-Markdown“, aber keine Endung .json/.md; tatsächliche Downloads haben korrekte Endung.
  evidence: HrDataWorkspace.tsx Format-Summary; Browser-DOM-/Screenshot-Prüfung; Download-Dateinamen verifiziert.
  impact: Geringe UX-Abweichung; Download selbst korrekt.
  recommendedAction: Endung in der Formatangabe ergänzen oder Spezifikation dokumentiert anpassen.
  ownerDecisionRequired: true

- findingId: MOCEF-W2-REVIEW-FIND-05
  severity: INFORMATIONAL
  component: Automatisierte Testsuite
  affectedAcceptanceCriterion: W2-AC-06/07/11/12/17 Testabdeckung
  expectedBehavior: Automatisierte Regressionstests für 1-MiB-Oversize/too_large, revokeObjectURL und alle neuen Zustände über alle Viewports.
  actualBehavior: Verhalten durch Reviewer-Proben bestätigt, aber nicht vollständig in vorhandenen Tests assertiert; W2-Unit-Test mockt revokeObjectURL ohne Assertion.
  evidence: W2-Test- und Harness-Code; Reviewer-Probes.
  impact: Erhöhtes künftiges Regressionsrisiko, kein aktueller Funktionsfehler.
  recommendedAction: Spätere Testhärtung mit separater Autorisierung.
  ownerDecisionRequired: false
```

**Findings-Summe:** `BLOCKING: 0` · `HIGH: 0` · `MEDIUM: 0` · `LOW: 4` · `INFORMATIONAL: 1`.

## 6. Technische Empfehlung und historische Erhaltung

- **Empfehlung:** `ACCEPT_W2_WITH_DOCUMENTED_RESIDUALS`; keine BLOCKING-/HIGH-/MEDIUM-Findings, Kernfunktion, Privacy-Gate, tatsächliche Downloads und reguläre HR-Shell funktionsfähig.
- **Keine automatische Abnahme:** Die formale Owner-Abnahme bleibt `PENDING_OWNER`; die separat erteilte Owner-Entscheidung ist in [`MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md`](MOCEF_W2_OWNER_ACCEPTANCE_RECONCILIATION.md) dokumentiert.
- **Historische Erhaltung:** Die W2-Implementierungsmatrix im Feature-Report `MOCEF_W2_IMPLEMENTATION_REPORT.md` (Feature-Commit `ad16e8c9…`) bleibt mit der historischen Meldung `19 PASS / 1 PARTIAL` unverändert; die W2-Readiness-/Acceptance-Proposal-Inhalte bleiben mit `PROPOSED_NOT_EXECUTED` als Historie erhalten. Die korrigierte Abnahmematrix `18 SUPPORTED / 2 PARTIAL` ist in der Acceptance-Reconciliation festgehalten.
- **Nächster Schritt nach Review:** `OWNER_DECISION_ON_W2_ACCEPTANCE`; danach separate Vorbereitung von `M-HR-MOCEF-W2-TARGETED-CORRECTION-01`.
