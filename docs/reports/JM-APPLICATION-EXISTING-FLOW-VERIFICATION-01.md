# JM-APPLICATION-EXISTING-FLOW-VERIFICATION-01 — Existing Application Flow Verification and D4/D5/D6 Reuse

**Task ID:** WG-D, W09 · JM-JOB-SEARCH-EXPERIENCE-01  
**Branch / base:** `feature/jm-job-search-experience-01` @ `f979ec83`  
**Date:** 2026-12-15  
**Status:** COMPLETE (local only; no push, no deploy, no version bump, no live provider/RIS calls, no `api/**` edits)

## 1. Summary

The existing application management was verified end-to-end. It is not missing; it already provides:

- the existing create form `NewApplicationForm` (opened by `ApplicationsSection` via “Neue Bewerbung”),
- the existing edit form `ApplicationEditForm`,
- the existing `ApplicationRepository` save/update/adopt/status-transition routines (session and remote bridge),
- the existing letter adoption entry point in `LetterModal`.

The previous custom confirmation dialog and its parallel `applyJobToApplicationRepository` write path were removed. D4/D5 now open the existing create/edit forms in a shared `ApplicationHandoffDialog`, prefilled from the found job, and save through the existing repository routines. Existing validation, existing save buttons, existing duplicate lookup, existing status model and existing application navigation are reused.

## 2. Phase A — Existing application flow (A1–A6)

### A1. Existing application UI

| Aspect | Existing behavior | Evidence |
| --- | --- | --- |
| Where it opens | `/profil?tab=applications` renders `ApplicationsSection` (`App.tsx:5170-5200`-range dashboard wiring; `ApplicationsSection.tsx:1158` section) | `src/App.tsx`, `src/components/ApplicationsSection.tsx:1158` |
| Create application | “+ Neue Bewerbung” toggles the existing `NewApplicationForm`; authenticated users get the existing “Als Entwurf anlegen” save button | `ApplicationsSection.tsx:1176-1205`, `NewApplicationForm.tsx:57-166,330-344` |
| Create form fields | `description` (required, max 20,000, local completeness check), `title`, `companyName`, `location`, `url` (all optional, URL must be http(s)) | `NewApplicationForm.tsx:195-279` |
| Edit application | Existing “Bewerbungsdaten bearbeiten” button opens `ApplicationEditForm`; fields: applicationChannel, applicationDate, contactName/Email/Phone, notes, salary expectation/offer (amount/currency/period) | `ApplicationsSection.tsx:1407-1421,1506-1520`; `ApplicationEditForm.tsx:196-303` |
| Cover letter / documents | Documents tab: own-letter editor, saved versions, comparison/adopt, CV reference; `ApplicationLetterComparison` and `ApplicationOwnLetterEditor` reused unchanged | `ApplicationsSection.tsx:1703-1859` |
| Validation | `buildManualJob` (description required/incomplete/too long, URL valid); `ApplicationEditForm` (email, phone control chars, date, salary amount/currency/period); strict `ApplicationValidationError` contract validation | `src/lib/applications/manualJob.ts:82-151`, `ApplicationEditForm.tsx:69-136`, `src/lib/applications/applicationValidation.ts` |

### A2. Existing save paths (actual functions/files)

| Flow | User action → state → validation → save routine → repository → result |
| --- | --- |
| Create new (manual / prefilled existing form) | `NewApplicationForm.handleSaveDraft` (`NewApplicationForm.tsx:160-177`) → `buildManualJob` validation → `onSaveDraft(job, reference)` → `ApplicationsSection.handleSaveManualDraft` (`ApplicationsSection.tsx:1066-1105`) → `repository.findByJob` → `repository.create({ idempotencyKey: manual-draft:<jobId> })` → `repository.list()` → `notify` → select/notice; error via `errorLabel` + throw → existing `draftError` |
| Edit existing | `ApplicationEditForm.submitDraft` (`ApplicationEditForm.tsx:165-178`) → `buildChanges` validation → `onSave` → `ApplicationsSection.handleSaveEdits` (`ApplicationsSection.tsx:943-974`) → `repository.update(localId, { expectedVersion, changes })` → `replace(updated)` / `notify` |
| Own cover letter | `ApplicationOwnLetterEditor` → `handleSaveOwnLetter` (`ApplicationsSection.tsx:976-1002`) → `repository.update` |
| Cover-letter version/adopt | `handleSaveVersion` / `handleAdoptLetterDraft` (`ApplicationsSection.tsx:728-745,924-941`) → `repository.addCoverLetterVersion` / `repository.update` |
| Status transition | `handleTransition` (`ApplicationsSection.tsx:708-726`) → `repository.transitionStatus`; `draft → submitted` requires `confirmed: true` (`applicationDomain.ts`, session repo) |
| Repository | `ApplicationRepository` (`repositoryTypes.ts:266-285`); session implementation `createSessionApplicationRepository` (`sessionRepository.ts:76-361`), remote bridge `createRemoteApplicationRepository` / `createRisApplicationRepository` |
| Update after save | `replace`/`notify` calls `onChanged`; `App.handleApplicationsChanged` updates session list and status map; `applicationRefreshToken` reloads `ApplicationsSection` |

