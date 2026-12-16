# JM-PRODUCT-UX-FINETUNING-01 — Numeric Contrast Evidence (AFTER)

- **Task ID:** `JM-PRODUCT-UX-FINETUNING-01` (Wave 7 — Visual Documentation Contract)
- **Branch:** `integration/jm-product-ux-finetuning-01` (LOCAL ONLY; no push, no deploy, no version change, no new dependency, no live/unmocked API call)
- **Date:** 2026-12-16
- **Scope:** measured contrast after integration of WG-A (watchlist), WG-B (mobile profile navigation), WG-C (MOCEF/Career), WG-D (help dialogs).
- **Harness scripts:** `tests/e2e/jm-product-ux-finetuning-captures.mjs` (PNG evidence) and `tests/e2e/jm-product-ux-finetuning-contrast.mjs` (numeric measurement).
- **Raw JSON:** `docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/contrast-results.json`

## 1. Method and environment

- Real headless Chromium via Playwright (`chromium.launch()`), locale `de-DE`, `prefers-reduced-motion: reduce`, `deviceScaleFactor: 1`, synthetic data only.
- Local Vite dev server on isolated fail-closed port `5341` (`--strictPort`, port pre-check, worktree marker `mocef.help.releasedDashboard` verified); all `/api/**` mocked; all external requests aborted and counted.
- Contrast measurement reads `getComputedStyle()` for `color`, `background-color`, `background-image`, `border-*-color`, `outline-*`, `box-shadow` and `opacity`.
- Transparent `rgba()`/`color(srgb … / α)` values are alpha-composited over the effective ancestor background chain. Where `background-image` gradients are present (for example shared `.letter-btn` primary actions and the profile glass cards), the gradient stops are parsed from the computed value, stacked in CSS paint order and the **worst-case** ratio across resulting candidate backgrounds is reported.
- Thresholds (owner quality targets): normal text ≥ **4.5:1**; large text (≥24px, or ≥18.66px bold) ≥ **3:1**; UI boundaries / state / focus indicators ≥ **3:1**.
- Focus indicators were exercised through real keyboard modality (`Tab` / `Shift+Tab`), and `:focus-visible` state is recorded in the JSON (`focusVisible: true` on every focus row).
- **GLOBAL_STATS:** apiCalls=50 external=0 consoleErrors=0 pageErrors=0
- **Limitations:** viewport emulation, not physical devices; mocked APIs; in headless Chromium `env(safe-area-inset-*) = 0px`; gradients are evaluated via computed gradient-stop candidates, not pixel sampling; contrast is measured on the rendered AFTER surface only (no BEFORE ratios were required for this report).

## 2. Summary

- Measured rows: **245** — **207 PASS**, **38 FAIL**, **0 MISSING**.

| Group | Rows | PASS | FAIL | MISSING |
|---|---:|---:|---:|---:|
| watchlist | 38 | 32 | 6 | 0 |
| profile-mobile | 48 | 45 | 3 | 0 |
| profile-desktop | 7 | 4 | 3 | 0 |
| mocef-career | 94 | 72 | 22 | 0 |
| help-desktop | 29 | 27 | 2 | 0 |
| help-mobile | 29 | 27 | 2 | 0 |

**Text contrast:** all measured text rows meet their 4.5:1 (normal) or 3:1 (large) threshold. All 38 FAIL findings are UI boundary / state-indicator / focus-indicator rows with the 3:1 threshold.

## 3. Key measured ratios (AFTER)

