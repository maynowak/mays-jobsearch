import { useEffect, useState } from 'react';
import { useLang } from '../i18n';
import type { HrAlphaNavigationTarget, HrDemoSnapshot } from '../lib/hrAlphaContracts';
import { createHrDemoSnapshot } from '../lib/hrDemoData';
import Badge from './ui/Badge';
import Button from './ui/Button';
import Card from './ui/Card';

interface Props {
  onNavigate: (target: HrAlphaNavigationTarget) => void;
  onSnapshotChange?: (snapshot: HrDemoSnapshot) => void;
}

const statusKey = (status: string) => `hrAlpha.demo.status.${status}`;

export default function HrDemoOverview({ onNavigate, onSnapshotChange }: Props) {
  const { t } = useLang();
  const [snapshot, setSnapshot] = useState<HrDemoSnapshot>(createHrDemoSnapshot);
  useEffect(() => {
    onSnapshotChange?.(snapshot);
  }, [onSnapshotChange, snapshot]);
  const reset = () => {
    setSnapshot(createHrDemoSnapshot());
  };

  return (
    <section className="hr-alpha-demo" aria-labelledby="hr-alpha-demo-title">
      <header className="hr-alpha-demo__header">
        <div>
          <h3 id="hr-alpha-demo-title">{t('hrAlpha.demo.title')}</h3>
          <p>{t('hrAlpha.demo.syntheticNotice')}</p>
        </div>
        <Button variant="ghost" onClick={reset}>{t('hrAlpha.demo.reset')}</Button>
      </header>
      <p className="hr-alpha-demo__local-note">{t('hrAlpha.demo.localOnly')}</p>

      <section aria-labelledby="hr-demo-positions-heading">
        <h2 id="hr-demo-positions-heading">{t('hrAlpha.demo.positions')}</h2>
        <div className="hr-alpha-demo__grid">
          {snapshot.positions.map((position) => (
            <Card key={position.id} id={`hr-search-overview-position-${position.id}`}>
              <h3>{t(position.titleKey)}</h3>
              <p>{t(position.departmentKey)}</p>
              <Badge tone={position.status === 'open' ? 'active' : 'neutral'}>{t(statusKey(position.status))}</Badge>
            </Card>
          ))}
        </div>
      </section>

      <div className="hr-alpha-demo__grid">
        <section aria-labelledby="hr-demo-processes-heading">
          <h2 id="hr-demo-processes-heading">{t('hrAlpha.demo.processes')}</h2>
          {snapshot.processes.map((process) => (
            <Card key={process.id} id={`hr-search-overview-process-${process.id}`}>
              <h3>{t(process.titleKey)}</h3>
              <p>{t('hrAlpha.demo.processSteps', { count: String(process.stepCount) })}</p>
              <Badge>{t(statusKey(process.status))}</Badge>
            </Card>
          ))}
          <Button variant="ghost" onClick={() => onNavigate('processManagement')}>{t('hrAlpha.demo.openProcesses')}</Button>
        </section>

        <section aria-labelledby="hr-demo-activities-heading">
          <h2 id="hr-demo-activities-heading">{t('hrAlpha.demo.activities')}</h2>
          <ul>
            {snapshot.activities.map((activity) => (
              <li key={activity.id} id={`hr-search-overview-activity-${activity.id}`}>
                <Card>
                  <h3>{t(activity.titleKey)}</h3>
                  <p>{t(activity.detailKey)}</p>
                  <Badge tone={activity.status === 'pending' ? 'soon' : 'active'}>{t(statusKey(activity.status))}</Badge>
                  <Button variant="ghost" onClick={() => setSnapshot((current) => ({
                    ...current,
                    activities: current.activities.map((item) => {
                      if (item.id !== activity.id) return item;
                      if (item.status === 'complete') {
                        return { ...item, status: item.statusBeforeCompletion ?? 'pending', statusBeforeCompletion: undefined };
                      }
                      return { ...item, statusBeforeCompletion: item.status, status: 'complete' };
                    }),
                  }))}>{t(activity.status === 'complete' ? 'hrAlpha.demo.reopenActivity' : 'hrAlpha.demo.completeActivity')}</Button>
                  <Button variant="ghost" onClick={() => onNavigate(activity.target)}>{t('hrAlpha.demo.openActivity')}</Button>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <nav aria-label={t('hrAlpha.demo.shortcuts')} className="hr-alpha-demo__shortcuts">
        <Button onClick={() => onNavigate('recruiting')}>{t('hrAlpha.demo.shortcutRecruiting')}</Button>
        <Button variant="ghost" onClick={() => onNavigate('hrIntelligence')}>{t('hrAlpha.demo.shortcutInsights')}</Button>
      </nav>
    </section>
  );
}
