import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n';
import type { HrProcessDraft } from '../lib/hrAlphaContracts';
import type {
  HrDeadlineActivity,
  HrDeadlineAnalysis,
  HrDeadlineDraft,
  HrDeadlineIssueKind,
} from '../lib/hrExpansionContracts';
import { createHrProcessExample } from '../lib/hrProcessAnalysis';
import { analyzeHrDeadlines, createHrDeadlineExample, reconcileHrDeadlineDraft } from '../lib/hrDeadlineIntelligence';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';

interface HrDeadlineWorkspaceProps {
  process?: HrProcessDraft;
  draft?: HrDeadlineDraft;
  onDraftChange?: (draft: HrDeadlineDraft) => void;
}

type PendingDeadlineResolution =
  | { kind: 'dependency'; activityId: string; dependencyId: string }
  | { kind: 'orphan'; activityId: string };

const ISSUE_KINDS: readonly HrDeadlineIssueKind[] = [
  'overdue',
  'schedulingConflict',
  'criticalDependency',
  'invalidDependency',
  'unconfirmedEstimate',
];

/**
 * Local-only deadline workspace. Edits stay in React state; nothing is
 * persisted, scheduled, notified or sent anywhere. Analysis and suggestions
 * are display-only and never applied automatically.
 */
export default function HrDeadlineWorkspace({ process, draft: controlledDraft, onDraftChange }: HrDeadlineWorkspaceProps) {
  const { t } = useLang();
  const [localDraft, setLocalDraft] = useState<HrDeadlineDraft>(() => createHrDeadlineExample(process ?? createHrProcessExample()));
  const draft = controlledDraft ?? localDraft;
  const previousProcessRef = useRef(process ?? createHrProcessExample());
  const [pendingResolution, setPendingResolution] = useState<PendingDeadlineResolution | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(dialogRef, pendingResolution !== null, () => setPendingResolution(null));

  useEffect(() => {
    if (controlledDraft !== undefined || !process) return;
    const previousProcess = previousProcessRef.current;
    if (previousProcess === process) return;
    setLocalDraft((current) => reconcileHrDeadlineDraft(previousProcess, process, current));
    previousProcessRef.current = process;
  }, [controlledDraft, process]);

  const updateDraft = (update: (current: HrDeadlineDraft) => HrDeadlineDraft) => {
    const next = update(draft);
    if (onDraftChange) onDraftChange(next);
    else setLocalDraft(next);
  };
  const analysis: HrDeadlineAnalysis = useMemo(() => analyzeHrDeadlines(draft), [draft]);

  const loadExample = () => updateDraft(() => createHrDeadlineExample(process));

  const updateActivity = (id: string, patch: Partial<HrDeadlineActivity>) => {
    updateDraft((current) => ({
      ...current,
      activities: current.activities.map((activity) =>
        activity.id === id ? { ...activity, ...patch } : activity),
    }));
  };

  const updateDependencies = (id: string, raw: string) => {
    updateActivity(id, {
      dependsOnActivityIds: raw
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
    });
  };

  const activityTitle = (id: string): string =>
    draft.activities.find((activity) => activity.id === id)?.title || t('hr03.common.unnamedStep');

  const criticalIds = new Set(analysis.criticalDependencyActivityIds);
  const knownActivityIds = new Set(draft.activities.map((activity) => activity.id));
  const knownProcessStepIds = process ? new Set(process.steps.map((step) => step.id)) : null;
  const isCyclicReference = (sourceId: string, dependencyId: string): boolean => {
    const visited = new Set<string>();
    const queue = [dependencyId];
    while (queue.length > 0) {
      const currentId = queue.shift();
      if (!currentId) continue;
      if (currentId === sourceId) return true;
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      const current = draft.activities.find((activity) => activity.id === currentId);
      if (current) queue.push(...current.dependsOnActivityIds);
    }
    return false;
  };

  const renderIssues = (kind: HrDeadlineIssueKind) => {
    const issues = analysis.issues.filter((issue) => issue.kind === kind);
    return (
      <section
        key={kind}
        className="hr-alpha-process__analysis"
        data-hr-deadline-section={kind}
        aria-label={t(`hrAlpha.deadline.section.${kind}`)}
      >
        <h4>{t(`hrAlpha.deadline.section.${kind}`)}</h4>
        {issues.length === 0 ? (
          <p data-hr-deadline-no-issues={kind}>{t('hrAlpha.deadline.noIssues')}</p>
        ) : (
          <ul>
            {issues.map((issue) => {
              const labels = issue.activityIds.map(activityTitle);
              const dates = issue.activityIds
                .map((id) => draft.activities.find((activity) => activity.id === id)?.dueDate)
                .filter((date): date is string => Boolean(date));
              return (
                <li key={issue.id} id={`hr-search-deadline-issue-${issue.id}`} data-hr-deadline-issue={issue.id} data-hr-deadline-issue-kind={issue.kind}>
                  <strong>{t(`hrAlpha.deadline.section.${issue.kind}`)}</strong>
                  <p>{t(`hr03.deadline.explanation.${issue.kind}`, { activities: labels.join(', '), date: dates[0] ?? '' })}</p>
                  <p>{t('hrAlpha.deadline.suggestionLabel')}</p>
                  <p>{t(`hr03.deadline.suggestion.${issue.kind}`, { activities: labels.join(', '), date: dates[0] ?? '' })}</p>
                  <div>
                    <p>{t('hrAlpha.deadline.affectedActivities')}</p>
                    <ul>{labels.map((title, index) => <li key={`${issue.id}-${index}`}>{title}</li>)}</ul>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  };

  return (
    <section
      className="hr-alpha-workspace"
      data-hr-deadline-workspace
      data-dialog-scope
      aria-labelledby="hr-deadline-title"
    >
      <h2 id="hr-deadline-title" data-dialog-return-focus tabIndex={-1}>
        {t('hrAlpha.deadline.heading')}
      </h2>
      <p data-hr-deadline-local-only>{t('hrAlpha.deadline.localOnly')}</p>
      <p data-hr-deadline-no-scheduler>{t('hrAlpha.deadline.noScheduler')}</p>
      <button type="button" data-hr-deadline-load-example onClick={loadExample}>
        {t('hrAlpha.deadline.loadExample')}
      </button>

      <section aria-label={t('hrAlpha.deadline.asOfDate')} data-hr-deadline-as-of>
        <h3>{t('hrAlpha.deadline.asOfDate')}</h3>
        <label>
          {t('hrAlpha.deadline.asOfDateLabel')}
          <input
            type="date"
            data-hr-deadline-as-of-input
            value={draft.asOfDate}
            onChange={(event) => updateDraft((current) => ({ ...current, asOfDate: event.target.value }))}
          />
        </label>
        <p data-hr-deadline-evaluated-as-of={analysis.evaluatedAsOfDate}>
          {t('hrAlpha.deadline.evaluatedAsOf', { date: analysis.evaluatedAsOfDate })}
        </p>
      </section>

      <section aria-label={t('hrAlpha.deadline.activities')} data-hr-deadline-activities>
        <h3>{t('hrAlpha.deadline.activities')}</h3>
        {draft.activities.length === 0 ? (
          <p data-hr-deadline-no-activities>{t('hrAlpha.deadline.noActivities')}</p>
        ) : (
          draft.activities.map((activity) => (
            <fieldset
              key={activity.id}
              id={`hr-search-deadline-activity-${activity.id}`}
              data-hr-deadline-activity={activity.id}
              data-hr-deadline-critical={criticalIds.has(activity.id) ? 'true' : 'false'}
              data-hr-deadline-orphaned={knownProcessStepIds && !knownProcessStepIds.has(activity.stepId) ? 'true' : 'false'}
            >
              <legend>{activity.title.trim() || t('hr03.common.unnamedStep')}</legend>
              {knownProcessStepIds && !knownProcessStepIds.has(activity.stepId) ? (
                <div data-hr-deadline-orphan-warning>
                  <p>{t('hr03.deadline.orphanedSource', { title: activity.title || activity.stepId })}</p>
                  <button
                    type="button"
                    data-hr-deadline-remove-orphan={activity.id}
                    onClick={() => setPendingResolution({ kind: 'orphan', activityId: activity.id })}
                  >
                    {t('hr03.deadline.removeOrphanedActivity')}
                  </button>
                </div>
              ) : null}
              <p
                data-hr-deadline-badge={activity.id}
                data-hr-deadline-badge-kind={activity.confirmed ? 'confirmed' : 'estimate'}
              >
                {activity.confirmed
                  ? t('hrAlpha.deadline.badge.confirmed')
                  : t('hrAlpha.deadline.badge.estimate')}
              </p>
              {criticalIds.has(activity.id) ? (
                <p data-hr-deadline-critical-note>{t('hrAlpha.deadline.criticalHighlight')}</p>
              ) : null}
              <label>
                {t('hrAlpha.deadline.activityTitle')}
                <input
                  value={activity.title}
                  onChange={(event) => updateActivity(activity.id, { title: event.target.value })}
                />
              </label>
              <label>
                {t('hrAlpha.deadline.responsibleRole')}
                <input
                  value={activity.responsibleRole}
                  onChange={(event) => updateActivity(activity.id, { responsibleRole: event.target.value })}
                />
              </label>
              <label>
                {t('hrAlpha.deadline.dueDate')}
                <input
                  type="date"
                  data-hr-deadline-due-input={activity.id}
                  value={activity.dueDate}
                  onChange={(event) => updateActivity(activity.id, { dueDate: event.target.value })}
                />
              </label>
              <label>
                {t('hrAlpha.deadline.expectedDurationDays')}
                <input
                  type="number"
                  min={0}
                  data-hr-deadline-duration-input={activity.id}
                  value={activity.expectedDurationDays}
                  onChange={(event) => {
                    const parsed = Number(event.target.value);
                    updateActivity(activity.id, {
                      expectedDurationDays: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
                    });
                  }}
                />
              </label>
              <label>
                {t('hrAlpha.deadline.confirmed')}
                <input
                  type="checkbox"
                  data-hr-deadline-confirmed-input={activity.id}
                  checked={activity.confirmed}
                  onChange={(event) => updateActivity(activity.id, { confirmed: event.target.checked })}
                />
              </label>
              <label>
                {t('hrAlpha.deadline.status')}
                <select
                  data-hr-deadline-status-input={activity.id}
                  value={activity.status}
                  onChange={(event) =>
                    updateActivity(activity.id, { status: event.target.value === 'complete' ? 'complete' : 'pending' })}
                >
                  <option value="pending">{t('hrAlpha.deadline.statusPending')}</option>
                  <option value="complete">{t('hrAlpha.deadline.statusComplete')}</option>
                </select>
              </label>
              <label>
                {t('hrAlpha.deadline.dependencies')}
                <input
                  data-hr-deadline-dependencies-input={activity.id}
                  value={activity.dependsOnActivityIds.join(', ')}
                  onChange={(event) => updateDependencies(activity.id, event.target.value)}
                />
              </label>
              {activity.dependsOnActivityIds
                .filter((dependencyId) => dependencyId === activity.id
                  || !knownActivityIds.has(dependencyId)
                  || isCyclicReference(activity.id, dependencyId))
                .map((dependencyId) => (
                  <div key={`${activity.id}-${dependencyId}`} data-hr-deadline-invalid-reference={dependencyId}>
                    <p>{t('hr03.deadline.invalidDependencyReference', { dependency: dependencyId })}</p>
                    <button
                      type="button"
                      data-hr-deadline-resolve-dependency={`${activity.id}:${dependencyId}`}
                      onClick={() => setPendingResolution({ kind: 'dependency', activityId: activity.id, dependencyId })}
                    >
                      {t('hr03.deadline.resolveDependency')}
                    </button>
                  </div>
                ))}
            </fieldset>
          ))
        )}
      </section>

      <section aria-label={t('hrAlpha.deadline.analysis')} data-hr-deadline-analysis>
        <h3>{t('hrAlpha.deadline.analysis')}</h3>
        {ISSUE_KINDS.map(renderIssues)}
      </section>
      {pendingResolution ? (
        <div
          ref={dialogRef}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="hr03-deadline-resolution-title"
          aria-describedby="hr03-deadline-resolution-body"
          tabIndex={-1}
          data-hr-deadline-resolution-dialog
        >
          <h3 id="hr03-deadline-resolution-title">{t('hr03.deadline.confirmResolutionTitle')}</h3>
          <p id="hr03-deadline-resolution-body">
            {pendingResolution.kind === 'dependency'
              ? t('hr03.deadline.confirmRemoveDependencyBody', { dependency: pendingResolution.dependencyId })
              : t('hr03.deadline.confirmRemoveOrphanBody')}
          </p>
          <button
            type="button"
            data-dialog-initial-focus
            data-hr-deadline-confirm-resolution
            onClick={() => {
              if (pendingResolution.kind === 'dependency') {
                const activity = draft.activities.find((item) => item.id === pendingResolution.activityId);
                updateActivity(pendingResolution.activityId, {
                  dependsOnActivityIds: activity?.dependsOnActivityIds.filter((id) => id !== pendingResolution.dependencyId) ?? [],
                });
              } else {
                updateDraft((current) => ({
                  ...current,
                  activities: current.activities.filter((item) => item.id !== pendingResolution.activityId),
                }));
              }
              setPendingResolution(null);
            }}
          >
            {t(pendingResolution.kind === 'dependency'
              ? 'hr03.deadline.confirmRemoveDependency'
              : 'hr03.deadline.confirmRemoveActivity')}
          </button>
          <button type="button" data-hr-deadline-cancel-resolution onClick={() => setPendingResolution(null)}>
            {t('hr03.deadline.cancelResolution')}
          </button>
        </div>
      ) : null}
    </section>
  );
}
