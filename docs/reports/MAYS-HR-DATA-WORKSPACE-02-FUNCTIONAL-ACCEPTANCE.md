# MAYS-HR-DATA-WORKSPACE-02 — Functional Acceptance, Data Lifecycle & Profile Security

## Mandatory metadata

| Field | Value |
|---|---|
| Task ID | `MAYS-HR-DATA-WORKSPACE-02` |
| Phase | `Functional Acceptance & Data Lifecycle Alignment` |
| Work branch | `feature/agent-jm-hr-workspace-settings-01` |
| Worktree | `/home/dci-student/projects/mays-xrepo-orchestration/worktrees/jm-hr-workspace-isolation-acceptance-01` |
| Verified base / initial HEAD | `9764ff423bb1807519837b3d3be97de515f96d6f` |
| Actual model | `openai/gpt-6-luna` |
| Session / run ID | `UNKNOWN` |
| Execution mode | `NATIVE_UNMANAGED` |
| Cost status | `UNKNOWN` |
| Review verdict | `NOT_REVIEWED` |
| Release authorization | `NOT_GRANTED` |
| Checkpoint / resume | Existing uncommitted workspace state retained at `9764ff4…`; resume from this report and current Git status. No commit/push checkpoint. |

## 1. Executive summary

`FUNCTIONAL_ACCEPTANCE_VERIFIED / SECURITY_PARTIAL / RELEASE_NOT_AUTHORIZED` — Owner decision applied: HR synthetic fixtures remain independent of global Career demo activation, are visibly synthetic/local, never enter authenticated profile storage, and must remain synthetic-labelled in future MOCEF exports. Process/interview/communication reset invalidates affected dataset selections; verified OIDC `(iss, sub)` changes remount local HR state. Targeted suites, local website E2E including reload, build and audit pass. Full suite remains incomplete; remote RIS owner isolation, at-rest encryption and deployed TLS remain unverified. No production data was accessed.

Initial reproduction confirmed lifecycle gaps: an explicit process-example reset left selected `hr-process-original` in the Data Workspace preview; an in-place OIDC `(iss, sub)` change left a synthetic user-A HR draft in the still-mounted dashboard. Both were corrected with narrow dataset invalidation and an identity-bound HR-shell remount and passed synthetic regressions.

No authentication provider/token configuration, external system, real user profile or production data was accessed. Local functional commit `8509565b40e84e553ab276e79a1b501baa691bb4` was created after scoped tests and secret/diff review. No push, merge, release or deployment was performed.

## 2. Verified repository baseline

- Branch: `feature/agent-jm-hr-workspace-settings-01`.
- Starting local HEAD and `origin/feature/agent-jm-hr-workspace-settings-01`: `9764ff423bb1807519837b3d3be97de515f96d6f`.
- All changes present before this mission were inventoried and preserved. They include the HR workspace, the prior recovery report, the prior DEV-02 execution report, and audit-log/index changes.
- No reset, clean, rebase, force-push, merge or push performed. One local functional commit was created after acceptance gates; see Git closure below.
- The earlier full-suite record remains incomplete: its static inventory was `4,306` current tests / `396` files; the 600-second serial run only summarized `1,142` cases before tool timeout (1,130 pass, 6 fail, 6 skipped). Final static discovery after this mission’s test additions is `4,310` declarations / `396` files (`vitest list --staticParse`; declaration count does not expand all parameterized cases). No complete full-suite run occurred in this mission; no `FULL_SUITE_PASS` is claimed. Earlier exact baseline comparison found the specific compared failures on baseline.

## 3. Search demo-data lifecycle

### Initial source trace

