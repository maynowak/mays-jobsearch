# Content-Roadmap — May’s Job Matcher

**Status:** Orchestra A · priorisierter Content-Plan, keine Implementierung  
**Stand:** 2026-12-08  
**Produktbasis:** Production 2.11.0 · `bf2da3e6`  
**Grenze:** Diese Datei beschreibt Seiten und Claims. Sie implementiert keine Seiten, ändert keine Sitemap und keine privaten Routen.

---

## 1. Prinzipien

- **Ein Problem pro Seite.** Keine generische „Alles über Bewerbung“-Seite.
- **Eine belegte Produktfunktion als Beweis.** Jede Seite erklärt, was tatsächlich vorhanden ist, und wo die Grenze liegt.
- **Keine Massen-Landingpages.** Fünf Pilotseiten, danach evaluieren.
- **Keine Erfolgsgarantien.** Keine „100 % ATS“, „garantiert passende Jobs“ oder „mehr Einladungen“-Versprechen.
- **Keine privaten Daten.** Keine echten CVs, Bewerbungen, Kontaktdaten oder privaten URLs in Marketinginhalten.
- **Indexierung nur öffentlicher Seiten.** App-Routen bleiben `noindex`; `/search` und der CV-Workspace sind öffentlich/session-basiert, dauerhafte Profil-/Bewerbungsdaten erfordern Login.
- **Bestehende Startseite bleibt Marken-/Überblicksseite.** Die neuen Seiten sind intent-spezifische Vertiefungen, keine Ersatz-Homepage.
- **Deutsch zuerst.** Englische Versionen erst nach deutscher Abnahme und nur mit konsistenten Claims.

---

## 2. Pilotseiten (fünf)

### 2.1 `/ki-jobsuche`

| Feld | Inhalt |
|---|---|
| **Zielgruppe** | Aktiv suchende Tech-/Digital-Fachkräfte; allgemeine aktive Suchende |
| **Nutzerproblem** | Zu viele ähnliche Stellen; unklar, welche zur eigenen Erfahrung passen; keine Zeit für jede Anzeige |
| **Primäres Keyword** | KI Jobsuche |
| **Ergänzende Keywords** | Jobsuche mit KI, KI Job Matcher, passende Jobs finden, Jobsuche ohne Anmeldung |
| **Seitentitel** | KI-Jobsuche mit Passungsvergleich \| May’s Job Matcher |
| **Meta-Description** | Starte deine Jobsuche mit individuellen Suchprofilen und optionalem KI-Matching. Vergleiche Stellen, Anforderungen und deine Qualifikationen in May’s Job Matcher. |
| **Inhaltsstruktur** | H1 KI-Jobsuche; Einstieg ohne Anmeldung; Suchprofil; Stellenquellen; KI-Matching; Score/Begründung/Vorbereitungsfrage; Grenzen; Datenschutz; FAQ; CTA |
| **Belegte Funktion** | Öffentliche Suche, Suchprofil, Keyword-Vorauswahl, optionale KI-Bewertung von max. 10 Kandidaten, bis zu zehn bewertete Kandidaten mit Score; die fünf besten zusätzlich mit Begründung und Vorbereitungsfrage |
| **Call-to-Action** | **„Jobsuche starten“** → `/search`; sekundär „Matching verstehen“ → `/job-matching` |
| **Interne Verlinkung** | `/job-matching`, `/lebenslauf-analyse`, `/bewerbungsverwaltung`, `/datenschutzprinzipien` |
| **Datenschutzanforderungen** | Suche ohne Login möglich; KI-Nutzung transparent erklären; keine Aussage „anonym“; keine CV-Rohdaten in Marketing; AI-Consent nur dort, wo tatsächlich AI genutzt wird |
| **Umsetzungsaufwand** | Mittel: Content + öffentliche Seite + interne Links; keine neue Produktlogik |
| **Priorität** | **P0** |

### 2.2 `/job-matching`

