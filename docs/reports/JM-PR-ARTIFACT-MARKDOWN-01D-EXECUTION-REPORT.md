# JM-PR-ARTIFACT-MARKDOWN-01D — Workstream D1 Preflight and Pilot Preparation Report

**Status:** `CONTROLLED LIVE PILOT PREFLIGHT COMPLETE — SECURITY AND AUTHORIZATION BOUNDARIES VERIFIED — AWAITING OWNER APPROVAL`
**Task:** Controlled Native GitHub PR Artifact Pilot and Usability Acceptance (D1 only; D2/D3 stopped at mandatory authorization gate)
**Project:** `maynowak/mays-jobsearch` (public repository) · **Version:** `2.15.1` (unchanged)
**Branch:** `feature/jm-pr-artifact-markdown-01` · **Worktree:** `/tmp/opencode/jm-pr-artifact-markdown-01`
**Verified baseline Main:** `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7`
**Verified Workstream C local HEAD at D1 start:** `2716ead3ddc1b9c24c720f9cf4064126f38292b1`
**Required Workstream B ancestor:** `09fa1c2c69a71c39ec7d742a87e54adebfa74846` — ancestry verified **YES**
**Pilot data policy:** SYNTHETIC ONLY · **Live publication:** disabled · **Push / draft PR / live write authorization:** PENDING · **Merge / delete authorization:** DENIED

> **D1 boundary:** No branch push, draft PR creation, GitHub API write, Actions execution, Vercel
> deployment, artifact deletion, Main merge, tag, release, IndexNow, AWS or trust-anchor change occurred.
> D2 and D3 require explicit owner authorization requested in section 8.

## 1. D1 Preflight Evidence

| Check | Observed result |
|---|---|
| Local HEAD/signature | `2716ead3ddc1b9c24c720f9cf4064126f38292b1`; good ED25519 signature |
| B ancestor | `09fa1c2c69a71c39ec7d742a87e54adebfa74846` is an ancestor of HEAD |
| Clean worktree | clean; branch ahead of `origin/main` by 2 commits; local-only |
| Remote Main | `f6af82d3c2f330ebb51ca24bd16920dcf10ad5c7`; matches expected baseline |
| Version / ledger | `2.15.1`; ledger 29 releases; latest `rel-2026-12-16-2-15-1` status `released`, impact `PATCH` |
| Trust anchor | unchanged (`shaTokenEvidenceSha256` `5faefb1df9c21c874cba353c7f96edbf70d0f03449c0a7ca68d8739353c12a9d`) |
| Audit / Report Index | baseline `audit:check` PASS; Report Index drift none; AI_AUDITLOG contains Workstream C entry |
| Disk | ~22 GB available on `/` (96 % used) — sufficient, constrained |
| Worktrees / parallel work | 43+ registered worktrees exist; no remote branch `feature/jm-pr-artifact-markdown-01`; open PRs do not collide with a dedicated pilot PR; PR #1 unrelated and avoids artifact collision because pilot uses dedicated `jm-pilot-*` names |
| Repository | public; default branch `main`; authenticated `maynowak` has admin/maintain/push/pull permissions |
| Branch protection | `main` branch protection API returned `404 Branch not protected` |
| Actions policy | Actions enabled; `allowed_actions: all`; `default_workflow_permissions: read`; fork approval policy `first_time_contributors`; repository artifacts total_count `0`; caches total_count `113` (observed first CodeQL cache ~48.6 MB) |
| Actions quota/billing | billing endpoints returned `404` and token lacks `user` scope; Actions billing/quota **UNKNOWN / ACCESS_BLOCKED** (not inferred as zero) |
| Live publication gate | absent workflow variables except `INDEXNOW_ENABLED`; `PR_ARTIFACTS_LIVE_PUBLICATION_ENABLED` absent; `publish.mjs` Workstream C `live` remains denied; publisher workflow absent from `origin/main` |
| Preview API read-only | authenticated `GET /repos/maynowak/mays-jobsearch/pulls/1/artifacts` with `X-GitHub-Api-Version: 2026-03-10` returned `200 []`; unauthenticated request returned `401 Requires authentication`; API rate limit observed `4997/5000` |
| Local `gh` authentication | logged in as `maynowak` via keyring; OAuth token redacted; scopes `gist`, `read:org`, `repo`, `workflow` |
| Existing Actions workflows on default branch | CodeQL Security Analysis, IndexNow submit, Release classification, SEO gates, MAYS XRepo Receive, MAYS XRepo Send, Dependabot Updates |
| Prepared C workflows on `origin/main` | `pr-artifacts-evidence.yml` **NO**, `pr-artifacts-publish.yml` **NO**; both exist only on the feature branch |
| Vercel CLI / projects | Vercel CLI `65.1.0`; authenticated account `gregornowak-6756`; scope `maymilly`; projects include `mays-jobsearch`, `mays-job-matcher` (plus unrelated projects) |
| Vercel Preview behavior | recent `mays-jobsearch` deployment list shows both Production and Preview deployments; `vercel.json` enables Git deployments for `main: true`, disables `docs/**` and `release-notes/**` only; Vercel quota/billing **UNKNOWN** (not inferred as zero) |
| Preview activation | per-user Feature Preview activation is required for the UI: profile picture → **Feature preview** → **Pull Request Artifacts** → **Enable** (official docs) |

