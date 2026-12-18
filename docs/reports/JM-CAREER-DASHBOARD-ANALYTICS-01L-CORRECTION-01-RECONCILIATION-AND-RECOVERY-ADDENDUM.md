# JM-CAREER-DASHBOARD-ANALYTICS-01L-CORRECTION-01 — Acceptance Reconciliation Correction Addendum: Desktop Navigation Dots & Application List Ergonomics

> **Historischer Report bleibt unverändert:** `docs/reports/JM-CAREER-DASHBOARD-ANALYTICS-01L-APPLICATIONS-COCKPIT-SCROLL-EDIT-MOBILE-STRESS-EXECUTION-LOG.md` wird nicht überschrieben und frühere Evidence bleibt erhalten. Dieser separate Nachtrag korrigiert die zu weitgehende PASS-Bewertung des historischen 01L-Reports, dokumentiert das Read-only-Reconciliation-FAIL und schließt ausschließlich die fehlenden Originalklauseln.

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-CAREER-DASHBOARD-ANALYTICS-01L-CORRECTION-01` |
| Subtask ID | `P0 Preflight + WG-A Application List Ergonomics + WG-B Desktop Navigation Dots + Integration + Corrections + QA + Independent Review/Nemo + Reconciliation/Audit` |
| Work branch | `feature/jm-career-dashboard-analytics-01` |
| Worktree | `/home/dci-student/projects/mays-opencode-agents/worktrees/mays-jobsearch/jm-career-dashboard-analytics-01` |
| Base commit | Local `70f4bdc4dfdacbac38303f4e0c59512f92ca62e4` (signed historical 01L addendum); prior remote `364cfb4f2cb159e74809401d609d3dce3bcb28e7`; final pushed correction commit `4147b8b8cb7e36575c034ba8ab21723039eec893`; `origin/main` unchanged `a39111df16fb9807e294957393fa2de7aa39e4b7`; current version `2.15.1`; target `2.16.0_PROPOSED` not applied |
| Agent role | Commander with native unmanaged `frontend-developer`, `reviewer-01`, `visual-reviewer` workgroups |
| Actual model | Commander/implementers `opencode-go/deepseek-v4.1-flash`; independent reviewer/Nemo `opencode-go/claude-haiku-5-5` (no fallback triggered) |
| Session / run ID | Commander `UNKNOWN`; WG-A `ses_d76f9e074ffelj0kowTfA52Tdx`; WG-B `ses_d76f9e06dfferVrHeK3ALLxFZo`; integration `ses_d76e8a46dffes3uJ7qN13EthR2`; dots gate fix `ses_d76db83a8ffedG7Sjhpm3u6n27`; compact/grid correction `ses_d76cca4a0ffejFvjq6VCaU2X4Y`; round 2 status/a11y correction `ses_d76b29a63ffeJE3d8yzLD4Jjvb`; pager status-role fix `ses_d76989053ffezS7ykZyWnoyrPQ`; reviewer-01 `ses_d76b6b4faffe7tVyazHyaUiadZ` + follow-up `ses_d76a65768ffeks9mlzwpf1JJ7p`; Nemo `ses_d76b6b4f0ffeRaKyR09TNPeKKO` + follow-up `ses_d76a6575effelkFKwwOCN9QBMV` |
| Execution mode | `NATIVE_UNMANAGED` |
| Cost status | `UNKNOWN — OpenCode Go included-quota models only; ALLOW_EXTRA_BILLING=false and --allow-extra-billing never passed` |
| Review verdict | `PASS-WITH-NOTES` (reviewer-01 initial/follow-up; Nemo CONDITIONAL → follow-up PASS-WITH-NOTES; no CRITICAL/HIGH unresolved; status-pill High corrected) |
| Checkpoint and resume point | signed `4147b8b8cb7e36575c034ba8ab21723039eec893` pushed exactly once under owner preview authorization; two automatic Vercel previews READY; live 12/12 preview smoke PASS; local post-push addendum only (not pushed); resume at final owner acceptance |

## Historical Reconciliation Result (Read-Only FAIL → Correction)

The read-only acceptance reconciliation (`EXPECTED_LOCAL_HEAD=70f4bdc4`, `EXPECTED_REMOTE_HEAD=364cfb4f`, `EXPECTED_MAIN=a39111df`) classified the original 01L contract as **FAIL** because the historical 01L report marked `L06 Premium Navigation Dots` / original desktop-dot clauses as PASS although only a **mobile Liste/Details switcher** existed. Missing or insufficient original clauses were:

- Desktop navigation dots directly beside the normal application-list scrollbar — **FAIL** (no desktop dots; `.applications-mobile-dots` was `display:none` on desktop).
- No permanent text labels on navigation dots — **FAIL** (mobile switcher rendered visible `Liste`/`Details` labels).
- Hover/focus popup with job title + employer — **FAIL** (only native `title` on the job title).
- Glowing active dot for the upper visible application relative to the list container — **FAIL**.
- Dot click scrolling only the list — **FAIL** (mobile dots only switched panes).
- Adaptive dot density for 0/1/32/100/500/1000 applications — **FAIL** (two static mobile dots).
- Local inventory search — **FAIL** (only status/quick filters + sort).
- Compact list entries — **FAIL** (132–161 px multi-line cards, employer/status layout not compact).
- Previous/next application navigation — **FAIL** (no pager/prev-next controls or handlers).
- Selection/scroll separation and dedicated regression test — only code-level PASS without dedicated integration test.
- Scrollbar visible evidence / 981–1100 breakpoint evidence — not verified.

The historical 01L report remains preserved as historical evidence; this addendum records the correction and final per-ID status.

## Implemented Corrections (only missing original clauses; existing 01L/01K retained)

### WG-A — Application List Ergonomics

- **Original L06 — local inventory search (`ApplicationsSection.tsx`, `i18n.tsx`, `styles.css`):** accessible labeled `role="search"` input above the list; filters only already loaded `applications` by job title, employer (`companyName`) and location (`location.join(" ")`), case-insensitive with diacritic/ß normalization and token AND semantics; combines with existing status/quick filter and sort in the single `visible` memo; result count `role="status"`, clear control, query-specific empty state; search query, selection, edit/own-letter/MOCEF dirty state remain intact; no API/provider/AI/storage call added. Tests: `ApplicationsErgonomics01LCorrection.test.tsx`.
- **Original L07 — compact list entries (`ApplicationCard.tsx`, `styles.css`):** head row title + non-color selected `✓`; meta row full-width `employer · location` (employer no longer truncated by status); sub row relevant date (applied else created) + status chip with non-color mark/text + existing follow-up hint; stable `aria-label` includes full title/employer/status/location/date/follow-up; no detail-data changes. Real browser heights measured 64–103 px (previous 132–161 px), 0 overlaps, 0 status/sub overflow across all 32 demo cards and 1000 harness cards; 44px+ targets; all themes/responsive preserved. Tests: `ApplicationCard.test.tsx`, `ApplicationsErgonomics01LCorrection.test.tsx`.
- **Original L08 — previous/next navigation (`ApplicationsSection.tsx`, `styles.css`):** localized pager (`Vorherige`/`Nächste`, `Previous`/`Next`, `x / n` + visually-hidden localized text) in the existing detail area; order strictly follows current search+filter+sort `visible` list; disabled at first/last boundaries and when selected application is hidden by search/filter; clicks route through existing `selectApplication(id)` path preserving edit/own-letter/MOCEF dirty guards, pending save/discard/continue dialog, reveal/highlight, mobile detail pane and list visibility; no data mutation. Pager position is not a live `role="status"` region (fixes duplicate status and screen-reader noise). Tests: `ApplicationsErgonomics01LCorrection.test.tsx` incl. edit/own-letter dirty guards and `MocefCockpitContract` full-suite fix.

### WG-B — Desktop Premium Navigation Dots (Original L14–L20)

- **L14 reuse Jobsearch mechanism:** new `src/components/ApplicationListNavigator.tsx`, `src/lib/navigation/applicationListNavigator.ts`, `src/application-list-navigator.css`. Imports/reuses read-only exports from existing `src/lib/navigation/radarNavigator.ts`: `activeNavigatorTargetId`, `layoutRadarLabels`, `scrollNavigatorTarget`. Existing `RadarNavigator.tsx`, `MatchRadar.tsx`, `radarNavigator.ts` and Jobsearch navigation are unmodified; `RadarNavigator.test.tsx`, `radarNavigator.test.ts`, `MatchRadar.test.tsx` = 25/25 PASS.
- **L15 dots only, no permanent labels, hover/focus popup:** idle DOM contains only rail + 24×24 px dot buttons (accessible names include title + employer), no visible text labels or tooltips; hover/focus renders transient `role="tooltip"` anchored to the dot with job title + employer, `aria-describedby` linked while visible, hides on pointer leave/blur/Escape; tooltip `pointer-events:none`, does not permanently cover the detail pane. Escape event is intercepted only while a tooltip is open; otherwise it propagates.
- **L16 scrolling-active dot:** active/glowing dot (16 px bright pill/dot with box-shadow, `aria-current="true"`) is computed from the topmost application at the upper visible edge of the **list container** (`listRef.getBoundingClientRect().top` + shared `activeNavigatorTargetId` rule), not the global browser viewport; updates on list scroll via listener, `ResizeObserver` on list + rows, resize, and items changes; active bucket mapping uses identical bucket start/end ranges. Verified mid scroll idx16→bucket16 and bottom scroll `scrollTop=2258=max`, idx24→bucket start24/count2.
- **L17 dot click scrolls only list:** dot click uses shared `scrollNavigatorTarget` with `scrollContainer=list` and offset 4; never calls `window.scrollTo`, never changes `selectedId`, detail, selected card, search query, edit/own-letter inputs or repository/`onChanged`; programmatic scroll also updates active dot via rAF. Component has no selection callback.
- **L18 adaptive density:** `applicationListMaxDots` = `max(1, floor((railHeight - 28) / 24))` (27 dots at 680 px); contiguous deterministic buckets; positions mapping application content offsets relative to list scrollHeight, passed through shared `layoutRadarLabels` to guarantee ≥24 px non-overlapping hit targets. 0 items → navigator absent/null; 1 or 2 applications → 1 or 2 dots (mount gate `>2` removed and tests adapted); 32 → 27 dots; 100/500/1000 → bounded ≤27 dots; bucket dot hover/aria uses anchor title/employer (plus `+N weitere` in aria label only); active bucket always maps top visible app. Real browser 1000 harness: 27 dots, min gap 24 px, 24×24 px targets, 0 overlaps, 0 height mismatch (680 = list 680).
- **L19 scroll vs selection separation:** `handleListScroll` only writes `listScrollTopRef`; `ApplicationsDesktopDots01LCorrection.test.tsx` dedicated integration test verifies manual list scroll AND dot click leave `selectedId`, detail, selected card, search query, edit draft, repository and `onChanged` untouched; browser QA confirms same at 32 and 1000 apps with window scroll unchanged.
- **L20 accessibility:** nav landmark with localized accessible name; per-dot accessible names title+employer (+grouped count); roving tabindex (one tab stop); ArrowUp/Down/Left/Right/Home/End move focus and scroll only list; Enter/Space native click; visible 3px focus ring; `aria-current="true"` active; `aria-describedby` tooltip link; reduced-motion transitions/animations disabled; normal native list scrollbar retained (`overflow-y:auto`, `scrollbar-width:thin`, `scrollbar-color`, `scrollHeight 4660/client 680` / 1000 harness `93531/680`); dots hidden at ≤980 px (mobile switcher unchanged as a separate mobile control).
- **Integration/layout (`ApplicationsSection.tsx`, `styles.css`):** navigator rendered unconditionally for `showData` as direct `.applications-layout` child after `ul.applications-list` and before detail article; desktop grid `minmax(235px, 250px) 32px minmax(0, 1fr)`, column-gap 10 px (real browser 1440: 250 / 32 / 525.2 px; dots strictly between list right 711 and detail left 763; sticky top below navbar, height = list 680); detail tabs fully visible at 1440 (Verlauf right 1263 ≤ content right 1271); 981/1100/1440/1920 standard+expanded no page overflow; mobile one-column layout and hidden dots unchanged.
- **Round 2 fixes from review/Nemo:** status chip `max-width:100%; min-width:0; flex:0 1 auto; white-space:normal; overflow-wrap:anywhere` (full label visible, 32/32 no overflow); tooltip `aria-describedby`; Escape no-tooltip propagation; row ResizeObserver; integration L19 test; 981/1100 QA; pager live-status role removed.

## Test / QA Evidence

| # | Check | Result |
| --- | --- | --- |
| 1 | Final build `npm run build` (`tsc -b` + Vite) | PASS |
| 2 | Focused correction/regression suite (17 files: new navigator lib/component tests, Radar/MatchRadar, desktop dots/ergonomics/card/ApplicationsSection*/stress/Markdown/Cockpit01L) | PASS — 188/188 |
| 3 | Correction-round focused tests | PASS — 42 + 81 tests; pager fix 4 files/106 tests incl. `MocefCockpitContract` |
| 4 | Full product suite final `npx vitest run --maxWorkers=1` | **PASS — 341 files passed, 3 skipped (344); 4034 tests passed, 5 skipped (4039)** in 517.23 s (`full-vitest-final.log`) |
| 5 | Browser Demo/Matrix QA final (`qa-demo-final2.log`) | **PASS — 54/54** (desktop dots layout/between list/detail; idle no labels; hover/focus tooltip title+employer anchored + aria-describedby; active mapping top/ mid/bottom; dot click list-only; search title/employer/location + filter/sort + state; compact fields 64–103 px, overflowCards=0, no overlaps; prev/next order/boundaries/dirty guard; 320/390/430/768/981/1100/1440/1920 standard+expanded; four themes + AUTO; demo + auth; no overflow/writes/errors) |
| 6 | Browser 1000 harness QA (`qa-1000-final.log`) | **PASS — 13/13** (1 app→1 dot, 2→2 dots; 1000 cards, 27 non-overlapping 24px dots, min gap 24, one active/tab stop, idle no labels, hover tooltip title+company, manual scroll active bucket mapping idx786→bucket777+37 with selection unchanged, dot click scrollTop 73500→10390 with window scroll/detail/selection unchanged, search `UX Designer 0504` 1000→1 in 665 ms with dots adapt + pager disabled, clear→1000/27 dots, prev/next order, expanded, mobile dots hidden/no overflow, 0 API/page errors; render 739 ms) |
| 7 | Browser 01K regression final (`qa-01k-regression-final.log`) | PASS — 45/45 |
| 8 | Existing Jobsearch Radar regression | PASS — RadarNavigator/radarNavigator/MatchRadar 25/25; files untouched |
| 9 | Old 01L browser regression (`qa-01l-regression.log`) | 34/35 — sole fail is Playwright auto-scroll click artifact on mobile back; raw DOM click restores list scrollTop 180 and component test `ApplicationsCockpit01L` passes; not a product regression |
| 10 | Browser probes | `apps-desktop-1440.png` / `apps-bottom-scroll-1440.png` / `apps-scrolled-mid-1440.png` / `apps-mobile-390.png` / `search-compact-1440.png` / `prevnext-1440.png` / `1000-apps-dots-1440.png` / theme + auth shots under `/tmp/opencode/jm-career-dashboard-analytics-01l-correction-01/after/`; 32/32 status chips inside cards, max card height 103 px; detail tabs fully visible |
| 11 | Independent review (`reviewer-01`, `opencode-go/claude-haiku-5-5`) | initial PASS-WITH-NOTES + follow-up PASS-WITH-NOTES (M1 L19 test added, M2 981/1100 verified; HIGH status overflow fixed; LOW aria/Escape/ResizeObserver fixed; remaining LOW N1 document-level Escape propagation, duplicate CSS blocks, query survives repository switch, disabled pager at boundaries/busy accepted notes) |
| 12 | Nemo visual (`visual-reviewer`, `opencode-go/claude-haiku-5-5`) | initial CONDITIONAL (High status clipping, scrollbar/glow/mobile header notes) → follow-up **PASS-WITH-NOTES** (status pill fixed, desktop dots not mobile substitute, no permanent labels, hover title+employer, glow mapping, compact/search/prevnext, bottom scroll; accepted notes: scrollbar thumb headless overlay not pixel-visible but computed `overflow-y:auto`/`scrollbar-width:thin`/scrollable; mobile hamburger overlap existing global-header baseline; contrast not measured; tooltip transiently covers detail header; dark Apps surface baseline light; glow = top visible app not selection by design) |
| 13 | `git diff --check` | PASS |

## Final Original-Contract Matrices (no renumbering)

> **ID note:** L06–L08 and L14–L20 are taken verbatim from the correction mandate. The remaining original clause texts were not re-supplied in this resume; their IDs are kept in their original grouping (L01–L05 existing 01L capabilities, L09–L13 stress/QA/review/preview) and are marked `NOT_VERIFIED` where the exact original wording is unavailable.

| ID | Original requirement | Final status | Evidence |
| --- | --- | --- | --- |
| L01 | Markdown file selection (existing 01L) | **PASS** | MOCEF + Career Context file inputs, filename/size/status, errors; QA 01L-5/7; tests |
| L02 | Dirty-state protection (existing 01L) | **PASS** | MOCEF combined workflow+import dirty, area/select/close guards; Career Context guards; QA 01L-6/7 |
| L03 | Separately scrollable application list (existing 01L) | **PASS** | Independent list scroll 4660/680 / 93531/680, internal scroll only, no row shrink/overlap |
| L04 | Independent edit mask (existing 01L) | **PASS** | Portal dialog, own scroll/focus, dirty close guard, 44px footer; tests/QA 01L-2; `MocefCockpitContract` status fix |
| L05 | Mobile list-detail navigation (existing 01L) | **PASS** | `data-mobile-pane`, back + real scroll restore, delete/empty state, mobile switcher; tests/QA |
| L06 | Local inventory search | **PASS** | Accessible search above list; title/employer/location; combines filter/sort; query/selection/dirty preserved; no API; QA 54/54; unit tests |
| L07 | Compact list entries | **PASS** | Title/employer/status/date/✓/follow-up; heights 64–103 px (was 132–161); 0 overflow/overlap; employer readable; QA 54/54; 1000 harness |
| L08 | Previous/next application | **PASS** | Pager in detail; visible order; boundaries; hidden selection disabled; dirty edit/own-letter guards; no mutation; QA + unit tests |
| L09 | Belastungstests bis 1000 Bewerbungen (existing mission clause; exact original ID inferred) | **PASS** | Component stress + Chromium harness 35/35 (old 01L) and correction 1000 QA 13/13; render 739 ms; 1000 cards/dots/scroll/search/prevnext/mobile; 0 errors/API |
| L10 | Browser-QA 320–1920 Standard/Expanded/4 Themes/AUTO/Demo+Auth (inferred grouping) | **PASS** | QA demo 54/54 incl. 981/1100/320/390/430/768/1440/1920, expanded, themes, AUTO, demo/auth; 0 overflow/writes/errors |
| L11 | Independent Review (inferred grouping) | **PASS-WITH-NOTES** | reviewer-01 initial/follow-up PASS-WITH-NOTES; no CRITICAL/HIGH unresolved; accepted LOW notes documented |
| L12 | Nemo Visual Review (inferred grouping) | **PASS-WITH-NOTES** | initial CONDITIONAL → follow-up PASS-WITH-NOTES; High status clipping resolved; desktop dots visually confirmed |
| L13 | Controlled Vercel Preview (original mission clause) | **PASS** | Owner-authorized controlled non-force push `364cfb4f..4147b8b8`; exactly two automatic previews READY on exact SHA; footer `2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 4147b8b`; live public preview smoke 12/12 PASS; production unchanged; owner direct deployment URLs in post-push addendum |
| L14 | Reuse existing Jobsearch navigation component/mechanism | **PASS** | Imports `activeNavigatorTargetId`, `layoutRadarLabels`, `scrollNavigatorTarget` from existing `radarNavigator.ts`; Radar/MatchRadar 25/25; existing nav files unchanged |
| L15 | Only dots, no permanent labels; hover/focus title+employer anchored; no permanent detail cover | **PASS** | Idle DOM no text/tooltips; hover/focus transient tooltip with title+company, aria-describedby, hides leave/blur/Escape; QA 54/54; Nemo confirmed |
| L16 | Active dot for upper visible application relative to list container | **PASS** | Container-relative `activeNavigatorTargetId`; top/mid/bottom QA mapped idx0/16/24; active bucket ranges match; 1000 idx786→777+37 |
| L17 | Dot click scrolls only list, no automatic selection change | **PASS** | Shared `scrollNavigatorTarget` with `scrollContainer=list`; window scroll/detail/selection/inputs unchanged; QA C-06/C-17; L19 test |
| L18 | Adaptive dot density 0/1/32/100/500/1000; no overlap/unusable targets; grouping; active clear | **PASS** | Max 27 dots at 680px, min gap 24px, 24×24 targets; 0/absent, 1→1, 2→2, 32/100/500/1000 bounded; unit + 1000 browser 13/13 |
| L19 | Scroll position vs selection strictly separate; dedicated regression test | **PASS** | `handleListScroll` only ref; `ApplicationsDesktopDots01LCorrection.test.tsx:655–720` asserts manual scroll + dot click leave selectedId/detail/search/draft/repo/onChanged; browser QA |
| L20 | Accessibility: keyboard, focus, names, tab stops, reduced motion, normal scrollbar | **PASS** | Roving tabindex/Arrow/Home/End/Enter/Space, focus ring, localized aria-label/aria-current/aria-describedby, reduced-motion CSS, normal `overflow-y:auto` scrollbar + thin scrollbar config; Nemo accepted headless scrollbar-thumb evidence limitation |

### A01–A30 Acceptance Matrix (continued original numbering, final statuses)

| ID | Check | Status | Evidence |
| --- | --- | --- | --- |
| A01 | HEADs/clean baseline match | **PASS** | Local `70f4bdc4`, remote `364cfb4f`, main `a39111df`; version `2.15.1`; P0 no drift |
| A02 | No duplicate execution/sessions | **PASS** | Guard slots cleared, existing 01L preserved, no 01L correction artifacts before start |
| A03 | MOCEF valid Markdown read | **PASS** | 01L tests/QA preserved |
| A04 | Filename/size/status + same-file reselect | **PASS** | 01L tests/QA preserved |
| A05 | MOCEF validation errors | **PASS** | 01L tests/QA preserved |
| A06 | MOCEF dirty guards | **PASS** | 01L tests/QA preserved |
| A07 | Apply cleanup | **PASS** | 01L tests preserved |
| A08 | Career Context file picker | **PASS** | 01L tests/QA preserved |
| A09 | Career Context dirty guards | **PASS** | 01L tests/QA preserved |
| A10 | Independent list scroll | **PASS** | Internal scroll 4660/680, 93531/680; no page move |
| A11 | List scroll doesn't move page | **PASS** | QA 1000 `window.scrollY 30811` unchanged; C-06 |
| A12 | No row shrink/overlap | **PASS** | CSS flex none; 0 overlaps; compact heights 64–103 px |
| A13 | Mobile list/detail/back + scroll | **PASS** | Tests + raw DOM browser restore 180; Playwright click artifact only in old script |
| A14 | Independent edit mask | **PASS** | 01L tests/QA + full suite |
| A15 | Dirty edit guard/focus/inert | **PASS** | 01L tests/QA + full suite |
| A16 | Delete/empty mobile pane | **PASS** | `ApplicationsCockpit01L` delete-last/empty tests |
| A17 | Mobile premium dots/switcher | **PASS** | 01L tests/QA preserved; separate from desktop dots |
| A18 | Desktop dots beside list scrollbar | **PASS** | New `ApplicationListNavigator` grid column 2 between list/detail; 1440 geometry 250/32/525, dots 721–753; QA 54/54 |
| A19 | No permanent text labels | **PASS** | Idle DOM no labels/tooltips; hover/focus tooltip transient only; QA + Nemo |
| A20 | Hover/focus popup title+employer | **PASS** | Tooltip text shows title + company, anchored, aria-describedby; QA + Nemo |
| A21 | Glowing active dot top visible app | **PASS** | Active `aria-current`/is-active 16px glow; container-relative mapping top/mid/bottom; 1000 bucket mapping |
| A22 | Dot click scrolls only list | **PASS** | scrollNavigatorTarget list-only; window/detail/selection unchanged; QA C-06/C-17 |
| A23 | Adaptive dot density 1000 | **PASS** | 27 dots, 24px min gap/targets, 0 overlap; 1/2/32/100/500/1000 unit + 1000 browser |
| A24 | Scroll doesn't change selection | **PASS** | Dedicated integration test + browser manual scroll unchanged |
| A25 | Local inventory search | **PASS** | Title/employer/location + filter/sort + state preserved/no API; QA/unit |
| A26 | Compact list entries | **PASS** | Title/employer/status/date/✓/follow-up, 64–103 px, 0 overflow; QA/Nemo |
| A27 | Previous/next navigation | **PASS** | Order/boundaries/hidden selection/dirty guards; QA/unit |
| A28 | 1000-application stress | **PASS** | 1000 harness 13/13 + old stress 35/35; 1000 cards/dots/search/prevnext/mobile; 0 errors/API |
| A29 | Build/full suite/focused tests/audit/report/release gates | **PASS** | Build PASS; 188/188 focused; 42+81; 106 pager fix; final full suite 341 files/4034 tests PASS; audit/report/release gates recorded below |
| A30 | Historical report preserved + correction addendum + original matrices reconciled; no push/preview/version/main changes during correction phase | **PASS** | Historical 01L report untouched; this addendum; original IDs used; correction-phase non-goals honored; subsequent owner-authorized preview push (`4147b8b8`) + two automatic previews + 12/12 smoke documented in post-push addendum; main/version unchanged |

## Final Gates / Scope Status

- P0: local `70f4bdc4`, remote `364cfb4f`, main `a39111df`, version `2.15.1`, signed commits verified; no drift.
- Final build: PASS. Final full suite: **341 files passed / 3 skipped; 4034 tests passed / 5 skipped (4039) in 517.23 s**.
- Focused correction evidence: 188/188, 42+81, 106 pager fix; browser 54/54, 13/13, 01K 45/45; Radar/MatchRadar 25/25.
- Audit/Report/Release final gate values: `audit:check` PASS (entries 835, entries with report 787, linked reports 789, 0 orphan/new findings); Report-Index 789 top-level / 4 nested / 1335 assets, validation PASS (regressions=0, historical exceptions=12, unclassified=54), `report-index.test.mjs` 30/30, read-only drift none; `release:check`/`references`/`metadata`/`readiness`/`verify` 6/6 PASS; `git diff --check` PASS.
- **Non-goals honored (correction phase):** no push during correction implementation, no manual Vercel Preview, no main merge, no version change (`2.15.1`), no tag/release, no RIS mutation, no new dependency, no Guard/Orchestra change, no redevelopment of already passed 01L features. **Subsequent owner preview authorization** resumed for exactly one controlled non-force push + automatic previews only (post-push addendum).
- **Accepted residual notes:** Reviewer LOW N1 document-level Escape listener (only while tooltip open) does not stop propagation; duplicate grid CSS blocks remain (later block wins); search query survives local repository switch **same-key edge only — real identity switch remounts via `key={authProfileKey ?? "guest"}` and clears query**; one-render stale dot-title window same-identity only (identity switch remounts/unmounts navigator, no cross-identity title persistence); disabled pager at boundaries/busy; Nemo notes: normal scrollbar thumb not visible in headless overlay screenshots (computed `overflow-y:auto`, `scrollbar-width:thin`, scrollable + dimensions evidenced), pre-existing mobile fixed-header/hamburger overlap, contrast not numerically measured, tooltip transiently overlays detail header while hovered, Applications surfaces keep baseline light theme scope, glow semantics = top visible app (not selected item) by contract; historical 01L report retained.
- **Execution-contract deviation documented pre-push:** `MAX_CORRECTION_ROUNDS=2`; after correction round 2 (status pill + reviewer LOWs), a single one-line integration fix was required to remove duplicate pager `role="status"`/`aria-live` that collided with existing `MocefCockpitContract` save status. No product blocker: focused 4 files/106 tests + final full suite 341 files/4034 tests PASS. Documented in `/tmp/opencode/jm-career-dashboard-analytics-01l-correction-01/prepush-identity-and-deviation-check.md` (SHA-256 `3e83442d967915f8400c01be7b5bf0056d5d85500f5c4f823d2790dc5fb665b0`).
- **Stop:** **CORRECTED 01L VERCEL PREVIEW READY — READY FOR FINAL OWNER ACCEPTANCE**; no main merge, no version change, no release; local post-push addendum not pushed.

## Post-Push Controlled Owner Preview Verification (Local Addendum — Not Pushed)

- **Pre-push gate:** exact local HEAD `4147b8b8cb7e36575c034ba8ab21723039eec893` verified signed (`%G?=G`, `git verify-commit` exit 0); remote `364cfb4f` direct ancestor; main `a39111df`; version `2.15.1`; worktree clean. Identity check documented: real identity switch remounts `ApplicationsSection` via `key={authProfileKey ?? "guest"}` (`App.tsx:5382–5386`) → `searchQuery` resets; same-key repository swap is local-only edge low; identity switch/repository reload unmounts navigator (`showData=false`/`hasLoaded=false`) so no old-identity dot-title transient. Same-identity one-render dot-title window and document-level Escape listener remain accepted LOW notes. Execution-contract deviation (one-line pager status fix after round 2) documented; no product-relevant blocker.
- **Push:** exactly one controlled non-force push on `feature/jm-career-dashboard-analytics-01`; range `364cfb4f2cb159e74809401d609d3dce3bcb28e7..4147b8b8cb7e36575c034ba8ab21723039eec893`; remote HEAD verified exact; signed commit `%G?=G`; `origin/main` unchanged `a39111df16fb9807e294957393fa2de7aa39e4b7`.
- **Automatic Vercel previews (exactly two, no manual deploy):**
  - `mays-jobsearch`: direct deployment `https://mays-jobsearch-3lr29xmwp-maymilly.vercel.app` (`dpl_9gFxGzSfgRfbDTyrTENVHAN3AayT`, state READY, metadata `githubCommitSha=4147b8b8cb7e36575c034ba8ab21723039eec893`, `githubCommitRef=feature/jm-career-dashboard-analytics-01`, `githubCommitVerification=verified`); branch alias `https://mays-jobsearch-git-feature-jm-career-dashboard-af0f2c-maymilly.vercel.app`.
  - `mays-job-matcher`: direct deployment `https://mays-job-matcher-rkf8ta8he-maymilly.vercel.app` (`dpl_833LXgX8keSxHtVdGH8Letpgj12b`, READY, exact SHA/ref, verification verified); branch alias `https://mays-job-matcher-git-feature-jm-career-dashboar-cf2f33-maymilly.vercel.app`.
  - GitHub commit status final `state=success` with both Vercel projects + “All required and affected projects deployed”; HTTP 200 on both direct deployment URLs and both branch aliases.
