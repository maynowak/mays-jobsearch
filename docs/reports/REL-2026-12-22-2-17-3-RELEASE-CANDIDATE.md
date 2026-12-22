# REL-2026-12-22-2-17-3 — Release 2.17.3 (PATCH; PR #180) — Profile Overview Application Summary Initial Loading

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-22-2-17-3` |
| Status | **RELEASE CANDIDATE 2.17.3 PREPARED — OWNER FINAL RELEASE APPROVAL PENDING — AUTHENTICATED QA EVIDENCE PENDING/ACCESS_BLOCKED — PR #180 Draft — NO MAIN MERGE / NO TAG / NO GITHUB RELEASE / NO PRODUCTION DEPLOYMENT** |
| Version / impact | `2.17.3` (PATCH); Base `2.17.2`; `TARGET_VERSION=2.17.3`, `RELEASE_IMPACT=PATCH`; `ALLOW_EXTRA_BILLING=false` |
| Source commit | `1c1ee900a0b28db5d6be4d25f7ea972280d7d652` (`test(profile): use secure temp dir for initial-loading browser evidence`; GitHub `verified=true`, `reason=valid`; product fix commit `e6d6bcb48186cbb78266d919c95b51ebc449ad75`) |
| Branch / worktree | `feature/agent-jm-profile-applications-initial-loading-01`; `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-profile-applications-initial-loading-01` |
| Base / Main | `main @ b3b8ab77f798eacacbc5376c3551eaf4fa3a9e73` (Release 2.17.2 lifecycle closure); base ancestry verified |
| PR | [#180](https://github.com/maynowak/mays-jobsearch/pull/180) — Draft, open, mergeable, base `main`, pre-metadata head `1c1ee900…` (release metadata commit follows on the same branch) |
| Ledger record | `rel-2026-12-22-2-17-3`: `status: prepared`, `releaseApproval: pending`, `sourceCommit: 1c1ee900a0b28db5d6be4d25f7ea972280d7d652`, PR #180 PATCH; no `releaseCommit`/`tag`/`githubRelease` yet |
| DE/EN release notes | `release-notes/2.17.3.md` |
| Owner approval | `OWNER_APPROVAL=RELEASE_PREPARATION` only; **final release approval pending** for exact metadata head; no merge/tag/release/deployment authorization executed |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash`; `ALLOW_EXTRA_BILLING=false`; cost `UNKNOWN` (OpenCode Go included quota) |

## 1. Scope and Governance

- Release preparation for PR #180 only: version `2.17.3`, changelog entry with PR `#180`, prepared ledger record, DE/EN release notes, release report, audit/index traceability.
- No product implementation beyond the already reviewed P1 fix; no consent/security gate weakening; no new live-write adapter; no automatic consent; no real application changes; no paid AI calls; Remote-MOCEF-Apply remains blocked.
- No main merge, no tag, no GitHub Release, no Production deployment, no force-push.

## 2. P1/P2 — Product Fix and Regression Evidence (reused)

- **Root cause:** `CompactCareerSummary` kept the previous `empty`/`ready` state during repository/identity transitions (including provisional session → RIS repository switch) until the effect reset, causing a transient false `0 Bewerbungen`/stale count before the loading indicator.
- **Fix:** explicit `uninitialized | initial-loading | loaded-empty | loaded-with-data | refreshing | error-unavailable` phases; synchronous repository ownership; `sourcePending` from `App.tsx` during RIS capability initialization; `data-phase`, `aria-busy`, DE/EN refresh copy, stable card header. No artificial waits; no dependency on CV/privacy loading signals.
- **Regression tests:** `CompactCareerSummary.loadingState.test.tsx` (14 tests) plus targeted neighbor tests: **5 files / 44 tests PASS**; extended App/Dashboard/Mocef/ProfileRoute neighborhood: **7 files / 174 tests PASS**; P1 local browser suite `tests/e2e/jm-profile-applications-initial-loading-01.mjs`: **16/16 PASS** across 1440/768/390/320 × DE/EN.
- **Build / consent / regression:** `npx tsc -b --pretty false` PASS; `npm run build` PASS; `npm run test:consent-regression` PASS; target classification tests (profileStatus/ProfileStatusOverview/PersistentCvProfilesOverlay/StorageConsentLive/DashboardV2 navigation) **87/87 PASS**.
- **Full serial suite (completed):** `npx vitest run --maxWorkers=1` **891.22s** — 361 files PASS / 3 skipped (365); **4346 tests PASS / 5 skipped (4352)**; single failure was generated report-index SHA evidence mismatch after adding the execution log, fixed by explicit `build-report-index --accept-evidence`, `validate-report-index` PASS, targeted `report-index.test.mjs` **30/30 PASS**; no product code change in that fix. Full suite was not unnecessarily repeated after the generated-evidence-only update.

## 3. Draft PR, Preview and Exact-Head CI

