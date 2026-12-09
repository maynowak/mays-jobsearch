# JM-MARKETING-ANALYTICS-BASELINE-01 — F00 Baseline

**Status:** `MARKETING ANALYTICS BASELINE PARTIAL — OWNER EVIDENCE REQUIRED`  
**Baseline-Datum:** 2026-12-09  
**Erfassungszeitpunkt:** 2026-12-09T12:20:56Z / 13:20 MEZ  
**Production:** 2.12.1 · `1306855a2bcf0ffcdf07f78dd165c152355d3f63`  
**Tag:** `v2.12.1`  
**Release Impact:** NONE · keine Versionsänderung

Keine neue Tracking-Infrastruktur, keine Cookies/Pixel, keine neuen
Zugangsdaten, keine IndexNow-Übermittlung, keine RIS-/AWS-/Terraform-/Cognito-
Änderung. Der Delta enthält neben Dokumentation ausschließlich die
Registrierung des neuen Reports in
`scripts/release-management/lib/baseline-01a.mjs` für Report-Index/
`release:verify`; das ist keine Produktänderung.

---

## DID / DONE / OPEN / BLOCKED

### DID

- Isolierten Branch/Worktree auf Main `1306855a` und Production 2.12.1 erstellt.
- Production, Tag, Sitemap, Canonicals und neun öffentliche URLs read-only geprüft.
- GitHub Repository/Traffic über die API gelesen.
- GSC-, Bing-, Keyword- und AI-Zugriffsmöglichkeiten geprüft.
- Bestehende Keyword-Matrix und Owner-/IndexNow-Evidenz übernommen.
- Baseline-, KPI-, Indexierungs-, Keyword- und Messplan-Dokumente erstellt.
- Maschinenlesbaren Snapshot ohne PII erstellt.
- Fehlende Daten als Status statt als Nullwert dokumentiert.

### DONE

| Element | Ergebnis |
|---|---|
| Production | 2.12.1, SHA `1306855a`, Tag `v2.12.1` |
| Technische URLs | 9/9 HTTP 200, Self-Canonicals |
| Production-Validator | PASS, 9 Sitemap-URLs |
| GitHub Traffic | VERIFIED, 14-Tage-API |
| GSC | ACCESS_BLOCKED / NO_DATA |
| Bing Performance/Index/Keyword/AI | ACCESS_BLOCKED / NO_DATA |
| Vercel Web Analytics | NOT_IMPLEMENTED |
| IndexNow 2.12.0 | 9 URLs, HTTP 200 accepted, Owner-beobachtet |
| IndexNow 2.12.1 | 0 URLs, 0 POSTs, SKIPPED, kein Marker |
| Keyword-Matrix | 30 qualitative Begriffe, 10 priorisiert |
| Messplan | D+7/14/28/60/90 dokumentiert |

### OPEN

- Autorisierten GSC-Lesezugriff und Owner-Evidenz bereitstellen.
- Autorisierten Bing-Performance-/Index-/Keyword-/AI-Lesezugriff bereitstellen
  oder Owner-Screenshots liefern.
- Erste Suchperformance-, Indexierungs- und Keyword-Nachfragedaten erfassen.
- Independent Review des Baselines-Dokuments.
- Draft-PR für die Dokumentation vorbereiten.
- Orchestra C–E erst nach belastbarer Evidenz oder ausdrücklich qualitativer
  Entscheidung starten.

### BLOCKED

Externe Suchmaschinen-Baseline ist blockiert durch fehlenden autorisierten
Lesezugriff. Das ist eine dokumentierte Datenzugriffslücke, kein Produktfehler.

## BASELINE_DATE

- Baseline: **2026-12-09**
- Production-Release: 2.12.1
- GitHub-API-Fenster: **2026-11-25–2026-12-08**
- Owner-historisches GitHub-Fenster: **2026-11-24–2026-12-07**
- GSC/Bing-Perioden 7/28/90 Tage: **NO_DATA/ACCESS_BLOCKED**
- Keine rekonstruierte Vorher-Messung.

