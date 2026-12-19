# Keyword Product Fit Matrix — Produktbeweis, Seitenabdeckung und Statusdimensionen

**Task:** `JM-SEO-MARKETING-ORCHESTRA-D` · **Status:** `KEYWORD INTELLIGENCE CONSOLIDATED — DISCOVERY ONLY` · **Date:** 2026-12-19
**Repository:** `maynowak/mays-jobsearch` · **Main baseline:** `0bd562e791acbb6636cae9d5e194fe325c926dbe` · **Version:** `2.16.0`
**Target market/language:** Deutschland / Deutsch · **Release impact of this discovery:** `NONE` · **Target version:** `UNASSIGNED`

> **Boundary:** This is read-only discovery and local documentation only. No product code, public page, route, sitemap, IndexNow allowlist, workflow, security gate, ruleset, version, release or deployment was changed. No search, indexing, Google/Bing, IndexNow, AWS or paid service was invoked. Source volume/relevance figures are **`UNVERIFIED_ESTIMATE`**, not measured demand. Missing external data is **`NO_DATA` / `ACCESS_BLOCKED`**, never `0` and never `PASS`.

## 1. Zweck, Methode und Statusvokabular

Diese Matrix trennt für jeden der 55 Cluster sechs **unabhängige Dimensionen**:

1. `PRODUCT_SUPPORT` — im Code/Produkt belegte Funktion (nicht bloße Erwähnung)
2. `CONTENT_COVERAGE` — tatsächliche öffentliche Seitenabdeckung
3. `TECHNICAL_INDEXABILITY` — technische Indexierbarkeit/Route/Sitemap/Allowlist (nicht Suchmaschinen-Index)
4. `SEARCH_ENGINE_INDEX_STATUS` — Google/Bing-Indexstatus (`ACCESS_BLOCKED` / nicht verifiziert, nie aus technischem PASS abgeleitet)
5. `DEMAND_EVIDENCE` — gemessene Nachfrage (`ACCESS_BLOCKED` / `NO_DATA`; Source-Schätzwerte sind separat `UNVERIFIED_ESTIMATE`)
6. `IMPLEMENTATION_PRIORITY` — `EXISTING_SUFFICIENT`, `P0`, `P1`, `P2_DEFERRED`, `OUT_OF_SCOPE`

**Statuswerte:** `VERIFIED`, `PARTIAL`, `NOT_DEMONSTRATED`, `NO_DATA`, `ACCESS_BLOCKED`, `NOT_APPLICABLE`. Ein fehlender Beleg wird nie zu `PASS`. Die Begutachtung ist read-only/statisch; Live-Stellenabdeckung, Live-Suche, Suchmaschinenindex und Rangdaten wurden nicht ausgeführt bzw. sind nicht verfügbar.

Quellen: `scripts`/`api`/`src`/`public`/`tests` des Worktrees auf Main `0bd562e791acbb6636cae9d5e194fe325c926dbe`; insbesondere `api/_lib/filter.mjs`, `api/jobs.mjs`, `api/_lib/sources/**`, `api/_lib/searchStrategy.mjs`, `src/components/SearchForm.tsx`, `src/components/Results.tsx`, `public/**`, `public/sitemap.xml`, `public/robots.txt`, `scripts/seo/**`, `tests/seo/**`, `tests/api/**`, `src/productPages.test.ts`, `src/seoPilotPages.test.ts`, `src/metadataQuality.test.ts`, `src/seoMetadata.test.ts`.

### 1.1 Search-Engine-Index-Evidenz (Bing Owner Evidence vs. per-URL-Status)

