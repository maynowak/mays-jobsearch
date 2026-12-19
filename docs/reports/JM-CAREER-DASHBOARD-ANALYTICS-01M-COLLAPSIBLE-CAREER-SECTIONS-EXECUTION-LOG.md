# JM-CAREER-DASHBOARD-ANALYTICS-01M — Collapsible Career Sections — Final UX Finetuning

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-CAREER-DASHBOARD-ANALYTICS-01M` |
| Subtask ID | `P0 Preflight + WG-A FT01/FT03 + WG-B FT02/FT03 + QA + Independent Review/Nemo + Gates + FT05 Preview` |
| Work branch | `feature/jm-career-dashboard-analytics-01` |
| Worktree | `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-career-dashboard-analytics-01` |
| Base commit | Local `143260edddc6d46d85f71e634380fc520dcbab05`; prior remote `4147b8b8cb7e36575c034ba8ab21723039eec893`; final pushed 01M commit `76f4c988b53822d37549d7b87ba884683a990438`; `origin/main` unchanged `a39111df16fb9807e294957393fa2de7aa39e4b7`; current version `2.15.1`; target `2.16.0_PROPOSED` not applied |
| Agent role | Commander with native unmanaged `frontend-developer`, `reviewer-01`, `visual-reviewer` workgroups |
| Actual model | Commander/implementers `opencode-go/deepseek-v4.1-flash`; independent reviewer/Nemo `opencode-go/claude-haiku-5-5` (no fallback) |
| Session / run ID | Commander `UNKNOWN`; WG-A `ses_d76011d15ffem2Q7zyVlgaXPNa`; WG-B `ses_d76011d0cffeMW0711koA4tkql`; reviewer-01 `ses_d75ec92f3ffeIbRnb3YRynIiRZ` + follow-up `ses_d75e706dcffeHvqajDK9SMXZJj`; Nemo `ses_d75ec92ebffelWTNU5M9FxRlPS` + follow-up `ses_d75e706d1ffeC0cWYyTTqL2lNu` |
| Execution mode | `NATIVE_UNMANAGED` |
| Cost status | `UNKNOWN — OpenCode Go included-quota only; ALLOW_EXTRA_BILLING=false and --allow-extra-billing never passed` |
| Review verdict | `PASS-WITH-NOTES` (reviewer-01 initial/follow-up PASS-WITH-NOTES; Nemo CONDITIONAL → follow-up PASS-WITH-NOTES; no CRITICAL/HIGH) |
| Checkpoint and resume point | signed `76f4c988b53822d37549d7b87ba884683a990438` pushed exactly once; two automatic Vercel previews READY; live 14/14 preview smoke PASS; local post-push addendum only (not pushed); resume at final owner acceptance |

## Test evidence

| # | Command / Check | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `npm run build` (`tsc -b` + Vite, final code) | `0` | PASS |
| 2 | Focused consolidated 01M suite (17 files: CareerPlanningPanel, CareerContextExchange, MarkdownExchange01L, ApplicationsSection*/Cockpit01L/DesktopDots/Ergonomics, ApplicationListNavigator, ApplicationCard, MocefCockpitContract, MocefWorkspacePresentationContract, CareerTooltip, MocefCockpitNavigation) | `0` | PASS — 17 files, **213 tests** |
| 3 | WG-A focused (11 files) | `0` | PASS — 155 tests (incl. CareerPlanningPanel + ApplicationsSection + MOCEF contracts) |
| 4 | WG-B focused (8 files) | `0` | PASS — 153 tests (incl. CareerContextExchange, MarkdownExchange01L, MOCEF contracts) |
| 5 | Full product suite `npx vitest run --maxWorkers=1` (final code) | `0` | **PASS — 341 files passed, 3 skipped (344); 4046 tests passed, 5 skipped (4051)** in 551.80 s (`full-vitest.log`) |
| 6 | Browser QA `qa-01m.cjs` against local Vite (`npm run dev`) | `0` | **PASS — 65/65** (`qa-01m.log`): default collapsed both sections; heading/counts visible; only toggle focusable/no hidden controls; planning open/close/items/counts unchanged/item click selects app; context open full workspace/file/preview/confirm; collapse no prompt/reset; reopen preserves file/preview/confirm and unsaved text (edit clears preview per existing semantics); dirty reset guard cancel; refresh collapsed/no storage; Enter/Space/focus-visible/reduced-motion; 320/390/430/768/981/1100/1440/1920 standard+expanded; four themes+AUTO; demo+auth; desktop dots unchanged; mobile list/detail unchanged; MOCEF file/preview/dirty guard regression; 0 writes/errors |
| 7 | Independent code review (`reviewer-01`, `opencode-go/claude-haiku-5-5`) | n/a | initial PASS-WITH-NOTES + follow-up PASS-WITH-NOTES (no CRITICAL/HIGH) |
| 8 | Nemo visual review (`visual-reviewer`, `opencode-go/claude-haiku-5-5`) | n/a | initial CONDITIONAL (evidence gaps/mislabels/no product blocker) → follow-up **PASS-WITH-NOTES** after recaptures (FT01/FT02 PASS, FT03 PASS, FT04 PASS-WITH-NOTES) |
| 9 | `audit:check`, Report-Index, `release:check`/`references`/`metadata`/`readiness`/`verify` | `0` | PASS (recorded after report/index regeneration) |
| 10 | `git diff --check` | `0` | PASS |
| 11 | FT05 controlled non-force push `git push origin feature/jm-career-dashboard-analytics-01` | `0` | PASS — once; remote `4147b8b8..76f4c988`; remote HEAD exact `76f4c988b53822d37549d7b87ba884683a990438`; main unchanged `a39111df` |
| 12 | GitHub commit statuses + automatic Vercel previews for `76f4c988` | n/a | PASS — combined `success`; `mays-jobsearch` `dpl_BDxcy6oa9qsUsQboajm31yiWGG2y` READY `mays-jobsearch-1fdtctnh6-maymilly.vercel.app`; `mays-job-matcher` `dpl_9P8pHfAwYZkWJn9QzVQuSwigi5gR` READY `mays-job-matcher-i81c06juk-maymilly.vercel.app`; exact SHA/ref, verification verified |
| 13 | Live preview smoke `preview-smoke.cjs` | `0` | PASS — 14/14: landing/Demo + footer `2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 76f4c98`; demo overview; planning collapsed heading/counts/overdue/toggle/no hidden controls; planning opens 11 items/4 groups; context collapsed heading/open button/no hidden controls; context opens/selects `career-context-v1.synthetic.md` text 1331/actions/file row; collapse/reopen preserves text/file no prompt; dots 27 between list/detail/scrollable unchanged; refresh collapsed; mobile 390 collapsed/open/dots hidden/switcher/list-detail unchanged/no overflow; 0 API/RIS writes/page errors |

## Mandatory audit points

### 1. current status

`LOCAL ACCEPTANCE COMPLETE — FT05 VERCEL PREVIEW READY — MAIN/VERSION 2.15.1 UNCHANGED — READY FOR FINAL OWNER ACCEPTANCE`

### 2. audit date/time

`2026-12-18 18:25 UTC` (post-push preview addendum recorded locally; no second push).

### 3. current Git branch and HEAD

`feature/jm-career-dashboard-analytics-01` final pushed HEAD `76f4c988b53822d37549d7b87ba884683a990438` (signed `%G?=G`; includes preserved `143260ed` baseline); `origin/main` unchanged `a39111df16fb9807e294957393fa2de7aa39e4b7`; local post-push addendum commit not pushed. No main change, no version change.

### 4. audit scope

In scope: P0 exact-HEAD/signature/version/cleanliness; BEFORE screenshots; FT01 collapsible Fristen & Kalender; FT02 collapsible Karriere-Kontext austauschen; FT03 state/accessibility; FT04 browser matrix 320–1920, four themes + AUTO, standard+expanded workspace, Desktop dots/mobile list-detail/dirty/MOCEF regression, demo+auth harness; independent review + Nemo + evidence follow-ups; full tests/build/audit/report/release gates; signed checkpoint; FT05 controlled preview push/previews/footer/demo smoke/owner URLs. Out of scope/non-goals: additional features, new dependencies, analytics changes, RIS mutation, Guard/Orchestra changes, version change, main merge, release, redesign of existing 01L/01K Career Cockpit.

### 5. completed audit sections

- P0 Preflight exact HEAD/signature/remote/main/version/clean — DONE
- BEFORE screenshots (`/tmp/opencode/jm-career-dashboard-analytics-01m/before/`) — DONE
- WG-A FT01/FT03 collapsible planning — DONE
- WG-B FT02/FT03 collapsible context exchange — DONE
- Combined build/focused tests — DONE (213/213)
- Browser QA + responsive/themes/AUTO/standard+expanded/demo+auth/regressions — DONE (65/65)
- Independent Review + Nemo + follow-ups/recaptures — DONE (PASS-WITH-NOTES)
- Full product suite — DONE (341 files/4046 tests)
- Report/AI_AUDITLOG/audit+report+release gates — DONE
- FT05 controlled preview push/previews/exact-head footer/demo smoke/owner URLs — DONE (one push; two automatic previews READY exact SHA; 14/14 smoke; production unchanged)

### 6. actual findings

- `[DONE]` P0: local `143260ed` signed, remote `4147b8b8`, main `a39111df`, version `2.15.1`, worktree clean; BEFORE screenshots captured via `npm run dev`.
- `[DONE]` FT01 Fristen & Kalender (`CareerPlanningPanel.tsx`, `career-planning-collapsible.css`, tests): default collapsed local `useState(false)` (no storage/persistence); heading and four plural metrics (`Fristen`, `Wiedervorlagen`, `Interviews`, `Überfällig` / EN `Deadlines`, `Follow-ups`, `Interviews`, `Overdue`) always visible from existing `planning.counts`; overdue count text + `career-planning__count--overdue`/`data-overdue` and existing overdue group/item text/red border preserved (not color-only); native 44px toggle with `aria-expanded`/`aria-controls`, DE `Terminübersicht anzeigen`/`Terminübersicht ausblenden`, EN `Show schedule`/`Hide schedule`; details wrapper `id` stable, `hidden={!expanded}`, children conditionally rendered only when open (no hidden focusable controls); opening shows full existing groups/items/dates/kind labels/warnings/empty message/clickable application references; second click collapses; no calculation/data semantics change; existing `onOpenApplication` path preserved.
- `[DONE]` FT02 Karriere-Kontext austauschen (`CareerContextExchange.tsx`, `career-context-collapsible.css`, tests): default collapsed local `useState(false)`; heading H4/id/section `aria-labelledby` preserved; visible open button `Arbeitsbereich öffnen`/`Arbeitsbereich schließen` (EN `Open workspace`/`Close workspace`) with `aria-expanded`/`aria-controls="career-context-exchange-workspace"`, 44px/focus-visible; full existing workspace (intro, session note, Markdown textarea, file input/choose/status, export/preview/reset/download, errors/issues, preview/confirm/apply, applied status) rendered only when open; stable empty wrapper `hidden={!open}` avoids hidden focusables; no network/storage.
- `[DONE]` FT03 State & Accessibility: collapse only toggles local open state, never calls `confirmDiscard`/`onReset`/clear state; Markdown text, selected file/status, preview, confirmation checkbox, errors, exported/applied state and parent state retained across collapse/reopen; editing Markdown clears preview per existing workflow semantics only; dirty reset/replace guards prompt and cancel preserves; file input ref safely nullable; no storage/persistence and refresh starts collapsed; native button Enter/Space; `aria-expanded`/`aria-controls`; focus-visible 3px outline; `prefers-reduced-motion` disables chevron transitions; mobile ≤640px full-width toggle.
- `[DONE]` FT04 Acceptance: 320/390/430/768/981/1100/1440/1920 standard+expanded no overflow; four premium themes + AUTO validated; Desktop dots unchanged (visible ≥981, 27 dots at 1440/list 680, no layout changes); mobile list/detail & switcher unchanged; MOCEF file/preview and dirty close guard unchanged; demo + safe auth harness no overflow/errors; regression matrices.
- `[DONE]` Nemo evidence recapture: auth collapsed/expanded separated with `banner:false`; 320/430 expanded planning/context; keyboard focus ring screenshots; 768/981/1100/1920 collapsed + 1920 expanded; AUTO-dark computed proof (`mediaDark=true`, `themeAttr=premium-light-2.5d`, switcher `Auto · Premium Light 2.5D`, CareerDashboard panels dark gradient `rgb(34,45,122)→rgb(23,20,63)` with light text, planning/context outside theme root use light site surfaces as 01K/01L baseline); `ApplicationsSection.tsx`/`styles.css` untouched by 01M diff.
- `[ACCEPTED]` Reviewer MEDIUM M1: planning warnings are part of the existing full Terminübersicht and hidden by default; accepted decision because FT01 requires heading + counts always visible and full existing schedule only when opened; no calculation-semantics change; visible after expanding.
- `[ACCEPTED]` Reviewer LOWs: toggle accessible name changes with visible wording + `aria-expanded` (intentional); fixed context workspace id `career-context-exchange-workspace` safe while single instance; download link retention across collapse covered by parent-retained `downloadUrl` state and existing exported/preview/applied tests (test-gap note accepted); planning warning `key={warning}` duplicate-key low (unlikely embedded IDs); full suite confirmed green.
- `[ACCEPTED]` Nemo residual notes: fixed mobile hamburger overlap and sticky expanded section-nav overlay are pre-existing 01K/01J/01L baseline outside 01M files; 320 "Bewerbungsverwaltung"/1920 metric label mid-word wraps pre-existing (`ApplicationsSection.tsx`/`styles.css` untouched); sidebar label wrap/metric-grid balance baseline; contrast not pixel-measured; AUTO-dark surfaces verified via computed tokens (CareerDashboard 2.5D dark panels; sections site-light baseline).
- `[NON-GOALS]` No extra features/dependencies/analytics/RIS/Guard/Orchestra/version/main merge/release. `2.16.0` remains PROPOSED.

### 7. evidence / file references

- Implementation: `src/components/CareerPlanningPanel.tsx`, `src/career-planning-collapsible.css` (new), `src/components/CareerContextExchange.tsx`, `src/career-context-collapsible.css` (new).
- Tests: `src/components/CareerPlanningPanel.test.tsx`, `src/components/CareerContextExchange.test.tsx`, `src/components/ApplicationsSection.test.tsx` (planning toggle open before item click), `src/components/MocefCockpitContract.test.tsx` & `MocefWorkspacePresentationContract.test.tsx` (open context workspace before editor check); all other tests untouched.
- BEFORE/AFTER screenshots: `/tmp/opencode/jm-career-dashboard-analytics-01m/before/` and `/tmp/opencode/jm-career-dashboard-analytics-01m/after/` (`planning-collapsed-1440.png`, `planning-expanded-1440.png`, `context-collapsed-1440.png`, `context-expanded-1440.png`, 390/320/430, 768/981/1100/1920, expanded workspace 1440/1920, focus rings, four themes + AUTO proof, auth collapsed/expanded, extra recaptures).
- Logs: `/tmp/opencode/jm-career-dashboard-analytics-01m/focused.log`, `qa-01m.log`, `qa-results.json`, `full-vitest.log`, `capture-nemo-followup.log`, `prepush` not applicable yet.
- Report/Audit: this file; `docs/AI_AUDITLOG.md`; `docs/AI_AUDITINDEX.md`; `docs/release-management/REPORT_INDEX.{json,md}` / `SHA_EVIDENCE.json`.
- Reviews: reviewer-01 sessions above (`opencode-go/claude-haiku-5-5`); Nemo sessions above (`opencode-go/claude-haiku-5-5`).

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: YELLOW — local implementation, focused/full tests, browser QA, review and Nemo green with accepted notes; FT05 controlled preview push and post-push smoke pending at base report.`

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

