# D4/D5/D6 Application Handoff — Contract Gap Analysis and Implementation Notes

**Workstream:** WG-D, W08 (JM-JOB-SEARCH-EXPERIENCE-01)
**Branch:** `feature/jm-job-search-experience-01` (base `d033efb7`)
**Status:** implementation is reuse-only; no new application store, persistence or letter store; no backend/API/RIS changes.

## Summary

| Item | Status | Notes |
|---|---|---|
| D4 — "Als beworben eintragen" (session mode) | **DONE** | Explicit confirmation + application date, `findByJob` duplicate check, `create` with `apply:<jobId>`, optional confirmed transition to `submitted`; guest has no action; failure/unavailable duplicate check fails closed. |
| D4 — durable job description | **PARTIAL / BLOCKED** | `ApplicationV1` has no description field. Not stored in any foreign field. Extension proposal below requires owner approval. In-session letter context continues to use the existing job object only. |
| D4 — remote mode unsupported combinations | **DONE (clear UX, fail closed)** | UI/handler preflight rejects multiple/empty locations, multiple/empty sources, manual jobs and missing URL with existing `applications.migration.reasons.*` copy before any repository write. RIS mapping remains lossy for multi-value jobs; durable support is an owner/RIS decision. |
| D4 — server-side duplicate guarantee | **BLOCKED (contract gap)** | Client-side `findByJob` + idempotency key is **not** server-side idempotency/unique enforcement. BFF/RIS guarantee missing/unverified. |
| D5 — cover letter adoption (session mode) | **DONE** | Existing `handleAdoptLetterAsApplication` / `adoptCoverLetter` path reused; exact `jobId` match; status stays `draft`; existing versions preserved and an explicit new version is appended. |
| D5 — remote attach-to-existing / attach cover letter | **BLOCKED (contract gap)** | BFF has `action=cover-letter`, but the client adapter intentionally exposes `not_supported` and the BFF response does not return the updated `ApplicationV1`. |
| D6 — status badge in job search | **DONE** | Badge/open/refresh from repository-derived map. Unavailable read renders "Bewerbungsstatus unbekannt" (unknown), never "not applied". Successful saves update shared state only after confirmed repository results; failed saves keep the previous map state. |

## Scope / verification boundary

- This repository was inspected only. No RIS repository, AWS/Cognito resource or RIS internals were read or modified.
- No `repos/` directory with an RIS checkout exists in this worktree, and the repository `AGENTS.md` forbids inspecting the external Mays-RIS repository. Any statement about RIS-side uniqueness/idempotency behavior below is therefore **UNKNOWN / UNVERIFIED** and must be confirmed by RIS under a separate mandate.

---

## Gap 1 — No durable job description in `ApplicationV1`

### Evidence

- Contract shape: `docs/contracts/JOBMATCHER-APPLICATION-MANAGEMENT-V1.md:53-72,77-86` and `src/lib/applications/contractTypes.ts:29-40,131-153` — `ApplicationJobReferenceV1` only has `jobId`, `title`, `companyName`, `location`, `source`, `originalUrl`, `jobOrigin`.
- Strict runtime validation rejects unknown fields: `src/lib/applications/applicationValidation.ts:50-54` (`assertKeys`) and `:115-142` (`validateJob`); same strictness in `validateApplicationV1` (`:305-329`).
- JSON Schema: `docs/contracts/schemas/JOBMATCHER-APPLICATION-V1.schema.json:17-45` — `additionalProperties: false`.
- RIS mapping: `api/_lib/ris/map.mjs:64-82` (`toRisJob` maps jobId/source/title/company/location/url only) and `api/_lib/ris/applicationsHandler.mjs:246-249` (create maps `body` through `toRisCreate`).
- Export/import fixtures: `docs/contracts/fixtures/application-v1/*.json` and `application.export.json` contain no description field.

### Decision taken in this task