| Area | Element | Viewport / State | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---:|---:|---|
| watchlist | Watchlist card title | 1440x1000 / expanded | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| watchlist | Watchlist card title | 390x844 / expanded | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| watchlist | Watchlist card meta (secondary) | 1440x1000 / expanded | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| watchlist | Watchlist card meta (secondary) | 390x844 / expanded | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| watchlist | Watchlist count badge text | 1440x1000 / collapsed | rgb(90, 81, 64) | rgb(238, 236, 227) | 6.61 | 4.5 | **PASS** |
| watchlist | Watchlist count badge text | 390x844 / collapsed | rgb(90, 81, 64) | rgb(238, 236, 227) | 6.61 | 4.5 | **PASS** |
| watchlist | Watchlist toggle text (collapsed) | 1440x1000 / collapsed | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| watchlist | Watchlist toggle text (collapsed) | 390x844 / collapsed | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| watchlist | Watchlist toggle text (expanded) | 1440x1000 / expanded | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| watchlist | Watchlist toggle text (expanded) | 390x844 / expanded | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| watchlist | Watchlist toggle border (collapsed) | 1440x1000 / collapsed | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| watchlist | Watchlist toggle border (collapsed) | 390x844 / collapsed | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| watchlist | Watchlist toggle border (expanded state) | 1440x1000 / expanded | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| watchlist | Watchlist toggle border (expanded state) | 390x844 / expanded | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| watchlist | Watchlist card left accent bar | 1440x1000 / expanded | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| watchlist | Watchlist card left accent bar | 390x844 / expanded | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| watchlist | Result watchlist toggle (active) accent border | 1440x1000 / expanded | rgb(34, 211, 238) | rgb(238, 247, 252) | 1.67 | 3 | **FAIL** |
| watchlist | Result watchlist toggle (active) accent border | 390x844 / expanded | rgb(34, 211, 238) | rgb(238, 247, 252) | 1.67 | 3 | **FAIL** |
| profile-mobile | Switch panel title | 320x844 / switcher | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| profile-mobile | Switch panel title | 390x844 / switcher | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| profile-mobile | Switch panel title | 430x844 / switcher | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| profile-mobile | Switch current-area line | 320x844 / switcher | rgb(22, 78, 99) | rgb(240, 253, 250) | 8.74 | 4.5 | **PASS** |
| profile-mobile | Switch current-area line | 390x844 / switcher | rgb(22, 78, 99) | rgb(240, 253, 250) | 8.74 | 4.5 | **PASS** |
| profile-mobile | Switch current-area line | 430x844 / switcher | rgb(22, 78, 99) | rgb(240, 253, 250) | 8.74 | 4.5 | **PASS** |
| profile-mobile | Switch select text | 320x844 / switcher | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| profile-mobile | Switch select text | 390x844 / switcher | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| profile-mobile | Switch select text | 430x844 / switcher | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| profile-mobile | Switch select focus outline | 320x844 / switcher | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| profile-mobile | Switch select focus outline | 390x844 / switcher | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| profile-mobile | Switch select focus outline | 430x844 / switcher | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| profile-mobile | Drawer active link text | 320x844 / drawer | rgb(26, 125, 117) | rgb(236, 253, 245) | 4.72 | 4.5 | **PASS** |
| profile-mobile | Drawer active link text | 390x844 / drawer | rgb(26, 125, 117) | rgb(236, 253, 245) | 4.72 | 4.5 | **PASS** |
| profile-mobile | Drawer active link text | 430x844 / drawer | rgb(26, 125, 117) | rgb(236, 253, 245) | 4.72 | 4.5 | **PASS** |
| profile-mobile | Drawer active marker glyph | 320x844 / drawer | rgb(248, 251, 251) | rgb(15, 118, 110) | 5.25 | 4.5 | **PASS** |
| profile-mobile | Drawer active marker glyph | 390x844 / drawer | rgb(243, 248, 248) | rgb(15, 118, 110) | 5.11 | 4.5 | **PASS** |
| profile-mobile | Drawer active marker glyph | 430x844 / drawer | rgb(243, 248, 248) | rgb(15, 118, 110) | 5.11 | 4.5 | **PASS** |
| profile-mobile | Drawer active link accent bar | 320x844 / drawer | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| profile-mobile | Drawer active link accent bar | 390x844 / drawer | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| profile-mobile | Drawer active link accent bar | 430x844 / drawer | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| profile-mobile | Switch panel border | 320x844 / switcher | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 | **FAIL** |
| profile-mobile | Switch panel border | 390x844 / switcher | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 | **FAIL** |
| profile-mobile | Switch panel border | 430x844 / switcher | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 | **FAIL** |
| profile-desktop | Active nav item text | 1440x1000 / sidebar | rgb(7, 89, 133) | rgb(175, 220, 229) | 5.12 | 4.5 | **PASS** |
| profile-desktop | Active nav item accent bar (inset shadow) | 1440x1000 / sidebar | rgb(34, 211, 238) | rgb(177, 193, 201) | 1.02 | 3 | **FAIL** |
| profile-desktop | Active nav item focus outline | 1440x1000 / sidebar | rgb(8, 145, 178) | rgb(175, 220, 229) | 2.49 | 3 | **FAIL** |
| mocef-career | MOCEF primary export button text | 1440x1000 / export | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| mocef-career | MOCEF primary export button text | 390x844 / export | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| mocef-career | MOCEF secondary ghost button text | 1440x1000 / export | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| mocef-career | MOCEF secondary ghost button text | 390x844 / export | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| mocef-career | MOCEF privacy hint (callout) | 1440x1000 / export | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| mocef-career | MOCEF privacy hint (callout) | 390x844 / export | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| mocef-career | MOCEF selected-count text | 1440x1000 / export | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| mocef-career | MOCEF selected-count text | 390x844 / export | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| mocef-career | MOCEF active tab indicator | 1440x1000 / export | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| mocef-career | MOCEF active tab indicator | 390x844 / export | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| mocef-career | MOCEF privacy details summary focus outline | 1440x1000 / export | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| mocef-career | MOCEF privacy details summary focus outline | 390x844 / export | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| mocef-career | Career KPI label | 1440x1000 / career-dashboard | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| mocef-career | Career KPI label | 390x844 / career-dashboard | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| mocef-career | Career KPI value | 1440x1000 / career-dashboard | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 3 | **PASS** |
| mocef-career | Career KPI value | 390x844 / career-dashboard | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 3 | **PASS** |
| mocef-career | Career context textarea text | 1440x1000 / career-context | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| mocef-career | Career context textarea text | 390x844 / career-context | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| mocef-career | Career context primary export button text | 1440x1000 / career-context | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| mocef-career | Career context primary export button text | 390x844 / career-context | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| mocef-career | Career context secondary reset button text | 1440x1000 / career-context | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| mocef-career | Career context secondary reset button text | 390x844 / career-context | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| mocef-career | Career context textarea focus outline | 1440x1000 / career-context | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| mocef-career | Career context textarea focus outline | 390x844 / career-context | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| help-desktop | Help dialog title | 1440x1000 / general | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| help-desktop | Help dialog intro | 1440x1000 / general | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| help-desktop | Help general step title | 1440x1000 / general | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| help-desktop | Help general step body | 1440x1000 / general | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| help-desktop | Help close button focus outline | 1440x1000 / general | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| help-mobile | Workflow help flow lane title | 390x844 / workflow | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| help-mobile | Workflow help flow lane body | 390x844 / workflow | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| help-mobile | Workflow help close focus outline | 390x844 / workflow | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |

## 4. Findings — all FAIL rows (honest, not adjusted)

38 rows miss their threshold. No colour values were tuned or hidden; these are measured AFTER values.

