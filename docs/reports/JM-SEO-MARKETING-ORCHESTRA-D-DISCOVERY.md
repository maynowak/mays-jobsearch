# JM-SEO-MARKETING-ORCHESTRA-D — Keyword Intelligence & Search Intent Expansion (Discovery)

**Status:** `DISCOVERY COMPLETE — KEYWORD INTELLIGENCE CONSOLIDATED — SEARCH INTENT AND PRODUCT FIT VERIFIED — TARGETED SEO CONTENT ROADMAP READY — EXISTING SECURITY AND INDEXING INFRASTRUCTURE PRESERVED — AWAITING OWNER IMPLEMENTATION APPROVAL` (Hinweis: 3 umgebungsbedingte Build-/SEO-/Release-Teilgates FAIL — `node_modules`/`dist` fehlen; kein Code-/Referenzfehler)
**Repository:** `maynowak/mays-jobsearch` · **Branch:** `feature/jm-seo-marketing-orchestra-d` · **Worktree:** `/tmp/opencode/jm-seo-marketing-orchestra-d`
**Main baseline:** `0bd562e791acbb6636cae9d5e194fe325c926dbe` · **Version:** `2.16.0` · **Release impact:** `NONE` (discovery) · **Target version:** `UNASSIGNED`

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `JM-SEO-MARKETING-ORCHESTRA-D` |
| Subtask ID | `NOT_APPLICABLE — native discovery mission with three read-only workgroups` |
| Work branch | `feature/jm-seo-marketing-orchestra-d` |
| Worktree | `/tmp/opencode/jm-seo-marketing-orchestra-d` |
| Base commit | `0bd562e791acbb6636cae9d5e194fe325c926dbe` |
| Agent role | `commander / sole writer` |
| Actual model | `opencode-go/deepseek-v4.1-flash` |
| Session / run ID | `ses_d9aa70e58ffembk7qJTpQBblNX` |
| Execution mode | `NATIVE_UNMANAGED` (native OpenCode session; not a managed controller run) |
| Cost status | `included quota; ALLOW_EXTRA_BILLING=false; model costs UNKNOWN` |
| Review verdict | `PASS-WITH-NOTES` — all round-1 findings F-01…F-10 resolved; LOW notes R-1…R-3 accepted and documented; no CRITICAL/HIGH/MEDIUM findings remain |
| Checkpoint and resume point | `local docs-only worktree; resume via assigned Task-ID and report path after owner approval` |

## Test evidence

| # | Command | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `python3 provenance/coverage validation (48 sources, 30 baseline, 3 extras, 55 clusters, doc coverage, round-1 consistency)` | `0` | `PASS` (custom read-only parser/validation; baseline field compare against `KEYWORD-MATRIX.md` §4: **0 diffs**; demand dimension 55/55 `ACCESS_BLOCKED`) |
| 2 | `npm run audit:check` | `0` | `PASS` (entries 842, linked 794, orphans 0, known 0, new findings 0) |
| 3 | `node scripts/release-management/build-report-index.mjs` (read-only) | `0` | `PASS` (794 reports, validation PASS, drift none) |
| 4 | `npm run build` | `127` | `FAIL (environment)` — `tsc: not found`; `node_modules` is absent in the fresh discovery worktree; no dependency installation was performed in discovery (no product code changed) |
| 5 | `npm run seo:build` | `1` | `FAIL (environment)` — `dist is missing; run npm run build first` (depends on unavailable build toolchain) |
| 6 | `npm run release:verify` | `1` | `FAIL (environment)` — 5/6 steps PASS (version consistency, build metadata, release readiness, report index, reference integrity); only `seo build artifacts` fails because `dist` is missing; no code/reference regression |
| 7 | `git diff --check` | `0` | `PASS` |
| 8 | `sha256sum docs/release-management/SHA_EVIDENCE.json` | `0` | `PASS` — unchanged `939a614ee90196647ba55c38e0038a0c9e78cbb25961a8c99549a22bf48356da`; version `2.16.0` unchanged; existing preserved marketing/SEO files diff count `0` |

## Mandatory audit points

### 1. current status

`DISCOVERY COMPLETE — KEYWORD INTELLIGENCE CONSOLIDATED — SEARCH INTENT AND PRODUCT FIT VERIFIED — TARGETED SEO CONTENT ROADMAP READY — EXISTING SECURITY AND INDEXING INFRASTRUCTURE PRESERVED — AWAITING OWNER IMPLEMENTATION APPROVAL`

### 2. audit date/time

`2026-12-19 (UTC; execution/preflight started 2026-12-19T17:41:53Z; work packets consolidated same day)`

