# JM-CAREER-DASHBOARD-ANALYTICS-01L — Applications Cockpit: Markdown File Selection, Dirty Protection, Independent List/Edit Mask, Mobile List-Detail Navigation, Premium Navigation Dots & 1000-Application Stress

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-CAREER-DASHBOARD-ANALYTICS-01L` |
| Subtask ID | `P0 Resume/Checkpoint + WG-1 Markdown/Dirty + WG-2 Applications Cockpit + Test-Developer 1000 Harness + Corrections + Independent Review/Nemo + QA + Preview` |
| Work branch | `feature/jm-career-dashboard-analytics-01` |
| Worktree | `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-career-dashboard-analytics-01` |
| Base commit | Local `e1e47c7526a49f0e806164f1f54c3bb5f2266c6f` (signed 01K local addendum); prior remote feature `bb5a648b2ad69cc8dbb1ad6076f7780997d44d8f`; final pushed 01L commit `364cfb4f2cb159e74809401d609d3dce3bcb28e7`; `origin/main` unchanged `a39111df16fb9807e294957393fa2de7aa39e4b7`; version `2.15.1` |
| Agent role | Commander with native unmanaged `frontend-developer`, `test-developer`, `reviewer-01`, `visual-reviewer` workgroups |
| Actual model | Commander/implementers `opencode-go/deepseek-v4.1-flash`; independent reviewer/Nemo `opencode-go/claude-haiku-5-5` (no fallback triggered) |
| Session / run ID | Commander `UNKNOWN`; WG-1 `ses_d776c7e03ffeVS7emPCmNG46i0`; WG-2 `ses_d776c7dfaffeT5C03FeJ0Wj6Pu`; list-flex correction `ses_d7756282dffetV6cqI33uwPmDf`; 1000 harness `ses_d7758eb3affeRthG4srWGnckPh`; correction 2 `ses_d7748915dffeKsXNIqrEmoGK0N`; reviewer-01 `ses_d774c3cd8ffePGTWQXARN17hua` + follow-up `ses_d7733b141ffeRujsB2pJRRdAWL`; Nemo `ses_d774c3cccffe2AANBWz3Fs5SN7` + follow-up `ses_d7733b138ffeX5qu6TZXV5j3FE` |
| Execution mode | `NATIVE_UNMANAGED` |
| Cost status | `UNKNOWN — OpenCode Go included-quota models only; ALLOW_EXTRA_BILLING=false and --allow-extra-billing never passed` |
| Review verdict | `PASS-WITH-NOTES` (reviewer-01 PASS-WITH-NOTES + follow-up confirmed M1–M4; Nemo CONDITIONAL → follow-up PASS-WITH-NOTES; no CRITICAL/HIGH) |
| Checkpoint and resume point | signed `364cfb4f2cb159e74809401d609d3dce3bcb28e7` pushed exactly once; two automatic Vercel previews READY; live preview smoke 11/11 PASS; local post-push addendum only (not pushed); resume at owner browser acceptance |

## Test evidence

| # | Command | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `npm run build` (final corrected code, `tsc -b` + Vite) | `0` | PASS — build succeeded |
| 2 | Focused 01L correction/regression set (`ApplicationsCockpit01L`, `ApplicationsSection.test/openRequest/demo`, `ApplicationCard.test`, `MarkdownExchange01L`, `MocefExchangeWorkspace.test/exchange`, `CareerContextExchange.test`, `ApplicationsSection.stress`, `--maxWorkers=1`) | `0` | PASS — 10 files, 119 tests |
| 3 | Earlier consolidated focused 01L set (19 files incl. MOCEF privacy/exchange/inflight/export, workspace contracts, navigation) | `0` | PASS — 19 files, 165 tests |
| 4 | Full product suite `npx vitest run --maxWorkers=1` (final code) | `0` | PASS — 337 files passed, 3 skipped (340); 3982 tests passed, 5 skipped (3987); 575.73 s |
| 5 | Browser QA `qa-01l.cjs` final (`qa-01l-final2.log`) | `0` | PASS — 35/35 checks: desktop internal list scroll, selection/reveal/highlight, edit mask portal/Escape/Tab/focus/footer height, dirty close guard save/discard/continue, real mobile scroll restore, mobile panes/back/44px, premium dots keyboard, full-screen mobile edit mask, MOCEF file select/preview/replace/close dirty guards, hidden native input + 44px custom button, Career Context file/dirty reset, 01K regression, 0 writes/errors |
| 6 | Width/theme/AUTO/auth matrix (`qa-matrix-01l.cjs`, `qa-matrix-01l-final.log`) | `0` | PASS — 40/40 checks: 320/390/430/768/1440/1920 geometry, list row heights=buttons/no overlap, internal scroll, mobile list/detail + back, edit mask geometry, four themes + AUTO light/dark, auth harness layout/edit mask, 0 overflow/writes/errors |
| 7 | 01K regression browser suite (`qa-01k.cjs`, `qa-01k-regression.log`) | `0` | PASS — 45/45 checks (sections, data quality, sources, deadlines, popup lifecycle, selection, jump nav, themes, banner, reduced motion) |
| 8 | 1000-application browser stress harness (`node tests/e2e/jm-career-cockpit-01l-stress.mjs`, `stress-final.log`) | `0` | PASS — 35/35 checks: 1000 cards, 7 statuses (143×6 + 142 withdrawn), 100 follow-ups / 75 action items, list `scrollHeight 147495/clientHeight 680`, select #504 changes list scrollTop `0→73045` with `window.scrollY 30811→30811`, filter rejected 143 → all 1000 + selection/focus restored, edit mask open/close/focus, mobile list→detail→back, no overflow/errors/API/external requests |
| 9 | `git diff --check` | `0` | PASS — no whitespace errors |
| 10 | Independent code review (`reviewer-01`, `opencode-go/claude-haiku-5-5`) | n/a | PASS-WITH-NOTES — initial no CRITICAL/HIGH (5 MEDIUM, LOWs); follow-up confirmed M1–M4 fixed; M5 virtualization accepted residual |
| 11 | Nemo visual review (`visual-reviewer`, `opencode-go/claude-haiku-5-5`) | n/a | initial CONDITIONAL (visual fixes/evidence gaps) → follow-up PASS-WITH-NOTES (file inputs/rows/footer/mobile/dark/AUTO/1000 evidence; residual low notes) |
| 12 | `audit:check`, Report-Index, `release:check`/`references`/`metadata`/`readiness`/`verify` | `0` | PASS — `audit:check`: entries 833, entries with report 785, linked reports 788, 0 orphan/new findings; Report-Index 30/30 tests, drift none; release checks 6/6 green; `git diff --check` PASS |
| 13 | Controlled non-force push `git push origin feature/jm-career-dashboard-analytics-01` | `0` | PASS — once; remote `bb5a648b..364cfb4f`; remote HEAD `364cfb4f2cb159e74809401d609d3dce3bcb28e7`; `origin/main` unchanged `a39111df` |
| 14 | GitHub commit statuses + automatic Vercel deployments for `364cfb4f` | n/a | PASS — combined `success`; `mays-jobsearch` `dpl_9PsoXBfhU7xxWvACXs8vNt91xBNk` READY `mays-jobsearch-mg0dzfcpd-maymilly.vercel.app`; `mays-job-matcher` `dpl_CiAC5a767d2k9DbdmVeHPKWmoDve` READY `mays-job-matcher-n5w4atup7-maymilly.vercel.app`; metadata SHA exact `364cfb4f2cb159e74809401d609d3dce3bcb28e7` |
| 15 | Live preview smoke `preview-smoke-01l.cjs` (`preview-smoke-01l.log`) | `0` | PASS — 11/11 checks on public demo preview: footer `2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 364cfb4`; overview/banner/MOCEF; list internal scroll 4660/680, 32 cards, rows=buttons, page scroll unchanged; edit mask portal/dialog/scroll/focus/footer 44/44; clean Escape; MOCEF file select/preview with hidden native input/44px button; Career Context file select/styled row; mobile list/dots/detail/back restores scroll 160→160 + focus; 0 API/RIS writes/page errors |

## Final Pre-Push Gate Results

- Build (`npm run build`): PASS.
- Full suite: 337 files passed / 3 skipped; 3982 tests passed / 5 skipped.
- Browser QA: 35/35; matrix 40/40; 01K regression 45/45; 1000-app stress 35/35.
- `npm run audit:index` / `audit:check`: entries 833, entries with report 785, linked reports 788, 0 orphans/known/new findings.
- Report-Index: 788 top-level / 4 nested / 1335 assets; validation PASS (regressions=0, historical exceptions=12, unclassified=53); `report-index.test.mjs` 30/30; read-only drift none.
- `release:check`, `release:references`, `release:metadata`, `release:readiness`, `release:verify` 6/6: PASS.
- `git diff --check`: PASS.

## Mandatory audit points

### 1. current status

`VERCEL PREVIEW READY — PUBLIC DEMO VERIFIED — 01L FEATURES VERIFIED — OWNER BROWSER ACCEPTANCE PENDING — MAIN/VERSION 2.15.1 UNCHANGED`

### 2. audit date/time

`2026-12-18 12:20 UTC` (post-push preview addendum recorded locally; no second push).

### 3. current Git branch and HEAD

`feature/jm-career-dashboard-analytics-01` final pushed HEAD `364cfb4f2cb159e74809401d609d3dce3bcb28e7` (signed, `%G?=G`; includes preserved 01K local addendum `e1e47c75`); `origin/main` unchanged `a39111df16fb9807e294957393fa2de7aa39e4b7`; local post-push addendum commit not pushed. No main change, no force push.

### 4. audit scope

In scope: P0 resume/checkpoint/cleanliness verification (no 01L active sessions/artifacts found), BEFORE screenshots, MOCEF + Career Context Markdown file selection and dirty-state protection, independent scrollable list, independent edit mask dialog with dirty-close guard/focus/inert, mobile list-detail pane navigation with real scroll restoration, premium navigation dots, 1000-application browser harness/stress, cross-viewport/theme/AUTO/auth QA, 01K regression, independent review/Nemo, full product suite, report/audit/release gates and controlled preview preparation. Out of scope: main merge, production deploy, version change (`2.15.1`), tag/release, new dependencies, RIS/backend/auth/consent/Cognito mutations, Guard/Orchestra changes, MOCEF scientific validation, paid AI/provider calls, full virtualization refactor (M5 accepted follow-up), 01J/01K feature redesign.

### 5. completed audit sections

- P0 Resume check / no duplicate execution — DONE (worktree clean at `e1e47c75`; guard slots empty; no 01L files/tmp/reports/checkpoints; remote `bb5a648b`, main `a39111df`)
- BEFORE screenshots — DONE (`/tmp/opencode/jm-career-dashboard-analytics-01l/before/`)
- WG-1 Markdown/Dirty (MOCEF + Career Context + i18n + tests) — DONE (35 focused tests; 7 files)
- WG-2 Applications Cockpit (list, edit mask, mobile panes, premium dots, memoization, tests/CSS) — DONE
- 1000-App Harness + Stress — DONE (35/35 browser checks, 1000 cards)
- Correction round 1 (real browser flex-shrink list rows overlap/scroll bug) — DONE (CSS + contract tests + browser verification)
- Correction round 2 (reviewer M1–M4 + Nemo visual fixes) — DONE
- WG-D Browser QA / Matrix / 01K regression / 1000 stress — DONE (35/35, 40/40, 45/45, 35/35)
- WG-D Independent review + Nemo + follow-ups — DONE (PASS-WITH-NOTES both)
- Final product gates (build, full suite, diff check, report/audit/release) — DONE
- WG-E Controlled Vercel preview push/live smoke — DONE (one controlled push; exactly two automatic previews READY bound to `364cfb4f`; live preview smoke 11/11 PASS; production unchanged)

### 6. actual findings

- `[DONE]` Resume: no duplicate 01L execution or active guarded subagents; no existing 01L artifacts; clean checkpoint `e1e47c75`, remote `bb5a648b`, main `a39111df`.
- `[DONE]` Markdown-Dateiauswahl MOCEF: existing `.md/text/markdown` input now tracks selected filename + formatted size with localized `role=status`, resets native input after select/cancel/error so same file reselects; invalid type/size/empty/read errors localized; drag/drop preserved; `importDirty` covers non-empty text/selected file/preview/conflict; combined `workflowDirty || importDirty` propagated via `onDirtyChange`; replacing dirty file/area/close/select prompts, cancel preserves open workspace/text/file/preview, confirm closes/clears, apply resets; typing does not prompt per keystroke; no network/storage added.
- `[DONE]` Career Context Markdown-Dateiauswahl: added labelled file input + custom button + selected filename/size + localized errors; local-only read into existing editor/preview; dirty guard on file replace/export/reset with confirm; cancel preserves/confirm clears; same-file reselect works; no network/storage.
- `[DONE]` Separately scrollable list: `.applications-list` is a focusable (`tabIndex=0`, aria-label/focus-visible) independent scroll region with responsive max-height/sticky desktop; internal `scrollTop` changes without page scroll; selected row revealed inside container; fixed real-browser bug where flex children shrank to ~13px causing overlapping cards and `scrollHeight===clientHeight`; rows now `flex:0 0 auto; width:100%` with no `content-visibility` collapse; CSS contract tests added.
- `[DONE]` Independent edit mask: portal to `document.body` outside layout/detail with `role=dialog`, `aria-modal`, labelled/described heading, sticky header, 44px close X, own scroll body, sticky equal-44px actions, desktop centered/mobile full-screen with safe areas; first field focused; Tab trap; focus restored to Edit trigger on clean close/save; edit form component unchanged.
- `[DONE]` Dirty edit mask protection: M1 fixed — clean X/Escape/Cancel closes immediately; dirty X/Escape/Cancel opens existing alertdialog above mask (mask inert, guard portal z-index 1200 > mask 1000); Save uses save-changes semantics + persists + closes + restores focus; Discard closes without mutation + restores focus; Continue/Escape returns to editing with values; pending guard traps Tab/Shift+Tab; background body siblings inert while mask open, guard portal excluded, restored on unmount.
- `[DONE]` Mobile list-detail navigation: `data-mobile-pane=list|detail`; initial list on mobile unless explicit route; card/action/planning/openRequest/route selection opens detail; explicit `Zurück zur Liste`/`Back to list` 44px button visible mobile, hidden desktop; back preserves filter/sort/selection and now real-browser list scroll (M2: scroll captured on scroll/before detail; hidden-pane suppression; rAF restore + selected card focus preventScroll; browser verified 180→back 180); desktop shows both panes; selected cleared/delete from detail returns to list (M3, no blank pane; test covers delete one/last/empty state).
- `[DONE]` Premium navigation dots: reusable `PremiumNavigationDots` (`nav` with localized aria-label, dot + active elongated pill, `aria-current="true"`, roving tabindex, Arrow/Home/End, 44px targets, focus-visible, reduced-motion) used as mobile Liste/Details switcher; hidden desktop; 01K area jump buttons remain transient without persistent active state (K08 preserved).
- `[DONE]` 1000 applications scalability: `ApplicationCard` memoized with stable `onSelect(localId)` handler; 1000-card jsdom stress test covers render, metrics, selection/reveal, filter, sort, scroll container; real Chromium harness/stress `jm-career-cockpit-01l-harness` default 1000 deterministic synthetic apps/local-only; 35/35 PASS; final timings (dev-server wall clock incl. Playwright, not a performance guarantee): desktop render 2764.4 ms, select 454.3 ms; mobile render 2542.5 ms, select 380.3 ms, back 2446 ms; list scrollHeight 147495/client 680; filter rejected 143→all 1000.
- `[DONE]` Nemo visual fixes: native file inputs visually hidden (1px/clip/opacity, still focusable/labelled/programmatic) so no browser "Choose File" duplicate; custom 44px buttons primary; `.career-context-exchange__file` flex-wrap/gap; MOCEF drop centered; edit mask footer buttons equal 44px; MOCEF textarea border/focus matches Career Context editor; updated screenshots for mobile list 320/390/430, themes/AUTO, 1000 apps.
- `[ACCEPTED NOTE]` M5 virtualization: not implemented; 1000 rows remain in DOM with memoized cards and fixed container scroll; measured dev-server render ~2.5–2.8 s is not an interactive performance guarantee; follow-up virtualization/render cap recommended.
- `[ACCEPTED NOTE]` Theme scope: premium themes remain scoped to CareerDashboard root (01J/01K baseline); ApplicationsSection surfaces use site tokens and stay light under premium-dark/AUTO-dark; documented baseline, not 01L regression; owner may separately request full application-pane theming.
- `[ACCEPTED NOTE]` Nemo low notes: desktop sticky list top offset vs detail when scrolled, detail status pill visual weight, fixed mobile hamburger overlapping a scrolled card corner, pre-existing informal "Hey, guck mal!" copy, unmeasured contrast ratios (visual/computed token checks only), downscaled screenshot limits, 1000 perf without visual baseline.
- `[ACCEPTED LOW]` Reviewer low notes: body-sibling inert snapshot doesn't cover portals added later during open mask; pre-existing delete notify closure uses render-time applications; reviewer missed existing delete-last test (exists at ApplicationsCockpit01L.test.tsx:605); inline bilingual labels in 01L components (no i18n conflict); list `overflow-x:hidden` may clip dense focus ring visually (not observed).
- `[PROCESS NOTE]` Both independent reviewers disclosed a read-only shell invocation beyond their read-only role instructions; commands were read-only/no edits and findings rely on file reads/grep; implementers and reviews are model-diverse.

### 7. evidence / file references

- Implementation: `src/components/ApplicationsSection.tsx`, `ApplicationEditMask.tsx` (new), `PremiumNavigationDots.tsx` (new), `ApplicationCard.tsx`, `MocefExchangeWorkspace.tsx`, `CareerContextExchange.tsx`, `src/i18n.tsx`, `src/styles.css`.
- Tests: `ApplicationsCockpit01L.test.tsx` (new), `ApplicationsSection.stress.test.tsx` (new), `MarkdownExchange01L.test.tsx` (new), updated `ApplicationsSection.test.tsx`, `ApplicationCard.test.tsx`, `MocefExchangeWorkspace.test.tsx`, `MocefExchangeWorkspace.exchange.test.tsx`, `CareerContextExchange.test.tsx`.
- 1000 harness/stress: `tests/e2e/jm-career-cockpit-01l-harness.html`, `jm-career-cockpit-01l-harness.tsx`, `jm-career-cockpit-01l-stress.mjs` (new). Run: `node tests/e2e/jm-career-cockpit-01l-stress.mjs` (optional `STRESS_LANG=en SKIP_MOBILE=1`).
- BEFORE screenshots: `/tmp/opencode/jm-career-dashboard-analytics-01l/before/` (applications desktop, edit inline, MOCEF import, CareerContext, mobile top/list/detail/edit).
- AFTER screenshots: `/tmp/opencode/jm-career-dashboard-analytics-01l/after/` (desktop/mobile list-detail, premium dots, edit masks desktop/mobile + four themes, MOCEF/CareerContext file selection, `apps-focus-{1440,390}-{four themes,auto-light,auto-dark}`, `mobile-list-{320,390,430}`, `mobile-detail-{320,390,430}`, `1000-apps-list-1440.png`, auth edit masks).
- Logs: `/tmp/opencode/jm-career-dashboard-analytics-01l/focused-01l.log`, `full-vitest.log`/exit, `qa-01l-final2.log`, `qa-results.json`, `qa-matrix-01l-final.log`, `qa-matrix-results.json`, `qa-01k-regression.log`, `stress-final.log`, `probe-list-fix.cjs`.
- Reports/Audit: this file; `docs/AI_AUDITLOG.md`; `docs/AI_AUDITINDEX.md`; `docs/release-management/REPORT_INDEX.{json,md}` / `SHA_EVIDENCE.json`.
- Reviews: reviewer-01 sessions above (`opencode-go/claude-haiku-5-5`), Nemo sessions above (`opencode-go/claude-haiku-5-5`).

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: YELLOW — all local implementation, 1000-app harness, browser QA, full suite, review and Nemo follow-up green with accepted low/M5 notes; single controlled Vercel preview push and post-push smoke pending; owner browser acceptance pending.`

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

