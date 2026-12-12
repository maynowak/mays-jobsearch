# SEO Analytics Baseline — May’s Job Matcher

**Status:** `PARTIAL — OWNER EVIDENCE REQUIRED`
**Baseline-Datum:** 2026-12-09
**Erfassungszeitpunkt:** 2026-12-09T12:20:56Z UTC (2026-12-09 13:20 MEZ)
**Production:** 2.12.1 · `1306855a2bcf0ffcdf07f78dd165c152355d3f63`
**Release-Tag:** `v2.12.1`
**Scope:** ausschließlich aggregierte SEO-/Marketing-/Repositories-Kennzahlen; keine personenbezogenen Daten.

> **Aktuellerer Production-Re-Test:** 2026-12-12 (2.12.3) — siehe Abschnitt 9.
> Die historische Baseline vom 09.12.2026 bleibt unverändert.

Dieser Snapshot ist die erste Baseline **nach** der Veröffentlichung der öffentlichen Produktseiten.
Er ist keine rekonstruierte Vorher-Messung und enthält keine erfundenen Suchvolumina,
Rankings, CPCs oder Conversion-Zahlen.

## 1. Verfügbare Datenquellen

| Quelle | Status | Zeitraum/Fenster | Evidenz |
|---|---|---|---|
| Production/HTTP/Canonical | **VERIFIED** | Snapshot 2026-12-09 | Production-Validator, HTTP-Smoke, Read-only-URL-Abrufe |
| IndexNow 2.12.0 | **VERIFIED** (Workflow) / **OWNER_REPORTED** (Bing) | 2026-12-09 | Run `48254906381`; Owner-Beobachtung 08:47 MEZ |
| IndexNow 2.12.1 No-change | **VERIFIED** | 2026-12-09 | Run `48297285723`; 0 URLs, 0 POSTs, Marker skipped |
| GitHub Traffic/Repo | **VERIFIED** | 2026-11-25–2026-12-08 | GitHub REST API `traffic/clones`, `views`, `popular/paths`, `referrers`, Repository-Metadaten |
| GitHub historische Owner-Werte | **OWNER_REPORTED** | 2026-11-24–2026-12-07 | Owner-Angabe; Screenshot nicht in dieser Sitzung verfügbar |
| Google Search Console | **ACCESS_BLOCKED** | — | Kein autorisierter lesender Zugriff in dieser Sitzung |
| Bing Webmaster Performance | **ACCESS_BLOCKED** | — | Kein autorisierter lesender Zugriff; nur Owner-Beobachtung zu übermittelten URLs |
| Bing Keyword Research | **ACCESS_BLOCKED** | — | Kein autorisierter Zugriff; keine Suchvolumina erfunden |
| Bing KI-Leistung | **ACCESS_BLOCKED / NO_DATA** | — | Kein Zugriff; Beta/Methodik nicht bewertbar |
| Vercel Web Analytics | **NOT_IMPLEMENTED** | — | Keine Analytics-Abhängigkeit/Integration im Repository |
| Google/Bing Indexstatus | **NO_DATA / ACCESS_BLOCKED** | — | Keine Indexed-Counts oder Crawl-Daten verfügbar |

## 2. Technische Production-Baseline

- Version: **2.12.1**
- Build-SHA: `1306855a2bcf0ffcdf07f78dd165c152355d3f63`
- Production-Validator: **PASS**, neun Sitemap-URLs
- Neun öffentliche kanonische URLs liefern HTTP 200 und Self-Canonical:
  `/`, `/ki-jobsuche`, `/job-matching`, `/bewerbungsverwaltung`,
  `/lebenslauf-analyse`, `/ats-analyse`, `/datenschutz`, `/impressum`,
  `/datenschutzprinzipien`.
- Fünf Produktseiten sind statisch und crawlbar; private/sitzungsbasierte
  Routen bleiben `noindex`.
- Keine neue Tracking-Infrastruktur, keine Cookies, keine Pixel.

## 3. Google Search Console

**Status:** `ACCESS_BLOCKED`.

Es liegen in dieser Sitzung keine autorisierten lesenden GSC-Daten vor. Daher
werden **keine** Impressionen, Klicks, CTR, Durchschnittspositionen,
Suchanfragen, Zielseiten, Länder, Geräte oder Indexed-Counts als Werte
behauptet. Für spätere Messungen sind 7/28/90 Tage und die separate
Neun-URL-Matrix vorgesehen.

## 4. Bing Webmaster Tools

**Status:** `ACCESS_BLOCKED / OWNER_REPORTED`.

Owner-Beobachtung vom **09.12.2026, 08:47 MEZ**: neun übermittelte öffentliche
URLs in Bing Webmaster Tools sichtbar; Quelle **Self**; Übereinstimmung mit
Workflow `48254906381`; laut Workflow HTTP 200 accepted. **Keine bestätigte
Indexierung.** Ein Screenshot ist in dieser Sitzung nicht verfügbar.

Bing-Performance-, Site-Explorer-, Sitemap- und Keyword-Daten sind nicht
zugänglich und bleiben `NO_DATA`/`ACCESS_BLOCKED`.

