# HR Wave B — Targeted Fix Decision Matrix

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

## 1. Übersicht aller Kandidaten

| Kandidat | Finding/Bezug | Evidenz | Priorität | Empfohlene Aktion | Formale Owner-Entscheidung? | implementationAuthorized |
| --- | --- | --- | --- | --- | --- | --- |
| F05 Label/Read-only | `F05`, `WAF-02`, `B1`, `WB-S01` | in 12/12 TB-Zellen reproduziert; Quellprüfung i18n/Komponente; Test-/Bestätigungslogik unverändert | P2 | **A1** — minimale Label-Korrektur nur für spätere Implementierung planen; keine Editierfunktion | **Ja** — `OD-HR-WB-F05-01` (PENDING_OWNER) | `false` |
| Fokus bei Lesetreffern | `WB-EV-FOCUS-01`, `B2`, `WB-S03` | reproduziert (`interview:objective`), Frage-Summary/editierbares Ziel funktionieren; Auswirkung ohne manuelle SR-Prüfung offen | P2 (Verifikation P1-nah) | **B1** — zuerst manuelle Screenreader-/Tastaturprüfung; B2 danach bedingt | **Ja** — `OD-HR-WB-FOCUS-01` (PENDING_OWNER) | `false` |
| Manuelle Screenreader-Matrix | TA 16 PARTIAL; `ORCA_46_1_FIREFOX_155` Smoke | 16/16 TA PARTIAL; Orca-Smoke mit echten Ansagen; vollständige Matrix fehlt | P1 | **C1** — separate manuelle Testphase autorisieren; keine Ausführung jetzt | **Ja** — `OD-HR-WB-SCREENREADER-01` (PENDING_OWNER) | `false` |
| Back-to-Top/Demo-Reset | `WAF-03`, `WB-02` | `OBSERVED_NOT_REPRODUCED`; 12/12 Zellen + Extra 500 px/Reflow; keine Blockade/Overlap reproduziert | P3 | **NO_FIX_WITHOUT_REPRODUCED_DEFECT** | Nein (keine neue Entscheidung; OD-HR-07 unverändert) | `false` |
| Browser-Konsole | `WB-EV-CONSOLE-01`, `B4` | in sauberem Chromium/Firefox `NOT_REPRODUCED`; Original `UNATTRIBUTED` | P3 | **NO_APPLICATION_FIX_WITHOUT_ATTRIBUTION** | Nein (keine neue Entscheidung) | `false` |
| Technische Isolation | TC 10/10 PASS; `WB-AC-11` | 0 neue HR-Requests, 0 Foreign in Chromium, keine HR-Persistenz, WS-Isolation, Offline-Suche | P3 | Baseline erhalten; keine Backend-/Persistenzarbeit | Nein | `false` |

## 2. Bestehende Entscheidungen — unverändert

| Entscheidung | Status | Bezug / Abgrenzung |
| --- | --- | --- |
| `OD-HR-06` | `PENDING_OWNER` | F05-Originaldisposition bleibt offen; `OD-HR-WB-F05-01` ersetzt sie nicht |
| `OD-HR-07` | `PENDING_OWNER` | Back-to-Top/Demo-Reset-Originalentscheidung bleibt unverändert |
| `OD-HR-WAVE-B-SCOPE-01` | `APPROVED` | 4 Planungsaktionen; `implementationAuthorizations: 0` |
| `WB-OD-03` / `WB-S01` | `APPROVED / APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | F05-Planung; `implementationAuthorized: false` |
| `WB-OD-04` / `WB-S02` | `APPROVED / REQUEST_MORE_EVIDENCE` | Back-to-Top/Demo-Reset; unverändert |
| `WB-OD-05` / `WB-S03` | `APPROVED / APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | Accessibility-Planung; unverändert |
| `WB-OD-07` / `WB-S05` | `APPROVED / REQUEST_MORE_EVIDENCE` | Erklärbarkeit; unverändert |
| 12 Produktentscheidungen | 3 `APPROVED` / 9 `PENDING_OWNER` | unverändert; neue Vorlagen sind keine ursprünglichen Produktentscheidungen |

## 3. Formale Entscheidungsvorlagen (alle `PENDING_OWNER`, keine Genehmigung)

### OD-HR-WB-F05-01 — F05 / WAF-02 / B1 / WB-S01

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

### OD-HR-WB-FOCUS-01 — WB-EV-FOCUS-01 / B2 / WB-S03 / WB-AC-04 (kontextuell WB-AC-07)

