/**
 * Synthetic local browser harness for JM-MOCEF-AND-CAREER-USABILITY-POLISH-01.
 * Modes:
 * - profile: two applications for the same company in ApplicationsSection
 *   (export selection metadata, MOCEF no-op compare, dirty guard, help dialog)
 * - sources: CareerDashboard with 32 applications and source counts 11/10/8/3
 * No network, no real data, no writes.
 */
import { StrictMode, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider } from '../../src/i18n';
import ApplicationsSection from '../../src/components/ApplicationsSection';
import CareerDashboard from '../../src/components/CareerDashboard';
import { createSessionApplicationRepository } from '../../src/lib/applications/sessionRepository';
import { createSessionApplication, type SessionApplicationV1 } from '../../src/lib/applications/sessionApplications';
import { computeCareerDashboard } from '../../src/lib/career/dashboard';
import { buildPortfolioFiles } from '../../src/lib/mocef/export';

const params = new URLSearchParams(window.location.search);
const modeParam = params.get('mode');
const mode = modeParam === 'sources' ? 'sources' : modeParam === 'demo32' ? 'demo32' : 'profile';
const lang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', lang);

const harness: Record<string, unknown> = {
  mode,
  lang,
  ready: false,
  portfolioMarkdown: '',
};
(window as unknown as { __jmHarness: Record<string, unknown> }).__jmHarness = harness;

function makeApp(
  localId: string,
  title: string,
  companyName: string,
  options: { status?: SessionApplicationV1['status']; applicationDate?: string; source?: string[] } = {},
): SessionApplicationV1 {
  const base = createSessionApplication({
    localId,
    now: '2026-12-18T09:00:00Z',
    coverLetter: '',
    job: {
      jobId: `job-${localId}`,
      title,
      companyName,
      location: ['Darmstadt'],
      source: ['manual'],
      jobOrigin: 'manual',
    },
  });
  return {
    ...base,
    job: { ...base.job, source: options.source ?? ['manual'] },
    status: options.status ?? 'submitted',
    ...(options.applicationDate ? { applicationDate: options.applicationDate } : {}),
  };
}

function makeProfileApps(): SessionApplicationV1[] {
  return [
    makeApp('polish-a', 'Alpha Analyst', 'Nordlicht Systems', {
      applicationDate: '2026-12-01T10:00:00Z',
      status: 'submitted',
    }),
    makeApp('polish-b', 'Beta Analyst', 'Nordlicht Systems', {
      status: 'draft',
    }),
  ];
}

function makeSourceApps(): SessionApplicationV1[] {
  const counts: ReadonlyArray<readonly [string | null, number]> = [
    ['manual', 11],
    ['arbeitsagentur', 10],
    ['arbeitnow', 8],
    [null, 3],
  ];
  const apps: SessionApplicationV1[] = [];
  for (const [source, count] of counts) {
    for (let index = 0; index < count; index += 1) {
      const id = `source-${String(apps.length + 1).padStart(2, '0')}`;
      apps.push(
        makeApp(id, `Synthetic Job ${id}`, 'Synthetic Company', {
          applicationDate: '2026-12-10T10:00:00Z',
          source: source ? [source] : [],
        }),
      );
    }
  }
  return apps;
}

const STATUS_CYCLE = ['draft', 'submitted', 'interview', 'rejected', 'offer', 'feedback', 'withdrawn'] as const;
const SOURCE_CYCLE: ReadonlyArray<string[]> = [['manual'], ['arbeitsagentur'], ['arbeitnow'], []];

function makeDemo32Apps(): SessionApplicationV1[] {
  return Array.from({ length: 32 }, (_, index) => {
    const num = String(index + 1).padStart(2, '0');
    const day = String(((index % 27) + 1)).padStart(2, '0');
    const app = makeApp(`demo-${num}`, `Demo Role ${num}`, index % 4 === 0 ? 'Nordlicht Systems' : `Demo Company ${num}`, {
      status: STATUS_CYCLE[index % STATUS_CYCLE.length],
      applicationDate: `2026-01-${day}T09:00:00.000Z`,
      source: SOURCE_CYCLE[index % SOURCE_CYCLE.length],
    });
    return { ...app, notes: `Synthetic demo note ${num}`, createdAt: `2026-01-${day}T09:00:00.000Z` };
  });
}

function ProfileHarness({ demo32 = false }: { demo32?: boolean }) {
  const apps = useMemo(() => (demo32 ? makeDemo32Apps() : makeProfileApps()), [demo32]);
  const repository = useMemo(() => createSessionApplicationRepository({ initial: apps }), [apps]);
  useMemo(() => {
    harness.portfolioMarkdown = buildPortfolioFiles(apps, 'session', 'full_authorized', {})[0].markdown;
    harness.appCount = apps.length;
    harness.ready = true;
  }, [apps]);
  return (
    <ApplicationsSection
      repository={repository}
      storageMode="session"
      isAuthenticated={false}
    />
  );
}

function SourcesHarness() {
  const apps = useMemo(() => makeSourceApps(), []);
  const dashboard = useMemo(
    () =>
      computeCareerDashboard(apps, {
        asOf: '2026-12-23',
        timezone: 'Europe/Berlin',
        population: 'authorized-snapshot',
      }),
    [apps],
  );
  useMemo(() => {
    harness.ready = true;
  }, []);
  return <CareerDashboard dashboard={dashboard} applications={apps} />;
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>{mode === 'sources' ? <SourcesHarness /> : <ProfileHarness demo32={mode === 'demo32'} />}</LangProvider>
  </StrictMode>,
);
