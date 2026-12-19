# Search Intent Matrix — Normalisierte Cluster und Suchabsichten

**Task:** `JM-SEO-MARKETING-ORCHESTRA-D` · **Status:** `KEYWORD INTELLIGENCE CONSOLIDATED — DISCOVERY ONLY` · **Date:** 2026-12-19
**Repository:** `maynowak/mays-jobsearch` · **Main baseline:** `0bd562e791acbb6636cae9d5e194fe325c926dbe` · **Version:** `2.16.0`
**Target market/language:** Deutschland / Deutsch · **Release impact of this discovery:** `NONE` · **Target version:** `UNASSIGNED`

> **Boundary:** This is read-only discovery and local documentation only. No product code, public page, route, sitemap, IndexNow allowlist, workflow, security gate, ruleset, version, release or deployment was changed. No search, indexing, Google/Bing, IndexNow, AWS or paid service was invoked. Source volume/relevance figures are **`UNVERIFIED_ESTIMATE`**, not measured demand. Missing external data is **`NO_DATA` / `ACCESS_BLOCKED`**, never `0` and never `PASS`.

## 1. Zweck und Lesart

Die Matrix ordnet alle 48 Excel-Zeilen, alle 30 Baseline-Keywords und die drei Zusatzvarianten in 55 stabile Cluster. Sie beschreibt **Suchintention, Zielgruppe, Funnel-Stufe, Thema, Scope und Synonym-/Duplikatentscheidungen**. Die Cluster-IDs sind dieselben wie in [KEYWORD-INTELLIGENCE.md](KEYWORD-INTELLIGENCE.md) und [keyword-intelligence.json](keyword-intelligence.json).

- **Funnel:** `TOFU` = Informations-/Orientierungsphase; `MOFU` = Abwägung/Evaluation; `BOFU` = Entscheidung/Transaktion; `Navigational/Brand` = Marken-/Navigationssuche; `OOS` = bewusst außerhalb des Zielscopes.
- **Quelle der Priorisierung:** ausschließlich Produkt-/Intent-Fit, nicht das geschätzte Volumen. Alle Volumenwerte sind `UNVERIFIED_ESTIMATE`; gemessene Nachfrage ist `NO_DATA / ACCESS_BLOCKED`.
- **Scope:** `OWNED_PRODUCT` (bestehende/geplante Produktcluster), `OUT_OF_SCOPE_BROAD_JOB_BOARD` (breite Jobbörsen-Headterms), `LOCAL_PROXIMITY_PARTIAL` (lokale Nähe mit Produktgrenzen), `OUT_OF_SCOPE_COMPETITOR_BRAND` (Wettbewerber-Marken), `SOURCE_ONLY_CLUSTER` (Source-only ohne eigenen Seitenanspruch).
- **Wichtig:** Ein Cluster ist keine Seitenempfehlung; die Maßnahme steht in [KEYWORD-PRODUCT-FIT-MATRIX.md](KEYWORD-PRODUCT-FIT-MATRIX.md) und die konkreten Content-Vorschläge in [KEYWORD-CONTENT-ROADMAP.md](KEYWORD-CONTENT-ROADMAP.md).

## 2. Cluster nach Scope


### 2.1 Produktbezogene Cluster (12)

