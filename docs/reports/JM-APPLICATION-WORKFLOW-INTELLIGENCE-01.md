# JM-APPLICATION-WORKFLOW-INTELLIGENCE-01 — Implementation Candidate

- **Status:** `IMPLEMENTATION CANDIDATE — INDEPENDENT REVIEW PENDING`
- **Branch:** `feature/jm-application-workflow-intelligence-01`
- **Base Main:** `3ca93ae7781291b21e93e7e5072fb6bac86acc64` (2.10.1)
- **Target:** `2.12.0 PROVISIONAL` — MINOR; waits for SEO 2.11.0
- **Execution:** Native Commander; no managed Orchestra run claimed
- **Application AI/provider calls added:** none
- **RIS/AWS/Terraform/Cognito mutations:** none
- **Production data changes:** none

## 1. Implemented modules

- `src/lib/applications/workflow/types.ts`
  - modes `REVIEW_STEP_BY_STEP` and `CONFIRMED_SEQUENTIAL`
  - queue states `PENDING`, `REVIEW_REQUIRED`, `PROCESSING`, `COMPLETED`, `CONFLICT`, `FAILED`, `SKIPPED`, `PAUSED`
  - structured conflict codes including `VERSION_CONFLICT`, `TARGET_MISSING`, `CONSENT_REQUIRED`, `OWNER_FORBIDDEN`, `UNSUPPORTED_OPERATION`, `PREVIEW_STALE`, `WRITE_OUTCOME_UNKNOWN`
- `src/lib/applications/workflow/engine.ts`
  - storage-neutral orchestration over the existing `ApplicationRepository`
  - one active write at a time
  - deterministic queue transitions and dependency order
  - expected-version verification before every mutation
  - create duplicate check via `findByJob`
  - pause/resume/skip/cancel
  - read-only reconciliation for uncertain writes
  - explicit owner completion after reconciliation
  - no automatic create retry; `findByJob` alone is not treated as proof
- `src/components/MocefWorkflowPanel.tsx`
  - queue progress for applications and operations
  - step and confirmed-sequential modes
  - existing `NewApplicationForm` / `ApplicationEditForm` integration
  - explicit save and verified result before advancing
  - local errors, conflict display, pause/resume/skip/cancel
  - German/English labels
- `src/components/MocefExchangeWorkspace.tsx`
  - controlled workflow entry point in the existing MOCEF workspace
  - workflow preview does not grant write permission
  - own verified writes advance expected state; other application changes invalidate preview
- `src/lib/mocef/preview.ts`
  - optional `allowRemoteWrite` only for controlled workflow preview; atomic remote mass import remains blocked

## 2. Supported operations

| MOCEF operation | Session repository | RIS/BFF repository | Workflow |
|---|---|---|---|
| `create` | yes | yes, existing single-item POST | yes |
| `update` | yes | yes, existing PATCH with expectedVersion | yes |
| `transition_status` | yes | yes, existing status POST | yes |
| `append_history` | yes | current adapter returns `not_supported` | explicit conflict |
| `set_follow_up` | yes | yes via existing update path | yes |
| `add_cover_letter_version` | yes | current adapter returns `not_supported` | explicit conflict |
| delete/send/submit/employer contact | no | no new contract | rejected/unsupported |

Step-by-step existing-form integration currently applies to a single `create` or `update` operation per application. Other supported operations use the controlled executor and are visibly marked; no silent deletion or field loss occurs.

## 3. Session/RIS compatibility

- **Session:** existing atomic `runBatch` all-or-nothing import remains unchanged. The workflow does not replace it.
- **RIS:** sequential, non-atomic single-item operations only. Successfully saved applications are not deleted on a later failure.
- **Consent/ownership:** remote writes rely on the existing BFF authentication, owner scope and GRANTED application-storage preflight. A file cannot grant consent.
- **Uncertain writes:** `WRITE_OUTCOME_UNKNOWN` pauses the workflow. Read-only reconciliation is required; no blind retry and no automatic rollback deletion.
- **Recovery:** in-memory only. Reload recovery is not claimed; no sensitive workflow data is written to localStorage/IndexedDB.

## 4. Acceptance tests

Focused workflow/MOCEF/privacy suite: **52/52 PASS** across 8 files.  
Workflow-specific tests: **24 engine + 3 panel + 2 acceptance = 29**.

