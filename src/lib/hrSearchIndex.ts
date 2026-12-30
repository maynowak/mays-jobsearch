import type { HrNavigationSectionId } from './hrNavigation';
import type {
  HrDemoSnapshot,
  HrJobDescriptionDraft,
  HrJobDescriptionField,
  HrProcessDraft,
} from './hrAlphaContracts';
import type {
  HrCommunicationTemplateId,
} from './hrExpansionContracts';
import type {
  HrCommunicationWorkspaceSnapshot,
  HrProcessWorkspaceSnapshot,
} from './hrWorkspaceData';
import { analyzeHrJobDescription } from './hrJobDescriptionAnalysis';
import { analyzeHrRequirements, findHrWorkingArrangementConflicts } from './hrRequirementsAnalysis';
import { analyzeHrWorkDimensions } from './hrWorkIntelligence';
import { assessHrInterviewRequirementEligibility, buildHrInterviewPlan } from './hrInterviewAssistant';
import { analyzeHrProcess } from './hrProcessAnalysis';
import { analyzeHrProcessRedundancy } from './hrProcessRedundancy';
import { analyzeHrApprovalWorkflow } from './hrApprovalWorkflow';
import { analyzeHrDeadlines } from './hrDeadlineIntelligence';
import { buildHrBureaucracyDashboardModel } from './hrBureaucracyDashboard';

export type HrSearchArea =
  | 'overview'
  | 'jobDescription'
  | 'newWork'
  | 'requirements'
  | 'interview'
  | 'process'
  | 'redundancy'
  | 'approval'
  | 'deadline'
  | 'bureaucracy'
  | 'communication';

export const HR_SEARCH_AREAS: readonly HrSearchArea[] = [
  'overview',
  'jobDescription',
  'newWork',
  'requirements',
  'interview',
  'process',
  'redundancy',
  'approval',
  'deadline',
  'bureaucracy',
  'communication',
];

export const HR_SEARCH_AREA_LABEL_KEYS: Readonly<Record<HrSearchArea, string>> = {
  overview: 'hrSearch.area.overview',
  jobDescription: 'hrSearch.area.jobDescription',
  newWork: 'hrSearch.area.newWork',
  requirements: 'hrSearch.area.requirements',
  interview: 'hrSearch.area.interview',
  process: 'hrSearch.area.process',
  redundancy: 'hrSearch.area.redundancy',
  approval: 'hrSearch.area.approval',
  deadline: 'hrSearch.area.deadline',
  bureaucracy: 'hrSearch.area.bureaucracy',
  communication: 'hrSearch.area.communication',
};

export type HrSearchSafetyClassification = 'BLOCK' | 'REVIEW' | 'ALLOW';
export type HrSearchSafetyFilter = 'all' | HrSearchSafetyClassification;
export type HrSearchAreaFilter = 'all' | HrSearchArea;

export type HrSearchTranslate = (
  key: string,
  values?: Record<string, string | number>,
) => string;

export interface HrSearchNavigationTarget {
  section: HrNavigationSectionId;
  anchor: string;
  quickTargetId?: string;
  disclosureId?: string;
  tabId?: string;
  focusId?: string;
}

export interface HrSearchRecord {
  id: string;
  area: HrSearchArea;
  sectionId: HrNavigationSectionId;
  sourceId: string;
  title: string;
  text: string;
  safetyClassification?: HrSearchSafetyClassification;
  navigationTarget: HrSearchNavigationTarget;
}

interface HrSearchIndexRecord extends HrSearchRecord {
  readonly normalizedTitle: string;
  readonly normalizedText: string;
  readonly normalizedSearchText: string;
}

export interface HrSearchIndex {
  readonly records: readonly HrSearchIndexRecord[];
}

export interface HrSearchResult {
  id: string;
  area: HrSearchArea;
  sectionId: HrNavigationSectionId;
  sourceId: string;
  title: string;
  snippet: string;
  matchCount: number;
  score: number;
  safetyClassification?: HrSearchSafetyClassification;
  navigationTarget: HrSearchNavigationTarget;
}

export interface HrSearchNavigationRequest {
  requestId: number;
  query: string;
  result: HrSearchResult;
}

export interface HrSearchIndexInput {
  lang: 'de' | 'en';
  t: HrSearchTranslate;
  overview: HrDemoSnapshot;
  jobDescription: HrJobDescriptionDraft;
  process?: HrProcessWorkspaceSnapshot;
  communication?: HrCommunicationWorkspaceSnapshot;
}

export interface HrSearchFilters {
  area?: HrSearchAreaFilter;
  safety?: HrSearchSafetyFilter;
}

export interface HrSearchGroup {
  area: HrSearchArea;
  count: number;
  results: readonly HrSearchResult[];
}

