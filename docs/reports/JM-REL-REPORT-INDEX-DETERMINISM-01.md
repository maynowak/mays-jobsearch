# JM-REL-REPORT-INDEX-DETERMINISM-01

**Status:** DETERMINISM VERIFIED — RELEASE VERIFY 5/5 — READY FOR CONTROLLED MAIN RECOVERY
**Date:** 2026-12-11
**Base main:** `fa7ec7e54f764678bbe45bf7dd582398e134c6ac`
**Version:** 2.12.3 (unchanged)
**Release impact:** NONE_CANDIDATE — release-management/determinism fix only
**Main merge:** not performed (separate approval required)

## Summary

The main report-index gate failed after the 2.12.3/PR #134 merge because one
auditlog SHA token was reclassified from `crossRepoRis` to resolved. The token is
`e5716f1`; it was cited as `feature/jm-ris-vercel-test-env-05-integration @
e5716f1`. While that branch was local-only, the commit was unreachable from the
canonical `--remotes --tags` set and the token belonged to the historical
cross-repo evidence bucket (26). The branch was later pushed to origin (tip
`24269065`), which made the commit reachable and silently reduced the bucket to
25. The report index was therefore stale, `release:verify` dropped to 4/5 and the
main CodeQL run failed the report-index integration test.

The fix pins the historically evidenced classification for this token. The
classification is no longer derived from whichever remote refs a checkout happens
to have fetched. The stored index is restored byte-for-byte and the release gate
is green again. No product, version, tag, release, deployment, DNS or IndexNow
change is included.

## Root cause

1. `classifyShaTokens()` resolves a token by checking `git cat-file` and
   reachability from `git rev-list --remotes --tags`.
2. A commit token is "resolved" only when it is reachable from a remote branch
   or tag. Unreachable commits are treated like missing objects (JM-REL-02).
3. `e5716f1398e40b243efd38af92a774bd3e8d0aeb` is a jobsearch docs commit from
   2026-11-08. Its auditlog context names the branch
   `feature/jm-ris-vercel-test-env-05-integration`.
4. On 2026-12-09 the remote ref set did not contain that branch. The token was
   missing and, because the context matches the RIS/xrepo rule, classified as
   `crossRepoRis`. The stored index and the 01A baseline both record 26.
5. `origin/feature/jm-ris-vercel-test-env-05-integration` (tip `24269065`)
   appeared later. The commit became reachable; the token disappeared from the
   cross-repo bucket (26 → 25) without any content change.
6. `reconciliation.shaTokenClasses` is part of the drift comparison. Main
   therefore drifted, `release:verify` failed the report-index step (4/5), and
   `tests/release-management/report-index.test.mjs` failed at the
   `drift: none` assertion (line 299).

### Evidence

| Evidence | Value |
| --- | --- |
| Token | `e5716f1` |
| Full commit | `e5716f1398e40b243efd38af92a774bd3e8d0aeb` |
| Commit subject | `docs: record integration full-suite verification` |
| Auditlog context | branch `feature/jm-ris-vercel-test-env-05-integration @ e5716f1` |
| Only containing ref | `origin/feature/jm-ris-vercel-test-env-05-integration` |
| Ref tip | `24269065` (first observed in this clone 2026-12-11) |
| Stored class count | `crossRepoRis: 26` (index and 01A baseline) |
| Fresh class count before fix | `crossRepoRis: 25` |
| Unresolved tokens | `2` before and after (history preserved) |
| Main CI at `d520435` | CodeQL run `48323977691` PASS |
| Main CI at `fa7ec7e5` | CodeQL run `48795294818` FAIL (report index) |

The last known-good main run (`d520435`) fetched `--remotes --tags` and passed,
so the branch was not part of the canonical remote set then. The later ref is the
only change that explains the reclassification.

## Minimal fix

Files changed:

- `scripts/release-management/lib/index-core.mjs`
  - `PINNED_CROSS_REPO_SHA_TOKENS` records `e5716f1` with its evidence context.
  - `classifyShaTokens()` applies the pinned class before the ref-dependent
    missing/verified decision and never double-classifies the token.
  - `parseCatFileBatch()` extracts the batch parser and fails closed on
    `missing` **and** `ambiguous` prefixes (previously an ambiguous prefix could
    be treated as an object type and therefore as resolved).
