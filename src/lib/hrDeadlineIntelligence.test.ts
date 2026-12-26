import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HrProcessDraft } from './hrAlphaContracts';
import type {
  HrDeadlineActivity,
  HrDeadlineDraft,
  HrDeadlineIssueKind,
} from './hrExpansionContracts';
import {
  addHrIsoDays,
  analyzeHrDeadlines,
  createHrDeadlineExample,
  diffHrIsoDays,
  parseHrIsoDate,
  reconcileHrDeadlineDraft,
} from './hrDeadlineIntelligence';

const activity = (patch: Partial<HrDeadlineActivity> & { id: string }): HrDeadlineActivity => ({
  id: patch.id,
  stepId: patch.stepId ?? patch.id,
  title: patch.title ?? patch.id,
  responsibleRole: patch.responsibleRole ?? 'Recruiting coordinator',
  dueDate: patch.dueDate ?? '2026-12-10',
  expectedDurationDays: patch.expectedDurationDays ?? 2,
  dependsOnActivityIds: patch.dependsOnActivityIds ?? [],
  confirmed: patch.confirmed ?? true,
  status: patch.status ?? 'pending',
});

const draft = (activities: readonly HrDeadlineActivity[], asOfDate = '2026-12-05'): HrDeadlineDraft => ({
  asOfDate,
  activities,
});

const kindsOf = (result: ReturnType<typeof analyzeHrDeadlines>, kind: HrDeadlineIssueKind) =>
  result.issues.filter((issue) => issue.kind === kind);

