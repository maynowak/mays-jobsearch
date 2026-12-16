# JM-PRODUCT-UX-FINETUNING-01 — Numeric Contrast Evidence (AFTER, Contrast Correction Round)

- **Task ID:** `JM-PRODUCT-UX-FINETUNING-01` (Wave 7 — Visual Documentation Contract, contrast correction round)
- **Branch:** `integration/jm-product-ux-finetuning-01` (LOCAL ONLY; no push, no deploy, no version change, no new dependency, no new design language, no live/unmocked API call)
- **Date:** 2026-12-16
- **Scope:** targeted contrast remediation of the measured AFTER findings for WG-A (watchlist), WG-B (mobile profile navigation), WG-C (MOCEF/Career), WG-D (help dialogs), and the profile desktop active navigation state.
- **Harness scripts:** `tests/e2e/jm-product-ux-finetuning-captures.mjs` (PNG evidence) and `tests/e2e/jm-product-ux-finetuning-contrast.mjs` (numeric measurement).
- **Raw JSON:** `docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/contrast-results.json`
- **Correction round:** only CSS colour/border/outline/shadow declarations were changed (existing tokens: `--brand`, `--brand-dark`, `--muted`, `--text`, `--surface`, `--border`); no layout, spacing, sizing, focus-order, ARIA, or interaction behaviour changed. The contrast script thresholds, measurement rows, and measurement logic were not weakened; the 245 rows from the original run are all preserved. One explicit classification note was added to the two decorative KPI-card-border rows.

## 1. Method and environment

- Real headless Chromium via Playwright (`chromium.launch()`), locale `de-DE`, `prefers-reduced-motion: reduce`, `deviceScaleFactor: 1`, synthetic data only.
- Local Vite dev server on isolated fail-closed port `5341` (`--strictPort`, port pre-check, worktree marker `mocef.help.releasedDashboard` verified); all `/api/**` mocked; all external requests aborted and counted.
- Contrast measurement reads `getComputedStyle()` for `color`, `background-color`, `background-image`, `border-*-color`, `outline-*`, `box-shadow` and `opacity`.
- Transparent `rgba()`/`color(srgb … / α)` values are alpha-composited over the effective ancestor background chain. Where `background-image` gradients are present (for example shared `.letter-btn` primary actions and the profile glass cards), the gradient stops are parsed from the computed value, stacked in CSS paint order and the **worst-case** ratio across resulting candidate backgrounds is reported.
- Thresholds (owner quality targets): normal text ≥ **4.5:1**; large text (≥24px, or ≥18.66px bold) ≥ **3:1**; UI boundaries / state / focus indicators ≥ **3:1**.
- Focus indicators were exercised through real keyboard modality (`Tab` / `Shift+Tab`), and `:focus-visible` state is recorded in the JSON (`focusVisible: true` on every focus row).
- **GLOBAL_STATS:** apiCalls=50 external=0 consoleErrors=0 pageErrors=0
- **Limitations:** viewport emulation, not physical devices; mocked APIs; in headless Chromium `env(safe-area-inset-*) = 0px`; gradients are evaluated via computed gradient-stop candidates, not pixel sampling; contrast is measured on the rendered AFTER surface only.

## 2. Summary

### 2.1 Before contrast correction round (original Wave 7 evidence)

- Total measured rows: **245** — **207 PASS**, **38 FAIL**, **0 MISSING**.
- All text rows passed; the 38 FAIL rows were UI boundary / state-indicator / focus-indicator rows against the 3:1 target.

### 2.2 After contrast correction round (this evidence)

- Measured rows: **245** — **243 PASS**, **2 FAIL**, **0 MISSING**. No measurement was removed or threshold weakened.
- **Fixed: 36 of the 38 previously failing rows** (all focus indicators, all control/input boundaries, all active/selected state indicators, and both help-dialog/mobile focus rows; see section 3).
- **Remaining FAIL: 2 rows**, both the same decorative container border (Career KPI card border at 1440x1000 and 390x844, ratio 1.24:1). Both are classified as **non-applicable decorative container borders** in section 5: the KPI card is non-interactive and its content is identified by text label/value; its 1px border does not identify a control, input, state or focus indicator, and was intentionally not darkened to preserve the neutral card system.
- **Text contrast:** all measured text rows still meet their 4.5:1 (normal) or 3:1 (large) threshold.

