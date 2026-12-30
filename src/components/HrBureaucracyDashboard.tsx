import { useMemo } from 'react';
import { useLang } from '../i18n';
import type { HrProcessDraft } from '../lib/hrAlphaContracts';
import type { HrDeadlineDraft } from '../lib/hrExpansionContracts';
import { buildHrBureaucracyDashboardModel, type HrBureaucracyMetric } from '../lib/hrBureaucracyDashboard';

interface HrBureaucracyDashboardProps {
  original: HrProcessDraft;
  proposal: HrProcessDraft;
  deadlineDraft: HrDeadlineDraft;
}

const metricLabelKey = (id: string): string => `hr03.dashboard.metric.${id}`;

const formatValue = (metric: HrBureaucracyMetric): string => {
  if (metric.value === null) return '—';
  return Number.isInteger(metric.value) ? String(metric.value) : metric.value.toFixed(1);
};

const targetForMetric = (id: string): string => {
  if (id === 'approvalStages' || id === 'potentialBottlenecks') return '#hr03-approval-workflow';
  if (id === 'dependencyConflicts' || id === 'overdueActivities') return '#hr03-deadline-workspace';
  if (id === 'potentiallyRedundantActivities' || id === 'repeatedDataEntry') return '#hr03-process-redundancy';
  return '#hr03-process-original-analysis';
};

export default function HrBureaucracyDashboard({ original, proposal, deadlineDraft }: HrBureaucracyDashboardProps) {
  const { t } = useLang();
  const model = useMemo(
    () => buildHrBureaucracyDashboardModel(original, proposal, deadlineDraft),
    [original, proposal, deadlineDraft],
  );

  return (
    <section className="hr-alpha-workspace" data-hr-bureaucracy-dashboard aria-labelledby="hr03-bureaucracy-dashboard-title">
      <h2 id="hr03-bureaucracy-dashboard-title" data-dialog-return-focus tabIndex={-1}>{t('hr03.dashboard.heading')}</h2>
      <p data-hr03-dashboard-provenance>{t('hr03.dashboard.provenanceNotice')}</p>
      <p>{t('hr03.dashboard.localOnly')}</p>

      <section aria-label={t('hr03.dashboard.summary')} data-hr03-dashboard-metrics>
        <h3>{t('hr03.dashboard.summary')}</h3>
        <div className="hr-alpha-demo__shortcuts">
          {model.metrics.map((item) => (
            <article key={item.id} id={`hr-search-bureaucracy-${item.id}`} data-hr03-dashboard-metric={item.id} data-basis={item.basis}>
              <h4>{t(metricLabelKey(item.id))}</h4>
              <p data-hr03-dashboard-value>{formatValue(item)} {item.value !== null ? t(`hr03.dashboard.unit.${item.unit}`) : ''}</p>
              <p data-hr03-dashboard-basis>{t(`hr03.dashboard.basis.${item.basis}`)}</p>
              {item.sourceSteps.length > 0 ? (
                <details>
                  <summary>{t('hr03.dashboard.sources')}</summary>
                  <ul>
                    {item.sourceSteps.map((step) => (
                      <li key={step.id} data-source-step-id={step.id}>
                        {step.title || t('hr03.common.unnamedStep')}{step.responsibleRole.trim() ? ` — ${step.responsibleRole}` : ''}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
              <a href={targetForMetric(item.id)}>{t('hr03.dashboard.openAnalysis')}</a>
            </article>
          ))}
        </div>
      </section>

      <section aria-label={t('hr03.dashboard.complexity')} data-hr03-dashboard-complexity>
        <h3>{t('hr03.dashboard.complexity')}</h3>
        <div className="hr03-dashboard__complexity-compare">
          {[['original', model.originalComplexity], ['proposal', model.proposalComplexity]].map(([side, complexity]) => {
            const value = complexity as typeof model.originalComplexity;
            return (
              <article key={side as string} data-hr03-dashboard-side={side as string}>
                <h4>{t(side === 'original' ? 'hr03.dashboard.originalComplexity' : 'hr03.dashboard.proposalComplexity')}</h4>
                <dl>
                  <div><dt>{t('hr03.dashboard.complexity.activities')}</dt><dd>{value.activityCount}</dd></div>
                  <div><dt>{t('hr03.dashboard.complexity.manual')}</dt><dd>{value.manualActivityCount}</dd></div>
                  <div><dt>{t('hr03.dashboard.complexity.approvals')}</dt><dd>{value.approvalStageCount}</dd></div>
                  <div><dt>{t('hr03.dashboard.complexity.dependencies')}</dt><dd>{value.dependencyCount}</dd></div>
                </dl>
              </article>
            );
          })}
        </div>
        <h4>{t('hr03.dashboard.delta')}</h4>
        <dl data-hr03-dashboard-delta>
          <div><dt>{t('hr03.dashboard.complexity.activities')}</dt><dd>{model.complexityDelta.activityCount}</dd></div>
          <div><dt>{t('hr03.dashboard.complexity.manual')}</dt><dd>{model.complexityDelta.manualActivityCount}</dd></div>
          <div><dt>{t('hr03.dashboard.complexity.approvals')}</dt><dd>{model.complexityDelta.approvalStageCount}</dd></div>
          <div><dt>{t('hr03.dashboard.complexity.dependencies')}</dt><dd>{model.complexityDelta.dependencyCount}</dd></div>
        </dl>
      </section>
    </section>
  );
}