| Feld | Inhalt |
|---|---|
| **Zielgruppe** | Tech-/Digital-Fachkräfte, aktive Suchende mit Anspruch an Passung |
| **Nutzerproblem** | Ein Titel passt, aber Anforderungen, Skills und Kontext sind unklar; Bewerbungen werden zu breit gestreut |
| **Primäres Keyword** | Job Matcher |
| **Ergänzende Keywords** | Job Matching, Stellenanzeige mit Lebenslauf vergleichen, Matching Score |
| **Seitentitel** | Job Matcher: Stellen und Profil nachvollziehbar vergleichen \| May’s Job Matcher |
| **Meta-Description** | Vergleiche Stellenanforderungen mit deinem Profil: nachvollziehbarer Score, Begründung und Vorbereitungsfrage – als Entscheidungshilfe, nicht als Erfolgsgarantie. |
| **Inhaltsstruktur** | H1 Job Matcher; Warum ein Score allein nicht reicht; Wie die Bewertung entsteht; Score/Begründung/Vorbereitungsfrage; Rollen- vs. Anforderungsabdeckung (ATS-Bezug); Grenzen; Datenschutz; FAQ; CTA |
| **Belegte Funktion** | Optionale KI-Bewertung, Score, Begründung, Vorbereitungsfrage; ATS-/Anforderungsvergleich als eigener Schritt |
| **Call-to-Action** | **„Passende Jobs finden“** → `/search`; sekundär „ATS-Analyse ansehen“ → `/ats-analyse` |
| **Interne Verlinkung** | `/ki-jobsuche`, `/ats-analyse`, `/lebenslauf-analyse`, `/bewerbungsverwaltung` |
| **Datenschutzanforderungen** | Keine Garantie; AI-Einsatz und Datenfluss erklären; keine „anonyme“ Aussage; CV-/Profilübermittlung nur mit Consent |
| **Umsetzungsaufwand** | Mittel |
| **Priorität** | **P1** |

### 2.3 `/bewerbungsverwaltung`

| Feld | Inhalt |
|---|---|
| **Zielgruppe** | Menschen mit vielen laufenden Bewerbungen; aktive Suchende |
| **Nutzerproblem** | Status, Fristen, Wiedervorlagen, Anschreiben und Unterlagen sind über Notizen, Tabellen und Dateien verteilt |
| **Primäres Keyword** | Bewerbungen verwalten |
| **Ergänzende Keywords** | Bewerbungsmanager, Bewerbungstracker, Bewerbungen organisieren, Anschreiben mit KI |
| **Seitentitel** | Bewerbungen verwalten: Status, Fristen und Unterlagen \| May’s Job Matcher |
| **Meta-Description** | Organisiere Bewerbungen mit Statusverlauf, Wiedervorlagen und Anschreiben an einem Ort. Session- oder Konto-Speicherung im freigegebenen Limited Pilot – transparent und einwilligungsbasiert. |
| **Inhaltsstruktur** | H1 Bewerbungen verwalten; Das Problem verstreuter Unterlagen; Übersicht/Status/Verlauf; Wiedervorlagen; Anschreiben; nach Login Session vs. Konto; Export; Löschmarker statt physischer Löschung; Datenschutz; FAQ; CTA |
| **Belegte Funktion** | Login erforderlich; Bewerbungsentwürfe, Übersicht, Filter, Statusverlauf, Wiedervorlagen, eigene/KI-Anschreiben, Export; Löschung setzt Löschmarker, keine sofortige physische Löschung; nach Login Session- oder RIS-Konto-Speicherung (Limited Pilot) |
| **Call-to-Action** | **„Bewerbungen organisieren“** → `/profil` (Login erforderlich; danach Session- oder Konto-Speicherung) |
| **Interne Verlinkung** | `/job-matching`, `/lebenslauf-analyse`, `/datenschutzprinzipien` |
| **Datenschutzanforderungen** | Keine echten Bewerbungsdaten; separate Anwendungseinwilligung; keine „automatische Bewerbung“; keine Garantie auf Einladungen. KI-Anschreiben ist eine separate explizite AI-Aktion; Output ist Vorschlag; Datenschutz-/AI-Provider-Hinweis verlinken. Löschung nur als Löschmarker erklären. |
| **Umsetzungsaufwand** | Mittel |
| **Priorität** | **P0** |

### 2.4 `/lebenslauf-analyse`

