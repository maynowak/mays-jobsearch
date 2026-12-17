# JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-RESCAN-02 — Closure Evidence

**Status:** `CORRECTION-02 PUSHED — GHAS RESCAN EXECUTED — 19 KNOWN ALERTS REMEDIATED_VERIFIED — 1 NEW OPEN HIGH ALERT (173) — ACCEPTANCE FAILED / STOP`
**Task:** JM-PR-ARTIFACT-MARKDOWN-01D-SECURITY-RESCAN-02
**Repository:** `maynowak/mays-jobsearch` · **PR:** #167 (draft/open/unmerged)
**Pushed checkpoint:** `d899109c6449c093fde57df5b948cbb09ef01fa9` (one controlled non-force push from `9be6f62df7ff5f82b0de3d59d7f41717780f5e5c`)
**Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged · **Version:** `2.15.1`
**Trust anchor:** unchanged (`1b8074d0…` file hash; field `5faefb1d…`)

> **Acceptance result:** FAILED because the new GHAS check on `d899109c…` produced **1 new open High alert**
> (alert 173, `js/file-system-race`, `tests/pr-artifacts/security-race-remediation.test.mjs:246` at
> `openSync(out, "r")`). All 19 previously known alerts (154–172) are `fixed`. No correction, commit,
> second push, suppression, dismissal or gate change was performed. **STOP.**

## 1. DID

- Revalidated local HEAD `d899109c…`/signature, clean worktree, remote `9be6f62d…`, fast-forward relationship, Main, PR #167 draft/open/unmerged, unchanged workflows/security configuration/rulesets/trust anchor/version and quotas UNKNOWN.
- Performed exactly one controlled non-force push: `9be6f62d..d899109c`; verified remote HEAD equals approved checkpoint.
- Observed automatic CI/GHAS/Vercel activity on exact new head; waited for CodeQL analysis and GHAS check `154494860994` to complete.
- Fetched actual code-scanning alert states on `refs/pull/167/merge` and check annotations; reconciled all 19 known alerts individually (154–172 all `fixed`) and identified new open alert 173.
- Stopped before any further correction/commit/push because acceptance requires zero new open findings and alert 173 is a new High finding.

## 2. Identity / Preflight / Security Config

