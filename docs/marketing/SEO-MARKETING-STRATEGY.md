# SEO- und Marketingstrategie — May’s Job Matcher

**Status:** Orchestra A — Strategieentwurf für Owner-Review
**Stand:** 2026-12-08
**Produktbasis:** Production 2.11.0 · Release-Commit `bf2da3e696b3b502690b3f229833e25d78217db0`
**Canonical:** `https://www.mays-job-matcher.app`
**Scope:** Strategie und Content-Planung. Keine Produktimplementierung, kein Deployment, keine Versionsänderung.

---

## 1. Executive Summary

May’s Job Matcher sollte nicht als weitere Jobbörse vermarktet werden. Die belegbare Position ist eine **individuelle Jobsuche mit KI-gestütztem Vergleich und einem strukturierten Bewerbungs-Workspace**: Stellen finden, Passung einordnen, Unterlagen vorbereiten und Bewerbungen organisieren – mit sichtbarer Kontrolle über Speicherung und Einwilligungen.

Die erste Marketingphase konzentriert sich auf drei Gruppen:

1. **Aktiv suchende Tech-/Digital-Fachkräfte** (Software, IT, Cloud, Data, Product) — hohe Suchintention, hoher Bedarf an Matching und ATS-/CV-Vergleich.
2. **Menschen mit vielen laufenden Bewerbungen** — hoher Bedarf an Status, Wiedervorlagen und Unterlagenorganisation.
3. **Berufseinsteiger, Quereinsteiger und Wiedereinsteiger** — hoher Bedarf an verständlicher CV- und Profilaufbereitung; zweite Welle.

Datenschutz und die Zusammenarbeit mit externen KI-Assistenten sind **Vertrauens- und Differenzierungsbotschaften**, keine alleinige Massenakquise. Der öffentliche Dienst und regionale Jobseiten werden zunächst zurückgestellt, weil dafür kein spezifischer Produkt-Workflow belegt ist.

Die erste Content-Welle umfasst **fünf öffentliche Produktseiten**: KI-Jobsuche, Job-Matching, Bewerbungsverwaltung, Lebenslauf-Analyse und ATS-Analyse. Sie erklären jeweils ein reales Nutzerproblem, eine belegte Funktion, Grenzen und einen klaren nächsten Schritt. Es werden keine massenhaften Landingpages erzeugt und keine geschützten Anwendungsbereiche indexiert.

---

## 2. Evidenz und Ausgangslage

### 2.1 Technische Baseline

- Production-Version **2.11.0**, Release-Commit `bf2da3e6`.
- Vier öffentliche, kanonische URLs in der Sitemap: `/`, `/datenschutz`, `/impressum`, `/datenschutzprinzipien`.
- robots.txt erlaubt öffentliche Inhalte und disallows nur `/api/`.
- `/profil`, `/search`, `/cv-builder/workspace` und `/auth/*` bleiben `noindex`.
  `/search` und der CV-Workspace sind öffentlich/session-basiert; `/profil`
  zeigt anonym Demo/Preview, dauerhafte Profildaten erfordern Login;
  `/auth/*` ist authentifizierungsgeschützt.
- Die Bing-Property ist laut Owner registriert; GSC-/Bing-Zugriff und
  Verifikationsstatus sind in diesem Task **UNKNOWN**. Es wurden keine neuen
  Zugangsdaten angefordert.
- Multi-Engine-SEO und IndexNow sind implementiert; die erste manuelle
  IndexNow-Übermittlung der vier URLs wurde **Owner-bestätigt** mit **HTTP 202
  accepted for processing** quittiert (kein Repo-Execution-Log). Die
  automatische Übermittlung ist aktiviert; eine erste automatische
  Live-Übermittlung ist noch nicht erfolgt.
- Tatsächliche Indexierung und organische Reichweite sind **nicht bestätigt**.

### 2.2 Produktumfang

Die Strategie stützt sich ausschließlich auf tatsächlich belegte Funktionen aus `README.md`, `docs/USER_GUIDE.md`, `docs/ARCHITECTURE.md`, `docs/API_CONTRACT.md` und den Release-/Feature-Reports. Geplante Funktionen werden nicht als verfügbar vermarktet.

