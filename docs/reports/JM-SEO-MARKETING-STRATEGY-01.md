# JM-SEO-MARKETING-STRATEGY-01 — Orchestra A Abschlussbericht

**Status:** `ORCHESTRA A — SEO & MARKETING STRATEGY READY FOR OWNER REVIEW`  
**Datum:** 2026-12-08  
**Repository:** `maynowak/mays-jobsearch`  
**Basis:** `bf2da3e696b3b502690b3f229833e25d78217db0` (Production 2.11.0)  
**Branch:** `feature/jm-seo-marketing-strategy-01`  
**Worktree:** `worktrees/jobsearch-seo-marketing-strategy-01`

Keine Produktseiten implementiert, keine Änderung an Produktcode, Sitemap,
robots.txt oder IndexNow, kein Main-Merge, kein Deployment, keine
Versionsänderung, keine RIS-/AWS-/Terraform-/Cognito-/Allowlist-Änderung,
keine zusätzliche Abrechnung.

---

## 1. DID

- Neuen Worktree und Branch direkt von `origin/main` (`bf2da3e6`) angelegt.
- Bestehende Produktfunktionen aus Repository, README, User Guide, Architektur,
  API-Vertrag, Release Notes und Feature-Reports erfasst.
- Drei unabhängige Analyse-Rollen parallel gestartet:
  - Product Analyst
  - SEO Analyst
  - Market Analyst
- Zielgruppen, Suchintentionen, Wettbewerbsrahmen und Positionierung
  konsolidiert.
- Fünf öffentliche Pilotseiten und eine zurückgestellte Content-Pipeline
  geplant.
- Reichweiten-Baseline ohne neue Zugangsdaten oder Tracking-Infrastruktur
  dokumentiert.
- Orchestra-Phasen B–G mit Abhängigkeiten, Rollen, Acceptance Criteria,
  relativem Aufwand und Produktnutzen vorbereitet.
- Privacy Review und Independent Review als getrennte Rollen vorgesehen.

## 2. DONE

Erstellte Dokumente:

- `docs/marketing/SEO-MARKETING-STRATEGY.md`
- `docs/marketing/KEYWORD-MATRIX.md`
- `docs/marketing/PRODUCT-POSITIONING.md`
- `docs/marketing/CONTENT-ROADMAP.md`
- `docs/marketing/SEO-MARKETING-ORCHESTRA.md`
- `docs/reports/JM-SEO-MARKETING-STRATEGY-01.md` (dieser Bericht)

Kernentscheidungen:

- Erste Zielgruppenwelle: Tech-/Digital-Fachkräfte + Menschen mit vielen
  Bewerbungen.
- Zweite Welle: Berufseinsteiger, Quereinsteiger und Wiedereinsteiger.
- Datenschutz ist Querschnittsvertrauen, keine alleinige Massenakquise.
- Externe KI/MOCEF und öffentlicher Dienst bleiben zunächst Nischen- bzw.
  Prüfentscheidungen.
- Fünf Pilotseiten statt massenhafter Landingpages.
- Keine Version wird dieser Marketingphase zugeordnet.

## 3. FINDINGS

### 3.1 Produkt und belegbarer Umfang

