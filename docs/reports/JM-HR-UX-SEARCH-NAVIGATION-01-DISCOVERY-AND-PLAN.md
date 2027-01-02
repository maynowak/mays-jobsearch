# JM-HR-UX-SEARCH-NAVIGATION-01 — HR Workspace Search & Navigation

> **Implementation update (2026-12-30):** Owner approved WP0 (`IMPLEMENTATION_AUTHORIZED: true`). WP1–WP4 were implemented and verified locally on `feature/jm-hr-ux-search-navigation-01`; see **§13 Implementation WP1–WP4 — Acceptance Evidence**. The discovery sections below are preserved as the historical baseline; their `PLANNED / NOT_RUN` and `IMPLEMENTATION_NOT_AUTHORIZED` statements describe the discovery checkpoint only. No push, integration/main merge, release, tag, deployment or R05 change was performed.

## Discovery and Implementation Plan

| Field | Value |
| --- | --- |
| Task ID | `JM-HR-UX-SEARCH-NAVIGATION-01` |
| Mission | `HR_WORKSPACE_SEARCH_NAVIGATION` |
| Phase | `DISCOVERY_AND_IMPLEMENTATION_PLAN` |
| Status | `DISCOVERY_COMPLETE / PLAN_PREPARED / OWNER_DECISION_REQUIRED / IMPLEMENTATION_NOT_AUTHORIZED` |
| Target | `POST_2_18_0` |
| Date | 2026-12-30 |
| Discovery branch | `discovery/jm-hr-ux-search-navigation-01` |
| Base commit | `8fc5d1f1d16ad01314de81a7cb659d667d6ba4a2` (local integration head; product code identical to pushed integration product commit `368672c9…` and docs head `9a72dab7…`) |
| Scope | Discovery, architecture/UX/data/navigation design, reuse/risk analysis, acceptance plan, bounded implementation plan, Owner decision template only |
| Implementation | **NOT AUTHORIZED** — no product code, tests, API, RIS, AWS, TLS, storage, persistence, external search service or analytics was added |
| Validation | Read-only repository inspection only; no implementation tests were run in this discovery phase |

> **Status boundary:** This document does not implement search and does not alter the release candidate, integration branch, `main`, R05 package/status, or any deployment. All 16 acceptance cases are `PLANNED / NOT_RUN`.

---

## 1. Executive summary

The HR workspace is already a substantial local React/TypeScript application with seven navigation sections, six functional modules (Settings is an explicit placeholder), ten existing quick-navigation targets, and multiple embedded tools. It has **no cross-workspace search** today: navigation is section/quick-link based, and in-module filtering exists only for Requirements views and New Work statuses.

The recommended direction is a **client-side, derived search** in the existing HR shell:

1. Build a readonly search record set from the current shell snapshots/readable component state, using existing deterministic analysis functions and stable source IDs.
2. Place a labelled search field in the HR shell header/workspace top area, accessible on desktop and mobile, with live grouped results and area/safety filters.
3. Reuse existing navigation destinations, disclosure/tab controls, `HighlightedText` (safe React `<mark>`), `useAccessibleDialog`, `DashboardNavigation`/`DashboardSectionSwitcher` patterns, UI primitives and existing DE/EN i18n.
4. Navigate only: search selection opens the exact section/subview/disclosure, scrolls/focuses the target and offers existing editing controls. Search never changes safety classifications, never creates questions/agenda entries, never persists queries/results and never makes a network request.

No backend API, external search engine, new persistence, RIS change, AWS/TLS change or new dependency is proposed. The main implementation choices requiring Owner confirmation are scope inclusion for HR Overview and Data Exchange, whether communication placeholder values are searchable, and the exact inline-versus-overlay presentation and result caps.

---

## 2. Discovery method and verified repository reality

Read-only inspection of the current repository at the discovery base verified the following source areas:

- Shell/navigation: `src/components/HrWorkspaceShell.tsx`, `src/lib/hrNavigation.ts`, `src/components/ui/DashboardNavigation.tsx`.
- HR modules: `src/components/HrDemoOverview.tsx`, `HrJobDescriptionWorkspace.tsx`, `HrWorkIntelligencePanel.tsx`, `HrRequirementsCockpit.tsx` (exported by `HrRequirementsWorkspace.tsx`), `HrInterviewWorkspace.tsx`, `HrProcessWorkspace.tsx`, `HrProcessRedundancyPanel.tsx`, `HrApprovalWorkflowPanel.tsx`, `HrDeadlineWorkspace.tsx`, `HrBureaucracyDashboard.tsx`, `HrCommunicationWorkspace.tsx`, `HrDataWorkspace.tsx`.
- Contracts and deterministic logic: `src/lib/hrAlphaContracts.ts`, `hrExpansionContracts.ts`, `hrDemoData.ts`, `hrJobDescriptionAnalysis.ts`, `hrWorkIntelligence.ts`, `hrRequirementsAnalysis.ts`, `hrInterviewAssistant.ts`, `hrProcessAnalysis.ts`, `hrProcessRedundancy.ts`, `hrApprovalWorkflow.ts`, `hrDeadlineIntelligence.ts`, `hrBureaucracyDashboard.ts`, `hrCommunicationTemplates.ts`, `hrWorkspaceData.ts`.
- Shared UI/accessibility/localization: `HighlightedText.tsx`, `ui/Badge.tsx`, `ui/Button.tsx`, `ui/Card.tsx`, `ui/DashboardNavigation.tsx`, `useAccessibleDialog.ts`, `FieldClear.tsx`, `i18n.tsx`, `styles.css`.
- Existing HR tests and browser matrix: `src/components/Hr*.test.tsx`, `src/lib/hr*.test.ts`, `tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs`.

No claim below is based on an assumed component. Areas that do not exist as independent modules are explicitly marked as embedded or placeholder.

---

## 3. Deliverable 1 — Architecture and component inventory

### 3.1 Workspace shell and state ownership

`HrWorkspaceShell` is the single HR shell mounted in HR workspace mode. It keeps local in-memory React state for:

- `jobDescriptionDraft` — owned by the shell and controlled into job description, requirements and interview components.
- `requirementsSnapshot` — supplied by `HrRequirementsCockpit` through `onSnapshotChange`.
- `interviewSnapshot` — supplied by `HrInterviewWorkspace` through `onSnapshotChange`.
- `processSnapshot` — supplied by `HrProcessWorkspace` through `onSnapshotChange` (original, proposal, deadline draft, approval analysis, edited flags).
- `communicationSnapshot` — supplied by `HrCommunicationWorkspace` through `onSnapshotChange` (all template drafts plus selected template id).
- `hrWorkspaceData` — a `useMemo` read model built by `buildHrWorkspaceReadModel` for Data Exchange (datasets/relationships derived from the current snapshots; not persisted).
- `activeSection`, quick destination, pending scroll/focus target, `layoutVariant`, New Work disclosure and Interview disclosure state.
- There is **no shell-level search query/index state**, no URL query binding, and no cross-module search service.

`HrDemoOverview` keeps its own local synthetic `HrDemoSnapshot` state (`useState(createHrDemoSnapshot)`) and reset/activity-toggle actions. It is **not** lifted into the shell snapshot today.

Module roots are all mounted with `hidden`/`inert` toggling; this preserves local component state while switching sections. `handleQuickNavigate` sets the section and disclosure flags and scrolls/focuses a target through `pendingTargetId`.

### 3.2 Module and embedded-area inventory

