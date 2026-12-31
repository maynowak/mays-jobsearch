# Responsive Acceptance — Wave C

## Local public-safe preview acceptance

Candidate: public preview branch `feature/jm-marketing-campaign-01-preview` with Wave C design changes; local preview build (`VERCEL_ENV=preview`, branch guard) served over loopback; Chromium/Playwright.

| Check | Result |
| --- | --- |
| Pages | 14 German preview pages (Hub + P01–P13) |
| Viewports | **320, 390, 430, 768, 1440, 1920 px** |
| Combinations | 14 × 6 = **84** |
| Result | **84/84 PASS**, 0 findings |
| Horizontal overflow | 0 across all 84 |
| Broken images | 0 |
| Console/page errors | 0 |
| External requests | 0 |
| Preview label `Design-Preview` | present on all pages/viewports |
| Noindex meta / no canonical / no OG | present/absent as required on all pages |
| Brand link | `Mays-Jobsearch` + `www.mays-job-matcher.app`; exact `https://www.mays-job-matcher.app/` visible on all pages |
| Hub motif links | 13 separate motif cards/links on all viewports |
| Motif navigation | prev/next + `Alle 13 Motive` on all 13 motif pages |
| Placeholders | P03–P12 designed neutral placeholders; P13 neutral with `In Entwicklung` |
| Unapproved claims/HR draft content | 0 hits in HTML |

## Detailed visual focus

- **Hub:** hero switches from two columns to stacked at ≤860px; large display headline does not break; poster image scales within poster frame; story acts 4→2→1 columns; feature cards P01/P02 scale to full width on mobile; placeholder cards remain readable at 320px.
- **P01/P02:** poster moves below copy on narrow screens; title fits within mobile width (no mid-word break at desktop); copy remains readable; CTAs full-width at ≤640px; pager stacks vertically on mobile.
- **Motif overview:** grouped acts retain distinct headings and question lines; no overflow at 320px; P13 finale card constrained on desktop and full-width on small screens.
- **Motion/accessibility:** reduced-motion turns off card transforms/scroll behavior; focus-visible outline present; 44px minimum interactive heights; skip link/landmarks preserved.
- **Assets:** candidate P01/P02 images remain within fixed aspect-ratio containers; placeholder projection SVGs use the same container contract, preventing layout shift when images are swapped.

Live deployed preview acceptance after push is recorded in the internal Wave C closure. Final visual approval remains `NOT_GRANTED`.
