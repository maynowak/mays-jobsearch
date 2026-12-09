# JM-CAREER-INTELLIGENCE-02-H0 — Evidence Policy & Contract Hardening

- **Status:** IMPLEMENTATION CANDIDATE — REVIEW PENDING
- **Base Main:** `bf2da3e696b3b502690b3f229833e25d78217db0`
- **Integration Base:** `df3d7d0ee2aa02a8a71115ea2255cd985cf762bb` (PR #123)
- **Scope:** evidence policy, conservative research evidence, strict date/timezone validation, source traceability, privacy and untrusted-input hardening
- **Tests:** `analytics.test.ts` + `research.test.ts` — **73/73 PASS (analytics, research, contextExchange, CareerContextExchange)**
- **Build/TypeScript:** **PASS**
- **Security:** No trusted scientific verification process exists in H0; effective evidence is `unknown`. No external verification infrastructure invented. No automatic profile/application writes.
- **Limitations:** H1–H8 not implemented; global UI/navigation not bound; no PASS/GREEN claim.

## Evidence Policy

1. User approval is not scientific evidence verification.
2. Imported research drafts remain unverified suggestions.
3. `kind:research` and `reviewStatus:accepted` alone do not legitimize `verified` or `strong`/`moderate` evidence.
4. Scientific evidence requires a traceable provenance and a genuinely trustworthy review process.
5. Without such a process, effective evidence remains `unknown`.
6. An imported field, flag or self-declared source ID is not trusted proof.
7. Research drafts must not become approved career facts or recommendations.
8. Synthetic provenance is preserved.
9. Recommendations remain `proposed`.

## H0 Acceptance Matrix

| ID | Evidence |
|---|---|
| H0-01 | Draft `strong`/`verified` is forced to effective `unknown` |
| H0-02 | Accepted research without trusted review remains `unknown` |
| H0-03 | Self-declared evidence/field cannot bypass policy |
| H0-04 | Unknown evidence remains unknown F → D → G |
| H0-05 | Synthetic provenance preserved |
| H0-06 | No automatic profile/application write |
| H0-07 | Trailing-junk, offset-less timestamps and impossible calendar dates rejected |
| H0-08 | Timezone month buckets; UTC rolling windows documented; offset semantics enforced |
| H0-09 | Recommendations carry source IDs/methods; no invented sources; per-recommendation traceability deferred |
| H0-10 | Privacy/authorized-snapshot scope retained |
| H0-11 | Null/non-object/malformed input rejected |
| H0-12 | Existing B–G contracts remain compatible |

## Execution Log

- 2026-12-09: `npx vitest run src/lib/career/analytics.test.ts src/lib/career/research.test.ts` → 73/73 PASS (analytics, research, contextExchange, CareerContextExchange).
- 2026-12-09: `npm run build` → PASS.
- No provider/network/RIS/AWS calls; synthetic fixtures only.

## Handover

- H0 is accepted only for the next policy/H-gate, not release.
- F-DF1/F-DF2 and G-R1 evidence policy addressed conservatively with `unknown`.
- Remaining G/H findings remain documented; H1–H8 not implemented.

## H0 Review 2 / Remaining H-Gate Findings

- Review: `ses_da64713c2ffevc3vbvm1HKVu3g` — FINDINGS, no blocker.
- Final H0-R7/Direct-Path Review: `ses_da5f02cabffeX5fZnWU4rXCp9i` — FINDINGS, no blocker; H-1 closed.
- Closed: draft/accepted strong evidence forced to unknown; no trusted process means unknown; synthetic provenance; proposed-only recommendations; no automatic writes; null/malformed input.
- Remaining H-gate findings (non-blocking):
  - H0-R1 (Product/Test): CLOSED — 2026-02-30 and offset-less timestamps rejected; tests added.
  - H0-R2 (Product/Test): PARTIAL — explicit Z/offset enforced for timestamps; date-only values remain calendar dates and 30/60-day windows UTC rolling; documentation for H2.
  - H0-R3 (Product/Security): recommendation basisSourceIds currently use context source set rather than per-recommendation source/fact union.
  - H0-R4 (Documentation): auditlog insertion split/placement and H0 report wording.
  - H0-R5 (Documentation): Base Main `bf2da3e` vs current release-gate baseline must be reconciled at H1.
  - H0-R6 (Product/Test): CLOSED — forced `strength:"unknown"` is recorded as intentional D-output policy for H0-12; direct preview/apply and F→D→G regression tests pass.
  - H0-R7 (Security): CLOSED — shared sanitizer applied to research import, context JSON/Markdown import, preview/apply and export; fragments and sensitive/presigned parameters stripped; credential-bearing URLs rejected; context-import strength forced unknown; tests added.
- H1_READINESS remains **BLOCKED** until H1–H8 implementation and these findings are addressed.

## Final Residual H0 Findings

- H0-R8 (Security/Test, LOW–MEDIUM): rejected credential URL remains in the in-memory preview object; it is not rendered and apply refuses it, but preview consumers must not log/render it. Assign to H7.
- H0-R9 (Test/Documentation, MEDIUM): evidence command now includes contextExchange tests; totals aligned.
- H0-R10 (Product, LOW): apply forces existing base research finding strength to unknown; documented as intentional H0-12 policy.
- H0-R11 (Product/Security, LOW): broad sanitizer denylist may strip legitimate generic params; H2 review.