### 10. Git status

Modified: `ApplicationCard.test.tsx`, `ApplicationCard.tsx`, `ApplicationsSection.test.tsx`, `ApplicationsSection.tsx`, `CareerContextExchange.test.tsx`, `CareerContextExchange.tsx`, `MocefExchangeWorkspace.exchange.test.tsx`, `MocefExchangeWorkspace.test.tsx`, `MocefExchangeWorkspace.tsx`, `i18n.tsx`, `styles.css`; new: `ApplicationEditMask.tsx`, `ApplicationsCockpit01L.test.tsx`, `ApplicationsSection.stress.test.tsx`, `MarkdownExchange01L.test.tsx`, `PremiumNavigationDots.tsx`, `tests/e2e/jm-career-cockpit-01l-harness.html/.tsx/-stress.mjs`; plus this report/audit/index files. Baseline `e1e47c75`, remote feature `bb5a648b`, main `a39111df`, version `2.15.1`.

### 11. files changed, if any

- `src/components/ApplicationsSection.tsx`
- `src/components/ApplicationEditMask.tsx` (new)
- `src/components/PremiumNavigationDots.tsx` (new)
- `src/components/ApplicationCard.tsx`
- `src/components/MocefExchangeWorkspace.tsx`
- `src/components/CareerContextExchange.tsx`
- `src/i18n.tsx`
- `src/styles.css`
- tests/harness listed in point 7 (modified/new)
- `docs/reports/JM-CAREER-DASHBOARD-ANALYTICS-01L-APPLICATIONS-COCKPIT-SCROLL-EDIT-MOBILE-STRESS-EXECUTION-LOG.md` (new)
- `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.{json,md}`, `SHA_EVIDENCE.json`

