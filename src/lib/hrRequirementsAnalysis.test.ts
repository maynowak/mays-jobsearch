import { describe, expect, it } from 'vitest';
import type { HrJobDescriptionDraft } from './hrAlphaContracts';
import {
  analyzeHrRequirements,
  applyHrRequirementCorrection,
  findHrWorkingArrangementConflicts,
  updateHrRequirement,
} from './hrRequirementsAnalysis';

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
  it('detects exact duplicates and labels mandatory/optional overlap as a human-review signal', () => {
    const result = analyzeHrRequirements(draft);
    expect(result.issues.some(({ kind }) => kind === 'duplicate')).toBe(true);
    expect(result.issues.some(({ kind }) => kind === 'mandatoryOptionalOverlap')).toBe(true);
    expect(result.issues.filter(({ kind }) => kind === 'mandatoryOptionalOverlap').every(({ explanation, reviewStatus }) => /may|potential/i.test(explanation) && reviewStatus === 'requiresReview')).toBe(true);
  });
  it('marks ambiguous language with source and a concrete suggestion', () => {
    const issue = analyzeHrRequirements(draft).issues.find(({ kind }) => kind === 'ambiguous');
    expect(issue).toMatchObject({ kind: 'ambiguous', sourceText: 'Team player' });
    expect(issue?.proposedCorrection).toContain('observable');
  });

  it('classifies deterministic overlaps and experience-duration conflicts as review signals', () => {
    const result = analyzeHrRequirements({
      ...draft,
      requiredQualifications: 'At least 5 years of Python cloud operations experience\nStrong Python cloud operations background\nAt least 5 years of cloud security operations experience\nAt least 5 years of relevant professional experience\nAt least 2 years of relevant professional experience',
      optionalQualifications: '',
    });
    expect(result.issues.some(({ kind }) => kind === 'semanticDuplicate')).toBe(true);
    expect(result.issues.some(({ kind }) => kind === 'partialOverlap')).toBe(true);
    expect(result.issues.every(({ reviewStatus }) => reviewStatus === 'requiresReview')).toBe(true);
  });

  it('flags explicit working-arrangement conflicts without a legal conclusion', () => {
    const issues = findHrWorkingArrangementConflicts({
      ...draft,
      employmentConditions: 'Fully remote; must be on-site every day. Full-time and part-time available.',
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ kind: 'contradictoryWorkingArrangement', reviewStatus: 'requiresReview' });
    expect(issues[0].sourceText).toContain('Fully remote');
    expect(issues[0].explanation).toMatch(/potential issue|not a legal conclusion/i);
  });
  it('edits analysis results without altering original provenance and requires confirmation for a correction', () => {
    const result = analyzeHrRequirements(draft);
    const item = result.requirements[0];
    const edited = updateHrRequirement(result, item.id, { text: 'TypeScript (expert)', category: 'other', importance: 'optional' });
    expect(edited.requirements[0]).toMatchObject({ text: 'TypeScript (expert)', originalText: 'TypeScript', sourceText: 'TypeScript', category: 'other', importance: 'optional' });
    expect(applyHrRequirementCorrection(result, 'unknown', null)).toBe(result);
    const duplicate = result.issues.find(({ kind }) => kind === 'duplicate');
    expect(duplicate).toBeDefined();
    const duplicateTargetId = duplicate!.affectedRequirementIds.at(-1)!;
    const removed = applyHrRequirementCorrection(result, duplicate!.id, {
      kind: 'removeDuplicate',
      requirementId: duplicateTargetId,
    });
    expect(removed.requirements.find(({ id }) => id === duplicateTargetId)).toBeUndefined();
    expect(removed.issues.some(({ id }) => id === duplicate!.id)).toBe(false);

    const ambiguous = result.issues.find(({ kind }) => kind === 'ambiguous');
    const ambiguousTargetId = ambiguous!.affectedRequirementIds[0];
    const corrected = applyHrRequirementCorrection(result, ambiguous!.id, {
      kind: 'replaceText',
      requirementId: ambiguousTargetId,
      replacementText: 'Observable collaboration behavior',
    });
    expect(corrected.requirements.find(({ id }) => id === ambiguousTargetId)).toMatchObject({
      text: 'Observable collaboration behavior',
      originalText: 'Team player',
      sourceText: 'Team player',
    });
  });

  it('recomputes issue targets after correction and manual result edits', () => {
    const result = analyzeHrRequirements({
      ...draft,
      requiredQualifications: 'Team player\nTeam player',
      optionalQualifications: '',
    });
    const duplicate = result.issues.find(({ kind }) => kind === 'duplicate')!;
    const firstId = duplicate.affectedRequirementIds[0];
    const ambiguous = result.issues.find(({ kind, affectedRequirementIds }) => kind === 'ambiguous' && affectedRequirementIds.includes(firstId))!;
    const corrected = applyHrRequirementCorrection(result, ambiguous.id, {
      kind: 'replaceText',
      requirementId: firstId,
      replacementText: 'Observable collaboration behavior',
    });
    expect(corrected.issues.some(({ kind }) => kind === 'duplicate')).toBe(false);
    expect(corrected.issues.some(({ kind, affectedRequirementIds }) => kind === 'ambiguous' && affectedRequirementIds.includes(firstId))).toBe(false);
    const remaining = corrected.requirements.find(({ id }) => id === duplicate.affectedRequirementIds[1])!;
    const manuallyEdited = updateHrRequirement(corrected, remaining.id, { text: 'Collaborates across teams' });
    expect(manuallyEdited.issues.some(({ kind }) => kind === 'ambiguous')).toBe(false);
  });
});
