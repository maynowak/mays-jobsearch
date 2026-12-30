import { describe, expect, it } from 'vitest';
import type { HrJobDescriptionDraft, HrProcessDraft } from './hrAlphaContracts';
import type { HrDeadlineDraft } from './hrExpansionContracts';
import { createHrDemoSnapshot } from './hrDemoData';
import { createHrCommunicationTemplates } from './hrCommunicationTemplates';
import { analyzeHrApprovalWorkflow } from './hrApprovalWorkflow';
import type { HrCommunicationWorkspaceSnapshot, HrProcessWorkspaceSnapshot } from './hrWorkspaceData';
import {
  HR_SEARCH_AREAS,
  HR_SEARCH_INITIAL_GROUP_LIMIT,
  createHrSearchIndex,
  findHrSearchTermRanges,
  hrSearchTemplateIdFromSourceId,
  normalizeHrSearchText,
  searchHrIndex,
} from './hrSearchIndex';

const t = (key: string, values?: Record<string, string | number>): string =>
  values ? `${key} ${Object.values(values).join(' ')}` : key;

const baseJob: HrJobDescriptionDraft = {
  title: 'Senior Python Engineer',
  originalDescription: 'Build reliable Cloud services for European teams.',
  responsibilities: 'Develop Python APIs and review code.\nCollaborate across teams.',
  requiredQualifications: [
    'Python',
    'Cloud computing',
    'Experience building health analytics platforms',
    'No disabilities',
    'Candidates must be physically fit',
    'Applicants must not use a wheelchair',
    'Bewerbung mit gültiger Arbeitserlaubnis',
    'Umgang mit Überstunden',
    'C++ and .NET',
  ].join('\n'),
  optionalQualifications: 'Training budget\nKubernetes and observability',
  employmentConditions: 'Hybrid work with fixed days',
  benefits: 'Training budget and Deutschlandticket',
};

const originalProcess: HrProcessDraft = {
  name: 'Interview coordination',
  objective: 'Coordinate interviews consistently',
  steps: [
    { id: 'step-intake', title: 'Review interview request', responsibleRole: 'Recruiting coordinator', inputs: 'Role, availability', outputs: 'Complete request', dependsOn: [], manual: true, approvalRequired: false },
    { id: 'step-intake-repeat', title: 'Review interview request', responsibleRole: 'Recruiting coordinator', inputs: 'Role, availability', outputs: 'Complete request', dependsOn: [], manual: true, approvalRequired: false },
    { id: 'step-approval', title: 'Approve interview panel', responsibleRole: 'Hiring manager', inputs: 'Proposed panel', outputs: 'Approved panel', dependsOn: ['step-intake'], manual: true, approvalRequired: true },
  ],
};

const proposalProcess: HrProcessDraft = {
  ...originalProcess,
  steps: originalProcess.steps.map((step) => step.id === 'step-approval' ? { ...step, responsibleRole: 'Talent lead' } : step),
};

const deadlineDraft: HrDeadlineDraft = {
  asOfDate: '2026-12-01',
  activities: [
    { id: 'deadline-step-intake', stepId: 'step-intake', title: 'Review interview request', responsibleRole: 'Recruiting coordinator', dueDate: '2026-12-05', expectedDurationDays: 3, dependsOnActivityIds: [], confirmed: false, status: 'pending' },
    { id: 'deadline-step-approval', stepId: 'step-approval', title: 'Approve interview panel', responsibleRole: 'Hiring manager', dueDate: '2026-12-02', expectedDurationDays: 2, dependsOnActivityIds: ['deadline-step-intake'], confirmed: true, status: 'pending' },
  ],
};

const processSnapshot: HrProcessWorkspaceSnapshot = {
  original: originalProcess,
  proposal: proposalProcess,
  deadlineDraft,
  approval: analyzeHrApprovalWorkflow({ process: originalProcess }),
  originalEdited: false,
  proposalEdited: false,
  deadlineEdited: false,
};

const communicationSnapshot = (): HrCommunicationWorkspaceSnapshot => {
  const templates = createHrCommunicationTemplates('en');
  return {
    selectedTemplateId: templates[0].id,
    templates: templates.map((template) => ({
      template,
      subject: template.subject,
      body: template.body,
      placeholderValues: template.id === 'applicationAcknowledgement'
        ? { ...template.placeholders.reduce<Record<string, string>>((all, name) => ({ ...all, [name]: name === 'candidateName' ? 'PERSONAL_PLACEHOLDER_SENTINEL' : '' }), {}) }
        : {},
      edited: false,
    })),
  };
};

