# JM-UX-JOB-DETAIL-POLISH-04 — Regression Coverage Matrix

Basis: 200 Tests über 10 Dateien (183 bestehend + 17 neu). Inventar per Testnamen, nicht per Behauptung.

| Gruppe | COVERED | PARTIALLY_COVERED | MISSING | Summe |
|---|---:|---:|---:|---:|
| JOB_DESCRIPTION_CONTRACT | 11 | 4 | 0 | 15 |
| BA_DETAIL_ENRICHMENT_CONTRACT | 13 | 6 | 1 | 20 |
| JOB_DETAIL_PRESENTATION_CONTRACT | 7 | 2 | 1 | 10 |
| **Gesamt** | **31** | **12** | **2** | **45** |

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
| JDC-11 | Datenqualitätsindikator | DescriptionQualityIndicator (19 Tests) | COVERED | — |
| JDC-12 | Ausführliche Hinweise im Detail | JobDetailDialog Qualitäts-Badge-Tests | COVERED | — |
| JDC-13 | Herkunft erhalten | „hands … with origin reloaded" | COVERED | — |
| JDC-14 | Unicode/Emoji/HTML-Sicherheit | JobDescriptionPreview.contract: Emoji/CJK/Entities | PARTIALLY_COVERED | **F-01**: Surrogat-Schnitt bei 200 UTF-16-Einheiten |
| JDC-15 | Originaldaten bei Übersetzung | RemainingCard: „passes the unchanged original job to ATS after translation" | COVERED | — |

## GROUP 2 — BA_DETAIL_ENRICHMENT_CONTRACT

| ID | Invariante | Status | Beleg / Limitierung |
|---|---|---|---|
| BA-01 | Kein Detailabruf durch Kartenrendering | COVERED | ArbeitsagenturDetailContract (2 Tests) |
| BA-02 | Auto-Nachladen bei fehlendem Text | COVERED | completeness/recovery |
| BA-03 | Kurztext während Nachladen | COVERED | „shows a loading indicator" |
| BA-04 | Kein Abruf bei vorhandenen Details | PARTIALLY_COVERED | Sufficient-Fall über Dialog, nicht als eigener Karten-Test |
| BA-05 | Bestehender Detail-Endpunkt | COVERED | Code unverändert + Mock-Assertions |
| BA-06 | Bestehende Apify-Integration | PARTIALLY_COVERED | `api/**`-Tests **nicht ausgeführt** |
| BA-07 | Cache-Vertrag | PARTIALLY_COVERED | serverseitig, nicht ausgeführt |
| BA-08 | Single-Flight-Vertrag | PARTIALLY_COVERED | serverseitig, nicht ausgeführt |
| BA-09 | Quoten-Vertrag | PARTIALLY_COVERED | Client-Meldung getestet, Serverpfad nicht ausgeführt |
| BA-10 | React StrictMode | **MISSING** | kein Test |
| BA-11 | Wiederverwendung gültiger Details | COVERED | „reuses loaded BA details when collapsing and expanding" |
| BA-12 | Providerfehler | COVERED | completeness + recovery |
| BA-13 | Kein unkontrollierter Retry | COVERED | „exactly once per open" |
| BA-14 | Kein BA-Abruf für Adzuna | COVERED | „ADZUNA … requests nothing" |
| BA-15 | Job-Isolation | COVERED | ArbeitsagenturDetailContract |
| BA-16 | Schutz vor verspäteten Antworten | COVERED | „ignores a late detail response" |
| BA-17 | ATS-Handoff | COVERED | origin reloaded |
| BA-18 | Anschreiben-Handoff | COVERED | „uses already loaded BA details for the letter" |
| BA-19 | Übersetzungs-Handoff | COVERED | „translates the reloaded description, not the teaser" |
| BA-20 | Consent-/Privacy-Invarianten | PARTIALLY_COVERED | keine neue Speicherung; `api/**`-Tests nicht ausgeführt |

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
