import type { HrJobDescriptionDraft } from './hrAlphaContracts';
import type { HrWorkDimensionFinding, HrWorkDimensionId } from './hrExpansionContracts';
import { normalizeDescriptionText } from './jobDescriptionReview';

type SourceField = 'originalDescription' | 'responsibilities' | 'employmentConditions' | 'benefits';

interface DimensionRule {
  dimension: HrWorkDimensionId;
  label: string;
  topic: string;
  fields: readonly SourceField[];
  detailed: readonly RegExp[];
  vague: readonly RegExp[];
  bare: readonly RegExp[];
  missingSuggestion: string;
  ambiguousSuggestion: string;
}

const FIELD_LABELS: Record<SourceField, string> = {
  originalDescription: 'original description',
  responsibilities: 'responsibilities',
  employmentConditions: 'employment conditions',
  benefits: 'benefits',
};

const CHECKED_FIELDS = 'original description, responsibilities, employment conditions, and benefits';

const RULES: readonly DimensionRule[] = [
  {
    dimension: 'workingTime',
    label: 'Working time',
    topic: 'working time',
    fields: ['employmentConditions', 'originalDescription', 'responsibilities'],
    detailed: [
      /\b(?:vollzeit|teilzeit|full[- ]?time|part[- ]?time|geringfügig\w*|minijob|werkstudent\w*|working\s+student|studentische\w*\s+aushilfe)\b/iu,
      /\b\d{1,2}(?:[.,]\d)?\s*(?:hours?|hrs?|stunden|std\.?)\s*(?:per\s+week|weekly|pro\s+woche|woche|\/\s*woche|\/\s*week)?\b/iu,
      /\b(?:schichtarbeit|wechselnde\s+schichten|schichtsystem|frühschicht|spätschicht|nachtschicht|schichtdienst|shift\s+work|rotating\s+shifts?|on[- ]call|rufbereitschaft|bereitschaftsdienst)\b/iu,
      /\b(?:wochenarbeitszeit\s*(?:von|:)?\s*\d{1,2}|\d{1,2}\s*[-–]\s*\d{1,2}\s*(?:hours?|stunden|std\.?))\b/iu,
    ],
    vague: [
      /\b(?:flexible\w*\s+(?:working\s+)?(?:hours?|times?|schedules?|arbeitszeiten?|arbeitszeit)|arbeitszeit\w*\s+(?:nach\s+absprache|flexibel)|working\s+hours?\s+(?:flexible|as\s+agreed|by\s+arrangement)|(?:hours?|arbeitszeit\w*)\s+(?:nach\s+absprache|as\s+needed|as\s+agreed|je\s+nach\s+bedarf|bei\s+bedarf|variieren|varies))\b/iu,
    ],
    bare: [/\b(?:arbeitszeit\w*|working\s+hours?|wochenstunden?|workload)\b/iu],
    missingSuggestion: 'Ask the hiring team to confirm the contracted working time (for example full-time or part-time, weekly hours, and shift or on-call expectations). Add only facts they confirm.',
    ambiguousSuggestion: 'Ask which working-time model and weekly hours apply in writing, then replace the vague wording with the confirmed details.',
  },
  {
    dimension: 'remoteHybrid',
    label: 'Remote/hybrid work',
    topic: 'remote, hybrid, or on-site arrangements',
    fields: ['employmentConditions', 'originalDescription', 'responsibilities'],
    detailed: [
      /\b\d+\s*(?:days?|tage?|x)\s*(?:per\s+week|pro\s+woche|\/\s*woche|\/\s*week|weekly)?\s*(?:remote|home\s*office|homeoffice|on[- ]?site|vor\s+ort|im\s+büro|in\s+the\s+office|office|büro)\b/iu,
      /\b(?:remote|home\s*office|homeoffice|on[- ]?site|vor\s+ort|office\s+days?|bürotage?)\s*[:–-]?\s*\d+\s*(?:days?|tage?)\b/iu,
      /\b(?:fully\s+remote|100\s*%\s*remote|vollständig\s+remote|remote\s*100\s*%|remote[- ]only|dauerhaft\s+remote|komplett\s+remote)\b/iu,
      /\b(?:kein|keine|ohne)\s+(?:remote|home\s*office|homeoffice|mobiles\s+arbeiten)\b|\bno\s+remote\b/iu,
      /\b(?:remote|home\s*office|homeoffice|vor\s+ort)\s*:\s*(?:ja|nein|yes|no|vollständig|fully|100\s*%?)\b/iu,
    ],
    vague: [
      /\b(?:remote\s+(?:possible|möglich|nach\s+absprache|flexible|optional|teilweise|depending|gelegentlich)|(?:home\s*office|homeoffice|mobiles?\s+arbeiten|vor\s+ort|präsenz|on[- ]?site)\s+(?:possible|möglich|nach\s+absprache|optional|flexible|teilweise|gelegentlich|variiert|varies|nach\s+bedarf)|teilweise\s+(?:remote|home\s*office|homeoffice|mobil)|gelegentlich\s+(?:remote|home\s*office|homeoffice|vor\s+ort)|nach\s+absprache\s+(?:remote|home\s*office|homeoffice|vor\s+ort)|hybrid\w*|remote\s+or\s+(?:hybrid|on[- ]?site|office)|hybrid\s+or\s+remote)\b/iu,
    ],
    bare: [/\b(?:remote|home\s*office|homeoffice|mobiles?\s+arbeiten|mobiles?\s+arbeit|telearbeit|telework|on[- ]?site|onsite|vor\s+ort|präsenz\w*|bürotage?)\b/iu],
    missingSuggestion: 'Ask the hiring team to confirm the agreed workplace setup (remote, hybrid, or on-site) including the number of on-site or remote days. Add only verified details.',
    ambiguousSuggestion: 'Ask how many days per week are remote, on-site, or flexible in writing, then replace the vague wording with the confirmed arrangement.',
  },
  {
    dimension: 'flexibility',
    label: 'Flexibility',
    topic: 'flexible working arrangements',
    fields: ['employmentConditions', 'originalDescription'],
    detailed: [
      /\b(?:gleitzeit|gleitende\w*\s+arbeitszeit|flexitime|flexi[- ]?time|vertrauensarbeitszeit|trust[- ]based\s+(?:working\s+)?hours?|kernarbeitszeit|kernzeit|core\s+hours?|sabbatical|sabattical|altersteilzeit|zeitkonto|working\s+time\s+account|langzeitkonto)\b/iu,
      /\b(?:flexible\w*\s+arbeitszeit\w*\s*(?:mit|mit\s+fester|und)\s*(?:kernzeit|kernarbeitszeit)|flexible\s+(?:working\s+)?hours?\s+with\s+core\s+hours?)\b/iu,
    ],
    vague: [
      /\b(?:flexible\w*|flexibilität|flexibility|familienfreundlich\w*|family[- ]friendly|work[- ]life[- ]balance|vereinbarkeit\s+(?:von\s+)?(?:familie|beruf)|individuell\w*\s+(?:vereinbar|gestaltbar))\b/iu,
    ],
    bare: [],
    missingSuggestion: 'Ask the hiring team to confirm whether flexible working time exists (for example flexitime with core hours or fixed hours). Add only confirmed facts.',
    ambiguousSuggestion: 'Ask what exactly is flexible (hours, location, or scheduling) and whether core hours apply; replace vague wording only with confirmed specifics.',
  },
  {
    dimension: 'professionalDevelopment',
    label: 'Professional development',
    topic: 'professional-development options',
    fields: ['benefits', 'employmentConditions', 'originalDescription', 'responsibilities'],
    detailed: [
      /\b(?:weiterbildungsbudget|entwicklungsbudget|bildungsbudget|learning\s+budget|training\s+budget|development\s+budget|conference\s+budget|schulungsbudget|fortbildungsbudget|bildungsurlaub|weiterbildungsurlaub|zertifizierung\w*|certification\w*|coaching\s*(?:program|programm)?|mentoring\s*(?:program|programm)?|karrierepfad|karriereplan|career\s+(?:path|ladder|plan)|entwicklungsplan|individual\s+development\s+plan|weiterbildung\s+(?:in\s+höhe\s+von\s+)?\d|\d+\s*(?:€|eur|euro|days?|tage?)\s*(?:pro\s+jahr|per\s+year|\/\s*year|yearly|jährlich|für\s+weiterbildung|for\s+training))\b/iu,
    ],
    vague: [
      /\b(?:entwicklungsmöglichkeiten?|weiterentwicklung|weiterbildung\s+(?:wird\s+)?(?:gefördert|möglich|angeboten|unterstützt|individuell|nach\s+absprache)|fortbildung\s+(?:wird\s+)?(?:gefördert|möglich|angeboten)|training\s+(?:is\s+)?(?:offered|available|supported|possible)|development\s+(?:opportunities|opportunity|possibilities)|career\s+opportunit(?:y|ies)|karrierechancen|persönliche\w*\s+entwicklung|personal\s+development|wachstumsmöglichkeiten|growth\s+opportunit(?:y|ies)|individuelle\w*\s+(?:weiterbildung|entwicklung))\b/iu,
    ],
    bare: [/\b(?:training|trainings|weiterbildung\w*|fortbildung\w*|schulung\w*|kurs\w*|coaching|mentoring|zertifizierung\w*|certification\w*|professional\s+development|learning\s+and\s+development|l&d)\b/iu],
    missingSuggestion: 'Ask the hiring team which professional-development options are actually offered and under what conditions. Add only verified details.',
    ambiguousSuggestion: 'Ask which development measures, budget, or conditions are confirmed; replace generic wording with verified details only.',
  },
  {
    dimension: 'benefits',
    label: 'Benefits',
    topic: 'benefits',
    fields: ['benefits', 'employmentConditions', 'originalDescription'],
    detailed: [
      /\b(?:übertarifliche\w*\s+vergütung|bonus|prämie|provision|13(?:\.| )?(?:gehalt|monatsgehalt)|weihnachtsgeld|urlaubsgeld|betriebliche\s+altersvorsorge|bav|pensions?\s+(?:scheme|plan)|betriebsrente|deutschlandticket|jobticket|job\s+ticket|bahncard|firmenwagen|company\s+car|kindergarten|kita|kinderbetreuung|childcare|betriebsrestaurant|canteen|kantine|essenszuschuss|meal\s+(?:voucher|allowance)|health\s+insurance|kranken(?:zusatz)?versicherung|zusatzversicherung|gym|fitness(?:studio)?|urban\s+sports|hansefit|ego\s+fit|mobility\s+allowance|mobilitätszuschuss|homeoffice\s+ausstattung|home\s+office\s+equipment|diensthandy|phone\s+allowance|sonderzahlung|vermögenswirksame\s+leistungen|\bvl\b|aktienoptionen|stock\s+options?|esop|employee\s+discount|mitarbeit\w*rabatt|staff\s+discount)\b/iu,
    ],
    vague: [
      /\b(?:benefits?|perks?|extras|sozialleistungen|zusatzleistungen|attraktive\w*\s+(?:vergütung|bezahlung|zusatzleistungen|leistungen|paket)|competitive\s+(?:salary|compensation|benefits?|package)|market[- ](?:rate|oriented)\s+(?:salary|compensation)|leistungsgerecht\w*\s+vergütung|gute\s+(?:bezahlung|vergütung)|vergütung\s+(?:nach\s+absprache|attraktiv|leistungsgerecht)|salary\s+(?:depending|competitive|as\s+agreed|negotiable)|verschiedene\s+benefits|weitere\s+benefits|tolle\s+benefits|and\s+more\s+benefits|wellbeing\s+program|gesundheit\s+und\s+wohlbefinden|sonstige\s+leistungen|attraktives\s+gesamtpaket|attractive\s+package)\b/iu,
    ],
    bare: [],
    missingSuggestion: 'Ask the hiring team which benefits are contractually provided. Do not assume any benefit; add only confirmed details.',
    ambiguousSuggestion: 'Ask which concrete benefits are confirmed; replace generic wording with verified benefits only.',
  },
  {
    dimension: 'roleTransparency',
    label: 'Role transparency',
    topic: 'role scope and reporting lines',
    fields: ['responsibilities', 'originalDescription'],
    detailed: [
      /\b(?:berichtet\s+an|reports?\s+to|disziplinarische\w*\s+verantwortung|fachliche\w*\s+leitung|teamleitung|teamgröße\s*(?:von|:)?\s*\d+|\d+\s*(?:mitarbeitende|mitarbeiter\w*|personen|kolleg\w*|people)\s*(?:im\s+team|in\s+your\s+team|team)?|verantwortlich\s+für|zuständig\s+für|verantwortet\s+die|accountable\s+for|responsible\s+for|owns?\s+the\s+(?:development|design|delivery|management)|entscheidungsbefugnis\w*|decision\s+(?:authority|rights?)|budgetverantwortung|budget\s+responsibility|schnittstellen\w*|stakeholder\w*|hauptaufgaben|kernaufgaben|schwerpunkt\w*|klare\w*\s+aufgaben|clear\w*\s+responsibilit\w*|defined\s+scope|konkrete\w*\s+aufgaben)\b/iu,
    ],
    vague: [
      /\b(?:vielfältige\w*\s+aufgaben|abwechslungsreiche\w*\s+aufgaben|diverse\s+(?:tasks|responsibilities|duties)|varied\s+(?:tasks|responsibilities)|allgemeine\w*\s+aufgaben|general\s+(?:assistance|support)|hands[- ]on|ganzheitlich\w*|end[- ]to[- ]end|alles\s+rund\s+um|weitere\w*\s+aufgaben\s+nach\s+bedarf|je\s+nach\s+bedarf|und\s+weitere|sonstige\w*\s+aufgaben|other\s+duties\s+as\s+assigned|wird\s+noch\s+definiert|nähere\s+details\s+im\s+gespräch|details\s+in\s+the\s+interview|tbd|to\s+be\s+defined|verschiedene\w*\s+aufgaben)\b/iu,
    ],
    bare: [/\b(?:aufgaben|responsibilities|tätigkeiten|duties|role|rolle|reporting)\b/iu],
    missingSuggestion: 'Ask the hiring team who the role reports to, its main responsibilities, and decision scope. Add only confirmed information.',
    ambiguousSuggestion: 'Ask for concrete duties, reporting line, and scope; replace generic wording only with confirmed details.',
  },
  {
    dimension: 'responsibilityAutonomy',
    label: 'Responsibility and autonomy',
    topic: 'decision scope and autonomy',
    fields: ['responsibilities', 'originalDescription', 'employmentConditions'],
    detailed: [
      /\b(?:eigenverantwortlich\w*|eigenständig\w*|selbstständig\w*|selbständig\w*|entscheidungsfreiheit|entscheidungsbefugnis\s+(?:für|bis)|weisungsfrei\w*|ohne\s+weisungsbefugnis|budget\s+bis\s+zu\s+\d|bis\s+zu\s+\d[\d.,]*\s*(?:€|eur|euro|k)\b|approval\s+authority|delegated\s+authority|ownership\s+of\s+the|verantwortet\s+das\s+budget|budgetverantwortung\s+bis)\b/iu,
    ],
    vague: [
      /\b(?:eigenverantwortung|selbständigkeit|selbstständigkeit|autonom\w*|autonomy|gestaltungsspielraum|gestaltungsfreiheit|freiraum\w*|große\w*\s+freiräume|viel\s+freiraum|self[- ]directed|independent\s+work|independence|decision[- ]making|mitgestalten|gestalten\s+sie\s+mit|kreative\w*\s+freiheit|freedom\s+to|latitude|discretion)\b/iu,
    ],
    bare: [/\b(?:verantwortung|responsibility|ownership)\b/iu],
    missingSuggestion: 'Ask the hiring team which decisions and responsibilities the role holds and where approval is required. Add only confirmed facts.',
    ambiguousSuggestion: 'Ask which decisions the role can make independently and which approvals are required; replace vague wording with confirmed facts only.',
  },
  {
    dimension: 'collaborationCulture',
    label: 'Collaboration and culture',
    topic: 'collaboration and team culture',
    fields: ['responsibilities', 'originalDescription', 'employmentConditions'],
    detailed: [
      /\b(?:team\s+(?:of|von|mit)\s+\d+|\d+[- ](?:person|köpfig\w*|mitglieder)\s+team|teamgröße\s*(?:von|:)?\s*\d+|interdisziplinär\w*|cross[- ]functional\w*|agile\w*\s+(?:sprints?|teams?|ceremon\w*|entwicklung)|scrum\w*|kanban\w*|code\s+reviews?|pair\s+programming|weekly\s+(?:team\s+)?(?:syncs?|meetings?|1:1|one[- ]on[- ]one)|wöchentliche\w*\s+(?:team[- ]?)?(?:syncs?|meetings?|austausch|1:1)|1:1\w*|feedbackkultur|feedback\s+culture|feedbackgespräch\w*|du[- ]?kultur|flache\w*\s+hierarch\w*|flat\s+hierarch\w*|divers\w*\s+team|international\w*\s+team|remote[- ]first\s+team|asynchron\w*\s+(?:zusammenarbeit|kommunikation)|asynchronous\s+(?:collaboration|communication)|dokumentationskultur|ownership[- ]culture|retrospektive\w*|retrospectives?|zusammenarbeit\s+mit\s+(?:dem|der|den)\s+\w+[- ]?(?:team|abteilung)|collaborat\w+\s+with\s+(?:the\s+)?\w+\s+team)\b/iu,
    ],
    vague: [
      /\b(?:teamgeist|teamfähig\w*|teamfähigkeit|team\s+player|teamplayer|teamwork|kollegial\w*|offene\w*\s+(?:kommunikation|kultur)|open\s+(?:communication|culture)|dynamisch\w*\s+(?:team|umfeld|environment)|dynamic\s+(?:team|environment)|startup[- ](?:mentalität|mentality)|agil\w*|agile\w*\s+(?:zusammenarbeit|environment|umfeld|culture)|familienähnlich\w*|work\s+hard\s+play\s+hard|junges\s+team|young\s+team|innovativ\w*\s+kultur|innovative\s+culture|wertschätzend\w*\s+kultur|wertschätzung|appreciative\s+culture|positive\s+kultur|gute\s+arbeitsatmosphäre|great\s+(?:team\s+)?(?:atmosphere|culture)|tolle\w*\s+team|zusammenarbeit\s+auf\s+augenhöhe)\b/iu,
    ],
    bare: [/\b(?:team|teams|zusammenarbeit|collaboration|kommunikation)\b/iu],
    missingSuggestion: 'Ask the hiring team how the team collaborates (meetings, communication, team size, feedback practices). Add only verified details.',
    ambiguousSuggestion: 'Ask for concrete collaboration practices (team size, meeting cadence, communication); replace generic wording only with confirmed details.',
  },
];

