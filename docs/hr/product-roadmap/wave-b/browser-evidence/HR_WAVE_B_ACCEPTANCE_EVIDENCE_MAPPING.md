# HR Wave B — Acceptance Evidence Mapping (Browser → Official WB-AC)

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

## 1. Zuordnungsregel

- Offizielle Quelle der Akzeptanzkriterien: [`../HR_WAVE_B_ACCEPTANCE_PROPOSAL.md`](../HR_WAVE_B_ACCEPTANCE_PROPOSAL.md) und [`../owner-review/HR_WAVE_B_ACCEPTANCE_REVIEW.md`](../owner-review/HR_WAVE_B_ACCEPTANCE_REVIEW.md).
- Der Browserbericht selbst konnte die exakte Zuordnung nicht verifizieren; die folgenden Zuordnungen sind eine **konservative Governance-Zuordnung** anhand der lokalen offiziellen Matrix. Keine Zuordnung wird als direkte Bestätigung des unabhängigen Berichts ausgegeben.
- Zulässige Beziehungen: `DIRECT_EVIDENCE_FOR_AC`, `PARTIAL_EVIDENCE_FOR_AC`, `CONTEXTUAL_EVIDENCE`, `NO_MATCH`, `NOT_VERIFIED`.
- **Keine formale Abnahme:** `OFFICIAL_AC_STATUS: PASS 0 / FAIL 0 / NOT_STARTED 12`. Ein Browser-Stichproben-PASS ist kein offizieller AC-PASS.

## 2. Vollständige Zuordnung (16 Zeilen)

