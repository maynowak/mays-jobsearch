# JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-RESCAN — GHAS Rescan Closure Evidence

**Status:** `SIGNED REMEDIATION CHECKPOINT PUSHED — ORIGINAL 17 FINDINGS REMEDIATED_VERIFIED — 2 NEW GHAS ALERTS OPEN (1 HIGH) — RESCAN ACCEPTANCE BLOCKED / STOP`
**Task:** JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-RESCAN
**Repository:** `maynowak/mays-jobsearch` · **PR:** #167 (draft, open, unmerged)
**Pushed checkpoint:** `9be6f62df7ff5f82b0de3d59d7f41717780f5e5c` (signed; one controlled non-force push)
**Previous remote HEAD:** `1f333da2f142d09edd25f83feaa9a2685dd7b6c2`
**Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged · **Version:** `2.15.1`
**Trust anchor:** unchanged (`1b8074d0…` file hash; field `5faefb1d…`)

> **Decision:** The rescan executed on the exact new PR HEAD and the original 17 alerts are marked
> `fixed` on the PR merge ref. However, the new GHAS check run produced **2 new open alerts**,
> including **1 high-severity file-system-race** in a newly added test file. Per the stop rule,
> no correction, commit, push, suppression, dismissal or security-gate change was performed.
> **PR integration readiness: NOT READY — new high finding must be remediated under separate authorization.**

## 1. DID

- Revalidated local HEAD `9be6f62d…`, signature, clean worktree, remote HEAD `1f333da2…`, Main, PR #167 draft/open/unmerged, fast-forward relationship, unchanged workflows/security configuration/trust anchor/version.
- Verified ruleset `28338835` (`main-production-protection`) unchanged before/after (`8c74abcf…` both); branch protection 404 / CodeQL default setup `not-configured` unchanged; Actions/Vercel quota evidence remains **UNKNOWN**.
- Performed exactly one controlled non-force push: `1f333da2..9be6f62d` to existing branch `feature/jm-pr-artifact-markdown-01`; verified remote HEAD equals signed checkpoint.
- Observed automatic CI: `Release classification` success, `CodeQL Security Analysis` completed success, `PR Artifacts Evidence` skipped, `IndexNow submit` skipped (2 deployment_status runs), no publisher workflow run; automatic Vercel Preview deployments created for both projects; no manual trigger/deployment.
- Wait for GHAS check run `154475643332` on exact head `9be6f62d…`; fetched 2 annotations and all 19 code-scanning alerts on PR merge ref (Original 17: 154–170; New: 171–172).
- Reconciled every original finding individually and identified both new findings.
- Stopped before correction because a new high-severity alert is open; no further commit/push.
- Prepared local closure evidence; no new commit/push after the authorized push.

## 2. Pushed checkpoint / Remote identity

