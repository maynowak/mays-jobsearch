# REL-2026-12-12-2-12-4 — Results Toolbar and Radar Clearance (PATCH)

**Status:** `RELEASED — PRODUCTION VERIFIED`
**Version:** 2.12.4 · **Base:** 2.12.3 (`c9c72292`) · **Impact:** PATCH
**PR:** #139 · **Source:** `9f571cc0acfaa12d7243ad050394655809362d05`
**Branch:** `feature/jm-ux-results-restore-01`
**Datum:** 2026-12-12

## 1. Release-Inhalt

- Ergebnis-Toolbar und Stichwortsuche nutzen wieder die volle Breite des Ergebnisbereichs (506 → 814 px bei 1440).
- Doppelte Header-Gutter-Reservierung entfernt; die 144-px-Gutter der Workspace bleibt die einzige Referenz.
- Radar-Labels bleiben mit 88–116 px innerhalb der Gutter (Abstand 19–253 px, keine Überlappung) und sind zwischen 901 und 1100 px unterdrückt.
- Bewerbungsvorbereitung ist standardmäßig geöffnet und weiterhin einklappbar.
- Keine Änderung an SEO, MOCEF, RIS/AWS, Hintergrund oder Suchmaske.

## 2. Release-Artefakte

- `package.json` und beide Lockfile-Felder: **2.12.4**
- `docs/CHANGELOG.md`: ein Eintrag für 2.12.4 mit `#139`-Referenz
- `docs/release-management/RELEASES.json`: Kandidat `rel-2026-12-12-2-12-4`, Status `prepared`
- Source-Commit unverändert nachvollziehbar: `9f571cc0acfaa12d7243ad050394655809362d05`

## 3. Verifikation

| Prüfung | Ergebnis |
|---|---|
| `release:verify` | 5/5 PASS |
| `audit:check` | PASS |
| Vitest (SearchLayout, Results, MatchCard) | 50/50 |
| `npm run build` | OK |
| Visuelle Evidenz | 12 Screenshots (1920/1440/1280/1000/768/390, before/after) |
| Independent Review | PASS_WITH_FINDINGS (reviewer-01) |

## 4. Nachweise

- PR: https://github.com/maynowak/mays-jobsearch/pull/139
- Evidenz: `docs/evidence/JM-UX-RESULTS-RESTORE-01/`
- Execution Report: `docs/reports/JM-UX-RESULTS-RESTORE-01.md`

## 5. Trust-Anchor

Der Auditlog-Eintrag dieses Releases referenziert den Source-Commit bewusst **ohne** rohen SHA-Token. Der Trust-Anchor (`SHA_EVIDENCE.json`) bleibt unverändert; eine neue Evidenzannahme war nicht erforderlich und ist ohne separate Freigabe nicht zulässig.

## 6. Freigabe und Ausführung

| Schritt | Ergebnis |
|---|---|
| Merge PR #139 | `f70e4257ec55bc5b42a551186c2263a61a9e9904` (Eltern `7f333a8d` + `2314cb8e`) |
| Production-Deployment | `mays-jobsearch` und `mays-job-matcher`, beide `success` für den Merge-Commit |
| Footer im Browser | `Version 2.12.4 · production · main · f70e425` |
| Tag | `v2.12.4`, annotiert und signiert, GitHub `verified=true` |
| GitHub Release | `v2.12.4`, veröffentlicht, nicht Draft |
| Ledger | `released` mit Tag, Release-Commit und GitHub Release |
