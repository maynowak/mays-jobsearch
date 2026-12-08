# JM-CAREER-INTELLIGENCE-02-F — Scientific Research Intelligence

- **Status:** IMPLEMENTATION CANDIDATE — INDEPENDENT REVIEW BLOCKED
- **Base Main:** `bf2da3e696b3b502690b3f229833e25d78217db0`
- **Dependency Base:** `b606922109ff3191e3b702757f4538eb42548327` (D contract)
- **Scope:** versioned `mays.research` contract, references, study results, interpretations, recommendations, evidence/uncertainty/limitation fields and untrusted import
- **Tests:** `research.test.ts` — **12/12 PASS**
- **Build/TypeScript:** **PASS**
- **Security:** No external research APIs, no network/AI calls, no secrets; 256 KiB import limit; 500-item/depth-8 limits; DOI/URL validation; missing values remain unknown; no automatic scientific confirmation.
- **Limitations:** No live research ingestion; no global navigation; independent review was not executed because no permitted managed review route was available. This is not a review PASS.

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

- 2026-12-08: `npx vitest run src/lib/career/research.test.ts` → 12/12 PASS.
- 2026-12-08: `npm run build` → PASS.
- 2026-12-08: `git diff --check` → PASS.
- AI/privacy impact: no AI/provider calls, no external research calls, no network, no RIS/AWS/Cognito access, no production data; all examples synthetic.

## Open Items

- Independent review with Claude Haiku 5.5: **BLOCKED — no permitted/available managed route**.
- Later AI-assisted research and MOCEF research import remain future integration work.
- No merge, release, tag or deployment.
