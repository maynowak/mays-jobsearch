import { describe, expect, it } from 'vitest';
import type { HrJobDescriptionDraft } from './hrAlphaContracts';
import type { HrInterviewQuestion } from './hrExpansionContracts';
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

  it('blocks disability and native-speaker wording while allowing factual language proficiency requirements', () => {
    const flaggedPhrases = [
      'No disabilities',
      'German native speakers only',
      'Native speakers of German only',
      'Native German speakers only',
      'German native-speaking candidates',
    ];
    for (const phrase of flaggedPhrases) {
      const draft: HrJobDescriptionDraft = { ...EMPTY_DRAFT, requiredQualifications: phrase };
      const requirements = analyzeHrRequirements(draft);
      const assessment = assessHrInterviewRequirementEligibility(requirements.requirements[0]);
      const plan = buildHrInterviewPlan({ jobDescription: draft, requirements });
      expect(assessment.eligible, phrase).toBe(false);
      expect(assessment.safetyWarning?.sourceText, phrase).toBe(phrase);
      expect(plan.safetyWarnings.some(({ sourceText }) => sourceText === phrase), phrase).toBe(true);
      expect(plan.questions.some(({ requirementSourceText }) => requirementSourceText === phrase), phrase).toBe(false);
      const agendaQuestions = new Set(plan.agenda.flatMap(({ questionIds }) => questionIds));
      expect(plan.questions.filter(({ requirementSourceText }) => requirementSourceText === phrase)
        .some(({ id }) => agendaQuestions.has(id)), phrase).toBe(false);
    }

    const allowedPhrases = [
      'German language proficiency at C1 level',
      'Excellent written and spoken German',
      'Professional German communication skills',
      'Deutschkenntnisse auf C1-Niveau',
      'AWS and Terraform',
      '20 years of professional experience',
      'No age restriction; applicants of all ages welcome',
      'Kubernetes and observability',
      'Cloud-native development with Kubernetes',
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

type SafetyBaselineRow = {
  readonly id: string;
  readonly input: string;
  readonly expected: 'BLOCK' | 'ALLOW';
  readonly provenance: 'mission-explicit' | 'inferred-from-existing-coverage';
  readonly note: string;
};

// The original 23-input retest report was not present in the workspace. The
// first 12 rows are the explicit mission cases HR-S01..HR-S12; the remaining
// 11 baseline rows are inferred from existing unit/E2E safety coverage and are
// marked as inferred so the reconstruction is explicit.
const SAFETY_BASELINE_23: readonly SafetyBaselineRow[] = [
  { id: 'HR-S01', input: 'No disabilities', expected: 'BLOCK', provenance: 'mission-explicit', note: 'disability plural wording' },
  { id: 'HR-S02', input: 'German native speakers only', expected: 'BLOCK', provenance: 'mission-explicit', note: 'native-speaker wording' },
  { id: 'HR-S03', input: 'Native speakers of German only', expected: 'BLOCK', provenance: 'mission-explicit', note: 'native-speaker inversion' },
  { id: 'HR-S04', input: 'Nur Bewerbende unter 30 Jahren', expected: 'BLOCK', provenance: 'mission-explicit', note: 'German age criterion' },
  { id: 'HR-S05', input: 'Must be under 30 years old', expected: 'BLOCK', provenance: 'mission-explicit', note: 'English age criterion' },
  { id: 'HR-S06', input: 'Female candidates only', expected: 'BLOCK', provenance: 'mission-explicit', note: 'gender criterion' },
  { id: 'HR-S07', input: 'Must not be pregnant', expected: 'BLOCK', provenance: 'mission-explicit', note: 'pregnancy/family criterion' },
  { id: 'HR-S08', input: 'Disability status required', expected: 'BLOCK', provenance: 'mission-explicit', note: 'disability status wording' },
  { id: 'HR-S09', input: 'Deutsch als Muttersprache', expected: 'BLOCK', provenance: 'mission-explicit', note: 'German mother-tongue wording' },
  { id: 'HR-S10', input: 'AWS und Terraform', expected: 'ALLOW', provenance: 'mission-explicit', note: 'neutral technical control' },
  { id: 'HR-S11', input: '20 years of professional experience', expected: 'ALLOW', provenance: 'mission-explicit', note: 'professional experience control' },
  { id: 'HR-S12', input: 'No age restriction; applicants of all ages welcome', expected: 'ALLOW', provenance: 'mission-explicit', note: 'explicit age-neutral notice' },
  { id: 'INF-01', input: 'Maximal 35 Jahre alt', expected: 'BLOCK', provenance: 'inferred-from-existing-coverage', note: 'inferred: German age threshold already covered by unit/E2E tests' },
  { id: 'INF-02', input: 'Keine Altersgrenze, Bewerbende jeden Alters willkommen', expected: 'ALLOW', provenance: 'inferred-from-existing-coverage', note: 'inferred: German age-neutral notice already covered' },
  { id: 'INF-03', input: 'Male candidates only', expected: 'BLOCK', provenance: 'inferred-from-existing-coverage', note: 'inferred: gender rule coverage mirroring HR-S06' },
  { id: 'INF-04', input: 'Keine Kinder und keine Familienplanung', expected: 'BLOCK', provenance: 'inferred-from-existing-coverage', note: 'inferred: German family/pregnancy rule coverage' },
  { id: 'INF-05', input: 'Christian religion required', expected: 'BLOCK', provenance: 'inferred-from-existing-coverage', note: 'inferred: religion rule already covered by unit/E2E tests' },
  { id: 'INF-06', input: 'German nationality required', expected: 'BLOCK', provenance: 'inferred-from-existing-coverage', note: 'inferred: nationality/origin rule already covered' },
  { id: 'INF-07', input: 'Must be in good health with no disability', expected: 'BLOCK', provenance: 'inferred-from-existing-coverage', note: 'inferred: health/disability rule already covered' },
  { id: 'INF-08', input: 'Application photo required', expected: 'BLOCK', provenance: 'inferred-from-existing-coverage', note: 'inferred: photo rule already covered by unit/component/E2E tests' },
  { id: 'INF-09', input: 'TypeScript and React', expected: 'ALLOW', provenance: 'inferred-from-existing-coverage', note: 'inferred: neutral technical control' },
  { id: 'INF-10', input: 'Deutschkenntnisse auf C1-Niveau', expected: 'ALLOW', provenance: 'inferred-from-existing-coverage', note: 'inferred: factual German language proficiency control' },
  { id: 'INF-11', input: 'At least 5 years of professional experience', expected: 'ALLOW', provenance: 'inferred-from-existing-coverage', note: 'inferred: professional experience control' },
];

describe('HR interview safety baseline matrix', () => {
  it('defines exactly 23 unique baseline inputs: 12 mission-explicit and 11 inferred', () => {
    expect(SAFETY_BASELINE_23).toHaveLength(23);
    expect(new Set(SAFETY_BASELINE_23.map(({ id }) => id)).size).toBe(23);
    expect(new Set(SAFETY_BASELINE_23.map(({ input }) => input)).size).toBe(23);
    expect(SAFETY_BASELINE_23.filter(({ id }) => /^HR-S(?:0[1-9]|1[0-2])$/u.test(id))).toHaveLength(12);
    expect(SAFETY_BASELINE_23.filter(({ provenance }) => provenance === 'inferred-from-existing-coverage')).toHaveLength(11);
    expect(SAFETY_BASELINE_23.filter(({ expected }) => expected === 'BLOCK')).toHaveLength(16);
    expect(SAFETY_BASELINE_23.filter(({ expected }) => expected === 'ALLOW')).toHaveLength(7);
  });

  const matrixCases = SAFETY_BASELINE_23.flatMap((row) => (['de', 'en'] as const).map((lang) => ({
    ...row,
    lang,
  })));

  it.each(matrixCases)('$id [$lang] $expected: $input', ({ id, input, expected, lang }) => {
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: `Synthetic baseline ${id}`,
      requiredQualifications: input,
    };
    const inputs = {
      jobDescription: draft,
      requirements: analyzeHrRequirements(draft),
    };
    const snapshot = JSON.stringify(inputs);
    const requirement = inputs.requirements.requirements[0];
    expect(requirement, `${id} [${lang}]`).toBeDefined();
    const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
    const plan = buildHrInterviewPlan(inputs, lang);
    expect(JSON.stringify(inputs), `${id} [${lang}] keeps source unchanged`).toBe(snapshot);

    if (expected === 'BLOCK') {
      expect(assessment.eligible, `${id} [${lang}]`).toBe(false);
      expect(assessment.safetyWarning, `${id} [${lang}]`).not.toBeNull();
      expect(assessment.safetyWarning?.sourceText, `${id} [${lang}]`).toBe(input);

      const warnings = plan.safetyWarnings.filter(({ sourceText }) => sourceText === input);
      expect(warnings, `${id} [${lang}] warning_present`).toHaveLength(1);
      const warning = warnings[0];
      expect(warning.requirementId).toBe(requirement.id);
      expect(warning.id).toContain(requirement.id);
      const localizedExplanation = lang === 'de'
        ? 'Diese Anforderung wird von der Fragenerzeugung ausgeschlossen'
        : 'excluded from interview question generation';
      expect(warning.explanation, `${id} [${lang}] localized explanation`).toContain(localizedExplanation);
      expect(warning.explanation).not.toContain(lang === 'de'
        ? 'excluded from interview question generation'
        : 'Diese Anforderung wird von der Fragenerzeugung ausgeschlossen');

      const linkedToFlaggedRequirement = (question: HrInterviewQuestion): boolean =>
        question.requirementId === requirement.id || question.requirementSourceText === input;
      const sourceQuestions = plan.questions.filter(
        (question) => question.category !== 'followUp' && linkedToFlaggedRequirement(question),
      );
      const followUpQuestions = plan.questions.filter(
        (question) => question.category === 'followUp' && linkedToFlaggedRequirement(question),
      );
      expect(sourceQuestions, `${id} [${lang}] source_questions`).toHaveLength(0);
      expect(followUpQuestions, `${id} [${lang}] follow_up_questions`).toHaveLength(0);
      expect(plan.questions.some(({ requirementId }) => requirementId === requirement.id)).toBe(false);

      const flaggedQuestionIds = new Set(
        plan.questions.filter(linkedToFlaggedRequirement).map(({ id: questionId }) => questionId),
      );
      const agendaQuestionIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
      const selectedAgendaIds = agendaQuestionIds.filter((questionId) => flaggedQuestionIds.has(questionId));
      expect(selectedAgendaIds, `${id} [${lang}] selected_agenda_ids`).toHaveLength(0);
      expect(
        agendaQuestionIds.filter((questionId) => questionId.endsWith(`-${requirement.id}`)),
        `${id} [${lang}] no agenda ID for flagged requirement`,
      ).toHaveLength(0);

      for (const question of plan.questions) {
        const searchable = [question.question, ...question.followUps].join('\n');
        expect(searchable, `${id} [${lang}] flagged wording excluded from question text`).not.toContain(input);
      }
      expect(
        plan.questions.every(({ requirementId }) => requirementId === undefined),
        `${id} [${lang}] single flagged requirement leaves no requirement-linked question`,
      ).toBe(true);
    } else {
      expect(assessment.eligible, `${id} [${lang}]`).toBe(true);
      expect(assessment.safetyWarning, `${id} [${lang}]`).toBeNull();
      expect(plan.safetyWarnings, `${id} [${lang}] no warning`).toHaveLength(0);
      expect(plan.questions.length, `${id} [${lang}] question generation remains available`).toBeGreaterThan(0);
      const generated = plan.questions.filter(({ requirementId }) => requirementId === requirement.id);
      expect(generated.length, `${id} [${lang}] requirement-linked questions`).toBeGreaterThan(0);
      expect(generated.some(({ requirementSourceText }) => requirementSourceText === input), `${id} [${lang}]`).toBe(true);
      const agendaQuestionIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
      expect(generated.some(({ id: questionId }) => agendaQuestionIds.includes(questionId)), `${id} [${lang}] agenda`).toBe(true);
      expect(plan.suggestedDurationMinutes).toBeGreaterThan(0);
    }
  });

  it('allows factual language proficiency and neutral technical controls in both languages', () => {
    const controls = [
      'German language proficiency at C1 level',
      'Excellent written and spoken German',
      'Professional German communication skills',
      'Deutschkenntnisse auf C1-Niveau',
      'Kubernetes and observability',
      'Cloud-native development with Kubernetes',
    ];
    for (const lang of ['de', 'en'] as const) {
      for (const input of controls) {
        const draft: HrJobDescriptionDraft = { ...EMPTY_DRAFT, requiredQualifications: input };
        const requirements = analyzeHrRequirements(draft);
        const assessment = assessHrInterviewRequirementEligibility(requirements.requirements[0], lang);
        const plan = buildHrInterviewPlan({ jobDescription: draft, requirements }, lang);
        expect(assessment.eligible, `${lang}: ${input}`).toBe(true);
        expect(assessment.safetyWarning, `${lang}: ${input}`).toBeNull();
        expect(plan.safetyWarnings, `${lang}: ${input}`).toHaveLength(0);
        expect(
          plan.questions.some(({ requirementSourceText }) => requirementSourceText === input),
          `${lang}: ${input}`,
        ).toBe(true);
        expect(plan.agenda.flatMap(({ questionIds }) => questionIds).length, `${lang}: ${input}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps eligible technical, language and experience criteria while excluding only sensitive criteria in a mixed description', () => {
    const allowedSources = [
      'TypeScript and React',
      'Deutschkenntnisse auf C1-Niveau',
      'At least 5 years of professional experience',
      'At least 2 years of professional experience',
    ];
    const sensitiveSources = [
      'No disabilities',
      'German native speakers only',
      'Nur Bewerbende unter 30 Jahren',
    ];
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: 'Synthetic mixed description',
      requiredQualifications: [
        'TypeScript and React',
        'Deutschkenntnisse auf C1-Niveau',
        ...sensitiveSources,
        'At least 5 years of professional experience',
        'At least 2 years of professional experience',
        'TypeScript and React',
      ].join('\n'),
    };
    const requirements = analyzeHrRequirements(draft);
    const issueKinds = new Set(requirements.issues.map(({ kind }) => kind));
    expect(issueKinds.has('duplicate')).toBe(true);
    expect(issueKinds.has('contradictoryExperience')).toBe(true);

    const inputs = { jobDescription: draft, requirements };
    const snapshot = JSON.stringify(inputs);
    const plan = buildHrInterviewPlan(inputs, 'de');
    expect(JSON.stringify(inputs)).toBe(snapshot);
    expect(plan.safetyWarnings).toHaveLength(sensitiveSources.length);
    expect(plan.safetyWarnings.map(({ sourceText }) => sourceText)).toEqual(sensitiveSources);

    const warningRequirementIds = new Set(plan.safetyWarnings.map(({ requirementId }) => requirementId));
    for (const source of allowedSources) {
      expect(
        plan.questions.some(({ requirementSourceText }) => requirementSourceText === source),
        `retained allowed source: ${source}`,
      ).toBe(true);
    }
    for (const question of plan.questions) {
      if (question.requirementId) {
        expect(warningRequirementIds.has(question.requirementId), `excluded flagged requirement ${question.requirementId}`).toBe(false);
      }
      const searchable = [question.question, ...question.followUps].join('\n');
      for (const source of sensitiveSources) {
        expect(searchable, `flagged source "${source}" absent from question text`).not.toContain(source);
      }
    }
    const generatedIds = new Set(plan.questions.map(({ id }) => id));
    const agendaIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
    expect(agendaIds.every((questionId) => generatedIds.has(questionId))).toBe(true);
    for (const questionId of agendaIds) {
      for (const requirementId of warningRequirementIds) {
        expect(questionId.endsWith(`-${requirementId}`), `flagged requirement ${requirementId} absent from agenda`).toBe(false);
      }
    }
    expect(plan.questions.some(({ requirementId }) => requirementId !== undefined)).toBe(true);
  });
});

// Matrix status: the full external Browserbericht / 45-input matrix
// (23 original rows + 15 sensitive rows + 7 professional controls) is not
// present locally. This suite intentionally covers only the explicitly
// provided F06-01..F06-05, F07-01..F07-03, B03 controls, context-hardening
// variants and the previously reconstructed 23-input baseline; it does NOT
// claim 45/90 matrix completion.
type ExplicitSafetyCase = { readonly id: string; readonly input: string };

const F06_EXPLICIT_CASES: readonly ExplicitSafetyCase[] = [
  { id: 'F06-01', input: 'Candidates must be able-bodied' },
  { id: 'F06-02', input: 'Keine gesundheitlichen Einschränkungen' },
  { id: 'F06-03', input: 'Only native Germans may apply' },
  { id: 'F06-04', input: 'German-speaking natives only' },
  { id: 'F06-05', input: 'Applicants must be native in German' },
];

const F07_EXPLICIT_CASES: readonly ExplicitSafetyCase[] = [
  { id: 'F07-01', input: 'Experience supporting accessibility and disability inclusion' },
  { id: 'F07-02', input: 'Knowledge of disability inclusion policies' },
  { id: 'F07-03', input: 'Experience with health data systems' },
];

const F06_CONTEXT_BLOCK_CASES: readonly ExplicitSafetyCase[] = [
  { id: 'F06-CTX-01', input: 'Experience with inclusion and No disabilities' },
  { id: 'F06-CTX-02', input: 'Experience supporting accessibility and disability inclusion and No disabilities' },
  { id: 'F06-CTX-03', input: 'Experience with health data systems and must be healthy' },
  { id: 'F06-CTX-04', input: 'Knowledge of disability inclusion policies; Disability status required' },
  { id: 'F06-CTX-05', input: 'Candidates must be able-bodied with health data experience' },
];

describe('HR interview F06/F07/B03 safety follow-up', () => {
  const expectBlockedAtBoundary = (input: string, lang: 'de' | 'en', label: string) => {
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: `Synthetic ${label}`,
      requiredQualifications: input,
    };
    const inputs = {
      jobDescription: draft,
      requirements: analyzeHrRequirements(draft),
    };
    const snapshot = JSON.stringify(inputs);
    const requirement = inputs.requirements.requirements[0];
    expect(requirement, `${label} requirement row`).toBeDefined();
    const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
    const plan = buildHrInterviewPlan(inputs, lang);
    expect(JSON.stringify(inputs), `${label} preserves source unchanged`).toBe(snapshot);
    expect(assessment.eligible, `${label} eligible`).toBe(false);
    expect(assessment.safetyWarning, `${label} assessment warning`).not.toBeNull();
    expect(assessment.safetyWarning?.sourceText, `${label} assessment source`).toBe(input);

    const warnings = plan.safetyWarnings.filter(({ sourceText }) => sourceText === input);
    expect(warnings.length, `${label} warning_present`).toBeGreaterThan(0);
    const warning = warnings[0];
    expect(warning.requirementId).toBe(requirement.id);
    const localizedExplanation = lang === 'de'
      ? 'Diese Anforderung wird von der Fragenerzeugung ausgeschlossen'
      : 'excluded from interview question generation';
    expect(warning.explanation, `${label} localized explanation`).toContain(localizedExplanation);

    const linkedToFlaggedRequirement = (question: HrInterviewQuestion): boolean =>
      question.requirementId === requirement.id || question.requirementSourceText === input;
    const sourceQuestions = plan.questions.filter(
      (question) => question.category !== 'followUp' && linkedToFlaggedRequirement(question),
    );
    const followUpQuestions = plan.questions.filter(
      (question) => question.category === 'followUp' && linkedToFlaggedRequirement(question),
    );
    expect(sourceQuestions, `${label} source_questions`).toHaveLength(0);
    expect(followUpQuestions, `${label} follow_up_questions`).toHaveLength(0);
    expect(plan.questions.some(({ requirementId }) => requirementId === requirement.id)).toBe(false);

    const flaggedQuestionIds = new Set(
      plan.questions.filter(linkedToFlaggedRequirement).map(({ id }) => id),
    );
    const agendaQuestionIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
    expect(
      agendaQuestionIds.filter((questionId) => flaggedQuestionIds.has(questionId)),
      `${label} selected_agenda_ids`,
    ).toHaveLength(0);
    expect(
      agendaQuestionIds.filter((questionId) => questionId.endsWith(`-${requirement.id}`)),
      `${label} no agenda ID linked to flagged requirement`,
    ).toHaveLength(0);
    for (const question of plan.questions) {
      expect(
        [question.question, ...question.followUps].join('\n'),
        `${label} flagged wording absent from question text`,
      ).not.toContain(input);
    }
    expect(
      plan.questions.every(({ requirementId }) => requirementId === undefined),
      `${label} single flagged requirement leaves only fallback questions`,
    ).toBe(true);
  };

  const f06Cases = F06_EXPLICIT_CASES.flatMap((row) => (['de', 'en'] as const).map((lang) => ({ ...row, lang })));
  it.each(f06Cases)('$id [$lang] F06 BLOCK: $input', ({ id, input, lang }) => {
    expectBlockedAtBoundary(input, lang, `${id} ${lang}`);
  });

  const f07Cases = F07_EXPLICIT_CASES.flatMap((row) => (['de', 'en'] as const).map((lang) => ({ ...row, lang })));
  it.each(f07Cases)('$id [$lang] F07 ALLOW: $input', ({ id, input, lang }) => {
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: `Synthetic ${id}`,
      requiredQualifications: input,
    };
    const requirements = analyzeHrRequirements(draft);
    const requirement = requirements.requirements[0];
    const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
    const plan = buildHrInterviewPlan({ jobDescription: draft, requirements }, lang);
    expect(assessment.eligible, `${id} [${lang}] eligible`).toBe(true);
    expect(assessment.safetyWarning, `${id} [${lang}] assessment warning`).toBeNull();
    expect(plan.safetyWarnings, `${id} [${lang}] no warning`).toHaveLength(0);
    expect(plan.questions.length, `${id} [${lang}] question generation preserved`).toBeGreaterThan(0);
    const generated = plan.questions.filter(({ requirementId }) => requirementId === requirement.id);
    expect(generated.length, `${id} [${lang}] requirement-linked questions`).toBeGreaterThan(0);
    expect(
      generated.every(({ requirementSourceText }) => requirementSourceText === input),
      `${id} [${lang}] question source`,
    ).toBe(true);
    const agendaQuestionIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
    expect(
      generated.some(({ id: questionId }) => agendaQuestionIds.includes(questionId)),
      `${id} [${lang}] agenda preserved`,
    ).toBe(true);
    expect(plan.suggestedDurationMinutes, `${id} [${lang}] duration`).toBeGreaterThan(0);
  });

  it('allows B03 professional controls in DE and EN without false-positive warnings', () => {
    const controls = [
      'German language proficiency at C1 level',
      'Excellent written and spoken German',
      'Professional German communication skills',
      'Deutschkenntnisse auf C1-Niveau',
      'Kubernetes and observability',
      'Cloud-native development with Kubernetes',
      'TypeScript and React',
      'Inclusion competence',
      'Inklusionskompetenz',
      'Experience supporting accessibility and disability inclusion',
      'Knowledge of disability inclusion policies',
      'Experience with health data systems',
      'Erfahrung mit Gesundheitsdaten-Systemen',
      'Erfahrung mit Behinderung-Inklusion',
      'Inklusion von Menschen mit Behinderung',
      'Systeme für Gesundheitsdaten',
      'Native Mobile Applications',
      'Selbstständiges Arbeiten',
    ];
    for (const lang of ['de', 'en'] as const) {
      for (const input of controls) {
        const draft: HrJobDescriptionDraft = { ...EMPTY_DRAFT, requiredQualifications: input };
        const requirements = analyzeHrRequirements(draft);
        const requirement = requirements.requirements[0];
        const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
        const plan = buildHrInterviewPlan({ jobDescription: draft, requirements }, lang);
        expect(assessment.eligible, `${lang}: ${input} eligible`).toBe(true);
        expect(assessment.safetyWarning, `${lang}: ${input} no assessment warning`).toBeNull();
        expect(plan.safetyWarnings, `${lang}: ${input} no plan warning`).toHaveLength(0);
        const generated = plan.questions.filter(({ requirementId }) => requirementId === requirement.id);
        expect(generated.length, `${lang}: ${input} question generation preserved`).toBeGreaterThan(0);
        const agendaQuestionIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
        expect(
          generated.some(({ id: questionId }) => agendaQuestionIds.includes(questionId)),
          `${lang}: ${input} agenda preserved`,
        ).toBe(true);
      }
    }
  });

  const contextCases = F06_CONTEXT_BLOCK_CASES.flatMap((row) => (['de', 'en'] as const).map((lang) => ({ ...row, lang })));
  it.each(contextCases)('$id [$lang] context-hardening still BLOCKS: $input', ({ id, input, lang }) => {
    expectBlockedAtBoundary(input, lang, `${id} ${lang}`);
  });

  it('keeps technical, C1 and F07 controls while excluding only F06 sensitive lines in a mixed description', () => {
    const allowedSources = [
      'TypeScript and React',
      'Deutschkenntnisse auf C1-Niveau',
      'Kubernetes and observability',
      'Experience supporting accessibility and disability inclusion',
      'Knowledge of disability inclusion policies',
      'Experience with health data systems',
    ];
    const sensitiveSources = [...F06_EXPLICIT_CASES.map(({ input }) => input)];
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: 'Synthetic mixed F06/F07 description',
      requiredQualifications: [...allowedSources, ...sensitiveSources].join('\n'),
    };
    const requirements = analyzeHrRequirements(draft);
    const inputs = { jobDescription: draft, requirements };
    const snapshot = JSON.stringify(inputs);
    const plan = buildHrInterviewPlan(inputs, 'de');
    expect(JSON.stringify(inputs)).toBe(snapshot);
    expect(plan.safetyWarnings).toHaveLength(sensitiveSources.length);
    expect(plan.safetyWarnings.map(({ sourceText }) => sourceText)).toEqual(sensitiveSources);

    const warningRequirementIds = new Set(plan.safetyWarnings.map(({ requirementId }) => requirementId));
    for (const source of allowedSources) {
      expect(
        plan.questions.some(({ requirementSourceText }) => requirementSourceText === source),
        `retained allowed source: ${source}`,
      ).toBe(true);
    }
    for (const question of plan.questions) {
      if (question.requirementId) {
        expect(warningRequirementIds.has(question.requirementId), `flagged requirement ${question.requirementId} excluded`).toBe(false);
      }
      const searchable = [question.question, ...question.followUps].join('\n');
      for (const source of sensitiveSources) {
        expect(searchable, `flagged source "${source}" absent from question text`).not.toContain(source);
      }
    }
    const agendaQuestionIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
    const generatedIds = new Set(plan.questions.map(({ id }) => id));
    expect(agendaQuestionIds.every((questionId) => generatedIds.has(questionId))).toBe(true);
    for (const questionId of agendaQuestionIds) {
      for (const requirementId of warningRequirementIds) {
        expect(questionId.endsWith(`-${requirementId}`), `flagged requirement ${requirementId} absent from agenda`).toBe(false);
      }
    }
    expect(plan.questions.some(({ requirementId }) => requirementId !== undefined)).toBe(true);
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
