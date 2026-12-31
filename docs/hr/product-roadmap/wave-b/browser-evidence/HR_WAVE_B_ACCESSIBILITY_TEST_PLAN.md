# HR Wave B — Accessibility Test Plan (future, not executed)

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

## 1. Status und Grenzen

```yaml
keyboard:
  status: PARTIAL
screenreader:
  status: NOT_RUN
focus:
  status: PARTIAL
wcagCompliance:
  verified: false
manualScreenreader:
  status: NOT_RUN
newBrowserExecution:
  status: NOT_AUTHORIZED
```

- **Keine Ausführung in diesem Auftrag.** Der Plan beschreibt eine spätere, separat freizupflichtende manuelle Testphase.
- **Keine WCAG-Konformitätsbehauptung.** Ergebnisse werden als Beobachtungen/Prüfprotokoll dokumentiert; eine WCAG-Aussage ist erst nach vollständiger Prüfung und gesonderter Bewertung möglich.
- **Vorgesehene Umgebungen:** `NVDA + Firefox` und `Orca + Firefox`; abweichende verfügbare Umgebungen sind zulässig, müssen aber mit Version/OS/Browser dokumentiert werden. Der Bericht selbst hatte keine NVDA-/Orca-Sitzung verfügbar.
- **Evidence Required je Testfall:** Datum, Umgebung/Versionen, synthetische Daten, Schritte, beobachtetes Ergebnis, Abweichungen, optional Screenshot ohne PII; keine echten HR-/Bewerberdaten. Screenshots werden nicht ungeprüft committed.

## 2. Testfälle (16 Fälle, alle `NOT_RUN`)

