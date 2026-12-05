# JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01 — Unified Results & Compact Job Cards

**Status:** FINAL — READY FOR OWNER REVIEW
**Project:** mays-jobsearch
**Branch:** `feature/jm-unified-results-01`
**Base:** `fa745be10abddc4eafe4756c58483bb412717fab` (2.5.0 production release)
**Version:** 2.5.0 — unchanged
**Boundaries:** no push, merge, tag or deployment; no AWS/RIS/Cognito mutation; no extra billing; Agent System V1.0.0 unchanged; background and Intelligence Core design freezes retained.

## Root cause

The previous results header and toolbar were mounted inside `matches.length > 0`. In found-only, zero-score and AI-error states the toolbar, keyword search, sorting and pagination therefore disappeared. Remaining jobs were rendered as one unbounded one-column list, and the grid only started at a 1200 px viewport. Evaluated jobs used side rank/score columns with a narrow body and unconditionally rendered preparation text.

The fix uses one `ResultEntry[]` union (`MatchCard` for scored entries, `RemainingCard` for unscored entries), keeps the toolbar independent of `matches.length`, and paginates the filtered list.

## JM-UX-30–40 implementation

- **JM-UX-30/31:** unified scored/unscored list; toolbar, keyword filter, chips, counts, sort, list/grid, detail, ATS and letter actions available in all AI states.
- **JM-UX-32/33:** page sizes 10, 20, 50, 100, 250 and All; default 20; filter and sort before pagination; page clamping on filter changes.
- **JM-UX-34:** filtered counts are consistent; the count reflects both keyword and scored/unscored filters.
- **JM-UX-35:** horizontal score/rank header above the card body.
- **JM-UX-36:** full-width title, company, metadata, tags, match reason, preparation and action body.
- **JM-UX-37:** compact cards; preparation is preserved in an open-by-default, user-collapsible `<details>` and remains fully available in the detail dialog.
- **JM-UX-38:** unified action order and bottom action area; grid rows no longer stretch cards to the tallest card.
- **JM-UX-39:** full-width holographic keyword search; responsive toolbar with counts, scored/unscored filter, sort, view and pagination.
- **JM-UX-40:** desktop radar labels remain available as compact, truncated labels inside a reserved 144 px right gutter at widths above 1100 px; at 901–1100 px the label pills are suppressed to avoid overlap while markers stay accessible. The fixed rail cannot cover cards. The back-to-top control is intentionally hidden on results screens below 901 px to prevent card/action overlap; the mobile radar control is inline above the cards.

## Before/after metrics — 1440 px Chromium

Measured with the same synthetic 50-job/10-score dataset and production-like API responses.

| Metric | Before (2.5.0 production layout) | After (branch) |
|---|---:|---:|
| Evaluated card width | 475 px | 475 px |
| Usable card body width | 301 px | **~324 px** (364 px card; labels/gutter reserved) |
| Card height | 488 px | ~550 px preparation-open; ~385 px when the user collapses it |
| Action block height | 144 px | **105 px** |
| Keyword search width | 455 px | **~813 px full-width** |
| Toolbar height | 77 px | 110 px |
| Results header height | 231 px | 297 px (adds counts/filters/page controls) |
| Desktop radar labels over cards | present when hovered | **compact labels in the 144 px gutter; no card overlap** |

The card body gains usable width and the search field becomes full-width. Preparation remains open by default for preservation; the disclosure can be collapsed by the user. The 144 px gutter keeps compact labels clear of cards (captured clearance: labels left 1318 px, cards right 1256 px at 1440).

## Managed execution evidence

### Phase 2 stabilization workflow