const findFirstMatch = (
  text: string,
  patterns: readonly RegExp[],
): { index: number; length: number } | null => {
  let best: { index: number; length: number } | null = null;
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match && (best === null || match.index < best.index)) {
      best = { index: match.index, length: match[0].length };
    }
  }
  return best;
};

const isSentenceBoundary = (text: string, index: number): boolean => {
  if (!/[.!?]/u.test(text[index] ?? '')) return false;
  const next = text[index + 1];
  return next === undefined || /\s/u.test(next);
};

const excerptFor = (text: string, index: number, length: number): string => {
  const lineStart = text.lastIndexOf('\n', Math.max(0, index - 1)) + 1;
  const nextLineBreak = text.indexOf('\n', index + length);
  const lineEnd = nextLineBreak === -1 ? text.length : nextLineBreak;
  const line = text.slice(lineStart, lineEnd);
  const localIndex = index - lineStart;
  let start = 0;
  for (let cursor = localIndex - 1; cursor >= 0; cursor -= 1) {
    if (isSentenceBoundary(line, cursor)) {
      start = cursor + 1;
      break;
    }
  }
  let end = line.length;
  for (let cursor = localIndex + length; cursor < line.length; cursor += 1) {
    if (isSentenceBoundary(line, cursor)) {
      end = cursor + 1;
      break;
    }
  }
  return line.slice(start, end).trim();
};

