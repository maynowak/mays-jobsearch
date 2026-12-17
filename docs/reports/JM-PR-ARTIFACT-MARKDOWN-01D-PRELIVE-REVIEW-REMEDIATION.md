# JM-PR-ARTIFACT-MARKDOWN-01D — Pre-Live Security Review Remediation

**Status:** `D2/D3 NOT EXECUTED — PRE-LIVE REVIEW FOUND BLOCKING FINDINGS — FIXES LOCALLY VERIFIED AND RE-REVIEWED PASS-WITH-NOTES — REVISED PUSH AUTHORIZATION REQUIRED`
**Task:** JM-PR-ARTIFACT-MARKDOWN-01D (controlled native GitHub PR Artifact pilot)
**Branch:** `feature/jm-pr-artifact-markdown-01` · **Worktree:** `/tmp/opencode/jm-pr-artifact-markdown-01`
**Baseline:** D1 signed checkpoint `243a1d5b7527ffb5b2452bf58a1536dcee8f120f` (owner-approved exact push target, **not pushed**)
**Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7` · **Version:** `2.15.1` unchanged
**Remote push / draft PR / live write / live Actions / Vercel deployment:** none
**Pilot data policy:** SYNTHETIC ONLY

> **Why D2 stopped:** The owner authorized one push of the exact D1 checkpoint `243a1d5b…`.
> The mandatory pre-live security review returned **FAIL** with blocking code findings. Fixing them
> requires code changes and therefore a new local signed checkpoint. Pushing that new checkpoint
> under the existing exact-HEAD authorization would exceed the approval; live writes were not
> attempted. Explicit revised authorization is requested below.

## 1. Pre-Live Review Result (Claude Haiku 5.5, read-only)

First review verdict: **FAIL — blocking before any live write.**
Findings:

1. **B1 High — Pilot name scope too wide:** any `jm-pilot-*` name accepted and profile mismatch not bound.
2. **B2 High — PR not bound / draft not checked:** any open same-repo PR could receive a pilot artifact; no explicit authorized PR/HEAD requirement and no `draft: true` check.
3. **B3 High — SYNTHETIC could claim owner approval:** top-level `ownerAuthorization: APPROVED` accepted with SYNTHETIC origin.
4. **B4 High — SYNTHETIC could claim PASS:** PASS statuses/checks/current review acceptance accepted and rendered as product acceptance.
5. **B5 High — D1 fixtures not publishable:** PR 0/placeholder SHA; required regeneration after authorization.

Non-blocking notes: PUT retries could create extra versions; broad local OAuth scopes; env-var token visibility; TOCTOU race between last head check and PUT (post-drift reported STALE); API 404 mapping diagnostics.

## 2. Local Fixes Implemented

- **B1 fixed:** `PILOT_ARTIFACT_NAMES` exact allowlist bound to profile (`A01 → jm-pilot-a01-engineering-summary`, `A02 → jm-pilot-a02-quality-acceptance`). Other `jm-pilot-*` names and profile mismatches fail closed (`INVALID_ARTIFACT_NAME`, `PILOT_ARTIFACT_PROFILE_MISMATCH`).
- **B2 fixed:** owner-pilot now requires explicit `authorizedPullRequestNumber` + `authorizedHeadSha` (CLI `--authorized-pr-number` + `--authorized-head-sha`) matching evidence PR/head/tested SHA; provenance requires `pullRequest.draft === true`; wrong PR/head/fork/base/closed/non-draft fail closed before write. Missing/malformed flags are rejected as malformed before token/client construction.
- **B3 fixed:** SYNTHETIC origin rejects `ownerAuthorization: APPROVED/REJECTED/BLOCKED`, `reviewLifecycle.ownerDecision: APPROVED`, and owner attestations; only `PENDING`/`NOT_APPLICABLE`/`NOT_REQUIRED` allowed.
- **B4 fixed:** SYNTHETIC origin rejects PASS in verification/engineering/QA/security/publication statuses, PASS checks and review final `PASS`/`PASS_WITH_NOTES`; neutral states are required. Renderer uses `### Synthetic Review State (not product acceptance)` instead of `Current Acceptance` for synthetic evidence; historical FAIL round remains visible; final review state `NOT_RUN`.
- **B5 fixed / templates regenerated:** D1 local fixtures now have neutral `NOT_APPLICABLE` statuses, synthetic review state, historical FAIL retained, visible warning labels and an explicit local-template banner (`PR number 0 and placeholder SHA — not publishable`). They remain non-publishable templates and must be rebound to the actual authorized draft PR number/HEAD before publication.
- **Retry note addressed:** CLI now exposes `--max-retries <0..5>` and owner-pilot CLI defaults to **`maxRetries: 0`** (no automatic re-PUT version creation) unless owner explicitly chooses otherwise. Bounded retries remain tested in library/mock scope.
- **Workflow/default-branch boundary unchanged:** no workflow or live gate changes; publisher workflow still absent from `origin/main`; workflow live variables remain unset.

