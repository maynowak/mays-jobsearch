# HR Wave B — Browser Finding Reconciliation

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

## 1. Vier Befunde aus dem Browserbericht

| Browser-Finding | Thema | Bericht | Beobachtung (Kurz) | Verknüpftes Finding / Kandidat | Scope / Owner-Bezug | Reconciliation-Ergebnis | implementationAuthorized |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Vorschau-Bezeichnung | Mittel · Empfehlung (keine formale Fehlerklassifikation) · S. 6 | Übergeordnete Vorschau ist als schreibgeschützt bezeichnet, enthält aber die Überschrift „Editable preview“ bzw. „Bearbeitbare Vorschau“; direktes Bearbeiten dort nicht möglich; Beschriftung und Bearbeitungsweg abstimmen. | F05 | WB-S01 · WB-OD-03 / OD-HR-WAVE-B-SCOPE-01: APPROVED (APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING); implementationAuthorized: false | F05 bleibt LOW / OPEN; NEW_EVIDENCE_LINKED; keine automatische Schließung oder Höherstufung | false |
| B2 | Fokus bei Lesetreffern | Mittel · Empfehlung (keine formale Fehlerklassifikation) · S. 6 | Beim geprüften Interview-Treffer öffnete sich der Zielabschnitt, der Tastaturfokus blieb jedoch auf dem Suchtreffer; Prüfung, ob fokussierbares Ziel oder verständliche Ankündigung Orientierung verbessert. | WB-EV-FOCUS-01 | WB-S03 / WB-AC-04 (kontextuell WB-AC-07) · WB-OD-05 / OD-HR-WAVE-B-SCOPE-01: APPROVED (APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING) unverändert; implementationAuthorized: false | Neue Accessibility-Beobachtung als Kandidat PROPOSED_PENDING_REVIEW; kein bestätigter Defekt; keine WCAG-Aussage | false |
| B3 | Schwebende Schaltfläche | Niedrig · Empfehlung (keine formale Fehlerklassifikation) · S. 6 | „Nach oben“ lag in einer Desktop-Scrollposition nahe am Vorschau-Rand; eine konkrete blockierte Aktion wurde nicht nachgewiesen; mit kurzen Fenstern, Zoom und Demo-Reset erneut prüfen. | WAF-03 / WB-02 | WB-S02 · WB-OD-04 / OD-HR-WAVE-B-SCOPE-01: APPROVED (REQUEST_MORE_EVIDENCE); implementationAuthorized: false | OBSERVED_NOT_REPRODUCED unverändert; kein Defekt deklariert; keine Layoutänderung | false |
| B4 | Browsermeldungen | Beobachtung · Empfehlung (keine formale Fehlerklassifikation) · S. 6 | Browserkonsole enthielt wiederholt „Error sending browser metadata to extension: [object Object]“; Herkunft nicht sicher zugeordnet; Reproduktion in sauberem Browserprofil und Prüfung der Netzwerkprotokolle empfohlen. | WB-EV-CONSOLE-01 | — (technische Klärung, kein Target-A-Feature) · Keine bestehende Owner-Entscheidung erweitert; implementationAuthorized: false | UNATTRIBUTED_BROWSER_CONSOLE_OBSERVATION; applicationDefectConfirmed: false; rootCauseVerified: false | false |

## 2. F05 / B1 — Vorschau-Bezeichnung