### 3. current Git branch and HEAD

`feature/jm-seo-marketing-orchestra-d @ 0bd562e791acbb6636cae9d5e194fe325c926dbe` (local docs-only changes; signed local docs-only checkpoint follows report finalization; no push)

### 4. audit scope

Audit scope: read-only discovery for `jm-seo-marketing-orchestra-d`: Excel source provenance `suchanfragen_jobboersen_statistik.xlsx` (48 rows, six categories), existing 30-keyword baseline, marketing/SEO/IndexNow/measurement contracts, actual public pages/metadata/robots/sitemap/internal links/SEO tests, product search/filter capability evidence, measurement/F00 baseline evidence, consolidation into five local documentation/data deliverables and this report. Out of scope: product code/API, public page implementation, sitemap/route/allowlist changes, IndexNow submission, Google/Bing/paid services, AWS/RIS, credentials, security gates/rulesets/workflows, release/version bump, deployment, push, PR, merge, publisher activation, PR artifact publication.

### 5. completed audit sections

- P0 Preflight and input provenance — `done`
- P1 WG-A keyword inventory and intent — `done` (read-only subagent `ses_d70971428ffe0X1GO2p34DT7E5`)
- P1 WG-B product fit and content mapping — `done` (read-only subagent `ses_d70971424ffe7Zb72Vh7qW3ULN`)
- P1 WG-C indexing, demand evidence and measurement — `done` (read-only subagent `ses_d7097141fffechaT3E4YzXYoHS`)
- P2 Cluster consolidation and independent dimensions — `done` (55 clusters; machine-readable JSON)
- P3 Content proposal without implementation — `done` (8 candidate cards; reuse existing URLs first)
- P4 Documentation/audit/index governance — `done locally` (report, marketing docs, AI_AUDITLOG entry and report/audit indices being finalized)
- P5 Independent review — `done — PASS-WITH-NOTES` after targeted re-review; all F-01…F-10 resolved; LOW notes R-1…R-3 accepted and documented
- P6 Handoff/STOP — `done`

### 6. actual findings

