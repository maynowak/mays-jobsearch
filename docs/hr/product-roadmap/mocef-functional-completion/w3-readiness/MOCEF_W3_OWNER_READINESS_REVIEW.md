# MOCEF W3 Owner Readiness Review — Review 01

> **Review conclusion:** W3 Readiness package reviewed against the actual W2 source. It is **suitable as an Owner-decision package with explicit open caveats**, not as implementation authorization. All five W3 decisions remain `PENDING_OWNER`; no decision is approved by this review. `MOCEF-GAP-05: OPEN`; W3/W4/W5 implementation not authorized.

| Feld | Wert |
| --- | --- |
| Task ID | `M-HR-MOCEF-W3-OWNER-REVIEW-01` |
| Parent Task | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Phase | `OWNER_REVIEW_OF_W3_READINESS_AND_SEMANTIC_REFERENCE_POLICY` |
| Execution Mode | `DOCS_ONLY_REVIEW` |
| Datum | 2026-12-31 |
| Docs-Branch / HEAD / Tree | `docs/m-hr-product-roadmap-01` / `66d82de0b1bbd6b838461f5e0941969d8e625c16` / `25cc39e88109887c949f6d02af31363b3d8fe4b7` |
| W2-Feature-Branch / HEAD / Tree | `feature/jm-mocef-w2-targeted-correction-01` / `1ff250da65955e36356b20ee01fe07950bc672fd` / `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91` |
| W2 Parent | `ad16e8c9f31e731243ba9a7a7645bc8dc0c6b30c` |
| Reviewer identity | `openai/gpt-6-luna` |
| Review independence | `NON_INDEPENDENT_REVIEW`; review performed by the current Commander, with no independent external reviewer |
| Product/test/browser/build execution | None |
| Owner decisions approved | `NONE_AUTOMATICALLY` |

## 1. Preflight evidence

| Gate | Result |
| --- | --- |
| Exact docs HEAD/tree | `66d82de0…` / `25cc39e8…`, matched directive |
| Exact W2 feature HEAD/tree | `1ff250da…` / `7bdb042d…`, matched directive; parent `ad16e8c9…` |
| Docs and feature worktrees | Both clean at preflight |
| Commit signatures | Both commits have SSH signatures and verified against `/tmp/opencode/allowed_signers_hr_roadmap`; signer `nowakbewerbung@gmail.com`, ED25519 `SHA256:Hu2gnLzluIvhwGuHD9toeQQDFmLq4voRaJu8jSQ4jRs` |
| W3 Readiness deliverables | 13 files present under `w3-readiness/` at review baseline; readiness report and decision proposal identify all 24 W3-AC as `PROPOSED_NOT_EXECUTED` |
| Historical Owner decisions | W1 and W2 acceptance records checked; W2 historical `18/2` and targeted correction `19/1` retained |
| Existing type/parser/validator | Read-only inspection of W2 `types.ts`, `validator.ts`, `json.ts`, `exportReferenceWarnings.ts`, HR fixtures and relevant workspace components |
| Residuals | `W2-AC-18: PARTIAL`; `W2-A11Y-10: NOT_RUN`; manual screenreader not completed; `MOCEF-GAP-05`, `MOCEF-W1-RES-01`, `MOCEF-W1-FIND-02/03` open; independent review not completed; production acceptance not granted |

Signature checks establish commit authenticity, not independent review or product correctness. This review did not execute tests, builds, browser automation, or runtime probes.

## 2. Review A — Existing parser reuse

### Finding

Existing HR functions are suitable as the **contract parser/validator core for local files**, without proposing a second HR parser:

- `parseHrMocefJson` checks UTF-8 string byte length against `HR_MOCEF_MAX_BYTES`, calls `parseJsonStrict`, then `validateHrMocefExchange`.
- `parseHrMocefMarkdown` checks byte length, strips one leading BOM, normalizes CRLF/CR, requires exactly one `## Maschinendaten` heading and exactly one `json` fence, then calls the JSON parser.
- `validateHrMocefExchange` enforces `format`, schema version, source, structure, field allowlists, limits and documented reference rules; unknown fields fail closed.
- `HrMocefContractError` provides stable `code`/`path`; raw `message` must not be surfaced directly because strict-parser details can contain key names and paths.
- `parseJsonStrict` rejects duplicate keys, trailing data and nesting beyond `maxDepth=32`; the custom parser is not an explicit fatal UTF-8 file decoder.
- `collectHrMocefReferenceWarnings` is not a full semantic validator: it only checks missing `HR-REP.metrics[].sourceDatasetIds` against included dataset IDs.

### Technical reuse recommendation

Use the existing HR parser/validator unchanged behind a thin file-reading/content-detection adapter. Add only the missing file decode/detection/UI/error-map layers if later authorized. Keep V1 file checks, V2 format recognition, V3 contract validation and V4 semantics separate. Do not route HR files through Career/Application import or Apply behavior.

### Open security caveat — `NOT_VERIFIED`

