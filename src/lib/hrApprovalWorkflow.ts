import type { HrProcessStep } from './hrAlphaContracts';
import type {
  HrApprovalMode,
  HrApprovalStage,
  HrApprovalWorkflowAnalysis,
  HrApprovalWorkflowInput,
} from './hrExpansionContracts';

/**
 * P2 WS-D — deterministic, local-only approval workflow analysis.
 *
 * The input workflow is treated as read-only: every stage, id list and
 * suggestion is a fresh value, and nothing here performs network calls, AI
 * requests, storage writes or process execution. Suggestions are explainable
 * review prompts only — they are never applied automatically and never remove,
 * relax or replace a mandatory approval.
 */

const STAGE_ID_PREFIX = 'stage:';

const SUGGESTION_DISCLAIMER =
  'Local suggestion only: it is never executed automatically and it never removes, relaxes or replaces a mandatory approval.';

/** Approval stage IDs are namespaced so they never collide with raw step IDs. */
export const hrApprovalStageId = (stepId: string): string => `${STAGE_ID_PREFIX}${stepId}`;

const isApprovalStep = (step: HrProcessStep): boolean => step.approvalRequired === true;

const normalizeMode = (mode: HrApprovalMode | undefined): HrApprovalMode => (mode === 'parallel' ? 'parallel' : 'sequential');

const stageLabel = (stage: HrApprovalStage): string => stage.title.trim() || stage.id;