| Bereich | Belegter Umfang |
|---|---|
| Jobsuche | Öffentliche Suche nach Fähigkeiten, Zielrolle, Ort, Umkreis, Arbeitsmodell und Arbeitszeit; verfügbare Quellen konfigurationsabhängig |
| Matching | Keyword-Vorauswahl, danach optionale KI-Bewertung von maximal zehn Kandidaten; bis zu zehn bewertete Kandidaten mit Score; die fünf besten zusätzlich mit Begründung und Vorbereitungsfrage |
| ATS-Analyse | ATS-orientierter Vergleich für eine konkrete Stelle; deterministische Basis plus optionale KI-Formulierungen mit Consent |
| CV | PDF-Import im Browser, Importprüfung, strukturierter Editor, drei Templates, PDF-Export; extrahierter Text kann für KI-Funktionen mit Consent übermittelt werden; dauerhafte Speicherung optional im freigegebenen Limited Pilot |
| Bewerbungen | Im Konto-Bereich auch ohne Login session-basiert; Entwürfe, Statusverlauf, Wiedervorlagen, Anschreiben, lokaler Export; Löschung setzt Löschmarker; dauerhafte RIS-Konto-Speicherung nur nach Login im begrenzten Pilotbetrieb |
| Such-/ATS-Profile | Manuelle, CV-basierte und ATS-basierte Profile; dauerhafte Speicherung nur mit Konto und Einwilligung im Limited Pilot |
| MOCEF | Browser-lokaler Markdown-Austausch für externe KI-Zusammenarbeit; Remote-Writes in der aktuellen Version weiterhin blockiert (seit 2.9.0), Dashboard/Career Context Roadmap |
| Datenschutz | Separate Einwilligungen für Anwendung, CV und Suchprofile; Session vs. dauerhafte Speicherung; keine pauschale Anonymitätsaussage |

Details: `docs/reports/JM-SEO-MARKETING-STRATEGY-01.md` und die Product-Analysis-Tabelle.

---

## 3. Zielgruppen

### 3.1 Priorisierungslogik

Priorisiert wird nach:

- **Problemfit:** Gibt es eine klar belegte Funktion für das Problem?
- **Suchintention:** Sucht die Person aktiv nach einer Lösung oder nur nach Informationen?
- **Erreichbarkeit:** Kann eine öffentliche Seite die Intention bedienen, ohne private Daten zu verlangen?
- **Wettbewerbsintensität:** Sind wir mit einem spezifischen Nutzen relevant, statt nur breite Jobbegriffe zu bedienen?
- **Vertrauensbedarf:** Braucht die Zielgruppe Datenschutz-/KI-Erklärungen, bevor sie startet?

### 3.2 Zielgruppenmatrix

| Zielgruppe | Problem | Produktnutzen | Suchintention | Priorität |
|---|---|---|---|---|
| Aktiv suchende Tech-/Digital-Fachkräfte (Software, IT, Cloud, Data, Product) | Viele ähnliche Stellen; schwer einzuschätzen, welche wirklich passen; ATS-/CV-Anforderungen | KI-Matching mit Begründung, ATS-/CV-Vergleich, strukturierte Bewerbungsvorbereitung | Produktbezogen/transaktional: „KI Jobsuche“, „Cloud Engineer Jobs“, „ATS Check“ | **P0** |
| Menschen mit vielen laufenden Bewerbungen | Status, Fristen, Unterlagen und Anschreiben gehen über Notizen/Tabellen verloren | Bewerbungsverwaltung mit Statusverlauf, Wiedervorlagen, Anschreiben und Übersicht | Produktbezogen: „Bewerbungen verwalten“, „Bewerbungstracker“ | **P0** |
| Berufseinsteiger, Quereinsteiger, Wiedereinsteiger | Erfahrung muss verständlich in Rollen und Unterlagen übersetzt werden; Unsicherheit bei CV/ATS | CV-Import/-Editor, Suchprofile, ATS-Analyse, klare nächste Schritte | Informativ/produktbezogen: „Lebenslauf analysieren“, „Quereinstieg IT“ | **P1** |
| Datenschutzbewusste Bewerber | Unklarheit, welche Daten an KI-Dienste gehen und was dauerhaft gespeichert wird | Session-/Konto-Trennung, separate Einwilligungen, transparente Grenzen | Informativ: „Datenschutz bei KI-Bewerbungen“ | **P1** (Vertrauen) |
| Nutzer externer KI-Assistenten | Bewerbungsdaten sollen mit der eigenen KI bearbeitet werden, ohne unkontrollierte Schreibzugriffe | MOCEF-Markdown-Austausch, manuelle Prüfung, in der aktuellen Version blockierte Remote-Writes | Informativ/produktbezogen: „Bewerbung mit ChatGPT“ | **P2** (Nische) |
| Bewerber im öffentlichen Dienst | Struktur, Fristen und Nachweise; oft formale Verfahren | Bewerbungsverwaltung und CV-Workspace; **kein** spezieller Public-Sector-Workflow belegt | Informativ/regional | **P2** (zurückstellen) |
| Allgemeine „Aktiv Jobsuchende“ | Orientierung im Stellenmarkt, aber wenig spezifisches Problem | Grundsuche und Matching; Differenzierung erst über Tech/Digital | Breit/transaktional | **P2** als eigene Zielgruppe; nur über spezifische Seiten ansprechen |