| Cluster | Kanonisch | Aliase / Mitglieder (Original) | Suchintention | Zielgruppe | Funnel | Kategorie/Thema | Duplikat-/Entscheidungsnotiz |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CL-01 | May’s Job Matcher | May’s Job Matcher | Navigational (own brand) | Bestandskunden/Interessierte | Navigational/Brand | Marke / Startseite | Brand/landing already satisfied; preserve historical and current content; no new page. |
| CL-02 | KI Jobsuche | Stellenangebote; KI Jobsuche; Jobsuche mit KI; KI Job Matcher; Passende Jobs finden; Jobsuche ohne Anmeldung | Produktbezogen / transaktional (mixed informational) | Tech-/Digital-Fachkräfte, aktive Suchende | MOFU–BOFU | KI-Jobsuche / KI-Matching | Search + optional matching verified; expand existing page with Stellenangebote/passende Jobs and clearly bounded filter copy. Consolidation decision: S02 Stellenangebote mapped here as light P0 secondary term; no job-board/exhaustive-coverage claim. |
| CL-03 | Job Matcher | Job Matcher; Job Matching; Stellenanzeige mit Lebenslauf vergleichen; Matching Score | Produktbezogen / informativ | Aktive Suchende | MOFU–BOFU | Job-Matching / Profil- und Stellenvergleich | Existing page explains matching, limits and optional AI evaluation; X03 Matching Score is supplemental and must not create a separate page. |
| CL-04 | Bewerbungen verwalten | Bewerbungen verwalten; Bewerbungsmanager; Bewerbungstracker; Bewerbungen organisieren; Anschreiben mit KI | Produktbezogen (E12 also informativ) | Menschen mit vielen Bewerbungen / Viel-Bewerber / aktive Bewerber | MOFU–BOFU | Bewerbungsverwaltung / Organisation | Applications dashboard verified; existing page covers status, follow-ups, documents, session/pilot boundaries; no new page. |
| CL-05 | Lebenslauf analysieren | Lebenslauf analysieren; Lebenslauf erstellen; CV Builder; Lebenslauf online bearbeiten | Produktbezogen / informativ / transaktional | Quereinsteiger, Tech, Berufseinsteiger, internationale Bewerber, aktive Bewerber | MOFU–BOFU | CV-Import / Editor / Lebenslauf | CV import, structured editor and templates verified; preserve existing page scope; P1 CV-scoped Quereinstieg/Wiedereinstieg expansion is tracked under CL-S26 and remains separate from job-search filters. |
| CL-06 | Lebenslauf mit KI optimieren | Lebenslauf mit KI optimieren | Produktbezogen / informativ | Aktive Bewerber | MOFU | CV-Optimierung (claim-restricted) | General AI CV optimization is not demonstrated as a reachable UI feature; only ATS-related suggestion content is verified on /ats-analyse. No new page or claim. |
| CL-07 | ATS Lebenslauf Check | ATS Lebenslauf Check; ATS Check Lebenslauf; ATS Analyse; ATS Analyse Bewerbung | Produktbezogen / informativ | Tech, aktive Bewerber; Quereinsteiger mit ATS-Unsicherheit | MOFU–BOFU | ATS-Analyse / ATS-Check | ATS analysis contract verified; existing page states limits and optional AI suggestions; includes X02 outside baseline 30. |
| CL-08 | Bewerbung mit ChatGPT | Bewerbung mit ChatGPT | Informativ | Nutzer externer KI-Assistenten | TOFU–MOFU | MOCEF / externe KI-Zusammenarbeit | MOCEF manual Markdown exchange exists; no direct ChatGPT connector, no public page; remote writes remain blocked; future candidate only, not part of current P0/P1 roadmap. |
| CL-09 | Datenschutz bei KI-Bewerbungen | Datenschutz bei KI-Bewerbungen; KI Bewerbung Datenschutz | Informativ | Datenschutzbewusste | MOFU / trust | Datenschutz / Consent | Privacy principles/consent page exists; no new page needed. |
| CL-10 | Lebenslauf Vorlage | Lebenslauf Vorlage | Informativ / transaktional | Berufseinsteiger, Quereinsteiger | TOFU–MOFU | CV-Templates | Only three in-app templates, no template library; defer template-library ambition; existing CV page remains sufficient for current product. |
| CL-11 | Bewerbung öffentlicher Dienst | Bewerbung öffentlicher Dienst | Informativ | Public-Sector-Bewerber | TOFU–MOFU | Öffentlicher Dienst / Bewerbung | No special public-sector application workflow is demonstrated; distinct from IT public-sector job-search page; defer. |
| CL-12 | IT Jobs finden | IT Jobs / Softwareentwickler; IT Jobs finden; Softwareentwickler Jobs; Cloud Engineer Jobs; Quereinstieg IT Jobs | Transaktional / regional / informativ | IT-Fachkräfte, Softwareentwickler, Cloud Engineers, Quereinsteiger | MOFU–BOFU | Beruf & Berufsfeld / IT-Rollen & Regionen | Six IT role guidance pages exist; no occupation filter or coverage proof; expand existing role pages/cross-links and consider separate /berufsfelder hub candidate only after content/coverage review; no mass role×city pages. |

### 2.2 Breite Jobbörsen-Headterms — außerhalb Scope (1)

| Cluster | Kanonisch | Aliase / Mitglieder (Original) | Suchintention | Zielgruppe | Funnel | Kategorie/Thema | Duplikat-/Entscheidungsnotiz |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CL-13 | Stellenangebote / Jobbörse / Stellenmarkt (broad headterms) | Jobbörse; Stellenmarkt | Navigational / informational / transactional (broad) | Plattform-unabhängig / Allgemein | Navigational/Brand–TOFU | Allgemein & Navigation / generische Jobbörsen-Headterms | Broad job-board headterms conflict with product strategy (not another job board, no exhaustive coverage). S01/S03 remain out of scope; S02 Stellenangebote is remapped to CL-02 for controlled /ki-jobsuche P0 expansion. |

