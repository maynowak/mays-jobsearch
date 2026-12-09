# JM-CAREER-INTELLIGENCE-02-H0P — Preview & Locator Privacy

- **Status:** IMPLEMENTATION CANDIDATE — REVIEW PENDING
- **Base Main:** `49e6ecbe23c9f0efeeec7bd445a9336aeda17f8f`
- **Integration Base:** `b74f97945e143d538a9edd0fc4383705dababf9e` (PR #123)
- **Scope:** H0-R8, H0-R12, H0-R14, R7-11; no global UI/navigation, no H1-B implementation
- **Tests:** `analytics.test.ts`, `research.test.ts`, `contextExchange.test.ts`, `CareerContextExchange.test.tsx` — **79/79 PASS**
- **Build/TypeScript:** **PASS**

## Security Closures

- H0-R8: rejected credential URLs are removed from returned preview objects; serialized previews carry no secret; apply still rejects invalid references.
- H0-R12: `includeLocator:true` uses the shared URL sanitizer; non-http/whitespace/credential URL locators rejected; sensitive params/fragments stripped.
- H0-R14: apply-rejection tests assert no secret appears in errors/preview serialization, including structural/null paths.
- R7-11: explicit sanitizer idempotence test.

## Acceptance Matrix

| ID | Status |
|---|---|
| HP01 credential URL removed from preview | PASS |
| HP02 serialized preview contains no secret | PASS |
| HP03 apply rejects invalid reference | PASS |
| HP04 locator export respects privacy | PASS |
| HP05 sensitive query params removed | PASS |
| HP06 legitimate public refs preserved | PASS |
| HP07 sanitizer idempotence | PASS |
| HP08 F/D/E/G contract compatibility | PASS |

## Execution Log

- 2026-12-09: focused analytics/research/contextExchange/component → 79/79 PASS.
- 2026-12-09: `npm run build` → PASS.
- No external URL calls; synthetic fixtures only.

## Review History

- Pending native Claude-Haiku-5.5 H0-P review.
- H1-B not implemented; no consolidation in this task.