describe('analyzeHrDeadlines', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports a pending activity whose due date is before the evaluation date as overdue', () => {
    const result = analyzeHrDeadlines(draft([
      activity({ id: 'late', dueDate: '2026-12-04' }),
      activity({ id: 'ontime', dueDate: '2026-12-05' }),
      activity({ id: 'future', dueDate: '2026-12-20' }),
      activity({ id: 'done-late', dueDate: '2026-12-01', status: 'complete' }),
    ]));
    const overdue = kindsOf(result, 'overdue');
    expect(overdue).toHaveLength(1);
    expect(overdue[0].activityIds).toEqual(['late']);
    expect(overdue[0].explanation).toContain('2026-12-04');
    expect(overdue[0].explanation).toContain('2026-12-05');
    expect(overdue[0].suggestion.length).toBeGreaterThan(0);
    expect(result.evaluatedAsOfDate).toBe('2026-12-05');
  });

  it('reports a dependent activity due on/before its predecessor as a scheduling conflict', () => {
    const result = analyzeHrDeadlines(draft([
      activity({ id: 'first', dueDate: '2026-12-10' }),
      activity({ id: 'second', dueDate: '2026-12-10', dependsOnActivityIds: ['first'] }),
      activity({ id: 'earlier', dueDate: '2026-12-08', dependsOnActivityIds: ['first'] }),
    ]));
    const conflicts = kindsOf(result, 'schedulingConflict');
    expect(conflicts.map((issue) => issue.activityIds[0])).toEqual(['second', 'earlier']);
    conflicts.forEach((issue) => {
      expect(issue.activityIds).toContain('first');
      expect(issue.explanation).toContain('2026-12-10');
      expect(issue.suggestion).toContain('display-only');
    });
  });

  it('reports a dependent activity that does not have enough time after its dependency', () => {
    const result = analyzeHrDeadlines(draft([
      activity({ id: 'first', dueDate: '2026-12-10', expectedDurationDays: 1 }),
      activity({ id: 'second', dueDate: '2026-12-11', expectedDurationDays: 5, dependsOnActivityIds: ['first'] }),
      activity({ id: 'roomy', dueDate: '2026-12-20', expectedDurationDays: 5, dependsOnActivityIds: ['first'] }),
    ]));
    const conflicts = kindsOf(result, 'schedulingConflict');
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].activityIds).toEqual(['second', 'first']);
    expect(conflicts[0].explanation).toContain('5 working day(s)');
    expect(conflicts[0].explanation).toContain('2026-12-15');
    expect(conflicts[0].suggestion).toContain('display-only');
  });

  it('marks overdue and due-on-or-before predecessors with dependents as critical dependencies', () => {
    const result = analyzeHrDeadlines(draft([
      activity({ id: 'late-parent', dueDate: '2026-12-01', dependsOnActivityIds: [] }),
      activity({ id: 'child-a', dueDate: '2026-12-15', dependsOnActivityIds: ['late-parent'] }),
      activity({ id: 'due-today-parent', dueDate: '2026-12-05' }),
      activity({ id: 'child-b', dueDate: '2026-12-18', dependsOnActivityIds: ['due-today-parent'] }),
      activity({ id: 'terminal', dueDate: '2026-12-01' }),
    ]));
    expect(result.criticalDependencyActivityIds).toEqual(['late-parent', 'due-today-parent']);
    const critical = kindsOf(result, 'criticalDependency');
    expect(critical.map((issue) => issue.activityIds[0])).toEqual(['late-parent', 'due-today-parent']);
    expect(critical[0].activityIds).toContain('child-a');
    expect(critical[0].explanation).toContain('critical chain');
    expect(critical[0].suggestion).toContain('display-only');
    // A terminal overdue activity has no dependents: overdue, not critical.
    expect(kindsOf(result, 'overdue').map((issue) => issue.activityIds[0])).toEqual(['late-parent', 'terminal']);
  });

  it('marks a predecessor on a zero or negative slack chain as critical even far from the evaluation date', () => {
    const result = analyzeHrDeadlines(draft([
      activity({ id: 'tight', dueDate: '2027-01-10', expectedDurationDays: 6 }),
      activity({ id: 'dependent', dueDate: '2027-01-12', expectedDurationDays: 3, dependsOnActivityIds: ['tight'] }),
    ], '2026-12-05'));
    expect(result.criticalDependencyActivityIds).toEqual(['tight']);
    const critical = kindsOf(result, 'criticalDependency');
    expect(critical).toHaveLength(1);
    expect(critical[0].explanation).toContain('slack');
    expect(kindsOf(result, 'overdue')).toHaveLength(0);
  });

  it('reports unknown, self and cyclic dependencies as invalid dependencies without crashing', () => {
    const result = analyzeHrDeadlines(draft([
      activity({ id: 'a', dependsOnActivityIds: ['ghost', 'a'] }),
      activity({ id: 'b', dependsOnActivityIds: ['c'] }),
      activity({ id: 'c', dependsOnActivityIds: ['b'] }),
    ]));
    const invalid = kindsOf(result, 'invalidDependency');
    const byActivity = new Map(invalid.map((issue) => [issue.id, issue]));
    const unknown = invalid.find((issue) => issue.id.includes('ghost'));
    expect(unknown).toBeDefined();
    expect(unknown?.activityIds).toEqual(['a']);
    expect(unknown?.explanation).toContain('ghost');
    const self = invalid.find((issue) => issue.id.endsWith('-self'));
    expect(self?.activityIds).toEqual(['a']);
    const cycle = invalid.find((issue) => issue.id.includes('cycle'));
    expect(cycle?.activityIds).toEqual(['b', 'c']);
    expect(cycle?.explanation).toContain('cycle');
    expect(byActivity.size).toBe(invalid.length);
    invalid.forEach((issue) => expect(issue.suggestion.length).toBeGreaterThan(0));
  });

  it('reports activities with confirmed === false as unconfirmed estimates', () => {
    const result = analyzeHrDeadlines(draft([
      activity({ id: 'estimated', confirmed: false }),
      activity({ id: 'agreed', confirmed: true }),
    ]));
    const estimates = kindsOf(result, 'unconfirmedEstimate');
    expect(estimates).toHaveLength(1);
    expect(estimates[0].activityIds).toEqual(['estimated']);
    expect(estimates[0].explanation).toContain('estimate');
    expect(estimates[0].suggestion.length).toBeGreaterThan(0);
  });

  it('fails safe on invalid due dates and an invalid evaluation date', () => {
    const result = analyzeHrDeadlines({
      asOfDate: 'not-a-date',
      activities: [
        activity({ id: 'broken', dueDate: '2026-13-45' }),
        activity({ id: 'missing', dueDate: '' }),
        activity({ id: 'estimated', dueDate: '2026-12-01', confirmed: false }),
      ],
    });
    expect(result.evaluatedAsOfDate).toBe('not-a-date');
    const conflicts = kindsOf(result, 'schedulingConflict');
    expect(conflicts.map((issue) => issue.id)).toContain('invalid-as-of-date');
    expect(conflicts.map((issue) => issue.activityIds[0])).toEqual(
      expect.arrayContaining(['broken', 'missing']),
    );
    // Date-dependent checks are skipped, the rest still runs.
    expect(kindsOf(result, 'overdue')).toHaveLength(0);
    expect(kindsOf(result, 'unconfirmedEstimate')).toHaveLength(1);
  });

  it('is deterministic for the same explicit-date input regardless of the current clock', () => {
    const input = draft([
      activity({ id: 'late', dueDate: '2026-12-01', confirmed: false, dependsOnActivityIds: ['base'] }),
      activity({ id: 'base', dueDate: '2026-12-03' }),
    ]);
    const first = analyzeHrDeadlines(input);
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('clock must not be used');
    });
    const second = analyzeHrDeadlines(input);
    nowSpy.mockRestore();
    expect(second).toEqual(first);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
    expect(parseHrIsoDate('2026-12-31')).toBe(Date.UTC(2026, 11, 31));
    expect(addHrIsoDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffHrIsoDays('2026-12-31', '2027-01-01')).toBe(1);
    expect(addHrIsoDays('nope', 3)).toBeNull();
    expect(parseHrIsoDate('2026-02-30')).toBeNull();
  });

  it('never reads the system clock or starts timers in the analysis or example builder', () => {
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('clock must not be used');
    });
    const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    const intervalSpy = vi.spyOn(globalThis, 'setInterval');
    const example = createHrDeadlineExample();
    const result = analyzeHrDeadlines(example);
    expect(result.issues.length).toBeGreaterThan(0);
    expect(nowSpy).not.toHaveBeenCalled();
    expect(timeoutSpy).not.toHaveBeenCalled();
    expect(intervalSpy).not.toHaveBeenCalled();
    nowSpy.mockRestore();
    timeoutSpy.mockRestore();
    intervalSpy.mockRestore();

    const source = readFileSync('src/lib/hrDeadlineIntelligence.ts', 'utf8');
    expect(source).not.toMatch(/Date\.now\(/);
    expect(source).not.toMatch(/new Date\(\s*\)/);
    expect(source).not.toMatch(/fetch\(/);
    expect(source).not.toMatch(/localStorage|sessionStorage/);
  });
});

