# REL-2026-12-22-2-17-3 — Release 2.17.3 (PATCH; PR #180) — Profile Overview Application Summary Initial Loading

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-22-2-17-3` |
| Status | **RELEASED — PR #180 REGULARLY MERGED — SIGNED TAG v2.17.3 — GITHUB RELEASE PUBLISHED — MAIN CODEQL/ALERTS VERIFIED — AUTOMATIC PRODUCTION DEPLOYMENTS VERIFIED — AUTHENTICATED PRODUCTION QA PASS — LIFECYCLE CLOSURE IN CONTROLLED DOCS-ONLY PR** |
| Version / impact | `2.17.3` (PATCH); Base `2.17.2`; `TARGET_VERSION=2.17.3`, `RELEASE_IMPACT=PATCH`; `ALLOW_EXTRA_BILLING=false` |
| Source commit | `1c1ee900a0b28db5d6be4d25f7ea972280d7d652` (`test(profile): use secure temp dir for initial-loading browser evidence`; GitHub `verified=true`, `reason=valid`; product fix commit `e6d6bcb48186cbb78266d919c95b51ebc449ad75`) |
| PR head | `5545df8d5a6730d9e07d28cbd7f8fb99553efc44` (`release: prepare 2.17.3 release candidate metadata for PR #180`; GitHub `verified=true`, `reason=valid`) |
| Release commit / merge | `7873a8b35cb4330343fc273ad0f76f5fb23fbfda` (`Merge pull request #180 from maynowak/feature/agent-jm-profile-applications-initial-loading-01`; parents `b3b8ab77` + `5545df8d`; tree `42a98c3af506991f40b75430960aeac6e85da995` identical to PR head; GitHub `verified=true`, `reason=valid`) |
| Branch / worktree | Feature branch `feature/agent-jm-profile-applications-initial-loading-01` preserved at `5545df8d`; closure branch `docs/rel-2-17-3-closure` (docs-only) |
| PR | [#180](https://github.com/maynowak/mays-jobsearch/pull/180) — **MERGED** regularly at `2026-12-22T18:26:59Z` (merged by `maynowak`) at exact head `5545df8d`; base `main` updated from `b3b8ab77` to `7873a8b3` |
| Tag / GitHub Release | Annotated SSH-signed tag `v2.17.3` object `f292861929c25ee1f0ee78401d709f52fdefebad` on release commit `7873a8b3` (local `git verify-tag` Good; GitHub `verified=true`, `reason=valid`, `verified_at=2026-12-22T19:01:47Z`); GitHub Release `v2.17.3` id `493373336`, published `2026-12-22T19:01:48Z` (non-draft/non-prerelease), URL `https://github.com/maynowak/mays-jobsearch/releases/tag/v2.17.3` |
| Ledger record | `rel-2026-12-22-2-17-3`: `status: released`, `releaseApproval: approved`, `sourceCommit: 1c1ee900…`, `releaseCommit: 7873a8b35cb4330343fc273ad0f76f5fb23fbfda`, `tag: v2.17.3`, `githubRelease: v2.17.3`, PR #180 PATCH; trace report this file + closure auditlog entry |
| DE/EN release notes | `release-notes/2.17.3.md` (updated to RELEASED in closure) |
| Owner approval | `OWNER_FINAL_RELEASE_APPROVAL=APPROVED_FOR_EXACT_HEAD` for exact head `5545df8d5a6730d9e07d28cbd7f8fb99553efc44`; `PREVIEW_AUTH_QA=NOT_APPLICABLE`, `PRODUCTION_AUTH_QA=REQUIRED_POST_DEPLOY`; `ALLOW_EXTRA_BILLING=false`; documented in PR #180 without head change |
| Commander / Implementer | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214); cost `UNKNOWN` (OpenCode Go included quota); no paid tools/extra billing |

## 1. Release Scope and Governance

- Controlled final release execution for exact owner-approved head `5545df8d`: regular head-locked merge, mandatory Main CodeQL security acceptance on the exact merge SHA, automatic Production deployment verification, visible-browser manual Owner QA login with authenticated RIS loading-state acceptance, signed tag `v2.17.3`, GitHub Release `v2.17.3`, and docs-only lifecycle closure.
- **No new release preparation** (metadata already prepared in `5545df8d`), **no new product changes**, no gate/Consent/Security/Ruleset weakening, no alert dismissals, no Cognito/routing/RIS/allowlist/AWS mutation, no automatic consent, no real application changes, no paid AI calls, no manual Production deployment, no force-push or history rewrite; Remote-MOCEF-Apply remains blocked.
- Pre-merge rollback path documented before merge at `/tmp/opencode/jm-2173-rollback-plan.md`: regular merge only; on post-merge CodeQL/alerts/deployment/live-QA failure STOP before tag/release and revert merge with `-m 1` or prior Production deployment rollback; no data migration required (UI-only change). Rollback was not needed because all gates passed.