### A3. Data field mapping table

| Source job field | Target existing form field (actual name) | Target type | Validation / rule | Required / optional | Supported | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `job.title` | `NewApplicationForm` `title` | string input | trim, max 300; fallback to source title (manual fallback unchanged) | optional (prefilled) | SUPPORTED | → `ApplicationJobReferenceV1.title` |
| `job.company_name` | `NewApplicationForm` `company` | string input | trim, max 300; fallback to source company | optional (prefilled) | SUPPORTED | → `companyName` |
| `job.location[]` | `NewApplicationForm` `location` | string input (comma/semicolon list) | max 200, parsed to `string[]`; contract allows list; remote mapping needs exactly one non-empty | optional (prefilled) | SUPPORTED (remote multi/empty rejected fail-closed) | → `location` |
| `job.description` / `descriptionPlain` | `NewApplicationForm` `description` | textarea | max 20,000; required; local normalization/completeness check | required in existing form | PARTIAL | Full long description used (never card preview). `ApplicationJobReferenceV1` has no description field, so it is not persisted; used for existing validation and in-session letter context. No schema/contract extension implemented. |
| `job.url` | `NewApplicationForm` `url` | `input type=url` | http(s) only, max 2000 | optional in form; required by contract for source jobs | SUPPORTED | → `originalUrl` |
| `job.slug` + `job.source[]` (+ manual origin) | not an editable form field; preserved by `jobIdentity` | `ApplicationJobReferenceV1` fields | strict contract validation (`jobId` non-empty, source non-empty, source jobs need URL) | fixed identity | SUPPORTED | Existing form edits title/company/location/url but cannot replace the search job identity or invent `manual:<uuid>`. |
| `job.tags`, `remote`, `salary`, `jobTypes`, `contractType`, `startDate`, `language`, `created_at` | no target field in existing form/contract | — | — | — | NOT_SUPPORTED | No matching existing `ApplicationJobReferenceV1` field; not faked. |
| contact person (if any) | `ApplicationEditForm` `contactName`/`contactEmail`/`contactPhone` | inputs | optional; email format, phone control-char check | optional | NOT_SUPPORTED as job prefill (Job has no contact field); SUPPORTED for user entry in existing edit form | Field exists in existing edit form only; nothing invented from job data. |
| application date | `ApplicationEditForm` `applicationDate` | date input | valid calendar date | optional | PARTIAL for create path | Existing create form has no date field; existing edit form allows setting/editing it after create. No new create field added. |
| status | `ApplicationsSection` status pill and status action buttons | enum | draft/submitted/feedback/interview/offer/rejected/withdrawn; transitions validated; `draft→submitted` needs explicit confirm | created as `draft` | SUPPORTED | New handoff saves stay `draft`; `submitted` only through existing management confirmation. |
| cover letter | `LetterModal` → existing adopt action → `documents.coverLetterDraft` + `CoverLetterVersionV1` | text + version | max 50,000; version `jobId` must equal application jobId; source `generated/revised/manual` | optional | SUPPORTED in session mode; PARTIAL remote existing-application attach | New application with letter uses existing `repository.create`; existing application uses existing `repository.adoptCoverLetter`. Remote `adoptCoverLetter`/`addCoverLetterVersion` remain `not_supported` by the existing remote adapter (existing limitation, surfaced without partial write). |

### A4. Existing letter flow

- `LetterModal` generation/editing/download and existing consent gates are unchanged (`LetterModal.tsx:1040-1093,1660-1879`).
- Existing adoption action in the modal action bar (no second action bar) was relabeled to the owner wording “In Bewerbungsverwaltung übernehmen” / “Adopt into application management” (`i18n.tsx`).
- `LetterModal` keeps its existing CV builder/selected-CV checks, CV reference construction, double-click guard and version metadata.
- `App.handleAdoptLetterAsApplication` (`App.tsx:1891-1922`) no longer creates/updates the application directly; it opens the shared `ApplicationHandoffDialog` with the pending letter and closes the letter modal. Saving the existing form attaches the letter through `repository.create(... coverLetter, coverLetterVersion)` for a new application or `repository.adoptCoverLetter(...)` for an existing application (`ApplicationHandoffDialog.tsx:224-231,257-262`).
- Existing remote prechecks stay: session/remote mode respected, missing write consent rejected with `storage_consent_required`, builder CV rejected remotely with `builder_cv_unsupported`, RIS mapping compatibility enforced before create, and remote `not_supported` is surfaced without a partial update.
- Letter adoption never changes status to `submitted`; generated letters stay `draft`.

