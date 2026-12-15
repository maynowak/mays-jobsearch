# Quality Engineering — User Guide

**Purpose:** Verification scope and evidence status for the 2.15.0 product experience: synthetic captures, acceptance tests, and known open checks.

**Where to find it:** docs/wiki/Visual-Product-Gallery.md and docs/reports/ for acceptance evidence.

## Step-by-Step Usage

1. Review the Visual Product Gallery: 15 product areas, 28 WebP captures (~2.75 MB), all local browser with mocked APIs.
2. Check each wiki page's screenshot caption and acceptance-evidence hints (e.g., JM-SEARCH-RESULTS-MOBILE-UX-04, JM-APPLICATION-MANAGEMENT-02).
3. Confirm every screenshot references a real file under docs/wiki/images/ (link check over docs/wiki/*.md).
4. Review open checks before treating any area as verified: RIS live NOT_RUN, physical devices NOT_RUN, contrast audit NOT_RUN.
5. Treat class `local browser with mocked APIs` as non-production evidence; no production evidence is claimed.

## Screenshot

![AI Matching — desktop 1440](images/ki-matching-desktop-1440.webp)

*Caption: ATS intelligence / AI matching view at 1440px viewport with synthetic data; representative gallery capture.*

## Known Functional Limitations

- All wiki screenshots are synthetic/mocked local-browser captures; no real CVs, emails, tokens, or production data.
- Server-side idempotency UNKNOWN.
- Gallery gaps: area 08 "Gespeicherte CV-Downloads" and area 14 "Visueller Bewerbungsworkflow" are MISSING (see gallery reasons).
- No automatic employer submission ever.
- Release 2.15.0 remains a candidate until Main-Merge, Production-Deployment, Tag, and GitHub Release are approved separately.

## Related Features

- Visual Product Gallery (15 areas, 28 WebP files)
- Release History (2.15.0 MINOR 2026-12-15, commit fd99b43b, tag v2.15.0)
- Screenshot Inventory + Governance Table (per-image capture source and privacy flags)