| Group | Rows | PASS | FAIL | MISSING |
|---|---:|---:|---:|---:|
| watchlist | 38 | 38 | 0 | 0 |
| profile-mobile | 48 | 48 | 0 | 0 |
| profile-desktop | 7 | 7 | 0 | 0 |
| mocef-career | 94 | 92 | 2 | 0 |
| help-desktop | 29 | 29 | 0 | 0 |
| help-mobile | 29 | 29 | 0 | 0 |

## 3. Remediated measurements (before → after)

| Group | Viewport | State | Element | Selector | Property | Before | After | Threshold | Result |
|---|---|---|---|---|---:|---:|---:|---|
| watchlist | 1440x1000 | collapsed | Watchlist toggle border (collapsed) | `.job-watchlist__toggle` | border-top | 1.24 | 3.74 | 3 | **PASS** |
| watchlist | 390x844 | collapsed | Watchlist toggle border (collapsed) | `.job-watchlist__toggle` | border-top | 1.24 | 3.74 | 3 | **PASS** |
| watchlist | 1440x1000 | expanded | Watchlist card remove button border | `.watchlist-card .watchlist-remove` | border-top | 1.24 | 3.74 | 3 | **PASS** |
| watchlist | 390x844 | expanded | Watchlist card remove button border | `.watchlist-card .watchlist-remove` | border-top | 1.24 | 3.74 | 3 | **PASS** |
| watchlist | 1440x1000 | expanded | Result watchlist toggle (active) accent border | `.watchlist-toggle.is-active` | border-top | 1.67 | 5.05 | 3 | **PASS** |
| watchlist | 390x844 | expanded | Result watchlist toggle (active) accent border | `.watchlist-toggle.is-active` | border-top | 1.67 | 5.05 | 3 | **PASS** |
| profile-mobile | 320x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | 1.01 | 3.48 | 3 | **PASS** |
| profile-mobile | 390x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | 1.01 | 3.48 | 3 | **PASS** |
| profile-mobile | 430x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | 1.01 | 3.48 | 3 | **PASS** |
| profile-desktop | 1440x1000 | sidebar | Active nav item border | `.aurora-sidebar-item.aurora-sidebar-active` | border-top | 1.38 | 3.91 | 3 | **PASS** |
| profile-desktop | 1440x1000 | sidebar | Active nav item accent bar (inset shadow) | `.aurora-sidebar-item.aurora-sidebar-active` | box-shadow | 1.02 | 3.91 | 3 | **PASS** |
| profile-desktop | 1440x1000 | sidebar | Active nav item focus outline | `.ui-dashboard-navigation__button[aria-current="page"]` | outline | 2.49 | 4.89 | 3 | **PASS** |
| mocef-career | 1440x1000 | export | MOCEF return button border | `.mocef-workspace__return` | border-top | 2.02 | 5.47 | 3 | **PASS** |
| mocef-career | 390x844 | export | MOCEF return button border | `.mocef-workspace__return` | border-top | 2.02 | 5.47 | 3 | **PASS** |
| mocef-career | 1440x1000 | export | MOCEF active tab indicator | `.mocef-tabs button[aria-selected="true"]` | border-bottom | 1.81 | 5.47 | 3 | **PASS** |
| mocef-career | 390x844 | export | MOCEF active tab indicator | `.mocef-tabs button[aria-selected="true"]` | border-bottom | 1.81 | 5.47 | 3 | **PASS** |
| mocef-career | 1440x1000 | export | MOCEF selected-count border | `.mocef-selection__count` | border-top | 1.76 | 5.39 | 3 | **PASS** |
| mocef-career | 390x844 | export | MOCEF selected-count border | `.mocef-selection__count` | border-top | 1.76 | 5.39 | 3 | **PASS** |
| mocef-career | 1440x1000 | export | MOCEF primary export button border | `.mocef-export__action-group--primary .letter-btn` | border-top | 1.61 | 5.19 | 3 | **PASS** |
| mocef-career | 390x844 | export | MOCEF primary export button border | `.mocef-export__action-group--primary .letter-btn` | border-top | 1.61 | 5.19 | 3 | **PASS** |
| mocef-career | 1440x1000 | export | MOCEF secondary ghost button border | `.mocef-export__action-group--primary .btn-ghost` | border-top | 1.17 | 3.25 | 3 | **PASS** |
| mocef-career | 390x844 | export | MOCEF secondary ghost button border | `.mocef-export__action-group--primary .btn-ghost` | border-top | 1.17 | 3.25 | 3 | **PASS** |
| mocef-career | 1440x1000 | export | MOCEF privacy details summary focus outline | `.mocef-privacy-details > summary` | outline | 1.81 | 5.47 | 3 | **PASS** |
| mocef-career | 390x844 | export | MOCEF privacy details summary focus outline | `.mocef-privacy-details > summary` | outline | 1.81 | 5.47 | 3 | **PASS** |
| mocef-career | 1440x1000 | career-dashboard | Career KPI card border | `.career-dashboard__card` | border-top | 1.24 | 1.24 | 3 | **FAIL** |
| mocef-career | 390x844 | career-dashboard | Career KPI card border | `.career-dashboard__card` | border-top | 1.24 | 1.24 | 3 | **FAIL** |
| mocef-career | 1440x1000 | career-context | Career context session note accent bar | `.career-context-exchange__session-note` | border-left | 1.81 | 3.74 | 3 | **PASS** |
| mocef-career | 390x844 | career-context | Career context session note accent bar | `.career-context-exchange__session-note` | border-left | 1.81 | 3.74 | 3 | **PASS** |
| mocef-career | 1440x1000 | career-context | Career context textarea border | `#career-context-markdown` | border-top | 1.63 | 3.74 | 3 | **PASS** |
| mocef-career | 390x844 | career-context | Career context textarea border | `#career-context-markdown` | border-top | 1.63 | 3.74 | 3 | **PASS** |
| mocef-career | 1440x1000 | career-context | Career context textarea focus outline | `#career-context-markdown` | outline | 1.81 | 5.47 | 3 | **PASS** |
| mocef-career | 390x844 | career-context | Career context textarea focus outline | `#career-context-markdown` | outline | 1.81 | 5.47 | 3 | **PASS** |
| mocef-career | 1440x1000 | career-context | Career context secondary reset border | `.career-context-exchange__actions button.btn-ghost:last-of-type` | border-top | 1.24 | 3.43 | 3 | **PASS** |
| mocef-career | 390x844 | career-context | Career context secondary reset border | `.career-context-exchange__actions button.btn-ghost:last-of-type` | border-top | 1.24 | 3.43 | 3 | **PASS** |
| help-desktop | 1440x1000 | general | Help close button focus outline | `.help-dialog__close` | outline | 1.81 | 5.47 | 3 | **PASS** |
| help-mobile | 390x844 | general | Help close button focus outline | `.help-dialog__close` | outline | 1.81 | 5.47 | 3 | **PASS** |
| help-desktop | 1440x1000 | workflow | Workflow help close focus outline | `.help-dialog__close` | outline | 1.81 | 5.47 | 3 | **PASS** |
| help-mobile | 390x844 | workflow | Workflow help close focus outline | `.help-dialog__close` | outline | 1.81 | 5.47 | 3 | **PASS** |