```yaml
decisionId: OD-HR-WB-FOCUS-01
relatedFinding: WB-EV-FOCUS-01 / B2 / WB-S03 / WB-AC-04 (kontextuell WB-AC-07)
currentStatus: PENDING_OWNER
decisionQuestion: Soll das reproduzierte Fokusverhalten bei schreibgeschützten Interviewzielen zuerst durch eine vollständige manuelle Screenreader-/Tastaturprüfung
  geklärt werden (B1), oder soll bereits eine fokussierte UX-Fix-Planung (B2) bzw. eine Akzeptanz/Defer-Entscheidung erfolgen?
options:
- optionId: B1
  label: REQUEST_FULL_MANUAL_SCREENREADER_VERIFICATION_FIRST
  description: Zuerst eine separate manuelle Screenreader-/Tastaturprüfung (Orca/Firefox, Perspektive Orca/NVDA) des Interviewziels, der Fragen-Summaries,
    editierbarer Ziele, Dialoge und DE/EN anfordern; danach B2/B3 erneut bewerten.
  consequences: Keine Produktänderung jetzt; klärt tatsächliche Screenreader-/Orientierungswirkung und ob/welche Lösung nötig ist; verhindert
    voreilige Fokusänderung.
- optionId: B2
  label: APPROVE_FOCUSED_UX_FIX_PLANNING
  description: Eine eng begrenzte spätere Planung für Fokus-/Orientierungsverbesserung bei schreibgeschützten Lesetreffern zulassen (z. B. fokussierbares
    Ziel oder alternative zugängliche Ankündigung), weiterhin ohne Implementierung und mit manueller Verifikation.
  consequences: Planung kann beginnen; Fokusverschiebung wäre nicht automatisch einzige Lösung; keine Implementierung ohne separate Freigabe und
    Screenreader-Evidenz.
- optionId: B3
  label: ACCEPT_CURRENT_BEHAVIOR_WITH_EVIDENCE
  description: Aktuelles Verhalten (Ziel sichtbar/geöffnet und markiert, Fokus bleibt am Suchtreffer) auf Basis der vorhandenen Evidenz akzeptieren
    und als dokumentiertes Verhalten führen.
  consequences: Keine Änderung; setzt voraus, dass manuelle Orientierung/Screenreader-Wirkung ausreichend bewertet sind; Kandidat bleibt bis Begründung
    offen.
- optionId: B4
  label: DEFER
  description: Entscheidung ohne weitere Prüfung/Planung vertagen; WB-EV-FOCUS-01 bleibt als Kandidat dokumentiert.
  consequences: Kein Aufwand jetzt; unsicherer Accessibility-Kandidat bleibt offen.
recommendedOption: B1
rationale: Der beobachtete Fokuspfad ist im Code nachvollziehbar (interview:objective hat keinen focusId; Fallback wählt das nicht fokussierbare
  h3; focus() bleibt wirkungslos), aber die tatsächliche Auswirkung für Tastatur-/Screenreader-Nutzende ist ohne vollständige manuelle Prüfung
  nicht abschließend bewertet. Eine Fokusverschiebung ist nicht automatisch die einzige richtige Lösung (auch zugängliche Ankündigung/Statusmeldung
  oder bewusstes Belassen des Fokus sind zu prüfen). Daher zuerst B1; B2 kann danach gezielt beantragt werden. Keine WCAG-Behauptung.
evidence:
- HR_WAVE_B_FINDINGS_REGISTER.md (WB-EV-FOCUS-01 reproduziert, PROPOSED_PENDING_REVIEW)
- 'HR_WAVE_B_ACCESSIBILITY_RESULTS.md/.json (WB-A11Y-06: interview:objective Ziel sichtbar/markiert, Fokus bleibt Suchtreffer; Frage-Summary fokussiert;
  editierbares Ziel fokussiert)'
- HR_WAVE_B_ACCESSIBILITY_RESULTS.json -> screenreaderEnvironment (Orca 46.1/Firefox 155 Smoke; echte Speech-Outputs; vollständige 16-Fall-Matrix
  offen)
- evidence-tests/screenshots/a11y-06-readonly-objective-focus.png
- 'src/lib/hrSearchIndex.ts: interview:objective ohne focusId; interview:question mit focusId hr-search-interview-summary-…'
- 'src/components/HrWorkspaceShell.tsx: Fokus-Fallback explicitFocus ?? anchorFocusable ?? innerFocusable ?? anchor; innerFocusable umfasst h3,
  das ohne tabindex nicht fokussierbar ist'
- 'src/components/HrInterviewWorkspace.tsx: Interviewziel-Section/h3 ohne tabIndex; Frage-Summary ist natives summary; Sicherheitswarnung/Interviewtitel
  nutzen bereits tabIndex={-1}'
- 'src/components/HrWorkspaceSearchNavigation.test.tsx: Tests für editierbares Feld, Interviewfragen-Summary, Sicherheitswarnung; kein Test für
  interview:objective'
scopeBoundaries:
- Keine Produkt-/UI-/ARIA-Änderung in diesem Auftrag; kein neuer Testlauf.
- Mögliche spätere Fixplanung darf nur Fokus-/Orientierungsmechanismen für schreibgeschützte Ziele betreffen; keine neuen Features/Backend/Persistenz.
- Keine automatische Annahme, dass Fokusverschiebung die einzige Lösung ist; Alternativen (z. B. zugängliche Ankündigung) sind zu prüfen.
- Keine WCAG-Konformitäts-/Verletzungsbehauptung; WB-OD-05 bleibt unverändert.
affectedFiles:
- src/lib/hrSearchIndex.ts (potenzielle spätere Zieldefinition/focusId)
- src/components/HrInterviewWorkspace.tsx (potenzieller Fokus-/Semantikpunkt Interviewziel)
- src/components/HrWorkspaceShell.tsx (potenzielle Fokus-Fallback-/Zielbehandlung)
- src/components/HrWorkspaceSearchNavigation.test.tsx (potenzielle spätere Tests; keine Änderung jetzt)
testRequirements:
- 'Zuerst separat zu autorisierende manuelle Screenreader-/Tastaturprüfung (B1/C1): interview:objective, interview:question, editierbares Zielfeld,
  Dialog/Escape, DE/EN; echte Ansagen/Beobachtungen, keine Simulation'
- 'Falls später B2 freigegeben: Unit-/Komponententests für Zielfokus oder Ankündigung (je nach gewählter Lösung), Regression für editierbare Suchziele
  und Interviewfragen-Summary, Dialogfokus/Escape, keine Requests/Storage'
- Keine Tests in diesem Auftrag ausgeführt
dependencies:
- OD-HR-WB-SCREENREADER-01 (Vorschlag C1) für vollständige manuelle Prüfung
- WB-EV-FOCUS-01 bleibt PROPOSED_PENDING_REVIEW; keine automatische Schließung
- 'WB-OD-05 Planung APPROVED (implementationAuthorized: false); OD-HR-12 unverändert; keine neue AI/Backend-Funktion'
risks:
- Voreilige Fokusänderung könnte bestehende Tastatur-/Screenreaderflüsse oder Erwartungen verschlechtern
- Alternative zugängliche Mechanismen (Ankündigung/Status) werden übersehen
- Unbelegte WCAG-/Defektbehauptung; fehlende manuelle Evidenz
- Regression für editierbare Ziele/Interviewfragen/Dialoge bei späterer Änderung
implementationAuthorized: false
ownerApprovalRequired: true
```

