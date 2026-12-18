# JM-CAREER-DASHBOARD-ANALYTICS-01J — Optional Expanded Workspace & Compact Career Summary

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-CAREER-DASHBOARD-ANALYTICS-01J` |
| Subtask ID | `P0 + WG-A + WG-B + WG-C + WG-D + WG-E (integration + QA + independent review + controlled preview)` |
| Work branch | `feature/jm-career-dashboard-analytics-01` |
| Worktree | `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-career-dashboard-analytics-01` |
| Base commit | `969025400d8ef61a580bab6208718ffa43a926a0` (expected local doc checkpoint preserved; expected remote feature `2e6bef22b9154c253edad0c18cc658f088dde028`; expected main `a39111df16fb9807e294957393fa2de7aa39e4b7`) |
| Agent role | `commander` with native unmanaged `frontend-developer`, `test-developer`, `reviewer-01` and `visual-reviewer` workgroups |
| Actual model | Commander/implementers: `opencode-go/deepseek-v4.1-flash`; independent reviewer and Nemo visual reviewer: `opencode-go/claude-haiku-5-5` (preferred reviewer model; no fallback needed this task) |
| Session / run ID | Commander `UNKNOWN` (not exposed); WG-A `ses_d788d7d77ffeAaYcvcc8k9cBKL`; WG-C `ses_d788d7d72ffefSP7A85TIBctCA`; WG-B `ses_d78884a66ffeEXRtD9LlIseNEb`; integration `ses_d78834b97ffeuiZxqJa7bJyTIt`; correction R1 `ses_d787520a7ffeaxDB2jXYQqk0LE`; auth harness `ses_d78747529ffedhWRrzDT8m6gKI` + fix `ses_d78715af5ffeaT6kYm2a8ghmK8`; correction R2 `ses_d7866b262ffet9M38gVR59ckQj`; reviewer-01 `ses_d786da427ffeKrZ5twBdb5Ba5k`; Nemo `ses_d786da431ffe754nnv6BJMwKmV` + follow-up `ses_d786558feffen7Bulv3nk4HOGG` |
| Execution mode | `NATIVE_UNMANAGED` |
| Cost status | `UNKNOWN — OpenCode Go included-quota models only; no extra billing approved or enabled (--allow-extra-billing never passed)` |
| Review verdict | `PASS-WITH-NOTES` (independent reviewer-01 `PASS-WITH-NOTES`, Nemo follow-up `PASS-WITH-NOTES`; no CRITICAL/HIGH; MEDIUM findings corrected or accepted) |
| Checkpoint and resume point | local baseline `96902540` + uncommitted 01J changes + this report to be committed as the single push checkpoint; resume via one controlled push and post-push preview verification |

## Test evidence

| # | Command | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `npm run build` (final code, includes `tsc -b`) | `0` | `PASS` — TypeScript + Vite production build succeeded |
| 2 | `npx vitest run <14 focused 01J/profile/application test files>` (final code) | `0` | `PASS` — 14 files, 143/143 tests passed |
| 3 | `npx vitest run --maxWorkers=1` (full product suite on final code) | `0` | `PASS` — 332 files passed, 3 skipped (335); 3908 tests passed, 5 skipped (3913); 491.35 s |
| 4 | `BASE_URL=http://127.0.0.1:5201 node /tmp/opencode/jm-career-dashboard-analytics-01j/qa-demo.cjs` (final code) | `0` | `PASS` — 38/38 browser checks: demo entry, compact summary, status filter, Career Dashboard direct, expand/collapse, state preservation, sticky nav, 320/390/430/768/1440/1920 geometry, four themes, AUTO light/dark, no RIS writes/page errors |
| 5 | `BASE_URL=http://127.0.0.1:5201 node /tmp/opencode/jm-career-dashboard-analytics-01j/qa-auth.cjs` (safe authenticated harness) | `0` | `PASS` — 12/12 checks: non-demo safe user `qa@example.invalid`, summary with 32 synthetic test records, filtered status handoff, Career Dashboard direct, expanded 1344/48 at 1440, all six widths, sticky horizontal nav, no overflow/errors/RIS writes |
| 6 | Nemo visual review + follow-up (`opencode-go/claude-haiku-5-5`) | `n/a` | `PASS-WITH-NOTES` — criterion 3 focus-visible evidence confirmed via `expanded-nav-focus-1440.png` + CSS rule; remaining accepted notes documented |
| 7 | Independent code review `reviewer-01` (`opencode-go/claude-haiku-5-5`) | `n/a` | `PASS-WITH-NOTES` — no CRITICAL/HIGH; 3 MEDIUM findings corrected in correction round 2; LOW notes fixed or accepted |
| 8 | `npm run audit:check` (post-index rerun) | `0` | `PASS` — 0 orphans, 0 new findings (entries 829 / linked 786 after new report; see final index output) |
| 9 | `npx vitest run tests/release-management/report-index.test.mjs` (after index regeneration) | `0` | `PASS` — 1 file, 30/30 tests passed |
| 10 | `npm run release:check`, `release:references`, `release:metadata`, `release:readiness`, `release:verify` | `0` | `PASS` — version consistency 2.15.1, references PASS, metadata PASS, readiness PASS, release verification 6/6 green |
| 11 | `git diff --check` | `0` | `PASS` — no whitespace/conflict errors |

