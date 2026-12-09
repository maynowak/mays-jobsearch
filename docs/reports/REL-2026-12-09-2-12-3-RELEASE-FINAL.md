# REL-2026-12-09-2-12-3 — Public Metadata Quality — FINAL RELEASE

**Status:** `RELEASED AND VERIFIED — SELECTIVE INDEXNOW LIVE ACCEPTANCE PASS`  
**Version:** 2.12.3 · **Base:** 2.12.2 (`dcb2c049`) · **Impact:** PATCH  
**Main:** `d520435fea3399c3660c7e6a6cd6128d1509f96d`  
**Tag:** `v2.12.3` · **Release:** https://github.com/maynowak/mays-jobsearch/releases/tag/v2.12.3  
**PR:** #133 · **Datum:** 2026-12-09  
**Docs closure:** `docs/jm-seo-metadata-quality-02-release` (not merged)

## DID / DONE / OPEN / BLOCKED

### DID

- PATCH-Artefakte für 2.12.3 erstellt und geprüft.
- PR #133 aus Draft geholt, Required Checks bestätigt und regulär gemerged.
- Main, Deployment, Production-Metadaten und selektiven IndexNow-Lauf verifiziert.
- Signierten annotierten Tag und GitHub Release erstellt.
- Externe Bing-Nachprüfung als Owner-Aufgabe markiert.

### DONE

| Gate | Ergebnis |
|---|---|
| Merge | `d520435` · 2 Parents · Tree `a228a2b` |
| Main-Version | 2.12.3 |
| Main-CodeQL | PASS (`48323977691`) |
| `release:verify` Main | 5/5 PASS |
| Report-Index Main | kein Drift |
| Production matcher | `8412404695` · `d520435` |
| Production jobsearch | `8412382588` · `d520435` |
| Drei Hosts / Footer | 2.12.3 · production · main · d520435 |
| Neun öffentliche Seiten | HTTP 200 |
| Production-Validator | PASS |
| Sitemap | 9 kanonische URLs |
| Private Routen | `noindex, nofollow` |
| Favicon ICO/SVG | HTTP 200 |
| IndexNow | 1 URL · HTTP 200 accepted · Marker gesetzt |
| Tag | `v2.12.3` · SSH-signiert · Ziel `d520435` |
| GitHub Release | öffentlich, nicht Draft/Prerelease |

### OPEN

- `EXTERNAL_BING_ACCEPTANCE=PENDING_OWNER_REVIEW`
- Tatsächliche Suchmaschinenindexierung: **NOT VERIFIED**
- Docs-Closure-Branch ist nicht in `main` gemerged.

### BLOCKED

Keine technischen Release-Blocker.

## RELEASE_PREPARATION

Version/Lockfile 2.12.3, Changelog, Release Notes, Ledger,
Release-Candidate-Report, Auditlog, Report-Index und Build-Metadaten wurden
vorbereitet. Keine Änderung an Produktverhalten, Landingpages, Schema-Typen,
DNS, Vercel-Domains, Tracking oder `INDEXNOW_ENABLED`.

Roadmap unverändert:

- 2.13.0 — Sequential Application Workflow
- 2.14.0 — Career Dashboard
- 2.15.0 — Personal Career Knowledge

## MAIN / CI / SIGNATURES

- Merge-Commit: `d520435fea3399c3660c7e6a6cd6128d1509f96d`
- Parents: `dcb2c0494ab7b50eb04988e49ddb92199780be64`,
  `c83eb0ee9bdf35cade1693485d8d122f891b1bb9`
- Merge tree: `a228a2bdf3b1e48fea7c9d902af7eb78521ac9aa`
- Merge tree entspricht dem freigegebenen PR-Tree; kein Squash/Rebase.
- Merge-Signatur: GitHub verified.
- Feature-Commits: 3/3 GitHub-verified.
- Main-CodeQL `48323977691`: **SUCCESS**.
- Main `release:verify`: **5/5 PASS**.
- Main-Report-Index: **kein Drift**.
- Main-Version: **2.12.3**.

## PRODUCTION

