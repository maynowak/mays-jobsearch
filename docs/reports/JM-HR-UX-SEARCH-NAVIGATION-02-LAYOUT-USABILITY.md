# JM-HR-UX-SEARCH-NAVIGATION-02 — HR Search Layout & Usability Corrections

| Field | Value |
| --- | --- |
| Task ID | `JM-HR-UX-SEARCH-NAVIGATION-02` |
| Phase | `IMPLEMENTATION_AND_LOCAL_ACCEPTANCE` |
| Status | `IMPLEMENTED / VERIFIED LOCAL / OWNER REVIEW PENDING` |
| Feature branch | `feature/jm-hr-ux-search-navigation-01` |
| Remote feature head | `1162a4bd33df7fc713b756357a334887100cabca` (unchanged; no push performed) |
| Local evidence base | `b40f837017577806f015148d603aef64432a9b41` |
| Final product code head | `0d52660762b82913a2ac87b567b09d327a0ac3ee` |
| Remote integration head | `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` (unchanged) |
| Main head | `5ad627eaaf4287553759372afe8165bd567e2f36` (unchanged) |
| R05 product target | `368672c941757c622619c4a97632d0237239af7d` |
| R05 status | `UNCHANGED` (`WAITING_FOR_OWNER`, 0/42, reviewer UNASSIGNED) |
| Evidence directory | `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/` |

## 1. Preflight

- Local feature branch verified at `b40f837017577806f015148d603aef64432a9b41`; worktree clean.
- Remote feature branch verified at `1162a4bd33df7fc713b756357a334887100cabca`; local evidence commit `b40f8370…` is signed and contained by the local branch.
- Remote integration `9a72dab7…` and `main` `5ad627ea…` verified unchanged; discovery worktree remained clean at `f602451f…`.
- Existing local evidence/screenshots from NAVIGATION-01 were preserved as comparison baseline; no existing evidence was overwritten.
- Responsive test inventory: `tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs`, `tests/e2e/jm-hr-ux-search-navigation-01.mjs`, HR component/lib suites, and new `tests/e2e/jm-hr-ux-search-navigation-02.mjs`.

## 2. Implemented corrections

### WP1 — Header & search layout

- Root cause addressed: sticky global navigation had no HR-search-specific scroll offset; when search/focus targets were scrolled to, the top card/labels could land under the sticky header.
- Added scoped `scroll-margin-top` on the HR shell/search card, search controls, result rows/groups and interactive elements using `calc(var(--navbar-height, 74px) + 1rem)` (existing dynamic navbar contract; no global z-index escalation and no overflow clipping).
- Verified with bottom-of-page scroll + `scrollIntoView({block:'start'})` + focus: search card, labels, input and all four safety filters remain below the navbar and fully visible.
- Reduced search card chrome/spacing without removing controls; desktop closed height is 182 px (previous card was about 388 px); mobile closed layout remains above the fold/usable and in flow.

### WP2 — HR navigation overflow

- Root causes fixed:
  - The compact HR two-column grid rule had higher specificity than the ≤767 px one-column rule, causing main content to collapse to 44–152 px and clipping horizontal content on mobile.
  - Quick-nav groups/links and sidebar labels used intrinsic min-content widths without `min-width: 0`/`max-width: 100%`/wrap rules; long German labels and submenu groups could leave their containers.
- Added scoped mobile one-column override with equal/higher specificity, hid the desktop nav card on mobile, contained every `.hr-workspace-shell__layout` child and quick-nav group/link/li, allowed long labels to wrap safely, widened quick-nav columns (16 rem minimum, responsive auto-fit) and fitted sidebar labels without clipping.
- Verified quick-nav submenus remain in flow, do not overlap neighboring groups, active selection stays contained/visible, keyboard focus remains usable, and mobile touch targets remain 44 px.

### WP3 — Compact search UX

- Area filters are now behind an accessible `Bereiche: {area}` toggle with `aria-expanded`/`aria-controls`; safety filters remain always visible in the compact controls row.
- Results overview is collapsible with visible summary/count; search and filter state are preserved while opening/closing filters or results; empty states are visible without opening an empty panel; opening results pushes content in flow and never overlays/obscures following content.
- Added explicit data attributes for controls/state while preserving existing `data-hr-search-*` selectors and ARIA semantics.