| # | Area / entry point | Repository location | Existing implementation and local data | Searchable content (verified) | Stable addressing / edit path already present | Existing navigation/filter behavior | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | HR Overview | `HrDemoOverview.tsx`, `hrDemoData.ts`, section `overview` | Implemented synthetic overview: 3 positions, 2 processes, 3 activities; local reset; activity complete/reopen toggle | Position title/department/status, process title/step count/status, activity title/detail/status (labels via i18n) | Headings `hr-demo-positions-heading`, `hr-demo-processes-heading`, `hr-demo-activities-heading`; activity toggle button; no shell snapshot yet | Buttons navigate to `processManagement` and shortcuts to `recruiting` / `hrIntelligence`; no search/filter | Functional demo/local; no shared read snapshot |
| 2 | Stellenbeschreibung / Job Description | `HrJobDescriptionWorkspace.tsx`, section `recruiting` | Implemented editor: `title` + 6 textarea fields (`originalDescription`, `responsibilities`, `requiredQualifications`, `optionalQualifications`, `employmentConditions`, `benefits`); live assessment, group disclosures, readonly preview, staged replacement confirmation dialog | All 7 field texts; derived completeness/missing fields/ambiguous phrases/suggestions | `hr-job-workspace-title`; `data-hr-job-field`; `data-hr-job-editor-section` (`role`, `responsibilities`, `conditions`); preview `data-hr-job-preview`; inputs/textareas editable in place | Quick target `jobDescription`; no filter/search; collapsible groups | Implemented local-only |
| 3 | New Work Intelligence | `HrWorkIntelligencePanel.tsx`, embedded inside `recruiting` via disclosure `data-hr-panel-disclosure="newWork"` | Implemented 8 dimensions (`workingTime`, `remoteHybrid`, `flexibility`, `professionalDevelopment`, `benefits`, `roleTransparency`, `responsibilityAutonomy`, `collaborationCulture`); findings statuses `missing`/`ambiguous`/`mentioned`; source excerpt and suggestion; confirmed-text dialog appends to target job field | Dimension labels/statuses/explanations, source text and suggestions; current job draft determines findings | `hr-work-intelligence-title`; `data-hr-work-dimension`; `data-hr-work-filter`; `data-hr-work-review`; dialog `data-hr-work-dialog`, `data-hr-work-apply`; target fields are job fields | Existing status filter (all/missing/ambiguous/mentioned); quick target `newWork` opens disclosure; no text search | Implemented embedded; not a separate nav module |
| 4 | Requirements Intelligence | `HrRequirementsCockpit.tsx` (`HrRequirementsWorkspace.tsx` re-export), section `hrIntelligence` | Implemented cockpit: draft analysis (requirements rows with `id`, `text`, `originalText`, `category`, `importance`, `sourceField`, `sourceText`), 8 issue kinds, working-arrangement issue, safety warnings with `BLOCK`/`REVIEW` classification, editable source textareas and row inputs, correction dialogs, review status toggles, interview handoff | Requirement text/original/source, issue text/kind/source/proposed correction, safety warning source/explanation/classification; categories/importance; derived ALLOW/BLOCK/REVIEW from existing eligibility functions | `hr-requirements-title`; tabs `hr-requirements-tab-*`, panels `hr-requirements-panel-*`; `data-hr-requirement-card`; `data-hr-requirement-edit`; `data-hr-requirement-issue-kind`; `data-hr-requirement-filter`; safety review attributes | 5 tabs (`overview`, `requirements`, `conflicts`, `interview`, `review`); filters all/mandatory/optional/needsReview; analysis freshness state `notRun`/`current`/`stale`; quick target `requirements`; no text search | Implemented local-only; analysis can be stale relative to current draft |
| 5 | Interview Assistant | `HrInterviewWorkspace.tsx`, embedded inside `hrIntelligence` via `data-hr-panel-disclosure="interview"` | Implemented deterministic plan from current draft + effective requirements + language: objective, 4 question categories, question text/follow-ups/source refs, 6 agenda modes, editable agenda titles/durations, agenda selection/reorder, safety warnings (`BLOCK`/`REVIEW`), local example load/regenerate | Objective, question text + follow-ups + source requirement, agenda item titles, safety warning source + explanation + classification; allowed requirement-derived questions are `ALLOW`; blocked/review sources have no question | `hr-interview-title`; `data-hr-interview-question`; `data-hr-interview-category`; `data-hr-requirement-id`; `data-hr-interview-agenda-item`; agenda toggles `data-hr-interview-agenda-toggle`; `data-hr-interview-safety-warning` + classification | Quick target `interview` opens disclosure; mode/agenda controls; no search/filter; safety fail-closed filtering already enforced in plan/agenda | Implemented embedded; no persistence |
| 6 | Process Intelligence | `HrProcessWorkspace.tsx`, section `processManagement` | Implemented original/proposal comparison: process name/objective/steps (`title`, `responsibleRole`, `inputs`, `outputs`, `dependsOn`, `manual`, `approvalRequired`), step add/remove/reorder, two analysis panels, persistence-free snapshots and reset | Original/proposal process name/objective/step fields; original/proposal analysis issue text/suggestion; live derived analysis | `hr-process-title`; `data-hr-process-step`; `data-hr-process-step-summary`; proposal/editor details; `data-process-issue-id`; `data-hr-process-reset` | Quick targets open process anchors; no text search; disclosures per step; reset | Implemented local-only |
| 7 | Redundanzanalyse / Redundancy Analysis | `HrProcessRedundancyPanel.tsx`, embedded in `processManagement` (`#hr03-process-redundancy`) | Implemented deterministic redundancy findings: 7 kinds (`duplicateActivity`, `repeatedDataEntry`, `unnecessaryHandoff`, `redundantApproval`, `repeatedDocumentCreation`, `potentiallyAvoidableManualActivity`, `missingResponsibility`); source step IDs/text, explanations, suggestions; explicit confirmation dialog for safe transformations; read-only review for non-transformable kinds | Issue kind, explanation, suggestion, source text/step titles, source step IDs; original/proposal step text | Container `hr03-process-redundancy`; `data-testid="hr-redundancy-panel"`; `hr-redundancy-issue`, `data-kind`, `data-source-step-id`, review/confirm buttons | No filter/search; quick target `processRedundancy`; embedded only (no independent module) | Implemented embedded |
| 8 | Approval Workflow | `HrApprovalWorkflowPanel.tsx`, embedded in `processManagement` (`#hr03-approval-workflow`) | Implemented deterministic workflow from approval-required steps: stages with title/responsible role/required inputs/dependencies/mode; missing responsibilities, potential bottlenecks, suggestions; local sequential/parallel mode toggles; snapshot supplied to process snapshot | Stage title/role/inputs/dependency labels/mode, missing-responsibility/bottleneck findings and suggestion text; mode state | Container `hr03-approval-workflow`; `data-testid="hr-approval-stage"`, `data-stage-id`, `data-source-step-id`, `data-mode`; mode buttons; no dedicated edit fields beyond process source | Quick target `approvalWorkflow`; no filter/search; embedded only | Implemented embedded |
| 9 | Deadline Intelligence | `HrDeadlineWorkspace.tsx`, embedded in `processManagement` (`#hr03-deadline-workspace`) | Implemented local deadline draft: `asOfDate`, activities with `id`, `stepId`, title, responsibleRole, dueDate, expectedDurationDays, dependsOnActivityIds, confirmed, status; editable inputs/selects; 5 issue kinds (`overdue`, `schedulingConflict`, `criticalDependency`, `invalidDependency`, `unconfirmedEstimate`); reconciliation with process changes; explicit resolution dialogs | As-of date, activity fields, issue explanation/suggestion, critical activity labels; analysis evaluated date | `hr03-deadline-workspace`; `data-hr-deadline-activity`; `data-hr-deadline-issue`; inputs `data-hr-deadline-*`; `data-hr-deadline-resolution-dialog` | Quick target `deadlineIntelligence`; issue sections by kind; no text search/filter; embedded only | Implemented embedded/local |
| 10 | Bureaucracy Dashboard | `HrBureaucracyDashboard.tsx`, `hrBureaucracyDashboard.ts`, embedded in `processManagement` | Implemented derived 13 metrics from original/proposal/deadlines; complexity original/proposal/delta; basis `calculated`/`estimated`/`unavailable`; explicitly no measured metrics | Metric labels/values/units/bases; complexity values; source step references; all derived read-only | `hr03-bureaucracy-dashboard-title`; `data-hr-bureaucracy-dashboard`; `data-hr03-dashboard-metric`; `data-basis` | Quick target `bureaucracyDashboard`; no filter/search; embedded only | Implemented derived/read-only |
| 11 | Communication Assistant | `HrCommunicationWorkspace.tsx`, `hrCommunicationTemplates.ts`, section `communication` | Implemented local template assistant (not an AI service): 7 templates (`applicationAcknowledgement`, `interviewInvitation`, `interviewRescheduling`, `missingInformation`, `applicationStatusUpdate`, `respectfulRejection`, `internalCoordination`), 6 applicant + 1 internal, 10 placeholder names; editable subject/body/placeholder values; validation; local clipboard copy; no send | Template name/category, subject/body drafts, placeholder labels and demo values, validation messages | `hr-communication-title`; `data-hr-communication-template-select`; `data-hr-communication-subject-input`; `data-hr-communication-body-input`; `data-hr-communication-placeholder-input`; preview attributes | Template selector; no text search/filter; snapshot includes all template drafts/selected id; no network/send | Implemented local-only; embedded/entry in `communication` |
| 12 | Data Exchange | `HrDataWorkspace.tsx`, `hrWorkspaceData.ts`, section `dataExchange` | Implemented read/preview workspace over 9 MOCEF categories (`HR-JOB`, `HR-REQ`, `HR-NW`, `HR-INT`, `HR-PROC`, `HR-DEAD`, `HR-COM`, `HR-APP`, `HR-REP`); datasets/relationships derived; local category/dataset/field selection and preview; no export/apply/send in this view | Dataset titles, origins/sensitivity, field labels/content previews, relationship links, missing-data hints; derived from other areas | `hr-data-workspace-title`; `data-hr-data-category`; `data-hr-dataset`; `data-hr-data-preview-dataset`; `data-hr-data-workspace-no-export` | Category topic buttons and dataset selection; no global text search; no export action | Implemented read/preview; not a search source by default (duplicate/privacy decision) |
| 13 | Settings | `HrWorkspaceShell.tsx` placeholder branch | **Not implemented as a functional module**; explicit preview/empty-state placeholder with return-to-Career-settings hint | No HR module data; no searchable content | `data-hr-module-placeholder="settings"`; `data-hr-settings-alternative` | Navigation entry only; no actions | Placeholder (`notImplemented`) |

### 3.3 Existing navigation/filter primitives and anchors

- Section navigation: `DashboardNavigation` (desktop) + `DashboardSectionSwitcher` (mobile `<select>`), driven by `HR_NAVIGATION_SECTIONS`; Quick Navigation groups use `<details>` summaries and buttons with `data-hr-quick-target`.
- Ten quick-navigation destinations exist today: `jobDescription`, `newWork`, `requirements`, `interview`, `processDefinition`, `processRedundancy`, `approvalWorkflow`, `deadlineIntelligence`, `bureaucracyDashboard`, `communication`.
- Existing direct anchors include `hr-workspace-shell-title`, `hr-workspace-module-title`, `hr-job-workspace-title`, `hr-work-intelligence-title`, `hr-requirements-title`, `hr-interview-title`, `hr-process-title`, `hr03-process-redundancy`, `hr03-approval-workflow`, `hr03-deadline-workspace`, `hr03-bureaucracy-dashboard-title`, `hr-communication-title`, `hr-data-workspace-title`, `hr03-process-original-analysis`.
- Existing disclosure/tab state is local: job groups, New Work/Interview panels, process step details, requirements cockpit tabs, section tab active view, Work status filter, requirement filter. A search jump to a hidden record must explicitly open/activate these states rather than only changing the sidebar section.
- Existing stateful filters: Requirements `all|mandatory|optional|needsReview`; New Work `all|missing|ambiguous|mentioned`; no general text search, no global safety filter.
- Existing accessibility hooks: `useAccessibleDialog` (focus restoration, Escape, inert background, tab loop), semantic headings/labels, `aria-current` navigation, focus-visible CSS, 44px target rules, `prefers-reduced-motion` handling, existing DE/EN `useLang`/i18n keys. `data-hr-*` attributes are already used by browser tests as stable selectors.

---

## 4. Deliverable 2 — UX concept

### 4.1 Placement and visual form

- Put a search region at the top of the HR workspace, directly under the HR workspace header/notice and before the layout/sidebar/module content, clearly visible on 320–1440 px. Working label/example: `🔎 HR durchsuchen …` / `Search HR …`.
- Use a semantic `role="search"` region with a visible `<label>` (not placeholder-only) and a `type="search"` input with an explicit clear control (reuse `FieldClear` pattern if it fits existing design tokens). Character limit/truncation for very long queries; special characters are treated literally.
- Keep the field inline in the HR shell (recommended) rather than a modal by default: it remains reachable on mobile, does not create a second workflow engine and uses existing shell/Card styles. If the Owner prefers an overlay, use `useAccessibleDialog` patterns; this is an Owner decision.
- Show a subtle local-only note near results: search runs entirely in this browser workspace; no external search, API or persistence.

### 4.2 Search results overview

When the trimmed query is empty, show a short helper/local-only hint (not a huge empty panel). For a valid query:

```text
Search term: Python
8 hits in 4 areas

▾ Stellenbeschreibung                 2
   → Technische Anforderungen
   → Aufgabenbeschreibung
▾ Requirements Intelligence           3
   → Pflichtanforderung REQ-03
   → Optionale Anforderung REQ-07
   → Kompetenzanalyse
▾ Interview Assistant                  2
   → Interviewfrage INT-04
   → Folgefrage INT-09
▾ New Work Intelligence                1
   → Kompetenzprofil
```