`parseJsonStrict` detects duplicate keys with a `Set`, but constructs ordinary objects and assigns `out[key] = value`. It does not visibly block `__proto__`, `constructor`, or `prototype`. A `__proto__` assignment may invoke the ordinary object prototype setter; whether a crafted document can affect validation/preview is **not runtime verified**. Before W3 implementation completion, authorized negative tests must establish fail-closed behavior; if a code fix is necessary, that parser hardening needs a separate explicit authorization. This review makes no exploitability or safety-pass claim.

## 3. Review B — Semantic reference integrity

The recorded reference matrix is consistent with the types/validator inspected. The validator checks origin source dataset references, relationship endpoints, visualization dataset/node references, `HR-PROC` step IDs/dependencies and `HR-DEAD` activity IDs/dependencies. It does not fully check the listed `HR-REQ`, `HR-INT`, `HR-APP`, `HR-DEAD.stepId`, `HR-COM.templateId` and `HR-REP` ID/reference semantics; W2 helper coverage remains limited to HR-REP metric source IDs. Some target semantics are inferred from field names/fixtures, not explicitly constrained by v1; they must remain marked ambiguous/unverified rather than treated as contract rules.

**Recommendation:** `OD-HR-MOCEF-W3-02 = OPTION_C_LIMITED_IMPORT_POLICY` (pending Owner). For each named, actually checked reference class, `VALID` is allowed. Known non-blocking unmet conditions are `WARNING`; unevaluated/ambiguous classes are `NOT_FULLY_VERIFIED`; `INVALID` only applies to an explicit binding rule that is actually tested. A valid v1 contract is not full semantic integrity. W3 may show a safe read-only preview, but `MOCEF-GAP-05` stays open and W4 apply requires separate semantic hardening and authorization.

## 4. Review C — File safety policy

**Recommendation:** `OD-HR-MOCEF-W3-03 = LOCAL_STRICT_LIMITED_IMPORT` (pending Owner): browser-local only; raw `File.size` and decoded UTF-8 each ≤1,048,576 bytes; fatal UTF-8 decode; content-authoritative JSON/Markdown detection; no upload/network/persistent state/AI; raw HTML and Markdown HTML rendering forbidden; sensitive content logging forbidden; ambiguous/unreadable/unsupported input fails closed.

Specific proposal for owner decision:

1. UTF-8 BOM: allow only a leading BOM and normalize it once after fatal decode; this aligns Markdown parser behavior, but JSON's parser does not explicitly strip BOM. Owner confirmation required.
2. Extension/MIME mismatch: content stays authoritative; show a non-blocking metadata warning. Strict rejection is a possible alternative, not a security claim.
3. Ambiguous format, missing/wrong contract ID, unsupported version: reject; no Career/Application fallback or conversion.
4. Existing depth/size/cardinality limits are the proposed baseline; test them. No new contract limit is authorized.
5. Duplicate JSON keys are rejected by `parseJsonStrict`. Dangerous object-key handling is **`NOT_VERIFIED`**, as stated above.
6. Error output: stable localized code/category and optionally allowlisted schema path only; no raw parser message, stack, content value, imported file path, unknown key name or content-derived identifier in UI/logs.

## 5. Review D — Preview state lifecycle

**Recommendation:** `OD-HR-MOCEF-W3-04 = EPHEMERAL_IN_MEMORY_ONLY` (pending Owner). A concrete proposed state machine and test transitions are in `MOCEF_W3_STATE_LIFECYCLE_DECISION.md`: `IDLE → READING → ANALYZING → VALID/WARNING/NOT_FULLY_VERIFIED` or `INVALID_*`, with epoch invalidation for stale reads. New file/cancel/close/module exit/Career↔HR change/identity change/demo reset/unmount clear file references, text, document, findings and errors. Import state is separate from W2 export selection and HR drafts; no global storage or restore. Switching import/export view does not mutate export selection. No Apply callback.

## 6. Review E — Invalid document handling

**Recommendation:** `OD-HR-MOCEF-W3-05 = FAIL_CLOSED_WITH_SAFE_ERROR_PREVIEW` (pending Owner):

- unreadable/empty/too large/invalid encoding → `INVALID_FILE`, no structured preview;
- invalid/ambiguous syntax or unsupported format/version/identifier → `INVALID_FORMAT`, no valid MOCEF preview;
- V3 contract failure → `INVALID_CONTRACT`, safe error and optional safe file metadata only;
- valid contract + recognized gaps → `VALID_CONTRACT_WITH_SEMANTIC_WARNINGS`, read-only preview with visible warnings;
- insufficient semantic coverage → `NOT_FULLY_VERIFIED`, read-only preview allowed, no full integrity statement.

No invalid case gets an Apply/download action; no stale prior preview may remain presented as current.

## 7. Review F — W3 implementation scope

