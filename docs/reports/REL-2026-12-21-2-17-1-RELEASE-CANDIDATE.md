# REL-2026-12-21-2-17-1 — Release Candidate 2.17.1 (PATCH; PR #175) & UX-06 Profile Navigation Scroll Reset

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-21-2-17-1` |
| Status | **RELEASED — PR #175 REGULARLY MERGED — SIGNED TAG v2.17.1 — GITHUB RELEASE PUBLISHED — PRODUCTION VERIFIED — LIFECYCLE CLOSURE IN CONTROLLED DOCS-ONLY PR** |
| Version / impact | `2.17.1` (PATCH); Base `2.17.0`; `TARGET_VERSION=2.17.1`, `RELEASE_IMPACT=PATCH` |
| Source commit | `3484c1f375d6549995887645ee77a6365245ac24` (`fix(profile): align workspace top on main navigation change`, signed `G`; parent `c0cea342` UX-05 docs closure) |
| Release commit | `cad80dee350b3e1a3ddff986cc05c0731feadc91` (`Release 2.17.1 (#175)`, parents `75606740` + `8fbd5ce5`, GitHub PGP signature verified/valid; tree identical to PR head) |
| PR / branch | PR #175 **MERGED** regularly at exact head `8fbd5ce53d318364ffe7151e1e77cf6232ef7d50`; base `main` now `cad80dee350b3e1a3ddff986cc05c0731feadc91`; branch `feature/jm-mocef-real-world-roundtrip-01` preserved at `8fbd5ce5` |
| Tag / GitHub Release | `v2.17.1` annotated SSH-signed tag object `cec2241bf860068288062f9f0288fdb1a3892e65` on release commit (GitHub verified/valid); GitHub Release `v2.17.1` published `2026-12-21T13:24:35Z` (id `RE_kwDOT3e7cc4dR-Wn`, non-draft/non-prerelease) |
| Ledger incident | Released/approved record in closure PR: `status: released`, `releaseApproval: approved`, `releaseCommit: cad80dee...`, `tag: v2.17.1`, `githubRelease: v2.17.1`; trace bound to closure auditlog entry |
| Commander model | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214); Implementer subagent same model; Independent Reviewer/Nemo `opencode-go/claude-haiku-5-5`; cost `UNKNOWN`, `ALLOW_EXTRA_BILLING=false` |

## 1. Release Preparation Scope

Controlled PATCH release preparation for PR #175, reusing the existing Draft PR and branch:

- `package.json` version `2.17.1`; `package-lock.json` `version` and `packages[""].version` both `2.17.1` (no dependency changes).
- `docs/CHANGELOG.md` new top entry `2026-12-21 — Release 2.17.1` with explicit **PR #175 (PATCH)** coverage; initial preparation line noted Draft/Owner approval pending; closure updates the truth state to regularly merged, tag `v2.17.1`, GitHub Release published (see §6).
- `docs/release-management/RELEASES.json`: appended `rel-2026-12-21-2-17-1`, `baseVersion: 2.17.0`, `version: 2.17.1`, `impact: PATCH`, `sourceCommit: 3484c1f375d6549995887645ee77a6365245ac24`, PR #175 PATCH; prepared/pending in preparation phase; closure PR updates to `released`/`approved` with releaseCommit/tag/GitHub Release (see §6).
- Preparation phase performed no tag, GitHub Release, main merge, Ready-for-Review transition, Production deployment, manual preview, AWS/RIS/Cognito/Allowlist mutation, or Remote-MOCEF-Apply enablement; controlled release execution is documented in §6.
- Dry-run of `prepare-release` confirmed: current `2.17.0`, PR #175 PATCH, aggregate PATCH, next `2.17.1`, footer hypothetical identity `2.17.1 · development · feature/jm-mocef-real-world-roundtrip-01 · 3484c1f`, trace report this file and auditlog trace line.
- `check-version-consistency` and `check-build-metadata` PASS after metadata edits (package/lock synchronized, changelog ordering valid, dynamic build metadata 2.17.1 / sha 3484c1f).

## 2. UX-06 Profile Navigation Scroll Reset (Product Change)

Requirement: on a real main-menu change in the profile (Übersicht, Mein Profil, Lebenslauf, Bewerbungen, Job-Präferenzen, Einstellungen), the newly selected workspace must start at the top under the sticky header; no scroll reset for ordinary re-renders/filter/import/accordion; internal navigation and dirty guards preserved.