- Group by **area** in fixed logical order; each group is a disclosure/summary with an area label and count. Show total count and number of matching areas first.
- Each result row shows area/entity label, a bounded snippet with `<mark>` highlighting via the existing safe `HighlightedText` component, and a safety badge when applicable (`BLOCK`, `REVIEW`, `ALLOW`).
- Results are limited per group with an explicit “show more/less” control (recommended initial cap 10 per group / 50 total) so large job descriptions, hundreds of requirements and long interview plans remain readable. Do not render unbounded text.
- Empty states: no results (`No matches in the local HR workspace` / DE equivalent), query too short/whitespace-only, and local-only hint. Never claim data is synced from a server.
- Live update on input; no network. A short local defer/debounce (e.g. 100–150 ms or React deferred rendering) is an implementation detail to keep large indexes responsive; no server timer/persistence.

### 4.3 Filters

- Area filters as keyboard-accessible chips/buttons with `aria-pressed`: `All areas`, `Job description`, `Requirements`, `Interview`, `New Work`, `Process`, `Communication`; show `Overview` / `Data Exchange` only if Owner confirms they are in scope (see decisions). Areas remain grouped even when filtered.
- Safety filters in a separate group: `All safety`, `BLOCK`, `REVIEW`, `ALLOW`. Recommended logic: area and safety filters combine with AND; safety classification is read-only metadata, derived from existing eligibility functions; filtering never mutates a warning, requirement, question or agenda.
- `BLOCK`/`REVIEW` maps to existing safety warnings; `ALLOW` maps to eligible requirement/eligible question records (or records explicitly classified ALLOW from the existing shared eligibility boundary). Non-safety areas have `NOT_APPLICABLE` and are hidden when a safety filter is active (or shown only under `All safety`; Owner preference to confirm).
- Filter counts must reflect the filtered set; no fabricated counts or stale counts after edits.

### 4.4 Selection, direct navigation and editing

Selecting a result (mouse, Enter or Space) performs a deterministic navigation pipeline:

1. Resolve its declared `location` (HR section, parent disclosure, tab/view, filter reset, anchor/entity selector).
2. Switch the HR workspace to the target section through existing section/quick-navigation state; open `New Work`/`Interview` disclosure or process details as needed.
3. Expand the correct tab, group, or `<details>` and clear an active local filter only when it would hide the target (never clear source data/edits).
4. Scroll the exact element into view honoring `prefers-reduced-motion`, move focus to its semantic heading/input/control with a visible focus ring, and keep the search panel/dialog keyboard-accessible.
5. Temporarily mark/highlight the matched text: result snippets use existing `HighlightedText` (`<mark class="search-highlight">`); for static destination text use the same safe React mark where the existing component renders it; for `<textarea>/<input>` use native selection/focus plus a temporary accessible outline/`data-hr-search-hit` style because DOM `<mark>` cannot live inside an editable value. Highlight clears on timeout/query change/navigation completion; no HTML injection.
6. For editable records, focus the existing input/textarea/select or open the existing edit-from-review control; for blocked/review warnings, navigate only to the warning/review/source editor and never auto-create questions or agenda selections. For interview sources, all safety filtering continues through the existing eligibility boundary.

Result targets are addressed by existing stable IDs/attributes wherever possible (`data-hr-requirement-card`, `data-hr-requirement-edit`, `data-hr-interview-question`, `data-hr-interview-agenda-item`, `data-hr-work-dimension`, `data-hr-process-step`, `data-hr-deadline-activity`, `data-hr-communication-*`, etc.). Where an embedded panel lacks a stable focus target (e.g. approval stage or dashboard metric), the implementation plan proposes a minimal read-only anchor attribute rather than new data/persistence.

### 4.5 Accessibility and responsive requirements

- Keyboard: Tab order reaches search → area/safety filters → result groups/items; ArrowUp/ArrowDown/Enter/Escape behavior documented (either a validated combobox/listbox pattern or ordinary link/button list with a clear results region; no custom widget without full keyboard/SR semantics). `Escape` clears/closes the results panel, not data; focus returns to the search field.
- Screen readers: semantic `search` landmark, labelled input, visible filter names, `aria-live="polite"` concise status (`8 matches in 4 areas` / `No matches`), `aria-expanded` on groups, button semantics for result rows, classification badge text not solely color.
- Visual: existing `--text`/`--muted`/focus tokens, focus-visible outline (`3px solid var(--brand-dark)` pattern), 44px minimum targets, no horizontal overflow at 320/390/430/768/1024/1440, existing `hr-workspace-shell__card`/module surfaces; mobile results stack vertically and filters wrap; respect `prefers-reduced-motion`.
- DE/EN: all labels, filter names, counts/status announcements, empty states, area names, classification badges and help text localized through existing i18n keys; never render raw i18n keys. Search rebuilds localized labels on language change while authored source text remains unchanged.

---

## 5. Deliverable 3 — Search data model

### 5.1 Proposed record shape (plan only; not implemented)

```ts
type HrSearchAreaId =
  | 'overview' | 'jobDescription' | 'newWork' | 'requirements' | 'interview'
  | 'process' | 'redundancy' | 'approval' | 'deadline' | 'bureaucracy'
  | 'communication' | 'dataExchange';

type HrSearchSafetyClassification = 'BLOCK' | 'REVIEW' | 'ALLOW' | 'NOT_APPLICABLE';

interface HrSearchRecord {
  id: string;                    // namespaced stable source/field key, never array position alone
  areaId: HrSearchAreaId;
  entityType: string;            // requirement | issue | warning | question | agenda | process-step | ...
  entityId: string;              // existing ID where available (requirement.id, question.id, activity.id ...)
  fieldPath: string;             // text | originalText | sourceText | explanation | suggestion | title ...
  text: string;                  // source/display text; bounded for rendering, not persisted
  normalizedText: string;        // NFKC + locale-neutral lowercase + whitespace normalization
  safetyClassification: HrSearchSafetyClassification;
  location: {
    sectionId: HrNavigationSectionId;
    quickTargetId?: string;
    anchorId?: string;
    view?: string;               // requirements tab / disclosure key
    openDisclosures?: string[];
    filterReset?: string[];      // local filter id to reset if it would hide target
  };
  edit: {
    available: boolean;
    control: 'input' | 'textarea' | 'select' | 'button' | 'dialog' | 'none';
    targetId?: string;
    ariaLabelKey?: string;
  };
  provenance: 'current' | 'derived' | 'synthetic' | 'historical';
  localizedLabels?: Record<string, string>; // optional runtime labels, rebuilt per language
}
```

### 5.2 Derived record families and source-of-truth

| Area | Derived records (examples) | Source of truth / derivation | Safety classification |
| --- | --- | --- | --- |
| Overview | positions, processes, activities (title/department/status/details) | `HrDemoOverview` local `HrDemoSnapshot` (requires a read-only snapshot callback/state lift; not available in shell today) | NOT_APPLICABLE |
| Job description | 7 field texts, assessment missing-field/ambiguity suggestions | `HrWorkspaceShell.jobDescriptionDraft` + `analyzeHrJobDescription` | NOT_APPLICABLE (field text may also surface via requirement records with classification) |
| New Work | 8 dimension findings (status/source/excerpt/suggestion) | current job draft + `analyzeHrWorkDimensions` (already derived in panel and read model) | NOT_APPLICABLE |
| Requirements | requirement text/original/source; issue explanation/source/proposed correction; working arrangement issue; safety warning source/explanation | current draft + effective requirements analysis (`analyzeHrRequirements` / current snapshot only when analysisState=current) + `assessHrInterviewRequirementEligibility` | requirement record `ALLOW`/`BLOCK`/`REVIEW` from shared eligibility; warning record `BLOCK`/`REVIEW` |
| Interview | objective, question text/follow-ups/source, agenda titles, safety warning explanation/source | current draft + effective requirements + `buildHrInterviewPlan`/existing snapshot; safety from `classification` | warning `BLOCK`/`REVIEW`; eligible question/requirement-linked records `ALLOW`; objective/agenda `NOT_APPLICABLE` |
| Process | original/proposal name/objective/step fields; process issue explanation/suggestion | `HrProcessWorkspace` state / process snapshot + `analyzeHrProcess` | NOT_APPLICABLE |
| Redundancy | issue kind/explanation/suggestion/source text and source step titles | process snapshot original + `analyzeHrProcessRedundancy` | NOT_APPLICABLE |
| Approval | stage title/role/inputs/dependency labels/mode; missing-responsibility/bottleneck/suggestion records | process snapshot original + `analyzeHrApprovalWorkflow` (snapshot already includes approval analysis) | NOT_APPLICABLE |
| Deadline | as-of date, activity fields, issue explanation/suggestion, critical labels | process snapshot deadlineDraft + `analyzeHrDeadlines` | NOT_APPLICABLE |
| Bureaucracy | metric labels/values/units/bases, complexity values (read-only) | process snapshot + `buildHrBureaucracyDashboardModel` / Data Exchange derived report | NOT_APPLICABLE |
| Communication | template name/category, subject/body, placeholder labels/values (decision), validation messages | communication snapshot + template metadata; authored drafts take precedence over localized templates | NOT_APPLICABLE |
| Data Exchange | dataset title/origin/sensitivity, field labels, relationships, preview metadata | `hrWorkspaceData` read model derived from other areas | NOT_APPLICABLE; default **not indexed** to avoid duplicate/privacy leakage (Owner decision) |

### 5.3 Index lifecycle, freshness and stale prevention

- Build a readonly `HrSearchIndex` in a pure memoized function from the current shell state (not from DOM scraping, not persisted). A record must never outlive its source value: rebuild/replace records when draft/snapshots/language change; filter results against the current revision on render.
- **Requirements:** if `analysisState !== 'current'`, derive effective analysis from the current draft with `analyzeHrRequirements` (the same rule used for interview eligibility) rather than returning stale analysis rows as current; label provenance when relevant. After source edits, old requirement/agenda results must disappear immediately on recomputation.
- **Interview:** derive plan/agenda from current draft + effective requirements or use the current plan snapshot only when synchronized; stale question IDs are filtered by the existing safety/agenda intersection. Search must never show a hit for a removed/blocked question ID after source change.
- **New Work / job / process / communication:** recompute derived analyzers with current state; effects/snapshots are current after React commit; snapshot updates should be guarded by current component state or explicitly derive in shell. No cached/persisted index.
- **Bounds/performance:** normalize once; truncate searchable snippets/count caps; avoid unbounded DOM; memoize analyzers by input references (existing code already uses `useMemo`); index query text in state; locale/language change rebuilds labels. No external dependencies or search service.
- **Privacy/safety:** query and results stay in component memory; no `localStorage`/`sessionStorage`/URL query persistence, no analytics, no network, no server logging. Do not export/index data into another area. Treat communication placeholder values as potentially personal (`sensitivity=personal` in the read model): recommended default is **exclude placeholder values from search snippets/content**, search only authored subject/body and template labels; ask Owner to confirm. Search display of existing local HR content is read-only and does not create new copies/persistence.