export interface HrSearchResponse {
  query: string;
  normalizedQuery: string;
  terms: readonly string[];
  total: number;
  areaCount: number;
  groups: readonly HrSearchGroup[];
  results: readonly HrSearchResult[];
}

const JOB_FIELDS: readonly { field: HrJobDescriptionField; key: string }[] = [
  { field: 'originalDescription', key: 'original' },
  { field: 'responsibilities', key: 'responsibilities' },
  { field: 'requiredQualifications', key: 'required' },
  { field: 'optionalQualifications', key: 'optional' },
  { field: 'employmentConditions', key: 'conditions' },
  { field: 'benefits', key: 'benefits' },
];

const normalizeWhitespace = (value: string): string => value.replace(/\s+/gu, ' ').trim();

export interface HrSearchTextRange {
  readonly start: number;
  readonly end: number;
}

interface FoldedHrSearchCharacter {
  readonly value: string;
  readonly start: number;
  readonly end: number;
}

const foldedCharacterCache = new Map<string, string>();
const foldRawCharacter = (rawCharacter: string): string => {
  const cached = foldedCharacterCache.get(rawCharacter);
  if (cached !== undefined) return cached;
  const folded = rawCharacter
    .normalize('NFKC')
    .toLocaleLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '');
  foldedCharacterCache.set(rawCharacter, folded);
  return folded;
};

/**
 * Deterministic search-only folding for German variants. It never changes
 * source texts; it only maps search input/index content to a canonical form
 * where Ü/ue/u, Ä/ae/a, Ö/oe/o and ß/ss compare equal.
 */
const foldHrSearchText = (rawValue: string): {
  readonly text: string;
  readonly spans: readonly HrSearchTextRange[];
} => {
  const characters: FoldedHrSearchCharacter[] = [];
  let index = 0;
  while (index < rawValue.length) {
    const codePoint = rawValue.codePointAt(index) ?? 0;
    const rawCharacter = String.fromCodePoint(codePoint);
    const nextIndex = index + rawCharacter.length;
    if (/\s/u.test(rawCharacter)) {
      if (characters.length > 0 && characters[characters.length - 1]?.value !== ' ') {
        characters.push({ value: ' ', start: index, end: nextIndex });
      }
      index = nextIndex;
      continue;
    }
    const baseFolded = foldRawCharacter(rawCharacter);
    if (!baseFolded) {
      index = nextIndex;
      continue;
    }
    // Fold German digraph spellings (ae/oe/ue) into the same canonical base
    // as ä/ö/ü. This is the inverse variant needed for Ueber/Uber/Über.
    if (index + rawCharacter.length < rawValue.length
      && (baseFolded === 'a' || baseFolded === 'o' || baseFolded === 'u')) {
      const nextCodePoint = rawValue.codePointAt(nextIndex) ?? 0;
      const nextCharacter = String.fromCodePoint(nextCodePoint);
      const nextFolded = foldRawCharacter(nextCharacter);
      if (nextFolded === 'e') {
        characters.push({
          value: baseFolded,
          start: index,
          end: nextIndex + nextCharacter.length,
        });
        index = nextIndex + nextCharacter.length;
        continue;
      }
    }
    if (baseFolded === 'ß') {
      characters.push({ value: 's', start: index, end: nextIndex });
      characters.push({ value: 's', start: index, end: nextIndex });
    } else {
      for (const foldedCharacter of baseFolded) {
        characters.push({ value: foldedCharacter, start: index, end: nextIndex });
      }
    }
    index = nextIndex;
  }
  let first = 0;
  let last = characters.length;
  while (first < last && characters[first]?.value === ' ') first += 1;
  while (last > first && characters[last - 1]?.value === ' ') last -= 1;
  const trimmed = characters.slice(first, last);
  return {
    text: trimmed.map((character) => character.value).join(''),
    spans: trimmed.map((character) => ({ start: character.start, end: character.end })),
  };
};

export const normalizeHrSearchText = (value: string): string => value
  .normalize('NFKC')
  .toLocaleLowerCase()
  .normalize('NFKD')
  .replace(/\p{M}/gu, '')
  .replace(/ß/gu, 'ss')
  .replace(/ae/gu, 'a')
  .replace(/oe/gu, 'o')
  .replace(/ue/gu, 'u')
  .replace(/\s+/gu, ' ')
  .trim();

