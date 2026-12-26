import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HrProcessDraft, HrProcessStep } from './hrAlphaContracts';
import type { HrApprovalMode, HrApprovalStage } from './hrExpansionContracts';
import { analyzeHrApprovalWorkflow, hrApprovalStageId } from './hrApprovalWorkflow';
import { createHrProcessExample } from './hrProcessAnalysis';

const fetchSpy = vi.spyOn(globalThis, 'fetch');
const storageSpy = vi.spyOn(Storage.prototype, 'setItem');

const step = (partial: Partial<HrProcessStep> & { id: string }): HrProcessStep => ({
  title: '',
  responsibleRole: '',
  inputs: '',
  outputs: '',
  dependsOn: [],
  manual: true,
  approvalRequired: false,
  ...partial,
});

const draft = (steps: HrProcessStep[]): HrProcessDraft => ({
  name: 'Synthetic interview coordination',
  objective: 'Local synthetic objective for review only.',
  steps,
});

const DISCLAIMER = 'never executed automatically and it never removes, relaxes or replaces a mandatory approval';

describe('HR approval workflow analysis', () => {
  beforeEach(() => {
    fetchSpy.mockClear();
    storageSpy.mockClear();
  });

  it('derives approval stages from approval-required steps in process order and keeps the workflow read-only', () => {
    const input = draft([
      step({ id: 'intake', title: 'Review request', responsibleRole: 'Coordinator', inputs: 'Role' }),
      step({ id: 'approve', title: 'Approve panel', responsibleRole: 'Hiring manager', inputs: 'Panel, slot', dependsOn: ['intake'], approvalRequired: true }),
      step({ id: 'notify', title: 'Send confirmation', responsibleRole: 'Coordinator', dependsOn: ['approve'] }),
    ]);
    const before = structuredClone(input);
    const result = analyzeHrApprovalWorkflow({ process: input });

    expect(result.stages).toHaveLength(1);
    const stage = result.stages[0];
    expect(stage).toEqual({
      id: hrApprovalStageId('approve'),
      title: 'Approve panel',
      responsibleRole: 'Hiring manager',
      requiredInputs: 'Panel, slot',
      dependsOnStageIds: [],
      mode: 'sequential',
      approvalRequired: true,
      sourceStepId: 'approve',
    });
    expect(stage.id).toBe('stage:approve');

    // The derived workflow is detached from the read-only input.
    (stage.dependsOnStageIds as string[]).push('stage:injected');
    expect(input.steps[1].dependsOn).toEqual(['intake']);
    expect(input).toEqual(before);
  });

  it('maps dependencies to approval stages through non-approval steps and drops unknown ids', () => {
    const input = draft([
      step({ id: 'a', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', approvalRequired: true }),
      step({ id: 'prep', title: 'Prepare panel pack', responsibleRole: 'Coordinator', dependsOn: ['a'] }),
      step({ id: 'b', title: 'Approve panel', responsibleRole: 'Hiring manager', inputs: 'Panel', dependsOn: ['prep', 'ghost-step'], approvalRequired: true }),
      step({ id: 'c', title: 'Approve budget', responsibleRole: 'Finance partner', inputs: 'Budget', dependsOn: ['b', 'a'], approvalRequired: true }),
    ]);
    const stages = analyzeHrApprovalWorkflow({ process: input }).stages;

    expect(stages.map((stage) => stage.sourceStepId)).toEqual(['a', 'b', 'c']);
    expect(stages[0].dependsOnStageIds).toEqual([]);
    expect(stages[1].dependsOnStageIds).toEqual(['stage:a']);
    expect(stages[2].dependsOnStageIds).toEqual(['stage:a', 'stage:b']);
    expect(JSON.stringify(stages)).not.toContain('ghost-step');
  });

  it('reads sequential/parallel mode from modeByStepId, ignores non-approval steps and defaults to sequential', () => {
    const input = draft([
      step({ id: 'first', title: 'First approval', responsibleRole: 'Manager', inputs: 'Report', approvalRequired: true }),
      step({ id: 'second', title: 'Second approval', responsibleRole: 'Lead', inputs: 'Report', dependsOn: ['first'], approvalRequired: true }),
      step({ id: 'work', title: 'Non-approval work', responsibleRole: 'Coordinator', dependsOn: ['second'] }),
    ]);
    const stages = analyzeHrApprovalWorkflow({
      process: input,
      modeByStepId: { first: 'parallel', work: 'parallel', second: 'nonsense' as HrApprovalMode },
    }).stages;

    expect(stages.map((stage) => stage.mode)).toEqual(['parallel', 'sequential']);
    expect(analyzeHrApprovalWorkflow({ process: input }).stages.map((stage) => stage.mode)).toEqual([
      'sequential',
      'sequential',
    ]);
  });

  it('flags approval stages without a responsible role as missing responsibilities', () => {
    const input = draft([
      step({ id: 'ownerless', title: 'Approve offer', responsibleRole: '   ', inputs: 'Offer letter', approvalRequired: true }),
      step({ id: 'owned', title: 'Approve start date', responsibleRole: 'HR partner', inputs: 'Start date', approvalRequired: true }),
    ]);
    const result = analyzeHrApprovalWorkflow({ process: input });

    expect(result.missingResponsibilities).toEqual(['stage:ownerless']);
    expect(result.potentialBottlenecks).toContain('stage:ownerless');
    expect(result.missingResponsibilities).not.toContain('stage:owned');
  });

  it('detects potential bottlenecks: multiple downstream dependents, sequential chains and missing inputs', () => {
    const input = draft([
      step({ id: 's1', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', approvalRequired: true }),
      step({ id: 's2', title: 'Approve panel', responsibleRole: 'Hiring manager', inputs: 'Panel', dependsOn: ['s1'], approvalRequired: true }),
      step({ id: 's3', title: 'Approve budget', responsibleRole: 'Finance partner', inputs: 'Budget', dependsOn: ['s1'], approvalRequired: true }),
      step({ id: 'x', title: 'Book rooms', responsibleRole: 'Coordinator', dependsOn: ['s2'] }),
      step({ id: 'y', title: 'Send invitations', responsibleRole: 'Coordinator', dependsOn: ['s2'] }),
      step({ id: 's4', title: 'Final sign-off', responsibleRole: 'Managing director', inputs: '', approvalRequired: true }),
    ]);
    const result = analyzeHrApprovalWorkflow({ process: input });

    expect(result.potentialBottlenecks).toEqual(['stage:s1', 'stage:s2', 'stage:s3', 'stage:s4']);
    // s1 has two direct downstream approval dependents (s2, s3) plus x/y via s2.
    const fanOut = result.stages.find((stage) => stage.sourceStepId === 's1');
    expect(fanOut?.dependsOnStageIds).toEqual([]);
  });

  it('produces explainable suggestions with source stage ids and never proposes to drop an approval', () => {
    const input = draft([
      step({ id: 's1', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', approvalRequired: true }),
      step({ id: 's2', title: 'Approve panel', responsibleRole: 'Hiring manager', inputs: 'Panel', dependsOn: ['s1'], approvalRequired: true }),
      step({ id: 's3', title: 'Approve budget', responsibleRole: 'Finance partner', inputs: 'Budget', dependsOn: ['s1'], approvalRequired: true }),
      step({ id: 'ownerless', title: 'Final sign-off', responsibleRole: '', inputs: '', approvalRequired: true }),
    ]);
    const result = analyzeHrApprovalWorkflow({ process: input });
    const stageIds = new Set(result.stages.map((stage) => stage.id));
    const ids = result.suggestions.map((suggestion) => suggestion.id);

    expect(ids).toContain('assign-missing-responsibility');
    expect(ids).toContain('clarify-required-inputs');
    expect(ids).toContain('review-sequential-approval-chain');
    expect(ids).toContain('review-approval-fan-out');
    expect(ids.some((id) => id.startsWith('evaluate-parallel-approval-'))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);

    result.suggestions.forEach((suggestion) => {
      expect(suggestion.id).toBeTruthy();
      expect(suggestion.sourceStageIds.length).toBeGreaterThan(0);
      suggestion.sourceStageIds.forEach((id) => expect(stageIds.has(id)).toBe(true));
      expect(suggestion.explanation).toContain(DISCLAIMER);
      expect(suggestion.explanation).not.toMatch(/will be (removed|executed|applied)/i);
    });

    const missing = result.suggestions.find((suggestion) => suggestion.id === 'assign-missing-responsibility');
    expect(missing?.sourceStageIds).toEqual(['stage:ownerless']);
    expect(missing?.explanation).toContain('Final sign-off');
  });

  it('reports no findings for a complete single approval stage', () => {
    const input = draft([
      step({ id: 'only', title: 'Approve contract', responsibleRole: 'Legal counsel', inputs: 'Contract draft', approvalRequired: true }),
      step({ id: 'after', title: 'Archive contract', responsibleRole: 'Coordinator', dependsOn: ['only'] }),
    ]);
    const result = analyzeHrApprovalWorkflow({ process: input });

    expect(result.stages).toHaveLength(1);
    expect(result.missingResponsibilities).toEqual([]);
    expect(result.potentialBottlenecks).toEqual([]);
    expect(result.suggestions).toEqual([]);
  });

  it('only suggests parallelization for pairs with no direct or transitive dependency', () => {
    const input = draft([
      step({ id: 'a', title: 'Initial approval', responsibleRole: 'Manager A', inputs: 'Request', approvalRequired: true }),
      step({ id: 'b', title: 'Dependent approval', responsibleRole: 'Manager B', inputs: 'Decision A', dependsOn: ['a'], approvalRequired: true }),
      step({ id: 'c', title: 'Independent approval', responsibleRole: 'Finance', inputs: 'Budget', approvalRequired: true }),
    ]);
    const suggestions = analyzeHrApprovalWorkflow({ process: input }).suggestions
      .filter((suggestion) => suggestion.id.startsWith('evaluate-parallel-approval-'));
    const pairs = suggestions.map((suggestion) => new Set(suggestion.sourceStageIds));

    expect(pairs).toHaveLength(2);
    expect(pairs.every((pair) => pair.size === 2)).toBe(true);
    expect(pairs.some((pair) => pair.has('stage:a') && pair.has('stage:b'))).toBe(false);
    expect(pairs.some((pair) => pair.has('stage:a') && pair.has('stage:c'))).toBe(true);
    expect(pairs.some((pair) => pair.has('stage:b') && pair.has('stage:c'))).toBe(true);
  });

  it('is deterministic and performs no fetch, storage write or execution', () => {
    const input = draft([
      step({ id: 'a', title: 'Approve A', responsibleRole: 'Manager', inputs: 'A', approvalRequired: true }),
      step({ id: 'b', title: 'Approve B', responsibleRole: 'Lead', inputs: 'B', dependsOn: ['a'], approvalRequired: true }),
    ]);
    const before = structuredClone(input);
    const first = analyzeHrApprovalWorkflow({ process: input, modeByStepId: { a: 'parallel' } });
    const second = analyzeHrApprovalWorkflow({ process: input, modeByStepId: { a: 'parallel' } });

    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
    expect(input).toEqual(before);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSpy).not.toHaveBeenCalled();
  });

  it('analyses the existing createHrProcessExample as one synthetic approval stage', () => {
    const example = createHrProcessExample();
    const result = analyzeHrApprovalWorkflow({ process: example });

    expect(result.stages).toHaveLength(1);
    expect(result.stages[0].sourceStepId).toBe('approval');
    expect(result.stages[0].id).toBe('stage:approval');
    expect(result.stages[0].title).toBe(example.steps[2].title);
    expect(result.stages[0].dependsOnStageIds).toEqual([]);
    expect(result.stages[0].mode).toBe('sequential');
  });

  it('exposes stage ids as namespaced helpers without touching the source steps', () => {
    const stage: HrApprovalStage = {
      id: hrApprovalStageId('x'),
      title: 'X',
      responsibleRole: 'Manager',
      requiredInputs: 'X inputs',
      dependsOnStageIds: [],
      mode: 'sequential',
      approvalRequired: true,
      sourceStepId: 'x',
    };
    expect(stage.id).toBe('stage:x');
    expect(stage.sourceStepId).toBe('x');
  });
});
