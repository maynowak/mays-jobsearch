# HR Wave B — F05 Fix Proposal

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-TARGETED-FIX-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `OWNER_REVIEW_AND_FIX_DECISION_PREPARATION` |
| Execution Mode | `DOCS_ONLY_DECISION_PREPARATION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `f76556ed71a9d351f3a5419dba0e4bc4e9693f01` · Tree `ba155464f55f9d32fc37da63a9dacf5b981a178f` |
| Expected Remote | `c7a44cdcd532e65c47dfade66eeb41479341244e` — unverändert, kein Push |
| Getestetes Produkt | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` · `a88c2f7` (erwartete SHA `a88c2f7a63873c2e50d2c400b1f60b4e90f5bcef`) |
| Produktziel | `A_LOCAL_HR_ASSISTANT` |
| Wave B | `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED` · `WAVE_B_FORMAL_ACCEPTANCE: NOT_GRANTED` |
| Grenzen | Nur Dokumentation/Entscheidungsvorbereitung. Keine Produkt-/UI-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine neuen Browser-/Produkt-/Screenreader-Tests; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Befund und Evidenz

- **Finding:** `F05` (`WAF-02`); bestehender Status **`LOW / OPEN`**; `WB-S01` / `WB-OD-03` bleibt unverändert; `OD-HR-06` bleibt `PENDING_OWNER`.
- **Reproduktion:** in 12/12 Viewport-/Sprachzellen (`320–1440 px × DE/EN`) aus `HR_WAVE_B_RESPONSIVE_RESULTS.md/.json`:
  - Toggle: „Schreibgeschützte Stellenbeschreibungs-Vorschau“ / „Read-only job description preview“.
  - Vorschau-`h3` und `aria-label`: „Bearbeitbare Vorschau“ / „Editable preview“.
  - Vorschau: 0 Eingabefelder (`previewControls=0`), `<section>`/`<dl>`; Quellfelder editierbar; Bestätigungsdialog öffnet/schließt per Escape; keine Netzwerk-/Storage-Änderung.
- **Screenshot:** Kein separater F05-Screenshot ausgewählt; die F05-Nachweise sind in [`../evidence-tests/HR_WAVE_B_RESPONSIVE_RESULTS.md`](../evidence-tests/HR_WAVE_B_RESPONSIVE_RESULTS.md) / `.json` dokumentiert. Der ausgewählte Screenshot `a11y-06-readonly-objective-focus.png` belegt stattdessen den Fokusbefund `WB-EV-FOCUS-01`.

## 2. Lesende Code-/Dokumentationsanalyse

| Bereich | Befund |
| --- | --- |
| i18n-Keys | `src/i18n.tsx`: `hrAlpha.job.preview` EN Zeile 1133 = „Editable preview“, DE Zeile 4676 = „Bearbeitbare Vorschau“; `hrUx.job.previewToggle` EN Zeile 1495 = „Read-only job description preview“, DE Zeile 5038 = „Schreibgeschützte Stellenbeschreibungs-Vorschau“; `hrAlpha.job.previewField` = „Preview: {field}“/„Vorschau: {field}“ (nicht Teil des Mangels). |
| Komponente | `src/components/HrJobDescriptionWorkspace.tsx`: `<details data-hr-job-preview>` mit `<summary>{t('hrUx.job.previewToggle')}</summary>`; Vorschau `<section aria-label={t('hrAlpha.job.preview')}>` mit `<h3>{t('hrAlpha.job.preview')}</h3>` und `<dl>` über sechs Felder; keine Eingabefelder in der Vorschau. Die editierbaren Quellfelder liegen in den drei `renderField`-Gruppen außerhalb der Vorschau. |
| Bearbeitungs-/Bestätigungslogik | Quellfelder (title, originalDescription, responsibilities, requiredQualifications, optionalQualifications, employmentConditions, benefits) sind separat bearbeitbar; Vorschlagsübernahme nutzt `pending`-Dialog mit `useAccessibleDialog`, Originaltext bleibt erhalten, `applyPendingReplacement` nur bei nichtleerem eigenen Text; keine automatische Übernahme. |
| Bestehende Tests | `src/components/HrJobDescriptionWorkspace.test.tsx`: prüft „Read-only job description preview“, Vorschau ohne `input/textarea`, Felderinhalt, drei Editorgruppen; zweiter Test prüft Originaltext, expliziten Dialog, Fokus/Escape-Rückgabe sowie kein `fetch`/Storage. Kein Test fixiert derzeit die problematische Überschrift „Editable preview“/„Bearbeitbare Vorschau“ (Suchprüfung in `src/`/`tests/`). |
| Auswirkung einer reinen Textanpassung | Zwei i18n-Werte ändern gleichzeitig sichtbare Überschrift und `aria-label` der Vorschau; keine Komponentenlogik-, Datenmodell-, Request-, Persistenz- oder Bestätigungsänderung nötig. Geringe Reichweite, aber weiterhin Produktcode (Text) und damit separat freigabepflichtig. |
| Abhängigkeit | `OD-HR-06` bleibt `PENDING_OWNER` (Originaldisposition); `WB-OD-03` / `OD-HR-WAVE-B-SCOPE-01` bleiben als Planungsbeschluss unverändert; keine neue Owner-Genehmigung in diesem Auftrag. |