/** Finds normalized search-term matches and returns original text positions. */
export const findHrSearchTermRanges = (
  text: string,
  terms: readonly string[],
): HrSearchTextRange[] => {
  const folded = foldHrSearchText(text);
  const normalizedTerms = [...new Set(
    terms.map((term) => normalizeHrSearchText(term)).filter(Boolean),
  )].sort((left, right) => right.length - left.length);
  const ranges: HrSearchTextRange[] = [];
  for (const term of normalizedTerms) {
    let from = 0;
    for (;;) {
      const found = folded.text.indexOf(term, from);
      if (found < 0) break;
      const firstSpan = folded.spans[found];
      const lastSpan = folded.spans[found + term.length - 1];
      if (firstSpan && lastSpan) {
        ranges.push({ start: firstSpan.start, end: lastSpan.end });
      }
      from = found + term.length;
    }
  }
  ranges.sort((left, right) => left.start - right.start || right.end - left.end);
  const merged: HrSearchTextRange[] = [];
  for (const range of ranges) {
    const previous = merged[merged.length - 1];
    if (previous && range.start <= previous.end) {
      merged[merged.length - 1] = {
        start: previous.start,
        end: Math.max(previous.end, range.end),
      };
    } else {
      merged.push(range);
    }
  }
  return merged;
};

const usefulText = (...parts: readonly (string | null | undefined)[]): string => {
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const part of parts) {
    const value = normalizeWhitespace(part ?? '');
    if (!value || seen.has(value)) continue;
    seen.add(value);
    kept.push(value);
  }
  return kept.join(' ');
};

const hasAnyText = (draft: HrJobDescriptionDraft): boolean =>
  Object.values(draft).some((value) => value.trim().length > 0);

const commonNavigation = (
  section: HrNavigationSectionId,
  anchor: string,
  extra: Omit<HrSearchNavigationTarget, 'section' | 'anchor'> = {},
): HrSearchNavigationTarget => ({ section, anchor, ...extra });

/**
 * Builds a deterministic, readonly client-side index from current local HR
 * state and existing deterministic analyzers. It never stores, sends or
 * mutates HR data and never indexes Data Exchange payloads, Settings or
 * communication placeholder values.
 */
