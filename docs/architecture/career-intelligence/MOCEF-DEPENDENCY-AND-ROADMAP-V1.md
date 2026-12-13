# MOCEF Dependency Graph & Release Roadmap v1

## 1. Dependency graph

```
ApplicationV1 contract ───────┐
RIS BFF + consent preflight ──┼──> MOCEF import/export mapping
Auth/session + owner ─────────┘
CV identifier domain ─────────> career-context references
Existing dashboard/timeline ──> dashboard metrics
Schema registry ──────────────> parser/validator
Markdown engine ──────────────> preview/import/export
Provenance model ─────────────> career context/research
Privacy/threat model ─────────> all write paths
```

Blocking external dependencies: RIS ApplicationV1 field support (single location/source, builder CV, no deadline); authorized live identity for Cognito/RIS acceptance; no new RIS endpoint.

## 2. Phases (no implementation in this mission)

| Phase | Deliverable | Exit gate |
|---|---|---|
| P0 | MOCEF v1 spec, schemas, templates, examples, mapping, threat/API/test/roadmap | owner architecture review |
| P1 | read-only parser/validator + schema registry + Markdown preview | schema/golden/fuzz tests; no writes |
| P2 | export projection/selective redaction | roundtrip tests; no PII leakage |
| P3 | preview/dry-run import + conflict/idempotency | full handler/API mocks; no partial apply |
| P4 | create/update/status/history/follow-up/cover-letter apply (session first) | ApplicationV1 compatibility; expectedVersion tests |
| P5 | dashboard metrics | hand-computed fixture tests; no invented data |
| P6 | career-context facts/research/provenance | citation/provenance/review tests |
| P7 | RIS-coordinated new fields (if approved) | separate RIS/XRepo contract; no jobsearch-only mutation |
| P8 | sequential Application Workflow (2.14.0 candidate) | queue/state/resume tests; existing forms/BFF; no new RIS batch API |

## 3. Release roadmap

- **2.9.0:** MOCEF exchange, parser/validator, export/preview and session-only atomic apply; all remote writes explicitly blocked.
- **2.12.0:** Public Product Pages & SEO (released); no workflow API.
- **2.13.0:** SEO pilot (role and regional visibility); non-binding candidate.
- **2.14.0:** sequential Application Workflow candidate (`REVIEW_STEP_BY_STEP` / `CONFIRMED_SEQUENTIAL`) using existing application forms and RIS single-item services; not atomic.
- **2.15.0:** Career Dashboard Intelligence candidate.
- **2.16.0:** Personal Career Context candidate, research provenance and coordinated RIS field extensions.
- Versions are proposals only; no version bump or release is made in this architecture mission.

## 4. Risks

| Risk | Mitigation |
|---|---|
| MOCEF diverges from ApplicationV1 | field matrix is normative; mapping tests |
| AI invents facts | embedded guide, provenance, preview, user review |
| RIS fields unsupported | explicit limitations; no silent loss; coordinate later |
| Conflict overwrites | expectedVersion, all-or-nothing, no auto-merge |
| PII leakage | selective release/redaction/no real data |
| Prompt injection | untrusted data, no tool execution, schema only |
| Scope creep into implementation | docs-only branch; no product code; no merge/deploy |
| Live acceptance gaps | PENDING labels; no simulated PASS |
