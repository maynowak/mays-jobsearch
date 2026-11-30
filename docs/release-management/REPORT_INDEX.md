# REPORT_INDEX — Klassifikationsindex aller Projekt-Reports

**Task:** JM-RELEASE-MANAGEMENT-01A (Discovery & Report Classification) · **Stand:** 2026-11-30
**Basis:** `origin/main` `9c5b3b8` · **Branch:** `feature/jm-release-management-01`
**Maschinenlesbar:** [`REPORT_INDEX.json`](REPORT_INDEX.json) (475 KB, 611 Reports, generiert durch ad-hoc Discovery-Script; Produktiv-Generator ist JM-REL-01B geplant)
**Bestehendes Inventar:** [`docs/DOCUMENTATION_MATRIX.md`](../DOCUMENTATION_MATRIX.md) (Doku-Inventar, unverändert ergänzt — dieser Index klassifiziert `docs/reports/**`)

## 1. Scope & Gesamtbestand

| Einheit | Anzahl | Hinweis |
| --- | ---: | --- |
| Dateien unter `docs/reports/` (rekursiv) | **1.578** | 175,4 MB |
| davon Markdown (Top-Level) | **611** | klassifizierte Reports |
| davon Markdown (verschachtelt) | 1 | `docs/reports/agent-evidence/JM-RIS-STORAGE-ACTIVATION-01-jobsearch-requirements.md` |
| davon Assets (png/webp/pdf/json/jpg) | **966** | 730 png, 206 webp, 15 pdf, 13 json, 2 jpg |
| Auditlog-Einträge gesamt | 254 | Zeitraum 2026-10-23 → 2026-11-29 |
| Auditlog → Report-Referenzen (distinct) | 296 | 294 existieren, 2 fehlen (§3) |
| Reports mit letztem Git-Commit | 611/611 | Spanne 2026-08-16 → 2026-11-29 |

## 2. Klassifikation (611 Markdown-Reports)

**Kategorie** (Dateiname + Inhalt, heuristisch):

| Kategorie | Anzahl | | Kategorie | Anzahl |
| --- | ---: | --- | --- | ---: |
| execution (Execution Logs, Feature-Steps) | 225 | | docs | 15 |
| ux | 127 | | diagnosis | 10 |
| feature | 119 | | verification | 10 |
| privacy-ris | 53 | | security | 8 |
| release | 28 | | bugfix / design | 8 / 8 |

**Era & Verknüpfung:**

| Dimension | Ja | Nein |
| --- | ---: | ---: |
| Im Auditlog als `Bericht:` referenziert | **294** | 317 |
| Letzter Commit im Auditlog-Zeitraum (≥2026-10-23) | **350** | 261 (davor: historische Frühphase) |
| Status-Marker vorhanden (`Status:`/`Aktueller Status`) | **414** | 197 |
| └ davon Status enthält COMPLETE | 90 | |
| └ davon Status enthält VERIFIED/PASS/MERGED/READY | 168 | |
| PR-Referenz im Text | 56 | 555 |
| Deployment-Evidenz (`dpl_*`/PRODUCTION VERIFIED/Footer-SHA) | **65** | 546 |
| Selbstdeklariert superseded/historical/obsolete | 22 | 589 |
| Enthält Asset-Referenzen | 98 | 513 |
| Exakte Inhalts-Duplikate (sha256) | **0** | 611 |
| Interne kaputte Links | **0** | 611 |

**Bucket-Definitionen:** `referenziert` = Pfad in `docs/AI_AUDITLOG.md` als Code-Ref oder Markdown-Link; `pre-auditlog` = letzter Commit vor dem ersten Auditlog-Eintrag (2026-10-23); `superseded` nur bei Selbstdeklaration im Text (keine Namensketten-Erfindung); Status-Buckets aus Freitext-Match, keine Normierung.

## 3. Reconciliation: fehlend, verwaist, verlinkt

- **Fehlende Reports (2)** — im Auditlog referenziert, auf Disk nicht vorhanden (unverändert belassen, keine Erfindung):
  1. `docs/reports/JOBMATCHER-RIS-COGNITO-INTEGRATION-01-EXECUTION_LOG.md` — Ref in Eintrag `2026-11-05 · JM-WORKTREE-CONSOLIDATION-01` (Backtick-Ref).
  2. `docs/reports/27-11-JM-DEMO-EXIT-01-EXECUTION_LOG.md` — Markdown-Link im Auditlog (2×), Ziel existiert nicht (benachbarte DEMO-01-Reports existieren).