- `src/lib/demoMode.ts` — `mj-demo-mode-open` is stored in this tab’s `sessionStorage`; legacy `localStorage` state is migrated then removed. It survives same-tab reload; `clearDemoMode()` clears the flag.
- `src/components/LandingPage2.tsx` — explicit “try demo” action calls `setDemoMode(true)`.
- `src/App.tsx` — `demoActive = !isAuth && demoMode`; authenticated users never receive the synthetic demo profile. Demo applications are seeded in a dedicated in-memory repository via `createDemoDashboardApplications()` and `storageMode="session"`.
- `src/lib/demoData.ts` — fixed/deterministic synthetic fixture data and explicit demo naming.
- `src/App.tsx` profile branch — demo exit clears the flag and navigates to `/`, causing local component repositories to unmount; reload reinitializes in-memory data.
- `src/lib/tabSession.ts`, `src/components/TabSessionSync.tsx`, `src/lib/authFlow.ts` — OIDC user is tab-local; cross-tab channel contains identity/control metadata, not CV/application/profile content; logout/erasure clears tab session and approved recovery state.

### Execution evidence

`PASS — local/synthetic`: `src/lib/demoMode.test.ts` validates migration of the legacy localStorage flag into per-tab sessionStorage and clearing behavior. `src/components/ApplicationsSection.demo.test.tsx` verifies deterministic “Demo Software Engineer” fixture rendering and that demo applications do not read/write/clear real Career context storage. Updated browser E2E confirms same-tab demo activation remains in sessionStorage after reload while HR drafts and selection reset. No remote/production demo data accessed.

## 4. HR demo-data comparison

### Initial source trace

- `src/lib/hrDemoData.ts` — `createHrDemoSnapshot()` returns a fresh, fixed fictional overview snapshot.
- `src/components/HrDemoOverview.tsx` — “Demo zurücksetzen” replaces only its local overview snapshot; it does not call global `setDemoMode` and that overview snapshot is not in the Data Workspace read-model inputs.
- `src/components/HrProcessWorkspace.tsx` — process, proposal and deadline examples are local component state; its reset button recreates those examples and approval workflow state.
- `src/components/HrCommunicationWorkspace.tsx` — template drafts and placeholder values are local state; reset restores only the selected template’s original template/default values.
- `src/components/HrWorkspaceShell.tsx` / `src/lib/workspaceMode.ts` — HR mode is a local in-memory UI preference. HR shell is kept mounted but hidden/inert while Career is selected. HR mode itself is not authentication, tenant or global demo activation.
- `src/lib/hrWorkspaceData.ts` — sources are labelled `synthetic`, `user-authored` or `derived`; there is no HR API, persistence or profile repository.

Verified locally:

- HR demo overview is visibly synthetic; `createHrDemoSnapshot()` returns a fresh fixture. Its overview reset does not feed the Data Workspace read-model inputs.
- Process reset restores a fresh example and invalidates selected process/proposal/deadline/approval/report datasets.
- Interview agenda reset and example load invalidate the affected interview and dependent job/requirements/new-work selections.
- Communication template reset invalidates only that template’s `HR-COM` selection.
- Ordinary HR module switching and Career↔HR switching preserve the mounted in-memory drafts by the existing behavior; updated browser E2E verifies a synthetic communication draft across that switch.
- Reload retains existing Career demo activation in the same tab, but resets HR drafts/selection because they are React state only.
- Logout branch removes/unmounts the authenticated dashboard; in-place `(iss, sub)` change now resets the local HR shell.

**Owner decision applied (2026-12-29):** HR local-alpha fixtures intentionally remain independent of `mj-demo-mode-open`, including in an authenticated dashboard. Existing source labels them `synthetic`/local-alpha; adapter provenance records `origin.kind="synthetic"`. They are React memory only and are not passed into the Career profile repository, persistent profile hooks or HR backend (none exists). Reset removes source-specific temporary selections; identity change/logout clears the local shell. A future exporter must retain `origin.kind="synthetic"` in the package and must not relabel fixture data as user-authored. No export code is implemented here.

## 5. Corrections implemented

`IMPLEMENTED — TARGETED REGRESSIONS PASS`:

1. Process, interview and communication components report explicit source-reset dataset IDs to `HrWorkspaceShell`; `HrDataWorkspace` invalidates only affected in-memory dataset/field selections. Normal source edits and module navigation do not reset selection. The overview fixture is not a Data Workspace source and its reset does not clear unrelated selections.
2. `DashboardV2AuthenticatedPreview` derives the existing stable OIDC `(iss, sub)` key and passes it to `DashboardV2`; only `HrWorkspaceShell` is keyed by that identity. An in-place identity change therefore remounts/clears local HR state without changing the authentication provider, token handling, API, backend or persistence.

## 6. Authentication architecture

### Initial source trace

- `src/main.tsx` wraps the application in `AuthProvider` using `react-oidc-context` and `oidc-client-ts`, with the custom `tabSessionStore` as `userStore`.
- `src/lib/oidcConfig.ts` uses Cognito OIDC authorization-code flow (`response_type: code`, scopes `openid email profile`); comments state PKCE is provided by `oidc-client-ts`.
- `src/lib/authIdentity.ts` accepts `(iss, sub)` as the stable profile key; email is not used as identity fallback. Missing claims produce `auth:unverified` and are non-persistable.
- `src/components/DashboardV2AuthenticatedPreview.tsx` routes signed-out users to a sign-in prompt and authenticated users to `DashboardV2` with `isDemo={false}`.
- `src/lib/authFlow.ts` uses OIDC sign-in/sign-out; on logout it clears Career context and session recovery, calls OIDC `signoutRedirect`, and removes the local user on redirect failure.
- `api/_lib/ris/auth.mjs` verifies bearer access tokens server-side: RS256/JWKS signature, configured issuer/client, `token_use=access`, `sub`, `exp`, optional `nbf`.
- Jobsearch RIS BFF handlers require bearer auth and a verified test-user allowlist, then forward the user token to the external RIS contract. Jobsearch source/tests do not prove RIS-side owner isolation or production account policy.

Client route/profile behavior is not treated as backend authorization evidence. Synthetic test coverage and any unverified external boundary are listed in the matrix below.

## 7. Profile-data access verification

No real profile was accessed. Synthetic verification performed:

- Anonymous `/profil`: `DashboardV2AuthenticatedPreview.test.tsx` verifies sign-in prompt/no demo claims; `tests/api/ris-applications.test.mjs` verifies no bearer token returns `401 unauthenticated`.
- Authenticated synthetic owner: local BFF tests use generated RS256/JWKS synthetic key/token and mocked RIS fetch. They verify auth validation and that the BFF forwards only after verification; this is not a real profile read.
- Cross-user: synthetic unallowlisted `(issuer, sub)` is denied by the Jobsearch test allowlist with `403` and zero upstream calls in existing BFF tests. The BFF constructs `/v1/partner/me/...` routes and does not accept a browser-supplied owner ID. Actual RIS cross-user owner enforcement cannot be independently asserted from this repository.
- Expired token: `tests/api/ris-applications.test.mjs` verifies a signed synthetic expired access token returns `401 token_expired`; invalid signature returns `401 invalid_signature`.
- In-place HR identity change: new synthetic test changes `iss/sub` and verifies the prior account’s local HR draft is no longer in the DOM; logout/unmount also removes it.
- UI/client storage boundary: HR drafts and selections are React memory; the OIDC user/token store is per-tab `sessionStorage`; remote profile access passes through the server BFF. A hidden/inert UI is not treated as server authorization.

No production or real-user account testing was performed or authorized.

## 8. Encryption assessment