- **Do not** store a description in `notes`, `title`, or any other foreign field. Draft creation from search results sends `coverLetter: ""` and only the supported job reference fields.
- In-session cover-letter generation continues to use the existing `Job` object (including its description) from the search result; nothing new is persisted.

### Minimal backwards-compatible extension proposal (owner decision pending)

- Add **optional** `jobDescription?: string` to `ApplicationJobReferenceV1` (plain/normalized text, `maxLength` 50,000 — aligned with cover-letter text limits). Absence means legacy behavior; no migration needed for existing records.
- Update in one coordinated contract change:
  1. `contractTypes.ts`: optional field on `ApplicationJobReferenceV1` / create input.
  2. `applicationValidation.ts`: allow and validate `job.jobDescription` (string, optional, max 50,000, reject control/NULL only if policy requires).
  3. JSON Schema `JobReference.properties.jobDescription` + fixtures (one record with description, one legacy without).
  4. `docs/contracts/MAYS-RIS-APPLICATION-PERSISTENCE-HANDOFF-V1.md`: RIS must map the optional field losslessly for source and manual jobs; include it in `GET`, list, export and (if defined) import.
  5. `api/_lib/ris/map.mjs`: `toRisJob` / `fromRisJob` mapping; backend-owned change (not done here).
  6. Consent/identity boundaries: the existing `application-storage` consent text (`src/lib/applicationStorageConsent.ts:63-75`) currently enumerates `jobId, Titel, Unternehmen, Ort, Quelle und URL`; adding a stored job description requires an explicit consented text/notice version bump and RIS mapping approval (candidate text is still `DRAFT`).
  7. Retention/deletion: description follows the owning application's retention/export/deletion lifecycle; no separate copy, no logs, no AI prompt retention.
- Status: **PARTIAL / BLOCKED on owner + RIS contract decision**. D4/D5 remain fully usable without storing the description.

---

## Gap 2 — Remote bridge `not_supported` for attaching/updating cover letters

### Evidence

- Client bridge:
  - `src/lib/applications/remoteSessionRepository.ts:188-204` — `addHistory`, `addCoverLetterVersion` and `adoptCoverLetter` throw `not_supported`.
  - `src/lib/applications/risRemoteRepository.ts:337-343` — `addCoverLetterVersion` throws "RIS cover-letter responses are not part of the 01C adapter contract".
  - Existing tests intentionally lock this behavior: `src/lib/applications/remoteSessionRepository.test.ts:125-143`.
- BFF endpoint **does exist**:
  - `api/_lib/ris/applicationsHandler.mjs:180-184` allows `POST` with `action=cover-letter`.
  - `api/_lib/ris/applicationsHandler.mjs:232-238` validates `body.version` + `expectedVersion` (`api/_lib/ris/map.mjs:191-196`) and forwards to `.../cover-letter-versions` (path allowlisted in `api/_lib/ris/client.mjs:1`).
  - Response is `201 { version: data?.version ?? null }` (`applicationsHandler.mjs:237`), **not** `{ application: ApplicationV1 }`.
- Existing contracts only specify the endpoint purpose, not the response envelope or atomic "adopt" semantics:
  - `docs/contracts/JOBMATCHER-APPLICATION-MANAGEMENT-V1.md:220` (`POST .../cover-letter-versions` — append an explicit letter version).
  - `docs/contracts/MAYS-RIS-APPLICATION-PERSISTENCE-HANDOFF-V1.md:66,100-109` (version binding to `jobId`, explicit action, no invisible auto-versioning).

### Finding

Wiring the client adapter is **not** a clearly bounded fix within the current contract:

1. The BFF returns only `{ version }`, while the `ApplicationPersistencePort` / remote adapter expects a full `ApplicationV1` (all other mutating endpoints return `{ application }`). A client implementation would need a second `GET` or a response-shape change.
2. `adoptCoverLetter` means "update `documents.coverLetterDraft` **and** append the new version atomically with optimistic concurrency". The BFF exposes `PATCH` (documents) and `POST action=cover-letter` as two separate writes; no single versioned/atomic adopt operation is defined.
3. Changing the adapter would contradict the locked tests above and requires a backend response change (`api/**` is out of scope for this task).