### 10. Git status

Modified: `src/components/ApplicationsSection.test.tsx`, `CareerContextExchange.test.tsx`, `CareerContextExchange.tsx`, `CareerPlanningPanel.test.tsx`, `CareerPlanningPanel.tsx`, `MocefCockpitContract.test.tsx`, `MocefWorkspacePresentationContract.test.tsx`; new: `src/career-context-collapsible.css`, `src/career-planning-collapsible.css`; plus this report/audit/index files. Base `143260ed`, remote `4147b8b8`, main `a39111df`, version `2.15.1`.

### 11. files changed, if any

- `src/components/CareerPlanningPanel.tsx`
- `src/career-planning-collapsible.css` (new)
- `src/components/CareerContextExchange.tsx`
- `src/career-context-collapsible.css` (new)
- tests listed in point 7
- `docs/reports/JM-CAREER-DASHBOARD-ANALYTICS-01M-COLLAPSIBLE-CAREER-SECTIONS-EXECUTION-LOG.md` (new)
- `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.{json,md}`, `SHA_EVIDENCE.json`

### 12. explicit confirmation when no files were changed

`NOT_APPLICABLE — files changed (see point 11).`

### 13. open questions

- None blocking. Accepted notes (warnings default hidden, toggle naming, fixed context id, download-link test gap, pre-existing header/wrap/contrast notes) recorded; owner final acceptance on FT05 preview.