**Fokus der ersten Welle:** Tech-/Digital-Fachkräfte + Menschen mit vielen Bewerbungen. **Zweite Welle:** Quereinsteiger/Wiedereinsteiger. Datenschutz wird als Querschnittsvertrauen kommuniziert; externe KI und öffentlicher Dienst bleiben zunächst Nischen- bzw. Prüfentscheidungen.

---

## 4. Suchstrategie

### 4.1 Suchintentionen

- **Informativ:** „Wie funktioniert ATS?“, „ATS-bezogene CV-Vorschläge“, „Bewerbung mit ChatGPT“, „Datenschutz bei KI-Bewerbungen“.
- **Produktbezogen:** „Bewerbungsmanager“, „Job Matcher“, „ATS Lebenslauf Check“.
- **Transaktional:** „KI Jobsuche starten“, „passende Jobs finden“, „Bewerbungen verwalten“.
- **Regional:** „Softwareentwickler Jobs Berlin“, „Cloud Engineer Jobs München“ — erst in einer späteren Phase, wenn genügend belegte Stellenabdeckung und Content-Tiefe vorhanden sind.

### 4.2 Keyword-Priorisierung

Es werden **keine Suchvolumina, CPCs, Difficulty-Scores oder Ranking-Prognosen** behauptet. Die Priorisierung ist qualitativ und basiert auf Produktfit, Intention und belegbarer Seitenfunktion. Details: `docs/marketing/KEYWORD-MATRIX.md`.

Leitthemen:

1. **KI-Jobsuche und Matching** — „KI Jobsuche“, „Job Matcher“, „Job Matching“, „passende Jobs finden“.
2. **Bewerbungsorganisation** — „Bewerbungen verwalten“, „Bewerbungsmanager“, „Bewerbungstracker“.
3. **CV und ATS** — „Lebenslauf analysieren“, „ATS-bezogene CV-Vorschläge“, „ATS Lebenslauf Check“.
4. **KI-Kompetenz und Datenschutz** — „Bewerbung mit ChatGPT“, „Datenschutz bei KI-Bewerbungen“.

> **Wichtig:** Eine allgemeine „CV-Verbesserung“ oder „Lebenslauf mit KI optimieren“ ist im Product Review nicht als erreichbare UI-Funktion bestätigt. Belegt sind CV-Import/-Editor und ATS-bezogene Formulierungsvorschläge. Die allgemeine CV-Optimierung wird daher nicht als Produktversprechen verwendet.
5. **Berufs-/Regionalthemen** — IT-/Cloud-Rollen und Regionen erst nach der Produktseiten-Welle.

---

## 5. Wettbewerbsrahmen

Die erste Phase vergleicht maximal fünf öffentliche Angebote aus Jobplattformen, Bewerbungsmanagern, ATS-/CV-Analyse und KI-CV-/Matching-Tools. Alle Quellen wurden am **2026-12-08** abgerufen; Angaben sind öffentliche Selbstauskünfte. Preise, Datenschutzqualität und Ergebnisqualität der Wettbewerber werden nicht bewertet.

