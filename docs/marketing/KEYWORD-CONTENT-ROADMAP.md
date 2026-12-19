# Keyword Content Roadmap — Selektive Content-Vorschläge (keine Implementierung)

**Task:** `JM-SEO-MARKETING-ORCHESTRA-D` · **Status:** `KEYWORD INTELLIGENCE CONSOLIDATED — DISCOVERY ONLY` · **Date:** 2026-12-19
**Repository:** `maynowak/mays-jobsearch` · **Main baseline:** `0bd562e791acbb6636cae9d5e194fe325c926dbe` · **Version:** `2.16.0`
**Target market/language:** Deutschland / Deutsch · **Release impact of this discovery:** `NONE` · **Target version:** `UNASSIGNED`

> **Boundary:** This is read-only discovery and local documentation only. No product code, public page, route, sitemap, IndexNow allowlist, workflow, security gate, ruleset, version, release or deployment was changed. No search, indexing, Google/Bing, IndexNow, AWS or paid service was invoked. Source volume/relevance figures are **`UNVERIFIED_ESTIMATE`**, not measured demand. Missing external data is **`NO_DATA` / `ACCESS_BLOCKED`**, never `0` and never `PASS`.

## 1. Grundsätze und Seitenwiederverwendung

Die Roadmap bewertet **bestehende URLs zuerst** und schlägt nur dann neue Seiten vor, wenn ein eigenständiger, hilfreicher Inhalt mit belastbarem Produkt-/Evidenzbezug existiert. Sie ändert keine bestehende Seite, Route, Sitemap, IndexNow-Allowlist, Workflow oder Version. Bestehende SEO-/IndexNow-Verträge (19 öffentliche Routen, `scripts/seo/**`, `tests/seo/**`, `public/sitemap.xml`, `docs/seo/MULTI-ENGINE-INDEXING.md`) bleiben unangetastet; eventuelle Vertragsänderungen sind nur Teil späterer, separat freigegebener Implementierung.

- **P0 (bestehende `/ki-jobsuche`):** C-D01 Stellenangebote/passende Jobs; C-D02 Homeoffice/Remote/Hybrid; C-D03 Vollzeit/Teilzeit.
- **P1 (bestehende Seiten):** C-D04 regionale Hub-/Umkreis-Erweiterung auf bestehenden Regionalseiten; C-D05 IT-Rollen-Erweiterung auf sechs bestehenden Seiten; C-D07 Quereinstieg/Wiedereinstieg CV-scoped auf `/lebenslauf-analyse`; C-D08 kombinierte Suche (Beruf/Ort/Arbeitsmodell) auf `/ki-jobsuche`; C-D06 optionaler neuer Berufsfelder-Hub (IT-Fokus) nur nach separater Freigabe.
- **Nicht empfohlen:** neue Jobbörsen-/Stellenmarktseite, Massen-`Beruf × Stadt`-Seiten, neue Branchenseiten ohne Coverage-Beweis, `Ausbildung 2027`-Jahresseite, `100 % Homeoffice`-Exaktseite, Gehalts-/Listenseiten, Workation-/Firmenwagen-/Hund-Seiten, Quereinsteiger-Jobsuchseite, Konkurrenz-Marken-Navigation. Diese bleiben in [KEYWORD-PRODUCT-FIT-MATRIX.md](KEYWORD-PRODUCT-FIT-MATRIX.md) als Gap/Out-of-Scope/Deferred markiert.
- **Priorisierung:** nach belegtem Produkt-/Intent-Fit, nicht nach geschätztem Volumen. Quellvolumina sind `UNVERIFIED_ESTIMATE`; gemessene Nachfrage und Suchmaschinenindex-Status bleiben `NO_DATA / ACCESS_BLOCKED`.

**Seiten-Ownership / Metadaten (F-01):** `C-D01` ist der einzige Seiten-Owner für Title, H1 und Meta-Description von `/ki-jobsuche`; `C-D02`, `C-D03` und `C-D08` sind ausdrücklich **Section-only**-Ergänzungen auf derselben Seite ohne Änderung der Seitenmetadaten. `C-D04` ist eine Section-only-Ergänzung auf den bestehenden Regionalseiten ohne Title/H1/Description-Churn; `C-D05` erweitert die bestehenden IT-Rollen-Seiten mit ihren jeweiligen individuellen Metadaten; `C-D06` ist ein neuer Seiten-Kandidat mit eigener URL/Metadaten; `C-D07` ist die einzige Metadaten-Owner-Erweiterung für `/lebenslauf-analyse`. Damit gibt es pro URL genau einen Metadaten-Owner und keine widersprüchlichen Title/H1-Vorschläge.

## 2. Kandidatenübersicht