| Feld | Inhalt |
|---|---|
| **Zielgruppe** | Quereinsteiger, Wiedereinsteiger, Tech-/Digital-Fachkräfte, Berufseinsteiger |
| **Nutzerproblem** | Der eigene CV ist unstrukturiert; Erfahrung ist schwer in Rollen und ATS-lesbare Unterlagen zu übersetzen |
| **Primäres Keyword** | Lebenslauf analysieren |
| **Ergänzende Keywords** | Lebenslauf erstellen, CV Builder; allgemeine „Lebenslauf mit KI optimieren“ erst nach belegter UI-Funktion |
| **Seitentitel** | Lebenslauf analysieren und strukturiert bearbeiten \| May’s Job Matcher |
| **Meta-Description** | Importiere deinen Lebenslauf, prüfe erkannte Angaben und bearbeite ihn in einem strukturierten Editor – mit lokaler PDF-Textextraktion und optionaler KI-Unterstützung. |
| **Inhaltsstruktur** | H1 Lebenslauf analysieren; lokaler PDF-Import; Prüfliste statt automatischer Übernahme; strukturierter Editor; Templates; Export; ATS-bezogene Formulierungsvorschläge nur auf separater ATS-Seite; Speicherung/Consent; Grenzen; FAQ; CTA |
| **Belegte Funktion** | PDF-Textextraktion im Browser, Importprüfung, acht Abschnitte, drei Templates, PDF-Export, optionale KI-Profil-Extraktion, optionale dauerhafte Speicherung im Limited Pilot. Allgemeine CV-Verbesserung ist **nicht** als erreichbare UI-Funktion belegt; ATS-bezogene Vorschläge gehören zu `/ats-analyse`. |
| **Call-to-Action** | **„Lebenslauf bearbeiten“** → `/cv-builder/workspace`; sekundär „ATS-Check verstehen“ → `/ats-analyse` |
| **Interne Verlinkung** | `/ats-analyse`, `/bewerbungsverwaltung`, `/job-matching` |
| **Datenschutzanforderungen** | PDF-Datei wird im Browser gelesen; extrahierter Text wird für die gewählte CV-/Profilanalyse verarbeitet; KI-Formulierungen sind separate explizite Aktionen. Keine „PDF/alle Daten bleiben lokal“-Pauschale. CV-Einwilligung mit explizitem Art.-9-Hinweis/Checkbox; sensible Kategorien vermeiden; dauerhafte Speicherung nur im freigegebenen Limited Pilot. |
| **Umsetzungsaufwand** | Mittel |
| **Priorität** | **P1** |

### 2.5 `/ats-analyse`

| Feld | Inhalt |
|---|---|
| **Zielgruppe** | Aktive Tech-/Digital-Bewerber, Quereinsteiger mit ATS-Unsicherheit |
| **Nutzerproblem** | Unklar, ob die eigene Bewerbung die Anforderungen der Stelle sichtbar abdeckt; einzelne Scores sind oft nicht erklärbar |
| **Primäres Keyword** | ATS Lebenslauf Check |
| **Ergänzende Keywords** | ATS Check Lebenslauf, ATS Analyse |
| **Seitentitel** | ATS-Lebenslauf-Check: Anforderungen und Qualifikationen vergleichen \| May’s Job Matcher |
| **Meta-Description** | Prüfe für eine konkrete Stelle, welche Anforderungen dein Profil abdeckt und wo Lücken oder unklare Angaben liegen – mit nachvollziehbarer ATS-orientierter Analyse. |
| **Inhaltsstruktur** | H1 ATS-Lebenslauf-Check; was ATS bedeutet; Rollen- und Anforderungsabdeckung; „Nicht ausreichend bewertbar“; was der Check nicht ist; KI-Formulierungen nur mit Consent; Grenzen; FAQ; CTA |
| **Belegte Funktion** | ATS-orientierte Analyse für eine konkrete Stelle, vollständige Stellenbeschreibung, getrennte Rollen-/Anforderungsabdeckung, unklare Fälle markiert, optionale KI-Formulierungen mit Consent |
| **Call-to-Action** | **„Jobs finden und ATS prüfen“** → `/search`; sekundär „Lebenslauf vorbereiten“ → `/lebenslauf-analyse` |
| **Interne Verlinkung** | `/lebenslauf-analyse`, `/job-matching`, `/bewerbungsverwaltung` |
| **Datenschutzanforderungen** | Keine ATS-Zertifizierung oder Ranking-Garantie; keine „100 % ATS“-Aussage; AI-Consent separat; keine echten Bewerbungsdaten |
| **Umsetzungsaufwand** | Mittel |
| **Priorität** | **P1** |

---

## 3. Launch-Reihenfolge

