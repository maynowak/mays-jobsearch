# Screenshot Inventory + Governance Table — Release 2.15.0

**Purpose:** Catalog all selected screenshots used in wiki documentation and the product gallery for release 2.15.0. Every entry is verified against the code/docs in this worktree. Synthetic/mocked data only; no production evidence claimed.

| # | Product Area | Product Version | Commit SHA | Viewport | Language | Capture Source | Synthetic/Anonymized Data Flag | Related Acceptance Test / Harness | Purpose | CLASS |
|---|-------------|----------------|-----------|---------|----------|----------------|-------------------------------|----------------------------------|---------|-------|
| 1 | Mobile Session Continuity (tab-local sessionStorage recovery + watchlist) | 2.15.0 | UNKNOWN (historical capture) | 390 (mobile) | DE | Existing browser capture with mocked APIs (no real CV/letter text) | Yes — synthetic profile data only | Session recovery acceptance tests | Shows watchlist bookmark/remove and count dedupe | local browser with mocked APIs |
| 2 | Responsive Job Search (grid/list, desktop preference, back-to-top) | 2.15.0 | UNKNOWN (historical capture) | 1440, 768, 390 | EN | JM-UX-JOB-DETAIL-RECOVERY-03 (grid/list) | Yes — synthetic job data only | Job detail acceptance tests | Shows grid/list switching and floating back-to-top button | local browser with mocked APIs |
| 3 | Session Watchlist (bookmark/remove, central list with count, dedupe) | 2.15.0 | UNKNOWN (historical capture) | 390 (mobile) | DE | JM-MOBILE-NAV-UX-01 (menu) + JM-PROFILE-VISUAL-09 (profile) | Yes — synthetic watchlist items only | Watchlist acceptance tests | Shows bookmark/remove icons and count | local browser with mocked APIs |
| 4 | ATS Intelligence Cockpit (required vs optional sections, consent, model start button, non-selectable requirements) | 2.15.0 | UNKNOWN (historical capture) | 1440 (desktop) | EN | JM-SEARCH-RESULTS-MOBILE-UX-04 (AI button states) | Yes — synthetic ATS data only | ATS Intelligence acceptance tests | Shows consent toggle, model start button, explained non-selectable requirements | local browser with mocked APIs |
| 5 | Existing Application Workflow ("Als beworben eintragen" opens prefilled form, existing validation/save) | 2.15.0 | UNKNOWN (historical capture) | 1440 (desktop) | DE | JM-APPLICATION-MANAGEMENT-02 (overview/detail) | Yes — synthetic application data only | Application workflow acceptance tests | Shows "Als beworben" button and prefilled form state | local browser with mocked APIs |
| 6 | Cover Letter Integration ("In Bewerbungsverwaltung übernehmen" draft, never auto-applied) | 2.15.0 | UNKNOWN (historical capture) | 1440 (desktop) | EN | JM-COVER-LETTER-01 (cards/letter-generated/intro) | Yes — synthetic cover letter data only | Cover letter acceptance tests | Shows generated draft and "overwrite" action disabled | local browser with mocked APIs |
| 7 | Saved CV Downloads (covered) | 2.15.0 | 6c57b204 | 390 (mobile), 1440 (desktop) | DE | see entries 16–17 (cv-downloads) | Yes — synthetic | harness tests/e2e/gallery-capture-2-15-0.mjs | LetterModal with saved CV downloads | local browser with mocked APIs |
| 8 | MOCEF Exchange (export/import with preview, conflict report, salary opt-in default off) | 2.15.0 | UNKNOWN (historical capture) | 1440 (desktop) | EN | JM-MOCEF-EXCHANGE-01 (workspace+help) | Yes — synthetic MOCEF data only | MOCEF exchange acceptance tests | Shows export preview, conflict report UI, salary opt-in toggle | local browser with mocked APIs |
| 9 | MOCEF Career Cockpit (navigation, editor, infographic zoom/pan, contrast, discoverability) | 2.15.0 | UNKNOWN (historical capture) | 1440 (desktop) | EN | JM-MOCEF-UX-HOTFIX-01 (firefox/chromium viewport) | Yes — synthetic infographic data only | MOCEF career cockpit acceptance tests | Shows navigation, editor, zoom/pan controls, contrast settings | local browser with mocked APIs |
| 10 | Contextual User Help ("Ihr Weg zur Bewerbung" main nav, "Von der Stelle zur Bewerbung" above results, DE+EN) | 2.15.0 | UNKNOWN (historical capture) | 1440, 390 | DE/EN | JM-UX-NAV-HELP-01-INTEGRATION (dashboard viewports) | Yes — synthetic help text only | Help acceptance tests | Shows help navigation and "Von der Stelle zur Bewerbung" CTA | local browser with mocked APIs |
| 11 | Mobile Navigation (global nav menu, auth/guest modes) | 2.15.0 | UNKNOWN (historical capture) | 390 (mobile) | DE | JM-MOBILE-NAV-UX-01 (menu modes) | Yes — synthetic navigation data only | Mobile nav acceptance tests | Shows menu in auth/guest modes | local browser with mocked APIs |
| 12 | Privacy & Consent Center (mobile + desktop) | 2.15.0 | UNKNOWN (historical capture) | 1440, 390 | DE/EN | JM-PRIVACY-CONSENT-CENTER-01 (all states) | Yes — synthetic consent data only | Privacy consent acceptance tests | Shows consent states, AI settings, technical errors | local browser with mocked APIs |
| 13 | Visual Product Gallery reference screenshots (all 15 areas) | 2.15.0 | UNKNOWN (historical capture) | Mixed | Mixed | See Visual-Product-Gallery.md for per-area sourcing | Mixed (see individual entries) | N/A | Reference gallery thumbnails for all 15 areas | illustrative |
| 14 | Job Detail — Grid View (1440/768/390 DE/EN) | 2.15.0 | UNKNOWN (historical capture) | 1440/768/390 | DE/EN | JM-UX-JOB-DETAIL-RECOVERY-03 (grid images) | Yes — synthetic job data only | Job detail acceptance tests | Grid layout for job details | local browser with mocked APIs |
| 15 | Job Detail — List View (1440/768/390 DE/EN) | 2.15.0 | UNKNOWN (historical capture) | 1440/768/390 | DE/EN | JM-UX-JOB-DETAIL-RECOVERY-03 (list images) | Yes — synthetic job data only | Job detail acceptance tests | List layout for job details | local browser with mocked APIs |


