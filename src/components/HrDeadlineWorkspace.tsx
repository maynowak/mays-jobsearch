import { useMemo, useState } from 'react';
import { useLang } from '../i18n';
import type { HrProcessDraft } from '../lib/hrAlphaContracts';
import type {
  HrDeadlineActivity,
  HrDeadlineAnalysis,
  HrDeadlineDraft,
  HrDeadlineIssueKind,
} from '../lib/hrExpansionContracts';
import { analyzeHrDeadlines, createHrDeadlineExample } from '../lib/hrDeadlineIntelligence';

interface HrDeadlineWorkspaceProps {
  process?: HrProcessDraft;
}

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
export default function HrDeadlineWorkspace({ process }: HrDeadlineWorkspaceProps) {
  const { t } = useLang();
  const [draft, setDraft] = useState<HrDeadlineDraft>(() => createHrDeadlineExample(process));
  const analysis: HrDeadlineAnalysis = useMemo(() => analyzeHrDeadlines(draft), [draft]);

  const loadExample = () => setDraft(createHrDeadlineExample(process));

  const updateActivity = (id: string, patch: Partial<HrDeadlineActivity>) => {
    setDraft((current) => ({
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
    draft.activities.find((activity) => activity.id === id)?.title ?? id;

  const criticalIds = new Set(analysis.criticalDependencyActivityIds);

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
            {issues.map((issue) => (
              <li key={issue.id} data-hr-deadline-issue={issue.id} data-hr-deadline-issue-kind={issue.kind}>
                <strong>{t(`hrAlpha.deadline.section.${issue.kind}`)}</strong>
                <p>{issue.explanation}</p>
                <p>{t('hrAlpha.deadline.suggestionLabel')}</p>
                <p>{issue.suggestion}</p>
                <p>
                  {t('hrAlpha.deadline.affectedActivities')}
                  <ul>
                    {issue.activityIds.map((activityId) => (
                      <li key={activityId}>{activityTitle(activityId)} ({activityId})</li>
                    ))}
                  </ul>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  };

  return (
    <section
      className="hr-alpha-workspace"
      data-hr-deadline-workspace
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
            onChange={(event) => setDraft((current) => ({ ...current, asOfDate: event.target.value }))}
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
              data-hr-deadline-activity={activity.id}
              data-hr-deadline-critical={criticalIds.has(activity.id) ? 'true' : 'false'}
            >
              <legend>{activity.title || activity.id}</legend>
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
            </fieldset>
          ))
        )}
      </section>

      <section aria-label={t('hrAlpha.deadline.analysis')} data-hr-deadline-analysis>
        <h3>{t('hrAlpha.deadline.analysis')}</h3>
        {ISSUE_KINDS.map(renderIssues)}
      </section>
    </section>
  );
}
