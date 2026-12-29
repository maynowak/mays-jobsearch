# MAYS-HR-FUNCTIONAL-EXPANSION-ORCHESTRA-02 — P0 Preparation

## Mandatory metadata

| Field | Value |
| --- | --- |
| Task ID | `MAYS-HR-FUNCTIONAL-EXPANSION-ORCHESTRA-02-P0` |
| Subtask ID | `NOT_APPLICABLE — Commander contract, ownership and pipeline schedule` |
| Work branch | `resume/jm-hr-workspace-isolation-acceptance-01` (`feature/agent-jm-hr-workspace-settings-01` push target) |
| Worktree | `/home/dci-student/projects/mays-xrepo-orchestration/worktrees/jm-hr-workspace-isolation-acceptance-01` |
| Base commit | `04c37b045d592127f7724aaaac9e3ebf46520a18` |
| Agent role | Commander / P0 preparation |
| Actual model | `openai/gpt-6-luna` |
| Session / run ID | Commander `UNKNOWN`; no P0 subagent run started yet |
| Execution mode | Commander direct; native unmanaged workgroups planned; no MAYS managed run |
| Cost status | `UNKNOWN`; available authorized models include DeepSeek V4.1 Flash Free and MiMo V2.6 Flash Free (catalog cost $0); no paid/extra billing enabled |
| Review verdict | `NOT_REVIEWED` |
| Checkpoint and resume point | P0 shared interfaces written; run P0 checks and signed checkpoint, then start P1 WS-A/WS-B in parallel |

## Orchestra plan / ownership matrix

| Pipeline | Dependencies | Owner/model route | Exact file ownership | Gate / integration |
| --- | --- | --- | --- | --- |
| P0 shared expansion contracts | None | Commander `openai/gpt-6-luna` | `src/lib/hrExpansionContracts.ts`, P0 report/audit | type/build/focused existing HR regression; signed checkpoint |
| WS-A new-work intelligence | P0 | Native workgroup, requested DeepSeek Free (runtime unverified) | `src/lib/hrWorkIntelligence.ts`, its test, `src/components/HrWorkIntelligencePanel.tsx`, its test | deterministic dimensions/source references/no invented terms; integrates inside existing job editor in P4 |
| WS-B process redundancy | P0 | Native workgroup, requested MiMo Free (runtime unverified) | `src/lib/hrProcessRedundancy.ts`, its test, `src/components/HrProcessRedundancyPanel.tsx`, its test | duplicate data/handovers/approvals/docs/manual/responsibility; no mandatory-control removal; integrates in Process Management |
| WS-C interview assistant | P0 + existing Job/Requirements contracts | Native workgroup, authorized free route, runtime unverified | `src/lib/hrInterviewAssistant.ts`, its test, `src/components/HrInterviewWorkspace.tsx`, its test | questions trace to requirement IDs/source; synthetic example; no applicant evaluation; integrates in HR Intelligence |
| WS-D approval workflow | P0 + existing `HrProcessDraft` | Native workgroup, authorized free route, runtime unverified | `src/lib/hrApprovalWorkflow.ts`, its test, `src/components/HrApprovalWorkflowPanel.tsx`, its test | stage/role/input/dependency and sequential/parallel analysis; no execution; integrates in Process Management |
| WS-E communication assistant | P0 | Native workgroup, authorized free route, runtime unverified | `src/lib/hrCommunicationTemplates.ts`, its test, `src/components/HrCommunicationWorkspace.tsx`, its test | editable DE/EN templates, preview and explicit local copy; no send/integration; activates Communication |
| WS-F deadline intelligence | P0 + process step interface | Native workgroup, authorized free route, runtime unverified | `src/lib/hrDeadlineIntelligence.ts`, its test, `src/components/HrDeadlineWorkspace.tsx`, its test | explicit ISO dates, durations/dependencies/conflicts/overdue/critical path; no scheduler/notifications; integrates in Process Management |
| P4 shared integration | WS-A–WS-F focused gates | Commander only | `HrWorkspaceShell.tsx`, `HrJobDescriptionWorkspace.tsx`, `HrProcessWorkspace.tsx`, `i18n.tsx`, `styles.css`, shared E2E/integration tests | serialize shared files; hidden/inert Career isolation, local-only processing, DE/EN/responsive/A11y |
| P4 independent review | Integrated P3 | Native read-only reviewer, free route only, runtime unverified | no writes | findings disposition; no review PASS claim without actual result |