### WP4 — Deterministic search normalization and highlighting

- Added search-only folding in `src/lib/hrSearchIndex.ts`:
  - NFKC/lowercase/NFKD diacritic stripping, `ß → ss`, `ae → a`, `oe → o`, `ue → u` so `Überstundenausgleich` / `Ueberstundenausgleich` / `Uberstundenausgleich`, `Änderung` / `Aenderung` / `Anderung`, `Öffentlich` / `Oeffentlich` / `Offentlich`, `Straße` / `Strasse` resolve identically.
  - Original source text and stable IDs are never mutated; multiword AND, partial substring, special-character, empty and punctuation behavior preserved.
- Added `findHrSearchTermRanges` mapping folded matches back to original UTF-16 positions; snippets preserve original spelling; `HighlightedText` has an opt-in `highlightMode="hr-search"` path using exact original ranges; shell destination input selection uses the same mapped ranges.
- Added unit tests for all requested variants, original spelling/highlight positions, multiword/partial matching and large synthetic performance bound.

### WP5 — Language & micro UX

- Removed hardcoded English analyzer explanation strings from indexed search text (job suggestions, requirement issues, process issues, redundancy findings, approval suggestions, deadline issues); localized UI explanation/suggestion text is derived through the existing DE/EN `t` keys. Fachliche Quelltexte remain original and are not auto-translated.
- Verified DE UI uses German explanations (`subjektiv`) and EN UI uses English (`subjective`), with no cross-language leak in search results.
- Added singular/plural i18n keys and UI formatting:
  - DE: `1 Treffer`, `2 Treffer`, `1 Bereich`, `3 Bereiche`, `1 weiteren Treffer anzeigen`, `3 weitere Treffer anzeigen`.
  - EN: `1 match`, `2 matches`, `1 area`, `3 areas`, `Show 1 more match`, `Show 2 more matches`.
  - Summary format updated deterministically (`{matches} · {areas}`).
- Hides the native WebKit search cancel control in HR search inputs so only one accessible `FieldClear` × control exists; label/title remain localized.

## 3. Layout acceptance — L01–L18 (18/18 PASS)

Command: `E2E_CODE_HEAD=0d52660762b82913a2ac87b567b09d327a0ac3ee node tests/e2e/jm-hr-ux-search-navigation-02.mjs`

| ID | Result | Evidence |
| --- | --- | --- |
| L01 | PASS | Sticky navbar never covers search card, label/input or focus target after scroll/focus; scroll-margin-top holds. |
| L02 | PASS | All four safety filters fully visible inside compact card and below main navigation. |
| L03 | PASS | Quick-nav groups/links and sidebar buttons stay inside containers (no scrollWidth/rect overflow). |
| L04 | PASS | Communication submenu active tile stays inside group/card; no overlap with neighboring groups. |
| L05 | PASS | Long DE labels (`HR-Kommunikationsvorlagen`, `Fristen- und Abhängigkeitsanalyse`, `Prozessmanagement`) wrap/fit without clipping. |
| L06 | PASS | Compact closed search card 182 px high (previous ~388 px); safety filters + empty state visible. |
| L07 | PASS | Results overview and area filters expand/collapse independently; query/count preserved; no overlay of following content. |
| L08 | PASS | Umlaut/digraph/ß variants return identical result sets and original spelling in snippets. |
| L09 | PASS | Multiword (`änderung offentlich`) and partial (`berstunden`) search preserved. |
| L10 | PASS | Highlight marks original characters (`Überstundenausgleich`, `Straße`, `Änderung`, `Öffentlich`) at mapped positions. |
| L11 | PASS | DE/EN UI explanations separated; source texts unchanged; no hardcoded English analyzer text in DE results. |
| L12 | PASS | Singular/plural labels verified in DE and EN (1/2+ matches, 1/2+ areas). |
| L13 | PASS | Exactly one accessible FieldClear × visible; native WebKit search cancel hidden by scoped CSS. |
| L14 | PASS | Keyboard ArrowDown/Enter, focus-visible outline, Escape clear/focus, Tab to filter toggle. |
| L15 | PASS | Mobile 320/390/430 touch targets ≥44px, communication template selection works, compact search/quick-nav usable. |
| L16 | PASS | No horizontal overflow at 320/390/430/768/1024/1440 in DE and EN. |
| L17 | PASS | Direct result navigation focuses/selects original source term and sets temporary hit highlight. |
| L18 | PASS | BLOCK/REVIEW browser boundary preserved: read-only warnings, no auto questions/agenda, source unchanged. |