### 14. risks

- FT05 preview push/previews/smoke completed after gate success; Vercel/GitHub quotas `UNKNOWN`; no manual deploy/access change; production deployments unchanged.
- No real OIDC/remote RIS session used; demo + safe synthetic auth harness only; no real application data in evidence.
- Contrast not numerically measured in pixels; visual review downscaled; pre-existing wrap/header notes remain outside 01M.
- Planning warnings hidden by default is owner-accepted; if owner wants warning indicator always visible, separate follow-up required.
- No version change; `2.16.0` proposed only.

### 15. recommended next actions

1. Owner final acceptance on the direct preview URLs (demo, applications, collapsed planning/context, open/close, file/preview state, dots/mobile).
2. Keep main/production/version `2.15.1` unchanged; `2.16.0` remains proposed; no further code changes without new authorization.
3. Local post-push addendum/audit index committed locally without a second push; pushed code remains `76f4c988`.

### 16. current resume point

`Checkpoint pushed: remote feature HEAD 76f4c988b53822d37549d7b87ba884683a990438; two automatic Vercel previews READY; live 14/14 smoke PASS; owner final acceptance pending. Local post-push addendum committed locally without second push; no further code changes without owner approval.`

## FT01–FT05 Matrix

| ID | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| FT01 | Fristen & Kalender default collapsed; heading + counts always visible; overdue distinct; click open/close full existing overview; no calculation change | **PASS** | `CareerPlanningPanel.tsx` + CSS; tests 155 focused; QA 01M-1/3/3b/3c; counts `Fristen: 0/Wiedervorlagen: 5/Interviews: 6/Überfällig: 2`; overdue text/class/data + existing item cue; 11 groups/items only when open; refresh collapsed; calculation file untouched |
| FT02 | Karriere-Kontext default collapsed; heading + open button visible; full existing workspace on request; file/text/preview/actions preserved | **PASS** | `CareerContextExchange.tsx` + CSS; tests 153; QA 01M-2/4/4b/5/5b/5b2; textarea/file/actions/preview restored; no hidden focusables |
| FT03 | State/accessibility: no data loss, unsaved input retained, no reset, no hidden focusables, aria-expanded/controls, keyboard/focus, reduced motion, no refresh state change | **PASS** | QA 01M-5..7; tests collapse retention/error/export/preview/apply; refresh collapsed/no storage; keyboard Enter/Space; outline 3px; reduced motion transition ≤0.001s; 44px toggles |
| FT04 | Acceptance 320–1920, four themes+AUTO, standard/expanded, dots/mobile unchanged, dirty/MOCEF regression, demo/auth, Independent Review/Nemo, full tests/build/gates | **PASS** | QA 65/65 incl. matrix, themes/AUTO, auth banner 0; 01K/01L tests preserved; full suite 341 files/4046 tests; build PASS; reviewer/Nemo follow-ups PASS-WITH-NOTES; accepted baseline notes documented |
| FT05 | Controlled preview: one non-force push, max two automatic previews, exact-head footer, demo smoke, direct owner URLs | **PASS** | One push `4147b8b8..76f4c988`; two automatic previews READY exact SHA; footer `2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 76f4c98`; live 14/14 PASS; production unchanged; direct owner URLs in post-push addendum |