| testId | component | precondition | keyboardSteps | screenreaderSteps | expectedBehavior | evidenceRequired | currentStatus |
| --- | --- | --- | --- | --- | --- | --- | --- |
| WB-A11Y-01 | HR-Shell/Navigation (alle Module) | Lokaler HR-Bereich geöffnet; synthetische Daten; keine echten HR-Daten; separate Ausführungsfreigabe. | Mit Tab/Shift+Tab durch Übersicht, Recruiting, HR-Intelligenz, Prozessverwaltung, Kommunikation, Datenaustausch, Einstellungen navigieren; Fokus sichtbar prüfen. | Landmarks, Haupt-/Nebenüberschriften und Modulnamen anhören; Fokusposition bei jedem Wechsel prüfen. | Alle Module per Tastatur erreichbar; Fokus sichtbar; Namen/Rollen verständlich; keine Falle in verdeckten Bereichen. | Testprotokoll mit Umgebung, Schritte, Ergebnis, Screenshot optional (kein PII), Abweichungen; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-02 | Fokusreihenfolge/Tab-Reihenfolge | Repräsentative HR-Seite mit Suche, Filtern, Formularfeldern und Ergebnisgruppen; separate Freigabe. | Tab und Shift+Tab durch alle interaktiven Elemente; Fokusindikator auf jedem Element sichtbar; Reihenfolge mit visueller/logischer Reihenfolge abgleichen. | Fokuselement bei jedem Schritt ansagen lassen; Rollen/Zustände prüfen. | Logische Tab-/Shift-Tab-Reihenfolge; sichtbarer Fokus; kein unerreichbarer oder unnötig fokussierter Inhalt. | Schrittprotokoll mit Fokuspositionen und Ergebnis; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-03 | Aktivierung per Enter/Leertaste | Buttons, Such-/Filterelemente, Umschalter und Ergebnisaktionen sichtbar; separate Freigabe. | Element fokussieren; Enter bzw. Leertaste gemäß native Semantik auslösen; Ergebnis/Fokus prüfen; doppelte/versehentliche Aktionen vermeiden. | Rolle und Zustand (z. B. gedrückt/ausgewählt) vor/nach Aktivierung ansagen lassen. | Native Steuerelemente reagieren mit Enter/Leertaste wie erwartet; Zustand verständlich; keine reine Mausabhängigkeit. | Ergebnisprotokoll je Elementtyp; optional AXTree-Auszug; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-04 | Dialoge/Escape/Rückkehr | Dialog auslösender Button vorhanden (z. B. Vorschlags-/Bestätigungsdialog); separate Freigabe. | Button per Tastatur öffnen; im Dialog Tab/Shift+Tab; mit Escape schließen; Fokus zum Auslöser zurück; bei Bedarf abbrechen/bestätigen. | Dialogname, Rolle, Beschreibung, Inhalt und Buttons ansagen lassen; Fokus nach Öffnen/Schließen prüfen. | Fokus in den Dialog und zurück zum Auslöser; Escape schließt; kein Fokus in verdeckten/inerten Bereichen; Dialog verständlich. | Fokus-/Dialogprotokoll mit Schritten/Ergebnissen; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-05 | HR-Suche → editierbarer Treffer | Suchfeld mit mindestens einem editierbaren Treffer; synthetische Daten; separate Freigabe. | Suchbegriff eingeben; Treffer fokussieren und auslösen; prüfen, ob Fokus in das Zielfeld/den Zielbereich wechselt und nachvollziehbar bleibt. | Suchbegriff, Trefferzahl und Zielansage prüfen; Fokusansage beim Wechsel prüfen. | Editierbarer Treffer führt zu nachvollziehbarem Zielfeld/Zielbereich mit sichtbarem Fokus; Rückweg möglich. | Such-/Fokusprotokoll; Zielansage; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-06 | HR-Suche → schreibgeschützter Zielbereich (WB-EV-FOCUS-01) | Schreibgeschützter Interview-Treffer vorhanden; synthetische Daten; separate Freigabe. | Schreibgeschützten Treffer per Tastatur auslösen; prüfen, ob Zielabschnitt geöffnet und wo der Fokus verbleibt; Tab/Shift+Tab danach prüfen. | Ansage von Treffer, geöffnetem Zielabschnitt und Fokusposition prüfen; Lesereihenfolge/Zielankündigung dokumentieren. | Zielabschnitt ist geöffnet und für Tastatur/Screenreader nachvollziehbar orientiert (z. B. fokussierbares Ziel oder verständliche Ankündigung); Fokus nicht in verdecktem Bereich; Muster wird dokumentiert. | Fokus-/Screenreaderprotokoll; Abgleich mit Kandidat WB-EV-FOCUS-01; keine WCAG-Behauptung ohne Gesamtprüfung. | `NOT_RUN` |
| WB-A11Y-07 | Dynamische Suchergebnisse/Zähler | Suchfeld mit Ergebnisgruppen, Zähler, Filter und ggf. Aufklapplimit; separate Freigabe. | Suche auslösen; Filter/Aufklappen bedienen; Fokus und Ergebniszustand prüfen. | Live-Meldung/Zähler/Gruppen/Filterstatus anhören; prüfen, ob Änderungen verständlich angesagt werden. | Ergebniszahl, Gruppen, Filter und Zustandsänderungen sind verständlich; Fokus bleibt/kehrt nachvollziehbar; Stale-Hinweis nicht irreführend. | Screenreader-/Tastaturprotokoll mit Ansagen; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-08 | Safety-Filter / BLOCK / REVIEW | Synthetische Anforderung mit sensibler Formulierung; Sicherheitsfilter und Prüfliste sichtbar; separate Freigabe. | BLOCK per Tastatur aktivieren; Prüfeintrag als geprüft markieren und zurückgeben; sichtbaren Status/Fokus prüfen. | Safety-/Block-/Review-Status, Begründung/Hinweis und Listenwechsel ansagen lassen. | Safety-/Block-/Review-Zustände sind zusätzlich zum Text verständlich; keine rein farbliche Bedeutung; keine Rechtskonformitätsbehauptung. | Ansage-/Statusprotokoll; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-09 | Lesereihenfolge/Landmarks/Überschriften | HR-Modul mit verschachtelten Bereichen/Überschriften; separate Freigabe. | Ohne Screenreader Überschriftenhierarchie visuell/DevTools prüfen; Fokusreihenfolge stichprobenartig. | Landmarks und Überschriftenliste anhören; Lesereihenfolge durch Haupt-/Unterbereiche prüfen. | Überschriftenhierarchie und Lesereihenfolge sind logisch; Landmarks sinnvoll; keine fehlenden/doppelten Hauptüberschriften. | Überschriften-/Landmark-Protokoll; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-10 | Formulare/Labels/fieldset | Formular mit beschrifteten Feldern, Gruppen und Pflicht-/Optionalangaben; separate Freigabe. | Alle Felder per Tab erreichen/bearbeiten; Fehlerfall auslösen; Fokus auf Fehlerfeld prüfen. | Labels, Rollen, Gruppen (`fieldset`/`legend`), Pflicht-/Fehlerzustände ansagen lassen. | Jedes Feld hat verständliche Beschriftung; Gruppen/Fehler werden vermittelt; keine rein farbliche Information. | Formular-/Screenreaderprotokoll; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-11 | Fehlermeldungen/Status/Stale-State | Validierungs-/Fehlerfall und veraltete Analyse oder Statusmeldung; separate Freigabe. | Fehler/Stale-Zustand auslösen; Fokus/Status prüfen; Korrekturmöglichkeit bedienen. | Fehler-/Statusmeldung, Aktualitäts-/Stale-Hinweis und Korrekturweg anhören lassen. | Meldungen sind verständlich zugeordnet; Status nicht irreführend; Korrektur/Fokus nachvollziehbar. | Protokoll mit Meldungstext/Ansage/Ergebnis; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-12 | Deutsche Oberfläche (DE) | Sprache DE; synthetische Daten; separate Freigabe. | Kernmodule mit deutscher Oberfläche per Tastatur durchlaufen; Fokus/Interaktion prüfen. | Deutsche Beschriftungen, Statusmeldungen, lange zusammengesetzte Begriffe und Live-Meldungen anhören. | Deutsche Beschriftungen/Ansagen konsistent und verständlich; lange Labels nicht abgeschnitten; keine Sprachwechsel-Artefakte. | DE-Prüfprotokoll; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-13 | Englische Oberfläche (EN) | Sprache EN; synthetische Daten; separate Freigabe. | Kernmodule mit englischer Oberfläche per Tastatur durchlaufen; Fokus/Interaktion prüfen. | Englische Beschriftungen, Statusmeldungen und Live-Meldungen anhören. | Englische Beschriftungen/Ansagen konsistent und verständlich; Sprachwechsel korrekt; keine fehlenden Übersetzungen. | EN-Prüfprotokoll; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-14 | Responsive Navigation/mobile Breite | Schmale Viewports (320/390 px) und DE/EN; separate Freigabe. | Mobile Navigation/Schnellnavigation per Tastatur öffnen/schließen; Fokusführung und Ziele prüfen. | Mobile Navigation, Menüzustände und Zielbereiche ansagen lassen. | Mobile Navigation/Auswahl zugänglich und bedienbar; 44-px-Ziele; kein Overflow/keine Überdeckung; Fokus nachvollziehbar. | Mobile A11y-/Viewport-Beleg; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-15 | Zoom/Reflow (200 %/400 %) | Desktop-Browser; Textskalierung/Zoom 200 % und 400 % vorgesehen; separate Freigabe. | Bei Zoom/Textskalierung Kernmodule und Dialoge per Tastatur bedienen; Fokus/Scrollen/Inhalt prüfen. | Bei Zoom relevante Landmarks/Inhalte anhören; Lesereihenfolge stichprobenartig prüfen. | Inhalte/Aktionen bleiben ohne Verlust erreichbar; kein horizontales Overflow soweit vermeidbar; Fokus bleibt sichtbar; Befunde dokumentieren. | Zoom-/Reflow-Protokoll mit Umgebung; keine WCAG-Behauptung. | `NOT_RUN` |
| WB-A11Y-16 | Kontrast/Fokusindikator/Zustände | Repräsentative HR-Seite mit Fokus-/Status-/Fehlerzuständen; separate Freigabe. | Fokuszustände mit Tastatur durchlaufen; Fokusindikator visuell bei jedem Element prüfen. | Zustände (gedrückt/ausgewählt/Fehler) zusätzlich zur Farbe ansagen lassen. | Fokusindikator klar sichtbar; Zustände nicht nur farblich; Kontrastwerte werden später gemessen (nicht geschätzt); keine WCAG-Behauptung. | Mess-/Prüfprotokoll; keine WCAG-Behauptung. | `NOT_RUN` |

## 3. Ausführungsregeln für eine spätere Phase

1. Separate ausdrückliche Owner-/Prüf-Freigabe abwarten; dieser Plan ist keine Ausführungserlaubnis.
2. Zuerst eine dokumentierte Umgebung wählen (bevorzugt NVDA/Firefox und/oder Orca/Firefox; Alternative begründen), Versionen notieren.
3. Jeden Testfall mit den tatsächlichen Schritten/Ansagen/Screenshots-freiwillig im Protokoll dokumentieren; kein automatischer PASS aus automatisierten Vorprüfungen.
4. Befunde als neue/aktualisierte Beobachtungen dokumentieren; bestehende Findings nicht automatisch schließen.
5. `SCREENREADER_TEST` bleibt bis zur tatsächlichen Durchführung `NOT_RUN`; keine WCAG-Behauptung.