## 2. P1/P2 — Product Fix and Regression Evidence (reused)

- **Root cause:** `CompactCareerSummary` could retain the previous `empty`/`ready` state during a repository/identity transition (including provisional session → RIS repository switch) until the effect reset, causing a transient false `0 Bewerbungen`/stale count before loading.
- **Fix:** explicit phases `uninitialized | initial-loading | loaded-empty | loaded-with-data | refreshing | error-unavailable`; synchronous repository/identity ownership; `sourcePending` from `App.tsx` during RIS capability initialization; `data-phase`, `aria-busy`, DE/EN refresh copy, stable card header; no artificial waits, no dependency on unrelated CV/privacy loading states.
- **Targeted regression tests:** `CompactCareerSummary.loadingState.test.tsx` (14 tests) plus neighborhood: **5 files / 44 tests PASS**; extended App/Dashboard/Mocef/ProfileRoute neighborhood: **7 files / 174 tests PASS**; classification gate **87/87 PASS**.
- **Local P1 browser acceptance:** `tests/e2e/jm-profile-applications-initial-loading-01.mjs` **16/16 PASS** across 1440/768/390/320 × DE/EN × empty/data.
- **Build/Consent/Release gates:** `npx tsc -b --pretty false` PASS; `npm run build` PASS; `npm run test:consent-regression` PASS; `npm run release:verify` **6/6 PASS**; `prepare-release` idempotent PASS; `audit:check` PASS; `validate-report-index` PASS; `git diff --check` PASS.
- **Full serial suite (completed earlier on the same product tree):** `npx vitest run --maxWorkers=1` **891.22s** — 361 files PASS / 3 skipped (365); **4346 tests PASS / 5 skipped (4352)**; only failure was generated report-index drift after adding the execution log, fixed by explicit `build-report-index --accept-evidence`, targeted `report-index.test.mjs` **30/30 PASS**; no product change and no unnecessary full-suite repeat.
- **Demo/public preview evidence:** Demo-Mode visible-browser acceptance **8/8** over 1440/768/390/320 × DE/EN (32 synthetic applications, `loaded-with-data`, `aria-busy=false`, applications/MOCEF read-only/Career/CV/preferences/privacy/search smoke, keyboard/focus, 0 overflow, 0 console/page errors, 0 API writes); all documented in `/tmp/opencode/jm-2173-demo-qa-report.md` and `/tmp/jm-2173-demo-qa-H56nOi/results.json`.

## 3. PR #180 Exact-Head CI, Signatures and Previews (reused)

- Exact PR head `5545df8d` and base `main @ b3b8ab77` verified; all PR commits GitHub-verified (`verified=true`, `reason=valid`); final PR metadata: open Draft at pre-merge time, mergeable clean, later Draft removed and merged.
- Exact-head required/affected checks on `5545df8d` **pass**: `CodeQL`; `CodeQL Analysis (javascript-typescript, none)` (run `51122442166`); `Consent regression gate` (run `51122442405`, final ready-for-review run `51135532871` success 1m42s); `PR release classification` (body-update run `51125428724` success 51s; final run `51135525816` success 49s); Vercel Preview Comments; `Vercel – mays-job-matcher`; `Vercel – mays-jobsearch`; `Vercel Deployments – Maymilly`; `Collect deterministic PR artifact evidence` skipped; indexnow skipped.
- Earlier CodeQL HIGH `js/insecure-temporary-file` in the new browser test was remediated in `1c1ee900` via `mkdtemp(join(tmpdir(), …))`; no product code affected and no gate weakening.
- Previews verified at exact head: matcher `https://mays-job-matcher-git-feature-agent-jm-profile-a-ccd501-maymilly.vercel.app` and jobsearch `https://mays-jobsearch-git-feature-agent-jm-profile-app-4b8a84-maymilly.vercel.app`, footer `Version 2.17.3 · preview · feature/agent-jm-profile-applications-initial-loading-01 · 5545df8`, HTTP 200, 0 console/page errors.

## 4. Owner Approval, Draft Removal and Head-Locked Merge

- Owner final release approval documented in PR #180 body at unchanged head `5545df8d`; rollback path documented pre-merge; Draft removed; ready-for-review checks passed on the exact unchanged head.
- Exactly one regular merge via `gh pr merge 180 --merge --match-head-commit 5545df8d5a6730d9e07d28cbd7f8fb99553efc44`.
- Result: PR #180 **MERGED** at `2026-12-22T18:26:59Z`; merge commit `7873a8b35cb4330343fc273ad0f76f5fb23fbfda`; parents exactly `b3b8ab77f798eacacbc5376c3551eaf4fa3a9e73` + `5545df8d5a6730d9e07d28cbd7f8fb99553efc44`; tree `42a98c3af506991f40b75430960aeac6e85da995` identical to PR head; GitHub `verified=true`, `reason=valid`; `origin/main` = `7873a8b3`; feature branch preserved at `5545df8d`.

