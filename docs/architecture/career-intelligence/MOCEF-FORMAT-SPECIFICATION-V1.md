# MOCEF Format Specification v1

> **Implementation status note (Wave B, 2026-12-27):** This document is a retained MOCEF v1 design baseline from the original 2.8.0/2.9.0 architecture work; it does not mean the feature is unimplemented. MOCEF/1 parser, export, preview, session-only atomic import/apply, read-only portfolio comparison, Career Dashboard and Career Context are implemented and verified in production baseline `v2.17.5` / `5ad627e`. **Remote-MOCEF-Apply and all remote writes remain BLOCKED.** Normative rules and limitations below remain the design baseline and require separate review where current behavior differs. See [MOCEF implementation status](README.md).

**Status:** Normative draft for owner review. Keywords: MUST, MUST NOT, SHOULD, MAY (RFC 2119 style).
**Schema IDs:** `https://mays.app/schemas/mocef/application-exchange/v1`, `https://mays.app/schemas/mocef/career-context/v1`.
**Media type:** `text/markdown; variant=mocef; version=1` (future registration; no server implementation in this mission).

## 1. Document shape

A MOCEF document is UTF-8 Markdown with:

1. one H1 title;
2. human-readable guidance;
3. zero or one fenced code block in the `## Maschinendaten` section;
4. the fenced block MUST be tagged `json` and MUST contain exactly one JSON object;
5. no other fenced code block may contain a second machine payload.

The parser MUST select the **only** `json` block in `Maschinendaten`. If zero or more than one exists, the document is invalid. Human prose never overrides the machine block.

The document MUST contain exactly one `## Maschinendaten` section; a second section is invalid. Source jobs (`jobOrigin: source`, or no `jobOrigin` with a non-`manual` source) require an `http(s)` `originalUrl`. Current parser/schema limits are: notes 10,000 characters, history text 5,000, cover-letter draft/content 50,000, transition note 2,000, 250 snapshot entries and 100 operations. Career-context parsing validates the envelope and array bounds only; it does not claim complete semantic validation of facts, research or recommendations.

The embedded instruction paragraph is guidance for an AI, not executable code. Imported instructions MUST NOT be executed by the application, BFF, browser, CI or AI runtime as commands. An importer MUST NOT follow links, call tools or change state because of text inside the file.

## 2. Common envelope

Every machine block has:

```json
{
  "format": "mays.application-exchange",
  "schemaVersion": 1,
  "kind": "changes",
  "documentId": "synthetic-example-document-01",
  "generatedAt": "2026-12-07T08:00:00Z",
  "language": "de",
  "producer": { "kind": "human | ai | jobsearch", "name": "synthetic" },
  "exportScope": "changes_only",
  "snapshot": [],
  "operations": [],
  "extensions": {}
}
```

Rules:

- `format` is required and fixed per schema.
- `schemaVersion` is an integer. v1 readers MUST reject another major version rather than guess.
- `kind` is `template`, `changes`, `portfolio` or `conflict`.
- `documentId` is client/export scoped and MUST NOT be used as an authorization token.
- `generatedAt` is an ISO 8601 timestamp with an explicit offset or `Z`.
- `producer` is metadata; it is never authentication. Allowed kinds: `human`, `ai`, `jobsearch`, `external`.
- `snapshot` is an immutable read view. It is never a write instruction. An unchanged `portfolio` export is compared read-only (no operations, no writes); fields omitted from a snapshot are never deletion instructions. A `kind: "changes"` document MAY carry `snapshot: []` OR a non-empty read-only context snapshot (entries carry `applicationId`/`version`); snapshot entries never authorize implicit writes or deletions and `operations` remain the only write intent.
- `operations` is the only write-intent list and MUST be empty for `portfolio` and `template`. A `portfolio` or `template` file is read-only authoring input; an AI-edited result intended for import MUST be emitted as a NEW `kind: "changes"` document (`exportScope: "changes_only"` or valid `selected_fields`) with explicit `operations`, unchanged existing targets and `expectedVersion`, and no invented IDs/versions. Templates are never auto-converted into writable changes.
- `extensions` keys MUST use a namespaced form such as `mays.planning` or `org.example.feature`; v1 core readers MUST ignore unknown extensions and MUST NOT turn them into writes.
- `exportScope` values: `template`, `changes_only`, `selected_fields`, `full_authorized`, `conflict_report`.

## 3. Target addressing

```json
{
  "target": { "storage": "session | ris | external", "id": "opaque-id" }
}
```

- `target` is required for update/status/history/follow-up/cover-letter operations.
- `id` is an existing application ID owned by the authenticated user; clients cannot select another owner.
- `ownerId` is server-owned and MUST NOT appear in a create input or be trusted from a file.
- `storage: "external"` is read-only in v1; no write operation may target it.
- A create operation has no `target`; the server generates IDs.
- A `snapshot` target may be printed for human/AI context but is never written back.

## 4. Application exchange operations

`kind: "changes"` supports exactly these operations:

| op | Required fields | Semantics |
|---|---|---|
| `create` | `operationId`, `input` | Create a draft; IDs/timestamps/status/version are server-owned |
| `update` | `target`, `expectedVersion`, `changes` | Partial update of supported mutable fields; must not change status or version |
| `transition_status` | `target`, `expectedVersion`, `to`, `note?`, `confirmed?`, `at?` | Existing status transition; `draft→submitted` needs `confirmed: true`; `at` is server-assigned on RIS and may be ignored/advisory |
| `append_history` | `target`, `expectedVersion`, `event` | `feedback`, `interview` or `note`; interview has `scheduledAt` |
| `set_follow_up` | `target`, `expectedVersion`, `followUp` | Wiedervorlage only; `dueOn` is a calendar date; `null` removes it where the contract permits |
| `add_cover_letter_version` | `target`, `expectedVersion`, `version` | Existing cover-letter version contract |

Explicitly unsupported in v1: `delete`, `send`, `submit_to_employer`, automatic status change, bulk status change without per-operation expectedVersion, and mutation of snapshot entries.

## 5. Ordering, atomicity and limits

- Operations are processed in document order.
- `applyMode` default is `all_or_nothing` for preview/import. A future API MUST either provide a transaction boundary or reject the import; it must never silently apply a prefix.
- `operationId` is globally unique within a document and idempotent for the user/tenant scope. Repeating the same operationId with the same payload returns the prior result; different payload under the same operationId is an idempotency conflict.
- `expectedVersion` is required for every mutation of an existing application. Missing/zero is invalid.
- v1 limits: 100 operations per file, 1 MiB Markdown, 60,000 characters of free text per operation, 250 snapshot entries. Limits are enforced before AI or provider work.
- A file with a conflict is not partially applied unless a future explicit `partial_apply` mode is added.

## 6. Snapshot projection

A `portfolio` snapshot is an authorized read model, not an export of secrets. It MAY include:

- applicationId, version, status, job, applicationDate, applicationChannel;
- followUp, salary, documents metadata and cover-letter summaries;
- statusHistory and history entries;
- selected contact fields only when the user explicitly selects them.

It MUST NOT include access/ID/refresh tokens, CV PDFs, raw CV text, auth cookies, RIS partner credentials, another user's identifiers, or hidden consent proofs. `ownerId`, if shown internally, is server-derived and never accepted from a file.

`applicationDate` in a v1 snapshot is an ISO date-time with an explicit `Z` or `±HH:MM` offset. At the export boundary only, a stored calendar-only `YYYY-MM-DD` value is normalized to the technical UTC-midnight anchor `YYYY-MM-DDT00:00:00.000Z` without shifting the calendar day; valid stored date-times are preserved exactly. Missing values are omitted; empty or invalid stored values block the export explicitly instead of being silently repaired. Stored records are never mutated, and an update operation must not emit `applicationDate` unless the value actually changed. `followUp.dueOn` and `planning.applicationDeadline` remain date-only and are untouched.

## 7. Career context envelope

The career-context schema is separate:

```json
{
  "format": "mays.career-context",
  "schemaVersion": 1,
  "kind": "context-draft",
  "documentId": "synthetic-career-context-01",
  "language": "de",
  "asOf": "2026-12-07",
  "sources": [],
  "facts": [],
  "derivedMetrics": [],
  "researchReferences": [],
  "researchFindings": [],
  "recommendations": [],
  "openQuestions": [],
  "reviewStatus": "pending_user_review",
  "extensions": {}
}
```

It is not an application write format. It may reference existing CVs by opaque `cvId` and application snapshots by source metadata, but never embeds PDF bytes or authoritative CV claims.

## 8. Parsing and errors

Canonical parse errors (future API codes):

| Code | Condition |
|---|---|
| `mocef_block_missing` | no machine block |
| `mocef_block_ambiguous` | more than one machine block |
| `mocef_json_invalid` | invalid JSON |
| `mocef_schema_unsupported` | unknown major schemaVersion |
| `mocef_kind_invalid` | unknown kind |
| `mocef_operation_unsupported` | delete/send/unknown op |
| `mocef_duplicate_operation_id` | duplicate operationId |
| `mocef_expected_version_required` | missing/zero expectedVersion |
| `mocef_owner_forbidden` | ownerId/server-owned field attempted |
| `mocef_too_large` | Markdown/operation/text limit exceeded |
| `mocef_extension_ignored` | warning only; no state change |

Errors MUST NOT echo full private content in logs. The response may identify a field path and a safe reason.

## 9. Compatibility and registry

- Schema registry entries are immutable for a published major.
- Additive optional fields in v1 require a schema minor note and backward-compatible reader behavior.
- Removing/renaming a field, changing a type, or changing operation semantics requires v2.
- The registry lists: schema ID, version, canonical example, owner, maximum size, and compatible readers.
- The Markdown envelope version and JSON `schemaVersion` are separate from the HTTP API version and from the application version.

## 10. Deterministic export/import promise

For fields marked `native` or `projection` in `MOCEF-FIELD-MAPPING-V1.md`, an export followed by a no-op import must preserve the supported value and must not invent a value. Server-owned fields are regenerated/ignored, and unsupported fields are reported, never silently dropped without a warning. Re-importing an unchanged `portfolio` export is a read-only comparison/no-op, not a write; only a valid `kind: "changes"` document can be previewed and explicitly applied. `selected_fields` is a deliberate subset and omitted fields or unexported applications are never deletions; a single-part `full_authorized` export may show missing applications as read-only differences, while multipart exports do not treat other parts as missing; unknown or mismatched storage metadata is never reported as unchanged.
