import type { HrProcessDraft } from './hrAlphaContracts';
import { createHrProcessExample } from './hrProcessAnalysis';
import type {
  HrDeadlineActivity,
  HrDeadlineAnalysis,
  HrDeadlineDraft,
  HrDeadlineIssue,
} from './hrExpansionContracts';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/**
 * Parse an explicit ISO calendar date (YYYY-MM-DD) into a UTC epoch day.
 * Every argument is supplied by the caller; the current clock is never read.
 * Invalid or missing values return null so callers fail safe instead of crashing.
 */
export const parseHrIsoDate = (value: unknown): number | null => {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) return null;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  const epoch = Date.UTC(year, month - 1, day);
  const roundTrip = new Date(epoch);
  if (
    roundTrip.getUTCFullYear() !== year
    || roundTrip.getUTCMonth() !== month - 1
    || roundTrip.getUTCDate() !== day
  ) return null;
  return epoch;
};

/** Format a UTC epoch day back to YYYY-MM-DD using only the supplied value. */
export const formatHrIsoDate = (epochMs: number): string => {
  const date = new Date(epochMs);
  const pad = (part: number): string => String(part).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

/** Deterministic UTC calendar-date addition; returns null for invalid input. */
export const addHrIsoDays = (value: string, days: number): string | null => {
  const epoch = parseHrIsoDate(value);
  if (epoch === null || !Number.isFinite(days)) return null;
  return formatHrIsoDate(epoch + Math.trunc(days) * DAY_MS);
};

/** Whole calendar days from `from` to `to` (positive when `to` is later); null if either date is invalid. */
export const diffHrIsoDays = (from: string, to: string): number | null => {
  const start = parseHrIsoDate(from);
  const end = parseHrIsoDate(to);
  if (start === null || end === null) return null;
  return Math.round((end - start) / DAY_MS);
};

const durationDaysOf = (activity: HrDeadlineActivity): number => {
  const value = Number(activity.expectedDurationDays);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.trunc(value);
};

const labelOf = (activity: HrDeadlineActivity): string => activity.title || activity.id;

const dependenciesOf = (activity: HrDeadlineActivity): readonly string[] => {
  if (!Array.isArray(activity.dependsOnActivityIds)) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  activity.dependsOnActivityIds.forEach((id) => {
    if (typeof id === 'string' && id.length > 0 && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  });
  return ids;
};

const makeSink = (bucket: HrDeadlineIssue[], usedIds: Set<string>) => (issue: HrDeadlineIssue): void => {
  let id = issue.id;
  let suffix = 2;
  while (usedIds.has(id)) {
    id = `${issue.id}#${suffix}`;
    suffix += 1;
  }
  usedIds.add(id);
  bucket.push({ ...issue, id });
};

/**
 * Deterministic, local-only deadline analysis. All date arithmetic is UTC
 * calendar-date math driven only by `draft.asOfDate` and the explicit ISO
 * dates inside the draft. The current clock, network, AI provider, storage,
 * timers, notifications and calendars are never used. Invalid or missing
 * dates fail safe: the affected check is skipped and explained as an issue.
 */
export function analyzeHrDeadlines(draft: HrDeadlineDraft): HrDeadlineAnalysis {
  const activities: HrDeadlineActivity[] = Array.isArray(draft?.activities)
    ? draft.activities.filter(
      (activity): activity is HrDeadlineActivity =>
        Boolean(activity) && typeof activity.id === 'string' && activity.id.length > 0,
    )
    : [];
  const asOfDate = typeof draft?.asOfDate === 'string' ? draft.asOfDate : '';
  const asOfEpoch = parseHrIsoDate(asOfDate);

  const byId = new Map<string, HrDeadlineActivity>();
  activities.forEach((activity) => {
    if (!byId.has(activity.id)) byId.set(activity.id, activity);
  });

  const overdueIssues: HrDeadlineIssue[] = [];
  const conflictIssues: HrDeadlineIssue[] = [];
  const criticalIssues: HrDeadlineIssue[] = [];
  const dependencyIssues: HrDeadlineIssue[] = [];
  const estimateIssues: HrDeadlineIssue[] = [];
  const usedIssueIds = new Set<string>();
  const takeOverdue = makeSink(overdueIssues, usedIssueIds);
  const takeConflict = makeSink(conflictIssues, usedIssueIds);
  const takeCritical = makeSink(criticalIssues, usedIssueIds);
  const takeDependency = makeSink(dependencyIssues, usedIssueIds);
  const takeEstimate = makeSink(estimateIssues, usedIssueIds);

  if (asOfDate === '' || asOfEpoch === null) {
    takeConflict({
      id: 'invalid-as-of-date',
      kind: 'schedulingConflict',
      activityIds: [],
      explanation: `The evaluation date “${asOfDate || '(missing)'}” is not a valid YYYY-MM-DD calendar date. Overdue, due-on/before and slack checks were skipped; dependency and estimate checks still ran.`,
      suggestion: 'Enter a valid evaluation date (YYYY-MM-DD) before relying on overdue or critical-dependency results.',
    });
  }

  const dependentsByActivityId = new Map<string, HrDeadlineActivity[]>();
  activities.forEach((activity) => {
    dependenciesOf(activity).forEach((dependencyId) => {
      const predecessor = byId.get(dependencyId);
      if (!predecessor || predecessor.id === activity.id) return;
      const current = dependentsByActivityId.get(predecessor.id) ?? [];
      if (!current.some((item) => item.id === activity.id)) {
        dependentsByActivityId.set(predecessor.id, [...current, activity]);
      }
    });
  });

  activities.forEach((activity) => {
    const dueEpoch = parseHrIsoDate(activity.dueDate);

    if (dueEpoch === null) {
      takeConflict({
        id: `invalid-due-date-${activity.id}`,
        kind: 'schedulingConflict',
        activityIds: [activity.id],
        explanation: `The due date “${String(activity.dueDate)}” for “${labelOf(activity)}” is not a valid YYYY-MM-DD calendar date. Overdue, conflict and slack checks were skipped for this activity; the other checks still ran.`,
        suggestion: 'Enter a valid due date (YYYY-MM-DD) so this activity can be scheduled and evaluated.',
      });
    } else if (asOfEpoch !== null && activity.status === 'pending' && dueEpoch < asOfEpoch) {
      const daysLate = Math.round((asOfEpoch - dueEpoch) / DAY_MS);
      takeOverdue({
        id: `overdue-${activity.id}`,
        kind: 'overdue',
        activityIds: [activity.id],
        explanation: `“${labelOf(activity)}” is still pending and was due on ${activity.dueDate}, ${daysLate} day(s) before the evaluation date ${asOfDate}.`,
        suggestion: `Confirm with ${activity.responsibleRole || 'the responsible role'} whether the date was met, agree a new date, or mark the activity complete.`,
      });
    }

    if (activity.confirmed === false) {
      takeEstimate({
        id: `estimate-${activity.id}`,
        kind: 'unconfirmedEstimate',
        activityIds: [activity.id],
        explanation: `The due date ${activity.dueDate || '(missing)'} for “${labelOf(activity)}” is explicitly marked as an estimate (not confirmed) and must not be treated as an agreed deadline.`,
        suggestion: `Confirm the date with ${activity.responsibleRole || 'the responsible role'} or keep it clearly labelled as an estimate in planning.`,
      });
    }

    dependenciesOf(activity).forEach((dependencyId) => {
      if (dependencyId === activity.id) {
        takeDependency({
          id: `invalid-dependency-${activity.id}-self`,
          kind: 'invalidDependency',
          activityIds: [activity.id],
          explanation: `“${labelOf(activity)}” lists itself as a dependency, so it can never be ordered relative to its own deadline.`,
          suggestion: 'Remove the self-dependency so the activity can be scheduled.',
        });
        return;
      }
      const predecessor = byId.get(dependencyId);
      if (!predecessor) {
        takeDependency({
          id: `invalid-dependency-${activity.id}-${dependencyId}`,
          kind: 'invalidDependency',
          activityIds: [activity.id],
          explanation: `“${labelOf(activity)}” depends on the unknown activity id “${dependencyId}”, which is not part of this deadline draft.`,
          suggestion: 'Correct or remove the unknown dependency id; it is ignored by the date checks.',
        });
        return;
      }

      const predecessorEpoch = parseHrIsoDate(predecessor.dueDate);
      if (dueEpoch === null || predecessorEpoch === null) return;
      if (dueEpoch <= predecessorEpoch) {
        takeConflict({
          id: `conflict-${activity.id}-${dependencyId}`,
          kind: 'schedulingConflict',
          activityIds: [activity.id, predecessor.id],
          explanation: `“${labelOf(activity)}” is due on ${activity.dueDate}, on or before its dependency “${labelOf(predecessor)}” (${predecessor.id}) which is due on ${predecessor.dueDate}; a dependent activity cannot be due before the work it waits for.`,
          suggestion: `Move “${labelOf(activity)}” after ${predecessor.dueDate}, or bring “${labelOf(predecessor)}” forward. This suggestion is display-only and is never applied automatically.`,
        });
        return;
      }
      const duration = durationDaysOf(activity);
      const bufferEpoch = predecessorEpoch + duration * DAY_MS;
      if (bufferEpoch > dueEpoch) {
        takeConflict({
          id: `conflict-${activity.id}-${dependencyId}`,
          kind: 'schedulingConflict',
          activityIds: [activity.id, predecessor.id],
          explanation: `“${labelOf(activity)}” needs about ${duration} working day(s) after its dependency “${labelOf(predecessor)}” (due ${predecessor.dueDate}) and would finish around ${formatHrIsoDate(bufferEpoch)}, which is after its own due date ${activity.dueDate}.`,
          suggestion: `Add at least ${Math.round((bufferEpoch - dueEpoch) / DAY_MS)} day(s) of buffer, extend the due date, or reduce the expected duration. This suggestion is display-only and is never applied automatically.`,
        });
      }
    });
  });

  // Dependency cycles (known, non-self edges only) are reported once per cycle.
  const stateById = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];
  const seenCycleKeys = new Set<string>();
  const orderIndex = (id: string): number => activities.findIndex((item) => item.id === id);
  const visit = (activityId: string): void => {
    stateById.set(activityId, 'visiting');
    stack.push(activityId);
    const activity = byId.get(activityId);
    if (activity) {
      dependenciesOf(activity).forEach((dependencyId) => {
        if (dependencyId === activityId || !byId.has(dependencyId)) return;
        const dependencyState = stateById.get(dependencyId);
        if (dependencyState === 'visiting') {
          const start = stack.indexOf(dependencyId);
          const rawCycle = start >= 0 ? stack.slice(start) : [dependencyId, activityId];
          let pivot = 0;
          rawCycle.forEach((id, index) => {
            if (orderIndex(id) < orderIndex(rawCycle[pivot])) pivot = index;
          });
          const cycle = [...rawCycle.slice(pivot), ...rawCycle.slice(0, pivot)];
          const key = cycle.join(' ');
          if (!seenCycleKeys.has(key)) {
            seenCycleKeys.add(key);
            takeDependency({
              id: `invalid-dependency-cycle-${cycle.join('-')}`,
              kind: 'invalidDependency',
              activityIds: cycle,
              explanation: `Dependency cycle detected: ${cycle.map((id) => `“${labelOf(byId.get(id) as HrDeadlineActivity)}”`).join(' → ')} and back to the first. Deadlines on this chain cannot be ordered, so their date checks are unreliable.`,
              suggestion: 'Remove or reverse one dependency so the chain has a clear starting activity. This suggestion is display-only and is never applied automatically.',
            });
          }
        } else if (!dependencyState) {
          visit(dependencyId);
        }
      });
    }
    stack.pop();
    stateById.set(activityId, 'done');
  };
  byId.forEach((_activity, activityId) => {
    if (!stateById.has(activityId)) visit(activityId);
  });

  const criticalDependencyActivityIds: string[] = [];
  activities.forEach((activity) => {
    const dependents = dependentsByActivityId.get(activity.id) ?? [];
    if (dependents.length === 0) return;
    const dueEpoch = parseHrIsoDate(activity.dueDate);
    const reasons: string[] = [];
    if (dueEpoch !== null && asOfEpoch !== null) {
      if (activity.status === 'pending' && dueEpoch < asOfEpoch) {
        reasons.push(`it is overdue (due ${activity.dueDate}, evaluation date ${asOfDate})`);
      } else if (dueEpoch <= asOfEpoch) {
        reasons.push(`it is due on or before the evaluation date (${activity.dueDate} <= ${asOfDate})`);
      }
    }
    dependents.forEach((dependent) => {
      const dependentEpoch = parseHrIsoDate(dependent.dueDate);
      if (dueEpoch === null || dependentEpoch === null) return;
      const slackDays = Math.round((dependentEpoch - dueEpoch) / DAY_MS) - durationDaysOf(dependent);
      if (slackDays <= 0) {
        reasons.push(`the chain to “${labelOf(dependent)}” (due ${dependent.dueDate}) has ${slackDays} day(s) of slack`);
      }
    });
    if (reasons.length === 0) return;
    criticalDependencyActivityIds.push(activity.id);
    takeCritical({
      id: `critical-${activity.id}`,
      kind: 'criticalDependency',
      activityIds: [activity.id, ...dependents.map((dependent) => dependent.id)],
      explanation: `“${labelOf(activity)}” (${activity.id}) has ${dependents.length} dependent activity(ies) and sits on a critical chain because ${reasons.join('; ')}.`,
      suggestion: `Prioritise this activity, confirm its date with ${activity.responsibleRole || 'the responsible role'}, or shift the dependent deadlines. This suggestion is display-only and is never applied automatically.`,
    });
  });

  const issues: readonly HrDeadlineIssue[] = [
    ...overdueIssues,
    ...conflictIssues,
    ...criticalIssues,
    ...dependencyIssues,
    ...estimateIssues,
  ];

  return { issues, evaluatedAsOfDate: asOfDate, criticalDependencyActivityIds };
}

const EXAMPLE_AS_OF_DATE = '2026-12-01';
const EXAMPLE_DUE_OFFSET_DAYS: readonly number[] = [-7, -1, -2, 4, 6, 8];
const EXAMPLE_DURATION_DAYS: readonly number[] = [3, 2, 1, 1, 2, 3];
const ACTIVITY_ID_PREFIX = 'deadline-';

/**
 * Deterministic synthetic deadline draft derived from a process (or the
 * default synthetic interview-coordination process). Offsets, durations,
 * confirmation flags and statuses are fixed table lookups keyed by step
 * index — never by the current clock — so repeated calls are identical.
 * The source process is only read; it is never mutated.
 */
export function createHrDeadlineExample(process?: HrProcessDraft): HrDeadlineDraft {
  const source = process ?? createHrProcessExample();
  const steps = Array.isArray(source?.steps) ? source.steps : [];
  const seenStepIds = new Set<string>();
  const activities: HrDeadlineActivity[] = [];

  steps.forEach((step) => {
    if (!step || typeof step.id !== 'string' || step.id.length === 0 || seenStepIds.has(step.id)) return;
    seenStepIds.add(step.id);
    const index = activities.length;
    const dependsOn: readonly string[] = Array.isArray(step.dependsOn) ? step.dependsOn : [];
    activities.push({
      id: `${ACTIVITY_ID_PREFIX}${step.id}`,
      stepId: step.id,
      title: step.title,
      responsibleRole: step.responsibleRole,
      dueDate: addHrIsoDays(EXAMPLE_AS_OF_DATE, EXAMPLE_DUE_OFFSET_DAYS[index % EXAMPLE_DUE_OFFSET_DAYS.length]) ?? EXAMPLE_AS_OF_DATE,
      expectedDurationDays: EXAMPLE_DURATION_DAYS[index % EXAMPLE_DURATION_DAYS.length],
      dependsOnActivityIds: dependsOn
        .filter((dependencyId): dependencyId is string => typeof dependencyId === 'string' && dependencyId.length > 0)
        .map((dependencyId) => `${ACTIVITY_ID_PREFIX}${dependencyId}`),
      confirmed: index % 2 === 0,
      status: index % 3 === 2 ? 'complete' : 'pending',
    });
  });

  return { asOfDate: EXAMPLE_AS_OF_DATE, activities };
}

const deadlineActivityId = (stepId: string): string => `deadline-${stepId}`;

const sameIds = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every((value, index) => value === right[index]);

/**
 * Reconcile a deadline draft when its source process changes. User-authored
 * deadline fields and orphaned activities are retained; only title, role and
 * dependencies that still exactly match the prior source snapshot are synced.
 * New steps receive blank dates/zero duration rather than invented estimates.
 */
export function reconcileHrDeadlineDraft(
  previousProcess: HrProcessDraft,
  nextProcess: HrProcessDraft,
  draft: HrDeadlineDraft,
): HrDeadlineDraft {
  const previousById = new Map(previousProcess.steps.map((step) => [step.id, step]));
  const nextById = new Map(nextProcess.steps.map((step) => [step.id, step]));
  const activityByStepId = new Map(draft.activities.map((activity) => [activity.stepId, activity]));
  const activities = draft.activities.map((activity) => {
    const previousStep = previousById.get(activity.stepId);
    const nextStep = nextById.get(activity.stepId);
    if (!previousStep || !nextStep) return activity;
    const previousDependencies = previousStep.dependsOn.map(deadlineActivityId);
    const nextDependencies = nextStep.dependsOn.map(deadlineActivityId);
    return {
      ...activity,
      title: activity.title === previousStep.title ? nextStep.title : activity.title,
      responsibleRole: activity.responsibleRole === previousStep.responsibleRole
        ? nextStep.responsibleRole
        : activity.responsibleRole,
      dependsOnActivityIds: sameIds(activity.dependsOnActivityIds, previousDependencies)
        ? nextDependencies
        : [...activity.dependsOnActivityIds],
    };
  });

  nextProcess.steps.forEach((step) => {
    if (activityByStepId.has(step.id)) return;
    activities.push({
      id: deadlineActivityId(step.id),
      stepId: step.id,
      title: step.title,
      responsibleRole: step.responsibleRole,
      dueDate: '',
      expectedDurationDays: 0,
      dependsOnActivityIds: step.dependsOn.map(deadlineActivityId),
      confirmed: false,
      status: 'pending',
    });
  });

  return { asOfDate: draft.asOfDate, activities };
}