## 4. Responsive matrix — DE and EN

- Matrix: 12 runs (6 widths × 2 languages), all PASS: `320/390/430/768/1024/1440` × `de/en`.
- Checked per run: search closed/compact, safety filter visibility, opened grouped results, communication module/template selection (`respectfulRejection`), quick-nav submenu containment/no overlap, direct focus navigation below navbar, horizontal overflow, and touch targets at ≤430 px.
- Results: `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/results/responsive-matrix.json`.

## 5. Regression and quality gates

| Gate | Command / scope | Result |
| --- | --- | --- |
| Existing search acceptance | `tests/e2e/jm-hr-ux-search-navigation-01.mjs` rerun with current compact UI | **16/16 PASS** (+UX03b, UX05b), `E2E_STATUS PASS` on code head `0d526607…` |
| Layout acceptance | `tests/e2e/jm-hr-ux-search-navigation-02.mjs` | **18/18 PASS**, `E2E02_STATUS PASS` |
| HR component/lib/MOCEF regression | 30 files serial `--maxWorkers=1` | **30 files / 404 tests PASS** |
| Original safety matrix | `src/lib/hrInterviewAssistant.test.ts` 45 inputs × DE/EN | **90/90 PASS** (168/168 safety tests) |
| Exploratory safety matrix | same suite, 17 inputs × DE/EN | **34/34 PASS** (total **124/124**) |
| MOCEF HR validator | `npx vitest run src/lib/mocef/hr/validator.test.ts` | **7/7 PASS** |
| Build | `npm run build` | **PASS** (`tsc -b && vite build`) |
| Existing HR browser acceptance | `node tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs` | **PASS** (320–1440, keyboard, DE/EN, no additional API) |
| Release verification | `npm run release:verify` | **PASS 6/6** |
| Audit check | `npm run audit:check` | **PASS** (0 new findings) |
| Report index | existing `build-report-index.mjs` | **PASS**, no drift/regressions |
| Diff / secret scan | `git diff --check`, evidence/PII scan | **PASS** |

## 6. Evidence and commits

Evidence (`docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/`):
- `browser/header-search-desktop.png`, `header-search-mobile.png`, `navigation-desktop.png`, `navigation-mobile.png`, `communication-submenu.png`, `compact-search.png`, `search-results-expanded.png`
- `results/layout-acceptance.json` (18/18), `responsive-matrix.json` (12/12 DE/EN), `ux01-16-rerun.json`, `regression-results.json`

Signed local code commits (all on `feature/jm-hr-ux-search-navigation-01`):
- `4b5ef54f4bbce97143896f85268b9c08336eea63` — `fix(hr): normalize German search variants and highlight original text`
- `2d87a0614f1373b9f9ad1c3e5f22f8ac9b7e33d0` — `fix(hr): correct HR search layout navigation and compact usability`
- `36180017c8495d94c3ed1d5800a1b70f3e793f90` — `fix(hr): prevent orphan wrapping in HR headings and navigation labels`
- `17a7e193271fb48291862b23dcb335335296b3d3` — `fix(hr): fit long navigation labels on one line where space allows`
- `0d52660762b82913a2ac87b567b09d327a0ac3ee` — `fix(hr): widen quick navigation columns to avoid broken labels`

No feature push, integration/main merge, release, tag, deployment or R05 change was performed.

