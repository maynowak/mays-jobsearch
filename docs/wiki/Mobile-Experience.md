# Mobile Experience — User Guide

**Purpose:** Use job search and session recovery on mobile and tablet viewports (390/430/768 px).

**Where to find it:** Job search results list/grid; session recovery after reload or mobile tab discard.

## Step-by-Step Usage

1. Open job search on a narrow container — the list view appears automatically; wide containers keep the chosen grid view.
2. Switch between grid and list views; the preference is kept per container width.
3. Use the floating "Nach oben" (back-to-top) button in long result lists.
4. After reload or mobile tab discard, tab-local sessionStorage restores derived search/ATS profiles, watchlist, and selection states for up to 12 hours.
5. Bookmark, reopen, and remove watchlist items from search results, detail views, and the watchlist.

## Screenshot

![Job search — mobile 390](images/stellensuche-mobile-390.webp)

*Caption: Mobile job search list view at 390px viewport with synthetic job data. Tablet: mobile-listenansicht-768.webp; mobile navigation: mobile-navigation-390.webp.*

## Known Functional Limitations

- Session recovery is tab-local, identity-bound, max 12h, and NOT guaranteed in all browser conditions.
- PDF files, extracted CV text, letter text, tokens, and application data are never restored.
- Logout, identity change, expiry, consent withdrawal, or erasure remove recovery immediately.
- Physical devices NOT_RUN; mobile views verified in local browser with mocked APIs only.

## Related Features

- Responsive Job Search (container-based grid/list, back-to-top)
- Session Watchlist (bookmark/remove, count, dedupe)
- Mobile Session Continuity (tab-local sessionStorage, max 12h)