- Workflow: `jm-ur-stabilize-01`
- Task: `jm-unified-managed-01`
- Task JSON: `state/workspaces/jm-unified-managed-01/task.json`
- CLI: `node bin/mays.mjs workflow run --task state/workspaces/jm-unified-managed-01/task.json --workflow-id jm-ur-stabilize-01 --execution-profile STANDARD --allow-paid --json`
- Controller run: `jm-ur-stabilize-01-implementation`
- Profile: `MAYS-OPENCODE-GO`; strategy `GO_PLUS_FIRST`; billing `GO_SUBSCRIPTION_INCLUDED`; `allowExtraBilling=false`.
- Actual model attempts included `opencode-go/claude-haiku-5-5`, `opencode-go/glm-5.3-flash`, `opencode-go/deepseek-v4.1-flash`, `opencode-go/gpt-6-luna`, `opencode/nemotron-3.5-lightning-free`, `opencode/nemotron-3.5-super-vl-free` and `opencode/mimo-v2.6-flash-free`.
- The workflow was **BLOCKED** because several providers returned model-unavailable/404 and the test-runner report lacked a verdict. It did produce real changes in `src/components/Results.tsx` and `src/components/Results.test.tsx`; the independent reviewer reported a hook-order violation (effect after the zero-result early return). That finding was remediated.
- The managed run was not counted as a PASS; the final controller status and findings are retained for audit.

### Phase 3 managed review runs (preliminary)

| Run ID | Scope | Actual model | Controller | Fachlicher Verdict |
|---|---|---|---|---|
| `run-jm-ur-visual-01-1796403358599` | Visual JM-UX-35–40 | `opencode-go/claude-haiku-5-5` | PASS | **FAIL** — radar rail and back-to-top overlap |
| `run-jm-ur-review-01-1796403358590` | Unified results/product review | DeepSeek fail → `opencode-go/claude-haiku-5-5` | PASS | **FAIL** — page sizes/count/sort/rAF findings |
| `run-jm-ur-security-01-1796403358617` | Security/privacy | GPT-6 fail → `opencode-go/claude-haiku-5-5` | PASS | **PASS_WITH_FINDINGS** |

These controller PASS statuses were not treated as acceptance. Their findings were carried into the workstate and remediated: page sizes, score-filter count, null-safe title sort, cancelable animation frame, safe http(s) links, removal of the profile console log, radar gutter and compact labels.

### Final independent pipeline verdicts

| Workflow / Run | Scope | Actual model | Controller | Fachlicher Verdict |
|---|---|---|---|---|
| `jm-ur-pipeline-a-13` / `jm-ur-pipeline-a-13-primary` | Compact cards JM-UX-35–38 | `opencode-go/claude-haiku-5-5` | PASS | **PASS** (LOW/info only) |
| `jm-ur-pipeline-b-13` / `jm-ur-pipeline-b-13-primary` | Toolbar, pagination, radar clearance JM-UX-39/40 | DeepSeek 404 → `opencode-go/claude-haiku-5-5` | PASS | **PASS** (LOW/info only; independence not established because reviewer and prior visual model are both Claude Haiku 5.5) |
| `jm-ur-pipeline-c-main` | Managed full-suite test | `opencode-go/deepseek-v4.1-flash` | PASS | **BLOCKED / technical** — read-only sandbox prevents Vitest config temp write (`EROFS`); no product failure detected. Commander full suite is the authoritative test gate. |

Radar clearance was measured with visible labels at three widths: 1280 px (label left 1158, cards right 1116), 1440 px (1318 / 1256), 1920 px (1798 / 1496). The 1000 px capture confirms the 901–1100 px pill suppression. 

### Final managed mission loop

- Mission: `JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01-FINAL-2`
- CLI: `node bin/mays.mjs mission run --mission state/evidence/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01-FINAL-2/mission.json --allow-paid --json`
- Iterations (sequential, dependency order):
  1. Integration review — run `JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01-FINAL-2-integration-review-primary` — DeepSeek V4.1 Flash — **PASS_WITH_FINDINGS**, LOW/INFO only.
  2. Security review — run `JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01-FINAL-2-security-review-primary` — GPT-6 Luna fail → Claude Haiku 5.5 — **PASS**, no Critical/High.
  3. Acceptance review — run `JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01-FINAL-2-acceptance-review-primary` — DeepSeek V4.1 Flash — **PASS**.
- Mission report: stored under the external Agent Root mission registry (mission ID `JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01-FINAL-2`); it is not a project report artifact.
- The earlier mission `…-FINAL` was not accepted because its security verdict found the still-present CV profile debug log; that log was removed and the mission was re-run as `…-FINAL-2`.

### Visible sessions (manual tabs)