```text
TASK_ID: JM-HR-UX-SEARCH-NAVIGATION-02
PHASE: IMPLEMENTATION_AND_LOCAL_ACCEPTANCE
IMPLEMENTATION_STATUS: IMPLEMENTED / VERIFIED LOCAL / OWNER REVIEW PENDING
FEATURE_BRANCH: feature/jm-hr-ux-search-navigation-01
WP1_HEADER_SEARCH: PASS
WP2_NAVIGATION: PASS
WP3_COMPACT_SEARCH: PASS
WP4_NORMALIZATION: PASS
WP5_LANGUAGE_UX: PASS
WP6_ACCEPTANCE: PASS
LAYOUT_ACCEPTANCE: 18/18
EXISTING_SEARCH_ACCEPTANCE: 16/16
RESPONSIVE_DE: 6/6
RESPONSIVE_EN: 6/6
SAFETY_REGRESSION: 124/124
HR_REGRESSION: 30 files / 404 tests PASS
MOCEF_VALIDATION: 7/7 PASS
BUILD: PASS
RELEASE_VERIFICATION: PASS (6/6)
AUDIT: PASS
REPORT_INDEX: PASS
SECRET_SCAN: PASS
REMOTE_FEATURE_HEAD: 1162a4bd33df7fc713b756357a334887100cabca
REMOTE_INTEGRATION_HEAD: 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe
R05_PRODUCT_TARGET: 368672c941757c622619c4a97632d0237239af7d
R05_STATUS: UNCHANGED
NEXT_ACTION: OWNER_REVIEW_AND_CONTROLLED_FEATURE_PUSH
```


## 7. Controlled Feature Push & Dual Preview Acceptance

**Date:** 2026-12-30 · **Phase:** `CONTROLLED_PUSH_AND_PREVIEW_ACCEPTANCE` · **Tested/pushed product head:** `828f6b41fed64aa9d1d1f3ce0d9074f0125c6e67` · **Tested product code commit:** `0d52660762b82913a2ac87b567b09d327a0ac3ee`.

### 7.1 Preflight and controlled push

- Local HEAD verified exactly `828f6b41fed64aa9d1d1f3ce0d9074f0125c6e67`; worktree clean.
- Seven new commits since prior remote `1162a4bd…` verified signed; ancestry from prior remote, local evidence base, discovery and product target verified.
- No product/source changes after tested code head `0d526607…`; changes after it are evidence/report/audit/index only.
- Evidence scan for secrets/e-mail patterns and `git diff --check` clean; discovery worktree unchanged at `f602451f…`.
- Normal fast-forward push updated only `feature/jm-hr-ux-search-navigation-01` from `1162a4bd…` to `828f6b41…`; no force, no merge. Remote integration `9a72dab7…` and main `5ad627ea…` unchanged.

### 7.2 Automatic Vercel previews — exact head verification

| Project | Deployment ID | Preview URL | Status | Full Git SHA | Version | Bundle check |
| --- | --- | --- | --- | --- | --- | --- |
| `mays-jobsearch` | `dpl_GMg5Ws3cwEEMZS6ktV1WbLVcw4wi` | `https://mays-jobsearch-iiauu9t5j-maymilly.vercel.app/` | `READY` | `828f6b41fed64aa9d1d1f3ce0d9074f0125c6e67` | `2.18.0` | full SHA, version and corrected search/layout markers verified in delivered JS bundle |
| `mays-job-matcher` | `dpl_HGGVrw5Fjm9YuK2i2QGbyZKEVKQb` | `https://mays-job-matcher-yluz6b7ck-maymilly.vercel.app/` | `READY` | `828f6b41fed64aa9d1d1f3ce0d9074f0125c6e67` | `2.18.0` | full SHA, version and corrected search/layout markers verified in delivered JS bundle |

Combined machine-readable deployment evidence: `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/preview/preview-deployments.json`.

### 7.3 Browser acceptance on both previews (synthetic data only)

| Project | Layout L01–L18 | Existing UX01–UX16 | DE/EN responsive matrix | Extra API/external requests | Browser errors | Search/navigation storage writes |
| --- | --- | --- | --- | --- | --- | --- |
| `mays-jobsearch` | **18/18 PASS** | **16/16 PASS** (+UX03b/UX05b) | **12/12 PASS** (6 widths × DE/EN) | 0 / 0 | 0 | **0** (only existing `mj-lang` preference writes on deliberate language switch) |
| `mays-job-matcher` | **18/18 PASS** | **16/16 PASS** (+UX03b/UX05b) | **12/12 PASS** (6 widths × DE/EN) | 0 / 0 | 0 | **0** (only existing `mj-lang` preference writes on deliberate language switch) |

