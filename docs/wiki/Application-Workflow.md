# Application Workflow — User Guide

**Purpose:** Guide for the existing application workflow, including "Als beworben eintragen", form prefill, and validation/save behavior.

**Where to find it:** Profil → Bewerbungen → Existing Application Workflow

## Step-by-Step Usage

1. Navigate to **Profil → Bewerbungen** to view your saved applications.
2. Select an application and click **"Als beworben eintragen"** (Mark as applied).
3. The existing application form opens **prefilled** with the saved job description, title, company, location, and URL (if any).
4. Review and modify fields as needed. The **Dirty-State** compares real values:
   - Unchanged → tab/application switch immediate, no warning.
   - Changed → dialog **Unsaved Changes** with options: **Save and switch**, **Discard changes**, **Continue editing**.
   - Save error → dialog and all inputs remain available.
5. Click **Speichern** (Save) to persist changes. Validation runs on save; errors are shown inline.
6. For new applications: **Neue Bewerbung** → Insert job description → optional title, company, location, URL → **Als Entwurf anlegen** (Create as draft).

## Known Functional Limitations

- Job description is NOT stored as its own durable field — it is embedded in the application form session.
- Remote letter-attach to an existing application is limited — only prefilled data is carried over.
- Existing RIS mapping limits: one source/one location, builder-CV. Server-side idempotency UNKNOWN.
- No automatic employer submission ever.
- Session recovery max 12h tab-local and not guaranteed in all browser conditions.

## Related Features

- Existing Application Workflow ("Als beworben eintragen")
- Cover Letter Integration ("In Bewerbungsverwaltung übernehmen" — draft, never auto-applied)
- Session Watchlist (bookmark/remove, central list with count, dedupe)
- Mobile Session Continuity (max 12h tab-local recovery)

## Language Strategy

Following existing docs/wiki convention (DE+EN). This guide uses English as the primary language; German UI labels are noted where relevant. The existing `Applications.md` wiki page provides German surface labels; this guide extends those with step-by-step workflow.

## Screenshot

![Application Workflow — desktop 1440](images/bewerbungsuebernahme-desktop-1440.webp)

*Caption: "Als beworben eintragen" opens the prefilled existing application form (application takeover view) at 1440px viewport. Synthetic application data only; mobile: bewerbungsuebernahme-mobile-390.webp.*

## Acceptance Evidence

- Related screenshots: `JM-APPLICATION-MANAGEMENT-02` (overview/detail), `JM-MANUAL-APPLICATION-DRAFT-01` (draft forms)
- Screenshot in gallery: `bewerbungsuebernahme-desktop-1440.webp`, `bewerbungsuebernahme-mobile-390.webp`
- CLASS: `local browser with mocked APIs`