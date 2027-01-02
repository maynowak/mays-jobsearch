# MOCEF Import & Conflict Strategy v1

> **Implementation status note (Wave B, 2026-12-27):** This document is a retained MOCEF v1 design baseline from the original 2.8.0/2.9.0 architecture work; it does not mean the feature is unimplemented. MOCEF/1 parser, export, preview, session-only atomic import/apply, read-only portfolio comparison, Career Dashboard and Career Context are implemented and verified in production baseline `v2.17.5` / `5ad627e`. **Remote-MOCEF-Apply and all remote writes remain BLOCKED.** Normative rules and limitations below remain the design baseline and require separate review where current behavior differs. See [MOCEF implementation status](README.md).

## 1. Import stages

| Stage | Result | Side effects |
|---|---|---|
| Parse | JSON/block errors | none |
| Schema validate | field/type/version errors | none |
| Authorize | token/owner/consent scope | none |
| Preview | operations, targets, versions, diffs, redactions, unsupported | none |
| Dry-run apply | deterministic validation against current snapshot | none |
| Apply | explicit user confirmation | existing repository/BFF only |
| Re-export | canonical snapshot after apply | read-only |

No import stage calls an AI provider. AI only produces the Markdown before preview.

## 2. Conflict classes

| Code | Conflict | Resolution |
|---|---|---|
| `version_conflict` | `expectedVersion` != current | Re-export/rebase; do not overwrite |
| `target_missing` | target ID not found/owned | Owner review; no create-by-ID fallback |
| `target_storage_mismatch` | `session` vs `ris` mismatch | Explicit re-target after preview |
| `duplicate_operation_id` | same operation ID in file | Reject file |
| `idempotency_payload_conflict` | same ID, different payload | Reject operation |
| `unsupported_field` | proposed/RIS-unsupported field | Drop only with visible warning; never silent |
| `owner_forbidden` | ownerId/foreign target | Reject |
| `server_owned_field` | ID/version/status supplied to create | Reject |
| `consent_required` | RIS write without GRANTED | Fail closed before write |
| `limit_exceeded` | file/operation/text limit | Reject before provider/storage |
| `ambiguous_date` | deadline/follow-up/interview mixed | Reject/review; do not guess |

## 3. Conflict policy

- Default: **all-or-nothing** per import. Validate and preview every operation; if any target/version/consent conflict exists, no operation is applied.
- A future explicit `partial_apply: true` mode may apply independent operations, but it must list applied/skipped operations and never claim a full success.
- No automatic rebase, three-way merge, deletion or "last write wins".
- User-facing conflict report includes target ID, safe field path, expected/actual version, operationId and a safe reason; no raw notes, contact data or CV text.
- The AI may propose a rebased document only from a fresh authorized snapshot; the user must confirm.

## 4. Idempotency

- `operationId` is scoped to authenticated user + target + operation payload hash.
- Repeating the same operation/payload returns the prior result; changing payload under the same ID is an idempotency conflict.
- A create operation has no applicationId; retries must not create duplicates.
- Status/history/follow-up/cover-letter operations require expectedVersion; retries after a version bump must be treated as conflicts.

## 5. Mass import

- Maximum 100 operations; each operation has its own operationId and expectedVersion where required.
- Files are validated as a whole before any apply; per-record result is reported.
- The server may split into bounded repository calls, but must not create extra AI/provider calls.
- A partial network/consent/version failure does not authorize a retry with a new silent strategy.

## 6. Delete and send

MOCEF v1 deliberately has no delete, send, employer-submit or automatic status transition operation. Deletion remains an explicit authorized repository/BFF action; sending is always a human/employer action outside MOCEF. This is a safety feature, not an oversight.