### A5. Existing status values, IDs, references, duplicates, navigation

- Statuses: `draft`, `submitted`, `feedback`, `interview`, `offer`, `rejected`, `withdrawn` (`contractTypes.ts:14-21`; labels `applications.status.*`).
- Application IDs: session `localId` / remote `applicationId`; job references use `jobId` (= `job.slug`), `source`, `jobOrigin`, `originalUrl`.
- Duplicate checks: existing `findByJob` lookup plus session repository unique `job.jobId` / idempotency key (`sessionRepository.ts:154-187`); no new server-side duplicate contract or endpoint added (kept as limitation note).
- Navigation: existing `applicationNavigation` (`App.tsx:1959-1963`) sets `{ localId, tab: "overview" }` and navigates to `/profil?tab=applications`; `ApplicationsSection` applies `navigationTarget` (`ApplicationsSection.tsx:391-400`).
- Status in search: D6 map is derived from the existing repository `list()` (paginated, no per-card calls), refreshed on confirmed save and on existing cross-tab/focus refresh; status changes in `ApplicationsSection` flow through `handleApplicationsChanged`; unavailable reads show “Bewerbungsstatus unbekannt” instead of “not applied”.

### A6. Synthetic verification of the existing form fill-and-save path

No productive or RIS writes; session repository with synthetic data only.

| Command | Result |
| --- | --- |
| `npx vitest run src/components/ApplicationsSection.manual.test.tsx src/components/NewApplicationForm.test.tsx` | PASS — 2 files, 19 tests |
| `npx vitest run src/components/NewApplicationForm.test.tsx src/components/ApplicationsSection.test.tsx src/components/ApplicationsSection.manual.test.tsx src/components/ApplicationsSection.remote.test.tsx src/components/ApplicationsSection.identityContext.test.tsx src/components/ApplicationsLoadingUx.test.tsx src/components/MocefWorkflowPanel.test.tsx` | PASS — 7 files, 93 tests |
| `npx vitest run src/jobApplicationHandoff.test.tsx` | PASS — 1 file, 18 tests |
| `npx vitest run src/lib/applications` | PASS — 13 files, 148 tests |
| `npx vitest run src/components/Results.test.tsx src/components/MatchCard.test.tsx src/components/RemainingCard.test.tsx` | PASS — 3 files, 109 tests |
| `npx vitest run src/components/LetterModal.test.tsx src/components/LetterModal.savedCvs.test.tsx` | PASS — 2 files, 68 tests |
| `npx vitest run src/components/JobWatchlist.test.tsx src/components/JobDetailDialog.test.tsx src/components/JobDetailDialog.completeness.test.tsx src/components/JobDetailDialog.recovery.test.tsx src/components/JobDetailDialog.strictmode.test.tsx` | PASS — 5 files, 47 tests |
| `npx tsc -b --pretty false` | PASS (exit 0) |
| `npm run build` | PASS (`tsc -b && vite build`, built in 1.60s) |

Browser Playwright E2E was not run in this task (RAM constraint); no browser result is claimed. Responsive behavior relies on existing form CSS plus the dialog overlay CSS reviewed and preserved in `src/styles.css`.

## 3. Phase B — D4/D5/D6 implementation

### D4 — “Als beworben eintragen”

- Logged-in only (`isAuthenticated && onApplyJob`); guests see no action. Cards do not show the action when a known application status exists.
- Surfaces: `MatchCard`, `RemainingCard` (list + grid via `Results`), `JobWatchlist`, and `JobDetailDialog` (search and watchlist detail).
- Clicking opens `ApplicationHandoffDialog`, which runs the existing duplicate lookup `repository.findByJob(job.slug)`.
  - No existing application → existing `NewApplicationForm`, prefilled with title, company, location, URL and the full available long description (`bestAvailableJobDescription`, never the 200-char card preview). Existing validation (description required etc.) remains active. Same existing save button “Als Entwurf anlegen” calls existing `repository.create` with preserved job identity/source and idempotency key `apply:<jobId>`.
  - Existing application → existing `ApplicationEditForm` prefilled from the existing record; save calls existing `repository.update`; status and status history stay untouched. No duplicate `create`.
  - `idempotency_conflict` race re-reads the existing record and switches to the existing edit form instead of creating a second item.
- Success is reported only after the existing repository call resolves; errors keep the form mounted with input preserved and a clear translated error; no optimistic/applied status.
- No additional mandatory confirmation dialog; the existing form and its existing save button are the confirmation and save path.

