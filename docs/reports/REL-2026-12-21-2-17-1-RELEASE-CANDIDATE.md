# REL-2026-12-21-2-17-1 — Release Candidate 2.17.1 (PATCH; PR #175) & UX-06 Profile Navigation Scroll Reset

| Field | Value |
| --- | --- |
| Release ID | `rel-2026-12-21-2-17-1` |
| Status | **RELEASE CANDIDATE 2.17.1 PREPARED — OWNER RELEASE APPROVAL PENDING — PR #175 Draft — NO MAIN MERGE / NO TAG / NO GITHUB RELEASE / NO PRODUCTION DEPLOYMENT** |
| Version / impact | `2.17.1` (PATCH); Base `2.17.0`; `TARGET_VERSION=2.17.1`, `RELEASE_IMPACT=PATCH` |
| Source commit | `3484c1f375d6549995887645ee77a6365245ac24` (`fix(profile): align workspace top on main navigation change`, signed `G`; parent `c0cea342` UX-05 docs closure) |
| PR / branch | PR #175 `feature/jm-mocef-real-world-roundtrip-01` (OPEN/Draft; existing PR reused); base `main` `75606740e528e5ba16b4533fe35e2df4df23efb1`; no main merge |
| Ledger incident | Prepared record with `status: prepared`, `releaseApproval: pending`, no `releaseCommit`/`tag`/`githubRelease` |
| Commander model | `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214); Implementer subagent same model; Independent Reviewer/Nemo `opencode-go/claude-haiku-5-5`; cost `UNKNOWN`, `ALLOW_EXTRA_BILLING=false` |

## 1. Release Preparation Scope

Controlled PATCH release preparation for PR #175, reusing the existing Draft PR and branch:

- `package.json` version `2.17.1`; `package-lock.json` `version` and `packages[""].version` both `2.17.1` (no dependency changes).
- `docs/CHANGELOG.md` new top entry `2026-12-21 — Release 2.17.1` with explicit **PR #175 (PATCH)** coverage; release line notes Draft / Owner approval pending.
- `docs/release-management/RELEASES.json`: appended `rel-2026-12-21-2-17-1`, `baseVersion: 2.17.0`, `version: 2.17.1`, `impact: PATCH`, `sourceCommit: 3484c1f375d6549995887645ee77a6365245ac24`, PR #175 PATCH, `status: prepared`, `releaseApproval: pending`, trace report + auditlog; no releaseCommit/tag/GitHub Release.
- No version tag, GitHub Release, main merge, Ready-for-Review transition, Production deployment, manual preview, AWS/RIS/Cognito/Allowlist mutation, or Remote-MOCEF-Apply enablement.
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
| Exact-HEAD CI / Security / Preview | `PENDING_PUSH_CI` — one controlled non-force push to existing PR #175 planned after this release checkpoint; automatic previews only, no manual preview; exact-head evidence added in final local closure |

## 4. Open / Known Items (transparent, not suppressed)

- **Owner final release approval pending**; PR #175 remains Draft; no main merge, Ready-for-Review, tag, GitHub Release, Production deployment, or manual preview in this preparation.
- PR #175 release classification becomes complete with changelog `#175`; exact-head CI/security gates to be verified after the controlled push.
- UX-06 non-blocking notes above (pre-existing main-menu dirty-guard behavior/follow-up; DemoBanner comment/dead CSS; test nuance; popstate/expanded-mode notes; visual LOW/info).
- Pre-existing: A04 original file `MISSING`; G3 duplicate-by-job/idempotency and G2/G5–G8 separately open; Remote-MOCEF-Apply blocked; no Production live acceptance of integrated MOCEF changes; B19 headless multi-download event cap, B29 deployed-bundle/contract note; no blanket risk acceptance.
- `ALLOW_EXTRA_BILLING=false`; cost UNKNOWN; no manual deployment or production mutation.

**RELEASE CANDIDATE 2.17.1 PREPARED — STOP FOR FINAL OWNER RELEASE APPROVAL.**