The proposed W3-01..W3-11 package is appropriately bounded if all five decisions are resolved and a separate execution directive is issued. It stays within the existing `HrDataWorkspace`; reuses parsers, validator, design system, i18n and test infrastructure; does not add contract changes, backend, persistence, RIS, external AI or Apply behavior. Proposed feature branch name in the authorization proposal is only a suggestion; no branch was created. W3-10/W3-11 do not imply production release or W4.

## 8. Review G — W3 acceptance criteria

`W3-AC-01`..`W3-AC-24` remain **`PROPOSED_NOT_EXECUTED`**, executed count `0`. No roundtrip success is claimed. The detailed owner review matrix (`MOCEF_W3_OWNER_DECISION_MATRIX.md`) and prior acceptance proposal cover scope, dependencies, expected behaviors, test methods, negative cases and security boundaries. Key future evidence must include actual W2-generated JSON and Markdown files, single-/multi-/all-nine-category cases, incomplete bundles, invalid references, unsupported version, malformed UTF-8, size limit, manipulated Markdown, import/export state isolation, no HR draft write, no new requests and no persistence.

The 12 W3 accessibility criteria also remain `PROPOSED_NOT_EXECUTED`. `W2-AC-18` remains `PARTIAL`; `W2-A11Y-10` remains `NOT_RUN`; no WCAG or manual-screenreader claim.

## 9. Review H — Owner decision disposition

| Decision | Recommendation | Status |
| --- | --- | --- |
| `OD-HR-MOCEF-W3-01` | `READ_ONLY_IMPORT_PREVIEW` | `PENDING_OWNER` |
| `OD-HR-MOCEF-W3-02` | `OPTION_C_LIMITED_IMPORT_POLICY`; W4 hardening required before apply | `PENDING_OWNER` |
| `OD-HR-MOCEF-W3-03` | `LOCAL_STRICT_LIMITED_IMPORT`; dangerous object-key behavior remains `NOT_VERIFIED` | `PENDING_OWNER` |
| `OD-HR-MOCEF-W3-04` | `EPHEMERAL_IN_MEMORY_ONLY` with explicit clear transitions | `PENDING_OWNER` |
| `OD-HR-MOCEF-W3-05` | `FAIL_CLOSED_WITH_SAFE_ERROR_PREVIEW` | `PENDING_OWNER` |

**`OWNER_DECISIONS_APPROVED: NONE_AUTOMATICALLY`.** These are recommendations for the Owner only. The original 12 product decisions remain 4 approved / 8 pending.

## 10. Artifacts and next action

- [`MOCEF_W3_SEMANTIC_POLICY_DECISION.md`](MOCEF_W3_SEMANTIC_POLICY_DECISION.md)
- [`MOCEF_W3_FILE_SAFETY_DECISION.md`](MOCEF_W3_FILE_SAFETY_DECISION.md)
- [`MOCEF_W3_STATE_LIFECYCLE_DECISION.md`](MOCEF_W3_STATE_LIFECYCLE_DECISION.md)
- [`MOCEF_W3_INVALID_DOCUMENT_POLICY.md`](MOCEF_W3_INVALID_DOCUMENT_POLICY.md)
- [`MOCEF_W3_OWNER_DECISION_MATRIX.md`](MOCEF_W3_OWNER_DECISION_MATRIX.md)
- [`MOCEF_W3_IMPLEMENTATION_AUTHORIZATION_PROPOSAL.md`](MOCEF_W3_IMPLEMENTATION_AUTHORIZATION_PROPOSAL.md)

**Next action:** `OWNER_DECISION_ON_W3_01_TO_W3_05`. Until the Owner explicitly decides all five and issues a separate execution directive: no W3 implementation, tests, browser run, build, branch creation, merge, release or deployment. W4/W5 remain not authorized; W6 remains future discovery only.

## 11. Documentation validation (this review)

- JSON syntax: **PASS** (`HR_OWNER_DECISIONS.json`, `HR_ROADMAP.json`, `HR_FEATURE_INVENTORY.json`). The original 12 product-decision records were compared to the docs baseline and are unchanged (4 approved / 8 pending); five W3 decisions are all pending; all original roadmap waves and W1/W2 fields are preserved. The current W3 next action advances to `OWNER_DECISION_ON_W3_01_TO_W3_05`.
- Report index: **PASS / synchronized** via `npm run release:index -- --write` (`REPORT_INDEX.json`/`.md`).
- `npm run release:check`: **PASS**.
- `npm run release:references`: **PASS** — 1,080 links, 927 local, 24 historical broken links, **0 new regressions**.
- `npm run audit:check`: **PASS** — 969 entries, 0 new findings.
- `npm run release:verify`: **PASS 6/6**.
- Secret scan of changed lines: **PASS**, 0 matches; `git diff --check`: **PASS**.
- Scope: docs-only paths; W2 source worktree remained clean at the expected exact HEAD/tree.
- Product tests, new tests, browser, build and runtime security tests: **NOT RUN** (forbidden by this directive). Dangerous JSON object-key behavior remains `NOT_VERIFIED`.