| Item | Value |
|---|---|
| Local / remote HEAD | `d899109c6449c093fde57df5b948cbb09ef01fa9` (`REMOTE_HEAD_EXACT=YES`; one non-force push) |
| Main | `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged |
| PR #167 | https://github.com/maynowak/mays-jobsearch/pull/167 — draft=true, open, merged=false, head `d899109c…`, base `f6af82d3…` |
| Version / trust anchor | `2.15.1`; unchanged (`1b8074d0…` / `5faefb1d…`) |
| Ruleset `28338835` | unchanged before/after (`8c74abcf…` both; diff empty) |
| Gate/workflow/config diff | `changed_files=8`; `.github/**`, `SHA_EVIDENCE.json`, package/vercel config diff 0 |
| Branch protection / CodeQL default setup | branch protection 404; default setup `not-configured` unchanged |
| Actions variables | only `INDEXNOW_ENABLED`; publisher workflow/live gate disabled |

## 3. Automatic CI / GHAS / Deployment Evidence

| Run / Check | ID / Result |
|---|---|
| Release classification | run `50106412589`, job `154491447410` — **success** (36 s, completed `16:53:00Z`) |
| CodeQL Security Analysis workflow | run `50106412483`, job `154491447142` — **success** (4 m 39 s, completed `16:57:05Z`; Initialize/Perform CodeQL Analysis/Post success) |
| PR Artifacts Evidence | run `50106412411`, job `154491450079` — **skipped** |
| IndexNow submit | runs `50106584584` / `50106593156` — **skipped** (deployment_status; no IndexNow operation) |
| **GHAS CodeQL check** | check run `154494860994` — **completed / failure**; “1 new alert including 1 high severity security vulnerability”; annotations 1; completed `16:57:00Z` |
| Workflow check annotation | 1 non-security warning: Node.js 20 deprecation for actions/checkout@v4 / setup-node@v4 |
| Vercel Preview Comments | check `154492049869` — success |
| New automatic Vercel Preview deployments | `mays-jobsearch` `dpl_61s94P8bpfB2mD8ykwp55hMs3UsP` / `mays-jobsearch-erqbswplf-maymilly.vercel.app`, Preview Ready, created `17:52:15 CET` (`16:52:15Z`), 51 s; `mays-job-matcher` `dpl_3iGVe9DuuJ2v13UfhyivqrbBzYdQ` / `mays-job-matcher-nix43uva9-maymilly.vercel.app`, Preview Ready, created `17:52:15 CET` (`16:52:15Z`), 49 s. No manual Vercel/Actions operation. |
| Artifacts unchanged | A01 `jm-pilot-a01-engineering-summary` ID `608772` #1 **version 2**; A02 `jm-pilot-a02-quality-acceptance` ID `608783` #2 **version 1**; commit `1f333da2…`; no repeated publication |
| Cost evidence | One controlled push; automatic CI: Release classification 36 s + CodeQL 4 m 39 s, Evidence/IndexNow skipped; 2 automatic Vercel Previews; Actions/Vercel quotas/billing still **UNKNOWN** (billing API 404 / missing `user` scope); no paid/extra LLM calls; Go Plus included quota only. |

## 4. Complete 19-Alert Reconciliation (plus new alert 173)

Evidence: GitHub code-scanning alerts on `refs/pull/167/merge` after rescan: **20 total = 19 fixed + 1 open**; GHAS check run `154494860994` completed on exact head `d899109c…`; scanner execution completed and relevant script/test paths analyzed; no dismissal/suppression.

| Alert | Rule / path:line | Rescan classification |
|---:|---|---|
| 154 | HIGH `js/file-system-race` — `scripts/pr-artifacts/extract-package.mjs:56` | **REMEDIATED_VERIFIED** (`fixed`, `fixed_at=16:31:28Z`) |
| 155 | HIGH `js/file-system-race` — `scripts/pr-artifacts/generate.mjs:134` | **REMEDIATED_VERIFIED** (`fixed`) |
| 156 | HIGH `js/file-system-race` — `scripts/pr-artifacts/collect-evidence.mjs:319` | **REMEDIATED_VERIFIED** (`fixed`) |
| 157 | HIGH `js/file-system-race` — `scripts/pr-artifacts/evidence-package.mjs:156` | **REMEDIATED_VERIFIED** (`fixed`) |
| 158 | HIGH `js/file-system-race` — `scripts/pr-artifacts/evidence-package.mjs:352` | **REMEDIATED_VERIFIED** (`fixed`) |
| 159 | Note unused `statSync` — `evidence-package.mjs:5` | **REMEDIATED_VERIFIED** (`fixed`) |
| 160 | Note unused `dirname` — `evidence-package.mjs:18` | **REMEDIATED_VERIFIED** (`fixed`) |
| 161 | Note unused `writeFileSync` — `publish.mjs:7` | **REMEDIATED_VERIFIED** (`fixed`) |
| 162 | Note unused `isAbsolute`, `relative` — `publish.mjs:8` | **REMEDIATED_VERIFIED** (`fixed`) |
| 163 | Note unused `isPlainObject` — `publish.mjs:22` | **REMEDIATED_VERIFIED** (`fixed`) |
| 164 | Note unused `REPO_ROOT_REAL` — `publish.mjs:26` | **REMEDIATED_VERIFIED** (`fixed`) |
| 165 | Note unused imports — `validate.mjs:5` | **REMEDIATED_VERIFIED** (`fixed`) |
| 166 | Note unused `writeSourceFiles` — `collector.test.mjs:19` | **REMEDIATED_VERIFIED** (`fixed`) |
| 167 | Note unused `PACKAGE_LIMITS` — `package-workflow.test.mjs:9` | **REMEDIATED_VERIFIED** (`fixed`) |
| 168 | Note unused `COLLECTOR_ADAPTER_IDS` — `publisher.test.mjs:3` | **REMEDIATED_VERIFIED** (`fixed`) |
| 169 | Note unused `RUN_ATTEMPT`, `RUN_ID` — `publisher.test.mjs:11` | **REMEDIATED_VERIFIED** (`fixed`) |
| 170 | Warning useless initial status — `workflow-run.mjs:91` | **REMEDIATED_VERIFIED** (`fixed`) |
| 171 | HIGH `js/file-system-race` — `tests/pr-artifacts/security-race-remediation.test.mjs:246` | **REMEDIATED_VERIFIED** (`fixed`, `fixed_at=16:56:56Z`) |
| 172 | Warning `js/useless-assignment-to-local` — `scripts/pr-artifacts/safe-io.mjs:181` | **REMEDIATED_VERIFIED** (`fixed`, `fixed_at=16:56:56Z`) |

**Known-findings counts:** `REMEDIATED_VERIFIED=19`, `STILL_PRESENT=0`, `NOT_REEVALUATED=0`, `ACCESS_BLOCKED=0`.

### New Open Finding — blocks acceptance

| Finding | Alert | Rule / severity | Location | State |
|---|---|---|---|---|
| **NEW-1 (BLOCKING)** | code-scanning alert **173** | `js/file-system-race`; security-severity **high**; GHAS output 1 high | `tests/pr-artifacts/security-race-remediation.test.mjs:246` columns 21–39 (`openSync(out, "r")`) | **OPEN**, created `16:56:56Z`; GHAS check `154494860994` failure annotation 1 |

- CodeQL still flags a path-based reopen: the test retains an earlier `openSync(out, "r")` for the old inode (line 239) and the correction added `openSync(out, "r")` at line 246 for the new destination; CodeQL reports the latter as a file-system race after the earlier check. The independent assertions were preserved, but the new check fails the acceptance requirement “zero new open findings” and “GHAS security check PASS”.
- No fix was attempted: the owner authorized one push and no further correction/commit/second push; no suppression/dismissal/gate change.

## 5. Acceptance Against Required Criteria

| Criterion | Result |
|---|---|
| 19/19 known findings REMEDIATED_VERIFIED | **PASS** (154–172 all fixed) |
| Zero new open findings from PR rescan | **FAIL** — alert 173 open High |
| GHAS security check PASS | **FAIL** — check `154494860994` failure |
| Existing required checks PASS | Release classification pass; CodeQL Analysis workflow pass; Vercel checks pass; GHAS fail |
| Release classification PASS | **PASS** (36 s) |
| Existing security gates unchanged | **PASS** (ruleset/config/workflow diff 0) |
| Main/version/trust anchor unchanged | **PASS** |
| A01/A02 unchanged | **PASS** (A01 608772 v2; A02 608783 v1) |
| Publisher disabled | **PASS** (variables only `INDEXNOW_ENABLED`, no publisher run) |
| Build / release verification / audit / report integrity | Local build PASS; `release:verify` 6/6 PASS; audit PASS; Report Index in sync |
| PR integration readiness | **NOT READY / STOP** due new open High alert 173 |

## 6. Closure / AI_AUDITLOG

- This report and AI_AUDITLOG rescan-02 entry are local uncommitted closure evidence; **no commit or second push**.
- Existing closure artifacts preserved: live-pilot report `b63a9c5d…`; rescan-01 report `dda3e4ec…`.
- No suppression/dismissal/allowlist/security-gate/workflow/ruleset/required-check/trust-anchor/version changes; no artifact deletion, publication, merge, release, AWS, IndexNow, Vercel or credential action.
- Rescan evidence saved under `/tmp/opencode/pr-artifact-rescan2/` (push log, runs, check runs, GHAS annotations, code-scanning alerts before/after, ruleset before/after, Vercel captures).

## 7. Final Target (with STOP)

`CORRECTION-02 PUSHED — GHAS RESCAN EXECUTED — 19 KNOWN ALERTS REMEDIATED_VERIFIED — 1 NEW OPEN HIGH ALERT (173) — EXISTING SECURITY GATES PRESERVED — ACCEPTANCE FAILED / STOP — NO MAIN MERGE`

**STOP.** No further correction, commit, second push, PR transition, merge, release or deletion was performed.
