# HR Wave B — Responsive Test Plan (future, not executed)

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

## 1. Evidenztrennung

| Evidenzart | Status | Bedeutung |
| --- | --- | --- |
| Projektberichtete responsive Prüfung (DE/EN 12/12 je Preview; Layout L01–L18 18/18) | `PROJECT_REPORTED_RESULT` | Bestehende Projektangabe; nicht unabhängig neu ausgeführt, nicht gelöscht oder abgewertet. |
| Unabhängige Responsive-Prüfung im Browserbericht | `INDEPENDENT_RESPONSIVE_NOT_RUN` | Desktop-Stichprobe ohne kontrollierte Viewport-/Größenvariation; keine unabhängige Bestätigung. |
| Formale Wave-B-Akzeptanz | `NOT_STARTED` | Kein PASS/FAIL; `WB-AC-08` bleibt `NOT_STARTED`. |

## 2. Vorgesehene Matrix — 6 Viewports × DE/EN

| Viewport | DE | EN |
| ---: | --- | --- |
| 320 px | `NOT_RUN` | `NOT_RUN` |
| 390 px | `NOT_RUN` | `NOT_RUN` |
| 430 px | `NOT_RUN` | `NOT_RUN` |
| 768 px | `NOT_RUN` | `NOT_RUN` |
| 1024 px | `NOT_RUN` | `NOT_RUN` |
| 1440 px | `NOT_RUN` | `NOT_RUN` |

**Alle 12 Zellen sind `NOT_RUN`; keine automatische PASS-Vergabe.** Zusätzlich sind unterschiedliche Fensterhöhen und Zoomstufen (100 %, 200 %, ggf. 400 %) im Rahmen der späteren Prüfung zu dokumentieren; Zoom/Kontrast besitzt zusätzlich `WB-AC-09` und ist nicht durch Viewport-PASS abgedeckt.

## 3. Prüfschwerpunkte je Zelle

- Seitennavigation und mobile/kompakte Navigation; Fokusführung und Rückkehr.
- Kompakte Suchoberfläche, lange Suchergebnisse, Filter, Aufklapplimit, Hervorhebung, Stale-Hinweis.
- Dialoge und Bestätigungsflüsse; sichtbarer Fokus; keine Überdeckung blockierter Aktionen.
- Back-to-Top und Demo-Reset in mehreren Scrollpositionen (inkl. sichtbarem Demo-Reset, offene/geschlossene Module).
- Lange deutsche Beschriftungen und DE/EN-Konsistenz.
- Horizontales Overflow/Scrollpositionen; 44-px-Ziele; Lesbarkeit/Abstände soweit visuell prüfbar.

## 4. Vorgeschlagene Testschritte (später, nicht ausgeführt)

1. Für jeden Viewport DE/EN eine frische lokale Browser-/Preview-Sitzung mit synthetischen Daten öffnen; keine Produkt-/Build-Änderung.
2. Navigation, Suche, Filter, Ergebnisse, Dialoge, Prozess-/Datenbereiche und Demo-Reset je Zelle nach dem Schwerpunktprotokoll prüfen.
3. Overflow/Überdeckung/Fokus/Scrollpositionen mit Screenshot-/Protokollnachweis dokumentieren; keine PII; keine ungeprüfte Binärübernahme.
4. Back-to-Top/Demo-Reset gezielt in den in `HR_WAVE_B_FINDING_RECONCILIATION.md` beschriebenen Bedingungen prüfen; kein Defekt ohne Reproduktion.
5. Ergebnis je Zelle als `PASS_STICHPROBE`/`PARTIAL`/`NOT_RUN` oder Abweichung dokumentieren; formale `WB-AC`-Status bleiben `NOT_STARTED`, bis eine separate Abnahmeentscheidung vorliegt.