### Current official Preview contract revalidated (2026-12-17)

Sources: `https://docs.github.com/en/rest/pulls/artifacts`, `https://docs.github.com/en/pull-requests/reference/pull-request-artifacts`, `https://docs.github.com/en/actions/reference/events-that-trigger-workflows#workflow_run`.

- Public preview; authentication required even for public repositories.
- List: `GET /repos/{owner}/{repo}/pulls/{pull_number}/artifacts` with `commit_oid=current|all|<full OID>`, pagination up to 100; returns newest retained version per artifact.
- Get: `GET .../artifacts/{identifier}` — current docs state artifacts can only be fetched by **number**; non-digit names return `404`. Our publisher uses the returned artifact number for read-back; this matches the current contract.
- Create/update: `PUT .../artifacts/{identifier}` with immutable `type` (`generic` or `embedded_html`; omission defaults `generic`), required nonblank `body`, optional `commit_oid`; `201` create / `200` update; documented error statuses `400`, `404`, `409`, `422`, `429` (write throttle; honor delay), `500`, `503`.
- `PATCH` adds a version; `DELETE` is irreversible and remains **not authorized/not used**.
- Artifact names: start letter/number, end letter/number/combining mark, max 231 chars; numeric-only identifiers are artifact numbers; dedicated pilot names are non-numeric `jm-pilot-*`.
- Markdown only for this pilot: `type: generic`; no HTML artifact, no attachments, no screenshots.

## 2. Minimum Safe Live-Pilot Execution Path

### Workflow-run default-branch requirement (verified)

GitHub's official workflow-run event documentation states: **“This event will only trigger a workflow run if the workflow file exists on the default branch.”** Therefore the prepared `pr-artifacts-publish.yml` cannot be triggered as a `workflow_run` publisher while it exists only on `feature/jm-pr-artifact-markdown-01`. A Main merge is **DENIED** and must not be used to bypass this requirement.

### Three distinct acceptance categories

| Category | D1 status / boundary |
|---|---|
| **Local `gh API` publication using owner authentication** | **Feasible minimum path** after explicit owner authorization: existing local `gh` keyring credential for `maynowak` (OAuth scopes `repo`, `workflow`; no new PAT/App; token value never printed/stored). Local gated `--mode owner-pilot --owner-authorized-pilot` path prepared and tested only with mocks/dry guards; no live write executed in D1. |
| **Actual GitHub Actions `GITHUB_TOKEN` publication** | **BLOCKED / NOT TESTABLE in D2 without default-branch workflow inclusion or a Main change**; current workflows are not on default branch, evidence workflow is disabled by variable/job guard, and no workflow with `pull-requests: write` is enabled. Must not claim `GITHUB_TOKEN` acceptance. |
| **Trusted `workflow_run` integration** | **BLOCKED** for the same default-branch requirement; prepared publisher checks out `refs/heads/main` and is intentionally absent from `origin/main`. Requires separate authorized Main change after pilot review; no bypass. |

