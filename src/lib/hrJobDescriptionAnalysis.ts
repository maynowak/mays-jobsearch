import type {
  HrJobDescriptionAssessment,
  HrJobDescriptionDraft,
  HrJobDescriptionField,
  HrJobDescriptionSuggestion,
  HrRequirementItem,
} from './hrAlphaContracts';
import {
  evaluateDescription,
  normalizeDescriptionText,
} from './jobDescriptionReview';

const FIELDS: readonly HrJobDescriptionField[] = [
  'originalDescription',
  'responsibilities',
  'requiredQualifications',
  'optionalQualifications',
  'employmentConditions',
  'benefits',
];

const AMBIGUOUS = [
  { pattern: /\b(flexible|flexibility|flexibel|flexibilität)\b/giu, explanation: 'Specify what is flexible, such as working hours, location, or scheduling.' },
  { pattern: /\b(team player|teamfähig|teamfähigkeit)\b/giu, explanation: 'Replace this broad trait with an observable collaboration behavior.' },
  { pattern: /\b(competitive salary|attraktive vergütung|leistungsgerecht)\b/giu, explanation: 'Give a salary range or explain the compensation criteria.' },
  { pattern: /\b(as needed|bei bedarf|gelegentlich)\b/giu, explanation: 'Clarify frequency, scope, or expected availability.' },
  { pattern: /\b(dynamic environment|dynamisches umfeld|hands-on)\b/giu, explanation: 'Describe the concrete work conditions or responsibilities.' },
];

const labelFor = (field: HrJobDescriptionField): string => ({
  originalDescription: 'original description',
  responsibilities: 'responsibilities',
  requiredQualifications: 'required qualifications',
  optionalQualifications: 'optional qualifications',
  employmentConditions: 'employment conditions',
  benefits: 'benefits',
})[field];

export function analyzeHrJobDescription(draft: HrJobDescriptionDraft): HrJobDescriptionAssessment {
  const missingFields = FIELDS.filter((field) => !normalizeDescriptionText(draft[field]));
  const ambiguousPhrases: HrJobDescriptionAssessment['ambiguousPhrases'][number][] = [];
  const suggestions: HrJobDescriptionSuggestion[] = [];
  for (const field of FIELDS) {
    const sourceText = normalizeDescriptionText(draft[field]);
    if (!sourceText) {
      suggestions.push({ id: `complete-${field}`, field, kind: 'completeness', explanation: `Add concrete ${labelFor(field)}.`, sourceText: '', proposedText: '' });
      continue;
    }
    for (const { pattern, explanation } of AMBIGUOUS) {
      pattern.lastIndex = 0;
      for (const match of sourceText.matchAll(pattern)) {
        const phrase = match[0];
        ambiguousPhrases.push({ phrase, sourceText, explanation });
        suggestions.push({ id: `clarify-${field}-${suggestions.length}`, field, kind: 'ambiguous-wording', explanation, sourceText: phrase, proposedText: '' });
      }
    }
    const evaluation = evaluateDescription(sourceText);
    const lines = sourceText.split(/\n+/u).map((line) => line.trim()).filter(Boolean);
    if (new Set(lines.map((line) => line.toLocaleLowerCase())).size < lines.length) {
      suggestions.push({ id: `duplicate-${field}`, field, kind: 'clarity', explanation: 'A line is repeated; verify whether the duplicate is intentional.', sourceText, proposedText: '', });
    }
    if (evaluation.repetitive) {
      suggestions.push({ id: `dedupe-${field}`, field, kind: 'clarity', explanation: 'Review repeated wording and retain each distinct point once.', sourceText, proposedText: '' });
    }
  }
  const completenessPercent = Math.round(((FIELDS.length - missingFields.length) / FIELDS.length) * 100);
  return { completenessPercent, missingFields, ambiguousPhrases, suggestions };
}

/** A deliberately minimal source-linked adapter for WS-C; text is never rewritten. */
export function toHrRequirementRows(draft: HrJobDescriptionDraft): readonly HrRequirementItem[] {
  const rows: HrRequirementItem[] = [];
  for (const [sourceField, importance] of [
    ['requiredQualifications', 'mandatory'],
    ['optionalQualifications', 'optional'],
  ] as const) {
    const sourceText = normalizeDescriptionText(draft[sourceField]);
    sourceText.split(/\n+/u).map((line) => line.replace(/^\s*(?:[-•*]|\d+[.)])\s*/u, '').trim()).filter(Boolean)
      .forEach((text, index) => rows.push({
        id: `${sourceField}-${index + 1}`,
        text,
        originalText: text,
        category: 'other',
        importance,
        sourceField,
        sourceText: text,
      }));
  }
  return rows;
}
