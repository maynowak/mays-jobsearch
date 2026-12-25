import { describe, expect, it } from 'vitest';
import type { HrJobDescriptionDraft } from './hrAlphaContracts';
import { analyzeHrRequirements, applyHrRequirementCorrection, updateHrRequirement } from './hrRequirementsAnalysis';

const draft: HrJobDescriptionDraft = {
  title: 'Engineer', originalDescription: '', responsibilities: '',
  requiredQualifications: 'TypeScript\n5 years experience\nBachelor degree\nTeam player\nSQL experience',
  optionalQualifications: 'TypeScript\nSQL experience', employmentConditions: '', benefits: '',
};

describe('HR requirements analysis', () => {
  it('keeps exact source provenance and mandatory/optional importance', () => {
    const result = analyzeHrRequirements(draft);
    expect(result.requirements[0]).toMatchObject({ text: 'TypeScript', originalText: 'TypeScript', sourceText: 'TypeScript', sourceField: 'requiredQualifications', importance: 'mandatory' });
    expect(result.requirements.at(-1)).toMatchObject({ sourceField: 'optionalQualifications', importance: 'optional' });
  });
  it('classifies technical, experience, education, social and other entries', () => {
    const result = analyzeHrRequirements({ ...draft, requiredQualifications: 'Python\n5 years experience\nBachelor degree\nTeam player\nCan travel' });
    expect(result.requirements.map(({ category }) => category)).toEqual(['technicalCompetency', 'professionalExperience', 'education', 'socialCompetency', 'other', 'technicalCompetency', 'technicalCompetency']);
  });
  it('detects duplicates and flags overlap only as potential contradiction', () => {
    const result = analyzeHrRequirements(draft);
    expect(result.issues.some(({ kind }) => kind === 'duplicate')).toBe(true);
    expect(result.issues.some(({ kind }) => kind === 'potentialContradiction')).toBe(true);
    expect(result.issues.filter(({ kind }) => kind === 'potentialContradiction').every(({ explanation }) => /potential/i.test(explanation))).toBe(true);
  });
  it('marks ambiguous language with source and a concrete suggestion', () => {
    const issue = analyzeHrRequirements(draft).issues.find(({ kind }) => kind === 'ambiguous');
    expect(issue).toMatchObject({ kind: 'ambiguous', sourceText: 'Team player' });
    expect(issue?.proposedCorrection).toContain('observable');
  });
  it('edits analysis results without altering original provenance and requires confirmation for a correction', () => {
    const result = analyzeHrRequirements(draft);
    const item = result.requirements[0];
    const edited = updateHrRequirement(result, item.id, { text: 'TypeScript (expert)', category: 'other', importance: 'optional' });
    expect(edited.requirements[0]).toMatchObject({ text: 'TypeScript (expert)', originalText: 'TypeScript', sourceText: 'TypeScript', category: 'other', importance: 'optional' });
    const issue = result.issues[0];
    expect(applyHrRequirementCorrection(result, issue.id, false)).toBe(result);
    expect(applyHrRequirementCorrection(result, issue.id, true)).not.toBe(result);
  });
});
