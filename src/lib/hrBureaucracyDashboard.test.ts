import { describe, expect, it } from 'vitest';
import type { HrProcessDraft } from './hrAlphaContracts';
import type { HrDeadlineDraft } from './hrExpansionContracts';
import { buildHrBureaucracyDashboardModel } from './hrBureaucracyDashboard';

const original: HrProcessDraft = {
  name: 'Synthetic process',
  objective: 'Synthetic objective',
  steps: [
    { id: 'a', title: 'Collect request', responsibleRole: 'Recruiter', inputs: 'Form', outputs: 'Request', dependsOn: [], manual: true, approvalRequired: false },
    { id: 'b', title: 'Enter request', responsibleRole: 'Recruiter', inputs: 'Request', outputs: 'Record', dependsOn: ['a'], manual: true, approvalRequired: false },
    { id: 'c', title: 'Review request', responsibleRole: 'Manager', inputs: 'Record', outputs: 'Decision', dependsOn: ['b'], manual: true, approvalRequired: true },
  ],
};

const proposal: HrProcessDraft = {
  ...original,
  steps: [
    { ...original.steps[0]!, manual: false },
    original.steps[1]!,
    original.steps[2]!,
  ],
};

const deadlines: HrDeadlineDraft = {
  asOfDate: '2026-12-10',
  activities: [
    { id: 'da', stepId: 'a', title: 'Collect request', responsibleRole: 'Recruiter', dueDate: '2026-12-12', expectedDurationDays: 2, dependsOnActivityIds: [], confirmed: false, status: 'pending' },
    { id: 'db', stepId: 'b', title: 'Enter request', responsibleRole: 'Recruiter', dueDate: '2026-12-11', expectedDurationDays: 3, dependsOnActivityIds: ['da'], confirmed: true, status: 'pending' },
    { id: 'dc', stepId: 'c', title: 'Review request', responsibleRole: 'Manager', dueDate: '2026-12-01', expectedDurationDays: 1, dependsOnActivityIds: ['db'], confirmed: true, status: 'pending' },
  ],
};

const getMetric = (model: ReturnType<typeof buildHrBureaucracyDashboardModel>, id: string) =>
  model.metrics.find((item) => item.id === id)!;

describe('buildHrBureaucracyDashboardModel', () => {
  it('aggregates process, redundancy, approval, handover, responsibility and deadline analyses', () => {
    const model = buildHrBureaucracyDashboardModel(original, proposal, deadlines);
    expect(getMetric(model, 'totalActivities')).toMatchObject({ value: 3, basis: 'calculated' });
    expect(getMetric(model, 'manualActivities').value).toBe(3);
    expect(getMetric(model, 'approvalStages').value).toBe(1);
    expect(getMetric(model, 'processHandovers').value).toBe(1);
    expect(getMetric(model, 'dependencyConflicts').value).toBeGreaterThan(0);
    expect(getMetric(model, 'overdueActivities').value).toBe(1);
    expect(getMetric(model, 'potentialBottlenecks').value).toBeGreaterThan(0);
    expect(getMetric(model, 'potentiallyRedundantActivities').value).toBeGreaterThanOrEqual(0);
    expect(getMetric(model, 'repeatedDataEntry').value).toBeGreaterThanOrEqual(0);
  });

  it('only calculates durations from explicit deadline inputs and labels them as estimates', () => {
    const model = buildHrBureaucracyDashboardModel(original, proposal, deadlines);
    expect(getMetric(model, 'estimatedManualProcessingDays')).toMatchObject({ value: 6, basis: 'estimated' });
    expect(getMetric(model, 'estimatedPotentialTimeSavingsDays')).toMatchObject({ value: 2, basis: 'estimated' });
    expect(getMetric(model, 'approvalWaitingTimeDays')).toMatchObject({ value: null, basis: 'unavailable' });
    expect(model.measuredMetricCount).toBe(0);
  });

  it('marks duration summaries unavailable when no supported duration data exists', () => {
    const withoutDurations = { ...deadlines, activities: deadlines.activities.map((item) => ({ ...item, expectedDurationDays: 0 })) };
    const model = buildHrBureaucracyDashboardModel(original, proposal, withoutDurations);
    expect(getMetric(model, 'estimatedManualProcessingDays')).toMatchObject({ value: null, basis: 'unavailable' });
    expect(getMetric(model, 'estimatedPotentialTimeSavingsDays')).toMatchObject({ value: null, basis: 'unavailable' });
  });

  it('shows calculated original-versus-proposal complexity and source step references without mutation', () => {
    const before = structuredClone({ original, proposal, deadlines });
    const model = buildHrBureaucracyDashboardModel(original, proposal, deadlines);
    expect(model.originalComplexity).toMatchObject({ activityCount: 3, manualActivityCount: 3, approvalStageCount: 1, dependencyCount: 2 });
    expect(model.proposalComplexity.manualActivityCount).toBe(2);
    expect(model.complexityDelta.manualActivityCount).toBe(-1);
    expect(getMetric(model, 'totalActivities').sourceSteps.map((step) => step.title)).toContain('Collect request');
    expect({ original, proposal, deadlines }).toEqual(before);
  });
});