- OIDC user data/tokens are stored through the custom per-tab `sessionStorage` store; no application-level encryption was found in the inspected store. Browser same-origin access/XSS/device access remain relevant. No raw token is used as an encryption key.
- The code uses `crypto.subtle.digest('SHA-256', …)` for a CV text hash in the existing CV flow; hashing is not encryption and is unrelated to HR workspace state.
- No HR content is persisted or encrypted by this workspace; it is React in-memory state.
- OIDC authority/redirect defaults are HTTPS and `api/_lib/ris/config.mjs` rejects non-HTTPS RIS issuer/base URLs. Actual deployed edge/browser TLS configuration was not probed, so end-to-end deployment TLS remains unverified.
- Existing RIS handoff documentation assigns at-rest encryption, authorization, backups and retention to RIS, but RIS internals, AWS and real storage were not inspected. **At-rest encryption and key management for remote profile data remain `UNKNOWN` from this repository-only evidence.**
- No cryptography implementation is proposed or authorized.

## 9. HR Communication preview assessment

The preview remains unmasked as explicitly requested. It is local-only; selected fields render directly, with no Data Workspace network call, persistent HR store or logger observed in the inspected path. The current component also has a separate explicit local clipboard-copy action. Synthetic communication fixture values and prior screenshots are synthetic. User-authored free text can still contain personal or sensitive HR information, so diagnostic output/screenshots must remain synthetic and the app’s normal same-origin/auth/session boundaries still apply.

## 10. MOCEF compatibility findings

The current independent HR MOCEF v1 DTO/schema supports nine categories, selected fields, provenance, relationships and document/diagram/AI context metadata; the schema registry remains unpublished. Data Workspace currently builds local DTO-shaped read models and previews chosen fields but has no serializer/export/import or direct AI request. Compatibility with an eventual selective export appears structurally possible, subject to strict schema/validator parity and a separate data/field authorization policy. No AI instruction is executed or sent. No MOCEF export is implemented in this mission.

## 11. Test matrix and results

| ID | Test | Final status | Evidence |
|---|---|---|---|
| DL01 | Search demo initialization | `PASS` (synthetic) | `demoMode.test.ts` and `ApplicationsSection.demo.test.tsx` in 13-file lifecycle group; fixtures deterministic and Career-context storage untouched. |
| DL02 | HR demo initialization | `PASS` (synthetic) | `hrDemoData.test.ts`, `HrDemoOverview.test.tsx`, HR workspace navigation/module tests; provenance labels remain source-specific. |
| DL03 | Demo/source reset | `PASS` after correction | Process reset selection cleared in DE/EN; additional interview agenda and communication template reset selection tests pass. |
| DL04 | Demo versus real data | `PASS` under applied owner decision | HR fixtures remain independent of global Career demo mode, are visibly synthetic, have synthetic provenance, are not written to profile state and do not have a durable HR store. |
| DL05 | HR/Career switch | `PASS` | Updated synthetic Playwright E2E verifies HR shell’s local communication draft survives Career↔HR switch as the existing mounted-workspace contract. |
| DL06 | Reload | `PASS` | Updated E2E verifies `mj-demo-mode-open` remains in tab sessionStorage, while HR draft and selected dataset reset after `page.reload()`. |
| DL07 | Logout | `PASS` for synthetic client cleanup | Auth preview test changes to signed-out state and verifies HR draft is absent; OIDC flow also clears approved Career/recovery stores. No live logout/profile test. |
| AU01 | Anonymous profile access | `PASS` in local tests | Signed-out UI shows sign-in prompt; BFF no-token request returns `401 unauthenticated`. |
| AU02 | Authenticated profile access | `PASS` for local BFF test path only | Synthetic signed RS256 access token/JWKS accepted and request forwarded to mocked RIS endpoint. No real account/profile access. |
| AU03 | Cross-user access | `PARTIAL` | In-place synthetic `(iss, sub)` change clears HR local state; unallowlisted synthetic BFF identity denied `403` with no upstream call. Actual RIS owner enforcement remains `UNKNOWN`. |
| AU04 | Expired session | `PASS` for local BFF verifier | Synthetic expired token returns `401 token_expired`; invalid signature returns `401 invalid_signature`. No live expiry session. |
| AU05 | Client/backend authorization | `PASS` local BFF; external owner `UNKNOWN` | Server checks JWT signature, issuer, client, token use, `sub`, expiry and allowlist before proxying. No claim based only on UI visibility. |
| SE01 | Existing encryption | `PARTIAL / UNKNOWN` | SessionStorage is not application-encrypted; no HR persistence. `RIS` at-rest encryption/key management and deployed TLS are not verified from this repo. |
| SE02 | Token handling | `PASS` for observed code/tests | OIDC user/token store is per-tab sessionStorage; cross-tab channel carries no token/content; no token-as-encryption-key use. |
| HR01 | Communication preview | `PASS` | Existing local preview remains usable; no mask/reveal dialog added; synthetic browser E2E and focused communication tests pass. |
| HR02 | Sensitive-data logging | `PASS` source review | No `console.*`/logger in inspected HR workspace/data adapter paths; tests and screenshots use synthetic data only. |
| EX01 | MOCEF selection compatibility | `PASS` structural only | 16-file HR/Career/MOCEF suite passes; selection/provenance/schema remains draft-compatible. No export or AI request added. |