- **Per-URL-Indexstatus:** Für alle 19 aktuellen URLs und zukünftige Kandidaten-URLs bleibt der Google-/Bing-Indexstatus `NOT_VERIFIED / ACCESS_BLOCKED`; keine Indexzahlen, kein `PASS` aus technischer Indexierbarkeit, Sitemap, HTTP 200, IndexNow oder Owner-Beobachtungen. Google Search Console ist `ACCESS_BLOCKED / NO_DATA`.
- **Bing Owner-Evidenz (historisch, präzise Scope):** Am `2026-12-09 08:47 MEZ` waren 9 eingereichte URLs in Bing Webmaster sichtbar (Source Self, Workflow `48254906381`, HTTP 200; `OWNER_REPORTED`, kollektive Beobachtung, keine per-URL-Bestätigung, kein Screenshot). Am `2026-12-12 13:07 CET` wurde ein Bing Live-Re-Test auf Production 2.12.3 (`c9c72292`) als PASS / `LIVE_INDEXABLE TRUE` / 0 SEO-GEO-Probleme / Meta-Description-Warnung behoben / OpenGraph erkannt dokumentiert (`OWNER_VERIFIED`, screenshot-verifiziert). Das ist Live-Indexierbarkeit, **keine bestätigte Indexierung**; regulärer Crawl `NOT_VERIFIED`, Indexierung `NOT_VERIFIED`. Es gibt keinen aktualisierten 19-URL-Index-Baseline.
- **Belegstellen:** `docs/marketing/SEO-KPI-MATRIX.md` Zeilen 18, 30–31; `docs/marketing/SEO-INDEXING-STATUS.md` Zeilen 11–35; `docs/marketing/SEO-ANALYTICS-BASELINE.md`; `docs/marketing/seo-analytics-baseline-snapshot.json`; `keyword-intelligence.json` `searchEngineIndexEvidence`.

## 2. Tatsächlich implementierte und exponierte Suchfunktionen


| Funktion / Filter | Client-Exposition | Server-/Quellenverhalten | Status / Caveat |
| --- | --- | --- | --- |
| Skills / Target Role | Manuelle Felder `#skills`, `#targetRole`; CV-Tab kann Profil befüllen (`SearchForm.tsx`) | Token-/Substring-Suche gegen Titel/Tags/Beschreibung; Zielrollen als Keywords/Titel-Tags (`filter.mjs`, `searchStrategy.mjs`) | VERIFIED — nur Keyword-/Textsuche; keine Semantik/Synonyme/Stemming |
| Ort (Stadt/PLZ) | Stadt-Eingabe mit OpenPLZ-Autocomplete (`SearchForm.tsx`, `useCityAutocomplete.ts`) | Location-Substring; bei Radius > 0 Geocoding via Nominatim; ohne Radius wird Stadt nicht an Quellen übergeben | VERIFIED/best-effort — rohe PLZ ohne Autocomplete-Auswahl unzuverlässig; Remote-Jobs passieren Ortsfilter |
| Umkreis / Radius | Select 5/10/25/50/100 km, „Entfernung egal“; Auto-5 km bei Stadteingabe | Geocoding + lat/lon/radius nur im Apify-Input; `applySearchFilters` ignoriert `radiusKm` lokal; `haversineKm` ohne Produktionsaufrufer | PARTIAL / SOURCE_DEPENDENT — keine erzwungene Distanzfilterung; keine GPS-Ortung |
| Arbeitsmodell | Checkboxen Remote / Hybrid / Vor Ort (`SearchForm.tsx`) | Heuristik `deriveWorkMode`: Provider-Metadaten → Remote-Flag → Textmarker → Hybrid → Vor-Ort-Marker → Default onsite | PARTIAL / SOURCE_DEPENDENT — kein exakter 100 %-Homeoffice-Nachweis; generisches „Homeoffice“ allein ist kein Remote-Marker |
| Arbeitszeit | Checkboxen Vollzeit / Teilzeit; Default `full_time`; letzte Option nicht abwählbar | Aliase `full_time`/`part_time`; Jobs ohne `jobTypes` passieren jeden Filter | PARTIAL / best-effort — BA-Jobs ohne `jobTypes`; Standardfilter kann Teilzeit ohne Umschalten ausschließen |
| KI-Matching | Button „Mit KI bewerten“ `/api/match` | Max. 10 Jobs bewertet, Top 5 mit Begründung/Vorbereitungsfrage; BA-Detailanreicherung best-effort | VERIFIED — optional, nicht Job-Filter |
| Bewerbungen / CV / ATS | Dashboard, CV-Import/Editor/Templates/PDF-Export, ATS-Analyse | Bestehende Produktfunktionen (Session/Konto/Consent-Grenzen), nicht Teil der Jobsuche-Filter | VERIFIED — nicht mit Jobsuche-Filtern verwechseln |
| Job-Detailmetadaten | Anzeige von Jobtyp, Vertragsart, Gehalt, Startdatum im Dialog | Nur sichtbar, wenn Quelle Felder liefert; keine Filterung nach Vertragsart, Gehalt, Startdatum oder Sprache | DISPLAY-ONLY / SOURCE_DEPENDENT — keine strukturierte Filterbehauptung |