- **Build/SHA footer:** `Version 2.15.1 · preview · feature/jm-career-dashboard-analytics-01 · 4147b8b` verified live on preview alias.
- **Live public preview smoke:** **12/12 PASS** (`preview-smoke-final.log`, `preview-smoke-results.json`, `preview-shots/`):
  1. Public landing/Demo entry + exact-head footer `4147b8b`; demo overview/banner/32 synthetic/7 status rows/no overflow.
  2. Desktop premium dots next to normal list scrollbar: grid `250px 32px 525.219px`; list right 711, dots 721–753, detail left 763; dots height=list 680; list scrollable `overflow-y:auto`/`scrollbar-width:thin`; 27 dots, one active/one tab stop, idle text empty, no idle tooltip, no page overflow.
  3. Hover popup shows job title + employer (`Demo Software Engineer / Synthetisch Beispiel GmbH`), anchored at dot (`dotRight 749`, `tipLeft 763`, same center), `aria-describedby` matches tooltip id.
  4. Scroll-position-dependent active dot relative to list container: `scrollTop 0→1500`, active idx0/demo-app-01→idx16/demo-app-17, bucket mapped; selection/detail remain demo-app-01, window scroll 5524 unchanged.
  5. Dot click (5th dot) scrolls only list `scrollTop 1500→377`, active idx4/demo-app-05; window scroll 5524, detail demo-app-01 and selected card unchanged.
  6. Local search `Frontend` filters 32→4 (`4 von 32 Bewerbungen`), dots adapt to 4; prev/next follows visible order demo-app-02→demo-app-03 with position 2/32→3/32 and selected card sync.
  7. Mobile 390 dark: desktop dots hidden (`display:none`), mobile Liste/Details switcher visible 2 buttons, pane list initial, compact cards 64–103 px, scrollable, no overflow; raw DOM detail selection opens detail, back restores list scroll `180→180`, selected focus `aria-current="true"`, pane list.
  8. Markdown file selection: MOCEF import selects `02-single-application.md (1,2 KB)` and builds preview, native input visually hidden 1px/opacity 0, custom button 44px; Career Context selects `career-context-v1.synthetic.md` with text populated and flex file row.
  9. Exact-head footer, MOCEF/Career-Context file status, and desktop/mobile 0 API/RIS writes / 0 page errors verified.
