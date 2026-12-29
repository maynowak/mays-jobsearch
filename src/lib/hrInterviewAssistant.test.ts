import { describe, expect, it } from 'vitest';
import type { HrJobDescriptionDraft } from './hrAlphaContracts';
import {
  assessHrInterviewRequirementEligibility,
  buildHrInterviewPlan,
  createHrInterviewExample,
} from './hrInterviewAssistant';
import { analyzeHrRequirements } from './hrRequirementsAnalysis';

const EMPTY_DRAFT: HrJobDescriptionDraft = {
  title: '',
  originalDescription: '',
  responsibilities: '',
  requiredQualifications: '',
  optionalQualifications: '',
  employmentConditions: '',
  benefits: '',
};

describe('buildHrInterviewPlan', () => {
  it('derives all four question categories with requirement references from the synthetic example', () => {
    const inputs = createHrInterviewExample();
    const plan = buildHrInterviewPlan(inputs);
    const requirementById = new Map(
      inputs.requirements.requirements.map((requirement) => [requirement.id, requirement]),
    );

    expect(plan.objective).toContain(inputs.jobDescription.title);
    expect(plan.objective).not.toMatch(/\b(?:score|rank|profile)\b/iu);
    expect(plan.questions.length).toBeGreaterThan(0);
    expect(new Set(plan.questions.map(({ category }) => category))).toEqual(
      new Set(['technical', 'professionalExperience', 'competency', 'followUp']),
    );
    expect(plan.questions.some(({ followUps }) => followUps.length > 0)).toBe(true);

    for (const question of plan.questions) {
      if (question.requirementId) {
        const requirement = requirementById.get(question.requirementId);
        expect(requirement).toBeDefined();
        expect(question.requirementSourceText).toBe(requirement?.sourceText);
        if (question.category === 'technical') {
          expect(requirement?.category).toBe('technicalCompetency');
        }
        if (question.category === 'professionalExperience') {
          expect(['professionalExperience', 'education']).toContain(requirement?.category);
        }
        if (question.category === 'competency') {
          expect(requirement?.category).toBe('socialCompetency');
        }
      } else {
        expect(question.requirementSourceText).toBeUndefined();
      }
    }

    const technical = plan.questions.filter(({ category }) => category === 'technical');
    const professional = plan.questions.filter(({ category }) => category === 'professionalExperience');
    const competency = plan.questions.filter(({ category }) => category === 'competency');
    const followUp = plan.questions.filter(({ category }) => category === 'followUp');
    expect(technical.length).toBeGreaterThan(0);
    expect(professional.length).toBeGreaterThan(0);
    expect(competency.length).toBeGreaterThan(0);
    expect(followUp.length).toBeGreaterThan(0);
    expect(technical.some(({ question }) => question.includes('TypeScript and React'))).toBe(true);
    expect(technical.some(({ question }) => question.includes('Cloud technologies and AWS'))).toBe(true);
  });

  it('localizes generated questions, follow-ups, objective, agenda and safety warning to German', () => {
    const inputs = createHrInterviewExample('de');
    const plan = buildHrInterviewPlan(inputs, 'de');
    expect(inputs.jobDescription.title).toContain('synthetische Demo');
    expect(plan.objective).toContain('Strukturierter Interviewleitfaden');
    expect(plan.agenda[0]?.title).toBe('Begrüßung und Rollenüberblick');
    expect(plan.questions.every((item) => !item.question.startsWith('How would you') && !item.question.startsWith('Tell us about'))).toBe(true);
    expect(plan.questions.some((item) => item.followUps.some((followUp) => followUp.startsWith('Welches') || followUp.startsWith('Was')))).toBe(true);

    const sensitive: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      requiredQualifications: 'No migration background required\nNo family planning questions are allowed\nExperience with database migration is useful\nSicheres Auftreten im Kundengespräch\nArbeit im Gesundheitswesen',
    };
    const warningPlan = buildHrInterviewPlan({
      jobDescription: sensitive,
      requirements: analyzeHrRequirements(sensitive),
    }, 'de');
    expect(warningPlan.safetyWarnings.length).toBeGreaterThan(0);
    expect(warningPlan.safetyWarnings.every((warning) => warning.explanation.includes('Diese Anforderung wird'))).toBe(true);
    expect(warningPlan.safetyWarnings.map((warning) => warning.sourceText).join('\n')).toContain('No migration background required');
    expect(warningPlan.safetyWarnings.map((warning) => warning.sourceText).join('\n')).not.toContain('database migration');
    expect(warningPlan.safetyWarnings.map((warning) => warning.sourceText).join('\n')).not.toContain('Sicheres Auftreten');
    expect(warningPlan.safetyWarnings.map((warning) => warning.sourceText).join('\n')).not.toContain('Gesundheitswesen');
  });

  it('returns a deterministic plan and keeps agenda duration equal to the sum of item durations', () => {
    const inputs = createHrInterviewExample();
    const snapshot = JSON.stringify(inputs);
    const first = buildHrInterviewPlan(inputs);
    const second = buildHrInterviewPlan(inputs);

    expect(second).toEqual(first);
    expect(JSON.stringify(inputs)).toBe(snapshot);
    expect(Object.keys(first).sort()).toEqual([
      'agenda',
      'objective',
      'questions',
      'safetyWarnings',
      'suggestedDurationMinutes',
    ]);
    expect(first.agenda.length).toBeGreaterThan(0);
    expect(first.suggestedDurationMinutes).toBe(
      first.agenda.reduce((total, item) => total + item.durationMinutes, 0),
    );
    expect(first.suggestedDurationMinutes).toBeGreaterThan(0);
    expect(
      first.agenda.flatMap(({ questionIds }) => questionIds).sort(),
    ).toEqual(first.questions.map(({ id }) => id).sort());
    expect(JSON.stringify(first)).not.toMatch(
      /\b(?:score|scoring|rank|ranking|profile|profiling|applicantId|candidateId)\b/iu,
    );
  });

  it('excludes sensitive or discriminatory requirements from questions and surfaces safety warnings', () => {
    const sensitiveRequirements = [
      'Must be under 30 years old',
      'Female candidates only',
      'No children and no family planning',
      'Christian religion required',
      'German nationality required',
      'Must be in good health with no disability',
      'Application photo required',
    ];
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: 'Synthetic Sensitive Check',
      requiredQualifications: ['TypeScript and React', ...sensitiveRequirements].join('\n'),
      optionalQualifications: [
        '3 years of professional experience in frontend development',
        'Communication and collaboration with cross-functional teams',
      ].join('\n'),
    };
    const inputs = {
      jobDescription: draft,
      requirements: analyzeHrRequirements(draft),
    };
    const snapshot = JSON.stringify(inputs);
    const plan = buildHrInterviewPlan(inputs);

    expect(plan.safetyWarnings).toHaveLength(sensitiveRequirements.length);
    const sensitiveIds = new Set(plan.safetyWarnings.map(({ requirementId }) => requirementId));
    for (const phrase of sensitiveRequirements) {
      const warning = plan.safetyWarnings.find(({ sourceText }) => sourceText === phrase);
      expect(warning).toBeDefined();
      expect(warning?.requirementId).toBeTruthy();
      expect(warning?.id).toContain(warning?.requirementId ?? '');
      expect(warning?.explanation.length).toBeGreaterThan(0);
      expect(warning?.explanation).toContain('excluded');
    }

    expect(plan.questions.length).toBeGreaterThan(0);
    for (const question of plan.questions) {
      if (question.requirementId) {
        expect(sensitiveIds.has(question.requirementId)).toBe(false);
      }
      const searchable = [question.question, ...question.followUps].join('\n');
      expect(searchable).not.toMatch(
        /under 30|female candidates|no children|family planning|christian religion|german nationality|good health|disability|application photo/iu,
      );
      expect(searchable).not.toMatch(/\b(?:age|gender|religion|nationality|health|photo)\b/iu);
    }
    expect(plan.questions.some(({ category }) => category === 'technical')).toBe(true);
    expect(plan.questions.some(({ requirementSourceText }) => requirementSourceText === 'TypeScript and React')).toBe(true);
    expect(plan.questions.some(({ category }) => category === 'professionalExperience')).toBe(true);
    expect(plan.questions.some(({ category }) => category === 'competency')).toBe(true);
    expect(plan.questions.some(({ category }) => category === 'followUp')).toBe(true);
    expect(JSON.stringify(inputs)).toBe(snapshot);
  });

  it('blocks German and English age criteria at the shared eligibility boundary', () => {
    const flaggedPhrases = [
      'Nur Bewerbende unter 30 Jahren',
      'Wir suchen junge Mitarbeitende',
      'Maximal 35 Jahre alt',
      'Only applicants under 30',
      'We are looking for young employees',
      'Maximum age 35 years old',
      'Nicht älter als 35',
      'No applicants over 35',
    ];

    for (const phrase of flaggedPhrases) {
      const draft: HrJobDescriptionDraft = { ...EMPTY_DRAFT, requiredQualifications: phrase };
      const requirements = analyzeHrRequirements(draft);
      const assessment = assessHrInterviewRequirementEligibility(requirements.requirements[0], 'de');
      const plan = buildHrInterviewPlan({ jobDescription: draft, requirements }, 'de');
      expect(assessment.eligible, phrase).toBe(false);
      expect(assessment.safetyWarning?.sourceText, phrase).toBe(phrase);
      expect(plan.safetyWarnings.some(({ sourceText }) => sourceText === phrase), phrase).toBe(true);
      expect(plan.questions.some(({ requirementSourceText }) => requirementSourceText === phrase), phrase).toBe(false);
      const agendaQuestions = new Set(plan.agenda.flatMap(({ questionIds }) => questionIds));
      expect(plan.questions.filter(({ requirementSourceText }) => requirementSourceText === phrase)
        .some(({ id }) => agendaQuestions.has(id)), phrase).toBe(false);
    }
  });

  it('does not flag explicit age-neutral notices or legitimate experience-duration contexts', () => {
    const allowedPhrases = [
      'Keine Altersgrenze, Bewerbende jeden Alters willkommen',
      'No age restriction; applicants of all ages welcome',
      'At least 5 years of professional experience',
      'Under 5 years of professional experience is sufficient',
      '20 years of professional experience with cloud platforms',
    ];
    for (const phrase of allowedPhrases) {
      const draft: HrJobDescriptionDraft = { ...EMPTY_DRAFT, requiredQualifications: phrase };
      const requirements = analyzeHrRequirements(draft);
      expect(assessHrInterviewRequirementEligibility(requirements.requirements[0]).eligible, phrase).toBe(true);
      expect(buildHrInterviewPlan({ jobDescription: draft, requirements }).safetyWarnings, phrase).toHaveLength(0);
    }
  });

  it('re-screens a changed requirement before regenerated downstream questions and agenda', () => {
    const safeDraft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      requiredQualifications: 'TypeScript and React\n3 years professional experience',
    };
    const sensitiveDraft = {
      ...safeDraft,
      requiredQualifications: 'TypeScript and React\nNur Bewerbende unter 30 Jahren',
    };
    const safePlan = buildHrInterviewPlan({ jobDescription: safeDraft, requirements: analyzeHrRequirements(safeDraft) }, 'de');
    expect(safePlan.questions.some(({ requirementSourceText }) => requirementSourceText === '3 years professional experience')).toBe(true);

    const regenerated = buildHrInterviewPlan({
      jobDescription: sensitiveDraft,
      requirements: analyzeHrRequirements(sensitiveDraft),
    }, 'de');
    const flaggedQuestionIds = new Set(regenerated.questions
      .filter(({ requirementSourceText }) => requirementSourceText === 'Nur Bewerbende unter 30 Jahren')
      .map(({ id }) => id));
    expect(regenerated.safetyWarnings.some(({ sourceText }) => sourceText === 'Nur Bewerbende unter 30 Jahren')).toBe(true);
    expect(flaggedQuestionIds.size).toBe(0);
    expect(regenerated.agenda.flatMap(({ questionIds }) => questionIds).some((id) => flaggedQuestionIds.has(id))).toBe(false);
  });

  it('uses deterministic generic questions without requirement references when no safe requirement exists', () => {
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: 'Empty Draft',
      requiredQualifications: 'Must be under 30 years old\nFemale candidates only',
    };
    const plan = buildHrInterviewPlan({
      jobDescription: draft,
      requirements: analyzeHrRequirements(draft),
    });
    expect(plan.safetyWarnings).toHaveLength(2);
    expect(plan.questions.every(({ requirementId }) => requirementId === undefined)).toBe(true);
    expect(plan.questions.every(({ requirementSourceText }) => requirementSourceText === undefined)).toBe(true);
    expect(new Set(plan.questions.map(({ category }) => category))).toEqual(
      new Set(['technical', 'professionalExperience', 'competency', 'followUp']),
    );
    expect(plan.suggestedDurationMinutes).toBe(
      plan.agenda.reduce((total, item) => total + item.durationMinutes, 0),
    );
    expect(buildHrInterviewPlan({
      jobDescription: EMPTY_DRAFT,
      requirements: { requirements: [], issues: [] },
    })).toEqual(buildHrInterviewPlan({
      jobDescription: { ...EMPTY_DRAFT },
      requirements: { requirements: [], issues: [] },
    }));
  });
});

describe('createHrInterviewExample', () => {
  it('returns fresh synthetic inputs whose requirements match the draft analysis', () => {
    const first = createHrInterviewExample();
    const second = createHrInterviewExample();
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.jobDescription.originalDescription).toContain('Synthetic demo role');
    expect(first.requirements).toEqual(analyzeHrRequirements(first.jobDescription));
    expect(first.requirements.requirements.some(({ category }) => category === 'technicalCompetency')).toBe(true);
    expect(first.requirements.requirements.some(({ category }) => category === 'professionalExperience')).toBe(true);
    expect(first.requirements.requirements.some(({ category }) => category === 'socialCompetency')).toBe(true);

    first.jobDescription.title = 'Changed local title';
    first.requirements.requirements = [];
    expect(second.jobDescription.title).not.toBe('Changed local title');
    expect(second.requirements.requirements.length).toBeGreaterThan(0);
  });
});