**Website acceptance matrix (local Vite, synthetic fixtures):**

| ID | Test | Result | Evidence |
|---|---|---|---|
| WEB01 | Start website | `PASS` | E2E script starts local Vite and waits for ready route. |
| WEB02 | Open HR Workspace | `PASS` | Playwright toggles HR workspace from `/profil`. |
| WEB03 | Display HR demo data | `PASS` | Synthetic process fixtures and HR overview render. |
| WEB04 | Check synthetic labels | `PASS` | Local-alpha notice and per-dataset `Synthetic demo` provenance displayed. |
| WEB05 | Select HR data | `PASS` | Topic/dataset/field selection and preview exercised. |
| WEB06 | Communication preview | `PASS` | Existing unmasked local preview exercised using synthetic candidate/template values; no reveal/masking dialog added. |
| WEB07 | Reset HR data | `PASS` | Process example reset, interview agenda reset and communication template reset all clear affected selection IDs. |
| WEB08 | Career → HR → Career | `PASS` | Same mounted local draft survives workspace roundtrip as existing behavior requires. |
| WEB09 | Reload | `PASS` | Same-tab Career demo flag persists; HR draft/selection reset. |
| WEB10 | Logout | `PASS` (synthetic component) | Auth preview transitions to signed-out UI and removes HR draft. No real OIDC logout performed. |
| WEB11 | User switch | `PASS` (synthetic component) | Mocked verified `(iss, sub)` changes; previous HR draft removed. No real account used. |
| WEB12 | DE/EN | `PASS` | Existing browser matrix switches language. |
| WEB13 | Mobile 320/390/430 | `PASS` | No horizontal overflow in existing responsive E2E. |
| WEB14 | Tablet 768 | `PASS` | No horizontal overflow. |
| WEB15 | Desktop 1440 | `PASS` | No horizontal overflow; selection and preview checked. |
| WEB16 | Keyboard | `PASS` | Existing browser E2E checks keyboard navigation/focus. |

E2E is local-development acceptance, not a production website/authentication test. Screenshots remain under `/tmp/opencode/jm-hr-workspace-isolation-acceptance-01/`; inspected examples contain only synthetic data and were not committed.

**Exact executed results:**