| # | Group | Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold |
|---:|---|---|---|---|---|---|---|---|---:|---:|
| 1 | watchlist | 1440x1000 | collapsed | Watchlist toggle border (collapsed) | `.job-watchlist__toggle` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 |
| 2 | watchlist | 1440x1000 | expanded | Watchlist card remove button border | `.watchlist-card .watchlist-remove` | border-top | rgb(90, 255, 240) | rgb(255, 255, 255) | 1.24 | 3 |
| 3 | watchlist | 1440x1000 | expanded | Result watchlist toggle (active) accent border | `.watchlist-toggle.is-active` | border-top | rgb(34, 211, 238) | rgb(238, 247, 252) | 1.67 | 3 |
| 4 | watchlist | 390x844 | collapsed | Watchlist toggle border (collapsed) | `.job-watchlist__toggle` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 |
| 5 | watchlist | 390x844 | expanded | Watchlist card remove button border | `.watchlist-card .watchlist-remove` | border-top | rgb(90, 255, 240) | rgb(255, 255, 255) | 1.24 | 3 |
| 6 | watchlist | 390x844 | expanded | Result watchlist toggle (active) accent border | `.watchlist-toggle.is-active` | border-top | rgb(34, 211, 238) | rgb(238, 247, 252) | 1.67 | 3 |
| 7 | profile-mobile | 320x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 |
| 8 | profile-mobile | 390x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 |
| 9 | profile-mobile | 430x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 |
| 10 | profile-desktop | 1440x1000 | sidebar | Active nav item border | `.aurora-sidebar-item.aurora-sidebar-active` | border-top | rgb(60, 173, 224) | rgb(177, 193, 201) | 1.38 | 3 |
| 11 | profile-desktop | 1440x1000 | sidebar | Active nav item accent bar (inset shadow) | `.aurora-sidebar-item.aurora-sidebar-active` | box-shadow | rgb(34, 211, 238) | rgb(177, 193, 201) | 1.02 | 3 |
| 12 | profile-desktop | 1440x1000 | sidebar | Active nav item focus outline | `.ui-dashboard-navigation__button[aria-current="page"]` | outline | rgb(8, 145, 178) | rgb(175, 220, 229) | 2.49 | 3 |
| 13 | mocef-career | 1440x1000 | export | MOCEF return button border | `.mocef-workspace__return` | border-top | rgb(132, 194, 190) | rgb(255, 255, 255) | 2.02 | 3 |
| 14 | mocef-career | 1440x1000 | export | MOCEF active tab indicator | `.mocef-tabs button[aria-selected="true"]` | border-bottom | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 15 | mocef-career | 1440x1000 | export | MOCEF selected-count border | `.mocef-selection__count` | border-top | rgb(156, 203, 201) | rgb(255, 253, 249) | 1.76 | 3 |
| 16 | mocef-career | 1440x1000 | export | MOCEF primary export button border | `.mocef-export__action-group--primary .letter-btn` | border-top | rgb(148, 210, 207) | rgb(237, 251, 254) | 1.61 | 3 |
| 17 | mocef-career | 1440x1000 | export | MOCEF secondary ghost button border | `.mocef-export__action-group--primary .btn-ghost` | border-top | rgb(229, 231, 235) | rgb(237, 251, 254) | 1.17 | 3 |
| 18 | mocef-career | 1440x1000 | export | MOCEF privacy details summary focus outline | `.mocef-privacy-details > summary` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 19 | mocef-career | 1440x1000 | career-dashboard | Career KPI card border | `.career-dashboard__card` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 |
| 20 | mocef-career | 1440x1000 | career-context | Career context session note accent bar | `.career-context-exchange__session-note` | border-left | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 21 | mocef-career | 1440x1000 | career-context | Career context textarea border | `#career-context-markdown` | border-top | rgb(173, 209, 209) | rgb(255, 255, 255) | 1.63 | 3 |
| 22 | mocef-career | 1440x1000 | career-context | Career context textarea focus outline | `#career-context-markdown` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 23 | mocef-career | 1440x1000 | career-context | Career context secondary reset border | `.career-context-exchange__actions button.btn-ghost:last-of-type` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 |
| 24 | mocef-career | 390x844 | export | MOCEF return button border | `.mocef-workspace__return` | border-top | rgb(132, 194, 190) | rgb(255, 255, 255) | 2.02 | 3 |
| 25 | mocef-career | 390x844 | export | MOCEF active tab indicator | `.mocef-tabs button[aria-selected="true"]` | border-bottom | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 26 | mocef-career | 390x844 | export | MOCEF selected-count border | `.mocef-selection__count` | border-top | rgb(156, 203, 201) | rgb(255, 253, 249) | 1.76 | 3 |
| 27 | mocef-career | 390x844 | export | MOCEF primary export button border | `.mocef-export__action-group--primary .letter-btn` | border-top | rgb(148, 210, 207) | rgb(237, 251, 254) | 1.61 | 3 |
| 28 | mocef-career | 390x844 | export | MOCEF secondary ghost button border | `.mocef-export__action-group--primary .btn-ghost` | border-top | rgb(229, 231, 235) | rgb(237, 251, 254) | 1.17 | 3 |
| 29 | mocef-career | 390x844 | export | MOCEF privacy details summary focus outline | `.mocef-privacy-details > summary` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 30 | mocef-career | 390x844 | career-dashboard | Career KPI card border | `.career-dashboard__card` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 |
| 31 | mocef-career | 390x844 | career-context | Career context session note accent bar | `.career-context-exchange__session-note` | border-left | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 32 | mocef-career | 390x844 | career-context | Career context textarea border | `#career-context-markdown` | border-top | rgb(173, 209, 209) | rgb(255, 255, 255) | 1.63 | 3 |
| 33 | mocef-career | 390x844 | career-context | Career context textarea focus outline | `#career-context-markdown` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 34 | mocef-career | 390x844 | career-context | Career context secondary reset border | `.career-context-exchange__actions button.btn-ghost:last-of-type` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 |
| 35 | help-desktop | 1440x1000 | general | Help close button focus outline | `.help-dialog__close` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 36 | help-desktop | 1440x1000 | workflow | Workflow help close focus outline | `.help-dialog__close` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 37 | help-mobile | 390x844 | general | Help close button focus outline | `.help-dialog__close` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |
| 38 | help-mobile | 390x844 | workflow | Workflow help close focus outline | `.help-dialog__close` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 |

### Finding clusters