- **Bestehender Befund:** `F05` (`WAF-02`) bleibt **`LOW / OPEN`**; keine automatische Schließung, keine Höherstufung. Die Berichtseinstufung „Mittel“ ist eine Empfehlung/Einordnung, keine formale Fehlerklassifikation und ändert den bestehenden Status nicht.
- **Tatsächliche Beschriftung/Quellbezug:** `src/i18n.tsx` führt `hrAlpha.job.preview` als „Bearbeitbare Vorschau“ (DE) / „Editable preview“ (EN); der Vorschau-Toggle `hrUx.job.previewToggle` ist als „Schreibgeschützte Stellenbeschreibungs-Vorschau“ / „Read-only job description preview“ benannt. `HrJobDescriptionWorkspace` rendert die Vorschau als schreibgeschützte `<section>`/`<dl>` ohne Eingabefelder.
- **Bearbeitbare Quellfelder vs. schreibgeschützte Vorschau:** Im Editor sind `title` (Stellentitel), `originalDescription` (Originalbeschreibung), `responsibilities` (Aufgaben/Verantwortlichkeiten), `requiredQualifications`, `optionalQualifications`, `employmentConditions` und `benefits` als Quellfelder bearbeitbar. Die Vorschau darunter ist ein schreibgeschütztes `<dl>` mit Titelüberschrift und den sechs Beschreibungsfeldern (`originalDescription`, `responsibilities`, `requiredQualifications`, `optionalQualifications`, `employmentConditions`, `benefits`) ohne Eingabefelder. Die Bearbeitung erfolgt in den Quellfeldern außerhalb der Vorschau; New-Work-Vorschläge (z. B. Arbeitszeit) verlangen eigenen Text und einen separaten Bestätigungsdialog (Original, Ersatz, Bestätigung/Abbruch). Direkte Bearbeitung in der Vorschau war nicht möglich.
- **Kleinste fachlich sinnvolle Korrektur (nur Empfehlung, nicht ausgeführt):** Terminologische Klarstellung des schreibgeschützten Charakters der Vorschau in DE/EN (Label/Erklärung konsistent mit der Read-only-Funktion). **Keine** echte Editierfunktion, keine Funktionsänderung, keine Änderung in diesem Auftrag. Ob als Korrektur oder akzeptierter Restpunkt disponiert wird, bleibt `OD-HR-06` (`PENDING_OWNER`); `WB-OD-03` bleibt `APPROVED / APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` (unverändert, `implementationAuthorized: false`).

## 3. B2 — Fokus bei schreibgeschützten Lesetreffern (`WB-EV-FOCUS-01`)

```yaml
findingId: WB-EV-FOCUS-01
findingType: ACCESSIBILITY_OBSERVATION
observedBehavior:
  targetSectionOpened: true
  focusMovedToReadOnlyTarget: false
  editableResultFocusInField: true
  escapeReturnedToDialogTrigger: true
impact:
  notFullyVerified: true
severity:
  status: PROPOSED_PENDING_REVIEW
accessibilityConformance:
  verified: false
implementationAuthorized: false
sourcePage: "4, 6 (B2)"
linkedOfficialAcceptance:
  - WB-AC-04
  - WB-AC-07
linkedScope: WB-S03
linkedOwnerDecision: "WB-OD-05 / OD-HR-WAVE-B-SCOPE-01: APPROVED / APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING (unverändert); implementationAuthorized: false"
```

- **Beobachtung:** Beim editierbaren Suchtreffer lag der Fokus im Textfeld. Beim schreibgeschützten Interview-Treffer öffnete sich der Zielabschnitt, der Tastaturfokus blieb jedoch am Suchtreffer. Der Vorschlagsdialog schloss mit Escape und führte zum auslösenden Dialog-Button zurück.
- **Dokumentarische Einordnung:** Der Kandidat betrifft die Fokusführung/Navigation von der Suche zu schreibgeschützten Zielbereichen und ist eine neue, gezielt zu prüfende Accessibility-Beobachtung; er ersetzt/ändert keine bestehende Finding-ID und keine Owner-Entscheidung. Eine mögliche Verbesserung (fokussierbares Ziel oder verständliche Ankündigung) ist nur als spätere Prüf-/Planungsempfehlung zu verstehen.
- **Grenzen:** Kein pauschaler WCAG-Verstoß, keine bestätigte Fehlerursache und keine vollständige Aussage zur Screenreader-Orientierung ohne manuellen Screenreader-Test (`SCREENREADER_TEST: NOT_RUN`). Zulässige Ergebnisse: `NEW_EVIDENCE_LINKED`, `ADDITIONAL_TEST_PROPOSED`, `OWNER_REVIEW_RECOMMENDED`; nicht zulässig: `IMPLEMENTATION_APPROVED`, automatische Schließung, formale Abnahme.

## 4. B3 — Back-to-Top / Demo-Reset (bestehendes `OBSERVED_NOT_REPRODUCED`)

