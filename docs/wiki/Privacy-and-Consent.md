# Privacy & Consent — User Guide

**Purpose:** Understand consent gates, data minimization, and privacy-relevant behavior across application, CV, and ATS flows.

**Where to find it:** Profil → Einstellungen (Privacy Consent Center) and consent dialogs in the app.

## Step-by-Step Usage

1. Open the Privacy Consent Center from Profil → Einstellungen; overview and settings share the server-side consent status.
2. Grant or withdraw consent per purpose (application, CV, search/ATS profile, AI processing); status updates without page reload.
3. AI cover-letter and matching require explicit consent; the model start button is disabled until consent is given.
4. CV grant follows the explicit Art. 9 checkbox; raw CV text is never stored and the PDF is never uploaded.
5. Deep links /profil?tab=settings#privacy-… and contextual links from overview, CV list, and search profiles.

## Screenshot

![Profile & CV — desktop 1440](images/profil-und-lebenslauf-desktop-1440.webp)

*Caption: Profile/CV area at 1440px viewport where consent is managed; synthetic profile data only. Mobile: profil-und-lebenslauf-mobile-390.webp.*

## Known Functional Limitations

- Consent covers purposes only; no new purposes, texts, or gates beyond existing consent semantics.
- No tokens, CV text, emails, or personal data in screenshots; all captures use synthetic/mocked data.
- Session recovery max 12h not guaranteed in all browsers; identity-bound and tab-local.
- Server-side idempotency UNKNOWN; RIS live NOT_RUN; physical devices NOT_RUN; contrast audit NOT_RUN.
- No automatic employer submission ever.

## Related Features

- ATS Intelligence Cockpit (consent toggle, model start button, non-selectable requirements explained)
- Cover Letter & CV (drafts never auto-applied; saved CV downloads require authorization)
- Mobile Experience (tab-local session recovery, max 12h)