- Additionally, watchlist toggle/remove focus outlines were raised from 3.74:1 to 5.47:1 (`--brand` → `--brand-dark`), and new/affected WG-C/WG-D controls not directly measured (applications area buttons, help FAQ/header/mobile help/results-help buttons, career-context action buttons) received the same `--brand-dark` focus ring and control-border tokens.
- Primary filled `.letter-btn` fill vs adjacent action-group background measured 1.12–1.19:1 (below 3:1), so the primary export control boundary was strengthened to a solid `var(--brand-dark)` border (5.19:1) instead of relying on the low-contrast border or claiming a fill-based boundary.

## 4. CSS rules changed (file:line)

All changes are in `src/styles.css`:

| File:Line | Selector / rule | Change |
|---|---|---|
| `src/styles.css:7388` | `.btn-ghost` | border `var(--border)` → `color-mix(in srgb, var(--muted) 70%, var(--border))` (3.23–3.43:1 on light surfaces) |
| `src/styles.css:12837` | `.aurora-sidebar-item.aurora-sidebar-active` | border-color and inset accent bar → `color-mix(in srgb, var(--brand-dark) 75%, var(--text))` |
| `src/styles.css:12844` | `.aurora-sidebar-item:focus-within` | border-color → same dark teal mix |
| `src/styles.css:15814` | `.layout-profile-command .aurora-sidebar-item.aurora-sidebar-active` | border-color and inset box-shadow bar → dark teal mix |
| `src/styles.css:15829` | `.layout-profile-command .ui-dashboard-navigation__button:focus-visible` | outline `#06b6d4` → dark teal mix |
| `src/styles.css:15994` | `.layout-profile-command .dashboard-v2 button/a:focus-visible` | outline `#0891b2` → dark teal mix |
| `src/styles.css:19562` | `.mocef-tabs button[aria-selected="true"]` | active underline `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:20661` | `.job-watchlist__toggle, .job-watchlist__more` | border `var(--border)` → `var(--brand)` |
| `src/styles.css:20681` | `.job-watchlist__toggle:hover, .job-watchlist__more:hover` | hover border → `var(--brand-dark)` |
| `src/styles.css:20686` | `.job-watchlist__toggle:focus-visible, .job-watchlist__more:focus-visible` | outline → `var(--brand-dark)` |
| `src/styles.css:20791` | `.watchlist-toggle, .watchlist-remove` | border `var(--border-primary)` → `var(--brand)` |
| `src/styles.css:20815` | `.watchlist-toggle:focus-visible, .watchlist-remove:focus-visible` | outline → `var(--brand-dark)` |
| `src/styles.css:20821` | `.watchlist-toggle.is-active` | active border `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:21386` | `.help-dialog__close:focus-visible` | outline `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:21628` | `.user-help-faq summary:focus-visible` | outline `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:21887` | `.nav-help:focus-visible` | outline `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:21911` | `.mobile-link--help:focus-visible` | outline `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:21949` | `.results-help-entry__button:focus-visible` | outline `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:22040` | `.dashboard-section-switcher` | border `2px solid #0e7490` → `2px solid #ffffff` (5.31:1 against dark outer shell; measured worst-case 3.48:1) |
| `src/styles.css:22119` | `.layout-profile-command .dashboard-v2__mobile-nav .dashboard-section-switcher` | border-color `#0e7490` → `#ffffff` |
| `src/styles.css:22229` | `.applications-area-button` | border `var(--border)` → `var(--brand)` |
| `src/styles.css:22245` | `.applications-area-button:hover` | border-color `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:22249` | `.applications-area-button:focus-visible` | outline `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:22303` | `.mocef-workspace__return` | border-color mixed brand/border → `var(--brand-dark)` |
| `src/styles.css:22364` | `.mocef-selection__count` | border mixed brand/border → `var(--brand-dark)` |
| `src/styles.css:22452` | `.mocef-privacy-details > summary:focus-visible` | outline `var(--accent)` → `var(--brand-dark)` |
| `src/styles.css:22518` | `.mocef-export__action-group--primary .letter-btn` | new scoped rule: border-color → `var(--brand-dark)` |
| `src/styles.css:22585` | `.career-context-exchange__session-note` | border-left `var(--accent)` → `var(--brand)` |
| `src/styles.css:22605` | `.career-context-exchange #career-context-markdown` | border mixed brand/border → `var(--brand)` |
| `src/styles.css:22622` | `.career-context-exchange #career-context-markdown:focus-visible` | outline and border-color `var(--accent)/var(--brand)` → `var(--brand-dark)` |
| `src/styles.css:22652` | `.career-context-exchange__actions button/a:focus-visible` | outline `var(--accent)` → `var(--brand-dark)` |

