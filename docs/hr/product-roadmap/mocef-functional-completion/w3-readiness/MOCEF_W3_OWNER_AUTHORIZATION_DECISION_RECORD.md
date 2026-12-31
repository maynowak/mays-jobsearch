# MOCEF W3 Owner Authorization Decision Record

> **Explicit Owner disposition (2026-12-31):** `M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01` approves the five prepared W3 decisions below and authorizes the bounded W3/W4/W5 implementation in the named feature branch. This record registers the decision before product implementation. It does not authorize push, PR, merge, release, tag, deployment, persistence, backend, RIS, external AI, AWS or Terraform work.

| Feld | Wert |
| --- | --- |
| Authorization Task | `M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01` |
| Parent | `M-HR-MOCEF-FUNCTIONAL-COMPLETION-01` |
| Owner evidence | Explicit Owner Directive in task message, dated 2026-12-31 |
| Documentation branch / baseline | `docs/m-hr-product-roadmap-01` @ `14eca77413f7e2d93e09185f4da818de2612fcc3` |
| W2 source branch / HEAD / tree | `feature/jm-mocef-w2-targeted-correction-01` @ `1ff250da65955e36356b20ee01fe07950bc672fd` / `7bdb042dd56cbddf8ab6bcf68711f28d5ff7cb91` |
| Authorized feature branch | `feature/jm-mocef-import-export-completion-01` (local only; based on W2 HEAD above) |
| Product target / contract | `A_LOCAL_HR_ASSISTANT`; `IN_MEMORY_ONLY`; `mays.hr-workspace-exchange` v1 Alpha / `DRAFT_UNPUBLISHED` |
| Decisions | 5 approved by explicit Owner directive; separate from the original 12 product decisions |
| Resource limits | One sequential Commander workstream; max 2 concurrent workstreams; no subagents planned; `ALLOW_EXTRA_BILLING=false` |

## 1. Registered W3 owner decisions

| Decision ID | Owner disposition | Registered selection | Authorization boundary |
| --- | --- | --- | --- |
| `OD-HR-MOCEF-W3-01` | **`APPROVED`** | `READ_ONLY_IMPORT_PREVIEW` | W3 parses, validates and previews only; no HR draft changes until W4's separately described confirmation/apply flow. |
| `OD-HR-MOCEF-W3-02` | **`APPROVED`** | `OPTION_C_LIMITED_IMPORT_POLICY` | W3 distinguishes `VALID`, `WARNING`, `INVALID`, `NOT_FULLY_VERIFIED`. Contract-valid does not mean full semantic integrity. `MOCEF-GAP-05` stays open until applicable W4 reference checks are implemented/tested; no automatic repair. |
| `OD-HR-MOCEF-W3-03` | **`APPROVED`** | `STRICT_LOCAL_FILE_SAFETY` | Browser-only; raw file and decoded UTF-8 each ≤1,048,576 bytes; fatal UTF-8; one leading UTF-8 BOM allowed and normalized once; extension/MIME mismatch is rejected; format determined from content; ambiguous/foreign/missing ID/unsupported version rejected; no upload, external request, persistence, raw HTML/Markdown execution or sensitive logging. |
| `OD-HR-MOCEF-W3-04` | **`APPROVED`** | `EPHEMERAL_IN_MEMORY_ONLY` | Clear import data/file references on new selection, abort/cancel, preview close, leaving HR Data Exchange, Career↔HR switch, identity change, demo reset and unmount. Import and export states remain separate; no HR-draft or W2-export-selection mutation. |
| `OD-HR-MOCEF-W3-05` | **`APPROVED`** | `FAIL_CLOSED_INVALID_DOCUMENT_HANDLING` | Unreadable/invalid format/invalid contract produce `INVALID_FILE`/`INVALID_FORMAT`/`INVALID_CONTRACT` and no structured content preview. Contract-valid semantic warnings may be shown read-only and explicitly labelled; no apply for unknown/unverified relevant references. |

### OD-HR-MOCEF-W3-03 detailed safety rule

```yaml
FILE_PROCESSING: LOCAL_BROWSER_ONLY
MAX_RAW_BYTES: 1048576
MAX_DECODED_UTF8_BYTES: 1048576
UTF8_DECODING: FATAL_ON_INVALID_ENCODING
UTF8_BOM: ALLOW_ONE_LEADING_BOM_AND_NORMALIZE_ONCE
EXTENSION_MISMATCH: REJECT
MIME_AUTHORITY: NON_AUTHORITATIVE; NEVER_OVERRIDES_CONTENT
CONTENT: REQUIRED_FOR_FORMAT_DETECTION
AMBIGUOUS_FORMAT: REJECT
MISSING_OR_WRONG_CONTRACT_ID: REJECT
UNSUPPORTED_VERSION: REJECT
SERVER_UPLOAD: FORBIDDEN
EXTERNAL_REQUESTS: FORBIDDEN
PERSISTENT_IMPORT_STATE: FORBIDDEN
RAW_HTML_EXECUTION: FORBIDDEN
MARKDOWN_HTML_RENDERING: FORBIDDEN
SENSITIVE_CONTENT_LOGGING: FORBIDDEN
```

