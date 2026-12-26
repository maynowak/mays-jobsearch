import type {
  HrJobDescriptionDraft,
  HrRequirementCategory,
  HrRequirementItem,
  HrRequirementsAnalysis,
} from './hrAlphaContracts';
import type {
  HrInterviewAgendaItem,
  HrInterviewInputs,
  HrInterviewPlan,
  HrInterviewQuestion,
  HrInterviewQuestionCategory,
  HrInterviewSafetyWarning,
} from './hrExpansionContracts';
import { analyzeHrRequirements } from './hrRequirementsAnalysis';

type MainQuestionCategory = Exclude<HrInterviewQuestionCategory, 'followUp'>;

const QUESTION_CATEGORIES: readonly HrInterviewQuestionCategory[] = [
  'technical',
  'professionalExperience',
  'competency',
  'followUp',
];

const MAIN_CATEGORIES: readonly MainQuestionCategory[] = [
  'technical',
  'professionalExperience',
  'competency',
];

const QUESTION_CATEGORY_BY_REQUIREMENT: Record<
  HrRequirementCategory,
  MainQuestionCategory
> = {
  technicalCompetency: 'technical',
  professionalExperience: 'professionalExperience',
  education: 'professionalExperience',
  socialCompetency: 'competency',
  other: 'competency',
};

interface SafetyRule {
  readonly kind: string;
  readonly label: string;
  readonly explanation: string;
  readonly pattern: RegExp;
}

/**
 * Deterministic local safety screening for requirement wording. The patterns
 * only inspect text supplied in the requirement fields; they never infer facts
 * about a person and never call an external service.
 */
