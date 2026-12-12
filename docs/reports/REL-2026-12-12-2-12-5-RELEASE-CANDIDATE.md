# REL-2026-12-12-2-12-5 — Full Job Descriptions (PATCH)

**Status:** `RELEASED — PRODUCTION VERIFIED`
**Version:** 2.12.5 · **Base:** 2.12.4 (`86e91a04`) · **Impact:** PATCH
**PR:** #141 · **Source:** `6f3fc7b1d9d0769e5aa0fda2038fb65c4e726f01`
**Branch:** `feature/jm-ux-job-description-01` · **Datum:** 2026-12-12

## 1. Release-Inhalt

- Bewertete und unbewertete Karten zeigen die vollständige Stellenbeschreibung, standardmäßig geöffnet und einklappbar.
- Keine Zeichenbegrenzung, kein `line-clamp`, keine versteckten Abschnitte.
- `MatchCard` zeigt die Beschreibung; `RemainingCard` kürzt nicht mehr bei 260 Zeichen.
- Tags sind nicht mehr auf acht begrenzt; lange Tokens brechen um.

## 2. Release-Artefakte

- `package.json` und beide Lockfile-Felder: **2.12.5**
- `docs/CHANGELOG.md`: ein Eintrag mit `#141`
- Ledger: `rel-2026-12-12-2-12-5`, Status `prepared`
- Source-Commit erhalten: `6f3fc7b1…`

## 3. Verifikation

| Prüfung | Ergebnis |
|---|---|
| `release:verify` | 6/6 PASS (inkl. SEO-Build-Gate) |
| `audit:check` | PASS |
| Vitest | 2104/2106 (2 Umgebungs-Flakes in `CvBuilderEditorPdf`) |
| `npm run build` | OK |
| Visuelle Evidenz | 12 Screenshots, 10 169-Zeichen-Beschreibung |

## 4. Freigabe und Ausführung

| Schritt | Ergebnis |
|---|---|
| Merge PR #141 | Merge-Commit auf `main` |
| Deployments | `mays-jobsearch` und `mays-job-matcher`: success |
| Footer | `Version 2.12.5 · production · main · c5123c8` |
| Beschreibung in Production | Anfang und Ende sichtbar, 12 Tags, kein Overflow |
| Tag | `v2.12.5`, signiert, GitHub `verified=true` |
| GitHub Release | veröffentlicht |

## 5. Trust-Anchor

Unverändert. Der Auditlog-Eintrag nennt keinen rohen Commit-Token.