### 2.3 Lokale Nähe/Umkreis — partiell (1)

| Cluster | Kanonisch | Aliase / Mitglieder (Original) | Suchintention | Zielgruppe | Funnel | Kategorie/Thema | Duplikat-/Entscheidungsnotiz |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CL-14 | Jobs in der Nähe | Jobs in der Nähe | Local / transactional | Lokal / Umkreis; mobile Nutzer | BOFU / local | Allgemein & Navigation / Lokal | Manual city autocomplete and radius control exist, but GPS is absent and local radius is not enforced; expand existing region pages/KJ with honest Umkreis/Pendel caveats; no exact-distance or new city page claim. |

### 2.4 Wettbewerber-Marken — außerhalb Scope (6)

| Cluster | Kanonisch | Aliase / Mitglieder (Original) | Suchintention | Zielgruppe | Funnel | Kategorie/Thema | Duplikat-/Entscheidungsnotiz |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OOS-01 | Arbeitsagentur Jobbörse | Arbeitsagentur Jobbörse | Navigational | Bundesagentur für Arbeit | OOS | Allgemein & Navigation / Wettbewerber-Marke | Competitor-brand navigational query; no competitor-brand page, comparison navigation or targeting. Existing transparent source naming remains unchanged. |
| OOS-02 | Indeed Jobs | Indeed Jobs | Navigational | Indeed | OOS | Allgemein & Navigation / Wettbewerber-Marke | Competitor-brand navigational query; no competitor-brand page, comparison navigation or targeting. Existing transparent source naming remains unchanged. |
| OOS-03 | StepStone Stellenangebote | StepStone Stellenangebote | Navigational | StepStone | OOS | Allgemein & Navigation / Wettbewerber-Marke | Competitor-brand navigational query; no competitor-brand page, comparison navigation or targeting. Existing transparent source naming remains unchanged. |
| OOS-04 | LinkedIn Jobs | LinkedIn Jobs | Navigational | LinkedIn | OOS | Allgemein & Navigation / Wettbewerber-Marke | Competitor-brand navigational query; no competitor-brand page, comparison navigation or targeting. Existing transparent source naming remains unchanged. |
| OOS-05 | XING Stellenmarkt | XING Stellenmarkt | Navigational | XING / onlyfy | OOS | Allgemein & Navigation / Wettbewerber-Marke | Competitor-brand navigational query; no competitor-brand page, comparison navigation or targeting. Existing transparent source naming remains unchanged. |
| OOS-06 | Kleinanzeigen Jobs | Kleinanzeigen Jobs | Navigational / Local | Kleinanzeigen | OOS | Allgemein & Navigation / Wettbewerber-Marke | Competitor-brand navigational query; no competitor-brand page, comparison navigation or targeting. Existing transparent source naming remains unchanged. |

### 2.5 Source-only-Cluster (35)