### Implementation (`3484c1f3`)

- `src/components/DashboardV2.tsx`: `selectSection(nextId, { alignWorkspaceTop? })` bumps a `workspaceScrollNonce` only on an actual explicit main navigation change (`next !== activeId`, default align top true). A `useEffect([workspaceScrollNonce])` measures `main#dashboard-v2-workspace-main` after render and calls `window.scrollTo({ top: max(0, round(mainDocTop - offset)), behavior: 'auto' })`.
- Offset: `max(scrollPaddingTop, navbar + 12)`; `navbar` from `--navbar-height` (fallback 74); in-flow demo banner intentionally not added (CSS `.demo-banner` is `position: relative`, does not cover headers); effective Desktop 86 px (navbar 74 + 12), Tablet/Mobile 84 px (navbar 72 + 12).
- Initial mount and same active menu item do not trigger; parent re-renders/help/filter/accordion/file import do not trigger. `CompactCareerSummary` career/status handoffs opt out (`alignWorkspaceTop: false`) to keep internal jump targets. `openPrivacy`, `openMocefWorkspace`, popstate, route state, and existing dirty guards are unchanged.
- `src/components/DashboardV2.navigationScroll.test.tsx`: 18 tests covering all six menu items, fallback variables, zero-clamp, scroll-padding minimum, no scroll on active/initial/rerender/help, mobile select, expanded navigation, keyboard semantics, CompactCareerSummary opt-out, filter/detail local state.

### Verification Evidence

- Focused tests: **18/18 new tests**; 168/168 focused/related before offset refinement (9 files), 29/29 near regressions, after offset refinement **125/125** (5 files); `npm run build` PASS (`tsc -b && vite build`, exit 0; existing chunk-size warning only).
- Real Chromium browser QA (local Vite, synthetic demo data, safe `/api/**` mocks): **28/28 PASS, 0 API/RIS writes, 0 Page-Errors** (`/tmp/opencode/ux06-browser-qa2.log`, `/tmp/opencode/jm-mocef-import-ux-06-browser/browser-qa-results.json`):
  - Desktop 1440 all six menu items from deep scroll (`pre` up to 4947): `scrollY=383`, `main.top=86`, expected offset 86, visible sticky bottom 74, `hiddenHeadings=[]`; active item correct.
  - Keyboard Enter on Übersicht and Space on Mein Profil: `main.top=86`, no hidden headings.
  - Same active item from deep scroll: no scroll reset (`4947 → 4947`).
  - Tablet 768 Einstellungen: `main.top=84`, sticky bottom 72, no hidden headings.
  - Mobile 390 Einstellungen/Bewerbungen via select: `main.top=84`, sticky bottom 71–72, no hidden headings, no horizontal overflow (`390/390`); mobile list → detail → back and mobile dots preserved.
  - N05 internal: desktop dots list scroll changes (`0 → 797/984`) without page reset; pager next changes detail `Demo Software Engineer → Demo Frontend Developer`; MOCEF/Career area jumps target top 82/168 and visible; internal jump tests pass.
  - N06 no reset: filter change, help toggle, MOCEF/accordion open (`open=true`) each `window.scrollTo` call count 0 with scroll preserved at 1000; file import preview final `scrollY=1000`, only dialog scroll-lock restore `scrollTo(0,1000)`, no top-0 reset; 28/28 checks in UX-06 Browser-QA log.
- Visual evidence corrected after Nemo initial evidence-block: **10 current screenshots** in `/tmp/opencode/jm-mocef-import-ux-06-browser/screenshots/` (Desktop all six, Tablet Settings, Mobile Settings/Overview/Applications) + `screenshot-metrics.json` (all `mainTop=expectedOffset`, `hiddenHeadings=[]`). Nemo re-review **PASS-WITH-NOTES**, no visual blocker.

### Independent Review / Nemo & Transparent LOW Notes

