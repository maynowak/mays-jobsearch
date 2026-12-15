# JM-UX-JOB-DETAIL-POLISH-04 — Regression Coverage Matrix

Basis: 200 Tests über 10 Dateien (183 bestehend + 17 neu). Inventar per Testnamen, nicht per Behauptung.

| Gruppe | COVERED | PARTIALLY_COVERED | MISSING | Summe |
|---|---:|---:|---:|---:|
| JOB_DESCRIPTION_CONTRACT | 11 | 4 | 0 | 15 |
| BA_DETAIL_ENRICHMENT_CONTRACT | 19 | 1 | 0 | 20 |
| JOB_DETAIL_PRESENTATION_CONTRACT | 7 | 2 | 1 | 10 |
| **Gesamt** | **37** | **7** | **1** | **45** |

## GROUP 1 — JOB_DESCRIPTION_CONTRACT

| ID | Invariante | Testdatei | Status | Limitierung |
|---|---|---|---|---|
| JDC-01 | Provider-Kurzbeschreibung / Karten-Preview | MatchCard: „shows a short plain-text preview collapsed by default" | COVERED | — |
| JDC-02 | Long Description im Dialog | JobDetailDialog.completeness: „auto-loads … start, middle and end" | COVERED | — |
| JDC-03 | Kompakte Kartenansicht | RemainingCard/MatchCard Preview-Tests | COVERED | — |
| JDC-04 | Preview-Fallback | MatchCard: „exactly one no-description hint … no preview" | PARTIALLY_COVERED | nur Leerfall, nicht „unbekannt" |
| JDC-05 | Unveränderte Originalbeschreibung | JobDescriptionPreview.contract (Frozen-Job) | PARTIALLY_COVERED | Datei meldet 12 Tests, Namensliste im Inventar unvollständig |
| JDC-06 | Preview-Ellipse ≠ Provider-Kürzung | JobDescriptionPreview.contract | PARTIALLY_COVERED | dito |
| JDC-07 | HTML/Plaintext ≠ Short/Long | JobDescriptionPreview.contract: „HTML and plaintext variants … same preview" | COVERED | — |
| JDC-08 | Keine erfundenen Beschreibungen | JobDetailDialog.completeness: „instead of inventing text" | COVERED | — |
| JDC-09 | Grid/List-Parität | DescriptionQualityIndicator: „layout-agnostic" + Results Grid/List | COVERED | — |
| JDC-10 | MatchCard/RemainingCard-Parität | identische Indikator-Tests in beiden Dateien | COVERED | — |
| JDC-11 | Datenqualitätsindikator | DescriptionQualityIndicator (19 Tests) + F-02-Regressionen | PARTIALLY_COVERED | Randfall: leerer Text + Provider-Urteil → Karte zeigt Indikator, Dialog `unknown` |
| JDC-12 | Ausführliche Hinweise im Detail | JobDetailDialog Qualitäts-Badge-Tests | COVERED | — |
| JDC-13 | Herkunft erhalten | „hands … with origin reloaded" | COVERED | — |
| JDC-14 | Unicode/Emoji/HTML-Sicherheit | JobDescriptionPreview.contract + MatchCard/RemainingCard Boundary-Test | **COVERED** | Rest: ein bereits im Quelltext vorhandenes Lone-Surrogat wird durchgereicht |
| JDC-15 | Originaldaten bei Übersetzung | RemainingCard: „passes the unchanged original job to ATS after translation" | COVERED | — |

## GROUP 2 — BA_DETAIL_ENRICHMENT_CONTRACT