## GOOGLE_SEARCH_CONSOLE

**Status:** `ACCESS_BLOCKED`.

Nicht verfügbar: Impressionen, Klicks, CTR, Durchschnittsposition,
Suchanfragen, Zielseiten, Länder, Geräte, Indexed-Counts,
Nichtindexierungsgründe, Sitemap- und Crawl-Details. Es werden keine Werte
geschätzt oder als 0 ausgegeben.

## BING_WEBMASTER_TOOLS

**Status:** `ACCESS_BLOCKED / OWNER_REPORTED`.

Owner-Beobachtung 09.12.2026 08:47 MEZ: neun übermittelte öffentliche URLs
sichtbar; Quelle Self; Workflow `48254906381`; laut Workflow HTTP 200 accepted;
keine bestätigte Indexierung; Screenshot nicht verfügbar.

Performance-, Site-Explorer-, Sitemap- und Keyword-Daten sind nicht
zugänglich. Die Sichtbarkeit übermittelter URLs ist keine Indexierungsaussage.

## INDEXING_MATRIX

Neun öffentliche URLs:

- `/`
- `/ki-jobsuche`
- `/job-matching`
- `/bewerbungsverwaltung`
- `/lebenslauf-analyse`
- `/ats-analyse`
- `/datenschutz`
- `/impressum`
- `/datenschutzprinzipien`

Für jede URL: Sitemap **ja**, HTTP **200**, Canonical **self**, technischer
Status **PASS**. Google/Bing bekannt/indexiert **UNKNOWN**, letzter Crawl
**UNKNOWN**, Impressionen/Klicks **NO_DATA**.

Private Routen `/search`, `/profil`, `/cv-builder/workspace` bleiben
beabsichtigt `noindex` und werden nicht als SEO-Fehler gewertet.

Detail: `docs/marketing/SEO-INDEXING-STATUS.md`.

## KEYWORD_EVIDENCE

- 30 qualitative Begriffe aus Orchestra A übernommen.
- Zehn F00-Prioritäten dokumentiert:
  KI Jobsuche; Job Matching; Passende Jobs finden;
  Stellenanzeige mit Lebenslauf vergleichen; Bewerbungen verwalten;
  Bewerbungstracker; Lebenslauf analysieren; Lebenslauf online bearbeiten;
  ATS Lebenslauf Check; ATS Analyse Bewerbung.
- Keine Suchvolumina, CPCs, Difficulty-Scores oder Rankings erfunden.
- Bing Keyword Research: `ACCESS_BLOCKED`.
- Nachfrage und eigene Website-Impressionen werden strikt getrennt.

Detail: `docs/marketing/KEYWORD-EVIDENCE.md`.

## AI_VISIBILITY

**Status:** `ACCESS_BLOCKED / NO_DATA`.

Bing „KI-Leistung“ ist nicht zugänglich. Es werden keine Erwähnungen,
Zitationen oder Sichtbarkeit in KI-Suchdiensten behauptet. Beta- und
Methodikeinschränkungen sind nicht bewertbar.

## GITHUB_TRAFFIC

Quelle: GitHub REST API, Abruf 2026-12-09T12:20Z.  
Fenster: 2026-11-25–2026-12-08.

| Kennzahl | Wert |
|---|---:|
| Clones | **3.696** |
| Unique Cloners | **1.245** |
| Views | **363** |
| Unique Visitors | **12** |
| Stars | **1** |
| Forks | **0** |
| Open Issues | **11** |

Clones enthalten CI-, Agenten- und Deployment-Zugriffe und sind keine
menschlichen Nutzer, Bewerber oder Kunden. Top-Pfade sind überwiegend
Repository-/Traffic-/CI-Seiten, nicht Produktseiten.

Historische Owner-Angabe 24.11.–07.12.: 3.495 Clones, 1.211 Unique Cloners,
356 Views, 12 Unique Visitors — `OWNER_REPORTED`, nicht direkt mit dem
verschobenen API-Fenster vergleichbar.

