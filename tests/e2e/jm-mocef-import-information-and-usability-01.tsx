/**
 * Local browser acceptance harness for
 * JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01.
 *
 * Modes (query `mode`):
 * - workspace: session MOCEF workspace with controlled synthetic applications
 * - remote: remote-marked repository (RIS policy blocks) with synthetic app
 * - applications: ApplicationsSection with 32 synthetic applications (U08)
 * - summary-empty / summary-data: CompactCareerSummary initial loading (A08)
 *
 * All data is synthetic, deterministic and local. No real IDs/PII/secrets,
 * no network requests, no web-storage persistence of application content.
 */
import { StrictMode, useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { LangProvider, useLang } from '../../src/i18n';
import MocefExchangeWorkspace from '../../src/components/MocefExchangeWorkspace';
import ApplicationsSection from '../../src/components/ApplicationsSection';
import CompactCareerSummary from '../../src/components/CompactCareerSummary';
import { createSessionApplicationRepository } from '../../src/lib/applications/sessionRepository';
import { createSessionApplication, type SessionApplicationV1 } from '../../src/lib/applications/sessionApplications';
import type { ApplicationPage, ApplicationRepository } from '../../src/lib/applications/repositoryTypes';
import { serializeApplicationDocument } from '../../src/lib/mocef/serializer';
import { fileSizeLocale, formatFileSize } from '../../src/lib/fileSize';

const params = new URLSearchParams(window.location.search);
const mode = params.get('mode') ?? 'workspace';
const lang = params.get('lang') === 'en' ? 'en' : 'de';
const REMOTE_MARKER = Symbol.for('mays.applicationRepository.remote');

localStorage.setItem('mj-lang', lang);

const STATUS_CYCLE = [
  'draft',
  'submitted',
  'interview',
  'rejected',
  'offer',
  'feedback',
  'withdrawn',
] as const;
const ROLE_CYCLE = [
  'Frontend',
  'Platform',
  'Data',
  'Quality',
  'Product',
] as const;
const LOCATION_CYCLE = ['Berlin', 'Potsdam', 'Hamburg', 'München'];

function syntheticApp(index: number): SessionApplicationV1 {
  const num = String(index + 1).padStart(2, '0');
  const day = String(((index % 27) + 1)).padStart(2, '0');
  const createdAt = `2026-01-${day}T09:00:00.000Z`;
  const applicationDate = new Date(Date.UTC(2026, 0, 1 + index, 9, 0, 0)).toISOString();
  const status = STATUS_CYCLE[index % STATUS_CYCLE.length];
  const title =
    index === 7
      ? 'Unique Quantum Analyst'
      : `Synthetic Role ${num} ${ROLE_CYCLE[index % ROLE_CYCLE.length]}`;
  const company = index % 3 === 0 ? 'Nordlicht Systems' : `Synthetic Company ${num}`;
  const base = createSessionApplication({
    localId: `synthetic-app-${num}`,
    now: createdAt,
    coverLetter: `Synthetic cover letter ${num}`,
    job: {
      jobId: `synthetic-job-${num}`,
      title,
      companyName: company,
      location: [LOCATION_CYCLE[index % LOCATION_CYCLE.length]],
      source: ['manual'],
      jobOrigin: 'manual',
    },
  });
  return {
    ...base,
    status,
    applicationDate,
    notes: `Synthetic note ${num} SYNTHETIC_SECRET_NOTE_${num}`,
    contact: {
      name: `Synthetic Contact ${num}`,
      email: `sentinel-${num}@example.invalid`,
      phone: '+49 555 0100',
    },
  };
}

function makeApps(count: number): SessionApplicationV1[] {
  return Array.from({ length: count }, (_, index) => syntheticApp(index));
}

function trackRepository(repository: ApplicationRepository, counters: HarnessCounters): ApplicationRepository {
  const readMethods = new Set(['list']);
  return new Proxy(repository, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver) as unknown;
      if (typeof value !== 'function') return value;
      if (property === 'invalidate') return value;
      if (readMethods.has(String(property))) {
        return (...args: unknown[]) => {
          counters.repoCalls.list = (counters.repoCalls.list ?? 0) + 1;
          return (value as (...a: unknown[]) => Promise<unknown>).apply(target, args);
        };
      }
      return (...args: unknown[]) => {
        counters.repoWrites += 1;
        counters.repoCalls[String(property)] = (counters.repoCalls[String(property)] ?? 0) + 1;
        return (value as (...a: unknown[]) => Promise<unknown>).apply(target, args);
      };
    },
  }) as ApplicationRepository;
}

interface HarnessCounters {
  repoWrites: number;
  repoCalls: Record<string, number>;
  applied: number;
}

