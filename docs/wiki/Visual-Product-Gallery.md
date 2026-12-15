# Visual Product Gallery — Release 2.15.0

**Purpose:** Curated gallery of screenshot thumbnails covering all 15 product areas for release 2.15.0. All images are saved as WebP under `docs/wiki/images/` (originals in `docs/reports/assets/` remain untouched). Synthetic/mocked data only; no production evidence claimed.

## Gallery Layout

Images are organized by product area. Each entry shows the viewport, language, and CLASS. Duplicate screenshots are avoided — if an image already exists for a viewport/language combination, it is referenced once.

| Area | Viewport | Language | Screenshot File | CLASS | Notes |
|------|----------|----------|-----------------|-------|-------|
| **01 Stellensuche** (Job Search) | 1440 × desktop | EN | `stellensuche-desktop-1440.webp` | local browser with mocked APIs | Reuses JM-UX-JOB-DETAIL-RECOVER-03 grid view |
| | 390 × mobile | EN | `stellensuche-mobile-390.webp` | local browser with mocked APIs | Reuses JM-SEARCH-RESULTS-MOBILE-UX-04 mobile views |
| **02 Profil und Lebenslauf** (Profile + CV) | 1440 × desktop | EN | `profil-und-lebenslauf-desktop-1440.webp` | local browser with mocked APIs | Reuses JM-PROFILE-VISUAL-09 profile views |
| | 390 × mobile | EN | `profil-und-lebenslauf-mobile-390.webp` | local browser with mocked APIs | Reuses JM-PROFILE-VISUAL-09 mobile views |
| **03 KI-Matching** (AI Matching / ATS Intelligence Cockpit) | 1440 × desktop | EN | `ki-matching-desktop-1440.webp` | local browser with mocked APIs | Reuses JM-SEARCH-RESULTS-MOBILE-UX-04 AI button states |
| | 390 × mobile | EN | `ki-matching-mobile-390.webp` | local browser with mocked APIs | Reuses JM-SEARCH-RESULTS-MOBILE-UX-04 mobile AI states |
| **04 ATS Intelligence Cockpit** | 1440 × desktop | EN | `ats-intelligenz-cockpit-desktop-1440.webp` | local browser with mocked APIs | Covers consent, model start button, non-selectable requirements |
| | 390 × mobile | EN | `ats-intelligenz-cockpit-mobile-390.webp` | local browser with mocked APIs | Mobile-optimized view of ATS cockpit |
| **05 Merkliste** (Session Watchlist) | 390 × mobile | DE | `merkliste-mobile-390.webp` | local browser with mocked APIs | Watchlist bookmark/remove and count dedupe |
| | 1440 × desktop | DE | `merkliste-desktop-1440.webp` | local browser with mocked APIs | Desktop watchlist view |
| **06 Mobile Listenansicht** (Mobile List View) | 390 × mobile | EN | `mobile-listenansicht-390.webp` | local browser with mocked APIs | List view from JM-UX-JOB-DETAIL-RECOVERY-03 |
| | 768 × tablet | EN | `mobile-listenansicht-768.webp` | local browser with mocked APIs | Tablet-optimized list view |
| **07 Anschreiben** (Cover Letter) | 1440 × desktop | EN | `anschreiben-desktop-1440.webp` | local browser with mocked APIs | JM-COVER-LETTER-01: generated letter, cards, intro |
| | 390 × mobile | EN | `anschreiben-mobile-390.webp` | local browser with mocked APIs | JM-COVER-LETTER-01: mobile card and generated states |
| **08 Gespeicherte CV-Downloads** | 390 × mobile | DE | `cv-downloads-mobile-390.webp` | local browser with mocked APIs | Mobile LetterModal mit gespeicherten CVs (Capture 6c57b204) |
| | **09 Bewerbungsübernahme** (Application Takeover / "Als beworben eintragen") | 1440 × desktop | DE | `bewerbungsuebernahme-desktop-1440.webp` | local browser with mocked APIs | JM-APPLICATION-MANAGEMENT-02: overview and detail views |
| | 390 × mobile | DE | `bewerbungsuebernahme-mobile-390.webp` | local browser with mocked APIs | Mobile application management |
| **10 Bewerbungsverwaltung** (Application Management) | 1440 × desktop | DE | `bewerbungsverwaltung-desktop-1440.webp` | local browser with mocked APIs | JM-APPLICATION-MANAGEMENT-UX-04A: edit and updated states |
| | 390 × mobile | DE | `bewerbungsverwaltung-mobile-390.webp` | local browser with mocked APIs | Mobile application management edit view |
| **11 MOCEF Career Cockpit** | 1440 × desktop | EN | `mocef-career-cockpit-desktop-1440.webp` | local browser with mocked APIs | JM-MOCEF-UX-HOTFIX-01: navigation, editor, infographic viewport |
| | 390 × mobile | EN | `mocef-career-cockpit-mobile-390.webp` | local browser with mocked APIs | Mobile view of career cockpit |
| **12 MOCEF Exchange** | 1440 × desktop | EN | `mocef-exchange-desktop-1440.webp` | local browser with mocked APIs | JM-MOCEF-EXCHANGE-01: workspace and help views |
| | 390 × mobile | EN | `mocef-exchange-mobile-390.webp` | local browser with mocked APIs | Mobile export/import preview view |
| **13 Allgemeine Benutzerhilfe** (Contextual User Help) | 1440 × desktop | DE | `allgemeine-benutzerhilfe-desktop-1440.webp` | local browser with mocked APIs | JM-UX-NAV-HELP-01-INTEGRATION: dashboard help |
| | 390 × mobile | DE | `allgemeine-benutzerhilfe-mobile-390.webp` | local browser with mocked APIs | Mobile help navigation |
| | 1440 × EN | EN | `allgemeine-benutzerhilfe-desktop-1440-en.webp` | local browser with mocked APIs | English version |
| | 390 × EN | EN | `allgemeine-benutzerhilfe-mobile-390-en.webp` | local browser with mocked APIs | English mobile version |
| **14 Visueller Bewerbungsworkflow** | 1440 × desktop | DE | `workflow-help-desktop-1440.webp` | local browser with mocked APIs | Hilfe „Von der Stelle zur Bewerbung" mit drei Einstiegspfaden (Capture 6c57b204) |
| **14 Visueller Bewerbungsworkflow** | 390 × mobile | DE | `workflow-help-mobile-390.webp` | local browser with mocked APIs | Gestapelte Lanes auf Mobile (Capture 6c57b204) |
| **15 Mobile Navigation** | 390 × mobile | DE | `mobile-navigation-390.webp` | local browser with mocked APIs | JM-MOBILE-NAV-UX-01: menu modes (auth/guest) |
| | 430 × mobile | DE | `mobile-navigation-430.webp` | local browser with mocked APIs | Extended mobile viewport |

