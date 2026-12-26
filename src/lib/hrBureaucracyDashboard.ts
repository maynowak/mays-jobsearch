import type { HrProcessDraft, HrProcessStep } from './hrAlphaContracts';
import type { HrDeadlineDraft } from './hrExpansionContracts';
import { analyzeHrProcess } from './hrProcessAnalysis';
import { analyzeHrApprovalWorkflow } from './hrApprovalWorkflow';
import { analyzeHrProcessRedundancy } from './hrProcessRedundancy';
import { analyzeHrDeadlines } from './hrDeadlineIntelligence';

export type HrBureaucracyValueBasis = 'calculated' | 'estimated' | 'unavailable';
export type HrBureaucracyMetricUnit = 'activities' | 'findings' | 'days';

export interface HrBureaucracyMetric {
  id: string;
  value: number | null;
  unit: HrBureaucracyMetricUnit;
  basis: HrBureaucracyValueBasis;
  sourceSteps: readonly Pick<HrProcessStep, 'id' | 'title' | 'responsibleRole'>[];
}

export interface HrBureaucracyComplexity {
  activityCount: number;
  manualActivityCount: number;
  approvalStageCount: number;
  dependencyCount: number;
}

export interface HrBureaucracyDashboardModel {
  metrics: readonly HrBureaucracyMetric[];
  originalComplexity: HrBureaucracyComplexity;
  proposalComplexity: HrBureaucracyComplexity;
  complexityDelta: HrBureaucracyComplexity;
  measuredMetricCount: 0;
}

const uniqueSteps = (steps: readonly HrProcessStep[]): HrProcessStep[] => {
  const seen = new Set<string>();
  return steps.filter((step) => {
    if (seen.has(step.id)) return false;
    seen.add(step.id);
    return true;
  });
};

const complexityOf = (process: HrProcessDraft): HrBureaucracyComplexity => ({
  activityCount: process.steps.length,
  manualActivityCount: process.steps.filter((step) => step.manual).length,
  approvalStageCount: process.steps.filter((step) => step.approvalRequired).length,
  dependencyCount: process.steps.reduce((total, step) => total + step.dependsOn.length, 0),
});

const subtractComplexity = (
  proposal: HrBureaucracyComplexity,
  original: HrBureaucracyComplexity,
): HrBureaucracyComplexity => ({
  activityCount: proposal.activityCount - original.activityCount,
  manualActivityCount: proposal.manualActivityCount - original.manualActivityCount,
  approvalStageCount: proposal.approvalStageCount - original.approvalStageCount,
  dependencyCount: proposal.dependencyCount - original.dependencyCount,
});

const metric = (
  id: string,
  value: number | null,
  unit: HrBureaucracyMetricUnit,
  basis: HrBureaucracyValueBasis,
  sourceSteps: readonly HrProcessStep[] = [],
): HrBureaucracyMetric => ({
  id,
  value,
  unit,
  basis,
  sourceSteps: uniqueSteps(sourceSteps).map(({ id: stepId, title, responsibleRole }) => ({
    id: stepId,
    title: title.trim() || stepId,
    responsibleRole,
  })),
});

/**
 * Aggregate existing deterministic process analyzers without introducing a
 * second analysis engine. All count metrics are calculated from the supplied
 * drafts; duration outputs remain estimates because the source contract only
 * has expected durations and no measured-time observations.
 */