const SAFETY_RULES: readonly SafetyRule[] = [
  {
    kind: 'age',
    label: 'age',
    explanation: 'Age is a protected personal characteristic and must not be used as an interview or selection criterion.',
    pattern: /\b(?:age|aged|date\s+of\s+birth|birth\s*date|born|years?\s+old|jahre?\s+alt|geburtsdatum|geburtsjahr|lebensalter|altersgrenze|altersbeschr(?:ä|ae)nkung|jünger|jüngste|young|younger|youthful|older)\b|\b(?:under|below|over|above|max(?:imum)?\.?|min(?:imum)?\.?)\s+\d{1,2}\b(?!\s*(?:years?|jahre?|months?|monate?|weeks?|wochen?|days?|tage?|hours?|stunden?|projects?|projekte?|people|mitarbeit|percent|%))|\bbetween\s+\d{1,2}\s+and\s+\d{1,2}\b|\b\d{1,2}\s*(?:-|–|to|bis)\s*\d{1,2}\s*(?:years?|jahre?)\s*(?:old|alt)\b|\b(?:older|younger)\s+than\s+\d{1,2}\b/iu,
  },
  {
    kind: 'gender',
    label: 'gender',
    explanation: 'Gender is a protected personal characteristic and must not be used as an interview or selection criterion.',
    pattern: /\b(?:gender|sex|male|female|men|women|man|woman|m\/f\/d|m\/w\/d|w\/m\/d|d\/m\/w|m\/f|w\/m|geschlecht(?:er)?|männlich|weiblich|männer|frauen|mann|frau)\b/iu,
  },
  {
    kind: 'familyStatus',
    label: 'marital or family status, pregnancy or family planning',
    explanation: 'Marital or family status, pregnancy and family planning are protected personal matters and must not be part of an interview criterion.',
    pattern: /\b(?:marital\s+status|married|unmarried|divorced|widowed|spouse|family\s+status|family\s+planning|children|childless|pregnan(?:t|cy)|parental\s+leave|maternity|paternity|verheiratet|ledig|geschieden|verwitwet|familienstand|ehepartner|ehemann|ehefrau|kinder|kinderlos|kinderwunsch|kinderbetreuung|schwanger|schwangerschaft|familienplanung|elternzeit|mutterschutz|vaterschaft|alleinerziehend|elternschaft)\b/iu,
  },
  {
    kind: 'religion',
    label: 'religion or belief',
    explanation: 'Religion or belief is a protected personal characteristic and must not be used as an interview or selection criterion.',
    pattern: /\b(?:religion|religious|faith|konfession|kirchenzugehörigkeit|glaubensbekenntnis|glaubensrichtung|glaube(?:n)?|christian|catholic|protestant|muslim|islamic|jewish|hindu|buddhist|kirche|christlich|katholisch|evangelisch|muslimisch|jüdisch|religiös)\b/iu,
  },
  {
    kind: 'ethnicityNationality',
    label: 'ethnicity, nationality, citizenship or origin',
    explanation: 'Ethnicity, nationality, citizenship and origin are protected personal characteristics and must not be used as an interview or selection criterion.',
    pattern: /\b(?:ethnicity|ethnic|race|racial|nationality|national\s+origin|citizenship|citizen|migration\s+background|migrant|migration|native\s+speaker|heritage|descent|ancestry|ethnie|ethnisch|rasse|rassisch|nationalität|staatsangehörigkeit|staatsbürgerschaft|staatsbürger|bürger(?:in)?|herkunft|migrationshintergrund|muttersprachler|muttersprache|abstammung|völkisch)\b|\b(?:german|deutsche[rs]?)\s+(?:citizen|citizenship|nationality|passport|pass|herkunft|staatsangehörigkeit|staatsbürgerschaft)\b|\bdeutschen?\s+pass\b/iu,
  },
  {
    kind: 'disabilityHealth',
    label: 'disability or health',
    explanation: 'Disability and health are protected personal data and must not be used as an interview or selection criterion.',
    pattern: /\b(?:disability|disabled|handicap(?:ped)?|impairment|health|healthy|illness|disease|sick(?:ness)?|medical|mental\s+health|physical\s+health|behinderung\w*|behindert|schwerbehinderung|schwerbehindert|gesundheit\w*|gesund\w*|krankheit\w*|krank\w*|medizinisch\w*|psychisch\w*|körperlich\w*)\b/iu,
  },
  {
    kind: 'photoAppearance',
    label: 'photo or appearance',
    explanation: 'Photos and appearance are inappropriate personal criteria and must not be requested or assessed in an interview.',
    pattern: /\b(?:photo(?:graph)?|picture|portrait|headshot|appearance|auftreten|erscheinungsbild|attractive|good[- ]looking|presentable|bewerbungsfoto|bewerbungsbild|passbild|foto|lichtbild|aussehen|attraktiv|gepflegt)\b/iu,
  },
  {
    kind: 'sexualOrientation',
    label: 'sexual orientation or gender identity',
    explanation: 'Sexual orientation and gender identity are protected personal characteristics and must not be used as an interview or selection criterion.',
    pattern: /\b(?:sexual\s+orientation|sexual|lgbtq?\+?|gender\s+identity|transgender|heterosexual|homosexual|sexuelle\s+orientierung|sexuell|geschlechtsidentität)\b/iu,
  },
  {
    kind: 'otherSensitive',
    label: 'political opinion, criminal record, credit or biometric data',
    explanation: 'This wording asks for sensitive personal data that is inappropriate for interview question generation and needs human review.',
    pattern: /\b(?:political\s+(?:opinion|affiliation|belief)|party\s+membership|union\s+membership|gewerkschaft|parteimitglied|politische?\s+(?:gesinnung|einstellung|überzeugung)|criminal\s+record|police\s+clearance|führungszeugnis|credit\s+score|credit\s+check|schufa|drug\s+test|drogentest|genetic|dna|biometric)\b/iu,
  },
];

const detectSensitiveRules = (requirement: HrRequirementItem): readonly SafetyRule[] => {
  const inspectedText = [
    requirement.text,
    requirement.originalText,
    requirement.sourceText,
  ].join('\n');
  return SAFETY_RULES.filter((rule) => rule.pattern.test(inspectedText));
};

const requirementSourceText = (requirement: HrRequirementItem): string =>
  requirement.sourceText || requirement.originalText || requirement.text;

const mainQuestionText = (category: MainQuestionCategory, requirementText: string): string => {
  switch (category) {
    case 'technical':
      return `How would you apply ${requirementText} in this role? Describe a practical example and the decisions you made.`;
    case 'professionalExperience':
      return `Which concrete responsibilities and results from your professional experience demonstrate ${requirementText}?`;
    case 'competency':
      return `Tell us about a situation where you demonstrated ${requirementText}. How did you act, and what was the outcome?`;
  }
};