| ID | Priorität | Action | Cluster | Ziel-URL | Rolle | Title | H1 | Beschreibung / Abschnitt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-D01 | P0 | EXISTING_PAGE_EXPANSION | CL-02 | /ki-jobsuche | page_owner | Stellenangebote & passende Jobs finden \| May’s Job Matcher | Stellenangebote finden und passende Jobs mit deinem Profil vergleichen. | Finde Stellenangebote über die konfigurierten Quellen, nutze Suchprofile und vergleiche passende Jobs optional mit KI-Unterstützung – ohne Anmeldung testbar. (157 Z.) |
| C-D02 | P0 | EXISTING_PAGE_EXPANSION | CL-S21 | /ki-jobsuche | Section-only | unverändert — Owner: C-D01 (Seiten-Owner /ki-jobsuche) | unverändert (Owner) | Homeoffice, Remote und Hybrid: Arbeitsmodelle bestmöglich filtern |
| C-D03 | P0 | EXISTING_PAGE_EXPANSION | CL-S11 + CL-S12 | /ki-jobsuche | Section-only | unverändert — Owner: C-D01 (Seiten-Owner /ki-jobsuche) | unverändert (Owner) | Vollzeit oder Teilzeit: Arbeitszeit bestmöglich filtern |
| C-D04 | P1 | EXISTING_PAGE_EXPANSION | CL-14 (related CL-S44) | /regionen/rhein-main (+ bestehende /regionen/frankfurt-am-main, /darmstadt, /mainz) | Section-only | unverändert — Owner: bestehende Regionalseiten (Rhein-Main, Frankfurt, Darmstadt, Mainz); individuelle Metadaten bleiben unverändert | unverändert (Owner) | Umkreis und manuelle Ortssuche |
| C-D05 | P1 | EXISTING_PAGE_EXPANSION | CL-12 | /berufsfelder/softwareentwicklung (+ bestehende IT-Rollen-Seiten cloud-engineering, it-administration, devops, it-security, it-oeffentlicher-dienst) | existing_page_multi | Softwareentwicklung Jobs: Rollen, Anforderungen und Passung \| May’s Job Matcher | Softwareentwicklung: Rollen verstehen, Anforderungen einordnen, gezielt suchen. | Softwareentwicklung Jobs finden: Rollenbilder unterscheiden, Anforderungen mit dem Profil vergleichen und gezielt suchen – ohne Verfügbarkeitsgarantie. (151 Z.) |
| C-D06 | P1 | NEW_PAGE_CANDIDATE | CL-12 | https://www.mays-job-matcher.app/berufsfelder (neuer Kandidat; existiert nicht in den 19 Routen) | new_page_candidate | Berufsfelder im Überblick: IT-Rollen und Orientierung \| May’s Job Matcher | Berufsfelder verstehen: IT-Rollen vergleichen und passende Suche starten. | Berufsfelder im Überblick: sechs IT-Rollen mit Aufgaben und Grenzen vergleichen und zur passenden Jobsuche wechseln – ohne Verfügbarkeitsgarantie. (146 Z.) |
| C-D07 | P1 | EXISTING_PAGE_EXPANSION | CL-S26 (related E27, CL-05) | /lebenslauf-analyse | existing_page_expansion | Lebenslauf für Quereinstieg und Wiedereinstieg \| May’s Job Matcher | Quereinstieg und Wiedereinstieg: Lebenslauf strukturiert vorbereiten. | Quereinstieg oder Wiedereinstieg mit strukturiertem Lebenslauf vorbereiten: Angaben im Browser prüfen, bearbeiten und als PDF exportieren – ohne Jobgarantie. (157 Z.) |
| C-D08 | P1 | EXISTING_PAGE_EXPANSION | CL-S44 (related CL-12, CL-14, CL-S21, CL-S11/S12) | /ki-jobsuche | Section-only | unverändert — Owner: C-D01 (Seiten-Owner /ki-jobsuche) | unverändert (Owner) | Beruf, Ort und Arbeitsmodell: Suchkriterien bewusst kombinieren |

## 3. Detailkarten je Kandidat


### C-D01 — Stellenangebote & passende Jobs finden | May’s Job Matcher

