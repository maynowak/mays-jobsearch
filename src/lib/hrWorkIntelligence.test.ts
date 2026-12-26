import { describe, expect, it } from 'vitest';
import type { HrJobDescriptionDraft } from './hrAlphaContracts';
import type { HrWorkDimensionId } from './hrExpansionContracts';
import { analyzeHrWorkDimensions } from './hrWorkIntelligence';

const EMPTY: HrJobDescriptionDraft = {
  title: '',
  originalDescription: '',
  responsibilities: '',
  requiredQualifications: '',
  optionalQualifications: '',
  employmentConditions: '',
  benefits: '',
};

const DIMENSIONS: readonly HrWorkDimensionId[] = [
  'workingTime',
  'remoteHybrid',
  'flexibility',
  'professionalDevelopment',
  'benefits',
  'roleTransparency',
  'responsibilityAutonomy',
  'collaborationCulture',
];

const byDimension = (draft: HrJobDescriptionDraft) => {
  const findings = analyzeHrWorkDimensions(draft);
  return Object.fromEntries(findings.map((finding) => [finding.dimension, finding])) as Record<
    HrWorkDimensionId,
    (typeof findings)[number]
  >;
};

describe('analyzeHrWorkDimensions', () => {
  it('reports all eight dimensions deterministically for an empty draft without inventing facts', () => {
    const findings = analyzeHrWorkDimensions(EMPTY);
    expect(findings).toHaveLength(8);
    expect(findings.map(({ dimension }) => dimension)).toEqual(DIMENSIONS);
    for (const finding of findings) {
      expect(finding.status).toBe('missing');
      expect(finding.sourceText).toBe('');
      expect(finding.explanation).toContain('No ');
      expect(finding.suggestion).toMatch(/^Ask the hiring team\b/u);
      expect(finding.suggestion).not.toMatch(/we offer|the role (?:includes|provides)|you (?:will )?(?:get|receive)/iu);
    }
    expect(findings).toEqual(analyzeHrWorkDimensions(EMPTY));
  });

  it('detects concrete mentions for every dimension with exact source excerpts', () => {
    const draft: HrJobDescriptionDraft = {
      title: 'Engineer',
      originalDescription: '',
      responsibilities:
        'You report to the CTO. You work eigenverantwortlich in a cross-functional team with weekly team syncs.',
      requiredQualifications: '',
      optionalQualifications: '',
      employmentConditions:
        'Full-time, 40 hours per week. Hybrid: 2 days remote, 3 days on-site. Gleitzeit with core hours 10-15.',
      benefits: 'Training budget of 2,000 EUR per year. Deutschlandticket and betriebliche Altersvorsorge.',
    };
    const result = byDimension(draft);
    for (const dimension of DIMENSIONS) {
      expect(result[dimension].status).toBe('mentioned');
      expect(result[dimension].sourceText.length).toBeGreaterThan(0);
      expect(result[dimension].explanation).toContain('is mentioned');
    }
    expect(result.workingTime.sourceText).toContain('40 hours per week');
    expect(result.remoteHybrid.sourceText).toContain('2 days remote');
    expect(result.flexibility.sourceText).toContain('Gleitzeit');
    expect(result.professionalDevelopment.sourceText).toContain('Training budget');
    expect(result.benefits.sourceText).toContain('Deutschlandticket');
    expect(result.roleTransparency.sourceText).toContain('report to');

    const allDraftText = Object.values(draft).join('\n');
    for (const dimension of DIMENSIONS) {
      expect(allDraftText).toContain(result[dimension].sourceText);
    }
  });

  it('marks vague wording as ambiguous and quotes the exact source phrase', () => {
    const draft: HrJobDescriptionDraft = {
      ...EMPTY,
      responsibilities: 'Abwechslungsreiche Aufgaben und wir suchen einen Teamplayer für ein dynamisches Team.',
      employmentConditions: 'Flexible Arbeitszeiten, Remote möglich und hybrid.',
      benefits: 'Attractive benefits and competitive salary.',
    };
    const result = byDimension(draft);
    expect(result.flexibility.status).toBe('ambiguous');
    expect(result.remoteHybrid.status).toBe('ambiguous');
    expect(result.benefits.status).toBe('ambiguous');
    expect(result.roleTransparency.status).toBe('ambiguous');
    expect(result.collaborationCulture.status).toBe('ambiguous');
    expect(result.professionalDevelopment.status).toBe('missing');
    expect(result.responsibilityAutonomy.status).toBe('missing');

    for (const dimension of [
      'flexibility',
      'remoteHybrid',
      'benefits',
      'roleTransparency',
      'collaborationCulture',
    ] as const) {
      const finding = result[dimension];
      expect(finding.sourceText.length).toBeGreaterThan(0);
      expect(Object.values(draft).join('\n')).toContain(finding.sourceText);
      const phraseMatch = /“([^”]+)”/u.exec(finding.explanation);
      expect(phraseMatch).not.toBeNull();
      const phrase = phraseMatch?.[1] ?? '';
      expect(finding.sourceText).toContain(phrase);
      expect(finding.explanation).toContain('vague wording');
      expect(finding.suggestion).toMatch(/confirmed|verified/iu);
    }
    expect(result.flexibility.explanation).toContain('Flexible');
    expect(result.collaborationCulture.sourceText).toContain('Teamplayer');
  });

  it('prefers concrete details over generic wording and asks for verification when only a bare term is present', () => {
    const concreteRemote = byDimension({
      ...EMPTY,
      employmentConditions: 'Hybrid, 2 days remote per week and 3 days on-site.',
    });
    expect(concreteRemote.remoteHybrid.status).toBe('mentioned');
    expect(concreteRemote.remoteHybrid.sourceText).toContain('2 days remote');

    const bareRemote = byDimension({ ...EMPTY, employmentConditions: 'Remote.' });
    expect(bareRemote.remoteHybrid.status).toBe('mentioned');
    expect(bareRemote.remoteHybrid.sourceText).toBe('Remote.');

    const vagueRemote = byDimension({ ...EMPTY, employmentConditions: 'Remote möglich.' });
    expect(vagueRemote.remoteHybrid.status).toBe('ambiguous');
    expect(vagueRemote.remoteHybrid.sourceText).toBe('Remote möglich.');
  });

  it('does not mutate the draft and ignores qualification fields for work-condition claims', () => {
    const draft: HrJobDescriptionDraft = {
      ...EMPTY,
      requiredQualifications: 'Teamplayer mit flexiblen Arbeitszeiten und Benefits.',
      optionalQualifications: 'Zertifizierung und Jobticket von Vorteil.',
    };
    const snapshot = JSON.stringify(draft);
    const result = byDimension(draft);
    expect(JSON.stringify(draft)).toBe(snapshot);
    expect(result.flexibility.status).toBe('missing');
    expect(result.benefits.status).toBe('missing');
    expect(result.professionalDevelopment.status).toBe('missing');
    expect(result.collaborationCulture.status).toBe('missing');
  });
});