- **Turquoise accent as state/indicator on light surfaces (WCAG 2.x < 3:1):** `--accent` `#22d3ee` (computed `rgb(34, 211, 238)`) yields 1.81:1 on white for the active MOCEF tab underline, 1.81:1 for the active sidebar inset accent bar, 1.67:1 for the active result watchlist toggle border, and 1.81:1 for the MOCEF privacy-details summary / career-context textarea focus outlines. This is a shared token issue across WG-A/WG-B/WG-C/WG-D, not one component.
- **Low-contrast neutral / secondary borders:** collapsed watchlist toggle and `.watchlist-remove` borders (`#e5e7eb` / `#5afff0`) measure 1.24:1 on white; secondary ghost button borders measure 1.17:1; KPI card borders 1.24:1; career-context reset border 1.24:1. These controls remain identifiable by text/background, but the border itself does not meet the 3:1 boundary target.
- **Focus rings on help/close and MOCEF/career controls:** help close focus outline, MOCEF summary and career-context textarea focus outlines use `var(--accent)` (`#22d3ee`) on white and measure 1.81:1 (< 3:1). Profile mobile select focus outline and watchlist focus outlines pass (5.25:1 and 3.74:1).
- **Desktop sidebar over dark profile shell:** active nav item border (1.38:1), cyan inset accent bar (1.02:1) and focus outline (`#0891b2` against effective glass background, 2.49:1) fall below 3:1. Text on the active nav item passes (5.12:1) and the active marker glyph/badge passes (5.47:1 / 3.71:1).
- **Mobile profile switcher panel border:** `#0e7490` panel border against the dark outer profile shell measures 1.01:1 (the panel border is visually redundant because the light `#f0fdfa` panel fill provides separation; the select border measures 5.14:1 and all switcher text passes 8.74–15.73:1).
- **Primary button borders:** the rgba teal border over the gradient fill measures 1.61:1; the button text passes 13.2:1 against the worst-case gradient candidate. This border is decorative relative to the filled primary button surface.

## 5. Complete measurement table

Columns: group, viewport, state, element label, selector, measured property, composited foreground `rgb`, effective background `rgb`, WCAG 2.x ratio, threshold, result.

### watchlist

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 1440x1000 | collapsed | Watchlist heading | `.job-watchlist__header h2` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | collapsed | Watchlist count badge text | `.watchlist-count` | text | rgb(90, 81, 64) | rgb(238, 236, 227) | 6.61 | 4.5 | **PASS** |
| 1440x1000 | collapsed | Watchlist count badge border | `.watchlist-count` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | collapsed | Watchlist toggle text (collapsed) | `.job-watchlist__toggle` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | collapsed | Watchlist toggle border (collapsed) | `.job-watchlist__toggle` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| 1440x1000 | collapsed | Watchlist toggle focus outline | `.job-watchlist__toggle` | outline | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | expanded | Watchlist toggle text (expanded) | `.job-watchlist__toggle` | text | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist toggle border (expanded state) | `.job-watchlist__toggle` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | expanded | Watchlist card title | `.watchlist-card__head h3` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card company (secondary) | `.watchlist-card__head .company` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card meta (secondary) | `.watchlist-card .meta` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card left accent bar | `.watchlist-card` | border-left | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | expanded | Watchlist card primary action text | `.watchlist-card .job-action--primary` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card secondary action text | `.watchlist-card .job-action--secondary.letter-btn` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card remove button text | `.watchlist-card .watchlist-remove` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card remove button border | `.watchlist-card .watchlist-remove` | border-top | rgb(90, 255, 240) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| 1440x1000 | expanded | Watchlist card remove focus outline | `.watchlist-card .watchlist-remove` | outline | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | expanded | Result watchlist toggle (active) text | `.watchlist-toggle.is-active` | text | rgb(27, 35, 51) | rgb(215, 247, 252) | 13.95 | 4.5 | **PASS** |
| 1440x1000 | expanded | Result watchlist toggle (active) accent border | `.watchlist-toggle.is-active` | border-top | rgb(34, 211, 238) | rgb(238, 247, 252) | 1.67 | 3 | **FAIL** |
| 390x844 | collapsed | Watchlist heading | `.job-watchlist__header h2` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | collapsed | Watchlist count badge text | `.watchlist-count` | text | rgb(90, 81, 64) | rgb(238, 236, 227) | 6.61 | 4.5 | **PASS** |
| 390x844 | collapsed | Watchlist count badge border | `.watchlist-count` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | collapsed | Watchlist toggle text (collapsed) | `.job-watchlist__toggle` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | collapsed | Watchlist toggle border (collapsed) | `.job-watchlist__toggle` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| 390x844 | collapsed | Watchlist toggle focus outline | `.job-watchlist__toggle` | outline | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | expanded | Watchlist toggle text (expanded) | `.job-watchlist__toggle` | text | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist toggle border (expanded state) | `.job-watchlist__toggle` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | expanded | Watchlist card title | `.watchlist-card__head h3` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card company (secondary) | `.watchlist-card__head .company` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card meta (secondary) | `.watchlist-card .meta` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card left accent bar | `.watchlist-card` | border-left | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | expanded | Watchlist card primary action text | `.watchlist-card .job-action--primary` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card secondary action text | `.watchlist-card .job-action--secondary.letter-btn` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card remove button text | `.watchlist-card .watchlist-remove` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card remove button border | `.watchlist-card .watchlist-remove` | border-top | rgb(90, 255, 240) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| 390x844 | expanded | Watchlist card remove focus outline | `.watchlist-card .watchlist-remove` | outline | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | expanded | Result watchlist toggle (active) text | `.watchlist-toggle.is-active` | text | rgb(27, 35, 51) | rgb(215, 247, 252) | 13.95 | 4.5 | **PASS** |
| 390x844 | expanded | Result watchlist toggle (active) accent border | `.watchlist-toggle.is-active` | border-top | rgb(34, 211, 238) | rgb(238, 247, 252) | 1.67 | 3 | **FAIL** |