Only the local owner-authenticated REST pilot category is proposed for D2, subject to the owner
authorization gate. The owner-pilot code path is disabled unless both the explicit mode and explicit
`--owner-authorized-pilot` flag are supplied; it is restricted to SYNTHETIC origin, `jm-pilot-*`
artifact names, positive PR number, no workflow provenance claims, PR metadata validation and no
DELETE/PATCH operations. Workflow `live` mode remains denied.

## 3. Independent Evidence Attestation Contract Review (D1 extension)

Implemented locally (without introducing an external attestation service):

- Optional top-level `attestations` object with domains: `evidenceOrigin`, `qa`, `security`,
  `platformWorkflow`, `independentReview`, `ownerApproval`.
- Classes distinguished: `SELF_REPORTED`, `PLATFORM_REPORTED`, `INDEPENDENTLY_VERIFIED`,
  `REVIEWER_REPORTED`, `SYNTHETIC`, `OWNER_AUTHORIZED`, and explicit `MISSING`.
- Validation guarantees:
  - PR-authored/self-reported evidence cannot claim `INDEPENDENTLY_VERIFIED` for QA/security/review.
  - `PLATFORM_REPORTED` workflow conclusions require `github-actions` evidence with run id + attempt;
    workflow success does not populate `OWNER_AUTHORIZED`.
  - `OWNER_AUTHORIZED` requires top-level `ownerAuthorization: APPROVED`; missing/pending owner decision
    conflicts fail closed.
  - SYNTHETIC origin cannot claim real platform/QA/security/reviewer/owner acceptance; only
    `SYNTHETIC`/`MISSING` classes are permitted outside origin.
  - Reviewer claims require a review lifecycle; historical FAIL rounds remain visible; `MISSING`
    attestations are rendered explicitly instead of inferred.
- Renderer shows `## Evidence Attestations` with explicit `MISSING` note and renders the three exact
  synthetic warning lines for synthetic-origin pilot reports:
  `SYNTHETIC PILOT`, `NOT PRODUCT ACCEPTANCE`, `NOT RELEASE AUTHORIZATION`.
- Dedicated pilot artifact names are validated as `jm-pilot-*` and restricted to SYNTHETIC origin.
- Future attestation requirements (documented, not introduced in pilot): platform check-run/commit
  status attestation for trusted workflow conclusions, cryptographic reviewer/independent verifier
  identity and evidence signing, external attestation service/transparency log decision, and
  organization-level policy binding for release authorization. None is claimed for this pilot.

## 4. Prepared Synthetic Pilot Fixtures (local only; not published)

Location: `/tmp/opencode/pr-artifact-d1-pilot/` (generated by `/tmp/opencode/run-d1-pilot-fixtures.mjs`).
Both are invented, non-personal fixtures, explicitly `SYNTHETIC PILOT` / `NOT PRODUCT ACCEPTANCE` /
`NOT RELEASE AUTHORIZATION`, with a synthetic invented reviewer lifecycle preserving an initial FAIL
round and correction round, explicit `MISSING` platform/owner attestations, and clickable trusted
reference placeholders. Local template fields: PR number `0`, template head/tested SHA
`d1d1…` (40 hex placeholder); **live publication must regenerate/bind to the actual dedicated draft PR
number and verified PR HEAD before any PUT** (PR 0 is never used for live publication). Dedicated
artifact names prevent collision with future operational names (`jm-a01-…` / `jm-a02-…`).

| Profile | Dedicated artifact name | Evidence JSON | Package manifest | Artifact Markdown | SHA-256 (evidence / manifest / Markdown) | Semantic hash |
|---|---|---:|---:|---:|---|---|
| A01 Engineering Summary | `jm-pilot-a01-engineering-summary` | 4,624 B | 635 B | 6,143 B | `10e94734…` / `0e3af130…` / `03ae89d8…` | `0de704a9…` |
| A02 Quality Acceptance | `jm-pilot-a02-quality-acceptance` | 4,946 B | 634 B | 6,328 B | `8f8d6c97…` / `98c5d74d…` / `40102522…` | `c13ae388…` |