## Workgroup / Model / Session Overview

| Workgroup | Agent | Actual model | Session | Result |
| --- | --- | --- | --- | --- |
| Commander | commander | `opencode-go/deepseek-v4.1-flash` | UNKNOWN | Native unmanaged coordination |
| WG-A FT01/FT03 | frontend-developer | `opencode-go/deepseek-v4.1-flash` | `ses_d76011d15ffem2Q7zyVlgaXPNa` | PASS — 11 files/155 focused tests; tsc PASS |
| WG-B FT02/FT03 | frontend-developer | `opencode-go/deepseek-v4.1-flash` | `ses_d76011d0cffeMW0711koA4tkql` | PASS — 8 files/153 focused tests; tsc PASS |
| Independent Review | reviewer-01 | `opencode-go/claude-haiku-5-5` | `ses_d75ec92f3ffeIbRnb3YRynIiRZ` + `ses_d75e706dcffeHvqajDK9SMXZJj` | PASS-WITH-NOTES |
| Nemo Visual | visual-reviewer | `opencode-go/claude-haiku-5-5` | `ses_d75ec92ebffelWTNU5M9FxRlPS` + `ses_d75e706d1ffeC0cWYyTTqL2lNu` | CONDITIONAL → PASS-WITH-NOTES (evidence recaptured) |