const missingFinding = (rule: DimensionRule): HrWorkDimensionFinding => ({
  dimension: rule.dimension,
  status: 'missing',
  sourceText: '',
  explanation: `No ${rule.topic} information was found in the checked fields (${CHECKED_FIELDS}).`,
  suggestion: rule.missingSuggestion,
});

const mentionedFinding = (
  rule: DimensionRule,
  field: SourceField,
  sourceText: string,
): HrWorkDimensionFinding => ({
  dimension: rule.dimension,
  status: 'mentioned',
  sourceText,
  explanation: `${rule.label} is mentioned in the ${FIELD_LABELS[field]} using the referenced source wording.`,
  suggestion: `Confirm that the mentioned ${rule.topic} wording matches the actual role and is complete; add or change only verified details.`,
});

const ambiguousFinding = (
  rule: DimensionRule,
  field: SourceField,
  sourceText: string,
  phrase: string,
): HrWorkDimensionFinding => ({
  dimension: rule.dimension,
  status: 'ambiguous',
  sourceText,
  explanation: `The ${FIELD_LABELS[field]} uses the vague wording “${phrase}” without concrete ${rule.topic} details.`,
  suggestion: rule.ambiguousSuggestion,
});

const analyzeRule = (draft: HrJobDescriptionDraft, rule: DimensionRule): HrWorkDimensionFinding => {
  let ambiguousCandidate: { field: SourceField; excerpt: string; phrase: string } | null = null;
  let bareCandidate: { field: SourceField; excerpt: string } | null = null;

  for (const field of rule.fields) {
    const text = normalizeDescriptionText(draft[field]);
    if (!text) continue;

    const detailed = findFirstMatch(text, rule.detailed);
    if (detailed) {
      return mentionedFinding(rule, field, excerptFor(text, detailed.index, detailed.length));
    }

    if (!ambiguousCandidate) {
      const vague = findFirstMatch(text, rule.vague);
      if (vague) {
        ambiguousCandidate = {
          field,
          excerpt: excerptFor(text, vague.index, vague.length),
          phrase: text.slice(vague.index, vague.index + vague.length),
        };
      }
    }

    if (!bareCandidate) {
      const bare = findFirstMatch(text, rule.bare);
      if (bare) {
        bareCandidate = {
          field,
          excerpt: excerptFor(text, bare.index, bare.length),
        };
      }
    }
  }

  if (ambiguousCandidate) {
    return ambiguousFinding(
      rule,
      ambiguousCandidate.field,
      ambiguousCandidate.excerpt,
      ambiguousCandidate.phrase,
    );
  }
  if (bareCandidate) {
    return mentionedFinding(rule, bareCandidate.field, bareCandidate.excerpt);
  }
  return missingFinding(rule);
};

/**
 * Deterministic, local review of eight new-work dimensions against the current
 * job-description draft. It never rewrites text, calls a service, or asserts
 * employer facts that are not present in the draft.
 */
export function analyzeHrWorkDimensions(
  draft: HrJobDescriptionDraft,
): readonly HrWorkDimensionFinding[] {
  return RULES.map((rule) => analyzeRule(draft, rule));
}