### 2.1 Quellen-/Adapter-Feldmatrix (Kurzfassung)

| Quelle / Adapter | Gast-Zugriff | Ort / Remote | Jobtyp / Vertrag | Weitere Felder / Caveat |
| --- | --- | --- | --- | --- |
| `arbeitnow` | ja (direkt) | `location[]`, `remote` | `jobTypes` falls vorhanden | Tags, Beschreibung, Sprache; Standardquelle; 40er-Cap |
| `arbeitsagentur` via Apify | ja (explizite Ausnahme) | Ort, `remote` | `contractType` (kein `jobTypes`) | Gehalt/Startdatum nur Anzeige; benötigt Token + Flag; Detailanreicherung best-effort |
| `adzuna` | ja | Ort/Areas; remote nur per Text | `jobTypes` aus `contract_time` | Gehalt; benötigt App-Key; 40er-Cap |
| `greenhouse` | ja | Ort/Offices, remote per Text | `jobTypes` aus `employment_type` | Department/Tags; benötigt Board-Konfiguration |
| Öffentliche ATS (`lever`, `ashby`, `workable`, `recruitee`, `personio`) | ja via Prefix | Ort/Remote unterschiedlich | Commitment/Employment-Type je Adapter | Felder je Adapter unterschiedlich; `recruitee` ohne Beschreibung/Sprache fest „en“; `personio` mit Browser-`DOMParser` im Serverpfad als Risiko markiert; keine generelle Verfügbarkeitszusage |
| `jobspipe`, `theirstack` | **nein** (Guest-Policy blockiert) | — | — | Nur bei erlaubten Paid-/internen Quellen; nicht Teil der öffentlichen Guest-Suche |

**Recherche-/Recall-Grenzen:** Pro Quelle typischerweise 40 Jobs, Suchpool maximal 50 Kandidaten (`searchStrategy.mjs`); Guest-Quellen sind konfigurationsabhängig (Arbeitnow default; Arbeitsagentur zusätzlich Token/Flag; Greenhouse/Adzuna/Public-ATS benötigen Konfiguration). Daher sind keine „alle Jobs“-, Marktgrößen-, Verfügbarkeits- oder Abdeckungsaussagen zulässig.

### 2.2 Explizit nicht belegte Filter / Produktgrenzen

**Nicht als Filter belegt:** Minijob, Nebenjob, Werkstudent, Ausbildung 2027/Duales Studium, 4-Tage-Woche, Quereinsteiger, Jobs ohne Ausbildung, Absolventen/Trainee, Führungskräfte/Management (nur Quellen-Tags bei einzelnen Adaptern, nicht filterbar), Jobs für Rentner, Schülerjob ab 15/16, englischsprachige Jobs (nur Spracherkennung/Übersetzung, kein Sprachfilter), Firmenwagen, Workation, Benefits, Pflege/Gesundheitswesen, Erzieher/Sozialpädagoge, Vertrieb/Sales, Marketing, Handwerk/Elektriker/SHK, Logistik/Lagerhelfer/Fahrer, Gastronomie/Hotel, Green Jobs, Startup Jobs (Sektor-/Berufsfeld nicht als Facette; Keyword-Suche nur; Coverage unbekannt), allgemeiner öffentlicher Dienst (nur IT-spezifische Seite), 100 % Homeoffice exakt, GPS/„in der Nähe“, Vertragsart, Gehalt, Startdatum, Hund erlaubt, Ausbildung/Duales Studium.