| Evidence-ID | Browser-Test | Official AC | Relationship | Confidence | Seite | Browser Observation | Existing Project Evidence | Missing Evidence | Formal Acceptance Status | Scope / Finding |
| --- | --- | --- | --- | --- | ---: | --- | --- | --- | --- | --- |
| WB-EV-001 | WB-T01 | WB-AC-03 | CONTEXTUAL_EVIDENCE | MEDIUM | 3 | Sieben HR-Bereiche öffneten sich; lokaler Entwurf blieb beim Wechsel zwischen den geprüften Bereichen verfügbar. | Projektbericht Layout/UX L01–L18 18/18, UX01–UX16 16/16 (PROJECT_REPORTED_RESULT; nicht unabhängig neu ausgeführt). | Unabhängige Tastatur-/Fokusprüfung aller Navigationswege; vollständige Bedienbarkeit ohne Maus. | NOT_STARTED | WB-S03 / — |
| WB-EV-002 | WB-T02 | WB-AC-01 | PARTIAL_EVIDENCE_FOR_AC | HIGH | 3 | Vorschau-Titel nennt „Editable preview“/„Bearbeitbare Vorschau“; Vorschauwerte schreibgeschützt; Bearbeitung in Quellfeldern; Vorschlagsdialog verlangt eigenen Text und Bestätigung. | F05 WAF-02 LOW/OPEN; Quellprüfung i18n/`HrJobDescriptionWorkspace`; OD-HR-06 PENDING_OWNER; WB-OD-03 Planung APPROVED. | Formale Reproduktion/Disposition; Entscheidung zur kleinsten Begriffs-/Erklärungskorrektur; keine Editierfunktion; Abschluss F05 nicht erfolgt. | NOT_STARTED | WB-S01 / F05 |
| WB-EV-003 | WB-T02 | WB-AC-10 | CONTEXTUAL_EVIDENCE | MEDIUM | 3 | Vorschlagsdialog für New-Work-Arbeitszeitvorschlag verlangt eigenen Text und Bestätigung; Vorschau selbst schreibgeschützt. | Bestehende Bestätigungsdialoge/Quellenangaben; CG-A01 LOW/PARTIAL; HR_WAVE_B_ACCEPTANCE_REVIEW AC-10. | Systematische Konsistenzprüfung Erklärbarkeit/Unsicherheiten über alle HR-Module. | NOT_STARTED | WB-S05 / — |
| WB-EV-004 | WB-T03 | WB-AC-02 | PARTIAL_EVIDENCE_FOR_AC | HIGH | 3 | „Nach oben“ funktionierte in langer Recruiting-Ansicht; in einer Desktop-Scrollposition nahe am rechten Rand des Vorschau-Bereichs; Überdeckung des Demo-Reset hier nicht bestätigt. | WAF-03 / WB-02 OBSERVED_NOT_REPRODUCED; Quellprüfung lokaler Demo-Reset; OD-HR-07 PENDING_OWNER; WB-OD-04 REQUEST_MORE_EVIDENCE. | Gezielte Reproduktion über Viewports/Fensterhöhen/Zoom/Scrollpositionen mit sichtbarem Demo-Reset; Nachweis einer blockierten Aktion fehlt. | NOT_STARTED | WB-S02 / WAF-03 / WB-02 |
| WB-EV-005 | WB-T04 | WB-AC-02 | PARTIAL_EVIDENCE_FOR_AC | MEDIUM | 3 | Aktivität in Übersicht von ausstehend auf erledigt markiert; nach Demo-Reset zurück auf ausstehend; weitere Zustände nicht vollständig geprüft. | Projektbericht/Quellprüfung lokaler Overview-Reset; WAF-03; OD-HR-07; WB-OD-04. | Vollständige Zustands-/Viewport-/Zoomprüfung; Abgrenzung zum globalen Demo-Modus; vollständige AC-02-Abdeckung. | NOT_STARTED | WB-S02 / WAF-03 / WB-02 |
| WB-EV-006 | WB-T05 | WB-AC-03 | PARTIAL_EVIDENCE_FOR_AC | MEDIUM | 4 | Vom HR-Suchfeld mit Tab und Umschalt+Tab zu Lösch-/Filterelementen navigiert; BLOCK mit Leertaste gewählt; geprüfte Such-/Filterelemente erreichbar; vollständiger Durchlauf fehlt. | Projektbericht Komponenten-/Preview-Evidenz, useAccessibleDialog, Fokus-/Keyboard-Tests (nicht unabhängig neu ausgeführt). | Vollständiger Tastaturdurchlauf aller Module, Dialoge, Formulare und Ergebnisgruppen; sichtbarer Fokusindikator systematisch. | NOT_STARTED | WB-S03 / — |
| WB-EV-007 | WB-T06 | WB-AC-05 | NOT_VERIFIED | HIGH | 4 | Keine NVDA-/Orca-Sitzung verfügbar; Browser-Zugänglichkeitsinformationen ergänzend betrachtet; Live-Meldungen und Lesereihenfolge offen; kein manueller Screenreader-Test. | WAF-04 / HR_UX_ACCESSIBILITY_REGISTER.md MANUAL_SCREENREADER: NOT_RUN; keine manuelle Screenreader-Evidenz. | Manueller Screenreader-Test mit NVDA+Firefox/Orca+Firefox oder dokumentierter Alternative; Landmarks/Überschriften/Labels/Live-Meldungen/Safety-Status. | NOT_STARTED | WB-S03 / WAF-04 |
| WB-EV-008 | WB-T07 | WB-AC-04 | PARTIAL_EVIDENCE_FOR_AC | HIGH | 4 | Bearbeitbarer Suchtreffer: Fokus im Textfeld; schreibgeschützter Interview-Treffer: Zielabschnitt geöffnet, Fokus blieb am Suchtreffer; Escape führte zum auslösenden Dialog-Button zurück. | Bestehende Fokus-/Dialogtests/Preview-Evidenz; WB-S03/WB-OD-05 Planung APPROVED; neue Beobachtung WB-EV-FOCUS-01. | Fokusführungsstrategie für schreibgeschützte Ziele; vollständige Tastatur-/Screenreaderprüfung; Rückkehrverhalten über alle Dialoge/Pfade. | NOT_STARTED | WB-S03 / WB-EV-FOCUS-01 |
| WB-EV-009 | WB-T07 | WB-AC-07 | PARTIAL_EVIDENCE_FOR_AC | HIGH | 4 | Suche: editierbarer Treffer mit Fokus im Textfeld; schreibgeschützter Interview-Treffer geöffnet ohne Fokuswechsel zum Zielbereich; Escape aus Dialog führte zurück zum Auslöser. | Projektbericht UX01–UX16 16/16 (Preview); bestehende Such-/Fokus-Evidenz; WB-EV-FOCUS-01. | Unabhängige Barrierefreiheitsprüfung der Ergebnisgruppen/Zähler/Filter/Aufklapplimit/Hervorhebung/Fokus/Stale-Hinweis; manueller Screenreader. | NOT_STARTED | WB-04, WB-S03 / WB-EV-FOCUS-01 |
| WB-EV-010 | WB-T08 | WB-AC-08 | NOT_VERIFIED | HIGH | 4 | Desktop live betrachtet; keine kontrollierte Prüfung bei 320, 390, 430, 768 und 1440 px; Projektmatrix meldet frühere responsive PASS-Ergebnisse, hier nicht unabhängig nachgetestet. | Projektbericht responsive DE/EN 12/12 je Preview (PROJECT_REPORTED_RESULT); nicht widerlegt/gelöscht. | Unabhängige systematische Viewport-/DE-EN-Prüfung; mobile/tablet/desktop; Überdeckung/Overflow/44px/lange Labels/Scrollpositionen. | NOT_STARTED | WB-04 / — |
| WB-EV-011 | WB-T09 | WB-AC-08 | PARTIAL_EVIDENCE_FOR_AC | MEDIUM | 5 | Sprachwechsel EN→DE; HR-Beschriftungen auf Deutsch; Suchvarianten Abläufe/Ablaeufe/Ablaufe/prozesskoordination; drei Schreibweisen führten zum Originalwort Abläufe; unbekannter Begriff 0 Treffer; Eingabetexte unverändert. | Projektbericht DE/EN-Lokalisierung und Suchmatrix UX01–UX16 16/16; nicht unabhängig neu ausgeführt. | DE/EN über alle sechs Viewports und weitere Module/Dialoge; systematische lange deutsche Labels; formaler AC-08-Nachweis. | NOT_STARTED | WB-04 / — |
| WB-EV-012 | WB-T09 | WB-AC-07 | PARTIAL_EVIDENCE_FOR_AC | MEDIUM | 5 | Suchvarianten lieferten nachvollziehbare Treffer; unbekannter Begriff 0 Treffer; Eingabetexte unverändert; Prozesskoordination 2 Treffer/2 Bereiche, Prozessdokumentation 4 Treffer/3 Bereiche. | Projektbericht UX01–UX16 16/16; Live-Stichprobe bestätigt Umlaute/Nulltreffer; keine unabhängige komplette Ergebnis-/A11y-Matrix. | Vollständige unabhängige Prüfung Gruppierung/Zähler/Filter/Aufklapplimit/Hervorhebung/Fokus/Stale-Hinweis und Screenreader-Verständlichkeit. | NOT_STARTED | WB-04, WB-S03 / — |
| WB-EV-013 | WB-T10 | WB-AC-10 | PARTIAL_EVIDENCE_FOR_AC | MEDIUM | 5 | Fiktive Anforderung mit sensibler Formulierung lokal analysiert; fachlicher Eintrag und sensibler Hinweis; UI erläuterte Ausschluss aus Interviewfragen; Prüfliste 1→0 und nach Rückgabe wieder 1. | Projektbericht Requirements/Safety 124/124; bestehende deterministische Analyse-/Quellhinweise; CG-A01 LOW/PARTIAL. | Unabhängige modulübergreifende Konsistenzprüfung Basis/Unsicherheiten/Grenzen/Korrekturwege; keine vollständige Erklärbarkeits-/Rechtskonformitätsaussage. | NOT_STARTED | WB-S05 / CG-A01 |
| WB-EV-014 | WB-T10 | WB-AC-11 | CONTEXTUAL_EVIDENCE | MEDIUM | 5 | Menschliche Prüfung eines sensiblen Hinweises möglich (Prüfliste 1→0→1); keine automatische Entscheidung beobachtet; UI erläutert Interviewausschluss. | Kompetenzmapping/AI-Grenzen OD-HR-12; HR_WAVE_B_ACCEPTANCE_REVIEW AC-11; Target-A-Deterministik. | Vollständige Prüfung aller Human-Review-/Korrekturpfade, Grenzenkommunikation, keine Persistenz/AI; formaler AC-11-Nachweis. | NOT_STARTED | WB-S04 / — |
| WB-EV-015 | WB-T11 | WB-AC-10 | PARTIAL_EVIDENCE_FOR_AC | MEDIUM | 5 | In Kommunikationsvorlage fiktiven Unternehmensnamen entfernt; ungelöster Platzhalter; Kopieren deaktiviert und nach Ergänzung wieder möglich; Arbeitszeitvorschlag verlangte eigene Eingabe; keine Nachricht versendet. | Projektbericht Kommunikationsvorlagen-/Validierungstests; bestehende Platzhalter-/Unsicherheitslogik; CG-A01 LOW/PARTIAL. | Konsistente Sichtbarkeit von Unsicherheiten/Grenzen über alle HR-Module; vollständige Korrekturwege; formaler AC-10-Nachweis. | NOT_STARTED | WB-S05 / CG-A01 |
| WB-EV-016 | WB-T12 | WB-AC-11 | PARTIAL_EVIDENCE_FOR_AC | MEDIUM | 5 | Lokaler Datenarbeitsbereich mit synthetischem Datensatz und drei Feldern ausgewählt; Vorschau zeigte lokale Auswahl; nach Rücksetzen 0 ausgewählte Datensätze; nichts exportiert; API-/Storage-Schreibvorgänge nicht vollständig instrumentiert. | Projektbericht Data Workspace read-only Preview/kein Export; WAF-07; bestehende HR-/MOCEF-Evidenz. | Unabhängige instrumentierte Netzwerk-/Storage-Prüfung (Baseline vs. HR-Aktionen; Session-/Local-Storage; Fehler/Retry); keine externe Übertragung bestätigt. | NOT_STARTED | WB-S04 / WAF-07 |

