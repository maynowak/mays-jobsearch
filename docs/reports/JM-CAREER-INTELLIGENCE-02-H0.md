# JM-CAREER-INTELLIGENCE-02-H0 — Evidence Policy & Contract Hardening

- **Status:** IMPLEMENTATION CANDIDATE — REVIEW PENDING
- **Base Main:** `bf2da3e696b3b502690b3f229833e25d78217db0`
- **Integration Base:** `df3d7d0ee2aa02a8a71115ea2255cd985cf762bb` (PR #123)
- **Scope:** evidence policy, conservative research evidence, strict date/timezone validation, source traceability, privacy and untrusted-input hardening
- **Tests:** `analytics.test.ts` + `research.test.ts` — **42/42 PASS**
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
| H0-07 | Trailing-junk and invalid dates rejected |
| H0-08 | Reporting timezone used for month buckets; rolling windows documented |
| H0-09 | Recommendation recommendations carry source IDs/methods; no invented sources |
| H0-10 | Privacy/authorized-snapshot scope retained |
| H0-11 | Null/non-object/malformed input rejected |
| H0-12 | Existing B–G contracts remain compatible |

## Execution Log

- 2026-12-09: `npx vitest run src/lib/career/analytics.test.ts src/lib/career/research.test.ts` → 42/42 PASS.
- 2026-12-09: `npm run build` → PASS.
- No provider/network/RIS/AWS calls; synthetic fixtures only.

## Handover

- H0 is accepted only for the next policy/H-gate, not release.
- F-DF1/F-DF2 and G-R1 evidence policy addressed conservatively with `unknown`.
- Remaining G/H findings remain documented; H1–H8 not implemented.