## 3. Entscheidungsoptionen

| Option | Bedeutung | Empfehlung |
| --- | --- | --- |
| **A1** `APPROVE_MINIMAL_LABEL_FIX_FOR_LATER_IMPLEMENTATION` | Minimale spätere i18n-Textkorrektur der read-only Vorschau (DE/EN) zulassen; keine Editierfunktion/Datenmodell-/Bestätigungsänderung; separate Implementierungsfreigabe bleibt erforderlich. | **Empfohlen** |
| **A2** `REQUEST_ADDITIONAL_DESIGN_REVIEW` | Zusätzliche UX-/Lokalisierungs-/Designprüfung vor weiterer Planung. | Nachrangig; für zwei klare i18n-Werte nicht erforderlich. |
| **A3** `DEFER` | Keine weitere Planung; F05 bleibt offen. | Mögliche Alternative, beseitigt den reproduzierten Widerspruch nicht. |

**Empfohlene Textwerte für eine spätere Umsetzung (nicht geändert):** `hrAlpha.job.preview` DE „Schreibgeschützte Vorschau“, EN „Read-only preview“; alternativ exakte Angleichung an den Toggle „Schreibgeschützte Stellenbeschreibungs-Vorschau“ / „Read-only job description preview“. Die endgültige Wortwahl bleibt Owner-/Implementierungsentscheidung. Keine Änderung in diesem Auftrag.

## 4. Vorgeschlagene Akzeptanzkriterien F05

| ID | Kriterium | Status |
| --- | --- | --- |
| `F05-AC-01` | DE-Beschriftung beschreibt das tatsächliche Verhalten. | `PROPOSED_NOT_EXECUTED` |
| `F05-AC-02` | EN-Beschriftung beschreibt das tatsächliche Verhalten. | `PROPOSED_NOT_EXECUTED` |
| `F05-AC-03` | Quellfelder bleiben unverändert editierbar. | `PROPOSED_NOT_EXECUTED` |
| `F05-AC-04` | Vorschau bleibt schreibgeschützt. | `PROPOSED_NOT_EXECUTED` |
| `F05-AC-05` | Keine Änderung von Persistenz, Requests oder Bestätigungslogik. | `PROPOSED_NOT_EXECUTED` |
| `F05-AC-06` | Bestehende Tests und i18n-Prüfungen bleiben gültig. | `PROPOSED_NOT_EXECUTED` |

## 5. Entscheidungsvorlage / Empfehlung