## 3. Abdeckung der zwölf offiziellen Kriterien

| Official AC | Browser-Zuordnungen | Aktueller formaler Status |
| --- | --- | --- |
| `WB-AC-01` | `WB-T02` → `PARTIAL_EVIDENCE_FOR_AC` | `NOT_STARTED` |
| `WB-AC-02` | `WB-T03` → `PARTIAL_EVIDENCE_FOR_AC`; `WB-T04` → `PARTIAL_EVIDENCE_FOR_AC` | `NOT_STARTED` |
| `WB-AC-03` | `WB-T01` → `CONTEXTUAL_EVIDENCE`; `WB-T05` → `PARTIAL_EVIDENCE_FOR_AC` | `NOT_STARTED` |
| `WB-AC-04` | `WB-T07` → `PARTIAL_EVIDENCE_FOR_AC` | `NOT_STARTED` |
| `WB-AC-05` | `WB-T06` → `NOT_VERIFIED` (`SCREENREADER_TEST: NOT_RUN`) | `NOT_STARTED` |
| `WB-AC-06` | **keine Browser-Zuordnung** (keine unabhängige Semantikprüfung) | `NOT_STARTED` |
| `WB-AC-07` | `WB-T07` → `PARTIAL_EVIDENCE_FOR_AC`; `WB-T09` → `PARTIAL_EVIDENCE_FOR_AC` | `NOT_STARTED` |
| `WB-AC-08` | `WB-T08` → `NOT_VERIFIED` (`INDEPENDENT_RESPONSIVE: NOT_RUN`); `WB-T09` → `PARTIAL_EVIDENCE_FOR_AC` (DE/EN) | `NOT_STARTED` |
| `WB-AC-09` | **keine Browser-Zuordnung** (Zoom/Kontrast nicht gemessen) | `NOT_STARTED` |
| `WB-AC-10` | `WB-T02` → `CONTEXTUAL_EVIDENCE`; `WB-T10` → `PARTIAL_EVIDENCE_FOR_AC`; `WB-T11` → `PARTIAL_EVIDENCE_FOR_AC` | `NOT_STARTED` |
| `WB-AC-11` | `WB-T10` → `CONTEXTUAL_EVIDENCE`; `WB-T12` → `PARTIAL_EVIDENCE_FOR_AC` | `NOT_STARTED` |
| `WB-AC-12` | **keine Browser-Zuordnung** (Governance-/Dokumentenkriterium; Browserbericht stellt keinen formalen Abschluss fest) | `NOT_STARTED` |

