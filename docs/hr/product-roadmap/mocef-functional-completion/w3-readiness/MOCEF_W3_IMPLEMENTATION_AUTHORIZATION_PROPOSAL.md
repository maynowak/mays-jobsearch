# MOCEF W3 Implementation Authorization Proposal

> **Owner Review (2026-12-31):** Proposal only. `W3_IMPLEMENTATION: NOT_AUTHORIZED`; `W4_IMPLEMENTATION: NOT_AUTHORIZED`; `W5_IMPLEMENTATION: NOT_AUTHORIZED`; five Owner decisions are `PENDING_OWNER`. This file does not grant authorization or create a branch.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-OWNER-REVIEW-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase / Modus | `OWNER_REVIEW_OF_W3_READINESS_AND_SEMANTIC_REFERENCE_POLICY` / `DOCS_ONLY_REVIEW` |
| Datum | 2026-12-31 |
| Docs-Baseline | `docs/m-hr-product-roadmap-01` @ `66d82de0b1bbd6b838461f5e0941969d8e625c16` / Tree `25cc39e88109887c949f6d02af31363b3d8fe4b7` |
| W2-Feature-Baseline | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / Tree `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91` |
| Reviewer / Unabhängigkeit | `openai/gpt-6-luna` / `NON_INDEPENDENT_REVIEW` |
| Decision state | `OD-HR-MOCEF-W3-01`..`-05: PENDING_OWNER`; `OWNER_DECISIONS_APPROVED: NONE_AUTOMATICALLY` |

## 1. Proposed implementation envelope (future authorization only)

### Authorized scope proposed for Owner decision

If the Owner separately authorizes W3 after deciding all five decision records, the proposed implementation is limited to:

1. Reuse unchanged `parseHrMocefJson`, `parseHrMocefMarkdown`, `validateHrMocefExchange`, `HrMocefContractError`, `parseJsonStrict`, existing HR types/limits, and `collectHrMocefReferenceWarnings` within its documented partial scope.
2. Add a thin local file reader/detection adapter for JSON/Markdown; raw and decoded UTF-8 limits at 1 MiB; fatal UTF-8 decode; Owner-decided BOM/extension handling; fail-closed ambiguous/unsupported input.
3. Add a read-only import preview **inside the existing `HrDataWorkspace`**, with separate file-format, contract, and semantic-reference statuses; safe text rendering and localized safe error mapping.
4. Implement limited V4 status behavior only to the exact taxonomy approved under `OD-HR-MOCEF-W3-02`; no automatic reference repair or dataset synthesis.
5. Add synthetic unit/component/browser/accessibility tests and evidence after explicit test/browser authorization. W3 does not import content into HR drafts.

### Explicitly excluded

```text
Import Apply / HR draft mutation / dataset merge / conflict-resolution Apply
Persistent import state / localStorage / sessionStorage / IndexedDB / URL restoration
Server upload / import backend / RIS extension / AWS / Terraform
External AI / external analysis / telemetry of imported contents
MOCEF contract publication or schema/category/field changes
Unapproved parser/validator/serializer/export-builder changes
W4/W5 implementation, integration, merge, release, tag or deployment
```

## 2. Preconditions before a future implementation directive

All items below are **gates**, not work authorized by this proposal:

1. Owner records explicit choices for `OD-HR-MOCEF-W3-01`..`-05`; none may remain ambiguous. The recommended values are proposals only: Read-only scope, Option C limited semantic policy, local strict file safety, ephemeral in-memory lifecycle, fail-closed invalid-document handling.
2. `MOCEF-GAP-05` remains open unless and until the Owner separately approves a defined semantic-hardening disposition. The W3 Option C scope may show `WARNING`/`NOT_FULLY_VERIFIED`; **W4 apply requires semantic hardening and separate authorization**.
3. Resolve the `parseJsonStrict` dangerous-object-key review item. Read-only inspection found a normal object and `out[key] = value`; duplicate keys are rejected, but `__proto__`/`constructor`/`prototype` behavior is **NOT_VERIFIED**. First run the specifically authorized negative tests; if source change is required, obtain a separate narrowly scoped parser-hardening authorization before touching it.
4. Re-run preflight at execution time: exact expected clean W2 baseline, signatures, source/destination worktrees, no user changes lost, branch/ownership rules. Future feature branch should be created from the accepted W2 correction commit; proposed name only: `feature/jm-mocef-w3-import-preview-01` (not created).
5. Receive a **separate Owner execution directive** naming permitted product files, test commands, browser scope, commit/signature rules, and stop conditions. This review authorizes none of those actions.
6. Preserve historical W1/W2 acceptance/review matrices and residuals. Do not mark any W3 acceptance item passed until actual evidence is collected.