export const analyzeHrApprovalWorkflow = (input: HrApprovalWorkflowInput): HrApprovalWorkflowAnalysis => {
  const steps: readonly HrProcessStep[] = input.process.steps;
  const stepsById = new Map<string, HrProcessStep>(steps.map((step) => [step.id, step]));
  const approvalSteps = steps.filter(isApprovalStep);
  const approvalStepIds = new Set<string>(approvalSteps.map((step) => step.id));

  /**
   * A stage dependency is a decision dependency: follow `dependsOn` through
   * non-approval steps until an approval stage is reached. Unknown step IDs are
   * dropped, and the result is ordered by the original process order.
   */
  const upstreamApprovalStepIds = (step: HrProcessStep): string[] => {
    const found = new Set<string>();
    const visited = new Set<string>([step.id]);
    const queue: string[] = [...step.dependsOn];
    while (queue.length > 0) {
      const id = queue.shift();
      if (id === undefined) break;
      if (approvalStepIds.has(id)) {
        found.add(id);
        continue;
      }
      if (visited.has(id)) continue;
      const target = stepsById.get(id);
      if (!target) continue;
      visited.add(id);
      queue.push(...target.dependsOn);
    }
    return steps.filter((candidate) => found.has(candidate.id)).map((candidate) => candidate.id);
  };

  const stages: HrApprovalStage[] = approvalSteps.map((step) => ({
    id: hrApprovalStageId(step.id),
    title: step.title,
    responsibleRole: step.responsibleRole,
    requiredInputs: step.inputs,
    dependsOnStageIds: upstreamApprovalStepIds(step).map(hrApprovalStageId),
    mode: normalizeMode(input.modeByStepId?.[step.id]),
    approvalRequired: true,
    sourceStepId: step.id,
  }));

  const stageById = new Map<string, HrApprovalStage>(stages.map((stage) => [stage.id, stage]));
  const describe = (ids: readonly string[]): string =>
    ids
      .map((id) => {
        const stage = stageById.get(id);
        return stage ? `“${stageLabel(stage)}” (${id})` : id;
      })
      .join(', ');

  /** Upstream closure over the approval-stage graph, used for chain detection. */
  const upstreamByStageId = new Map<string, readonly string[]>(stages.map((stage) => [stage.id, stage.dependsOnStageIds]));
  const upstreamClosure = (stageId: string): Set<string> => {
    const closure = new Set<string>();
    const queue: string[] = [...(upstreamByStageId.get(stageId) ?? [])];
    while (queue.length > 0) {
      const id = queue.shift();
      if (id === undefined) break;
      if (closure.has(id)) continue;
      closure.add(id);
      queue.push(...(upstreamByStageId.get(id) ?? []));
    }
    return closure;
  };
  const closures = new Map<string, Set<string>>(stages.map((stage) => [stage.id, upstreamClosure(stage.id)]));

  const missingResponsibilities = stages.filter((stage) => !stage.responsibleRole.trim()).map((stage) => stage.id);

  /** Direct downstream dependents per step (approval and non-approval steps alike). */
  const directDependents = new Map<string, Set<string>>();
  steps.forEach((step) => {
    step.dependsOn.forEach((id) => {
      const dependents = directDependents.get(id) ?? new Set<string>();
      dependents.add(step.id);
      directDependents.set(id, dependents);
    });
  });

  const bottleneckStageIds = new Set<string>();
  stages.forEach((stage) => {
    if ((directDependents.get(stage.sourceStepId)?.size ?? 0) >= 2) bottleneckStageIds.add(stage.id);
    if (!stage.requiredInputs.trim() || !stage.responsibleRole.trim()) bottleneckStageIds.add(stage.id);
  });
  stages.forEach((stage) => {
    if (stage.mode !== 'sequential') return;
    stages.forEach((other) => {
      if (other.id === stage.id || other.mode !== 'sequential') return;
      if (closures.get(stage.id)?.has(other.id)) {
        bottleneckStageIds.add(stage.id);
        bottleneckStageIds.add(other.id);
      }
    });
  });
  const potentialBottlenecks = stages.filter((stage) => bottleneckStageIds.has(stage.id)).map((stage) => stage.id);

  const suggestions: { id: string; sourceStageIds: readonly string[]; explanation: string }[] = [];

  if (missingResponsibilities.length > 0) {
    suggestions.push({
      id: 'assign-missing-responsibility',
      sourceStageIds: [...missingResponsibilities],
      explanation: `The approval stage(s) ${describe(missingResponsibilities)} have no responsible role, so decision ownership is unclear. Assign an accountable role through human review before relying on this approval. ${SUGGESTION_DISCLAIMER}`,
    });
  }

  const missingInputStageIds = stages.filter((stage) => !stage.requiredInputs.trim()).map((stage) => stage.id);
  if (missingInputStageIds.length > 0) {
    suggestions.push({
      id: 'clarify-required-inputs',
      sourceStageIds: [...missingInputStageIds],
      explanation: `The approval stage(s) ${describe(missingInputStageIds)} list no required inputs, so it is unclear which information the decision needs. Clarify the inputs through human review. ${SUGGESTION_DISCLAIMER}`,
    });
  }

  const sequentialChain = new Set<string>();
  stages.forEach((stage) => {
    if (stage.mode !== 'sequential') return;
    stages.forEach((other) => {
      if (other.id === stage.id || other.mode !== 'sequential') return;
      if (closures.get(stage.id)?.has(other.id)) {
        sequentialChain.add(stage.id);
        sequentialChain.add(other.id);
      }
    });
  });
  if (sequentialChain.size > 0) {
    const chainIds = stages.filter((stage) => sequentialChain.has(stage.id)).map((stage) => stage.id);
    suggestions.push({
      id: 'review-sequential-approval-chain',
      sourceStageIds: chainIds,
      explanation: `The approval stage(s) ${describe(chainIds)} are handled one after another in sequential mode, so each decision waits for the previous one. Review response windows and whether independent preparation can start earlier. ${SUGGESTION_DISCLAIMER}`,
    });
  }

  const fanOutStageIds = stages
    .filter((stage) => (directDependents.get(stage.sourceStepId)?.size ?? 0) >= 2)
    .map((stage) => stage.id);
  if (fanOutStageIds.length > 0) {
    suggestions.push({
      id: 'review-approval-fan-out',
      sourceStageIds: [...fanOutStageIds],
      explanation: `The approval stage(s) ${describe(fanOutStageIds)} each have two or more downstream steps waiting on them, so a late decision delays several follow-ups. Review the decision owner and response window through human review. ${SUGGESTION_DISCLAIMER}`,
    });
  }

  const independentSequential = new Set<string>();
  const sequentialStages = stages.filter((stage) => stage.mode === 'sequential');
  sequentialStages.forEach((stage) => {
    sequentialStages.forEach((other) => {
      if (other.id === stage.id) return;
      const ordered = closures.get(stage.id)?.has(other.id) || closures.get(other.id)?.has(stage.id);
      if (!ordered) {
        independentSequential.add(stage.id);
        independentSequential.add(other.id);
      }
    });
  });
  if (independentSequential.size > 0) {
    const eligibleIds = stages.filter((stage) => independentSequential.has(stage.id)).map((stage) => stage.id);
    suggestions.push({
      id: 'evaluate-parallel-approval',
      sourceStageIds: eligibleIds,
      explanation: `The approval stage(s) ${describe(eligibleIds)} are not ordered relative to each other but are all marked sequential. Review locally whether they could be handled in parallel; any mode change stays local to this panel and keeps every mandatory approval. ${SUGGESTION_DISCLAIMER}`,
    });
  }

  return { stages, missingResponsibilities, potentialBottlenecks, suggestions };
};