| Case | Evidence/Test | Status |
|---|---|---|
| W01 single new application | engine W01 | PASS |
| W02 multiple new applications | engine W02 | PASS |
| W03 update existing | engine W03 | PASS |
| W04 mixed create/update | engine W04 | PASS |
| W05 step-by-step prefill | engine W05 + panel create-form test | PASS |
| W06 individual step confirmation | engine W06 | PASS |
| W07 confirmed sequential | engine W07 | PASS |
| W08 skip | engine W08 | PASS |
| W09 pause/resume | engine W09 | PASS |
| W10 cancel before write | engine W10 | PASS |
| W11 no repeated completed operation | engine W11 | PASS |
| W12 expectedVersion conflict | engine W12 | PASS |
| W13 consent required | engine W13 | PASS |
| W14 session invalidation | engine W14 | PASS |
| W15 concurrent start | engine W15 | PASS |
| W16 uncertain write | engine W16 | PASS |
| W17 no create duplicate | engine W17 | PASS |
| W18 partial success/conflict | engine W18 | PASS |
| W19 unsupported fields | engine W19 | PASS |
| W20 stale preview | engine W20 | PASS |
| W21 storage mismatch | engine W21 | PASS |
| W22 draft protection | panel edit-form guard test | PASS |
| W23 dependent operations | engine W23 | PASS |
| W24 atomic session import | acceptance W24 + existing exchange suite | PASS |
| W25 export privacy/default fields | acceptance W25 + existing privacy tests | PASS |
| W26 Privacy Consent Center | `PrivacyConsentArea.test.tsx` in focused suite | PASS |
| W27 desktop/mobile workflow | Chromium/Firefox 1440/390 screenshots | PASS |
| W28 no additional AI calls | engine W28 | PASS |
| W29 no direct RIS/browser call | engine W29 + repository-port design | PASS |
| W30 local error without global ErrorBoundary | panel W30 + engine error tests | PASS |

## 5. Browser acceptance

Local session data only; no production data or live RIS writes.

- Chromium Desktop 1440×900 — [preview](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-preview-chromium-desktop.png) · [form](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-form-chromium-desktop.png) · [complete](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-complete-chromium-desktop.png)
- Chromium Mobile 390×844 — [preview](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-preview-chromium-mobile.png) · [form](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-form-chromium-mobile.png) · [complete](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-complete-chromium-mobile.png)
- Firefox Desktop 1440×900 — [preview](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-preview-firefox-desktop.png) · [form](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-form-firefox-desktop.png) · [complete](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-complete-firefox-desktop.png)
- Firefox Mobile 390×844 — [preview](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-preview-firefox-mobile.png) · [form](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-form-firefox-mobile.png) · [complete](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/workflow-complete-firefox-mobile.png)

All four runs completed with no page errors. The browser flow used session-only synthetic data and did not save production data.

## 6. Commands and evidence

- Focused suite: [focused-workflow-tests.log](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/focused-workflow-tests.log) — 52/52 PASS
- Build/TypeScript: [build.log](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/build.log) — PASS
- API syntax: [api-syntax.log](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/api-syntax.log) — PASS
- Release consistency: [release-check.log](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/release-check.log) — PASS
- Final full suite: [full-suite.log](assets/JM-APPLICATION-WORKFLOW-INTELLIGENCE-01/full-suite.log) — 2797 PASS / 5 skipped (serial final run; one parallel report-index drift was isolated and resolved; standalone index test 22/22).

## 7. Known limitations

1. Step-by-step existing-form integration covers one create or one update operation per application; other operations use the controlled executor.
2. Workflow state is in memory only; browser reload recovery is not claimed.
3. Remote `append_history` and `add_cover_letter_version` are not supported by the current adapter and are explicit conflicts.
4. RIS remains non-atomic; no automatic rollback deletion.
5. Independent review is still pending.
6. 2.12.0 is provisional and must wait for SEO 2.11.0 integration.
7. No final release candidate, tag, deployment or Main merge is included.

## 8. Review and release dependency

- Preferred independent reviewer: `opencode-go/claude-haiku-5-5`.
- No independent review verdict is claimed yet.
- Release dependency: SEO 2.11.0 / PR #116 must be completed and integrated before 2.12.0 final-release preparation.

**NEXT:** independent review, any bounded corrections, final signed commit, feature-branch push and separate draft PR.
