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

const findRequirementIssues = (requirements: readonly HrRequirementItem[]): HrRequirementIssue[] => {
  const issues: HrRequirementIssue[] = [];
  const grouped = new Map<string, HrRequirementItem[]>();
  requirements.forEach((row) => {
    const key = normalized(row.text);
    if (key) grouped.set(key, [...(grouped.get(key) ?? []), row]);
  });
  grouped.forEach((items) => {
    if (items.length > 1) issues.push({
      id: `duplicate-${items.map(({ id }) => id).join('-')}`,
      kind: 'duplicate',
      explanation: 'This requirement appears more than once. Confirm whether the repeated entry is intentional.',
      sourceText: items.map(({ sourceText }) => sourceText).join('\n'),
      affectedRequirementIds: items.map(({ id }) => id),
      proposedCorrection: 'Review whether one repeated occurrence can be removed.',
    });
  });

  requirements.forEach((row) => {
    if (AMBIGUOUS.some((pattern) => pattern.test(row.text))) issues.push({
      id: `ambiguous-${row.id}`,
      kind: 'ambiguous',
      explanation: 'This wording is subjective or underspecified; state an observable behavior, scope, or threshold.',
      sourceText: row.sourceText,
      affectedRequirementIds: [row.id],
      proposedCorrection: 'Replace the broad phrase with a specific, observable example or criterion.',
    });
  });

  for (let left = 0; left < requirements.length; left += 1) {
    for (let right = left + 1; right < requirements.length; right += 1) {
      const a = requirements[left];
      const b = requirements[right];
      if (a.importance === b.importance || normalized(a.text) === normalized(b.text)) continue;
      const shared = normalized(a.text).split(/\W+/u).filter((word) => word.length > 3 && normalized(b.text).includes(word));
      if (shared.length === 0) continue;
      issues.push({
        id: `potential-contradiction-${a.id}-${b.id}`,
        kind: 'potentialContradiction',
        explanation: 'These mandatory and optional statements may overlap or conflict; this is only a potential issue and needs human review.',
        sourceText: `${a.sourceText}\n${b.sourceText}`,
        affectedRequirementIds: [a.id, b.id],
        proposedCorrection: 'Clarify the distinction between the mandatory threshold and the optional preference.',
      });
    }
  }
  return issues;
};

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
