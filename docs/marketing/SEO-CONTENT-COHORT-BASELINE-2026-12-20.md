# SEO Content-Cohort Baseline — 2026-12-20 Addendum

**Status:** `PREPARED — RELEASE 2.17.0 NOT EXECUTED; OWNER RELEASE EXECUTION APPROVAL PENDING`
**Baseline ID:** `JM-SEO-MARKETING-ORCHESTRA-D05-CONTENT-COHORT-BASELINE-2026-12-20`
**Captured:** `2026-12-20T08:18:29Z` UTC
**Project:** `maynowak/mays-jobsearch`
**Machine-readable dataset:** [`seo-content-cohort-baseline-2026-12-20.json`](seo-content-cohort-baseline-2026-12-20.json)

> **Historical F00 remains unchanged.** This addendum is separate from `SEO-ANALYTICS-BASELINE.md` /
> `seo-analytics-baseline-snapshot.json` (2026-12-09, `JM-MARKETING-ANALYTICS-BASELINE-01`) and its
> 2026-12-12 re-test. It is **not** a new search-performance, ranking, click, impression, conversion
> or indexing claim. External search data remain `NO_DATA / ACCESS_BLOCKED`.

## 1. Production publication state

| Field | Value |
| --- | --- |
| Production version | `2.16.0` (unchanged) |
| Production / merge commit | `8a38a0bb770fb75b6dd0eedfcf99b26b892c45ac` |
| Main ref | `main` |
| Automatic Production deployment (jobsearch) | GitHub deployment `8701065098`, success `2026-12-20T07:49:32Z` |
| Automatic Production deployment (matcher) | GitHub deployment `8701074854`, success `2026-12-20T07:50:29Z` |
| Canonical host | `https://www.mays-job-matcher.app` |
| Secondary Production host | `https://mays-jobsearch.vercel.app` |
| Production validator (incl. `--also`) | **PASS** on exact SHA `8a38a0bb…` |
| Public URLs verified | **19 / 19** (both Production hosts); no new public URL |
| Private routes | `noindex,nofollow` / 404; excluded from sitemap |

**Release separation:** `2.17.0` is a **dry-run candidate only**. No version bump, tag, GitHub
Release, ledger apply or release approval was executed; `releaseApproved=false`, `releaseExecuted=false`.

## 2. Content cohort

- **Cohort:** `PR-170-TARGETED-KEYWORD-CONTENT-2026-12-20` (`JM-SEO-MARKETING-ORCHESTRA-D02`).
- **Implemented candidates:** `C-D01`, `C-D02`, `C-D03`, `C-D04`, `C-D05`, `C-D07`, `C-D08` (7).
- **Deferred:** `C-D06` (no page implemented).
- **Changed existing public pages:** **12**; **existing public URLs:** **19**; **new public URLs:** **0**.
- **Keyword baseline (retained):** 48 source rows, 30 baseline entries, 55 clusters; historical
  marketing documents preserved unchanged.

### 2.1 Changed canonical URLs / pages (12)

1. `https://www.mays-job-matcher.app/ki-jobsuche`
2. `https://www.mays-job-matcher.app/lebenslauf-analyse`
3. `https://www.mays-job-matcher.app/berufsfelder/softwareentwicklung`
4. `https://www.mays-job-matcher.app/berufsfelder/cloud-engineering`
5. `https://www.mays-job-matcher.app/berufsfelder/it-administration`
6. `https://www.mays-job-matcher.app/berufsfelder/devops`
7. `https://www.mays-job-matcher.app/berufsfelder/it-security`
8. `https://www.mays-job-matcher.app/berufsfelder/it-oeffentlicher-dienst`
9. `https://www.mays-job-matcher.app/regionen/frankfurt-am-main`
10. `https://www.mays-job-matcher.app/regionen/darmstadt`
11. `https://www.mays-job-matcher.app/regionen/rhein-main`
12. `https://www.mays-job-matcher.app/regionen/mainz`

### 2.2 Unchanged canonical URLs (7)

`/`, `/job-matching`, `/bewerbungsverwaltung`, `/ats-analyse`, `/datenschutz`, `/impressum`,
`/datenschutzprinzipien`.

## 3. IndexNow baseline

- Automatic run `50598478448` (`deployment_status`, matcher), **success**, head `8a38a0bb…`.
- Predecessor resolved to `f1b67e3f…`; changed-file diff mapped to **12** public HTML pages →
  **12** canonical URLs.
- Submission: **HTTP 200 accepted**, `submitted=true`, `accepted=true`; jobsearch run `50598395112`
  skipped as designed; **no manual submission**.
- **12 / 12 URLs:** die 12 in §2.1 gelisteten kanonischen URLs.
- **Indexing status:** `NOT_VERIFIED`; acceptance is not indexing confirmation.

## 4. Measurement window and limits

| Source / metric | Status | Note |
| --- | --- | --- |
| Publication anchor | `2026-12-20` | Production deployment; not release execution |
| Prospective checkpoints | D+14 `2027-01-03` · D+28 `2027-01-17` · D+60 `2027-02-18` · D+90 `2027-03-20` | Relative to publication anchor; no claim of measurements today |
| Google Search Console | `ACCESS_BLOCKED` | No authorized read-only access; no values invented |
| Bing Webmaster performance / keyword research | `ACCESS_BLOCKED` | No authorized read-only access; no values invented |
| Search-engine indexing | `NOT_VERIFIED` | IndexNow HTTP 200 accepted is not indexing |
| Vercel Web Analytics | `NOT_IMPLEMENTED` | No new tracking enabled |
| GitHub traffic snapshot | `VERIFIED` (aggregated) | Window `2026-12-06`–`2026-12-19`: 4,280 clones / 1,225 uniques; 273 views / 17 uniques; includes automation/CI/agents, not product usage |
| Privacy / tracking | Unchanged | No new tracker, cookie, pixel, personal data or paid tool |

## 5. Consent note carried with the baseline

- Fresh D05 Production Consent Browser E2E: **ACCESS_BLOCKED** — no authenticated live QA session
  or credential handoff available in this runtime; no live PASS claim and no real account used.
- Existing prior browser evidence (state file SHA-256
  `a9dd4ae5fbb589cc62292c1ba4773dee432d00c4953a3c66505698d4eea1bb21`, updated
  `2026-12-20T05:56:15Z`) documents a completed manual QA flow on consent-identical production
  predecessor `f1b67e3…`: initial `GRANTED` → `WITHDRAWN` → `GRANTED` → `WITHDRAWN` → `GRANTED`,
  two reload verifications and no `403 test_user_not_allowed`; `api/**` + `src/**` diff from
  predecessor to `8a38a0bb…` is **0**. No D05 live mutation occurred; QA state remains at its
  initial `GRANTED` value according to the last available evidence.

## 6. Change control

- This addendum is local preparation documentation only; no product/public page/code, workflow,
  security gate, allowlist, AWS/RIS/Cognito state, version, changelog release entry, release
  ledger, tag, release or deployment was changed.
- Historical F00 baseline and all previous cohort/report evidence remain preserved.