- **Priorität / Action / Cluster:** `P0` · `EXISTING_PAGE_EXPANSION` · `CL-02`
- **Quell-Keywords (IDs und Originalbegriffe):** S02 Stellenangebote; E02 KI Jobsuche; E03 Jobsuche mit KI; E04 KI Job Matcher; E07 Passende Jobs finden; E30 Jobsuche ohne Anmeldung
- **Intent:** Produktbezogen / transaktional; Stellenangebote suchen und passende Jobs mit Profil vergleichen
- **Produktbeweis:** `/ki-jobsuche` existiert als statische SEO-Seite; `api/jobs.mjs` + `SearchForm.tsx` bieten Keyword-Suche/Zielrollen, optionale KI-Bewertung (max. 10 Jobs, Top 5 Begründung); Suchgrenzen (Quellen caps/50er Pool) sind auf der Seite bereits als Grenzen beschrieben.
- **Kanonische URL:** `/ki-jobsuche`
- **Rolle / Seitenmetadaten:** page_owner · C-D01 ist alleiniger Seiten-Owner für Title/H1/Meta-Description von /ki-jobsuche
- **Vorgeschlagener Title:** `Stellenangebote & passende Jobs finden | May’s Job Matcher` (58 Zeichen)
- **Vorgeschlagene H1:** `Stellenangebote finden und passende Jobs mit deinem Profil vergleichen.`
- **Vorgeschlagene Meta-Description:** `Finde Stellenangebote über die konfigurierten Quellen, nutze Suchprofile und vergleiche passende Jobs optional mit KI-Unterstützung – ohne Anmeldung testbar.` (157 Zeichen, ≤160)
- **Eigenständiger hilfreicher Inhalt:** Ergänzt die bestehende `/ki-jobsuche` um einen klar abgegrenzten Abschnitt „Stellenangebote & passende Jobs“: öffentliche Suche über konfigurierte Quellen, Suchprofil/Keyword-Suche, optionale KI-Bewertung mit Grenzen (max. 10/5), keine Jobbörsen-Vollständigkeit, keine Verfügbarkeits-/Gehaltszahlen. Kein neues Seiten-URL, keine Sitemap-Änderung.
- **CTA:** Primär: „Jobsuche starten“ → `/search`; sekundär: „Mehr zum Matching“ → `/job-matching`.
- **Interne Links:** `/job-matching`, `/datenschutzprinzipien`, `/berufsfelder/softwareentwicklung`, `/regionen/rhein-main`, `/`
- **Privacy-Grenzen:** Keine personenbezogenen Daten, keine CV-/Application-Daten, kein Tracking/Pixel; öffentliche Copy; Verweis auf Datenschutzprinzipien; bestehende Session-/Consent-Grenzen nicht verändern.
- **Quell-/Evidenzgrenzen:** Alle Source-Volumina sind `UNVERIFIED_ESTIMATE`; gemessene Nachfrage `NO_DATA/ACCESS_BLOCKED`; Suchpool maximal 50 Kandidaten und 40/Quelle; Guest-Quellen konfigurationsabhängig; keine „alle Jobs“-/Marktgrößen-Aussage.
- **Acceptance-Tests:** Metadata/H1/description ≤160/self-canonical/robots/OG; statische Seite ohne neue Scripts; Produktseiten-Tests (`src/productPages.test.ts`), Sitemap bleibt 19 Routen; Segment enthält keine unzulässigen Claims; `npm run build`, `npm run seo:build`, `npm run release:verify`, `npm run audit:check`, `git diff --check`; Link-/Privacy-Check.
- **Release-Impact-Vorschlag:** Discovery: `NONE`; spätere Content-Expansion nur nach separater Freigabe (Release-Klassifikation dann PATCH/MINOR durch Release Owner, Zielversion UNASSIGNED).

### C-D02 — Homeoffice, Remote und Hybrid: Arbeitsmodelle bestmöglich filtern

- **Priorität / Action / Cluster:** `P0` · `EXISTING_PAGE_EXPANSION` · `CL-S21`
- **Quell-Keywords (IDs und Originalbegriffe):** S21 Homeoffice Jobs; S22 Remote Jobs Deutschland; S23 100 Prozent Homeoffice
- **Intent:** Transaktional; Arbeitsmodell Remote/Hybrid/Vor Ort als Suchfilter verstehen und anwenden
- **Produktbeweis:** `SearchForm.tsx` exponiert Arbeitsmodell-Checkboxen; `api/_lib/filter.mjs` `deriveWorkMode` ist heuristisch (Provider-Metadaten, Remote-Flag, Textmarker, Hybrid, Vor-Ort, Default onsite); `/ki-jobsuche` beschreibt Arbeitsmodell bereits als „bestmöglich“.
- **Kanonische URL:** `/ki-jobsuche`
- **Rolle / Seitenmetadaten:** Section-only auf bestehender Seite; **keine Änderung** an Title/H1/Meta-Description. Owner: C-D01 (Seiten-Owner /ki-jobsuche).
- **Vorgeschlagener Title/H1/Meta-Description:** unverändert — bestehende Seitensprache und Metadaten bleiben erhalten; kein separater Title/H1-Vorschlag.
- **Vorgeschlagene Abschnittsüberschrift (H2):** `Homeoffice, Remote und Hybrid: Arbeitsmodelle bestmöglich filtern`
- **Eigenständiger hilfreicher Inhalt:** Neuer Abschnitt zur Arbeitsmodell-Auswahl auf `/ki-jobsuche`: Erklärung der drei Filter, Quellenabhängigkeit/Heuristik, Hinweis dass generisches „Homeoffice“ nicht automatisch Remote bedeutet und 100 %-Homeoffice nicht garantiert klassifizierbar ist; keine separate Homeoffice-Landingpage, keine Deutschland-/EU-Abdeckungsbehauptung.
- **CTA:** „Arbeitsmodell in der Jobsuche wählen“ → `/search`; „Matching-Grenzen verstehen“ → `/job-matching`.
- **Interne Links:** `/job-matching`, `/regionen/rhein-main`, `/datenschutzprinzipien`
- **Privacy-Grenzen:** Öffentliche Copy ohne Personenbezug, Tracking oder neue Consent-/Speicherlogik; keine CV-/Application-Daten.
- **Quell-/Evidenzgrenzen:** Heuristische/source-dependent Klassifikation; Provider-Metadaten haben Vorrang; Default onsite; 100 % Homeoffice nicht exakt; keine Verfügbarkeits- oder Länderfilterbehauptung.
- **Acceptance-Tests:** Keine „garantiert 100 % remote“/„alle Remote-Jobs“-Claims; bestehende Filtertests (`tests/api/filter.test.js`, `src/components/SearchForm.test.tsx` soweit vorhanden) bleiben grün; Metadata/Description ≤160/H1/Canonical/OG; Sitemap 19; `npm run build`, `npm run seo:build`, `npm run release:verify`, `npm run audit:check`.
- **Release-Impact-Vorschlag:** Discovery: `NONE`; spätere Content-Ergänzung auf bestehender Seite, Release-Klassifikation durch Release Owner (Zielversion UNASSIGNED).

### C-D03 — Vollzeit oder Teilzeit: Arbeitszeit bestmöglich filtern

