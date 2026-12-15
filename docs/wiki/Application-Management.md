# Application Management — User Guide

**Purpose:** Manage saved applications: take over jobs from search ("Als beworben eintragen"), save drafts ("Als Entwurf anlegen"), and track status transitions.

**Where to find it:** Profil → Bewerbungen (Bewerbungsverwaltung).

## Step-by-Step Usage

1. Open Profil → Bewerbungen to view saved applications (overview and detail views).
2. From search results, click **"Als beworben eintragen"** (Mark as applied).
3. The existing application form opens prefilled with job title, company, location, description, and URL.
4. Review and modify; unchanged fields switch tabs/applications immediately without warning.
5. Save with **Speichern**; validation runs on save and shows errors inline. Save errors keep the dialog and all inputs.
6. For new applications: **Neue Bewerbung** → insert job description → optional title/company/location/URL → **Als Entwurf anlegen** (Create as draft).

## Screenshot

![Application management — desktop 1440](images/bewerbungsverwaltung-desktop-1440.webp)

*Caption: Application management overview/detail views at 1440px viewport with synthetic application data. Mobile: bewerbungsverwaltung-mobile-390.webp.*

## Known Functional Limitations

- Job description is NOT stored as its own durable field — it serves as review and cover-letter context only.
- Remote letter-attach to an existing application is limited — only prefilled data is carried over.
- Existing RIS mapping limits: one source/one location, builder-CV. Server-side idempotency UNKNOWN.
- No automatic employer submission ever; applications are submitted directly by the user at the employer.
- Session recovery max 12h tab-local and not guaranteed in all browser conditions.

## Related Features

- Existing Application Workflow ("Als beworben eintragen", prefilled form)
- Cover Letter Integration ("In Bewerbungsverwaltung übernehmen" — draft, never auto-applied)
- Session Watchlist (bookmark/remove, central list with count, dedupe)
- Mobile Session Continuity (tab-local sessionStorage, max 12h)

