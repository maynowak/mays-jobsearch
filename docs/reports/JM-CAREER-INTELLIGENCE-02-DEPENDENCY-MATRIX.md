# JM-CAREER-INTELLIGENCE-02 — Dependency Matrix A–H

- **Base Main:** `bf2da3e696b3b502690b3f229833e25d78217db0` (SEO 2.11.0 integrated)
- **Target:** `PROVISIONAL` — MINOR; 2.12.0 remains provisional
- **Execution:** Native Commander, no managed Orchestra run claimed
- **Active groups:** max 3; actual execution is recorded, never simulated
- **MOCEF workflow worktree:** not used as a base and not modified
- **SEO / PR #116:** not modified

## 1. Task matrix

| Task | Scope | Existing implementation | Missing implementation | Hard deps | Contract deps | Integration deps | Release deps | Ownership | Acceptance gates | Parallelizable |
|---|---|---|---|---|---|---|---|---|---|---|
| A | Contract & dependency intelligence | Career architecture docs, ApplicationV1, MOCEF parser/preview | Matrix and actual code ownership | none | MOCEF v1, ApplicationV1 | A–H | none | `docs/reports/JM-CAREER-INTELLIGENCE-02-*` | Matrix complete; no fabricated dependencies | yes / prerequisite |
| B | Career Dashboard Intelligence | `ApplicationV1`, `SessionApplicationV1`, `DashboardV2`, metric definitions | Storage-neutral aggregates, scoped metrics, responsive dashboard component | A, Application domain | `MOCEF-DASHBOARD-METRICS-V1` | C (deadline cards), G (analytics) | provisional release | `src/lib/career/dashboard.*`, `src/components/CareerDashboard.*` | zero denominators, scopes, session/RIS separation, responsive tests | yes with C/D |
| C | Deadline & Calendar Intelligence | `followUp`, interview history, application dates | Separate planning contract, calendar projection, prioritization | A, Application domain | `MOCEF-DASHBOARD-METRICS-V1` time concepts | B (cards), G (analytics) | provisional release | `src/lib/career/planning.*`, `src/components/CareerPlanning.*` | deadline/follow-up/interview separation, overdue logic, no external calendar writes | yes with B/D |
| D | Personal Career Knowledge | MOCEF career-context schema/model docs | Versioned domain model, sources/facts/recommendations, user review | A | `MOCEF-CAREER-CONTEXT-MODEL-V1`, `MOCEF-DATA-PROVENANCE-V1` | E, F, G | provisional release | `src/lib/career/knowledge.*` | provenance, synthetic flags, no invented facts, review status | yes with B/C |
| E | Career Context MD Exchange | MOCEF parser/serializer, schema JSON, examples | Career-context roundtrip, preview, conflicts, source validation | A, D | MOCEF v1 schema registry | F (research import), H | provisional release | `src/lib/career/exchange.*` | roundtrip, source refs, duplicate/conflict, no automatic accept | after D |
| F | Scientific Research Intelligence | Career context source/provenance model, MOCEF research examples | Versioned references, findings, evidence classes, uncertainty, import | A, D | provenance and research model | E (import), G/H | provisional release | `src/lib/career/research.*` | no invented sources, citations, synthetic flags, fact/recommendation separation | after D |
| G | Career Analytics & Recommendations | B metrics, D facts, F research | Response rates, time series, qualification fit, transparent recommendations | A, B, D, F | metric/provenance contracts | H | provisional release | `src/lib/career/analytics.*` | denominators, methods, no diagnoses/unfounded predictions | after B/D/F |
| H | Integration & Acceptance | B–G modules | Compatibility matrix, navigation, roundtrip, security, desktop/mobile, regression | A–G | all module contracts | all | final integration only | `docs/` plus integration-only component | `PENDING_DEPENDENCY` until branches integrated; no branch merges here | after B–G |

## 2. Dependency graph

```text
A (prerequisite)
├── B (Dashboard) ─────────────┐
├── C (Planning) ──────────────┤
└── D (Knowledge)              │
    ├── E (MD Exchange)        │
    └── F (Research) ──────────┤
                               ├── G (Analytics/Recommendations)
                               └── H (Integration, PENDING_DEPENDENCY)
```

- B/C/D may run in parallel.
- E and F start only after D contracts are stable.
- G starts after B, D and F evidence exists.
- H remains `PENDING_DEPENDENCY` until B–G are integrated and separately authorized.

## 3. Planned isolation

| Task | Branch | Worktree | EXPECTED_HEAD |
|---|---|---|---|
| A | `docs/jm-career-intelligence-02-a` | `.../career-intelligence-02-a` | `bf2da3e` |
| B | `feature/jm-career-intelligence-02-b` | `.../career-intelligence-02-b` | `bf2da3e` |
| C | `feature/jm-career-intelligence-02-c` | `.../career-intelligence-02-c` | `bf2da3e` |
| D | `feature/jm-career-intelligence-02-d` | `.../career-intelligence-02-d` | `bf2da3e` |
| E | `feature/jm-career-intelligence-02-e` | `.../career-intelligence-02-e` | D checkpoint |
| F | `feature/jm-career-intelligence-02-f` | `.../career-intelligence-02-f` | D checkpoint |
| G | `feature/jm-career-intelligence-02-g` | `.../career-intelligence-02-g` | B+D+F checkpoints |
| H | `docs/jm-career-intelligence-02-h` | `.../career-intelligence-02-h` | all integrated |

## 4. Contract boundaries

- All metrics/analytics are derived from an explicitly authorized snapshot; no global career claim.
- Deadlines, follow-ups, interviews and application dates remain separate.
- Career context is a reviewable draft, not an authoritative CV or hidden profile.
- Sources use opaque IDs; no CV PDFs/raw text/contact data.
- Research citations are user-supplied; synthetic sources are labelled; no external research API is called.
- MOCEF application writes remain outside this mission and outside the existing workflow branch.
- No new AI/provider calls, no direct RIS calls, no AWS/Terraform/Cognito changes.

## 5. Acceptance gates

- Per package: focused tests, TypeScript/build if code changed, signed checkpoint.
- Independent review with a different available model; HIGH/CRITICAL blocks acceptance.
- No branch merges; H remains pending until integration is separately authorized.
- No Main merge, tag, release or production deployment.