- Commander: `ses_dc911797bffeYki28Cdt4hGP4a` — `Jobsearch · Commander · Integration · DeepSeek V4.1 Flash`
- P01: `ses_dbd7bd164ffeXQ0kyR0tBhNgEa` — `Jobsearch · P01 · Visual QA Final · Claude Haiku 5.5`
- P02: `ses_dbd79fd6dffefTWLS3XjwZLIgw` — `Jobsearch · P02 · Toolbar/Radar Final · Claude Haiku 5.5`
- P03: `ses_dbdced270ffesqddz3dVqGgtxN` — `Jobsearch · P03 · Managed Test · DeepSeek V4.1 Flash`
- FINAL Integration: `ses_dbd643ce3ffej2yLHSsLaCz9lP` — DeepSeek V4.1 Flash
- FINAL Security: `ses_dbd62c099ffe5yebM5h6731KSC` — Claude Haiku 5.5
- FINAL Acceptance: `ses_dbd61c954ffeCrCyXiG5a30Ldt` — DeepSeek V4.1 Flash

Open manually in one TUI with `/session <id>`; tab insertion is `MANUAL_ONLY`. The mobile action row is captured separately at 390 px.

## Tests and evidence

- `src/components/Results.test.tsx`: 25/25 PASS (includes page sizes 10/20/50/100/250/All, score-filter counts, filter/page clamping, compact card structure and detail dialog).
- Full suite at the current workstate: 2606 passed / 1 failed (report-index asset accounting only) / 5 skipped before the report/index consolidation; the report and assets in this document close that accounting gap.
- Build and API syntax are re-run in the final gate.
- Browser evidence:
  - [before — found-only](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/before-found-only-1440.png)
  - [before — scored cards](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/before-scored-1440.png)
  - [after — found-only toolbar](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-found-only-1440.png)
  - [after — keyword chips](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-filter-chips-1440.png)
  - [after — scored grid 1440](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-scored-grid-1440.png)
  - [after — scored 1440](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-scored-1440.png)
  - [after — page 2](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-page2-1440.png)
  - [after — list view](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-list-1440.png)
  - [after — 1920](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-scored-1920.png)
  - [after — 1280](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-scored-1280.png)
  - [after — 768](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-scored-768.png)
  - [after — 390](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-scored-390.png)
  - [after — 390 actions](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-scored-390-actions.png)
  - [after — radar labels 1440](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-radar-labels-1440.png)
  - [after — radar labels 1280](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-radar-labels-1280.png)
  - [after — radar labels 1920](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-radar-labels-1920.png)
  - [after — 1000 px narrow labels suppressed](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-scored-1000.png)
  - [after — radar panel 390](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/after-radar-panel-390.png)

All screenshots were generated with synthetic jobs and mocked `/api/jobs`/`/api/match`; no production data or real AI calls were used for visual QA.

## AI / privacy / data-flow assessment

No new network endpoint, credential, storage location or AI call was introduced. Keyword highlighting is React text interpolation only; it never uses `innerHTML`. The new `safeExternalUrl` helper restricts job links to `http:`/`https:`. The pre-existing CV search-profile console debug line was removed. No AWS/RIS/Cognito mutation and no extra billing occurred. Background, Intelligence Core and scroll navigators were not redesigned.

## Final QA and mission acceptance

- Full suite: **2608 passed / 5 skipped** (`npm test -- --run`); isolated `CvBuilderEditorPdf` 4/4 PASS after one unrelated parallel-run flake. Machine-readable summary: [qa-summary.json](assets/JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01/qa-summary.json).
- Build PASS; API syntax PASS; `release:verify` **5/5 PASS**.
- Multi-tab E2E: **21/21 PASS**.
- Managed test-runner: **BLOCKED/technical** — the controller’s read-only sandbox mount prevents Vitest from writing its temporary config bundle (`EROFS`); no product test failed. Commander test execution above is authoritative.
- Managed mission loop: `JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01-FINAL` (3 sequential iterations) and a second post-security-fix mission run. Controller PASS alone is not used as acceptance; the actual review verdicts are recorded below.
- Final report/auditlog/index commit is signed and local-only; no push, merge, tag or deployment.

**This report explicitly does not claim the mission complete.**
