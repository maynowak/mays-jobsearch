import type { HrProcessAnalysis, HrProcessDraft, HrProcessIssue, HrProcessStep } from './hrAlphaContracts';

const normalize = (value: string): string => value.trim().toLocaleLowerCase().replace(/\s+/g, ' ');

/** Deterministic, local-only checks over a synthetic or user-edited draft. */
export const analyzeHrProcess = (draft: HrProcessDraft): HrProcessAnalysis => {
  const issues: HrProcessIssue[] = [];
  const byActivity = new Map<string, HrProcessStep[]>();
  draft.steps.forEach((step) => {
    const key = normalize(step.title);
    if (key) byActivity.set(key, [...(byActivity.get(key) ?? []), step]);
  });
  byActivity.forEach((steps, key) => {
    if (steps.length > 1) {
      issues.push({
        id: `duplicate-${steps.map((step) => step.id).join('-')}`,
        kind: 'duplicateActivity',
        explanation: `The activity “${steps[0].title}” appears ${steps.length} times (normalized as “${key}”). This can indicate repeated handling or an intentional second check.`,
        affectedStepIds: steps.map((step) => step.id),
        suggestion: 'Confirm whether these are distinct stages; if not, consolidate the duplicate in the proposal.',
      });
    }
  });

  const dependencyCounts = new Map<string, number>();
  draft.steps.forEach((step) => step.dependsOn.forEach((id) => dependencyCounts.set(id, (dependencyCounts.get(id) ?? 0) + 1)));
  draft.steps.forEach((step) => {
    const fanOut = dependencyCounts.get(step.id) ?? 0;
    if (step.approvalRequired || (step.manual && fanOut >= 2)) {
      issues.push({
        id: `bottleneck-${step.id}`,
        kind: 'potentialBottleneck',
        explanation: `“${step.title}” is ${step.approvalRequired ? 'approval-gated' : 'manual'}${fanOut >= 2 ? ` and has ${fanOut} downstream steps` : ''}. Waiting here may delay later work; this is a potential bottleneck, not a measured delay.`,
        affectedStepIds: [step.id],
        suggestion: 'Consider clarifying the decision owner, setting a response window, or allowing independent downstream preparation in the proposal.',
      });
    }
    if (!step.responsibleRole.trim()) {
      issues.push({ id: `owner-${step.id}`, kind: 'missingOwner', explanation: `“${step.title}” has no responsible role, so ownership is unclear.`, affectedStepIds: [step.id], suggestion: 'Assign an accountable role in the proposal.' });
    }
    const missing = step.dependsOn.filter((id) => !draft.steps.some((candidate) => candidate.id === id));
    if (missing.length) {
      issues.push({
        id: `dependency-${step.id}`,
        kind: 'dependency',
        explanation: `“${step.title}” depends on unknown step id(s): ${missing.join(', ')}.`,
        affectedStepIds: [step.id],
        suggestion: 'Remove or correct the dependency in the proposal.',
        missingDependencyIds: missing,
      });
    }
  });

  return { issues, proposedSteps: draft.steps.map((step) => ({ ...step, dependsOn: [...step.dependsOn] })) };
};

export interface HrProcessSuggestionChange {
  stepId: string;
  stepTitle: string;
  action: 'removeDuplicate' | 'assignOwner' | 'removeDependencies';
  assignedRole?: string;
  removedDependencyIds?: readonly string[];
}

export interface HrProcessSuggestionApplication {
  draft: HrProcessDraft;
  applied: boolean;
  changes: readonly HrProcessSuggestionChange[];
}

/**
 * Revalidate a proposal change at confirmation time. A stale analysis issue
 * never deletes or overwrites a proposal step that no longer needs the change.
 */
