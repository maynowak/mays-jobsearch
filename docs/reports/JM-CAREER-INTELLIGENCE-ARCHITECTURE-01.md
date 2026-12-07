# JM-CAREER-INTELLIGENCE-ARCHITECTURE-01 — MOCEF Architecture & Contract

- **Status:** Architecture and contract design complete; independent architecture review **PASS** (initial FAIL blockers corrected and re-reviewed).
- **Base:** `994e5881a8eaf722ede41e223346f95bcfcfde44` (2.8.0 production).
- **Branch:** `docs/jm-career-intelligence-architecture-01` (isolated documentation branch).
- **Scope:** design only. No product code, no version bump, no persistence, no API implementation, no main merge, no deployment. Only release-management documentation accounting (`baseline-01a.mjs`, `REPORT_INDEX`) was touched, as required for the new report.
- **Contract:** MOCEF/1 (Mays Open Career Exchange Format).

## 1. Reference-file analysis

The three supplied files are preserved byte-for-byte in `docs/architecture/career-intelligence/reference/original/`:

| File | SHA-256 | Result |
|---|---|---|
| `bewerbung-vorlage-v1.md` | `c718199c9f34f0a2d6098aa985ed300934e551d81f1a205da9523881534fc5a3` | create draft template; useful planning hint |
| `bewerbungsbestand-v1.md` | `f5245fb1c1b83faf8e3eb64ed75ed24c313c07c789baf3a08ae27f3ddbfa3659` | snapshot + update mixed in one `portfolio` document |
| `career-context-v1.md` | `ac3d91192844312d34c3b4d5fbb365df25632fb50de4041483cbf9ea4c204c6e` | sound facts/evidence/research/recommendation separation |

### Key reference inconsistencies and decisions

1. **`kind: "portfolio"` plus `operations`** — the reference `bewerbungsbestand` has a snapshot and an update operation. MOCEF/1 defines a portfolio as read-only and requires operations to be empty. Updates are a separate `kind: "changes"` document; a `changes` document may carry a read-only target snapshot, but a `portfolio` may not carry operations. This prevents a read view from becoming a hidden write instruction.
2. **`planning.applicationDeadline`** — not an ApplicationV1/RIS field. It remains a namespaced planning extension with `verification: user_review_required`; it is not persisted or treated as a Wiedervorlage.
3. **Three date concepts** — the drafts mix "deadline", follow-up and interview in prose. MOCEF separates external application deadline (extension), internal follow-up (`followUp.dueOn`) and interview (`history[].scheduledAt`).
4. **`snapshot` / operations** — the reference uses `target` IDs and `expectedVersion` correctly but does not define server ownership, operationId idempotency, limits or all-or-nothing behavior. MOCEF/1 adds these.
5. **ApplicationV1 fields missing from references** — `cvReference`, `documents`, `contact`, `salary`, `applicationChannel`, `statusHistory`, `history`, `createdAt/updatedAt`, owner/version rules are not fully represented. The field matrix defines supported mapping and server-owned fields.
6. **RIS limitations** — multiple locations/sources, builder-CV references and applicationDeadline are not losslessly supported by the current RIS ApplicationV1 contract. They are marked unsupported/extension, not silently translated.
7. **AI instructions** — each template now has an embedded, non-executable guidance block and a single deterministic JSON block. Human/AI prose cannot add operations or trigger tool use.

## 2. Architecture modules

- **A — Markdown Exchange Engine & Schema Registry:** single-block parser, immutable registry, validation, preview, no execution or AI call.
- **B — Application Import/Export:** templates, selective export, mass import, create/update/status/history/follow-up/cover-letter, idempotency, expectedVersion, conflict policy, no delete/send.
- **C — Career Dashboard:** scoped metrics, separate deadline/follow-up/interview concepts, no hiring-probability claim.
- **D — Personal Career Context:** sources, facts, evidence status, CV references, research citations, recommendations, provenance.
- **E — Integration/Security/Privacy/API:** existing ApplicationV1/BFF/RIS contracts, versioning, threat model, test strategy, roadmap.

## 3. Deliverables

Directory `docs/architecture/career-intelligence/`:

- architecture overview and modules: `README.md`
- format contract: `MOCEF-FORMAT-SPECIFICATION-V1.md`
- engine/registry: `MOCEF-ENGINE-AND-SCHEMA-REGISTRY-V1.md`, `MOCEF-SCHEMA-REGISTRY-V1.json`
- field/capability matrix: `MOCEF-FIELD-MAPPING-V1.md`
- AI collaboration: `MOCEF-AI-COLLABORATION-GUIDE-V1.md`
- conflict/import: `MOCEF-IMPORT-CONFLICT-STRATEGY-V1.md`
- provenance: `MOCEF-DATA-PROVENANCE-V1.md`
- dashboard: `MOCEF-DASHBOARD-METRICS-V1.md`
- career context: `MOCEF-CAREER-CONTEXT-MODEL-V1.md`
- privacy/threat: `MOCEF-PRIVACY-THREAT-MODEL-V1.md`
- API/XRepo: `MOCEF-API-XREPO-CONTRACT-V1.md`
- tests: `MOCEF-TEST-STRATEGY-V1.md`
- dependency/roadmap: `MOCEF-DEPENDENCY-AND-ROADMAP-V1.md`
- schemas: application exchange and career context v1
- templates: evolved versions of the three originals
- examples: empty template, single, bulk, full portfolio, incremental update, conflict, deadlines/appointments, career context, research.

## 4. Validation

- Application schema: draft 2020-12; JSON parse valid.
- Career-context schema: draft 2020-12; JSON parse valid.
- All 3 templates and 9 examples: **12/12 schema-valid** and domain-checked for required source-job URLs using local `jsonschema` validation.
- Original reference SHA-256 hashes preserved.
- No implementation or production tests were added; test strategy is design-only.

## 5. Open architecture decisions for owner review

1. Publish schema IDs/registry as `draft-for-review` now, or only after implementation review?
2. Should a future `portfolio` permit a companion `changes` section instead of separate documents? Current v1 deliberately forbids operations in portfolios.
3. Should `applicationDeadline` be added to ApplicationV1/RIS, or remain an extension indefinitely? Requires RIS/XRepo coordination.
4. Is `contact` ever included in a default export? Current design excludes it unless explicitly selected.
5. Should research references be user-supplied only, or later fetched by a separately approved service? Current v1 never fetches.
6. Which HTTP API versioning path (`/api/v1/...`) will be used for preview/import/export? Current design is target-only.
7. Can builder-CV references be made lossless in RIS later, or remain display-only?
8. Should a future partial-apply mode be allowed? Current default is all-or-nothing.

## 6. Limits / non-claims

- No live AI, Cognito, RIS, WebKit or production import acceptance is claimed.
- No new persistence, version, infrastructure, provider or deployment.
- Existing 2.8.0 production and its open gates remain unchanged.
- MOCEF v1 is a provider-independent documentation/format architecture; it does not implement itself.