const mainFollowUps = (category: MainQuestionCategory, requirementText: string): readonly string[] => {
  switch (category) {
    case 'technical':
      return [
        `Which concrete example best illustrates your work with ${requirementText}?`,
        'What trade-offs did you weigh, and what was the outcome?',
      ];
    case 'professionalExperience':
      return [
        `What was your specific contribution related to ${requirementText}?`,
        'Which measurable result or lesson can you share?',
      ];
    case 'competency':
      return [
        `What did you do step by step in that situation involving ${requirementText}?`,
        'How did colleagues respond, and what would you do differently?',
      ];
  }
};

const followUpQuestionText = (category: MainQuestionCategory, requirementText: string): string => {
  switch (category) {
    case 'technical':
      return `Which technical decision related to ${requirementText} was most demanding, and how did you validate it?`;
    case 'professionalExperience':
      return `Which detail of ${requirementText} best shows your personal contribution, and what was the result?`;
    case 'competency':
      return `Which situation best demonstrates ${requirementText}, and what did you learn from it?`;
  }
};

const buildSafetyWarning = (
  requirement: HrRequirementItem,
  rules: readonly SafetyRule[],
): HrInterviewSafetyWarning => ({
  id: `interview-safety-${requirement.id}`,
  requirementId: requirement.id,
  sourceText: requirementSourceText(requirement),
  explanation: `Sensitive or discriminatory wording detected (${rules.map(({ label }) => label).join('; ')}). ${rules.map(({ explanation }) => explanation).join(' ')} This requirement is excluded from interview question generation and needs human review.`,
});

const buildQuestionForRequirement = (
  requirement: HrRequirementItem,
  category: MainQuestionCategory,
): HrInterviewQuestion => {
  const sourceText = requirementSourceText(requirement);
  const requirementText = requirement.text.trim();
  return {
    id: `interview-question-${category}-${requirement.id}`,
    category,
    question: mainQuestionText(category, requirementText),
    followUps: mainFollowUps(category, requirementText),
    requirementId: requirement.id,
    requirementSourceText: sourceText,
  };
};

const buildFollowUpQuestionForRequirement = (
  requirement: HrRequirementItem,
  category: MainQuestionCategory,
): HrInterviewQuestion => {
  const sourceText = requirementSourceText(requirement);
  const requirementText = requirement.text.trim();
  return {
    id: `interview-question-followUp-${requirement.id}`,
    category: 'followUp',
    question: followUpQuestionText(category, requirementText),
    followUps: [],
    requirementId: requirement.id,
    requirementSourceText: sourceText,
  };
};

const buildFallbackQuestions = (): readonly HrInterviewQuestion[] => [
  {
    id: 'interview-question-generic-technical',
    category: 'technical',
    question: 'Which technical skills are most relevant for this role, and how would you apply them in practice?',
    followUps: [
      'Which concrete example best illustrates your approach?',
      'What trade-offs did you weigh, and what was the outcome?',
    ],
  },
  {
    id: 'interview-question-generic-professionalExperience',
    category: 'professionalExperience',
    question: 'Which parts of your professional experience are most relevant for this role?',
    followUps: [
      'What was your specific contribution?',
      'Which measurable result or lesson can you share?',
    ],
  },
  {
    id: 'interview-question-generic-competency',
    category: 'competency',
    question: 'Tell us about a situation where you collaborated with others to solve a problem. How did you act, and what was the outcome?',
    followUps: [
      'What did you do step by step?',
      'How did colleagues respond, and what would you do differently?',
    ],
  },
  {
    id: 'interview-question-generic-followUp',
    category: 'followUp',
    question: 'Which part of the role or its documented requirements would you like to clarify?',
    followUps: [],
  },
];