| 16 | Saved CV Downloads (08) | 2.15.0 | 6c57b204 | 1440 (desktop) | DE | docs/reports/assets/JM-VISUAL-RELEASE-GALLERY-2-15-0/cv-downloads-desktop-1440.png → images/cv-downloads-desktop-1440.webp | Yes — synthetic CVs/letter | harness tests/e2e/gallery-capture-2-15-0.mjs | LetterModal with "Ihre gespeicherten Lebensläufe" + download buttons | local browser with mocked APIs |
| 17 | Saved CV Downloads (08) | 2.15.0 | 6c57b204 | 390 (mobile) | DE | docs/reports/assets/JM-VISUAL-RELEASE-GALLERY-2-15-0/cv-downloads-mobile-390.png → images/cv-downloads-mobile-390.webp | Yes — synthetic | harness tests/e2e/gallery-capture-2-15-0.mjs | Mobile LetterModal with saved CVs | local browser with mocked APIs |
| 18 | Visual Application Workflow help (14) | 2.15.0 | 6c57b204 | 1440 (desktop) | DE | docs/reports/assets/JM-VISUAL-RELEASE-GALLERY-2-15-0/workflow-help-desktop-1440.png → images/workflow-help-desktop-1440.webp | Yes — synthetic jobs | harness tests/e2e/gallery-capture-2-15-0.mjs | UserHelpDialog workflow with three entry paths | local browser with mocked APIs |
| 19 | Visual Application Workflow help (14) | 2.15.0 | 6c57b204 | 390 (mobile) | DE | docs/reports/assets/JM-VISUAL-RELEASE-GALLERY-2-15-0/workflow-help-mobile-390.png → images/workflow-help-mobile-390.webp | Yes — synthetic jobs | harness tests/e2e/gallery-capture-2-15-0.mjs | Stacked lanes on mobile | local browser with mocked APIs |

## Inventory Governance

- **CLASS definitions:**
  - `production screenshot` — never used; all entries are local browser captures with mocked APIs or illustrative
  - `local browser with mocked APIs` — the standard class for all acceptance evidence in this worktree
  - `illustrative` — generated or reference diagrams (e.g., gallery thumbnails)
  - `historical` — screenshots from prior development states where commit SHA is unknown

- **Privacy check:** No personal data, no email addresses, no real CVs, no private application data, no tokens. All CV/letter text replaced with synthetic placeholder text. All job data synthetic/ mocked.

- **Known limitations stated transparently:**
  - Job description is NOT stored as its own durable field
  - Remote letter-attach to an existing application is limited
  - Existing RIS mapping limits (one source/one location, builder-CV)
  - Server-side idempotency UNKNOWN
  - Session recovery max 12h tab-local and not guaranteed in all browser conditions
  - RIS live NOT_RUN
  - Physical devices NOT_RUN
  - Contrast audit NOT_RUN
  - No automatic employer submission ever

