# JM-RELEASE-MANAGEMENT-03A–03C — Execution Log (CI Gate, PR Template, Live CI Acceptance)

**Status: `READY FOR CONTROLLED MERGE REVIEW`**

- **Datum:** 2026-12-01
- **Repository:** `maynowak/mays-jobsearch`
- **Branch:** `feature/jm-release-management-01`
- **Basis-HEAD (Preflight):** `51a74c98b4ae541daeeeebb201b8ab3327b6f5ef` (= `origin`, clean)
- **`origin/main`:** `9c5b3b8` (Vorfahre des Branch; 55 Commits voraus; kein Merge-Konflikt)
- **Scope:** JM-REL-03A (read-only CI-Workflow), 03B (PR-Klassifikations-Template), 03C (Draft PR +
  positive/negative CI-Abnahme, Parallel-Branch-Kompatibilität).
- **Freigaben:** Workflow-/Template-Installation, Draft PR, CI-Tests, Commits/Pushes, Report/Auditlog.
- **Nicht freigegeben:** Main-Merge, Branch-Protection/Rulesets, Required-Check-Aktivierung,
  Version-Bump, Tags/Releases, Production-Deployment, Änderungen an Parallel-Branches.

## 1. Preflight

| Prüfung | Ergebnis |
| --- | --- |
| Repository/Branch/HEAD | `feature/jm-release-management-01`, `51a74c9` = `origin` |
| Working Tree | clean |
| `origin/main` | `9c5b3b8`, **Vorfahre** von `HEAD` (0 Commits Rückstand) |
| Merge-Konflikt-Vorschau | 0 Konflikte (`git merge-tree`) |
| `gh`-Authentifizierung | `maynowak`, Scope `repo`, `workflow` |
| Bestehende Workflows | `codeql.yml`, `xrepo-send.yml`, `xrepo-receive.yml`, `dependabot.yml` |
| Bestehendes PR-Template | **keines** (`.github/PULL_REQUEST_TEMPLATE.md` fehlt) |
| Parallel-Branches (offene PRs #89–#93) | keine Überschneidung mit `.github/`, `docs/release-management/`, `scripts/release-management/` |
| Lokale Gates | `release:verify` 5/5 (siehe 02-Akzeptanz) |

## 2. 03A — Read-only CI-Workflow

Installiert: `.github/workflows/release-classification.yml` (Inhalt = freigegebener Vorschlag aus
`docs/release-management/CI-GATE-PROPOSAL.md`):

- Trigger: `pull_request` auf `main` (`opened`, `synchronize`, `reopened`, `edited`)
- Permissions: `contents: read`, `pull-requests: read`
- `actions/checkout` mit `fetch-depth: 0` + Fetch aller Branch-/Tag-Refs (SHA-Reconciliation)
- `gh pr view --json body` → `pr-body.md`
- `check-pr-classification.mjs --body-file --pr` (fehlende/konfliktäre Klassifikation blockiert)
- `npm run release:verify` (Version, Metadaten, Readiness, Index, Referenzen)

**Commit:** `28a0291`. **Nicht** aktiviert: Required-Check, Ruleset, Branch-Protection.

## 3. 03B — PR-Klassifikations-Template

Installiert: `.github/PULL_REQUEST_TEMPLATE.md` (**Commit** `e333016`) — Summary + verbindlicher Klassifikationsblock
(`Release impact`, `Task ID`, `Report reference`, `Changelog requirement`, `Test evidence`,
`Release approval status`), Default `UNCLASSIFIED` (erzwingt bewusste Wahl).

## 4. 03C — Draft PR und CI-Abnahme

- Draft PR gegen `main` mit gültigem Klassifikationsblock.
- Positive Abnahme: Workflow-Run grün.
- Negative Abnahme: PR-Body mit konfliktärer Klassifikation → Workflow rot
  (`conflicting values for release impact`).
- Wiederherstellung: valider Body → Workflow grün.
- Parallel-Branch-Kompatibilität: dokumentiert (keine Überschneidung, Gate greift für andere
  Branches erst nach Merge von `main`; keine Required-Check-Aktivierung).

### 03C.1 Akzeptanzbefunde (Setup) und Korrektur

| Run | Commit | Befund | Behandlung |
| --- | --- | --- | --- |
| `46637510301` | `8f98207` | Report-Index-Drift: `changed report: …03-EXECUTION-LOG.md` — Index war **vor** dem Content-Commit erzeugt (Post-Commit-`lastCommit`) | echter Gate-Befund; Index nach dem Commit regeneriert |
| `46637680719` | `f428a04` | Report-Index-Drift ohne `changed report`: **Merge-Checkout** — Merge-Commit ist `lastCommit` aller im PR eingeführten Reports und erscheint als Merge-Commit in `git log --merges` | Workflow korrigiert: Checkout des PR-Head (`ref: refs/pull/N/head`) |

Beide Läufe sind damit **Setup-/Semantik-Befunde**, nicht Gate-Fehler: das Gate hat jeweils
korrekt auf eine reale Inkonsistenz reagiert.

### 03C.2 CI-Abnahme (Ist-Zustand)

| Run | Commit | Ereignis | Ergebnis | Ursache / Behandlung |
| --- | --- | --- | --- | --- |
| `46637510301` | `8f98207` | opened | **FAIL** (report index) | Index vor dem Content-Commit erzeugt (`changed report`) → Regeneration nach Commit |
| `46637680719` | `f428a04` | synchronize | **FAIL** (report index) | **Merge-Checkout**: Merge-Commit als `lastCommit`, PR als Merge-Commit → Workflow auf PR-Head umgestellt |
| `46637945482`, `46638037718` | `a24f374`, `5d10b05` | synchronize | **FAIL** (report index) | PR-Head aktiv, aber PR-Body lag im Repo-Root (+1 Markdown) und ein Auditlog-Token lag nur auf einem lokalen Branch |
| `46638486793`, `46638824230`, `46639159991` | `8b009b7`, `e2c4faa`, `d8ed7ec` | synchronize | **FAIL** (report index, Diagnose) | Feld-Diff isoliert: `linkCheck.files` 711 vs 710, `shaTokenClasses.crossRepoRis` 26 vs 25 |
| `46639593427` | `1eda726` | synchronize | **PASS** (alle 7 Schritte) | **positive Abnahme** nach beiden Fixes |
| `46639926554` | `1eda726` | edited (negativ) | **FAIL** in Schritt 6 | **negative Abnahme**: `conflicting values for release impact: "NONE" vs "MAJOR"` |
| `46640088564` | `1eda726` | edited (wiederhergestellt) | **PASS** (alle 7 Schritte) | valider Body wiederhergestellt |
| `46640446125` | `1cf94d0` | synchronize | **PASS** (alle 7 Schritte) | Abschluss-Dokumentation (Report, Auditlog, Index) validiert |

### 03C.3 Behobene Portabilitätsursachen (durch die CI-Abnahme gefunden)

1. **Post-Commit-`lastCommit`** — Index vor dem Content-Commit erzeugt → `changed report`.
   Behoben durch Regeneration nach dem Commit (Fixed Point).
2. **Merge-Checkout** — `actions/checkout` prüft standardmäßig den Merge-Commit; dadurch sind
   `lastCommit` (Merge-Commit) und die PR-Fakten anders → falscher Drift. Behoben durch
   `ref: refs/pull/N/head`.
3. **PR-Body im Repo-Root** — `pr-body.md` wurde als Markdown gescannt (`linkCheck.files` 711).
   Behoben durch Ablage in `$RUNNER_TEMP`.
4. **Lokaler, nicht gepushter Branch** — ein Auditlog-Token (`e5716f1`, Branch
   `feature/jm-ris-vercel-test-env-05-integration`) war nur lokal erreichbar
   (`crossRepoRis` 25 vs 26). Behoben: Reachability gegen kanonische Refs
   (`--remotes --tags`), Fallback `--all` nur für Repos ohne Remote (Fixtures).

Zusätzlich wurde die Drift-Diagnose im Index-CLI ergänzt (Feld-Diff statt nur `jsonEqual=false`).
Lokale Gates nach den Fixes: `release:verify` 5/5, Release-Management-Suiten 202/202,
Reference-Integrity PASS.

### 03C.4 Parallel-Branch-Kompatibilität

- Offene PRs #89–#93 ändern weder `.github/` noch `docs/release-management/`/`scripts/release-management/`
  → keine Merge-Konflikte mit dieser Installation.
- Das Gate läuft bei `pull_request` aus dem Workflow des **PR-Head**; Parallel-Branches ohne diesen
  Workflow werden bis zum Merge von `main` nicht geprüft. Nach dem Merge gilt es für neue PRs, die
  auf `main` basieren — **ohne** Required-Check-Aktivierung, also nicht blockierend.
- Das Default-PR-Template wirkt nur auf **neu erstellte** PRs; bestehende PR-Bodies bleiben unverändert.
- Keine Änderung an Parallel-Branches, Rulesets oder Branch-Protection.

## 5. Ergebnis und Grenzen

- Draft PR **#94** gegen `main` (Head `1eda726`), positiv/negativ/ wiederhergestellt live geprüft.
- **Nicht** durchgeführt: Main-Merge, Required-Check-/Ruleset-/Branch-Protection-Änderung,
  Version-Bump (`2.2.0` unverändert), Tags/Releases, Deployment, Änderungen an Parallel-Branches.

## 5. Grenzen

- Kein Main-Merge, keine Required-Checks, keine Rulesets, kein Version-Bump, kein Tag/Release,
  kein Deployment, keine Änderungen an Parallel-Branches.
