# Multi-Engine Indexing — Operations

**Status:** prepared, gated, no live submission in this task.
**Canonical host:** `https://www.mays-job-matcher.app`

## Public indexable URLs

Only these canonical URLs may be submitted:

- `https://www.mays-job-matcher.app/`
- `https://www.mays-job-matcher.app/ki-jobsuche`
- `https://www.mays-job-matcher.app/job-matching`
- `https://www.mays-job-matcher.app/bewerbungsverwaltung`
- `https://www.mays-job-matcher.app/lebenslauf-analyse`
- `https://www.mays-job-matcher.app/ats-analyse`
- `https://www.mays-job-matcher.app/datenschutz`
- `https://www.mays-job-matcher.app/impressum`
- `https://www.mays-job-matcher.app/datenschutzprinzipien`

`/search` and `/cv-builder/workspace` are public/session-based but remain
`X-Robots-Tag: noindex, nofollow`; `/profil`, `/auth/*`, `/anmelden`,
`/registrieren`, `/email-bestaetigen`, `/dev/*`, `/app.html` and
`/landingspage2` are login-gated or application shells. These routes are
deliberately **not** blocked in robots.txt, so search engines can see and honor
the noindex directive. The IndexNow URL policy also excludes them. Alternative
hosts (`*.vercel.app`, preview deployments) are never submitted.

## Bing Webmaster verification

Set the public verification token in the production build environment:

```text
VITE_BING_SITE_VERIFICATION=<token from Bing Webmaster>
```

The Vite build injects `<meta name="msvalidate.01" content="…">` into the
landing `index.html` only. `app.html` and private routes never receive it.
No token is committed. Without the variable, the HTML is unchanged.

Bing Webmaster can also import the site from Google Search Console; no paid
service is required.

## IndexNow

The public key file is committed as `public/<32-hex-key>.txt`; the file name and
content are identical. It is intentionally public and must remain reachable at
`https://www.mays-job-matcher.app/<key>.txt`.

Dry run (default, no network):

```bash
npm run seo:indexnow -- --changed-file changed.txt
npm run seo:indexnow -- --url https://www.mays-job-matcher.app/
```

Explicit live submission (only after approval):

```bash
node scripts/seo/indexnow.mjs --changed-file changed.txt --submit
```

The script rejects non-canonical hosts, private routes, query strings, trailing
slashes and unknown paths before any network request. Submission success
is **not** indexing success. HTTP 200 (`accepted`) and HTTP 202 (`accepted for
processing`) are logged separately; indexing status must be checked separately
in Bing Webmaster and Google Search Console.

## Automatic after Production deployment

`.github/workflows/indexnow-submit.yml` listens for `deployment_status`. It only
runs when:

- the deployment state is `success`,
- the deployment environment is `Production – mays-job-matcher` (the actual
  Vercel environment name),
- the repository variable `INDEXNOW_ENABLED=true`.

The workflow validates the **exact canonical host**
`https://www.mays-job-matcher.app` (no prefix/subdomain match), the deployed
build SHA against the live bundle, the public IndexNow key file and the sitemap
before submission. It diffs the deployment SHA against the previous successful
matcher production deployment, maps changed files to public URLs and submits
only those; on the first controlled run it prepares the nine public sitemap
URLs. A per-deployment cache prevents duplicate submission of the same SHA.
Previews and alternative hosts are excluded. Without `INDEXNOW_ENABLED=true`,
automatic submission is inert; manual workflow dispatch remains a dry run unless
`submit=true` and the variable is enabled.

## Robots and AI crawlers

`public/robots.txt` allows public pages for `User-agent: *`, including search
engines and AI search crawlers, and only disallows `/api/`. Private
account/application/CV routes carry `X-Robots-Tag: noindex, nofollow` and are
authentication-protected; per Google guidance they remain crawlable so the
noindex directive is visible. No private profile, CV or application data is
submitted or indexed.

## SEO product pages — implemented set and future expansion

The five public product pages `/ki-jobsuche`, `/job-matching`,
`/bewerbungsverwaltung`, `/lebenslauf-analyse` and `/ats-analyse` are
implemented as static, crawlable pages with their own canonical, metadata,
privacy review and shared navigation. They are part of the current B04 release
candidate; publication remains gated by owner release approval.

The following remain **future, separate tasks** with their own content,
legal/privacy review, canonical, sitemap and indexing gates:

- role/city job landing pages (for example `/jobs/<role>`),
- CV templates and application guides,
- ATS check / application FAQ pages,
- salary/role comparison pages.

Do not create thin, auto-generated or private-data-derived pages.
