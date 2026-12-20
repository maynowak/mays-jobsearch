# Keyword Intelligence — Suchanfragen-Arbeitsmarkt & Baseline-Konsolidierung

**Task:** `JM-SEO-MARKETING-ORCHESTRA-D` · **Status:** `KEYWORD INTELLIGENCE CONSOLIDATED — DISCOVERY ONLY` · **Date:** 2026-12-19
**Repository:** `maynowak/mays-jobsearch` · **Main baseline:** `0bd562e791acbb6636cae9d5e194fe325c926dbe` · **Version:** `2.16.0`
**Target market/language:** Deutschland / Deutsch · **Release impact of this discovery:** `NONE` · **Target version:** `UNASSIGNED`

> **Boundary:** This is read-only discovery and local documentation only. No product code, public page, route, sitemap, IndexNow allowlist, workflow, security gate, ruleset, version, release or deployment was changed. No search, indexing, Google/Bing, IndexNow, AWS or paid service was invoked. Source volume/relevance figures are **`UNVERIFIED_ESTIMATE`**, not measured demand. Missing external data is **`NO_DATA` / `ACCESS_BLOCKED`**, never `0` and never `PASS`.

## 1. Zweck und Ergebnis

Diese Datei konsolidiert die 48 Muster aus `suchanfragen_jobboersen_statistik.xlsx` (sechs Kategorien) mit der bestehenden qualitativen 30-Keyword-Matrix der Orchestra A. Jede Quelle bleibt mit ihrem Originalwortlaut und ihrer Zeilen-ID erhalten; nichts wird stillschweigend umbenannt oder gelöscht. Zusätzlich werden drei exakte Begriffe aus bestehenden Marketingdokumenten außerhalb der 30-zeiligen Matrix separat erfasst, damit keine Evidenz verloren geht.

**Konsolidierungsergebnis:** 48/48 Excel-Zeilen und 30/30 Baseline-Einträge sind stabil auf 55 Cluster abgebildet (12 produktbezogene Cluster, 1 breiter Jobbörsen-Out-of-Scope-Cluster, 1 lokaler Partial-Cluster, 6 Wettbewerber-Marken-Out-of-Scope-Cluster, 35 Source-only-Cluster). Die maschinenlesbare Wahrheit mit allen Originalfeldern liegt in [keyword-intelligence.json](keyword-intelligence.json). Suchintention und Funnel stehen in [SEARCH-INTENT-MATRIX.md](SEARCH-INTENT-MATRIX.md), Produkt-/Content-Fit in [KEYWORD-PRODUCT-FIT-MATRIX.md](KEYWORD-PRODUCT-FIT-MATRIX.md), Content-Vorschläge in [KEYWORD-CONTENT-ROADMAP.md](KEYWORD-CONTENT-ROADMAP.md).

## 2. Input-Provenienz

- **Datei:** `suchanfragen_jobboersen_statistik.xlsx`
- **Autorisierter lokaler Pfad:** `/home/dci-student/Downloads/suchanfragen_jobboersen_statistik.xlsx` (Provenienz: vom Owner bereitgestellte lokale Arbeitsmappe; keine externe Abfrage, kein Paid-Tool).
- **SHA-256:** `a372903872f03e9554543de27dae029283c3a77924389e9f039bb6c604bc9a50`
- **Größe:** 9.274 Bytes · **Excel-Metadaten:** erstellt/modifiziert `2026-12-19T15:42:36Z` (XML-Dokumenteigenschaften), Anwendung Microsoft Excel.
- **Sheets:** `Alle Suchbegriffe` (1 Kopfzeile + **48 Datenzeilen**, 6 Spalten) und `Kategorie-Auswertung` (1 Kopfzeile + **6 Kategorien**, 4 Spalten).


| Kategorie | Anzahl_Muster | Haupt_Intention | Anteil (%) |
| --- | --- | --- | --- |
| Allgemein & Navigation | 10 | Navigational | 20.8 |
| Arbeitsort & New Work | 5 | Transactional | 10.4 |
| Arbeitszeit & Modell | 10 | Transactional | 20.8 |
| Branche & Berufsfeld | 11 | Transactional | 22.9 |
| Long-Tail Muster | 5 | Transactional | 10.4 |
| Zielgruppe & Einstieg | 7 | Transactional | 14.6 |


