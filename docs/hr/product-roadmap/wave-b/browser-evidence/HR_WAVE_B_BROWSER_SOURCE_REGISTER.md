# HR Wave B — Browser Source Register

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

## 1. Primärquelle

| Feld | Wert |
| --- | --- |
| `sourceId` | `WB-BROWSER-2026-12-31` |
| Typ | Unabhängiger Browserbericht (PDF) |
| Titel | Mays Jobsearch — HR · Wave B im Browser |
| Berichtsdatum | 2026-12-31 |
| Umfang | 10 Seiten (A4, 595.276 × 841.89 pt) |
| Datei | `Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31.pdf` (600613 Bytes) |
| Verifizierter lokaler Pfad | `/home/dci-student/Downloads/Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31.pdf` |
| SHA-256 | `5e8fba34730964a998876cde9eeed51aad98dac956bd04c0261b59496c745dd2` |
| PDF-Prüfung | 10 Seiten, nicht verschlüsselt, Textlayer extrahierbar (`pdftotext -layout`) |
| Quellenstatus | `PRIMARY_SOURCE: availableInCommanderWorkspace=VERIFIED; contentIntegrity=VERIFIED; pagesExpected=10; pagesActual=10` |
| Git-Behandlung | PDF und Screenshots **nicht** im Repository; nur Text-Extrakt unter `/tmp/opencode/waveb-browser-evidence/report.txt`; keine Binärdateien/PII committed |

**Dateiname-Hinweis:** Der Auftrag nennt `Mays-Jobsearch-HR-Wave-B-Browserbericht-2026-12-31(1).pdf`. Im Arbeitskontext liegt die einzige vollständige Kopie ohne das Suffix `(1)`; Titel, Berichtsdatum, 10 Seiten und Teststand `a88c2f7` stimmen mit der Auftragsbeschreibung überein. Es wird keine Inhaltsdifferenz behauptet; der Pfad ist der oben registrierte lokale Pfad.

## 2. Getesteter Produktstand und Berichtsgrenzen

```yaml
product: Mays Jobsearch
previewVersion: 2.18.0
previewBranch: feature/jm-hr-ux-search-navigation-01
previewCommitShort: a88c2f7
```

- **Testart:** Unabhängige Desktop-Browser-Stichprobe; DE/EN; synthetische Daten; keine echten Bewerberdaten, kein Versand, kein Export.
- **Nicht ausgeführt:** vollständige Testsuite, manueller Screenreader, systematische Viewport-/Zoomprüfung, instrumentierte Netzwerk-/Speichermessung.
- **Git-/Matrix-Limitierung des Berichts:** Der im Bericht genannte Stand `b6b37aaf` war über den GitHub-Zugriff nicht auflösbar; der erreichbare Roadmap-Stand `c7a44cdc` wurde lesend betrachtet. Die exakte Zuordnung zu `WB-AC-01..WB-AC-12` konnte der Bericht nicht verifizieren; die Test-IDs bleiben Vorschlags-IDs. Die nachträgliche Zuordnung in [`HR_WAVE_B_ACCEPTANCE_EVIDENCE_MAPPING.md`](HR_WAVE_B_ACCEPTANCE_EVIDENCE_MAPPING.md) ist eine konservative Governance-Zuordnung anhand der lokalen offiziellen Matrix, keine Behauptung des Berichts.
- **Keine formale Abnahme:** Laut Bericht besteht kein formaler Wave-B- oder R05-Abschluss; `R05` bleibt `WAITING_FOR_OWNER` (0/42, `UNASSIGNED`).

## 3. Seitenkarte des Berichts

| Seite | Inhalt |
| ---: | --- |
| 1 | Kurzbewertung; Testart; 5 Stichproben bestanden, 5 teilweise, 2 nicht ausgeführt; keine formale Freigabe |
| 2 | Methodik; synthetische Daten; Desktop, DE/EN; Messgrenzen; Git-/Matrix-Limitierung |
| 3 | Testmatrix 1/3: `WB-T01`–`WB-T04` (Navigation, F05/Vorschau, Back-to-Top, Demo-Reset) |
| 4 | Testmatrix 2/3: `WB-T05`–`WB-T08` (Tastatur, Screenreader, Fokus, Responsive) |
| 5 | Testmatrix 3/3: `WB-T09`–`WB-T12` (DE/EN, Erklärbarkeit, Unsicherheiten, Governance/Isolation) |
| 6 | Befunde `B1`–`B4` (Empfehlungen, keine formale Fehlerklassifikation) |
| 7 | Usability/Seitentests; Suchbeispiele; Daten/Prozesse; Screenshot-Verweis |
| 8 | Sichtnachweise/Abbildungen (im PDF; nicht als Binärdatei in Git) |
| 9 | Empfohlene weitere Prüfungen (Matrixabgleich, mobile Sichtprüfung, Barrierefreiheit, technische Isolation, Befunde nachstellen, unabhängige Abnahme) |
| 10 | Quellen/offene Entscheidungen; Trennung Live-Beobachtung vs. Projektangaben; empfohlener nächster Schritt |

## 4. Source Classification (strikt getrennt)

| Klasse | Bedeutung in dieser Reconciliation |
| --- | --- |
| `DIRECT_BROWSER_OBSERVATION` | Konkrete Beobachtung im Browserbericht, nur für die dokumentierten Schritte (z. B. `WB-T01`–`WB-T12`, `B1`–`B4`). |
| `PROJECT_REPORTED_RESULT` | Vom Projekt berichtete frühere Ergebnisse (z. B. 404 HR-Tests, 124 Safety-Fälle, 7 MOCEF-Validierungen, Layout-/Such-/Responsive-Matrizen); nicht unabhängig neu ausgeführt, nicht widerlegt. |
| `INDEPENDENTLY_NOT_VERIFIED` | Vom unabhängigen Bericht nicht geprüfte Punkte (z. B. Screenreader, systematische Viewports, instrumentierte Netzwerk-/Storage-Prüfung, vollständige Testsuiten). |
| `RECOMMENDATION_ONLY` | Empfehlungen im Bericht (z. B. Seiten 6/9) ohne Autorisierungswirkung. |
| `OWNER_APPROVED_DECISION` | Bestehende Owner-Entscheidung `OD-HR-WAVE-B-SCOPE-01` (unverändert); keine neue Entscheidung durch diesen Bericht. |

## 5. Quellenintegrität und Verwendung

- **Verifiziert:** vollständiges 10-seitiges PDF gelesen; 12 Browser-Tests, 4 Befunde `B1`–`B4`, Teststand `a88c2f7`, Datum 31.12.2026 vorhanden.
- **Nicht behauptet:** Der Bericht ist keine vollständige Wave-B-Abnahme, keine R05-Prüfung, keine WCAG-Zertifizierung und keine Sicherheits-/Isolationszertifizierung.
- **Keine automatischen Statusänderungen:** Official AC bleiben `12 / 0 PASS / 0 FAIL / 12 NOT_STARTED`; F05 bleibt `LOW/OPEN`; Back-to-Top/Demo-Reset bleibt `OBSERVED_NOT_REPRODUCED`; `SCREENREADER_TEST: NOT_RUN`; `INDEPENDENT_RESPONSIVE: NOT_RUN`; `NETWORK_STORAGE_INSTRUMENTATION: NOT_RUN`.
