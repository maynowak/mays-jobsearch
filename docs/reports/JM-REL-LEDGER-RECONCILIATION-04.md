# JM-REL-LEDGER-RECONCILIATION-04 — Controlled Five-Release APPLY

| Field | Value |
|---|---|
| Status | **APPLIED — LEDGER VERIFIED — READY FOR CONTROLLED MERGE** |
| Base main | `772f5c776f6f75fe13fedc2d2be162f0595dfb06` |
| APPLY head | `4c9db3533ef48b1a2a7e4a4ba6ba7a571f80aa5c` |
| Plan | `/tmp/opencode/lifecycle-plan-03-final.json` |
| Plan SHA-256 | `9e82d29b2b22a6daa143e086ba951e545d11a46cadd7c008f0eb2581d7df1d3d` |
| Version | 2.12.3 (unchanged) |
| Release impact | NONE |
| Scope | 2.11.0, 2.12.0, 2.12.1, 2.12.2, 2.12.3 |

## 1. Owner authorization and preflight

- Owner authorized exactly one APPLY of the canonical plan and hash above.
- Preflight confirmed: expected HEAD, plan hash, ledger hash, scope of five releaseIds,
  exactly 25 changes, zero blocked changes, five published tags and GitHub Releases.
- The worktree was clean before APPLY.
- No alternate plan was used.

## 2. APPLY result

The existing lifecycle engine applied the plan once:

```text
APPLIED 25 documentation change(s) at HEAD 4c9db3533ef48b1a2a7e4a4ba6ba7a571f80aa5c
```

Exactly five ledger entries changed. Each changed only the allowed fields:

| Version | status | releaseApproval | releaseCommit | tag | githubRelease |
|---|---|---|---|---|---|
| 2.11.0 | released | approved | `bf2da3e696b3b502690b3f229833e25d78217db0` | `v2.11.0` | `v2.11.0` |
| 2.12.0 | released | approved | `49e6ecbe23c9f0efeeec7bd445a9336aeda17f8f` | `v2.12.0` | `v2.12.0` |
| 2.12.1 | released | approved | `1306855a2bcf0ffcdf07f78dd165c152355d3f63` | `v2.12.1` | `v2.12.1` |
| 2.12.2 | released | approved | `dcb2c0494ab7b50eb04988e49ddb92199780be64` | `v2.12.2` | `v2.12.2` |
| 2.12.3 | released | approved | `d520435fea3399c3660c7e6a6cd6128d1509f96d` | `v2.12.3` | `v2.12.3` |

Unchanged: `sourceCommit`, `trace`, `releaseId`, `title`, `date`, `baseVersion`, `version`,
`impact`, `prs`, all other releases and all historical RC evidence. Release count remains 19.

## 3. Post-APPLY reconciliation

- Scoped PLAN with the same evidence: **0 changes, 0 blocked**.
- Full CHECK: the seven historical out-of-scope `released` entries without evidence remain
  unchanged and blocked; no new contradiction was introduced.
- The 2.11.0 nuance remains documented: PR #116 (`0f59406c`) is the implementation merge;
  release commit `bf2da3e6` is the #117 merge containing it. Tag, deployment and GitHub Release
  consistently point to `bf2da3e6`.

## 4. Acceptance

| Check | Result |
|---|---|
| Engine tests | **14/14 PASS** |
| APPLY changes | **exactly 25** |
| Changed ledger entries | **exactly 5** (2.11.0–2.12.3) |
| Allowed fields only | **yes** |
| Scoped lifecycle plan after APPLY | **0 changes, 0 blocked** |
| `release:verify` | **5/5 PASS** |
| `audit:check` | **PASS** |
| Report index | drift none |
| Audit index | regenerated consistently |
| SHA evidence integrity | PASS |
| Reference integrity | PASS |
| Version / lockfile / changelog | 2.12.3 / unchanged / unchanged |
| Product code | unchanged |

### CodeQL corrective follow-up

The reused engine contained a check-then-read of `RELEASES.json` and an unused
`LIFECYCLE_STATES` constant. Both were corrected before merge: the ledger is now read in one
operation with `ENOENT` handling, and the unused constant is removed. Engine tests, release
verification and audit checks remain green. GHAS must re-run on the corrected head.

## 5. Not executed

No main merge, no version change, no tag, no release, no ruleset change, no product change,
no IndexNow submission, no correction of out-of-scope releases, no second APPLY.

## 6. Handoff

- Signed branch commit and draft PR are prepared for the controlled merge review.
- PR #131 and PR #132 remain the reused implementation/evidence sources and are not closed.
- The ledger is now verified for the five published releases; the seven older out-of-scope
  entries remain a separate reconciliation backlog.
