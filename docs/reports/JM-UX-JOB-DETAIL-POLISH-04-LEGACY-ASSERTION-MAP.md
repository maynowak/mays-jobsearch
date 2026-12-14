# JM-UX-JOB-DETAIL-POLISH-04 — Legacy Assertion Map (Final Correction Round)

| Feld | Wert |
|---|---|
| Task ID | `JM-UX-JOB-DETAIL-POLISH-04` (final correction round) |
| Branch | `feature/jm-ux-job-detail-polish-04` @ `79a7a967` |
| Target harness | `tests/e2e/jm-ux-job-description-01-acceptance.mjs` |
| Baseline run | exit 1 — **110 problems**: **108 legacy description-block assertions** + D03 + D09 |
| Outcome | 108 legacy assertions adapted to the approved POLISH-04 contract, none deleted, security/integrity assertions unchanged |

## Baseline inventory (before adaptation)

The 108 stale failures were produced by exactly three old expectations, repeated over the 36 partial-card matrix cells
(2 languages `de`/`en` = 2, 2 views `grid`/`list` = 2, 3 widths `1440`/`768`/`390` = 3, 3 shortened-copy cards
`scoredPartial`/`unscoredPartial`/`unscoredAdzunaPartial` = 3; `2 × 2 × 3 × 3 = 36` cells × 3 assertions = **108**):

1. `summary has 1 child elements, expected plain text` — 36×
2. `shortened preview changed ("ANFANG-MARKER ...")` — 36×
3. `hint count 0, expected exactly 1 → []` — 36×

The two remaining baseline failures were product defects, not legacy assertions: `[interaction] D03` and
`[interaction] D09` (both fixed and verified in this round).

## Replaced assertions

### Group 1 of 3 — Plain-text-only `<summary>` child structure

| Field | Value |
|---|---|
| OLD_EXPECTATION | `c.summaryChildElements !== 0` fails with `summary has N child elements, expected plain text`; the summary had to contain zero element children. |
| NEW_EXPECTATION | The preview is read from the leading text node (`summary.childNodes[0]`). The summary may contain **only** the compact `.desc-quality` indicator as an element child (`unexpectedSummaryChildren === 0`); visible markup stays forbidden (`summaryHasMarkup === false`). Every shortened card must show exactly one `.desc-quality` indicator inline in the summary row (`indicatorInSummary === true`), with `data-description-integrity="suspected"`, a non-empty i18n `aria-label`, `aria-hidden="true"` glyph, and a non-transparent yellow glyph background. Full/empty/BA-empty cards must show zero indicators. |
| REASON | Approved POLISH-04 contract puts the compact yellow quality indicator inline in the collapsed summary of `MatchCard`/`RemainingCard`; the pre-POLISH-04 "plain-text-only summary" invariant is superseded. The preview text itself remains plain text without markup. |
| TEST_REFERENCE | All 36 partial-card cells below. |

### Group 2 of 3 — Shortened preview text extraction

| Field | Value |
|---|---|
| OLD_EXPECTATION | `preview !== PARTIAL_TEXT` fails with `shortened preview changed ("ANFANG-MARKER ...")`. The old code sliced label + preview from `summary.textContent`, which now includes the indicator glyph `i`; the preview had to equal the old summary text minus the label. |
| NEW_EXPECTATION | `preview` is sliced from the leading summary text node only (indicator glyph excluded) and must equal `PARTIAL_TEXT` exactly (141 chars, inside the 203 budget, no invented ellipsis). Long complete descriptions keep the unchanged compact preview contract: starts with `ANFANG-MARKER`, ends with `…`, length ≥150 and ≤203, contains no `ENDE-MARKER`. |
| REASON | The approved compact preview is unchanged in content; only the summary composition changed (indicator is now a sibling element). Measuring the text node preserves the strengthened preview assertions instead of dropping them. |
| TEST_REFERENCE | All 36 partial-card cells below. |

### Group 3 of 3 — Permanent partial-description warning note

| Field | Value |
|---|---|
| OLD_EXPECTATION | Partial cards had to render exactly one `role="note"` with `HINT_TEXT[lang].partial` ("Diese Quelle liefert nur eine gekürzte Beschreibung …"). |
| NEW_EXPECTATION | Partial cards render **zero** `role="note"` elements (no permanent warning block); the compact yellow indicator in the summary speaks for the shortened copy instead. The genuinely empty card still has exactly one `role="note"` with the unchanged `HINT_TEXT[lang].empty` wording; full and BA-empty cards have zero notes. The expanded `<details>` still reveals the full `PARTIAL_TEXT` (length 141) and the indicator/note state stays stable across expand/collapse. Adzuna stays non-enrichable: the dialog shows its one unchanged `loadUnavailable` note and triggers zero `/api/job-details` calls. |
| REASON | Approved POLISH-04 contract replaces the large/permanent warning block with the quiet inline indicator and keeps the detailed explanation in the expanded card/detail dialog. |
| TEST_REFERENCE | All 36 partial-card cells below. |

