# HR Wave B — Responsive & UX Results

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

## 1. Matrix 6 Viewports × DE/EN

| Viewport | Sprache | Ergebnis | Overflow | Fokus | F05 Label (Vorschau) | Back-to-Top | Demo-Reset | Dialog |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| 320 px | DE | **PASS** | False | visible (3px solid) | Schreibgeschützte Stellenbeschreibungs-Vorschau / Bearbeitbare Vorschau; previewControls=0 | 34 | True | True |
| 390 px | DE | **PASS** | False | visible (3px solid) | Schreibgeschützte Stellenbeschreibungs-Vorschau / Bearbeitbare Vorschau; previewControls=0 | 30 | True | True |
| 430 px | DE | **PASS** | False | visible (3px solid) | Schreibgeschützte Stellenbeschreibungs-Vorschau / Bearbeitbare Vorschau; previewControls=0 | 30 | True | True |
| 768 px | DE | **PASS** | False | visible (3px solid) | Schreibgeschützte Stellenbeschreibungs-Vorschau / Bearbeitbare Vorschau; previewControls=0 | 49 | True | True |
| 1024 px | DE | **PASS** | False | visible (3px solid) | Schreibgeschützte Stellenbeschreibungs-Vorschau / Bearbeitbare Vorschau; previewControls=0 | 52 | True | True |
| 1440 px | DE | **PASS** | False | visible (3px solid) | Schreibgeschützte Stellenbeschreibungs-Vorschau / Bearbeitbare Vorschau; previewControls=0 | 63 | True | True |
| 320 px | EN | **PASS** | False | visible (3px solid) | Read-only job description preview / Editable preview; previewControls=0 | 34 | True | True |
| 390 px | EN | **PASS** | False | visible (3px solid) | Read-only job description preview / Editable preview; previewControls=0 | 30 | True | True |
| 430 px | EN | **PASS** | False | visible (3px solid) | Read-only job description preview / Editable preview; previewControls=0 | 30 | True | True |
| 768 px | EN | **PASS** | False | visible (3px solid) | Read-only job description preview / Editable preview; previewControls=0 | 49 | True | True |
| 1024 px | EN | **PASS** | False | visible (3px solid) | Read-only job description preview / Editable preview; previewControls=0 | 52 | True | True |
| 1440 px | EN | **PASS** | False | visible (3px solid) | Read-only job description preview / Editable preview; previewControls=0 | 63 | True | True |

**TB-Summe:** `TB_VIEWPORT_LANGUAGE_CELLS: 12` · `TB_PASS: 12` · `TB_FAIL: 0` · `TB_PARTIAL: 0` · `TB_NOT_RUN: 0` · `TB_BLOCKED: 0`.

## 2. Geprüfte Felder je Zelle

- **ViewportHeight:** 900 px je Zelle; **ViewportWidth:** 320/390/430/768/1024/1440 px; **Language:** DE/EN; **Produkt-SHA:** `a88c2f7` (Footer verifiziert).
- **Navigation:** alle HR-Module (Übersicht, Recruiting, Prozessmanagement, HR-Intelligenz, Kommunikation, Datenaustausch, Einstellungen-Platzhalter) erreichbar; mobile Section-Auswahl bei <768 px bedient.
- **Search:** Treffer „Onboarding“ mit Ergebnis und Nulltreffer `xyzzy-waveb-927` (0 Ergebnisse); Summary/Trefferzahl sichtbar.
- **Filters:** Bereichs-/Safety-Filterpanel sichtbar und bedienbar; Safety-Filter vorhanden/aria-pressed geprüft.
- **Dialogs:** Kommunikations-Reset-Dialog öffnet und schließt per Escape; F05-Bestätigungsdialog (New Work) öffnet/schließt per Escape.
- **F05:** Quellfelder editierbar; Vorschau schreibgeschützt (`previewControls=0`); Label-Mismatch in allen 12 Zellen reproduziert (`Schreibgeschützte …` vs. `Bearbeitbare Vorschau` / „Read-only …“ vs. „Editable preview“); keine Änderung, F05 bleibt `LOW/OPEN`.
- **Back-to-Top:** sichtbar/fokussierbar, per Enter aktiviert; Scrollposition springt nach oben (z. B. 1440 px DE 2840→63; 390 px DE 3567→30).
- **Demo-Reset:** Aktivität „Als erledigt markieren“ → Badge „Abgeschlossen“; nach „Demo zurücksetzen“ → Badge „Ausstehend“ in allen Zellen.
- **HorizontalOverflow:** `false` in allen geprüften Modulen und Zellen.
- **FocusVisibility:** Fokusindikator nach Tab sichtbar (3 px solid; Übersicht/DOM).

## 3. Back-to-Top-/Demo-Reset-Zusatzprüfung (B3, Reproduktionsbedingungen)

- **Durchgeführt:** 320, 390, 430, 768, 1024, 1440 px; jeweils Höhe 500 px; Übersicht und lange Recruiting-Ansicht mit synthetischem Job; Scrollpositionen oben/Mitte/unten; sichtbarer Demo-Reset sofern in Viewport; Back-to-Top-Rect/Hit-Test; effektive 200 %/400 %-Reflow-Breiten (720/360 px, 500 px Höhe).
- **Ergebnis:** `BACK_TO_TOP_DEFECT: NOT_REPRODUCED`; keine Überdeckung und keine blockierte Back-to-Top-/Demo-Reset-Aktion in den getesteten Bedingungen gefunden; Back-to-Top per Enter funktional (z. B. 1440 px 2840→63, 320 px 3881→34).
- **Beobachtung (nicht als Defekt klassifiziert):** Beim effektiven 400 %-Proxy (CSS 360 px) am absoluten Seitenende lag der sticky Back-to-Top-Anchor außerhalb des Viewports oberhalb (y≈−52), weil der HR-Shell-Bereich vor dem globalen Footer endete; keine Überdeckung mit Demo-Reset, keine blockierte Aktion. `OBSERVED_NOT_REPRODUCED` bleibt; `OD-HR-07` bleibt `PENDING_OWNER`; keine Layoutänderung.
- **Screenshot:** [`screenshots/backtotop-1440x500-recruiting-bottom.png`](screenshots/backtotop-1440x500-recruiting-bottom.png).

## 4. Details

- [`HR_WAVE_B_RESPONSIVE_RESULTS.json`](HR_WAVE_B_RESPONSIVE_RESULTS.json) (inkl. aller Zellwerte und Back-to-Top-Extra).
- F05 bleibt `LOW/OPEN`; Back-to-Top/Demo-Reset `OBSERVED_NOT_REPRODUCED`; formale WB-AC bleiben `NOT_STARTED`.
