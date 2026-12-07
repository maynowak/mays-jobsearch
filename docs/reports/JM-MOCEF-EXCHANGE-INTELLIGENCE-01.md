# JM-MOCEF-EXCHANGE-INTELLIGENCE-01 — Implementation & Acceptance

- **Status:** MINOR candidate implemented; Draft PR pending; no main merge, tag or deployment.
- **Base:** `994e5881a8eaf722ede41e223346f95bcfcfde44` (2.8.0 production) + adopted architecture `8892a26873779d84c557aecf229268c6b0716ef5`.
- **Implementation checkpoint:** `2aea1c623e065d8734b14814f564082273179d8d`
- **Target version:** 2.9.0 (MINOR).
- **Branch:** `feature/jm-mocef-exchange-intelligence-01`.

## 1. Architecture adoption

The verified MOCEF architecture was adopted onto this branch. Four implementation decisions are fixed in the contract:

1. **Atomicity:** only the existing in-memory session repository provides a rollback-capable batch boundary (`runBatch`). It runs the callback against a private clone under an exclusive queue; a failure discards the clone and never restores or overwrites independent state. RIS has no claimed mass-import transaction.
2. **Snapshot identity:** snapshots use `applicationId`/version for remote and `localId`/version for session; target storage must match the active repository. `ownerId` is never accepted.
3. **Idempotency:** create keys bind `documentId + operationId + SHA-256(canonical payload)`. Reused operation IDs with a different payload therefore cannot return or overwrite another application. Repeated same-payload create is repository-idempotent within the same batch; cross-batch repeats are blocked earlier as duplicate jobs. No durable guarantee is claimed for ephemeral session data.
4. **Planning:** `applicationDeadline` is a namespaced planning extension, visibly non-persisted; `followUp.dueOn` remains the Wiedervorlage and interview `scheduledAt` remains an appointment.

## 2. Implemented modules

- `src/lib/mocef/parser.ts`: BOM/CRLF, one Maschinendaten section, one JSON fence, strict JSON duplicate-key/depth/trailing-data rejection, size/operation/snapshot limits, domain validation.
- `src/lib/mocef/json.ts`: strict JSON parser with duplicate keys, depth and trailing-data checks.
- `src/lib/mocef/serializer.ts`: canonical/stable serialization and document IDs.
- `src/lib/mocef/export.ts`: full repository pagination, selected/summary/full exports, privacy selection, 250-entry/1-MiB-safe segmentation, template and changes-template.
- `src/lib/mocef/preview.ts`: READY→PARSE→VALIDATE→MAP→AUTHORIZE→DIFF→PREVIEW; new/update/unchanged/duplicate/version/storage/unsupported/confirmation/blocked categories; session preview/apply; RIS blocked.
- `src/components/MocefExchangeWorkspace.tsx`: export/import panel, file/drop/paste, preview filters/diff, explicit confirmation, responsive UI.
- `src/components/MocefHelpDialog.tsx`: explicit help modal, responsive image, fullscreen, keyboard/Escape, meaningful alt text.
- `src/components/ApplicationsSection.tsx`: isolated workspace integration without expanding the application component into a monolith.
- `src/lib/applications/sessionRepository.ts`: rollback-capable session batch boundary.
- Asset: unchanged original `docs/assets/mocef/mocef-career-intelligence-overview.png`; optimized `public/images/mocef/mocef-career-intelligence-overview.webp`; provenance in `docs/assets/mocef/README.md`.

## 3. Capability matrix

| Capability | Session | RIS |
|---|---|---|
| Export selected/full/summary | YES | YES (authorized list/export, no secrets) |
| Template / changes template | YES | YES (no write) |
| Preview changes | YES | YES (read-only preview) |
| create | YES (atomic batch) | BLOCKED |
| update | YES (expectedVersion) | BLOCKED for mass import; individual BFF only |
| transition_status | YES (explicit UI confirmation) | BLOCKED for mass import |
| append_history | YES | BLOCKED for mass import |
| set_follow_up | YES | BLOCKED for mass import |
| add_cover_letter_version | YES | BLOCKED for mass import |
| delete/send | NO | NO |
| applicationDeadline | planning-only, not persisted | not supported |
| builder-CV reference | display/reference only | RIS rejects |