- **Bestehender Status:** `WB-S02` / `WAF-03` / `WB-02` bleibt **`OBSERVED_NOT_REPRODUCED`**; `WB-OD-04` bleibt `APPROVED / REQUEST_MORE_EVIDENCE`; `OD-HR-07` bleibt `PENDING_OWNER`; keine Layoutänderung, kein Defekt deklariert.
- **Neue Beobachtung:** „Nach oben“ funktionierte; in einer Desktop-Scrollposition nahe am rechten Rand des Vorschau-Bereichs; eine blockierte Aktion wurde nicht bestätigt. `WB-T04` beobachtete Demo-Reset in einem Aktivitätszustand; weitere Zustände nicht vollständig geprüft.
- **Gezielter späterer Reproduktionsplan (nicht autorisiert/ausgeführt):** Viewports 320, 390, 430, 768, 1024, 1440 px; unterschiedliche Fensterhöhen; Zoom 100 %, 200 % und ggf. 400 %; lange HR-Seiten; unterschiedliche Scrollpositionen; sichtbarer Demo-Reset; Module offen und geschlossen; bestehende Screenshots/Abbildungen des Berichts (Abb. 1–3) und frühere Akzeptanzberichte/Preview-Evidenz als Referenz prüfen; **keine neuen Screenshots** in diesem Auftrag. Erwartung: Überdeckung blockierter Aktionen messbar dokumentieren oder belastbar als nicht reproduziert dokumentieren; keine Änderung ohne Befund.

```text
BACK_TO_TOP_DEFECT: NOT_REPRODUCED
NEW_TEST_EXECUTION: NOT_AUTHORIZED
```

## 5. B4 — Browser-Konsolenbeobachtung (`WB-EV-CONSOLE-01`)

- **Exakter Meldungstext:** `Error sending browser metadata to extension: [object Object]`
- **Beobachtete Häufigkeit:** „wiederholt“ laut Bericht B4, Seite 6; keine exakte Zählung/Zeitstempel dokumentiert.
- **Fehlende technische Herkunft:** Ursache nicht sicher zugeordnet; eine Abhängigkeit von Browsererweiterungen ist nicht ausgeschlossen, aber nicht bestätigt. Keine Ursache wird erfunden.
- **Späterer Nachweis:** Reproduktion in sauberem Browserprofil (ohne Erweiterungen) mit Netzwerk- und Konsolenprotokoll; Vergleich mit/ohne Erweiterung; exakte Meldung/Häufigkeit/Zeitpunkt; keine Produktänderung.

```yaml
findingId: WB-EV-CONSOLE-01
findingType: UNATTRIBUTED_BROWSER_CONSOLE_OBSERVATION
applicationDefectConfirmed: false
rootCauseVerified: false
observedMessage: "Error sending browser metadata to extension: [object Object]"
recommendedNextStep: CLEAN_BROWSER_PROFILE_REPRODUCTION
implementationAuthorized: false
```

## 6. Owner Decision Alignment (unverändert)

| Unterentscheidung | Scope | Beschluss (unverändert) | Neue Browser-Evidenz | Zulässiges Ergebnis |
| --- | --- | --- | --- | --- |
| `WB-OD-03` | `WB-S01` | `APPROVED / APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | B1 / F05 | `NEW_EVIDENCE_LINKED`; `OWNER_REVIEW_RECOMMENDED`; keine Schließung |
| `WB-OD-04` | `WB-S02` | `APPROVED / REQUEST_MORE_EVIDENCE` | B3 / T03/T04 | `NEW_EVIDENCE_LINKED`; `ADDITIONAL_TEST_PROPOSED`; kein Defekt deklariert |
| `WB-OD-05` | `WB-S03` | `APPROVED / APPROVE_FOR_FUTURE_IMPLEMENTATION_PLANNING` | B2 / WB-EV-FOCUS-01; T05/T06 | `NEW_EVIDENCE_LINKED`; `ADDITIONAL_TEST_PROPOSED`; `OWNER_REVIEW_RECOMMENDED` |
| `WB-OD-07` | `WB-S05` | `APPROVED / REQUEST_MORE_EVIDENCE` | T10/T11; CG-A01 | `NEW_EVIDENCE_LINKED`; `ADDITIONAL_TEST_PROPOSED`; keine Automatik |

**Nicht zulässig / nicht vorgenommen:** `IMPLEMENTATION_APPROVED`, `FINDING_AUTOMATICALLY_CLOSED`, `FORMAL_ACCEPTANCE_GRANTED`, `R05_PASSED`, `RELEASE_APPROVED`. Die neuen Beobachtungen schlagen zusätzliche Prüfungen vor, erweitern aber keinen bestehenden Owner-Beschluss automatisch.