| Projekt | Deployment-ID | SHA | Status |
|---|---:|---|---|
| mays-job-matcher | 8412404695 | `d520435` | success |
| mays-jobsearch | 8412382588 | `d520435` | success |

Drei Production-Hosts:

| Host | Footer |
|---|---|
| `www.mays-job-matcher.app` | `Version 2.12.3 · production · main · d520435` |
| `mays-job-matcher.vercel.app` | `Version 2.12.3 · production · main · d520435` |
| `mays-jobsearch.vercel.app` | `Version 2.12.3 · production · main · d520435` |

Production-Validator:

```text
{"ok": true, "url": "https://www.mays-job-matcher.app",
 "sha": "d520435fea3399c3660c7e6a6cd6128d1509f96d",
 "keyLocation": "https://www.mays-job-matcher.app/1763ff5bceb2ddf0969580a2624113c5.txt",
 "sitemapUrls": 9}
```

## METADATA_ACCEPTANCE

Startseite:

- genau **eine** Meta-Description
- **158 Zeichen**
- Meta-, OpenGraph- und Twitter-Description identisch
- UTF-8; kein doppeltes HTML-Escaping
- Title unverändert
- Self-Canonical unverändert
- OG-Bild HTTP 200, `image/webp`, 114688 Bytes, 1536×1024

Neun öffentliche Seiten:

| URL | Description-Länge | Canonical | Status |
|---|---:|---|---|
| `/` | **158** | self | PASS |
| `/ki-jobsuche` | 162 | self | NO CHANGE / PASS |
| `/job-matching` | 173 | self | NO CHANGE / PASS |
| `/bewerbungsverwaltung` | 149 | self | NO CHANGE / PASS |
| `/lebenslauf-analyse` | 163 | self | NO CHANGE / PASS |
| `/ats-analyse` | 165 | self | NO CHANGE / PASS |
| `/datenschutz` | 118 | self | NO CHANGE / PASS |
| `/impressum` | 92 | self | NO CHANGE / PASS |
| `/datenschutzprinzipien` | 119 | self | NO CHANGE / PASS |

Private/sitzungsbasierte Routen:

- `/search`, `/profil`, `/cv-builder/workspace`: HTTP 200 mit
  `x-robots-tag: noindex, nofollow`.
- Sitemap: 9 kanonische öffentliche URLs.
- Favicon: ICO/SVG auf allen drei Hosts HTTP 200.
- Redirect-Vertrag unverändert: Apex `http` → 308 → `https` → 308 → `www`.

## SELECTIVE_INDEXNOW_ACCEPTANCE

Erster automatischer `deployment_status`-Lauf `48324160485` wurde vor der
matcher-Production-Zuordnung als **skipped** beendet. Es gab keine manuelle
Übermittlung und keinen Retry-Trigger. Der nachfolgende automatische Lauf war
erfolgreich.

**Erfolgreicher Lauf:** `48324321324`  
**Job:** `148375143742`  
**Event:** `deployment_status`

| Prüfung | Ergebnis |
|---|---|
| Previous Production SHA | `dcb2c0494ab7b50eb04988e49ddb92199780be64` |
| Previous Matcher Deployment | `8410778480` |
| Current Production SHA | `d520435fea3399c3660c7e6a6cd6128d1509f96d` |
| Current Matcher Deployment | `8412404695` |
| Current Created At | `2026-12-09T14:28:45Z` |
| Diff-Basis | `dcb2c049` … `d520435` |
| INITIAL | `false` |
| Production-Validator | PASS |
| Ermittelte URL-Menge | **1** |
| Übermittelte URL | `https://www.mays-job-matcher.app/` |
| Unveränderte URLs | nicht übermittelt |
| Private URLs | nicht übermittelt |
| IndexNow-POSTs | **1** |
| HTTP | **200 accepted** |
| Submission | `accepted` |
| Erfolgsmarker | gesetzt (Step `Mark deployment as submitted` success) |

Tatsächliche `changed.txt` des Laufs enthielt u. a. `index.html`,
`docs/**`, `package.json`, `package-lock.json`, `release-notes/2.12.3.md`.
Das öffentliche Mapping reduzierte dies auf genau die kanonische Startseite.