---

## 6. Deliverable 4 — Finding location and navigation concept

### 6.1 Navigation resolution matrix

| Result area | Section | Activation / disclosure | Target focus and edit path |
| --- | --- | --- | --- |
| Overview | `overview` | overview section; target heading/card/activity | Focus heading/card; activity complete/reopen button remains existing action; no automatic status change |
| Job description | `recruiting` | `jobDescription` quick target; open `role`/`responsibilities`/`conditions` details as needed | Focus field input via `data-hr-job-field`; textareas are editable; preview read-only |
| New Work | `recruiting` | open `data-hr-panel-disclosure="newWork"` (`newWorkPanelOpen`); reset status filter if hidden | Scroll/focus `data-hr-work-dimension`; source edit points to mapped job field; existing `data-hr-work-review` dialog for confirmed proposal |
| Requirements | `hrIntelligence` | open Requirements view (`overview/requirements/conflicts/review` based on record); clear `requirementFilter` if target hidden | Focus `data-hr-requirement-card`, input `data-hr-requirement-edit`, or warning/review card; corrections only via existing explicit dialogs |
| Interview | `hrIntelligence` | open `data-hr-panel-disclosure="interview"` (`interviewPanelOpen`); target question/agenda/safety view | Focus `data-hr-interview-question` / agenda item / safety warning; open question details; agenda title/duration and toggles remain existing controls; no automatic safety/create action |
| Process | `processManagement` | section + process anchor; open relevant step detail | Focus `hr-process-title` / `data-hr-process-step` input/textarea; proposal edits via existing fields/dialog |
| Redundancy | `processManagement` | scroll `#hr03-process-redundancy` | Focus `data-testid="hr-redundancy-issue"` or review/confirm control; no automatic apply |
| Approval | `processManagement` | scroll `#hr03-approval-workflow` | Focus stage/control (`data-stage-id` or a newly proposed anchor attribute on stage heading); mode toggle remains local button |
| Deadline | `processManagement` | scroll `#hr03-deadline-workspace` | Focus `data-hr-deadline-activity` input/control or issue; resolution remains explicit dialog |
| Bureaucracy | `processManagement` | scroll `hr03-bureaucracy-dashboard-title` | Focus `data-hr03-dashboard-metric` (read-only; add stable focus anchor as needed) |
| Communication | `communication` | select template via existing `initialTemplateId`/state callback; target subject/body/placeholder | Focus `data-hr-communication-subject-input` / body / placeholder input; no auto-send/copy |
| Data Exchange (if approved) | `dataExchange` | select category/dataset via existing category state; preview only | Focus dataset/preview; no export/apply exists |

### 6.2 Navigation implementation seam (plan only)

- The shell already owns `activeSection`, quick destination and `pendingTargetId`. Extend this path with a `HrSearchNavigationRequest` carrying the selected record's stable location and target control. Child modules that own tabs/details/filters receive an optional `navigationRequest` (or shell callback) and apply local view/opening/focus changes in an effect; no new state store/persistence.
- `HrDemoOverview` needs a read-only snapshot callback/state lift (or a search-visible item subset) so its data can be indexed; this is a small interface change to existing component, not new functionality.
- Requirements/Interview/New Work/Process/Communication must only receive view/focus commands; they must not expose an API that bypasses safety eligibility, applies suggestions, creates questions/agenda entries, or mutates data outside existing explicit controls.
- Highlight behavior: result snippets use reusable `HighlightedText`; destination static labels can use the same safe mark; editable controls use native selection/outline and temporary `data-hr-search-hit` visual marker. Highlight timeout/short-lived state only; no persistent class/data changes.

---

## 7. Deliverable 5 — Reuse analysis

### Reusable existing pieces

| Existing asset | Evidence in repository | Recommended reuse |
| --- | --- | --- |
| `HighlightedText` | `src/components/HighlightedText.tsx`; safe React `<mark className="search-highlight">`, regex escaping; used in job match cards | Reuse directly for result snippets and static result labels; add only scoped HR CSS if needed; no HTML injection |
| `DashboardNavigation` / `DashboardSectionSwitcher` | `src/components/ui/DashboardNavigation.tsx`; used by HR shell with desktop nav/mobile select and active markers | Reuse semantic navigation patterns for section/area selection; area filters can use existing button/chip patterns rather than new nav engine |
| `useAccessibleDialog` | `src/lib/useAccessibleDialog.ts`; focus/Escape/tab loop/inert used across HR editors | Reuse if an Owner-approved search overlay/detail dialog is chosen; if inline results are used, reuse its accessibility conventions |
| `Card`, `Badge`, `Button`, `FieldClear` | `src/components/ui/*`, `FieldClear.tsx` | Reuse surfaces, status badges, ghost buttons, accessible clear control; add only a small `search-highlight`/search-result CSS extension in existing stylesheet if approved |
| Existing HR i18n/localization | `src/i18n.tsx` (`workspace.hr.*`, `hrAlpha.*`, `hrUx.*`, `hr03.*`), `useLang` | Add area/search/filter/status/empty-state keys in DE/EN; reuse language-aware labels; rebuild localized index labels on language switch |
| Existing deterministic analyzers | `hrJobDescriptionAnalysis`, `hrWorkIntelligence`, `hrRequirementsAnalysis`, `hrInterviewAssistant`, `hrProcessAnalysis`, `hrProcessRedundancy`, `hrApprovalWorkflow`, `hrDeadlineIntelligence`, `hrBureaucracyDashboard`, `hrWorkspaceData` | Reuse as single sources for searchable content/classification; no duplicate analysis engine |
| Existing HR data/read model | `hrWorkspaceData` snapshots/read model + `data-hr-*` stable attrs | Reuse for index inputs and target IDs; do not create duplicate data storage |
| Existing HR shell quick navigation/focus | `handleQuickNavigate`, `pendingTargetId`, `HR_QUICK_NAVIGATION_GROUPS`, existing anchors | Extend with search navigation request; preserve current keyboard/focus/reduced-motion behavior |
| Existing HR tests/E2E harness | Unit/component tests plus `tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs` (viewports, keyboard, DE/EN, network/storage) | Extend existing harness for planned UX01–UX16; reuse existing fixtures/E2E isolation patterns, no new test framework |

### Not reusable as-is

- `SearchForm.tsx` / career job search: job search profile domain, city autocomplete, job matching, potential network paths; do not reuse as HR search engine or pass HR data into it.
- Data Exchange preview/serializer/export: read/preview only today (`data-hr-data-workspace-no-export`); no search integration or export should be inferred.
- External search service/AI/embeddings: explicitly out of scope and forbidden by Owner directive.

### Reuse constraints

- Reuse existing `HrInterviewSafetyClassification` / `assessHrInterviewRequirementEligibility` vocabulary rather than inventing a conflicting safety status; `ALLOW` may be derived for filtered display only and must not create a warning or change `BLOCK`/`REVIEW` semantics.
- Do not add new persistence, storage keys, cookies, IndexedDB, service workers, telemetry, API cards/endpoints, external fonts/search libraries or dependency changes.
- Preserve existing HR draft lifetime/in-memory behavior and Career/HR isolation (`workspaceMode` is local UI state; no Career data shown/transferred in HR).

---

## 8. Deliverable 6 — Risks and technical dependencies

| Risk / dependency | Evidence / impact | Planned mitigation | Owner decision needed? |
| --- | --- | --- | --- |
| Fragmented state / snapshot timing | Shell has job/requirements/interview/process/communication snapshots, but `HrDemoOverview` has private state; snapshot callbacks arrive via effects; requirements analysis can be `stale` | Lift only read-only overview snapshot; derive effective current analysis for indexes when stale; never use stale analysis rows as current; add revision/test assertions | Yes for overview scope |
| Large content / performance | Job descriptions, requirements, interview plans and process data can be long; shadow DOM/text render overhead | Memoized normalization, bounded snippets, per-group caps/show-more, deferred input rendering, no persistence; measure with synthetic long fixtures | Result cap/maximum length preference |
| False/stale hits after edits | Source edits change requirement IDs/index positions; safety block/review filtering can remove questions/agenda IDs | Rebuild index on state/revision change; use source field + deterministic IDs; re-filter against current effective plan; test change/delete/stale flows | No |
| Safety regression | Search might accidentally expose blocked/review source as question or add to agenda; `ALLOW` is derived not a warning | Search index is read-only; navigation cannot mutate plan/agenda; use shared eligibility/classifiers; `BLOCK`/`REVIEW` records point only to warning/source editor; keep existing tests 20/20 and 124/124 matrix | No |
| Privacy/network leakage | Query/content must not be sent externally or persisted; communication placeholder values may be personal; Data Exchange duplicates derived content | State-only query; no fetch/storage/analytics/URL persistence; exclude placeholder values and Data Exchange payload by default unless Owner approves; no external service | Yes for placeholder/Data Exchange |
| Accessibility complexity | Combobox/listbox custom widgets can break SR/keyboard/focus; hidden/inert modules and disclosures complicate focus | Prefer labelled search + semantic buttons/details/results region; reuse `useAccessibleDialog` if modal; keyboard/ARIA checklist and focus-visible; test with keyboard and screenreader-oriented assertions | Presentation choice |
| Navigation coupling | Components own tabs/filters/details; shell only has section-level navigation; clicking result must open exact view without bypassing safety | Explicit `HrSearchNavigationRequest` seam, minimal props/effects per component; no DOM-only brittle hacks; tests for every target type | No |
| Localization/Unicode | DE/EN labels and content, umlauts, long terms, special characters, casefold; rebuild on language change | Normalize NFKC/lowercase/whitespace; escape highlight regex; localized keys; test DE/EN, umlauts, special characters, long query | No |
| Incomplete modules | Settings is placeholder only; Bureaucracy Dashboard read-only derived; Communication is local templates not AI | Mark unimplemented/read-only accurately in UI/results; no invented sources; do not index Settings; no new backend | Confirm scope list |
| Existing release/R05 boundary | Workpackage is POST_2_18_0; integration branch/R05 package are active governed state | Separate discovery branch; no changes to integration/main/R05; implementation requires new authorization and fresh validation; do not mutate release candidate | Yes |

### Dependencies

