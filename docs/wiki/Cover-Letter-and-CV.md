# Cover Letter & CV — User Guide

**Purpose:** Create, review, and adopt AI-generated cover letters, and access saved CVs in the letter popup. Letters are drafts only — never auto-applied.

**Where to find it:** Anschreiben / Dokumente tab; "In Bewerbungsverwaltung übernehmen" from the letter popup.

## Step-by-Step Usage

1. Generate or open a cover letter from matching results (AI draft, synthetic data only).
2. Review the generated letter, cards, and intro; edit as needed.
3. Click **"In Bewerbungsverwaltung übernehmen"** (Adopt into application management).
4. For a new application, the letter is saved together with the application as **draft** ("Als Entwurf anlegen").
5. For an existing application in session mode, the letter is adopted into the existing form; a letter alone never sets status to "applied".
6. Logged-in, authorized users see accessible saved CVs in the letter popup and can download them directly.

## Screenshot

![Cover letter — desktop 1440](images/anschreiben-desktop-1440.webp)

*Caption: Generated cover letter with cards and intro at 1440px viewport; synthetic/anonized data only. Mobile variant: anschreiben-mobile-390.webp.*

## Known Functional Limitations

- A letter is a draft — never auto-applied and never submitted to an employer automatically.
- No automatic employer submission ever.
- Remote letter-attach to an existing application is limited; load/display/download errors are shown clearly.
- Saved CV downloads require logged-in, authorized state; without login or saved CVs the letter download remains available.
- Raw CV/letter text is never stored; server-side idempotency UNKNOWN.

## Related Features

- Application Management (drafts, status transitions, "Als beworben eintragen")
- ATS Intelligence Cockpit (consent-gated model start, required vs optional sections)
- Mobile Session Continuity (max 12h tab-local recovery, not guaranteed in all browsers)