| Cluster | Kanonisch | Aliase / Mitglieder (Original) | Suchintention | Zielgruppe | Funnel | Kategorie/Thema | Duplikat-/Entscheidungsnotiz |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CL-S11 | Teilzeit Jobs | Teilzeit Jobs | Transaktional | Allgemein | BOFU | Arbeitszeit & Modell / Teilzeit | Best-effort employment_type=part_time filter exists; missing jobTypes passes; default full_time must be deselected; expand existing JSON, with honest caveat, no new page. |
| CL-S12 | Vollzeit Jobs | Vollzeit Jobs | Transaktional | Allgemein | BOFU | Arbeitszeit & Modell / Vollzeit | Best-effort employment_type=full_time filter and default full_time; missing jobTypes passes; expand existing JSON with honest caveat, no new page. |
| CL-S13 | Minijob | Minijob | Transaktional / Local | Allgemein | BOFU | Arbeitszeit & Modell / Minijob | No minijob facet/alias; text keyword only; no page until structured filter/data exists; source volume estimate UNVERIFIED_ESTIMATE. |
| CL-S14 | Nebenjob | Nebenjob | Transaktional | Allgemein | BOFU | Arbeitszeit & Modell / Nebenjob | No Nebenjob facet; semantic overlap with Minijob but not exact; keyword only; no page. |
| CL-S15 | Werkstudent Jobs | Werkstudent Jobs | Transaktional | Studierende | BOFU | Arbeitszeit & Modell / Werkstudent | No student facet; keyword only; default full_time may exclude part-time/internship labels; no page. |
| CL-S16 | Praktikum | Praktikum | Transaktional | Schüler / Studierende | BOFU | Arbeitszeit & Modell / Praktikum | Display-only internship job-type label when provider supplies it; no filter/alias; no page. |
| CL-S17 | Ausbildung [Jahr] | Ausbildung 2027 | Transaktional | Schulabgänger | BOFU | Arbeitszeit & Modell / Ausbildung | No Ausbildung/Duales Studium job-search field; dynamic year (source example 2027) must not become a fixed page; no page. |
| CL-S18 | Duales Studium | Duales Studium | Transaktional | Abiturienten | BOFU | Arbeitszeit & Modell / duales Studium | No dual-study field/filter; keyword only; no page. |
| CL-S19 | 4 Tage Woche Jobs | 4 Tage Woche Jobs | Transaktional | New Work | BOFU | Arbeitszeit & Modell / Arbeitszeitmodell | No 4-day-week field/filter; keyword only; no page. |
| CL-S20 | Befristete Jobs / Saisonarbeit | Befristete Jobs / Saisonarbeit | Transaktional | Gastronomie / Logistik | BOFU | Arbeitszeit & Modell / Befristung & Saison | Contract type displayed when source supplies it (e.g. BA contractType); no contract filter; no page. |
| CL-S21 | Homeoffice / Remote Jobs | Homeoffice Jobs; Remote Jobs Deutschland; 100 Prozent Homeoffice | Transaktional | Remote / Hybrid; 100% ortsunabhängig; IT, Marketing, Kundenservice | BOFU | Arbeitsort & New Work / Homeoffice & Remote | Remote/hybrid/onsite filter is heuristic and source-dependent; provider metadata wins; generic Homeoffice alone is not a remote marker; 100 Prozent Homeoffice is not an exact filter; expand existing KJ work-model section, no dedicated page. |
| CL-S24 | Workation Jobs | Workation Jobs | Transaktional | Tech / Digital | BOFU | Arbeitsort & New Work / Workation | No workation field/filter; keyword only; defer. |
| CL-S25 | Jobs mit Firmenwagen | Jobs mit Firmenwagen | Transaktional | Vertrieb / Außendienst | BOFU | Arbeitsort & New Work / Benefit | No benefits fields in adapters; keyword only; no page. |
| CL-S26 | Quereinsteiger Jobs | Quereinsteiger Jobs | Transaktional | Branchenübergreifend | BOFU | Zielgruppe & Einstieg / Quereinsteiger | No job-search filter for Quereinsteiger; existing CV page mentions Quereinsteiger/Wiedereinsteiger only in CV-scoped audience copy; expand CV-scoped content there, no job-search page. |
| CL-S27 | Jobs ohne Ausbildung | Jobs ohne Ausbildung | Transaktional | Helfer / Produktion / Logistik | BOFU | Zielgruppe & Einstieg / ohne Ausbildung | No education-requirement field/filter; keyword only; no page. |
| CL-S28 | Absolventen Jobs / Trainee | Absolventen Jobs / Trainee | Transaktional | Berufseinsteiger / Hochschulabsolventen | BOFU | Zielgruppe & Einstieg / Absolventen & Trainee | Seniority appears only as source tags where supplied; not filterable; no page. |
| CL-S29 | Führungskräfte Jobs / Management | Führungskräfte Jobs / Management | Transaktional | Executive / Senior | BOFU | Zielgruppe & Einstieg / Führungskräfte | Seniority tag only where source supplies; no filter; no page. |
| CL-S30 | Jobs für Rentner | Jobs für Rentner | Transaktional | Senioren / Aktivrente | BOFU | Zielgruppe & Einstieg / Rentner | No age/target-group data or filter; age-based targeting out of scope; do not create page. |
| CL-S31 | Schülerjob ab 15 / 16 | Schülerjob ab 15 / 16 | Transaktional | Schüler | BOFU | Zielgruppe & Einstieg / Schülerjobs | No age/education field; age-specific targeting out of scope; do not create page. |
| CL-S32 | Englischsprachige Jobs Deutschland | Englischsprachige Jobs Deutschland | Transaktional | Expats / Tech / Konzerne | BOFU | Zielgruppe & Einstieg / englischsprachige Jobs | Language detection and description translation exist; no language/country filter; no English-jobs page claim. |
| CL-S34 | Pflege Jobs / Gesundheitswesen | Pflege Jobs / Gesundheitswesen | Transaktional | Medizin & Pflege | BOFU | Branche & Berufsfeld / Pflege & Gesundheit | No sector/occupation page or filter; keyword only; coverage unknown; no page until coverage proof. |
| CL-S35 | Jobs öffentlicher Dienst | Jobs öffentlicher Dienst | Transaktional | Verwaltung / Bund / Kommunen | BOFU | Branche & Berufsfeld / öffentlicher Dienst | Only IT-specific public-sector page exists; no general public-sector facet/workflow; do not broaden page claims; general intent deferred. |
| CL-S36 | Erzieher / Sozialpädagoge Jobs | Erzieher / Sozialpädagoge Jobs | Transaktional | Soziales & Bildung | BOFU | Branche & Berufsfeld / Soziales & Bildung | No sector page/filter; keyword only; coverage unknown; no page until coverage proof. |
| CL-S37 | Vertrieb / Sales Jobs | Vertrieb / Sales Jobs | Transaktional | Wirtschaft / B2B | BOFU | Branche & Berufsfeld / Vertrieb & Sales | No sector page/filter; keyword only; coverage unknown; no page until coverage proof. |
| CL-S38 | Marketing Manager Jobs | Marketing Manager Jobs | Transaktional | Medien & Kommunikation | BOFU | Branche & Berufsfeld / Marketing | No sector page/filter; keyword only; coverage unknown; no page until coverage proof. |
| CL-S39 | Handwerk Jobs / Elektriker / SHK | Handwerk Jobs / Elektriker / SHK | Transaktional | Handwerk & Bau | BOFU | Branche & Berufsfeld / Handwerk | No sector page/filter; keyword only; coverage unknown; no page until coverage proof. |
| CL-S40 | Logistik / Lagerhelfer / Fahrer | Logistik / Lagerhelfer / Fahrer | Transaktional | Transport & Logistik | BOFU | Branche & Berufsfeld / Logistik | No sector page/filter; keyword only; coverage unknown; no page until coverage proof. |
| CL-S41 | Gastronomie / Hotel Jobs | Gastronomie / Hotel Jobs | Transaktional | Gastgewerbe | BOFU | Branche & Berufsfeld / Gastronomie & Hotel | No sector page/filter; keyword only; coverage unknown; no page until coverage proof. |
| CL-S42 | Green Jobs / Nachhaltige Jobs | Green Jobs / Nachhaltige Jobs | Transaktional | Erneuerbare Energien / Umwelt | BOFU | Branche & Berufsfeld / Green Jobs | No green taxonomy/benefit field; keyword only; coverage unknown; no page until coverage proof. |
| CL-S43 | Startup Jobs | Startup Jobs | Transaktional | Startups / Scale-ups | BOFU | Branche & Berufsfeld / Startup | No company-stage/industry facet; keyword only; coverage unknown; no page until coverage proof. |
| CL-S44 | Beruf + Stadt (Long-Tail-Muster) | [Beruf] + [Stadt] (z.B. Buchhalter Frankfurt) | Transaktional / Local | Alle Branchen | BOFU / local | Long-Tail Muster / Beruf × Stadt | Manual role+city search works in UI; no role×city pages or prefill; radius/local proximity caveats; explain combination on existing pages, no mass role×city matrix. |
| CL-S45 | Quereinsteiger Homeoffice Teilzeit | Quereinsteiger Homeoffice Teilzeit | Transaktional | Kundenservice / Backoffice | BOFU | Long-Tail Muster / Mehrfach-Kombination | Teilzeit/workMode exist best-effort; Quereinsteiger has no filter; combined intent not faithfully satisfiable; no combination page. |
| CL-S46 | Gut bezahlte Jobs ohne Studium | Gut bezahlte Jobs ohne Studium | Informational / Transaktional | Industrie / Vertrieb / IT | TOFU–BOFU / guide-list | Long-Tail Muster / Ratgeber- & Listen-Suchen | Salary/education are not filterable (salary display only where source supplies); no salary/education guarantees; no editorial/list page now. |
| CL-S47 | Sofort anfangen Jobs | Sofort anfangen Jobs | Transaktional | Zeitarbeit / Logistik / Gastro | BOFU / urgency | Long-Tail Muster / Dringlichkeit | startDate displayed only where source supplies (BA); no start-date filter; no page. |
| CL-S48 | Jobs mit Hund erlaubt | Jobs mit Hund erlaubt | Transaktional | Büro / Agenturen | BOFU / niche | Long-Tail Muster / Kultur-Filter | No pet/benefits data in adapters; no page; out of scope. |