- No new package dependency is planned; React/TypeScript/Vite and existing i18n/testing infrastructure are sufficient.
- Implementation depends on a pure derived search index/model and a small shell-to-module navigation request seam; no backend, API, RIS, AWS, TLS, consent, storage or deployment dependency.
- Before acceptance, existing required gates for an authorized future implementation must be rerun on the exact implementation commit/branch; this discovery does not replace them and does not alter R05 (`R05_IMPACT: NONE`).

---

## 9. Deliverable 7 — Acceptance matrix

All cases are **`PLANNED / NOT_RUN`**. No implementation or acceptance claim is made in this discovery phase.

| ID | Testfall | Status | Planned verification / evidence |
| --- | --- | --- | --- |
| UX01 | Suchfeld sichtbar | PLANNED / NOT_RUN | Component + browser check: HR search `role=search`/labelled input visible at all authorized HR modules; 320–1440 px, DE/EN |
| UX02 | Suche über mehrere HR-Bereiche | PLANNED / NOT_RUN | Synthetic fixtures across overview/job/new work/requirements/interview/process/redundancy/approval/deadline/dashboard/communication; results show matching areas from current local data |
| UX03 | Trefferzähler korrekt | PLANNED / NOT_RUN | Pure index unit tests assert total/per-area/filter counts equal actual matching records; no duplicates/fabricated counts |
| UX04 | Gruppierung nach Bereich | PLANNED / NOT_RUN | Component/browser check semantic grouped disclosures with area labels/counts, stable order and show-more behavior |
| UX05 | Direkter Sprung zur Fundstelle | PLANNED / NOT_RUN | Click each result type: correct section opens, disclosure/tab/filter resets as declared, target scrolled/focused; no hidden/inert target |
| UX06 | Hervorhebung des Suchbegriffs | PLANNED / NOT_RUN | Snippet uses safe `HighlightedText`/`<mark>` with escaping; destination static/textarea focus/selection + temporary hit marker; clears correctly; no HTML injection |
| UX07 | Quellbearbeitung erreichbar | PLANNED / NOT_RUN | Focus existing edit control (job field, requirement card/input, work-review target, process/deadline/communication input or existing dialog); read-only dashboard/preview remains read-only |
| UX08 | BLOCK-/REVIEW-/ALLOW-Filter | PLANNED / NOT_RUN | Unit/component checks derived classifications from existing eligibility/safety functions; filters combine with area filter; counts correct; no mutation of warnings/requirements/questions/agenda |
| UX09 | Suche nach Datenänderung aktualisiert | PLANNED / NOT_RUN | Edit draft/process/communication/agenda and verify index/results/counts update from current state; language switch rebuilds localized labels |
| UX10 | Keine veralteten Treffer | PLANNED / NOT_RUN | Requirement stale/current flow, blocked/review source removal, question/agenda deletion and source edits; old hits/IDs absent after recomputation |
| UX11 | Keine zusätzlichen API-Requests | PLANNED / NOT_RUN | Browser network assertion: no new `/api/` requests, no external requests, no fetch/localStorage/sessionStorage/cookies/analytics; query/results state-only |
| UX12 | Career-/HR-Isolation | PLANNED / NOT_RUN | Search only exists in HR workspace; Career data never indexed/displayed; Career→HR→Career/return state behavior; no remount/data leak |
| UX13 | DE/EN | PLANNED / NOT_RUN | All labels/area names/filters/counts/empty states/classifications localized; authored content preserved; no raw i18n keys; localized labels rebuild on switch |
| UX14 | Tastaturbedienung | PLANNED / NOT_RUN | Tab through search/filters/results, Arrow/Enter/Escape declared behavior, focus return, visible focus, semantic roles/labels, no keyboard trap (modal uses existing dialog rules if applicable) |
| UX15 | Mobile Navigation | PLANNED / NOT_RUN | 320/390/430/768/1024/1440 viewports: no overflow, usable search/filters/results, direct jump to target on mobile, mobile section switcher compatibility |
| UX16 | Keine Safety-Regression | PLANNED / NOT_RUN | Existing F01/F02/F06/F07/F08/F09-F12 and original 45/exploratory 17 matrix remain PASS; search cannot create questions/agenda/toggles for BLOCK/REVIEW; existing HR tests/E2E remain green |

### Existing acceptance baseline that must be preserved

- Original matrix: 45 inputs / 90 DE/EN runs (`src/lib/hrInterviewAssistant.test.ts` and `docs/evidence/JM-HR-INTERVIEW-SAFETY-REMEDIATION-01/original-matrix-45.json`).
- Exploratory F09-F12 matrix: 17 inputs / 34 DE/EN runs (`exploratory-matrix-17.json`; total 124/124 in existing validation).
- Existing HR/workspace regression (last recorded local baseline in the discovery base: 30 files / 433 tests) and browser isolation matrix (`tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs` at 320/390/430/768/1024/1440, keyboard, DE/EN, no extra API).
- No implementation tests were executed for this discovery report; these baselines are referenced for the planned implementation gates only.

---

## 10. Deliverable 8 — Bounded implementation plan

**Authorization required:** `IMPLEMENTATION_AUTHORIZED=false`; no code may be written from this plan until separate Owner approval. Planned work packages are bounded to the search feature and may use existing components/tests; no new backend/persistence/RIS/AWS/TLS or release action.

| Work package | Scope (bounded) | Dependencies | Owned files/areas (proposed) | Validation evidence |
| --- | --- | --- | --- | --- |
| WP0 — Owner decision | Confirm scope/answers in Section 11; authorize WP1–WP4 and exact base/integration rules | This discovery report | Discovery branch docs only | Signed Owner decision; no code |
| WP1 — Search model/index (pure, no UI) | Define typed record/location/safety model; pure `buildHrSearchIndex` from current HR state/analyzers; normalization/highlight-safe matching; stable IDs; stale/fresh derivation; caps; unit tests | WP0; existing analyzers/contracts | New pure search module + unit tests; no persistence/UI | Unit tests for records/counts/filters/ALLOW/BLOCK/REVIEW/stale/Unicode/escaping/bounds; no fetch/storage |
| WP2 — Shell search UI and accessibility | Central search region in HR shell; live grouped results; area/safety filters; localized DE/EN labels/status; keyboard/ARIA/live announcements; responsive 320–1440; safe snippet highlighting; existing tokens/components; no new store | WP1 | `HrWorkspaceShell` + new search UI component/CSS/i18n keys + component/E2E tests; preserve Career/HR isolation | Component tests + browser matrix UX01–UX04/UX08/UX11–UX15; no overflow/raw keys |
| WP3 — Navigation/focus adapters | Navigation request seam from search result to exact section/server view/disclosure/anchor/input; overview read-only snapshot callback; module-specific open/focus/edit routing; temporary highlight; no mutation/safety bypass | WP1, WP2 | Minimal props/effects in listed HR components + existing navigation helpers + tests; no new API/store | Browser/component tests UX05–UX07/UX09–UX10/UX12/UX16 for every result family |
| WP4 — Regression, evidence, governance | Extend existing unit/component tests; extend existing HR E2E with UX01–UX16; run required existing HR/safety matrices/build/browser/release/index/audit gates on exact implementation commit; signed local checkpoint; report/audit update | WP1–WP3 | Tests/E2E/docs/evidence only | 16/16 planned matrix PASS with evidence; existing safety matrix 90/90 + 34/34 and baseline HR regression unchanged; release gates per authorization |

**Suggested order:** WP1 → WP2 ∥ WP3 preparation (max two workstreams; WP3 implementation starts after WP1 contract approved) → WP3 → WP4. No parallel writes to shared shell/i18n/styles; owner/branch integration and R05/release actions remain separate.

**Explicit exclusions for implementation:** no backend/API/network, no external search/AI/embeddings, no new persistence or analytics, no RIS/AWS/TLS/storage changes, no changes to `main`/integration/release candidate without separate authorization, no R05 execution, no automatic merge/deploy/release/tag.

**Estimated risk level:** medium (UI/state/accessibility integration across existing components); bounded by keeping index derivation pure and navigation read-only. **No time estimate or implementation claim is made.**

---

## 11. Deliverable 9 — Owner decision template

**Decision status:** `PENDING — NOT APPROVED`. Discovery completion does not authorize implementation.

```yaml
TASK_ID: JM-HR-UX-SEARCH-NAVIGATION-01
PHASE: DISCOVERY_AND_IMPLEMENTATION_PLAN
DECISION: PENDING
IMPLEMENTATION_AUTHORIZED: false
NEW_BACKEND_API: false
NEW_PERSISTENCE: false
EXTERNAL_SEARCH_SERVICE: false
RIS_EXTENSION: false
MAIN_MERGE_AUTHORIZED: false
INTEGRATION_MERGE_AUTHORIZED: false
PRODUCTION_DEPLOYMENT_AUTHORIZED: false
RELEASE_AUTHORIZED: false
```

### Required Owner decisions before any implementation

1. **Scope/area inclusion:** Confirm searchable areas: (A) all functional HR areas except Settings/Data Exchange duplicates/default; (B) include HR Overview via read-only snapshot lift; (C) include Data Exchange metadata only; (D) include Data Exchange payloads (not recommended). Recommended: A + B + metadata excluding Data Exchange payloads; confirm.
2. **Presentation:** Inline search region in HR shell top (recommended, no modal/overlay) versus an accessible overlay/dialog using `useAccessibleDialog`. Confirm mobile behavior.
3. **Safety filters:** Confirm `BLOCK`/`REVIEW` map to existing safety warnings and `ALLOW` maps to eligible requirements/questions derived by existing eligibility; confirm non-safety areas hide under a safety filter. Confirm no safety state mutation.
4. **Personal content:** Confirm communication placeholder values remain excluded from search by default (recommended) or approve inclusion; confirm Data Exchange derived previews remain outside full content indexing.
5. **Search semantics/ranking:** Confirm case-insensitive literal/substring/multi-term matching, deterministic area order and no fuzzy/AI ranking; confirm result cap (recommended 10 per area/50 total + show more) and highlight duration.
6. **Navigation/edit behavior:** Confirm search jumps only open/focus existing views and editors; no automatic analysis, apply, question generation, agenda selection, send, export or persistence; any read-only anchor attributes added only where existing DOM lacks stable ID.
7. **Implementation authorization:** Authorize WP1–WP4 on a separately named implementation branch/worktree from the then-current product base, with required existing tests/matrices, browser E2E at 320–1440/DE/EN, release/index/audit gates and signed local checkpoint; no push/integration/main/release without separate approval.
8. **R05/release boundary:** Confirm `R05_IMPACT: NONE` for this discovery and that any future product commit requires separate R05 target/rebinding decision; no R05 execution/reviewer assignment is authorized here.