**Contract-test alignment (no assertions weakened):** `src/components/MobileProfileNavigationContract.test.tsx` and `src/components/MocefWorkspacePresentationContract.test.tsx` asserted the previous exact colour tokens for the switcher border, the sidebar active inset shadow, and the career-context focus rings. Those assertions now assert the new contrast-compliant tokens, and the editor border assertion was added; the touch-target, geometry and behaviour assertions are unchanged.

## 5. Remaining FAIL rows — classification

| # | Group | Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Classification |
|---:|---|---|---|---|---|---|---|---|---:|---:|---|
| 1 | mocef-career | 1440x1000 | career-dashboard | Career KPI card border | `.career-dashboard__card` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **Non-applicable decorative container border** — non-interactive Career KPI card (`.career-dashboard__card`); boundary does not identify a control, input, state or focus indicator. Card content is identified by the KPI label/value text (5.9:1 / 15.49:1 PASS) and surface/card grouping. Intentionally not darkened to avoid degrading the neutral card system. |
| 2 | mocef-career | 390x844 | career-dashboard | Career KPI card border | `.career-dashboard__card` | border-top | rgb(229, 231, 235) | rgb(255, 255, 255) | 1.24 | 3 | **Non-applicable decorative container border** — non-interactive Career KPI card (`.career-dashboard__card`); boundary does not identify a control, input, state or focus indicator. Card content is identified by the KPI label/value text (5.9:1 / 15.49:1 PASS) and surface/card grouping. Intentionally not darkened to avoid degrading the neutral card system. |

