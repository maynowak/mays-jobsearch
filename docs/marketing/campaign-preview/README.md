# Mays-Jobsearch Campaign Design Preview

This directory documents the public-safe **design preview** of the Mays-Jobsearch marketing campaign on branch `feature/jm-marketing-campaign-01-preview`.

## Purpose

The preview is a development and visual-review surface for the campaign hub and 13 motif pages. It intentionally shows design drafts, neutral placeholders and synthetic vector concept assets; it is **not** the final marketing campaign and nothing here authorizes or performs production publication.

## Public-safe content rules

- The preview is publicly reachable without authentication by explicit preview policy.
- All preview pages use `noindex,nofollow`; the production sitemap remains unchanged (19 baseline URLs) and preview routes are excluded from it.
- Design C.2 baseline: surreal elegant advertising photography, digital JOBS wall projection, digital world map, brand `Mays-Jobsearch`, domain `www.mays-job-matcher.app`, link `https://www.mays-job-matcher.app/`.
- P01 shows the founding-story draft without an unverified price/free-use claim.
- P02 shows the owner-approved text as a design draft; product feature statements correspond to existing public Mays-Jobsearch pages.
- P03–P12 are labeled neutral design placeholders; P13 is a neutral placeholder marked `In Entwicklung` with no unpublished product details.
- The public branch contains no internal strategy, governance reports, unapproved screenshots or hidden unapproved copy.

## Routes (preview)

German preview pages (14):

- `/wehe-du-benutzt-es/` — Campaign Hub
- `/wehe-du-benutzt-es/weeeehe/` — P01
- `/wehe-du-benutzt-es/unbekannt/` — P02
- `/wehe-du-benutzt-es/papier/` — P03
- `/wehe-du-benutzt-es/aktenschrank/` — P04
- `/wehe-du-benutzt-es/ats/` — P05
- `/wehe-du-benutzt-es/anschreiben/` — P06
- `/wehe-du-benutzt-es/lebenslauf/` — P07
- `/wehe-du-benutzt-es/mocef/` — P08
- `/wehe-du-benutzt-es/interview/` — P09
- `/wehe-du-benutzt-es/planung/` — P10
- `/wehe-du-benutzt-es/diagramme/` — P11
- `/wehe-du-benutzt-es/datenschutz/` — P12
- `/wehe-du-benutzt-es/hr-ausblick/` — P13 (neutral placeholder, `In Entwicklung`)

English structural routes remain registered but are not rendered in this preview.

## Build integration

- `npm run build` — normal production build; does **not** emit campaign preview pages.
- Vercel preview context (`VERCEL_ENV=preview`, `VERCEL_GIT_COMMIT_REF=feature/jm-marketing-campaign-01-preview`): after the Vite build, `scripts/campaign/open-preview.mjs` writes the 14 public-safe preview pages, CSS, favicon and two synthetic SVG concept assets into `dist/`.
- Production `public/` output and the guarded production campaign emitter remain unchanged and fail-closed (`scripts/campaign/emit-public.mjs`, release/approval gates not satisfied).

## Local preview verification

```bash
npx vitest run tests/campaign tests/seo
VERCEL_ENV=preview VERCEL_GIT_COMMIT_REF=feature/jm-marketing-campaign-01-preview npm run build
# serve dist/ locally to inspect the 14 preview pages
```

See `PREVIEW-ACCEPTANCE.md` and `evidence/EVIDENCE_INDEX.json` for the public preview-safe acceptance summary and selected screenshots. Final visual and marketing approvals remain separate.