## Mandatory audit points

### 1. current status

`LOCAL ACCEPTANCE COMPLETE — SINGLE CONTROLLED VERCEL PREVIEW PUSH PENDING — MAIN/VERSION UNCHANGED — OWNER BROWSER ACCEPTANCE PENDING`

### 2. audit date/time

`2026-12-18 05:37 UTC` (local work session; controlled preview push and live smoke follow this report commit as a post-push addendum).

### 3. current Git branch and HEAD

`feature/jm-career-dashboard-analytics-01 @ 969025400d8ef61a580bab6208718ffa43a926a0` (preserved local doc checkpoint) plus uncommitted 01J working-tree changes and this report; expected remote feature remains `2e6bef22b9154c253edad0c18cc658f088dde028`, `origin/main` remains `a39111df16fb9807e294957393fa2de7aa39e4b7`. No main change, no force push.

### 4. audit scope

In scope: preflight and architecture/routing analysis (P0), optional centered expanded applications workspace with explicit toggle (WG-A), accessible compact horizontal profile navigation in expanded mode (WG-B), compact career summary card in the general profile overview using existing analytics/theme/data source (WG-C), integration and QA over 320/390/430/768/1440/1920 in four themes and AUTO light/dark for demo and safe authenticated paths (WG-D), independent code review and Nemo visual review, final tests/typecheck/build/audit/report/release verification, and preparation for one controlled Vercel preview push (WG-E). Out of scope: main merge, production deployment, version change (`2.15.1` unchanged; `2.16.0` only proposed), tag/release, new dependency, RIS mutation, backend/API/schema/auth/consent changes, Orchestra/Guard/agent-limit changes, weakening access protection, extra billing, redesign of the four premium themes, additional analytics.

### 5. completed audit sections

- P0 Preflight — DONE (worktree/HEAD/remote/main/signatures/clean/version/local doc checkpoint verified; no drift; architecture/routing analyzed)
- WG-A Optional Expanded Workspace — DONE (standard offset fix, explicit toggle, expanded layout, responsive behavior, state preservation tests)
- WG-B Accessible Navigation — DONE (compact horizontal six-item nav, sticky flow, active marker, keyboard/focus, 44px targets, no duplicate visible navigation in expanded mode)
- WG-C Compact Career Summary — DONE (component, existing analytics/theme reuse, seven statuses, loading/empty/error, synthetic label, responsive CSS, unit tests; pagination corrected in integration/correction)
- Integration (WG-C into App/DashboardV2/ApplicationsSection/AuthenticatedPreview + pagination, filter/career handoff, MOCEF deferral, stale-request handling) — DONE
- WG-D Product QA + Independent Review + Nemo — DONE (browser QA demo 38/38 + auth 12/12; full suite 3908 PASS; reviewer-01 PASS-WITH-NOTES; Nemo follow-up PASS-WITH-NOTES; 2 correction rounds used)
- WG-E Controlled Owner Preview — PENDING/READY (single non-force push not yet executed at report commit; max two automatic previews; no manual deploy; protection unchanged)
- Audit/report persistence — DONE (this report, AI_AUDITLOG/AI_AUDITINDEX, REPORT_INDEX/SHA evidence; post-push addendum recorded locally after verification to respect the one-push limit)

### 6. actual findings

