# MAYS-HR-INTELLIGENCE-CONSOLIDATION-ORCHESTRA-03 — P3 WS-E MOCEF Reuse Discovery

## Mandatory metadata

| Field | Value |
|---|---|
| Task ID | `MAYS-HR-INTELLIGENCE-CONSOLIDATION-ORCHESTRA-03-P3-WS-E` |
| Subtask ID | `WS-E JM-HR-MOCEF-REUSE-DISCOVERY-01` |
| Work branch | `resume/jm-hr-workspace-isolation-acceptance-01` → remote `feature/agent-jm-hr-workspace-settings-01` |
| Worktree | `/home/dci-student/projects/mays-xrepo-orchestration/worktrees/jm-hr-workspace-isolation-acceptance-01` |
| Base commit | `d0317c4c81cf47ed1b5f9f55a0f691bcbcb177df` |
| Agent role | Commander / read-only MOCEF discovery |
| Actual model | `openai/gpt-6-luna` |
| Session / run ID | Current Commander session (not exposed as a `ses_...` identifier) |
| Execution mode | `NATIVE_UNMANAGED` |
| Cost status | `UNKNOWN`; free workgroup quota was exhausted; no paid fallback used |
| Review verdict | `NOT_REVIEWED` |
| Checkpoint and resume point | Discovery report checkpoint pending; resume P3 WS-F integration/E2E after sign/push |

## Exact reusable MOCEF mechanisms

| Mechanism | Reusable implementation and evidence | HR reuse boundary |
|---|---|---|
| Export builder / selected fields | `src/lib/mocef/export.ts:7-16,33-84,128-167` — `MocefExportSelection`, snapshot builder, size/partition guards. `src/components/MocefExchangeWorkspace.tsx:715-777,1207-1284` — list/selection/export controls. | Reuse interaction pattern and “selected fields” concept; do not add HR fields to application snapshot/schema. HR needs separate export allowlist, sensitivity warning and no default export of candidate-like communication placeholder values. |
| Serialization / format versioning | `src/lib/mocef/serializer.ts:4-24,33-49` — stable stringify, SHA, markdown JSON code block, 1 MiB cap; `src/lib/mocef/types.ts:12-18,133-172` — formats/version/kinds and distinct Career type. | Use a separate HR format ID + independent schema version. Low-level serialization/size patterns can be adapted; do not reuse/extend `MocefApplicationDocument` or `MocefCareerDocument`. |
| Import file processing | `src/components/MocefExchangeWorkspace.tsx:864-898` — max-size check, browser `File.text()`, epoch guard, empty/read-failure handling, content detection; `:1379` file control. | Reuse local file processing and stale-read guard; HR parser must validate its own content and ignore filename/MIME as authority. |
| Parse/validation | `src/lib/mocef/parser.ts:60-71,356-411,416-432,434-466`; `src/lib/mocef/json.ts:3-84` — strict duplicate-key/depth/trailing-data JSON parser, allowlisted keys, format/version/kind/scope limits and 1 MiB limit. Career validator explicitly describes itself as envelope/array-bound only (`parser.ts:414-416`). | Reuse strict-parse/size/allowlist patterns. Existing parser validates only application or Career formats; a new HR envelope will be rejected and must use its own strict validator. Do not route HR data through Career validation. |
| Preview / confirmation | `src/components/MocefExchangeWorkspace.tsx:787-846,1009-1027,1788-1792`; `src/components/MocefWorkflowPanel.tsx` — parse → read-only classification or session preview → explicit confirmation/workflow. | Reuse review-before-apply UX. HR import must preview proposed local draft changes and require explicit owner action; no process/approval execution, no communication send, no auto-apply. |
| Versioning / stale previews | `src/lib/mocef/preview.ts:79-117,411-441,506-555` — repository/context binding and fingerprint over document, repository identity, context and versions; apply rechecks inside the batch lock. Per-operation `expectedVersion` used for Career application updates (`:290-291,473-500`). | HR has no repository version; proposal needs a deterministic source snapshot/hash binding to current in-memory workspace state, plus stale-preview invalidation. It must not pretend `expectedVersion` exists in HR contracts. |
| Conflict handling | `src/lib/mocef/preview.ts:23-77,283-320,390-425`; `src/lib/mocef/importPresentation.ts:1-80,90-139` — explicit status taxonomy, policy-blocked/unknown buckets fail closed, real conflicts separate from no-op; UI safe diagnosis maps reasons and hides unknown raw details. | Reuse fail-closed classification and read-only conflict summary. Never apply unknown categories, dangling dependencies, unsupported schema versions or stale source snapshots. HR conflict semantics need a separate contract. |
| Reset / discard | `src/components/MocefExchangeWorkspace.tsx:510-529,540-577,848-862,919-949` — clear selection/preview/confirmation/errors on explicit reset/close, prompt for unsaved state, collapse retains draft. | Reuse explicit reset/discard confirmation and collapse-retains-input behavior. Keep per-HR-module local drafts separate from Career state. |
| Import component / validation UX | `src/components/ExchangeImportDialog.tsx`, `src/components/MocefWorkflowPanel.tsx`, `src/lib/import/exchangeImportDetection.ts` (local grep/imports) — shared target selection/handoff and validation preview pattern. | Reuse accessible preview/confirmation and local file UX only; HR is a separate target and receives its own document validator and field policy. |