- **Priorität / Action / Cluster:** `P0` · `EXISTING_PAGE_EXPANSION` · `CL-S11 + CL-S12`
- **Quell-Keywords (IDs und Originalbegriffe):** S11 Teilzeit Jobs; S12 Vollzeit Jobs
- **Intent:** Transaktional; Arbeitszeit Vollzeit/Teilzeit als Suchfilter verstehen und anwenden
- **Produktbeweis:** `SearchForm.tsx` exponiert Arbeitszeit-Checkboxen (Default `full_time`, letzte Option nicht abwählbar); `api/_lib/filter.mjs` kennt nur `full_time`/`part_time`; Jobs ohne `jobTypes` passieren jeden Filter; BA liefert keine `jobTypes`.
- **Kanonische URL:** `/ki-jobsuche`
- **Rolle / Seitenmetadaten:** Section-only auf bestehender Seite; **keine Änderung** an Title/H1/Meta-Description. Owner: C-D01 (Seiten-Owner /ki-jobsuche).
- **Vorgeschlagener Title/H1/Meta-Description:** unverändert — bestehende Seitensprache und Metadaten bleiben erhalten; kein separater Title/H1-Vorschlag.
- **Vorgeschlagene Abschnittsüberschrift (H2):** `Vollzeit oder Teilzeit: Arbeitszeit bestmöglich filtern`
- **Eigenständiger hilfreicher Inhalt:** Abschnitt „Vollzeit/Teilzeit“ auf `/ki-jobsuche`: Default Vollzeit, Umschalten auf Teilzeit, Hinweis dass fehlende Quellenangaben weiter erscheinen und dass „bestmöglich“ keine exakte Filtergarantie ist; keine separate Vollzeit-/Teilzeit-Landingpage.
- **CTA:** „Vollzeit/Teilzeit in der Jobsuche wählen“ → `/search`.
- **Interne Links:** `/job-matching`, `/datenschutzprinzipien`, `/`
- **Privacy-Grenzen:** Öffentliche Copy ohne Tracking/Personenbezug.
- **Quell-/Evidenzgrenzen:** Missing `jobTypes` passiert; BA ohne `jobTypes`; Default full_time; keine Gehalts-/Verfügbarkeitsversprechen.
- **Acceptance-Tests:** Keine exakte Filterbehauptung; Metadata/Description ≤160/H1/Canonical/OG; bestehende Filter- und Formularregressionen; Sitemap 19; `npm run build`, `npm run seo:build`, `npm run release:verify`, `npm run audit:check`.
- **Release-Impact-Vorschlag:** Discovery: `NONE`; spätere Content-Ergänzung auf bestehender Seite, Release-Klassifikation durch Release Owner.

### C-D04 — Umkreis und manuelle Ortssuche

- **Priorität / Action / Cluster:** `P1` · `EXISTING_PAGE_EXPANSION` · `CL-14 (related CL-S44)`
- **Quell-Keywords (IDs und Originalbegriffe):** S04 Jobs in der Nähe; related S44 [Beruf] + [Stadt] (nur lokaler/regionaler Kontext)
- **Intent:** Local / transactional; regionale Orientierung, Umkreis und Pendelwege
- **Produktbeweis:** 4 bestehende Regionalseiten (Rhein-Main, Frankfurt, Darmstadt, Mainz) mit ausdrücklichen Grenzen; `/ki-jobsuche` bietet manuelle Stadt-Autocomplete und Radius-Auswahl; Geocoding/Apify-Input best-effort; lokale Filterung ignoriert `radiusKm`; keine GPS-Ortung; `tests/api/sources-registry.test.mjs:193–203` dokumentiert das best-effort-Verhalten.
- **Kanonische URL:** `/regionen/rhein-main (+ bestehende /regionen/frankfurt-am-main, /darmstadt, /mainz)`
- **Rolle / Seitenmetadaten:** Section-only auf bestehender Seite; **keine Änderung** an Title/H1/Meta-Description. Owner: bestehende Regionalseiten (Rhein-Main, Frankfurt, Darmstadt, Mainz); individuelle Metadaten bleiben unverändert.
- **Vorgeschlagener Title/H1/Meta-Description:** unverändert — bestehende Seitensprache und Metadaten bleiben erhalten; kein separater Title/H1-Vorschlag.
- **Vorgeschlagene Abschnittsüberschrift (H2):** `Umkreis und manuelle Ortssuche`
- **Eigenständiger hilfreicher Inhalt:** Ergänzt die bestehende Regionalseite(n) ausschließlich um einen Abschnitt „Umkreis und manuelle Ortssuche“ (Section-only; keine Änderung an Title/H1/Description der bestehenden Seiten): Stadt über Autocomplete wählen, Radius-Optionen, „Entfernung egal“-Verhalten, Hinweis dass Radius source-/best-effort-abhängig ist; bestehende regionale Eigenständigkeit der vier Seiten erhalten, keine neuen Stadtseiten, keine GPS-/Nähe-Ranking-Behauptung, keine Jobzahlen.
- **CTA:** „Regionale Jobsuche starten“ → `/search`; Verweise auf die vier Regionalseiten.
- **Interne Links:** `/regionen/frankfurt-am-main`, `/regionen/darmstadt`, `/regionen/mainz`, `/ki-jobsuche`, `/job-matching`
- **Privacy-Grenzen:** Öffentliche Copy; keine Standortabfrage/GPS, kein Tracking, keine PII.
- **Quell-/Evidenzgrenzen:** Keine GPS-Ortung; lokaler Radius nicht erzwungen; Remote-Jobs passieren Ortsfilter; keine Verfügbarkeits-/Arbeitgeber-/Gehaltszahlen; S04-Schätzwert `UNVERIFIED_ESTIMATE`.
- **Acceptance-Tests:** Regionalseiten bleiben inhaltlich unterscheidbar (`src/seoPilotPages.test.ts`); keine JobPosting-/Gehalts-/Prozent-Claims; bestehende Metadata/H1/self-canonical/OG/Description bleiben unverändert und werden als Regression geprüft; Linkziele vorhanden; Sitemap bleibt 19; `npm run build`, `npm run seo:build`, `npm run release:verify`, `npm run audit:check`.
- **Release-Impact-Vorschlag:** Discovery: `NONE`; spätere Expansion bestehender Regionalseiten, Release-Klassifikation durch Release Owner (Zielversion UNASSIGNED).