**Zuordnungs-Zusammenfassung:** 16 Mapping-Zeilen; `PARTIAL_EVIDENCE_FOR_AC` 11, `CONTEXTUAL_EVIDENCE` 3, `NOT_VERIFIED` 2, `DIRECT_EVIDENCE_FOR_AC` 0; 9/12 ACs mit mindestens einer Browser-Beziehung; 3/12 ohne Browser-Mapping (`WB-AC-06`, `WB-AC-09`, `WB-AC-12`); **0/12 offiziell PASS**.

## 4. Evidence Traceability

```text
Browser-PDF WB-BROWSER-2026-12-31 (10 S.)
  → WB-T01 … WB-T12 (S. 3–5)
  → Beobachtungen / Screenshot-Verweise (S. 3–8)
  → bestehende Findings/Residuals (F05/WAF-02, WAF-03/WB-02, WAF-04, CG-A01, WAF-07)
  → neue Kandidaten (WB-EV-FOCUS-01, WB-EV-CONSOLE-01)
  → WB-Scope-Kandidaten / Owner-Entscheidungen (WB-OD-03/04/05/07; unverändert)
  → offizielle WB-AC-01..WB-AC-12 (12 / 0 PASS / 0 FAIL / 12 NOT_STARTED)
  → Evidence Gaps (HR_WAVE_B_EVIDENCE_GAP_REGISTER)
  → empfohlene nächste, separat freizupflichtende Testphasen
```

Maschinenlesbare vollständige Traceability-Felder (`evidenceId`, `sourceDocument`, `sourcePage`, `sourceType`, `testedProductRef`, `observation`, `linkedBrowserTest`, `linkedOfficialAcceptance`, `linkedScope`, `linkedFinding`, `confidence`, `limitations`) enthält [`HR_WAVE_B_BROWSER_TEST_MATRIX.json`](HR_WAVE_B_BROWSER_TEST_MATRIX.json).