## 3. Independent Re-Review Result

Second review (same read-only reviewer, Claude Haiku 5.5 session `ses_d8f2a47ddffe3PoxiDt0jViLg8`): **PASS-WITH-NOTES — no blocking code findings remain.**

Confirmed read-only:
- `npx vitest run tests/pr-artifacts`: **156/156 PASS**.
- B1 exact allowlist/profile binding rejected unauthorized/wrong-profile names.
- B2 missing/wrong PR/HEAD and non-draft fail closed with zero client calls or denied.
- B3/B4 synthetic owner/PASS/review claims rejected; historical FAIL + final NOT_RUN accepted.
- B5 regenerated fixtures remain local templates; PR 0 cannot enter owner-pilot; explicit banner added after re-review note.
- Token never printed/stored; only GET/PUT/GET; no DELETE/PATCH; no network write in review probes.

Residual notes: broad existing `gh` OAuth scopes, env-var token visibility to same-user processes, TOCTOU race between final head check and PUT (post-drift returns STALE), API 404 diagnostic mapping; none blocks code readiness. Procedural gates before live write remain: actual draft PR + exact PR/HEAD, regenerated bound evidence, final owner go, fresh review of bound evidence.

## 4. Regenerated Local Templates (not published; not product acceptance)

Location `/tmp/opencode/pr-artifact-d1-pilot/`; neutral statuses, synthetic review state, explicit local-template banner. Still PR 0 / placeholder `d1d1…`; **must be rebound to actual PR/HEAD after authorization**.

| Profile | Artifact name | Evidence / manifest / Markdown bytes | SHA-256 (evidence / manifest / Markdown) | Semantic hash |
|---|---|---|---|---|
| A01 | `jm-pilot-a01-engineering-summary` | 4,736 / 635 / 6,707 | `21da23c1…` / `505c9fa9…` / `5bd8b22c…` | `6d2501ce…` |
| A02 | `jm-pilot-a02-quality-acceptance` | 5,141 / 634 / 6,975 | `e227ddf5…` / `3f49414e…` / `18f0cd6d…` | `18c3a970…` |

Visible labels confirmed in both: `SYNTHETIC PILOT`, `NOT PRODUCT ACCEPTANCE`, `NOT RELEASE AUTHORIZATION`, local-template banner; historical FAIL round retained; synthetic review state heading; no PASS/owner-approval claims.

## 5. Verification Gates (local)

- Combined suites: `tests/pr-artifacts` **156/156** + `tests/release-management` **253/253** = **409/409 PASS** (19 files); build/release:verify/audit/report-index and trust-anchor re-verification performed in the local fix checkpoint (see final handoff).
- No push; no draft PR; no live GitHub API write; no Actions execution; no Vercel deployment; no Main merge; no deletion; no release/tag/version/AWS/IndexNow; trust anchor unchanged.

## 6. Revised Authorization Request (STOP)

The existing approval was for the exact signed D1 checkpoint `243a1d5b7527ffb5b2452bf58a1536dcee8f120f`. Because blocking fixes changed the tree, the new signed local checkpoint (exact SHA reported in handoff) requires **explicit revised owner authorization** for:

1. **Controlled push** of the revised signed fix checkpoint on `feature/jm-pr-artifact-markdown-01` (one push; no force/rewrite; no retry/additional PR).
2. **One dedicated draft PR** targeting `main` with compliant release classification; draft only; no merge.
3. **Local owner-authenticated synthetic pilot** using the revised code and exact new PR number + verified PR HEAD flags; only the two allowlisted artifacts; PUT/GET only; default `maxRetries: 0`; no delete/PATCH/HTML/attachments; existing automatic CI on the draft PR only; Actions `GITHUB_TOKEN` and trusted `workflow_run` remain BLOCKED/NOT TESTED; no workflow live gate; no manual Vercel deploy; no release/tag/AWS/IndexNow.

No live write, push or PR will occur until this revised authorization is explicitly given.