Summe der Muster: 10 + 5 + 10 + 11 + 5 + 7 = **48** (Prozentsumme 99,9 % durch Rundung). Alle Volumen-/Relevanzangaben sind Schätzwerte aus der Quelle und werden durchgehend als **`UNVERIFIED_ESTIMATE`** geführt.

## 3. Normalisierung, IDs und Duplikate

- **Source IDs:** `S01`–`S48` in Sheet-Reihenfolge; Originalfelder (`keyword_pattern`, `category`, `estimated_volume_relevance`, `original_search_intent`, `audience_branch`, `notes_trends`) bleiben unverändert in JSON und Tabelle.
- **Baseline IDs:** `E01`–`E30` in Dokumentreihenfolge aus `docs/marketing/KEYWORD-MATRIX.md` §4; bestehende Reihenfolge und Wortlaut bleiben erhalten.
- **Zusatz-IDs:** `X01`–`X03` für drei exakte Phrasen aus direkt verwandten Dokumenten außerhalb der 30er-Matrix; sie sind als Dokumentationskonsistenz-Lücke markiert und nicht nachträglich in die historische Baseline eingerechnet.
- **Cluster IDs:** `CL-01`…`CL-14`, `OOS-01`…`OOS-06`, `CL-S11`…`CL-S48` (insgesamt 55 stabile IDs; siehe JSON).
- **Exakte Duplikate:** 0 unter den 48 Source-Strings; 0 unter den 30 Baseline-Strings; 0 exakte Source↔Baseline-Duplikate.
- **Synonyme/Near-Duplicates:** Baseline-Wortstellungspaare `E02 ↔ E03`, `E18 ↔ E19`, `E22 ↔ E23`; semantische Gruppen `S01/S02/S03` (generische Jobbörsen-Headterms), `S13/S14` (Minijob/Nebenjob, bewusst getrennt), `S21/S22/S23` (Homeoffice/Remote/100 %), sowie die Kombination `S45` (besteht aus Aspekten von S26/S21/S11, bleibt als eigener Gap-Cluster erhalten). Zeilen mit Slash-Aliassen oder mehreren Konzepten innerhalb einer Zeile (`S20`, `S28`, `S29`, `S31`, `S33`, `S34`, `S36`, `S37`, `S39`, `S40`, `S41`, `S42`) werden im JSON vollständig als Originalzeile bewahrt und als Aliasse desselben Clusters geführt.
- **Konsolidierungsentscheidung S02:** `Stellenangebote` wird als kontrollierte, leichte P0-Ergänzung auf `/ki-jobsuche` dem Cluster `CL-02` zugeordnet. `S01 Jobbörse` und `S03 Stellenmarkt` bleiben als breite Jobbörsen-Headterms in `CL-13` außerhalb des Scopes. Damit wird die P0-Vorgabe „`/ki-jobsuche` Expansion (Stellenangebote/passende Jobs)“ erfüllt, ohne eine Jobbörsen-/Massenclaim-Seite zu bauen.
- **Konsolidierungsentscheidung S21–S23:** `Homeoffice Jobs`, `Remote Jobs Deutschland`, `100 Prozent Homeoffice` bilden zusammen `CL-S21`; die Produktgrenzen (heuristischer Filter, kein exakter 100 %-Nachweis) stehen in der Produkt-Fit-Matrix.
- **Wettbewerber-Marken:** `S05`–`S10` (Arbeitsagentur Jobbörse, Indeed Jobs, StepStone Stellenangebote, LinkedIn Jobs, XING Stellenmarkt, Kleinanzeigen Jobs) sind `OUT_OF_SCOPE_COMPETITOR_BRAND`; keine Marken-Navigation, keine Vergleichsseiten, kein Targeting.

## 4. Source-Register — 48 Excel-Zeilen (Originalwortlaut erhalten)

Jede Zeile ist unten mit exaktem Originalbegriff, Kategorie, Schätzwert (ausdrücklich `UNVERIFIED_ESTIMATE`), Original-Suchintention, Zielgruppe/Branche und Besonderheiten/Trends wiedergegeben; die letzte Spalte nennt die stabile Cluster-ID. Die vollständige maschinenlesbare Fassung enthält zusätzlich `source_row`, `estimate_status` und alle Originalfelder.