Cost status: `UNKNOWN` — OpenCode Go included-quota only; no extra billing approved/enabled; no paid provider/AI calls in product/demo; Vercel/GitHub quotas `UNKNOWN`.

## Accepted Notes / Residual Risks

- Planning warnings remain part of the full existing Terminübersicht and show after expanding; owner decision accepted per FT01 (heading + counts always visible).
- Toggle accessible name changes with visible open/close wording + `aria-expanded` (intentional usability choice); fixed context workspace id safe while single instance; download link state parent-retained, dedicated collapse test gap accepted; warning key uniqueness low.
- Pre-existing baseline visuals outside 01M: fixed mobile hamburger overlap; sticky expanded section navigation over content at 1920 expanded; mid-word wraps at 320 (`Bewerbungsverwaltung`) and 1920 metric label; sidebar/metric-grid balance; contrast not pixel-measured.
- AUTO-dark: CareerDashboard panels use dark 2.5D theme via `premium-light-2.5d`; planning/context cards outside theme root remain light site surfaces (01K/01L baseline; `ApplicationsSection.tsx`/`styles.css` untouched).
- No scientific/clinical claims; no new analytics/RIS/backend dependencies; existing 01L/01K preserved.

## Post-Push Controlled Owner Preview Verification (Local Addendum — Not Pushed)

