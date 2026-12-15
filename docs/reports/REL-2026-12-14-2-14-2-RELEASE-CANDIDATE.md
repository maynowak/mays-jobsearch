# REL-2026-12-14-2-14-2 — Compact Job Overview & Auto Enrichment (PATCH)

**Status:** `RELEASED` (Tag `v2.14.2`, GitHub Release veröffentlicht)
**Version:** 2.14.2 · **Base:** 2.14.1 · **Mission:** JM-UX-JOB-DETAIL-RECOVERY-03 · **PR:** noch nicht vorhanden
**Branch:** `feature/jm-ux-job-detail-recovery-03`

## Inhalt

- Kompakte Ergebniskarten: eingeklappte Klartext-Vorschau und genau ein Hinweis auf eine unvollständige Quelle; die vollständige Beschreibung öffnet sich im Detaildialog.
- Automatisches Detail-Nachladen für Arbeitsagentur-Anzeigen, einschließlich Anzeigen mit leerer Ausgangsbeschreibung.
- Der Detaildialog unterscheidet Quota-, Nicht-verfügbar- und Fehlerzustand statt eines generischen Fehlers.
- Keine doppelten Unvollständigkeits-Warnungen; je Zustand wird genau ein Status gerendert.
- Diese Release-Vorbereitung ändert ausschließlich Version, Lockfile, Changelog, Ledger und diesen Report — keine Produktlogik.

## Verifikation

| Gate | Ergebnis | Quelle |
|---|---|---|
| vitest über sieben Dateien | 111/111 PASS | Ausführungslog `JM-UX-JOB-DETAIL-RECOVERY-03-EXECUTION-LOG.md` |
| `tsc -b` | exit 0 | Ausführungslog `JM-UX-JOB-DETAIL-RECOVERY-03-EXECUTION-LOG.md` |
| Acceptance-Harness | exit 0, 0 Befunde; Overflow 0 px bei 1440/768/390 px in DE/EN, Grid und Liste | Ausführungslog `JM-UX-JOB-DETAIL-RECOVERY-03-EXECUTION-LOG.md` |
| `release:verify` | 6/6 PASS | dieses Release-Gate |

## Review

Unabhängige Review (Modell `opencode-go/claude-haiku-5-5`): **PASS-WITH-FINDINGS**.

## Offene Befunde

- Vorbestehend (MEDIUM): Karten-ATS meldet die Herkunft nicht; `RemainingCard` nutzt einen eigenen Loader.
- Neu (LOW): Vorschau schneidet an UTF-16-Grenzen (Emoji-Risiko); verwaister Docblock; manueller Load ohne Ref-Guard; fehlende Tests für StrictMode, Emoji und manuellen Load.

Die Befunde blockieren diesen PATCH-Kandidaten nicht und bleiben als Werkstatt-Tickets offen.

## Grenzen

Kein Merge, kein Deployment, kein Tag, kein GitHub Release, kein PR und keine Versionsfreigabe ohne Owner. Keine MOCEF-/SEO-Änderung, keine Änderung der Anwendungslogik in diesem Vorbereitungsschritt.

## PR

Release-PR: #155 (Basis `main`).

## Release Closure

| Schritt | Ergebnis |
|---|---|
| PR #155 | gemergt, alle Required Checks grün |
| Merge-Commit | signiert, Signatur gültig |
| Tag `v2.14.2` | erstellt, SSH-Signatur verifiziert, zeigt auf den Release-Commit |
| GitHub Release | veröffentlicht (nicht Draft) |
| Ledger | `released`, Freigabe `approved` |