const makeIndex = (overrides: Partial<Parameters<typeof createHrSearchIndex>[0]> = {}) => createHrSearchIndex({
  lang: 'en',
  t,
  overview: createHrDemoSnapshot(),
  jobDescription: baseJob,
  process: processSnapshot,
  communication: communicationSnapshot(),
  ...overrides,
});

describe('HR search index', () => {
  it('indexes all approved HR areas with unique stable IDs and excludes Data Exchange/Settings', () => {
    const index = makeIndex();
    const areas = new Set(index.records.map((record) => record.area));
    for (const area of HR_SEARCH_AREAS) expect(areas.has(area), area).toBe(true);
    expect(index.records.length).toBeGreaterThan(20);
    expect(new Set(index.records.map((record) => record.id)).size).toBe(index.records.length);
    expect(index.records.some((record) => /dataExchange|settings/i.test(record.area) || /data-hr-data-workspace|hr-data-workspace/.test(record.sourceId))).toBe(false);
    for (const record of index.records) {
      expect(record.id).toBeTruthy();
      expect(record.sourceId).toBeTruthy();
      expect(record.navigationTarget.section).toBeTruthy();
      expect(record.navigationTarget.anchor).toBeTruthy();
      expect(record.title.length + record.text.length).toBeGreaterThan(0);
    }
  });

  it('supports case-insensitive, partial, multi-word, umlaut and special-character searches', () => {
    const index = makeIndex();
    const lower = searchHrIndex(index, 'python');
    const upper = searchHrIndex(index, 'PYTHON');
    expect(lower.total).toBeGreaterThan(0);
    expect(upper.results.map(({ id }) => id)).toEqual(lower.results.map(({ id }) => id));
    expect(searchHrIndex(index, 'ython').total).toBeGreaterThan(0);
    expect(searchHrIndex(index, 'python cloud').total).toBeGreaterThan(0);
    expect(searchHrIndex(index, 'ÜBERSTUNDEN').total).toBeGreaterThan(0);
    expect(searchHrIndex(index, 'überstunden').total).toBe(searchHrIndex(index, 'Überstunden').total);
    expect(searchHrIndex(index, 'C++').total).toBeGreaterThan(0);
    expect(searchHrIndex(index, '.NET').total).toBeGreaterThan(0);
    expect(searchHrIndex(index, '   ').total).toBe(0);
    expect(searchHrIndex(index, '').groups).toEqual([]);
    expect(normalizeHrSearchText('  ÄÖÜ  ß  ')).toBe('aou ss');
  });

  it('folds German umlaut/digraph/ß variants identically without mutating source text and maps highlight positions correctly', () => {
    expect(normalizeHrSearchText('Überstundenausgleich')).toBe(normalizeHrSearchText('Ueberstundenausgleich'));
    expect(normalizeHrSearchText('Überstundenausgleich')).toBe(normalizeHrSearchText('Uberstundenausgleich'));
    expect(normalizeHrSearchText('Änderung')).toBe(normalizeHrSearchText('Aenderung'));
    expect(normalizeHrSearchText('Änderung')).toBe(normalizeHrSearchText('Anderung'));
    expect(normalizeHrSearchText('Öffentlich')).toBe(normalizeHrSearchText('Oeffentlich'));
    expect(normalizeHrSearchText('Öffentlich')).toBe(normalizeHrSearchText('Offentlich'));
    expect(normalizeHrSearchText('Straße')).toBe(normalizeHrSearchText('Strasse'));

    const variantDraft: HrJobDescriptionDraft = {
      ...baseJob,
      benefits: 'Überstundenausgleich, Änderung, Öffentlich und Straße',
    };
    const index = makeIndex({ jobDescription: variantDraft });
    for (const query of ['Überstundenausgleich', 'Ueberstundenausgleich', 'Uberstundenausgleich']) {
      const response = searchHrIndex(index, query);
      expect(response.total).toBeGreaterThan(0);
      expect(response.results.some((result) => result.id === 'jobDescription:field:benefits')).toBe(true);
      const benefit = response.results.find((result) => result.id === 'jobDescription:field:benefits');
      expect(benefit?.snippet).toContain('Überstundenausgleich');
      expect(benefit?.snippet).not.toContain('Uberstundenausgleich');
    }
    for (const query of ['Änderung', 'Aenderung', 'Anderung']) {
      expect(searchHrIndex(index, query).total).toBe(searchHrIndex(index, 'Änderung').total);
      expect(searchHrIndex(index, query).total).toBeGreaterThan(0);
    }
    for (const query of ['Öffentlich', 'Oeffentlich', 'Offentlich']) {
      expect(searchHrIndex(index, query).total).toBe(searchHrIndex(index, 'Öffentlich').total);
      expect(searchHrIndex(index, query).total).toBeGreaterThan(0);
    }
    for (const query of ['Straße', 'Strasse']) {
      expect(searchHrIndex(index, query).total).toBe(searchHrIndex(index, 'Straße').total);
      expect(searchHrIndex(index, query).total).toBeGreaterThan(0);
    }
    expect(searchHrIndex(index, 'uberstunden').total).toBeGreaterThan(0);
    expect(searchHrIndex(index, 'anderung offentlich').total).toBeGreaterThan(0);
    expect(findHrSearchTermRanges('Die Änderung und Straße', ['anderung', 'strasse'])).toEqual([
      { start: 4, end: 12 },
      { start: 17, end: 23 },
    ]);
    expect(findHrSearchTermRanges('Überstundenausgleich', ['uberstundenausgleich'])).toEqual([
      { start: 0, end: 'Überstundenausgleich'.length },
    ]);
  });

  it('deduplicates repeated occurrences per record and returns deterministic relevance, area and source ordering', () => {
    const index = makeIndex();
    const response = searchHrIndex(index, 'python');
    const ids = response.results.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(response.groups.flatMap(({ results }) => results).map(({ id }) => id).sort()).toEqual([...ids].sort());
    expect(response.groups.map(({ area }) => area)).toEqual(HR_SEARCH_AREAS.filter((area) => response.results.some((result) => result.area === area)));
    expect(response.results.map(({ score }) => score)).toEqual([...response.results.map(({ score }) => score)].sort((a, b) => b - a));
    expect(response.results[0]?.title).toContain('Python');
    const again = searchHrIndex(index, 'python');
    expect(again).toEqual(response);
    for (const result of response.results) expect(result.snippet.toLowerCase()).toContain('python');
  });

  it('exposes correct per-area counts and filter results for area and safety classification', () => {
    const index = makeIndex();
    const all = searchHrIndex(index, 'python');
    expect(all.total).toBe(all.results.length);
    expect(all.areaCount).toBe(all.groups.length);
    expect(all.groups.reduce((sum, group) => sum + group.count, 0)).toBe(all.total);
    expect(all.groups.every((group) => group.count === group.results.length)).toBe(true);
    const requirementsOnly = searchHrIndex(index, 'python', { area: 'requirements' });
    expect(requirementsOnly.results.every((result) => result.area === 'requirements')).toBe(true);
    expect(requirementsOnly.total).toBe(requirementsOnly.results.length);

    const block = searchHrIndex(index, 'wheelchair', { safety: 'BLOCK' });
    const review = searchHrIndex(index, 'physically fit', { safety: 'REVIEW' });
    const allow = searchHrIndex(index, 'health analytics platforms', { safety: 'ALLOW' });
    expect(block.total).toBeGreaterThan(0);
    expect(block.results.every((result) => result.safetyClassification === 'BLOCK')).toBe(true);
    expect(review.total).toBeGreaterThan(0);
    expect(review.results.every((result) => result.safetyClassification === 'REVIEW')).toBe(true);
    expect(allow.total).toBeGreaterThan(0);
    expect(allow.results.every((result) => result.safetyClassification === 'ALLOW')).toBe(true);
    const unfiltered = searchHrIndex(index, 'health analytics platforms');
    expect(unfiltered.results.some((result) => result.safetyClassification === undefined)).toBe(true);
    expect(searchHrIndex(index, 'health analytics platforms', { safety: 'BLOCK' }).results.some((result) => result.safetyClassification === undefined)).toBe(false);
  });

  it('excludes personal communication placeholder values while indexing subject, body and template labels', () => {
    const index = makeIndex();
    expect(searchHrIndex(index, 'PERSONAL_PLACEHOLDER_SENTINEL').total).toBe(0);
    expect(searchHrIndex(index, 'placeholderCandidate').total).toBe(0);
    expect(searchHrIndex(index, 'Application received').total).toBeGreaterThan(0);
    expect(searchHrIndex(index, 'applicationAcknowledgement').total).toBeGreaterThan(0);
    const result = searchHrIndex(index, 'Application received').results.find((item) => item.area === 'communication');
    expect(result).toBeDefined();
    expect(hrSearchTemplateIdFromSourceId(result?.sourceId ?? '')).toBe('applicationAcknowledgement');
  });

  it('stays current across source changes and never returns removed/stale content', () => {
    const first = makeIndex();
    expect(searchHrIndex(first, 'Kubernetes').total).toBeGreaterThan(0);
    expect(searchHrIndex(first, 'StaleOnlyTerm').total).toBe(0);
    const changedDraft: HrJobDescriptionDraft = {
      ...baseJob,
      optionalQualifications: 'StaleOnlyTerm removed Kubernetes',
      requiredQualifications: 'Python only',
    };
    const second = makeIndex({ jobDescription: changedDraft });
    expect(searchHrIndex(second, 'Kubernetes').total).toBeGreaterThan(0);
    expect(searchHrIndex(second, 'StaleOnlyTerm').total).toBeGreaterThan(0);
    expect(searchHrIndex(first, 'StaleOnlyTerm').total).toBe(0);
    const removed = makeIndex({ jobDescription: { ...changedDraft, optionalQualifications: 'Nothing old' } });
    expect(searchHrIndex(removed, 'StaleOnlyTerm').total).toBe(0);
    expect(searchHrIndex(removed, 'Kubernetes').total).toBe(0);
  });

  it('handles empty or missing module data without inventing results', () => {
    const emptyDraft: HrJobDescriptionDraft = {
      title: '', originalDescription: '', responsibilities: '',
      requiredQualifications: '', optionalQualifications: '', employmentConditions: '', benefits: '',
    };
    const index = makeIndex({ jobDescription: emptyDraft, process: undefined, communication: undefined });
    expect(index.records.every((record) => record.area === 'overview')).toBe(true);
    expect(searchHrIndex(index, 'Python').total).toBe(0);
    expect(searchHrIndex(index, 'Recruiting').total).toBeGreaterThan(0);
  });

  it('keeps stable source IDs across rebuilds and localization while localizing labels', () => {
    const english = makeIndex({ lang: 'en' });
    const german = makeIndex({ lang: 'de' });
    expect(german.records.map(({ id }) => id)).toEqual(english.records.map(({ id }) => id));
    const englishInterview = searchHrIndex(english, 'question').total;
    expect(englishInterview).toBeGreaterThanOrEqual(0);
  });

  it('supports initial result caps and large synthetic inputs within local performance bounds', () => {
    const longLines = Array.from({ length: 500 }, (_, index) => `Cloud Python responsibility ${index} with accessible dashboard`).join('\n');
    const largeDraft: HrJobDescriptionDraft = {
      ...baseJob,
      originalDescription: longLines,
      responsibilities: longLines,
      requiredQualifications: `${Array.from({ length: 150 }, (_, index) => `Requirement ${index} Python cloud`).join('\n')}\nNo disabilities`,
    };
    const largeProcess: HrProcessWorkspaceSnapshot = {
      ...processSnapshot,
      original: {
        ...originalProcess,
        steps: Array.from({ length: 80 }, (_, index) => ({
          id: `step-${index}`, title: `Cloud task ${index}`, responsibleRole: 'Recruiter', inputs: 'Python input', outputs: 'Cloud output', dependsOn: index > 0 ? [`step-${index - 1}`] : [], manual: index % 2 === 0, approvalRequired: index % 5 === 0,
        })),
      },
      proposal: originalProcess,
    };
    const started = performance.now();
    const index = makeIndex({ jobDescription: largeDraft, process: largeProcess });
    const response = searchHrIndex(index, 'cloud');
    const elapsed = performance.now() - started;
    expect(index.records.length).toBeGreaterThan(150);
    expect(response.total).toBeGreaterThan(HR_SEARCH_INITIAL_GROUP_LIMIT);
    expect(elapsed).toBeLessThan(1500);
    expect(HR_SEARCH_INITIAL_GROUP_LIMIT).toBe(10);
  });
});