### C-D05 — Softwareentwicklung Jobs: Rollen, Anforderungen und Passung | May’s Job Matcher

- **Priorität / Action / Cluster:** `P1` · `EXISTING_PAGE_EXPANSION` · `CL-12`
- **Quell-Keywords (IDs und Originalbegriffe):** S33 IT Jobs / Softwareentwickler; E24 IT Jobs finden; E25 Softwareentwickler Jobs; E26 Cloud Engineer Jobs; E27 Quereinstieg IT Jobs (Orientierungsbezug)
- **Intent:** Transaktional / regional / informativ; IT-Rollen verstehen und zur gezielten Suche wechseln
- **Produktbeweis:** 6 bestehende statische IT-Rollen-Seiten mit eindeutigen Titeln/H1s, Meta, interner Verlinkung und Grenzen (keine Stellenlisten/Gehalts-/Erfolgsversprechen); Suchfunktion keyword-/zielrollenbasiert; kein Berufsfeld-Filter oder Abdeckungsnachweis.
- **Kanonische URL:** `/berufsfelder/softwareentwicklung (+ bestehende IT-Rollen-Seiten cloud-engineering, it-administration, devops, it-security, it-oeffentlicher-dienst)`
- **Rolle / Seitenmetadaten:** existing_page_multi · Seitenmetadaten-Owner für diese kanonische URL gemäß Matrix
- **Vorgeschlagener Title:** `Softwareentwicklung Jobs: Rollen, Anforderungen und Passung | May’s Job Matcher` (79 Zeichen)
- **Vorgeschlagene H1:** `Softwareentwicklung: Rollen verstehen, Anforderungen einordnen, gezielt suchen.`
- **Vorgeschlagene Meta-Description:** `Softwareentwicklung Jobs finden: Rollenbilder unterscheiden, Anforderungen mit dem Profil vergleichen und gezielt suchen – ohne Verfügbarkeitsgarantie.` (151 Zeichen, ≤160)
- **Eigenständiger hilfreicher Inhalt:** Ergänzt die sechs bestehenden Rollenseiten um konsistente Querverweise und einen kurzen Abschnitt „Von der Rolle zur Suche“ (Rollenunterschiede, Keyword-/Zielrollensuche, optionales Matching); jede Rolle behält eigenen Title/H1/Description und eigenständigen Text; kein neuer Rollen- oder Branchenseiten-Strang.
- **CTA:** Pro Rolle: „Passende Stellen suchen“ → `/search`; „Matching verstehen“ → `/job-matching`.
- **Interne Links:** Untereinander alle 6 `/berufsfelder/*`, `/ki-jobsuche`, `/job-matching`, `/lebenslauf-analyse` (nur wo sachlich passend)
- **Privacy-Grenzen:** Öffentliche Copy ohne PII/Tracking; keine CV-Daten; keine Arbeitgeber- oder Gehaltsdaten.
- **Quell-/Evidenzgrenzen:** Keine belegte Stellenabdeckung je Rolle/Region; Suchpool begrenzt; keine Jobzahlen/Gehalts-/Erfolgsversprechen; Quereinstieg nur als Orientierung, kein Jobsuche-Filter.
- **Acceptance-Tests:** Bestehende `src/seoPilotPages.test.ts` (Eindeutigkeit, Body-/Abschnittstiefe, Rollenlinks, keine JobPosting-/Gehalts-/Prozentclaims, 19-URL-Sitemap) anpassen/erweitern; alle 6 Seiten Metadata/H1/Description ≤160/Canonical/OG; interne Links 200/statisch; `npm run build`, `npm run seo:build`, `npm run release:verify`, `npm run audit:check`.
- **Release-Impact-Vorschlag:** Discovery: `NONE`; spätere bestehende-Seiten-Expansion, Release-Klassifikation durch Release Owner (Zielversion UNASSIGNED).

### C-D06 — Berufsfelder im Überblick: IT-Rollen und Orientierung | May’s Job Matcher