| ID | Suchbegriff / Muster (Original) | Kategorie | Geschätztes Volumen / Relevanz (UNVERIFIED_ESTIMATE) | Suchintention (Original) | Zielgruppe / Branche (Original) | Besonderheiten & Trends (Original) | Cluster |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S01 | Jobbörse | Allgemein & Navigation | Hoch (Täglich Hunderttausende) | Navigational / Informational | Plattform-unabhängig | Basis-Suchbegriff | CL-13 |
| S02 | Stellenangebote | Allgemein & Navigation | Sehr Hoch | Transactional / Informational | Allgemein | Sehr häufig in Kombination mit Ort/Beruf | CL-02 |
| S03 | Stellenmarkt | Allgemein & Navigation | Hoch | Navigational | Allgemein | Eher klassischer Suchbegriff | CL-13 |
| S04 | Jobs in der Nähe | Allgemein & Navigation | Sehr Hoch | Local / Transactional | Lokal / Umkreis | Stark mobil genutzt (GPS-basiert) | CL-14 |
| S05 | Arbeitsagentur Jobbörse | Allgemein & Navigation | Sehr Hoch | Navigational | Bundesagentur für Arbeit | Stärkste Marken-Suchanfrage in DE | OOS-01 |
| S06 | Indeed Jobs | Allgemein & Navigation | Sehr Hoch | Navigational | Indeed | Direktsuche nach Aggregator | OOS-02 |
| S07 | StepStone Stellenangebote | Allgemein & Navigation | Hoch | Navigational | StepStone | Fokus auf Fach- und Führungskräfte | OOS-03 |
| S08 | LinkedIn Jobs | Allgemein & Navigation | Hoch | Navigational | LinkedIn | Fokus auf Akademiker, Tech & White-Collar | OOS-04 |
| S09 | XING Stellenmarkt | Allgemein & Navigation | Mittel | Navigational | XING / onlyfy | DACH-Fokus | OOS-05 |
| S10 | Kleinanzeigen Jobs | Allgemein & Navigation | Hoch | Navigational / Local | Kleinanzeigen | Stark für Nebenjobs, Gastro, Handwerk | OOS-06 |
| S11 | Teilzeit Jobs | Arbeitszeit & Modell | Sehr Hoch | Transactional | Allgemein | Oft kombiniert mit Wohnort | CL-S11 |
| S12 | Vollzeit Jobs | Arbeitszeit & Modell | Hoch | Transactional | Allgemein | Standard-Suchfilter | CL-S12 |
| S13 | Minijob | Arbeitszeit & Modell | Sehr Hoch | Transactional / Local | Allgemein | Inkl. Varianten wie '556 Euro Job' (aktuelle Grenze) | CL-S13 |
| S14 | Nebenjob | Arbeitszeit & Modell | Sehr Hoch | Transactional | Allgemein | Oft abends oder am Wochenende gesucht | CL-S14 |
| S15 | Werkstudent Jobs | Arbeitszeit & Modell | Hoch | Transactional | Studierende | Stark saisonal zu Semesterbeginn | CL-S15 |
| S16 | Praktikum | Arbeitszeit & Modell | Hoch | Transactional | Schüler / Studierende | Oft 'Pflichtpraktikum' oder 'freiwilliges Praktikum' | CL-S16 |
| S17 | Ausbildung 2027 | Arbeitszeit & Modell | Sehr Hoch | Transactional | Schulabgänger | Jahreszahl passt sich dynamisch an | CL-S17 |
| S18 | Duales Studium | Arbeitszeit & Modell | Mittel-Hoch | Transactional | Abiturienten | Oft mit Fachrichtung (z. B. BWL, Informatik) | CL-S18 |
| S19 | 4 Tage Woche Jobs | Arbeitszeit & Modell | Wachsend (Mittel) | Transactional | New Work | Stark steigender Trendbegriff | CL-S19 |
| S20 | Befristete Jobs / Saisonarbeit | Arbeitszeit & Modell | Mittel | Transactional | Gastronomie / Logistik | Saisonale Spitzen (Sommer/Weihnachten) | CL-S20 |
| S21 | Homeoffice Jobs | Arbeitsort & New Work | Sehr Hoch | Transactional | Remote / Hybrid | Einer der meistgesuchten Filterbegriffe | CL-S21 |
| S22 | Remote Jobs Deutschland | Arbeitsort & New Work | Hoch | Transactional | 100% Ortsunabhängig | Vor allem in IT, Marketing, Kundenservice | CL-S21 |
| S23 | 100 Prozent Homeoffice | Arbeitsort & New Work | Hoch | Transactional | 100% Remote | Abgrenzung zu hybriden Modellen | CL-S21 |
| S24 | Workation Jobs | Arbeitsort & New Work | Nische (Wachsend) | Transactional | Tech / Digital | Arbeiten aus dem EU-Ausland | CL-S24 |
| S25 | Jobs mit Firmenwagen | Arbeitsort & New Work | Mittel | Transactional | Vertrieb / Außendienst | Benefit-bezogene Suche | CL-S25 |
| S26 | Quereinsteiger Jobs | Zielgruppe & Einstieg | Sehr Hoch | Transactional | Branchenübergreifend | Extrem hohes Wachstum; oft ohne Ausbildung gesucht | CL-S26 |
| S27 | Jobs ohne Ausbildung | Zielgruppe & Einstieg | Hoch | Transactional | Helfer / Produktion / Logistik | Niedrigschwelliger Einstieg | CL-S27 |
| S28 | Absolventen Jobs / Trainee | Zielgruppe & Einstieg | Mittel-Hoch | Transactional | Berufseinsteiger | Fokus auf Hochschulabsolventen | CL-S28 |
| S29 | Führungskräfte Jobs / Management | Zielgruppe & Einstieg | Mittel | Transactional | Executive / Senior | Oft über Headhunter-Börsen | CL-S29 |
| S30 | Jobs für Rentner | Zielgruppe & Einstieg | Wachsend (Mittel) | Transactional | Senioren / Aktivrente | Stark wachsende Zielgruppe | CL-S30 |
| S31 | Schülerjob ab 15 / 16 | Zielgruppe & Einstieg | Mittel-Hoch | Transactional | Schüler | Ferienjobs und Nachhilfe | CL-S31 |
| S32 | Englischsprachige Jobs Deutschland | Zielgruppe & Einstieg | Hoch | Transactional | Expats / Tech / Konzerne | Besonders in Berlin, München, Frankfurt | CL-S32 |
| S33 | IT Jobs / Softwareentwickler | Branche & Berufsfeld | Sehr Hoch | Transactional | IT & Tech | Auch spezifisch: Python, Java, DevOps, KI | CL-12 |
| S34 | Pflege Jobs / Gesundheitswesen | Branche & Berufsfeld | Sehr Hoch | Transactional | Medizin & Pflege | Hoher Fachkräftemangel, viele Spezialbörsen | CL-S34 |
| S35 | Jobs öffentlicher Dienst | Branche & Berufsfeld | Sehr Hoch | Transactional | Verwaltung / Bund / Kommunen | Oft gesucht mit 'Interamt' oder 'Bund.de' | CL-S35 |
| S36 | Erzieher / Sozialpädagoge Jobs | Branche & Berufsfeld | Hoch | Transactional | Soziales & Bildung | Sehr hohe Nachfrage | CL-S36 |
| S37 | Vertrieb / Sales Jobs | Branche & Berufsfeld | Hoch | Transactional | Wirtschaft / B2B | Oft inkl. 'Account Manager' | CL-S37 |
| S38 | Marketing Manager Jobs | Branche & Berufsfeld | Hoch | Transactional | Medien & Kommunikation | Inkl. 'Online Marketing', 'Social Media' | CL-S38 |
| S39 | Handwerk Jobs / Elektriker / SHK | Branche & Berufsfeld | Hoch | Transactional | Handwerk & Bau | Starke regionale Suche | CL-S39 |
| S40 | Logistik / Lagerhelfer / Fahrer | Branche & Berufsfeld | Sehr Hoch | Transactional | Transport & Logistik | Auch 'LKW Fahrer Jobs' | CL-S40 |
| S41 | Gastronomie / Hotel Jobs | Branche & Berufsfeld | Hoch | Transactional | Gastgewerbe | Oft kombiniert mit Saison/Teilzeit | CL-S41 |
| S42 | Green Jobs / Nachhaltige Jobs | Branche & Berufsfeld | Wachsend (Mittel) | Transactional | Erneuerbare Energien / Umwelt | Spezialisierte Nischenbörsen | CL-S42 |
| S43 | Startup Jobs | Branche & Berufsfeld | Mittel | Transactional | Startups / Scale-ups | Fokus auf Großstädte (Berlin, München, Hamburg) | CL-S43 |
| S44 | [Beruf] + [Stadt] (z.B. Buchhalter Frankfurt) | Long-Tail Muster | Sehr Hoch (Summe) | Transactional / Local | Alle Branchen | Wichtigstes SEO-Muster für Stellenanzeigen | CL-S44 |
| S45 | Quereinsteiger Homeoffice Teilzeit | Long-Tail Muster | Hoch | Transactional | Kundenservice / Backoffice | Häufigste Mehrfach-Kombination | CL-S45 |
| S46 | Gut bezahlte Jobs ohne Studium | Long-Tail Muster | Mittel-Hoch | Informational / Transactional | Industrie / Vertrieb / IT | Ratgeber- und Listen-Suchen | CL-S46 |
| S47 | Sofort anfangen Jobs | Long-Tail Muster | Mittel-Hoch | Transactional | Zeitarbeit / Logistik / Gastro | Hohe Dringlichkeit beim Bewerber | CL-S47 |
| S48 | Jobs mit Hund erlaubt | Long-Tail Muster | Nische (Stabil) | Transactional | Büro / Agenturen | Spezifischer Kultur-Filter | CL-S48 |