```yaml
decisionId: OD-HR-WB-F05-01
relatedFinding: F05 / WAF-02 / B1 / WB-S01
currentStatus: PENDING_OWNER
decisionQuestion: Soll für F05 eine minimale spätere Textkorrektur der schreibgeschützten Vorschau (Label/Erklärung in DE/EN) als Planungs-/Implementierungsgegenstand
  zugelassen werden, ohne eine Editierfunktion, Datenmodell- oder Bestätigungsänderung?
options:
- optionId: A1
  label: APPROVE_MINIMAL_LABEL_FIX_FOR_LATER_IMPLEMENTATION
  description: Nur die minimale Textkorrektur der read-only Vorschau (i18n-Werte) für eine spätere, separat freizugebende Implementierung vorbereiten;
    keine Editierfunktion, kein Datenmodell, keine Persistenz, keine Änderung der Bestätigungslogik.
  consequences: Geringer, klar begrenzter Umfang; F05 bleibt bis Umsetzung offen; keine Implementierung durch diese Option.
- optionId: A2
  label: REQUEST_ADDITIONAL_DESIGN_REVIEW
  description: Vor weiterer Planung zusätzliche UX-/Lokalisierungs-/Accessibility-Designprüfung der Begriffe und Erklärung anfordern.
  consequences: Mehr Abstimmung; F05 bleibt unverändert LOW/OPEN; keine Änderung.
- optionId: A3
  label: DEFER
  description: Keine weitere F05-Planung in dieser Runde; Restpunkt bleibt dokumentiert.
  consequences: Kein Aufwand jetzt, aber F05 bleibt offen; später erneut vorzulegen.
recommendedOption: A1
rationale: Der Widerspruch ist in 12/12 Viewport-/Sprachzellen reproduziert und klar auf die zwei i18n-Werte von hrAlpha.job.preview begrenzt.
  Die Vorschau ist bereits read-only (0 Eingabefelder), Quellfelder und Bestätigungsdialog funktionieren unverändert. A1 ist die kleinste fachlich
  sinnvolle Korrektur; keine Editierfunktion und keine Daten-/Ablaufänderung. OD-HR-06 bleibt PENDING_OWNER und wird nicht ersetzt.
evidence:
- HR_WAVE_B_TEST_EXECUTION_REPORT.md (TA 16 PARTIAL, TB 12/12 PASS, TC 10/10 PASS)
- HR_WAVE_B_FINDINGS_REGISTER.md (F05 LOW/OPEN reproduziert)
- HR_WAVE_B_RESPONSIVE_RESULTS.md/.json (alle 12 Zellen)
- 'src/i18n.tsx: hrAlpha.job.preview EN „Editable preview“ / DE „Bearbeitbare Vorschau“; hrUx.job.previewToggle EN „Read-only job description
  preview“ / DE „Schreibgeschützte Stellenbeschreibungs-Vorschau“'
- 'src/components/HrJobDescriptionWorkspace.tsx: Vorschau <section>/<dl>, 0 Eingabefelder, Quellfelder separat bearbeitbar, Bestätigungsdialog
  vorhanden'
- 'src/components/HrJobDescriptionWorkspace.test.tsx: Read-only-Prüfung/Schreibschutz/Original/Explizite Bestätigung, kein fetch/Storage'
scopeBoundaries:
- Nur potenzielle Textwerte in hrAlpha.job.preview (DE/EN) und ggf. deren Tests; kein Produktcode jetzt.
- Keine Editierfunktion, kein neues UI-Verhalten, keine Änderung an Quellfeldern, Bestätigungsdialog, Datenmodell, API, Persistenz oder Storage.
- Keine Änderung an OD-HR-06, OD-HR-WAVE-B-SCOPE-01 oder anderen Owner-Entscheidungen; keine automatische Implementierung/Freigabe.
- Keine neue Test-/Browserausführung in diesem Auftrag.
affectedFiles:
- src/i18n.tsx (nur potenzielle spätere i18n-Werte; keine Änderung jetzt)
- src/components/HrJobDescriptionWorkspace.test.tsx (potenzielle spätere Testabdeckung; keine Änderung jetzt)
- src/components/HrJobDescriptionWorkspace.tsx (voraussichtlich keine Logikänderung erforderlich; nur lesend geprüft)
testRequirements:
- 'Später, nach separater Implementierungsfreigabe: DE/EN-Tests für hrAlpha.job.preview (sichtbare Überschrift und aria-label der Vorschau)'
- Vorschau bleibt ohne Eingabefelder und schreibgeschützt; Quellfelder bleiben editierbar; Bestätigungsdialog/Original-Erhalt bleibt unverändert
- Keine fetch-/Storage-Aufrufe durch die Textkorrektur; bestehende Komponenten-/i18n-Tests bleiben gültig; gezielte UI-Regression nur nach Freigabe
- Keine Tests in diesem Auftrag ausgeführt
dependencies:
- OD-HR-06 bleibt PENDING_OWNER (Originalentscheidung; nicht ersetzt)
- 'OD-HR-WAVE-B-SCOPE-01 APPROVED; WB-OD-03 Planung APPROVED (implementationAuthorized: false)'
- Mindestumfang/Textwerte bei späterer Umsetzung durch Owner bestätigen; keine neue UX-Funktion
risks:
- Restpunkt wird vorschnell als geschlossen betrachtet → F05 bleibt bis zur separaten Umsetzung/Prüfung offen
- Scope Creep zu einer echten Editierfunktion → ausdrücklich ausgeschlossen
- Unbeabsichtigte Änderung von aria-label/h3 oder anderen i18n-Konsumenten → nur gezielte Key-Werte ändern, Tests absichern
- OD-HR-06 könnte versehentlich als erledigt interpretiert werden → getrennte Entscheidung und PENDING_OWNER klar ausweisen
implementationAuthorized: false
ownerApprovalRequired: true
```

**Implementierung in diesem Auftrag:** nicht autorisiert (`implementationAuthorized: false`); keine Datei in `src/` geändert; keine Tests ausgeführt.