| Angebot | Zielgruppe | Öffentlich belegte Funktionen | Öffentlicher Content-Ansatz | Positionierung | Differenzierung für May’s Job Matcher | Quelle |
|---|---|---|---|---|---|---|
| **StepStone** | Jobsuchende und Arbeitgeber in Deutschland | Jobsuche, Matching-Technologie, Gehaltsreport, Karriere-Magazin; **Selbstauskunft** >600.000 Stellen | Gehalts-/Arbeitsmarkt-Inhalte, Studien, Magazin, Stellenmarkt | Reichweite und Gehaltstransparenz | Nicht Stellenvolumen kopieren; die Arbeit **nach dem Fund** (ATS/CV, Status, Wiedervorlagen) in einem deutschen Ablauf abbilden | https://www.stepstone.de/ · https://www.thestepstonegroup.com/deutsch/ueber-uns/ (Abruf 2026-12-08; Zahl nicht unabhängig geprüft) |
| **Indeed** | Weltweite Jobsuchende, auch Deutschland | Jobsuche, Lebenslauf, Unternehmensrecherche, Gehaltssuche, KI-Matching; globale Reichweite | Unternehmensbewertungen, Gehaltsdaten, Hilfe/About | Globale Masse und Reichweite | Kein Inventar-/Gehaltswettbewerb; deutsche End-to-End-Begleitung und nachvollziehbare KI-Ergebnisse | https://de.indeed.com/about |
| **Jobscan** | Englischsprachige Bewerbende, Career Services | ATS-Match-Report, AI Optimize, LinkedIn-Optimierung, Auto Apply, Resume Builder, Job Tracker | Breiter ATS-/Bewerbungsblog, Templates, FAQ | „Beat the ATS“, Score-getrieben | Deutschsprachige, erklärbare ATS-Analyse mit getrennter Rollen-/Anforderungsabdeckung; **kein Auto-Apply** | https://www.jobscan.co/ |
| **Teal** | Englischsprachige Bewerbende, Karrierewechsler | KI-Resume-Builder, Job Tracker, Chrome-Erweiterung, ATS-Checker, Matching, Interview-Training, Templates | Career Hub, viele Resume-/Cover-Letter-Beispiele und Templates | All-in-One, Self-Service | Deutscher Markt plus sichtbare Consent-/Speichertrennung; Fokus statt Content-Volumen | https://www.tealhq.com/ |
| **Huntr** | Englischsprachige Bewerbende, Career Services | Job Tracker, Kontakt-/Interview-Tracking, Resume Builder/Tailor, Autofill, Job Clipper | Blog, Resume-Skill-Guides, Interview-Guides | „CRM für die Jobsuche“ plus Geschwindigkeit | Kein Autofill-Wettlauf; nachvollziehbare Matching-Begründung, deutsche Quellen, transparente Speicherwahl | https://huntr.co/ |

**Kernbefund:** Große Jobplattformen dominieren Stellenmenge und Reichweite; spezialisierte Tools dominieren einzelne Schritte (ATS-Check, CV-Builder, Tracker). May’s Job Matcher sollte nicht die Stellenmenge oder den gesamten Bewerbungsmarkt kopieren, sondern die **Verbindung aus Suche, Passung, Unterlagen und Organisation** für klar umrissene Zielgruppen erklären. Die Differenzierung muss durch belegte Funktionen und transparente Grenzen getragen werden, nicht durch Superlative.

**Nicht vergleichen:** Preise, Datenschutzqualität, Trefferqualität, Marktanteile und Nutzerzahlen der Wettbewerber werden nicht als Qualitätsurteil verwendet. Deutschsprachige Verfügbarkeit von Jobscan/Teal/Huntr ist **UNKNOWN**.

---

## 6. Content-Architektur

### 6.1 Pilotseiten

| Priorität | URL-Vorschlag | Primäres Thema | Zielgruppe | CTA |
|---|---|---|---|---|
| 1 | `/ki-jobsuche` | KI-gestützte Jobsuche | Tech-/Digital-Fachkräfte, aktive Suchende | „Jobsuche starten“ → `/search` |
| 2 | `/job-matching` | Stellen-/Profilvergleich mit KI | Tech-/Digital-Fachkräfte | „Passende Jobs finden“ → `/search` |
| 3 | `/bewerbungsverwaltung` | Bewerbungen organisieren | Menschen mit vielen Bewerbungen | „Bewerbungen organisieren“ → `/profil` (ohne Login session-basiert; dauerhaft nach Login) |
| 4 | `/lebenslauf-analyse` | CV analysieren und strukturieren | Quereinsteiger, Tech, alle CV-Bedürfnisse | „Lebenslauf bearbeiten“ → `/cv-builder/workspace` |
| 5 | `/ats-analyse` | ATS-orientierter Stellenvergleich | Aktive Tech-Bewerber | „Jobs finden und ATS prüfen“ → `/search` |