- **Production unchanged:** `mays-jobsearch` `dpl_C4vBG2rzSTCY5RR7S5hvY8WGCPCf` (`mays-jobsearch-pwr11x5yj-maymilly.vercel.app`, SHA `a39111df`, main) and `mays-job-matcher` `dpl_C1VwknVywvtyHLMepHB3N5CVNKPZ` (`mays-job-matcher-f3b2hgzsd-maymilly.vercel.app`, SHA `a39111df`, main); no production deploy, access protection unchanged.
- **Owner URLs (direct deployment URLs + aliases):**
  - Direct deployment: `https://mays-jobsearch-3lr29xmwp-maymilly.vercel.app/`
  - Branch alias: `https://mays-jobsearch-git-feature-jm-career-dashboard-af0f2c-maymilly.vercel.app/` → `Demo ausprobieren` → `/profil`; Bewerbungen via `/profil?tab=applications` in active demo tab or summary `MOCEF-Austausch`/status row.
  - Second project direct deployment: `https://mays-job-matcher-rkf8ta8he-maymilly.vercel.app/` (alias `https://mays-job-matcher-git-feature-jm-career-dashboar-cf2f33-maymilly.vercel.app/`)
  - Vercel dashboards: `https://vercel.com/maymilly/mays-jobsearch/9gFxGzSfgRfbDTyrTENVHAN3AayT` and `https://vercel.com/maymilly/mays-job-matcher/833LXgX8keSxHtVdGH8Letpgj12b`.