Template render duration: A01 6.36 ms; A02 1.40 ms. Final live-bound hashes and sizes will be measured
again after PR number/head binding; template hashes are not live acceptance evidence.

## 5. D2 Acceptance Matrix (blocked until owner authorization)

- **D02-01:** authenticated artifact list GET on dedicated draft PR.
- **D02-02:** create first synthetic A01 Markdown artifact (`jm-pilot-a01-engineering-summary`) via local owner-authenticated PUT, `type: generic`, `commit_oid` = verified PR HEAD.
- **D02-03:** create first synthetic A02 Markdown artifact (`jm-pilot-a02-quality-acceptance`) same way.
- **D02-04:** verify actual artifact IDs, names and commit association via read-back.
- **D02-05:** read back and verify rendered body SHA-256 and semantic identity.
- **D02-06:** repeat unchanged publication (volatile timestamp change only) and verify no extra version.
- **D02-07:** publish one deliberately changed synthetic report and verify retained versions.
- **D02-08:** stale evidence (tested SHA ≠ current PR HEAD) rejected without publication.
- **D02-09:** token permission boundary verification: unauthenticated GET remains 401; no new PAT/App; no Actions `GITHUB_TOKEN` publication claimed; owner OAuth scopes documented (broader local credential, only dedicated pilot PR).
- **D02-10:** compare Vercel deployments before/after publication; artifact PUT must not trigger an additional deployment; push/PR may have triggered existing Preview builds.

No rate-limit incident will be induced; no DELETE/PATCH/destructive calls; no real product data.
Actions `GITHUB_TOKEN` and trusted `workflow_run` categories remain **BLOCKED/NOT TESTED** without an
authorized Main change; this limitation will be recorded in final D2/D3 reporting.

## 6. D3 Usability Plan

- Owner Feature Preview activation instructions: profile picture → **Feature preview** →
  **Pull Request Artifacts** → **Enable**.
- Inspect actual rendered Markdown in native PR **Artifacts** tab for headings, readable tables,
  engineering/QA/security/owner statuses, historical review lifecycle, OPEN/BLOCKED, clickable trusted
  links, commit association, version history and synthetic warning labels.
- If browser/UI access or owner Feature Preview is unavailable, final UI status must be
  `UI_ACCEPTANCE=ACCESS_BLOCKED`; API read-back alone is not visual acceptance. No screenshots with
  account data; no attachments/HTML.

## 7. Rollback, Disablement, Cost and Risks

- **Disablement:** local owner-pilot mode is per-invocation and requires both explicit mode and
  `--owner-authorized-pilot` plus `GH_TOKEN`; default remains DRY_RUN and workflow live gate remains
  disabled. After authorized pilot: do not invoke owner-pilot again; verify workflow variables
  `PR_ARTIFACTS_LIVE_PUBLICATION_ENABLED` / `PR_ARTIFACTS_EVIDENCE_ENABLED` remain absent/false; verify
  `publish.mjs --mode live` still denied; document that no persistent live gate was activated.
- **Recovery:** retain synthetic artifacts, IDs/version history, branch and draft PR; **no deletion
  authorization requested or assumed**; no branch deletion; no Main merge; no tag/release/deploy.
- **Cost/quota:** minimal live API calls (read/list/PUT/read-back; well within observed 4997/5000 core
  quota); owner OAuth existing; Actions minutes for existing release-classification/CodeQL runs and
  Vercel Preview build quota are **UNKNOWN** (billing APIs not readable with current token scopes and
  not inferred as zero). No paid LLM/report calls; Go Plus included quota only.
- **Remaining security/privacy risks:** public repository → pilot artifacts are public; local owner
  OAuth token has broader scopes than a least-privilege workflow token (`repo`, `workflow`); evidence
  remains self-reported/synthetic without platform/independent attestation; Preview API can change;
  Vercel preview builds may occur from push/PR; UI acceptance requires owner Feature Preview/session;
  Actions billing not visible; no deletion approval.

## 8. Mandatory Owner Authorization Request (STOP)

Proposed source branch and local HEAD: `feature/jm-pr-artifact-markdown-01` at the signed D1 local
checkpoint containing this report (exact SHA reported in the handoff after commit; no remote branch
exists; no push yet).