### 12. explicit confirmation when no files were changed

`NOT_APPLICABLE — files changed (see point 11).`

### 13. open questions

- Owner browser acceptance of the preview and acceptance/decline of residual notes (M5 virtualization, theme scope of ApplicationsSection surfaces, Nemo cosmetic lows, unmeasured contrast, reviewer lows).
- Version `2.16.0`/main merge/release remain separate owner decisions; `2.15.1` unchanged.

### 14. risks

- Vercel preview push/build/URL verification completed after exactly one push; two automatic previews READY bound to `364cfb4f`; public preview smoke 11/11 PASS; production deployments unchanged; Vercel/GitHub quotas `UNKNOWN`; no manual deploy/access change.
- No real OIDC login/remote RIS session used; synthetic demo/harness only; no real application data in evidence/logs.
- 1000-app render timings are dev-server/Playwright wall-clock measurements; no virtualization, so slower devices could see multi-second initial render; follow-up M5.
- `inert` background snapshot does not cover portals added after the edit mask mounts (low, current app has only known portals).
- Dark/AUTO-dark application panes remain light by baseline theme scoping; owner may consider expectation gap.
- Contrast not numerically measured in pixels; token-based visual review only; downscaled screenshot limitations.
- Delete notify closure predates/remains outside 01L scope; M3 UI return-to-list is covered by tests.

