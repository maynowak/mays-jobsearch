# RELEASE-01B — Hook Recovery, Negativtests und Audit-Redaktion

| Feld | Wert |
|---|---|
| Task | MAYS-AUDIT-REPORTING-RELEASE-01B (Abschnitte A und B) |
| Arbeit-Branch | `release/audit-reporting-01` |
| Worktree | `worktrees/release-jobsearch-01` |
| Basis | `main` = `d520435f`; letzter Release-Commit `d94a6b6d` |
| Status | COMPLETE für A und B — G kein Teil dieses Reports |
| Datum | 2026-12-11 |

## 1. Ausgangsbefund

Ein Patch aus der vorherigen Sitzung hatte im Agenten-Repository
`scripts/git-hooks/pre-commit` strukturell zerstört: ein Block wurde mit `{` geöffnet und mit
`fi` geschlossen. `sh -n` meldete `Syntax error: "fi" unexpected (expecting "}")`. Jeder Commit
in `worktrees/release-agents-01` wäre daran gescheitert.

## 2. Korrektur — Agenten-Hook

- Existenzprüfungen für `scripts/check-audit.mjs` und `scripts/generate-agents.mjs` **vor** deren
  Verwendung; fehlt eine Datei, bricht der Hook mit Exit 1 ab (fail-closed) statt die Prüfung
  stillschweigend zu überspringen.
- Drift-Prüfung als `||`-Block statt als fehlerhafte Gruppierung.
- Selbstausnahme `scripts/git-hooks/` aus dem CODE-Muster entfernt: Hook-Änderungen sind jetzt
  selbst prüfpflichtig.
- Validierung: `sh -n` → OK (beide Repositories).

## 3. Korrektur — Jobsearch-Hook

- CODE-Muster von `src/|api/` auf `src/|api/|scripts/|package.json|vercel.json` erweitert.
- Fehlender `scripts/audit-index.mjs` bricht ab, statt die Indexprüfung zu überspringen.
- Doppelte `if`-Struktur um die Indexprüfung entfernt; Meldung an das erweiterte Muster angepasst.
- Baseline-Sperre (`MAYS_BASELINE_APPROVED=1`) unverändert wirksam.

## 4. Tatsächlich ausgeführte Tests

Alle folgenden Läufe wurden in dieser Sitzung ausgeführt; die Exit-Codes sind beobachtet, nicht
abgeleitet.

### Mays-Jobsearch (`worktrees/release-jobsearch-01`)

| Test | Erwartung | Beobachtet |
|---|---|---|
| N1 Code ohne Report (`src/`) | blockiert | `exit=1` — „code or build config changed without a report" |
| N1b Skript ohne Report (`scripts/`) | blockiert | `exit=1` — gleiche Meldung (neue Pfadabdeckung wirkt) |
| N2 Report ohne Log-Eintrag | blockiert | `exit=1` — „report(s) staged without an entry" |
| N3 ungültiger Verweis | Befund | `dead-ref:docs/reports/GIBT-ES-NICHT.md` |
| N3b `NOT_LINKED` ohne Begründung | Befund | `notlinked-unjustified:2026-12-11\|NEG-03B` |
| N4 verwaister Report | Befund | `orphan reports : 1` |
| N5 Baseline ohne Freigabe | blockiert | `exit=1` — Baseline-Sperre |
| N5b Baseline mit Freigabe | erlaubt | `exit=0` |
| P1 positiver Lifecycle | erlaubt | `exit=0` — `[audit-gate] ok`, `audit-index: PASS` |

### mays-opencode-agents (`worktrees/release-agents-01`)

| Test | Erwartung | Beobachtet |
|---|---|---|
| N1 Skript ohne Audit-Eintrag | blockiert | `exit=1` — „add a dated entry to AI_AUDITLOG.md and stage it" |
| N2 Report ohne Index-Eintrag | Befund | `FAIL report not listed in AI_AUDITINDEX.md` |
| N3 ungültiger Index-Verweis | Befund | `FAIL … references a missing file` |
| N4 verwaister Report | Befund | `FAIL report not listed in AI_AUDITINDEX.md` |
| N5 Baseline | nicht anwendbar | dieses Repository führt keine Baseline |
| N6 fehlender Prüfer | blockiert | `exit=1` — „check-audit.mjs missing — audit cannot be verified" |
| P1 positiver Lifecycle | erlaubt | `exit=0`, `audit: PASS` |

Nach den Tests wurden alle Testartefakte entfernt; Kontrolle: keine `NEG-`/`POS-`-Reste in Log
oder Index, `git status` zeigt nur die beabsichtigten Änderungen.

## 5. Audit-Redaktion (Abschnitt B)

Ersetzt wurden elf Kategorien von Infrastruktur- und Personen-Identifikatoren durch neutrale
Platzhalter, die die Unterscheidung zwischen Ressourcen erhalten. Vollständige Klassifikation,
Trefferzahlen und die Begründung für bewusst erhaltene Angaben:
`docs/AUDIT_REDACTION-01.md`.

Kontrollen nach der Redaktion:

- Nachsuche auf alle ersetzten Muster über alle vom Release geänderten Dateien: **0 Treffer**.
- `docs/AI_AUDITLOG.md`: weiterhin **730** Einträge.
- `node scripts/audit-index.mjs --check`: **PASS**, 0 neue Befunde.
- Keine History-Umschreibung, keine Änderung an Aussagen oder Evidenzketten.

## 6. Offen

- Rückintegration der Hook- und Generator-Korrekturen in die Governance-Branches.
- Redaktion der zwei historischen Reports auf `main` (separater Auftrag).
- Release-Report `MAYS-AUDIT-REPORTING-RELEASE-01.md` (Abschnitt F).
- Kein Push, kein PR, kein Merge, kein Tag.
