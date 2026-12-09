# JM-RELEASE-LEDGER-RECONCILIATION-2.12-01

- **Status:** RELEASE-LEDGER CORRECTION — PR PREPARATION
- **Base Main:** `1306855a2bcf0ffcdf07f78dd165c152355d3f63`
- **Scope:** authoritative `RELEASES.json` reconciliation for 2.12.0 and 2.12.1 only
- **No product version change, no new tag, no GitHub Release, no Main merge in this task**

## Evidence

- 2.12.0 PR #124: **MERGED**, merge commit `49e6ecbe23c9f0efeeec7bd445a9336aeda17f8f`, `mergedAt=2026-12-09T07:45:00Z`. Release approval was documented in the merged release PR.
- 2.12.1 PR #127: **MERGED**, merge commit `1306855a2bcf0ffcdf07f78dd165c152355d3f63`, `mergedAt=2026-12-09T12:00:15Z`; release approval `approved`; owner-approved regular merge and automatic Production deployment documented; Vercel Jobsearch/Matcher/overall PASS.
- Historical RC reports retain `prepared/pending` as pre-merge evidence; they are not rewritten.

## Ledger Changes

- `rel-2026-12-09-2-12-0`: `status: owner-approved`, `releaseApproval: approved`, `releaseCommit: 49e6ecbe...`.
- `rel-2026-12-09-2-12-1`: `status: owner-approved`, `releaseApproval: approved`, `releaseCommit: 1306855a...`.
- `tag` and `githubRelease` remain `null`; no tag/GitHub Release is claimed.
- Historical trace reports/auditlog strings remain unchanged.
- No duplicate release entries.

## Open Lifecycle

Tag and GitHub Release remain separate final-release steps. This PR does not claim `released`; it reconciles owner approval and merge evidence only.

## Verification

- `npm run release:verify`
- `npm run release:index` / index portability
- `git diff --check`
- No live GitHub/Vercel mutation, no production deployment.