## 5. GitHub Traffic — tatsächlich verfügbar

Repository: `maynowak/mays-jobsearch`
API-Fenster: **2026-11-25 bis 2026-12-08** (14 Tage, letzter API-Tag)
Abruf: 2026-12-09T12:20Z

| Kennzahl | Wert | Status |
|---|---:|---|
| Clones | **3.696** | VERIFIED |
| Unique Cloners | **1.245** | VERIFIED |
| Views | **363** | VERIFIED |
| Unique Visitors | **12** | VERIFIED |
| Stars | **1** | VERIFIED |
| Forks | **0** | VERIFIED |
| Open Issues | **11** | VERIFIED |

Tageswerte und Referrer sind im maschinenlesbaren Snapshot enthalten.

**Interpretation:** Clones sind **keine** menschlichen Nutzer, Bewerber oder
Kunden. CI-, Agenten-, Deployment- und automatisierte Zugriffe können enthalten
sein. GitHub Traffic ist kein Produktnutzungs- oder Conversion-Maß.

**Historische Owner-Angabe:** 24.11.–07.12.2026: 3.495 Clones, 1.211 Unique
Cloners, 356 Views, 12 Unique Visitors. Das ist ein früherer Screenshot-Stand
(`OWNER_REPORTED`), kein aktueller Live-Wert. Das API-Fenster ist um einen Tag
verschoben und nicht direkt identisch.

## 6. IndexNow

- 2.12.0: Run `48254906381`, HTTP 200 accepted, **9 URLs** im Initialfall;
  Owner-Beobachtung in Bing WT, nicht als Indexierung gewertet.
- 2.12.1: Run `48297285723`, gültiger Vorgänger `49e6ecbe`, aktueller
  `1306855a`, **0 URLs**, **0 POSTs**, Submission **SKIPPED**, kein neuer
  Erfolgsmarker.
- `INDEXNOW_ENABLED=true` unverändert.
- Keine erneute Live-Übermittlung in F00.

## 7. Bekannte Einschränkungen und Vergleichbarkeit

- Externe Suchperformance fehlt vollständig; ein organischer „Vorher/Nachher“-
  Vergleich ist derzeit nicht möglich.
- Bing-Owner-Beobachtung belegt Sichtbarkeit übermittelter URLs, nicht
  Indexierung oder Ranking.
- GitHub Traffic enthält Automatisierung und ist nicht mit Produktnutzern
  gleichzusetzen.
- Der GitHub-API-Zeitraum weicht vom historischen Owner-Screenshot ab.
- GSC-/Bing-Daten sind typischerweise verzögert; spätere Vergleiche müssen
  denselben Zeitraum, dieselbe Property und dieselbe Suchmaschine verwenden.
- Vercel Web Analytics ist nicht implementiert; es wird keine neue
  Tracking-Infrastruktur aktiviert.

## 8. Nächste Messung

Siehe `SEO-MEASUREMENT-PLAN.md`. Erste belastbare Aussagen sind erst nach
verfügbarem GSC-/Bing-Zugriff und vergleichbaren 28-Tage-Fenstern möglich.

## 9. Production Re-Test 2026-12-12 (separat von der Baseline)

**Status:** `BING LIVE RETEST PASS — INDEXING NOT_VERIFIED`
**Production:** 2.12.3 · `c9c722929df5b17faf974c81a5184ad524dc24c2` · Tag `v2.12.3`
**Quelle:** Bing Webmaster Tools, screenshot-verifizierte Owner-Evidenz, 2026-12-12 13:07 CET
**URL:** `https://www.mays-job-matcher.app/`

| Signal | Ergebnis |
|---|---|
| Live-Re-Test 2.12.3 | **PASS** |
| Live indexierbar | **TRUE** |
| SEO-/GEO-Probleme | **0** |
| Meta-Description-Warnung | **RESOLVED** |
| OpenGraph | **DETECTED** |
| Regulärer Crawl | **NOT_VERIFIED** |
| Indexierungsstatus | **NOT_VERIFIED** |
| SEO-Korrektur erforderlich | **NONE** |

OpenGraph: `type=website`, `locale=de_DE`, `site_name=May's Job Matcher`,
`title=KI-gestützte Jobsuche & Job Matching | May's Job Matcher`, kanonische `www`-Root,
`image=job-matcher-next-step.webp`, `1536×1024`.

Dieser Re-Test ist **keine neue Performance-Baseline**. GSC-/Bing-Performance-, Klick-,
Impressionen-, Ranking- und Keyword-Daten bleiben `ACCESS_BLOCKED`/`NO_DATA`; es werden keine
Werte erfunden. Live-Indexierbarkeit ist nicht mit tatsächlicher Indexierung gleichzusetzen.
Die Bing-Markup-UI zeigt weiterhin Encoding-/Entity-Darstellungsartefakte; die frühere
UTF-8-Quellcodeprüfung ergab keinen Quellcodefehler. Daraus wird keine neue SEO-Korrektur
abgeleitet. Die Baseline vom 09.12.2026 bleibt unverändert.
