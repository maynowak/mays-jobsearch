# JM-CAREER-INTELLIGENCE-02-G — Career Analytics & Recommendations

- **Status:** IMPLEMENTATION CANDIDATE — REVIEW PENDING
- **Base Main:** `bf2da3e696b3b502690b3f229833e25d78217db0`
- **Integration Base:** `3d9d5d4ce8b41b49073ea94e12a9e243a1fb0577` (PR #123)
- **Scope:** storage-neutral career analytics, transparent populations/denominators, timeline/feedback metrics, qualification matching, research-draft isolation and proposed recommendations
- **Tests:** `analytics.test.ts` — **15/15 PASS**
- **Build/TypeScript:** **PASS**
- **Security:** no network/AI/provider calls; no automatic profile/application writes; research drafts isolated; imported unknown evidence remains unknown; no secret/raw CV export.
- **Limitations:** no global UI/navigation integration; recommendations remain `proposed`; this is not a release approval.

## Acceptance Matrix

| ID | Evidence |
|---|---|
| G01 | Population/submitted-or-later denominator tested |
| G02 | Monthly timeline and 30-day windows tested |
| G03 | Zero denominators and unknown feedback return N/A/null |
| G04 | Highest-version deduplication tested |
| G05 | Target-skill matching against known facts; context unchanged |
| G06 | Recommendations carry source IDs, methods, uncertainty and limitations |
| G07 | Research draft isolation tested |
| G08 | Unknown evidence remains unknown |
| G09 | Synthetic provenance preserved |
| G10 | Recommendations remain `proposed` with pending user decision |
| G11 | No automatic mutation of applications/context |
| G12 | Exchange artifact omits locators/secret data |
| G13 | Null/malformed applications produce structured analytics issues |
| G14 | D/E/F contract compatibility tested |
| G15 | Identical input produces identical output |

## Deferred Findings
- F-DF1 mapping policy, F-DF2 unknown-evidence decision, F-DF3/G integration test coverage, plus B/C/D/E outstanding findings remain deferred.
- No PASS/GREEN claim; independent review required.

## Review History
- Pending native Claude-Haiku-5.5 review.

## Execution Log
- 2026-12-09: `npx vitest run src/lib/career/analytics.test.ts` → 15/15 PASS.
- 2026-12-09: `npm run build` → PASS.
- No AI/provider calls, no network, no RIS/AWS access; synthetic fixtures only.