## HR data category / field matrix (discovery only)

| Category | Source vs derived / fields | Required vs optional (current source contract) | Temporary state | Potential sensitivity | Export suitability | Import suitability / reuse |
|---|---|---|---|---|---|---|
| Job description draft | User-authored `HrJobDescriptionDraft`: `title`, `originalDescription`, `responsibilities`, required/optional qualifications, employment conditions, benefits (`src/lib/hrAlphaContracts.ts:37-45`). | All fields are strings; contract does not mark them required. For a useful exchange, recommend `title` + at least one source text field; other strings optional. | Shell React state; no HR persistence adapter. | Confidential role/company/benefit details; source text may accidentally include personal data. | Suitable only when explicitly selected by the owner; warn that source text is exported verbatim and allow field-level opt-out. | Suitable as a **new editable draft**, never silently replace the existing original; strict field/length validation and preview/explicit confirmation. Reuse `HrJobDescriptionDraft` unchanged. |
| Requirements analysis | Derived from job-description fields: `requirements[]` (`id,text,originalText,category,importance,sourceField,sourceText`) and `issues[]` (`kind,explanation,sourceText,affectedRequirementIds,proposedCorrection`) (`hrAlphaContracts.ts:69-100`). | Source text and generated arrays can be empty; ids/category/importance are required per item. | Computed in component/local render; no persisted analysis. | Requirements can contain sensitive/discriminatory criteria and confidential role info. | Not default-exportable; if included, mark as derived snapshot and warn/source-link it. | Do not import/apply as authoritative requirements; recompute from imported job draft and show any prior snapshot read-only. Reuse existing analysis contract only as a derived result. |
| New Work analysis | Derived `HrWorkDimensionFinding`: dimension, missing/mentioned/ambiguous status, source excerpt, explanation, suggestion (`hrExpansionContracts.ts:9-25`). | One finding per dimension; source excerpt may be empty; no authoring input. | Derived from in-memory Job Description draft. | Mirrors confidential employment terms/benefits and source excerpts. | Optional read-only derived report only; prefer recompute. | Not suitable for mutation/import; recalculate from the validated job draft. |
| Interview agendas | Derived `HrInterviewPlan` plus user-editable `agenda[]` title/duration/question IDs; questions retain requirement source references and safety warnings (`hrExpansionContracts.ts:27-67`). | Objective/questions may be empty fallback-based; agenda item needs id/title/nonnegative duration/question IDs. | Agenda overrides are component memory; plan recalculates from job draft/language. | No applicant data by contract; user edits could include personal data. Role-specific questions may be confidential. | Agenda-only export is suitable if owner selects it; exclude applicant identities and retain synthetic-only examples as synthetic. Questions/source refs may be included as derived review data. | Can import agenda as a separate user-editable draft after validation/confirmation; recompute generated questions/warnings from current job requirements. Never import applicant responses or score. |
| Communication drafts | Template id/category, editable subject/body, placeholder map and rendered preview (`HrCommunicationTemplate`, `hrCommunicationTemplates.ts`, component state in `HrCommunicationWorkspace.tsx`). | Template id/category/subject/body/placeholders required; values may be blank; all 7 known template IDs only. | Per-template React memory; no storage or send path. | Placeholder values may be names/contact details, status or other candidate/employee personal information. | **Sensitive by default**; do not export placeholder values by default. Allow only explicit user selection/redaction; templates without user data are safer to export. | Preview-only draft import after known-template/placeholder validation; requires explicit user confirmation. Must never send or trigger an integration. |
| Process definitions | `HrProcessDraft` name/objective/steps; each step has id/title/responsible role/inputs/outputs/dependency IDs/manual/approval flags (`hrAlphaContracts.ts:102-117`). | Name/objective/steps required by TS shape but may be blank/empty; step IDs and booleans are required. | Original/proposal state in `HrProcessWorkspace`; memory only. | Organizational roles, internal process inputs/outputs and approval controls may be confidential. | Suitable only with explicit owner selection; source/proposal distinction and approval-control warning must be preserved. | Suitable for preview into a **separate proposal**, not execution; validate unique IDs, references/cycles and required approval flags. Never overwrite original automatically. Reuse `HrProcessDraft`/`HrProcessStep`. |
| Redundancy findings | Derived `HrProcessRedundancyAnalysis.issues[]` with kind/explanation/source step IDs/source text/suggestion (`hrExpansionContracts.ts:69-89`). | Issues may be empty; each finding's `sourceStepIds`/`sourceText` support references. | Recomputed from current original process; any preview state remains local. | Source text/steps can reveal internal processes. | Optional read-only snapshot with source version/hash and heuristics disclaimer; do not export as confirmed fact. | Not importable as a change set; recalculate from process, present old finding only for comparison. |
| Approval workflows | Derived `HrApprovalWorkflowAnalysis`: stages/roles/inputs/dependencies/modes, missing responsibility, bottlenecks, suggestions (`hrExpansionContracts.ts:91-118`). Mode toggles are local panel state, not part of `HrProcessDraft`. | Stages may be empty; stage fields are derived; `modeByStepId` optional. | Analyzer output and mode toggles in component memory. | Internal approver roles and decision inputs can be confidential. | Optional read-only report; include source hash and clearly mark local suggested modes; no measured wait time exists. | Do not import workflow output independently; derive from validated process draft and require human review. Keep mandatory approvals. |
| Deadline analysis | Editable `HrDeadlineDraft`: explicit `asOfDate` and activities (`stepId,title,responsibleRole,dueDate,expectedDurationDays,dependency IDs,confirmed,status`); `HrDeadlineAnalysis` issues/critical IDs are derived (`hrExpansionContracts.ts:137-173`). | Draft date is required string but can be blank/invalid; activity fields required; analysis can have no issues. Durations are expected, not measured. | Component/local process state; P3 sync preserves field-level edits, no persistence. | Dates, responsible roles and schedules may reveal employee/process information. | Editable deadline draft is exportable only by explicit selection; always label estimated vs confirmed; derived findings should be recomputed. | Previewable only after strict ISO-date, dependency and status validation; preserve confirmed flags, no scheduling/notifications/calendar. |
| Bureaucracy Dashboard results | Derived from original/proposal processes, redundancy/approval/deadline analyzers; count metrics, complexity deltas, source refs, duration provenance (`hrBureaucracyDashboard.ts`). | Counts are calculated; duration estimates require explicit `expectedDurationDays`; waiting time is unavailable; no measured source exists. | Computed per React render from current drafts; no persistence. | Inherits process confidentiality; time-savings estimates may be sensitive/misread. | Suitable only as a labelled read-only report; export provenance/basis/source references and avoid implying realized savings. | Not importable or authoritative; recompute from imported source drafts, never restore stale dashboard numbers as live results. |

