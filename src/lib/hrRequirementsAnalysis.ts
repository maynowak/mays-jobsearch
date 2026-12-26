import type {
  HrJobDescriptionDraft,
  HrRequirementCategory,
  HrRequirementImportance,
  HrRequirementIssue,
  HrRequirementItem,
  HrRequirementsAnalysis,
} from './hrAlphaContracts';
import { toHrRequirementRows } from './hrJobDescriptionAnalysis';

const AMBIGUOUS = [
  /\b(?:excellent|strong|good) communication skills\b/iu,
  /\b(?:team player|teamfähig|teamfähigkeit)\b/iu,
  /\b(?:flexible|flexibility|flexibel|flexibilität)\b/iu,
  /\b(?:as needed|bei bedarf|gelegentlich)\b/iu,
  /\b(?:proven track record|nachgewiesene erfahrung)\b/iu,
];

const CATEGORY_PATTERNS: readonly { category: HrRequirementCategory; pattern: RegExp }[] = [
  { category: 'technicalCompetency', pattern: /\b(?:typescript|javascript|python|java|sql|aws|azure|cloud|programming|coding|software|devops|terraform|excel|sap|crm|data analysis|datenanalyse|technologie|technologies|kompetenz(?:en)?|kenntnisse)\b/iu },
  { category: 'professionalExperience', pattern: /\b(?:years?|jahre?|experience|erfahrung|berufserfahrung|track record|project management|projektmanagement)\b/iu },
  { category: 'education', pattern: /\b(?:degree|bachelor|master|phd|doctorate|diploma|abschluss|ausbildung|studium|universit(?:y|ät)|hochschule|qualification|qualifikation)\b/iu },
  { category: 'socialCompetency', pattern: /\b(?:communication|kommunikation|teamwork|team player|teamfähig(?:keit)?|collaboration|zusammenarbeit|leadership|führung|empathy|empathie|interpersonal|stakeholder)\b/iu },
];

export function classifyRequirement(text: string): HrRequirementCategory {
  return CATEGORY_PATTERNS.find(({ pattern }) => pattern.test(text))?.category ?? 'other';
}

const normalized = (value: string): string => value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase();

const NON_DISTINCTIVE = new Set([
  'and', 'or', 'with', 'the', 'for', 'from', 'this', 'that', 'years', 'year', 'experience', 'erfahrung', 'jahre', 'jahr',
  'knowledge', 'skills', 'skill', 'ability', 'kenntnisse', 'kenntnis', 'fähigkeiten', 'faehigkeiten', 'und', 'oder', 'mit', 'von', 'für', 'fuer',
]);

const meaningfulWords = (value: string): Set<string> => new Set(
  normalized(value).match(/[\p{L}\p{N}]+/gu)?.filter((word) => word.length > 2 && !NON_DISTINCTIVE.has(word)) ?? [],
);

const issue = (entry: Omit<HrRequirementIssue, 'reviewStatus'>): HrRequirementIssue => ({
  ...entry,
  reviewStatus: 'requiresReview',
});