- **Reviewer-01 (`opencode-go/claude-haiku-5-5`, read-only): PASS-WITH-NOTES**, no code blocker. Confirmed nonce/effect and opt-out paths; dirty-guard medium evidence note clarified: `selectSection` had no dirty check already before UX-06 (`git show c0cea342:src/components/DashboardV2.tsx` identical control flow), existing K16/own-letter/openRequest dirty-guard tests remain untouched/pass; main-menu-level dirty guard is a pre-existing behavior note/follow-up, not introduced by UX-06. LOW: pre-existing DemoBanner comment/dead CSS rule outside scope; “smaller” scroll-padding test does not independently prove max (300 px test does); popstate intentionally no top alignment; expanded mode unit-tested not separately browser-run.
- **Nemo Visual (`opencode-go/claude-haiku-5-5`, read-only): PASS-WITH-NOTES** after corrected screenshots. All 10 states show workspace directly under sticky header, no hidden headings/overflow/layout break. LOW/info: desktop applications has extra toolbar row (`Arbeitsbereich erweitern`) before card (~64 px lower; main itself at 86 px); mobile ↑ button tangentially touches card edge; in-flow demo banner thin strip visible; tablet hamburger near edge. No blocker.
- No scope expansion; existing MOCEF/Consent/Workflow/Repository/Storage files untouched by UX-06; no new persistence or security relaxation.

## 3. Final Gates

| Gate | Result |
| --- | --- |
| Full serial suite (final candidate code) | **PASS — 360 test files passed / 3 skipped (363); 4323 tests passed / 5 skipped (4328); 0 failures; 697.61 s** (`npm test -- --maxWorkers=1`). First run had one transient existing `ExchangeImportFlow.test.tsx:118` Escape-timing failure; isolated repeat 3/3 PASS (14/14 each) and clean full rerun PASS. |
| Build (final candidate 2.17.1) | **PASS** (`npm run build` / `tsc -b && vite build`, exit 0; footer/build 2.17.1; existing chunk-size warning only) |
| Consent regression gate (unchanged) | **PASS** (`npm run test:consent-regression`, exit 0): 26 files / 267 tests, 20 R-IDs / 67 markers, 6 Playwright scenarios / 148 checks, 0 failures (after stopping the local UX-06 Vite dev server; no code/test changes) |
| MOCEF regression/related tests | Included in full suite; focused UX-06/related 18 new tests, 168/168 and 29/29, post-refinement 125/125 PASS (ApplicationsSection/MocefImportUx03/UX-04/Session/ExchangeImportFlow) |
| Release consistency / metadata / readiness / references / SEO | **PASS** (`release:verify` 6/6: version consistency, build metadata, release readiness, report index, reference integrity, SEO build artifacts; `2.17.0`→`2.17.1` candidate fields synchronized; `prepared`/`pending` ledger valid) |
| Audit / report index / `git diff --check` | **PASS** — `report-index.test.mjs` 30/30 after final index write; audit 877 entries / 824 linked / 0 orphans / 0 new findings; diff check exit 0 |
| Exact-HEAD CI / Security / Preview | **PASS** — Exact HEAD `8fbd5ce53d318364ffe7151e1e77cf6232ef7d50`: Consent regression gate PASS (1m21s), CodeQL Analysis PASS (7m19s), CodeQL PASS, PR release classification PASS (re-run after final body update 1m29s), both Vercel previews READY/SUCCESS, Vercel Preview Comments PASS; GHAS 0 alerts on PR head (19 main baseline), 0 Dependabot, Secret Scanning unchanged disabled; auto previews footer exact; deployed preview smoke 7/7 PASS; Production unchanged — see section 4. |

## 4. Exact-HEAD CI, Security & Preview Evidence