### Owner decision outcome

```text
OWNER_DECISION: PENDING
IMPLEMENTATION_AUTHORIZED: false
SELECTED_OPTIONS: PENDING
OWNER_NOTES: PENDING
NEXT_ACTION: OWNER_REVIEW_AND_IMPLEMENTATION_AUTHORIZATION
```

---

## 12. Evidence and repository references

- Architecture/inventory sources cited above under `src/components/`, `src/lib/`, `src/styles.css`, `src/i18n.tsx`.
- Existing HR tests and browser isolation harness are present in the discovery base; this phase executed no implementation or test build.
- Evidence directory for existing safety/HR evidence remains `docs/evidence/JM-HR-INTERVIEW-SAFETY-REMEDIATION-01/`; this discovery report is the deliverable and does not modify existing release/R05 evidence.
- Discovery branch checkpoint and audit/evidence updates are local only; no push, integration/main merge, R05 execution, preview deployment, production deployment, release or tag was performed.

```text
TASK_ID: JM-HR-UX-SEARCH-NAVIGATION-01
PHASE: DISCOVERY_AND_IMPLEMENTATION_PLAN
DISCOVERY_STATUS: DISCOVERY_COMPLETE / PLAN_PREPARED / IMPLEMENTATION_NOT_AUTHORIZED
EXISTING_COMPONENTS: 7 HR navigation sections; 6 functional modules; Settings placeholder; 10 quick-nav destinations; embedded requirements/interview/work/process/redundancy/approval/deadline/dashboard/communication panels
SEARCHABLE_HR_AREAS: overview, jobDescription, newWork, requirements, interview, process, redundancy, approval, deadline, bureaucracy, communication (Data Exchange payloads/Settings excluded by default; Owner decision)
REUSABLE_COMPONENTS: HighlightedText, DashboardNavigation/DashboardSectionSwitcher, useAccessibleDialog, Card/Badge/Button/FieldClear, existing HR i18n/CSS/analyzers/tests/E2E harness
PROPOSED_SEARCH_ARCHITECTURE: client-side readonly memoized derived HR search index + shell search region + grouped results + area/safety filters + read-only navigation request seam; no backend/persistence/external service
NAVIGATION_DESIGN: section + existing quick target/anchor + open disclosure/tab/filter reset + scroll/focus + temporary safe highlight + existing edit control
SAFETY_IMPACT: NONE planned — search read-only; existing BLOCK/REVIEW/ALLOW eligibility unchanged; no question/agenda/state mutation
ACCEPTANCE_CASES: 16 PLANNED / NOT_RUN
IMPLEMENTATION_PLAN: WP0 Owner decision; WP1 pure index/model; WP2 shell UI/accessibility; WP3 navigation/focus adapters; WP4 regression/evidence/governance — implementation not authorized
OWNER_DECISIONS_REQUIRED: scope/overview/data-exchange/placeholder-content/presentation/result caps/highlight/navigation mutation boundary/implementation authorization/R05 boundary
GIT_BRANCH: discovery/jm-hr-ux-search-navigation-01
LOCAL_CHECKPOINT: signed docs-only commit follows; no push
R05_IMPACT: NONE
NEXT_ACTION: OWNER_REVIEW_AND_IMPLEMENTATION_AUTHORIZATION
```
---

## 13. Implementation WP1–WP4 — Acceptance Evidence

**Date:** 2026-12-30 · **Task:** `JM-HR-UX-SEARCH-NAVIGATION-01` · **Phase:** `IMPLEMENTATION_WP1_WP4` · **Implementation branch:** `feature/jm-hr-ux-search-navigation-01` · **Worktree:** `worktrees/jm-hr-ux-search-navigation-01-impl` (separate from the preserved discovery worktree).

### 13.1 Owner authorization and Git baseline

| Field | Value |
| --- | --- |
| Owner decision | `WP0_APPROVED`; `IMPLEMENTATION_AUTHORIZED: true`; `IMPLEMENTATION_COMMIT_AUTHORIZED: true` |
| Discovery checkpoint | `f602451f3a28bb688fd6c97b905a1130e0f06a2e` (verified ancestor; discovery branch/worktree preserved) |
| Confirmed R05 product target | `368672c941757c622619c4a97632d0237239af7d` (verified ancestor; this is target confirmation only, not R05 approval) |
| Current remote integration | `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe` (unchanged) |
| Current remote main | `5ad627eaaf4287553759372afe8165bd567e2f36` (unchanged) |
| Remote feature head | **UNCHANGED_OR_NOT_CREATED** — `FEATURE_PUSH_AUTHORIZED: false`; no push performed |
| Other boundaries | `NEW_BACKEND_API: false`, `NEW_DATABASE: false`, `NEW_PERSISTENCE: false`, `EXTERNAL_SEARCH_SERVICE: false`, `NEW_ANALYTICS: false`, `RIS_EXTENSION: false`, `R05_MODIFICATION_AUTHORIZED: false`, `R05_EXECUTION_AUTHORIZED: false` |
| Release/deployment | `INTEGRATION_MERGE_AUTHORIZED: false`, `MAIN_MERGE_AUTHORIZED: false`, `PRODUCTION_DEPLOYMENT_AUTHORIZED: false`, `RELEASE_AUTHORIZED: false`, `TAG_AUTHORIZED: false` |

The implementation branch was created from the exact discovery checkpoint in a separate worktree. The pre-existing discovery worktree remains on `discovery/jm-hr-ux-search-navigation-01` and was not reset or modified.

### 13.2 Implemented architecture and Owner decisions (OD-01…OD-15)

| Decision | Implemented behavior |
| --- | --- |
| OD-01 / OD-02 / OD-03 / OD-04 | Searchable areas are the 11 existing HR content areas: `overview`, `jobDescription`, `newWork`, `requirements`, `interview`, `process`, `redundancy`, `approval`, `deadline`, `bureaucracy`, `communication`. HR Overview is included through a read-only snapshot callback (`onSnapshotChange` from the existing local snapshot state). Data Exchange payloads and Settings are not indexed. |
| OD-05 | Inline labelled search bar in the HR shell top area with an explicit accessible expand/collapse results overview (not a second navigation system). |
| OD-06 | Communication template titles, subjects and template texts are indexed; personal/demo placeholder values are deliberately excluded and covered by a regression test. |
| OD-07 | Maximum 10 result rows per area initially; “show more” expands to all matches with correct totals. |
| OD-08 | Deterministic relevance score, then HR area order, then title/ID tie-breakers; no fuzzy/AI ranking and no user-supplied regular expressions. |
| OD-09 | Result snippets safely highlight matched terms with existing `HighlightedText`; navigated target receives a temporary selection/outline highlight that expires after `HR_SEARCH_HIGHLIGHT_MS = 5000` ms. |
| OD-10 | Read-only safety filter `all / BLOCK / REVIEW / ALLOW`; only existing classifications from `assessHrInterviewRequirementEligibility` / safety warnings are used. Unclassified content is never relabeled `ALLOW`. |
| OD-11 | Navigation only: search selection activates the section, opens required disclosure/tab, resets hiding filters, scrolls/focuses the existing source/target and highlights it. No auto-apply, auto-analysis, question generation, agenda selection, safety mutation or content change. |
| OD-12 / OD-13 | No new persistence, no new API/network request, no external service, no analytics and no new dependency. Search state is tab-local React memory only. |
| OD-14 / OD-15 | No release/tag/deployment; R05 target and R05 workflow remain unchanged. |

#### WP1 — pure search index and query model

- New `src/lib/hrSearchIndex.ts`: deterministic client-side index builder and pure query functions:
  - `createHrSearchIndex(input)` derives current data from the existing HR draft/snapshots/analyzers: overview snapshot; seven job fields and job assessment suggestions; New Work findings; requirements, issues and safety warnings from the shared safety/eligibility pipeline; interview objective, source-linked questions with follow-ups, agenda and safety warnings; process original/proposal steps and issues; redundancy findings; approval stages/suggestions; deadline activities/issues; bureaucracy metrics; communication templates/subjects/bodies.
  - Stable IDs and source IDs; no duplicate records; search excludes Data Exchange, Settings, empty/not-present content and communication placeholder values.
  - `normalizeHrSearchText` uses NFKC + locale lowercasing + whitespace normalization; handles German umlauts, multi-word AND matching, partial terms, special characters and empty queries without dynamic regular expressions.
  - Results contain `id`, `area`, `sectionId`, `sourceId`, `title`, bounded `snippet`, `matchCount`, deterministic `score`, optional `safetyClassification` and `navigationTarget` (`section`, `anchor`, optional `quickTargetId`/`disclosureId`/`tabId`/`focusId`).
  - `searchHrIndex(index, query, filters)` provides deterministic sorting, count groups and filter semantics. `HR_SEARCH_INITIAL_GROUP_LIMIT = 10`, `HR_SEARCH_HIGHLIGHT_MS = 5000`.

#### WP2 — search UI, filters and accessibility

- New `src/components/HrWorkspaceSearch.tsx`:
  - `section role="search"` with labelled `type="search"` input, local-only hint, reset button using existing `FieldClear`, accessible expandable results region with `aria-expanded`/`aria-controls`.
  - Area filter chips for all 11 HR areas plus “All areas”; safety filters `All / BLOCK / REVIEW / ALLOW`; each exposes a unique area-filter accessible name to avoid collisions with existing HR navigation buttons.
  - Results grouped by HR area in fixed order with visible group counts and per-result safety badges only when classified; snippets and titles rendered through existing safe `HighlightedText` (`<mark>` React nodes, no HTML injection).
  - Initial 10-row cap per area and per-area expand/collapse button; debounced polite live-region summary announcement (not on every keystroke); ArrowDown moves focus to first result; Escape clears query/filters and returns focus to input.
- `src/i18n.tsx`: DE/EN `hrSearch.*` keys for labels, placement, filters, area labels, safety labels, result summaries and show-more/fewer controls. No raw keys in rendered DOM.
- `src/styles.css`: local HR search tokens/layout, focus-visible outline, reduced-motion handling for temporary highlight, responsive wrapping and mobile touch targets; no Career style changes.

#### WP3 — navigation, focus and source editing adapters