- **Priorität / Action / Cluster:** `P1` · `NEW_PAGE_CANDIDATE` · `CL-12`
- **Quell-Keywords (IDs und Originalbegriffe):** S33 IT Jobs / Softwareentwickler; E24 IT Jobs finden; E25 Softwareentwickler Jobs; E26 Cloud Engineer Jobs; E27 Quereinstieg IT Jobs (Orientierungsbezug)
- **Intent:** Transaktional / informativ; Berufsfeld-Orientierung (IT-Schwerpunkt) mit Weiterleitung in Rollen- und Jobsuche
- **Produktbeweis:** Sechs bestehende IT-Rollen-Seiten existieren; ein Berufsfelder-Hub als Elternseite existiert nicht. Der Hub ist nur gerechtfertigt, wenn er eigenständige Orientierung bietet und die bestehenden Rollenseiten verlinkt; keine Jobabdeckung belegt.
- **Kanonische URL:** `https://www.mays-job-matcher.app/berufsfelder (neuer Kandidat; existiert nicht in den 19 Routen)`
- **Rolle / Seitenmetadaten:** new_page_candidate · Seitenmetadaten-Owner für diese kanonische URL gemäß Matrix
- **Vorgeschlagener Title:** `Berufsfelder im Überblick: IT-Rollen und Orientierung | May’s Job Matcher` (73 Zeichen)
- **Vorgeschlagene H1:** `Berufsfelder verstehen: IT-Rollen vergleichen und passende Suche starten.`
- **Vorgeschlagene Meta-Description:** `Berufsfelder im Überblick: sechs IT-Rollen mit Aufgaben und Grenzen vergleichen und zur passenden Jobsuche wechseln – ohne Verfügbarkeitsgarantie.` (146 Zeichen, ≤160)
- **Eigenständiger hilfreicher Inhalt:** Optionaler neuer statischer Berufsfelder-Hub (nur IT-Fokus, sechs bestehende Rollen), der Rollenunterschiede erklärt, auf die sechs Rollenseiten verlinkt und zur Suche führt. Keine weiteren Branchenseiten, keine Rollen×Stadt-Kombis, keine Joblisten/Gehaltszahlen. Erfordert separate Inhalts-/Route-Freigabe und die unten genannten Vertragsänderungen.
- **CTA:** „Berufsfeld wählen“ → Rollenseiten; „Jobsuche starten“ → `/search`.
- **Interne Links:** Alle 6 `/berufsfelder/*`, `/ki-jobsuche`, `/job-matching`, `/`
- **Privacy-Grenzen:** Öffentliche Copy; keine PII/Tracking.
- **Quell-/Evidenzgrenzen:** Kein Abdeckungs-/Verfügbarkeitsnachweis; keine Massen-Branchenseiten; neue URL nur nach separater Freigabe und vollständigem Vertrags-Update (Sitemap 19→20, Allowlist/Mapping, Tests, Docs).
- **Acceptance-Tests:** Neue Route nur mit separates Owner-Approval; Metadata/H1/Description ≤160/Canonical/OG/statisch; `src/productPages.test.ts`/`src/seoPilotPages.test.ts`/`src/metadataQuality.test.ts`/`tests/seo/**` um 20-URL-Vertrag erweitern; `validate-build-artifacts` + `validate-production` + Dry-Run-URL-Mapping; `npm run build`, `npm run seo:build`, `npm run release:verify`, `npm run audit:check`; keine IndexNow-Ausführung in Discovery.
- **Release-Impact-Vorschlag:** Discovery: `NONE`; neuer Seiten-Kandidat erst nach separater Genehmigung; Release-Klassifikation durch Release Owner (Zielversion UNASSIGNED).

### C-D07 — Lebenslauf für Quereinstieg und Wiedereinstieg | May’s Job Matcher

- **Priorität / Action / Cluster:** `P1` · `EXISTING_PAGE_EXPANSION` · `CL-S26 (related E27, CL-05)`
- **Quell-Keywords (IDs und Originalbegriffe):** S26 Quereinsteiger Jobs; related E27 Quereinstieg IT Jobs; baseline CV-Kontext E14/E16/E17
- **Intent:** CV-bezogen / informativ; Quereinstieg/Wiedereinstieg beim strukturierten Lebenslauf unterstützen (kein Jobsuche-Filter)
- **Produktbeweis:** `/lebenslauf-analyse` ist bestehende öffentliche CV-Seite und nennt Quereinsteiger/Wiedereinsteiger bereits als Zielgruppe; CV-Import/Editor/Templates/PDF-Export sind verifiziert; es gibt keinen Quereinsteiger-Jobsuche-Filter oder eine belegte Jobvermittlungsfunktion.
- **Kanonische URL:** `/lebenslauf-analyse`
- **Rolle / Seitenmetadaten:** existing_page_expansion · Seitenmetadaten-Owner für diese kanonische URL gemäß Matrix
- **Vorgeschlagener Title:** `Lebenslauf für Quereinstieg und Wiedereinstieg | May’s Job Matcher` (66 Zeichen)
- **Vorgeschlagene H1:** `Quereinstieg und Wiedereinstieg: Lebenslauf strukturiert vorbereiten.`
- **Vorgeschlagene Meta-Description:** `Quereinstieg oder Wiedereinstieg mit strukturiertem Lebenslauf vorbereiten: Angaben im Browser prüfen, bearbeiten und als PDF exportieren – ohne Jobgarantie.` (157 Zeichen, ≤160)
- **Eigenständiger hilfreicher Inhalt:** CV-scoped Abschnitt auf `/lebenslauf-analyse`: vorhandene Erfahrungen/Projekte/Qualifikationen strukturieren, Lücken transparent behandeln, ATS-/Stellenabgleich als Option, keine Jobsuche-Filterbehauptung und keine Jobgarantie; verweist auf CV-Workspace und ATS-Analyse; bestehende Seitengrenzen bleiben erhalten.
- **CTA:** „Lebenslauf bearbeiten“ → `/cv-builder/workspace`; „Anforderungen prüfen“ → `/ats-analyse`.
- **Interne Links:** `/cv-builder/workspace`, `/ats-analyse`, `/bewerbungsverwaltung`, `/berufsfelder/softwareentwicklung`, `/ki-jobsuche`
- **Privacy-Grenzen:** CV-Verarbeitung im Browser gemäß bestehender Seite; keine neue Speicherung/Tracking; keine PII in öffentlicher Copy; bestehende Consent-/Session-Grenzen unverändert.
- **Quell-/Evidenzgrenzen:** Kein Quereinsteiger-Jobsuche-Filter; keine Jobvermittlungs-/Erfolgsgarantie; keine allgemeine KI-Lebenslaufoptimierung; S26-Volumen `UNVERIFIED_ESTIMATE`.
- **Acceptance-Tests:** Keine Jobsuche-/Filterbehauptung; bestehende CV-/ATS-Tests und `src/seo*` Metadaten-Tests; Description ≤160/H1/Canonical/OG; statische Seite ohne neue Scripts; `npm run build`, `npm run seo:build`, `npm run release:verify`, `npm run audit:check`.
- **Release-Impact-Vorschlag:** Discovery: `NONE`; spätere CV-Content-Ergänzung, Release-Klassifikation durch Release Owner (Zielversion UNASSIGNED).