- `[INFO]` Workbook provenance verified: local `suchanfragen_jobboersen_statistik.xlsx` (9,274 bytes, SHA-256 `a372903872f03e9554543de27dae029283c3a77924389e9f039bb6c604bc9a50`) with sheet `Alle Suchbegriffe` = 48 data rows + header and `Kategorie-Auswertung` = 6 categories; category counts 10+5+10+11+5+7 = 48. Evidence: `docs/marketing/keyword-intelligence.json` `source` and `sources`; `KEYWORD-INTELLIGENCE.md` §2/§4.
- `[INFO]` Reconciliation complete: 48/48 Excel rows and 30/30 baseline keywords preserved and mapped; 3 related-doc extras preserved separately; 55 stable clusters; 0 exact duplicate source rows, 0 exact duplicate baseline keywords, 0 exact source↔baseline duplicates. Evidence: `keyword-intelligence.json`, `KEYWORD-INTELLIGENCE.md` §3–§6, `SEARCH-INTENT-MATRIX.md` §2–§3.
- `[INFO]` Source volume/relevance values are all `UNVERIFIED_ESTIMATE`; measured search demand is `NO_DATA / ACCESS_BLOCKED` (cluster `DEMAND_EVIDENCE` consistently `ACCESS_BLOCKED`); per-URL Google/Bing index status is `NOT_VERIFIED / ACCESS_BLOCKED` for all current 19 URLs. Historical Bing owner evidence is scoped: 2026-12-09 08:47 MEZ 9 submitted URLs visible (Source Self, workflow 48254906381, HTTP 200; `OWNER_REPORTED`, collective, not per-URL, no screenshot) and 2026-12-12 13:07 CET Bing Live-Re-Test on Production 2.12.3 (`c9c72292`) PASS / `LIVE_INDEXABLE TRUE` / SEO-GEO issues 0 / meta warning resolved / OpenGraph detected (`OWNER_VERIFIED`, screenshot-verified) — live indexability only, regular crawl `NOT_VERIFIED`, indexing `NOT_VERIFIED`; no current 19-URL index baseline. Evidence: `keyword-intelligence.json` `searchEngineIndexEvidence`; `KEYWORD-PRODUCT-FIT-MATRIX.md` §1.1; `SEO-KPI-MATRIX.md` lines 18, 30–31; `SEO-INDEXING-STATUS.md` lines 11–35.
- `[HIGH]` Most source clusters lack demonstrated job-search filters (Minijob, Nebenjob, Werkstudent, Ausbildung/Duales Studium, 4-Tage-Woche, Quereinsteiger, Jobs ohne Ausbildung, Absolventen/Trainee tags only, Führungskräfte tags only, Rentner, Schülerjob, englischsprachige Jobs filter, Firmenwagen, Workation, Benefits, sector facets, contract type, salary, start date, pet-friendly) — keyword-only or display-only; these are `PRODUCT_CAPABILITY_GAP` or `SOURCE_COVERAGE_UNKNOWN`; no pages should be built on these until product/data proof exists. Evidence: `KEYWORD-PRODUCT-FIT-MATRIX.md` §2/§4; WG-B code references (`api/_lib/filter.mjs`, `api/jobs.mjs`, `src/components/SearchForm.tsx`, adapters).
- `[HIGH]` Radius/Umkreis is exposed but not locally enforced; GPS absent; only Apify receives geo input; remote jobs bypass city; `tests/api/sources-registry.test.mjs:193–203` documents best-effort behavior. Content must not claim exact distance/nearby/GPS. Evidence: `KEYWORD-PRODUCT-FIT-MATRIX.md` §2 & §5; WG-B report; `tests/api/sources-registry.test.mjs`.
- `[MEDIUM]` Vollzeit/Teilzeit and Homeoffice/Remote/Hybrid filters are best-effort heuristics; missing `jobTypes` passes employment filter, BA has no `jobTypes`, default `full_time`, generic "Homeoffice" alone is not remote marker, 100% Homeoffice is not exact. Evidence: `KEYWORD-PRODUCT-FIT-MATRIX.md` §2/§5; WG-B code refs.
- `[MEDIUM]` Existing documentation has consistency/deferred drift: `KEYWORD-EVIDENCE.md` includes two terms outside the 30-row baseline (`X01/X02`), `CONTENT-ROADMAP.md` adds `Matching Score` (`X03`), `docs/seo/MULTI-ENGINE-INDEXING.md` still lists 9 allowlist URLs while current code/sitemap has 19, `KEYWORD-MATRIX.md` still mentions five public URLs, `SEO-MARKETING-ORCHESTRA.md` still says pilot pages not production-deployed, and F00 docs remain historically pinned to 2.12.1/9 URLs with D+7 (`2026-12-16`) undocumented. Documented, not modified in discovery. Evidence: `KEYWORD-INTELLIGENCE.md` §5.1/§7; WG-C report.
- `[INFO]` Existing 19 public URLs on Main are static, self-canonical, script-free product/cluster/legal pages with tests; 6 IT role guidance pages and 4 regional pages exist; no job listings/availability/salary claims; `/search`, `/profil`, `/cv-builder/workspace` and auth routes remain `noindex`. Evidence: `KEYWORD-PRODUCT-FIT-MATRIX.md` §3; `public/sitemap.xml`; `src/seoPilotPages.test.ts`; `src/metadataQuality.test.ts`.
- `[INFO]` Product/data claims that must not be made: no exhaustive job board/all-jobs coverage (per-source caps ~40, search pool 50, guest source config), no salary/availability/coverage claims, no mass role×city pages, no competitor-brand navigation (`S05`–`S10` out of scope), no 2027 Ausbildung page, no 100% Homeoffice page, no general CV AI optimization claim (only ATS-related suggestions verified). Evidence: `KEYWORD-PRODUCT-FIT-MATRIX.md` §5; `KEYWORD-CONTENT-ROADMAP.md` §4; WG-B report.
- `[INFO]` Measurement baseline: F00 remains `2026-12-09` / Production `2.12.1` / 9 public URLs; D+14 `2026-12-23`, D+28 `2027-01-06`, D+60 `2027-02-07`, D+90 `2027-03-09`; separate new-content cohort baseline required; IndexNow submission/processing ≠ indexing; no current demand/index values. Evidence: WG-C report; `docs/marketing/SEO-ANALYTICS-BASELINE.md`, `SEO-KPI-MATRIX.md`, `SEO-MEASUREMENT-PLAN.md`, `SEO-INDEXING-STATUS.md`, `seo-analytics-baseline-snapshot.json`, `docs/seo/MULTI-ENGINE-INDEXING.md`.

### 7. evidence / file references