### 15. recommended next actions

1. Owner performs browser acceptance on the ready Vercel preview URLs (demo, MOCEF/Career Context Markdown file selection & dirty guards, scrollable list, edit mask dirty guard/focus, mobile list-detail/dots/scroll, 1000-app harness locally).
2. Keep main/production/version `2.15.1` unchanged; `2.16.0`/merge/release stay separately gated; any further code change requires new owner approval.
3. Post-push addendum/audit index is committed locally without a second push; pushed code remains `364cfb4f`.
4. Consider follow-up M5 virtualization and optional app-pane theme scoping separately.

### 16. current resume point

`Checkpoint pushed: remote feature HEAD 364cfb4f2cb159e74809401d609d3dce3bcb28e7; two automatic Vercel previews READY; public preview smoke 11/11 PASS; owner acceptance pending. Local post-push addendum committed locally without any second push; no further code changes without owner approval.`

## 01L Requirement Matrix

| ID | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| L01 | Markdown-Dateiauswahl MOCEF + Career Context | PASS | accessible input/custom button, filename/size/status, same-file reset, localized type/size/empty/read errors, preview load; QA 01L-5/5c/7/7d; 35 focused/119 tests |
| L02 | Dirty-State-Schutz | PASS | combined workflow+import dirty; replace/area/select/close confirm cancel preserves, confirm clears; apply resets; Career Context replace/export/reset guard; QA 01L-6/6b/6c/6d/7b/7c; tests |
| L03 | Separat scrollbare Bewerbungsliste | PASS | independent scroll container desktop/mobile, sticky desktop, internal scroll no page movement, selected row reveal, no card shrink/overlap after fix; QA 01L-1/1b/1c; matrix 40/40; stress 35/35 |
| L04 | Unabhängige Bearbeitungsmaske | PASS | portal dialog outside layout/detail, own scroll, sticky header/actions, first-field focus, Tab trap/inert background, clean Escape/X/Cancel close, dirty close guard above mask save/discard/continue, focus restore, mobile full-screen; QA 01L-2/2b/2c/2e/2f/2g/2h/2i/2d |
| L05 | Mobile Liste-Detail-Navigation | PASS | initial list pane, explicit selection detail, back preserves filter/sort/selection/real scroll + focus, delete/no-selection return list, desktop both panes; QA 01L-3/3b/3c/3d; matrix 320–1920; stress mobile |
| L06 | Premium Navigation Dots | PASS | reusable accessible dot rail with active elongated pill/aria-current/roving/Arrow/Home/End/44px/reduced-motion; mobile pane switch; desktop hidden; 01K jump buttons unchanged; QA 01L-3/4/4b; screenshots all themes/AUTO |
| L07 | Belastungstests bis 1000 Bewerbungen | PASS | component stress test + Chromium harness/stress 35/35; 1000 cards, all statuses/follow-ups, internal scroll/window scroll invariant, filter/selection/edit mask/mobile, 0 errors/API/overflow; timings recorded |
| L08 | QA, Independent Review, Nemo | PASS-WITH-NOTES | QA 35/35, matrix 40/40, 01K regression 45/45, full suite 337 files/3982 tests; reviewer + Nemo follow-ups PASS-WITH-NOTES; M1–M4/visual fixes confirmed; M5/low notes accepted |
| L09 | Kontrollierte Vercel Preview | PASS | single controlled non-force push `bb5a648b..364cfb4f`; exactly two automatic previews READY on exact SHA; footer `2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 364cfb4`; live public preview smoke 11/11 PASS; production unchanged; owner URLs in post-push addendum |