### C-D08 — Beruf, Ort und Arbeitsmodell: Suchkriterien bewusst kombinieren

- **Priorität / Action / Cluster:** `P1` · `EXISTING_PAGE_EXPANSION` · `CL-S44 (related CL-12, CL-14, CL-S21, CL-S11/S12)`
- **Quell-Keywords (IDs und Originalbegriffe):** S44 [Beruf] + [Stadt] (z.B. Buchhalter Frankfurt); related S45 Quereinsteiger Homeoffice Teilzeit (nur als Abgrenzung)
- **Intent:** Transaktional / local; Beruf, Ort und Arbeitsmodell bewusst kombinieren (Bedienhilfe, keine Massenseiten)
- **Produktbeweis:** `SearchForm.tsx` bietet Zielrollen-/Keyword-Feld, Stadt-Autocomplete, Arbeitsmodell- und Arbeitszeitfilter; `/ki-jobsuche` beschreibt Filter als best-effort; `/regionen/*` und `/berufsfelder/*` verlinken `/search` ohne Query-Prefill; keine Rollen×Stadt-Seiten.
- **Kanonische URL:** `/ki-jobsuche`
- **Rolle / Seitenmetadaten:** Section-only auf bestehender Seite; **keine Änderung** an Title/H1/Meta-Description. Owner: C-D01 (Seiten-Owner /ki-jobsuche).
- **Vorgeschlagener Title/H1/Meta-Description:** unverändert — bestehende Seitensprache und Metadaten bleiben erhalten; kein separater Title/H1-Vorschlag.
- **Vorgeschlagene Abschnittsüberschrift (H2):** `Beruf, Ort und Arbeitsmodell: Suchkriterien bewusst kombinieren`
- **Eigenständiger hilfreicher Inhalt:** Kurzer Bedien-/Orientierungsabschnitt auf `/ki-jobsuche`: wie Zielrolle/Keywords, Stadt, Arbeitsmodell und Arbeitszeit kombiniert werden, welche Filter best-effort sind (Radius, Arbeitsmodell, Arbeitszeit) und warum keine separaten Rollen×Stadt-Seiten entstehen; verweist auf bestehende Rollen-/Regionalseiten; keine neue Seite, keine automatische Query-Vorbefüllung in Discovery.
- **CTA:** „Kombinierte Suche starten“ → `/search`; „IT-Rollen ansehen“ → `/berufsfelder/softwareentwicklung`; „Region ansehen“ → `/regionen/rhein-main`.
- **Interne Links:** `/job-matching`, `/regionen/rhein-main`, `/berufsfelder/softwareentwicklung`, `/datenschutzprinzipien`
- **Privacy-Grenzen:** Öffentliche Copy; keine Speicherung von Suchprofilen auf der öffentlichen Seite, kein Tracking.
- **Quell-/Evidenzgrenzen:** Manuelle Kombination im UI; keine Rollen×Stadt-Matrix, keine Query-Prefill-Implementierung, keine Verfügbarkeits-/Gehalts-/Exaktheitsbehauptung; S44-Schätzwert ist aggregiert/`UNVERIFIED_ESTIMATE`.
- **Acceptance-Tests:** Keine neuen Seiten/URLs; Metadata/Description ≤160/H1/Canonical/OG; Linkfilter auf bestehende Ziele; Sitemap 19; bestehende Produktseiten-/SEO-Tests; `npm run build`, `npm run seo:build`, `npm run release:verify`, `npm run audit:check`.
- **Release-Impact-Vorschlag:** Discovery: `NONE`; spätere Bedien-/Content-Ergänzung auf bestehender Seite, Release-Klassifikation durch Release Owner.

## 4. Bewusst ausgeschlossene / zurückgestellte Muster