- `npx vitest run --maxWorkers=1 src/lib/demoMode.test.ts src/lib/hrDemoData.test.ts src/components/ApplicationsSection.demo.test.tsx src/components/HrDemoOverview.test.tsx src/components/HrWorkspaceNavigation.test.tsx src/components/HrProcessWorkspace.test.tsx src/components/HrCommunicationWorkspace.test.tsx src/components/HrInterviewWorkspace.test.tsx src/lib/hrWorkspaceData.test.ts src/lib/workspaceMode.test.ts src/components/DashboardV2.workspaceMode.test.tsx src/components/WorkspaceModeSettings.test.tsx src/components/DashboardV2AuthenticatedPreview.test.tsx` — 13 files, **126 PASS** (demo/lifecycle/auth-preview group).
- `npx vitest run --maxWorkers=1 src/lib/authFlow.test.ts src/lib/authIdentity.test.ts src/lib/authIdentityIsolationContract.test.ts src/lib/tabSession.test.ts src/components/TabSessionSync.test.tsx src/AuthRoutes.test.tsx src/App.mobileSessionContinuity.test.tsx tests/api/ris-search-profiles.test.mjs tests/api/ris-applications.test.mjs tests/api/ris-applications-security.test.mjs tests/api/ris-cvs.test.mjs tests/api/ris-consents.test.mjs tests/api/ris-account-erasure.test.mjs tests/api/ris-boundary.test.mjs tests/api/ris-config-separation.test.mjs` — 15 files, **218 PASS** (OIDC session, identity, local BFF auth/consent/security group; APIs mocked with synthetic keys/tokens).
- `npx vitest run --maxWorkers=1 src/lib/hrWorkspaceData.test.ts src/components/HrWorkspaceNavigation.test.tsx src/components/HrProcessWorkspace.test.tsx src/components/HrRequirementsCockpit.test.tsx src/components/HrInterviewWorkspace.test.tsx src/components/HrCommunicationWorkspace.test.tsx src/lib/mocef/hr/validator.test.ts src/lib/mocef/parser.test.ts src/lib/mocef/serializer.test.ts src/lib/mocef/exchange.test.ts src/lib/mocef/exchangeCompleteness.test.ts src/components/MocefExchangeWorkspace.test.tsx src/components/MocefExchangeWorkspace.exchange.test.tsx src/components/MocefExchangeWorkspace.privacy.test.tsx src/components/MocefExchangeWorkspace.binding.test.tsx src/components/MocefExchangeWorkspace.inflight.test.tsx src/components/MocefExchangeWorkspace.exportSelectionPrivacy.test.tsx` — 16 files, **144 PASS** (HR + Career/MOCEF regression group).
- `npm run test:e2e:hr-workspace-isolation-01` — **PASS**, six widths 320/390/430/768/1024/1440, keyboard, DE/EN, Career/HR switch, local reset + page reload; no new API requests from HR, no external HTTP(S), no console/page errors.
- `npm run build` — **PASS** (`tsc -b && vite build`); existing Vite native-config and large-chunk warnings remain.
- `npx vitest list --staticParse --staticParseConcurrency=2 --json=/tmp/opencode/mays-hr-acceptance-current-final-inventory.json` — command completed; parsed inventory **4,310 declarations / 396 files**. This is discovery only, not a test execution.
- `npm run audit:check` — **PASS**, 935 index entries, 887 report-linked, 0 orphan reports, 0 new findings. `git diff --check` — **PASS**.
- Functional commit: `8509565b40e84e553ab276e79a1b501baa691bb4`, branch `feature/agent-jm-hr-workspace-settings-01`; remote remains at baseline `9764ff423bb1807519837b3d3be97de515f96d6f`; local branch is one ahead and no push was performed.
- Full Vitest suite: **INCOMPLETE / NOT PASS**. Prior `npm test -- --run` and 600-second serial run timed out; no full-suite completion is claimed. Prior classified baseline failures remain separate from this targeted run.

## 12. Regressions and residual risks

- Source-reset/selection mismatch reproduced in DE/EN and corrected with dataset-scoped in-memory invalidation; targeted test passed after correction.
- Authenticated identity transition leakage reproduced with a synthetic draft and corrected by identity-keying the local HR shell; targeted test passed after correction. No real user/profile content used.
- `DashboardV2` auth-state reset in `App.tsx` returns workspace mode to CAREER; local HR state is now separately identity-keyed so an in-place verified OIDC identity transition remounts the HR shell.
- Cross-user data isolation for remotely stored profiles is enforced only if external RIS honors the forwarded verified bearer/owner boundary; that backend cannot be verified from this repository.
- OIDC tokens are held in browser sessionStorage without application-layer encryption. This is not a new HR persistence store, but it is not cryptographic protection at rest from same-origin script access.
- Full Vitest suite still has prior timeout/baseline failures; no full-suite PASS may be claimed.
- No release/deployment authorization.

