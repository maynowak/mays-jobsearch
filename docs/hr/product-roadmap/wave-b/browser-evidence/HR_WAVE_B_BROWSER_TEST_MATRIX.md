# HR Wave B — Browser Test Matrix

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-PRODUCT-ROADMAP-01` / `WAVE-B-BROWSER-EVIDENCE-RECONCILIATION-01` |
| Ausführungsmodus | `DOCS_ONLY_EVIDENCE_RECONCILIATION` |
| Datum | 2026-12-31 |
| Branch | `docs/m-hr-product-roadmap-01` |
| Baseline lokal | `b6b37aaffcb8e2264644de08c31f996bfab1cddd` |
| Primärquelle | `Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31.pdf` · 10 S. · SHA-256 `5e8fba34730964a998876cde9eeed51aad98dac956bd04c0261b59496c745dd2` · `VERIFIED_LOCAL_PDF` |
| Getesteter Produktstand | `Mays Jobsearch 2.18.0` · `feature/jm-hr-ux-search-navigation-01` @ `a88c2f7` |
| Wave B | `PLANNING_APPROVED_IMPLEMENTATION_NOT_AUTHORIZED`; `WAVE_B_IMPLEMENTATION: NOT_AUTHORIZED`; `WAVE_B_ACCEPTANCE: NOT_STARTED` |
| Offizielle WB-AC | `12` / `0 PASS` / `0 FAIL` / `12 NOT_STARTED` — unverändert |
| Owner-Beschluss | `OD-HR-WAVE-B-SCOPE-01` — `APPROVED` (unverändert; `implementationAuthorizations: 0`) |
| Grenzen | Keine Produkt-/Backend-/Persistenz-/RIS-/AWS-/Terraform-Änderung; keine Browser-/Produkt-/Screenreader-/Build-Ausführung; kein Push/PR/Merge/Release/Tag/Deployment; keine externe AI. |

## 1. Ergebnis der 12 Browser-Tests

| Kennzahl | Wert |
| --- | ---: |
| `BROWSER_TEST_CASES` | 12 |
| `PASS_STICHPROBE` | 5 (`WB-T01`, `WB-T04`, `WB-T09`, `WB-T10`, `WB-T11`) |
| `PARTIAL` | 5 (`WB-T02`, `WB-T03`, `WB-T05`, `WB-T07`, `WB-T12`) |
| `NOT_RUN` | 2 (`WB-T06`, `WB-T08`) |
| `FORMAL_WAVE_B_ACCEPTANCE` | **`NOT_STARTED`** (kein formaler PASS/FAIL) |

> **Statusregel:** „PASS · Stichprobe“ gilt ausschließlich für den konkret beschriebenen Ablauf und ist **kein** offizieller `WB-AC`-PASS. Die zwölf offiziellen Akzeptanzkriterien bleiben `12 / 0 PASS / 0 FAIL / 12 NOT_STARTED`.

## 2. Testfälle `WB-T01`–`WB-T12`

| Test | Thema | Browserbericht | Seite | Browserbeobachtung (Kurz) | Existing Project Evidence | Missing Evidence |
| --- | --- | --- | ---: | --- | --- | --- |
| `WB-T01` | HR-Navigation | `PASS_STICHPROBE` | 3 | Übersicht, Recruiting, HR-Intelligenz, Prozessverwaltung, Kommunikation, Datenaustausch und Einstellungen geöffnet; lokaler Entwurf blieb beim Wechsel zwischen den geprüften Bereichen verfügbar. | Projektbericht Layout/UX L01–L18 18/18 und UX01–UX16 16/16 (PROJECT_REPORTED_RESULT; nicht unabhängig neu ausgeführt). | Unabhängige Tastatur-/Fokusprüfung aller Navigationswege; vollständige Barrierefreiheits- und Responsive-Abdeckung. |
| `WB-T02` | F05 / Vorschau | `PARTIAL` | 3 | Fiktive Stelle bearbeitet; Vorschau-Titel nennt „Bearbeitbare Vorschau“/„Editable preview“; angezeigte Werte im Vorschaubereich schreibgeschützt; Bearbeitung in Quellfeldern; New-Work-Arbeitszeitvorschlag verlangte eigenen Text und Bestätigung. | F05 `WAF-02` LOW/OPEN; Quellprüfung i18n/`HrJobDescriptionWorkspace`; OD-HR-06 PENDING_OWNER; WB-OD-03 Planung APPROVED. | Formale Reproduktion/Disposition und Entscheidung zur kleinsten Begriffs-/Erklärungskorrektur; keine Editierfunktion; formaler AC-01-Nachweis. |
| `WB-T03` | Back-to-Top | `PARTIAL` | 3 | In langer Recruiting-Ansicht gescrollt und „Nach oben“ betätigt; Schaltfläche funktionierte; in einer Desktop-Scrollposition lag sie nahe am rechten Rand des Vorschau-Bereichs; Überdeckung des Demo-Reset hier nicht bestätigt. | WAF-03 / WB-02 OBSERVED_NOT_REPRODUCED; Quellprüfung lokaler Demo-Reset; OD-HR-07 PENDING_OWNER; WB-OD-04 REQUEST_MORE_EVIDENCE. | Systematische Viewport-/Fensterhöhen-/Zoom-/Scrollpositionsprüfung mit sichtbarem Demo-Reset; Nachweis einer blockierten Aktion fehlt. |
| `WB-T04` | Demo-Reset | `PASS_STICHPROBE` | 3 | In der Übersicht eine Aktivität als erledigt markiert; nach „Demo zurücksetzen“ zurück auf ausstehend; weitere Zustände nicht vollständig geprüft; lokaler Reset im Bericht bestätigt. | Projektbericht/Quellprüfung lokaler Overview-Reset; WAF-03; OD-HR-07; WB-OD-04; keine Abwertung früherer Reset-Belege. | Vollständige Zustands-, Scroll-, Viewport- und Zoomprüfung; Abgrenzung zum globalen Demo-Modus; formaler AC-02-Nachweis. |
| `WB-T05` | Tastaturbedienung | `PARTIAL` | 4 | Vom HR-Suchfeld mit Tab und Umschalt+Tab zu Lösch- und Filterelementen navigiert; BLOCK mit Leertaste gewählt; geprüfte Such- und Filterelemente erreichbar; vollständiger Durchlauf aller Module/Dialoge fehlt. | Projektbericht Komponenten-/Preview-Evidenz, `useAccessibleDialog`, Fokus-/Keyboard-Tests; nicht unabhängig neu ausgeführt. | Vollständiger Tastaturdurchlauf aller HR-Module, Dialoge, Formulare und Ergebnisgruppen; sichtbarer Fokusindikator systematisch. |
| `WB-T06` | Screenreader | `NOT_RUN` | 4 | Keine NVDA-/Orca-Sitzung verfügbar; Browser-Zugänglichkeitsinformationen ergänzend betrachtet; Live-Meldungen und Lesereihenfolge bleiben offen; kein manueller Screenreader-Test. | WAF-04 / HR_UX_ACCESSIBILITY_REGISTER.md MANUAL_SCREENREADER: NOT_RUN; keine manuelle Screenreader-Evidenz. | Manueller Screenreader-Test mit NVDA+Firefox, Orca+Firefox oder dokumentierter Alternative; Ansagen, Landmarks, Lesereihenfolge, Live-Meldungen. |
| `WB-T07` | Fokusführung | `PARTIAL` | 4 | Editierbarer Suchtreffer: Fokus im Textfeld; schreibgeschützter Interview-Treffer: Zielabschnitt geöffnet, Fokus blieb am Suchtreffer; Escape schloss den Vorschlagsdialog und führte zum auslösenden Dialog-Button zurück. | Bestehende Fokus-/Dialogtests/Preview-Evidenz; WB-S03/WB-OD-05 Planung APPROVED; neue Beobachtung als WB-EV-FOCUS-01. | Fokusführungsstrategie für schreibgeschützte Ziele; vollständige Tastatur-/Screenreaderprüfung; Rückkehrverhalten über alle Dialoge/Pfade. |
| `WB-T08` | Responsive | `NOT_RUN` | 4 | Desktop live betrachtet; keine kontrollierte Prüfung bei 320, 390, 430, 768 und 1440 px durchgeführt; Projektmatrix meldet frühere responsive PASS-Ergebnisse, die hier nicht unabhängig nachgetestet wurden. | Projektbericht responsive DE/EN 12/12 je Preview (320/390/430/768/1024/1440) — PROJECT_REPORTED_RESULT; nicht widerlegt/gelöscht. | Unabhängige systematische Prüfung über alle sechs Viewports, DE/EN, Scrollpositionen, Overflow, 44 px, lange Beschriftungen, Dialoge/Navigation. |
| `WB-T09` | DE/EN | `PASS_STICHPROBE` | 5 | Sprachwechsel EN→DE; HR-Beschriftungen auf Deutsch; Suchvarianten „Abläufe“, „Ablaeufe“, „Ablaufe“, „prozesskoordination“; drei Schreibweisen führten zum Originalwort „Abläufe“; unbekannter Begriff ergab 0 Treffer; Eingabetexte blieben unverändert. | Projektbericht DE/EN-Lokalisierung/Suchmatrix UX01–UX16 16/16 (PROJECT_REPORTED_RESULT). | DE/EN-Prüfung über alle sechs Viewports und weitere Module/Dialoge; systematische lange deutsche Labels; formaler AC-08-Nachweis. |
| `WB-T10` | Erklärbarkeit | `PASS_STICHPROBE` | 5 | Fiktive Anforderung mit sensibler Formulierung lokal analysiert; fachlicher Eintrag und sensibler Hinweis angezeigt; UI erläuterte Ausschluss aus Interviewfragen; Prüfliste wechselte von 1 auf 0 und nach Rückgabe wieder auf 1. | Projektbericht Requirements/Safety 124/124; bestehende deterministische Analyse-/Quellhinweise; CG-A01 LOW/PARTIAL. | Unabhängige modulübergreifende Konsistenzprüfung von Basis/Unsicherheiten/Grenzen/Korrekturwegen; keine vollständige Erklärbarkeits-/Rechtskonformitätsaussage. |
| `WB-T11` | Unsicherheiten | `PASS_STICHPROBE` | 5 | In Kommunikationsvorlage fiktiven Unternehmensnamen entfernt; ungelöster Platzhalter angezeigt; Kopieren deaktiviert und nach Ergänzung wieder möglich; Arbeitszeitvorschlag verlangte eigene Eingabe; keine Nachricht versendet. | Projektbericht Kommunikationsvorlagen-/Validierungstests; bestehende Platzhalter-/Unsicherheitslogik; CG-A01 LOW/PARTIAL. | Konsistente Sichtbarkeit von Unsicherheiten/Grenzen über alle HR-Module; vollständige Korrekturwege; formaler AC-10-Nachweis. |
| `WB-T12` | Governance / Isolation | `PARTIAL` | 5 | Lokaler Datenarbeitsbereich mit synthetischem Datensatz und drei Feldern ausgewählt; Vorschau zeigte lokale Auswahl; nach Rücksetzen 0 ausgewählte Datensätze; nichts exportiert; API-/Storage-Schreibvorgänge technisch nicht vollständig instrumentiert. | Projektbericht Data Workspace read-only Preview/kein Export; WAF-07; bestehende HR-/MOCEF-Evidenz; keine vollständige Netzwerk-/Storage-Messung. | Unabhängige instrumentierte Netzwerk-/Storage-Prüfung (Baseline vs. HR-Aktionen; Session-/Local-Storage; Fehler/Retry); formale Isolations-/Sicherheitsbestätigung. |

## 3. Einordnung

- **PASS_STICHPROBE** = beschriebener Ablauf zeigte das erwartete Ergebnis; keine Gesamtabdeckung, keine formale Abnahme.
- **PARTIAL** = begrenzte Beobachtung mit offenen Prüfschritten (z. B. Fokus nur ein Treffer; Tastatur nur Such-/Filterpfad; Back-to-Top nur eine Scrollposition; Isolation ohne Instrumentierung).
- **NOT_RUN** = geforderte Prüfung nicht durchgeführt (`WB-T06` Screenreader; `WB-T08` systematische Viewports).
- Maschinenlesbare Fassung inklusive Zuordnung und Evidenz-Traceability: [`HR_WAVE_B_BROWSER_TEST_MATRIX.json`](HR_WAVE_B_BROWSER_TEST_MATRIX.json).