No other FAIL rows remain: 36 of 38 prior findings are now PASS, and all text, focus, control-boundary and state-indicator measurements pass.

## 6. Complete measurement table

Columns: group, viewport, state, element label, selector, measured property, composited foreground `rgb`, effective background `rgb`, WCAG 2.x ratio, threshold, result.

### watchlist

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 1440x1000 | collapsed | Watchlist heading | `.job-watchlist__header h2` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | collapsed | Watchlist count badge text | `.watchlist-count` | text | rgb(90, 81, 64) | rgb(238, 236, 227) | 6.61 | 4.5 | **PASS** |
| 1440x1000 | collapsed | Watchlist count badge border | `.watchlist-count` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | collapsed | Watchlist toggle text (collapsed) | `.job-watchlist__toggle` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | collapsed | Watchlist toggle border (collapsed) | `.job-watchlist__toggle` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | collapsed | Watchlist toggle focus outline | `.job-watchlist__toggle` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 1440x1000 | expanded | Watchlist toggle text (expanded) | `.job-watchlist__toggle` | text | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist toggle border (expanded state) | `.job-watchlist__toggle` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | expanded | Watchlist card title | `.watchlist-card__head h3` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card company (secondary) | `.watchlist-card__head .company` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card meta (secondary) | `.watchlist-card .meta` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card left accent bar | `.watchlist-card` | border-left | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | expanded | Watchlist card primary action text | `.watchlist-card .job-action--primary` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card secondary action text | `.watchlist-card .job-action--secondary.letter-btn` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card remove button text | `.watchlist-card .watchlist-remove` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | expanded | Watchlist card remove button border | `.watchlist-card .watchlist-remove` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | expanded | Watchlist card remove focus outline | `.watchlist-card .watchlist-remove` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 1440x1000 | expanded | Result watchlist toggle (active) text | `.watchlist-toggle.is-active` | text | rgb(27, 35, 51) | rgb(215, 247, 252) | 13.95 | 4.5 | **PASS** |
| 1440x1000 | expanded | Result watchlist toggle (active) accent border | `.watchlist-toggle.is-active` | border-top | rgb(15, 118, 110) | rgb(238, 247, 252) | 5.05 | 3 | **PASS** |
| 390x844 | collapsed | Watchlist heading | `.job-watchlist__header h2` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | collapsed | Watchlist count badge text | `.watchlist-count` | text | rgb(90, 81, 64) | rgb(238, 236, 227) | 6.61 | 4.5 | **PASS** |
| 390x844 | collapsed | Watchlist count badge border | `.watchlist-count` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | collapsed | Watchlist toggle text (collapsed) | `.job-watchlist__toggle` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | collapsed | Watchlist toggle border (collapsed) | `.job-watchlist__toggle` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | collapsed | Watchlist toggle focus outline | `.job-watchlist__toggle` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 390x844 | expanded | Watchlist toggle text (expanded) | `.job-watchlist__toggle` | text | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist toggle border (expanded state) | `.job-watchlist__toggle` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | expanded | Watchlist card title | `.watchlist-card__head h3` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card company (secondary) | `.watchlist-card__head .company` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card meta (secondary) | `.watchlist-card .meta` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card left accent bar | `.watchlist-card` | border-left | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | expanded | Watchlist card primary action text | `.watchlist-card .job-action--primary` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card secondary action text | `.watchlist-card .job-action--secondary.letter-btn` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card remove button text | `.watchlist-card .watchlist-remove` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | expanded | Watchlist card remove button border | `.watchlist-card .watchlist-remove` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | expanded | Watchlist card remove focus outline | `.watchlist-card .watchlist-remove` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 390x844 | expanded | Result watchlist toggle (active) text | `.watchlist-toggle.is-active` | text | rgb(27, 35, 51) | rgb(215, 247, 252) | 13.95 | 4.5 | **PASS** |
| 390x844 | expanded | Result watchlist toggle (active) accent border | `.watchlist-toggle.is-active` | border-top | rgb(15, 118, 110) | rgb(238, 247, 252) | 5.05 | 3 | **PASS** |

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
| 320x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(255, 255, 255) | rgb(55, 150, 159) | 3.48 | 3 | **PASS** |
| 320x844 | switcher | Switch select focus outline | `#dashboard-section-select` | outline | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 320x844 | drawer | Drawer inactive link text | `.mobile-link:not(.nav-link-active):not(.mobile-link--help)` | text | rgb(44, 52, 66) | rgb(255, 255, 255) | 12.57 | 4.5 | **PASS** |
| 320x844 | drawer | Drawer active link text | `.mobile-link[aria-current="page"]` | text | rgb(32, 128, 120) | rgb(236, 253, 245) | 4.5 | 4.5 | **PASS** |
| 320x844 | drawer | Drawer active marker glyph | `.mobile-link__active-marker` | text | rgb(243, 248, 248) | rgb(15, 118, 110) | 5.11 | 4.5 | **PASS** |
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
| 390x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(255, 255, 255) | rgb(55, 150, 159) | 3.48 | 3 | **PASS** |
| 390x844 | switcher | Switch select focus outline | `#dashboard-section-select` | outline | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 390x844 | drawer | Drawer inactive link text | `.mobile-link:not(.nav-link-active):not(.mobile-link--help)` | text | rgb(44, 52, 66) | rgb(255, 255, 255) | 12.57 | 4.5 | **PASS** |
| 390x844 | drawer | Drawer active link text | `.mobile-link[aria-current="page"]` | text | rgb(32, 128, 120) | rgb(236, 253, 245) | 4.5 | 4.5 | **PASS** |
| 390x844 | drawer | Drawer active marker glyph | `.mobile-link__active-marker` | text | rgb(237, 245, 244) | rgb(15, 118, 110) | 4.93 | 4.5 | **PASS** |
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
| 430x844 | switcher | Switch panel border | `.dashboard-section-switcher` | border-top | rgb(255, 255, 255) | rgb(55, 150, 159) | 3.48 | 3 | **PASS** |
| 430x844 | switcher | Switch select focus outline | `#dashboard-section-select` | outline | rgb(15, 118, 110) | rgb(240, 253, 250) | 5.25 | 3 | **PASS** |
| 430x844 | drawer | Drawer inactive link text | `.mobile-link:not(.nav-link-active):not(.mobile-link--help)` | text | rgb(44, 52, 66) | rgb(255, 255, 255) | 12.58 | 4.5 | **PASS** |
| 430x844 | drawer | Drawer active link text | `.mobile-link[aria-current="page"]` | text | rgb(32, 128, 120) | rgb(236, 253, 245) | 4.5 | 4.5 | **PASS** |
| 430x844 | drawer | Drawer active marker glyph | `.mobile-link__active-marker` | text | rgb(237, 245, 244) | rgb(15, 118, 110) | 4.93 | 4.5 | **PASS** |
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
| 1440x1000 | sidebar | Active nav item border | `.aurora-sidebar-item.aurora-sidebar-active` | border-top | rgb(18, 97, 95) | rgb(177, 193, 201) | 3.91 | 3 | **PASS** |
| 1440x1000 | sidebar | Active nav item accent bar (inset shadow) | `.aurora-sidebar-item.aurora-sidebar-active` | box-shadow | rgb(18, 97, 95) | rgb(177, 193, 201) | 3.91 | 3 | **PASS** |
| 1440x1000 | sidebar | Active nav item focus outline | `.ui-dashboard-navigation__button[aria-current="page"]` | outline | rgb(18, 97, 95) | rgb(175, 220, 229) | 4.89 | 3 | **PASS** |

