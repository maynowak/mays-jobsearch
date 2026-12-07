# JM-QSI-SECURITY-API-01 — API Security & Cost Bounds

- **Status:** Bounded fixes implemented; independent review PASS (final delta; Model unverified in review session).
- **Branch:** `feature/jm-quality-security-intelligence-01` (based on main `a3e9609` + auditlog `53a0975`).
- **Scope:** public API/BFF paths; no new infrastructure, no auth blanket, no RIS/AWS/Cognito mutation.

## Confirmed fixes

| Finding | Fix | Evidence |
|---|---|---|
| ATS ESM `require("./_lib/model.mjs")` could fail in the server runtime | Static ESM import; `getModelInfo` no longer uses CommonJS `require` | `api/ats-analysis.mjs`; ATS model/language tests |
| ATS AI formulation fan-out was unbounded | Max 5 AI formulations per request; streamed/object body capped at 64 KB | `api/ats-analysis.mjs`; `ats-language.test.mjs` |
| `/api/job-details` accepted arbitrary slug batches into one paid Apify batch | Max 10 detail slugs; streamed/object body capped at 128 KB; `detailEnrich` defense-in-depth cap | `api/job-details.mjs`, `api/_lib/detailEnrich.mjs`; tests |
| `/api/match` accepted an unbounded job array | Max 250 jobs; streamed/object body capped at 1 MB | `api/match.mjs`; `match-cache.test.mjs` |
| Matching prompt lacked explicit untrusted-data containment | System/prompt now treat candidate/job text as untrusted data; job descriptions are bounded to 600 chars | `api/_lib/matching.mjs`; `qsi-matching-quality.test.mjs` |
| Provider catalogue fetch could hang until function timeout | 5s `AbortSignal.timeout` mapped to `models_unavailable` | `openrouter.mjs`, `edenai.mjs` |
| Missing price fields were treated as free | Prompt/completion (OpenRouter) and input/output (EdenAI) must be explicitly present and zero; optional request price must be zero if present | provider tests |
| Production EdenAI silently fell back to sandbox key | Production uses only `EDENAI_API_KEY`; missing production key is unconfigured | `edenai-provider.test.mjs` |

## Confirmed but not fully fixed (backlog)

- **Per-caller AI quota:** the monthly provider counter remains global for `/api/match`, `/api/profile`, `/api/cover-letter`, `/api/ats-analysis`, `/api/cv-improvement`. A per-IP AI quota with fail-open behavior for Redis outage is not activated; it remains P1. The existing IP quota protects translation and Apify detail.
- **Request count on failure:** provider request counters are still incremented before the provider call; failed 4xx calls can consume monthly budget. This remains P2.
- **Other bounded hardening:** `/api/cv-improvement` input caps, `/api/usage` CORS removal, generic AuthCallback errors remain P2/P3 backlog.

## Preserved behavior

Anonymous job search and the documented public AI endpoints remain available. CORS `*` alone is not treated as a vulnerability. Alerts remain 503; digest remains paused; cron remains fail-closed. Translation quota and its 2.7.3 bounded fallback are unchanged. No token, PII or secret is written to reports/logs.