- `src/components/HrWorkspaceShell.tsx`: builds memoized search index from current state; places search above existing layout; owns read-only `HrSearchNavigationRequest`; maps result to existing section/quick target/disclosure/flags; schedules reveal/focus after child tab/filter state updates; opens ancestor `<details>`; focuses explicit target or first existing focusable/heading; selects query term in editable input/textarea when present; applies temporary `data-hr-search-hit` for 5 s; clears highlight timer on unmount/new navigation. When requirement analysis is stale, requirement results fall back safely to the existing requirements heading instead of highlighting a stale card; after existing Analyze refresh, exact requirement card/input navigation works.
- Read-only anchor/snapshot adapters added using existing component behavior:
  - `HrDemoOverview.tsx`: optional `onSnapshotChange` callback and stable DOM IDs on existing synthetic position/process/activity cards.
  - `HrJobDescriptionWorkspace.tsx`: stable IDs on existing title/fields/suggestion/stage controls; forwards navigation request to existing Work panel.
  - `HrWorkIntelligencePanel.tsx`: resets existing status filter to `all` when a New Work search target is selected; stable IDs on existing dimension/review controls.
  - `HrRequirementsCockpit.tsx`: responds to navigation request by selecting existing tab (`requirements`/`conflicts`/`review`), resetting existing requirement filter, opening existing cards and focusing existing requirement input; unique IDs for conflicts/review issue copies and safety warning cards.
  - `HrInterviewWorkspace.tsx`: stable IDs on existing objective/question details/summary/agenda/safety cards; no agenda mutation added.
  - `HrProcessWorkspace.tsx`, `HrProcessRedundancyPanel.tsx`, `HrApprovalWorkflowPanel.tsx`, `HrDeadlineWorkspace.tsx`, `HrBureaucracyDashboard.tsx`: stable IDs on existing fields/steps/issues/stages/activities/metrics; no new editing logic.
  - `HrCommunicationWorkspace.tsx`: selects the existing template from a communication result and focuses existing subject/body/template controls; never writes placeholder values or existing source content.
- Safety boundary preserved: search only reads existing `BLOCK`/`REVIEW`/`ALLOW`; source editing remains through existing fields; clicking safety results does not create interview questions, agenda IDs or manual toggles and does not mutate safety classification.

#### WP4 — verification and evidence

- New tests: `src/lib/hrSearchIndex.test.ts`, `src/components/HrWorkspaceSearch.test.tsx`, `src/components/HrWorkspaceSearchNavigation.test.tsx`; new browser E2E `tests/e2e/jm-hr-ux-search-navigation-01.mjs`.
- Final browser evidence committed under `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/`:
  - `browser-e2e-result.json` (SHA-256 `482e87f1a695768c5d7869ac6fccc89bb572861de87d776f9b94f71c8bdcde5c`; `codeHead` = `b707becfc045b742db733e98469ae3e33b3f6768`, `status: PASS`, 16/16 acceptance cases, DE/EN, viewports `320/390/430/768/1024/1440`, 0 API/external requests, 0 storage writes during search, 0 console/page errors).
  - `browser-e2e-output.txt` (SHA-256 `0b5ddb11cbb7d1634527ba190d3fc6a0c8784f4e9598dd4ef8da8f32e71c0e2e`; PASS lines and final `E2E_STATUS PASS`).
  - Selected final screenshots: `desktop-search.png`, `grouped-results.png`, `safety-filter.png`, `direct-navigation.png`, `direct-navigation-requirement.png`, `mobile-search.png`, `de-en.png` (all synthetic demo data only; no real PII).

### 13.3 Acceptance matrix — 16/16 PASS

All 16 required cases were executed in the final Chromium run on code head `b707becf…` with synthetic demo data. Additional checks `UX03b` (12-result group cap/expand) and `UX05b` (interview/communication/process/overview navigation) were also PASS and are mapped below.

| ID | Result | Evidence from final browser E2E |
| --- | --- | --- |
| UX01 | PASS | Inline search landmark, labelled search field, local-only hint and visible filters at 1440px. |
| UX02 | PASS | Cross-area searches return synthetic matches across HR areas (TypeScript, Python, Cloud, Interview, Accessibility, Bewerbung). |
| UX03 | PASS | Summary total equals sum of group counts; each group shows actual match count; group cap 10 expands to all 12 matching requirement rows with matching count (`UX03b`). |
| UX04 | PASS | Results grouped by HR area with visible labels/counts and maximum 10 initial rows per group. |
| UX05 | PASS | Direct jump activates recruiting and focuses/selects benefits field; interview, communication, process and overview results activate sections, open disclosures, focus and highlight targets (`UX05b`). |
| UX06 | PASS | Safe snippet marks and destination selection/outline appear, then destination highlight disappears after 5 seconds. |
| UX07 | PASS | Matched editable job field stays unchanged on navigation and remains editable through the existing input; requirement input focus/navigation also verified. |
| UX08 | PASS | BLOCK/REVIEW/ALLOW filters show only classified records and never relabel unclassified records. |
| UX09 | PASS | Editing the source field immediately updates the local search index (`SonderZusatz` found after edit). |
| UX10 | PASS | Stale requirement analysis is excluded/fallback-safe; existing Analyze refresh restores exact requirement-card navigation. |
| UX11 | PASS | No new `/api` or external requests and no new localStorage writes during search, filter, navigation and edit checks. |
| UX12 | PASS | Career remains default/visible without HR search; HR shell is hidden/inert in Career, no API/storage change, HR re-entry works. |
| UX13 | PASS | German/English labels, placeholders, summaries and area labels localize; umlaut-insensitive query (`überstundenausgleich`) works; no raw `hrSearch.*` keys. |
| UX14 | PASS | ArrowDown/Enter result access, visible focus outline, Escape clears and restores input focus; keyboard result activation verified. |
| UX15 | PASS | 320/390/430/768/1024/1440 show no document/search overflow; mobile controls visible and touch-friendly. |
| UX16 | PASS | BLOCK safety warning navigates read-only; no auto-generated question/agenda entry and no classification mutation; existing safety matrices preserved. |

### 13.4 Regression and quality gates

| Gate | Command / scope | Result |
| --- | --- | --- |
| WP1 tests | `npx vitest run --maxWorkers=1 src/lib/hrSearchIndex.test.ts` | **9/9 PASS** |
| WP2 tests | `npx vitest run --maxWorkers=1 src/components/HrWorkspaceSearch.test.tsx` | **5/5 PASS** |
| WP3 tests | `npx vitest run --maxWorkers=1 src/components/HrWorkspaceSearchNavigation.test.tsx` | **1/1 PASS** (full HR component rerun later 123/123 PASS) |
| HR + MOCEF regression | 30 HR/MOCEF test files (`src/lib/hr*.test.ts`, `src/components/Hr*.test.tsx`, `src/lib/mocef/hr/validator.test.ts`), serial `--maxWorkers=1` | **30 files / 400 tests PASS** |
| Original safety matrix | `src/lib/hrInterviewAssistant.test.ts` original 45-input / 90 DE-EN matrix | **90/90 PASS** (within 168/168 safety tests PASS) |
| Exploratory safety matrix | same suite, separately versioned 17-input / 34 DE-EN matrix | **34/34 PASS** (total matrix **124/124**, existing evidence preserved) |
| MOCEF HR validator | `npx vitest run --maxWorkers=1 src/lib/mocef/hr/validator.test.ts` | **7/7 PASS** |
| Build | `npm run build` (`tsc -b && vite build`) | **PASS** |
| New browser E2E | `E2E_CODE_HEAD=$(git rev-parse HEAD) node tests/e2e/jm-hr-ux-search-navigation-01.mjs` | **PASS** — UX01–UX16 + UX03b/UX05b; 0 console/page errors; 0 extra API/external requests; 0 storage writes during search |
| Existing HR browser acceptance | `node tests/e2e/jm-hr-workspace-isolation-acceptance-01.mjs` | **PASS** — 320/390/430/768/1024/1440 px, keyboard, DE/EN, no additional API requests; search filter accessible names made unique so existing navigation selectors remain unambiguous |
| Audit/diff | `git diff --check`; secret audit; `npm run audit:check` | **PASS** (no new audit findings; docs/report index recorded below) |
| Release verification | `npm run release:verify` | **PASS** (6/6 checks; report index regenerated with reviewed evidence snapshot below) |

**Browser E2E invocation detail:** the final run was executed on `b707becfc045b742db733e98469ae3e33b3f6768`; final log summary is `E2E_STATUS PASS`; the machine-readable result file was written by that run and committed in `e705ae6e94278b8f0c0b2c566c25bd729e26f499`. Vite dev warnings about config loader/chunk sizes are pre-existing tool output, not browser console errors.

### 13.5 Changed files and signed commits

**Implementation/evidence diff from discovery checkpoint `f602451f…` to test/evidence commit `e705ae6e…`:** 29 paths, +2,565/−38 (code/test/evidence only; no dependency or lockfile changes).

- New library/index: `src/lib/hrSearchIndex.ts`, `src/lib/hrSearchIndex.test.ts`
- New UI/component tests: `src/components/HrWorkspaceSearch.tsx`, `src/components/HrWorkspaceSearch.test.tsx`, `src/components/HrWorkspaceSearchNavigation.test.tsx`
- Modified shell/adapters: `src/components/HrWorkspaceShell.tsx`, `HrDemoOverview.tsx`, `HrJobDescriptionWorkspace.tsx`, `HrWorkIntelligencePanel.tsx`, `HrRequirementsCockpit.tsx`, `HrInterviewWorkspace.tsx`, `HrProcessWorkspace.tsx`, `HrProcessRedundancyPanel.tsx`, `HrApprovalWorkflowPanel.tsx`, `HrDeadlineWorkspace.tsx`, `HrBureaucracyDashboard.tsx`, `HrCommunicationWorkspace.tsx`, `src/i18n.tsx`, `src/styles.css`
- New E2E/evidence: `tests/e2e/jm-hr-ux-search-navigation-01.mjs`, `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/*` (7 final screenshots + result JSON + PASS output)
- Documentation (this commit): `docs/reports/JM-HR-UX-SEARCH-NAVIGATION-01-DISCOVERY-AND-PLAN.md`, `docs/AI_AUDITLOG.md`, `docs/AI_AUDITINDEX.md`, `docs/release-management/REPORT_INDEX.*` / evidence snapshot as regenerated by the existing release tooling

**Signed local commits:**

| Commit | Purpose |
| --- | --- |
| `c413584a449513dffad3882cc9633deec28936c0` | `feat(hr): add workspace search index` (WP1) |
| `4660b546eac9d1c8f91604b8a3040933a7c51593` | `feat(hr): add grouped search interface` (WP2) |
| `5e6a00b727b381b55b07eaf1b1c6f9a66f469c75` | `feat(hr): add search result navigation` (WP3) |
| `b707becfc045b742db733e98469ae3e33b3f6768` | `fix(hr): harden search result disclosure and stale navigation` |
| `e705ae6e94278b8f0c0b2c566c25bd729e26f499` | `test(hr): verify search navigation acceptance` (WP4 E2E/evidence) |
| docs commit following `e705ae6e…` | `docs(hr): record search navigation evidence` (this report/audit/index) |