## 4. Test evidence

- Focused MOCEF parser/export/preview/apply tests: PASS (including payload-scoped idempotency, multi-operation preview/apply, atomic rollback/invalidation and privacy defaults).
- UI help/workspace test: PASS.
- Full suite after A1–A4 hardening: 2742 passed, 5 skipped.
- Browser screenshots:
  - `docs/reports/assets/JM-MOCEF-EXCHANGE-01/desktop-1440-workspace.png`
  - `docs/reports/assets/JM-MOCEF-EXCHANGE-01/desktop-1440-help.png`
  - `docs/reports/assets/JM-MOCEF-EXCHANGE-01/mobile-390-workspace.png`
  - `docs/reports/assets/JM-MOCEF-EXCHANGE-01/mobile-390-help.png`
- Image help is opened only by explicit action; no automatic AI/provider call.

## 5. Review hardening

An independent read-only review found a P1 create-idempotency defect: a reused operationId could return an existing application and overwrite it with another document’s fields. The fix binds the idempotency key to document, operation and canonical payload hash, with a regression test. The same review pass also added preview domain validation, sequential same-target preview state, session-invalidation-safe rollback, follow-up-note privacy gating and parser limits. The prior P1 was closed. The subsequent A1–A4 review found one major UI regression: an invalidated in-flight preview could leave the busy lock set; this was fixed with a preview-run counter and an in-flight regression test. Final re-review is the last gate before merge; residual minor limits are listed below.

## 6. Final hardening (A1–A4)

- Session `runBatch` now isolates writes in a private clone under an exclusive queue: callers never see partial imports, ordinary writes wait, failed batches do not overwrite independent writes, and successful callbacks are discarded after invalidation/generation change.
- The preview fingerprint is recomputed inside the transaction boundary; UI previews are invalidated by Markdown, repository, storage, session/application changes and late async results.
- Preview before/after uses the real domain functions for documents, follow-up, transitions, history and cover-letter versions, including multiple operations on one target.
- Parser/schema limits were aligned for notes, history text, cover-letter content and transition notes; multiple Maschinendaten sections are rejected; all templates/examples are parsed in tests.
- Export checks serialized Markdown size, carries a stable `mays.exchange` group/storage context for both segmented and single-part exports, and has a summary test.
- Help dialog now traps Tab and restores focus to the trigger; 2.9.0 communicates that all remote writes are blocked while RIS export/session import remain available.

## 7. Help asset

The “Hey, guck mal!” infographic is documented as an **AI-generated product illustration**. The image distinguishes current MOCEF exchange from roadmap dashboard/career-context panels. It is linked from the architecture README, AI Collaboration Guide, user guide and 2.9.0 release notes. No real person, account, CV, contact or secret is represented.

## 8. Open items / limits

- RIS remote writes are explicitly blocked in 2.9.0 as a temporary release boundary; this is not a permanent RIS capability claim. Authorized RIS export remains available.
- The owner-approved sequential Application Workflow is separated into 2.10.0 (`MOCEF-APPLICATION-WORKFLOW-V1.md`) and will orchestrate existing forms/domain/BFF single-item services; it is not atomic and adds no RIS batch API.
- MOCEF schemas remain `draft-for-review` until this implementation acceptance and owner review.
- Career Context is contract/parser/template only; no knowledge management UI or persistent career database.
- Dashboard and career context are not implemented in 2.9.0; workflow, dashboard and context remain roadmap.
- Career-context parsing is envelope/array-bound only; semantic fact/research validation is not claimed complete.
- Live Cognito/RIS acceptance, live AI quality and WebKit/iOS remain PENDING/BLOCKED according to existing evidence.
- No new serverless function, AI provider, infrastructure, AWS/Terraform/Cognito mutation or extra billing.
- No main merge, tag or production deployment without owner release approval.
