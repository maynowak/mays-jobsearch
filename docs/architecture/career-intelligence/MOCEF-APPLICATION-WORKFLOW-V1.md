# MOCEF Application Workflow v1 — 2.14.0 Scope

- **Status:** historical owner-approved architecture correction for the 2.14.0 scope. MOCEF exchange is implemented and verified in production baseline `v2.17.5` (`5ad627e`, 2026-12-27), but **all MOCEF remote writes/apply remain blocked**. Session import/apply is available; the remote sequential workflow described below is not enabled.
- **Product version:** originally a 2.14.0 planned candidate; current verified production baseline is 2.17.5.
- **Purpose:** orchestrate existing application create/edit services instead of introducing a RIS batch API.

## 1. Owner decision

MOCEF imports become a controlled sequential application workflow. The workflow uses the existing application forms, domain validation, repository/BFF storage, authentication, ownership, GRANTED application-storage consent and `expectedVersion` checks. It does not add a new RIS batch contract, change RIS internals, or depend on the RIS upgrade pipeline.

The original 2.9.0 restriction was explicit: **all MOCEF remote write operations are blocked in 2.9.0**. Authorized RIS export and session import remained available. In the verified 2.17.5 baseline, **Remote-MOCEF-Apply remains blocked**; the design below is an architecture record for a separately gated future path, not an enabled production capability. The restriction is not a statement that RIS integration is unable to support individual writes.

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

> **Current boundary (verified 2.17.5):** These are design rules for a separately authorized future remote path. Remote-MOCEF-Apply is `BLOCKED`, no remote batch API is enabled, and authorized RIS export plus session import remain the available paths.

- Use existing authenticated RIS BFF operations only.
- Re-check owner, consent and `expectedVersion` before each write.
- Use the idempotency behavior of the actual API contract; do not invent new guarantees.
- Mark unsupported fields or operations as `CONFLICT`/`SKIPPED`, never silently drop them.
- The RIS path is **not atomic**. Session `runBatch` all-or-nothing remains limited to the in-memory session repository.
- No new RIS batch API, no AWS/Terraform/Cognito mutation, no RIS upgrade work.

## 6. Compatibility and release status

Session-only import/apply and the remote-write block continue as governance boundaries in the verified 2.17.5 baseline. This document remains a historical 2.14.0 architecture record for the controlled sequential workflow; it does not enable remote writes. The remote target contract and Remote-MOCEF-Apply remain `PLANNED` / `BLOCKED` and require separate owner, security and privacy approval. MOCEF schema conformance and release evidence are recorded in [the MOCEF overview](README.md) and the [2.17.5 release report](../../reports/REL-2026-12-24-2-17-5-RELEASE-CANDIDATE.md).