- **Screenshot selection rationale:** Selected screenshots directly map to the 2.15.0 user-facing groups. After the quality review (2026-12-15) no product area is MISSING: 08 and 14 were captured and 02/04/05/09/13 were re-captured; see the Semantic Verification section.

- **Generation:** This inventory was generated from `docs/reports/assets/` directory listing and cross-referenced with the 2.15.0 release facts. Verified against commit `6c57b204` (main after 2.15.0 closure, tag `v2.15.0`, commit `fd99b43b`).

## Provenance

- Documented product version: 2.15.0 (release commit fd99b43b, tag v2.15.0; main after docs closure 6c57b204).
- Capture commit **6c57b204** applies only to entries 16–19 (new captures from this worktree, harness `tests/e2e/gallery-capture-2-15-0.mjs`).
- Capture commit for all previously reused acceptance screenshots is **UNKNOWN** (captured in earlier feature worktrees); they are documented under 2.15.0 because the shown features were integrated and accepted for 2.15.0.
- No entry is production evidence: all are local-browser captures with mocked APIs and synthetic data.

## JM-PRODUCT-UX-FINETUNING-01 — 40 BEFORE/AFTER Captures (DOC-02)

- **Mission:** UX finetuning shipped in release **2.15.1** (tag `v2.15.1`, 2026-12-16, PR #165; accepted product code `8750052c`); this documentation branch remains separate, not merged/published/wiki-activated. Owner visual acceptance `APPROVED` / ChatGPT `PASS`; acceptance catalog `JM-PRODUCT-UX-FINETUNING-01-VISUAL-ACCEPTANCE-2.15.1.pdf`, SHA-256 `fcd714f1a3313a4e409a2ddad25c9db6a77bb19e539fa887ea8a289a3f439543`.
- **Source PNGs:** 18 BEFORE from the product repository's report assets (`JM-PRODUCT-UX-FINETUNING-01/before/`, product branch `integration/jm-product-ux-finetuning-01`) (base 6c57b204); 22 AFTER from integration HEAD `8750052c` (Wave 6 + Wave 7b merges).
- **WebP wiki copies:** 40 files (`b-*.webp` / `a-*.webp`) in `docs/wiki/images/ux-finetuning/`, total size 2,171,450 bytes (~2.07 MB), generated via `sharp` (quality 78, effort 6) from the original PNGs; original PNGs remain untouched.
- **Capture harness:** `tests/e2e/jm-product-ux-finetuning-captures.mjs` — phase=before for BEFORE captures, phase=after for AFTER captures.
- **Provenance:** 16 gallery captures were re-taken at product commit 6c57b204 (2.15.0 code state); remaining images are historical with provenance UNKNOWN unless documented; all 15 areas covered.
- **Link:** this mission's detailed paired BEFORE→AFTER gallery is in `docs/wiki/Visual-Product-Gallery-UX-Finetuning.md`, grouped by workgroup (WG-A Watchlist, WG-B Mobile Profilnavigation, WG-C MOCEF/Career, WG-D Help dialogs).
- **Limitations:** Chromium emulation, not physical devices; mocked APIs; `env(safe-area-inset)=0` in emulation; static vision review (Nemotron VL batches 1–5 + 3b) ≠ functional browser test; contrast measured separately (245 rows: 243 PASS / 2 decorative FAIL, KPI card borders intentionally preserved).


## Semantic Verification (2026-12-15)

All 32 gallery images were semantically checked by a vision model (`opencode/nemotron-3.5-super-vl-free`, static inspection) against their documented product area and checked for visible version/stale markers. Result:
- Re-captured at 2.15.0 code state (6c57b204, harness tests/e2e/gallery-capture-2-15-0.mjs): merkliste desktop/mobile (previous images showed profile/navigation), bewerbungsuebernahme desktop/mobile (previously showed application management), ats-intelligenz-cockpit desktop/mobile (previously generic results), allgemeine-benutzerhilfe desktop/mobile DE/EN (previously German profile page with "HILFE VON MAY" box, EN images were German), profil-und-lebenslauf desktop/mobile (previously old "Version 2.2.0 · development · feature/jm-profile-visual-09" state with dev@example.com).
- Capture commit 6c57b204 applies to those 16 re-captured/current files; all other historical screenshots keep capture commit UNKNOWN (see Provenance).
- Remaining visible demo markers are synthetic by design (Demo-Modus, Mock Model, Beispiel GmbH, example.invalid). Workflow help shows duplicated intro text (product finding UX-05).