| Item | Value |
|---|---|
| Local signed HEAD | `9be6f62df7ff5f82b0de3d59d7f41717780f5e5c` |
| Remote branch HEAD | `9be6f62df7ff5f82b0de3d59d7f41717780f5e5c` (`REMOTE_HEAD_EXACT=YES`) |
| Main | `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged |
| PR #167 | https://github.com/maynowak/mays-jobsearch/pull/167 — draft=true, open, unmerged, head `9be6f62d…`, base `f6af82d3…` |
| Version / trust anchor | `2.15.1`; unchanged |
| Ruleset diff | unchanged (`8c74abcf5fa033dffba5ad0e3f76fe9920a845ffb246475eb563119e9016bdea` before/after) |
| Security-gate/workflow changes | none (diff checkpoint vs previous remote: 20 files, `.github/**`, `SHA_EVIDENCE.json`, package/vercel config unchanged) |

## 3. Automatic CI / Deployment / Cost Evidence

| Event / Check | ID / Result |
|---|---|
| Release classification workflow | run `50100535470`, job `154470657365` — **success** (38 s, completed `16:25:39Z`) |
| CodeQL Security Analysis workflow | run `50100535466`, job `154470657451` — **success** (6 m 35 s, completed `16:31:36Z`); steps Initialize/Perform CodeQL Analysis/Post all success |
| PR Artifacts Evidence workflow | run `50100535513`, job `154470759478` — **skipped** (draft + variable unset) |
| IndexNow submit | runs `50100725557` (`154471320685`), `50100951861` (`154472116355`) — **skipped** (deployment_status; no IndexNow operation) |
| GHAS CodeQL check | check run `154475643332` — **completed / failure**; `2 new alerts including 1 high severity security vulnerability`; annotations 2 |
| Workflow check annotation | 1 warning only: Node.js 20 deprecation notice for actions/checkout@v4/setup-node@v4 (not a code scanning alert) |
| Vercel Preview Comments | check `154472072939` — success |
| Vercel Preview deployments (automatic push side effect) | `mays-jobsearch`: `dpl_7prFsu4F1hqtkrJkEoDbnWuQbE88` / `mays-jobsearch-48qoawx21-maymilly.vercel.app`, Preview Ready, created `16:24:52Z`, duration 51 s; `mays-job-matcher`: `dpl_7pQ73jziW8Fk9ki5Apkyc6bywE5f` / `mays-job-matcher-7gm9uuvij-maymilly.vercel.app`, Preview Ready, created `16:24:52Z`, duration 1 m. No manual deployment. |
| Vercel Preview statuses | Vercel Deployments – Maymilly pass; Vercel – mays-job-matcher pass; Vercel – mays-jobsearch pass |
| Artifacts (unchanged) | A01 `jm-pilot-a01-engineering-summary` ID `608772` #1, versions 2 (commit `1f333da2…`); A02 `jm-pilot-a02-quality-acceptance` ID `608783` #2, versions 1 (commit `1f333da2…`); no repeated publication |
| Actions variables | only `INDEXNOW_ENABLED`; publisher workflow/live gate remains disabled |
| Cost evidence | One controlled push; 2 automatic CI workflows executed (Release classification 38 s + CodeQL 6 m 35 s), skipped IndexNow/Evidence; 2 automatic Vercel Previews. Actions/Vercel quotas/billing remain **UNKNOWN** (billing API 404 / missing `user` scope; CLI per-deployment values are not quota). No paid/extra LLM calls; Go Plus included quota only. |

## 4. 17-Finding Reconciliation Matrix

Source: original GHAS check run `154428416002` annotations (17); GitHub code-scanning alerts on `refs/pull/167/merge`; new GHAS check run `154475643332` on head `9be6f62d…` (completed; 2 new alerts). Original alerts were re-evaluated by the completed scanner and are marked `fixed` with `fixed_at=2026-12-17T16:31:28Z`; relevant changed script/test paths are present in the analyzed PR changed-code scope and original annotations do not recur. No suppression/dismissal occurred.

| # | Alert | Original class / path:line | Rescan classification | Evidence |
|---:|---:|---|---|---|
| 1 | 154 | HIGH file-system-race — `scripts/pr-artifacts/extract-package.mjs:56` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open alerts/annotations on `9be6f62d`; scanner completed |
| 2 | 155 | HIGH file-system-race — `scripts/pr-artifacts/generate.mjs:134` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open alerts/annotations on `9be6f62d` |
| 3 | 156 | HIGH file-system-race — `scripts/pr-artifacts/collect-evidence.mjs:319` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open alerts/annotations on `9be6f62d` |
| 4 | 157 | HIGH file-system-race — `scripts/pr-artifacts/evidence-package.mjs:156` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open alerts/annotations on `9be6f62d` |
| 5 | 158 | HIGH file-system-race — `scripts/pr-artifacts/evidence-package.mjs:352` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open alerts/annotations on `9be6f62d` |
| 6 | 159 | Notice unused import `statSync` — `evidence-package.mjs:5` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 7 | 160 | Notice unused import `dirname` — `evidence-package.mjs:18` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 8 | 161 | Notice unused import `writeFileSync` — `publish.mjs:7` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 9 | 162 | Notice unused imports `isAbsolute`, `relative` — `publish.mjs:8` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 10 | 163 | Notice unused import `isPlainObject` — `publish.mjs:22` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 11 | 164 | Notice unused variable `REPO_ROOT_REAL` — `publish.mjs:26` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 12 | 165 | Notice unused imports — `validate.mjs:5` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 13 | 166 | Notice unused import `writeSourceFiles` — `tests/pr-artifacts/collector.test.mjs:19` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 14 | 167 | Notice unused import `PACKAGE_LIMITS` — `tests/pr-artifacts/package-workflow.test.mjs:9` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 15 | 168 | Notice unused import `COLLECTOR_ADAPTER_IDS` — `tests/pr-artifacts/publisher.test.mjs:3` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 16 | 169 | Notice unused imports `RUN_ATTEMPT`, `RUN_ID` — `tests/pr-artifacts/publisher.test.mjs:11` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |
| 17 | 170 | Warning useless initial status assignment — `scripts/pr-artifacts/adapters/workflow-run.mjs:91` | **REMEDIATED_VERIFIED** | state `fixed`; absent from open annotations |

**Counts:** REMEDIATED_VERIFIED **17**; STILL_PRESENT **0**; NOT_REEVALUATED **0**; ACCESS_BLOCKED **0**.

## 5. New Findings (New GHAS Check Run `154475643332`)

| Finding | Alert | Severity / Rule | Location | State / Impact |
|---|---|---|---|---|
| NEW-1 (BLOCKING) | Code-scanning alert **171** | High security severity (`js/file-system-race`; GHAS output: `1 high severity security vulnerability`) | `tests/pr-artifacts/security-race-remediation.test.mjs:246` — `readFileSync(out, "utf8")` after same-path write/open in test | **OPEN / failure** in GHAS check run `154475643332`; new high finding prevents rescan acceptance; no fix applied because no additional commit/push authorized |
| NEW-2 (warning) | Code-scanning alert **172** | Warning (`js/useless-assignment-to-local`) | `scripts/pr-artifacts/safe-io.mjs:181` — `tempCreated = false` assignment reported unused | **OPEN / failure check**; non-high but new and requires cleanup under separate authorization |

GHAS check run details: `2 new alerts including 1 high severity security vulnerability`, annotations 2; original 17 alerts are not among new annotations. No dismissal/suppression/allowlist/security-gate modification.

## 6. P3 Acceptance Status

| Acceptance item | Status |
|---|---|
| Existing required checks | Release classification pass; CodeQL Analysis workflow pass; GHAS CodeQL **fail** due new alerts; Vercel checks pass |
| CodeQL/GHAS execution + findings | Scanner executed and completed on exact new HEAD; 17 originals fixed; **2 new open alerts incl. 1 high -> BLOCKED** |
| Release classification | PASS |
| Build / release verification | Local build PASS; release:verify 6/6 PASS before push; unchanged checkpoint |
| Audit / report integrity | Local audit PASS; report index in sync; closure evidence updated locally |
| Main / version / trust anchor | unchanged (`f6af82d3…` / `2.15.1` / `1b8074d0…`) |
| Existing PR artifacts | unchanged: A01 ID 608772 v2; A02 ID 608783 v1 |
| Publisher | remains disabled; no publisher workflow run; variables only `INDEXNOW_ENABLED` |
| PR integration readiness | **NOT READY — STOP due new high alert 171; no merge/release** |

## 7. Local Closure Evidence / AI_AUDITLOG

- This report: `docs/reports/JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-RESCAN.md`
- AI_AUDITLOG appended with rescan entry (no raw commit tokens); Audit Index/Report Index regenerated locally; closure live-pilot report unchanged (`b63a9c5d…`).
- Local worktree closure docs uncommitted; **no new commit, no second push, no PR ready transition, no merge/release, no artifact change/deletion, no workflow/security-gate/guard change**.
- Rescan artifacts saved under `/tmp/opencode/pr-artifact-rescan/` (ghas-check-run.json, ghas-annotations-new.json, alerts-refs_pull_167_merge.json, alert-154..172.json, ruleset before/after, Vercel/Actions captures).

## 8. Final Target (with STOP)

`SIGNED REMEDIATION CHECKPOINT PUSHED — GHAS RESCAN EXECUTED — ORIGINAL 17 FINDINGS REMEDIATED_VERIFIED — 2 NEW OPEN GHAS ALERTS (1 HIGH) — PR INTEGRATION NOT READY / STOP`

**STOP.** New blocking high alert 171 requires owner authorization for a further local remediation/commit/push; no second push, suppression, dismissal, merge or release was performed.
