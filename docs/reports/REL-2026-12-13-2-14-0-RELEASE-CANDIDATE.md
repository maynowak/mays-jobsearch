# REL-2026-12-13-2-14-0 — MOCEF Career Intelligence (MINOR)

**Status:** `RELEASED — PRODUCTION VERIFIED`
**Version:** 2.14.0 · **Base:** 2.13.0 · **PR:** #150 · **Source:** `8707f680`
**Branch:** `feature/jm-mocef-integration-01`

## Inhalt

- Module A–G der MOCEF Career Intelligence (Exchange-Engine, Application Import/Export mit Remote-Sperre, Career Dashboard, Personal Career Context, Session-Storage mit Reload, Application Workflow, kombinierte Abnahme).
- Trust-Modell: importierte Evidenz maximal `self_reported`; veraltete Vorschau nicht doppelt anwendbar; Session-Kontext wird beim Auth-Wechsel geleert.

## Verifikation

`release:verify` 6/6 · `audit:check` PASS · Build OK · Gesamtsuite 3166 pass / 5 skipped (1 bekannter Umgebungsflake, isoliert grün) · kombiniertes Gate PASS

## Grenzen

Kein Merge, kein Deployment, kein Tag, keine Versionsfreigabe ohne Owner.

## Ausführung

| Schritt | Ergebnis |
|---|---|
| Merge PR #150 | Merge-Commit auf main |
| Deployments | `mays-jobsearch` und `mays-job-matcher`: success |
| Footer | `Version 2.14.0 · production · main · 4fb0031` |
| Live-Sitemap | 19 URLs |
| Tag | `v2.14.0`, GitHub `verified=true` |
| GitHub Release | veröffentlicht |