- Branch pushed Non-Force; Draft PR #180 created against `main`.
- Initial head `420e106f…`: CodeQL detected a HIGH `js/insecure-temporary-file` in the new browser test (`tests/e2e/jm-profile-applications-initial-loading-01.mjs:286`) due fixed `/tmp` path. Remediated in commit `1c1ee900…` with `mkdtemp(join(tmpdir(), …))`; browser test re-verified 16/16 PASS; no product code change and no gate weakening.
- Exact-head checks on `1c1ee900…`:
  - `CodeQL`: **pass** (remediated HIGH cleared)
  - `CodeQL Analysis (javascript-typescript, none)`: **pass** (6m20s)
  - `Consent regression gate`: **pass** (1m49s)
  - Vercel Preview Comments: **pass**; both Vercel previews **Ready**
  - `PR release classification`: previously failed only because `changelog entry for PR #180 is missing`; release metadata in this preparation adds the `#180` changelog entry for exact-head re-verification.
- Preview verifications:
  - mays-job-matcher: `https://mays-job-matcher-rzie6y6ok-maymilly.vercel.app` (branch alias `https://mays-job-matcher-git-feature-agent-jm-profile-a-ccd501-maymilly.vercel.app`)
  - mays-jobsearch: `https://mays-jobsearch-is5i9x114-maymilly.vercel.app` (branch alias `https://mays-jobsearch-git-feature-agent-jm-profile-app-4b8a84-maymilly.vercel.app`)
  - Footer/HTTP verified: `Version 2.17.2 · preview · feature/agent-jm-profile-applications-initial-loading-01 · 1c1ee90`, HTTP 200, 0 Console/Page errors.
  - Public/synthetic preview smoke: 1440/768/390/320 × DE/EN no overflow/no console errors; demo mode loads 32 applications with `data-phase=loaded-with-data`, `aria-busy=false`.
- Authenticated QA evidence: **NOT_CAPTURED / ACCESS_BLOCKED** — no owner-authenticated QA browser session/evidence was supplied; visible Chrome was opened on the preview `/profil` for manual owner login. No automatic consent, no real application changes, no paid AI calls; Remote-MOCEF-Apply blocked. Candidate public/synthetic evidence is strictly separated from existing Production 2.17.2 evidence.

## 4. R11 `release.status` Assessment

- Existing valid Production baseline reused: **COMPLETE / NONE** for 2.17.2 / Main `b3b8ab77` (signatures/tag/checks/deployments/ledger consistent, 19 alerts = 16 note/3 warning, 0 HIGH/CRITICAL).
- Candidate `2.17.3` read-only R11 call: **UNKNOWN / COLLECT_MISSING_EVIDENCE** — no `2.17.3` ledger record at Main, no `v2.17.3` tag, no GitHub Release, no PR ledger binding; expected before release preparation/merge. After this preparation the prepared ledger exists only on the feature branch; Main remains unchanged until an approved merge.

## 5. Release Metadata Prepared

- `package.json`: `2.17.3`; `package-lock.json`: root `version` and `packages[""].version` = `2.17.3`.
- `docs/CHANGELOG.md`: `2026-12-22 — Release 2.17.3`, PR #180 PATCH entry.
- `docs/release-management/RELEASES.json`: record `rel-2026-12-22-2-17-3` (`prepared`, `pending`, sourceCommit `1c1ee900…`, PR #180 PATCH, trace report + auditlog).
- `release-notes/2.17.3.md`: DE/EN candidate notes.
- `docs/AI_AUDITLOG.md` / audit/report indexes: traceability entry and generated index sync via explicit reviewed evidence where required.
- **Metadata gates:** `prepare-release` idempotent validation **PASS** (`already prepared`); `npm run build` for `2.17.3` **PASS** (SEO build artifact version check); `npm run release:verify` **6/6 PASS** (version consistency, build metadata, release readiness, report index, reference integrity, SEO build artifacts); `audit:check` **PASS** (884 entries, 0 new findings); `validate-report-index` **PASS**.

## 6. Release Readiness and Next Owner Action

- **Local release candidate:** metadata complete; targeted tests/build/consent/P1 browser evidence reused; full suite fachlich 4346/4352 PASS with only generated report-index drift fixed; CodeQL/Consent/previews green at `1c1ee900`; exact-head CI/signature verification for the release-metadata commit must be confirmed after push.
- **Open before Production release:** Owner manual authenticated QA browser acceptance with the existing synthetic QA account on the candidate preview (no automatic consent, no real applications, no paid AI); Owner final release approval for the exact metadata head; merge, signed tag, GitHub Release and automatic Production deployments remain separate authorized gates. Release classification must be re-verified green on the metadata head with changelog `#180`.
- **Classification:** `RELEASE CANDIDATE PREPARED — OWNER FINAL RELEASE APPROVAL PENDING / AUTHENTICATED QA ACCESS_BLOCKED`.

## DID / DONE / OPEN / BLOCKED

- **DID:** Release metadata prepared for 2.17.3 PR #180; version/lock/changelog/ledger/release notes/report/audit trace updated; existing valid test/review evidence reused; previews/CI and exact-head signatures checked; R11 production baseline reused and candidate status assessed; authenticated QA evidence status documented honestly.
- **DONE:** Local release candidate metadata and traceability prepared; no product code changed in release prep; no push of release metadata yet at report write time (controlled PR update follows).
- **OPEN:** Owner manual authenticated QA acceptance; owner final release approval; exact-head CI/signature verification of metadata commit; merge/tag/GitHub Release/Production deployment and lifecycle closure.
- **BLOCKED:** Production release and authenticated QA acceptance until owner manual login/approval; no gate weakening, no Main merge, no deployment.