const findRequirementIssues = (requirements: readonly HrRequirementItem[]): HrRequirementIssue[] => {
  const issues: HrRequirementIssue[] = [];
  const grouped = new Map<string, HrRequirementItem[]>();
  requirements.forEach((row) => {
    const key = normalized(row.text);
    if (key) grouped.set(key, [...(grouped.get(key) ?? []), row]);
  });
  grouped.forEach((items) => {
    if (items.length > 1) issues.push(issue({
      id: `duplicate-${items.map(({ id }) => id).join('-')}`,
      kind: 'duplicate',
      explanation: 'Exact duplicate wording detected. Confirm whether the repeated entry is intentional; this check does not merge or delete it.',
      sourceText: items.map(({ sourceText }) => sourceText).join('\n'),
      affectedRequirementIds: items.map(({ id }) => id),
      proposedCorrection: 'Review whether one repeated occurrence can be removed.',
    }));
  });

  requirements.forEach((row) => {
    if (AMBIGUOUS.some((pattern) => pattern.test(row.text))) issues.push(issue({
      id: `ambiguous-${row.id}`,
      kind: 'ambiguous',
      explanation: 'This wording is subjective or underspecified; state an observable behavior, scope, or threshold.',
      sourceText: row.sourceText,
      affectedRequirementIds: [row.id],
      proposedCorrection: 'Replace the broad phrase with a specific, observable example or criterion.',
    }));
  });

  for (let left = 0; left < requirements.length; left += 1) {
    for (let right = left + 1; right < requirements.length; right += 1) {
      const a = requirements[left];
      const b = requirements[right];
      const exact = normalized(a.text) === normalized(b.text);
      const aWords = meaningfulWords(a.text);
      const bWords = meaningfulWords(b.text);
      const shared = [...aWords].filter((word) => bWords.has(word));

      if (a.importance !== b.importance && (exact || shared.length > 0)) {
        issues.push(issue({
          id: `mandatory-optional-overlap-${a.id}-${b.id}`,
          kind: 'mandatoryOptionalOverlap',
          explanation: 'Mandatory and optional statements have exact or partial overlap. This may be intentional; a human should clarify the threshold and distinction.',
          sourceText: `${a.sourceText}\n${b.sourceText}`,
          affectedRequirementIds: [a.id, b.id],
          proposedCorrection: 'Clarify which part is required and which is a preference; do not remove either statement automatically.',
        }));
      }

      if (!exact && a.importance === b.importance && shared.length >= 2) {
        const similarity = shared.length / Math.max(1, Math.min(aWords.size, bWords.size));
        const semantic = similarity >= 0.6;
        issues.push(issue({
          id: `${semantic ? 'semantic-duplicate' : 'partial-overlap'}-${a.id}-${b.id}`,
          kind: semantic ? 'semanticDuplicate' : 'partialOverlap',
          explanation: semantic
            ? 'These requirements share several distinctive terms and may express the same expectation in different wording. This deterministic signal requires human review.'
            : 'These requirements share some distinctive terms and may overlap in scope. This deterministic signal requires human review.',
          sourceText: `${a.sourceText}\n${b.sourceText}`,
          affectedRequirementIds: [a.id, b.id],
          proposedCorrection: 'Compare the original wording and decide whether the scope is distinct, overlapping, or redundant; no edit is applied automatically.',
        }));
      }

      const aYears = Number(a.text.match(/\b(\d{1,2})\s*\+?\s*(?:years?|yrs?|jahre?)\b/iu)?.[1]);
      const bYears = Number(b.text.match(/\b(\d{1,2})\s*\+?\s*(?:years?|yrs?|jahre?)\b/iu)?.[1]);
      const sharedExperienceScope = shared.length > 0
        || (aWords.size === 0 && bWords.size === 0 && a.category === 'professionalExperience' && b.category === 'professionalExperience');
      if (a.category === 'professionalExperience' && b.category === 'professionalExperience'
        && Number.isFinite(aYears) && Number.isFinite(bYears) && aYears !== bYears && sharedExperienceScope) {
        issues.push(issue({
          id: `contradictory-experience-${a.id}-${b.id}`,
          kind: 'contradictoryExperience',
          explanation: `The stated experience durations (${aYears} and ${bYears} years) may conflict for a shared scope. This is a potential contradiction requiring human review.`,
          sourceText: `${a.sourceText}\n${b.sourceText}`,
          affectedRequirementIds: [a.id, b.id],
          proposedCorrection: 'Verify the intended experience duration and scope with the job owner; preserve both source lines until reviewed.',
        }));
      }
    }
  }
  return issues;
};

