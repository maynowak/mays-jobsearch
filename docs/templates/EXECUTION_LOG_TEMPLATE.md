# Execution Log Template (audit + implementation evidence)

> **This file is a template, not an audit record.** Copy it into the report path named by the task,
> fill every placeholder and keep all 16 mandatory audit points below **unchanged in wording and order**.
>
> - Never store credentials, tokens, personal data, CV content or secrets in a filled log.
> - A check that was not executed is `NOT_RUN`. A value that could not be verified is `UNKNOWN` or
>   `MODEL_UNVERIFIED`. Never write `PASS` without evidence.
> - A field that does not apply is written as `NOT_APPLICABLE — <short reason>`.

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `<TASK-ID>` |
| Subtask ID | `<SUBTASK-ID>` or `NOT_APPLICABLE — <reason>` |
| Work branch | `<branch this report belongs to; never the integration branch unless nothing was branched>` |
| Worktree | `<absolute worktree path, or the canonical checkout>` |
| Base commit | `<full SHA the work started from>` |
| Agent role | `<agent role, e.g. backend-developer>` |
| Actual model | `<provider/model-id>` or `MODEL_UNVERIFIED` |
| Session / run ID | `<ses_...>` or `<run-id>` or `NOT_PRESENT` or `UNKNOWN` |
| Execution mode | `NATIVE_UNMANAGED` or `MANAGED_CONTROLLER` |
| Cost status | `<quota-included, no extra billing>` or `UNKNOWN` |
| Review verdict | `PASS` / `PASS-WITH-NOTES` / `FAIL` / `NOT_REVIEWED` |
| Checkpoint and resume point | checkpoint `<id/hash>`; resume via `<command or instruction>` |

Notes on the metadata:

- **Work branch / Worktree** name where this report was produced. A task report lives on its own
  task branch; only the integration branch maintains `AI_AUDITLOG.md` and `AI_AUDITINDEX.md`.
- **Actual model** is the model that actually ran, not the model implied by the agent role. If it cannot
  be verified, write `MODEL_UNVERIFIED`.
- **Execution mode** is exactly one value. `NATIVE_UNMANAGED` = native session without controller
  allowlist/cost approval/checkpoints. `MANAGED_CONTROLLER` = executed through the controller
  (Task/Workflow/Mission). Do not describe a native session as a managed run.
- **Cost status** must not claim "no extra billing" unless that was actually established; otherwise
  `UNKNOWN`.

## Test evidence

One row per executed command. `NOT_RUN` is a valid result; the exit code is then `n/a`.

| # | Command | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `<exact command>` | `<exit code>` | `PASS` / `FAIL` / `NOT_RUN` |
| 2 | `<exact command>` | `<exit code>` | `PASS` / `FAIL` / `NOT_RUN` |

Record the real command and the real output summary. Do not reconstruct commands from memory and do not
invent results.

## Mandatory audit points

### 1. current status

`<one-line status, e.g. IN_PROGRESS / COMPLETE / BLOCKED / FAILED>`

### 2. audit date/time

`<YYYY-MM-DD HH:MM timezone>`

### 3. current Git branch and HEAD

`<branch> @ <HEAD commit sha>` or `UNKNOWN — <reason>`

### 4. audit scope

`<task, files or directories in scope>`; out of scope: `<explicitly excluded areas>`.

### 5. completed audit sections

- `<section>` — `<done / PARTIAL / NOT_STARTED>`
- If nothing was completed: `NONE — <reason>`.

### 6. actual findings

Only verified findings. Never list assumptions as findings.

- `[<severity>] <finding>` — `<evidence reference>`
- If none: `NONE — no findings verified.`

### 7. evidence / file references

- `<path>:<line>` — `<what it proves>`
- `<command or test log>` — `<what it proves>`
- Never paste credentials, tokens, personal data or CV content here.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: <one of GREEN, YELLOW, ORANGE, RED, GRAY> — <short reason>`

Exactly one value. The meaning of the colors follows the project audit convention; this template does not
define them. Do not derive the value from the template.

### 9. Terraform checks actually executed and their results

Default for this repository (contains no Terraform):

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

If the audited project does contain Terraform, replace the line above with the actual checks:

| Command | Exit code | Result |
| --- | --- | --- |
| `<terraform command>` | `<exit code>` | `PASS` / `FAIL` / `NOT_RUN` |

`NOT_RUN` is allowed. Never invent a Terraform check.

### 10. Git status

`<summary of git status --short, e.g. "clean" or the listed paths>` or `UNKNOWN — <reason>`

Read-only status only in this log. Do not run `git commit`, `push`, `merge` or checkouts for a read-only
audit.

### 11. files changed, if any

- `<path>`
- If none: `NONE`

### 12. explicit confirmation when no files were changed

No files changed: `CONFIRMED: no files were changed in this step.`

Files were changed: `NOT_APPLICABLE — files changed (see point 11).`

Read-only audit: `CONFIRMED: read-only; no files written.`

### 13. open questions

- `<question>` — `<who can answer it>`
- If none: `NONE`

### 14. risks

- `<risk>` — `<impact / affected area>`
- Unknown risks are `UNKNOWN — <reason>`. If none: `NONE`.

### 15. recommended next actions

1. `<action>` — `<owner or preconditions>`
2. `<action>`

Only actions actually recommended. Never claim that a commit, push, merge, deployment or AWS action was
performed; those require explicit owner approval and are recorded as pending actions instead.

### 16. current resume point

`<exact next step and checkpoint reference from the metadata, or "NONE — task complete">`

## Ablage und Index (verbindlich)

- Ablage: `docs/reports/<NO.>-<SUBWORKING>-<TASK-ID>-EXECUTION_LOG.md`
- Nach dem Ausfüllen **eine Zeile** in `AI_AUDITINDEX.md` ergänzen:
  `| <TASK-ID> | <Report-Pfad> | <DONE|PARTIAL|BLOCKED|PLAN|READ_ONLY> |`
- Der Index ist die Übersicht, nicht der Inhalt. Report und Index ersetzen einander nicht.
- `AI_AUDITLOG.md` führt die Vorgänge chronologisch und enthält **keine** Vorlage.
- `npm run audit:check` prüft beide Richtungen: keine toten Links, kein unindizierter Report.

## Template invariants

- All 16 mandatory points stay in the given wording and order; template-specific fields are additions.
- `PASS` only with evidence; otherwise `NOT_RUN`, `UNKNOWN` or `MODEL_UNVERIFIED`.
- Non-applicable fields are `NOT_APPLICABLE — <short reason>`.
- Terraform is `NOT_APPLICABLE` unless the project actually contains Terraform.
- No credentials, secrets, personal data or CV content in the log.
- Execution mode, model and session/run ID must reflect reality, never the role name.