## 3. Proposed workpackage order

| Order | Workpackage | Gate / outcome | Status now |
| --- | --- | --- | --- |
| 1 | W3-01 Parser/validator reuse | Existing functions wired via thin adapter, unchanged contract | Not authorized |
| 2 | W3-02 Local file selection | local read, size/encoding boundary, epoch handling | Not authorized |
| 3 | W3-03 Format/version detection | JSON vs Markdown by content, foreign/ambiguous rejected | Not authorized |
| 4 | W3-04 Contract validation | V1/V2/V3 and safe error mapping; V4 separate | Not authorized |
| 5 | W3-05 Semantic reference assessment | exact approved Option C taxonomy/statuses; `MOCEF-GAP-05` not silently closed | Not authorized |
| 6 | W3-06/07 Safe preview and messages | existing `HrDataWorkspace`; no Apply; DE/EN | Not authorized |
| 7 | W3-08 State isolation | ephemeral; no HR/export mutation; reset lifecycle | Not authorized |
| 8 | W3-09 Unit/integration tests | actual W2-generated JSON/Markdown, negatives, no writes/requests | Not authorized |
| 9 | W3-10 Browser/accessibility | synthetic files; viewports 320–1440; keyboard/status/DE/EN; manual screenreader separately recorded | Not authorized |
| 10 | W3-11 Evidence/Owner review | all 24 W3-AC statuses evidence-bound; findings/residuals; signed local checkpoint | Not authorized |

Detailed component/file/test dependencies remain in [`MOCEF_W3_IMPLEMENTATION_PLAN.md`](MOCEF_W3_IMPLEMENTATION_PLAN.md). This proposal does not pre-approve any expected file path or workpackage.

## 4. Gate criteria for a future completion decision

- All 24 W3-AC criteria have an evidence link and actual result; no blanket pass. W3-AC-24 requires actual W2-generated JSON **and** Markdown read-in tests, not merely parser inspection or serialization assumptions.
- All 12 W3 accessibility points are individually reported; `W2-AC-18: PARTIAL`, `W2-A11Y-10: NOT_RUN`, and manual screenreader status remain unchanged until separately tested/accepted.
- Negative cases include unsupported version/contract id, invalid UTF-8, >1 MiB, ambiguous Markdown, duplicate JSON keys, depth limit, dangerous object keys, semantic gaps, untrusted HTML-like text, stale async reads, and import/export/workspace lifecycle.
- Tests establish no new network requests, no persistent import state, no HR draft writes, no export selection changes; product baseline/feature diff remains within separately approved scope.
- W4 stays blocked; a read-only preview is not an import/apply capability. No production acceptance, merge, release, tag, or deployment follows automatically.

## 5. Decision requested (not yet made)

```yaml
OD_HR_MOCEF_W3_01: PENDING_OWNER
OD_HR_MOCEF_W3_02: PENDING_OWNER
OD_HR_MOCEF_W3_03: PENDING_OWNER
OD_HR_MOCEF_W3_04: PENDING_OWNER
OD_HR_MOCEF_W3_05: PENDING_OWNER
W3_IMPLEMENTATION: NOT_AUTHORIZED
W4_IMPLEMENTATION: NOT_AUTHORIZED
OWNER_DECISIONS_APPROVED: NONE_AUTOMATICALLY
```

After Owner disposition of all five decisions, the next action is to request a separate implementation directive. Until that separate directive exists, no source changes, tests, browser runs, builds, branch creation, or product commits are authorized.

**Status:** `AUTHORIZATION_PROPOSAL_ONLY`; no implementation authorized.