## Workgroup / Model / Session Overview

| Workgroup | Agent | Actual model | Session | Result |
| --- | --- | --- | --- | --- |
| Commander | commander | `opencode-go/deepseek-v4.1-flash` | UNKNOWN | Native unmanaged coordination |
| WG-1 Markdown/Dirty | frontend-developer | `opencode-go/deepseek-v4.1-flash` | `ses_d776c7e03ffeVS7emPCmNG46i0` | PASS, 35 focused tests; 7 files |
| WG-2 Applications Cockpit | frontend-developer | `opencode-go/deepseek-v4.1-flash` | `ses_d776c7dfaffeT5C03FeJ0Wj6Pu` | PASS, 110 focused + stress; list flex bug later fixed |
| Correction 1 list flex | frontend-developer | `opencode-go/deepseek-v4.1-flash` | `ses_d7756282dffetV6cqI33uwPmDf` | PASS, browser row heights no overlap + CSS contract |
| 1000 harness/stress | test-developer | `opencode-go/deepseek-v4.1-flash` | `ses_d7758eb3affeRthG4srWGnckPh` | PASS, 35/35 browser checks |
| Correction 2 review/Nemo | frontend-developer | `opencode-go/deepseek-v4.1-flash` | `ses_d7748915dffeKsXNIqrEmoGK0N` | PASS, 119 tests, M1–M4 + visual fixes |
| Independent review | reviewer-01 | `opencode-go/claude-haiku-5-5` | `ses_d774c3cd8ffePGTWQXARN17hua` + `ses_d7733b141ffeRujsB2pJRRdAWL` | PASS-WITH-NOTES |
| Nemo visual | visual-reviewer | `opencode-go/claude-haiku-5-5` | `ses_d774c3cccffe2AANBWz3Fs5SN7` + `ses_d7733b138ffeX5qu6TZXV5j3FE` | CONDITIONAL → PASS-WITH-NOTES |