**Schedule:** P1 WS-A and WS-B parallel; P2 WS-C and WS-D parallel after their interfaces are available; P3 WS-E and WS-F parallel; P4 Commander integrates shared UI/i18n/CSS and runs independent review; P5 final tests/checkpoint. Disjoint ownership is mandatory. Each completed package gets focused tests, diff/secret audit, signed commit and push. Stop/rollback condition: preserve branch and stop for any review blocker, P0/contract mismatch, unapproved API/persistence/AI/RIS change, or failing isolation gate; maximum three targeted rework rounds.

## Reuse and boundaries

- Existing `HrWorkspaceShell`, `HrNavigationSectionId`, `Card`, `Badge`, `DashboardNavigation`, shared design tokens and `workspace.hr.*` localization.
- Existing `HrJobDescriptionDraft`, `HrRequirementsAnalysis`, `HrProcessDraft`/`HrProcessStep` and deterministic helpers remain the base; expansion contracts below are only the minimum new domain edges.
- No changes to `App.tsx`, API/BFF, RIS, AWS/Cognito, storage, external AI, candidate ranking/profile, message sending, process execution, notifications or dependencies.
- Managerial process and hiring suggestions remain human-reviewed; requirements/interview tools cannot rank applicants or make decisions.

## Shared expansion contracts

`src/lib/hrExpansionContracts.ts` defines:
- eight new-work dimensions and source-referenced `missing`/`mentioned`/`ambiguous` findings;
- interview questions/categories/follow-ups/requirement source references and editable agenda/duration;
- interview safety warnings linked to a source requirement (sensitive/discriminatory criteria are excluded from question generation and surfaced for human review);
- process-redundancy issue categories and source-step references;
- approval-stage role/input/dependency and sequential/parallel model;
- seven local communication template IDs, subject/body/placeholders;
- ISO-date deadline activity, expected duration, explicit-confirmed date marker, pending/complete status and local analysis results.

No applicant identity or score, external capability, persistence adapter, message-send operation or process-execution method is defined.

## Managed-run limitation

`MAYS-OPENCODE-GO` remains active and controller validation previously passed. Its registered `mays-jobsearch` repository points to `/home/dci-student/projects/Mays-Jobsearch`, outside the authorized XREPO workspace. No managed writes will use that path. Parallel workgroups use native unmanaged sessions with disjoint files; actual runtime model must be reported `MODEL_UNVERIFIED` unless the session attests it. Guard status at P0: 0 running slots, `maxConcurrent=2`; verified free catalog entries `opencode/deepseek-v4.1-flash-free` and `opencode/mimo-v2.6-flash-free` are active and $0 in catalog. No extra billing.

## Test evidence

| # | Command | Exit code | Result |
| --- | --- | --- | --- |
| 1 | `npm run build` | `0` | PASS — TypeScript + Vite; existing warnings only |
| 2 | `npx vitest run --maxWorkers=1 src/lib/useAccessibleDialog.test.tsx src/components/HrWorkspaceNavigation.test.tsx src/components/DashboardV2.workspaceMode.test.tsx src/components/WorkspaceModeSettings.test.tsx src/lib/workspaceMode.test.ts src/lib/hrNavigation.test.ts src/lib/hrDemoData.test.ts src/components/HrDemoOverview.test.tsx src/lib/hrJobDescriptionAnalysis.test.ts src/components/HrJobDescriptionWorkspace.test.tsx src/lib/hrRequirementsAnalysis.test.ts src/components/HrRequirementsWorkspace.test.tsx src/lib/hrProcessAnalysis.test.ts src/components/HrProcessWorkspace.test.tsx src/components/MocefCockpitContract.test.tsx src/components/MobileProfileNavigationContract.test.tsx src/components/DashboardV2.expandedNavigation.test.tsx` | `0` | PASS — 17 files, 148/148 tests |
| 3 | `git diff --check` | `0` | PASS |