## 5. Baseline-Register — 30 bestehende Keywords (erhalten)

Quelle: `docs/marketing/KEYWORD-MATRIX.md` §4. Die 30 Einträge bleiben vollständig erhalten; die Prioritätsspalte gibt die historische Matrix-Priorität wieder (qualitativ, keine Volumenrangfolge).


| ID | Keyword (Original) | Suchintention | Zielgruppe | Produktfunktion | Vorgeschlagene Seite | Historische Priorität | Evidenz/Begründung | Cluster |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E01 | May’s Job Matcher | Navigational | Bestandskunden/Interessierte | Gesamtprodukt | / | P0 | Marke; bestehende Landingpage | CL-01 |
| E02 | KI Jobsuche | Produktbezogen/transaktional | Tech-/Digital-Fachkräfte, aktive Suchende | Öffentliche Suche + KI-Matching | /ki-jobsuche | P0 | Kernfunktion; bestehende Landing-Metadaten | CL-02 |
| E03 | Jobsuche mit KI | Produktbezogen | Aktive Suchende | Suche + KI-Bewertung | /ki-jobsuche | P0 | Kernfunktion; Suchintention | CL-02 |
| E04 | KI Job Matcher | Produktbezogen | Tech-/Digital-Fachkräfte | Matching mit Score/Begründung | /ki-jobsuche | P0 | Produktkategorie; README | CL-02 |
| E05 | Job Matcher | Produktbezogen | Aktive Suchende | Matching | /job-matching | P1 | Markennahes Gattungswort; hohe Überschneidung mit Marke | CL-03 |
| E06 | Job Matching | Produktbezogen/informativ | Aktive Suchende | Matching | /job-matching | P1 | Erklärt Funktion; Abgrenzung zu Jobbörse | CL-03 |
| E07 | Passende Jobs finden | Transaktional/informativ | Aktive Suchende | Suche + Passung | /ki-jobsuche | P1 | Bestehender Claim „Finde Jobs, die wirklich zu dir passen“ | CL-02 |
| E08 | Stellenanzeige mit Lebenslauf vergleichen | Produktbezogen | Tech, Quereinsteiger | ATS-/Profilvergleich | /job-matching | P1 | Kernnutzen; ATS-/Matching-Funktion | CL-03 |
| E09 | Bewerbungen verwalten | Produktbezogen | Menschen mit vielen Bewerbungen | Bewerbungsverwaltung | /bewerbungsverwaltung | P0 | Kernfunktion; Status/Wiedervorlagen | CL-04 |
| E10 | Bewerbungsmanager | Produktbezogen | Viel-Bewerber | Bewerbungsverwaltung | /bewerbungsverwaltung | P0 | Gattungsbegriff; hohe Produktintention | CL-04 |
| E11 | Bewerbungstracker | Produktbezogen | Viel-Bewerber | Status/Wiedervorlagen | /bewerbungsverwaltung | P0 | Gattungsbegriff; Tool-Intention | CL-04 |
| E12 | Bewerbungen organisieren | Produktbezogen/informativ | Viel-Bewerber | Übersicht, Status, Dokumente | /bewerbungsverwaltung | P1 | Nutzenorientierte Variante | CL-04 |
| E13 | Anschreiben mit KI | Produktbezogen | Aktive Bewerber | KI-Anschreiben, Versionen | /bewerbungsverwaltung | P1 | Belegte Funktion; Vorschlag, keine Garantie | CL-04 |
| E14 | Lebenslauf analysieren | Produktbezogen/informativ | Quereinsteiger, Tech, alle | CV-Import/-Analyse | /lebenslauf-analyse | P0 | Kernfunktion; CV-Workspace | CL-05 |
| E15 | Lebenslauf mit KI optimieren | Produktbezogen/informativ | Aktive Bewerber | Nur ATS-bezogene Formulierungsvorschläge; keine allgemeine CV-Optimierung als erreichbare UI-Funktion belegt | /ats-analyse (später) | P2 (bedingt) | Product Review: /api/v1/cv-improvement* ist nicht als erreichbare Route/UI bestätigt; ATS-Analyse liefert belegte Vorschläge | CL-06 |
| E16 | Lebenslauf erstellen | Produktbezogen/transaktional | Berufseinsteiger, Quereinsteiger | Strukturierter Editor, Templates | /lebenslauf-analyse | P1 | CV-Builder; kein reiner Template-Claim | CL-05 |
| E17 | CV Builder | Produktbezogen | Tech, internationale Bewerber | Strukturierter CV-Editor | /lebenslauf-analyse | P1 | Fachbegriff; Produktfunktion belegt | CL-05 |
| E18 | ATS Lebenslauf Check | Produktbezogen | Tech, aktive Bewerber | ATS-orientierte Analyse | /ats-analyse | P0 | Hohe Tool-Intention; Funktion belegt | CL-07 |
| E19 | ATS Check Lebenslauf | Produktbezogen | Aktive Bewerber | ATS-orientierte Analyse | /ats-analyse | P0 | Variante; gleiche Intention | CL-07 |
| E20 | ATS Analyse | Produktbezogen/informativ | Aktive Bewerber | ATS-Analyse pro Stelle | /ats-analyse | P1 | Erklärt Grenzen und Nutzen | CL-07 |
| E21 | Bewerbung mit ChatGPT | Informativ | Nutzer externer KI-Assistenten | MOCEF-Markdown-Austausch | später /mocef oder Abschnitt /ki-jobsuche | P1 (später) | Kein direkter ChatGPT-Connector; Remote-Writes in der aktuellen Version weiterhin blockiert (seit 2.9.0) | CL-08 |
| E22 | Datenschutz bei KI-Bewerbungen | Informativ | Datenschutzbewusste | Session/Konto/Consent | /datenschutzprinzipien | P1 | Vertrauensintention; bestehende Prinzipien-Seite | CL-09 |
| E23 | KI Bewerbung Datenschutz | Informativ | Datenschutzbewusste | Consent Center | /datenschutzprinzipien | P1 | Variante; keine neue Seite nötig | CL-09 |
| E24 | IT Jobs finden | Transaktional/regional | IT-Fachkräfte | Suche | später C | P1 (später) | Breit; benötigt Region-/Rollen-Tiefe | CL-12 |
| E25 | Softwareentwickler Jobs | Regional/transaktional | Softwareentwickler | Suche | später C | P2 | Erst mit belegter Stellenabdeckung | CL-12 |
| E26 | Cloud Engineer Jobs | Regional/transaktional | Cloud Engineers | Suche | später C | P2 | Erst mit belegter Stellenabdeckung | CL-12 |
| E27 | Quereinstieg IT Jobs | Informativ/regional | Quereinsteiger | Suche + CV-Unterstützung | später C | P2 | Benötigt echten Ratgeber, keinen Thin-Content | CL-12 |
| E28 | Bewerbung öffentlicher Dienst | Informativ | Public-Sector-Bewerber | Bewerbungsverwaltung (allgemein) | zurückstellen | P2 | Kein spezieller Public-Sector-Workflow belegt | CL-11 |
| E29 | Lebenslauf Vorlage | Informativ/transaktional | Berufseinsteiger, Quereinsteiger | CV-Templates | zurückstellen | P2 | Sehr wettbewerbsintensiv; nur drei In-App-Templates, keine Musterbibliothek | CL-10 |
| E30 | Jobsuche ohne Anmeldung | Produktbezogen | Aktive Suchende | Öffentliche Suche | /ki-jobsuche | P2 | Belegt; als Vertrauens-/Einstiegsargument | CL-02 |