Proposed draft PR: draft PR from `feature/jm-pr-artifact-markdown-01` → `main`, title
`test(pr-artifacts): controlled synthetic native PR artifact pilot` (or equivalent), body containing the
required release classification fields (Release impact NONE, Task ID `JM-PR-ARTIFACT-MARKDOWN-01D`,
Report reference to this report, changelog not required, synthetic test evidence, approval pending),
explicit synthetic-only scope, artifact names, and no merge request.

Exact proposed publication mechanism after authorization:
1. Push the D1 checkpoint branch (no Main change).
2. Create dedicated draft PR; wait/verify PR number and verified HEAD; record existing Actions/Vercel
   baseline.
3. Rebuild pilot evidence with actual PR number/head/base and new D1 report reference; render/sanitize/
   validate locally; hashes recorded.
4. Invoke gated local owner-authenticated REST mode with existing `gh` keyring token:
   `GH_TOKEN="$(gh auth token)" node scripts/pr-artifacts/publish.mjs --evidence <bound-evidence.json> --package-manifest <bound-package-manifest.json> --mode owner-pilot --owner-authorized-pilot`
   (token stays local; never printed or stored in repo/workflow; optional `--mode owner-pilot` without
   flag is denied).
5. Run D02-01..D02-10 using GET/PUT/GET read-back only; no DELETE/PATCH; no actions GITHUB_TOKEN/workflow
   live gate; keep `PR_ARTIFACTS_*` workflow variables unset.
6. Record results, then disable by not invoking owner-pilot again; verify workflow variables/gate remain
   disabled.

Authorization requested (explicit, no implicit approval):
1. Controlled branch push of `feature/jm-pr-artifact-markdown-01` (D1 checkpoint; no Main).
2. Dedicated draft PR creation to `main` (draft only; no merge).
3. Minimal pilot publication enablement = explicit local owner-pilot invocation (`--mode owner-pilot`
   `--owner-authorized-pilot`, synthetic `jm-pilot-*` only).
4. Actual GitHub API write operations for the two synthetic Markdown artifacts (PUT create/update and
   read-back only; no delete/PATCH/HTML/attachments).
5. Controlled GitHub Actions execution only as automatically triggered existing workflows on the draft
   PR (release-classification/CodeQL); no enabling of PR Artifacts evidence/publisher live workflow;
   Actions `GITHUB_TOKEN` publication and `workflow_run` publisher remain out of scope/blocked.

Expected GitHub Actions executions on push/draft PR: existing Release classification likely runs once
(build + classification + `release:verify`); existing CodeQL Security Analysis likely runs once because
PR includes `docs/**`; branch `pr-artifacts-evidence.yml` may appear as a PR workflow run with job skipped
(draft guard + unset variable); `pr-artifacts-publish.yml` cannot trigger because it is absent from
`main`. Possible Vercel Preview deployments: existing Git integration may build Preview deployments for
`mays-jobsearch` and `mays-job-matcher` on branch push/draft PR; artifact publication itself does not
push a commit and is expected to cause no additional Vercel deployment; monitor and record.

**Stop condition:** D2/D3 remain blocked until explicit owner authorization for the five items above.
No deletion authorization is requested or assumed.

## 9. Tests, Agent Matrix and Audit

- D1 code/tests: contract attestation/pilot tests added; combined suites **407/407 PASS** (19 files;
  `tests/pr-artifacts` now 154 tests, `tests/release-management` 253). `npm run build` PASS;
  `npm run release:verify` **6/6 PASS**; `npm run audit:check` PASS; Report Index drift none;
  trust anchor unchanged.
- Commander: `opencode-go/deepseek-v4.1-flash`, native Commander, current session.
- Independent Reviewer: `opencode-go/claude-haiku-5-5` will review the live pilot/final acceptance per
  section 12; D1 preflight only, no live reviewer claim.
- D2/D3: not started; awaiting authorization.
- AI_AUDITLOG, Report Index and signed local D1 checkpoint updated locally; no raw commit SHA tokens in
  auditlog; trust anchor unchanged; historical reports untouched.