1. **Welle 1:** `/ki-jobsuche` + `/job-matching` — Kernversprechen und gegenseitige Verlinkung.
2. **Welle 2:** `/bewerbungsverwaltung` + `/lebenslauf-analyse` + `/ats-analyse` — Bewerbungs-Workspace und Vertiefung.
3. **Nach Evaluation:** `/funktionen`-Hub, `/mocef`, `/ratgeber`, Rollen-/Regionalseiten und Template-Seiten nur bei belegtem Mehrwert.

Die Startseite bleibt die Marken- und Überblicksseite. Die Pilotseiten müssen sich gegenseitig verlinken und jeweils auf die konkrete Funktion führen.

---

## 4. Zurückgestellte Seiten

| URL-Vorschlag | Thema | Entscheidung | Begründung |
|---|---|---|---|
| `/mocef` | KI-Interoperabilität | später | Manueller Markdown-Austausch; Remote-Writes in der aktuellen Version weiterhin blockiert (seit 2.9.0); Kontakt/Notizen/Anschreiben/CV standardmäßig ausgeschlossen, nur opt-in; kein direkter ChatGPT-Connector |
| `/funktionen` | Produktübersicht | später | Sinnvoller Hub, aber intent-schwach; erst nach den fünf Intent-Seiten |
| `/lebenslauf-vorlagen` | Templates/Beispiele | später | Hohe Konkurrenz, Thin-Content-Risiko; echte Templates und redaktioneller Mehrwert nötig |
| `/ratgeber` | allgemeine Bewerbungsthemen | später | Breites Content-Portal; nicht ohne Redaktion und eindeutige Produktbrücke |
| `/berufe/...` | Rollen-Landingpages | später | Nur mit belegter Stellenabdeckung und echtem Mehrwert; sonst Keyword-Farm |
| `/regionen/...` | regionale Jobseiten | später | Wie Rollen; benötigt Daten-/Content-Tiefe |
| `/bewerbung-oeffentlicher-dienst` | Public-Sector-Ratgeber | zurückstellen | Kein spezieller Produkt-Workflow belegt |
| `/bewerbung-mit-chatgpt` | externer KI-Workflow | später | MOCEF-Seite erst nach Produkt-/Privacy-Freigabe; keine direkte Integration behaupten |

---

## 5. Technische und redaktionelle Anforderungen pro Seite

- Eindeutige H1, Title und Meta-Description; kein Duplicate Content.
- Canonical auf die jeweilige öffentliche URL.
- Nur öffentliche Seite; keine App-Routen indexieren.
- Mindestens ein interner Link zur konkreten Funktion und zwei thematische Links.
- Keine privaten Daten, keine echten Nutzerstimmen, keine erfundenen Studien.
- Quellen-/Grenzen-Abschnitt bei ATS-/KI-Aussagen.
- CTA erst nach ausreichender Erklärung; kein irreführender „kostenlos“-Claim ohne Preisprüfung.
- Mobile Lesbarkeit, klare Überschriften, keine überlangen Textwände.
- Barrierefreiheit: semantische Struktur, Fokus, ausreichende Kontraste.
- Datenschutz-/Consent-Links auf jeder Seite, die KI oder Speicherung erwähnt.

---

## 6. Acceptance für Orchestra B

- Fünf Pilotseiten (oder freigegebene Teilmenge) sind öffentlich, kanonisch und indexierbar.
- Jede Seite nennt eine belegte Funktion, eine Grenze und einen CTA.
- Keine privaten Routen in Sitemap/Indexierung; bestehende `noindex`-Grenzen unverändert.
- Interne Verlinkung und Startseiten-Konsistenz geprüft.
- Keine unbelegten Erfolgs-, Datenschutz- oder Wettbewerbsbehauptungen.
- Sitemap enthält die neuen öffentlichen URLs erst nach Implementierung und Freigabe.
- Keine neuen Tracking-Dienste, keine Versionsänderung.

---

## 7. Evidenz

- `README.md` — Funktionsumfang und Grenzen.
- `docs/USER_GUIDE.md` — tatsächliche UI-Abläufe.
- `docs/ARCHITECTURE.md` — Matching/ATS/CV/MOCEF.
- `docs/API_CONTRACT.md` — Endpunkte und Consent.
- `docs/seo/MULTI-ENGINE-INDEXING.md` — bestehende Sitemap-/IndexNow-Grenzen.
- Marktquellen: siehe `docs/reports/JM-SEO-MARKETING-STRATEGY-01.md` (Abrufdatum 2026-12-08).