export function applyHrProcessSuggestion(
  draft: HrProcessDraft,
  issue: HrProcessIssue,
  defaultOwner: string,
): HrProcessSuggestionApplication {
  if (issue.kind === 'duplicateActivity') {
    const candidates = draft.steps.filter((step) => issue.affectedStepIds.includes(step.id));
    const groups = new Map<string, HrProcessStep[]>();
    candidates.forEach((step) => {
      const key = normalize(step.title);
      if (key) groups.set(key, [...(groups.get(key) ?? []), step]);
    });
    const duplicateGroup = [...groups.values()].find((steps) => steps.length > 1);
    if (!duplicateGroup) return { draft, applied: false, changes: [] };
    const target = duplicateGroup[duplicateGroup.length - 1];
    return {
      draft: { ...draft, steps: draft.steps.filter((step) => step.id !== target.id) },
      applied: true,
      changes: [{ stepId: target.id, stepTitle: target.title, action: 'removeDuplicate' }],
    };
  }

  if (issue.kind === 'missingOwner') {
    const targets = draft.steps.filter((step) => issue.affectedStepIds.includes(step.id) && !step.responsibleRole.trim());
    if (targets.length === 0) return { draft, applied: false, changes: [] };
    const ids = new Set(targets.map(({ id }) => id));
    return {
      draft: { ...draft, steps: draft.steps.map((step) => ids.has(step.id) ? { ...step, responsibleRole: defaultOwner } : step) },
      applied: true,
      changes: targets.map(({ id, title }) => ({ stepId: id, stepTitle: title, action: 'assignOwner' as const, assignedRole: defaultOwner })),
    };
  }

  if (issue.kind === 'dependency') {
    const stepIds = new Set(draft.steps.map(({ id }) => id));
    const referencedMissingIds = new Set(issue.missingDependencyIds ?? []);
    const targets = draft.steps
      .filter((step) => issue.affectedStepIds.includes(step.id))
      .map((step) => ({
        step,
        missing: step.dependsOn.filter((id) => referencedMissingIds.has(id) && !stepIds.has(id)),
      }))
      .filter(({ missing }) => missing.length > 0);
    if (targets.length === 0) return { draft, applied: false, changes: [] };
    const missingByStepId = new Map(targets.map(({ step, missing }) => [step.id, new Set(missing)]));
    return {
      draft: { ...draft, steps: draft.steps.map((step) => {
        const missingIds = missingByStepId.get(step.id);
        return missingIds ? { ...step, dependsOn: step.dependsOn.filter((id) => !missingIds.has(id)) } : step;
      }) },
      applied: true,
      changes: targets.map(({ step, missing }) => ({ stepId: step.id, stepTitle: step.title, action: 'removeDependencies' as const, removedDependencyIds: missing })),
    };
  }

  return { draft, applied: false, changes: [] };
}

export interface HrProcessExampleCopy {
  name: string;
  objective: string;
  steps: readonly Omit<HrProcessStep, 'id' | 'dependsOn' | 'manual' | 'approvalRequired'>[];
}

export const createHrProcessExample = (copy?: HrProcessExampleCopy): HrProcessDraft => ({
  name: copy?.name ?? 'Synthetic candidate interview coordination',
  objective: copy?.objective ?? 'Coordinate a consistent interview and decision while keeping candidate information limited to the hiring team.',
  steps: (copy?.steps ?? [
    { title: 'Review interview request', responsibleRole: 'Recruiting coordinator', inputs: 'Role, availability, interview plan', outputs: 'Complete coordination request' },
    { title: 'Coordinate interview availability', responsibleRole: 'Recruiting coordinator', inputs: 'Complete request, panel availability', outputs: 'Proposed interview slot' },
    { title: 'Confirm interview panel', responsibleRole: 'Hiring manager', inputs: 'Proposed slot, panel roles', outputs: 'Confirmed panel' },
    { title: 'Send interview confirmation', responsibleRole: 'Recruiting coordinator', inputs: 'Confirmed panel, candidate availability', outputs: 'Interview confirmation' },
  ]).map((step, index) => ({
    ...step,
    id: ['intake', 'schedule', 'approval', 'notify'][index] ?? `step-${index + 1}`,
    dependsOn: index === 0 ? [] : [['intake'], ['schedule'], ['approval']][index - 1] ?? [],
    manual: true,
    approvalRequired: index === 2,
  })),
});