**Klarstellungen:** Praktikum ist nur als Anzeige-Label vorhanden, wenn eine Quelle `internship` liefert; befristet/Saisonarbeit nur als Anzeige-Vertragsart; Quereinsteiger/Wiedereinsteiger nur als CV-bezogene Zielgruppe auf `/lebenslauf-analyse`, nicht als Jobsuche-Filter. Diese Punkte dürfen in Content nicht als Filter oder Verfügbarkeitsversprechen erscheinen.

**Testreferenz Ortsfilter/Radius (Präzisierung):** `tests/api/sources-registry.test.mjs:193–203` dokumentiert, dass eine Stadt ohne Radius keinen Geo-Filter an die Quellen liefert (ohne Radius identisch zu keiner Stadt im Quellkontext); bei gesetztem Radius bleibt der lokale Ortsfilter bestehen und die Geo-Unterstützung ist quellenabhängig/best-effort. Daraus folgen keine GPS-, exakte Distanz- oder Nähe-Ranking-Behauptungen.

## 3. Bestehende öffentliche URLs (19 indexierbare Seiten)

Die aktuelle technische Basis umfasst 19 URLs (landing, 5 Produktseiten, 6 IT-Berufsfelder, 4 Regionen, 3 Rechtsseiten). Alle sind statische, selbst-kanonische Seiten mit einer H1 und sind im Sitemap/Allowlist-Vertrag; `/search`, `/profil`, `/cv-builder/workspace` und Auth-/App-Routen bleiben `X-Robots-Tag: noindex, nofollow` und sind nicht im Sitemap/IndexNow-Allowlist.

| URL | `<title>` (Kurz) | H1 | Funktion / Intent |
| --- | --- | --- | --- |
| `/` | KI-gestützte Jobsuche & Job Matching \| May's Job Matcher | Finde Jobs, die wirklich zu dir passen. | Brand/Landing, Produktübersicht |
| `/ki-jobsuche` | KI-Jobsuche mit Passungsvergleich \| May’s Job Matcher | KI-Jobsuche, die zu deiner Erfahrung passt. | Öffentliche Suche + optionales KI-Matching; P0-Erweiterungsseite |
| `/job-matching` | Job Matcher: Stellenprofil vergleichen \| May’s Job Matcher | Job Matching, das den Vergleich nachvollziehbar macht. | Matching-Erklärung, Grenzen, Top-5-Begründung |
| `/bewerbungsverwaltung` | Bewerbungen verwalten: Status, Fristen \| May’s Job Matcher | Bewerbungen verwalten: Status, Fristen und Unterlagen im Blick. | Bewerbungs-Workspace; Session/Pilot-Grenzen |
| `/lebenslauf-analyse` | Lebenslauf analysieren und bearbeiten \| May’s Job Matcher | Lebenslauf analysieren und strukturiert bearbeiten. | CV-Import/Editor/Templates; keine allgemeine KI-Optimierung |
| `/ats-analyse` | ATS-Analyse: Anforderungen prüfen \| May’s Job Matcher | ATS-Analyse: Anforderungen einer Stelle mit deinem Profil abgleichen. | ATS-orientierte Anforderungsanalyse, Grenzen |
| `/berufsfelder/softwareentwicklung`, `/cloud-engineering`, `/it-administration`, `/devops`, `/it-security`, `/it-oeffentlicher-dienst` | jeweils IT-Rollen-Titel | jeweils IT-Rollen-H1 | 6 statische IT-Rollen-Orientierungsseiten; keine Stellenlisten, keine Gehalts-/Verfügbarkeitsversprechen |
| `/regionen/rhein-main`, `/frankfurt-am-main`, `/darmstadt`, `/mainz` | jeweils Regionaltitel | jeweils Regional-H1 | 4 statische Regional-Orientierungsseiten; ausdrücklich keine Verfügbarkeits-/Gehaltsgarantie; Unterseiten wie Umkreis/Pendelwege |
| `/datenschutz`, `/impressum`, `/datenschutzprinzipien` | Rechts-/Prinzipientitel | Rechts-/Prinzipien-H1 | Rechtliche/Transparenzseiten |