### 13.6 Final implementation status

```text
TASK_ID: JM-HR-UX-SEARCH-NAVIGATION-01
PHASE: IMPLEMENTATION_WP1_WP4
IMPLEMENTATION_STATUS: IMPLEMENTED / VERIFIED LOCAL / OWNER REVIEW PENDING
DISCOVERY_CHECKPOINT: f602451f3a28bb688fd6c97b905a1130e0f06a2e
FEATURE_BRANCH: feature/jm-hr-ux-search-navigation-01
WP1_SEARCH_INDEX: PASS
WP2_SEARCH_UI: PASS
WP3_NAVIGATION: PASS
WP4_ACCEPTANCE: PASS
SEARCHABLE_AREAS: 11 (overview, jobDescription, newWork, requirements, interview, process, redundancy, approval, deadline, bureaucracy, communication)
RESULT_COUNT_VALIDATION: PASS (total = sum of area counts; 10-per-area cap + expand; 12-result requirement group verified)
SAFETY_FILTERS: PASS (BLOCK/REVIEW/ALLOW; unclassified never ALLOW; no mutation)
STALE_STATE: PASS (fresh current draft indexed; stale UI excluded/fallback-safe; refresh restores exact card)
ACCESSIBILITY: PASS (role=search, labels, focus-visible, keyboard, debounced live region, safe marks)
RESPONSIVE: PASS (320/390/430/768/1024/1440, no overflow, touch-friendly mobile)
ACCEPTANCE: 16/16 PASS
HR_REGRESSION: 30 files / 400 tests PASS (includes MOCEF HR validator 7/7)
ORIGINAL_SAFETY_MATRIX: 90/90 PASS
EXPLORATORY_SAFETY_MATRIX: 34/34 PASS
MOCEF_COMPATIBILITY: PASS
BROWSER_E2E: PASS (synthetic only; DE/EN; 0 extra requests/storage; 0 console/page errors)
BUILD: PASS
RELEASE_VERIFICATION: PASS
CHANGED_FILES: 29 implementation/evidence paths + docs report/audit/index updates
SIGNED_COMMITS: c413584a…, 4660b546…, 5e6a00b7…, b707becf…, e705ae6e…, docs commit following e705ae6e…
FINAL_LOCAL_HEAD: docs commit following e705ae6e… (reported in Commander final handoff)
AUDIT_STATUS: PASS (no new findings; see docs/AI_AUDITINDEX.md)
REPORT_INDEX_STATUS: updated with existing release tooling; drift/regressions checked
REMOTE_FEATURE_HEAD: UNCHANGED_OR_NOT_CREATED
REMOTE_INTEGRATION_HEAD: 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe
MAIN_HEAD: 5ad627eaaf4287553759372afe8165bd567e2f36
R05_PRODUCT_TARGET: 368672c941757c622619c4a97632d0237239af7d
R05_STATUS: UNCHANGED (WAITING_FOR_OWNER; 0/42 executed; reviewer UNASSIGNED)
NEXT_ACTION: OWNER_REVIEW_AND_FEATURE_PUSH_AUTHORIZATION
```
---

## 14. Controlled Feature Push & Preview Acceptance — Resume

**Date:** 2026-12-30 · **Task:** `JM-HR-UX-SEARCH-NAVIGATION-01` · **Phase:** `CONTROLLED_FEATURE_PUSH_AND_PREVIEW_ACCEPTANCE` · **Feature branch:** `feature/jm-hr-ux-search-navigation-01` · **Pushed/tested head:** `1162a4bd33df7fc713b756357a334887100cabca` · **Last product commit:** `b707becfc045b742db733e98469ae3e33b3f6768` · **Commander:** `opencode-go/deepseek-v4.1-flash`.

### 14.1 Preflight and controlled push

- Preflight HEAD verified exactly `1162a4bd33df7fc713b756357a334887100cabca`; working tree clean.
- All six feature commits verified as signed (`c413584a…`, `4660b546…`, `5e6a00b7…`, `b707becf…`, `e705ae6e…`, `1162a4bd…`); discovery checkpoint `f602451f…` and product target `368672c9…` verified ancestors.
- No product/source changes after `b707becf…`; post-product changes are test/evidence/report/audit/index only. Discovery worktree remained clean at `f602451f…`.
- Evidence text scan for secrets/e-mail patterns and `git diff --check` were clean; no sensitive data or new dependencies detected.
- Normal non-force push created only `feature/jm-hr-ux-search-navigation-01`; remote feature head is exactly `1162a4bd33df7fc713b756357a334887100cabca`.
- Remote integration remained `9a72dab7cf1d6d97aa27ae81b2999e137009cbbe`; remote `main` remained `5ad627eaaf4287553759372afe8165bd567e2f36`; no merge/PR/release/tag/deployment action.

### 14.2 Automatic Vercel previews — exact-head verification

Both projects generated automatic previews from the pushed feature head and reached `READY`; both deployed bundles contain the full pushed SHA `1162a4bd33df7fc713b756357a334887100cabca`, version `2.18.0`, and the HR search marker.

| Project | Deployment ID | Preview URL | Status | Full Git SHA | Version | Bundle verification |
| --- | --- | --- | --- | --- | --- | --- |
| `mays-jobsearch` | `dpl_9hbGftteBPxBiNyaDyBEx1KLFSJ1` | `https://mays-jobsearch-276xk6o5p-maymilly.vercel.app/` (branch alias `https://mays-jobsearch-git-feature-jm-hr-ux-search-navi-a31567-maymilly.vercel.app/`) | `READY` | `1162a4bd33df7fc713b756357a334887100cabca` | `2.18.0` | exact full SHA + version + HR-search marker verified in deployed JS bundle |
| `mays-job-matcher` | `dpl_2881uLYG5iQobW6C6mDYbvPLvQ1i` | `https://mays-job-matcher-fdirwhy57-maymilly.vercel.app/` (branch alias `https://mays-job-matcher-git-feature-jm-hr-ux-search-na-c4e9a1-maymilly.vercel.app/`) | `READY` | `1162a4bd33df7fc713b756357a334887100cabca` | `2.18.0` | exact full SHA + version + HR-search marker verified in deployed JS bundle |

Combined machine-readable deployment evidence: `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-deployments.json`.

### 14.3 Preview browser acceptance (synthetic only)

A full browser acceptance run was executed against **both** preview URLs on the exact deployed head using synthetic demo data only. Both runs exercised UX01–UX16 plus UX03b (12-result cap/expand) and UX05b (interview/communication/process/overview targets), DE/EN, and viewports `320/390/430/768/1024/1440`.

| Project | Result file | Output | UX | Areas | Requests/storage | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| `mays-jobsearch` | `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-jobsearch-browser-result.json` | `preview-jobsearch-output.txt` | **16/16 PASS** (+UX03b, UX05b) | **11/11** area filters | 0 additional API, 0 external, 0 new storage writes | 0 console, 0 page |
| `mays-job-matcher` | `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-jobmatcher-browser-result.json` | `preview-jobmatcher-output.txt` | **16/16 PASS** (+UX03b, UX05b) | **11/11** area filters | 0 additional API, 0 external, 0 new storage writes | 0 console, 0 page |

Selected preview screenshots (all synthetic, PII/secret-scanned):
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-jobsearch-desktop-search.png`
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-jobsearch-safety-filter.png`
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-jobsearch-de-en.png`
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-jobmatcher-desktop-search.png`
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-jobmatcher-mobile-search.png`
- `docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01/preview/preview-jobmatcher-grouped-results.png`

### 14.4 Safety regression and final gates

- Safety regression on the exact pushed state: `npx vitest run --maxWorkers=1 src/lib/hrInterviewAssistant.test.ts` → **168/168 tests PASS**; original matrix **90/90**, exploratory matrix **34/34**, total **124/124**.
- Preview acceptance confirmed: search field visible; 11 area filters; grouped results; counts; 10-row cap + expand; BLOCK/REVIEW/ALLOW filters; direct navigation; focus and temporary highlight; source editing; stale-state handling; DE/EN; Career/HR isolation; responsive 320–1440; no extra requests/storage; no browser errors.
- Evidence text scan clean; PNGs are synthetic screenshots only; no PII/secrets added.
- Final local signed evidence checkpoint follows this report (docs/evidence/audit/index only, not pushed); remote feature head remains `1162a4bd…`, so both existing previews remain exact-head valid. No new preview was triggered.

```text
TASK_ID: JM-HR-UX-SEARCH-NAVIGATION-01
PHASE: CONTROLLED_FEATURE_PUSH_AND_PREVIEW_ACCEPTANCE
FEATURE_REMOTE_HEAD: 1162a4bd33df7fc713b756357a334887100cabca
PREVIEW_JOBSEARCH: PASS — dpl_9hbGftteBPxBiNyaDyBEx1KLFSJ1 / https://mays-jobsearch-276xk6o5p-maymilly.vercel.app/ / READY / full SHA 1162a4bd33df7fc713b756357a334887100cabca / version 2.18.0
PREVIEW_JOBMATCHER: PASS — dpl_2881uLYG5iQobW6C6mDYbvPLVQ1i / https://mays-job-matcher-fdirwhy57-maymilly.vercel.app/ / READY / full SHA 1162a4bd33df7fc713b756357a334887100cabca / version 2.18.0
EXACT_HEAD_VERIFICATION: PASS — both preview bundles contain exact full SHA, version 2.18.0 and HR-search marker
UX_ACCEPTANCE: 16/16 PASS on both previews (+UX03b/UX05b)
HR_SEARCH_AREAS: 11/11
SAFETY_REGRESSION: 124/124 PASS (90 original + 34 exploratory; 168 tests)
BROWSER_ACCEPTANCE: PASS on both previews — synthetic only, DE/EN, 320–1440, 0 extra requests/storage, 0 console/page errors
FINAL_EVIDENCE_COMMIT: local signed docs/evidence checkpoint following 1162a4bd… (not pushed; exact SHA in Commander final handoff)
REMOTE_INTEGRATION_HEAD: 9a72dab7cf1d6d97aa27ae81b2999e137009cbbe
MAIN_HEAD: 5ad627eaaf4287553759372afe8165bd567e2f36
R05_PRODUCT_TARGET: 368672c941757c622619c4a97632d0237239af7d
R05_STATUS: UNCHANGED (WAITING_FOR_OWNER; 0/42; reviewer UNASSIGNED)
NEXT_ACTION: OWNER_REVIEW_AND_POST_2_18_0_INTEGRATION_DECISION
```