### 5.1 Zusatzvarianten außerhalb der 30er-Baseline (separat erhalten)


| ID | Exakter Begriff | Quelldokument | Referenz | Hinweis | Cluster |
| --- | --- | --- | --- | --- | --- |
| X01 | Lebenslauf online bearbeiten | docs/marketing/KEYWORD-EVIDENCE.md | lines 23, 42 | P1, /lebenslauf-analyse, Lebenslaufanalyse, NO_DATA / ACCESS_BLOCKED; outside the 30-term KEYWORD-MATRIX §4 baseline | CL-05 |
| X02 | ATS Analyse Bewerbung | docs/marketing/KEYWORD-EVIDENCE.md | lines 25, 42 | P1, /ats-analyse, ATS-Analyse, NO_DATA / ACCESS_BLOCKED; outside the 30-term KEYWORD-MATRIX §4 baseline | CL-07 |
| X03 | Matching Score | docs/marketing/CONTENT-ROADMAP.md | line 50 | Ergänzende Keywords für /job-matching; outside the 30-term KEYWORD-MATRIX §4 baseline | CL-03 |


**Dokumentationskonsistenz-Befund (nicht in Discovery geändert):** `KEYWORD-EVIDENCE.md` führt `Lebenslauf online bearbeiten` und `ATS Analyse Bewerbung` in seiner priorisierten Liste, obwohl beide nicht in den 30 Zeilen der `KEYWORD-MATRIX.md` §4 stehen; `CONTENT-ROADMAP.md` ergänzt `Matching Score`. Die drei Begriffe sind hier separat inventarisiert und gemappt (`X01`→`CL-05`, `X02`→`CL-07`, `X03`→`CL-03`), ohne die historische Baseline umzuschreiben. Weitere bestehende Dokumentdrifts (z. B. 9-URL-Listen in `docs/seo/MULTI-ENGINE-INDEXING.md` gegenüber den aktuell 19 öffentlichen Routen) sind im Discovery-Report dokumentiert, nicht verändert.