### Minimal proposal (contract change required)

- Define the response of `POST .../cover-letter-versions` (and/or BFF `action=cover-letter`) as the updated `{ application: ApplicationV1 }` (or explicitly document the `{ version }` shape and a required read-after-write).
- Decide whether "adopt cover letter into existing application" is one atomic versioned operation that updates `coverLetterDraft` + appends a version, or two explicit operations with documented partial-failure semantics.
- Then wire `risRemoteRepository.addCoverLetterVersion` + `remoteSessionRepository.adoptCoverLetter` within that contract; keep exact `jobId` validation and no status change.
- Until then: remote existing-application adoption/adoption of new letter versions remains **BLOCKED** (`not_supported`). Session-mode D5 is complete.

---

## Gap 3 — RIS mapping limits (one source / one location, builder CV)

### Evidence

- `api/_lib/ris/map.mjs:25-40` (`singleValue`) rejects empty or multiple values.
- `api/_lib/ris/map.mjs:64-82` (`toRisJob`): source jobs require exactly one `source` and one `location`; only `jobOrigin: "manual"` may omit location (`optionalSingleValue`, `:42-51`). Manual source must be `"manual"`; URL must be http(s) (`:53-62`).
- `api/_lib/ris/map.mjs:102-127` (`toRisDocuments`): `cvReference.cvSource === "builder"` is rejected with `builder_cv_unsupported`.
- Reverse mapping is lossy by construction: `api/_lib/ris/map.mjs:208-219` reconstructs single-element arrays for `location` and `source`.
- BFF tests confirm fail-closed rejection before calling RIS: `tests/api/ris-applications.test.mjs` (empty/multiple location, builder CV; e.g. lines ~295-360).
- Existing compatibility reason vocabulary: `src/lib/applications/applicationMigration.ts:46-67` and `src/i18n.tsx` `applications.migration.reasons.*`.

### Handling implemented in this task

- D4 `applyJobToApplicationRepository` (`src/App.tsx`, exported helper) runs `remoteReferenceCompatibilityProblem` **before** any duplicate lookup/create when `storageMode === "remote"`:
  - manual job/source → `manual_job_unsupported`
  - source count ≠ 1 → `source_not_single`
  - location empty → `location_empty` (new i18n key)
  - location count > 1 → `location_not_single`
  - missing original URL → `missing_original_url`
- The confirmation dialog shows these reasons with existing DE/EN copy and no repository write occurs (no partial write).
- D5 remote adoption preflights builder-CV references (`builder_cv_unsupported`) and a missing storage consent (`storage_consent_required`) before repository access; legacy RIS-side 422 validation still fails closed.
- Session-mode application management continues to support the full `ApplicationJobReferenceV1`/array/builder-CV shape.

### Remaining contract decision

- If durable remote storage must preserve multiple locations/sources or builder-CV references losslessly, RIS must extend its mapping/contract (multi-value or lossless representation) and consent text must cover it. Until then remote creation of such combinations is clearly rejected by UX and by BFF validation, with **no partial writes**. Status: **DONE for UX/fail-closed handling; durable multi-value/builder-CV support OPEN (owner/RIS decision)**.

---

## Gap 4 — No server-side `jobId` duplicate check / idempotency guarantee

### Evidence

