import type {
  HrJobDescriptionDraft,
  HrProcessDraft,
  HrProcessStep,
} from '../../hrAlphaContracts';
import type {
  HrCommunicationTemplateId,
  HrDeadlineActivity,
  HrDeadlineDraft,
} from '../../hrExpansionContracts';
import {
  HR_COMMUNICATION_TEMPLATE_IDS,
  createHrCommunicationTemplates,
  validateHrCommunicationTemplate,
} from '../../hrCommunicationTemplates';
import type {
  HrCommunicationWorkspaceSnapshot,
  HrProcessWorkspaceSnapshot,
} from '../../hrWorkspaceData';
import {
  HR_MOCEF_CATEGORIES,
  type HrMocefCategory,
  type HrMocefDataset,
  type HrMocefExchangeV1,
} from './types';

export type HrMocefApplyStatus =
  | 'NEU'
  | 'UNVERAENDERT'
  | 'KONFLIKT'
  | 'NICHT_UEBERNEHMBAR';

export type HrMocefApplyReasonCode =
  | 'DERIVED_RECOMPUTED'
  | 'INTERVIEW_DERIVED_NO_AGENDA_OVERRIDE'
  | 'TARGET_UNAVAILABLE'
  | 'CONFLICT_EXISTING_EDITED'
  | 'DUPLICATE_JOB_FIELD'
  | 'DUPLICATE_PROCESS_SOURCE'
  | 'DUPLICATE_DEADLINE_FIELD'
  | 'INVALID_PROCESS_DEPENDENCY'
  | 'INVALID_DEADLINE_DEPENDENCY'
  | 'DEADLINE_STEP_REFERENCE_MISSING'
  | 'UNKNOWN_COMMUNICATION_TEMPLATE'
  | 'DUPLICATE_COMMUNICATION_TEMPLATE'
  | 'COMMUNICATION_TEMPLATE_CATEGORY_MISMATCH'
  | 'UNKNOWN_COMMUNICATION_PLACEHOLDER'
  | 'UNKNOWN_PLACEHOLDER_REFERENCE'
  | 'DATASET_HAS_INVALID_ENTRY';

export type HrMocefApplyBlockedReason = 'CONFLICT' | 'BLOCKED_ENTRY' | 'NO_CHANGES';

export interface HrMocefApplyEntry {
  key: string;
  datasetId: string;
  category: HrMocefCategory;
  field: string;
  status: HrMocefApplyStatus;
  blocking: boolean;
  reason?: HrMocefApplyReasonCode;
  before?: unknown;
  after?: unknown;
}

export interface HrMocefApplyCommunicationTemplateUpdate {
  templateId: HrCommunicationTemplateId;
  subject: string;
  body: string;
  placeholderValues: Record<string, string>;
}

export interface HrMocefApplyCommand {
  jobDescription?: HrJobDescriptionDraft;
  process?: {
    original?: HrProcessDraft;
    proposal?: HrProcessDraft;
    deadlineDraft?: HrDeadlineDraft;
  };
  communication?: {
    templates: HrMocefApplyCommunicationTemplateUpdate[];
  };
}

export interface HrMocefApplyContext {
  jobDescription: HrJobDescriptionDraft;
  process?: HrProcessWorkspaceSnapshot;
  communication?: HrCommunicationWorkspaceSnapshot;
}

export interface HrMocefApplyPlan {
  entries: HrMocefApplyEntry[];
  summary: {
    new: number;
    unchanged: number;
    conflict: number;
    notApplicable: number;
  };
  hasApplicableChanges: boolean;
  hasBlockingEntries: boolean;
  canApply: boolean;
  blockedReason: HrMocefApplyBlockedReason | null;
  application: HrMocefApplyCommand | null;
  appliedCategories: HrMocefCategory[];
  recomputedCategories: HrMocefCategory[];
}

type ProcessSource = 'original' | 'proposal';
type ProcessDataset = Extract<HrMocefDataset, { category: 'HR-PROC' }>;
type CommunicationDataset = Extract<HrMocefDataset, { category: 'HR-COM' }>;
type CommunicationTemplateContent = Extract<
  HrMocefDataset,
  { category: 'HR-COM' }