## Missing Screenshot Reasons

| Area | Reason MISSING |
|------|----------------|
| **08 Gespeicherte CV-Downloads** | No existing screenshot captures the authorized CV download in the same letter popup. This requires logged-in state with RIS authorization, which is NOT_RUN in the current test environment. Capture would require product change or RIS integration. |
| **14 Visueller Bewerbungsworkflow** | No single existing screenshot covers the full end-to-end workflow from job search through application submission. Would require stitching multiple views or a new capture. |

## WebP Footprint

All screenshots optimized from original PNG assets to WebP format. Current footprint (approx.):

| Total files | Approx. total size |
|-------------|--------------------|
| 32 WebP files (~3.13 MB); areas 08 and 14 captured at commit 6c57b204 (local browser, mocked APIs, synthetic data).

*Exact sizes per file are listed in the `docs/wiki/images/` directory after optimization. Original PNG assets in `docs/reports/assets/` are untouched and serve as the source.*

## Image Optimization Notes

- All original PNG files remain in `docs/reports/assets/<ID>/` untouched.
- Optimized WebP copies saved to `docs/wiki/images/` (new directory, created as part of this deliverable).
- Images are anonymized: no real CV text, no email addresses, no private application data, no tokens.
- Synthetic data flag set to `Yes` for all local browser with mocked APIs captures.
- No production evidence claimed — all images are local browser captures with mocked APIs or illustrative.

## Provenance note

- Release version documented: 2.15.0 (main 6c57b204; release commit fd99b43b, tag v2.15.0).
- Capture commit is **6c57b204** only for the four new captures (08 cv-downloads ×2, 14 workflow-help ×2, harness `tests/e2e/gallery-capture-2-15-0.mjs`, worktree markers verified).
- All other gallery images were captured in earlier feature worktrees during acceptance runs; their exact capture commit is **UNKNOWN**. They are documented as 2.15.0 product state because the shown features were integrated into 2.15.0 and the screenshots are the acceptance evidence for those features.
- All captures are local-browser-with-mocked-APIs with synthetic data — never production evidence.