## Required audit points

### 1. current status

`P0 INTERFACES/OWNERSHIP/DEPENDENCIES DEFINED AND BASELINE VERIFIED — expansion workstreams not started.`

### 2. audit date/time

`2026-12-26; exact report-writing time UNKNOWN.`

### 3. current Git branch and HEAD

`resume/jm-hr-workspace-isolation-acceptance-01 @ 04c37b045d592127f7724aaaac9e3ebf46520a18` before P0 checkpoint.

### 4. audit scope

P0 task breakdown, prior Alpha contracts and reusable HR modules. Out of scope: new task feature implementations before P0 check; APIs, persistence, RIS/AWS, external AI, automatic decisions, main merge/release/deployment.

### 5. completed audit sections

- P0 current Alpha and interfaces inventory — DONE.
- P0 shared expansion contract — DONE.
- P0 dependency/file ownership/integration plan — DONE.
- P0 actual model/guard/managed-controller capability check — DONE; managed repository binding is outside authorized workspace.
- P0 baseline build/focused suite/diff — PASS.

### 6. actual findings

- `[BOUNDARY]` Managed controller’s configured Jobsearch path is a sibling checkout outside the authorized workspace; no controlled write was executed there.
- `[REUSE]` P1 can consume current HR draft/process contracts without changing their definitions; expansion-specific contracts are separated in `hrExpansionContracts.ts`.
- `[SCHEDULING]` P1 A/B, P2 C/D, P3 E/F have disjoint new-file ownership; shared shell/i18n/CSS is serialized to Commander.

### 7. evidence / file references

- `src/lib/hrAlphaContracts.ts` — current Alpha data contracts.
- `src/lib/hrExpansionContracts.ts` — new Orchestra 02 contracts.
- `src/components/HrWorkspaceShell.tsx` and existing HR component modules — integration points.
- `/home/dci-student/projects/mays-opencode-agents/config/projects.json` — controller path evidence; used read-only.
- Model catalog lookup — DeepSeek/MiMo free model IDs active and cost $0; runtime attestation not implied.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: YELLOW — P0 plan is ready; feature implementation begins only after the P0 checks/checkpoint.`

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

### 10. Git status

P0 contract/report only; check before staging and preserve all unrelated work.

### 11. files changed, if any

- `src/lib/hrExpansionContracts.ts`
- `docs/reports/MAYS-HR-FUNCTIONAL-EXPANSION-ORCHESTRA-02-P0-EXECUTION_LOG.md`
- `docs/AI_AUDITLOG.md`
- `docs/AI_AUDITINDEX.md` (generated)

### 12. explicit confirmation when no files were changed

`NOT_APPLICABLE — files changed (see point 11).`

### 13. open questions

- None for P0. Controller writes remain unavailable due path policy; this does not block the authorized native fallback.

### 14. risks

- Native unmanaged sessions cannot enforce MAYS checkpoints/cost/workspace permissions; report that limitation accurately.
- Deterministic analysis must remain framed as guidance, not employer fact, legal validation or automatic decision.

### 15. recommended next actions

1. Run baseline HR focused tests/build and sign/push P0 — Commander.
2. Start WS-A (DeepSeek Free) + WS-B (MiMo Free) in parallel, disjoint owned files, then checkpoint each package — Commander/workgroups.
3. Keep `feature/agent-jm-hr-workspace-settings-01`; no main merge/release/deployment — Commander.

### 16. current resume point

`P0 baseline build + HR focused 148/148 + diff checks pass. Create signed P0 checkpoint, then start P1 WS-A/WS-B in parallel.`