Verified on both deployed previews: open/closed compact search, all safety filters visible, grouped counts and 10-row cap/expand, BLOCK/REVIEW/ALLOW filters, direct source navigation/focus/temporary highlight, umlaut/digraph/ß variants and original-position highlighting, DE/EN explanations and plural labels, single accessible clear icon, keyboard/focus, long German labels, communication template selection, quick-nav containment/no overlap, overflows at `320/390/430/768/1024/1440`, and no extra API/external requests or browser errors.

Preview evidence:
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/preview/preview-deployments.json`
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/preview/jobsearch/{layout-acceptance.json,responsive-matrix.json,ux-result.json,layout-output.txt,ux-output.txt,screenshots/}`
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02/preview/jobmatcher/{layout-acceptance.json,responsive-matrix.json,ux-result.json,layout-output.txt,ux-output.txt,screenshots/}`

### 7.4 Post-preview regression re-check

- Safety: **168/168 tests PASS**, matrix **124/124** (90 original + 34 exploratory).
- HR/MOCEF component regression: **30 files / 404 tests PASS**; MOCEF HR validator **7/7 PASS**.
- Build: **PASS** (`npm run build`).
- Release verification: **PASS 6/6** (`npm run release:verify`).
- Audit check: **PASS** (0 new findings); report index **PASS** (881 top-level / 4 nested / 1335 assets, regressions=0, drift none); secret scan/diff check **PASS**.
- No product code changes after preview acceptance; final evidence checkpoint below is docs/evidence/audit/index only.

```text
TASK_ID: JM-HR-UX-SEARCH-NAVIGATION-02
PHASE: CONTROLLED_PUSH_AND_PREVIEW_ACCEPTANCE
STATUS: PASS — BOTH PREVIEWS EXACT-HEAD VERIFIED / L01-L18 18/18 EACH / UX01-16 16/16 EACH
FEATURE_REMOTE_HEAD: 828f6b41fed64aa9d1d1f3ce0d9074f0125c6e67
JOBSEARCH_PREVIEW: dpl_GMg5Ws3cwEEMZS6ktV1WbLVcw4wi / https://mays-jobsearch-iiauu9t5j-maymilly.vercel.app/ / READY / full SHA 828f6b41… / version 2.18.0
JOBMATCHER_PREVIEW: dpl_HGGVrw5Fjm9YuK2i2QGbyZKEVKQb / https://mays-job-matcher-yluz6b7ck-maymilly.vercel.app/ / READY / full SHA 828f6b41… / version 2.18.0
EXACT_SHA_VERIFICATION: PASS on both previews (full SHA + version + layout/search markers in delivered JS bundles)
LAYOUT_ACCEPTANCE: 18/18 per preview
SEARCH_ACCEPTANCE: 16/16 per preview (+UX03b/UX05b)
RESPONSIVE_DE_EN: 12/12 per preview (6 widths x DE/EN)
SAFETY_REGRESSION: 124/124 PASS (168 tests)
HR_REGRESSION: 30 files / 404 tests PASS
MOCEF_VALIDATION: 7/7 PASS
BUILD: PASS
RELEASE_VERIFICATION: PASS (6/6)
AUDIT: PASS (0 new findings)
REPORT_INDEX: PASS (881 top-level / 4 nested / 1335 assets, no drift)
SECRET_SCAN: PASS
BROWSER_ERRORS: 0 per preview
ADDITIONAL_API_REQUESTS: 0 per preview
STORAGE_WRITES: 0 during search/navigation per preview; only existing mj-lang preference writes on deliberate DE/EN switch
FINAL_EVIDENCE_CHECKPOINT: local signed docs/evidence checkpoint following 828f6b41… (not pushed; exact SHA in Commander final handoff)
TESTED_PRODUCT_HEAD: 0d52660762b82913a2ac87b567b09d327a0ac3ee (product code; pushed remote head 828f6b41…)
REMOTE_INTEGRATION_HEAD: 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe
MAIN_HEAD: 5ad627eaaf4287553759372afe8165bd567e2f36
R05_PRODUCT_TARGET: 368672c941757c622619c4a97632d0237239af7d
R05_STATUS: UNCHANGED
NEXT_ACTION: OWNER_REVIEW_AND_POST_2_18_0_INTEGRATION_DECISION
```
