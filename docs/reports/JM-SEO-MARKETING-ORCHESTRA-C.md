# JM-SEO-MARKETING-ORCHESTRA-C — Role and Regional SEO Pilot

**Status:** `ROLE & REGIONAL SEO PILOT READY — LOCAL VERIFIED — NO PRODUCTION ACTIVATION`  
**Base main:** `86e91a044d18e70c0a1db45356b01480947a8234`  
**Branch:** `feature/jm-seo-marketing-orchestra-c`  
**Implementation commit:** `5560207c4d003f43dbab0441d29a1b39c356ec9a`  
**Version:** 2.12.4 (current main; unchanged by this task)  
**Release impact:** `MINOR_CANDIDATE`  
**Target version (candidate only):** `2.13.0`  
**Date:** 2026-12-12

## DID / DONE / OPEN / BLOCKED

### DID
- Main, Marketing-Masterplan, bestehende Produktseiten, Routing, Sitemap, Canonicals und SEO-Tests inventarisiert.
- Separaten Worktree auf Main `7f333a8d` erstellt.
- Gemeinsame statische Produktseiten-Hülle und `product-pages.css` wiederverwendet.
- Sechs Berufsfeldseiten und vier Regionsseiten mit eigenständigen Inhalten, Metadaten und Suchintentionen implementiert.
- Sitemap auf 19 öffentliche URLs erweitert; Footer-Interlinking und SEO-Routenlisten aktualisiert.
- Fokussierte SEO-Tests, vollständige Regression und Browser-Smoke ausgeführt.
- Keine Produktfunktion, Version, Domain, IndexNow-Übermittlung oder Produktion geändert.

### DONE
| Element | Ergebnis |
|---|---|
| Berufsfeldseiten | **6** |
| Regionsseiten | **4** |
| Bestehende öffentliche Seiten | 9 unverändert |
| Sitemap | **19 URLs** |
| Canonical | self-canonical je Pilotseite |
| Metadaten/OpenGraph | eindeutig je Seite |
| JobPosting-Markup | keines |
| Erfundene Jobs/Gehälter/Statistiken | keine |
| Massenkombination Rolle × Region | keine |
| Fokussierte SEO-Tests | **204/204 PASS** |
| Vollsuite serial | **2969 PASS / 5 skipped** |
| Build | **PASS** |
| Browser-Smoke 320/768/1440 | **30/30 PASS** |
| Version / Lockfile / Changelog | 2.12.4 / unverändert / unverändert |

### OPEN
- Kein Production-Deployment und keine Live-Indexierung in diesem Auftrag.
- Reguläre Indexierung bleibt `NOT_VERIFIED`, bis eine separat freigegebene Production-Aktivierung erfolgt.
- Externe Suchperformance-/Keyword-Daten bleiben `ACCESS_BLOCKED`/`NO_DATA`.
- Draft-PR/Feature-Branch-Push erst nach separat erteilter Freigabe.

### BLOCKED
Keine technische Blockade. Die Production-Aktivierung ist bewusst nicht autorisiert.

## PILOTSEITEN

### Berufsfelder
| URL | Suchintention |
|---|---|
| `/berufsfelder/softwareentwicklung` | Softwareentwicklungsrollen unterscheiden, Fähigkeiten und Suchprofil schärfen |
| `/berufsfelder/cloud-engineering` | Cloud-/Plattformarbeit, Betrieb, Automatisierung und Verantwortung einordnen |
| `/berufsfelder/it-administration` | Systembetrieb, Support, Netzwerk und Serviceanteil unterscheiden |
| `/berufsfelder/devops` | Automatisierung, CI/CD, Zuverlässigkeit und Zusammenarbeit verstehen |
| `/berufsfelder/it-security` | Technische und organisatorische Security-Rollen abgrenzen |
| `/berufsfelder/it-oeffentlicher-dienst` | Verwaltungs-IT, formale Voraussetzungen und langfristigen Betrieb einordnen |

### Regionen
| URL | Suchintention |
|---|---|
| `/regionen/frankfurt-am-main` | Regionale Suche, Arbeitsort, Pendelweg und Arbeitsmodell in Frankfurt |
| `/regionen/darmstadt` | Technik/Wissenschaft, Arbeitsort und Umgebung in Darmstadt |
| `/regionen/rhein-main` | Polyzentrische Region, mehrere Zentren und bewusster Suchradius |
| `/regionen/mainz` | Regionale Suche, Arbeitsort und formale Bedingungen in Mainz |

## IMPLEMENTIERUNG

- Statische HTML-Seiten unter `public/berufsfelder/*` und `public/regionen/*`, ausgeliefert mit
  Dateisystem-Priorität wie die bestehenden Produktseiten.
- Gemeinsame Navigation, Skip-Link, `main#main[tabindex="-1"]`, Footer und
  `product-pages.css`; keine neue UI-Abhängigkeit.
- Eindeutige Titel, Descriptions, `og:*`, `twitter:*`, Canonical und
  `index,follow,max-image-preview:large`.