### profile-mobile

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 320x844 | switcher | Switch panel title | `.dashboard-section-switcher__title` | text | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| 320x844 | switcher | Switch current-area line | `.dashboard-section-switcher__current` | text | rgb(22, 78, 99) | rgb(240, 253, 250) | 8.74 | 4.5 | **PASS** |
| 320x844 | switcher | Switch current-area value | `.dashboard-section-switcher__current-value` | text | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| 320x844 | switcher | Switch current marker glyph | `.dashboard-section-switcher__current-marker` | text | rgb(255, 255, 255) | rgb(15, 118, 110) | 5.47 | 4.5 | **PASS** |
| 320x844 | switcher | Switch current marker background vs panel | `.dashboard-section-switcher__current-marker` | background | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 320x844 | switcher | Switch label | `.dashboard-section-switcher__label` | text | rgb(27, 35, 51) | rgb(240, 253, 250) | 15.08 | 4.5 | **PASS** |
| 320x844 | switcher | Switch select text | `#dashboard-section-select` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 320x844 | switcher | Switch select border | `#dashboard-section-select` | border-top | rgb(14, 116, 144) | rgb(240, 253, 250) | 5.14 | 3 | **PASS** |
| 320x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 | **FAIL** |
| 320x844 | switcher | Switch select focus outline | `#dashboard-section-select` | outline | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 320x844 | drawer | Drawer inactive link text | `.mobile-link:not(.nav-link-active):not(.mobile-link--help)` | text | rgb(38, 46, 61) | rgb(255, 255, 255) | 13.62 | 4.5 | **PASS** |
| 320x844 | drawer | Drawer active link text | `.mobile-link[aria-current="page"]` | text | rgb(26, 125, 117) | rgb(236, 253, 245) | 4.72 | 4.5 | **PASS** |
| 320x844 | drawer | Drawer active marker glyph | `.mobile-link__active-marker` | text | rgb(248, 251, 251) | rgb(15, 118, 110) | 5.25 | 4.5 | **PASS** |
| 320x844 | drawer | Drawer active marker background vs link | `.mobile-link__active-marker` | background | rgb(15, 118, 110) | rgb(236, 253, 245) | 5.2 | 3 | **PASS** |
| 320x844 | drawer | Drawer active link accent bar | `.mobile-link[aria-current="page"]` | border-left | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 320x844 | drawer | Drawer help link text | `.mobile-link--help` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | switcher | Switch panel title | `.dashboard-section-switcher__title` | text | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| 390x844 | switcher | Switch current-area line | `.dashboard-section-switcher__current` | text | rgb(22, 78, 99) | rgb(240, 253, 250) | 8.74 | 4.5 | **PASS** |
| 390x844 | switcher | Switch current-area value | `.dashboard-section-switcher__current-value` | text | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| 390x844 | switcher | Switch current marker glyph | `.dashboard-section-switcher__current-marker` | text | rgb(255, 255, 255) | rgb(15, 118, 110) | 5.47 | 4.5 | **PASS** |
| 390x844 | switcher | Switch current marker background vs panel | `.dashboard-section-switcher__current-marker` | background | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 390x844 | switcher | Switch label | `.dashboard-section-switcher__label` | text | rgb(27, 35, 51) | rgb(240, 253, 250) | 15.08 | 4.5 | **PASS** |
| 390x844 | switcher | Switch select text | `#dashboard-section-select` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | switcher | Switch select border | `#dashboard-section-select` | border-top | rgb(14, 116, 144) | rgb(240, 253, 250) | 5.14 | 3 | **PASS** |
| 390x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 | **FAIL** |
| 390x844 | switcher | Switch select focus outline | `#dashboard-section-select` | outline | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 390x844 | drawer | Drawer inactive link text | `.mobile-link:not(.nav-link-active):not(.mobile-link--help)` | text | rgb(38, 46, 61) | rgb(255, 255, 255) | 13.62 | 4.5 | **PASS** |
| 390x844 | drawer | Drawer active link text | `.mobile-link[aria-current="page"]` | text | rgb(26, 125, 117) | rgb(236, 253, 245) | 4.72 | 4.5 | **PASS** |
| 390x844 | drawer | Drawer active marker glyph | `.mobile-link__active-marker` | text | rgb(243, 248, 248) | rgb(15, 118, 110) | 5.11 | 4.5 | **PASS** |
| 390x844 | drawer | Drawer active marker background vs link | `.mobile-link__active-marker` | background | rgb(15, 118, 110) | rgb(236, 253, 245) | 5.2 | 3 | **PASS** |
| 390x844 | drawer | Drawer active link accent bar | `.mobile-link[aria-current="page"]` | border-left | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 390x844 | drawer | Drawer help link text | `.mobile-link--help` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 430x844 | switcher | Switch panel title | `.dashboard-section-switcher__title` | text | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| 430x844 | switcher | Switch current-area line | `.dashboard-section-switcher__current` | text | rgb(22, 78, 99) | rgb(240, 253, 250) | 8.74 | 4.5 | **PASS** |
| 430x844 | switcher | Switch current-area value | `.dashboard-section-switcher__current-value` | text | rgb(8, 51, 68) | rgb(240, 253, 250) | 12.85 | 4.5 | **PASS** |
| 430x844 | switcher | Switch current marker glyph | `.dashboard-section-switcher__current-marker` | text | rgb(255, 255, 255) | rgb(15, 118, 110) | 5.47 | 4.5 | **PASS** |
| 430x844 | switcher | Switch current marker background vs panel | `.dashboard-section-switcher__current-marker` | background | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 430x844 | switcher | Switch label | `.dashboard-section-switcher__label` | text | rgb(27, 35, 51) | rgb(240, 253, 250) | 15.08 | 4.5 | **PASS** |
| 430x844 | switcher | Switch select text | `#dashboard-section-select` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 430x844 | switcher | Switch select border | `#dashboard-section-select` | border-top | rgb(14, 116, 144) | rgb(240, 253, 250) | 5.14 | 3 | **PASS** |
| 430x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(14, 116, 144) | rgb(19, 117, 141) | 1.01 | 3 | **FAIL** |
| 430x844 | switcher | Switch select focus outline | `#dashboard-section-select` | outline | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 430x844 | drawer | Drawer inactive link text | `.mobile-link:not(.nav-link-active):not(.mobile-link--help)` | text | rgb(38, 46, 61) | rgb(255, 255, 255) | 13.62 | 4.5 | **PASS** |
| 430x844 | drawer | Drawer active link text | `.mobile-link[aria-current="page"]` | text | rgb(26, 125, 117) | rgb(236, 253, 245) | 4.72 | 4.5 | **PASS** |
| 430x844 | drawer | Drawer active marker glyph | `.mobile-link__active-marker` | text | rgb(243, 248, 248) | rgb(15, 118, 110) | 5.11 | 4.5 | **PASS** |
| 430x844 | drawer | Drawer active marker background vs link | `.mobile-link__active-marker` | background | rgb(15, 118, 110) | rgb(236, 253, 245) | 5.2 | 3 | **PASS** |
| 430x844 | drawer | Drawer active link accent bar | `.mobile-link[aria-current="page"]` | border-left | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 430x844 | drawer | Drawer help link text | `.mobile-link--help` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |

### profile-desktop

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 1440x1000 | sidebar | Sidebar heading | `.dashboard-v2__navigation-card h2` | text | rgb(8, 51, 68) | rgb(177, 193, 201) | 7.26 | 4.5 | **PASS** |
| 1440x1000 | sidebar | Active nav item text | `.ui-dashboard-navigation__button[aria-current="page"]` | text | rgb(7, 89, 133) | rgb(175, 220, 229) | 5.12 | 4.5 | **PASS** |
| 1440x1000 | sidebar | Active nav marker glyph | `.ui-dashboard-navigation__active-marker` | text | rgb(255, 255, 255) | rgb(15, 118, 110) | 5.47 | 4.5 | **PASS** |
| 1440x1000 | sidebar | Active nav marker background vs item | `.ui-dashboard-navigation__active-marker` | background | rgb(15, 118, 110) | rgb(175, 220, 229) | 3.71 | 3 | **PASS** |
| 1440x1000 | sidebar | Active nav item border | `.aurora-sidebar-item.aurora-sidebar-active` | border-top | rgb(60, 173, 224) | rgb(177, 193, 201) | 1.38 | 3 | **FAIL** |
| 1440x1000 | sidebar | Active nav item accent bar (inset shadow) | `.aurora-sidebar-item.aurora-sidebar-active` | box-shadow | rgb(34, 211, 238) | rgb(177, 193, 201) | 1.02 | 3 | **FAIL** |
| 1440x1000 | sidebar | Active nav item focus outline | `.ui-dashboard-navigation__button[aria-current="page"]` | outline | rgb(8, 145, 178) | rgb(175, 220, 229) | 2.49 | 3 | **FAIL** |