- **Push:** exactly one controlled non-force push on `feature/jm-career-dashboard-analytics-01`; range `4147b8b8cb7e36575c034ba8ab21723039eec893..76f4c988b53822d37549d7b87ba884683a990438`; remote HEAD verified exact `76f4c988b53822d37549d7b87ba884683a990438`; signed commit `%G?=G`; `origin/main` unchanged `a39111df16fb9807e294957393fa2de7aa39e4b7`; version `2.15.1`.
- **Automatic Vercel previews (exactly two, no manual deploy):**
  - `mays-jobsearch`: direct deployment `https://mays-jobsearch-1fdtctnh6-maymilly.vercel.app` (`dpl_BDxcy6oa9qsUsQboajm31yiWGG2y`, READY, metadata SHA `76f4c988b53822d37549d7b87ba884683a990438`, ref `feature/jm-career-dashboard-analytics-01`, `githubCommitVerification=verified`); branch alias `https://mays-jobsearch-git-feature-jm-career-dashboard-af0f2c-maymilly.vercel.app`.
  - `mays-job-matcher`: direct deployment `https://mays-job-matcher-i81c06juk-maymilly.vercel.app` (`dpl_9P8pHfAwYZkWJn9QzVQuSwigi5gR`, READY, exact SHA/ref, verification verified); branch alias `https://mays-job-matcher-git-feature-jm-career-dashboar-cf2f33-maymilly.vercel.app`.
  - GitHub commit status final `state=success` with both Vercel projects + “All required and affected projects deployed”; HTTP 200 on both direct deployment URLs and both aliases.
