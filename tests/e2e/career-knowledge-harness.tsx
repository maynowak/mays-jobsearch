import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import CareerPlanningPanel from '../../src/components/CareerPlanningPanel';
import { CareerContextExchange } from '../../src/components/CareerContextExchange';
import { buildCareerPlanning } from '../../src/lib/career/planning';
import { createCareerContext, type CareerContextV1 } from '../../src/lib/career/knowledge';
import type { SessionApplicationV1 } from '../../src/lib/applications/sessionApplications';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', lang);

const applications = Array.from({ length: 6 }, (_, i) => ({
  localId: `app-${i}`,
  version: 1,
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-10T09:00:00.000Z',
  status: i % 2 === 0 ? 'submitted' : 'interview',
  statusHistory: [],
  history: [],
  job: { jobId: `job-${i}`, title: `Position ${i}`, companyName: `Firma ${i}`, location: ['Berlin'], source: ['manual'], jobOrigin: 'manual' },
  followUp: { dueAt: new Date(Date.UTC(2026, 11, 14) + i * 86_400_000).toISOString(), done: false },
} as unknown as SessionApplicationV1));

function Harness() {
  const planning = useMemo(
    () => buildCareerPlanning(applications, [], { asOf: '2026-12-13T12:00:00.000Z', timezone: 'Europe/Berlin' }),
    [],
  );
  const [context, setContext] = useState<CareerContextV1>(() =>
    createCareerContext({ documentId: 'career-context-harness', language: lang as 'de' | 'en', asOf: '2026-12-13' }),
  );
  return (
    <>
      <CareerPlanningPanel planning={planning} />
      <CareerContextExchange baseContext={context} onApply={setContext} />
    </>
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