## Proposed HR exchange format (proposal only; NOT implemented)

Keep the Career `mays.career-context` schema and application `mays.application-exchange` schema untouched. Proposed independent envelope:

```json
{
  "format": "mays.hr-workspace-exchange",
  "schemaVersion": 1,
  "kind": "selected-drafts",
  "documentId": "owner-generated-id",
  "generatedAt": "ISO-8601 timestamp",
  "language": "de",
  "producer": { "kind": "jobsearch", "name": "mays-job-matcher" },
  "exportScope": "owner-selected-fields",
  "sources": [{ "section": "process", "sourceRevision": "local-snapshot-hash" }],
  "data": {
    "jobDescription": { "kind": "editable-source", "fields": {} },
    "process": { "kind": "editable-source", "original": {}, "proposal": {} },
    "deadlines": { "kind": "editable-source", "draft": {} },
    "interviewAgenda": { "kind": "editable-agenda", "items": [] },
    "communicationDrafts": { "kind": "editable-drafts", "templates": [] },
    "analysisSnapshots": { "kind": "read-only-derived", "items": [] }
  }
}
```

Proposed rules: distinct parser/validator and namespace; strict allowlisted keys, 1 MiB cap, nesting/array bounds, unique local IDs, source snapshot hash, explicit export field consent/preview, redaction/opt-out for placeholder values, and `kind` distinguishes editable-source/editable-draft/read-only-derived. On import: parse locally, validate, show field-level before/after/conflict preview bound to current local source revision, require explicit confirm to create a new draft; derived analyses are never applied and are recomputed; preserve original and never execute a process/approval/send. Unsupported/unknown entries fail closed. No per-person applicant data is introduced by this proposal.

## Mandatory audit points

### 1. current status

`WS-E DISCOVERY COMPLETE / READ-ONLY; NO HR MOCEF IMPLEMENTATION. P3 WS-F browser/integration verification remains next.`

