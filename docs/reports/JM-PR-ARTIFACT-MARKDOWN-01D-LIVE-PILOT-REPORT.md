# JM-PR-ARTIFACT-MARKDOWN-01D — Controlled Live Pilot Closure Report

**Status:** `CONTROLLED SYNTHETIC PR ARTIFACT PILOT VERIFIED — UI ACCEPTANCE EXPLICITLY BLOCKED (ACCESS_BLOCKED) — MAIN UNCHANGED — AUTOMATIC CODEQL ADVANCED-SECURITY CHECK OPEN (STOP BEFORE MERGE/RELEASE)`
**Task:** Controlled Native GitHub PR Artifact Pilot and Usability Acceptance (D2/D3)
**Project:** `maynowak/mays-jobsearch` (public repository) · **Version:** `2.15.1` unchanged
**Branch:** `feature/jm-pr-artifact-markdown-01` · **Worktree:** `/tmp/opencode/jm-pr-artifact-markdown-01`
**Authorized/Remote HEAD:** `1f333da2f142d09edd25f83feaa9a2685dd7b6c2` (signed; one controlled push)
**Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` unchanged
**Draft PR:** [#167](https://github.com/maynowak/mays-jobsearch/pull/167) — `draft=true`, `state=open`, `merged=false`, same repo, base `main`, head `1f333da2f142d09edd25f83feaa9a2685dd7b6c2`
**Pilot data policy:** SYNTHETIC ONLY — not product acceptance, not release authorization

> **Scope result:** D2 live publication/read-back/versioning was executed and verified via
> authenticated owner REST on dedicated synthetic artifacts only. D3 native UI acceptance is blocked
> because no authenticated owner browser/Feature Preview session is available and the public
> unauthenticated PR page exposes no Artifacts tab. Additionally, the automatically triggered GitHub
> Advanced Security `CodeQL` check reports **17 new alerts including 5 high-severity file-system race
> findings** in PR changed code; no fix/commit/push is authorized and no merge/release is attempted.
> This report does **not** claim security-clean merge/release readiness.

## 1. Authorization, Identity and Preflight

- Exact pre-push HEAD verified: `1f333da2f142d09edd25f83feaa9a2685dd7b6c2`; good ED25519 signature; B ancestor `09fa1c2c…` and D1 ancestor `243a1d5b…` verified; worktree clean.
- Main verified `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7`; version `2.15.1`; branch push done exactly once (`[new branch]`); remote branch head equals authorized checkpoint.
- Pre-live review remediation: first review FAIL (B1–B5) → local fixes → re-review PASS-WITH-NOTES; code in pushed checkpoint includes exact pilot-name allowlist, explicit authorized PR/HEAD and `draft: true` checks, synthetic neutral statuses/no owner or PASS claims, local-template banner, owner-pilot CLI default `maxRetries=0`.
- Token handling: existing local `gh` keyring owner credential only, passed as `GH_TOKEN` env per local invocation; never printed, persisted, placed in argv or written to output/log files. Saved pilot outputs scan: no `ghp_`/`gho_`/`github_pat_`/Bearer/Authorization token-like strings.
- Only allowed endpoint operations observed in owner-pilot request logs: GET pull request, GET artifact list, GET artifact by number, PUT artifact by exact name, GET read-back, GET head recheck. **0 DELETE, 0 PATCH, 0 HTML, 0 attachments.**

### Trust-anchor definition

`docs/release-management/SHA_EVIDENCE.json` is unchanged and byte-identical to `origin/main`:
- file SHA-256: `1b8074d0bcf8b8fed69a993ed9ff2dc10cc1af6b0091af6b6bd592bdf57b502d`
- field `shaTokenEvidenceSha256`: `5faefb1df9c21c874cba353c7f96edbf70d0f03449c0a7ca68d8739353c12a9d`

The previously cited `5faefb1d…` is the reviewed SHA-token evidence digest field, not the file's own
SHA-256. Local `main` ref is older (`6c57b204…`) and was not reset/modified; `origin/main` remained
`f6af82d3…`.

## 2. D2 Acceptance Matrix — Actual Live Results

Artifact API request evidence is in `/tmp/opencode/pr-artifact-d2-live/results/`.

| ID | Step | Actual result |
|---|---|---|
| D02-01 | Authenticated artifact list GET before creation | HTTP `200`, body `[]`; verified again with saved `HTTP/2.0 200 OK` (`D02-01-list-before-with-status.txt`) |
| D02-02 | Create A01 synthetic Markdown | HTTP `201`, `PUBLISHED/CREATED`, artifact number `1`, ID `608772`, 7 requests, 4470.82 ms; body 6,669 B SHA-256 `5f5e2cddcb2d816ed4cb23450a780be3dbbcb3cd60436e6d825b2a6c32b84f7c`; created `15:22:32Z` |
| D02-03 | Create A02 synthetic Markdown | HTTP `201`, `PUBLISHED/CREATED`, artifact number `2`, ID `608783`, 7 requests, 4418.72 ms; body 6,937 B SHA-256 `88b062741d0bff956d8c3e185833e8c9195a4577e2f41cd64591e017f0ad7d94`; created `15:22:36Z` |
| D02-04 | Actual artifact IDs/names/commit association | A01 `jm-pilot-a01-engineering-summary` #1 ID 608772; A02 `jm-pilot-a02-quality-acceptance` #2 ID 608783; both `type=generic`, `commit_oid=1f333da2…`, creator/actor `maynowak`; list count 2 |
| D02-05 | Read-back hashes/identity/labels | Latest read-back matches expected hashes and sizes for both artifacts; synthetic labels, synthetic review heading, historical FAIL round visible; current-acceptance heading absent; trusted same-repo PR/commit/report links present. Derived summary: `D02-05-readback-verification.json`. |
| D02-06 | Unchanged-content repeat (volatile timestamp only) | `UNCHANGED/SEMANTIC_CONTENT_UNCHANGED`, 5 GETs, **0 PUT**, 3118.32 ms; `bodyHashMatches=false` (old volatile metadata intentionally kept); version count stayed 1 at that point |
| D02-07 | One controlled synthetic update | A01 `PUBLISHED/UPDATED`, HTTP `200`, 8 requests (1 PUT), 4762.88 ms; A01 version 2 added: 6,731 B SHA-256 `a72b82310bb417e7d443838e12f4d091590fadc995852d5da25402b5be1e1362`, version 1 `5f5e2cdd…` retained; A02 remains version 1; final read-back hashes match |
| D02-08 | Stale evidence rejection | (a) stale-tested SHA rejected before client: `FAILED/OWNER_PILOT_AUTHORIZATION_SCOPE_MISMATCH`, 15.2 ms, 0 requests (scope enforcement, not STALE state); (b) stale base SHA: `STALE/BASE_SHA_DRIFT`, 1 GET, 0 PUT, 1005.96 ms; no version created |
| D02-09 | Permission boundaries | Unauthenticated GET returned HTTP `401 Requires authentication`; existing local `gh` OAuth scopes redacted in logs; repo admin/push; no new PAT/App/credentials; only GET/PUT/GET; request logs show 3 PUT total, 0 DELETE, 0 PATCH |
| D02-10 | No additional publication-triggered Vercel deployment | Two Preview deployments appeared at `15:20:55Z` from branch push/PR, before artifact writes (`15:22:32Z`–`15:23:19Z`); no new deployment after publication; production deployments unchanged; derived evidence `D02-10-deployment-effects.json` |

### Final artifact identities and versions

| Artifact | Number | ID | Commit | Versions | Version 1 | Version 2 |
|---|---:|---:|---|---:|---|---|
| `jm-pilot-a01-engineering-summary` | 1 | 608772 | `1f333da2…` | **2** | 6,669 B, SHA-256 `5f5e2cdd…`, `15:22:32Z` | 6,731 B, SHA-256 `a72b8231…`, `15:23:19Z` |
| `jm-pilot-a02-quality-acceptance` | 2 | 608783 | `1f333da2…` | **1** | 6,937 B, SHA-256 `88b06274…`, `15:22:36Z` | — |

### Actual performance / request measurements

- Owner-pilot operations: **28 HTTP requests**, total **17,791.90 ms** across six operations; **3 PUT** (2 creates + 1 update), **0 DELETE**, **0 PATCH**, statuses only `200`/`201`.
- Per operation: create A01 7 req / 4470.82 ms; create A02 7 / 4418.72 ms; unchanged 5 / 3118.32 ms; update 8 / 4762.88 ms; stale-tested 0 / 15.2 ms; stale-base 1 / 1005.96 ms.
- Verification/read-back/unauthenticated GETs: 9 additional observed artifact-API requests (list/readbacks/unauth check); total observed artifact-API requests **37**. Rate-limit observation: core remaining `4970` before live work → `4925` after all operations/Actions/CLI reads (includes non-artifact API activity; not solely publication).
- Rendering/package sizes for bound artifacts: A01 evidence 4,914 B / manifest 637 B / Markdown 6,669 B (initial) and 6,731 B (update); A02 evidence 5,319 B / manifest 636 B / Markdown 6,937 B.

## 3. D3 — Native UI Acceptance

**D3 = BLOCKED — `UI_ACCEPTANCE=ACCESS_BLOCKED`.** Not claimed as visually verified.

- Headless Chrome (`Google Chrome 159`) loaded the public draft PR page unauthenticated (screenshot `/tmp/opencode/pr-artifact-d2-live/ui/pr-167-initial.png`; DOM `/tmp/opencode/pr-artifact-d2-live/ui/pr-167-dom.html`).
- The rendered page shows Sign in/Sign up and PR tabs `Conversation`, `Commits`, `Checks`, `Files changed`; **no Artifacts tab** and no `/pulls/167/artifacts` link. Text hits for artifact names came only from the PR title/body.
- No authenticated owner GitHub browser session or Feature Preview view was available; no attempt was made to read credentials/cookies.
- Owner visual acceptance URL: **https://github.com/maynowak/mays-jobsearch/pull/167**
- Owner activation instructions: profile picture → **Feature preview** → **Pull Request Artifacts** → **Enable**; then inspect PR #167 **Artifacts** tab for both names, rendered Markdown, synthetic warning labels, historical FAIL lifecycle, statuses, links and commit association.

## 4. Automatic CI / Deployment Activity and Quotas

### Actions (automatically triggered, no manual dispatch)

| Workflow / check | Observed result |
|---|---|
| `Release classification` run 50087165186 | **success** (job 42 s; PR classification gate passed) |
| `CodeQL Analysis` Actions workflow run 50087165183 | **success** (6 m 45 s; completed `15:28:07Z`) |
| `PR Artifacts Evidence` run 50087165874 | **skipped** (job guard; no evidence workflow execution) |
| `IndexNow submit` runs 50087286593, 50087473739 | **skipped** (deployment_status; no IndexNow operation) |
| `PR Artifacts Publish` workflow | **no run** (not on default branch; live disabled) |
| **GitHub Advanced Security `CodeQL` check run 154428416002** | **FAILURE** — “17 new alerts including 5 high severity security vulnerabilities” in PR changed code; annotations count 17: 5 high file-system race condition (CWE-367/TOCTOU) at `scripts/pr-artifacts/collect-evidence.mjs:319`, `evidence-package.mjs:156`, `evidence-package.mjs:352`, `extract-package.mjs:56`, `generate.mjs:134`; 1 warning unused assignment; 11 notes unused imports/variables. **OPEN — STOP before merge/release.** |

Actions `GITHUB_TOKEN` publication and trusted `workflow_run` integration remain **BLOCKED / NOT TESTED**
without default-branch workflow inclusion/Main change; not bypassed.

### Vercel

- Baseline before push: no deployments newer than 1 day for either project.
- Automatic push/PR-triggered Preview deployments created `15:20:55Z` (before artifact writes):
  - `mays-jobsearch`: `dpl_BDTVUPvvaut3fYWZ6Bet2P4GCmcA`, Ready, build 51 s, post-build 16 s; CLI displayed billable duration `2m` / CPU minutes `4 minutes (2m x 2vCPU)`.
  - `mays-job-matcher`: `dpl_FnZwMDc595denEmvyFuHSt89E1Lx`, Ready, build 51 s, post-build 16 s; CLI displayed billable duration `2m` / CPU minutes `4 minutes (2m x 2vCPU)`.
- No further deployments after artifact publication; production deployments unchanged; no manual Vercel deployment.
- Vercel quota/remaining billing: **UNKNOWN** — per-deployment CLI observations are not a quota statement and were not inferred as zero.

### Cost evidence

- OpenCode Go Plus included quota only; `ALLOW_EXTRA_BILLING=false`; no paid LLM/report generation calls; no new credentials.
- Observed live artifact API usage: 37 artifact-API requests (28 owner-pilot + 9 read-only verification/unauth); rate limit remaining decreased from 4970 to 4925 across all observed GitHub activity.
- Actions minutes/Vercel quota/billing: **UNKNOWN** (billing endpoints inaccessible with current scopes); observed Actions runs and two Preview deployments above; no claim of zero cost.

## 5. Security and Independent Acceptance Review

- Pre-live fix addressal: B1 exact pilot-name/profile allowlist; B2 explicit authorized PR/HEAD + draft check; B3 no synthetic owner approval; B4 no synthetic PASS/review acceptance; B5 neutral/non-publishable local templates + bound live evidence. Re-review: **PASS-WITH-NOTES**, no blocking code findings for owner-pilot execution.
- Independent acceptance review of the live pilot (Claude Haiku 5.5, session `ses_d8f2a47ddffe3PoxiDt0jViLg8`): **PASS-WITH-NOTES**, no blocking findings for the executed D2 writes. Notes subsequently addressed: D02-01 HTTP status captured; D02-05/D02-10 derived summaries created; D3 explicitly `ACCESS_BLOCKED`; quota wording corrected to observed fields + UNKNOWN; trust-anchor definition documented; stale-tested case documented as scope rejection rather than STALE.
- Newly observed after review: automatic GitHub Advanced Security `CodeQL` check failure with 17 new alerts including 5 high-severity file-system race findings in changed code. No fix/commit/push is authorized; this remains an **OPEN security finding** and a stop condition before merge/release.
- Synthetic content: both artifacts explicitly show `SYNTHETIC PILOT`, `NOT PRODUCT ACCEPTANCE`, `NOT RELEASE AUTHORIZATION`; statuses `NOT_APPLICABLE`, final review `NOT_RUN`, historical FAIL round visible, synthetic review heading, no Current Acceptance heading, no product/owner approval claims; no personal/CV/secrets data.

## 6. Disablement, Retention and Final State

- Owner-pilot invocations stopped; no persistent live gate enabled; workflow variables remain only `INDEXNOW_ENABLED`; Workstream C `live` mode remains denied by code; no workflow live gate change.
- Draft PR #167 retained, open, draft, unmerged; branch retained at exact remote HEAD `1f333da2f142d09edd25f83feaa9a2685dd7b6c2`; both synthetic artifacts and version history retained; no deletion.
- No new commit, no corrective push, no repeated publication; local closure documentation only (report/AI_AUDITLOG/indices uncommitted locally) per authorization boundary.
- Main unchanged `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7`; version `2.15.1`; trust anchor byte-identical; historical evidence preserved.

## 7. Agent / Model / Session Matrix

| Role | Actual model | Session / mode | Result |
|---|---|---|---|
| Commander / D2 execution / reporting | `opencode-go/deepseek-v4.1-flash` | Native Commander, current session | Executed D2 live pilot, collected evidence |
| Independent pre-live security reviewer | `opencode-go/claude-haiku-5-5` | Native subagent `ses_d8f2a47ddffe3PoxiDt0jViLg8` — `Jobsearch · D2 · Owner-Pilot Security Review · Claude Haiku 5.5` | Pre-live PASS-WITH-NOTES after remediation; live acceptance PASS-WITH-NOTES; noted open GHAS CodeQL issue |
| UI/D3 | unauthenticated headless Chrome 159 observation only | public page; no owner session | **BLOCKED / ACCESS_BLOCKED** |

## 8. Final target (with explicit security stop)

`CONTROLLED SYNTHETIC PR ARTIFACT PILOT VERIFIED — UI ACCEPTANCE EXPLICITLY BLOCKED (ACCESS_BLOCKED) — MAIN UNCHANGED.`

**STOP before merge or release preparation. Open automatic CodeQL/GHAS security check failure (17 new alerts incl. 5 high) remains unresolved; Actions `GITHUB_TOKEN` and `workflow_run` publisher integration remain BLOCKED/NOT TESTED; D3 remains blocked pending owner Feature Preview/browser access.**
