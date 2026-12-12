# RELEASE-01C — Serverseitige Durchsetzung, Merge-Ausnahmen, `--no-verify`

| Feld | Wert |
|---|---|
| Task | MAYS-AUDIT-REPORTING-RELEASE-01C |
| Arbeit-Branch | `release/audit-reporting-01` |
| Worktree | `worktrees/release-jobsearch-01` |
| Basis | `main` = `d520435f`; letzter Release-Commit `807ca7fc` |
| Status | COMPLETE — read-only Bestandsaufnahme, keine Änderung an Infrastruktur |
| Datum | 2026-12-11 |

## 1. Durchgeführte Prüfungen

Alle Prüfungen waren read-only (`gh api GET`, `git config --get`, `grep`, `ls-remote`). Es wurde
kein Workflow angelegt, keine Einstellung geändert, kein Prozess gestartet.

## 2. Befunde — Mays-Jobsearch

- `GET /repos/maynowak/mays-jobsearch/branches/main/protection` → **404 `Branch not protected`**.
  Klassische Protection wird nicht verwendet.
- `GET /repos/maynowak/mays-jobsearch/rulesets` → ein aktives Ruleset
  `main-production-protection` (ID 28338835) für `~DEFAULT_BRANCH`.
- Regeln: `deletion`, `non_fast_forward`, `required_status_checks` (`strict: true`; `CodeQL`,
  `CodeQL Analysis (javascript-typescript, none)`, `PR release classification`),
  `code_scanning` (CodeQL `high_or_higher`), `pull_request`
  (`required_approving_review_count: 0`), `required_signatures`.
- `bypass_actors: []`, `current_user_can_bypass: never`.
- **Kein** Audit-, Index- oder Report-Check unter den Pflicht-Checks.
- Kein Workflow in `.github/workflows/` ruft `audit:check` oder `audit-index` auf; auch
  `release:verify` und `scripts/release-management/` referenzieren ihn nicht.

## 3. Befunde — mays-opencode-agents

- Kein `.github`-Verzeichnis → keine CI.
- `GET /branches/main/protection` und `GET /rulesets` → **403** „Upgrade to GitHub Pro or make
  this repository public". Die Funktion ist im Tarif nicht verfügbar.
- Ergebnis: **keine serverseitige Durchsetzung**; direktes Schreiben und Force-Push auf `main`
  sind möglich.

## 4. Lokale Hooks

`core.hooksPath = scripts/git-hooks` ist in beiden Repositories gesetzt, aber **nur lokal**
(`--global` und `--system` ungesetzt, `extensions.worktreeConfig` aus). Der Hook ist versioniert,
seine Aktivierung nicht.

Damit gilt: frischer Klon **ohne** manuellen `git config`-Schritt hat keinen aktiven Hook;
`git commit --no-verify` umgeht ihn; `git push` hat kein Server-Gegenstück; der Merge-Fall ist im
Jobsearch-Hook bewusst ausgenommen (`MERGE_HEAD` → Exit 0).

## 5. Bewertung

Der lokale Hook ist **kein** nicht umgehbares Quality Gate. Für dieses Release heißt das: die
Gates sind lokal ausgeführt und belegt, nicht serverseitig erzwungen. Der Release-Report muss
diese Einschränkung ausdrücklich nennen.

Risiken: Change ohne Audit-Eintrag auf Jobsearch-`main` (MITTEL), auf Agenten-`main` (HOCH, da
zusätzlich ohne CI), Force-Push auf Agenten-`main` (MITTEL), `--no-verify` im Einzelfall
(MITTEL).

## 6. Empfehlungen (nicht umgesetzt)

1. CI-Job `audit` mit `npm run audit:check` und Aufnahme als Pflicht-Check im Ruleset.
2. `required_approving_review_count` mindestens 1, falls unabhängiges Review erzwungen werden soll.
3. Agenten-Repo: Server-Gate erst nach Tarif-/Sichtbarkeitsentscheidung möglich.
4. Hook-Installation dokumentieren und pro Klon prüfen.
5. Merge-Ausnahme beibehalten, aber durch Server-Check flankieren.

Vollständige Fassung: `docs/AUDIT_ENFORCEMENT-01.md`.

## 7. Nicht geändert

Keine neue Infrastruktur, keine Workflow-Datei, keine Repository-Einstellung, keine
Branch-Protection, kein Push, kein Merge.
