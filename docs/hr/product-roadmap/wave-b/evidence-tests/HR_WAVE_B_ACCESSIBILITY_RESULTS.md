# HR Wave B — Accessibility & Focus Results

| Feld | Wert |
| --- | --- |
| Task ID | `OD-HR-WAVE-B-EVIDENCE-TEST-01` |
| Parent Task | `M-HR-PRODUCT-ROADMAP-01` |
| Phase | `WAVE_B_CONTROLLED_EVIDENCE_TESTING` |
| Execution Mode | `CONTROLLED_TEST_EXECUTION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Dokumentations-Baseline | `11530cc598317e9626db0b0c0e2b130df44101fb` |
| Getestete Preview | `Mays Jobsearch` · `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7` · `2.18.0` · `https://mays-jobsearch-imxq558ti-maymilly.vercel.app/` |
| Produktziel | `A_LOCAL_HR_ASSISTANT` |
| Quellenbaseline | `Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31.pdf` · 10 S. · SHA-256 `5e8fba34730964a998876cde9eeed51aad98dac956bd04c0261b59496c745dd2` |
| Offizielle WB-AC | `12` / `0 PASS` / `0 FAIL` / `12 NOT_STARTED` — unverändert |
| Grenzen | DOCS_ONLY Evidence; keine Produkt-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Status

| Kennzahl | Wert |
| --- | ---: |
| `TA_TOTAL_EXPECTED` | 16 |
| `TA_PASS` | 0 |
| `TA_FAIL` | 0 |
| `TA_PARTIAL` | 16 |
| `TA_NOT_RUN` | 0 |
| `TA_BLOCKED` | 0 |
| Tastatur/Visuell PASS/PARTIAL/FAIL | 14 / 2 / 0 |

> **Keine Simulation:** Tastatur-/Fokus-/Dialog-/Such-/DOM-Prüfungen wurden tatsächlich ausgeführt. Screenreader-Schritte wurden nur im Orca-/Firefox-Smoke tatsächlich beobachtet; die vollständige 16-Fall-Screenreader-Matrix wurde nicht abgeschlossen. Daher sind alle 16 Fälle `PARTIAL`; keine WCAG-Behauptung.

## 2. Screenreader-Umgebung und Smoke-Ergebnis

| Feld | Wert |
| --- | --- |
| Screenreader | Orca 46.1 |
| Browser | Firefox 155.0 (Playwright headed; `GNOME_ACCESSIBILITY=1`) |
| AT-SPI / Speech | AT-SPI2 2.52.0 / speech-dispatcher |
| Erfassung | Orca-Debuglog `SPEECH OUTPUT` / `SPEECH DISPATCHER`; keine menschliche Audio-Rückhörung |
| Status | **Orca-Smoke tatsächlich beobachtet; vollständige manuelle 16-Fall-Matrix nicht abgeschlossen** |

**Tatsächlich beobachtete Ansagen (Auszug aus Orca-Debuglog):**

- `Seite hat 21 Orientierungspunkte, 15 Überschriften, 22 nicht besuchte Verweise.`
- `Lokale HR-Inhalte durchsuchen entry HR durchsuchen …`
- `1 Treffer · 1 Bereich`
- `Onboarding neuer Mitarbeitender 3 Beispielschritte Ausstehend push button.`
- `HR-Bereichsfilter ein- oder ausblenden eingeklappt push button.`
- `ausgeklappt`
- `BLOCK toggle button nicht gedrückt.`
- `gedrückt`
- `Keine Treffer im lokalen HR-Workspace.`

**Zuordnung:** Diese Ansagen belegen u. a. Seitenorientierung (21 Orientierungspunkte/15 Überschriften), Suchfeld-Label, dynamische Trefferzahl, Suchergebnis-Ansage, Filter-Toggle-Zustand, BLOCK-Toggle-Zustand und Nulltreffer-Ansage. Sie ersetzen keinen vollständigen manuellen 16-Fall-Durchlauf.

## 3. Alle 16 Testfälle