export function createHrSearchIndex(input: HrSearchIndexInput): HrSearchIndex {
  const { lang, t, jobDescription, process, communication } = input;
  const records = new Map<string, HrSearchRecord>();
  const add = (record: HrSearchRecord): void => {
    if (records.has(record.id)) return;
    const title = normalizeWhitespace(record.title);
    const text = normalizeWhitespace(record.text);
    if (!title && !text) return;
    records.set(record.id, { ...record, title, text });
  };

  // Overview: synthetic local positions/processes/activities.
  for (const position of input.overview.positions) {
    const title = t(position.titleKey);
    const department = t(position.departmentKey);
    const status = t(`hrAlpha.demo.status.${position.status}`);
    add({
      id: `overview:position:${position.id}`,
      area: 'overview',
      sectionId: 'overview',
      sourceId: `position:${position.id}`,
      title,
      text: usefulText(department, status),
      navigationTarget: commonNavigation('overview', `hr-search-overview-position-${position.id}`),
    });
  }
  for (const processSummary of input.overview.processes) {
    const title = t(processSummary.titleKey);
    const status = t(`hrAlpha.demo.status.${processSummary.status}`);
    add({
      id: `overview:process:${processSummary.id}`,
      area: 'overview',
      sectionId: 'overview',
      sourceId: `overview-process:${processSummary.id}`,
      title,
      text: usefulText(t('hrAlpha.demo.processSteps', { count: processSummary.stepCount }), status),
      navigationTarget: commonNavigation('overview', `hr-search-overview-process-${processSummary.id}`),
    });
  }
  for (const activity of input.overview.activities) {
    const title = t(activity.titleKey);
    const detail = t(activity.detailKey);
    const status = t(`hrAlpha.demo.status.${activity.status}`);
    add({
      id: `overview:activity:${activity.id}`,
      area: 'overview',
      sectionId: 'overview',
      sourceId: `overview-activity:${activity.id}`,
      title,
      text: usefulText(detail, status),
      navigationTarget: commonNavigation('overview', `hr-search-overview-activity-${activity.id}`),
    });
  }

  // Job description: all seven fields, then analysis suggestions.
  if (jobDescription.title.trim()) {
    add({
      id: 'jobDescription:field:title',
      area: 'jobDescription',
      sectionId: 'recruiting',
      sourceId: 'job:title',
      title: `${t('hrAlpha.job.field.title')} · ${jobDescription.title.trim()}`,
      text: jobDescription.title,
      navigationTarget: commonNavigation('recruiting', 'hr-search-job-field-title', {
        quickTargetId: 'jobDescription',
        focusId: 'hr-search-job-field-title',
      }),
    });
  }
  for (const { field, key } of JOB_FIELDS) {
    if (!jobDescription[field].trim()) continue;
    add({
      id: `jobDescription:field:${field}`,
      area: 'jobDescription',
      sectionId: 'recruiting',
      sourceId: `job:${field}`,
      title: `${t(`hrAlpha.job.field.${key}`)} · ${normalizeWhitespace(jobDescription[field]).slice(0, 90)}`,
      text: jobDescription[field],
      navigationTarget: commonNavigation('recruiting', `hr-search-job-field-${field}`, {
        quickTargetId: 'jobDescription',
        focusId: `hr-search-job-field-${field}`,
      }),
    });
  }
  const jobAssessment = analyzeHrJobDescription(jobDescription);
  for (const suggestion of jobAssessment.suggestions) {
    const fieldKey = JOB_FIELDS.find(({ field }) => field === suggestion.field)?.key ?? 'original';
    const fieldLabel = t(`hrAlpha.job.field.${fieldKey}`);
    const localizedSuggestion = t(`hrAlpha.job.suggestion.${suggestion.kind}`, {
      field: fieldLabel,
      phrase: suggestion.sourceText,
    });
    const text = usefulText(suggestion.sourceText, localizedSuggestion);
    if (!suggestion.sourceText.trim() || !text) continue;
    add({
      id: `jobDescription:suggestion:${suggestion.id}`,
      area: 'jobDescription',
      sectionId: 'recruiting',
      sourceId: `job-suggestion:${suggestion.id}`,
      title: `${t('hrAlpha.job.analysis')} · ${t(`hrAlpha.job.field.${fieldKey}`)}`,
      text,
      navigationTarget: commonNavigation('recruiting', `hr-search-job-suggestion-${suggestion.id}`, {
        quickTargetId: 'jobDescription',
        focusId: suggestion.kind === 'ambiguous-wording' ? `hr-search-job-stage-${suggestion.id}` : undefined,
      }),
    });
  }

  // New Work Intelligence: current derived findings only when a draft exists.
  if (hasAnyText(jobDescription)) {
    for (const finding of analyzeHrWorkDimensions(jobDescription)) {
      const dimensionLabel = t(`hrAlpha.work.dimension.${finding.dimension}`);
      const text = usefulText(
        finding.sourceText,
        t(`hr03.work.finding.${finding.status}`, { dimension: dimensionLabel }),
        t(`hr03.work.suggestion.${finding.status}`, { dimension: dimensionLabel }),
      );
      add({
        id: `newWork:${finding.dimension}`,
        area: 'newWork',
        sectionId: 'recruiting',
        sourceId: `newWork:${finding.dimension}`,
        title: `${dimensionLabel} · ${t(`hrAlpha.work.status.${finding.status}`)}`,
        text,
        navigationTarget: commonNavigation('recruiting', `hr-search-work-${finding.dimension}`, {
          quickTargetId: 'newWork',
          disclosureId: 'newWork',
          focusId: `hr-search-work-review-${finding.dimension}`,
        }),
      });
    }
  }

  // Requirements, issues and safety metadata use the shared current analyzers.
  const requirements = analyzeHrRequirements(jobDescription);
  const requirementById = new Map(requirements.requirements.map((requirement) => [requirement.id, requirement]));
  for (const requirement of requirements.requirements) {
    const assessment = assessHrInterviewRequirementEligibility(requirement, lang);
    add({
      id: `requirements:requirement:${requirement.id}`,
      area: 'requirements',
      sectionId: 'hrIntelligence',
      sourceId: `requirement:${requirement.id}`,
      title: `${t(`hrAlpha.requirements.importance.${requirement.importance}`)} · ${requirement.text}`,
      text: usefulText(
        requirement.originalText,
        requirement.sourceText,
        t(`hrAlpha.requirements.category.${requirement.category}`),
      ),
      safetyClassification: assessment.classification,
      navigationTarget: commonNavigation('hrIntelligence', `hr-search-requirement-${requirement.id}`, {
        quickTargetId: 'requirements',
        tabId: 'requirements',
        focusId: `hr-search-requirement-input-${requirement.id}`,
      }),
    });
  }
  const requirementIssues = [
    ...requirements.issues,
    ...findHrWorkingArrangementConflicts(jobDescription),
  ];
  for (const issue of requirementIssues) {
    const kindLabel = t(`hrUx.requirements.issueKind.${issue.kind}`);
    add({
      id: `requirements:issue:${issue.id}`,
      area: 'requirements',
      sectionId: 'hrIntelligence',
      sourceId: `requirement-issue:${issue.id}`,
      title: `${kindLabel} · ${normalizeWhitespace(issue.sourceText).slice(0, 90)}`,
      text: usefulText(
        issue.sourceText,
        t(`hrUx.requirements.issue.${issue.kind}.explanation`),
        t(`hrUx.requirements.issue.${issue.kind}.suggestion`),
      ),
      navigationTarget: commonNavigation('hrIntelligence', `hr-search-issue-conflicts-${issue.id}`, {
        quickTargetId: 'requirements',
        tabId: 'conflicts',
      }),
    });
  }

  const interviewPlan = buildHrInterviewPlan(
    { jobDescription, requirements },
    lang,
  );
  for (const warning of interviewPlan.safetyWarnings) {
    const requirement = requirementById.get(warning.requirementId);
    add({
      id: `requirements:safety:${warning.requirementId}`,
      area: 'requirements',
      sectionId: 'hrIntelligence',
      sourceId: `safety:${warning.requirementId}`,
      title: `${t('hrAlpha.interview.safety')} · ${warning.sourceText}`,
      text: usefulText(
        requirement?.text,
        warning.sourceText,
        warning.explanation,
        t(`hrSearch.safety.${warning.classification}`),
      ),
      safetyClassification: warning.classification,
      navigationTarget: commonNavigation('hrIntelligence', `hr-search-safety-warning-${warning.requirementId}`, {
        quickTargetId: 'requirements',
        tabId: 'review',
      }),
    });
  }

  // Interview Assistant: generated content only when source draft exists.
  if (hasAnyText(jobDescription)) {
    add({
      id: 'interview:objective',
      area: 'interview',
      sectionId: 'hrIntelligence',
      sourceId: 'interview:objective',
      title: t('hrAlpha.interview.objective'),
      text: interviewPlan.objective,
      navigationTarget: commonNavigation('hrIntelligence', 'hr-search-interview-objective', {
        quickTargetId: 'interview',
        disclosureId: 'interview',
      }),
    });
    for (const question of interviewPlan.questions) {
      if (!question.requirementId) continue;
      const requirement = requirementById.get(question.requirementId);
      const classification = requirement
        ? assessHrInterviewRequirementEligibility(requirement, lang).classification
        : undefined;
      add({
        id: `interview:question:${question.id}`,
        area: 'interview',
        sectionId: 'hrIntelligence',
        sourceId: `question:${question.id}`,
        title: `${t(`hrAlpha.interview.category.${question.category}`)} · ${question.question}`,
        text: [question.question, ...question.followUps, question.requirementSourceText ?? ''].join(' '),
        safetyClassification: classification === 'ALLOW' ? 'ALLOW' : undefined,
        navigationTarget: commonNavigation('hrIntelligence', `hr-search-interview-question-${question.id}`, {
          quickTargetId: 'interview',
          disclosureId: 'interview',
          focusId: `hr-search-interview-summary-${question.id}`,
        }),
      });
    }
    for (const item of interviewPlan.agenda) {
      add({
        id: `interview:agenda:${item.id}`,
        area: 'interview',
        sectionId: 'hrIntelligence',
        sourceId: `agenda:${item.id}`,
        title: item.title,
        text: item.title,
        navigationTarget: commonNavigation('hrIntelligence', `hr-search-interview-agenda-${item.id}`, {
          quickTargetId: 'interview',
          disclosureId: 'interview',
          focusId: `hr-search-interview-agenda-title-${item.id}`,
        }),
      });
    }
  }

  if (process) {
    const addProcessDraft = (side: 'original' | 'proposal', draft: HrProcessDraft): void => {
      add({
        id: `process:${side}:name`,
        area: 'process',
        sectionId: 'processManagement',
        sourceId: `process:${side}:name`,
        title: `${t(side === 'original' ? 'hrAlpha.process.original' : 'hrAlpha.process.proposal')} · ${t('hrAlpha.process.name')}`,
        text: draft.name,
        navigationTarget: commonNavigation('processManagement', `hr-search-process-${side}-name`, {
          quickTargetId: 'processDefinition',
          focusId: `hr-search-process-${side}-name`,
        }),
      });
      add({
        id: `process:${side}:objective`,
        area: 'process',
        sectionId: 'processManagement',
        sourceId: `process:${side}:objective`,
        title: `${t(side === 'original' ? 'hrAlpha.process.original' : 'hrAlpha.process.proposal')} · ${t('hrAlpha.process.objective')}`,
        text: draft.objective,
        navigationTarget: commonNavigation('processManagement', `hr-search-process-${side}-objective`, {
          quickTargetId: 'processDefinition',
          focusId: `hr-search-process-${side}-objective`,
        }),
      });
      for (const step of draft.steps) {
        add({
          id: `process:${side}:step:${step.id}`,
          area: 'process',
          sectionId: 'processManagement',
          sourceId: `process:${side}:step:${step.id}`,
          title: `${t(side === 'original' ? 'hrAlpha.process.original' : 'hrAlpha.process.proposal')} · ${step.title || t('hr03.common.unnamedStep')}`,
          text: usefulText(step.title, step.responsibleRole, step.inputs, step.outputs, step.dependsOn.join(', ')),
          navigationTarget: commonNavigation('processManagement', `hr-search-process-${side}-step-${step.id}`, {
            quickTargetId: 'processDefinition',
          }),
        });
      }
      for (const issue of analyzeHrProcess(draft).issues) {
        const affectedTitles = issue.affectedStepIds
          .map((id) => draft.steps.find((step) => step.id === id)?.title)
          .filter((title): title is string => Boolean(title));
        add({
          id: `process:${side}:issue:${issue.id}`,
          area: 'process',
          sectionId: 'processManagement',
          sourceId: `process-issue:${side}:${issue.id}`,
          title: `${t(`hrAlpha.process.issueKind.${issue.kind}`)} · ${side === 'original' ? t('hrAlpha.process.original') : t('hrAlpha.process.proposal')}`,
          text: usefulText(
            t(`hrAlpha.process.issueExplain.${issue.kind}`, { count: issue.affectedStepIds.length }),
            t(`hrAlpha.process.issueSuggestion.${issue.kind}`),
            affectedTitles.join(' '),
          ),
          navigationTarget: commonNavigation('processManagement', `hr-search-process-issue-${side}-${issue.id}`, {
            quickTargetId: 'processDefinition',
          }),
        });
      }
    };
    addProcessDraft('original', process.original);
    addProcessDraft('proposal', process.proposal);

    const stepTitle = (draft: HrProcessDraft, id: string): string =>
      draft.steps.find((step) => step.id === id)?.title || t('hr03.common.unnamedStep');
    for (const redundancy of analyzeHrProcessRedundancy(process.original).issues) {
      add({
        id: `redundancy:${redundancy.id}`,
        area: 'redundancy',
        sectionId: 'processManagement',
        sourceId: `redundancy:${redundancy.id}`,
        title: t(`hrAlpha.redundancy.issueKind.${redundancy.kind}`),
        text: usefulText(
          redundancy.sourceText.join(' '),
          redundancy.sourceStepIds.map((id) => stepTitle(process.original, id)).join(' '),
          t(`hrAlpha.redundancy.issueExplain.${redundancy.kind}`, { count: redundancy.sourceStepIds.length }),
          t(`hrAlpha.redundancy.issueSuggestion.${redundancy.kind}`),
        ),
        navigationTarget: commonNavigation('processManagement', `hr-search-redundancy-${redundancy.id}`, {
          quickTargetId: 'processRedundancy',
        }),
      });
    }

    const approval = process.approval ?? analyzeHrApprovalWorkflow({ process: process.original });
    for (const stage of approval.stages) {
      const missingResponsibility = approval.missingResponsibilities.includes(stage.id);
      const bottleneck = approval.potentialBottlenecks.includes(stage.id);
      const title = stage.title.trim() || t('hr03.common.unnamedStep');
      add({
        id: `approval:stage:${stage.id}`,
        area: 'approval',
        sectionId: 'processManagement',
        sourceId: `approval-stage:${stage.id}`,
        title: `${t('hrAlpha.approval.stagesHeading')} · ${title}`,
        text: usefulText(
          stage.title,
          stage.responsibleRole,
          stage.requiredInputs,
          stage.dependsOnStageIds.map((id) => approval.stages.find((candidate) => candidate.id === id)?.title ?? id).join(', '),
          t(stage.mode === 'parallel' ? 'hrAlpha.approval.modeParallel' : 'hrAlpha.approval.modeSequential'),
          missingResponsibility ? t('hrAlpha.approval.missingResponsibilitiesHeading') : '',
          bottleneck ? t('hrAlpha.approval.bottlenecksHeading') : '',
        ),
        navigationTarget: commonNavigation('processManagement', `hr-search-approval-${stage.sourceStepId}`, {
          quickTargetId: 'approvalWorkflow',
        }),
      });
    }
    const approvalSuggestionKey = (id: string): string => {
      if (id.startsWith('evaluate-parallel-approval-')) return 'hr03.approval.suggestion.parallelPair';
      if (id === 'assign-missing-responsibility') return 'hr03.approval.suggestion.missingResponsibility';
      if (id === 'clarify-required-inputs') return 'hr03.approval.suggestion.missingInputs';
      if (id === 'review-sequential-approval-chain') return 'hr03.approval.suggestion.sequentialChain';
      return 'hr03.approval.suggestion.fanOut';
    };
    for (const suggestion of approval.suggestions) {
      const sourceTitles = suggestion.sourceStageIds
        .map((id) => approval.stages.find((stage) => stage.id === id)?.title)
        .filter((title): title is string => Boolean(title));
      add({
        id: `approval:suggestion:${suggestion.id}`,
        area: 'approval',
        sectionId: 'processManagement',
        sourceId: `approval-suggestion:${suggestion.id}`,
        title: t('hrAlpha.approval.suggestionsHeading'),
        text: usefulText(t(approvalSuggestionKey(suggestion.id)), sourceTitles.join(' ')),
        navigationTarget: commonNavigation('processManagement', `hr-search-approval-suggestions`, {
          quickTargetId: 'approvalWorkflow',
        }),
      });
    }

    const deadlineAnalysis = analyzeHrDeadlines(process.deadlineDraft);
    const activityTitle = (id: string): string =>
      process.deadlineDraft.activities.find((activity) => activity.id === id)?.title || t('hr03.common.unnamedStep');
    for (const activity of process.deadlineDraft.activities) {
      add({
        id: `deadline:activity:${activity.id}`,
        area: 'deadline',
        sectionId: 'processManagement',
        sourceId: `deadline-activity:${activity.id}`,
        title: `${t('hrAlpha.deadline.activities')} · ${activity.title || t('hr03.common.unnamedStep')}`,
        text: usefulText(
          activity.title,
          activity.responsibleRole,
          activity.dueDate,
          String(activity.expectedDurationDays),
          activity.confirmed ? t('hrAlpha.deadline.badge.confirmed') : t('hrAlpha.deadline.badge.estimate'),
          activity.status === 'complete' ? t('hrAlpha.deadline.statusComplete') : t('hrAlpha.deadline.statusPending'),
          activity.dependsOnActivityIds.join(', '),
        ),
        navigationTarget: commonNavigation('processManagement', `hr-search-deadline-activity-${activity.id}`, {
          quickTargetId: 'deadlineIntelligence',
        }),
      });
    }
    for (const issue of deadlineAnalysis.issues) {
      const affected = issue.activityIds.map(activityTitle).join(', ');
      add({
        id: `deadline:issue:${issue.id}`,
        area: 'deadline',
        sectionId: 'processManagement',
        sourceId: `deadline-issue:${issue.id}`,
        title: t(`hrAlpha.deadline.section.${issue.kind}`),
        text: usefulText(
          affected,
          t(`hr03.deadline.explanation.${issue.kind}`, { activities: affected, date: process.deadlineDraft.asOfDate }),
          t(`hr03.deadline.suggestion.${issue.kind}`, { activities: affected }),
        ),
        navigationTarget: commonNavigation('processManagement', `hr-search-deadline-issue-${issue.id}`, {
          quickTargetId: 'deadlineIntelligence',
        }),
      });
    }

    const dashboard = buildHrBureaucracyDashboardModel(process.original, process.proposal, process.deadlineDraft);
    for (const metric of dashboard.metrics) {
      const label = t(`hr03.dashboard.metric.${metric.id}`);
      add({
        id: `bureaucracy:${metric.id}`,
        area: 'bureaucracy',
        sectionId: 'processManagement',
        sourceId: `dashboard-metric:${metric.id}`,
        title: label,
        text: usefulText(
          metric.value === null ? '—' : String(metric.value),
          t(`hr03.dashboard.unit.${metric.unit}`),
          t(`hr03.dashboard.basis.${metric.basis}`),
          metric.sourceSteps.map((step) => step.title).join(' '),
        ),
        navigationTarget: commonNavigation('processManagement', `hr-search-bureaucracy-${metric.id}`, {
          quickTargetId: 'bureaucracyDashboard',
        }),
      });
    }
  }

  if (communication) {
    const addTemplateField = (
      entry: HrCommunicationWorkspaceSnapshot['templates'][number],
      field: 'template' | 'subject' | 'body',
      text: string,
    ): void => {
      const templateName = t(`hrAlpha.communication.templateName.${entry.template.id}`);
      const category = t(`hrAlpha.communication.category.${entry.template.category}`);
      const fieldLabel = field === 'template'
        ? templateName
        : field === 'subject'
          ? t('hrAlpha.communication.subject')
          : t('hrAlpha.communication.body');
      const title = field === 'template' ? templateName : `${templateName} · ${fieldLabel}`;
      const snippetText = field === 'template' ? category : text;
      if (!snippetText.trim()) return;
      const anchor = field === 'template'
        ? 'hr-search-communication-template'
        : field === 'subject'
          ? 'hr-search-communication-subject'
          : 'hr-search-communication-body';
      add({
        id: `communication:${entry.template.id}:${field}`,
        area: 'communication',
        sectionId: 'communication',
        sourceId: `communication:${entry.template.id}:${field}`,
        title,
        text: snippetText,
        navigationTarget: commonNavigation('communication', anchor, {
          quickTargetId: 'communication',
          focusId: anchor,
        }),
      });
    };
    for (const entry of communication.templates) {
      addTemplateField(entry, 'template', '');
      addTemplateField(entry, 'subject', entry.subject);
      addTemplateField(entry, 'body', entry.body);
      // OD-06: placeholder values are deliberately never indexed.
    }
  }

  const indexRecords: HrSearchIndexRecord[] = [...records.values()].map((record) => {
    const normalizedTitle = normalizeHrSearchText(record.title);
    const normalizedText = normalizeHrSearchText(record.text);
    return {
      ...record,
      normalizedTitle,
      normalizedText,
      normalizedSearchText: `${normalizedTitle} ${normalizedText}`.trim(),
    };
  });
  return { records: indexRecords };
}

