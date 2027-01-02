# MAYS-HR-FUNCTIONAL-ALPHA-ORCHESTRA-01 — P0 Contract and Pipeline Plan

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `MAYS-HR-FUNCTIONAL-ALPHA-ORCHESTRA-01-P0` |
| Subtask ID | `NOT_APPLICABLE — Commander contract and pipeline ownership` |
| Work branch | `resume/jm-hr-workspace-isolation-acceptance-01` (`feature/agent-jm-hr-workspace-settings-01` push target) |
| Worktree | `/home/dci-student/projects/mays-xrepo-orchestration/worktrees/jm-hr-workspace-isolation-acceptance-01` |
| Base commit | `b0e02697d49c4666d74877b4cd01b63205184cb3` |
| Agent role | Commander / architecture and integration owner |
| Actual model | `openai/gpt-6-luna` |
| Session / run ID | Commander `UNKNOWN`; native discovery A/B `ses_d51740926ffeexQzS922JKPZj4`, `ses_d51740912ffepAH0an7uXV7NDd` |
| Execution mode | `NATIVE_UNMANAGED` for two read-only discovery subagents; Commander direct implementation; no managed run executed |
| Cost status | `UNKNOWN`; no extra billing approved or used by Commander |
| Review verdict | `NOT_REVIEWED` |
| Checkpoint and resume point | P0 contract draft; implementation resumes with WS-A + WS-B, parallel file ownership, then WS-C + WS-D |

## Pipeline plan and file ownership

| Pipeline | Parent | Dependencies | Owner | Files | Quality gate / integration |
| --- | --- | --- | --- | --- | --- |
| P0 contract | Master | None | Commander | `src/lib/hrAlphaContracts.ts`; P0 report/audit | typecheck/build; freeze shared data types before P1 |
| WS-A demo overview | P0 | P0 | Native developer (unmanaged; model unverified) | New `src/lib/hrDemoData.ts`, `src/components/hr/HrDemoOverview.tsx`, focused tests | local fixture/reset/navigation tests; integrate after WS-B interface stable |
| WS-B job description | P0 | P0 | Native developer (unmanaged; model unverified) | New `src/lib/hrJobDescriptionAnalysis.ts`, `src/components/hr/HrJobDescriptionWorkspace.tsx`, focused tests | deterministic analyzer and explicit-apply tests; export requirements input for WS-C |
| WS-C requirements | P0 | WS-B interface | Native developer (unmanaged; model unverified) | New `src/lib/hrRequirementsAnalysis.ts`, `src/components/hr/HrRequirementsWorkspace.tsx`, focused tests | source traceability, editable output, explicit confirmation; integrate after WS-B gate |
| WS-D process | P0 | P0 | Native developer (unmanaged; model unverified) | New `src/lib/hrProcessAnalysis.ts`, `src/components/hr/HrProcessWorkspace.tsx`, focused tests | deterministic process issue/suggestion tests and comparison; integrate after P0 |
| Integration | WS-A–D | Each workstream focused gate | Commander only | `HrWorkspaceShell.tsx`, `hrNavigation.ts`, `App.tsx`, `i18n.tsx`, `styles.css`, integration/browser tests | preserve hidden/inert Career isolation, no API/storage, DE/EN, responsive, full regression |
| Foundation review | Integrated implementation | Integration | Independent reviewer if an authorized route is available | Read-only review only | findings disposition; no review result claimed until actually returned |

**Scheduling:** P1 WS-A and WS-B are independent and may run in parallel. P2 WS-C waits for WS-B’s frozen contract; WS-D can proceed alongside WS-C. Shared shell, navigation, localization, CSS, App and audit files are serialized under Commander ownership. Each package must pass its focused gates and receive a signed commit/push before the next dependent package. Rollback/stop: preserve all work; stop on failed security/isolation gate, failed focused tests, controller/governance block, or any need for external API/storage/AI. Maximum three targeted rework rounds.

## Controlled-run and workspace boundary

`MAYS-OPENCODE-GO` profile is active; controller policy validation returned PASS (20 agents, 29 models, unavailable-model warning list). The configured `mays-jobsearch` controller project path is `/home/dci-student/projects/Mays-Jobsearch`, outside the authorized workspace. No managed writes were started there. Two native unmanaged read-only P0 discovery sessions completed; they are not reported as managed runs. This is a documented controller/workspace limitation, not a bypass.

## Findings and reusable architecture

- `src/lib/jobDescriptionReview.ts` provides deterministic normalization, description completeness/repetition/placeholder checks, ending integrity, and plausibility helpers without network, AI or persistence.
- `ManualJobDescriptionPrompt` is only a controlled-input reference; its submit action persists manual jobs, so it must not be reused unchanged.
- Existing `Job`/ATS contracts must not be repurposed for applicant ranking. ATS scoring remains out of scope.
- `HrWorkspaceShell` owns independent in-memory module navigation; `Card`, `Badge`, `DashboardNavigation`/`DashboardSectionSwitcher`, design classes and `workspace.hr.*` DE/EN keys are reusable.
- Existing Career application workflow engine is coupled to Career repositories/MOCEF and is not an HR process engine.
- Current HR sections are placeholders. WS-A/WS-D require local synthetic fixtures only.

## Minimal shared interfaces

`src/lib/hrAlphaContracts.ts` now defines:
- HR demo activities, positions, process summaries and immutable snapshot types;
- `HrJobDescriptionDraft`, field-keyed explainable suggestions, deterministic assessment result;
- source-linked mandatory/optional requirement items, categories, issue/contradiction/ambiguity data;
- process draft/step/issue/analysis types with explicit role, input/output, dependency, manual and approval fields;
- navigation target alias from existing `HrNavigationSectionId`.