- `tests/release-management/report-index.test.mjs`
  - pinned token is cross-repo when the commit is reachable and when it is not;
  - both classifications are byte-identical;
  - a new unknown SHA token is still `unresolved`;
  - a new cross-repository SHA token is still `crossRepoRis`;
  - missing/ambiguous cat-file lines are unresolved.
- `docs/reports/JM-REL-REPORT-INDEX-DETERMINISM-01.md` (this report)
- `docs/AI_AUDITLOG.md` (evidence entry)
- `scripts/release-management/lib/baseline-01a.mjs` (report registration only)
- `docs/release-management/REPORT_INDEX.json/.md` (regenerated fixed point)

No second reconciliation engine, no global removal of SHA validation, no blanket
absorption of unknown tokens into the historical baseline, no change to the
unresolved historical exceptions.

## Determinism evidence

- Unit contract: `classifyShaTokens()` returns the same `crossRepoRis` entry for
  `e5716f1` in the real repository (commit reachable) and in an isolated
  `git init` fixture without the object.
- Fixed point: two consecutive `build-report-index.mjs --write` runs produce
  byte-identical `REPORT_INDEX.json`/`.md`.
- Separate Git configurations: a full clone with the branch ref present and a
  clone where the branch ref was deleted and the object pruned produce a
  byte-identical regenerated index.
- Regression detection remains active: a new report changes the inventory hash;
  a new unknown SHA token becomes `unresolved`; a new cross-repo SHA token is
  classified as `crossRepoRis`.
- Historical exceptions remain: `1e6dd34` and `c3fe23a` stay unresolved; the 01A
  baseline counts and class counts are unchanged.

## Acceptance matrix

| ID | Check | Result |
| --- | --- | --- |
| RI-01 | Current main drift reproduced | PASS |
| RI-02 | Reclassified token identified | PASS — `e5716f1` |
| RI-03 | Different Git object/ref sets | PASS — pinned classification is ref-independent |
| RI-04 | Repeated regeneration byte-identical | PASS |
| RI-05 | New unknown SHA still detected | PASS — unresolved regression test |
| RI-06 | Cross-repository SHA classified correctly | PASS |
| RI-07 | Ambiguous SHA abbreviation handled | PASS — `ambiguous` fails closed |
| RI-08 | Real report change still drifts | PASS — inventory/hash drift tests |
| RI-09 | Historical exceptions preserved | PASS — 2 unresolved unchanged |
| RI-10 | Report inventory unchanged | PASS — 690 top-level, 3 nested, 1267 assets |
| RI-11 | `release:verify` | PASS — 5/5 |
| RI-12 | Report-index test | PASS — drift none |
| RI-13 | Version and release ledger | PASS — 2.12.3, tag `v2.12.3` on `d520435` |
| RI-14 | IndexNow dry run | PASS — 0 URLs, 0 POSTs |

## Governance compatibility

- PR #129, #131, #132 are not modified.
- The new fix is a shared prerequisite for the later governance consolidation
  (`MAYS-AUDIT-REPORTING-RELEASE-01F`, `MAYS-GOVERNANCE-CONSOLIDATION-01`).
- The 22 additional audit-accounting findings from 01F remain a separate work
  package.
- No parallel PR, audit-release branch, worktree or local branch is changed.
- No rollback, direct-main push, force-push, rebase, version change, tag,
  release, manual production deployment or IndexNow submission.

## Version and release ledger

- `package.json` version: 2.12.3.
- Tag `v2.12.3` (annotated object `5b14ebc6`) still points to
  `d520435fea3399c3660c7e6a6cd6128d1509f96d`.
- Production SHA `fa7ec7e5` from the previous automatic deployment is documented
  separately and is not changed by this branch.
- No new GitHub Release or release artifact.

## IndexNow

Read-only expectation confirmed: the fix is documentation/release-management
only. There is no public route, metadata or sitemap change; a dry run yields
0 URLs and 0 POSTs. No submission is performed by this task.

## Handover

- Branch: `fix/jm-rel-report-index-determinism-01`
- Draft PR: prepared after push; no main merge.
- Main acceptance remains on HOLD until the separately approved recovery merge
  and a green main CI run.