describe('reconcileHrDeadlineDraft', () => {
  it('updates only source-derived fields, preserves user edits and keeps orphaned activities', () => {
    const previous: HrProcessDraft = {
      name: 'before', objective: 'before', steps: [
        { id: 'a', title: 'Source A', responsibleRole: 'Role A', inputs: '', outputs: '', dependsOn: [], manual: true, approvalRequired: false },
        { id: 'b', title: 'Source B', responsibleRole: 'Role B', inputs: '', outputs: '', dependsOn: ['a'], manual: true, approvalRequired: false },
        { id: 'removed', title: 'Removed source', responsibleRole: 'Old role', inputs: '', outputs: '', dependsOn: [], manual: true, approvalRequired: false },
      ],
    };
    const next: HrProcessDraft = {
      ...previous,
      steps: [
        { ...previous.steps[0]!, title: 'Source A updated', responsibleRole: 'Role A updated' },
        { ...previous.steps[1]!, title: 'Source B updated', responsibleRole: 'Role B updated', dependsOn: [] },
        { id: 'new', title: 'New source', responsibleRole: 'New role', inputs: '', outputs: '', dependsOn: ['a'], manual: true, approvalRequired: false },
      ],
    };
    const input: HrDeadlineDraft = {
      asOfDate: '2026-12-05',
      activities: [
        activity({ id: 'deadline-a', stepId: 'a', title: 'Source A', responsibleRole: 'Role A', dueDate: '2026-12-20', expectedDurationDays: 8, dependsOnActivityIds: [], confirmed: true }),
        activity({ id: 'deadline-b', stepId: 'b', title: 'My edited title', responsibleRole: 'My edited role', dueDate: '2026-12-15', expectedDurationDays: 4, dependsOnActivityIds: ['deadline-ghost'], confirmed: false }),
        activity({ id: 'deadline-removed', stepId: 'removed', title: 'Removed source', responsibleRole: 'Old role', dueDate: '2026-12-10' }),
      ],
    };
    const before = structuredClone(input);
    const result = reconcileHrDeadlineDraft(previous, next, input);
    expect(result.asOfDate).toBe('2026-12-05');
    expect(result.activities[0]).toMatchObject({ title: 'Source A updated', responsibleRole: 'Role A updated', dueDate: '2026-12-20', expectedDurationDays: 8, confirmed: true });
    expect(result.activities[1]).toMatchObject({ title: 'My edited title', responsibleRole: 'My edited role', dueDate: '2026-12-15', expectedDurationDays: 4, dependsOnActivityIds: ['deadline-ghost'], confirmed: false });
    expect(result.activities[2]).toMatchObject({ id: 'deadline-removed', stepId: 'removed', title: 'Removed source' });
    expect(result.activities[3]).toMatchObject({ id: 'deadline-new', stepId: 'new', title: 'New source', dueDate: '', expectedDurationDays: 0, confirmed: false, dependsOnActivityIds: ['deadline-a'] });
    expect(input).toEqual(before);
  });
});

