import { StrictMode, useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import MocefExchangeWorkspace from '../../src/components/MocefExchangeWorkspace';
import CareerDashboard from '../../src/components/CareerDashboard';
import CareerPlanningPanel from '../../src/components/CareerPlanningPanel';
import { CareerContextExchange } from '../../src/components/CareerContextExchange';
import { createSessionApplicationRepository } from '../../src/lib/applications/sessionRepository';
import type { SessionApplicationV1 } from '../../src/lib/applications/sessionApplications';
import { serializeApplicationDocument } from '../../src/lib/mocef/serializer';
import { computeCareerDashboard } from '../../src/lib/career/dashboard';
import { buildCareerPlanning } from '../../src/lib/career/planning';
import { createCareerContext, type CareerContextV1 } from '../../src/lib/career/knowledge';
import { readCareerContextSession, writeCareerContextSession, clearCareerContextSession } from '../../src/lib/career/contextSession';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', lang);
const asOf = '2026-12-13T12:00:00.000Z';
const repository = createSessionApplicationRepository({ initial: [] });
const sample = serializeApplicationDocument({
  format: 'mays.application-exchange', schemaVersion: 1, kind: 'changes', documentId: 'fa05-product-harness',
  generatedAt: asOf, language: 'de', producer: { kind: 'human' }, exportScope: 'changes_only', snapshot: [],
  operations: [
    { operationId: 'fa05-create-1', op: 'create', input: { job: { jobId: 'fa05-job-1', title: 'Frontend Engineer', companyName: 'Nordlicht Systems', location: ['Berlin'], source: ['manual'], jobOrigin: 'manual' } } },
    { operationId: 'fa05-create-2', op: 'create', input: { job: { jobId: 'fa05-job-2', title: 'Platform Engineer', companyName: 'Havelwerk Digital', location: ['Potsdam'], source: ['manual'], jobOrigin: 'manual' } } },
  ],
} as never);
(window as unknown as { __mocefSample: string }).__mocefSample = sample;

function baseContext(): CareerContextV1 {
  const base = createCareerContext({ documentId: 'fa05-career-context', language: lang, asOf: '2026-12-13' });
  return { ...base, sources: [{ id: 'src-user', type: 'user_statement', label: 'Synthetic user', synthetic: true, sensitivity: 'personal' }], facts: [{ id: 'fact-1', category: 'skill', statement: 'TypeScript', evidenceStatus: 'self_reported', sourceIds: ['src-user'], reviewStatus: 'pending_user_review', synthetic: true }] };
}

function Harness() {
  const [applications, setApplications] = useState<SessionApplicationV1[]>([]);
  const [context, setContext] = useState<CareerContextV1>(() => readCareerContextSession("harness") ?? baseContext());
  const refresh = useCallback(async () => {
    const page = await repository.list({ limit: 100 });
    setApplications(page.items);
  }, []);
  useEffect(() => { writeCareerContextSession("harness", context); }, [context]);
  const dashboard = useMemo(() => computeCareerDashboard(applications, { asOf, timezone: 'Europe/Berlin', population: 'authorized-snapshot' }), [applications]);
  const planning = useMemo(() => buildCareerPlanning(applications, [], { asOf, timezone: 'Europe/Berlin' }), [applications]);
  const reset = () => { clearCareerContextSession("harness"); setContext(baseContext()); };
  return (
    <main>
      <MocefExchangeWorkspace repository={repository} applications={applications} storageMode="session" onChanged={() => { void refresh(); }} />
      <CareerDashboard dashboard={dashboard} />
      <CareerPlanningPanel planning={planning} />
      <CareerContextExchange baseContext={context} onApply={setContext} onReset={reset} />
    </main>
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode><LangProvider><Harness /></LangProvider></StrictMode>,
);