Cost status: `UNKNOWN` — OpenCode Go included-quota only; no extra billing approved/enabled; no paid API/AI calls in product/demo/harness; Vercel/GitHub quotas `UNKNOWN`.

## BEFORE/AFTER Evidence

- BEFORE `/tmp/opencode/jm-career-dashboard-analytics-01l/before/`: applications-1440, edit-1440 (inline form), mocef-import-1440, career-context-1440, applications-390-top/list/detail, edit-390.
- AFTER `/tmp/opencode/jm-career-dashboard-analytics-01l/after/`: desktop-list-detail-1440, mobile-list-{320,390,430}, mobile-detail-{320,390,430}, applications-dots-detail-390, edit-mask-{1440,390} + four-theme edit masks, apps-focus-{1440,390}-{four themes,auto-light,auto-dark}, mocef-import-1440 (hidden native input + selected file), career-context-1440 (file row), 1000-apps-list-1440, auth-edit-mask-{1440,390}.
- Review findings/corrections: real browser list flex collapse fixed; reviewer M1 dirty edit close guard, M2 mobile scroll restore, M3 blank pane after delete, M4 guard focus trap/inert all fixed and confirmed; M5 virtualization accepted note; Nemo file-input/layout/footer/mobile/1000 evidence fixes confirmed; residual low notes documented; no CRITICAL/HIGH.