Die Seiten sind script-frei (statisches HTML) und enthalten keine JobPosting-, Gehalts-, Prozent- oder Verfügbarkeitszahlen; bestehende Tests erzwingen Metadaten, Sitemap-/Robots-Vertrag und Claim-Grenzen (`src/productPages.test.ts`, `src/seoPilotPages.test.ts`, `src/metadataQuality.test.ts`, `src/seoMetadata.test.ts`, `src/seoHttpDelivery.test.ts`). Region-/Rollenlinks führen auf `/search` ohne vorbefüllte Query.

## 4. Vollständige 55-Cluster-Produktfit-Matrix


### 4.1 Produktbezogene Cluster (12)

| Cluster | Kanonisch | PRODUCT_SUPPORT | CONTENT_COVERAGE | TECHNICAL_INDEXABILITY | SEARCH_ENGINE_INDEX_STATUS | DEMAND_EVIDENCE | IMPLEMENTATION_PRIORITY | Action | Ziel / Empfehlung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CL-01 | May’s Job Matcher | VERIFIED | VERIFIED | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | EXISTING_SUFFICIENT | EXISTING_PAGE_SUFFICIENT | https://www.mays-job-matcher.app/ |
| CL-02 | KI Jobsuche | VERIFIED | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P0 | EXISTING_PAGE_EXPANSION | /ki-jobsuche |
| CL-03 | Job Matcher | VERIFIED | VERIFIED | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | EXISTING_SUFFICIENT | EXISTING_PAGE_SUFFICIENT | /job-matching |
| CL-04 | Bewerbungen verwalten | VERIFIED | VERIFIED | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | EXISTING_SUFFICIENT | EXISTING_PAGE_SUFFICIENT | /bewerbungsverwaltung |
| CL-05 | Lebenslauf analysieren | VERIFIED | VERIFIED | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | EXISTING_SUFFICIENT | EXISTING_PAGE_SUFFICIENT | /lebenslauf-analyse |
| CL-06 | Lebenslauf mit KI optimieren | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — (ATS-related sub-intent only on /ats-analyse) |
| CL-07 | ATS Lebenslauf Check | VERIFIED | VERIFIED | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | EXISTING_SUFFICIENT | EXISTING_PAGE_SUFFICIENT | /ats-analyse |
| CL-08 | Bewerbung mit ChatGPT | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | P2_DEFERRED | NEW_PAGE_CANDIDATE | — (later /mocef or section; not in 19-page sitemap) |
| CL-09 | Datenschutz bei KI-Bewerbungen | VERIFIED | VERIFIED | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | EXISTING_SUFFICIENT | EXISTING_PAGE_SUFFICIENT | /datenschutzprinzipien |
| CL-10 | Lebenslauf Vorlage | PARTIAL | PARTIAL | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — (existing /lebenslauf-analyse remains scoped) |
| CL-11 | Bewerbung öffentlicher Dienst | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-12 | IT Jobs finden | PARTIAL | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P1 | EXISTING_PAGE_EXPANSION | /berufsfelder/softwareentwicklung + /berufsfelder/cloud-engineering + /berufsfelder/it-administration + /berufsfelder/devops + /berufsfelder/it-security + /berufsfelder/it-oeffentlicher-dienst |

### 4.2 Breite Jobbörsen-Headterms — außerhalb Scope (1)

| Cluster | Kanonisch | PRODUCT_SUPPORT | CONTENT_COVERAGE | TECHNICAL_INDEXABILITY | SEARCH_ENGINE_INDEX_STATUS | DEMAND_EVIDENCE | IMPLEMENTATION_PRIORITY | Action | Ziel / Empfehlung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CL-13 | Stellenangebote / Jobbörse / Stellenmarkt (broad headterms) | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |

### 4.3 Lokale Nähe/Umkreis — partiell (1)

| Cluster | Kanonisch | PRODUCT_SUPPORT | CONTENT_COVERAGE | TECHNICAL_INDEXABILITY | SEARCH_ENGINE_INDEX_STATUS | DEMAND_EVIDENCE | IMPLEMENTATION_PRIORITY | Action | Ziel / Empfehlung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CL-14 | Jobs in der Nähe | PARTIAL | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P1 | EXISTING_PAGE_EXPANSION | /regionen/rhein-main + /regionen/frankfurt-am-main + /regionen/darmstadt + /regionen/mainz + /ki-jobsuche |

### 4.4 Wettbewerber-Marken — außerhalb Scope (6)

| Cluster | Kanonisch | PRODUCT_SUPPORT | CONTENT_COVERAGE | TECHNICAL_INDEXABILITY | SEARCH_ENGINE_INDEX_STATUS | DEMAND_EVIDENCE | IMPLEMENTATION_PRIORITY | Action | Ziel / Empfehlung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OOS-01 | Arbeitsagentur Jobbörse | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |
| OOS-02 | Indeed Jobs | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |
| OOS-03 | StepStone Stellenangebote | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |
| OOS-04 | LinkedIn Jobs | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |
| OOS-05 | XING Stellenmarkt | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |
| OOS-06 | Kleinanzeigen Jobs | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | NOT_APPLICABLE | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |

### 4.5 Source-only-Cluster (35)