- **Broad/Out-of-Scope:** `CL-13` (Jobbörse/Stellenmarkt-Headterms außerhalb des kontrollierten S02-Absatzes), `OOS-01`–`OOS-06` (Wettbewerber-Marken), `CL-S30` (Rentner), `CL-S31` (Schülerjob ab 15/16), `CL-S48` (Hund erlaubt).
- **Produkt-Capability-Gaps (21 Cluster, `PRODUCT_CAPABILITY_GAP`):** u. a. Minijob, Nebenjob, Werkstudent, Ausbildung/Duales Studium, 4-Tage-Woche, Befristet/Saison (nur Anzeige), Workation, Firmenwagen, Jobs ohne Ausbildung, Absolventen/Trainee (Tags), Führungskräfte (Tags), Englischsprachige Jobs (nur Erkennung/Übersetzung), allgemeiner öffentlicher Dienst, kombinierte Quereinsteiger-Homeoffice-Teilzeit-Suche, Gehalts-/Bildungslisten, Sofort-anfangen (nur Startdatum-Anzeige), 100 %-Homeoffice, Lebenslauf-mit-KI-Optimierung (allgemein), Bewerbung öffentlicher Dienst, Lebenslauf-Vorlagenbibliothek. Keine Seiten bis strukturierte Filter/Produktbeweise vorliegen.
- **Source-Coverage-Unbekannt (9 Cluster, `SOURCE_COVERAGE_UNKNOWN`):** Pflege/Gesundheitswesen, Erzieher/Sozialpädagoge, Vertrieb/Sales, Marketing Manager, Handwerk/Elektriker/SHK, Logistik/Lagerhelfer/Fahrer, Gastronomie/Hotel, Green Jobs, Startup Jobs. Keine Branchenseiten bis reproduzierbare Coverage-/Content-/Qualitätsprüfung vorliegt.
- **Neuer-Seiten-Kandidat außerhalb Roadmap:** `CL-08` Bewerbung mit ChatGPT (MOCEF-Markdown-Austausch vorhanden, kein öffentlicher Seiten-/Connector-Nachweis) bleibt `NEW_PAGE_CANDIDATE`/`P2_DEFERRED` ohne aktuelle Umsetzung.
- **Keine Massen-Permutationen:** `S44 Beruf+Stadt`, `S45 Quereinsteiger Homeoffice Teilzeit` und alle Rollen×Stadt-Kombinationen werden nicht als dünne Seiten expandiert; die bestehende manuelle Kombination wird nur auf `/ki-jobsuche` erklärt (C-D08).

## 5. Umsetzungs- und Messgates für spätere Phasen (nicht autorisiert)

1. **Owner-Entscheidung:** Auswahl der Kandidaten, separate Implementierungsfreigabe, Zielversion/Release-Klassifikation (Discovery: `NONE`), Review durch Inhalts-/Privacy-Verantwortliche.
2. **Implementierung:** Nur genehmigte bestehende Seiten zuerst; neue Seite C-D06 nur mit separater Route-/Sitemap-/Allowlist-/Mapping-/Test-/Doku-Freigabe; keine Änderung an Sicherheitsgates, Workflows, Rulesets, Version oder Publisher-Konfiguration.
3. **Technische Gates:** `npm run build`, `npm run seo:build`, fokussierte SEO-/Produkttests, `npm run release:verify`, `npm run audit:check`, `git diff --check`; bei neuen URLs `scripts/seo/validate-production.mjs` und beid projektige Vercel-Deployment-Identität erst in separater Release-Phase; **keine IndexNow-Ausführung in Discovery**.
4. **Messung:** F00 (`2026-12-09`) bleibt unverändert; D+14 `2026-12-23`, D+28 `2027-01-06`, D+60 `2027-02-07`, D+90 `2027-03-09`; für neue Content-Kohorten separater, datierter Baseline-/Addendum-Datensatz mit Publishedatum/Release-SHA/URL-Set notwendig. Externe Suchdaten bleiben bis autorisiertem Zugriff `NO_DATA / ACCESS_BLOCKED`; keine Kausal-/Rankingversprechen.
5. **IndexNow/Sitemap:** bestehende Allowlist-/Sitemap-/Mapping-Verträge nicht in Discovery ändern; spätere Content-Änderungen müssen Änderungsdatei→URL-Mapping und erwartete URL-Liste vor Merge prüfen; kein automatischer/manueller Submission ohne separate Freigabe.
6. **Privacy:** keine neuen Tracker/Cookies/Pixels/PII; öffentliche Copy ohne CV-/Bewerbungsdaten; bestehende Session-/Consent-/Datenflussgrenzen bewahren.

## 6. Quellen

[KEYWORD-INTELLIGENCE.md](KEYWORD-INTELLIGENCE.md) · [SEARCH-INTENT-MATRIX.md](SEARCH-INTENT-MATRIX.md) · [KEYWORD-PRODUCT-FIT-MATRIX.md](KEYWORD-PRODUCT-FIT-MATRIX.md) · [keyword-intelligence.json](keyword-intelligence.json) · Discovery-Report `docs/reports/JM-SEO-MARKETING-ORCHESTRA-D-DISCOVERY.md` · bestehende unveränderte Verträge `docs/marketing/*`, `docs/seo/MULTI-ENGINE-INDEXING.md`, `scripts/seo/**`, `public/sitemap.xml`, `public/robots.txt`.
