# JM-CAREER-INTELLIGENCE-02-F — Scientific Research Intelligence

- **Status:** IMPLEMENTATION CANDIDATE — CORRECTION 3 APPLIED; FINAL REVIEW PENDING
- **Base Main:** `bf2da3e696b3b502690b3f229833e25d78217db0`
- **Dependency Base:** `b606922109ff3191e3b702757f4538eb42548327` (D contract)
- **Scope:** versioned `mays.research` contract, references, study results, interpretations, recommendations, evidence/uncertainty/limitation fields and untrusted import
- **Tests:** `research.test.ts` — **22/22 PASS**
- **Build/TypeScript:** **PASS**
- **Review 1:** Claude Haiku 5.5 — **FINDINGS**: self-approval risk, synthetic/status consistency, URL and structural validation, test gaps; corrections applied and locally verified. No review PASS yet.
- **Security:** No external research APIs, no network/AI calls, no secrets; 256 KiB import limit; 500-item/depth-8 limits; DOI/URL validation; strict calendar-date validation; missing values remain unknown; no automatic scientific confirmation.
- **Limitations:** No live research ingestion; no global navigation; independent Review 2 is pending. This is not a review PASS.

## Contract

- Format: `mays.research`
- Schema version: `1`
- References carry title, authors, year, publication type, DOI/URL/retrieval date where known, source status, evidence status, limitations and provenance.
- Study results, interpretations and recommendations are separate collections.
- `toCareerResearchFields` maps references and study results to the D research fields without mutating D; interpretations and recommendations remain separate.
- `recommendations` stay `proposed` until explicit later review; `kind: "research"` rejects proposed recommendations.

## Acceptance Mapping

| ID | Evidence |
|---|---|
| F01 | Versioned `mays.research` contract validates |
| F02 | DOI, URL, authors and publication data retained |
| F03 | Missing DOI/year/URL remains unknown, not invented |
| F04 | Invalid DOI/URL and unknown reference IDs rejected |
| F05 | Duplicate reference IDs rejected |
| F06 | Evidence status remains explicit; no auto-confirmation |
| F07 | Uncertainty and limitations are required fields |
| F08 | Synthetic markers are required and preserved |
| F09 | Study results, interpretations and recommendations are separated |
| F10 | Final research with proposed recommendations is rejected |
| F11 | D research mapping is validated |
| F12 | Untrusted JSON/Markdown import is bounded and validated |

## Execution Log

- 2026-12-08: Review 1 — FINDINGS; Review 2 — BLOCKER (self-declared verified/strong); Review 3 — FINDINGS, no BLOCKER.
- 2026-12-08: Correction 2/3 — null/object entry guards, normalized source/evidence, strict dates/URL, synthetic provenance, example test.
- 2026-12-08: Correction 1 — untrusted import normalized to draft/pending/proposed; strict URL and calendar validation; synthetic/status cross-check; structural guards; author caps; extensions stripped.
- 2026-12-08: `npx vitest run src/lib/career/research.test.ts` → 22/22 PASS.
- 2026-12-08: `npm run build` → PASS.
- 2026-12-08: `npm run release:verify` → 5/5 PASS; report index drift none; `git diff --check` → PASS.
- AI/privacy impact: no AI/provider calls, no external research calls, no network, no RIS/AWS/Cognito access, no production data; all examples synthetic.

## Open Items

- Final native verification: **PENDING**.
- Later AI-assisted research and MOCEF research import remain future integration work.
- No merge, release, tag or deployment.

## Handover / Deferred Findings

- **Review status:** FINDINGS_NO_BLOCKER. Accepted only for separate Draft-PR handover and module development; no merge/release approval.
- **Historical base:** `bf2da3e696b3b502690b3f229833e25d78217db0`.
- **Current `origin/main` at handover:** `bf2da3e696b3b502690b3f229833e25d78217db0`.
- **D dependency:** `b606922109ff3191e3b702757f4538eb42548327`.

| ID | Task | Category | Priority | Deferred to gate |
|---|---|---|---|---|
| F-DF1 | Draft research mapping to D fields is permitted; document or restrict | Product | Low | G/H integration |
| F-DF2 | Imported evidence is always unknown; confirm as product decision | Product | Low | G research design |
| F-DF3 | D `unknown` evidence path and example test not end-to-end covered | Test | Low | G integration |
| F-DF4 | Report/audit review-history wording and current-main reconciliation | Documentation | Low | Handover review |

## Review History

- Review 1: `ses_da90b90ceffeu7kxOvlhJiy6Eo` — FINDINGS.
- Review 2: `ses_da8fcb45bffeWhVk2l4uQROUYU` — BLOCKER (untrusted verified/strong); corrected.
- Review 3: `ses_da6a6e097ffePsQnMhmcmgY6JM` — FINDINGS, no blocker.
- Final verification: `ses_da69eefa0ffe0XyG9fs5K1O3v1` — FINDINGS, no blocker. No PASS/GREEN claim.

- **Governance:** project policy has `allowPush:false`; this task carries explicit owner authorization for feature-branch push and separate Draft-PRs only. Merge, release, tag and deployment remain forbidden.
