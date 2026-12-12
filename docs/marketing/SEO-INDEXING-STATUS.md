# SEO Indexing Status — Historical Baseline 2026-12-09 and Production Re-Test 2026-12-12

**Historical status (2026-12-09):** `TECHNICAL VERIFIED / SEARCH-ENGINE INDEX STATUS UNKNOWN`  
**Historical production:** 2.12.1 · `1306855a2bcf0ffcdf07f78dd165c152355d3f63`  
**Basis:** Production-Validator, HTTP/Canonical-Smoke, Sitemap, Owner-Bing-Beobachtung.  
Keine erneute Indexierungsanfrage und keine IndexNow-Übermittlung durchgeführt.

> Der aktuelle Production-Re-Test vom 2026-12-12 (2.12.3) steht im folgenden Abschnitt;
> die historische 09.12.-Matrix bleibt darunter unverändert.

## Production Re-Test 2026-12-12 — Bing Owner Evidence

**Source:** Bing Webmaster Tools, screenshot-verified owner evidence
**Date/time:** 2026-12-12, 13:07 CET
**URL:** `https://www.mays-job-matcher.app/`
**Production:** 2.12.3 · `c9c722929df5b17faf974c81a5184ad524dc24c2` · Tag `v2.12.3`

| Signal | Result |
|---|---|
| `BING_LIVE_RETEST_2_12_3` | **PASS** |
| `BING_LIVE_INDEXABLE` | **TRUE** |
| `BING_SEO_GEO_ISSUES` | **0** |
| `BING_META_DESCRIPTION_WARNING` | **RESOLVED** |
| `BING_OPENGRAPH` | **DETECTED** |
| `BING_REGULAR_CRAWL` | **NOT_VERIFIED** |
| `BING_INDEXING_STATUS` | **NOT_VERIFIED** |
| `SEO_CORRECTION_REQUIRED` | **NONE** |

OpenGraph detected: `type=website`, `locale=de_DE`, `site_name=May's Job Matcher`,
`title=KI-gestützte Jobsuche & Job Matching | May's Job Matcher`, canonical `www` root,
`image=job-matcher-next-step.webp`, `width=1536`, `height=1024`.

**Live indexability is not indexing.** No regular crawl and no indexed status are confirmed.
The Bing markup UI still shows encoding/entity rendering artifacts; the earlier UTF-8 source
check found no source defect. No new SEO correction is derived from this observation.

The historical 2026-12-09 baseline below remains unchanged.

## Historische Baseline 2026-12-09 — Neun öffentliche URLs

| URL | Sitemap | HTTP | Canonical | Google bekannt/indexiert | Bing bekannt/indexiert | Letzter Crawl | Impressionen/Klicks | Status |
|---|---|---|---|---|---|---|---|---|
| `/` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive Owner-Sicht, keine Indexierung | UNKNOWN | NO_DATA | technisch PASS |
| `/ki-jobsuche` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive 9-URL-Owner-Sicht | UNKNOWN | NO_DATA | technisch PASS |
| `/job-matching` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive 9-URL-Owner-Sicht | UNKNOWN | NO_DATA | technisch PASS |
| `/bewerbungsverwaltung` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive 9-URL-Owner-Sicht | UNKNOWN | NO_DATA | technisch PASS |
| `/lebenslauf-analyse` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive 9-URL-Owner-Sicht | UNKNOWN | NO_DATA | technisch PASS |
| `/ats-analyse` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive 9-URL-Owner-Sicht | UNKNOWN | NO_DATA | technisch PASS |
| `/datenschutz` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive 9-URL-Owner-Sicht | UNKNOWN | NO_DATA | technisch PASS |
| `/impressum` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive 9-URL-Owner-Sicht | UNKNOWN | NO_DATA | technisch PASS |
| `/datenschutzprinzipien` | ja | 200 | self | UNKNOWN | UNKNOWN; kollektive 9-URL-Owner-Sicht | UNKNOWN | NO_DATA | technisch PASS |

## Nicht indexierbare / private Routen

`/search`, `/profil`, `/cv-builder/workspace` und Auth-/App-Shell-Routen bleiben
`noindex`. Diese beabsichtigten Ausschlüsse sind **keine SEO-Fehler**.

## Sitemap und Canonicals

- Sitemap: exakt neun öffentliche URLs.
- Canonical-Host: `https://www.mays-job-matcher.app`.
- Keine Trailing-Slash-Varianten oder Query-Canonicals.
- Production-Validator: PASS, `sitemapUrls: 9`.
- Keine privaten oder personenbezogenen Daten in der Sitemap.

## Indexed-Counts

Google- und Bing-Indexed-Counts sind in dieser Sitzung **nicht verfügbar**.
Sie werden als `NO_DATA / ACCESS_BLOCKED` geführt, nicht als 0.

## Owner-Beobachtung

Bing Webmaster Tools, 09.12.2026 08:47 MEZ: neun übermittelte URLs sichtbar,
Quelle Self, Workflow `48254906381`, HTTP 200 laut Workflow. Das ist eine
**kollektive Owner-Beobachtung über neun übermittelte URLs**, keine
URL-für-URL-Verifikation und **keine** Indexierungsaussage. Ein Screenshot ist
nicht verfügbar.

## Nächster Prüfpunkt

D+7: GSC-Indexierung, Bing-Indexierung, Sitemap-Status, Crawl-Fehler und
Canonical-Abweichungen. Erst dann kann eine belastbare Indexmatrix mit
Suchmaschinen-Status statt UNKNOWN erstellt werden.
