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
      issues.push({ id: `dependency-${step.id}`, kind: 'dependency', explanation: `“${step.title}” depends on unknown step id(s): ${missing.join(', ')}.`, affectedStepIds: [step.id], suggestion: 'Remove or correct the dependency in the proposal.' });
    }
  });

  return { issues, proposedSteps: draft.steps.map((step) => ({ ...step, dependsOn: [...step.dependsOn] })) };
};

export const createHrProcessExample = (): HrProcessDraft => ({
  name: 'Synthetic candidate interview coordination',
  objective: 'Coordinate a consistent interview and decision while keeping candidate information limited to the hiring team.',
  steps: [
    { id: 'intake', title: 'Review interview request', responsibleRole: 'Recruiting coordinator', inputs: 'Role, availability, interview plan', outputs: 'Complete coordination request', dependsOn: [], manual: true, approvalRequired: false },
    { id: 'schedule', title: 'Coordinate interview availability', responsibleRole: 'Recruiting coordinator', inputs: 'Complete request, panel availability', outputs: 'Proposed interview slot', dependsOn: ['intake'], manual: true, approvalRequired: false },
    { id: 'approval', title: 'Confirm interview panel', responsibleRole: 'Hiring manager', inputs: 'Proposed slot, panel roles', outputs: 'Confirmed panel', dependsOn: ['schedule'], manual: true, approvalRequired: true },
    { id: 'notify', title: 'Send interview confirmation', responsibleRole: 'Recruiting coordinator', inputs: 'Confirmed panel, candidate availability', outputs: 'Interview confirmation', dependsOn: ['approval'], manual: true, approvalRequired: false },
  ],
});