## 3. Intent- und Duplikatentscheidungen

- **Bestehende Produktcluster:** Die 30 Baseline-Begriffe verteilen sich vollständig auf `CL-01`–`CL-12`; `CL-02` umfasst zusätzlich die kontrollierte P0-Ergänzung `S02 Stellenangebote`; `CL-12` umfasst zusätzlich `S33 IT Jobs / Softwareentwickler`. Kein Baseline-Begriff ging verloren.
- **Exakte Wortstellungs-Synonyme:** `E02 KI Jobsuche ↔ E03 Jobsuche mit KI`, `E18 ATS Lebenslauf Check ↔ E19 ATS Check Lebenslauf`, `E22 Datenschutz bei KI-Bewerbungen ↔ E23 KI Bewerbung Datenschutz` bleiben als eigene Originaleinträge erhalten und sind jeweils im selben Cluster geführt.
- **Semantische Gruppen:** `S01/S02/S03` sind generische Headterms; `S02` wurde für die P0-Erweiterung zu `CL-02` gezogen, `S01/S03` bleiben außerhalb Scope. `S13 Minijob` und `S14 Nebenjob` sind semantisch verwandt, aber keine exakten Duplikate und bleiben getrennte Capability-Gap-Cluster. `S21/S22/S23` sind Homeoffice/Remote/100 %-Varianten und bilden gemeinsam `CL-S21` mit ausdrücklichen Produktgrenzen. `S45 Quereinsteiger Homeoffice Teilzeit` ist eine Komposition aus S26/S21/S11 und bleibt als eigener Gap-Cluster erhalten.
- **Mehrfachkonzepte innerhalb einer Zeile:** `S20`, `S28`, `S29`, `S31`, `S33`, `S34`, `S36`, `S37`, `S39`, `S40`, `S41`, `S42` enthalten Slash-Aliasse oder mehrere Begriffe; alle Varianten bleiben im Originalfeld erhalten und werden nicht als künstliche Einzelzeilen dupliziert.
- **Wettbewerber-Marken:** `S05`–`S10` sind ausschließlich navigatorische Markensuchen; sie sind `OUT_OF_SCOPE_COMPETITOR_BRAND` und dürfen nicht als Zielseiten, Vergleichsseiten oder Marken-Navigation umgesetzt werden.
- **Nicht-Zielgruppen-/Alterscluster:** `S30 Jobs für Rentner`, `S31 Schülerjob ab 15 / 16`, `S48 Jobs mit Hund erlaubt` sind außerhalb Scope bzw. ohne Daten-/Produktbeweis; keine Seiten.
- **Quereinstieg/Wiedereinstieg:** `S26` ist kein Jobsuche-Filter; `E27 Quereinstieg IT Jobs` bleibt im IT-Cluster `CL-12` als Ratgeber-/Orientierungsbedarf, während die CV-bezogene Quereinstieg-Erweiterung auf `/lebenslauf-analyse` unter `CL-S26` (P1) vorgeschlagen wird; beides ist getrennt zu halten.
- **Öffentlicher Dienst:** `S35 Jobs öffentlicher Dienst` (Jobsuche) ist nicht mit `E28 Bewerbung öffentlicher Dienst` (Bewerbungsverwaltung) identisch; nur der IT-spezifische Teil ist heute als `/berufsfelder/it-oeffentlicher-dienst` vorhanden; eine Verallgemeinerung ist nicht belegt.
- **Prioritäten:** P0 = `CL-02`, `CL-S11`, `CL-S12`, `CL-S21`; P1 = `CL-12`, `CL-14`, `CL-S26`, `CL-S44`. Alle übrigen Cluster sind `P2_DEFERRED` (31), `OUT_OF_SCOPE` (10) oder `EXISTING_SUFFICIENT` (6).

## 4. Quellen und Grenzen

Die vollständige maschinenlesbare Zuordnung mit Originalfeldern, Cluster-Dimensionen und Quell-IDs steht in [keyword-intelligence.json](keyword-intelligence.json). Die Baseline bleibt in `docs/marketing/KEYWORD-MATRIX.md` unverändert; F00-Messdaten und Suchmaschinenindex-Status bleiben `NO_DATA / ACCESS_BLOCKED` (siehe Discovery-Report und WG-C-Evidenz).