| Funktion | Belegter Umfang | Verfügbarkeit | Einschränkung | Evidenz |
|---|---|---|---|---|
| Jobsuche | Arbeitnow + Arbeitsagentur über Apify; Filter für Skills, Zielrolle, Ort, Umkreis, Arbeitsmodell, Arbeitszeit; Quellen-Deduplizierung | Öffentlich, ohne Login | Nur konfigurierte Quellen; bezahlte Quellen für Gäste gesperrt; Filter „best effort“ | `README.md` Funktionsübersicht; `docs/ARCHITECTURE.md` Jobquellen; `api/_lib/sourcePolicy.mjs` |
| KI-Matching | Keyword-Vorauswahl, max. 10 Kandidaten, Score 0–100, Begründung, Vorbereitungsfrage; Top 5 sofort, weitere lokal | Öffentlich | KI bewertet nicht alle Jobs; Score ist Vorschlag, keine Garantie | `README.md`; `docs/ARCHITECTURE.md` Matching; `docs/USER_GUIDE.md` §3; `src/components/Results.tsx` |
| ATS-Analyse | Deterministische Anforderungsextraktion + Evidenzabgleich; Rollen-Match getrennt von Anforderungsabdeckung; max. 5 KI-Formulierungen | Öffentlich, explizite Aktion, KI-Consent | Kein Parser-Score; konservative Extraktion; „nicht ausreichend bewertbar“ möglich | `docs/API_CONTRACT.md`; `docs/architecture/ATS_MODULE_AND_INTERFACES.md`; `api/ats-analysis.mjs`; `JM-ATS-MATCHING-QUALITY-01.md` |
| CV-Analyse | `/api/profile` erzeugt editierbares Suchprofil aus CV-Text | Öffentlich; CV-Consent-Gate inkl. Art.-9-Hinweis | Kein Server-Cache, keine OCR, jeder Request = KI-Extraktion; sensible Daten vermeiden | `docs/ARCHITECTURE.md` CV-Workflow; `api/profile.mjs`; `release-notes/2.10.0.md` |
| CV-Import | PDF-Textextraktion im Browser, Prüfliste, manuelle Zuordnung, Pagination | Öffentlich/session | PDF wird nicht hochgeladen; extrahierter Text wird für die gewählte CV-/Profilanalyse verarbeitet; AI-Formulierungen separat; Zwei-Spalten/Scans schwach | `README.md`; `docs/USER_GUIDE.md` §7–8; `docs/wiki/FAQ.md` |
| CV-Builder | Acht Abschnitte, Live-Vorschau, drei Templates, Validierung, PDF-Export, Radar/Screenshot-Modus | Öffentlich/session; dauerhafte PDF-Speicherung Limited Pilot | Persistenz nur mit Login + CV-Consent inkl. Art.-9-Hinweis; keine automatische Migration; keine allgemeine CV-Verbesserung | `README.md`; `docs/USER_GUIDE.md` §9–12; `docs/DEPLOYMENT.md`; `release-notes/2.10.0.md` |
| Bewerbungsverwaltung | Entwürfe, Liste/Filter/Sortierung, Statusverlauf, Wiedervorlagen, Export; Löschung setzt Löschmarker, Dirty-State-Schutz | Login erforderlich; nach Login Session- oder RIS-Konto-Speicherung (Limited Pilot) | Kein Auto-Transfer; dauerhaft nur Login + Capability + Consent; keine sofortige physische Löschung | `README.md`; `docs/USER_GUIDE.md` §4–5; `docs/ARCHITECTURE.md` |
| Anschreiben | Eigenes Anschreiben ohne KI; KI-Assistent als Vorschlag/Version | Login erforderlich | Separate explizite AI-Aktion; KI-Text kann allgemein/fehlerhaft sein; kein Erfolgsversprechen | `README.md`; `docs/USER_GUIDE.md` §6 |
| Such-/ATS-Profile | Manuelle, CV- und ATS-Profile; max. 5 ATS-Profile je Suchprofil | Session; dauerhaft Limited Pilot | Dauerhaft nur mit Eltern-Suchprofil und Consent | `docs/USER_GUIDE.md`; `src/lib/cvProfileStore.ts`; `docs/DEPLOYMENT.md` |
| MOCEF/1 | Markdown-Austausch mit einem JSON-Block, Validierung, Import-Vorschau, Session-Import; Bearbeitung in externem KI-Chat | Authentifiziert; implementiert | Remote-/Massen-Schreibvorgänge in der aktuellen Version weiterhin blockiert (seit 2.9.0); kein Senden/Löschen; sensible Felder standardmäßig ausgeschlossen | `README.md`; `docs/USER_GUIDE.md`; `docs/architecture/career-intelligence/README.md`; `MOCEF-AI-COLLABORATION-GUIDE-V1.md` |
| Consent Center | Getrennte Einwilligungen für Anwendung, CV, Suchprofil; Status/Widerruf/Löschung | Authentifiziert | Widerruf ≠ sofortige physische Löschung; Löschmarker möglich | `release-notes/2.10.0.md`; `docs/USER_GUIDE.md` §14; `docs/wiki/Security-and-Privacy.md` |
| Session vs. dauerhaft | Session = Tab-Speicher; dauerhaft = RIS nach Login, Capability, Consent | Session öffentlich; dauerhaft Limited Pilot | Kein stiller Transfer; fehlende Freigabe hält Session-Modus | `README.md`; `docs/USER_GUIDE.md` §13 |
| Demo | Fiktive Profildaten, Demo-Modus | Öffentlich | Keine echten Accounts/RIS-Schreibvorgänge | `src/lib/demoMode.ts`; `src/App.tsx`; `src/i18n.tsx` |
| Alerts/Digest | `/api/alerts`, täglicher Cron | Konfigurationsabhängig | Zustellung nicht als allgemein verifiziert behandeln | `api/alerts.mjs`; `api/cron/digest.mjs`; `docs/ARCHITECTURE.md` |


