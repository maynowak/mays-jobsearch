# MOCEF Exchange — User Guide

**Purpose:** Export and import MOCEF data with preview and conflict report; salary data is opt-in and off by default.

**Where to find it:** MOCEF workspace → export/import; import preview before applying.

## Step-by-Step Usage

1. Open the MOCEF exchange workspace; choose export scope and data categories.
2. Contact, notes, cover letter, CV reference, history, and salary are excluded by default.
3. Salary is included only after explicit selection (salary opt-in default off).
4. Review the document selection and compact overview of chosen data.
5. For import: the preview shows conflicts and warnings without overwriting existing data; apply only after explicit confirmation.
6. A conflict report is informative and changes no data; remote storage is not changed by import.

## Screenshot

![MOCEF Exchange — desktop 1440](images/mocef-exchange-desktop-1440.webp)

*Caption: MOCEF exchange workspace with export preview, conflict report UI, and salary opt-in toggle at 1440px viewport. Mobile: mocef-exchange-mobile-390.webp.*

## Known Functional Limitations

- Conflict reports are informational; existing data is not overwritten without confirmation.
- Import preview does not apply changes; session-only atomic apply applies only after explicit confirmation.
- RIS mass import blocked without new BFF contracts; RIS live NOT_RUN.
- No automatic employer submission ever.

## Related Features

- MOCEF Career Cockpit (navigation, editor, infographic zoom/pan, contrast)
- Application Management (application import/export with remote-write lock)
- Privacy & Consent (export and erasure gates)