## Post-Push Vercel Preview Verification (Local Addendum — Not Pushed)

- **Push:** exactly one controlled non-force push on `feature/jm-career-dashboard-analytics-01`; range `bb5a648b2ad69cc8dbb1ad6076f7780997d44d8f..364cfb4f2cb159e74809401d609d3dce3bcb28e7`; remote HEAD verified `364cfb4f2cb159e74809401d609d3dce3bcb28e7`; signed commit `%G?=G`; `origin/main` unchanged `a39111df16fb9807e294957393fa2de7aa39e4b7`.
- **Automatic Vercel previews (exactly two, no manual deploy):**
  - `mays-jobsearch`: `https://mays-jobsearch-mg0dzfcpd-maymilly.vercel.app` (`dpl_9PsoXBfhU7xxWvACXs8vNt91xBNk`, branch alias `https://mays-jobsearch-git-feature-jm-career-dashboard-af0f2c-maymilly.vercel.app`, READY, metadata `githubCommitSha=364cfb4f2cb159e74809401d609d3dce3bcb28e7`, `githubCommitRef=feature/jm-career-dashboard-analytics-01`).
  - `mays-job-matcher`: `https://mays-job-matcher-n5w4atup7-maymilly.vercel.app` (`dpl_CiAC5a767d2k9DbdmVeHPKWmoDve`, branch alias `https://mays-job-matcher-git-feature-jm-career-dashboar-cf2f33-maymilly.vercel.app`, READY, metadata SHA exact `364cfb4f2cb159e74809401d609d3dce3bcb28e7`, ref exact).
  - GitHub commit status final `state=success` with both Vercel projects success and “All required and affected projects deployed”; HTTP 200 on both aliases and both deployment URLs.