const countOccurrences = (text: string, term: string): number => {
  if (!term) return 0;
  let count = 0;
  let from = 0;
  for (;;) {
    const index = text.indexOf(term, from);
    if (index < 0) break;
    count += 1;
    from = index + term.length;
  }
  return count;
};

const sliceSnippet = (raw: string, terms: readonly string[]): string => {
  if (!raw) return '';
  const matches = findHrSearchTermRanges(raw, terms);
  if (matches.length === 0) return raw.length > 160 ? `${raw.slice(0, 157)}…` : raw;
  const first = matches[0];
  const start = Math.max(0, (first?.start ?? 0) - 45);
  const end = Math.min(raw.length, (first?.end ?? 0) + 90);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < raw.length ? '…' : '';
  return `${prefix}${raw.slice(start, end).trim()}${suffix}`;
};

const scoreRecord = (
  record: HrSearchIndexRecord,
  terms: readonly string[],
  normalizedQuery: string,
  matchCount: number,
): number => {
  let score = 0;
  if (record.normalizedTitle === normalizedQuery) score += 1000;
  else if (terms.every((term) => record.normalizedTitle.includes(term))) score += 300;
  else if (terms.some((term) => record.normalizedTitle.includes(term))) score += 150;
  score += terms.filter((term) => record.normalizedTitle.includes(term)).length * 20;
  score += Math.min(matchCount, 10) * 5;
  if (record.normalizedText.startsWith(terms[0] ?? '')) score += 10;
  return score;
};