- **Nicht im Auditlog referenziert: 317 Reports** — überwiegend Frühphase (vor 2026-10-23, Auditlog beginnt dort) und Neben-/Extraktionslogs; legitim historisch, aber ohne indizierten Nachweis. Kandidaten für Nach-Auditlog-Nachtrag (Option in JM-REL-01C).
- **Verwaiste Assets: 840/966 (87 %)** — in keinem Markdown referenziert (Spot-Check `CV-BUILDER-IMPORT-01A/editor-1024.png`: 0 Treffer). Evidenz-Dumps; laut Constraint **nicht löschen**, nur indexieren (JM-REL-01B markiert `referenced:false`).
- **Auditlog-PRs: 41/41 mit `origin/main` abgeglichen** (Merge-Commits + Full-Message-Treffer; Rebase/Squash-Fälle #74/#79/#82 via `gh pr view` und Commit-Texte verifiziert — #74 Merge-Commit `62c225f` ist auf main). Kein offener PR-Beleg.
- **SHA-Token im Auditlog: 76 nicht im lokalen Objekt-DB — vollständig klassifiziert:**

| Klasse | Anzahl | Bewertung |
| --- | ---: | --- |
| Numerische Run-/Deployment-/Analysis-IDs | 23 | keine SHAs (GitHub-Run-, SARIF-, `dpl_`-IDs) |
| UUID-Fragmente (Länge 8/12) | 21 | keine SHAs |
| RIS-Repo-Referenzen (boundary-konform) | 26 | erwartet: externes Repo, nie clonen (AGENTS-Grenze) |
| Mays-Orders-Referenz | 1 | externes Repo, out of scope |
| SHA-256-Plan-Content-Hashes (`d6cfcda…`, `53bcc0a…`, `09ce68b…`) | 3 | keine Git-SHAs |
| **Tatsächlich ungeklärt** | **2** | `c3fe23a` („HEAD: c3fe23a", MAYS-AURORA-GLASS-DASHBOARD-06-FINAL — nie gepusht/verloren) · `1e6dd34` (Merge-Commit `integration/mays-p3-jobsearch` — Objekt im Clone nicht vorhanden) |

## 4. Dokumentations-Linkcheck (695 Markdown-Dateien)

196 Links gesamt, 85 lokal, **32 broken** — Klassen:

| Klasse | Anzahl | Bewertung |
| --- | ---: | --- |
| Wiki-Style ohne `.md` (`docs/wiki/*`, unveröffentlicht-Struktur) | 23 | by design (GitHub-Wiki-Kompatibilität) |
| Root-relativ in Docs geschrieben (Ziel existiert!) | 4 | `docs/AI_AUDITLOG.md` → `docs/reports/18-01…18-04-*` (Prefix-Fehler, Ziel da) |
| Markdown-Link auf fehlendes Ziel | 2 | `27-11-JM-DEMO-EXIT-01` (§3) |
| Absolut `/docs/…`, auf GitHub gültig | 2 | `docs/API_CV_IMPROVEMENT.md` |
| Absolut, Ziel fehlt | 1 | `docs/API_VERSIONING_STANDARD.md` → `/docs/migration/v1-to-v2` |

**Reports selbst: 0 kaputte interne Links.** Link-Dichte insgesamt niedrig (196 Links in 695 Dateien) — Pfade stehen überwiegend als Code-Span statt als Link.

## 5. Reports außerhalb `docs/reports/` (9 + 2)

| Datei | Einordnung |
| --- | --- |
| `DESIGN-SYSTEM-02…07-REPORT.md` (Root, 6) | Historische Design-System-Reports; passendes `docs/reports/DESIGN-SYSTEM-01-EXECUTION_LOG.md` existiert (kein Fehlbestand) |
| `ROOT_CAUSE_ASSESSMENT.md`, `step24g_append.md`, `GIT_LOG.txt` (Root) | Ablage-/Diagnoseartefakte; `GIT_LOG.txt` stale (Ende 2026-08-13, historisch) |
| `docs/DOCUMENTATION_CONSISTENCY_REPORT.md`, `docs/DOCUMENTATION_MATRIX.md` | Doku-Konsolidierung 2026-11-25 — übergeordnete Doku-Inventare, ersetzen keinen Report |

Alle bleiben **unverändert** (Constraint: preserve filenames/structure/evidence).

## 6. Offene historische Evidenz (ungeklärt, nicht behoben)

1. Zwei fehlende Reportdateien (§3) — Herkunft ungeklärt (nie committet vs. umbenannt); `git log --all --full-history -- <Pfad>` in JM-REL-01C vertiefen.
2. Zwei ungeklärte SHA-Tokens (§3) — `c3fe23a`, `1e6dd34`.
3. 317 nicht referenzierte Reports — Nachordnung/Verlinkung offen.
4. 840 verwaiste Assets — nur indexieren, nicht löschen.
5. `docs/CHANGELOG.md` endet bei 2026-11-25 (PR #66); Auditlog kennt Releases bis 2026-11-29 (PRs #85/#87/#88) → **Changelog-Rückstand von 3 PRs** (kein Zurückdaterien in 01A — JM-REL-01D/01G).
6. Keine einziger Git-Tag (0 Tags) — Release-Evidenz lebt ausschließlich in Auditlog/Reports/Footer-SHA.