## 6. Cluster-Übersicht und Zählwerte


| Scope / Kennzahl | Anzahl | Bedeutung |
| --- | --- | --- |
| OWNED_PRODUCT | 12 | Bestehende oder geplante Produkt-/Content-Cluster (CL-01–CL-12) |
| OUT_OF_SCOPE_BROAD_JOB_BOARD | 1 | CL-13: generische Jobbörsen-/Stellenmarkt-Headterms, außerhalb Strategie |
| LOCAL_PROXIMITY_PARTIAL | 1 | CL-14: lokale Nähe/Umkreis; teilweise Produktunterstützung, P1-Expansion nur mit Caveats |
| OUT_OF_SCOPE_COMPETITOR_BRAND | 6 | OOS-01–OOS-06: Wettbewerber-Marken, kein Targeting |
| SOURCE_ONLY_CLUSTER | 35 | CL-S11…CL-S48: Source-only; keine eigenen Seiten ohne Produkt-/Coverage-Beweis |
| Cluster gesamt | 55 | stabile IDs; vollständige Definitionen in JSON/SEARCH-INTENT-MATRIX |
| Prioritäten | P0: 4 · P1: 4 · EXISTING_SUFFICIENT: 6 · P2_DEFERRED: 31 · OUT_OF_SCOPE: 10 | product-fit/intent-basiert, nicht nach geschätztem Volumen |