const AREA_INDEX = new Map<HrSearchArea, number>(HR_SEARCH_AREAS.map((area, index) => [area, index]));

export function searchHrIndex(
  index: HrSearchIndex,
  query: string,
  filters: HrSearchFilters = {},
): HrSearchResponse {
  const normalizedQuery = normalizeHrSearchText(query);
  const terms = normalizedQuery.split(' ').filter(Boolean);
  if (terms.length === 0) {
    return { query, normalizedQuery: '', terms: [], total: 0, areaCount: 0, groups: [], results: [] };
  }
  const areaFilter = filters.area ?? 'all';
  const safetyFilter = filters.safety ?? 'all';
  const results: HrSearchResult[] = [];
  for (const record of index.records) {
    if (areaFilter !== 'all' && record.area !== areaFilter) continue;
    if (safetyFilter !== 'all' && record.safetyClassification !== safetyFilter) continue;
    if (!terms.every((term) => record.normalizedSearchText.includes(term))) continue;
    const matchCount = terms.reduce(
      (total, term) => total + countOccurrences(record.normalizedSearchText, term),
      0,
    );
    if (matchCount === 0) continue;
    const rawText = record.text || record.title;
    results.push({
      id: record.id,
      area: record.area,
      sectionId: record.sectionId,
      sourceId: record.sourceId,
      title: record.title,
      snippet: sliceSnippet(rawText, terms),
      matchCount,
      score: scoreRecord(record, terms, normalizedQuery, matchCount),
      ...(record.safetyClassification ? { safetyClassification: record.safetyClassification } : {}),
      navigationTarget: { ...record.navigationTarget },
    });
  }
  results.sort((left, right) => (
    right.score - left.score
    || (AREA_INDEX.get(left.area) ?? 0) - (AREA_INDEX.get(right.area) ?? 0)
    || left.title.localeCompare(right.title, 'de')
    || left.id.localeCompare(right.id)
  ));
  const groups: HrSearchGroup[] = [];
  for (const area of HR_SEARCH_AREAS) {
    const areaResults = results.filter((result) => result.area === area);
    if (areaResults.length > 0) groups.push({ area, count: areaResults.length, results: areaResults });
  }
  return {
    query,
    normalizedQuery,
    terms,
    total: results.length,
    areaCount: groups.length,
    groups,
    results,
  };
}

export const HR_SEARCH_INITIAL_GROUP_LIMIT = 10;
export const HR_SEARCH_HIGHLIGHT_MS = 5000;

export const hrSearchTemplateIdFromSourceId = (sourceId: string): HrCommunicationTemplateId | null => {
  const match = /^communication:([^:]+):/.exec(sourceId);
  return match ? (match[1] as HrCommunicationTemplateId) : null;
};