| ID | Invariante | Status | Beleg / Limitierung |
|---|---|---|---|
| BA-01 | Kein Detailabruf durch Kartenrendering | COVERED | ArbeitsagenturDetailContract (2 Tests) |
| BA-02 | Auto-Nachladen bei fehlendem Text | COVERED | completeness/recovery |
| BA-03 | Kurztext während Nachladen | COVERED | „shows a loading indicator" |
| BA-04 | Kein Abruf bei vorhandenen Details | PARTIALLY_COVERED | Sufficient-Fall über Dialog, nicht als eigener Karten-Test |
| BA-05 | Bestehender Detail-Endpunkt | COVERED | Code unverändert + Mock-Assertions |
| BA-06 | Bestehende Apify-Integration | **COVERED** | `tests/api/apify-actor` + `apify-client` ausgeführt (52 Tests gesamt) |
| BA-07 | Cache-Vertrag | **COVERED** | `tests/api/detail-enrich` + `job-details` ausgeführt |
| BA-08 | Single-Flight-Vertrag | **COVERED** | `tests/api/detail-enrich` ausgeführt |
| BA-09 | Quoten-Vertrag | **COVERED** | `tests/api/ip-quota` + Client-Meldung |
| BA-10 | React StrictMode | **COVERED** | `JobDetailDialog.strictmode.test.tsx` (2 Tests: genau ein Request, zweiter Mount erneut genau ein Request) |
| BA-11 | Wiederverwendung gültiger Details | COVERED | „reuses loaded BA details when collapsing and expanding" |
| BA-12 | Providerfehler | COVERED | completeness + recovery |
| BA-13 | Kein unkontrollierter Retry | COVERED | „exactly once per open" |
| BA-14 | Kein BA-Abruf für Adzuna | COVERED | „ADZUNA … requests nothing" |
| BA-15 | Job-Isolation | COVERED | ArbeitsagenturDetailContract |
| BA-16 | Schutz vor verspäteten Antworten | COVERED | „ignores a late detail response" |
| BA-17 | ATS-Handoff | COVERED | origin reloaded |
| BA-18 | Anschreiben-Handoff | COVERED | „uses already loaded BA details for the letter" |
| BA-19 | Übersetzungs-Handoff | COVERED | „translates the reloaded description, not the teaser" |
| BA-20 | Consent-/Privacy-Invarianten | **COVERED** | keine neue Speicherung; `job-details`-Test prüft die Antwortfläche |

## GROUP 3 — JOB_DETAIL_PRESENTATION_CONTRACT

| ID | Invariante | Status | Beleg / Limitierung |
|---|---|---|---|
| JDP-01 | Kompakte Karten | COVERED | Karten-Tests + Harness |
| JDP-02 | Keine großen Dauerwarnungen | COVERED | „keeps the in-card hint quiet" |
| JDP-03 | Modernisierter Dialog | COVERED | Header-/Metadaten-Tests |
| JDP-04 | Scrollbare Langbeschreibung | PARTIALLY_COVERED | Aktionsleiste getestet, Scrollfläche nicht layoutgeprüft |
| JDP-05 | Header/Footer ohne Überlagerung | PARTIALLY_COVERED | keine Layout-Assertion |
| JDP-06 | Mobile Aktionen erreichbar | **MISSING** | Interaktionsblock **nicht ausgeführt** (Guard blockiert, Harness rot) |
| JDP-07 | Kein horizontaler Overflow | COVERED | Harness 12/12, 0 px |
| JDP-08 | Fokus/Tastatur | COVERED | Results-Fokusfalle, Escape + Fokus-Rückgabe |
| JDP-09 | Status nicht nur farblich | COVERED | aria-label-Tests |
| JDP-10 | Responsive Matrix | COVERED | Harness 12 Kombinationen |

## Annahme A1
Die Invarianten-IDs (JDC/BA/JDP) existieren **nicht** im Repository; sie wurden aus der Missionsvorgabe und dem QA-Plan abgeleitet.


## Nachtrag — Abschlussrunde

| Änderung | Grund |
|---|---|
| BA-10 MISSING → COVERED | `JobDetailDialog.strictmode.test.tsx` ergänzt (2 Tests) |
| BA-06/07/08/09/20 PARTIAL → COVERED | Backend-Tests **ausgeführt**: `job-details`, `detail-enrich`, `apify-actor`, `apify-client`, `ip-quota` — 52/52 |
| JDC-11 COVERED → PARTIAL | neuer Produktbefund **F-02** |
| JDP-06 bleibt MISSING | Browser-Interaktionsstrecke kann ohne F-02-Korrektur nicht deterministisch grün laufen |

### F-02 (Produktbefund, offen)
`MatchCard.tsx:107` und `RemainingCard.tsx` bilden `jobDescription = description || descriptionPlain` und übergeben das an `analyzeDescriptionEnding`. Bei HTML-Beschreibungen endet der untersuchte String auf `</p>`; das Textende wird nicht erkannt, der Indikator bleibt aus. Erwartet wäre die Bewertung des **Klartexts** (wie in `atsJobHandoff` mit `descriptionPlain || description`).


## Nachtrag 3 — Korrekturrunde 2

- **F-02** war ein Messartefakt (veralteter Vite-Server Port 5189). Normalisierung dennoch explizit gemacht, 10 Regressionen.
- **F-01** behoben (codepoint-sicher), Boundary-Test aktiv.
- **Produktstand:** 233/233 Tests, `tsc` 0, `build` 0.
- **Browser:** D01,D02,D04,D05,D06,D07,D08,D10 PASS; **D03 FAIL**, **D09 FAIL** (CSS: `calc(100vw - 8px)` vs. 12 px Padding). **JDP-06 bleibt MISSING.**
- **Review:** unabhängig bestätigt; 2 MEDIUM (D09-CSS, Karte/Dialog-Diskrepanz bei leerem Text + Provider-Urteil), 4 LOW.
