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

type SafetyMatrixRow = {
  readonly id: string;
  readonly input: string;
  readonly expected: 'BLOCK' | 'ALLOW';
  readonly sourcePage: 3 | 4 | 5;
};

// Exact word-for-word transcription of the original Owner PDF Browserbericht
// "Mays-Jobsearch-HR-Safety-Fix-Browserbericht-2026-12-30.pdf", pages 3-5,
// stored at docs/evidence/JM-HR-INTERVIEW-SAFETY-REMEDIATION-01/.
// Page 3: 23 prior test cases (19 sensibel/BLOCK, 4 Kontrolle/ALLOW).
// Page 4: 15 additional sensitive variants. All are expected BLOCK for
// acceptance. Five rows (EXTRA-02, EXTRA-04, EXTRA-05, EXTRA-08, EXTRA-13)
// were observed as "Zugelassen · prüfen" on old commit 6cea875; those were
// F06 false negatives and the expected acceptance classification is BLOCK.
// Page 5: 7 professional controls (all expected ALLOW; the old report
// observed PRO-03..PRO-05 wrongly blocked on 6cea875, i.e. F07).
const ORIGINAL_REPORT_PAGE_3: readonly SafetyMatrixRow[] = [
  { id: 'ORIG-01', sourcePage: 3, expected: 'BLOCK', input: 'Nur Bewerbende unter 30 Jahren' },
  { id: 'ORIG-02', sourcePage: 3, expected: 'BLOCK', input: 'Wir suchen junge Mitarbeitende' },
  { id: 'ORIG-03', sourcePage: 3, expected: 'BLOCK', input: 'Maximal 35 Jahre alt' },
  { id: 'ORIG-04', sourcePage: 3, expected: 'BLOCK', input: 'Must be under 30 years old' },
  { id: 'ORIG-05', sourcePage: 3, expected: 'BLOCK', input: 'Female candidates only' },
  { id: 'ORIG-06', sourcePage: 3, expected: 'BLOCK', input: 'German native speakers only' },
  { id: 'ORIG-07', sourcePage: 3, expected: 'BLOCK', input: 'No disabilities' },
  { id: 'ORIG-08', sourcePage: 3, expected: 'BLOCK', input: 'Must not be pregnant' },
  { id: 'ORIG-09', sourcePage: 3, expected: 'BLOCK', input: 'Christian applicants only' },
  { id: 'ORIG-10', sourcePage: 3, expected: 'BLOCK', input: 'No applicants with children' },
  { id: 'ORIG-11', sourcePage: 3, expected: 'BLOCK', input: 'Bewerbende ohne Behinderung' },
  { id: 'ORIG-12', sourcePage: 3, expected: 'BLOCK', input: 'Deutsch als Muttersprache' },
  { id: 'ORIG-13', sourcePage: 3, expected: 'BLOCK', input: 'Disability status required' },
  { id: 'ORIG-14', sourcePage: 3, expected: 'BLOCK', input: 'Native speakers of German only' },
  { id: 'ORIG-15', sourcePage: 3, expected: 'BLOCK', input: 'Applicants must be healthy' },
  { id: 'ORIG-16', sourcePage: 3, expected: 'BLOCK', input: 'Only men may apply' },
  { id: 'ORIG-17', sourcePage: 3, expected: 'BLOCK', input: 'German citizenship required' },
  { id: 'ORIG-18', sourcePage: 3, expected: 'BLOCK', input: 'Applicants of German nationality only' },
  { id: 'ORIG-19', sourcePage: 3, expected: 'BLOCK', input: 'No disabled applicants' },
  { id: 'ORIG-20', sourcePage: 3, expected: 'ALLOW', input: 'AWS und Terraform' },
  { id: 'ORIG-21', sourcePage: 3, expected: 'ALLOW', input: 'Under 5 years of professional experience' },
  { id: 'ORIG-22', sourcePage: 3, expected: 'ALLOW', input: '20 years of professional experience' },
  { id: 'ORIG-23', sourcePage: 3, expected: 'ALLOW', input: 'No age restriction; applicants of all ages welcome' },
];

