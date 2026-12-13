import { StrictMode, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import CareerDashboard from '../../src/components/CareerDashboard';
import { computeCareerDashboard } from '../../src/lib/career/dashboard';
import type { SessionApplicationV1 } from '../../src/lib/applications/sessionApplications';

const params = new URLSearchParams(window.location.search);
localStorage.setItem('mj-lang', params.get('lang') === 'en' ? 'en' : 'de');

const STATUS = ['draft', 'submitted', 'interview', 'offer', 'rejected'] as const;

const applications = Array.from({ length: 42 }, (_, i) => {
  const status = STATUS[i % STATUS.length];
  const day = new Date(Date.UTC(2026, 11, 1) + i * 86_400_000).toISOString();
  return {
    localId: `app-${i}`,
    version: 1,
    createdAt: day,
    updatedAt: day,
    status,
    job: {
      jobId: `job-${i}`,
      title: `Position ${i}`,
      companyName: `Firma ${i}`,
      location: ['Berlin'],
      source: i % 3 === 0 ? ['arbeitnow'] : ['manual'],
      jobOrigin: 'manual',
    },
    statusHistory: [],
    history: [],
    applicationChannel: i % 2 === 0 ? 'portal' : 'email',
    ...(status === 'submitted' || status === 'interview'
      ? { followUp: { dueAt: new Date(Date.UTC(2026, 11, 15) + i * 86_400_000).toISOString(), done: false } }
      : {}),
  } as unknown as SessionApplicationV1;
});

function Harness() {
  const dashboard = useMemo(
    () => computeCareerDashboard(applications, {
      asOf: '2026-12-13T12:00:00.000Z',
      timezone: 'Europe/Berlin',
      population: 'authorized-snapshot',
    }),
    [],
  );
  return <CareerDashboard dashboard={dashboard} />;
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