**Priorisierte Cluster (nicht nach Volumen):**
- **P0 (4):** `CL-02` (KI Jobsuche/Stellenangebote/passende Jobs auf `/ki-jobsuche`), `CL-S11` (Teilzeit Jobs), `CL-S12` (Vollzeit Jobs), `CL-S21` (Homeoffice/Remote/Hybrid) — alle vier als bestehende `/ki-jobsuche`-Erweiterung, keine neue Seite.
- **P1 (4):** `CL-12` (IT Jobs/Softwareentwickler; bestehende 6 IT-Rollen-Seiten + optionaler Hub-Kandidat), `CL-14` (Jobs in der Nähe/Umkreis; bestehende Regionalseiten), `CL-S26` (Quereinsteiger Jobs; CV-scoped auf `/lebenslauf-analyse`), `CL-S44` (Beruf+Stadt; kombinierte Suche auf `/ki-jobsuche` erklären).
- **EXISTING_SUFFICIENT (6):** `CL-01`, `CL-03`, `CL-04`, `CL-05`, `CL-07`, `CL-09`.
- **P2_DEFERRED (31)** und **OUT_OF_SCOPE (10):** Details in der Produkt-/Roadmap-Matrix; keine Implementierung in Discovery.

## 7. Herkunfts-/Evidenzgrenzen