| Test | Status | Tastatur/Visuell | Screenreader | Beobachtung / Evidenz | Einschränkung |
| --- | --- | --- | --- | --- | --- |
| `WB-A11Y-01` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | footer=Version 2.18.0 · preview · feature/jm-hr-ux-search-navigation-01 · a88c2f7; 7 module activated via Enter | Screenreader-Schritt nicht durchgeführt (manueller Orca-/NVDA-Lauf nicht verfügbar/ausgeführt). |
| `WB-A11Y-02` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | uniqueFocus=8; indicator=12/12 | Screenreader-Schritt nicht durchgeführt. |
| `WB-A11Y-03` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | filterToggleEnter=true; blockSpacePressed=true; navEnter=true | Screenreader-Schritt nicht durchgeführt. |
| `WB-A11Y-04` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | {"activeInDialog":true,"trap":true,"returnedToTrigger":true} | Screenreader-Schritt nicht durchgeführt. |
| `WB-A11Y-05` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | target=hr-search-job-field-requiredQualifications; active=hr-search-job-field-requiredQualifications; moduleVisible=true; selection=0-10 | Screenreader-Schritt nicht durchgeführt. |
| `WB-A11Y-06` | `PARTIAL` | `PARTIAL` | `BLOCKED_ENVIRONMENT` | objective targetVisible=true; activeIsResult=true; activeId=; question={"resultId":"interview:question:interview-question-technical-requiredQualifications-1","activeTag":"SUMMARY","activeId":"hr-search-interview-summary-interview-question-technical-requiredQualifications-1","activeIsSummary":true,"activeIsResult":false,"activeInsideInterviewQuestion":true}; screenshot=/tmp/opencode/waveb-tests/screenshots/a11y-06-readonly-objective-focus.png \| {"findingId": "WB-EV-FOCUS-01", "objective": {"targetExists": true, "targetVisible": true, "targetHit": "true", "moduleVisible": true, "activeTag": "BUTTON", "activeId": "", "activeIsResult": true, "activeSearchResult": "interview:objective", "activeInsideTarget": false, "targetRectTop": 684.890625}, "question": {"resultId": "interview:question:interview-question-technical-requiredQualifications-1", "activeTag": "SUMMARY", "activeId": "hr-search-interview-summary-interview-question-technical-requiredQualifications-1", "activeIsSummary": true, "activeIsResult": false, "activeInsideInterviewQuestion": true}, "observedClassification": "USABILITY_IMPROVEMENT_CANDIDATE / OBSERVED_BEHAVIOR_WITHOUT_CONFIRMED_FAILURE", "implementationAuthorized": false} | Screenreader-Schritt nicht durchgeführt; daher keine abschließende Screenreader-/WCAG-Bewertung.; Der Fokus bleibt beim Lesetreffer interview:objective auf dem Suchtreffer; als Kandidat WB-EV-FOCUS-01 dokumentiert, kein automatischer Defektabschluss. |
| `WB-A11Y-07` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | summary="2 Treffer · 2 Bereiche" groups=2 results=2; noResult="0 Treffer · 0 Bereiche" | Screenreader-Schritt nicht durchgeführt; DOM-Live-Attribute nur dokumentiert, keine Ansage behauptet. |
| `WB-A11Y-08` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | before=3 Treffer · 2 Bereiche; filtered=2 Treffer · 1 Bereich; blockPressed=true | Screenreader-Schritt nicht durchgeführt; Statusansagen nicht verifiziert. |
| `WB-A11Y-09` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | h1=2; h2=12; main=3; nav=9; searchLabel="Lokale HR-Inhalte durchsuchen" | Screenreader-Schritt nicht durchgeführt; tatsächliche Lesereihenfolge nicht per Screenreader verifiziert. |
| `WB-A11Y-10` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | visibleControls=7; unlabeled=0; fieldsets=14 | Screenreader-Schritt nicht durchgeführt. |
| `WB-A11Y-11` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | freshness=stale; communicationReady=false; copyDisabled=true; errorRole=alert | Screenreader-Schritt nicht durchgeführt; Live-Ansagen nicht verifiziert. |
| `WB-A11Y-12` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | heading="Personalwesen (HR)"; placeholder="HR durchsuchen …"; wrongLang=false; clippedLabels=0 | Screenreader-Schritt nicht durchgeführt. |
| `WB-A11Y-13` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | heading="Human Resources (HR)"; placeholder="Search HR …"; wrongLang=false; clippedLabels=0 | Screenreader-Schritt nicht durchgeführt. |
| `WB-A11Y-14` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | checks=8; failed=0 | Screenreader-Schritt nicht durchgeführt; mobile Sichtprüfung über Playwright-Viewport, kein physisches Gerät. |
| `WB-A11Y-15` | `PARTIAL` | `PARTIAL` | `BLOCKED_ENVIRONMENT` | [{"width":720,"overflow":false,"heading":true,"search":true},{"width":360,"overflow":false,"heading":true,"search":true}] | Kein echter Browser-Chrome-Zoom (Ctrl+plus) in headless Playwright; effektive CSS-Viewport-Reduktion als Reflow-Proxy dokumentiert.; Screenreader-Schritt nicht durchgeführt. |
| `WB-A11Y-16` | `PARTIAL` | `PASS` | `BLOCKED_ENVIRONMENT` | pairs=HR heading:15.73; search input text:15.49; search label:15.73; active nav button:7.56; safety filter button:15.73; focus={"outlineWidth":"3px","outlineStyle":"solid","outlineColor":"rgb(15, 118, 110)","boxShadow":"none"} | Keine vollständige WCAG-Konformitätsprüfung; Werte nur Stichprobe der gemessenen Elemente.; Screenreader-Schritt nicht durchgeführt. |