- `[DONE]` Preflight matched expected state exactly: local `96902540`, remote feature `2e6bef22`, main `a39111df`, version `2.15.1`, clean signed worktree; existing local doc checkpoint preserved.
- `[RESOLVED]` Standard applications view was right-shifted on desktop (BEFORE old preview at 1440: `left=130 / right=24 / width=1286`); fixed by using shared shell width `var(--jm-profile-shell-width)`, `max-width` same, `margin-inline: auto`, header width 100%. AFTER geometry: 1440 `1180/130/130`; 1920 `1180/370/370`; 768 `721.91/23.05/23.05`; 390 `366/12/12`; 320 `296/12/12`; 430 `406/12/12` — all equal margins, no page overflow.
- `[DONE]` Optional expanded workspace button "Arbeitsbereich erweitern" (EN "Expand workspace") in applications area only; default collapsed; no persistence/reload/Fullscreen API; aria-expanded/controls; expand toggles root class/data attribute; state/forms/filter/theme preserved; selecting another section collapses expansion; collapse returns standard.
- `[RESOLVED, correction round 1]` Real-browser QA found expanded root at 1440 stretched to full viewport width (1440/0/0) because standard `flex: 1 1 auto` remained active; fixed with `flex: 0 0 auto` on expanded rule. Final expanded geometry: 1440 `1344/48/48`; 1920 `1680/120/120`; 768 `721.91/23.05/23.05`; 430 `404.19/12.91/12.91`; 390 `366/12/12`; 320 `296/12/12` — centered, not edge-to-edge, max 1680, no page overflow; header/footer/background retained.
- `[DONE]` Expanded horizontal navigation: six existing items, active item marked by `aria-current="page"`, `✓` marker, bold/inset styling (not colour-only), native buttons with visible focus-visible outline, 44px targets, sticky below navbar (`top: calc(var(--navbar-height,61px)+10px)`, z-index 60 < tooltip 1000), horizontal internal scroll on narrow screens, standard sidebar/mobile switcher hidden in expanded mode; no horizontal nav rendered in standard mode; no duplicate visible navigation; existing applications submenus remain reachable. Keyboard QA confirmed `focusVisible=true`, 3px solid outline, screenshot `expanded-nav-focus-1440.png`; Nemo upgraded criterion 3 to PASS.
- `[DONE]` Compact Career Summary in general overview: root spans full dashboard content grid; title "Meine Bewerbungen" / "My applications"; visible Synthetic pill in demo; direct `Career Dashboard →` native button (accessible label) opens full dashboard via existing `selectSection('applications')` + career-area request; table with Status/Anzahl/Prozent headers and all seven statuses; status name buttons open filtered applications management; counts/shares reuse `buildCareerDashboardChartData` (no parallel stats); theme via `useCareerDashboardTheme` (all four themes + AUTO light/dark verified); loading/empty/error states with retry; donut 124px decorative/aria label; demo uses existing 32 synthetic applications/context; safe authenticated harness uses same repo wiring with non-demo user and no storage/network/real data.
- `[RESOLVED, correction round 2]` Reviewer MEDIUM 1: summary followed pages while ApplicationsSection loaded only first page; both now follow `nextCursor` up to 100 pages with repeated-cursor guard, summary tracks truncation and shows localized `role="note"` partial notice (`data-truncated="true"`) if cap is reached; tests cover multi-page list, repeated-cursor break and cap notice.
- `[RESOLVED, correction round 2]` Reviewer MEDIUM 2: added true end-to-end test with real DashboardV2 + real ApplicationsSection + real session repository and App-like openRequest state; verifies status click applies real `Statusfilter` + visible list and Career Dashboard button selects career area/focuses heading.
- `[RESOLVED, correction round 2]` Reviewer MEDIUM 3: MOCEF close is now deferred while workspace is open (apply request only after `workspaceOpen` becomes false); cancel path in `handleMocefCloseResult(false)` keeps MOCEF area, leaves filter untouched, consumes pending request; no-dirty deferred close test added. Dirty discard-cancel path implemented/code-reviewed but not directly component-tested (requires workflow preview/dirty simulation) — documented residual.
- `[RESOLVED, correction round 2]` Stale request after initial load failure is consumed once so a later retry cannot apply unexpectedly; test added. Badge-bearing expanded-nav buttons now include badge in accessible name (`Label — Badge`).
- `[ACCEPTED NOTE]` Summary card measures 871×297 px desktop and 366×607 px mobile (owner preference ~180–220 px "sofern sinnvoll"); accepted because all seven status rows, accessible caption/headers, 44px mobile status buttons and 44px CTA intentionally preserved. Percentages round to one decimal (e.g. sums 100.1% in demo) while underlying counts/shares are exact.
- `[ACCEPTED NOTE, pre-existing]` Fixed bottom-left DemoBanner overlaps content/CTA in some screenshots/initial mobile view; DemoBanner is pre-existing, collapsible and unchanged by 01J (explicitly outside 01J scope).
- `[ACCEPTED NOTE]` 100-page cap (~5000 applications) yields a visible partial note in summary; ApplicationsSection uses same 100-page bound without a separate notice. Extra repository list reads occur on overview mount (needed for real summary; same repository/consent model). `refreshToken` prop on summary remains unwired because summary remounts on overview visits. Auth Logout button contrast pre-existing/UNKNOWN (not changed/measured). Dev-only `/dev/dashboard-v2` retains its pre-existing real-repo/demo-label mix.
- `[REVIEW]` Nemo visual review initial verdict PASS with findings / criterion 3 evidence-gap; follow-up with focus screenshot + CSS rule confirmed PASS-WITH-NOTES, no new visual defect. Independent code review PASS-WITH-NOTES; no CRITICAL/HIGH; all three MEDIUM corrected in correction round 2. Worktree path mapping clarified (`.../jm-career-dashboard-analytics-01`, task ID 01J).