- **Source estimates:** Alle 48 Excel-Schätzwerte bleiben `UNVERIFIED_ESTIMATE`; sie sind weder Suchvolumen noch Nachfrage, Ranking, Abdeckung oder Traffic-Beweis.
- **Measured demand:** `NO_DATA / ACCESS_BLOCKED` — GSC, Bing Webmaster, Bing Keyword Research und Bing AI Performance sind lokal nicht verfügbar; keine erfundenen Zahlen.
- **Search-engine index status:** Per-URL-Google/Bing-Indexstatus ist für alle aktuellen 19 URLs und neue Kandidaten-URLs `NOT_VERIFIED / ACCESS_BLOCKED`; Google Search Console `ACCESS_BLOCKED / NO_DATA`. Historische Owner-Evidenz aus Bing ist präzise begrenzt: 2026-12-09 08:47 MEZ 9 eingereichte URLs sichtbar (Source Self, Workflow 48254906381, HTTP 200; `OWNER_REPORTED`, kollektive Beobachtung, keine per-URL-Bestätigung, kein Screenshot) und 2026-12-12 13:07 CET Bing Live-Re-Test auf Production 2.12.3 (`c9c72292`): PASS, `LIVE_INDEXABLE TRUE`, SEO-GEO-Fehler 0, Meta-Description-Warnung behoben, OpenGraph erkannt (`OWNER_VERIFIED`, screenshot-verifiziert) — Live-Indexierbarkeit ist keine Indexierung; regulärer Crawl `NOT_VERIFIED`, Indexierung `NOT_VERIFIED`. Technische Indexierbarkeit ist davon getrennt.
- **Source coverage:** Keine Live-Stellenabdeckung oder Verfügbarkeitszahlen gemessen; bestehende Quellen sind konfigurationsabhängig und begrenzt (Details in der Produkt-Fit-Matrix).
- **Historische Dokumente:** `KEYWORD-MATRIX.md`, `KEYWORD-EVIDENCE.md`, `SEO-MARKETING-STRATEGY.md`, `CONTENT-ROADMAP.md`, `SEO-ANALYTICS-BASELINE.md`, `SEO-KPI-MATRIX.md`, `SEO-MEASUREMENT-PLAN.md`, `SEO-INDEXING-STATUS.md`, `seo-analytics-baseline-snapshot.json` und `docs/seo/MULTI-ENGINE-INDEXING.md` bleiben unverändert erhalten; F00 bleibt historisch auf `2026-12-09`, Version 2.12.1 und 9 URLs fixiert.
- **Keine Implementierungszusage:** Diese Datei ist Discovery; die nächsten Schritte benötigen getrennte Owner-Freigabe.