- BFF create path (`api/_lib/ris/applicationsHandler.mjs:242-249`) only forwards `Idempotency-Key` (header or body `idempotencyKey`) into `toRisCreate` (`api/_lib/ris/map.mjs:141-145`). It performs **no** lookup by owner/jobId and no uniqueness check.
- `GET /api/ris/applications` exists for list/read (`applicationsHandler.mjs:197-213`) and the client `findByJob` paginates pages (`remoteSessionRepository.ts:142-155`, max 5 pages) — but that is a client-side check.
- Session repository duplicate protection is client-side in-memory only: `src/lib/applications/sessionRepository.ts:158-171` uses an idempotency map + `job.jobId` uniqueness (`idempotency_conflict`); terminal-status applications also block create (documented discovery blocker).
- Contracts leave server duplicate/idempotency semantics open:
  - `docs/contracts/MAYS-RIS-APPLICATION-PERSISTENCE-HANDOFF-V1.md:79-80` ("create should be idempotent for a client idempotency key"), `:130-143` (error contract), `:163-164` (duplicate detection by `jobId` + owner + active application must be defined), `:209` (idempotency key handling open).
  - `docs/contracts/JOBMATCHER-APPLICATION-MANAGEMENT-V1.md:298-309` (backend idempotency/conditional writes listed as open decision).
- RIS behavior at the same `jobId` (owner-scoped unique constraint? idempotency key response? terminal-status handling?) is **UNKNOWN / UNVERIFIED** (RIS not inspected).

### Why this matters

The implemented client protection is **not** server-side idempotency:

- Two tabs/devices/users with the same account can both pass `findByJob` before either create completes.
- Different idempotency keys for the same job (`apply:<jobId>` vs `adopt:<jobId>` vs `manual-draft:<jobId>` vs another client's key) do not collide unless RIS enforces uniqueness by `(ownerId, jobId)`.
- Reusing the same key with a different payload can yield `IDEMPOTENCY_PAYLOAD_CONFLICT`/`idempotency_conflict` (mapped to `409 idempotency_conflict` in `api/_lib/ris/applicationsHandler.mjs:102-104`), which the client handles by re-reading and opening existing — but only if RIS actually returns that conflict.

### Minimal proposal (server-side guarantee required)

- RIS/BFF must guarantee an owner-scoped uniqueness/idempotency rule for `POST /applications` on `(ownerId, job.jobId)` (and define active vs terminal statuses):
  - either return the existing application for the same idempotency key *and* reject a different key/same `jobId` with a documented `409` code (e.g. `idempotency_conflict` / `job_application_exists`) including the existing `applicationId`, or
  - make create idempotent on `(ownerId, jobId)` and return the canonical existing resource.
- Define whether a terminal (`rejected`/`withdrawn`) application blocks a new application for the same job (product decision; session repo currently blocks).
- Expose the conflict code through the BFF error mapping and the client adapter (already maps `idempotency_conflict`; add explicit mapping if a new code is introduced).
- Until confirmed, D4 duplicate protection remains best-effort client-side (with fail-closed check and conflict re-read) and server-side uniqueness is **BLOCKED/UNKNOWN**.

---

## What needs an owner decision

1. Approve or reject optional `ApplicationJobReferenceV1.jobDescription` extension (including consent-text/notice versioning and RIS mapping changes) — otherwise description remains session-only/in-memory for letter generation.
2. Approve the cover-letter endpoint response/atomic-adopt contract and backend change needed to unblock remote D5; confirm whether `adopt` updates draft + version atomically.
3. Confirm whether RIS mapping should ever support multiple locations/sources and builder-CV references, or remains a documented permanent limitation with UX rejection.
4. Confirm RIS-server-side duplicate/idempotency semantics for `(ownerId, jobId)` and terminal-status behavior; update contract + backend accordingly.
5. Confirm whether remote writes remain gated on `GRANTED application-storage` consent (existing BFF behavior) and whether the consent text must be extended if Gap 1 is approved.

## Tests added

`src/jobApplicationHandoff.test.tsx` (describe `JOB_APPLICATION_HANDOFF_CONTRACT — ...`): D4 reference/build/create/date/idempotency/submitted transition/duplicate/idempotency_conflict/re-read/fail-closed duplicate check/guest/invalid date/remote unsupported combos/transition failure; D5 adoption without status change + exact jobId + version preservation; D6 badges/open/unknown status/guest/dialog confirmation/failure/invalid date/refresh + App integration for add → badge → open → status refresh from applications and guest no-action.