Ein späterer `/funktionen`-Hub kann als Übersichts- und Verlinkungsseite folgen, ist aber nicht Teil der ersten fünf, um keine zusätzliche, intent-schwache Seite zu erzeugen.

Jede Seite erhält: Zielgruppe, Problem, primäres und ergänzende Keywords, Title, Meta-Description, Inhaltsstruktur, belegte Funktion, CTA, interne Verlinkung, Datenschutzanforderungen, Aufwand und Priorität. Details: `docs/marketing/CONTENT-ROADMAP.md`.

### 6.2 Gestaltungsregeln

- Eine Seite = ein Problem + eine belegte Funktion + ein nächster Schritt.
- Keine Thin-Content-Seiten, keine automatisch generierten Massen-Landingpages.
- Keine Indexierung privater Anwendungsbereiche; öffentliche Seiten bleiben statisch/öffentlich.
- Keine Garantien, keine erfundenen Bewertungen, keine erfundenen Kundenstimmen.
- Jede Seite verlinkt auf die passende Funktion und auf Datenschutz-/Grenzen-Hinweise.
- Produktseiten dürfen die bestehende Landingpage nicht kannibalisieren; die Startseite bleibt Marken- und Überblicksseite.

---

## 7. Reichweiten-Baseline und Erfolgsmessung

### 7.1 Vorhandene Baseline

| Quelle | Stand | Bewertung |
|---|---|---|
| Google Search Console | Kein Zugriff in diesem Task | **UNKNOWN** |
| Bing Webmaster Tools | laut Owner registriert; kein Zugriff/Verifikation in diesem Task | **UNKNOWN** |
| GitHub Traffic (14 Tage, 2026-11-24–12-07; GitHub Traffic API, Abruf 2026-12-08) | 356 Views / 12 unique; 3.495 Clones / 1.211 unique | Nur Repository-Signal, **keine Nutzerzahl** |
| Vercel Analytics | Nicht implementiert/keine Daten in diesem Task | **NICHT IMPLEMENTIERT** |
| IndexNow | Owner-bestätigte manuelle Übermittlung 4 URLs: HTTP 202 (kein Repo-Log); automatische Übermittlung aktiviert; keine automatische Live-Übermittlung | Submission ≠ Indexierung |
| Öffentliche Sitemap | 4 URLs | Technische Baseline, keine Ranking-Aussage |

GitHub-Clones dürfen nicht als tatsächliche menschliche Nutzer interpretiert werden. Die hohen Clone-Zahlen sind maßgeblich durch Entwicklung, CI und Agenten beeinflusst.

Live-Verifikation 2026-12-08: Production 2.11.0, Build-SHA `bf2da3e6`,
Vercel-Deployments `8374742987` (matcher) und `8374758460` (jobsearch);
Tag `v2.11.0`. README/User Guide/CHANGELOG können hinter dem Production-Stand
zurückliegen. Die 202-IndexNow-Angabe ist Owner-bestätigt ohne Repo-Log;
Release-Dokumentation und SEO-Runbook können diesbezüglich veraltet sein.

### 7.2 Messplan

Vor der ersten Content-Welle wird ein Baseline-Snapshot mit Datum angelegt. Nach 4, 8 und 12 Wochen werden – soweit Zugriff besteht – verglichen:

- Search Console: Impressionen, Klicks, CTR, durchschnittliche Position, Queries, Indexabdeckung.
- Bing: Impressionen/Klicks/Indexierung, Sitemap-Status.
- Vercel/GitHub: Seitenaufrufe und Repository-Traffic nur als technische Signale.
- Produktseiten: CTA-Klicks und Übergänge in Suche/CV/Bewerbungen, sofern eine datenschutzfreundliche Messung ohne neue Tracking-Infrastruktur möglich ist.
- Fachliche Qualität: Hilfreiche Seiten, die zu den tatsächlichen Funktionen führen; keine reine Traffic-Maximierung.

