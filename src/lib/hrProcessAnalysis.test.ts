import { describe, expect, it } from 'vitest';
import { analyzeHrProcess, applyHrProcessSuggestion, createHrProcessExample } from './hrProcessAnalysis';

describe('HR process analysis', () => {
  it('provides a synthetic process with editable stage details', () => {
    const example = createHrProcessExample();
    expect(example.name).toContain('Synthetic');
    expect(example.steps.length).toBeGreaterThan(1);
    expect(example.steps.every((step) => step.responsibleRole && step.inputs && step.outputs)).toBe(true);
  });

  it('explains duplicate activity and potential approval bottlenecks deterministically', () => {
    const original = createHrProcessExample();
    const draft = { ...original, steps: [...original.steps, { ...original.steps[1], id: 'schedule-copy', title: ' coordinate interview availability ' }] };
    const result = analyzeHrProcess(draft);
    const duplicate = result.issues.find((issue) => issue.kind === 'duplicateActivity');
    const bottleneck = result.issues.find((issue) => issue.kind === 'potentialBottleneck');
    expect(duplicate?.explanation).toContain('appears 2 times');
    expect(duplicate?.suggestion).toContain('consolidate');
    expect(bottleneck?.explanation).toContain('potential bottleneck');
    expect(analyzeHrProcess(draft)).toEqual(result);
  });

  it('returns a separate proposal copy and never mutates the original', () => {
    const original = createHrProcessExample();
    const before = structuredClone(original);
    const analysis = analyzeHrProcess(original);
    (analysis.proposedSteps[0] as { title: string }).title = 'Proposal-only edit';
    expect(original).toEqual(before);
  });

  it('revalidates duplicate and owner suggestions against the current proposal', () => {
    const example = createHrProcessExample();
    const duplicateOriginal = {
      ...example,
      steps: [...example.steps, { ...example.steps[1], id: 'schedule-copy' }],
    };
    const duplicateIssue = analyzeHrProcess(duplicateOriginal).issues.find(({ kind }) => kind === 'duplicateActivity')!;
    const changedProposal = {
      ...duplicateOriginal,
      steps: duplicateOriginal.steps.map((step) => step.id === 'schedule-copy' ? { ...step, title: 'Custom proposal activity' } : step),
    };
    const stale = applyHrProcessSuggestion(changedProposal, duplicateIssue, 'Process owner');
    expect(stale.applied).toBe(false);
    expect(stale.draft).toBe(changedProposal);

    const valid = applyHrProcessSuggestion(duplicateOriginal, duplicateIssue, 'Process owner');
    expect(valid.applied).toBe(true);
    expect(valid.draft.steps).toHaveLength(duplicateOriginal.steps.length - 1);
    expect(valid.draft.steps.some(({ id }) => id === 'schedule')).toBe(true);

    const missingOwnerDraft = {
      ...example,
      steps: example.steps.map((step, index) => index === 0 ? { ...step, responsibleRole: '' } : step),
    };
    const ownerIssue = analyzeHrProcess(missingOwnerDraft).issues.find(({ kind }) => kind === 'missingOwner')!;
    const ownerAlreadyAssigned = {
      ...missingOwnerDraft,
      steps: missingOwnerDraft.steps.map((step, index) => index === 0 ? { ...step, responsibleRole: 'Custom Proposal Owner' } : step),
    };
    expect(applyHrProcessSuggestion(ownerAlreadyAssigned, ownerIssue, 'Fallback Owner').applied).toBe(false);
  });

  it('repairs only invalid dependencies in the proposal when explicitly requested', () => {
    const example = createHrProcessExample();
    const draft = {
      ...example,
      steps: example.steps.map((step, index) => index === 1 ? { ...step, dependsOn: [...step.dependsOn, 'missing-step'] } : step),
    };
    const issue = analyzeHrProcess(draft).issues.find(({ kind }) => kind === 'dependency')!;
    const result = applyHrProcessSuggestion(draft, issue, 'Process owner');
    expect(result.applied).toBe(true);
    expect(result.draft.steps[1].dependsOn).toEqual(['intake']);
    expect(draft.steps[1].dependsOn).toContain('missing-step');

    const changedProposal = {
      ...draft,
      steps: draft.steps.map((step, index) => index === 1
        ? { ...step, dependsOn: [...step.dependsOn, 'added-after-analysis'] }
        : step),
    };
    const staleAware = applyHrProcessSuggestion(changedProposal, issue, 'Process owner');
    expect(staleAware.draft.steps[1].dependsOn).toEqual(['intake', 'added-after-analysis']);
  });
});
