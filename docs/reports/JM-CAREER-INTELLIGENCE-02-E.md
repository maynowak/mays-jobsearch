# JM-CAREER-INTELLIGENCE-02-E — Career Context MD Exchange

- **Status:** IMPLEMENTATION CANDIDATE — CORRECTION 3 APPLIED; FINAL REVIEW PENDING
- **Base Main:** `bf2da3e696b3b502690b3f229833e25d78217db0`
- **Dependency Base:** `b606922109ff3191e3b702757f4538eb42548327` (D contract)
- **Scope:** versioned `mays.career-context` Markdown exchange, untrusted import parser, preview, explicit user confirmation, source/conflict/duplicate validation and synthetic example
- **Tests:** `contextExchange.test.ts` + `CareerContextExchange.test.tsx` — **25/25 PASS**
- **Build/TypeScript:** **PASS**
- **Review 1:** Claude Haiku 5.5 — **BLOCKER**: per-entity review status could be imported as accepted; correction applied and locally verified. No review PASS yet.
- **Security:** Markdown is untrusted data; no execution of prose/HTML; exactly one fenced JSON block; 256 KiB limit; 500-entity and depth-8 limits; no network/AI calls; no automatic production import; no secret or locator export.
- **Limitations:** Not mounted in global navigation; browser acceptance remains H integration evidence. Independent review 2 is pending. This is not a review PASS.

## Contract

- Format: `mays.career-context`
- Schema version: `1`
- The JSON block is validated against the D `CareerContextV1` contract.
- Import is additive; same-ID conflicts are reported; review status remains `pending_user_review`.
- Applying requires `confirmed === true`; there is no automatic apply.

## Acceptance Mapping

| ID | Evidence |
|---|---|
| E01 | Export/import roundtrip test preserves document and facts |
| E02 | Unknown `schemaVersion` is rejected |
| E03 | Malformed fenced JSON is rejected |
| E04 | Multiple fenced JSON blocks are rejected |
| E05 | Unknown source references are reported |
| E06 | Duplicate identities are reported |
| E07 | Same-ID field conflicts are reported |
| E08 | Synthetic markers remain visible |
| E09 | Review status is never promoted |
| E10 | Apply requires explicit confirmation |
| E11 | Secret sources are rejected at export; locators are omitted |
| E12 | Parsed context validates against D |
| E13 | Prose instructions are retained as data, not executed |
| E14 | Size, depth and entity limits are enforced |

## Execution Log

- 2026-12-08: Review 1 (Claude Haiku 5.5) — BLOCKER E09; per-entity accepted fact/recommendation import was possible.
- 2026-12-08: Review 2 — FINDINGS (structural TypeErrors, locator/fence/preview hardening); Review 3 — FINDINGS, no BLOCKER.
- 2026-12-08: Correction 2/3 — element/null validation, strict confirmation, preview invalidation, locator stripping, fence escaping.
- 2026-12-08: Correction 1 — imported facts normalized to `pending_user_review`; recommendations normalized to `proposed`; `extensions` stripped; preview fails closed on structure errors; UI shows validation errors and blocks conflicts; `onApply` added.
- 2026-12-08: `npx vitest run src/lib/career/contextExchange.test.ts src/components/CareerContextExchange.test.tsx` → 25/25 PASS.
- 2026-12-08: `npm run build` → PASS.
- 2026-12-08: `npm run release:verify` → 5/5 PASS; report index drift none; `git diff --check` → PASS.
- AI/privacy impact: no AI/provider calls, no network, no RIS/AWS/Cognito access, no raw CV/PDF, no production data; all examples synthetic.

## Open Items

- Final native verification: **PENDING**.
- Global navigation integration, browser screenshots and H acceptance: pending.
- No merge, release, tag or deployment.