- `docs/marketing/KEYWORD-INTELLIGENCE.md` — source register (48), baseline register (30), extras (3), duplicate analysis, cluster overview, provenance boundaries.
- `docs/marketing/SEARCH-INTENT-MATRIX.md` — 55-cluster intent/funnel/audience/scope/duplicate decisions.
- `docs/marketing/KEYWORD-PRODUCT-FIT-MATRIX.md` — capability inventory, adapter field matrix, 19-URL inventory, 55-cluster six-dimension status matrix, claim/doorway guardrails.
- `docs/marketing/KEYWORD-CONTENT-ROADMAP.md` — 8 candidate cards (C-D01–C-D08) with title/H1/description, content, CTA, internal links, privacy, limitations, acceptance tests, release impact; excluded/deferred list.
- `docs/marketing/keyword-intelligence.json` — machine-readable canonical dataset (`schemaVersion: 1`; 48 sources, 30 baseline, 3 extras, 55 clusters; status/action vocabularies; evidence limits).
- `api/_lib/filter.mjs`, `api/jobs.mjs`, `api/_lib/sources/index.mjs`, `api/_lib/sourcePolicy.mjs`, `api/_lib/sources/**`, `src/components/SearchForm.tsx`, `src/components/Results.tsx`, `src/components/JobDetailDialog.tsx` — product/filter evidence (read-only inspection).
- `public/ki-jobsuche/index.html`, `public/job-matching/index.html`, `public/bewerbungsverwaltung/index.html`, `public/lebenslauf-analyse/index.html`, `public/ats-analyse/index.html`, `public/berufsfelder/**`, `public/regionen/**`, `public/sitemap.xml`, `public/robots.txt`, `src/productPages.test.ts`, `src/seoPilotPages.test.ts`, `src/metadataQuality.test.ts`, `src/seoMetadata.test.ts` — public content/metadata/SEO evidence.
- `scripts/seo/indexnow.mjs`, `scripts/seo/validate-production.mjs`, `scripts/seo/validate-build-artifacts.mjs`, `scripts/seo/previous-production-sha.mjs`, `.github/workflows/indexnow-submit.yml`, `.github/workflows/seo-gates.yml`, `docs/seo/MULTI-ENGINE-INDEXING.md` — indexing/measurement contract evidence (unchanged).
- `docs/marketing/SEO-ANALYTICS-BASELINE.md`, `SEO-KPI-MATRIX.md`, `SEO-MEASUREMENT-PLAN.md`, `SEO-INDEXING-STATUS.md`, `seo-analytics-baseline-snapshot.json`, `KEYWORD-EVIDENCE.md`, `KEYWORD-MATRIX.md`, `SEO-MARKETING-STRATEGY.md`, `CONTENT-ROADMAP.md`, `docs/reports/JM-SEO-MARKETING-ORCHESTRA-C.md` — preserved historical baselines and F00 measurement evidence.
- `docs/marketing/KEYWORD-EVIDENCE.md`, `docs/reports/JM-SEO-SEARCH-CONSOLE-REDIRECT-INDEXING-01.md` — documented `NO_DATA / ACCESS_BLOCKED` and Search Console backlog constraints.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: YELLOW — Discovery deliverables and provenance verified; external search-demand/index data remains ACCESS_BLOCKED/NO_DATA, existing documentation drift is documented for later decision, and product/content implementation requires separate owner approval.`

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

### 10. Git status

`docs-only local changes in worktree: new docs/marketing/KEYWORD-INTELLIGENCE.md, SEARCH-INTENT-MATRIX.md, KEYWORD-PRODUCT-FIT-MATRIX.md, KEYWORD-CONTENT-ROADMAP.md, keyword-intelligence.json, this report, and local audit/index updates; no product/config/workflow/security-gate file touched; signed local docs-only checkpoint follows report finalization; no push.`

### 11. files changed, if any

- `docs/marketing/KEYWORD-INTELLIGENCE.md`
- `docs/marketing/SEARCH-INTENT-MATRIX.md`
- `docs/marketing/KEYWORD-PRODUCT-FIT-MATRIX.md`
- `docs/marketing/KEYWORD-CONTENT-ROADMAP.md`
- `docs/marketing/keyword-intelligence.json`
- `docs/reports/JM-SEO-MARKETING-ORCHESTRA-D-DISCOVERY.md`
- `docs/AI_AUDITLOG.md` (local append)
- `docs/AI_AUDITINDEX.md` (generated local update)
- `docs/release-management/REPORT_INDEX.json` / `REPORT_INDEX.md` (generated local update; if produced by existing tooling)

### 12. explicit confirmation when no files were changed

`NOT_APPLICABLE — documentation/data files changed (see point 11); no product, workflow, security-gate, ruleset, trust-anchor, version or historical baseline file changed.`

### 13. open questions

- Which roadmap candidates (C-D01–C-D08, especially optional new C-D06 `/berufsfelder` hub) are approved for separate implementation? — owner
- Is access to authorized read-only GSC/Bing/Bing Keyword Research data available for future measurement, and who provides redacted owner exports? — owner/marketing owner
- Should existing documentation drift (`KEYWORD-EVIDENCE` extras, `MULTI-ENGINE-INDEXING` 9→19 URLs, F00 D+7 addendum) be corrected in a separate docs governance task? — owner
- Which release classification/target version applies if content implementation is later approved? — release owner (discovery impact `NONE`; target version `UNASSIGNED`)

### 14. risks

- Missing external search-demand/index data remains `NO_DATA / ACCESS_BLOCKED`; never convert to zero or PASS. — affects prioritization/measurement, not discovery truth.
- Product capability gaps may tempt thin pages/false filter claims; guardrails in product-fit matrix and roadmap forbid those claims. — affects SEO quality/compliance.
- Source estimates/trends are `UNVERIFIED_ESTIMATE`; dynamic year (Ausbildung 2027), time-sensitive legal notes (556 Euro Job), and qualitative trend assertions must not be published as facts. — affects content accuracy.
- Existing 19-URL sitemap/IndexNow allowlist and changed-file mapping mean any new URL (e.g., C-D06 hub) requires coordinated code/test/docs change in a later authorized stage; no change now. — affects future implementation.
- Historical baselines/F00 must remain preserved; do not overwrite with new cohort data. — affects governance/measurement integrity.
- No live availability/coverage check performed; no claim about current job inventory. — affects content promises.

### 15. recommended next actions

1. Owner review and approval decision on candidate scope/priorities (P0 existing `/ki-jobsuche` sections first; P1 existing pages/optional hub decision separately; no mass pages).
2. Separate implementation task(s) only after approval; use existing tests/SEO contracts; no version change until release governance decides.
3. Separate privacy/legal/content review for any public copy; keep aggregate/private boundaries and no new tracking.
4. Separate docs governance task for the documented legacy consistency drift and a dated cohort baseline addendum; preserve F00.
5. If authorized later, obtain redacted GSC/Bing data through owner process; otherwise keep measurement status `ACCESS_BLOCKED / NO_DATA`.

### 16. current resume point

`Discovery complete; local docs/report/index changes prepared and followed by a signed local docs-only checkpoint; no push, PR, product change or indexing action. Resume after owner review/approval of roadmap candidates and separate implementation authorization.`

## 1. Orchestration / Agent & Model Matrix

| Workgroup | Agent type | Actual provider/model | Session ID | Duration | Evidence summary |
| --- | --- | --- | --- | --- | --- |
| Commander / sole writer | native commander | `opencode-go/deepseek-v4.1-flash` | `ses_d9aa70e58ffembk7qJTpQBblNX` | mission duration | Preflight, consolidation, documents, local governance, review orchestration |
| WG-A Keyword inventory & intent | `explore` (read-only) | `opencode-go/deepseek-v4.1-flash` (verified from session metadata) | `ses_d70971428ffe0X1GO2p34DT7E5` | 58.1 s (session metadata) | 48 source rows, 30 baseline, 3 extras, 55 clusters, duplicate/synonym reconciliation |
| WG-B Product fit & content mapping | `architect` (read-only) | `opencode-go/deepseek-v4.1-flash` (verified from session metadata) | `ses_d70971424ffe7Zb72Vh7qW3ULN` | 58.1 s (session metadata) | Capability/adapter/page/SEO-test evidence, product support statuses, claim/doorway guardrails |
| WG-C Indexing/demand/measurement | `explore` (read-only) | `opencode-go/deepseek-v4.1-flash` (verified from session metadata) | `ses_d7097141fffechaT3E4YzXYoHS` | 58.1 s (session metadata) | F00 baseline, IndexNow/validator contracts, data gaps, cohort measurement plan |
| Independent reviewer | `reviewer` (read-only) | `opencode-go/claude-haiku-5-5` (verified from session metadata) | `ses_d708809fbffeWSnWEtR2hX49S8` | 510.4 s (initial review + targeted re-review; session metadata) | Round 1 FAIL (F-01…F-10; docs-only) → correction round 1 → targeted re-review **PASS-WITH-NOTES**; F-01…F-10 resolved; LOW R-1…R-3 accepted/documented |

All three workgroups ran with max concurrency 3 including Commander and were read-only; no subagent wrote files. Commander preserved single-writer ownership and persisted shared deliverables.

**Duration evidence:** OpenCode `session_v2` metadata: WG-A `time_created` 1797702347.951 → `time_updated` 1797702406.010 (58.06 s); WG-B 1797702347.892 → 1797702406.021 (58.13 s); WG-C 1797702347.926 → 1797702406.030 (58.10 s); parallel near-simultaneous completion. Reviewer session `time_created` 1797703333.526 → `time_updated` 1797703843.897 (510.4 s including initial review + targeted re-review).

## 2. Input Provenance and Reconciliation Summary

- Source workbook: `suchanfragen_jobboersen_statistik.xlsx`; local path `/home/dci-student/Downloads/suchanfragen_jobboersen_statistik.xlsx`; SHA-256 `a372903872f03e9554543de27dae029283c3a77924389e9f039bb6c604bc9a50`; size 9,274 bytes.
- Sheets: `Alle Suchbegriffe` 49 nonempty rows (1 header + 48 data, 6 columns); `Kategorie-Auswertung` 7 nonempty rows (1 header + 6 categories, 4 columns). Categories: Allgemein & Navigation 10; Arbeitsort & New Work 5; Arbeitszeit & Modell 10; Branche & Berufsfeld 11; Long-Tail Muster 5; Zielgruppe & Einstieg 7.
- Reconciliation: **48/48** source rows, **30/30** existing baseline keywords, **3/3** related-doc extras; **55** clusters (12 owned product, 1 broad job-board OOS, 1 local partial, 6 competitor-brand OOS, 35 source-only). No wording dropped; all source values `UNVERIFIED_ESTIMATE`; all measured demand `NO_DATA / ACCESS_BLOCKED`.
- Source-to-cluster decision: S02 `Stellenangebote` consolidated into `CL-02` (P0 `/ki-jobsuche` secondary expansion); S01/S03 remain `CL-13` out-of-scope broad headterms; S21–S23 form `CL-S21`; S05–S10 are out-of-scope competitor brands.

## 3. Product Fit, Content Roadmap and Boundaries

- Implemented/exposed search capabilities (verified): keyword-based skills/target roles; city/PLZ autocomplete; radius UI (best-effort/Apify-only geo; local radius ignored; no GPS); heuristic work mode remote/hybrid/onsite; best-effort employment type full_time/part_time; optional AI matching max 10/top 5. Product functions CV/ATS/applications verified but distinct from job-search filters.
- Existing public URLs: 19 indexable routes on Main (landing, 5 product pages, 6 IT role pages, 4 regional pages, 3 legal pages); all static self-canonical, no job listings/counts/salary claims; private routes stay `noindex`.
- P0 roadmap candidates reuse `/ki-jobsuche`: **C-D01** Stellenangebote/passende Jobs, **C-D02** Homeoffice/Remote/Hybrid, **C-D03** Vollzeit/Teilzeit. P1: **C-D04** regional/Umkreis expansion on existing region pages; **C-D05** existing six IT role pages expansion; **C-D06** optional new `/berufsfelder` hub candidate (separate approval only); **C-D07** CV-scoped Quereinstieg/Wiedereinstieg on `/lebenslauf-analyse`; **C-D08** combined role/region/work-model guidance on `/ki-jobsuche`.
- Explicit non-candidates: broad job-board/Stellenmarkt page, competitor-brand navigation, mass role×city pages, Ausbildung-2027 page, 100%-Homeoffice exact page, salary/education lists, Workation/Firmenwagen/Hund pages, Quereinsteiger job-search page; 21 `PRODUCT_CAPABILITY_GAP` clusters and 9 `SOURCE_COVERAGE_UNKNOWN` clusters deferred; 10 out-of-scope clusters.
- Content provides page-level title/H1/description for page Owners (C-D01, C-D05, C-D06, C-D07; descriptions ≤160 chars) and explicit **Section-only** ownership for C-D02, C-D03, C-D04 and C-D08 (no Title/H1/Description change; section H2 only), distinct helpful content, CTAs, internal links, privacy limits, source limitations, acceptance tests and release impact proposals in `KEYWORD-CONTENT-ROADMAP.md`. No pages/sitemap/allowlist/robots/HTML/routes changed.

## 4. Measurement, Indexing and Documentation Governance

- Existing contracts preserved: `scripts/seo/indexnow.mjs` (19-route allowlist, exact canonical host, dry-run default, payload/revalidation, sanitized result persistence), `validate-production.mjs` (canonical SHA/key/sitemap/route/robots), `validate-build-artifacts.mjs` (sitemap-driven metadata/H1/robots/OG/version), `previous-production-sha.mjs` (fail-closed predecessor), `.github/workflows/indexnow-submit.yml` (automatic only on successful matcher production deployment; `INDEXNOW_ENABLED=true`; no manual submission here), `.github/workflows/seo-gates.yml`.
- F00 remains `2026-12-09`, Production 2.12.1, 9 URLs; 2026-12-12 Bing live re-test is not a new performance baseline; D+7 (`2026-12-16`) has no recorded result; future cadence D+14 `2026-12-23`, D+28 `2027-01-06`, D+60 `2027-02-07`, D+90 `2027-03-09`; separate new-content cohort baseline required. GSC/Bing performance demand and current per-URL index status for all 19 URLs remain `ACCESS_BLOCKED / NO_DATA / NOT_VERIFIED`; historical Bing owner evidence (9-URL submitted visibility 2026-12-09 `OWNER_REPORTED`; 2026-12-12 live re-test `OWNER_VERIFIED` live indexability only) is scope-limited, not indexing; IndexNow transmissions are submission receipts only, not indexing.
- Existing docs preserved unchanged: `KEYWORD-MATRIX.md`, `KEYWORD-EVIDENCE.md`, `SEO-MARKETING-STRATEGY.md`, `CONTENT-ROADMAP.md`, `SEO-ANALYTICS-BASELINE.md`, `SEO-KPI-MATRIX.md`, `SEO-MEASUREMENT-PLAN.md`, `SEO-INDEXING-STATUS.md`, `seo-analytics-baseline-snapshot.json`, `docs/seo/MULTI-ENGINE-INDEXING.md`. Document consistency gaps are recorded in point 6 above and in `KEYWORD-INTELLIGENCE.md` §5.1/§7; corrected only in a separate authorized docs task.

## 5. Acceptance / Gates / Independent Review

- Existing applicable local gates: `npm run audit:check` **PASS** (entries 842, linked 794, orphans 0, known findings 0, new findings 0); report-index read-only check **PASS** (794 reports, validation PASS, drift none); `git diff --check` **PASS**; trust anchor unchanged; version `2.16.0` unchanged; existing preserved marketing/SEO/sitemap/IndexNow/workflow files diff count `0`. `npm run build` **FAIL (environment: exit 127, `tsc: not found`; `node_modules` absent and no dependency installation performed in discovery)**, `npm run seo:build` **FAIL (environment: exit 1, `dist is missing`)** and `npm run release:verify` **5/6 PASS, 1 environmental FAIL (`seo build artifacts`: `dist` missing)** — not a code/reference regression; no product code changed. Not run: live Google/Bing/IndexNow/AWS operations (forbidden/ACCESS_BLOCKED), manual deployment, product test suite/full E2E (no product code changed).
- Independent reviewer: `opencode-go/claude-haiku-5-5` (preferred reviewer), read-only, session `ses_d708809fbffeWSnWEtR2hX49S8` (`Jobsearch · Reviewer · SEO Orchestra D Discovery · Claude Haiku 5.5`, model verified from session metadata); round 1 verdict **FAIL** (1 HIGH, 4 MEDIUM, 4 LOW; documentation-only) → correction round 1 applied → targeted re-review **PASS-WITH-NOTES** (all F-01…F-10 resolved; no CRITICAL/HIGH/MEDIUM findings; LOW notes R-1…R-3 accepted/documented). No product/security/trust-anchor violation found.

## 6. Cost / Quota Evidence

- OpenCode Go included quota; `STRATEGY=GO_PLUS_FIRST`; `ALLOW_EXTRA_BILLING=false`; model costs **UNKNOWN**; no paid provider/SEO tools/Google/Bing/IndexNow calls; no extra billing.
- GitHub/Actions/Vercel quotas: **UNKNOWN** (not queried for this discovery; no external operations). Disk preflight: 20 GB free of 468 GB at start (96% used) — transcript worktree created successfully; no large artifacts generated.

## 7. Independent Review & Correction Round 1

**Reviewer:** `opencode-go/claude-haiku-5-5`, session `ses_d708809fbffeWSnWEtR2hX49S8`, read-only. **Round 1 verdict: FAIL** (documentation-only; 1 HIGH, 4 MEDIUM, 4 LOW; no product/security/workflow/ruleset/sitemap/IndexNow/version/trust-anchor violation).

| Finding | Severity | Correction applied in round 1 |
| --- | --- | --- |
| F-01 Four roadmap cards shared `/ki-jobsuche` with four different Title/H1 pairs | HIGH | C-D01 is now sole page metadata Owner for `/ki-jobsuche`; C-D02, C-D03, C-D08 reclassified as **Section-only** (no Title/H1/Description change; only H2 section headings); summary/detail cards and acceptance tests updated. |
| F-02 Baseline wording `Viel-Berwerber` typo instead of source `Viel-Bewerber` | MEDIUM | Restored exact source wording `Viel-Bewerber` for E10–E12 in JSON and all generated marketing docs; programmatic baseline comparison against `KEYWORD-MATRIX.md` §4 now shows 0 field differences (keywords/intents/audience/product/page/priority/rationale). |
| F-03 C-D01 description said “über mehrere Quellen” | MEDIUM | Changed to “über die konfigurierten Quellen”; source limitations remain explicit; description length 157 ≤160. |
| F-04 Search-engine index dimension omitted scoped Bing owner evidence | MEDIUM | Added `searchEngineIndexEvidence` to JSON and §1.1 in `KEYWORD-PRODUCT-FIT-MATRIX.md`; cites 9 submitted URLs 2026-12-09 (`OWNER_REPORTED`, not per-URL) and 2026-12-12 live re-test on Production 2.12.3 (`OWNER_VERIFIED` live indexability only); regular crawl/indexing `NOT_VERIFIED`; per-URL status for 19 current URLs `NOT_VERIFIED / ACCESS_BLOCKED`; Google `ACCESS_BLOCKED / NO_DATA`. |
| F-05 AI_AUDITLOG omitted exact gate statuses | MEDIUM | Auditlog entry updated with exact gate outcomes: audit/report-index/git-diff PASS; `build` FAIL environment exit 127 (`tsc`/`node_modules` absent); `seo:build` FAIL environment exit 1 (`dist` missing); `release:verify` 5/6 PASS + 1 environmental FAIL. |
| F-06 C-D04 metadata nearly duplicated existing region copy | LOW | C-D04 reclassified as Section-only; Title/H1/Description unchanged; only section “Umkreis und manuelle Ortssuche” proposed. |
| F-07 Discovery status line omitted environmental gate failures | LOW | Added parenthetical to status line noting 3 environmental sub-gates FAIL (`node_modules`/`dist`), not code/reference regression. |
| F-08 Identical durations and `Tests` typo | LOW | Duration provenance documented from `session_v2` timestamps (58.1 s each; near-simultaneous parallel completion); typo fixed to `tests/api/sources-registry.test.mjs`. |
| F-09 Inconsistent NO_DATA/ACCESS_BLOCKED in demand status | LOW | All 55 clusters now use `DEMAND_EVIDENCE: ACCESS_BLOCKED` consistently; overall note remains `NO_DATA / ACCESS_BLOCKED`. |
| F-10 Ortsfilter test reference missing | LOW | Added explicit `tests/api/sources-registry.test.mjs:193–203` nuance to capability table, guardrails, and C-D04 proof. |

**Round 1 re-review:** **PASS-WITH-NOTES** (same reviewer session `ses_d708809fbffeWSnWEtR2hX49S8`, model `opencode-go/claude-haiku-5-5`, read-only; no files modified). All F-01…F-10 resolved; no CRITICAL/HIGH/MEDIUM findings; no correction introduced a new issue. Max correction rounds: 2 (only round 1 used).

**Accepted LOW notes (documentation-only, no blocker):**
- **R-1:** C-D05 (`/berufsfelder/softwareentwicklung`) and C-D07 (`/lebenslauf-analyse`) intentionally propose page-level metadata updates for distinct page intents (not duplicate-URL conflicts like F-01); C-D04 keeps metadata unchanged to avoid near-identical copy churn. Owner/content owner should consciously decide metadata changes before implementation.
- **R-2:** `tests/api/sources-registry.test.mjs:193–203` appears in the capability/guardrail references and C-D04 proof; the §2 capability row carries the broader reference. Acceptable; no functional ambiguity.
- **R-3:** The reviewer's runtime lacked shell for a mechanical all-30-field comparison; Commander's round-1 validation script reports 0 baseline field diffs (and reviewer spot checks matched).

**Review classification:** `YELLOW — correction round 1 resolves all 10 findings; remaining items are LOW documentation notes; implementation still requires owner approval.`

## 8. Final Target / STOP

`KEYWORD INTELLIGENCE CONSOLIDATED -
SEARCH INTENT AND PRODUCT FIT VERIFIED -
TARGETED SEO CONTENT ROADMAP READY -
EXISTING SECURITY AND INDEXING INFRASTRUCTURE PRESERVED -
AWAITING OWNER IMPLEMENTATION APPROVAL`

**STOP.** No product change, public page, route, sitemap/IndexNow allowlist, workflow, security gate, ruleset, trust anchor, version, release, deployment, push, PR or indexing operation occurred; only a local signed docs-only checkpoint follows report finalization. Owner implementation approval and separate decisions are required.