## VERCEL

- Production-Deployments: matcher `8408662404`, jobsearch `8408680992`.
- Domains: alle drei HTTP 200 mit `Version 2.12.1 · production · main · 1306855`.
- Production-Validator: PASS.
- Web Analytics: **NOT_IMPLEMENTED**; keine Analytics-Abhängigkeit und keine
  neue Tracking-Infrastruktur.
- Keine Vercel-Web-Analytics-Werte verfügbar.

## INDEXNOW

- 2.12.0: Run `48254906381`, HTTP 200 accepted, 9 URLs; Owner-Sichtbarkeit in
  Bing WT, keine Indexierungsbestätigung.
- 2.12.1: Run `48297285723`, gültiger Vorgänger `49e6ecbe`, aktueller
  `1306855a`, 0 URLs, 0 POSTs, SKIPPED, kein Marker.
- `INDEXNOW_ENABLED=true` unverändert; keine erneute Übermittlung.

## KPI_MATRIX

Vollständige Tabelle: `docs/marketing/SEO-KPI-MATRIX.md`.

Kernaussage: Nur GitHub Traffic, technische Production-Signale und IndexNow-
Ereignisse sind aktuell belastbar. Google/Bing-Performance, Indexed-Counts,
Keyword-Nachfrage und KI-Sichtbarkeit sind offene Baseline-Positionen.

## MEASUREMENT_PLAN

D+7: Indexierung/Crawl/Sitemap.  
D+14: erste Suchanfragen/Impressionen.  
D+28: Suchperformance/Baseline-Vergleich.  
D+60: Wirkung zusätzlicher Maßnahmen.  
D+90: Content-Strategie-Bewertung.

Keine automatische Überwachung, keine Kausalitätsbehauptung, keine neuen
Tracker. Detail: `docs/marketing/SEO-MEASUREMENT-PLAN.md`.

## OWNER_EVIDENCE_REQUIRED

| Dashboard | Benötigte Evidenz |
|---|---|
| Google Search Console | Suchperformance, letzte 28 Tage |
| Google Search Console | Seitenindexierung |
| Google Search Console | Sitemap-Status |
| Bing Webmaster Tools | Such-Performance |
| Bing Webmaster Tools | Sitemaps |
| Bing Webmaster Tools | Site-Explorer |
| Bing Webmaster Tools | KI-Leistung |
| Bing Webmaster Tools | Keyword-Recherche |
| GitHub Insights | nur falls API-Zugriff später fehlt |
| Vercel Analytics | nur nach separater Tracking-/Privacy-Freigabe |

Keine Zugangsdaten oder Secrets anfordern. Owner kann aggregierte Screenshots
oder Exporte liefern; Screenshots vor Ablage auf sichtbare Kontodaten prüfen.
Keine unnötigen Screenshots anfordern.

## PRIVACY

- Nur aggregierte Marketingkennzahlen.
- Keine PII, keine Bewerbungs-, Profil- oder CV-Daten.
- Keine Cookies, Pixel oder Session-Reidentifikation.
- Keine Secrets/Zugangsdaten gespeichert.
- Keine internen Rohdaten veröffentlicht.
- Keine Änderung bestehender Datenschutzgrenzen.
- Datenschutzstatus ist eine Self-Review, keine formale Privacy-Sign-off.

## REVIEW

Independent Review: **PASS WITH FIXES** (Claude Haiku 5.5; Session
`ses_da53c16bdffepDSembk4zPTetV`). Die Findings zu Registrierungs-Skript,
Akzeptanzstatus, kollektiver Bing-Beobachtung, fehlender Vorher/Nachher-Basis
und Self-Review-Datenschutz wurden eingearbeitet.

## MODEL / SESSION / BILLING

- Commander: `opencode-go/deepseek-v4.1-flash`
- Native Commander-Session; keine Managed-Ausführung behauptet.
- Review: Claude Haiku 5.5, Session in Abschlussmeldung.
- `PROFILE=MAYS-OPENCODE-GO`, `SUBSCRIPTION=OpenCode Go Plus`.
- `ALLOW_EXTRA_BILLING=false`; keine zusätzlichen Modellkosten.
- Keine neue Infrastruktur, keine neuen Dependencies.