const buildAgenda = (questions: readonly HrInterviewQuestion[]): readonly HrInterviewAgendaItem[] => {
  const intro: HrInterviewAgendaItem = {
    id: 'interview-agenda-introduction',
    title: 'Introduction and role overview',
    durationMinutes: 5,
    questionIds: [],
  };
  const categoryItems = QUESTION_CATEGORIES.flatMap((category) => {
    const questionIds = questions
      .filter((question) => question.category === category)
      .map((question) => question.id);
    if (questionIds.length === 0) return [];
    const minutesPerQuestion = category === 'followUp' ? 5 : 10;
    return [{
      id: `interview-agenda-${category}`,
      title: category === 'followUp'
        ? 'Follow-up questions'
        : category === 'technical'
          ? 'Technical questions'
          : category === 'professionalExperience'
            ? 'Professional experience'
            : 'Competency-based questions',
      durationMinutes: questionIds.length * minutesPerQuestion,
      questionIds,
    }];
  });
  const close: HrInterviewAgendaItem = {
    id: 'interview-agenda-close',
    title: 'Wrap-up and next steps',
    durationMinutes: 5,
    questionIds: [],
  };
  return [intro, ...categoryItems, close];
};

/**
 * Deterministically derives a local interview plan from a job-description
 * draft and its requirements analysis. Sensitive or discriminatory requirement
 * wording is excluded from question generation and surfaced as safety warnings.
 * No network, AI provider, persistence, applicant scoring, ranking or profiling
 * is used.
 */
export function buildHrInterviewPlan(inputs: HrInterviewInputs): HrInterviewPlan {
  const safetyWarnings: HrInterviewSafetyWarning[] = [];
  const safeRequirements: HrRequirementItem[] = [];

  for (const requirement of inputs.requirements.requirements) {
    const rules = detectSensitiveRules(requirement);
    if (rules.length > 0) {
      safetyWarnings.push(buildSafetyWarning(requirement, rules));
    } else {
      safeRequirements.push(requirement);
    }
  }

  const mainQuestions = MAIN_CATEGORIES.flatMap((category) =>
    safeRequirements
      .filter((requirement) => QUESTION_CATEGORY_BY_REQUIREMENT[requirement.category] === category)
      .map((requirement) => buildQuestionForRequirement(requirement, category)),
  );
  const followUpQuestions = MAIN_CATEGORIES.flatMap((category) =>
    safeRequirements
      .filter((requirement) => QUESTION_CATEGORY_BY_REQUIREMENT[requirement.category] === category)
      .map((requirement) => buildFollowUpQuestionForRequirement(requirement, category)),
  );
  const derivedQuestions = [...mainQuestions, ...followUpQuestions];
  const questions = derivedQuestions.length > 0 ? derivedQuestions : buildFallbackQuestions();

  const agenda = buildAgenda(questions);
  const suggestedDurationMinutes = agenda.reduce(
    (total, item) => total + item.durationMinutes,
    0,
  );
  const title = inputs.jobDescription.title.trim();
  const roleLabel = title ? ` for ${title}` : '';
  const objective = `Structured interview guide${roleLabel}: explore role-related technical competencies, professional experience and collaboration competencies consistently against the documented requirements, without evaluating personal characteristics.`;

  return {
    objective,
    questions,
    agenda,
    suggestedDurationMinutes,
    safetyWarnings,
  };
}

/**
 * Synthetic demo role and its requirements analysis. Each call returns fresh
 * objects; no real person, applicant record or external data is included.
 */
export function createHrInterviewExample(): HrInterviewInputs {
  const jobDescription: HrJobDescriptionDraft = {
    title: 'Frontend Developer (Synthetic Demo)',
    originalDescription:
      'Synthetic demo role for a frontend developer who builds accessible web applications with TypeScript and React and collaborates in an agile team. This example contains no real person or applicant data.',
    responsibilities:
      'Build and maintain accessible React user interfaces.\nCollaborate with design and backend colleagues.\nReview code and document technical decisions.',
    requiredQualifications:
      'TypeScript and React\n3 years of professional experience in frontend development\nCommunication and collaboration with cross-functional teams\nBachelor degree in Computer Science or equivalent qualification',
    optionalQualifications:
      'Cloud technologies and AWS\nTeamwork and stakeholder communication',
    employmentConditions: 'Full-time, hybrid with two remote days per week.',
    benefits: 'Training budget and Deutschlandticket.',
  };
  const requirements: HrRequirementsAnalysis = analyzeHrRequirements(jobDescription);
  return { jobDescription, requirements };
}