- Interne Verlinkung: Produktseiten, verwandte Berufsfelder/Regionen, Suche und Footer-Navigation.
- Keine Rolle-Region-Kombinationsseiten, keine dünnen Ortsseiten, keine Stellenanzeigen.
- Kein `JobPosting`-Markup, da keine konkreten Stellenangebote auf den Seiten stehen.
- Sitemap und `scripts/generate-sitemap.mjs` auf 19 öffentliche URLs erweitert.
- `scripts/seo/indexnow.mjs` Public-Route-Liste erweitert; **keine** Übermittlung ausgeführt.

## QA / ACCEPTANCE

| Prüfung | Ergebnis |
|---|---|
| Routing/HTTP-Verträge (statischer Filesystem-Server) | 10/10 URLs HTTP 200 |
| Canonicals | self-canonical auf allen 10 Seiten |
| Sitemap | 19 URLs, keine privaten Routen |
| Metadaten/OpenGraph | eindeutig, vollständig |
| Duplicate Content | keine identischen Titel/Descriptions/H1s |
| Mobile UX | 320/768/1440 ohne horizontalen Overflow |
| Accessibility | Skip-Link, Main-Landmark, Fokus-`tabindex`, lang=de, Navigation-Labels |
| Datenschutz/Security | keine PII, keine Tracker, keine privaten App-Links, kein Script |
| Regression | 2970 PASS / 5 skipped (final serial run) |
| Build/TypeScript | PASS |
| `audit:check` | **PASS**, 0 neue Findings, 0 Orphans |
| `release:verify` | **5/5 PASS** |
| Report-Index | **drift none**, regressions 0 |
| SHA-Evidence | **PASS** |

### Reproduzierbarer Browser-Smoke

`npm run seo:pilot-smoke` startet einen lokalen statischen Server über `dist/`, prüft alle zehn
Pilotseiten bei 320/768/1440 und schreibt die Rohzeilen nach
`docs/reports/assets/JM-SEO-MARKETING-ORCHESTRA-C/browser-smoke.txt`. Ergebnis: **30/30 PASS**,
kein horizontaler Overflow, keine Console-Fehler, self-canonical und A11y-Struktur vorhanden.

### Regionale Eigenständigkeit

Jede Regionsseite besitzt eigene Abschnitte zu Arbeitsorten/Pendelwegen, Radius/Nachbarorten,
Sektoren und Bewerbungsprofil. Ein Test vergleicht lange Sätze zwischen den vier Regionsseiten
und schlägt bei gemeinsamem Fließtext an; der Standard-Disclaimer ist davon ausgenommen.
Lokale Marker (Hauptbahnhof/Flughafen/Offenbach, Bergstraße/Odenwald/Weiterstadt,
RMV/Wiesbaden/Offenbach, Rheinland-Pfalz/Ingelheim/Rheinbrücke) sind je Seite verankert.

Evidenz:
[page-matrix.txt](assets/JM-SEO-MARKETING-ORCHESTRA-C/page-matrix.txt),
[browser-smoke.txt](assets/JM-SEO-MARKETING-ORCHESTRA-C/browser-smoke.txt),
[test-evidence.txt](assets/JM-SEO-MARKETING-ORCHESTRA-C/test-evidence.txt).

## RISIKEN / GRENZEN

- Die Seiten sind noch nicht production-deployed; Live-Routing, Vercel-Header und
  Suchmaschinen-Indexierung sind nicht verifiziert.
- Die Inhalte sind redaktionelle Orientierung, keine Stellenvermittlung und keine
  Erfolgsgarantie.
- Quellenverfügbarkeit und Trefferzahlen sind konfigurationsabhängig und nicht Teil dieser
  Baseline.
- Spätere Inhaltsänderungen müssen die Unique-Intent- und Anti-Thin-Content-Regeln erhalten.

## RELEASE

- `RELEASE_IMPACT=MINOR_CANDIDATE`
- `TARGET_VERSION=2.13.0` (nur Kandidat; keine Versionsänderung in diesem Auftrag)
- Aktueller Main: 2.12.4; dieser Branch ändert die Version nicht
- Kein Tag, kein Release, kein Ledger-APPLY, kein Production-Deployment, keine IndexNow-Übermittlung.

## AGENTEN / MODELLE

- Commander: `opencode-go/deepseek-v4.1-flash`
- Gruppe A/B: Implementierung durch Commander, sequenziell wegen gemeinsamer Hülle/Dateien
- Gruppe C: unabhängiger Review durch `opencode-go/claude-haiku-5-5`
- `MAX_PARALLEL_WORKGROUPS=3` nicht ausgeschöpft; keine konkurrierenden Schreibzugriffe.

## HANDOFF

Bereit für kontrollierten Feature-Branch-Push und Draft-PR nach Owner-Freigabe. Keine
Production-Aktivierung und kein Main-Merge in diesem Auftrag.