**Nicht als verfügbar vermarkten:**

- MOCEF Career Dashboard und Personal Career Context (Roadmap).
- Sequenzieller Application Workflow 2.12.0 (geplant).
- MOCEF Remote-/Massen-Schreibvorgänge, Senden, Löschen.
- Allgemeine CV-Verbesserung/Reanalyse/Match-Impact als erreichbare UI-Funktion.
- Dauerhafte Speicherung für alle Nutzer (Limited Pilot).
- Vollständige Konto-Löschung/physischer Purge für alle.
- OCR für beliebige gescannte CVs.
- „Alle Jobbörsen“ oder garantierter Zugang zu bezahlten Quellen.
- DSGVO-Zertifizierung, Audit-Siegel oder pauschale EU-only-Garantie.

### 3.2 Zielgruppen

**Primär (P0):**

1. Aktiv suchende Tech-/Digital-Fachkräfte (Softwareentwickler, IT-Fachkräfte, Cloud Engineers, Data/Product als Subsegmente).
2. Menschen mit vielen laufenden Bewerbungen.

**Sekundär (P1):**

3. Berufseinsteiger, Quereinsteiger, Wiedereinsteiger.
4. Datenschutzbewusste Bewerber als Vertrauens-/Differenzierungsgruppe.

**Zurückgestellt (P2):**

5. Nutzer externer KI-Assistenten (MOCEF-Nische).
6. Bewerber im öffentlichen Dienst (kein spezieller Workflow belegt).
7. Allgemeine „Aktiv Jobsuchende“ als breite, unspezifische Zielgruppe.

### 3.3 Keywords

- 30 qualitative Keywords in `docs/marketing/KEYWORD-MATRIX.md`.
- **Keine Suchvolumina, CPCs, Difficulty-Scores oder Ranking-Prognosen.**
- Führende Themen: KI-Jobsuche, Job Matching, Bewerbungsverwaltung, CV/ATS,
  KI-/Datenschutz-Kompetenz.
- Regionale/Rollen-Keywords werden zurückgestellt, bis Daten- und
  Content-Tiefe belegbar sind.
- „Lebenslauf mit KI optimieren“ wird **nicht** als allgemeine Produktfunktion
  behauptet; nur ATS-bezogene Formulierungsvorschläge sind belegt.

### 3.4 Wettbewerb

Fünf öffentliche Angebote verglichen (Abruf 2026-12-08): StepStone, Indeed,
Jobscan, Teal, Huntr. Quellen und Details stehen in
`docs/marketing/SEO-MARKETING-STRATEGY.md` §5.

Kernbefund:

- Große Jobplattformen dominieren Stellenmenge und Reichweite.
- Spezialisierte Tools dominieren einzelne Schritte (ATS, CV, Tracker).
- May’s Job Matcher sollte die **Verbindung** aus Suche, Passung, Unterlagen
  und Organisation für klare Zielgruppen erklären, nicht Jobvolumen oder
  Auto-Apply kopieren.
- Wettbewerberzahlen sind Selbstauskünfte; Preise, Datenschutzqualität und
  Ergebnisqualität werden nicht bewertet.

### 3.5 Positionierung

**Claim:** „Finde Jobs, die wirklich zu dir passen.“