| Check | Result |
| --- | --- |
| Remote release checkpoint | `8fbd5ce53d318364ffe7151e1e77cf6232ef7d50` on `feature/jm-mocef-real-world-roundtrip-01`; signed `G`; parent `3484c1f375d6549995887645ee77a6365245ac24`; one controlled non-force push `a89a75fe..8fbd5ce5` (plus local closure commits `c0cea342` UX-05 docs and `3484c1f3` UX-06 product fix in chain); existing PR #175 `OPEN/Draft`, `mergeable CLEAN`, base `main` unchanged `75606740`; no new PR |
| PR body | Updated via REST PATCH with final release-candidate evidence, Task ID `JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F-IMPORT-UX-06`, report `docs/reports/REL-2026-12-21-2-17-1-RELEASE-CANDIDATE.md`, PATCH/pending classification; `PR release classification` PASS after body update (run `50806394380`, 1m29s); original push run `50804817539` PASS 41s |
| GitHub Actions Exact HEAD | `Consent regression gate` **PASS** run `50804818075` job `156787768708` 1m21s; `CodeQL Security Analysis` **PASS** run `50804817581` job `156787767750` 7m19s; `CodeQL` check `156791958730` PASS; `PR Artifacts Evidence`/`IndexNow` skipped as expected |
| Vercel statuses | `Vercel – mays-jobsearch` **SUCCESS** (`dpl_4MsZu5fjUF4X5TpMcAp9FjnjrB3G`, GitHub Deployment `8727074589`, env `Preview – mays-jobsearch`); `Vercel – mays-job-matcher` **SUCCESS** (`dpl_DqLh7TsT7etqSU5b4fccvYe2a1hr`, GitHub Deployment `8727076266`, env `Preview – mays-job-matcher`); `Vercel Deployments – Maymilly`/`Vercel Preview Comments` PASS; no manual preview/deployment |
| Preview URLs & footer | Jobsearch `https://mays-jobsearch-git-feature-jm-mocef-real-world-9726a7-maymilly.vercel.app`; Matcher `https://mays-job-matcher-git-feature-jm-mocef-real-worl-b1af79-maymilly.vercel.app`; real browser footer on both: **`Version 2.17.1 · preview · feature/jm-mocef-real-world-roundtrip-01 · 8fbd5ce`** |
| Deployed Preview smoke (`/tmp/opencode/ux06-deployed-smoke.log`, `/tmp/opencode/jm-mocef-import-ux-06-browser/deployed-smoke-results.json`) | **7/7 PASS, 0 API/RIS-writes, 0 Page-Errors**: Jobsearch/Matcher footers exact; Desktop deep scroll → Einstellungen `mainTop=86` (expected 86, sticky 74, hidden 0); next switch Bewerbungen `mainTop=86`; Mobile deep scroll → Einstellungen `mainTop=84` (expected 84, active `settings`); Production unchanged footer `Version 2.17.0 · production · main · 7560674` |
| GHAS / Security | 19 open baseline code-scanning alerts on `main` (16 note/3 warning), **0 on PR head `refs/pull/175/head`**; 0 open Dependabot alerts; Secret Scanning unchanged disabled; Ruleset `main-production-protection` (`28338835`) unchanged; no new blocking findings |
| Production unchanged | `origin/main` remains `75606740`; only two Preview deployments exist for `8fbd5ce5`; no Production deployment for the release commit; Production `https://mays-jobsearch.vercel.app/` footer unchanged `Version 2.17.0 · production · main · 7560674` |

## 5. Open / Known Items (transparent, not suppressed)

- **Owner final release approval granted** for exact head `8fbd5ce53d318364ffe7151e1e77cf6232ef7d50` / main `75606740`; controlled release executed through head-locked merge, automatic Production deployments, signed tag `v2.17.1`, GitHub Release and docs-only lifecycle closure. `OWNER_RISK_ACCEPTANCE`: **no blanket risk acceptance**; known non-blocking UX/evidence notes remain documented; open security contracts remain separate; Remote-MOCEF-Apply remains blocked.
- UX-06 non-blocking notes above (pre-existing main-menu dirty-guard behavior/follow-up; DemoBanner comment/dead CSS; test nuance; popstate/expanded-mode notes; visual LOW/info).
- Pre-existing: A04 original file `MISSING`; G3 duplicate-by-job/idempotency and G2/G5–G8 separately open; Remote-MOCEF-Apply blocked; no Production live acceptance of integrated MOCEF changes; B19 headless multi-download event cap, B29 deployed-bundle/contract note; no blanket risk acceptance.
- `ALLOW_EXTRA_BILLING=false`; cost UNKNOWN; no manual deployment or AWS/RIS/Cognito/Allowlist mutation.

## 6. Final Production Release Execution & Lifecycle Closure