### 7. evidence / file references

- Implementation files: `src/components/DashboardV2.tsx`, `src/components/ui/ExpandedProfileNavigation.tsx`, `src/components/CompactCareerSummary.tsx`, `src/components/ApplicationsSection.tsx`, `src/components/DashboardV2AuthenticatedPreview.tsx`, `src/App.tsx`, `src/styles.css`, `src/career-dashboard-themes.css`.
- Tests/harness: `src/components/DashboardV2.workspaceExpansion.test.tsx`, `src/components/DashboardV2.expandedNavigation.test.tsx`, `src/components/CompactCareerSummary.test.tsx`, `src/components/DashboardV2.careerSummaryIntegration.test.tsx`, `src/components/DashboardV2.careerSummaryEndToEnd.test.tsx`, `src/components/ApplicationsSection.openRequest.test.tsx`, `src/components/ui/ExpandedProfileNavigation.test.tsx`, `tests/e2e/jm-career-workspace-01j-harness.html`, `tests/e2e/jm-career-workspace-01j-harness.tsx`.
- Local QA evidence: `/tmp/opencode/jm-career-dashboard-analytics-01j/demo-qa-results.json`, `auth-qa-results.json`, `qa-demo-final2.log`, `qa-auth-final2.log`, `full-vitest.log` (exit 0), screenshots under `/tmp/opencode/jm-career-dashboard-analytics-01j/shots/` (BEFORE old preview, AFTER standard/expanded 4 themes 390/1440 + 1920, overview summary 4 themes 390/1440, auth overview/expanded 1440/390, `expanded-nav-focus-1440.png`).
- Review evidence: reviewer-01 `ses_d786da427ffeKrZ5twBdb5Ba5k` (`opencode-go/claude-haiku-5-5`) — PASS-WITH-NOTES; Nemo `ses_d786da431ffe754nnv6BJMwKmV` + `ses_d786558feffen7Bulv3nk4HOGG` (`opencode-go/claude-haiku-5-5`) — PASS-WITH-NOTES.
- Session/model evidence: WG-A `ses_d788d7d77ffeAaYcvcc8k9cBKL`; WG-C `ses_d788d7d72ffefSP7A85TIBctCA`; WG-B `ses_d78884a66ffeEXRtD9LlIseNEb`; integration `ses_d78834b97ffeuiZxqJa7bJyTIt`; correction R1 `ses_d787520a7ffeaxDB2jXYQqk0LE`; auth harness `ses_d78747529ffedhWRrzDT8m6gKI` / `ses_d78715af5ffeaT6kYm2a8ghmK8`; correction R2 `ses_d7866b262ffet9M38gVR59ckQj`; all implementers `opencode-go/deepseek-v4.1-flash`.
- Report/audit: this file; `docs/AI_AUDITLOG.md`; `docs/AI_AUDITINDEX.md`; `docs/release-management/REPORT_INDEX.json` / `REPORT_INDEX.md` / `SHA_EVIDENCE.json`.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: YELLOW — all local implementation, QA, review and release gates are green with accepted notes; the single controlled Vercel preview push and live preview smoke remain pending at report commit, and owner browser acceptance is pending.`

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

### 10. Git status

Pre-commit: modified `src/App.tsx`, `src/career-dashboard-themes.css`, `src/components/ApplicationsSection.tsx`, `src/components/DashboardV2.tsx`, `src/components/DashboardV2AuthenticatedPreview.tsx`, `src/styles.css`; new `src/components/ApplicationsSection.openRequest.test.tsx`, `src/components/CompactCareerSummary.test.tsx`, `src/components/CompactCareerSummary.tsx`, `src/components/DashboardV2.careerSummaryEndToEnd.test.tsx`, `src/components/DashboardV2.careerSummaryIntegration.test.tsx`, `src/components/DashboardV2.expandedNavigation.test.tsx`, `src/components/DashboardV2.workspaceExpansion.test.tsx`, `src/components/ui/ExpandedProfileNavigation.test.tsx`, `src/components/ui/ExpandedProfileNavigation.tsx`, `tests/e2e/jm-career-workspace-01j-harness.html`, `tests/e2e/jm-career-workspace-01j-harness.tsx`; plus this report and regenerated audit/report index files. Local baseline `96902540` preserved; remote feature `2e6bef22`/main `a39111df` unchanged at report commit.

### 11. files changed, if any

- `src/App.tsx`
- `src/styles.css`
- `src/career-dashboard-themes.css`
- `src/components/ApplicationsSection.tsx`
- `src/components/DashboardV2.tsx`
- `src/components/DashboardV2AuthenticatedPreview.tsx`
- `src/components/CompactCareerSummary.tsx` (new)
- `src/components/ui/ExpandedProfileNavigation.tsx` (new)
- `src/components/ApplicationsSection.openRequest.test.tsx` (new)
- `src/components/CompactCareerSummary.test.tsx` (new)
- `src/components/DashboardV2.careerSummaryEndToEnd.test.tsx` (new)
- `src/components/DashboardV2.careerSummaryIntegration.test.tsx` (new)
- `src/components/DashboardV2.expandedNavigation.test.tsx` (new)
- `src/components/DashboardV2.workspaceExpansion.test.tsx` (new)
- `src/components/ui/ExpandedProfileNavigation.test.tsx` (new)
- `tests/e2e/jm-career-workspace-01j-harness.html` (new)
- `tests/e2e/jm-career-workspace-01j-harness.tsx` (new)
- `docs/reports/JM-CAREER-DASHBOARD-ANALYTICS-01J-EXPANDED-WORKSPACE-CAREER-SUMMARY-EXECUTION-LOG.md` (new)
- `docs/AI_AUDITLOG.md`
- `docs/AI_AUDITINDEX.md`
- `docs/release-management/REPORT_INDEX.json` / `REPORT_INDEX.md` / `SHA_EVIDENCE.json`

### 12. explicit confirmation when no files were changed

`NOT_APPLICABLE — files changed (see point 11).`

### 13. open questions

- Owner browser acceptance on the Vercel preview and acceptance of documented residual notes (summary card height 297/607 vs 180–220 "sofern sinnvoll"; pre-existing DemoBanner overlap; one-decimal rounding; 100-page cap partial note; MOCEF dirty-discard cancel residual test gap; pre-existing Auth Logout contrast).
- Version `2.16.0` and any main merge/release remain separate owner decisions; version stays `2.15.1`.

### 14. risks

- Vercel preview build/URL verification pending the single authorized push; Vercel queue/quota values `UNKNOWN`; expected two automatic previews from one feature-branch push, max two, no manual deploy; access protection unchanged.
- Auth path was verified with the safe synthetic harness and unit/integration tests, not a real OIDC login/remote RIS backend session; no real personal data used anywhere.
- 100-page cap (~5000 applications) is bounded; summary shows partial note if exceeded, list uses same bound without separate notice. Extra repository reads on overview mount are intentional for the real summary.
- Dirty MOCEF discard-cancel path is implemented and code-reviewed; direct component test of dirty-workflow `window.confirm=false` is not included. Existing browser E2E scripts were not part of the full Vitest suite; dedicated Playwright QA covered demo + auth harness.
- GO included-quota models used; actual billing status `UNKNOWN`; no extra billing enabled; demo/runtime makes no paid AI calls.

### 15. recommended next actions

1. Commit this checkpoint signed on `feature/jm-career-dashboard-analytics-01`, then perform exactly one controlled non-force feature-branch push (no manual deployment) for automatic Vercel previews.
2. Verify both automatic previews are READY and bound to the pushed commit SHA; verify build footer SHA/branch/preview env, public demo entry, compact summary, status drill-down, Career Dashboard access, expanded toggle/navigation, four themes/AUTO, no overflow; record clickable owner URLs in a local post-push addendum (respecting the one-push limit).
3. Owner performs browser acceptance; any follow-up code change requires a new explicit owner decision (one-push limit already used).
4. Keep main, version `2.15.1`, and production unchanged; any `2.16.0` release/merge remains separately gated.

### 16. current resume point

`Checkpoint: preserved 96902540 + 01J working tree/report pending single signed commit and one controlled feature-branch push; after push verify Vercel previews/live demo and record owner URLs in local post-push addendum; no further code changes without owner approval.`

## Post-Push Verification Addendum (recorded locally; no second push)

- **Final status:** `OPTIONAL CENTERED EXPANDED WORKSPACE READY — STANDARD PROFILE PRESERVED — ACCESSIBLE NAVIGATION VERIFIED — COMPACT CAREER SUMMARY VERIFIED — PUBLIC DEMO VERIFIED — VERCEL OWNER PREVIEW READY — STOP FOR OWNER ACCEPTANCE`
- **Timestamp:** `2026-12-18 05:47 UTC`
- **Controlled push (exactly one):** `feature/jm-career-dashboard-analytics-01` → `origin`; remote head verified `982e752d97cfe3227039d4e8a7a8f744e6154719` (signed `G`, includes preserved local doc checkpoint `96902540` + 01J feature/docs commit); `origin/main` remains `a39111df16fb9807e294957393fa2de7aa39e4b7`; no force push, no second push, no PR/merge/tag/release.
- **Automatic Vercel previews (max two, both READY):**
  - `mays-jobsearch`: deployment `https://mays-jobsearch-7zqdoxk4l-maymilly.vercel.app`, branch alias `https://mays-jobsearch-git-feature-jm-career-dashboard-af0f2c-maymilly.vercel.app`, deployment id `dpl_F5AtW4SX4Xk47J3UNVFivHyRf2sg`, target `preview`, Ready in 58 s.
  - `mays-job-matcher`: deployment `https://mays-job-matcher-6v8ur6uu9-maymilly.vercel.app`, branch alias `https://mays-job-matcher-git-feature-jm-career-dashboar-cf2f33-maymilly.vercel.app`, deployment id `dpl_F9YYAJh5hAoW7QnQ5VLQXwPKCeZg`, target `preview`, Ready in ~1 min.