### mocef-career

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 1440x1000 | export | MOCEF eyebrow | `.mocef-workspace__eyebrow` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF workspace title | `#mocef-workspace-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | export | MOCEF workspace subtitle | `.mocef-workspace__heading > p:nth-of-type(2)` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF return button text | `.mocef-workspace__return` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF return button border | `.mocef-workspace__return` | border-top | rgb(132, 194, 190) | rgb(255, 255, 255) | 2.02 | 3 | **FAIL** |
| 1440x1000 | export | MOCEF active tab text | `.mocef-tabs button[aria-selected="true"]` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF active tab indicator | `.mocef-tabs button[aria-selected="true"]` | border-bottom | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 1440x1000 | export | MOCEF inactive tab text | `.mocef-tabs button:not([aria-selected="true"])` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF privacy hint (callout) | `.mocef-callout` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selection heading | `.mocef-selection__head strong` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selected-count text | `.mocef-selection__count` | text | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selected-count border | `.mocef-selection__count` | border-top | rgb(156, 203, 201) | rgb(255, 253, 249) | 1.76 | 3 | **FAIL** |
| 1440x1000 | export | MOCEF select-all label | `.mocef-selection__all` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selection item title | `.mocef-selection__title` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selection item meta | `.mocef-selection__meta` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF scope hint | `.mocef-export__scope-essential` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF default-excluded hint | `.mocef-privacy__default` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF active categories hint | `.mocef-export__active-categories` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF primary export button text | `.mocef-export__action-group--primary .letter-btn` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF primary export button border | `.mocef-export__action-group--primary .letter-btn` | border-top | rgb(148, 210, 207) | rgb(237, 251, 254) | 1.61 | 3 | **FAIL** |
| 1440x1000 | export | MOCEF secondary ghost button text | `.mocef-export__action-group--primary .btn-ghost` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF secondary ghost button border | `.mocef-export__action-group--primary .btn-ghost` | border-top | rgb(229, 231, 235) | rgb(237, 251, 254) | 1.17 | 3 | **FAIL** |
| 1440x1000 | export | MOCEF privacy details summary text | `.mocef-privacy-details > summary` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF privacy details summary focus outline | `.mocef-privacy-details > summary` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 1440x1000 | export-details | MOCEF privacy details body text | `.mocef-privacy-details__body p` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | export-details | MOCEF privacy details body hint | `.mocef-privacy-details__body .mocef-hint` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career section position pill text | `.jm-cockpit-section-position` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career dashboard title | `.career-dashboard__head h4` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career dashboard subtitle | `.career-dashboard__head p` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career dashboard scope/time | `.career-dashboard__scope` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career KPI group title | `.jm-cockpit-group-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career KPI label | `.career-dashboard__label` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career KPI value | `.career-dashboard__value` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 3 | **PASS** |
| 1440x1000 | career-dashboard | Career KPI card scope | `.career-dashboard__card .career-dashboard__scope` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career source badge | `.career-dashboard__source` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | career-dashboard | Career KPI card border | `.career-dashboard__card` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| 1440x1000 | career-context | Career context title | `#career-context-exchange-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context intro | `.career-context-exchange__intro` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context session note text | `.career-context-exchange__session-note` | text | rgb(107, 98, 85) | rgb(242, 252, 254) | 5.76 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context session note accent bar | `.career-context-exchange__session-note` | border-left | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 1440x1000 | career-context | Career context editor label | `.career-context-exchange__label` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context textarea text | `#career-context-markdown` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context textarea border | `#career-context-markdown` | border-top | rgb(173, 209, 209) | rgb(255, 255, 255) | 1.63 | 3 | **FAIL** |
| 1440x1000 | career-context | Career context textarea focus outline | `#career-context-markdown` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 1440x1000 | career-context | Career context primary export button text | `.career-context-exchange__actions .letter-btn` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context secondary reset button text | `.career-context-exchange__actions button.btn-ghost:last-of-type` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context secondary reset border | `.career-context-exchange__actions button.btn-ghost:last-of-type` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| 390x844 | export | MOCEF eyebrow | `.mocef-workspace__eyebrow` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF workspace title | `#mocef-workspace-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 390x844 | export | MOCEF workspace subtitle | `.mocef-workspace__heading > p:nth-of-type(2)` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF return button text | `.mocef-workspace__return` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 390x844 | export | MOCEF return button border | `.mocef-workspace__return` | border-top | rgb(132, 194, 190) | rgb(255, 255, 255) | 2.02 | 3 | **FAIL** |
| 390x844 | export | MOCEF active tab text | `.mocef-tabs button[aria-selected="true"]` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | export | MOCEF active tab indicator | `.mocef-tabs button[aria-selected="true"]` | border-bottom | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 390x844 | export | MOCEF inactive tab text | `.mocef-tabs button:not([aria-selected="true"])` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF privacy hint (callout) | `.mocef-callout` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selection heading | `.mocef-selection__head strong` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selected-count text | `.mocef-selection__count` | text | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selected-count border | `.mocef-selection__count` | border-top | rgb(156, 203, 201) | rgb(255, 253, 249) | 1.76 | 3 | **FAIL** |
| 390x844 | export | MOCEF select-all label | `.mocef-selection__all` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selection item title | `.mocef-selection__title` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selection item meta | `.mocef-selection__meta` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 390x844 | export | MOCEF scope hint | `.mocef-export__scope-essential` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF default-excluded hint | `.mocef-privacy__default` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF active categories hint | `.mocef-export__active-categories` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF primary export button text | `.mocef-export__action-group--primary .letter-btn` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 390x844 | export | MOCEF primary export button border | `.mocef-export__action-group--primary .letter-btn` | border-top | rgb(148, 210, 207) | rgb(237, 251, 254) | 1.61 | 3 | **FAIL** |
| 390x844 | export | MOCEF secondary ghost button text | `.mocef-export__action-group--primary .btn-ghost` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 390x844 | export | MOCEF secondary ghost button border | `.mocef-export__action-group--primary .btn-ghost` | border-top | rgb(229, 231, 235) | rgb(237, 251, 254) | 1.17 | 3 | **FAIL** |
| 390x844 | export | MOCEF privacy details summary text | `.mocef-privacy-details > summary` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | export | MOCEF privacy details summary focus outline | `.mocef-privacy-details > summary` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 390x844 | export-details | MOCEF privacy details body text | `.mocef-privacy-details__body p` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | export-details | MOCEF privacy details body hint | `.mocef-privacy-details__body .mocef-hint` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career section position pill text | `.jm-cockpit-section-position` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career dashboard title | `.career-dashboard__head h4` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career dashboard subtitle | `.career-dashboard__head p` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career dashboard scope/time | `.career-dashboard__scope` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career KPI group title | `.jm-cockpit-group-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career KPI label | `.career-dashboard__label` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career KPI value | `.career-dashboard__value` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 3 | **PASS** |
| 390x844 | career-dashboard | Career KPI card scope | `.career-dashboard__card .career-dashboard__scope` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career source badge | `.career-dashboard__source` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | career-dashboard | Career KPI card border | `.career-dashboard__card` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |
| 390x844 | career-context | Career context title | `#career-context-exchange-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | career-context | Career context intro | `.career-context-exchange__intro` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | career-context | Career context session note text | `.career-context-exchange__session-note` | text | rgb(107, 98, 85) | rgb(242, 252, 254) | 5.76 | 4.5 | **PASS** |
| 390x844 | career-context | Career context session note accent bar | `.career-context-exchange__session-note` | border-left | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 390x844 | career-context | Career context editor label | `.career-context-exchange__label` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | career-context | Career context textarea text | `#career-context-markdown` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | career-context | Career context textarea border | `#career-context-markdown` | border-top | rgb(173, 209, 209) | rgb(255, 255, 255) | 1.63 | 3 | **FAIL** |
| 390x844 | career-context | Career context textarea focus outline | `#career-context-markdown` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 390x844 | career-context | Career context primary export button text | `.career-context-exchange__actions .letter-btn` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 390x844 | career-context | Career context secondary reset button text | `.career-context-exchange__actions button.btn-ghost:last-of-type` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 390x844 | career-context | Career context secondary reset border | `.career-context-exchange__actions button.btn-ghost:last-of-type` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **FAIL** |