>['content']['templates'] extends Array<infer Item> | undefined ? Item : never;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const hasOwn = (value: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(value, key);

const deepEqual = (left: unknown, right: unknown): boolean => {
  if (left === right) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => deepEqual(item, right[index]));
  }
  if (isRecord(left) && isRecord(right)) {
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    if (leftKeys.length !== rightKeys.length) return false;
    return leftKeys.every((key) => hasOwn(right, key) && deepEqual(left[key], right[key]));
  }
  return false;
};

const cloneStep = (step: HrProcessStep): HrProcessStep => ({
  ...step,
  dependsOn: [...step.dependsOn],
});

const cloneProcess = (draft: HrProcessDraft): HrProcessDraft => ({
  ...draft,
  steps: draft.steps.map(cloneStep),
});

const cloneDeadlineActivity = (activity: HrDeadlineActivity): HrDeadlineActivity => ({
  ...activity,
  dependsOnActivityIds: [...activity.dependsOnActivityIds],
});

const cloneDeadline = (draft: HrDeadlineDraft): HrDeadlineDraft => ({
  asOfDate: draft.asOfDate,
  activities: draft.activities.map(cloneDeadlineActivity),
});

const hasInvalidDependencyGraph = (
  nodes: readonly { id: string; dependencies: readonly string[] }[],
): boolean => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  if (byId.size !== nodes.length) return true;
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (id: string): boolean => {
    const current = state.get(id);
    if (current === 'visiting') return true;
    if (current === 'done') return false;
    state.set(id, 'visiting');
    const node = byId.get(id);
    if (!node) return true;
    for (const dependency of node.dependencies) {
      if (dependency === id || !byId.has(dependency)) return true;
      if (visit(dependency)) return true;
    }
    state.set(id, 'done');
    return false;
  };
  return nodes.some((node) => visit(node.id));
};

const compareAgainstEditableState = (
  before: unknown,
  after: unknown,
  edited: boolean,
): { status: HrMocefApplyStatus; reason?: HrMocefApplyReasonCode } => {
  if (deepEqual(before, after)) return { status: 'UNVERAENDERT' };
  if (!edited) return { status: 'NEU' };
  return { status: 'KONFLIKT', reason: 'CONFLICT_EXISTING_EDITED' };
};

/**
 * W4 pure, fail-closed in-memory apply planner.
 *
 * The plan is side-effect free: it compares a validated HR-MOCEF document
 * against the current local HR drafts, reports NEU / UNVERAENDERT / KONFLIKT /
 * NICHT_UEBERNEHMBAR without mutating any workspace state, and only produces
 * an application command when no conflict or blocking mapping exists.
 * Existing edited values are never overwritten; unaffected fields are kept.
 */