### mocef-career

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 1440x1000 | export | MOCEF eyebrow | `.mocef-workspace__eyebrow` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF workspace title | `#mocef-workspace-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | export | MOCEF workspace subtitle | `.mocef-workspace__heading > p:nth-of-type(2)` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF return button text | `.mocef-workspace__return` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF return button border | `.mocef-workspace__return` | border-top | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 1440x1000 | export | MOCEF active tab text | `.mocef-tabs button[aria-selected="true"]` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF active tab indicator | `.mocef-tabs button[aria-selected="true"]` | border-bottom | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 1440x1000 | export | MOCEF inactive tab text | `.mocef-tabs button:not([aria-selected="true"])` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF privacy hint (callout) | `.mocef-callout` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selection heading | `.mocef-selection__head strong` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selected-count text | `.mocef-selection__count` | text | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selected-count border | `.mocef-selection__count` | border-top | rgb(15, 118, 110) | rgb(255, 253, 249) | 5.39 | 3 | **PASS** |
| 1440x1000 | export | MOCEF select-all label | `.mocef-selection__all` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selection item title | `.mocef-selection__title` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF selection item meta | `.mocef-selection__meta` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF scope hint | `.mocef-export__scope-essential` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF default-excluded hint | `.mocef-privacy__default` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF active categories hint | `.mocef-export__active-categories` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF primary export button text | `.mocef-export__action-group--primary .letter-btn` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF primary export button border | `.mocef-export__action-group--primary .letter-btn` | border-top | rgb(15, 118, 110) | rgb(237, 251, 254) | 5.19 | 3 | **PASS** |
| 1440x1000 | export | MOCEF secondary ghost button text | `.mocef-export__action-group--primary .btn-ghost` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF secondary ghost button border | `.mocef-export__action-group--primary .btn-ghost` | border-top | rgb(144, 138, 130) | rgb(237, 251, 254) | 3.25 | 3 | **PASS** |
| 1440x1000 | export | MOCEF privacy details summary text | `.mocef-privacy-details > summary` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | export | MOCEF privacy details summary focus outline | `.mocef-privacy-details > summary` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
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
| 1440x1000 | career-context | Career context session note accent bar | `.career-context-exchange__session-note` | border-left | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | career-context | Career context editor label | `.career-context-exchange__label` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context textarea text | `#career-context-markdown` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context textarea border | `#career-context-markdown` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 1440x1000 | career-context | Career context textarea focus outline | `#career-context-markdown` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 1440x1000 | career-context | Career context primary export button text | `.career-context-exchange__actions .letter-btn` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context secondary reset button text | `.career-context-exchange__actions button.btn-ghost:last-of-type` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 1440x1000 | career-context | Career context secondary reset border | `.career-context-exchange__actions button.btn-ghost:last-of-type` | border-top | rgb(144, 138, 130) | rgb(255, 255, 255) | 3.43 | 3 | **PASS** |
| 390x844 | export | MOCEF eyebrow | `.mocef-workspace__eyebrow` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF workspace title | `#mocef-workspace-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 390x844 | export | MOCEF workspace subtitle | `.mocef-workspace__heading > p:nth-of-type(2)` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF return button text | `.mocef-workspace__return` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 390x844 | export | MOCEF return button border | `.mocef-workspace__return` | border-top | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 390x844 | export | MOCEF active tab text | `.mocef-tabs button[aria-selected="true"]` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | export | MOCEF active tab indicator | `.mocef-tabs button[aria-selected="true"]` | border-bottom | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 390x844 | export | MOCEF inactive tab text | `.mocef-tabs button:not([aria-selected="true"])` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF privacy hint (callout) | `.mocef-callout` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selection heading | `.mocef-selection__head strong` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selected-count text | `.mocef-selection__count` | text | rgb(27, 35, 51) | rgb(233, 251, 253) | 14.71 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selected-count border | `.mocef-selection__count` | border-top | rgb(15, 118, 110) | rgb(255, 253, 249) | 5.39 | 3 | **PASS** |
| 390x844 | export | MOCEF select-all label | `.mocef-selection__all` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selection item title | `.mocef-selection__title` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | export | MOCEF selection item meta | `.mocef-selection__meta` | text | rgb(107, 98, 85) | rgb(255, 253, 249) | 5.9 | 4.5 | **PASS** |
| 390x844 | export | MOCEF scope hint | `.mocef-export__scope-essential` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF default-excluded hint | `.mocef-privacy__default` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF active categories hint | `.mocef-export__active-categories` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | export | MOCEF primary export button text | `.mocef-export__action-group--primary .letter-btn` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 390x844 | export | MOCEF primary export button border | `.mocef-export__action-group--primary .letter-btn` | border-top | rgb(15, 118, 110) | rgb(237, 251, 254) | 5.19 | 3 | **PASS** |
| 390x844 | export | MOCEF secondary ghost button text | `.mocef-export__action-group--primary .btn-ghost` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 390x844 | export | MOCEF secondary ghost button border | `.mocef-export__action-group--primary .btn-ghost` | border-top | rgb(144, 138, 130) | rgb(237, 251, 254) | 3.25 | 3 | **PASS** |
| 390x844 | export | MOCEF privacy details summary text | `.mocef-privacy-details > summary` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | export | MOCEF privacy details summary focus outline | `.mocef-privacy-details > summary` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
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
| 390x844 | career-context | Career context session note accent bar | `.career-context-exchange__session-note` | border-left | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | career-context | Career context editor label | `.career-context-exchange__label` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | career-context | Career context textarea text | `#career-context-markdown` | text | rgb(27, 35, 51) | rgb(255, 253, 249) | 15.49 | 4.5 | **PASS** |
| 390x844 | career-context | Career context textarea border | `#career-context-markdown` | border-top | rgb(13, 148, 136) | rgb(255, 255, 255) | 3.74 | 3 | **PASS** |
| 390x844 | career-context | Career context textarea focus outline | `#career-context-markdown` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 390x844 | career-context | Career context primary export button text | `.career-context-exchange__actions .letter-btn` | text | rgb(27, 35, 51) | rgb(217, 240, 239) | 13.2 | 4.5 | **PASS** |
| 390x844 | career-context | Career context secondary reset button text | `.career-context-exchange__actions button.btn-ghost:last-of-type` | text | rgb(55, 80, 110) | rgb(255, 255, 255) | 8.28 | 4.5 | **PASS** |
| 390x844 | career-context | Career context secondary reset border | `.career-context-exchange__actions button.btn-ghost:last-of-type` | border-top | rgb(144, 138, 130) | rgb(255, 255, 255) | 3.43 | 3 | **PASS** |