## 13. Changed files and Git closure

Functional commit `8509565b40e84e553ab276e79a1b501baa691bb4` scope: 24 paths, 1,947 insertions / 35 deletions; all existing work-package changes preserved. No push.

- `docs/AI_AUDITINDEX.md`, `docs/AI_AUDITLOG.md` — report entries.
- `docs/architecture/hr-intelligence/schemas/MAYS-HR-MOCEF-WORKSPACE-EXCHANGE-V1.schema.json` — HR-only draft schema fields.
- `docs/reports/MAYS-HR-DATA-WORKSPACE-02-ACCEPTANCE-RECOVERY-01.md`, `docs/reports/MAYS-HR-DATA-WORKSPACE-02-EXECUTION_LOG.md`, `docs/reports/MAYS-HR-DATA-WORKSPACE-02-FUNCTIONAL-ACCEPTANCE.md` — recovery, DEV-02 and acceptance evidence.
- `src/components/DashboardV2.tsx`, `src/components/DashboardV2AuthenticatedPreview.tsx`, `src/components/DashboardV2AuthenticatedPreview.test.tsx` — stable OIDC identity key for local HR-shell reset and synthetic regression.
- `src/components/HrApprovalWorkflowPanel.tsx`, `HrCommunicationWorkspace.tsx`, `HrDataWorkspace.tsx`, `HrInterviewWorkspace.tsx`, `HrProcessWorkspace.tsx`, `HrRequirementsCockpit.tsx`, `HrWorkspaceNavigation.test.tsx`, `HrWorkspaceShell.tsx` — local read-model snapshots, selection/reset lifecycle and tests.
- `src/i18n.tsx`, `src/styles.css` — local HR Data Workspace labels/layout.
- `src/lib/hrWorkspaceData.ts`, `src/lib/hrWorkspaceData.test.ts`, `src/lib/mocef/hr/types.ts`, `src/lib/mocef/hr/validator.ts` — local adapter and HR-only draft contract support.
- `tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs` — synthetic local browser/reload acceptance.

No package dependency, auth provider/token configuration, API/BFF, backend, persistence, cryptography, deployment or production data changed. High-confidence secret-pattern scan across 24 changed paths found no matches; manual data review found synthetic fixtures only and no real profile data. Local commit `8509565b40e84e553ab276e79a1b501baa691bb4` (`feat: add local HR data workspace lifecycle safeguards`) contains 24 paths, 1,947 insertions and 35 deletions. The branch is one local commit ahead of origin. No push/merge/release/deployment; these require separate owner authorization.

## 14. Owner decisions, if required

- `AU03`: Jobsearch code can prove local BFF token validation and token forwarding, but not remote RIS owner isolation. A separate RIS evidence mandate is required for a stronger backend claim; this mission does not request or perform it.
- `SE01`: confirm whether existing external RIS contract evidence is sufficient for at-rest encryption, or require a separately authorized security evidence review.
- Owner decision applied: independent HR local-alpha fixtures remain available and visibly synthetic; no further demo activation policy decision is open.

## 15. Recommendation for `MAYS-HR-SELECTIVE-MOCEF-EXPORT-03`

`READY_FOR_MOCEF_03 PLANNING` — owner decision is applied; structural selection/provenance tests, local auth/BFF tests, build and synthetic browser acceptance pass. No full-suite PASS or complete security acceptance is claimed. MAYS-HR-SELECTIVE-MOCEF-EXPORT-03 must preserve `origin.kind="synthetic"`, remain vendor-neutral, keep export authorization separate from local preview and carry forward RIS owner isolation/at-rest encryption as explicitly unverified until separately evidenced. No export/AI integration is implemented here.