### help-desktop

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 1440x1000 | general | Help dialog title | `.help-dialog__title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | general | Help dialog intro | `.help-dialog__intro` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | general | Help close button glyph | `.help-dialog__close` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | general | Help close button focus outline | `.help-dialog__close` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 1440x1000 | general | Help general brand line | `.user-help-brand` | text | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 4.5 | **PASS** |
| 1440x1000 | general | Help general section title | `.user-help-section-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | general | Help general step title | `.user-help-step h4` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | general | Help general step body | `.user-help-step p` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 1440x1000 | general | Help general step tag | `.user-help-tag` | text | rgb(15, 118, 110) | rgb(240, 249, 249) | 5.11 | 4.5 | **PASS** |
| 1440x1000 | general | Help general panel body | `.user-help-panel > p` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | general | Help general doc hint | `.user-help-doc__hint` | text | rgb(107, 98, 85) | rgb(248, 250, 252) | 5.73 | 4.5 | **PASS** |
| 1440x1000 | general | Help general doc title | `.user-help-doc__title` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 1440x1000 | general | Help general doc badge | `.user-help-doc__badge` | text | rgb(255, 255, 255) | rgb(15, 118, 110) | 5.47 | 4.5 | **PASS** |
| 1440x1000 | general | Help general doc example note | `.user-help-doc__example-note` | text | rgb(107, 98, 85) | rgb(248, 250, 252) | 5.73 | 4.5 | **PASS** |
| 1440x1000 | general | Help general important note | `.user-help-important` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 1440x1000 | general | Help general FAQ summary | `.user-help-faq summary` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | general | Help general footer | `.user-help-footer` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | workflow | Workflow help dialog title | `.help-dialog__title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | workflow | Workflow help dialog intro | `.help-dialog__intro` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | workflow | Workflow help close button glyph | `.help-dialog__close` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | workflow | Workflow help close focus outline | `.help-dialog__close` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 1440x1000 | workflow | Workflow help flow lane title | `.user-help-flow__lane h4` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | workflow | Workflow help flow lane body | `.user-help-flow__lane p` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | workflow | Workflow help flow node text | `.user-help-flow__node` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 1440x1000 | workflow | Workflow help flow badge text | `.user-help-flow__badge` | text | rgb(15, 118, 110) | rgb(240, 249, 249) | 5.11 | 4.5 | **PASS** |
| 1440x1000 | workflow | Workflow help flow arrow | `.user-help-flow__arrow` | text | rgb(15, 118, 110) | rgb(248, 250, 252) | 5.23 | 3 | **PASS** |
| 1440x1000 | workflow | Workflow help important note | `.user-help-important` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 1440x1000 | workflow | Workflow help section title | `.user-help-section-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | workflow | Workflow help footer | `.user-help-footer` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |

### help-mobile

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 390x844 | general | Help dialog title | `.help-dialog__title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 390x844 | general | Help dialog intro | `.help-dialog__intro` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | general | Help close button glyph | `.help-dialog__close` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 390x844 | general | Help close button focus outline | `.help-dialog__close` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 390x844 | general | Help general brand line | `.user-help-brand` | text | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 4.5 | **PASS** |
| 390x844 | general | Help general section title | `.user-help-section-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | general | Help general step title | `.user-help-step h4` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | general | Help general step body | `.user-help-step p` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 390x844 | general | Help general step tag | `.user-help-tag` | text | rgb(15, 118, 110) | rgb(240, 249, 249) | 5.11 | 4.5 | **PASS** |
| 390x844 | general | Help general panel body | `.user-help-panel > p` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | general | Help general doc hint | `.user-help-doc__hint` | text | rgb(107, 98, 85) | rgb(248, 250, 252) | 5.73 | 4.5 | **PASS** |
| 390x844 | general | Help general doc title | `.user-help-doc__title` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 390x844 | general | Help general doc badge | `.user-help-doc__badge` | text | rgb(255, 255, 255) | rgb(15, 118, 110) | 5.47 | 4.5 | **PASS** |
| 390x844 | general | Help general doc example note | `.user-help-doc__example-note` | text | rgb(107, 98, 85) | rgb(248, 250, 252) | 5.73 | 4.5 | **PASS** |
| 390x844 | general | Help general important note | `.user-help-important` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 390x844 | general | Help general FAQ summary | `.user-help-faq summary` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | general | Help general footer | `.user-help-footer` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help dialog title | `.help-dialog__title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 390x844 | workflow | Workflow help dialog intro | `.help-dialog__intro` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help close button glyph | `.help-dialog__close` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 390x844 | workflow | Workflow help close focus outline | `.help-dialog__close` | outline | rgb(34, 211, 238) | rgb(255, 255, 255) | 1.81 | 3 | **FAIL** |
| 390x844 | workflow | Workflow help flow lane title | `.user-help-flow__lane h4` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help flow lane body | `.user-help-flow__lane p` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help flow node text | `.user-help-flow__node` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help flow badge text | `.user-help-flow__badge` | text | rgb(15, 118, 110) | rgb(240, 249, 249) | 5.11 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help flow arrow | `.user-help-flow__arrow` | text | rgb(15, 118, 110) | rgb(248, 250, 252) | 5.23 | 3 | **PASS** |
| 390x844 | workflow | Workflow help important note | `.user-help-important` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help section title | `.user-help-section-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help footer | `.user-help-footer` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |

## 6. Notes

- Gradient backgrounds: primary `.letter-btn` and the profile glass cards use `background-image` gradients; the JSON records `backgroundImage: true`, `backgroundCandidates` count, and the worst-case candidate pair. For flat surfaces the ratio is the single composited pair.
- UI boundary rows are measured against the adjacent parent/outer surface (or the element ring against the surface outside the element). They are marked `kind: "ui"` in the JSON.
- Emulation limitation: headless Chromium reports `env(safe-area-inset-*) = 0px`; physical-device safe-area behavior and real touch/screen-reader verification remain out of scope (NOT_RUN).
- Reproduce: `node tests/e2e/jm-product-ux-finetuning-contrast.mjs` (writes the JSON above; fail rows are measurement findings, not harness errors).