**Kurz:** Individuelle Jobsuche mit KI-gestütztem Vergleich und einem
strukturierten Bewerbungs-Workspace – mit sichtbarer Kontrolle über
Speicherung und Einwilligungen.

**Fünf Nutzenargumente:** Relevanz statt Trefferflut; Anforderungen sichtbar
vergleichen; Bewerbungen organisieren; Lebenslauf mit Kontrolle bearbeiten;
Datenschutzentscheidungen sichtbar machen.

**Nicht behaupten:** Erfolgsgarantien, „100 % ATS“, „alle Jobs“, Anonymität,
DSGVO-Siegel, automatische ChatGPT-Integration, unbegrenzte kostenlose KI,
standardmäßige dauerhafte Speicherung.

### 3.6 Content-Pilot

| Priorität | Seite | Primäres Thema | CTA |
|---|---|---|---|
| 1 | `/ki-jobsuche` | KI-gestützte Jobsuche | `/search` |
| 2 | `/job-matching` | Stellen-/Profilvergleich | `/search` |
| 3 | `/bewerbungsverwaltung` | Bewerbungen organisieren | `/profil` (Login) |
| 4 | `/lebenslauf-analyse` | CV analysieren/strukturieren | `/cv-builder/workspace` |
| 5 | `/ats-analyse` | ATS-orientierter Stellenvergleich | `/search` |

Details, Title, Meta-Description, Inhaltsstruktur, interne Links,
Datenschutzanforderungen, Aufwand und Priorität: `docs/marketing/CONTENT-ROADMAP.md`.

### 3.7 Reichweiten-Baseline

| Quelle | Stand | Bewertung |
|---|---|---|
| Google Search Console | Kein Zugriff in diesem Task | **UNKNOWN** |
| Bing Webmaster Tools | laut Owner registriert; kein Zugriff/Verifikation in diesem Task | **UNKNOWN** |
| GitHub Traffic (2026-11-24–12-07; GitHub Traffic API, Abruf 2026-12-08) | 356 Views / 12 unique; 3.495 Clones / 1.211 unique | Nur Repository-Signal, **keine Nutzerzahl** |
| Vercel Analytics | Nicht implementiert/keine Daten in diesem Task | **NICHT IMPLEMENTIERT** |
| IndexNow | Owner-bestätigte manuelle Übermittlung 4 URLs: HTTP 202 (kein Repo-Execution-Log); automatische Übermittlung aktiviert; keine automatische Live-Übermittlung | Submission ≠ Indexierung |
| Sitemap | 4 öffentliche URLs | Technische Baseline, keine Ranking-Aussage |

GitHub-Clones sind keine menschlichen Nutzer. Die Baseline ist für einen
späteren Vorher-/Nachher-Vergleich dokumentiert, aber derzeit nicht mit
organischen Suchdaten gefüllt.

Production 2.11.0 und der Build-SHA `bf2da3e6` wurden live im Bundle
verifiziert. Repository-Release-Metadaten (README/RELEASES.json/CHANGELOG)
können hinter dem Production-Stand zurückliegen; in diesem Task werden keine
Versions- oder Release-Metadaten geändert.

### 3.8 Orchestra B–G

Details: `docs/marketing/SEO-MARKETING-ORCHESTRA.md`.

| Phase | Fokus | Priorität | Abhängigkeit |
|---|---|---|---|
| B | Fünf öffentliche Produktseiten | P0 | A + Claim-/Privacy-Freigabe |
| C | Berufs-/Regionalinhalte | P1/P2 | B + Daten-/Content-Tiefe |
| D | ATS/CV/MOCEF-Vertiefung | P1 | B + Produkt-/Privacy-Freigabe |
| E | KI-Suchmaschinen-Sichtbarkeit | P1 | B–D |
| F | Marketing Analytics | P0/P1 | A-Baseline + Owner-Zugriff |
| G | Integration/Release | P0 | B–F + Freigaben |

Die bestehende Roadmap bleibt unverändert: **2.12.0** Sequential Application
Workflow, **2.13.0** Career Dashboard, **2.14.0** Personal Career Knowledge.
Es gibt keine neue Versionszuweisung.

## 4. TARGET GROUPS