Keine Exactly-once-Garantie wird behauptet.

## INDEXNOW_HTTP / SUBMISSION_MARKER

```text
IndexNow submission: HTTP 200: accepted
- https://www.mays-job-matcher.app/
Indexing status: not verified; check Bing Webmaster / Search Console separately.
```

Marker: Cache-Key `indexnow-submitted-d520435…`; Step erfolgreich abgeschlossen.
Keine manuelle Übermittlung, keine Änderung an `INDEXNOW_ENABLED=true`.

## INDEXNOW_MATRIX

| Release | Änderung | URLs |
|---|---|---:|
| 2.12.1 | No-change | 0 |
| 2.12.2 | Gemeinsame Assets | 9 |
| 2.12.3 | Einzelne öffentliche Seite | **1** |

## EXTERNAL_BING_ACCEPTANCE

`EXTERNAL_BING_ACCEPTANCE=PENDING_OWNER_REVIEW`

Vorbereitete Owner-Prüfung:

- Bing Webmaster Tools → URL-Überprüfung → Live-URL.
- `https://www.mays-job-matcher.app/`
- Erwartung: weiterhin indexierbar; frühere Description-Beanstandung nicht
  mehr vorhanden; OpenGraph erkannt; keine neuen SEO/GEO-Probleme.
- IndexNow-Dashboard: eine weitere Startseiten-Übermittlung erwartet.
- Kein autorisierter Dashboard-Zugriff im Commander-Kontext; keine externe
  PASS-Behauptung.

## INDEXING_STATUS

Tatsächliche Suchmaschinenindexierung: **NOT VERIFIED**.  
Die technische Production-Abnahme und die IndexNow-Annahme sind keine
Bestätigung einer Indexierung oder Ranking-Verbesserung.

## TAG / RELEASE_URL

- Tag: `v2.12.3`
- Tag-Objekt: `5b14ebc60ea2e835400bdd628335a57d5a372fe9`
- Tag-Ziel: `d520435fea3399c3660c7e6a6cd6128d1509f96d`
- Signatur: SSH/ED25519, verifiziert
  `SHA256:Hu2gnLzluIvhwGuHD9toeQQDFmLq4voRaJu8jSQ4jRs`
- Remote-Tag gepusht.
- GitHub Release: **May’s Job Matcher 2.12.3 — Public Metadata Quality**
- URL: https://github.com/maynowak/mays-jobsearch/releases/tag/v2.12.3
- Nicht Draft, nicht Prerelease, Ziel `main`.

## BACKLOG / ROADMAP

- F00-Marketing-Baseline PR #129: **unverändert**, nicht gemerged.
- Owner-Evidenz (18 IndexNow-Übermittlungen, historischer Root-Status,
  Bing-Live-Test, Production-Lauf) ist für den späteren F00-Abgleich
  dokumentiert.
- Keine weiteren Produktänderungen, Landingpages, Schema-Typen oder
  Metadata-Änderungen.
- Nächste Roadmap unverändert: 2.13.0, 2.14.0, 2.15.0.

## MODEL / SESSION / BILLING

- Commander: `opencode-go/deepseek-v4.1-flash`
- Native Commander-Session; keine Managed-Ausführung behauptet.
- `PROFILE=MAYS-OPENCODE-GO`, `SUBSCRIPTION=OpenCode Go Plus`
- `STRATEGY=GO_PLUS_FIRST`, `EXECUTION_PROFILE=ECO`
- `ALLOW_EXTRA_BILLING=false`; keine zusätzlichen Modellkosten.
- Keine neue Infrastruktur, keine neue Dependency, keine Tracking-Änderung.

**FINAL STOP — PUBLIC METADATA QUALITY 2.12.3 — RELEASED AND VERIFIED — SELECTIVE INDEXNOW LIVE ACCEPTANCE PASS**  
**EXTERNAL_BING_ACCEPTANCE=PENDING_OWNER_REVIEW**  
**INDEXING_STATUS=NOT_VERIFIED**