/** Local deterministic conflict signals for explicit employment conditions. */
export function findHrWorkingArrangementConflicts(draft: HrJobDescriptionDraft): HrRequirementIssue[] {
  const sourceText = draft.employmentConditions.trim();
  if (!sourceText) return [];
  const text = normalized(sourceText);
  const remoteExclusive = /\b(?:fully remote|100\s*%\s*remote|remote[- ]only|ausschließlich remote|vollständig remote|nur remote)\b/iu.test(text);
  const onSiteOnly = /\b(?:on[- ]?site only|onsite only|must be on[- ]?site every day|ausschließlich vor ort|nur vor ort|täglich vor ort|anwesenheitspflicht)\b/iu.test(text);
  const noRemote = /\b(?:no remote|no home office|kein homeoffice|keine remote[- ]arbeit|kein mobiles arbeiten)\b/iu.test(text);
  const remoteDays = /\b(?:\d+\s+(?:remote|home[- ]?office)\s+days?|(?:remote|home[- ]?office)\s+\d+\s+days?|\d+\s+tage?\s+(?:remote|homeoffice|mobiles arbeiten))\b/iu.test(text);
  const fullAndPartTime = /\b(?:full[- ]time|vollzeit)\b/iu.test(text) && /\b(?:part[- ]time|teilzeit)\b/iu.test(text);
  if (!((remoteExclusive && onSiteOnly) || (noRemote && remoteDays) || fullAndPartTime)) return [];
  return [issue({
    id: 'employment-conditions-potential-conflict',
    kind: 'contradictoryWorkingArrangement',
    explanation: 'Employment conditions contain explicit terms that may conflict (for example exclusive remote/on-site or full-time/part-time wording). The check is a potential issue, not a legal conclusion.',
    sourceText,
    affectedRequirementIds: [],
    proposedCorrection: 'Ask the job owner to clarify the intended working arrangement; retain the original wording until a person confirms a correction.',
  })];
}

export function analyzeHrRequirements(draft: HrJobDescriptionDraft): HrRequirementsAnalysis {
  const requirements = toHrRequirementRows(draft).map((row) => ({
    ...row,
    category: classifyRequirement(row.text),
  }));
  return { requirements, issues: findRequirementIssues(requirements) };
}

export function updateHrRequirement(
  analysis: HrRequirementsAnalysis,
  id: string,
  changes: Partial<Pick<HrRequirementItem, 'text' | 'category' | 'importance'>>,
): HrRequirementsAnalysis {
  const requirements = analysis.requirements.map((item) => item.id === id ? { ...item, ...changes } : item);
  return { ...analysis, requirements, issues: findRequirementIssues(requirements) };
}

/** Record an explicit human review acknowledgement without deciding the issue. */
export function setHrRequirementIssueReviewStatus(
  analysis: HrRequirementsAnalysis,
  issueId: string,
  reviewStatus: HrRequirementIssue['reviewStatus'],
): HrRequirementsAnalysis {
  if (!analysis.issues.some((item) => item.id === issueId)) return analysis;
  return {
    ...analysis,
    issues: analysis.issues.map((item) => item.id === issueId ? { ...item, reviewStatus } : item),
  };
}

export type HrRequirementCorrection =
  | { kind: 'removeDuplicate'; requirementId: string }
  | { kind: 'replaceText'; requirementId: string; replacementText: string };

export function applyHrRequirementCorrection(
  analysis: HrRequirementsAnalysis,
  issueId: string,
  correction: HrRequirementCorrection | null,
): HrRequirementsAnalysis {
  if (!correction) return analysis;
  const issue = analysis.issues.find(({ id }) => id === issueId);
  if (!issue || !issue.affectedRequirementIds.includes(correction.requirementId)) return analysis;
  if (correction.kind === 'removeDuplicate' && issue.kind !== 'duplicate') return analysis;
  if (correction.kind === 'replaceText' && (issue.kind !== 'ambiguous' || !correction.replacementText.trim())) return analysis;

  const requirements = correction.kind === 'removeDuplicate'
    ? analysis.requirements.filter(({ id }) => id !== correction.requirementId)
    : analysis.requirements.map((item) => item.id === correction.requirementId
      ? { ...item, text: correction.replacementText.trim() }
      : item);
  return {
    ...analysis,
    requirements,
    issues: findRequirementIssues(requirements),
  };
}

export type { HrRequirementCategory, HrRequirementImportance };