const counters: HarnessCounters = { repoWrites: 0, repoCalls: {}, applied: 0 };

const harness: Record<string, unknown> = {
  mode,
  lang,
  ready: false,
  serialize: serializeApplicationDocument,
  formatSize: (bytes: number, sizeLang: 'de' | 'en' = lang) =>
    formatFileSize(bytes, fileSizeLocale(sizeLang)),
  apps: [],
  counters,
  summaryListCalls: 0,
};
(window as unknown as { __jmHarness: Record<string, unknown> }).__jmHarness = harness;

function LangSwitch() {
  const { lang: active, setLang } = useLang();
  return (
    <div id="harness-controls" style={{ padding: '4px 8px', display: 'flex', gap: '8px' }}>
      <button
        id="harness-lang-toggle"
        type="button"
        className="btn-ghost"
        onClick={() => setLang(active === 'de' ? 'en' : 'de')}
      >
        {active === 'de' ? 'Sprache wechseln (EN)' : 'Switch language (DE)'}
      </button>
    </div>
  );
}

function WorkspaceHarness() {
  const remote = mode === 'remote';
  const appCount = Math.max(1, Math.min(1200, Number(params.get('apps') ?? '1') || 1));
  const initial = useMemo(() => makeApps(appCount), [appCount]);
  const storageMode: 'session' | 'remote' = remote ? 'remote' : 'session';
  const repository = useMemo(() => {
    const base = createSessionApplicationRepository({
      initial,
      idFactory: () => 'synthetic-created-01',
      now: () => '2026-12-08T12:00:00.000Z',
    });
    if (remote) {
      Object.defineProperty(base, REMOTE_MARKER, { value: true, enumerable: false });
    }
    return trackRepository(base, counters);
  }, [initial, remote]);

  const [applications, setApplications] = useState<SessionApplicationV1[]>(initial);

  useEffect(() => {
    harness.apps = initial.map((app) => ({
      localId: app.localId,
      title: app.job.title,
      company: app.job.companyName,
      location: app.job.location,
      status: app.status,
      version: app.version,
      applicationDate: app.applicationDate ?? app.createdAt,
    }));
    harness.ready = true;
  }, [initial]);

  const reload = useCallback(async () => {
    const page = await repository.list({}).catch(() => null);
    if (page) setApplications(page.items);
  }, [repository]);

  return (
    <>
      <LangSwitch />
      <MocefExchangeWorkspace
        repository={repository}
        applications={applications}
        storageMode={storageMode}
        onChanged={() => {
          counters.applied += 1;
          void reload();
        }}
      />
    </>
  );
}

function ApplicationsHarness() {
  const initial = useMemo(() => makeApps(32), []);
  const repository = useMemo(() => trackRepository(createSessionApplicationRepository({ initial }), counters), [initial]);
  useEffect(() => {
    harness.apps = initial.map((app) => ({
      localId: app.localId,
      title: app.job.title,
      company: app.job.companyName,
      location: app.job.location,
      status: app.status,
      version: app.version,
      applicationDate: app.applicationDate ?? app.createdAt,
    }));
    harness.ready = true;
  }, [initial]);
  return (
    <>
      <LangSwitch />
      <ApplicationsSection repository={repository} storageMode="session" isAuthenticated={false} />
    </>
  );
}

// Created once at module scope so StrictMode double renders share one deferred
// promise/resolver (no lost resolution between render invocations).
let summaryResolve: ((page: ApplicationPage) => void) | null = null;
const summaryPromise = new Promise<ApplicationPage>((resolve) => {
  summaryResolve = resolve;
});
const summaryRepository = {
  list: () => {
    harness.summaryListCalls = Number(harness.summaryListCalls) + 1;
    return summaryPromise;
  },
} as unknown as ApplicationRepository;

function SummaryHarness() {
  const withData = mode === 'summary-data';
  const data = useMemo(() => (withData ? makeApps(3) : []), [withData]);
  const [sourcePending, setSourcePending] = useState(true);

  useEffect(() => {
    harness.startSummary = () => setSourcePending(false);
    harness.releaseSummary = () => {
      summaryResolve?.({ items: data, nextCursor: null });
    };
    harness.ready = true;
  }, [data]);

  return (
    <>
      <LangSwitch />
      <CompactCareerSummary
        repository={summaryRepository}
        sourcePending={sourcePending}
        onOpenDashboard={() => undefined}
        onOpenStatus={() => undefined}
        onOpenMocef={() => undefined}
      />
    </>
  );
}

function Harness() {
  if (mode === 'applications') return <ApplicationsHarness />;
  if (mode === 'summary-empty' || mode === 'summary-data') return <SummaryHarness />;
  return <WorkspaceHarness />;
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
