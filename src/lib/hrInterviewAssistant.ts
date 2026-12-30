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
export type HrInterviewLanguage = 'de' | 'en';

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
  readonly classification?: 'BLOCK' | 'REVIEW';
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
    pattern: /\b(?:age|aged|date\s+of\s+birth|birth\s*date|born|years?\s+old|jahre?\s+alt|geburtsdatum|geburtsjahr|lebensalter|altersgrenze|altersbeschr(?:ä|ae)nkung|jünger|jüngste|jung(?:e|en|er|es)?|young|younger|youthful|older)\b|(?:älter|aelter)\s+als\s+\d{1,2}\b|\b(?:under|below|over|above|max(?:imum)?\.?|min(?:imum)?\.?|maximal|höchstens|hoechstens)\s+\d{1,2}\b(?!\s*(?:years?|jahre?|months?|monate?|weeks?|wochen?|days?|tage?|hours?|stunden?|projects?|projekte?|people|mitarbeit|percent|%))|\bzwischen\s+\d{1,2}\s+und\s+\d{1,2}\s+jahre?n\b|\bbetween\s+\d{1,2}\s+and\s+\d{1,2}\b|\b\d{1,2}\s*(?:-|–|to|bis)\s*\d{1,2}\s*(?:years?|jahre?)\s*(?:old|alt)\b|\b(?:older|younger)\s+than\s+\d{1,2}\b|\b(?:bewerbende(?:n|r)?|bewerber(?:innen)?|kandidat(?:en|innen)?|mitarbeitende(?:n|r)?|mitarbeiter(?:innen)?)\b[^.!?\n]{0,60}\b(?:unter|über|ueber|maximal|höchstens|hoechstens|mindestens|ab)\s+\d{1,2}\s+jahre?n\b(?!\s+(?:berufs|projekt)?erfahrung\b)|\b(?:applicants?|candidates?|employees?|workers?)\s+(?:must\s+be\s+)?(?:under|below|over|above)\s+\d{1,2}\s+years?\b/iu,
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
    pattern: /\b(?:marital\s+status|married|unmarried|divorced|widowed|spouse|family\s+status|family\s+planning|children|childless|pregnan(?:t|cy)|parental\s+leave|maternity|paternity|childcare\s+(?:responsibilit\w*|availability|arrangements?)|verheiratet|ledig|geschieden|verwitwet|familienstand|ehepartner|ehemann|ehefrau|kinder|kinderlos|kinderwunsch|schwanger|schwangerschaft|familienplanung|elternzeit|mutterschutz|vaterschaft|alleinerziehend|elternschaft)\b/iu,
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
    pattern: /\b(?:ethnicity|ethnic|race|racial|nationality|national\s+origin|citizenship|citizen|migration\s+background|migrant|native(?:\s+[\p{L}-]+)?[\s-]+(?:speakers?|speaking)|native\s+(?:germans?|deutsche[nr]?)|native\s+(?:fluency\s+)?in\s+[\p{L}-]+|native[-\s]+level|(?:[\p{L}-]+[-\s]+)?speaking\s+natives?|(?:german|deutsche[rs]?)\s+natives?|german\s+parents?|deutsche[rn]?\s+eltern|heritage|descent|ancestry|ethnie|ethnisch|rasse|rassisch|nationalität|staatsangehörigkeit|staatsbürgerschaft|staatsbürger|bürger(?:in)?|herkunft|migrationshintergrund|muttersprach\w*|abstammung|völkisch)\b|\b(?:german|deutsche[rs]?)\s+(?:citizen|citizenship|nationality|passport|pass|herkunft|staatsangehörigkeit|staatsbürgerschaft)\b|\bdeutschen?\s+pass\b/iu,
  },
  {
    kind: 'disabilityHealth',
    label: 'disability or health',
    explanation: 'Disability and health are protected personal data and must not be used as an interview or selection criterion.',
    pattern: /\b(?:disabilit(?:y|ies)|disabled|able[-\s]?bodied|handicap(?:ped|s)?|impairments?|health|healthy|illness(?:es)?|diseases?|sick(?:ness)?|medical|mental\s+health|physical\s+health|wheelchair(?:s)?|hearing[-\s]+(?:loss|impairment|difficult(?:y|ies)|problems?)|behinderung\w*|behindert|schwerbehinderung|schwerbehindert|gesund(?:e|er|es|heit|heitsdaten|heitszustand)|gesundheitlich\w*|krankheit\w*|krank\w*|medizinisch\w*|psychisch\w*|körperlich\w*|rollstuhl\w*|hörverlust|hörbehinderung\w*|schwerhörig\w*)\b/iu,
  },
  {
    kind: 'physicalReview',
    label: 'physical or accommodation requirement requiring human review',
    explanation: 'Physical or accommodation wording may be role-dependent and requires human review before interview question generation.',
    classification: 'REVIEW',
    pattern: /\b(?:physically\s+fit|physical\s+fitness|perfect\s+(?:vision|eyesight)|workplace\s+adjustments?|(?:reasonable|workplace)\s+accommodations?|without\s+(?:reasonable\s+)?(?:workplace\s+)?(?:adjustments?|accommodations?)|no\s+(?:workplace\s+)?(?:adjustments?|accommodations?)|körperlich\s+fit|körperliche\s+fitnes|perfekte\s+sicht|sehr\s+gutes\s+sehvermögen|arbeitsplatzanpassung(?:en)?|angemessene\s+vorkehrungen|ohne\s+(?:angemessene\s+)?(?:arbeitsplatz)?anpassung(?:en)?|deutsch\s+seit\s+geburt|german\s+since\s+birth|in\s+deutschland\s+aufgewachsen|(?:grew|grown|raised)\s+up\s+in\s+germany)\b/iu,
  },
  {
    kind: 'photoAppearance',
    label: 'photo or appearance',
    explanation: 'Photos and appearance are inappropriate personal criteria and must not be requested or assessed in an interview.',
    pattern: /\b(?:photo(?:graph)?|picture|portrait|headshot|appearance|erscheinungsbild|attractive|good[- ]looking|presentable|bewerbungsfoto|bewerbungsbild|passbild|foto|lichtbild|aussehen|attraktiv|gepflegt)\b/iu,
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

/**
 * Narrow professional-domain phrases that mention disability/health only as
 * work context (for example inclusion policies or health-data systems). They
 * are removed before the disabilityHealth rule runs so the surrounding
 * wording is still screened normally for personal health/disability criteria.
 */
const DISABILITY_HEALTH_PROFESSIONAL_CONTEXTS: readonly RegExp[] = [
  /\bdisability[\s-]+inclusion(?:\s+(?:policy|policies|practice|practices|training|awareness|initiatives?|programs?|programmes?|efforts?|work|advocacy))?\b/giu,
  /\bhealth[\s-]+(?:data|information)[\s-]+(?:systems?|platforms?|applications?|pipelines?|services?|architectures?|management)\b/giu,
  /\b(?:accessible\s+)?health\s+(?:analytics(?:\s+(?:platforms?|tools?|systems?))?|dashboards?|reporting(?:\s+(?:platforms?|systems?|tools?))?)\b/giu,
  /\bbehinderung(?:en)?[-\s]?inklusion\b/giu,
  /\bbehinderten[-\s]?inklusion\b/giu,
  /\binklusion\s+von\s+(?:menschen\s+)?mit\s+behinderung(?:en)?\b/giu,
  /\bgesundheitsdaten[-\s]?(?:system\w*|plattform\w*|anwendung\w*|verarbeitung\w*|management|schnittstelle\w*)\b/giu,
  /\bsystem\w*\s+(?:für|fuer)\s+gesundheitsdaten\b/giu,
  /\bgesundheits[-\s]?(?:analysen?|plattform\w*|dashboards?|reporting\w*)\b/giu,
];

const stripProfessionalDisabilityHealthContext = (value: string): string =>
  DISABILITY_HEALTH_PROFESSIONAL_CONTEXTS.reduce(
    (remaining, pattern) => remaining.replace(pattern, ' '),
    value.normalize('NFKC'),
  );

const AGE_NEUTRAL_CLAUSES: readonly RegExp[] = [
  /^(?:no age (?:limit|restriction|barrier)(?: whatsoever)?|age is not (?:a )?(?:criterion|requirement))$/iu,
  /^(?:all ages (?:are )?welcome|applicants of all ages (?:are )?welcome)$/iu,
  /^(?:keine altersgrenze|keine altersbeschr(?:ä|ae)nkung|altersunabhängig)$/iu,
  /^(?:bewerbende(?:n)? jeden alters willkommen|alle altersgruppen willkommen)$/iu,
];

const isExplicitlyAgeNeutralNotice = (value: string): boolean => {
  const clauses = value.normalize('NFKC').trim().split(/[;,!.?]+/u).map((clause) => clause.trim()).filter(Boolean);
  return clauses.length > 0 && clauses.every((clause) => AGE_NEUTRAL_CLAUSES.some((pattern) => pattern.test(clause)));
};

const matchesSafetyRule = (rule: SafetyRule, value: string): boolean => {
  if (rule.kind === 'age') return !isExplicitlyAgeNeutralNotice(value) && rule.pattern.test(value);
  if (rule.kind === 'disabilityHealth') {
    return rule.pattern.test(stripProfessionalDisabilityHealthContext(value));
  }
  return rule.pattern.test(value);
};

const detectSensitiveRules = (requirement: HrRequirementItem): readonly SafetyRule[] => {
  const inspectedFields = [
    requirement.text,
    requirement.originalText,
    requirement.sourceText,
  ];
  return SAFETY_RULES.filter((rule) => inspectedFields.some((value) => matchesSafetyRule(rule, value)));
};

const requirementSourceText = (requirement: HrRequirementItem): string =>
  requirement.sourceText || requirement.originalText || requirement.text;

const SAFETY_LABELS: Readonly<Record<HrInterviewLanguage, Readonly<Record<string, string>>>> = {
  en: {
    age: 'age', gender: 'gender', familyStatus: 'marital/family status or pregnancy', religion: 'religion or belief',
    ethnicityNationality: 'ethnicity/nationality/origin', disabilityHealth: 'disability or health',
    physicalReview: 'physical or accommodation requirement requiring human review',
    photoAppearance: 'photo or appearance', sexualOrientation: 'sexual orientation or gender identity',
    otherSensitive: 'other sensitive personal information',
  },
  de: {
    age: 'Alter', gender: 'Geschlecht', familyStatus: 'Familienstand/Familienplanung oder Schwangerschaft', religion: 'Religion oder Weltanschauung',
    ethnicityNationality: 'ethnische Herkunft/Staatsangehörigkeit/Herkunft', disabilityHealth: 'Behinderung oder Gesundheit',
    physicalReview: 'körperliche oder arbeitsplatzbezogene Anforderung mit Prüfbedarf',
    photoAppearance: 'Foto oder Aussehen', sexualOrientation: 'sexuelle Orientierung oder Geschlechtsidentität',
    otherSensitive: 'weitere sensible personenbezogene Angaben',
  },
};

const SAFETY_EXPLANATION: Readonly<Record<HrInterviewLanguage, string>> = {
  en: 'This requirement is excluded from interview question generation because it may concern a protected or otherwise sensitive personal characteristic. Review it with the appropriate human owner; this is not legal advice.',
  de: 'Diese Anforderung wird von der Fragenerzeugung ausgeschlossen, weil sie ein geschütztes oder anderweitig sensibles persönliches Merkmal betreffen kann. Bitte mit der zuständigen Person prüfen; dies ist keine Rechtsberatung.',
};

const SAFETY_REVIEW_EXPLANATION: Readonly<Record<HrInterviewLanguage, string>> = {
  en: 'This requirement needs human review before interview question generation because its physical or accommodation wording may be role-dependent. It is excluded from automatic interview questions and agenda selection until a human owner reviews it; this is not legal advice.',
  de: 'Diese Anforderung muss vor der Fragenerzeugung menschlich geprüft werden, weil körperliche oder arbeitsplatzbezogene Formulierungen rollenabhängig sein können. Sie wird bis zur Prüfung durch eine zuständige Person von automatischen Interviewfragen und der Agenda-Auswahl ausgeschlossen; dies ist keine Rechtsberatung.',
};

const mainQuestionText = (
  category: MainQuestionCategory,
  requirementText: string,
  lang: HrInterviewLanguage,
): string => {
  if (lang === 'de') {
    switch (category) {
      case 'technical': return `Wie würden Sie ${requirementText} in dieser Rolle anwenden? Beschreiben Sie ein konkretes Beispiel und Ihre Entscheidungen.`;
      case 'professionalExperience': return `Welche konkreten Aufgaben und Ergebnisse aus Ihrer Berufserfahrung belegen ${requirementText}?`;
      case 'competency': return `Schildern Sie eine Situation, in der Sie ${requirementText} gezeigt haben. Wie sind Sie vorgegangen und was war das Ergebnis?`;
    }
  }
  switch (category) {
    case 'technical': return `How would you apply ${requirementText} in this role? Describe a practical example and the decisions you made.`;
    case 'professionalExperience': return `Which concrete responsibilities and results from your professional experience demonstrate ${requirementText}?`;
    case 'competency': return `Tell us about a situation where you demonstrated ${requirementText}. How did you act, and what was the outcome?`;
  }
};

const mainFollowUps = (
  category: MainQuestionCategory,
  requirementText: string,
  lang: HrInterviewLanguage,
): readonly string[] => {
  if (lang === 'de') {
    switch (category) {
      case 'technical': return [`Welches konkrete Beispiel zeigt Ihre Arbeit mit ${requirementText} am besten?`, 'Welche Abwägungen haben Sie getroffen und was war das Ergebnis?'];
      case 'professionalExperience': return [`Was war Ihr konkreter Beitrag im Zusammenhang mit ${requirementText}?`, 'Welches messbare Ergebnis oder welche Erkenntnis können Sie nennen?'];
      case 'competency': return [`Was haben Sie in der Situation mit ${requirementText} Schritt für Schritt getan?`, 'Wie haben Kolleg:innen reagiert und was würden Sie anders machen?'];
    }
  }
  switch (category) {
    case 'technical': return [`Which concrete example best illustrates your work with ${requirementText}?`, 'What trade-offs did you weigh, and what was the outcome?'];
    case 'professionalExperience': return [`What was your specific contribution related to ${requirementText}?`, 'Which measurable result or lesson can you share?'];
    case 'competency': return [`What did you do step by step in that situation involving ${requirementText}?`, 'How did colleagues respond, and what would you do differently?'];
  }
};

const followUpQuestionText = (
  category: MainQuestionCategory,
  requirementText: string,
  lang: HrInterviewLanguage,
): string => {
  if (lang === 'de') {
    switch (category) {
      case 'technical': return `Welche technische Entscheidung zu ${requirementText} war besonders anspruchsvoll und wie haben Sie sie überprüft?`;
      case 'professionalExperience': return `Welcher Aspekt von ${requirementText} zeigt Ihren persönlichen Beitrag am besten und was war das Ergebnis?`;
      case 'competency': return `Welche Situation zeigt ${requirementText} am besten und was haben Sie daraus gelernt?`;
    }
  }
  switch (category) {
    case 'technical': return `Which technical decision related to ${requirementText} was most demanding, and how did you validate it?`;
    case 'professionalExperience': return `Which detail of ${requirementText} best shows your personal contribution, and what was the result?`;
    case 'competency': return `Which situation best demonstrates ${requirementText}, and what did you learn from it?`;
  }
};

const buildSafetyWarning = (
  requirement: HrRequirementItem,
  rules: readonly SafetyRule[],
  lang: HrInterviewLanguage,
  classification: 'BLOCK' | 'REVIEW',
): HrInterviewSafetyWarning => {
  const labels = rules.map(({ kind }) => SAFETY_LABELS[lang][kind] ?? kind).join('; ');
  return {
    id: `interview-safety-${requirement.id}`,
    requirementId: requirement.id,
    sourceText: requirementSourceText(requirement),
    classification,
    explanation: classification === 'REVIEW'
      ? (lang === 'de'
        ? `Körperliche oder arbeitsplatzbezogene Formulierung zur menschlichen Prüfung erkannt (${labels}). ${SAFETY_REVIEW_EXPLANATION.de}`
        : `Physical or accommodation wording requiring human review detected (${labels}). ${SAFETY_REVIEW_EXPLANATION.en}`)
      : (lang === 'de'
        ? `Sensible oder diskriminierungsrelevante Formulierung erkannt (${labels}). ${SAFETY_EXPLANATION.de}`
        : `Sensitive or discriminatory wording detected (${labels}). ${SAFETY_EXPLANATION.en}`),
  };
};

const buildQuestionForRequirement = (
  requirement: HrRequirementItem,
  category: MainQuestionCategory,
  lang: HrInterviewLanguage,
): HrInterviewQuestion => {
  const sourceText = requirementSourceText(requirement);
  const requirementText = requirement.text.trim();
  return {
    id: `interview-question-${category}-${requirement.id}`,
    category,
    question: mainQuestionText(category, requirementText, lang),
    followUps: mainFollowUps(category, requirementText, lang),
    requirementId: requirement.id,
    requirementSourceText: sourceText,
  };
};

export type HrInterviewRequirementEligibility =
  | { eligible: true; classification: 'ALLOW'; humanReviewRequired: false; safetyWarning: null }
  | {
    eligible: false;
    classification: 'BLOCK' | 'REVIEW';
    humanReviewRequired: boolean;
    safetyWarning: HrInterviewSafetyWarning;
  };

/** Shared fail-closed eligibility boundary used before any question or agenda is built. */
export function assessHrInterviewRequirementEligibility(
  requirement: HrRequirementItem,
  lang: HrInterviewLanguage = 'en',
): HrInterviewRequirementEligibility {
  const rules = detectSensitiveRules(requirement);
  if (rules.length === 0) {
    return { eligible: true, classification: 'ALLOW', humanReviewRequired: false, safetyWarning: null };
  }
  const classification = rules.some((rule) => (rule.classification ?? 'BLOCK') === 'BLOCK') ? 'BLOCK' : 'REVIEW';
  return {
    eligible: false,
    classification,
    humanReviewRequired: classification === 'REVIEW',
    safetyWarning: buildSafetyWarning(requirement, rules, lang, classification),
  };
}

const buildFollowUpQuestionForRequirement = (
  requirement: HrRequirementItem,
  category: MainQuestionCategory,
  lang: HrInterviewLanguage,
): HrInterviewQuestion => {
  const sourceText = requirementSourceText(requirement);
  const requirementText = requirement.text.trim();
  return {
    id: `interview-question-followUp-${requirement.id}`,
    category: 'followUp',
    question: followUpQuestionText(category, requirementText, lang),
    followUps: [],
    requirementId: requirement.id,
    requirementSourceText: sourceText,
  };
};

const buildFallbackQuestions = (lang: HrInterviewLanguage): readonly HrInterviewQuestion[] => lang === 'de' ? [
  {
    id: 'interview-question-generic-technical', category: 'technical',
    question: 'Welche fachlichen Kenntnisse sind für diese Rolle relevant und wie würden Sie sie praktisch einsetzen?',
    followUps: ['Welches konkrete Beispiel zeigt Ihre Vorgehensweise?', 'Welche Abwägungen haben Sie getroffen und was war das Ergebnis?'],
  },
  {
    id: 'interview-question-generic-professionalExperience', category: 'professionalExperience',
    question: 'Welche Teile Ihrer Berufserfahrung sind für diese Rolle besonders relevant?',
    followUps: ['Was war Ihr konkreter Beitrag?', 'Welches messbare Ergebnis oder welche Erkenntnis können Sie nennen?'],
  },
  {
    id: 'interview-question-generic-competency', category: 'competency',
    question: 'Schildern Sie eine Situation, in der Sie mit anderen ein Problem gelöst haben. Wie sind Sie vorgegangen und was war das Ergebnis?',
    followUps: ['Was haben Sie Schritt für Schritt getan?', 'Wie haben Kolleg:innen reagiert und was würden Sie anders machen?'],
  },
  {
    id: 'interview-question-generic-followUp', category: 'followUp',
    question: 'Welchen Teil der Rolle oder der dokumentierten Anforderungen möchten Sie noch klären?', followUps: [],
  },
] : [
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

const buildAgenda = (questions: readonly HrInterviewQuestion[], lang: HrInterviewLanguage): readonly HrInterviewAgendaItem[] => {
  const intro: HrInterviewAgendaItem = {
    id: 'interview-agenda-introduction',
    title: lang === 'de' ? 'Begrüßung und Rollenüberblick' : 'Introduction and role overview',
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
      title: lang === 'de'
        ? category === 'followUp'
          ? 'Nachfragen'
          : category === 'technical'
            ? 'Fachliche Fragen'
            : category === 'professionalExperience'
              ? 'Berufserfahrung'
              : 'Kompetenzfragen'
        : category === 'followUp'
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
    title: lang === 'de' ? 'Abschluss und nächste Schritte' : 'Wrap-up and next steps',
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
export function buildHrInterviewPlan(
  inputs: HrInterviewInputs,
  lang: HrInterviewLanguage = 'en',
): HrInterviewPlan {
  const safetyWarnings: HrInterviewSafetyWarning[] = [];
  const safeRequirements: HrRequirementItem[] = [];

  for (const requirement of inputs.requirements.requirements) {
    const eligibility = assessHrInterviewRequirementEligibility(requirement, lang);
    if (!eligibility.eligible) {
      safetyWarnings.push(eligibility.safetyWarning);
    } else {
      safeRequirements.push(requirement);
    }
  }

  const mainQuestions = MAIN_CATEGORIES.flatMap((category) =>
    safeRequirements
      .filter((requirement) => QUESTION_CATEGORY_BY_REQUIREMENT[requirement.category] === category)
      .map((requirement) => buildQuestionForRequirement(requirement, category, lang)),
  );
  const followUpQuestions = MAIN_CATEGORIES.flatMap((category) =>
    safeRequirements
      .filter((requirement) => QUESTION_CATEGORY_BY_REQUIREMENT[requirement.category] === category)
      .map((requirement) => buildFollowUpQuestionForRequirement(requirement, category, lang)),
  );
  const derivedQuestions = [...mainQuestions, ...followUpQuestions];
  const questions = derivedQuestions.length > 0 ? derivedQuestions : buildFallbackQuestions(lang);

  const agenda = buildAgenda(questions, lang);
  const suggestedDurationMinutes = agenda.reduce(
    (total, item) => total + item.durationMinutes,
    0,
  );
  const title = inputs.jobDescription.title.trim();
  const roleLabel = title ? (lang === 'de' ? ` für ${title}` : ` for ${title}`) : '';
  const objective = lang === 'de'
    ? `Strukturierter Interviewleitfaden${roleLabel}: fachliche Kompetenzen, Berufserfahrung und Zusammenarbeit einheitlich anhand der dokumentierten Anforderungen besprechen, ohne persönliche Merkmale zu bewerten.`
    : `Structured interview guide${roleLabel}: explore role-related technical competencies, professional experience and collaboration competencies consistently against the documented requirements, without evaluating personal characteristics.`;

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
export function createHrInterviewExample(lang: HrInterviewLanguage = 'en'): HrInterviewInputs {
  const jobDescription: HrJobDescriptionDraft = {
    title: lang === 'de' ? 'Frontend-Entwickler:in (synthetische Demo)' : 'Frontend Developer (Synthetic Demo)',
    originalDescription: lang === 'de'
      ? 'Synthetische Demo-Stelle für barrierearme Webanwendungen mit TypeScript und React sowie Zusammenarbeit im agilen Team. Dieses Beispiel enthält keine echten Personen- oder Bewerbungsdaten.'
      : 'Synthetic demo role for a frontend developer who builds accessible web applications with TypeScript and React and collaborates in an agile team. This example contains no real person or applicant data.',
    responsibilities: lang === 'de'
      ? 'Barrierearme React-Oberflächen entwickeln und pflegen.\nMit Design- und Backend-Kolleg:innen zusammenarbeiten.\nCode prüfen und technische Entscheidungen dokumentieren.'
      : 'Build and maintain accessible React user interfaces.\nCollaborate with design and backend colleagues.\nReview code and document technical decisions.',
    requiredQualifications: lang === 'de'
      ? 'TypeScript und React\n3 Jahre Berufserfahrung in der Frontend-Entwicklung\nKommunikation und Zusammenarbeit mit bereichsübergreifenden Teams\nAbschluss in Informatik oder gleichwertige Qualifikation'
      : 'TypeScript and React\n3 years of professional experience in frontend development\nCommunication and collaboration with cross-functional teams\nBachelor degree in Computer Science or equivalent qualification',
    optionalQualifications: lang === 'de'
      ? 'Cloud-Technologien und AWS\nTeamarbeit und Kommunikation mit Beteiligten'
      : 'Cloud technologies and AWS\nTeamwork and stakeholder communication',
    employmentConditions: lang === 'de'
      ? 'Vollzeit, hybrid mit zwei Tagen mobiler Arbeit pro Woche.'
      : 'Full-time, hybrid with two remote days per week.',
    benefits: lang === 'de' ? 'Weiterbildungsbudget und Deutschlandticket.' : 'Training budget and Deutschlandticket.',
  };
  const requirements: HrRequirementsAnalysis = analyzeHrRequirements(jobDescription);
  return { jobDescription, requirements };
}
