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

## 3. Release roadmap

- **2.9.x candidate:** parser/validator/schema registry and read-only export (if owner approves).
- **2.10.x candidate:** preview/dry-run import and session-repository apply.
- **2.11.x/3.x:** dashboard, career context, research provenance, RIS-coordinated extensions.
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