**Erste Welle:** Aktiv suchende Tech-/Digital-Fachkräfte und Menschen mit
vielen Bewerbungen.  
**Zweite Welle:** Berufseinsteiger, Quereinsteiger und Wiedereinsteiger.  
**Vertrauensschicht:** Datenschutzbewusste Bewerber.  
**Zurückgestellt:** externe-KI-Power-User (MOCEF-Nische), öffentlicher Dienst,
breite unspezifische Jobsuche.

## 5. KEYWORDS

30 qualitative Keywords, fünf Seitencluster, klare Defer-Liste. Keine
Volumen-/Ranking-Behauptungen. Details: `docs/marketing/KEYWORD-MATRIX.md`.

## 6. CONTENT PLAN

Fünf Pilotseiten, Launch in zwei Wellen, danach Evaluation. Keine
Massen-Landingpages, keine privaten Routen in der Sitemap, keine
Erfolgsgarantien. Details: `docs/marketing/CONTENT-ROADMAP.md`.

## 7. DECISIONS

Der Owner muss bestätigen:

1. **Zielgruppen:** Tech/Digital + Viel-Bewerber als erste Welle; Quereinsteiger
   als zweite Welle.
2. **Pilotseiten:** die fünf vorgeschlagenen Seiten oder eine reduzierte
   Auswahl.
3. **Claims:** Positionierung und „Was wir nicht behaupten“.
4. **Reihenfolge:** Produktseiten → Beruf/Region → ATS/CV/MOCEF-Tiefe.
5. **Messung:** Baseline-Snapshot und datenschutzfreundliche Erfolgsmessung;
   keine neue Tracking-Infrastruktur ohne separaten Auftrag.
6. **Orchestra B:** Content-Owner, Design/Frontend und Privacy/Legal-Review
   benennen.

## 8. AGENTS

| Rolle | Aufgabe | Session/Modell | Status |
|---|---|---|---|
| Commander | Koordination, Synthese, Entscheidungsvorlage | diese Session · DeepSeek V4.1 Flash | aktiv |
| Product Analyst | Produktumfang und Evidenz | `ses_daac59888ffe0OYGLx9WTvUt8c` · DeepSeek V4.1 Flash | abgeschlossen |
| SEO Analyst | Suchintentionen, Keywords, Cluster | `ses_daac59883ffeFgoj2tR7p0RYID` · DeepSeek V4.1 Flash | abgeschlossen |
| Market Analyst | max. 5 Wettbewerber, öffentliche Quellen | `ses_daac5987dffeX5JgBA7IXNqiUx` · DeepSeek V4.1 Flash | abgeschlossen |
| Privacy Reviewer | Claims, Datenflüsse, Consent | `ses_daac08845ffePd15oUBwCHhu04` · DeepSeek V4.1 Flash | abgeschlossen; Findings eingearbeitet |
| Independent Reviewer | Evidenz, Konsistenz, Acceptance | `ses_daabf0baaffezds0pLspHjEw5U` · DeepSeek V4.1 Flash | abgeschlossen; F1–F13 eingearbeitet |

Native OpenCode-Subagent-Sessions; keine Managed Task/Mission-Loops. Keine
zusätzliche Modellabrechnung; GO-Modell.

## 9. MODELS

Alle Analysen nutzen das freigegebene GO-Modell **DeepSeek V4.1 Flash**
(`opencode-go/deepseek-v4.1-flash`). Keine Free-Modellversuche, keine
unkontrollierten Fallbacks. Die Modell-IDs sind in den Session-Titeln und in
dieser Tabelle dokumentiert.

## 10. BILLING

- `GO_SUBSCRIPTION_INCLUDED_ONLY`
- `EXTRA_BILLING=false`
- Keine kostenpflichtigen Marketing-/SEO-Tools.
- Keine neuen Dienste, keine zusätzliche Infrastruktur.
- Keine zusätzliche Modellabrechnung.

## 11. REVIEW

### Privacy Review

**Status:** abgeschlossen; 14 Findings (5 MAJOR, 6 MINOR, 3 INFO). Keine
öffentliche Seite aus diesen Entwürfen ist ohne den separaten
Orchestra-B-Privacy-Gate freigegeben.

Eingearbeitete Korrekturen:

