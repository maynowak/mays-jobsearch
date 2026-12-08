# MOCEF Application Workflow v1 — 2.12.0 Provisional Scope

- **Status:** architecture reconciliation and implementation candidate; 2.12.0 is provisional and depends on the 2.11.0 SEO release.
- **Product version:** 2.12.0 PROVISIONAL (not part of 2.9.0/2.10.x).
- **Purpose:** orchestrate existing application create/edit services instead of introducing a RIS batch API.

## 1. Owner decision

MOCEF imports become a controlled sequential application workflow. The workflow uses the existing application forms, domain validation, repository/BFF storage, authentication, ownership, GRANTED application-storage consent and `expectedVersion` checks. It does not add a new RIS batch contract, change RIS internals, or depend on the RIS upgrade pipeline.

The 2.9.0 restriction is explicit and temporary: **all MOCEF remote write operations are blocked in 2.9.0**. Authorized RIS export and session import remain available. The restriction is not a statement that RIS integration is unable to support individual writes.

## 2. Flow

1. Parse and validate the complete Markdown file.
2. Build the import preview.
3. Identify new applications and existing records.
4. Obtain explicit user confirmation for the planned operations.
5. Create the application queue.
6. Use the existing create/edit workflow per application.
7. Populate existing form fields in a structured way.
8. Run the existing domain validation.
9. Persist through the existing repository/BFF storage logic.
10. Verify the actual repository result.
11. Continue with the next application.

No UI click simulation is used. The workflow calls the same services as manual editing.

## 3. Modes

| Mode | Behavior |
|---|---|
| `REVIEW_STEP_BY_STEP` | Opens each application for review, pre-fills fields, requires per-application confirmation, then continues. |
| `CONFIRMED_SEQUENTIAL` | After full preview and explicit overall confirmation, executes compatible individual operations sequentially. |

## 4. Queue states

`PENDING → REVIEW_REQUIRED → PROCESSING → COMPLETED` with terminal/blocking states `CONFLICT`, `FAILED`, `SKIPPED`, `PAUSED`.

- Progress is shown as, for example: **Application 7 of 20 — 6 successfully saved.**
- Pause, cancel and safe resume are supported.
- Successful confirmed operations are not automatically reversed.
- Completed operations are not executed again.
- An uncertain write result requires reading the actual repository state before retrying.

## 5. RIS rules

- Use existing authenticated RIS BFF operations only.
- Re-check owner, consent and `expectedVersion` before each write.
- Use the idempotency behavior of the actual API contract; do not invent new guarantees.
- Mark unsupported fields or operations as `CONFLICT`/`SKIPPED`, never silently drop them.
- The RIS path is **not atomic**. Session `runBatch` all-or-nothing remains limited to the in-memory session repository.
- No new RIS batch API, no AWS/Terraform/Cognito mutation, no RIS upgrade work.

## 6. Compatibility and release

2.9.0 stays session-only and keeps remote writes blocked. The workflow is built as an independent module and targeted as 2.12.0 PROVISIONAL after its own architecture, security and acceptance gates. It must not become a final release candidate before SEO 2.11.0 is released and integrated into Main. The existing 2.9.0 schema remains draft-for-review until full contract conformance is demonstrated.


## 7. Implementation candidate — 01A

- `src/lib/applications/workflow/engine.ts` implements a storage-neutral queue over the existing `ApplicationRepository`.
- Queue operations are deterministic and single-writer; `expectedVersion` is rechecked before every mutation.
- `REVIEW_STEP_BY_STEP` is integrated with the existing `NewApplicationForm` and `ApplicationEditForm`; saving remains explicit and the repository result is read back before advancing.
- `CONFIRMED_SEQUENTIAL` uses the same repository operations without a new RIS batch API.
- Session `runBatch` remains all-or-nothing and is not used as the RIS contract. RIS is sequential and non-atomic.
- The engine marks uncertain writes as `WRITE_OUTCOME_UNKNOWN`; `findByJob` alone does not prove a successful create.
- Workflow state is in memory only. Reload recovery is not claimed; no sensitive workflow data is written to localStorage/IndexedDB.
- Known limitation: step-by-step form integration currently covers a single create or update operation. Other supported operations use the controlled workflow executor and are visibly marked.