## 5. Mandatory Main-CodeQL Security Gate and Main Gates — PASSED on exact merge SHA

| Gate | Result |
| --- | --- |
| Main CodeQL workflow | `CodeQL Security Analysis` run `51135997324` **success** on `7873a8b3` (`refs/heads/main`) |
| Completed Main analysis | Analysis id `2465458319`, ref `refs/heads/main`, commit `7873a8b35cb4330343fc273ad0f76f5fb23fbfda`, created `2026-12-22T18:33:29Z`, `results_count: 19`, `rules_count: 201` |
| Open alerts on Main | **19 total = 16 note + 3 warning; 0 HIGH / 0 CRITICAL**; no alerts created after merge (`18:26:59Z` check), baseline 19 accounted for; **0 dismissed**; no alert dismissals or scanner/ruleset weakening |
| Main Consent regression gate | Run `51135998486` **success** |
| Main SEO gates | Run `51135997475` **success** |
| Main IndexNow | Automatic deployment_status run `51136182542` **success**; duplicate run `51136345914` skipped; no manual submission |
| Automatic Production deployments | Both **SUCCESS** on exact merge SHA: `Production – mays-job-matcher` deployment `8767842625` (`https://mays-job-matcher-dh4aivrpz-maymilly.vercel.app`, created `2026-12-22T18:27:51Z`) and `Production – mays-jobsearch` deployment `8767862334` (`https://mays-jobsearch-kzgtdv91b-maymilly.vercel.app`, created `2026-12-22T18:28:37Z`); creator `vercel[bot]`, no manual deployment |
| Production footer/version | `Version 2.17.3 · production · main · 7873a8b` verified on `https://www.mays-job-matcher.app/`, `https://mays-job-matcher.vercel.app/`, `https://mays-jobsearch.vercel.app/` (HTTP 200, 0 console/page errors, 0 API writes) |
| Consent/RIS/Allowlist stability | No Consent/RIS/Allowlist/Cognito/routing mutation; no automatic consent; Remote-MOCEF-Apply remains blocked |

## 6. Authenticated Production QA — RIS Loading States (Owner manual login, read-only)

- Per Owner architecture decision: `PREVIEW_AUTH_QA=NOT_APPLICABLE`, `PRODUCTION_AUTH_QA=REQUIRED_POST_DEPLOY`; manual Owner QA login performed in visible Chrome on Production `https://www.mays-job-matcher.app/profil` (dedicated profile `/tmp/opencode/jm-2173-qa-manual-profile`, CDP `127.0.0.1:9223`); no credentials entered or stored by automation; no automatic consent.
- Authenticated session verified (`user:https://cognito-idp…` sessionStorage with access token/profile; UI `Logout`/`Log out` and `Signed in`; `signedOut=false`); production footer `Version 2.17.3 · production · main · 7873a8b`.
- Read-only live test method: `GET /api/ris/consents` delayed 1300 ms and `GET /api/ris/applications` delayed 1500 ms via client-side route timing; all non-GET/HEAD/OPTIONS `/api/**` requests blocked and counted; DOM observer captured phases/attributes/counts/loading copy/header visibility; matrix **1440/768/390/320 × DE/EN** = **8/8 PASS**.
- Per-case verified result: phases `uninitialized → initial-loading → loaded-empty` (some cases included a second bootstrap `uninitialized → initial-loading`; all stayed loading); `aria-busy=true` during loading; no count cells and no `0`/empty copy before final phase; stable card header visible; final `loaded-empty`, `aria-busy=false`, 7 status rows all `0`, total `0`, empty copy visible; no horizontal overflow (`-15`); 0 console/page errors; **0 API writes**; `GET /api/ris/consents` 200 and `GET /api/ris/applications?limit=50|100` 200 observed; auth remained present; privacy/CV consent still shown as required and unchanged.
- Harness correction (no product change): first run had DE 4/4 PASS and EN 4/4 with all phase/API/DOM assertions correct, but the auth-label predicate only matched `Logout|Abmelden` and missed English `Log out`; read-only diagnostic confirmed EN authenticated; predicate corrected and the four EN cases rerun **4/4 PASS**.
- Evidence: `/tmp/opencode/jm-2173-auth-qa-report.md`; combined JSON `/tmp/opencode/jm-2173-auth-qa-combined.json`; initial DE results `/tmp/opencode/jm-2173-auth-qa-results-initial.json` / `/tmp/opencode/jm-2173-auth-qa-G5TrbO/`; corrected EN results `/tmp/opencode/jm-2173-auth-qa-results-en-corrected.json` / `/tmp/opencode/jm-2173-auth-qa-E7piC4/`; harness `/tmp/opencode/jm-2173-auth-qa.mjs`; screenshots in evidence directories.
- Scope note: live authenticated QA account had 0 applications (`loaded-empty`); `loaded-with-data` was covered by local mocked P1 browser acceptance 16/16 and Demo 32 synthetic applications on the same head. No real applications were created/edited/deleted; no paid AI calls; Remote-MOCEF-Apply remains blocked.