## TEST_REFERENCE — all 36 partial-card cells (each cell applies to Groups 1, 2 and 3)

Format: `[lang] view@width card` (identifier emitted by the harness `checks.txt` / `problems`).

| # | TEST_REFERENCE |
|---:|---|
| 1 | `[de] grid@1440 scoredPartial` |
| 2 | `[de] grid@1440 unscoredPartial` |
| 3 | `[de] grid@1440 unscoredAdzunaPartial` |
| 4 | `[de] grid@768 scoredPartial` |
| 5 | `[de] grid@768 unscoredPartial` |
| 6 | `[de] grid@768 unscoredAdzunaPartial` |
| 7 | `[de] grid@390 scoredPartial` |
| 8 | `[de] grid@390 unscoredPartial` |
| 9 | `[de] grid@390 unscoredAdzunaPartial` |
| 10 | `[de] list@1440 scoredPartial` |
| 11 | `[de] list@1440 unscoredPartial` |
| 12 | `[de] list@1440 unscoredAdzunaPartial` |
| 13 | `[de] list@768 scoredPartial` |
| 14 | `[de] list@768 unscoredPartial` |
| 15 | `[de] list@768 unscoredAdzunaPartial` |
| 16 | `[de] list@390 scoredPartial` |
| 17 | `[de] list@390 unscoredPartial` |
| 18 | `[de] list@390 unscoredAdzunaPartial` |
| 19 | `[en] grid@1440 scoredPartial` |
| 20 | `[en] grid@1440 unscoredPartial` |
| 21 | `[en] grid@1440 unscoredAdzunaPartial` |
| 22 | `[en] grid@768 scoredPartial` |
| 23 | `[en] grid@768 unscoredPartial` |
| 24 | `[en] grid@768 unscoredAdzunaPartial` |
| 25 | `[en] grid@390 scoredPartial` |
| 26 | `[en] grid@390 unscoredPartial` |
| 27 | `[en] grid@390 unscoredAdzunaPartial` |
| 28 | `[en] list@1440 scoredPartial` |
| 29 | `[en] list@1440 unscoredPartial` |
| 30 | `[en] list@1440 unscoredAdzunaPartial` |
| 31 | `[en] list@768 scoredPartial` |
| 32 | `[en] list@768 unscoredPartial` |
| 33 | `[en] list@768 unscoredAdzunaPartial` |
| 34 | `[en] list@390 scoredPartial` |
| 35 | `[en] list@390 unscoredPartial` |
| 36 | `[en] list@390 unscoredAdzunaPartial` |

Count check: 36 cells × 3 replaced assertion groups = **108 replaced assertions**. No assertion was deleted.

## Preserved (not weakened) assertions

- Details exist/closes on load, body not rendered and not visible while collapsed, full body renders on expand, full text
  (start/middle/end, length > preview) intact, collapse restores compact state.
- Preview budget (203), ellipsis, start marker, absence of end marker in long preview, no visible markup, no clamp.
- Horizontal overflow tolerance (`scrollWidth - clientWidth <= 2`) in every language/view/width combination, closed and expanded.
- Exactly one `role="note"` with unchanged wording for the genuinely empty card; zero notes for full, BA-empty and partial cards.
- No eager `/api/job-details`: sufficient dialog triggers 0 requests; BA empty auto-loads exactly once; Adzuna triggers 0 requests and keeps the original link; dialog notes/status assertions unchanged.
- Dialog quality/description assertions and all unit/contract suites (see execution report).

## Additional harness changes in this correction round (not legacy assertion replacements)

| Change | Purpose | Reference |
|---|---|---|
| Preflight port check `assertPortFree(5189)` + `--host 127.0.0.1 --strictPort` + child exit detection + Vite `Local:` bind marker + only child is killed | Fail closed on an occupied port / stale foreign dev server; spawn/bind identity verifiable; no foreign process is killed; no leaked child on failure (`process.exitCode` instead of `process.exit`) | `tests/e2e/jm-ux-job-description-01-acceptance.mjs` |
| `D03` used undefined `cardSel` for the disclosure check in the touch context | Harness bug fixed to `touchCardSel`; D03 now verifies the tap-opened tooltip and untouched disclosure separately from D04-touch (second tap closes) | `runInteractionChecks` D03 / D04-touch |
| `D02` now also presses Enter and Space on the focused trigger | Verifies consistent keyboard activation: a trigger that just opened must not close on Enter/Space and must not toggle the disclosure | `runInteractionChecks` D02 |
| `D09` adds action-bar click (dialog closes on its primary action) and a 320/390/430/768/1440 responsive dialog matrix | Closes JDP-06 and verifies panel inside padded viewport, no overflow/overlap, header/footer reachable, action buttons visible/hit-testable, long description scrollable | `runInteractionChecks` D09 / D09-responsive |
| Touch rows labeled explicitly | `touch emulation (Playwright), not physical hardware` | `interactions.txt` / `description.txt` |