- **Build SHA binding:** GitHub statuses on `982e752d97cfe3227039d4e8a7a8f744e6154719` report `Vercel – mays-jobsearch` success, `Vercel – mays-job-matcher` success and `Vercel Deployments – Maymilly` success; live browser footer verified `Version 2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 982e752` on both deployment URL and branch alias. No manual `vercel deploy`/`--prod`; production deployments remained prior main deployments (`mays-jobsearch-pwr11x5yj…`, `mays-job-matcher-f3b2hgzsd…`).
- **Live preview smoke (Playwright, 10/10 PASS):** public landing page + `Demo ausprobieren` entry; footer build SHA/branch/env; demo Summary with 32 synthetic applications / 7 statuses / `Synthetisch` label / no overflow; status click opens filtered applications with `submitted` selected; Career Dashboard direct opens career area; expanded workspace at 1440 is `1344` px with `48/48` margins, horizontal nav 6 items sticky with 44 px buttons, standard sidebar/mobile switcher hidden; four themes manually switchable with `localStorage` persistence; no RIS/BFF write requests/page errors; expanded 1920 is `1680` px with `120/120` margins and no overflow; mobile 390 demo AUTO dark → `premium-light-2.5d` with 7 rows/sum 32/no overflow.
- **Access protection / production:** unchanged (both projects: no password/SSO protection, `gitForkProtection: true`; `mays-job-matcher` existing `automation-bypass` unchanged); production deployments untouched; no billing change.
- **Boundaries preserved:** main unchanged, production unchanged, version `2.15.1` unchanged, no merge/release/tag, no new dependency, no Orchestra/Guard change, no RIS mutation, no paid AI call in demo.
- **Repository note:** This addendum and regenerated audit/report indexes are committed locally after the single push and are intentionally not pushed again; the remote feature branch remains at the verified preview build SHA `982e752d97cfe3227039d4e8a7a8f744e6154719`.
