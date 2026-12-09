# JM-REL-POST-MERGE-LEDGER-RECONCILIATION-01 — Release Lifecycle Intelligence

- **Status:** IMPLEMENTATION CANDIDATE — REVIEW PENDING
- **Base Main:** `1306855a2bcf0ffcdf07f78dd165c152355d3f63`
- **Scope:** read-only reconciliation of release ledger, PR/merge, CI, deployment, live acceptance, tag and GitHub Release evidence
- **Target version:** NONE; no product version change
- **Release impact:** PROPOSED_NONE

## Lifecycle Contract

The engine keeps these states/evidence separate:

1. Release candidate prepared.
2. Owner approval documented.
3. PR merged.
4. Main CI complete.
5. Production deployment successful.
6. Live acceptance complete.
7. Tag present and verified.
8. GitHub Release present.
9. Superseded/blocked state.

It never equates package version with release, merge with approval, Vercel with live acceptance, tag with complete release, or historical RC text with current state. Existing ledger status values are reused; no schema extension was added.

## Reconciliation Engine

`scripts/release-management/reconcile-release-lifecycle.mjs`

Evidence sources:
- PR metadata (`state`, `merged`, `mergeCommit`, base).
- Merge commit/ancestry evidence.
- Documented owner approval.
- Main CI results.
- Deployment evidence.
- Live-acceptance reports.
- Tags and GitHub Releases.
- `RELEASES.json`, changelog/RC/audit traces.

Per release output:
- `DOCUMENTED_STATE`
- `OBSERVED_STATE`
- `EXPECTED_STATE`
- `EVIDENCE`
- `MISSING_EVIDENCE`
- `CONTRADICTIONS`
- `PROPOSED_CHANGES`
- `REQUIRED_OWNER_ACTION`

Missing evidence is `UNKNOWN`/MISSING, never PASS.

## Execution Modes

```bash
# Read-only compare against a synthetic/live evidence JSON
node scripts/release-management/reconcile-release-lifecycle.mjs check \
  --root . --evidence evidence.json

# Reviewable plan; no repository write
node scripts/release-management/reconcile-release-lifecycle.mjs plan \
  --root . --evidence evidence.json --out /tmp/release-plan.json

# Documentation-only apply after explicit owner approval
node scripts/release-management/reconcile-release-lifecycle.mjs apply \
  --root . --plan /tmp/release-plan.json \
  --plan-hash <sha256> --expected-head <git-sha> --owner-approved
```

APPLY checks the expected HEAD and plan hash, stops on drift, changes only `docs/release-management/RELEASES.json`, preserves historical evidence, and never approves a release or merges Main. CHECK/PLAN do not modify repository files.

## Post-Merge Workflow

1. Owner-approved release merge.
2. Verify actual merge commit/ancestry.
3. Capture Main CI.
4. Verify production deployment.
5. Capture live acceptance separately.
6. Run ledger reconciliation.
7. Integrate documentation changes under review.
8. Handle tag/GitHub Release separately.
9. Reconcile final lifecycle state.

## Acceptance Matrix

| ID | Evidence |
|---|---|
| RL01 PR merged/approval separated | Test fixture prepared+merged produces contradiction and no auto-release |
| RL02 Main CI/deployment separated | Missing CI/deployment remains missing |
| RL03 Vercel vs live acceptance | Live acceptance missing stays UNKNOWN |
| RL04 Tag/GitHub Release separate | Missing tag/release prevents `released` |
| RL05 Superseded preserved | Superseded status test |
| RL06 Missing evidence UNKNOWN | Missing-evidence test |
| RL07 Contradictions fail-closed | SHA/tag mismatch and prepared/merged tests |
| RL08 Idempotence | Same evidence yields same reconciliation/plan hash |
| RL09 APPLY plan-hash/HEAD/approval gates | Tampered hash, Git HEAD drift, dirty ledger and missing authorization tests |
| RL10 Historical evidence preserved | APPLY keeps trace/history |
| RL11 No automatic release approval | APPLY requires explicit owner flag; release-owner evidence is separate |
| RL12 No product version change | Only release docs/script/tests changed |

## Operator Handson

- Use `check` for read-only investigation.
- Use `plan` and review every proposed field before requesting approval.
- Use `apply` only with owner approval, matching plan hash and expected HEAD.
- Never treat Vercel Preview PASS as live acceptance.
- Never treat a merged PR as a complete release; tag/GitHub Release are separate.
- If evidence is contradictory, STOP and hand off to the release team.
- The current 2.12.1 repair remains a separate release-team task; this engine does not modify Main or create releases.

## Deferred Findings

- Live GitHub/Vercel API adapters are not implemented; evidence must be supplied read-only.
- Automatic post-merge workflow activation remains a separate owner decision.
- Review pending; no PASS/GREEN claim.

## Execution Log

- 2026-12-09: `npx vitest run tests/release-management/reconcile-release-lifecycle.test.mjs` → 12/12 PASS.
- 2026-12-09: CHECK against synthetic/live-shaped evidence: 17 releases evaluated, 8 contradictions blocked, exit 1; no repository write.
- 2026-12-09: PLAN produced stable plan hash and one proposed documentation change; APPLY gates for owner approval, plan hash and expected HEAD covered by tests.
- 2026-12-09: `npm run build` → PASS; `npm run release:verify` → 5/5 PASS; `git diff --check` → PASS.
- No GitHub/Vercel mutation, no product version change, no tag/release.

## Review 2 / Residual Hardening

- Session: `ses_da5184602ffe73oQ3Kdzl8ROH2` — **FINDINGS, no CRITICAL/HIGH/BLOCKER**.
- Closed: canonical plan-hash recomputation, separate owner/APPLY authorization, actual Git-HEAD and plan-HEAD comparison, dirty-ledger/ledger-hash drift, blocked-plan APPLY refusal, allowed fields, missing evidence UNKNOWN.
- Residual medium/low hardenings (accepted for this engine candidate, not release-critical):
  - Plan is not cryptographically bound to the evidence file at APPLY; operator must re-run PLAN if evidence changes.
  - Plan hash is integrity-only, not authorization; `--owner-approved` remains an explicit operator gate.
  - APPLY validates allowed fields but not every target value/status/tag format.
  - Some tests do not isolate field-allowlist and dirty-ledger causes; additional CLI tamper tests recommended.
- No release ledger mutation, no live GitHub/Vercel call, no tag/release.