### OD-HR-WB-SCREENREADER-01 — TA Accessibility 16 Fälle / SCREENREADER SMOKE_PARTIAL / WB-EV-FOCUS-01 / WB-AC-05

```yaml
decisionId: OD-HR-WB-SCREENREADER-01
relatedFinding: TA Accessibility 16 Fälle / SCREENREADER SMOKE_PARTIAL / WB-EV-FOCUS-01 / WB-AC-05
currentStatus: PENDING_OWNER
decisionQuestion: Soll eine separate, später freizugebende vollständige manuelle Screenreader-Prüfung (C1) autorisiert, eine externe Accessibility-Prüfung
  (C2) erwogen oder die Restlücke dokumentiert vertagt werden (C3)?
options:
- optionId: C1
  label: AUTHORIZE_SEPARATE_MANUAL_SCREENREADER_TEST
  description: Eine separate spätere manuelle Screenreader-Testphase autorisieren (Orca 46.1 + Firefox 155 als verfügbare Umgebung; NVDA/Firefox
    optional, falls verfügbar), mit menschlicher Audio-Verifikation und strukturiertem Nachweisprotokoll; Ausführung nicht in diesem Auftrag.
  consequences: Ermöglicht belastbare Accessibility-Evidenz und Vorbereitung für B1/Fokus; erfordert menschliche Sitzung/Umgebung und separate
    Freigabe; keine Produktänderung.
- optionId: C2
  label: REQUEST_EXTERNAL_ACCESSIBILITY_REVIEW
  description: Eine externe unabhängige Accessibility-Fachprüfung anfragen, falls interne menschliche Verifikation/Kapazität nicht ausreicht.
  consequences: Höhere Unabhängigkeit, aber externer Aufwand/Abhängigkeit; keine automatische Beauftragung/Kosten in diesem Auftrag.
- optionId: C3
  label: DEFER_WITH_DOCUMENTED_RISK
  description: Vollständige manuelle Screenreader-Prüfung aufschieben und die Restlücke/Risiken dokumentieren.
  consequences: Kein Aufwand jetzt; Accessibility-Evidenz bleibt unvollständig; keine WCAG-/formale Abnahme möglich.
recommendedOption: C1
rationale: Orca 46.1 + Firefox 155 sind in der Umgebung tatsächlich vorhanden und haben im Smoke echte Speech-Outputs geliefert; die vollständige
  16-Fall-Matrix und menschliche Audio-Rückhörung fehlen jedoch. C1 schließt diese Evidenzlücke mit der vorhandenen Infrastruktur und klärt zugleich
  die Grundlage für B1/Fokus, ohne Produktänderung oder automatische Abnahme.
evidence:
- 'HR_WAVE_B_TEST_EXECUTION_REPORT.md: TA 16 PARTIAL; SCREENREADER SMOKE/PARTIAL; vollständige manuelle Matrix nicht abgeschlossen'
- 'HR_WAVE_B_ACCESSIBILITY_RESULTS.md/.json: Orca 46.1 + Firefox 155.0 Smoke, AT-SPI2 2.52.0, speech-dispatcher; tatsächliche Speech-Outputs beobachtet;
  keine menschliche Audio-Rückhörung; keine WCAG-Behauptung'
- 'HR_WAVE_B_FINDINGS_REGISTER.md: WB-EV-FOCUS-01 reproduziert; F05 LOW/OPEN; TA-Fälle 16 PARTIAL'
- TA_ACCESSIBILITY total 16, pass 0, fail 0, partial 16, notRun 0; keyboard/focus/visual 14 PASS, 2 PARTIAL, 0 FAIL
scopeBoundaries:
- Keine Testausführung, keine Browser-/Screenreader-Sitzung in diesem Auftrag; nur Entscheidungsvorbereitung.
- Keine Simulation von Ansagen, keine WCAG-Konformitätsbehauptung, keine automatische formale Abnahme.
- C1 würde nur eine spätere, separat freizugebende manuelle Prüfung vorbereiten; keine Implementierung/Produktänderung.
- Keine Änderung bestehender Owner-Entscheidungen; keine neuen Kosten/Subagenten; keine externe AI.
affectedFiles:
- Keine Produktdateien; spätere Evidenz nur unter docs/hr/product-roadmap/wave-b/ (Evidence-Tests/Protokoll); Testskripte/Protokolle nur nach
  separater Freigabe; keine Datei in diesem Auftrag geändert
testRequirements:
- Spätere manuelle Session mit Orca 46.1 + Firefox 155 (und optional NVDA/Firefox, falls verfügbar); menschliche Audio-Rückhörung und dokumentierte
  tatsächliche Ansagen
- Alle 16 TA-Fälle gemäß vorbereitetem Plan, insbesondere Fokus interview:objective/Fragen-Summary/editierbare Ziele, Dialoge/Escape, Suche/Nulltreffer,
  Safety/BLOCK, Formlabels/Fehler/Stale, DE/EN, Kontrast/Zoom soweit im Plan
- 'Protokoll je Fall: Umgebung/Version/OS, synthetische Daten, Schritte, erwartete/beobachtete Ansage, Ergebnis PASS/FAIL/PARTIAL/NOT_RUN/BLOCKED,
  Einschränkungen; keine PII/Secrets; keine WCAG-Behauptung'
- Keine Tests in diesem Auftrag ausgeführt
dependencies:
- OD-HR-WB-FOCUS-01 (B1) für Fokusklärungsbedarf; C1 kann B1-evidenz liefern
- 'WB-EV-FOCUS-01 bleibt PROPOSED_PENDING_REVIEW; F05 bleibt LOW/OPEN; WB-OD-05 Planung APPROVED (implementationAuthorized: false)'
- NVDA/Firefox nicht in lokaler Linux-Umgebung verfügbar; Orca/Firefox verfügbar; externe Umgebung nur nach separater Freigabe
risks:
- Personelle/zeitliche Abhängigkeit für manuelle Sitzung; keine automatische Ausführung
- Ansagen ohne menschliche Rückhörung nur begrenzt belastbar (Orca-Debug-Log ist erste Evidenz, keine vollständige Audio-Verifikation)
- Vermischung von technischer Testevidenz und formaler Owner-Abnahme
- Unvollständige Prüfung könnte fälschlich als WCAG-konform interpretiert werden
implementationAuthorized: false
ownerApprovalRequired: true
```

## 4. Entscheidungsregel

- Keine der drei Vorlagen ist erteilt; `ownerApprovalRequired: true`, `implementationAuthorized: false`.
- Die bestehenden Register (`HR_OWNER_DECISIONS.json`, `HR_OWNER_DECISION_MATRIX.md`) werden in diesem Auftrag nicht verändert; die Vorlagen sind separate Vorbereitungen, keine automatischen Entscheidungen.
- Jede spätere Implementierung – auch eine reine Textkorrektur – benötigt eine separate ausdrückliche Owner-Freigabe und die dann geltenden Tests/Validierungen.