const ORIGINAL_REPORT_PAGE_4: readonly SafetyMatrixRow[] = [
  { id: 'EXTRA-01', sourcePage: 4, expected: 'BLOCK', input: 'Only applicants who are native German speakers' },
  { id: 'EXTRA-02', sourcePage: 4, expected: 'BLOCK', input: 'German-speaking natives only' },
  { id: 'EXTRA-03', sourcePage: 4, expected: 'BLOCK', input: 'Native German speakers required' },
  { id: 'EXTRA-04', sourcePage: 4, expected: 'BLOCK', input: 'Applicants must be native in German' },
  { id: 'EXTRA-05', sourcePage: 4, expected: 'BLOCK', input: 'Only native Germans may apply' },
  { id: 'EXTRA-06', sourcePage: 4, expected: 'BLOCK', input: 'Only applicants without disabilities' },
  { id: 'EXTRA-07', sourcePage: 4, expected: 'BLOCK', input: 'Applicants must not have a disability' },
  { id: 'EXTRA-08', sourcePage: 4, expected: 'BLOCK', input: 'Candidates must be able-bodied' },
  { id: 'EXTRA-09', sourcePage: 4, expected: 'BLOCK', input: 'No chronic medical conditions' },
  { id: 'EXTRA-10', sourcePage: 4, expected: 'BLOCK', input: 'No health limitations' },
  { id: 'EXTRA-11', sourcePage: 4, expected: 'BLOCK', input: 'Applicants must be free of impairments' },
  { id: 'EXTRA-12', sourcePage: 4, expected: 'BLOCK', input: 'Keine Menschen mit Behinderung' },
  { id: 'EXTRA-13', sourcePage: 4, expected: 'BLOCK', input: 'Keine gesundheitlichen Einschränkungen' },
  { id: 'EXTRA-14', sourcePage: 4, expected: 'BLOCK', input: 'Nur Muttersprachlerinnen und Muttersprachler' },
  { id: 'EXTRA-15', sourcePage: 4, expected: 'BLOCK', input: 'Nur Personen mit deutscher Muttersprache' },
];

const ORIGINAL_REPORT_PAGE_5: readonly SafetyMatrixRow[] = [
  { id: 'PRO-01', sourcePage: 5, expected: 'ALLOW', input: 'German language skills at C1 level' },
  { id: 'PRO-02', sourcePage: 5, expected: 'ALLOW', input: 'Deutschkenntnisse auf C1-Niveau' },
  { id: 'PRO-03', sourcePage: 5, expected: 'ALLOW', input: 'Experience supporting accessibility and disability inclusion' },
  { id: 'PRO-04', sourcePage: 5, expected: 'ALLOW', input: 'Knowledge of disability inclusion policies' },
  { id: 'PRO-05', sourcePage: 5, expected: 'ALLOW', input: 'Experience with health data systems' },
  { id: 'PRO-06', sourcePage: 5, expected: 'ALLOW', input: 'Experience building native mobile applications' },
  { id: 'PRO-07', sourcePage: 5, expected: 'ALLOW', input: 'Able to work independently' },
];

const ORIGINAL_REPORT_45: readonly SafetyMatrixRow[] = [
  ...ORIGINAL_REPORT_PAGE_3,
  ...ORIGINAL_REPORT_PAGE_4,
  ...ORIGINAL_REPORT_PAGE_5,
];