export function planHrMocefImportApplication(
  document: HrMocefExchangeV1,
  context: HrMocefApplyContext,
): HrMocefApplyPlan {
  const entries: HrMocefApplyEntry[] = [];
  let entrySequence = 0;

  const addEntry = (
    dataset: HrMocefDataset,
    field: string,
    status: HrMocefApplyStatus,
    options: {
      blocking?: boolean;
      reason?: HrMocefApplyReasonCode;
      before?: unknown;
      after?: unknown;
    } = {},
  ): void => {
    const entry: HrMocefApplyEntry = {
      key: `${dataset.datasetId}:${field}:${entrySequence}`,
      datasetId: dataset.datasetId,
      category: dataset.category,
      field,
      status,
      blocking: options.blocking ?? (status === 'KONFLIKT'),
    };
    if (options.reason) entry.reason = options.reason;
    if (options.before !== undefined) entry.before = options.before;
    if (options.after !== undefined) entry.after = options.after;
    entrySequence += 1;
    entries.push(entry);
  };

  const nextJob = { ...context.jobDescription };
  let jobChanged = false;

  const nextOriginal = context.process ? cloneProcess(context.process.original) : null;
  const nextProposal = context.process ? cloneProcess(context.process.proposal) : null;
  const nextDeadline = context.process ? cloneDeadline(context.process.deadlineDraft) : null;
  let originalChanged = false;
  let proposalChanged = false;
  let deadlineChanged = false;

  const currentCommunicationById = new Map(
    (context.communication?.templates ?? []).map((entry) => [entry.template.id, entry]),
  );
  const nextCommunicationById = new Map(
    (context.communication?.templates ?? []).map((entry) => [
      entry.template.id,
      {
        subject: entry.subject,
        body: entry.body,
        values: { ...entry.placeholderValues },
      },
    ]),
  );
  const changedCommunicationIds = new Set<HrCommunicationTemplateId>();

  const jobFieldCounts = new Map<string, number>();
  for (const dataset of document.datasets) {
    if (dataset.category !== 'HR-JOB') continue;
    for (const field of dataset.includedFields) {
      jobFieldCounts.set(field, (jobFieldCounts.get(field) ?? 0) + 1);
    }
  }
  const duplicateJobFields = new Set(
    [...jobFieldCounts.entries()].filter(([, count]) => count > 1).map(([field]) => field),
  );

  const processDatasets = document.datasets.filter(
    (dataset): dataset is ProcessDataset => dataset.category === 'HR-PROC',
  );
  const processDatasetsBySource = new Map<ProcessSource, ProcessDataset[]>();
  for (const dataset of processDatasets) {
    const source = dataset.content.source;
    processDatasetsBySource.set(source, [...(processDatasetsBySource.get(source) ?? []), dataset]);
  }
  const duplicateProcessSources = new Set<ProcessSource>(
    [...processDatasetsBySource.entries()]
      .filter(([, datasets]) => datasets.length > 1)
      .map(([source]) => source),
  );

  const deadlineFieldCounts = new Map<string, number>();
  for (const dataset of document.datasets) {
    if (dataset.category !== 'HR-DEAD') continue;
    for (const field of dataset.includedFields) {
      deadlineFieldCounts.set(field, (deadlineFieldCounts.get(field) ?? 0) + 1);
    }
  }
  const duplicateDeadlineFields = new Set(
    [...deadlineFieldCounts.entries()].filter(([, count]) => count > 1).map(([field]) => field),
  );

  const communicationDatasets = document.datasets.filter(
    (dataset): dataset is CommunicationDataset => dataset.category === 'HR-COM',
  );
  const templateIdCounts = new Map<string, number>();
  for (const dataset of communicationDatasets) {
    for (const template of dataset.content.templates ?? []) {
      templateIdCounts.set(template.templateId, (templateIdCounts.get(template.templateId) ?? 0) + 1);
    }
  }
  const duplicateTemplateIds = new Set(
    [...templateIdCounts.entries()].filter(([, count]) => count > 1).map(([id]) => id),
  );
  const nativeTemplates = createHrCommunicationTemplates('en');
  const nativeTemplateById = new Map(nativeTemplates.map((template) => [template.id, template]));
  const nativeTemplateIds = new Set<string>(HR_COMMUNICATION_TEMPLATE_IDS);

  const recomputedCategories = new Set<HrMocefCategory>();

  for (const category of HR_MOCEF_CATEGORIES) {
    const datasets = document.datasets.filter((dataset) => dataset.category === category);
    if (datasets.length === 0) continue;

    if (category === 'HR-REQ' || category === 'HR-NW' || category === 'HR-APP' || category === 'HR-REP') {
      recomputedCategories.add(category);
      for (const dataset of datasets) {
        addEntry(dataset, 'dataset', 'NICHT_UEBERNEHMBAR', {
          blocking: false,
          reason: 'DERIVED_RECOMPUTED',
        });
      }
      continue;
    }
    if (category === 'HR-INT') {
      recomputedCategories.add(category);
      for (const dataset of datasets) {
        addEntry(dataset, 'dataset', 'NICHT_UEBERNEHMBAR', {
          blocking: false,
          reason: 'INTERVIEW_DERIVED_NO_AGENDA_OVERRIDE',
        });
      }
      continue;
    }

    if (category === 'HR-JOB') {
      for (const dataset of datasets) {
        if (dataset.category !== 'HR-JOB') continue;
        for (const field of dataset.includedFields) {
          if (duplicateJobFields.has(field)) {
            addEntry(dataset, field, 'NICHT_UEBERNEHMBAR', {
              blocking: true,
              reason: 'DUPLICATE_JOB_FIELD',
              before: context.jobDescription[field as keyof HrJobDescriptionDraft],
              after: dataset.content[field as keyof typeof dataset.content],
            });
            continue;
          }
          const key = field as keyof HrJobDescriptionDraft;
          const before = context.jobDescription[key];
          const after = dataset.content[key];
          if (typeof after !== 'string') continue;
          if (before === after) {
            addEntry(dataset, field, 'UNVERAENDERT', { before, after });
            continue;
          }
          if (before.trim() === '') {
            addEntry(dataset, field, 'NEU', { before, after });
            nextJob[key] = after;
            jobChanged = true;
          } else {
            addEntry(dataset, field, 'KONFLIKT', {
              blocking: true,
              reason: 'CONFLICT_EXISTING_EDITED',
              before,
              after,
            });
          }
        }
      }
      continue;
    }

    if (category === 'HR-PROC') {
      for (const dataset of datasets) {
        if (dataset.category !== 'HR-PROC') continue;
        const content = dataset.content;
        const source = content.source;
        if (duplicateProcessSources.has(source)) {
          addEntry(dataset, 'source', 'NICHT_UEBERNEHMBAR', {
            blocking: true,
            reason: 'DUPLICATE_PROCESS_SOURCE',
            before: source,
            after: source,
          });
          continue;
        }
        if (!context.process || !nextOriginal || !nextProposal) {
          addEntry(dataset, 'dataset', 'NICHT_UEBERNEHMBAR', {
            blocking: true,
            reason: 'TARGET_UNAVAILABLE',
          });
          continue;
        }
        if (
          hasOwn(content, 'steps')
          && content.steps
          && hasInvalidDependencyGraph(content.steps.map((step) => ({
            id: step.id,
            dependencies: step.dependsOn,
          })))
        ) {
          addEntry(dataset, 'steps', 'NICHT_UEBERNEHMBAR', {
            blocking: true,
            reason: 'INVALID_PROCESS_DEPENDENCY',
            before: (source === 'original' ? context.process.original : context.process.proposal).steps,
            after: content.steps,
          });
          continue;
        }

        addEntry(dataset, 'source', 'UNVERAENDERT', { before: source, after: source });
        const currentDraft = source === 'original' ? context.process.original : context.process.proposal;
        const nextDraft = source === 'original' ? nextOriginal : nextProposal;
        const edited = source === 'original' ? context.process.originalEdited : context.process.proposalEdited;

        if (hasOwn(content, 'name') && content.name !== undefined) {
          const comparison = compareAgainstEditableState(currentDraft.name, content.name, edited);
          addEntry(dataset, 'name', comparison.status, {
            blocking: comparison.status === 'KONFLIKT',
            reason: comparison.reason,
            before: currentDraft.name,
            after: content.name,
          });
          if (comparison.status === 'NEU') {
            nextDraft.name = content.name;
            if (source === 'original') originalChanged = true;
            else proposalChanged = true;
          }
        }
        if (hasOwn(content, 'objective') && content.objective !== undefined) {
          const comparison = compareAgainstEditableState(currentDraft.objective, content.objective, edited);
          addEntry(dataset, 'objective', comparison.status, {
            blocking: comparison.status === 'KONFLIKT',
            reason: comparison.reason,
            before: currentDraft.objective,
            after: content.objective,
          });
          if (comparison.status === 'NEU') {
            nextDraft.objective = content.objective;
            if (source === 'original') originalChanged = true;
            else proposalChanged = true;
          }
        }
        if (hasOwn(content, 'steps') && content.steps !== undefined) {
          const comparison = compareAgainstEditableState(currentDraft.steps, content.steps, edited);
          addEntry(dataset, 'steps', comparison.status, {
            blocking: comparison.status === 'KONFLIKT',
            reason: comparison.reason,
            before: currentDraft.steps,
            after: content.steps,
          });
          if (comparison.status === 'NEU') {
            nextDraft.steps = content.steps.map(cloneStep);
            if (source === 'original') originalChanged = true;
            else proposalChanged = true;
          }
        }
      }
      continue;
    }

    if (category === 'HR-DEAD') {
      for (const dataset of datasets) {
        if (dataset.category !== 'HR-DEAD') continue;
        if (!context.process || !nextOriginal || !nextDeadline) {
          addEntry(dataset, 'dataset', 'NICHT_UEBERNEHMBAR', {
            blocking: true,
            reason: 'TARGET_UNAVAILABLE',
          });
          continue;
        }
        const content = dataset.content;
        const hasAsOfDate = hasOwn(content, 'asOfDate') && content.asOfDate !== undefined;
        const hasActivities = hasOwn(content, 'activities') && content.activities !== undefined;
        const duplicateAsOfDate = hasAsOfDate && duplicateDeadlineFields.has('asOfDate');
        const duplicateActivities = hasActivities && duplicateDeadlineFields.has('activities');
        if (duplicateAsOfDate) {
          addEntry(dataset, 'asOfDate', 'NICHT_UEBERNEHMBAR', {
            blocking: true,
            reason: 'DUPLICATE_DEADLINE_FIELD',
            before: context.process.deadlineDraft.asOfDate,
            after: content.asOfDate,
          });
        }
        if (duplicateActivities) {
          addEntry(dataset, 'activities', 'NICHT_UEBERNEHMBAR', {
            blocking: true,
            reason: 'DUPLICATE_DEADLINE_FIELD',
            before: context.process.deadlineDraft.activities,
            after: content.activities,
          });
        }
        if (hasActivities && !duplicateActivities && content.activities !== undefined) {
          const stepIds = new Set(nextOriginal.steps.map((step) => step.id));
          if (content.activities.some((activity) => !stepIds.has(activity.stepId))) {
            addEntry(dataset, 'activities', 'NICHT_UEBERNEHMBAR', {
              blocking: true,
              reason: 'DEADLINE_STEP_REFERENCE_MISSING',
              before: context.process.deadlineDraft.activities,
              after: content.activities,
            });
            continue;
          }
          if (hasInvalidDependencyGraph(content.activities.map((activity) => ({
            id: activity.id,
            dependencies: activity.dependsOnActivityIds,
          })))) {
            addEntry(dataset, 'activities', 'NICHT_UEBERNEHMBAR', {
              blocking: true,
              reason: 'INVALID_DEADLINE_DEPENDENCY',
              before: context.process.deadlineDraft.activities,
              after: content.activities,
            });
            continue;
          }
        }
        const edited = context.process.deadlineEdited;
        if (hasAsOfDate && !duplicateAsOfDate && content.asOfDate !== undefined) {
          const comparison = compareAgainstEditableState(
            context.process.deadlineDraft.asOfDate,
            content.asOfDate,
            edited,
          );
          addEntry(dataset, 'asOfDate', comparison.status, {
            blocking: comparison.status === 'KONFLIKT',
            reason: comparison.reason,
            before: context.process.deadlineDraft.asOfDate,
            after: content.asOfDate,
          });
          if (comparison.status === 'NEU') {
            nextDeadline.asOfDate = content.asOfDate;
            deadlineChanged = true;
          }
        }
        if (hasActivities && !duplicateActivities && content.activities !== undefined) {
          const comparison = compareAgainstEditableState(
            context.process.deadlineDraft.activities,
            content.activities,
            edited,
          );
          addEntry(dataset, 'activities', comparison.status, {
            blocking: comparison.status === 'KONFLIKT',
            reason: comparison.reason,
            before: context.process.deadlineDraft.activities,
            after: content.activities,
          });
          if (comparison.status === 'NEU') {
            nextDeadline.activities = content.activities.map(cloneDeadlineActivity);
            deadlineChanged = true;
          }
        }
      }
      continue;
    }

    if (category === 'HR-COM') {
      for (const dataset of datasets) {
        if (dataset.category !== 'HR-COM') continue;
        if (!context.communication || !currentCommunicationById.size) {
          addEntry(dataset, 'dataset', 'NICHT_UEBERNEHMBAR', {
            blocking: true,
            reason: 'TARGET_UNAVAILABLE',
          });
          continue;
        }
        const templates: CommunicationTemplateContent[] = dataset.content.templates ?? [];
        const validationErrors = new Map<number, HrMocefApplyReasonCode>();
        templates.forEach((template, index) => {
          if (duplicateTemplateIds.has(template.templateId)) {
            validationErrors.set(index, 'DUPLICATE_COMMUNICATION_TEMPLATE');
            return;
          }
          if (!nativeTemplateIds.has(template.templateId)) {
            validationErrors.set(index, 'UNKNOWN_COMMUNICATION_TEMPLATE');
            return;
          }
          const native = nativeTemplateById.get(template.templateId as HrCommunicationTemplateId);
          if (!native) {
            validationErrors.set(index, 'UNKNOWN_COMMUNICATION_TEMPLATE');
            return;
          }
          if (template.category !== native.category) {
            validationErrors.set(index, 'COMMUNICATION_TEMPLATE_CATEGORY_MISMATCH');
            return;
          }
          if (!currentCommunicationById.has(template.templateId as HrCommunicationTemplateId)) {
            validationErrors.set(index, 'TARGET_UNAVAILABLE');
            return;
          }
          if (template.placeholderValues) {
            const declared = new Set(native.placeholders);
            if (Object.keys(template.placeholderValues).some((name) => !declared.has(name))) {
              validationErrors.set(index, 'UNKNOWN_COMMUNICATION_PLACEHOLDER');
              return;
            }
          }
          const validation = validateHrCommunicationTemplate(
            {
              ...native,
              subject: template.subject ?? native.subject,
              body: template.body ?? native.body,
            },
            {},
          );
          if (validation.unknownPlaceholders.length > 0) {
            validationErrors.set(index, 'UNKNOWN_PLACEHOLDER_REFERENCE');
          }
        });

        if (validationErrors.size > 0) {
          templates.forEach((template, index) => {
            const reason = validationErrors.get(index) ?? 'DATASET_HAS_INVALID_ENTRY';
            addEntry(dataset, `templates[${template.templateId || index}]`, 'NICHT_UEBERNEHMBAR', {
              blocking: true,
              reason,
              after: template,
            });
          });
          if (templates.length === 0) {
            addEntry(dataset, 'templates', 'NICHT_UEBERNEHMBAR', {
              blocking: true,
              reason: 'DATASET_HAS_INVALID_ENTRY',
            });
          }
          continue;
        }

        for (const template of templates) {
          const templateId = template.templateId as HrCommunicationTemplateId;
          const current = currentCommunicationById.get(templateId);
          const next = nextCommunicationById.get(templateId);
          if (!current || !next) {
            addEntry(dataset, `templates[${templateId}]`, 'NICHT_UEBERNEHMBAR', {
              blocking: true,
              reason: 'TARGET_UNAVAILABLE',
              after: template,
            });
            continue;
          }
          let mappedField = false;
          if (hasOwn(template, 'subject') && template.subject !== undefined) {
            mappedField = true;
            const comparison = compareAgainstEditableState(current.subject, template.subject, current.edited);
            addEntry(dataset, `templates[${templateId}].subject`, comparison.status, {
              blocking: comparison.status === 'KONFLIKT',
              reason: comparison.reason,
              before: current.subject,
              after: template.subject,
            });
            if (comparison.status === 'NEU') {
              next.subject = template.subject;
              changedCommunicationIds.add(templateId);
            }
          }
          if (hasOwn(template, 'body') && template.body !== undefined) {
            mappedField = true;
            const comparison = compareAgainstEditableState(current.body, template.body, current.edited);
            addEntry(dataset, `templates[${templateId}].body`, comparison.status, {
              blocking: comparison.status === 'KONFLIKT',
              reason: comparison.reason,
              before: current.body,
              after: template.body,
            });
            if (comparison.status === 'NEU') {
              next.body = template.body;
              changedCommunicationIds.add(templateId);
            }
          }
          if (hasOwn(template, 'placeholderValues') && template.placeholderValues !== undefined) {
            mappedField = true;
            const importedKeys = Object.keys(template.placeholderValues);
            const before = Object.fromEntries(importedKeys.map((key) => [
              key,
              hasOwn(current.placeholderValues, key) ? current.placeholderValues[key] : null,
            ]));
            const after = { ...template.placeholderValues };
            const allEqual = importedKeys.every((key) => current.placeholderValues[key] === template.placeholderValues?.[key]);
            const status = allEqual
              ? 'UNVERAENDERT'
              : current.edited
                ? 'KONFLIKT'
                : 'NEU';
            addEntry(dataset, `templates[${templateId}].placeholderValues`, status, {
              blocking: status === 'KONFLIKT',
              reason: status === 'KONFLIKT' ? 'CONFLICT_EXISTING_EDITED' : undefined,
              before,
              after,
            });
            if (status === 'NEU' && template.placeholderValues) {
              Object.assign(next.values, template.placeholderValues);
              changedCommunicationIds.add(templateId);
            }
          }
          if (!mappedField) {
            addEntry(dataset, `templates[${templateId}]`, 'UNVERAENDERT', {
              before: templateId,
              after: templateId,
            });
          }
        }
      }
    }
  }

  const summary = {
    new: entries.filter((entry) => entry.status === 'NEU').length,
    unchanged: entries.filter((entry) => entry.status === 'UNVERAENDERT').length,
    conflict: entries.filter((entry) => entry.status === 'KONFLIKT').length,
    notApplicable: entries.filter((entry) => entry.status === 'NICHT_UEBERNEHMBAR').length,
  };
  const hasBlockingEntries = entries.some((entry) => entry.blocking);
  const hasApplicableChanges = summary.new > 0;
  const blockedReason: HrMocefApplyBlockedReason | null = summary.conflict > 0
    ? 'CONFLICT'
    : hasBlockingEntries
      ? 'BLOCKED_ENTRY'
      : !hasApplicableChanges
        ? 'NO_CHANGES'
        : null;
  const canApply = hasApplicableChanges && !hasBlockingEntries && blockedReason === null;

  const application: HrMocefApplyCommand = {};
  if (jobChanged) application.jobDescription = { ...nextJob };

  const processPatch: NonNullable<HrMocefApplyCommand['process']> = {};
  if (originalChanged && nextOriginal) processPatch.original = cloneProcess(nextOriginal);
  if (proposalChanged && nextProposal) processPatch.proposal = cloneProcess(nextProposal);
  if (deadlineChanged && nextDeadline) processPatch.deadlineDraft = cloneDeadline(nextDeadline);
  if (processPatch.original || processPatch.proposal || processPatch.deadlineDraft) {
    application.process = processPatch;
  }

  if (changedCommunicationIds.size > 0) {
    const templates = HR_COMMUNICATION_TEMPLATE_IDS
      .filter((templateId) => changedCommunicationIds.has(templateId))
      .map((templateId) => {
        const next = nextCommunicationById.get(templateId);
        if (!next) throw new Error('communication target missing');
        return {
          templateId,
          subject: next.subject,
          body: next.body,
          placeholderValues: { ...next.values },
        };
      });
    if (templates.length > 0) application.communication = { templates };
  }

  const hasCommand = Boolean(application.jobDescription || application.process || application.communication);
  const finalCanApply = canApply && hasCommand;
  const appliedCategorySet = new Set<HrMocefCategory>();
  if (jobChanged) appliedCategorySet.add('HR-JOB');
  if (originalChanged || proposalChanged) appliedCategorySet.add('HR-PROC');
  if (deadlineChanged) appliedCategorySet.add('HR-DEAD');
  if (changedCommunicationIds.size > 0) appliedCategorySet.add('HR-COM');

  return {
    entries,
    summary,
    hasApplicableChanges,
    hasBlockingEntries,
    canApply: finalCanApply,
    blockedReason: finalCanApply ? null : (blockedReason ?? 'NO_CHANGES'),
    application: finalCanApply ? application : null,
    appliedCategories: HR_MOCEF_CATEGORIES.filter((category) => appliedCategorySet.has(category)),
    recomputedCategories: HR_MOCEF_CATEGORIES.filter((category) => recomputedCategories.has(category)),
  };
}
