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

## Handover / Deferred Findings

- **Review status:** FINDINGS_NO_BLOCKER. Accepted only for separate Draft-PR handover and module development; no merge/release approval.
- **Historical base:** `bf2da3e696b3b502690b3f229833e25d78217db0`.
- **Current `origin/main` at handover:** `bf2da3e696b3b502690b3f229833e25d78217db0`.
- **D dependency:** `b606922109ff3191e3b702757f4538eb42548327`.

| ID | Task | Category | Priority | Deferred to gate |
|---|---|---|---|---|
| E-DF1 | Structured parse errors are not fully surfaced in the UI | Product/UX | Medium | H acceptance |
| E-DF2 | `baseContext` object identity can reset preview/checkbox | Product/UX | Low | E integration |
| E-DF3 | Missing UI tests for edit-invalidation and conflict blocking; non-boolean confirmation | Test | Low | H acceptance |
| E-DF4 | Report/audit review-history wording and current-main reconciliation | Documentation | Low | Handover review |

## Review History

- Review 1: `ses_da90b90cbffeeXB0al2tZgAwVf` — BLOCKER E09; corrected.
- Review 2: `ses_da8fcb442fferl6fgwYwUe4h4O` — FINDINGS, no blocker.
- Review 3: `ses_da6a6e095ffe581BFZcsJHSyIN` — FINDINGS, no blocker.
- Final verification: `ses_da69eef9effeEJ3YYPBaCnYJzO` — FINDINGS, no blocker. No PASS/GREEN claim.

- **Governance:** project policy has `allowPush:false`; this task carries explicit owner authorization for feature-branch push and separate Draft-PRs only. Merge, release, tag and deployment remain forbidden.