export function buildHrBureaucracyDashboardModel(
  original: HrProcessDraft,
  proposal: HrProcessDraft,
  deadlineDraft: HrDeadlineDraft,
): HrBureaucracyDashboardModel {
  const processAnalysis = analyzeHrProcess(original);
  const redundancyAnalysis = analyzeHrProcessRedundancy(original);
  const approvalAnalysis = analyzeHrApprovalWorkflow({ process: original });
  const deadlineAnalysis = analyzeHrDeadlines(deadlineDraft);
  const originalStepsById = new Map(original.steps.map((step) => [step.id, step]));
  const proposalStepsById = new Map(proposal.steps.map((step) => [step.id, step]));
  const deadlineByStepId = new Map(deadlineDraft.activities.map((activity) => [activity.stepId, activity]));

  const redundantStepIds = new Set(
    redundancyAnalysis.issues
      .filter((issue) => issue.kind !== 'missingResponsibility')
      .flatMap((issue) => issue.sourceStepIds),
  );
  const redundantSteps = original.steps.filter((step) => redundantStepIds.has(step.id));
  const repeatedEntrySteps = original.steps.filter((step) =>
    redundancyAnalysis.issues.some((issue) => issue.kind === 'repeatedDataEntry' && issue.sourceStepIds.includes(step.id)));
  const handoverSteps = original.steps.filter((step) => step.dependsOn.some((dependencyId) => {
    const predecessor = originalStepsById.get(dependencyId);
    return Boolean(
      predecessor
      && predecessor.responsibleRole.trim()
      && step.responsibleRole.trim()
      && predecessor.responsibleRole.trim() !== step.responsibleRole.trim(),
    );
  }));
  const missingResponsibilitySteps = original.steps.filter((step) => !step.responsibleRole.trim());
  const dependencyConflictSteps = uniqueSteps(
    deadlineAnalysis.issues
      .filter((issue) => issue.kind === 'schedulingConflict' || issue.kind === 'invalidDependency')
      .flatMap((issue) => issue.activityIds)
      .map((activityId) => deadlineDraft.activities.find((activity) => activity.id === activityId))
      .filter((activity): activity is NonNullable<typeof activity> => Boolean(activity))
      .map((activity) => originalStepsById.get(activity.stepId))
      .filter((step): step is HrProcessStep => Boolean(step)),
  );
  const overdueSteps = uniqueSteps(
    deadlineAnalysis.issues
      .filter((issue) => issue.kind === 'overdue')
      .flatMap((issue) => issue.activityIds)
      .map((activityId) => deadlineDraft.activities.find((activity) => activity.id === activityId))
      .filter((activity): activity is NonNullable<typeof activity> => Boolean(activity))
      .map((activity) => originalStepsById.get(activity.stepId))
      .filter((step): step is HrProcessStep => Boolean(step)),
  );
  const approvalBottleneckStepIds = new Set(
    approvalAnalysis.potentialBottlenecks
      .map((stageId) => approvalAnalysis.stages.find((stage) => stage.id === stageId)?.sourceStepId)
      .filter((stepId): stepId is string => Boolean(stepId)),
  );
  const bottleneckSteps = uniqueSteps([
    ...processAnalysis.issues
      .filter((issue) => issue.kind === 'potentialBottleneck')
      .flatMap((issue) => issue.affectedStepIds)
      .map((stepId) => originalStepsById.get(stepId))
      .filter((step): step is HrProcessStep => Boolean(step)),
    ...original.steps.filter((step) => approvalBottleneckStepIds.has(step.id)),
  ]);

  const durationValues = deadlineDraft.activities.filter((activity) =>
    Number.isFinite(activity.expectedDurationDays) && activity.expectedDurationDays > 0);
  const manualStepsWithDuration = original.steps.filter((step) =>
    step.manual && Number.isFinite(deadlineByStepId.get(step.id)?.expectedDurationDays)
    && (deadlineByStepId.get(step.id)?.expectedDurationDays ?? 0) > 0);
  const estimatedManualDays = manualStepsWithDuration.reduce(
    (total, step) => total + (deadlineByStepId.get(step.id)?.expectedDurationDays ?? 0),
    0,
  );
  const manualTimeChangeSteps = original.steps.filter((step) => {
    if (!step.manual) return false;
    const proposedStep = proposalStepsById.get(step.id);
    return (!proposedStep || !proposedStep.manual)
      && (deadlineByStepId.get(step.id)?.expectedDurationDays ?? 0) > 0;
  });
  const estimatedPotentialSavingsDays = durationValues.length > 0
    ? manualTimeChangeSteps.reduce((total, step) => total + (deadlineByStepId.get(step.id)?.expectedDurationDays ?? 0), 0)
    : null;
  const originalComplexity = complexityOf(original);
  const proposalComplexity = complexityOf(proposal);

  return {
    metrics: [
      metric('totalActivities', original.steps.length, 'activities', 'calculated', original.steps),
      metric('manualActivities', originalComplexity.manualActivityCount, 'activities', 'calculated', original.steps.filter((step) => step.manual)),
      metric('potentiallyRedundantActivities', redundantSteps.length, 'activities', 'calculated', redundantSteps),
      metric('repeatedDataEntry', repeatedEntrySteps.length, 'activities', 'calculated', repeatedEntrySteps),
      metric('approvalStages', approvalAnalysis.stages.length, 'activities', 'calculated', approvalAnalysis.stages.map((stage) => originalStepsById.get(stage.sourceStepId)).filter((step): step is HrProcessStep => Boolean(step))),
      metric('processHandovers', handoverSteps.length, 'activities', 'calculated', handoverSteps),
      metric('missingResponsibilities', missingResponsibilitySteps.length, 'activities', 'calculated', missingResponsibilitySteps),
      metric('dependencyConflicts', deadlineAnalysis.issues.filter((issue) => issue.kind === 'schedulingConflict' || issue.kind === 'invalidDependency').length, 'findings', 'calculated', dependencyConflictSteps),
      metric('overdueActivities', deadlineAnalysis.issues.filter((issue) => issue.kind === 'overdue').length, 'findings', 'calculated', overdueSteps),
      metric('potentialBottlenecks', bottleneckSteps.length, 'activities', 'calculated', bottleneckSteps),
      metric('estimatedManualProcessingDays', manualStepsWithDuration.length > 0 ? estimatedManualDays : null, 'days', manualStepsWithDuration.length > 0 ? 'estimated' : 'unavailable', manualStepsWithDuration),
      metric('estimatedPotentialTimeSavingsDays', estimatedPotentialSavingsDays, 'days', estimatedPotentialSavingsDays === null ? 'unavailable' : 'estimated', manualTimeChangeSteps),
      metric('approvalWaitingTimeDays', null, 'days', 'unavailable', []),
    ],
    originalComplexity,
    proposalComplexity,
    complexityDelta: subtractComplexity(proposalComplexity, originalComplexity),
    measuredMetricCount: 0,
  };
}
