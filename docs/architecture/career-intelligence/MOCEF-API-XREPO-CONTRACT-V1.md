# MOCEF API & XRepo Contract v1

**Status:** Target contract design only. No HTTP endpoint is implemented in this mission.

## 1. Boundary

MOCEF is a local Markdown exchange format. It is **not** a new persistence layer and does not replace ApplicationV1 or RIS. Future implementation must use the existing jobsearch-side ApplicationV1 repository/BFF and existing RIS ApplicationV1 contract.

No MOCEF client calls RIS directly. No browser receives RIS partner credentials, tokens or consent internals.

## 2. Future jobsearch endpoints (not implemented)

| Method | Proposed path | Purpose | Auth/consent |
|---|---|---|---|
| `POST` | `/api/applications/exchange/preview` | parse, validate, diff, conflict/redaction preview | authenticated for RIS; session for guest; no AI |
| `POST` | `/api/applications/exchange/import` | apply explicit confirmed operations | existing ApplicationV1 auth; RIS writes require GRANTED |
| `GET` | `/api/applications/exchange/export` | create a selective MOCEF document | auth + selected scope; no tokens/CV bytes |
| `GET` | `/api/applications/exchange/schemas/:version` | immutable schema registry | public metadata; no data |

These are proposals. They are not part of the current API inventory and must not be assumed available.

### Request envelope

```json
{
  "document": "markdown text",
  "mode": "preview | apply",
  "applyMode": "all_or_nothing",
  "expectedPreviewHash": "sha256",
  "fieldSelection": ["job", "status", "followUp"],
  "confirmation": true
}
```

- `document` is bounded to 1 MiB; `fieldSelection` is allowlisted.
- `apply` requires a preview hash and explicit confirmation.
- No operation applies if any conflict, consent, owner or schema validation fails.
- Response: `{ data: { preview|result }, meta: { schemaVersion, requestId, operationCount, conflictCount } }` in the target contract style; exact HTTP envelope remains a future API-version decision.

### Error codes

`mocef_block_missing`, `mocef_block_ambiguous`, `mocef_json_invalid`, `mocef_schema_unsupported`, `mocef_operation_unsupported`, `mocef_expected_version_required`, `mocef_owner_forbidden`, `mocef_too_large`, `mocef_conflict`, `mocef_consent_required`, `mocef_preview_stale`, `mocef_unavailable`.
Errors are safe summaries; they do not include raw content, tokens, CV bytes or another user's data.

## 3. Existing ApplicationV1/BFF mapping

- Create/update/status/history/follow-up/cover-letter map to existing ApplicationV1 methods.
- `ownerId` is derived by the server from the verified identity.
- RIS application POST/PATCH requires the existing server-side `application-storage` consent preflight (GRANTED); GET/export/DELETE remain available after WITHDRAWN.
- No MOCEF delete operation; explicit ApplicationV1 deletion remains.
- No new RIS endpoint. No change to `ApplicationV1`, CV, search-profile or consent contracts.
- RIS partial support is explicit: single location/source string, no builder-CV reference, no proposed applicationDeadline, no bulk status-history import.

## 4. XRepo / RIS coordination

The MOCEF consumer contains only `target.storage` and opaque target IDs. If a future RIS upgrade adds applicationDeadline or richer history, it must be coordinated as a separate RIS/XRepo contract:

- no client-side RIS credential or direct RIS call;
- no new partner endpoint in this mission;
- additive versioning and migration proof required;
- the jobsearch BFF remains the sole egress;
- 2.8.0 existing consent/error behavior unchanged.

## 5. Versioning

- MOCEF `schemaVersion` is independent of the HTTP API version, package version and RIS schema version.
- A future `v1` HTTP preview/import contract can evolve without changing MOCEF v1.
- HTTP API changes follow the existing API versioning/deprecation policy and require separate owner approval.
- A schema v2 or operation semantic change requires an explicit compatibility note and migration plan.

## 6. Export scope

`template`, `changes_only`, `selected_fields`, `full_authorized`, `conflict_report`. Contact, CV content, notes and history are excluded unless explicitly selected. The server computes the final authorized projection; a file cannot widen its own scope.
