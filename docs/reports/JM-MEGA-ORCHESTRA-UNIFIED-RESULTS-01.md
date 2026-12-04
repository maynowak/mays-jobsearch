# JM-MEGA-ORCHESTRA-UNIFIED-RESULTS-01 — Unified Results & Compact Job Cards

**Status:** MANAGED WORK IN PROGRESS — READY FOR CONTROLLED PIPELINES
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
- **JM-UX-37:** compact cards; preparation is preserved in a collapsed `<details>` and remains fully available in the detail dialog.
- **JM-UX-38:** unified action order and bottom action area; grid rows no longer stretch cards to the tallest card.
- **JM-UX-39:** full-width holographic keyword search; responsive toolbar with counts, scored/unscored filter, sort, view and pagination.
- **JM-UX-40:** desktop radar labels are suppressed where they would overlap results; the fixed radar rail has a reserved right gutter; the back-to-top control is icon-only while results are mounted and cannot cover result text. The mobile radar control is inline above the cards.

## Before/after metrics — 1440 px Chromium

Measured with the same synthetic 50-job/10-score dataset and production-like API responses.

| Metric | Before (2.5.0 production layout) | After (branch) |
|---|---:|---:|
| Evaluated card width | 475 px | 475 px |
| Usable card body width | 301 px | **433 px** |
| Card height | 488 px | **385 px** |
| Action block height | 144 px | **105 px** |
| Keyword search width | 455 px | **958 px** |
| Toolbar height | 77 px | 110 px |
| Results header height | 231 px | 297 px (adds counts/filters/page controls) |
| Desktop radar labels over cards | present when hovered | **hidden** (markers keep aria-label/title; mobile list retained) |

The card body gains 132 px usable width (+44%) while the evaluated card loses 103 px height (-21%). The search field becomes full-width (+503 px).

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

These controller PASS statuses were not treated as acceptance. Their findings were carried into the workstate and remediated: page sizes, score-filter count, null-safe title sort, cancelable animation frame, safe http(s) links, removal of the profile console log, radar gutter and compact back-to-top.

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

All screenshots were generated with synthetic jobs and mocked `/api/jobs`/`/api/match`; no production data or real AI calls were used for visual QA.

## AI / privacy / data-flow assessment

No new network endpoint, credential, storage location or AI call was introduced. Keyword highlighting is React text interpolation only; it never uses `innerHTML`. The new `safeExternalUrl` helper restricts job links to `http:`/`https:`. The pre-existing CV search-profile console debug line was removed. No AWS/RIS/Cognito mutation and no extra billing occurred. Background, Intelligence Core and scroll navigators were not redesigned.

## Remaining gates

- Phase 3 independent managed pipelines A/B/C.
- Phase 4 sequential managed mission loop for integration, tests, remediation and independent review.
- Final full suite, build, API syntax, multi-tab regression, responsive/visual QA, `release:verify`, and final auditlog/index commit.

**This report explicitly does not claim the mission complete.**
