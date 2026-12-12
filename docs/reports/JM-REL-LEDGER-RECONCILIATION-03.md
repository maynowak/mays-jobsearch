# JM-REL-LEDGER-RECONCILIATION-03 — Five-Release Ledger Plan

| Field | Value |
|---|---|
| Status | **PLAN READY — OWNER APPLY APPROVAL REQUIRED** |
| Base main | `772f5c776f6f75fe13fedc2d2be162f0595dfb06` |
| Version | 2.12.3 (unchanged) |
| Release impact | NONE |
| Scope | 2.11.0, 2.12.0, 2.12.1, 2.12.2, 2.12.3 |
| APPLY | **not executed** |

## 1. Reused work

- Lifecycle engine and tests from PR #131 (`reconcile-release-lifecycle.mjs`, 12 original tests).
- Ledger evidence and scope from PR #132 (2.12.0/2.12.1 partial correction).
- Docs closure `b50f2133` remains historical evidence.
- Governance integration #137 (audit/report registration and SHA evidence) is the base.
- The previous external plan `ed76bda4…` was revalidated field by field.

No second lifecycle engine was created.

## 2. Engine hardening

Two targeted corrections were required to make the existing CHECK/PLAN/APPLY engine usable
for a stale-but-documented ledger:

1. **Stale-documentation contradictions are resolved by the plan.** A ledger entry that still
   says `prepared`/`pending` while complete release evidence exists is not an APPLY blocker when
   the plan explicitly sets `status=released` and `releaseApproval=approved`. Genuine evidence
   contradictions (missing evidence, tag/SHA/deployment mismatch) remain blocking.
2. **Scoped plans.** `plan --release <id>` (repeatable) limits the plan to the requested
   releaseIds; unrelated ledger entries cannot block this five-release reconciliation. CHECK
   remains complete and read-only.

Unchanged APPLY gates: explicit owner approval, matching plan hash, matching expected HEAD,
clean ledger, unchanged ledger hash, blocked-plan refusal and field allowlist.

## 3. Five-release evidence

All release commits are ancestors of the base main. CI and production evidence is taken from
the actual repository/API state; no version, tag or release was created.

| Version | releaseCommit | Tag | PR / merge | CI | Production |
|---|---|---|---|---|---|
| 2.11.0 | `bf2da3e696b3b502690b3f229833e25d78217db0` | `v2.11.0` | #117 (includes #116 `0f59406c`) | CodeQL `success`, PR classification PASS | Production matcher/jobsearch SUCCESS at the release commit |
| 2.12.0 | `49e6ecbe23c9f0efeeec7bd445a9336aeda17f8f` | `v2.12.0` | #124 | CodeQL `success`, PR classification PASS | Production matcher/jobsearch SUCCESS at the release commit |
| 2.12.1 | `1306855a2bcf0ffcdf07f78dd165c152355d3f63` | `v2.12.1` | #127 | CodeQL `success`, PR classification PASS | Production matcher/jobsearch SUCCESS at the release commit |
| 2.12.2 | `dcb2c0494ab7b50eb04988e49ddb92199780be64` | `v2.12.2` | #130 | CodeQL `success`, PR classification PASS | Production matcher/jobsearch SUCCESS at the release commit |
| 2.12.3 | `d520435fea3399c3660c7e6a6cd6128d1509f96d` | `v2.12.3` | #133 | CodeQL `success`, PR classification PASS | Production matcher/jobsearch SUCCESS at the release commit |

GitHub Release evidence:

- `v2.11.0` — published 2026-12-08 10:02Z
- `v2.12.0` — published 2026-12-09 09:03Z
- `v2.12.1` — published 2026-12-09 12:12Z
- `v2.12.2` — published 2026-12-09 13:32Z
- `v2.12.3` — published 2026-12-09 14:34Z

Live acceptance is evidenced by the published GitHub Release following a successful
production deployment at the release commit. The later governance production SHA
`772f5c77` is **not** confused with the historical 2.12.3 release commit `d520435`.

`sourceCommit`, `trace`, historical RC reports and PR references remain untouched.

## 4. Exact ledger delta (25 fields)

For each of the five releases:

| Field | From | To |
|---|---|---|
| `status` | `prepared` | `released` |
| `releaseApproval` | `pending` | `approved` |
| `releaseCommit` | absent | release commit from the table |
| `tag` | absent | matching `vX.Y.Z` |
| `githubRelease` | absent | matching `vX.Y.Z` |

No other ledger field is changed. `sourceCommit`, `releaseId`, `title`, `date`, `baseVersion`,
`version`, `impact`, `prs`, `trace` and all historical evidence remain intact.

The previous external plan `ed76bda4…` targets the same five releases and the same fields
`status`, `releaseApproval`, `releaseCommit`, `tag` and `githubRelease`. One representation
differs: the old plan stored the GitHub Release **URL** in `githubRelease`, while the lifecycle
engine consistently uses the **tag identifier** (`vX.Y.Z`) and checks it against the verified
tag. The old plan also lacks `expectedHead`, `ledgerHash`, `scope` and the engine `planHash`, so
it is not APPLY-compatible. The new canonical engine plan is generated at the final integration
HEAD; its hash is handed over separately and must be used with that exact HEAD.

## 5. Acceptance

| Check | Result |
|---|---|
| Engine tests | **14/14 PASS** (12 original + stale-documentation + scoped-plan) |
| CHECK | read-only, complete ledger |
| PLAN (five-release scope) | 25 changes, **0 blocked** |
| APPLY without approval | blocked |
| Tampered/old plan hash | blocked |
| Expected-HEAD drift | blocked |
| `release:verify` | **5/5 PASS** |
| `audit:check` | **PASS** |
| Report index | drift none |
| Audit index | regenerated consistently |
| SHA evidence integrity | PASS — trust anchor updated via reviewed `--accept-evidence` for the new auditlog entry (`714d2e6f…`) |
| Reference integrity | PASS |
| Version / lockfile / changelog | 2.12.3 / unchanged / unchanged |

## 6. Not executed

No APPLY, no `RELEASES.json` mutation, no main merge, no push without approval, no tag or
release, no version change, no ruleset change, no product change, no IndexNow submission.

## 7. Open

- Owner approval of the canonical engine plan and its hash.
- APPLY must be executed at the exact plan HEAD after approval.
- PR #131/#132 are reused as history, not merged or closed by this task.
