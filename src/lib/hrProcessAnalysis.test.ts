import { describe, expect, it } from 'vitest';
import { analyzeHrProcess, createHrProcessExample } from './hrProcessAnalysis';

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
});