- **Footer/build identity:** `Version 2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 364cfb4`; preview build exactly matches pushed commit.
- **Live public demo preview smoke:** 11/11 PASS (`/tmp/opencode/jm-career-dashboard-analytics-01l/preview-smoke-01l.log`, `preview-qa-results.json`, `preview-shots/`): landing/Demo entry, footer identity, demo overview/banner/MOCEF deep link, independent list scroll 4660/680 with 32 cards, row heights=buttons, internal scrollTop 180 with page scroll unchanged, edit mask portal/dialog/own scroll/focus/44px footer buttons + clean Escape, MOCEF Markdown file select/preview with hidden native input/44px custom button, Career Context file select/status/styled flex row, mobile 390 AUTO-dark initial list pane/premium dots/independent scroll/detail/back scroll 160→160 + card focus/aria-current, 0 API/RIS writes/page errors.
- **Production unchanged:** `mays-jobsearch` `dpl_C4vBG2rzSTCY5RR7S5hvY8WGCPCf` (`mays-jobsearch-pwr11x5yj-maymilly.vercel.app`, SHA `a39111df`, main) and `mays-job-matcher` `dpl_C1VwknVywvtyHLMepHB3N5CVNKPZ` (`mays-job-matcher-f3b2hgzsd-maymilly.vercel.app`, SHA `a39111df`, main); no production deploy, access protection unchanged.
- **Limitation:** 1000-app synthetic harness is local-only (`tests/e2e/...`), not included in the public production build; its verified evidence remains local browser stress 35/35 + component stress/full suite.
- **Owner browser URLs:**
  1. Preview: `https://mays-jobsearch-git-feature-jm-career-dashboard-af0f2c-maymilly.vercel.app/`
  2. Demo entry: same root → `Demo ausprobieren` → `/profil` overview; Bewerbungen via Summary `MOCEF-Austausch`/Statuszeile or `/profil?tab=applications` in the active demo tab; edit mask via `Bewerbungsdaten bearbeiten`, mobile back via `Zurück zur Liste`.
  3. Second automatic preview: `https://mays-job-matcher-git-feature-jm-career-dashboar-cf2f33-maymilly.vercel.app/`
  4. Vercel dashboards: `https://vercel.com/maymilly/mays-jobsearch/9PsoXBfhU7xxWvACXs8vNt91xBNk` and `https://vercel.com/maymilly/mays-job-matcher/CiAC5a767d2k9DbdmVeHPKWmoDve`.
- **Local-only closure:** this post-push addendum is committed locally and is not pushed; pushed code remains `364cfb4f`; stop for owner browser acceptance.