- **P1/P10:** `/search` und CV-Workspace sind öffentlich/session-basiert;
  `/profil` zeigt anonym Demo/Preview; dauerhafte Profildaten und Bewerbungen
  erfordern Login. `/auth/*` bleibt auth-gated. Keine pauschale
  „authentifizierungsgeschützt“-Aussage mehr.
- **P2:** Bewerbungslöschung wird als Löschmarker/keine sofortige physische
  Löschung erklärt, inklusive Verweis auf die Datenschutzhinweise.
- **P3/P6:** Allgemeine „KI-Verbesserung“ aus der CV-Seite entfernt; CV-Import
  und Profilanalyse von separaten KI-Formulierungen/Consent-Flüssen getrennt.
- **P4:** KI-Anschreiben als separate explizite AI-Aktion, Output als Vorschlag;
  Datenschutz-/AI-Provider-Hinweis ergänzt.
- **P5:** CV-Einwilligung mit explizitem Art.-9-Hinweis/Checkbox; sensible
  Kategorien vermeiden; dauerhafte Speicherung nur im Limited Pilot.
- **P7:** IndexNow-202 als Owner-bestätigt ohne Repo-Execution-Log markiert;
  Automation aktiviert, aber keine automatische Live-Übermittlung behauptet.
- **P8:** GSC/Bing-Zugriff und Verifikation als UNKNOWN markiert; Bing-Property
  laut Owner registriert, keine neuen Zugangsdaten.
- **P9:** MOCEF-Remote-Writes als „in der aktuellen Version weiterhin blockiert
  (seit 2.9.0)“ formuliert.
- **P11:** Wettbewerbsaussagen als öffentliche Selbstauskünfte gekennzeichnet;
  bewertende „Marktführerschaft“ entfernt.
- **P12:** MOCEF-Standardausschlüsse (Kontakt, Notizen, Anschreiben, CV) und
  Opt-in in die spätere `/mocef`-Seite aufgenommen.
- **P13:** Live-Verifikation 2.11.0/`bf2da3e6` dokumentiert; stale
  Repository-Release-Metadaten ausdrücklich nicht als Produktänderung behandelt.
- **P14:** CTAs auf öffentliche/session- oder login-gated Flows beschränkt;
  keine privaten Daten/URLs gefunden.

**Bewertung:** Die internen Strategieunterlagen sind nach den Korrekturen
verwendbar. Die öffentliche Claim-Freigabe bleibt ein separates Gate in
Orchestra B (Legal/Privacy/Content).

### Independent Review

**Status:** abgeschlossen · **Empfehlung: PASS WITH MINOR FIXES (conditional).**

Der Reviewer bestätigte Evidenzorientierung, 30 qualitative Keywords, fünf
Wettbewerber mit Quellen, fünf Pilotseiten, Baseline und die vollständige
B–G-Struktur. Er verlangte:
- **F1 (MAJOR):** dauerhafte Speicherung überall als Limited Pilot qualifizieren.
- **F2/F7/F8/F11:** präzisere noindex-/Auth-Trennung, konsistente MOCEF-
  Formulierung, Scope/Effort in B–G, harmonisierte Prioritäten.
- **F3/F4/F14:** finalen signierten Commit, Push und Index-Rebuild abwarten.
- **F5/F6/F10:** IndexNow-/Production-Evidenz präzisieren, Quellen und
  Selbstauskünfte kennzeichnen.
- **F9:** Vercel Analytics als „nicht implementiert“ statt UNKNOWN führen.
- **F12/F13:** Independent-Session-ID und Owner-Beispielkeywords dokumentieren.

F1–F13 sind eingearbeitet; der finale Freeze/Rebuild schließt F3/F4/F14.

### Acceptance Gate A

