import { StrictMode, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { LangProvider } from '../../src/i18n';
import CareerDashboard from '../../src/components/CareerDashboard';
import { computeCareerDashboard } from '../../src/lib/career/dashboard';
import { createCareerContext } from '../../src/lib/career/knowledge';
import type { CareerContextV1 } from '../../src/lib/career/knowledge';
import type { ApplicationStatus } from '../../src/lib/applications/contractTypes';
import type { SessionApplicationV1 } from '../../src/lib/applications/sessionApplications';

const params = new URLSearchParams(window.location.search);
localStorage.setItem('mj-lang', params.get('lang') === 'en' ? 'en' : 'de');

/**
 * Deterministic synthetic harness fixture for JM-CAREER-DASHBOARD-ANALYTICS-01.
 * 36 confirmed applications across all 7 statuses:
 *   3 draft, 7 submitted, 4 feedback, 5 interview, 2 offer, 13 rejected,
 *   2 withdrawn; 3 unknown application dates, 4 unknown sources;
 *   career context with 3 accepted + 2 proposed + 1 rejected recommendation.
 * Fixed asOf: 2026-12-15 (Europe/Berlin). No real data, no network, no API.
 */
const scope = {
  asOf: '2026-12-15',
  timezone: 'Europe/Berlin',
  population: 'authorized-snapshot' as const,
  synthetic: true,
};

const STATUSES: readonly ApplicationStatus[] = [
  ...Array.from({ length: 3 }, () => 'draft' as const),
  ...Array.from({ length: 7 }, () => 'submitted' as const),
  ...Array.from({ length: 4 }, () => 'feedback' as const),
  ...Array.from({ length: 5 }, () => 'interview' as const),
  ...Array.from({ length: 2 }, () => 'offer' as const),
  ...Array.from({ length: 13 }, () => 'rejected' as const),
  ...Array.from({ length: 2 }, () => 'withdrawn' as const),
];

const UNKNOWN_DATE_IDS = new Set([2, 12, 30]);
const UNKNOWN_SOURCE_IDS = new Set([0, 10, 22, 34]);

const DATES: Readonly<Record<number, string>> = {
  0: '2026-01-10',
  1: '2026-01-20',
  3: '2026-02-05',
  4: '2026-02-14',
  5: '2026-03-01',
  6: '2026-03-15',
  7: '2026-03-28',
  8: '2026-04-02',
  9: '2026-04-18',
  10: '2026-05-09',
  11: '2026-05-21',
  13: '2026-06-03',
  14: '2026-06-17',
  15: '2026-07-01',
  16: '2026-07-12',
  17: '2026-08-04',
  18: '2026-08-19',
  19: '2026-09-02',
  20: '2026-09-16',
  21: '2026-09-30',
  22: '2026-10-05',
  23: '2026-10-11',
  24: '2026-10-22',
  25: '2026-11-01',
  26: '2026-11-07',
  27: '2026-11-18',
  28: '2026-11-29',
  29: '2026-12-01',
  31: '2026-12-05',
  32: '2026-12-09',
  33: '2026-12-12',
  34: '2026-12-14',
  35: '2026-12-15',
};

function sourceFor(index: number): string[] {
  if (UNKNOWN_SOURCE_IDS.has(index)) return [];
  const mod = index % 3;
  if (mod === 0) return ['manual'];
  if (mod === 1) return ['arbeitnow'];
  return ['arbeitsagentur'];
}

const applications: SessionApplicationV1[] = Array.from({ length: 36 }, (_, index) => {
  const unknownDate = UNKNOWN_DATE_IDS.has(index);
  const date = DATES[index];
  const base: SessionApplicationV1 = {
    schemaVersion: 1,
    localId: `synthetic-app-${String(index).padStart(2, '0')}`,
    job: {
      jobId: `synthetic-job-${index}`,
      title: `Synthetic Role ${index}`,
      companyName: `Synthetic Company ${index}`,
      location: ['Berlin'],
      source: sourceFor(index),
      jobOrigin: 'manual',
    },
    documents: { coverLetterDraft: '', coverLetterVersions: [], documentStatus: 'missing' },
    createdAt: unknownDate ? '2026-12-14T10:00:00Z' : '2026-01-01T00:00:00Z',
    updatedAt: '2026-12-14T11:00:00Z',
    ...(unknownDate
      ? {}
      : { applicationDate: `${date}T00:00:00Z` }),
    status: STATUSES[index],
    statusHistory: [],
    history: [],
    version: 1,
  };
  if (index === 12) base.applicationDate = 'not-a-date';
  if (index === 30) base.applicationDate = '2026-02-30';
  return base;
});

const baseContext = createCareerContext({
  documentId: 'synthetic-career-context',
  language: 'de',
  asOf: '2026-12-15',
});
const careerContext: CareerContextV1 = {
  ...baseContext,
  recommendations: [
    { id: 'synthetic-rec-1', statement: 'Synthetic recommendation 1', sourceIds: ['synthetic-source-1'], status: 'accepted', synthetic: true },
    { id: 'synthetic-rec-2', statement: 'Synthetic recommendation 2', sourceIds: ['synthetic-source-1'], status: 'accepted', synthetic: true },
    { id: 'synthetic-rec-3', statement: 'Synthetic recommendation 3', sourceIds: ['synthetic-source-1'], status: 'accepted', synthetic: true },
    { id: 'synthetic-rec-4', statement: 'Synthetic proposal 4', sourceIds: ['synthetic-source-1'], status: 'proposed', synthetic: true },
    { id: 'synthetic-rec-5', statement: 'Synthetic proposal 5', sourceIds: ['synthetic-source-1'], status: 'proposed', synthetic: true },
    { id: 'synthetic-rec-6', statement: 'Synthetic rejected recommendation 6', sourceIds: ['synthetic-source-1'], status: 'rejected', synthetic: true },
  ],
};

function Harness() {
  const dashboard = useMemo(() => computeCareerDashboard(applications, scope), []);
  return (
    <CareerDashboard
      dashboard={dashboard}
      applications={applications}
      careerContext={careerContext}
    />
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
