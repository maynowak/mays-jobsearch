# Subagent Report Template (returned as text)

> **For subagents, including read-only agents that cannot write files.**
> Fill this template and return the completed report **as plain text in your final response**.
> Do not create or modify files and do not run `git commit`, `push`, `merge` or deployment commands.
> The commander persists the returned text at the path named by the task; the returned text is the
> single source of truth.
>
> - If you cannot verify your own model or session/run ID, write `MODEL_UNVERIFIED` or `UNKNOWN`.
>   The commander may complete those fields before persisting; never guess them.
> - Never store credentials, tokens, personal data, CV content or secrets.
> - A check that was not executed is `NOT_RUN`. Never write `PASS` without evidence.
> - A field that does not apply is written as `NOT_APPLICABLE — <short reason>`.

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `<TASK-ID>` |
| Work branch | `<branch this report belongs to>` |
| Worktree | `<absolute worktree path, or the canonical checkout>` |
| Subtask ID | `<SUBTASK-ID>` or `NOT_APPLICABLE — <reason>` |
| Agent role | `<agent role, e.g. reviewer, explorer, analysis-01>` |
| Actual model | `<provider/model-id from the task instructions>` or `MODEL_UNVERIFIED` |
| Session / run ID | `<ses_...>` or `<run-id>` or `NOT_PRESENT` or `UNKNOWN` |
| Execution mode | `NATIVE_UNMANAGED` or `MANAGED_CONTROLLER` |
| Cost status | `<quota-included, no extra billing>` or `UNKNOWN` |
| Review verdict | `PASS` / `PASS-WITH-NOTES` / `FAIL` / `NOT_REVIEWED` |
| Checkpoint and resume point | checkpoint `<id/hash or NOT_APPLICABLE — owned by commander>`; resume via `<next step>` |

Notes on the metadata:

- **Actual model** comes from the task instructions. Do not infer it from the agent role; if it is not
  given or verifiable, write `MODEL_UNVERIFIED`.
- **Execution mode**: `NATIVE_UNMANAGED` for a native subagent session, `MANAGED_CONTROLLER` only if the
  controller actually executed the run. Never describe a native session as a managed run.
- **Cost status** is `UNKNOWN` unless established; do not claim "no extra billing" by default.

## Test evidence

One row per executed command. `NOT_RUN` is a valid result; the exit code is then `n/a`.

| # | Command | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `<exact command>` | `<exit code>` | `PASS` / `FAIL` / `NOT_RUN` |
| 2 | `<exact command>` | `<exit code>` | `PASS` / `FAIL` / `NOT_RUN` |

Report the real command and the real result summary. Read-only agents that were not allowed to run a check
write `NOT_RUN` with the reason instead of simulating it.

## Mandatory audit points

### 1. current status

`<one-line status, e.g. COMPLETE / PARTIAL / BLOCKED / FAILED>`

### 2. audit date/time

`<YYYY-MM-DD HH:MM timezone>`

### 3. current Git branch and HEAD

`<branch> @ <HEAD commit sha>` or `UNKNOWN — <reason>`

### 4. audit scope

`<files, directories or questions examined>`; out of scope: `<what was deliberately not examined>`.

### 5. completed audit sections

- `<section>` — `<done / PARTIAL / NOT_STARTED>`
- If nothing was completed: `NONE — <reason>`.

### 6. actual findings

Only verified findings; no assumptions, no invented defects.

- `[<severity>] <finding>` — `<evidence reference>`
- If none: `NONE — no findings verified.`

### 7. evidence / file references

- `<path>:<line>` — `<what it proves>`
- `<command or log reference>` — `<what it proves>`
- Never paste credentials, tokens, personal data or CV content.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: <one of GREEN, YELLOW, ORANGE, RED, GRAY> — <short reason>`

Exactly one value. The meaning of the colors follows the project audit convention; this template does not
define them. Do not derive the value from the template.

### 9. Terraform checks actually executed and their results

Default for this repository (contains no Terraform):

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

If Terraform actually exists in scope:

| Command | Exit code | Result |
| --- | --- | --- |
| `<terraform command>` | `<exit code>` | `PASS` / `FAIL` / `NOT_RUN` |

Never invent a Terraform check.

### 10. Git status

`<summary of git status --short>` or `UNKNOWN — <reason>`

Status only. A read-only subagent performs no `git commit`, `push`, `merge` or checkout.

### 11. files changed, if any

- `<path>`
- Read-only role with no writes: `NONE — read-only role.`
- Writing outside the assigned ownership is a finding and must also be listed here.

### 12. explicit confirmation when no files were changed

No files changed: `CONFIRMED: no files were changed (read-only role).`

Files were changed within assigned scope: `NOT_APPLICABLE — files changed (see point 11).`

### 13. open questions

- `<question>` — `<who can answer it>`
- If none: `NONE`

### 14. risks

- `<risk>` — `<impact / affected area>`
- Unknown risks are `UNKNOWN — <reason>`. If none: `NONE`.

### 15. recommended next actions

1. `<action>` — `<owner or preconditions>`
2. `<action>`

Never claim that a commit, push, merge, deployment or AWS action was performed; those require explicit
owner approval.

### 16. current resume point

`<exact next step, or "NONE — task complete">`; the commander owns the checkpoint.

## Ablage und Index (verbindlich)

- Der Subagent liefert den Report als Text und schreibt keine Datei.
- Er fasst `AI_AUDITLOG.md` und `AI_AUDITINDEX.md` **nicht** an; das ist Sache des Commanders.
- Der Commander persistiert ihn unter
  `docs/reports/<NO.>-<SUBWORKING>-<TASK-ID>-<ROLLE>-EXECUTION_LOG.md`.
- Danach eine Zeile in `AI_AUDITINDEX.md` mit demselben Task-ID wie der Task-Report.
- `npm run audit:check` prüft beide Richtungen.

## Template invariants

- All 16 mandatory points stay in the given wording and order; the metadata and test-evidence blocks are
  additions.
- The report is returned as text; the subagent writes no report file.
- `PASS` only with evidence; otherwise `NOT_RUN`, `UNKNOWN` or `MODEL_UNVERIFIED`.
- Non-applicable fields are `NOT_APPLICABLE — <short reason>`.
- Terraform is `NOT_APPLICABLE` unless the project actually contains Terraform.
- No credentials, secrets, personal data or CV content in the report.
- Model, session/run ID and execution mode reflect reality, not the agent role.