## 7. Signed Tag and GitHub Release

- Annotated SSH-signed tag `v2.17.3` object `f292861929c25ee1f0ee78401d709f52fdefebad` on release commit `7873a8b35cb4330343fc273ad0f76f5fb23fbfda`; tagger `maynowak <nowakbewerbung@gmail.com>`; local `git verify-tag` Good signature; GitHub `verified=true`, `reason=valid`, `verified_at=2026-12-22T19:01:47Z`; pushed once (no force).
- GitHub Release `v2.17.3` id `493373336`, non-draft/non-prerelease, published `2026-12-22T19:01:48Z`, URL `https://github.com/maynowak/mays-jobsearch/releases/tag/v2.17.3`, title `v2.17.3 — Profile Overview Application Summary Initial Loading (PATCH)`, body 7843 chars from final DE/EN notes.

## 8. Lifecycle Closure and Gates

- Docs-only closure branch `docs/rel-2-17-3-closure` from `main @ 7873a8b3`; only docs/release-management/auditlog/report/release-notes changed (no product/API/public/version/security/ruleset/dependency/Consent/Allowlist changes; version remains `2.17.3`).
- Lifecycle reconciliation evidence checked and scoped plan generated for `rel-2026-12-22-2-17-3` (plan hash `1e5346572e90dfd9448cceb2f7e861f7c2f76d4e7f6a268fea6814046f8addad`, expected HEAD `7873a8b3`, no blocked changes); APPLY under explicit Owner approval updated ledger fields `status: released`, `releaseApproval: approved`, `releaseCommit`, `tag`, `githubRelease`; note/trace updated to release truth.
- Closure updates: `docs/release-management/RELEASES.json`; `docs/CHANGELOG.md`; `release-notes/2.17.3.md`; this report; `docs/AI_AUDITLOG.md` closure entry; regenerated `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.json`, `REPORT_INDEX.md`, `SHA_EVIDENCE.json`.
- Closure verification: run on the docs-only closure branch before commit — `node scripts/audit-index.mjs` and `build-report-index.mjs --write --accept-evidence` for doc/evidence sync; `npm run build`; `npm run release:verify` **6/6 PASS**; `npm run audit:check` **PASS**; `validate-report-index.mjs` **PASS**; targeted `report-index.test.mjs` **30/30 PASS**; `git diff --check` **PASS**; final closure merge and R11 `release.status COMPLETE / NONE` recorded in the final Commander report. After closure merge, automatic Main checks/deployments on the closure merge SHA are verified before final stop.

## DID / DONE / OPEN / BLOCKED

- **DID:** Reused exact-head/product/review evidence; confirmed exact head/base/signatures; documented rollback path pre-merge; documented Owner final approval; removed Draft; merged PR #180 head-locked; verified Main CodeQL analysis/alerts (19 open, 0 HIGH/CRITICAL, 0 dismissed); verified Main Consent/SEO/IndexNow and both automatic Production deployments/footers; opened visible browser, waited for manual Owner QA login, verified authenticated RIS loading states 8/8 PASS read-only; created/pushed signed tag `v2.17.3`; published GitHub Release `v2.17.3`; applied docs-only ledger lifecycle closure with indexes/report/notes/auditlog.
- **DONE:** Release 2.17.3 published; authenticated Production QA PASS; Main security/Production verified; ledger released/approved bound to release commit/tag/GitHub Release; historical feature branch preserved; docs-only closure ready for merge and final R11.
- **OPEN:** Final closure PR merge, post-closure Main checks/automatic Production deployments on the closure merge SHA and R11 `release.status COMPLETE / NONE` (recorded in the final Commander handoff); known non-blocking follow-ups (legacy harness/test-drift findings, authenticated live `loaded-with-data` not exercised because QA account had 0 applications but covered locally/demo, Workspace signing preflight follow-up, no blanket risk acceptance).
- **BLOCKED:** No further product changes; no ruleset/scanner weakening; no alert dismissals; no Consent/RIS/Allowlist/AWS/Cognito mutation; no Remote-MOCEF-Apply enablement; no force-push/history rewrite; no manual Production deployment.
