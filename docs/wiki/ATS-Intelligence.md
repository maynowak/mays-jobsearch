# ATS Intelligence Cockpit — User Guide

**Purpose:** Guide for using the ATS Intelligence Cockpit, which displays required vs optional sections, consent management, model start button, and explains non-selectable requirements.

**Where to find it:** Profil → KI-Matching → ATS Intelligence Cockpit

## Step-by-Step Usage

1. Navigate to the **Profil** section and select **KI-Matching**.
2. Open the **ATS Intelligence Cockpit** tab.
3. Review **required sections** (shown in bold) and **optional sections** (collapsed by default, can be expanded).
4. Review the **consent toggle** — required for any AI-powered analysis to proceed.
5. Click the **Model Start button** to begin AI scoring. The button is disabled until consent is given.
6. Non-selectable requirements are shown with a brief explanation (e.g., "Minimum 2 years experience required — this criterion is set by the employer and cannot be modified").
7. AI scores are displayed as 0–100 with a "why it fits" explanation for the top 5 candidates.

## Known Functional Limitations

- Scores are suggestions only — always verify the original job description.
- If job description is thin or missing, the AI evaluation is restricted.
- Optional sections remain collapsed by default; manual expansion required to view all criteria.
- The model start button is **not** available if consent has not been given.
- Non-selectable requirements are explicitly marked as employer-set and cannot be overridden.

## Related Features

- Mobile Session Continuity (tab-local sessionStorage recovery of derived profile data, max 12h)
- Responsive Job Search (grid/list view switching based on container width)
- Cover Letter Integration (draft generation from AI matching results)

## Language Strategy

Following existing docs/wiki convention (DE+EN). This guide is primarily in English; German UI labels and concepts are noted where relevant. The existing convention in `User-Guide.md` Table 2 uses German surface labels; this pattern is maintained.

## Screenshot

![ATS Intelligence Cockpit — desktop 1440](images/ats-intelligenz-cockpit-desktop-1440.webp)

*Caption: ATS Intelligence Cockpit showing required/optional sections, consent toggle, and model start button at 1440px viewport. Synthetic/anonized ATS data only; mobile: ats-intelligenz-cockpit-mobile-390.webp.*

## Acceptance Evidence

- Related screenshot: `JM-SEARCH-RESULTS-MOBILE-UX-04` (AI button states, mobile 390)
- Screenshot in gallery: `ats-intelligenz-cockpit-desktop-1440.webp`, `ats-intelligenz-cockpit-mobile-390.webp`
- CLASS: `local browser with mocked APIs`