# REL-2026-12-13-2-14-1 — Job Detail Completeness (PATCH)

**Status:** `PREPARED — OWNER APPROVAL PENDING`
**Version:** 2.14.1 · **Base:** 2.14.0 (`39b1335a`) · **PR:** #152 · **Source:** `9214e63f`
**Branch:** `feature/jm-ux-job-detail-completeness-02`

## Inhalt

- Detaildialog lädt die vollständige Beschreibung über den bestehenden Endpoint und nutzt denselben Text für Anzeige, ATS und Anschreiben.
- Kürzungserkennung für abgeschnittene Provider-Texte; Regression „rund um die Uhr …" abgedeckt.
- Ladeaktion nur bei Providern mit echtem Detail-Endpoint; sonst Hinweis auf die Originalanzeige.

## Verifikation

`release:verify` 6/6 · `audit:check` PASS · Build OK · 31 Tests in drei Dateien · Responsive 1440/768/390: Anfang/Mitte/Ende sichtbar, Overflow 0.

## Grenzen

Kein Merge, kein Deployment, kein Tag, keine Versionsfreigabe ohne Owner. Keine MOCEF-/SEO-Änderung.