- **Owner authorization & PR #175:** `OWNER_FINAL_RELEASE_APPROVAL=APPROVED_FOR_EXACT_HEAD_8fbd5ce53d318364ffe7151e1e77cf6232ef7d50` documented in PR #175 body without changing head; `OWNER_RISK_ACCEPTANCE`: no blanket risk acceptance; known non-blocking notes remain, open security contracts separate, Remote-MOCEF-Apply blocked. Body-edit `Release classification` run `50807464878` **success** (41s); Draft cleared (`isDraft=false`, 13:08:50Z); required checks on exact head re-confirmed (Consent regression gate ready_for_review run `50807652417` success 1m37s; CodeQL/CodeQL Analysis/PR classification success).
- **Head-locked merge:** exactly one regular merge via GitHub API with `sha=8fbd5ce53d318364ffe7151e1e77cf6232ef7d50`, `merge_method=merge`; merged `2026-12-21T13:14:16Z` by `maynowak`; PR #175 state **MERGED**; merge commit **`cad80dee350b3e1a3ddff986cc05c0731feadc91`**; parents exactly old main `75606740e528e5ba16b4533fe35e2df4df23efb1` + PR head `8fbd5ce53d318364ffe7151e1e77cf6232ef7d50`; tree `27aae3719f3e39193ccd5063dfb9f31a669b23c4` identical to PR head; GitHub PGP verification `verified=true`, `reason=valid`; feature branch preserved at `8fbd5ce5`.
- **Main CI on release commit `cad80dee`:** `CodeQL Security Analysis` run `50808644978` **success** (13:22:32Z); `Consent regression gate` run `50808644946` **success** (13:16:15Z); `SEO gates` run `50808644826` **success** (13:15:15Z, `SEO build artifacts` success); `indexnow` automatic deployment_status run `50809051334` **success** (13:17:03Z; no manual submission, indexing remains `NOT_VERIFIED`).
- **Automatic Production deployments on `cad80dee`:** both GitHub/Vercel statuses **SUCCESS** — `Production – mays-jobsearch`: GitHub Deployment `8727575682` (13:15:25Z), Vercel deployment `CrjqfptBGqVtsAppnH8RvqwCX9k5`, deployment URL `https://mays-jobsearch-ok3guzqmu-maymilly.vercel.app`; `Production – mays-job-matcher`: GitHub Deployment `8727602097` (13:16:27Z), Vercel deployment `4EMhefMwujRwLowfPCxtSHvVqLTo`, deployment URL `https://mays-job-matcher-1jjy52eng-maymilly.vercel.app`; no manual deployment.
- **Production verification (live):** `node scripts/seo/validate-production.mjs --sha cad80dee... --also https://mays-jobsearch.vercel.app/` **PASS** (canonical host + also host, 19 sitemap URLs, deployed build SHA); real-browser production check **7/7 PASS, 0 API-writes, 0 Page-Errors** (`/tmp/opencode/ux061-prod-verify.log`, `/tmp/opencode/jm-release-2-17-1/production-verification-results.json`): footer `Version 2.17.1 · production · main · cad80de` on `https://www.mays-job-matcher.app/`, `https://mays-jobsearch.vercel.app/`, `https://mays-job-matcher.vercel.app/`; UX-06 deep scroll → Einstellungen `mainTop=86` Desktop / `84` Mobile; 10 core public routes HTTP 200; `/profil` `noindex,nofollow`.
- **Signed tag & GitHub Release:** annotated SSH-signed tag **`v2.17.1`** object `cec2241bf860068288062f9f0288fdb1a3892e65` on release commit `cad80dee350b3e1a3ddff986cc05c0731feadc91`; local `verify-tag` Good signature, GitHub `verification.verified=true/valid`; pushed once. GitHub Release **`v2.17.1`** id `RE_kwDOT3e7cc4dR-Wn`, non-draft/non-prerelease, published `2026-12-21T13:24:35Z`, URL `https://github.com/maynowak/mays-jobsearch/releases/tag/v2.17.1` (body 5539 chars).
- **Lifecycle closure (docs-only PR):** branch `docs/rel-2-17-1-closure` from `cad80dee`; updates ledger `rel-2026-12-21-2-17-1` to `status: released`, `releaseApproval: approved`, `releaseCommit`, `tag`, `githubRelease`; changelog truth line; report/auditlog; derived indexes only. No product/API/public/version/security/ruleset/dependency/allowlist changes. Final Main/closure-Production acceptance after the closure PR merge is recorded in the final Commander handoff.

**RELEASED — PRODUCTION VERIFIED — LIFECYCLE CLOSURE IN CONTROLLED DOCS-ONLY PR.**