### help-desktop

| Viewport | State | Element | Selector | Property | FG (rgb) | BG (rgb) | Ratio | Threshold | Result |
|---|---|---|---|---|---|---|---:|---:|---|
| 1440x1000 | general | Help dialog title | `.help-dialog__title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | general | Help dialog intro | `.help-dialog__intro` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 1440x1000 | general | Help close button glyph | `.help-dialog__close` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 3 | **PASS** |
| 1440x1000 | general | Help close button focus outline | `.help-dialog__close` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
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
| 1440x1000 | workflow | Workflow help close focus outline | `.help-dialog__close` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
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
| 390x844 | general | Help close button focus outline | `.help-dialog__close` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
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
| 390x844 | workflow | Workflow help close focus outline | `.help-dialog__close` | outline | rgb(15, 118, 110) | rgb(255, 255, 255) | 5.47 | 3 | **PASS** |
| 390x844 | workflow | Workflow help flow lane title | `.user-help-flow__lane h4` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help flow lane body | `.user-help-flow__lane p` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help flow node text | `.user-help-flow__node` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help flow badge text | `.user-help-flow__badge` | text | rgb(15, 118, 110) | rgb(240, 249, 249) | 5.11 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help flow arrow | `.user-help-flow__arrow` | text | rgb(15, 118, 110) | rgb(248, 250, 252) | 5.23 | 3 | **PASS** |
| 390x844 | workflow | Workflow help important note | `.user-help-important` | text | rgb(27, 35, 51) | rgb(248, 250, 252) | 15.04 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help section title | `.user-help-section-title` | text | rgb(27, 35, 51) | rgb(255, 255, 255) | 15.73 | 4.5 | **PASS** |
| 390x844 | workflow | Workflow help footer | `.user-help-footer` | text | rgb(107, 98, 85) | rgb(255, 255, 255) | 5.99 | 4.5 | **PASS** |

## 7. Notes

- Gradient backgrounds: primary `.letter-btn` and the profile glass cards use `background-image` gradients; the JSON records `backgroundImage: true`, `backgroundCandidates` count, and the worst-case candidate pair. For flat surfaces the ratio is the single composited pair.
- UI boundary rows are measured against the adjacent parent/outer surface (or the element ring against the surface outside the element). They are marked `kind: "ui"` in the JSON.
- Emulation limitation: headless Chromium reports `env(safe-area-inset-*) = 0px`; physical-device safe-area behavior and real touch/screen-reader verification remain out of scope (NOT_RUN).
- Reproduce: `node tests/e2e/jm-product-ux-finetuning-contrast.mjs` (writes the JSON above; fail rows are measurement findings, not harness errors).
- The two remaining decorative-border rows carry an explicit `note` classification in both the JSON and section 5 above; the harness script still measures and reports them as FAIL against the 3:1 UI-boundary target.