## 4. Fokusbefund `WB-EV-FOCUS-01` (reproduziert)

- **Test:** `WB-A11Y-06`, `WB-EV-FOCUS-01`, `B2`; Quellenbasis Browserbericht S. 4/6.
- **Beobachtung:** `interview:objective` wurde geöffnet, sichtbar und temporär markiert; der aktive Fokus blieb auf dem Suchtreffer-Button (`data-hr-search-result="interview:objective"`). Beim Interviewfragen-Treffer wechselte der Fokus dagegen auf `hr-search-interview-summary-...` (SUMMARY); editierbarer Stellentitel-/Qualifikationstreffer setzte Fokus ins Eingabefeld und selektierte den Suchbegriff.
- **Klassifikation:** `USABILITY_IMPROVEMENT_CANDIDATE / OBSERVED_BEHAVIOR_WITHOUT_CONFIRMED_FAILURE`; `severity.status: PROPOSED_PENDING_REVIEW`; `accessibilityConformance.verified: false`; kein bestätigter WCAG-Verstoß ohne vollständige manuelle Prüfung; `implementationAuthorized: false`.
- **Screenshot:** [`screenshots/a11y-06-readonly-objective-focus.png`](screenshots/a11y-06-readonly-objective-focus.png).

## 5. Weitere Accessibility-Beobachtungen

- **F05:** `summary` = „Schreibgeschützte Stellenbeschreibungs-Vorschau“ / „Read-only job description preview“; `h3` = „Bearbeitbare Vorschau“ / „Editable preview“; Vorschau hat 0 Eingabefelder; Quellfelder editierbar; Bestätigungsdialog öffnet/schließt per Escape. F05 bleibt `LOW/OPEN`.
- **Fokus/Dialoge:** Kommunikations-Reset-Dialog: Initialfokus im Dialog, Tab bleibt im Dialog, Escape schließt, Fokus kehrt zum Auslöser zurück (`WB-A11Y-04`).
- **Kontrastprobe:** HR-Überschrift 15.73, Suchfeldtext 15.49, Suchlabel 15.73, aktiver Navigationsbutton 7.56, Safety-Filter 15.73 (gemessen aus computed styles; keine vollständige WCAG-Prüfung); Fokusindikator 3 px solid `rgb(15, 118, 110)`.
- **Reflow-Proxy:** effektive 720/360 px bei 900/500 px Höhe ohne horizontalen Overflow; 400%-Proxy 360 px zeigte am absoluten Seitenende Back-to-Top oberhalb des Viewports (siehe Back-to-Top; kein Overlap/keine Blockade).

## 6. Details & Grenzen

- Vollständige strukturierte Fälle: [`HR_WAVE_B_ACCESSIBILITY_RESULTS.json`](HR_WAVE_B_ACCESSIBILITY_RESULTS.json).
- Screenreader-Umgebung tatsächlich verfügbar (Orca 46.1/Firefox 155.0); nur Smoke, keine vollständige manuelle 16-Fall-Matrix, keine menschliche Audio-Rückhörung.
- Keine WCAG-Konformitätsbehauptung; F05 nicht geschlossen; WB-EV-FOCUS-01 nicht automatisch als Defekt abgeschlossen.