`MIME_AUTHORITY: NON_AUTHORITATIVE` means MIME cannot establish or override format, and MIME disagreement alone does not reject a file. The `.json`/`.md` filename extension **must** match the content representation; an extension/content mismatch is rejected. Content remains required for detection. No format “best guess”.

### Parser / dangerous object-key gate

The Owner authorizes a narrowly scoped input/parser hardening **only if** negative tests reproduce unsafe behavior and all of the following hold: the fix is confined to the authorized HR-MOCEF file-input path; existing HR/Career parser contracts remain unchanged; negative regression tests are added; no out-of-scope consumers or schemas change. Test at least `__proto__`, `constructor`, `prototype`, duplicate keys, nested objects and unsafe merges. If remediation requires a shared contract change, non-backward-compatible parser change, or files outside this scope, stop and request a new Owner decision. Until verified, the security gate is `NOT_VERIFIED`, never PASS.

## 2. W4/W5 authorization from the parent directive

The parent Owner directive also explicitly authorizes the bounded **controlled in-memory apply and roundtrip (W4)** and **integrated tests/acceptance (W5)**. These are task-scoped permissions, not consequences of W3 Option C. W4 may apply only data whose relevant semantic references are fully checked and whose conflict preview is explicitly confirmed. Any category that cannot be safely mapped or verified remains non-applicable and must be reported `PARTIAL`/blocked; do not infer full W4 completion. Existing HR state mechanisms only; no durable store or external flow.

```yaml
W3_IMPLEMENTATION: AUTHORIZED_BY_M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01
W4_IMPLEMENTATION: AUTHORIZED_WITH_APPLY_SAFETY_GATE
W5_IMPLEMENTATION: AUTHORIZED_WITH_TEST_EVIDENCE_GATES
W4_APPLY_PRECONDITION: CONTRACT_VALID + RELEVANT_REFERENCES_VERIFIED + CONFLICT_REVIEW + EXPLICIT_CONFIRMATION
W4_SEMANTIC_HARDENING: REQUIRED_FOR_EACH_APPLICABLE_CATEGORY
MOCEF_GAP_05: OPEN_UNTIL_EVIDENCE_AND_OWNER_REVIEW
HR_PERSISTENCE: FORBIDDEN
NEW_BACKEND: FORBIDDEN
RIS_EXTENSION: FORBIDDEN
EXTERNAL_AI: FORBIDDEN
AWS_OPERATIONS: FORBIDDEN
TERRAFORM_CHANGES: FORBIDDEN
PUSH: FORBIDDEN
PR_CREATION: FORBIDDEN
MERGE: FORBIDDEN
RELEASE: FORBIDDEN
TAG: FORBIDDEN
DEPLOYMENT: FORBIDDEN
```

## 3. Preservation and owner-review boundaries

- W1/W2 historical decisions and findings are not rewritten. W2 remains `APPROVED_WITH_RESIDUALS` (historical 18/2); W2 targeted correction remains `APPROVED_WITH_RESIDUALS`; W2 technical reassessment 19 supported / 1 partial.
- `W2-AC-18: PARTIAL`, `W2-A11Y-10: NOT_RUN`, manual screenreader not completed, W1 residuals, independent review not completed and production acceptance not granted remain open unless separately evidenced/decided.
- The original twelve product decisions remain 4 approved / 8 pending.
- No production acceptance or automatic Owner acceptance of W3/W4/W5 is inferred.

## 4. Checkpoint sequence

```text
CHECKPOINT 0 — this signed owner-decision registration (docs-only; before product changes)
CHECKPOINT 1 — W3 import + validation preview + W3 acceptance/evidence
CHECKPOINT 2 — W4 gated in-memory apply + conflict safety + roundtrip evidence
CHECKPOINT 3 — W5 integrated regression/security/browser acceptance + consolidated report
```

At every checkpoint, report actual SHA/tree, signature verification, exact tests/commands and results. Any unresolved security/contract gate blocks the affected scope and is reported concretely. Final product owner acceptance remains `PENDING_REVIEW`; production acceptance remains `NOT_GRANTED`.

**Status:** Five W3 Owner decisions registered `APPROVED` per explicit Owner directive. This record does not itself implement or verify W3/W4/W5.