describe('createHrDeadlineExample', () => {
  it('derives a deterministic example from a process without mutating it', () => {
    const process: HrProcessDraft = {
      name: 'Synthetic hiring handover',
      objective: 'Synthetic objective used only for this test.',
      steps: [
        {
          id: 'step-a',
          title: 'Prepare offer',
          responsibleRole: 'HR business partner',
          inputs: 'Draft',
          outputs: 'Offer letter',
          dependsOn: [],
          manual: true,
          approvalRequired: false,
        },
        {
          id: 'step-b',
          title: 'Review offer',
          responsibleRole: 'Hiring manager',
          inputs: 'Offer letter',
          outputs: 'Approved offer',
          dependsOn: ['step-a'],
          manual: true,
          approvalRequired: true,
        },
        {
          id: 'step-c',
          title: 'Send offer',
          responsibleRole: 'Recruiting coordinator',
          inputs: 'Approved offer',
          outputs: 'Sent offer',
          dependsOn: ['step-b'],
          manual: true,
          approvalRequired: false,
        },
      ],
    };
    const snapshot = JSON.stringify(process);
    const first = createHrDeadlineExample(process);
    const second = createHrDeadlineExample(process);
    expect(JSON.stringify(process)).toBe(snapshot);
    expect(first).toEqual(second);
    expect(first.asOfDate).toBe('2026-12-01');
    expect(first.activities.map((item) => item.stepId)).toEqual(['step-a', 'step-b', 'step-c']);
    expect(first.activities.map((item) => item.id)).toEqual([
      'deadline-step-a',
      'deadline-step-b',
      'deadline-step-c',
    ]);
    expect(first.activities[1].dependsOnActivityIds).toEqual(['deadline-step-a']);
    expect(first.activities.every((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate))).toBe(true);
    expect(first.activities.every((item) => item.expectedDurationDays > 0)).toBe(true);
    const confirmed = first.activities.filter((item) => item.confirmed);
    const estimated = first.activities.filter((item) => !item.confirmed);
    expect(confirmed.length).toBeGreaterThan(0);
    expect(estimated.length).toBeGreaterThan(0);
    expect(first.activities.some((item) => item.status === 'complete')).toBe(true);
    // Fresh objects on every call: the returned draft never aliases the process.
    expect(first.activities[0]).not.toBe(second.activities[0]);
    expect(first.activities[0].dependsOnActivityIds).not.toBe(second.activities[0].dependsOnActivityIds);
  });

  it('falls back to the default synthetic process and still analyses cleanly', () => {
    const example = createHrDeadlineExample();
    expect(example.activities.length).toBeGreaterThan(1);
    expect(example.asOfDate).toBe('2026-12-01');
    const result = analyzeHrDeadlines(example);
    expect(result.evaluatedAsOfDate).toBe('2026-12-01');
    expect(kindsOf(result, 'invalidDependency')).toHaveLength(0);
    // The synthetic example includes one deliberate ordering conflict so the
    // conflict section is populated out of the box.
    expect(kindsOf(result, 'schedulingConflict')).toHaveLength(1);
    // The synthetic example deliberately mixes overdue, critical and estimated findings.
    expect(kindsOf(result, 'overdue').length).toBeGreaterThan(0);
    expect(kindsOf(result, 'criticalDependency').length).toBeGreaterThan(0);
    expect(kindsOf(result, 'unconfirmedEstimate').length).toBeGreaterThan(0);
    expect(result.criticalDependencyActivityIds.length).toBeGreaterThan(0);
  });

  it('tolerates an empty or malformed process without throwing', () => {
    const empty = createHrDeadlineExample({ name: '', objective: '', steps: [] });
    expect(empty.activities).toEqual([]);
    expect(analyzeHrDeadlines(empty).issues).toEqual([]);
    const malformed = createHrDeadlineExample(undefined as unknown as HrProcessDraft);
    expect(malformed.activities.length).toBeGreaterThan(0);
  });
});