**Keine neue Tracking-Infrastruktur in Orchestra A.** Ohne messbare Produktdaten bleiben Aussagen über Conversion oder organische Reichweite ausdrücklich offen.

---

## 8. Orchestra B–G

Die Umsetzung wird in abhängige Phasen geteilt: öffentliche Produktseiten (B), Berufs-/Regionalinhalte (C), ATS/CV/MOCEF (D), KI-Suchmaschinen-Sichtbarkeit (E), Marketing Analytics (F) und Integration/Release (G). Details: `docs/marketing/SEO-MARKETING-ORCHESTRA.md`.

Es werden in Orchestra A **keine neuen Produktversionen freigegeben**. Die bestehende Roadmap bleibt unverbindliche Planung:

- **2.12.0–2.12.5** veröffentlicht (Produktseiten, SEO-Grundlage, vollständige Stellenbeschreibungen)
- **2.13.0** SEO-Pilot
- **2.14.0** Sequential Application Workflow
- **2.15.0** Career Dashboard
- **2.16.0** Personal Career Knowledge

Alle zukünftigen Versionen sind Planungskandidaten, keine Zusage. Die historische F00-Marketing-Baseline vom 09.12.2026 bleibt unverändert.

---

## 9. Risiken und Guardrails

| Risiko | Guardrail |
|---|---|
| Überversprechen bei KI/ATS | Score/ATS als Einschätzung und Entscheidungshilfe formulieren; keine Erfolgsgarantie |
| Datenschutz-Greenwashing | Keine pauschale „anonym“/„DSGVO-konform“-Aussage; konkrete Datenflüsse und Einwilligungen nennen |
| Private Daten in Marketing | Keine echten Bewerbungsdaten, CVs, Kontaktdaten oder privaten URLs verwenden |
| Indexierung privater Routen | Bestehende `noindex`-/Auth-Grenzen unverändert lassen; keine App-Routen in die Sitemap |
| Kannibalisierung/Thin Content | Fünf klare Pilotseiten; keine Massengenerierung; Hub später prüfen |
| Wettbewerbsbehauptungen | Nur öffentliche, belegte Quellen; keine unbelegten Preis-/Datenschutzvergleiche |
| Cache-/IndexNow-Fehler | Bestehende Automatisierung nicht Teil dieser Strategie; keine neue Übermittlung |

---

## 10. Owner-Entscheidungen

1. **Zielgruppenfokus:** Tech-/Digital-Fachkräfte + Viel-Bewerber als erste Welle bestätigen; Quereinsteiger als zweite Welle.
2. **Pilotseiten:** Fünf vorgeschlagene Seiten bestätigen oder auf drei reduzieren.
3. **Claims:** Positionierung und „Was wir nicht behaupten“ freigeben.
4. **Reihenfolge:** Zuerst Produktseiten, dann Berufs-/Regionalseiten, dann ATS/CV/MOCEF-Tiefe.
5. **Messung:** Baseline-Snapshot und datenschutzfreundliche Erfolgsmessung bestätigen; keine neue Tracking-Infrastruktur ohne separaten Auftrag.
6. **Orchestra B:** Content-Owner, Design-/Frontend-Rolle und Legal-/Privacy-Review benennen.

---

## 11. Evidenzreferenzen

- `README.md` — Funktionsübersicht, Speicher-/Consent-Grenzen.
- `docs/USER_GUIDE.md` — tatsächliche Bedienabläufe.
- `docs/ARCHITECTURE.md` — Matching, ATS, CV, RIS-BFF, MOCEF.
- `docs/API_CONTRACT.md` — `/api/match`, `/api/ats-analysis`, `/api/profile`, CV-Improvement.
- `docs/wiki/Security-and-Privacy.md` — PDF-/Session-/Consent-Grenzen.
- `docs/seo/MULTI-ENGINE-INDEXING.md` — bestehende SEO-/IndexNow-Grenzen.
- `docs/reports/JM-SEO-MULTI-ENGINE-INDEXING-01.md` — technische Baseline.
- `docs/reports/JM-MARKETING-02-PRODUCT-POSITIONING-LANDING-PAGE-REPORT.md` — bestehende Positionierung.
- `docs/marketing/KEYWORD-MATRIX.md`, `PRODUCT-POSITIONING.md`, `CONTENT-ROADMAP.md`, `SEO-MARKETING-ORCHESTRA.md`.