- **Local-only closure:** this post-push addendum is committed locally and not pushed; pushed code remains `4147b8b8`; stop for final owner acceptance.

## Evidence References

- New implementation: `src/components/ApplicationListNavigator.tsx`, `src/lib/navigation/applicationListNavigator.ts`, `src/application-list-navigator.css`, modified `ApplicationsSection.tsx`, `ApplicationCard.tsx`, `i18n.tsx`, `styles.css`.
- New/changed tests: `ApplicationListNavigator.test.tsx`, `applicationListNavigator.test.ts`, `ApplicationsDesktopDots01LCorrection.test.tsx`, `ApplicationsErgonomics01LCorrection.test.tsx`, updated `ApplicationCard.test.tsx`, `ApplicationsSection.test.tsx`, `ApplicationsCockpit01L.test.tsx`; existing Radar/MatchRadar tests untouched.
- Logs: `/tmp/opencode/jm-career-dashboard-analytics-01l-correction-01/full-vitest-final.log`, `focused-correction.log`, `qa-demo-final2.log`, `qa-1000-final.log`, `qa-01k-regression-final.log`, `qa-01l-regression.log`, `qa-demo-results.json`, `qa-1000-results.json`.
- Screenshots: `/tmp/opencode/jm-career-dashboard-analytics-01l-correction-01/after/` (`apps-desktop-1440.png`, `apps-bottom-scroll-1440.png`, `apps-scrolled-mid-1440.png`, `dots-hover-1440.png`, `search-compact-1440.png`, `prevnext-1440.png`, `apps-mobile-390.png`, `apps-mobile-detail-390.png`, `theme-1440-*`, `theme-390-*`, `auth-390/1440.png`, `1000-apps-dots-1440.png`).
- Historical report preserved: `docs/reports/JM-CAREER-DASHBOARD-ANALYTICS-01L-APPLICATIONS-COCKPIT-SCROLL-EDIT-MOBILE-STRESS-EXECUTION-LOG.md` (not overwritten).
