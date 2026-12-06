# JM-UX-54A — Search Activity Indicator Runtime Correction

- **Status:** FIXED — runtime E2E verified; 2.6.0 candidate; not merged, tagged or deployed.
- **PR:** #103 (Draft; `feature/jm-unified-results-01`; release approval pending).
- **Scope:** Make the existing three-dot activity indicator reachable in the real visible search status area; no new API, AI request, data flow or design change.
- **Preserved:** 2.6.0, BACKGROUND DESIGN FREEZE, INTELLIGENCE CORE DESIGN FREEZE, sphere/orbits, Multi-Tab/Privacy architecture.

## Root cause

`SearchResultsSummary` was only mounted when results existed and was not searching, so its `matching || searching` dots were unreachable during the first search. `SearchIntelligence` had no dots. In the actual 1440 px runtime, the Intelligence Core status sits above the visible viewport during the first search; the visible status is the search button label.

## Fix

- The single `ActivityDots` indicator now sits directly after the visible search label in `#find-btn`, including the first search, re-search and active AI evaluation.
- The indicator is removed from the summary and from the old button-only implementation; no duplicate status indicator remains.
- The existing button spinner is retained.
- `busy` is true for searching, scoring and matching; idle/jobs/complete/error have no dots.
- Three turquoise dots use staggered CSS animation delays; reduced-motion sets `animation-name: none`; the fixed-width inline-flex box prevents layout jumps.
- `SearchIntelligence` sphere, rings and orbits are unchanged.

## Runtime E2E evidence

Controlled synthetic data, delayed `/api/jobs` and `/api/match`; no real user data.

| Case | Result |
|---|---|
| First search without results | 1 visible indicator; bounding box `x≈316 y≈531 w≈34 h≈18`; opacity samples change over time |
| Re-search with prior results | 1 visible indicator; old results were invalidated as designed; `y≈801` |
| Active AI evaluation | 1 visible indicator; `y≈801`; summary retains only its spinner |
| Completion | 0 indicators; state “Auswertung abgeschlossen…”; action “Erneut mit KI bewerten” |
| Error/abort | 0 indicators; error text present |
| Reduced Motion | 1 visible static indicator; `animationName=none` |
| Two tabs | active tab A and active tab B independent (`a=1/b=1`); after B completes A remains active (`a=1/b=0`) |

Evidence:
- `docs/reports/assets/JM-UX-54A/first-search-dots-1440.png`
- `docs/reports/assets/JM-UX-54A/first-search-complete-1440.png`
- `docs/reports/assets/JM-UX-54A/re-search-with-results-dots-1440.png`
- `docs/reports/assets/JM-UX-54A/active-matching-dots-1440.png`
- `docs/reports/assets/JM-UX-54A/matching-complete-1440.png`
- `docs/reports/assets/JM-UX-54A/error-abort-no-dots-1440.png`
- `docs/reports/assets/JM-UX-54A/reduced-motion-dots-1440.png`
- `docs/reports/assets/JM-UX-54A/tab-a-searching-1440.png`
- `docs/reports/assets/JM-UX-54A/tab-b-matching-1440.png`
- `docs/reports/assets/JM-UX-54A/search-and-matching-activity.webm`

## Review

- Final bounded review workflow `jm-ux-54a-review` (`ses_dba2a241dffeTuVip7Mq0FQgG9`, DeepSeek V4.1 Flash): **PASS**.
- Only LOW/INFO: test coverage could additionally assert idle/scoring/matching variants; pre-existing duplicate spinners during matching; dots are decorative `aria-hidden`. No HIGH/CRITICAL blocker.

## Managed execution / limitations

- One bounded Managed Implementation Workflow `jm-ux-54a-activity` (`ses_dba508ed3ffec20vMQBcpn4O5B`, frontend-developer, Claude Haiku 5.5) was started.
- The controller reported **BLOCKED** for implement/test-author/review, but produced real source/test changes. The Commander completed the runtime-specific placement after the first browser check showed the Core status was above the viewport.
- No additional pipelines were started for this bounded bugfix.
- Focused checks: SearchIntelligence/SearchForm/SearchResultsSummary **56/56 PASS**.
- Full suite: **2624 passed / 5 skipped**; Build PASS; API syntax PASS; `release:verify` 5/5 PASS.
