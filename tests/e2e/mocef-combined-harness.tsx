import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import MocefExchangeWorkspace from '../../src/components/MocefExchangeWorkspace';
import CareerDashboard from '../../src/components/CareerDashboard';
import { CareerContextExchange } from '../../src/components/CareerContextExchange';
import { computeCareerDashboard } from '../../src/lib/career/dashboard';
import { createCareerContext, type CareerContextV1 } from '../../src/lib/career/knowledge';
import {
  clearCareerContextSession,
  readCareerContextSession,
  writeCareerContextSession,
} from '../../src/lib/career/contextSession';
import { createSessionApplicationRepository } from '../../src/lib/applications/sessionRepository';
import { serializeApplicationDocument } from '../../src/lib/mocef/serializer';
import type { SessionApplicationV1 } from '../../src/lib/applications/sessionApplications';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', lang);

const repository = createSessionApplicationRepository({ initial: [] });
const AS_OF = '2026-12-13T12:00:00.000Z';
const TIMEZONE = 'Europe/Berlin';

const sample = serializeApplicationDocument({
  format: 'mays.application-exchange',
  schemaVersion: 1,
  kind: 'changes',
  documentId: 'fa05-combined',
  generatedAt: '2026-12-13T09:00:00Z',
  language: 'de',
  producer: { kind: 'human' },
  exportScope: 'changes_only',
  snapshot: [],
  operations: [
    { operationId: 'comb-1', op: 'create', input: { job: { jobId: 'comb-job-1', title: 'Frontend Engineer', companyName: 'Nordlicht GmbH', location: ['Berlin'], source: ['manual'], jobOrigin: 'manual' } } },
    { operationId: 'comb-2', op: 'create', input: { job: { jobId: 'comb-job-2', title: 'Platform Engineer', companyName: 'Havelwerk AG', location: ['Potsdam'], source: ['manual'], jobOrigin: 'manual' } } },
  ],
} as never);

const hook: { sample: string; applied: number; context: CareerContextV1 | null } = { sample, applied: 0, context: null };
(window as unknown as { __fa05: typeof hook }).__fa05 = hook;

function Harness() {
  const [applications, setApplications] = useState<SessionApplicationV1[]>([]);
  const [context, setContext] = useState<CareerContextV1>(() => {
    const restored = readCareerContextSession("harness");
    return restored ?? createCareerContext({ documentId: 'career-context-session', language: lang as 'de' | 'en', asOf: '2026-12-13' });
  });

  const reload = useCallback(async () => {
    const page = await repository.list({} as never).catch(() => null);
    setApplications(page?.items ?? []);
  }, []);

  // Mirror the cockpit: the context is written to the tab session and restored on reload.
  useEffect(() => { writeCareerContextSession("harness", context); hook.context = context; }, [context]);

  const dashboard = computeCareerDashboard(applications, { asOf: AS_OF, timezone: TIMEZONE, population: 'authorized-snapshot' });

  return (
    <>
      <section id="combined-workspace">
        <MocefExchangeWorkspace
          repository={repository}
          applications={applications}
          storageMode="session"
          onChanged={() => { hook.applied += 1; void reload(); }}
        />
      </section>
      <section id="combined-dashboard">
        <CareerDashboard dashboard={dashboard} />
      </section>
      <section id="combined-context">
        <CareerContextExchange baseContext={context} onApply={setContext} />
      </section>
      <button type="button" id="combined-reset-context" onClick={() => { clearCareerContextSession("harness"); setContext(createCareerContext({ documentId: 'career-context-session', language: lang as 'de' | 'en', asOf: '2026-12-13' })); }}>
        Reset
      </button>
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