### D5 — Letter popup “In Bewerbungsverwaltung übernehmen”

- Reused the existing single adoption action in the `LetterModal` action bar (label updated to owner wording; no duplicate action bar).
- Clicking opens the same existing application form prefilled with job data; letter is handed off as pending context and attached via the existing routines only:
  - new application: `repository.create({ coverLetter, coverLetterVersion, cvReference })`;
  - existing application: `repository.adoptCoverLetter(...)` followed by the existing edit form update.
- No regeneration, no extra AI request, no foreign fields, no new contract fields.
- Existing application relation is found by exact `jobId`; status remains `draft` for new letter adoption and an already `submitted` application keeps its status/history.
- Existing consent gates and CV/remote boundaries unchanged.

### D6 — Status in job search

- Reuses existing status labels/styles (`applications-status-pill`, `applications.status.*`) across MatchCard, RemainingCard, JobWatchlist and JobDetailDialog.
- Authoritative source remains the existing repository `list()` map (no per-card API calls); unavailable read renders the explicit “Bewerbungsstatus unbekannt” state, never “not applied”.
- Badge click opens the existing application via existing `applicationNavigation` (`/profil?tab=applications` + `localId`).
- Confirmed saves from the handoff update the shared status map and refresh token; status transitions in existing application management propagate back to search results.

## 4. What was replaced/removed from the previous approach

- Removed the custom `Results` confirmation dialog UI (`JobApplyInput`, `JobApplyResult`, date input, submitted checkbox, local overlay/portal, local success notice) and its custom CSS usage.
- Removed `applyJobToApplicationRepository` and the previous custom D4 direct-create path from `App.tsx`; replaced by `ApplicationHandoffDialog` using existing `NewApplicationForm` / `ApplicationEditForm` and existing repository calls.
- `App.handleAdoptLetterAsApplication` no longer directly writes; it hands off to the same existing form. `buildApplicationJobReference`, `remoteReferenceCompatibilityProblem`, `normalizeApplicationDateInput` moved to `src/lib/applications/jobHandoff.ts` and re-exported from `App.tsx`.
- Minimal shared-component changes:
  - `NewApplicationForm`: optional `jobIdentity` (preserve original job ID/source/origin instead of creating a manual ID), optional `resolveDraftError` (show translated repository/preflight errors).
  - `buildManualJob`: optional identity parameter (backward compatible; default manual behavior unchanged).
  - `LetterModal`: existing label changed to owner wording; behavior contract unchanged.
  - `Results`/`MatchCard`/`RemainingCard`/`JobWatchlist`/`JobDetailDialog`: status/apply props reuse; no parent persistence logic in cards.
- Added `src/components/ApplicationHandoffDialog.tsx` (modal shell around the existing forms; focus trap, Escape/dirty guard, scroll lock, portal) and `src/lib/applications/jobHandoff.ts`.

## 5. Files changed

- `src/components/ApplicationHandoffDialog.tsx` (new)
- `src/lib/applications/jobHandoff.ts` (new)
- `src/components/NewApplicationForm.tsx`
- `src/lib/applications/manualJob.ts`
- `src/App.tsx`
- `src/components/Results.tsx`
- `src/components/JobWatchlist.tsx`
- `src/components/JobDetailDialog.tsx`
- `src/i18n.tsx`
- `src/styles.css`
- `src/components/LetterModal.test.tsx`
- `src/jobApplicationHandoff.test.tsx`
- `docs/reports/JM-APPLICATION-EXISTING-FLOW-VERIFICATION-01.md` (this report)

No backend/infrastructure files (`api/**`, deployment config, contracts/schemas) changed.

## 6. Remaining limitations / technical notes (not implemented)

1. `ApplicationJobReferenceV1` has no job-description field; the description is only used for existing validation/letter context and is not persisted. No schema/RIS extension implemented (out of scope).
2. Remote (RIS) existing-application letter adoption remains `not_supported` in the existing client adapter/BFF response contract; the form surfaces this error without a partial update. No remote adopt contract extension implemented.
3. Remote mapping retains existing limits (one source/one location, no manual jobs, builder CV unsupported); rejected fail-closed with existing messages.
4. Existing create form has no application-date field; date remains editable via existing `ApplicationEditForm`. Status `submitted` remains an explicit action in existing application management (existing confirmation), not performed by D4/D5.
5. Server-side duplicate/idempotency guarantee for remote `(ownerId, jobId)` remains an existing open RIS contract question; client keeps `findByJob` + conflict re-read.
6. Playwright visual/mobile browser verification was not run in this task; vitest jsdom + CSS inspection only.
7. No new i18n cleanup of now-unused old custom dialog keys beyond replacing the active wording; old date/markSubmitted keys remain in `i18n.tsx` and can be removed by a later cleanup if desired.
