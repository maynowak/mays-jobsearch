import { describe, expect, it } from 'vitest';
import type { HrJobDescriptionDraft } from './hrAlphaContracts';
import { analyzeHrJobDescription, toHrRequirementRows } from './hrJobDescriptionAnalysis';

const draft: HrJobDescriptionDraft = {
  title: 'Engineer', originalDescription: '<p>Original flexible role</p>',
  responsibilities: 'Build products', requiredQualifications: 'TypeScript\nTypeScript',
  optionalQualifications: 'Nice to have', employmentConditions: 'Hybrid', benefits: 'Learning budget',
};

describe('HR job description analysis', () => {
  it('assesses completeness, finds ambiguous and duplicate wording with source evidence', () => {
    const result = analyzeHrJobDescription(draft);
    expect(result.completenessPercent).toBe(100);
    expect(result.ambiguousPhrases).toEqual(expect.arrayContaining([
      expect.objectContaining({ phrase: 'flexible', sourceText: 'Original flexible role' }),
    ]));
    expect(result.suggestions).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'duplicate-requiredQualifications', kind: 'clarity' }),
    ]));
  });

  it('exports mandatory and optional rows linked to unchanged source snippets', () => {
    const rows = toHrRequirementRows(draft);
    expect(rows.map(({ importance, text, sourceField, sourceText }) => ({ importance, text, sourceField, sourceText }))).toEqual([
      { importance: 'mandatory', text: 'TypeScript', sourceField: 'requiredQualifications', sourceText: 'TypeScript' },
      { importance: 'mandatory', text: 'TypeScript', sourceField: 'requiredQualifications', sourceText: 'TypeScript' },
      { importance: 'optional', text: 'Nice to have', sourceField: 'optionalQualifications', sourceText: 'Nice to have' },
    ]);
  });
});