- **Exact-head footer:** live `Version 2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 76f4c98`.
- **Live public preview smoke — 14/14 PASS** (`preview-smoke.log`, `preview-smoke-results.json`, `preview-shots/`):
  1. Public landing/Demo entry + exact-head footer; demo overview/banner/32 synthetic/7 statuses/no overflow.
  2. Planning default collapsed: heading `Fristen & Kalender`, counts `Fristen: 0 / Wiedervorlagen: 5 / Interviews: 6 / Überfällig: 2`, overdue text/cue, toggle `Terminübersicht anzeigen`, `aria-expanded=false`, target hidden/empty, only toggle focusable (1).
  3. Planning click opens full existing overview: 11 items/4 groups, toggle `Terminübersicht ausblenden`; second click collapses.
  4. Context default collapsed: heading `Karriere-Kontext austauschen`, open button `Arbeitsbereich öffnen`, `aria-expanded=false`, workspace hidden/empty, textarea/actions absent, only toggle focusable (1).
  5. Context click opens full workspace; file `career-context-v1.synthetic.md (1,3 KB)` selected, textarea 1331 chars, actions Export/Preview/Reset present, file row flex.
  6. Collapse/reopen preserves text/file status with no prompt/reset (dialogs 0 before/after).
  7. Desktop dots unchanged: visible, 27 dots, between list/detail, list scrollable.
  8. Refresh starts both sections collapsed (`aria-expanded=false`, no textarea).
  9. Mobile 390 dark: collapsed planning/context headings+counts/buttons, no hidden textarea/actions, desktop dots hidden, mobile switcher present, no overflow; expanding works with 11 items/textarea.
  10. Mobile list/detail navigation unchanged (detail pane/back to list).
  11. Desktop + mobile 0 API/RIS writes / 0 page errors.
- **Production unchanged:** `mays-jobsearch` `dpl_C4vBG2rzSTCY5RR7S5hvY8WGCPCf` (`mays-jobsearch-pwr11x5yj-maymilly.vercel.app`, SHA `a39111df`, main) and `mays-job-matcher` `dpl_C1VwknVywvtyHLMepHB3N5CVNKPZ` (`mays-job-matcher-f3b2hgzsd-maymilly.vercel.app`, SHA `a39111df`, main); no production deploy, access protection unchanged.
- **Owner URLs (direct deployment URLs + aliases):**
  - Direct deployment: `https://mays-jobsearch-1fdtctnh6-maymilly.vercel.app/`
  - Branch alias: `https://mays-jobsearch-git-feature-jm-career-dashboard-af0f2c-maymilly.vercel.app/` → `Demo ausprobieren` → `/profil`; Bewerbungen via `/profil?tab=applications` im aktiven Demo-Tab.
  - Second project direct deployment: `https://mays-job-matcher-i81c06juk-maymilly.vercel.app/` (alias `https://mays-job-matcher-git-feature-jm-career-dashboar-cf2f33-maymilly.vercel.app/`)
  - Vercel dashboards: `https://vercel.com/maymilly/mays-jobsearch/BDxcy6oa9qsUsQboajm31yiWGG2y` and `https://vercel.com/maymilly/mays-job-matcher/9P8pHfAwYZkWJn9QzVQuSwigi5gR`.
- **Local-only closure:** this post-push addendum is committed locally and not pushed; pushed code remains `76f4c988`; stop for final owner acceptance.