| Prüfung | Erwartung | Status |
|---|---|---|
| Produktanalyse | Evidenzbasiert | PASS (Product Review) |
| Zielgruppen | Priorisiert | PASS |
| Keyword-Matrix | Nachvollziehbar | PASS (qualitativ, ohne erfundene Volumina) |
| Wettbewerbsanalyse | Quellenbasiert | PASS (5 Angebote, Abruf 2026-12-08) |
| Produktpositionierung | Verständlich | PASS (Claim, Kurz-/Langtext, Nutzen, Grenzen) |
| Content-Pilot | Drei bis fünf Seiten | PASS (fünf Seiten) |
| Reichweiten-Baseline | Dokumentiert | PASS; GSC/Bing UNKNOWN, Vercel Analytics nicht implementiert |
| Orchestra B–G | Konkret vorbereitet | PASS |
| Privacy Review | Abgeschlossen; MAJOR-Findings korrigiert | PASS WITH CORRECTIONS |
| Independent Review | Abgeschlossen; F1–F13 eingearbeitet | **PASS WITH MINOR FIXES** |
| Dokumentation | Signiert committed und gepusht | Zwischenstände signiert; finaler Rebuild/Push nach Review |
| Zusätzliche Abrechnung | Keine | PASS |

## 12. GIT

- Worktree: `worktrees/jobsearch-seo-marketing-strategy-01`
- Branch: `feature/jm-seo-marketing-strategy-01`
- Basis: `bf2da3e6`
- Signierte Zwischenstände: `ec0b1b05` (Strategy), `1594bd07` (Evidence/Index).
- Review-Commit und Push folgen nach dem finalen Index-Rebuild; SSH-Signatur
  wird mit `gpg.ssh.allowedSignersFile` verifiziert; Remote-Evidenz im
  Abschlussbericht.
- Keine Main-Integration, kein Deployment, keine Versionsänderung.

## 13. OPEN

1. Owner-Freigabe für Zielgruppen und fünf Pilotseiten.
2. Baseline-Snapshot mit tatsächlichem GSC-/Bing-Zugriff des Owners.
3. Orchestra-B-Entscheidungen (Content-Owner, Design, Legal, URL/Sitemap).
4. Finaler Push/Remote-Abgleich nach dem Review-Commit.

## 14. NEXT

1. Finalen Index-Rebuild und signierten Review-Commit abschließen.
2. Feature-Branch pushen und Commit-/Push-Evidenz prüfen.
3. Owner-Entscheidungspaket präsentieren.
4. Nach Freigabe: Orchestra B starten – zunächst `/ki-jobsuche` und
   `/job-matching`, dann Bewerbungs-, CV- und ATS-Seite.
5. Keine Implementierung, kein Merge, kein Deployment in Orchestra A.

---

## Anhang A — Owner-Entscheidungspaket in einfacher Sprache

1. **Wen wollen wir zuerst erreichen?**  
   Menschen, die aktiv einen Job suchen und entweder technisch/digital arbeiten
   oder viele Bewerbungen gleichzeitig verwalten.

2. **Wonach suchen sie?**  
   Nach einer KI-Jobsuche, einem Bewerbungsmanager, einem ATS-/Lebenslauf-Check
   oder einer Möglichkeit, ihre Bewerbungen zu organisieren.

3. **Warum sollten sie unser Produkt nutzen?**  
   Weil Suche, Passungsvergleich, Lebenslauf und Bewerbungsorganisation in
   einem Ablauf zusammenkommen – mit sichtbarer Kontrolle über Speicherung und
   Einwilligungen. Nicht wegen einer Garantie auf einen Job.

4. **Welche drei bis fünf Seiten zuerst?**  
   `/ki-jobsuche`, `/job-matching`, `/bewerbungsverwaltung`,
   `/lebenslauf-analyse`, `/ats-analyse`.

5. **Wie führen die Seiten zu den Funktionen?**  
   Jede Seite erklärt ein Problem, zeigt die belegte Funktion und führt über
   einen klaren CTA zu `/search`, `/cv-builder/workspace` oder `/profil`.

6. **Wie erkennen wir Erfolg?**  
   Über Search-Console-/Bing-Daten, Indexierung, CTA-Übergänge und
   Produktsignale – nicht über GitHub-Clones. Die Baseline ist noch lückenhaft
   und als UNKNOWN markiert.

7. **Was muss Orchestra B entscheiden?**  
   Content-Owner, finale Claims, Design/Frontend, Privacy/Legal-Review,
   URL-/Sitemap-Freigabe und ob alle fünf oder zunächst drei Seiten gebaut
   werden.