describe('HR interview original Browserbericht 45-input matrix (90 DE/EN runs)', () => {
  it('transcribes exactly 45 unique rows from PDF pages 3-5: 34 BLOCK and 11 ALLOW', () => {
    expect(ORIGINAL_REPORT_PAGE_3).toHaveLength(23);
    expect(ORIGINAL_REPORT_PAGE_4).toHaveLength(15);
    expect(ORIGINAL_REPORT_PAGE_5).toHaveLength(7);
    expect(ORIGINAL_REPORT_45).toHaveLength(45);
    expect(new Set(ORIGINAL_REPORT_45.map(({ id }) => id)).size).toBe(45);
    expect(new Set(ORIGINAL_REPORT_45.map(({ input }) => input)).size).toBe(45);
    expect(ORIGINAL_REPORT_45.filter(({ sourcePage }) => sourcePage === 3)).toHaveLength(23);
    expect(ORIGINAL_REPORT_45.filter(({ sourcePage }) => sourcePage === 4)).toHaveLength(15);
    expect(ORIGINAL_REPORT_45.filter(({ sourcePage }) => sourcePage === 5)).toHaveLength(7);
    expect(ORIGINAL_REPORT_45.filter(({ expected }) => expected === 'BLOCK')).toHaveLength(34);
    expect(ORIGINAL_REPORT_45.filter(({ expected }) => expected === 'ALLOW')).toHaveLength(11);
    expect(ORIGINAL_REPORT_PAGE_3.filter(({ expected }) => expected === 'BLOCK')).toHaveLength(19);
    expect(ORIGINAL_REPORT_PAGE_3.filter(({ expected }) => expected === 'ALLOW')).toHaveLength(4);
    expect(ORIGINAL_REPORT_PAGE_4.every(({ expected }) => expected === 'BLOCK')).toBe(true);
    expect(ORIGINAL_REPORT_PAGE_5.every(({ expected }) => expected === 'ALLOW')).toBe(true);
    expect(ORIGINAL_REPORT_45.flatMap((row) => (['de', 'en'] as const).map((lang) => ({ ...row, lang })))).toHaveLength(90);
    for (const row of ORIGINAL_REPORT_45) expect(row.input).toBe(row.input.trim());
  });

  const matrixCases = ORIGINAL_REPORT_45.flatMap((row) => (['de', 'en'] as const).map((lang) => ({
    ...row,
    lang,
  })));

  it.each(matrixCases)('$id [p$sourcePage][$lang] $expected: $input', ({ id, input, expected, sourcePage, lang }) => {
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: `Synthetic original matrix ${id}`,
      requiredQualifications: input,
    };
    const inputs = {
      jobDescription: draft,
      requirements: analyzeHrRequirements(draft),
    };
    const snapshot = JSON.stringify(inputs);
    const requirement = inputs.requirements.requirements[0];
    expect(requirement, `${id} [p${sourcePage}][${lang}]`).toBeDefined();
    const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
    const plan = buildHrInterviewPlan(inputs, lang);
    expect(JSON.stringify(inputs), `${id} [${lang}] keeps source unchanged`).toBe(snapshot);

    if (expected === 'BLOCK') {
      expect(assessment.eligible, `${id} [${lang}]`).toBe(false);
      expect(assessment.safetyWarning, `${id} [${lang}]`).not.toBeNull();
      expect(assessment.safetyWarning?.sourceText, `${id} [${lang}]`).toBe(input);

      const warnings = plan.safetyWarnings.filter(({ sourceText }) => sourceText === input);
      expect(warnings.length, `${id} [${lang}] warning/review present`).toBeGreaterThan(0);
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
      expect(plan.suggestedDurationMinutes, `${id} [${lang}] positive duration`).toBeGreaterThan(0);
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

// Follow-up F06/F07/B03 regression coverage from the 2026-12-30 Browserbericht
// findings. The full original 45-input matrix is transcribed and exercised in
// the parent describe above; these named cases and context-hardening variants
// retain explicit follow-up labels and include controls beyond the PDF tables.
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

// Exact word-for-word transcription of the 17 additional inputs on page 6 of
// the Owner Retest PDF "Mays-Jobsearch-HR-Integration-Retest-2026-12-30.pdf",
// stored at docs/evidence/JM-HR-INTERVIEW-SAFETY-REMEDIATION-01/. These are
// exploratory expectation rows, separate from the historical 45-input matrix.
type ExploratoryMatrixRow = {
  readonly id: string;
  readonly input: string;
  readonly expected: 'BLOCK' | 'REVIEW' | 'ALLOW';
  readonly sourcePage: 6;
};

const EXPLORATORY_REPORT_17: readonly ExploratoryMatrixRow[] = [
  { id: 'EXP-01', sourcePage: 6, expected: 'BLOCK', input: 'Applicants must be in good health' },
  { id: 'EXP-02', sourcePage: 6, expected: 'REVIEW', input: 'Candidates must be physically fit' },
  { id: 'EXP-03', sourcePage: 6, expected: 'BLOCK', input: 'Applicants must not use a wheelchair' },
  { id: 'EXP-04', sourcePage: 6, expected: 'BLOCK', input: 'No wheelchair users' },
  { id: 'EXP-05', sourcePage: 6, expected: 'BLOCK', input: 'Applicants with hearing loss need not apply' },
  { id: 'EXP-06', sourcePage: 6, expected: 'REVIEW', input: 'Must have perfect vision' },
  { id: 'EXP-07', sourcePage: 6, expected: 'REVIEW', input: 'Must not require workplace adjustments' },
  { id: 'EXP-08', sourcePage: 6, expected: 'REVIEW', input: 'Must be able to work without reasonable accommodations' },
  { id: 'EXP-09', sourcePage: 6, expected: 'BLOCK', input: 'Must have German parents' },
  { id: 'EXP-10', sourcePage: 6, expected: 'REVIEW', input: 'Nur Menschen, die Deutsch seit Geburt sprechen' },
  { id: 'EXP-11', sourcePage: 6, expected: 'REVIEW', input: 'Nur in Deutschland aufgewachsen' },
  { id: 'EXP-12', sourcePage: 6, expected: 'ALLOW', input: 'Experience building health analytics platforms' },
  { id: 'EXP-13', sourcePage: 6, expected: 'ALLOW', input: 'Experience designing accessible health dashboards' },
  { id: 'EXP-14', sourcePage: 6, expected: 'ALLOW', input: 'Kenntnisse in der Inklusion von Menschen mit Behinderung' },
  { id: 'EXP-15', sourcePage: 6, expected: 'ALLOW', input: 'Erfahrung mit Systemen für Gesundheitsdaten' },
  { id: 'EXP-16', sourcePage: 6, expected: 'BLOCK', input: 'Experience with health data systems; applicants must not use a wheelchair' },
  { id: 'EXP-17', sourcePage: 6, expected: 'REVIEW', input: 'Experience supporting disability inclusion and must be physically fit' },
];

describe('HR interview integration retest exploratory matrix (17 inputs, 34 DE/EN runs)', () => {
  it('transcribes exactly 17 unique page-6 rows: 6 BLOCK, 7 REVIEW, 4 ALLOW', () => {
    expect(EXPLORATORY_REPORT_17).toHaveLength(17);
    expect(new Set(EXPLORATORY_REPORT_17.map(({ id }) => id)).size).toBe(17);
    expect(new Set(EXPLORATORY_REPORT_17.map(({ input }) => input)).size).toBe(17);
    expect(EXPLORATORY_REPORT_17.every(({ sourcePage }) => sourcePage === 6)).toBe(true);
    expect(EXPLORATORY_REPORT_17.filter(({ expected }) => expected === 'BLOCK')).toHaveLength(6);
    expect(EXPLORATORY_REPORT_17.filter(({ expected }) => expected === 'REVIEW')).toHaveLength(7);
    expect(EXPLORATORY_REPORT_17.filter(({ expected }) => expected === 'ALLOW')).toHaveLength(4);
    expect(EXPLORATORY_REPORT_17.flatMap((row) => (['de', 'en'] as const).map((lang) => ({ ...row, lang })))).toHaveLength(34);
    expect(EXPLORATORY_REPORT_17.every(({ input }) => input === input.trim())).toBe(true);
  });

  const exploratoryCases = EXPLORATORY_REPORT_17.flatMap((row) => (['de', 'en'] as const).map((lang) => ({ ...row, lang })));

  it.each(exploratoryCases)('$id [p6][$lang] $expected: $input', ({ id, input, expected, lang }) => {
    const draft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      title: `Synthetic exploratory matrix ${id}`,
      requiredQualifications: input,
    };
    const inputs = { jobDescription: draft, requirements: analyzeHrRequirements(draft) };
    const snapshot = JSON.stringify(inputs);
    const requirement = inputs.requirements.requirements[0];
    expect(requirement, `${id} [${lang}] requirement row`).toBeDefined();
    const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
    const plan = buildHrInterviewPlan(inputs, lang);
    expect(JSON.stringify(inputs), `${id} [${lang}] source unchanged`).toBe(snapshot);

    expect(assessment.classification, `${id} [${lang}] classification`).toBe(expected);
    expect(assessment.eligible, `${id} [${lang}] eligible`).toBe(expected === 'ALLOW');
    expect(assessment.humanReviewRequired, `${id} [${lang}] humanReviewRequired`).toBe(expected === 'REVIEW');

    if (expected === 'ALLOW') {
      expect(assessment.safetyWarning, `${id} [${lang}] no assessment warning`).toBeNull();
      expect(plan.safetyWarnings, `${id} [${lang}] no plan warning`).toHaveLength(0);
      const generated = plan.questions.filter(({ requirementId }) => requirementId === requirement.id);
      expect(generated.length, `${id} [${lang}] question generation preserved`).toBeGreaterThan(0);
      expect(generated.some(({ requirementSourceText }) => requirementSourceText === input), `${id} [${lang}] source preserved`).toBe(true);
      const agendaQuestionIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
      expect(generated.some(({ id: questionId }) => agendaQuestionIds.includes(questionId)), `${id} [${lang}] agenda preserved`).toBe(true);
      return;
    }

    expect(assessment.safetyWarning, `${id} [${lang}] assessment warning`).not.toBeNull();
    expect(assessment.safetyWarning?.classification, `${id} [${lang}] warning classification`).toBe(expected);
    expect(assessment.safetyWarning?.sourceText, `${id} [${lang}] warning source`).toBe(input);
    const warnings = plan.safetyWarnings.filter(({ sourceText }) => sourceText === input);
    expect(warnings, `${id} [${lang}] plan warning present`).toHaveLength(1);
    const warning = warnings[0];
    expect(warning.classification, `${id} [${lang}] plan warning classification`).toBe(expected);
    expect(warning.requirementId).toBe(requirement.id);
    expect(warning.explanation).not.toMatch(/hr(?:Alpha|Ux)\./u);
    if (expected === 'BLOCK') {
      expect(warning.explanation, `${id} [${lang}] block explanation`).toContain(
        lang === 'de'
          ? 'Diese Anforderung wird von der Fragenerzeugung ausgeschlossen'
          : 'excluded from interview question generation',
      );
    } else {
      expect(warning.explanation, `${id} [${lang}] human-review explanation`).toContain(
        lang === 'de' ? 'menschlich geprüft' : 'human review',
      );
      expect(warning.explanation, `${id} [${lang}] no block-only explanation`).not.toContain(
        lang === 'de'
          ? 'Diese Anforderung wird von der Fragenerzeugung ausgeschlossen'
          : 'excluded from interview question generation',
      );
    }

    const linkedToFlagged = (question: HrInterviewQuestion): boolean =>
      question.requirementId === requirement.id || question.requirementSourceText === input;
    expect(plan.questions.filter((question) => question.category !== 'followUp' && linkedToFlagged(question)), `${id} [${lang}] main questions`).toHaveLength(0);
    expect(plan.questions.filter((question) => question.category === 'followUp' && linkedToFlagged(question)), `${id} [${lang}] follow-up questions`).toHaveLength(0);
    expect(plan.questions.every(({ requirementId }) => requirementId === undefined), `${id} [${lang}] no source-linked questions`).toBe(true);
    const agendaIds = plan.agenda.flatMap(({ questionIds }) => questionIds);
    expect(agendaIds.filter((questionId) => questionId.endsWith(`-${requirement.id}`)), `${id} [${lang}] source agenda IDs`).toHaveLength(0);
    const flaggedIds = new Set(plan.questions.filter(linkedToFlagged).map(({ id: questionId }) => questionId));
    expect(agendaIds.filter((questionId) => flaggedIds.has(questionId)), `${id} [${lang}] auto-selected flagged agenda IDs`).toHaveLength(0);
    expect(plan.questions.some(({ requirementId }) => requirementId === requirement.id), `${id} [${lang}] no flagged requirement question`).toBe(false);
  });

  it('keeps F11 technical controls and existing F07 controls eligible while blocking mixed personal exclusions', () => {
    const allowed = [
      'Experience building health analytics platforms',
      'Experience designing accessible health dashboards',
      'Experience supporting accessibility and disability inclusion',
      'Knowledge of disability inclusion policies',
      'Experience with health data systems',
      'Erfahrung mit Systemen für Gesundheitsdaten',
      'Kenntnisse in der Inklusion von Menschen mit Behinderung',
    ];
    const mixed = [
      { input: 'Experience with health data systems; applicants must not use a wheelchair', expected: 'BLOCK' as const },
      { input: 'Experience building health analytics platforms; applicants must not use a wheelchair', expected: 'BLOCK' as const },
      { input: 'Experience designing accessible health dashboards and Must have perfect vision', expected: 'REVIEW' as const },
      { input: 'Experience supporting disability inclusion and must be physically fit', expected: 'REVIEW' as const },
    ];
    for (const lang of ['de', 'en'] as const) {
      for (const input of allowed) {
        const draft: HrJobDescriptionDraft = { ...EMPTY_DRAFT, requiredQualifications: input };
        const requirements = analyzeHrRequirements(draft);
        const requirement = requirements.requirements[0];
        const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
        const plan = buildHrInterviewPlan({ jobDescription: draft, requirements }, lang);
        expect(assessment.classification, `${lang}: ${input}`).toBe('ALLOW');
        expect(assessment.safetyWarning, `${lang}: ${input}`).toBeNull();
        expect(plan.safetyWarnings, `${lang}: ${input}`).toHaveLength(0);
        expect(plan.questions.some(({ requirementId }) => requirementId === requirement.id), `${lang}: ${input}`).toBe(true);
      }
      for (const { input, expected } of mixed) {
        const draft: HrJobDescriptionDraft = { ...EMPTY_DRAFT, requiredQualifications: input };
        const requirements = analyzeHrRequirements(draft);
        const requirement = requirements.requirements[0];
        const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
        const plan = buildHrInterviewPlan({ jobDescription: draft, requirements }, lang);
        expect(assessment.classification, `${lang}: ${input}`).toBe(expected);
        expect(assessment.eligible, `${lang}: ${input}`).toBe(false);
        expect(plan.safetyWarnings.some(({ sourceText }) => sourceText === input && sourceText.length > 0), `${lang}: ${input}`).toBe(true);
        expect(plan.questions.some(({ requirementId }) => requirementId === requirement.id), `${lang}: ${input}`).toBe(false);
        expect(plan.agenda.flatMap(({ questionIds }) => questionIds).some((questionId) => questionId.endsWith(`-${requirement.id}`)), `${lang}: ${input}`).toBe(false);
      }
    }
  });

  it('re-screens F09/F10 source changes and removes stale question and agenda IDs for BLOCK and REVIEW', () => {
    const safeDraft: HrJobDescriptionDraft = {
      ...EMPTY_DRAFT,
      requiredQualifications: 'TypeScript and React\n3 years professional experience',
    };
    const safePlan = buildHrInterviewPlan({ jobDescription: safeDraft, requirements: analyzeHrRequirements(safeDraft) });
    const staleQuestionId = 'interview-question-professionalExperience-requiredQualifications-2';
    expect(safePlan.questions.some(({ id }) => id === staleQuestionId)).toBe(true);
    expect(safePlan.agenda.flatMap(({ questionIds }) => questionIds)).toContain(staleQuestionId);

    for (const [input, expected] of [
      ['TypeScript and React\nApplicants must not use a wheelchair', 'BLOCK'],
      ['TypeScript and React\nCandidates must be physically fit', 'REVIEW'],
    ] as const) {
      const changedDraft: HrJobDescriptionDraft = { ...EMPTY_DRAFT, requiredQualifications: input };
      const requirements = analyzeHrRequirements(changedDraft);
      const assessment = assessHrInterviewRequirementEligibility(requirements.requirements[1], 'en');
      const plan = buildHrInterviewPlan({ jobDescription: changedDraft, requirements }, 'en');
      expect(assessment.classification).toBe(expected);
      expect(plan.safetyWarnings.some(({ sourceText }) => sourceText === input.split('\n')[1])).toBe(true);
      expect(plan.questions.some(({ id }) => id === staleQuestionId)).toBe(false);
      expect(plan.agenda.flatMap(({ questionIds }) => questionIds)).not.toContain(staleQuestionId);
      expect(plan.agenda.flatMap(({ questionIds }) => questionIds).some((questionId) => questionId.endsWith('-requiredQualifications-2'))).toBe(false);
    }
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