### 2. audit date/time

`2026-12-26; exact time UNKNOWN.`

### 3. current Git branch and HEAD

`resume/jm-hr-workspace-isolation-acceptance-01 @ d0317c4c81cf47ed1b5f9f55a0f691bcbcb177df` before report checkpoint.

### 4. audit scope

Local Jobsearch MOCEF implementation/components/contracts only, read-only. Out of scope: editing Career MOCEF schemas, HR exchange implementation, external repositories/services, APIs, persistence, RIS/AWS/Terraform, main merge/release.

### 5. completed audit sections

- Export/serialization/version mechanisms — DONE.
- Import/local-file/validation/preview/reset mechanisms — DONE.
- Version binding/stale/conflict handling — DONE.
- HR category source/derived/required/optional/sensitivity/export/import matrix — DONE.
- Proposed separate HR exchange envelope — DONE (proposal only).
- Product changes/tests/build — NOT_RUN (discovery only).

### 6. actual findings

- `[VERIFIED]` MOCEF currently supports separate application and Career formats; HR data is not part of either contract (`src/lib/mocef/types.ts:12-18,133-172`).
- `[VERIFIED]` File content is size-checked and parsed locally; name/MIME are not trusted as format authority (`MocefExchangeWorkspace.tsx:864-898`; `parser.ts:434-466`).
- `[VERIFIED]` Import preview is bound to repository/context and versioned state; stale apply fails closed (`preview.ts:411-441,506-555`).
- `[VERIFIED]` Career validator is envelope/array-bound only, not a semantic HR validator (`parser.ts:414-431`).
- `[BOUNDARY]` No Career or application schema was modified; no HR import/export was implemented.

### 7. evidence / file references

- `src/lib/mocef/types.ts:12-18,41-57,59-68,70-152,154-172` — separate existing formats, application vs Career contracts.
- `src/lib/mocef/serializer.ts:33-49` — markdown/JSON serializer and size limit.
- `src/lib/mocef/json.ts:3-84` — strict JSON parser.
- `src/lib/mocef/parser.ts:356-466` — strict application/Career format and version validation.
- `src/lib/mocef/export.ts:7-16,33-84,128-167` — field-selection/export builder.
- `src/lib/mocef/preview.ts:79-117,217-229,411-441,506-555` — preview binding, fingerprint, apply recheck.
- `src/lib/mocef/importPresentation.ts:1-80,90-139` — fail-closed presentation and conflict classification.
- `src/components/MocefExchangeWorkspace.tsx:510-577,787-846,864-898,1009-1027,1379,1788-1792` — local file/reset/parse/preview/confirm flow.
- No tests/build run for this read-only discovery.

### 8. GREEN / YELLOW / ORANGE / RED / GRAY classification

`CLASSIFICATION: YELLOW — discovery and matrix complete; format is proposal-only and no implementation or semantic HR validator exists.`

### 9. Terraform checks actually executed and their results

`NOT_APPLICABLE — this repository contains no Terraform, so no Terraform check was executed.`

### 10. Git status

No product files changed in WS-E; this report/audit/index are documentation checkpoint files.

### 11. files changed, if any

- `docs/reports/MAYS-HR-INTELLIGENCE-CONSOLIDATION-ORCHESTRA-03-P3-WS-E-MOCEF-DISCOVERY-EXECUTION_LOG.md`
- `docs/AI_AUDITLOG.md`
- `docs/AI_AUDITINDEX.md` (generated)

### 12. explicit confirmation when no files were changed

`NOT_APPLICABLE — documentation files changed; no product files were changed by WS-E.`

### 13. open questions

- Owner policy for exporting raw job/process drafts and communication placeholders — requires owner/privacy review before any implementation.
- Whether analysis snapshots should be exportable at all or always recomputed — decide before any separate HR format implementation.
- HR format/validator/version/conflict implementation remains future work; current task is discovery only.

### 14. risks

- Existing MOCEF Career validator is intentionally shallow for fact semantics; HR must not rely on it as adequate.
- Communication placeholders can contain personal data; default export must exclude or redact them.
- Derived analysis snapshots may become stale or be mistaken for facts; source hash and read-only classification required.
- No external systems or actual user data were inspected.

### 15. recommended next actions

1. Sign/push the discovery matrix — Commander.
2. Verify P3 WS-F integrated flows and browser matrix using local synthetic data — Commander.
3. Keep any HR MOCEF implementation behind a separate authorization/schema review; do not change Career MOCEF in this orchestra.

### 16. current resume point

`WS-E read-only matrix/report complete. Commit/push the discovery checkpoint, then run P3 WS-F integration/E2E. No HR MOCEF code exists or is authorized in this step.`
