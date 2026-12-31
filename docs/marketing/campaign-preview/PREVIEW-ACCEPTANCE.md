# Public Design Preview Acceptance

Branch: `feature/jm-marketing-campaign-01-preview` · Base: `5ad627eaaf4287553759372afe8165bd567e2f36` (`2.17.5`) · Design baseline: C.2.

## Preview-safe build acceptance (local candidate)

| Check | Result |
| --- | --- |
| Campaign Hub / motif pages | 14 German preview pages (Hub + P01–P13) |
| English structural routes | 14 registered, not rendered |
| Preview robots metadata | `noindex,nofollow` on 14/14 pages |
| Preview label | `Design-Preview` visible on 14/14 pages |
| Production canonical / OG / X-card tags in preview | none (omitted to avoid misleading production draft URLs) |
| Production campaign routes | 0; production sitemap unchanged 19 URLs |
| Internal/unapproved price or HR draft strings in preview build | 0 |
| Internal campaign documents/manifests in preview build | 0 |
| Brand link | `Mays-Jobsearch`, `www.mays-job-matcher.app`, `https://www.mays-job-matcher.app/` present on all pages |
| P01 | founding story draft, unverified price claim removed from public registry variant |
| P02 | owner text preserved as design draft; product feature statements correspond to existing public pages |
| P03–P12 | labeled neutral design placeholders |
| P13 | neutral placeholder, visibly `In Entwicklung`, no unpublished product details |
| Publication gates | 196 assessments = 178 OPEN / 18 BLOCKED / 0 PASS; 0 eligible; fail-closed unchanged |
| Product version | unchanged `2.17.5` |

## Selected public evidence

10 selected screenshots are stored under `evidence/` (5 pages × 2 viewports):

- Hub, P01, P02, P04, P13
- Desktop 1440px and mobile 390px
- Each screenshot verified during capture for HTTP 200, no console errors, no external requests, no horizontal overflow, no broken images, no unintended content, and correct brand link.

See `evidence/EVIDENCE_INDEX.json` for file sizes and SHA-256 hashes. Final visual approval and final marketing publication remain outside this preview; no production deployment or index submission is performed by this branch.