## GIT / REMOTE_HEAD / PR

- Branch: `feature/jm-marketing-analytics-baseline-01`
- Base: `1306855a2bcf0ffcdf07f78dd165c152355d3f63`
- HEAD/Remote-HEAD und Draft-PR werden nach signiertem Commit/Push dokumentiert.
- Release Impact: **NONE**; keine Versionsänderung.

## ORCHESTRA_READINESS

- Orchestra A: abgeschlossen.
- Orchestra B: produktiv, 2.12.1.
- F00: **PARTIAL**; technische Baseline vollständig, externe Suchperformance
  und Keyword-Nachfrage fehlen.
- C–E: nicht auf Basis fehlender Suchdaten als „verifiziert“ starten. Rein
  qualitative Content-Entscheidungen bleiben möglich, müssen aber als solche
  gekennzeichnet werden.
- G: separates Release-/Integrationsgate.

## Entscheidungspaket

1. **Sichtbarkeit:** Technisch sind neun öffentliche URLs erreichbar und
   korrekt kanonisiert; organische Suchsichtbarkeit ist **UNKNOWN**, nicht 0.
2. **Indexiert:** Google/Bing-Indexstatus ist nicht zugänglich; neun Bing-
   Übermittlungen sind owner-beobachtet, aber nicht als indexiert bestätigt.
3. **Suchbegriffe:** Keine eigenen GSC-/Bing-Querydaten verfügbar; keine
   Aussage über führende Begriffe.
4. **Fehlende Daten:** GSC/Bing Performance, Indexierung, Sitemap-/Crawl-Details,
   Keyword-Nachfrage, KI-Leistung, Vercel Analytics.
5. **Keywords:** Zehn qualitative Prioritäten stehen fest; Nachfrage muss noch
   belegt werden.
6. **Erste belastbare Veränderungen:** nach verfügbarem Zugriff und
   vergleichbaren D+28-Fenstern; D+7 für technische Indexierung.
7. **Orchestra C–E:** technische Grundlage nutzbar; quantitative
   Content-/Kanalentscheidungen erst nach Baseline-Ergänzung.

## ACCEPTANCE MATRIX

| ID | Ergebnis |
|---|---|
| MA-01 Production 2.12.1 | PASS |
| MA-02 Google-Daten | ACCESS_BLOCKED |
| MA-03 Bing-Daten | ACCESS_BLOCKED / OWNER_REPORTED (nur 9-URL-Sichtbarkeit) |
| MA-04 Indexierungsmatrix | 9 URLs technisch PASS; Suchmaschinenstatus UNKNOWN |
| MA-05 Keyword-Evidenz | keine erfundenen Werte; Nachfrage ACCESS_BLOCKED |
| MA-06 GitHub Traffic | VERIFIED, korrekt als Automations-/Repo-Signal interpretiert |
| MA-07 IndexNow | Submission und Indexierung getrennt |
| MA-08 Historische Vergleichbarkeit | Fenster und Screenshot-Grenzen dokumentiert |
| MA-09 Datenschutz | PASS (Self-Review; keine formale Privacy-Sign-off) |
| MA-10 Messstrategie | D+7/14/28/60/90 dokumentiert; kein Vorher/Nachher-Baseline-Vergleich |
| MA-11 Owner-Anleitung | nur fehlende Daten |
| MA-12 Independent Review | PASS WITH FIXES; Fixes eingearbeitet |
| MA-13 Report-Index | PASS am finalen Dokumentationsstand, kein Drift |
| MA-14 release:verify | 5/5 PASS am finalen Dokumentationsstand |
| MA-15 Zusätzliche Abrechnung | keine |

**FINAL STOP — MARKETING ANALYTICS BASELINE PARTIAL — OWNER EVIDENCE REQUIRED**