| Cluster | Kanonisch | PRODUCT_SUPPORT | CONTENT_COVERAGE | TECHNICAL_INDEXABILITY | SEARCH_ENGINE_INDEX_STATUS | DEMAND_EVIDENCE | IMPLEMENTATION_PRIORITY | Action | Ziel / Empfehlung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CL-S11 | Teilzeit Jobs | PARTIAL | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P0 | EXISTING_PAGE_EXPANSION | /ki-jobsuche |
| CL-S12 | Vollzeit Jobs | PARTIAL | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P0 | EXISTING_PAGE_EXPANSION | /ki-jobsuche |
| CL-S13 | Minijob | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S14 | Nebenjob | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S15 | Werkstudent Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S16 | Praktikum | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S17 | Ausbildung [Jahr] | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S18 | Duales Studium | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S19 | 4 Tage Woche Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S20 | Befristete Jobs / Saisonarbeit | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S21 | Homeoffice / Remote Jobs | PARTIAL | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P0 | EXISTING_PAGE_EXPANSION | /ki-jobsuche |
| CL-S24 | Workation Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S25 | Jobs mit Firmenwagen | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S26 | Quereinsteiger Jobs | NOT_DEMONSTRATED | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P1 | EXISTING_PAGE_EXPANSION | /lebenslauf-analyse |
| CL-S27 | Jobs ohne Ausbildung | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S28 | Absolventen Jobs / Trainee | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S29 | Führungskräfte Jobs / Management | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S30 | Jobs für Rentner | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |
| CL-S31 | Schülerjob ab 15 / 16 | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |
| CL-S32 | Englischsprachige Jobs Deutschland | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S34 | Pflege Jobs / Gesundheitswesen | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S35 | Jobs öffentlicher Dienst | PARTIAL | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — (IT sub-intent existing /berufsfelder/it-oeffentlicher-dienst only) |
| CL-S36 | Erzieher / Sozialpädagoge Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S37 | Vertrieb / Sales Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S38 | Marketing Manager Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S39 | Handwerk Jobs / Elektriker / SHK | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S40 | Logistik / Lagerhelfer / Fahrer | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S41 | Gastronomie / Hotel Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S42 | Green Jobs / Nachhaltige Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S43 | Startup Jobs | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | SOURCE_COVERAGE_UNKNOWN | — |
| CL-S44 | Beruf + Stadt (Long-Tail-Muster) | PARTIAL | PARTIAL | VERIFIED | ACCESS_BLOCKED | ACCESS_BLOCKED | P1 | EXISTING_PAGE_EXPANSION | /ki-jobsuche + existing /regionen/* and /berufsfelder/* pages |
| CL-S45 | Quereinsteiger Homeoffice Teilzeit | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S46 | Gut bezahlte Jobs ohne Studium | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S47 | Sofort anfangen Jobs | PARTIAL | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | P2_DEFERRED | PRODUCT_CAPABILITY_GAP | — |
| CL-S48 | Jobs mit Hund erlaubt | NOT_DEMONSTRATED | NOT_DEMONSTRATED | NOT_APPLICABLE | ACCESS_BLOCKED | ACCESS_BLOCKED | OUT_OF_SCOPE | OUT_OF_SCOPE | — |

## 5. Claim-, Überlappungs- und Doorway-Guardrails

- **Radius/„in der Nähe“:** UI/API akzeptieren `radiusKm`, aber ohne Radius wird die Stadt nicht an Quellen übergeben (Testreferenz `tests/api/sources-registry.test.mjs:193–203`); nur der Apify-Input erhält Geodaten; lokale Filterung ignoriert `radiusKm`; Remote-Jobs passieren den Ortsfilter; GPS ist nicht implementiert. Keine exakte Distanz-, Nähe- oder GPS-Behauptung; `tests/api/sources-registry.test.mjs` dokumentiert das best-effort-Verhalten.
- **Vollzeit/Teilzeit:** fehlende `jobTypes` passieren jeden Filter; BA liefert keine `jobTypes`; Default ist `full_time`. Keine exakte Filtergarantie.
- **Homeoffice/Remote/100 %:** `deriveWorkMode` ist heuristisch (Provider-Metadaten → Remote-Flag → Textmarker → Hybrid → Vor-Ort → Default onsite); generisches „Homeoffice“ allein ist kein Remote-Marker; 100 %-Homeoffice ist kein exakter Filter. Keine separate Homeoffice-Seite/Exaktheitsbehauptung.
- **Keine Abdeckungszahlen:** Quellen caps (typisch 40/Quelle) + 50-Kandidatenpool; Guest-Quellen konfigurationsabhängig. Keine „alle Jobs“, „Top-Arbeitgeber“, Gehalts-, Verfügbarkeits- oder Wachstumszahlen.
- **Schwellen-/Trendbehauptungen:** Alle Excel-Trend-/Volumenaussagen (z. B. „Täglich Hunderttausende“, „556 Euro Job“, „Ausbildung 2027“, „höchste Nachfrage“, „häufigste Kombination“) sind `UNVERIFIED_ESTIMATE`/Quellbehauptungen und dürfen nicht als Produktfakt oder Seitenversprechen übernommen werden.
- **Doppelte/Zu dünne Seiten:** Keine Massen-`Beruf × Stadt`-Permutationen, keine neuen Branchenseiten ohne Coverage-/Content-Beweis, keine Konkurrenz-Marken-Navigation; bestehende 4 Regionen + 6 IT-Rollen bleiben die einzigen genehmigten Orientierungsseiten.
- **Quereinstieg:** CV-bezogene Zielgruppe auf `/lebenslauf-analyse` ist kein Jobsuche-Filter; keine Quereinsteiger-Jobsuche-Seite ohne Produktdaten.
- **Quellenfelder:** Jobtyp/Vertragsart/Gehalt/Startdatum sind nur anzeigbar, wenn Quellen sie liefern; keine pauschale Verfügbarkeit oder Gleichbehandlung aller Quellen.

## 6. Handoff

Die Matrix ändert keine bestehenden Seiten, Tests, Sitemaps, Allowlists oder Workflows. Konkrete Text-/Content-Vorschläge stehen in [KEYWORD-CONTENT-ROADMAP.md](KEYWORD-CONTENT-ROADMAP.md); die Messgrenzen in [keyword-intelligence.json](keyword-intelligence.json) und im Discovery-Report unter `docs/reports/JM-SEO-MARKETING-ORCHESTRA-D-DISCOVERY.md`.
