# MOCEF Application Workflow v1 — 2.14.0 Scope (planned candidate)

- **Status:** owner-approved architecture correction; implementation starts after 2.9.0.
- **Product version:** 2.14.0 planned candidate (not part of 2.9.0; 2.13.0 is the planned SEO pilot; 2.12.0 was Public Product Pages & SEO).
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

2.9.0 stays session-only and keeps remote writes blocked. The workflow is built as an independent module and remains a non-binding 2.14.0 candidate until its own architecture, security and acceptance gates are passed. The existing 2.9.0 schema remains draft-for-review until full contract conformance is demonstrated.