No employee/candidate identities, API client, storage adapter, AI interface or ranking field is present.

## Test evidence

| # | Command | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `node /home/dci-student/projects/mays-opencode-agents/bin/mays.mjs profile status` | `0` | PASS — `MAYS-OPENCODE-GO`, `GO_PLUS_FIRST`, managed enabled |
| 2 | `node /home/dci-student/projects/mays-opencode-agents/scripts/controller.mjs validate` | `0` | PASS — 20 agents/29 models; unavailable model warnings recorded |
| 3 | `node /home/dci-student/projects/mays-opencode-agents/bin/mays.mjs guard status` | `0` | PASS — 2 slots available, max concurrent 2 |
| 4 | P0 read-only agent reports | completed | PASS — file references/risks returned; native unmanaged, models unverified |
| 5 | `npm run build` | `0` | PASS — TypeScript + Vite build; existing config/chunk-size warnings |
| 6 | `npx vitest run src/components/DashboardV2.workspaceMode.test.tsx src/components/HrWorkspaceNavigation.test.tsx src/components/WorkspaceModeSettings.test.tsx src/lib/workspaceMode.test.ts src/lib/hrNavigation.test.ts` | `0` | PASS — 5 files, 83/83 tests |
| 7 | `git diff --check` | `0` | PASS |

## Required audit points

### 1. current status

`P0 CONTRACT/OWNERSHIP DEFINED AND CHECKED — no WS-A–D product feature implementation has started.`

### 2. audit date/time

`2026-12-25; exact report-writing time UNKNOWN.`

### 3. current Git branch and HEAD

`resume/jm-hr-workspace-isolation-acceptance-01 @ b0e02697d49c4666d74877b4cd01b63205184cb3` before P0 commit.

### 4. audit scope

Current HR shell, description quality helpers/editor patterns, requirements and process primitives, managed controller/project workspace constraints. Out of scope: RIS internals, AWS/Cognito, APIs, persistence, external AI, hiring decisions, main merge/release/deployment.

### 5. completed audit sections

- P0 reusable-component inventory — DONE.
- P0 shared interfaces and ownership — DONE.
- Managed-run suitability check — DONE; configured product repo path is outside authorized workspace, so managed writes are BLOCKED and not started.
- P1/P2 scheduling — READY; native unmanaged parallel work is explicitly identified as the fallback because the managed project path is outside workspace scope.

### 6. actual findings

- `[BOUNDARY]` Controller project registry points to a sibling Jobsearch checkout outside the XREPO workspace; no controlled write was executed there.
- `[REUSE]` Deterministic description helper is reusable; manual prompt save path is not.
- `[ISOLATION]` Keep HR modules independent from Career repositories and preserve hidden/inert shell invariant.

### 7. evidence / file references

- `src/lib/hrAlphaContracts.ts` — P0 interfaces.
- `src/lib/jobDescriptionReview.ts` — deterministic no-network review helpers.
- `src/components/ManualJobDescriptionPrompt.tsx` — existing UI pattern; submit persistence must not be reused.
- `src/components/HrWorkspaceShell.tsx`, `src/lib/hrNavigation.ts`, `src/components/ui/{Card,Badge,DashboardNavigation}.tsx` — shell/navigation reuse.
- `/home/dci-student/projects/mays-opencode-agents/config/projects.json` — controller-owned `mays-jobsearch` path points to disallowed sibling checkout.
- P0 native sessions `ses_d51740926ffeexQzS922JKPZj4`, `ses_d51740912ffepAH0an7uXV7NDd` — read-only reports, model unverified.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: YELLOW — P0 architecture and ownership are ready; managed writes are blocked by repository-path governance and native sessions are unmanaged.`

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

### 10. Git status

P0 contract/report/audit files only; check before P0 commit and preserve all unrelated work.

### 11. files changed, if any

- `src/lib/hrAlphaContracts.ts`
- `docs/reports/MAYS-HR-FUNCTIONAL-ALPHA-ORCHESTRA-01-P0-EXECUTION_LOG.md`
- `docs/AI_AUDITLOG.md`
- `docs/AI_AUDITINDEX.md` (generated)

### 12. explicit confirmation when no files were changed

`NOT_APPLICABLE — files changed (see point 11).`

### 13. open questions

- Whether governance owner can authorize the managed controller’s registered project path to this canonical XREPO checkout, or update routing without changing controller policy — owner/controller operator.
- Whether native unmanaged write workgroups are acceptable as a documented exception — owner/governance.

### 14. risks

- Starting controlled work in the controller’s registered sibling checkout would violate workspace policy — blocked.
- Native subagents cannot enforce managed controller checkpoints/cost/workspace permissions — must not be represented as managed execution.

### 15. recommended next actions

1. Complete P0 local type/build/audit checks, sign and push a planning checkpoint — Commander.
2. Obtain an authorized controller workspace binding or explicitly proceed with native unmanaged workgroups; retain separate disjoint file ownership — owner/controller operator.
3. Then begin P1 WS-A and WS-B in parallel; do not start dependent WS-C until WS-B contract/tests pass.

### 16. current resume point

`P0 contract/build/focused tests pass. Create signed P0 checkpoint, then start native unmanaged WS-A/WS-B in parallel with disjoint files; Commander retains all shared integration. No use of controller sibling checkout.`
