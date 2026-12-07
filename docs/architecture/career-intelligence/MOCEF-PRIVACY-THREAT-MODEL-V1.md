# MOCEF Privacy & Threat Model v1

## 1. Data classes

| Class | Examples | Default handling |
|---|---|---|
| Public | job title, public company, public source URL | may be exported |
| Personal | application notes, application history, salary expectation, contact name/email/phone | selective export; redact by default |
| Sensitive | health/Art. 9 data, third-party identifiers, raw CV content | excluded from MOCEF v1; never requested |
| Secret | tokens, cookies, RIS partner credential, API keys | never allowed; reject |
| Synthetic | repository examples and test fixtures | labelled `synthetic: true` |

## 2. Trust boundaries

```
Untrusted Markdown / external AI
        │ parse only
        ▼
MOCEF parser/validator (no tools, no links, no provider call)
        │ preview + explicit user confirmation
        ▼
ApplicationV1 repository / RIS BFF (auth + consent)
        │
        └── RIS / session storage
```

The browser, AI provider, imported Markdown and job/CV text are untrusted. The RIS BFF is server-authoritative for RIS writes and must retain its current consent preflight. MOCEF cannot grant consent, elevate owner identity or call RIS directly.

## 3. Threat model

| ID | Threat | Impact | Control | Residual |
|---|---|---|---|---|
| T1 | Instructions hidden in Markdown/job/CV steer an AI or importer | unsafe action/claim | single JSON block; AI guide; no tool execution; validate operations; human preview | AI may still propose poor content; user review required |
| T2 | Prompt injection via job description or source content | invented recommendation | source text delimited/untrusted; no instruction following; provenance required | model-dependent residual |
| T3 | Malicious HTML/scripts in Markdown | XSS if rendered | never render imported HTML; text-only preview; sanitized renderer if later | browser renderer must be tested |
| T4 | IDOR / owner spoofing | cross-user read/write | server-derived owner; target ownership check; ignore ownerId in file | RIS/BFF must stay authoritative |
| T5 | Replay / duplicate create | duplicate applications | operationId idempotency + payload hash; per-user scope | partial network retry must be idempotent |
| T6 | Version conflict / lost update | overwritten application | expectedVersion required; all-or-nothing; conflict report | user may choose stale data; must review |
| T7 | Oversized/deep JSON | CPU/memory/DoS | 1 MiB, 100 ops, 250 snapshot, depth/string/schema limits; reject before AI | infra limits remain |
| T8 | Secret/PII leakage in exports/logs | privacy breach | allowlist fields; redaction; no raw content logs; no tokens/CV/PDF | user-selected personal fields |
| T9 | Consentless RIS write | unlawful storage | server-side GRANTED preflight; 403/503; no automatic consent | live RIS policy evidence external |
| T10 | Fabricated research citation | misleading advice | citation fields, synthetic flag, provenance, user review | no external verification in v1 |
| T11 | Cross-tab/user state bleed | mixed workspaces | existing tab-local session epoch; no token broadcast; target owner checks | live multi-tab acceptance PENDING |
| T12 | Malicious external URL | phishing | no link fetching/execution; show URL as text or safe external link with warning | user may click manually |
| T13 | AI provider data leakage | privacy | explicit consent/action; selected fields; provider disclosure; no automatic calls | external provider terms |
| T14 | Deletion/export overclaim | compliance harm | MOCEF has no delete; deletion remains explicit; export is scoped; no full-erasure claim | RIS erasure/backup limits external |

## 4. Privacy controls

- Data minimization: default fields exclude contact, CV text, notes and history prose.
- Purpose limitation: career-context and application exchange are separate purposes; consent is never inferred.
- Selective release: `exportScope`, `includeFields`, preview of redactions, no full export by default.
- User control: preview, explicit apply, conflict report, export/delete limits documented.
- No real personal data in repository examples.
- No AI call during parse/validate/preview.
- Logging: IDs, counts, safe error paths, hashes; never raw CV/contact/cover-letter content.
- Retention: imported file is not automatically retained; future implementation must define TTL and deletion. v1 design does not claim a new durable store.

## 5. Security acceptance gates

- Schema fuzzing and oversized/deep input rejection.
- Prompt-injection fixtures (job/CV/Markdown) produce no automatic action.
- Cross-user target/owner tests.
- expectedVersion/idempotency/replay tests.
- Consent NOT_GRANTED/WITHDRAWN/REFUSED and consent-service-unavailable tests.
- XSS/HTML/URL tests.
- Redaction/export-scope tests.
- No secrets/PII in logs or fixtures.
- Browser/multi-tab regression remains based on existing tests; live Cognito PENDING.
