# REL-2026-12-09-2-12-3 — Public Metadata Quality (PATCH)

**Status:** `OWNER PATCH PREPARATION APPROVED — RELEASE APPROVAL PENDING`  
**Version:** 2.12.3 · **Base:** 2.12.2 (`dcb2c049`) · **Impact:** PATCH  
**PR:** #133 · **Source:** `a9d163bae2acc6ba55fbd6631718ae9afc7893e4`  
**Branch:** `fix/jm-seo-metadata-quality-01`  
**Datum:** 2026-12-09

## 1. Release-Inhalt

- Landing meta description **172 → 158 Zeichen**; „wirklich“ bleibt mit der
  sichtbaren Headline konsistent.
- Meta-, OpenGraph- und Twitter-Description sind identisch.
- Neun öffentliche Seiten mit genau einer Description, eindeutigen Titeln,
  Self-Canonicals und UTF-8 geprüft.
- Keine Änderung an öffentlichen Texten außerhalb der Startseiten-Description.
- Keine neuen Schema-Typen, kein Tracking, keine neue Dependency.
- Favicon-/Sitemap-/robots-/Private-Noindex-Vertrag unverändert.

## 2. Release-Artefakte

- `package.json` und beide Lockfile-Felder: **2.12.3**
- Changelog mit PR #133
- `release-notes/2.12.3.md`
- Ledger `rel-2026-12-09-2-12-3`
- dieser Release-Candidate-Report
- Auditlog und Report-Index
- Build-Metadaten aus `package.json`/`buildInfo.ts`

## 3. IndexNow-Erwartung

Nur `index.html` ändert öffentliche Metadata. Das bestehende Mapping erwartet
genau:

```text
https://www.mays-job-matcher.app/
```

1 URL, 0 POSTs im lokalen Dry-Run. Keine Mapping-Änderung, keine manuelle
Übermittlung. Die automatische Live-Übermittlung ist Bestandteil des späteren
qualifizierten Production-Deployments.

## 4. Quality Gates

| Gate | Ergebnis |
|---|---|
| Fokussierte Metadata-/SEO-Tests | 98/98 PASS |
| Build | PASS |
| `release:verify` | 5/5 PASS |
| Report-Index | PASS, kein Drift |
| IndexNow-Dry-Run | 1 URL, 0 POSTs |
| PR #133 CodeQL | PASS |
| Release Classification | PASS |
| Vercel-Previews | PASS |

## 5. Externe Abnahme

Bing-Live-Test nach Production-Deployment:
`EXTERNAL_BING_ACCEPTANCE=PENDING_OWNER_REVIEW`.  
Tatsächliche Suchmaschinenindexierung bleibt **NOT VERIFIED**.

## 6. Freigabe / Ausführung

Nach ausdrücklicher Owner-Freigabe:

1. PR #133 aus Draft holen, Required Checks bestätigen.
2. Regulären Merge mit Historie.
3. Beide Production-Deployments verifizieren.
4. Metadata/UTF-8/OG/Favicon/Validator prüfen.
5. Selektiven IndexNow-Lauf (1 URL) beobachten.
6. Signierten Tag/GitHub Release erst nach technischer Abnahme.

Kein Squash, Rebase, Force-Push oder Ruleset-Bypass.

**Release Notes:** `release-notes/2.12.3.md`

**FINAL STOP — METADATA QUALITY 2.12.3 RELEASE CANDIDATE — OWNER RELEASE APPROVAL REQUIRED**
