import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LangProvider } from '../../src/i18n';
import DashboardV2 from '../../src/components/DashboardV2';
import ProfileParticles from '../../src/components/ProfileParticles';
import ApplicationsSection, {
  type ApplicationsOpenRequest,
} from '../../src/components/ApplicationsSection';
import { createSessionApplicationRepository } from '../../src/lib/applications/sessionRepository';
import {
  createSessionApplication,
  type SessionApplicationV1,
} from '../../src/lib/applications/sessionApplications';
import type {
  ApplicationChannel,
  ApplicationFollowUpV1,
  ApplicationHistoryEntryV1,
  ApplicationJobReferenceV1,
  ApplicationStatus,
  ApplicationStatusHistoryEntryV1,
  CoverLetterVersionV1,
} from '../../src/lib/applications/contractTypes';

/**
 * Browser stress harness for JM-CAREER-DASHBOARD-ANALYTICS-01L.
 *
 * Mounts the real DashboardV2 and real ApplicationsSection in the
 * authenticated product overview shape (isDemo={false}, synthetic={true}),
 * backed by an in-memory session repository seeded with deterministic,
 * explicitly synthetic applications. Safe synthetic data only: no real data,
 * no network, no backend/RIS/AI calls, no persisted application records.
 *
 * Query params:
 *   ?count=1000          -> number of synthetic applications (default 1000,
 *                           clamped to 1..5000; invalid values fall back to 1000).
 *   ?lang=de|en          -> sets localStorage mj-lang before rendering (default de).
 *   ?tab=applications    -> DashboardV2's initial tab is read from
 *                           parseProfileRouteState() against window.location.search.
 *                           If no tab parameter is present, this cockpit harness
 *                           defaults the query to tab=applications.
 */
const params = new URLSearchParams(window.location.search);
const initialLang = params.get('lang') === 'en' ? 'en' : 'de';
localStorage.setItem('mj-lang', initialLang);

const parsedCount = Number.parseInt(params.get('count') ?? '', 10);
const applicationCount =
  Number.isFinite(parsedCount) && parsedCount > 0 ? Math.min(parsedCount, 5000) : 1000;

if (!params.get('tab')) {
  params.set('tab', 'applications');
  window.history.replaceState(
    {},
    '',
    `${window.location.pathname}?${params.toString()}${window.location.hash}`,
  );
}

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
// Fixed deterministic anchor for all non-relative timestamps (no randomness).
const BASE_MS = Date.UTC(2025, 0, 1, 9, 0, 0);

const STATUSES: readonly ApplicationStatus[] = [
  'draft',
  'submitted',
  'feedback',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
];

const ROLES = [
  'Synthetic Software Engineer',
  'Synthetic Frontend Developer',
  'Synthetic Data Engineer',
  'Synthetic DevOps Engineer',
  'Synthetic Product Analyst',
  'Synthetic QA Engineer',
  'Synthetic Cloud Architect',
  'Synthetic UX Designer',
] as const;

const COMPANIES = [
  'Synthetic Beispiel GmbH',
  'Synthetic Musterfirma AG',
  'Synthetic Platzhalter Solutions',
  'Synthetic Fiktiv Tech',
  'Synthetic Demo Labs',
  'Synthetic Testhaus GmbH',
  'Synthetic Sample Works',
  'Synthetic Nordlicht Systems',
] as const;

const LOCATIONS = [
  'Berlin',
  'München',
  'Hamburg',
  'Köln',
  'Leipzig',
  'Remote',
  'Wien',
  'Zürich',
] as const;

const CHANNELS: readonly ApplicationChannel[] = ['online', 'email', 'portal', 'postal', 'other'];

interface StatusStep {
  from: ApplicationStatus | null;
  to: ApplicationStatus;
}

function isoAt(ms: number): string {
  return new Date(ms).toISOString();
}

function localCalendarDayWithOffset(offsetDays: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function statusStepsFor(status: ApplicationStatus, variant: number): StatusStep[] {
  const draft: StatusStep = { from: null, to: 'draft' };
  const submitted: StatusStep = { from: 'draft', to: 'submitted' };
  switch (status) {
    case 'draft':
      return [draft];
    case 'submitted':
      return [draft, submitted];
    case 'feedback':
      return [draft, submitted, { from: 'submitted', to: 'feedback' }];
    case 'interview':
      return variant % 2 === 0
        ? [draft, submitted, { from: 'submitted', to: 'interview' }]
        : [
            draft,
            submitted,
            { from: 'submitted', to: 'feedback' },
            { from: 'feedback', to: 'interview' },
          ];
    case 'offer':
      return [
        draft,
        submitted,
        { from: 'submitted', to: 'interview' },
        { from: 'interview', to: 'offer' },
      ];
    case 'rejected':
      return variant % 2 === 0
        ? [draft, submitted, { from: 'submitted', to: 'rejected' }]
        : [
            draft,
            submitted,
            { from: 'submitted', to: 'feedback' },
            { from: 'feedback', to: 'rejected' },
          ];
    case 'withdrawn':
      return [draft, submitted, { from: 'submitted', to: 'withdrawn' }];
  }
}

function syntheticFollowUp(index: number): ApplicationFollowUpV1 | undefined {
  // Deterministic 40-slot cycle: overdue, due today, soon (<= 7 days), completed.
  const slot = index % 40;
  if (slot === 0) {
    const overdueDays = 1 + (index % 6);
    return {
      dueOn: localCalendarDayWithOffset(-overdueDays),
      note: `Synthetic overdue follow-up for application ${index + 1}.`,
      status: 'open',
    };
  }
  if (slot === 10) {
    return {
      dueOn: localCalendarDayWithOffset(0),
      note: `Synthetic follow-up due today for application ${index + 1}.`,
      status: 'open',
    };
  }
  if (slot === 20) {
    return {
      dueOn: localCalendarDayWithOffset(2 + (index % 4)),
      note: `Synthetic upcoming follow-up for application ${index + 1}.`,
      status: 'open',
    };
  }
  if (slot === 30) {
    return {
      dueOn: localCalendarDayWithOffset(-10),
      note: `Synthetic completed follow-up for application ${index + 1}.`,
      status: 'completed',
      completedAt: isoAt(BASE_MS + index * 6 * HOUR_MS),
    };
  }
  return undefined;
}

function syntheticHistory(
  index: number,
  status: ApplicationStatus,
  latestIso: string,
): ApplicationHistoryEntryV1[] {
  const entries: ApplicationHistoryEntryV1[] = [];
  const idPrefix = `stress-history-${String(index + 1).padStart(4, '0')}`;
  if (status === 'feedback' || status === 'offer' || (status === 'rejected' && index % 2 === 0)) {
    entries.push({
      kind: 'feedback',
      id: `${idPrefix}-feedback`,
      at: latestIso,
      text: `Synthetic feedback for application ${index + 1}.`,
    });
  }
  if (status === 'interview' || status === 'offer') {
    entries.push({
      kind: 'interview',
      id: `${idPrefix}-interview`,
      at: latestIso,
      scheduledAt: isoAt(Date.parse(latestIso) + 3 * DAY_MS),
      note: `Synthetic interview for application ${index + 1}.`,
    });
  }
  if (index % 6 === 0) {
    entries.push({
      kind: 'note',
      id: `${idPrefix}-note`,
      at: latestIso,
      text: `Synthetic note for application ${index + 1}.`,
    });
  }
  return entries;
}

function buildSyntheticApplication(index: number): SessionApplicationV1 {
  const suffix = String(index + 1).padStart(4, '0');
  const localId = `stress-app-${suffix}`;
  const jobId = `stress-job-${suffix}`;
  const status = STATUSES[index % STATUSES.length];
  const latestMs = BASE_MS + index * 6 * HOUR_MS;
  const updatedAt = isoAt(latestMs);
  const steps = statusStepsFor(status, index);
  const stepTimes = steps.map(
    (_, stepIndex) => latestMs - (steps.length - 1 - stepIndex) * 6 * HOUR_MS,
  );
  const createdAt = isoAt(stepTimes[0]);
  const submittedStepIndex = steps.findIndex((step) => step.to === 'submitted');
  const applicationDate =
    submittedStepIndex >= 0
      ? isoAt(stepTimes[submittedStepIndex]).slice(0, 10)
      : undefined;

  const title = `${ROLES[index % ROLES.length]} ${suffix}`;
  const companyName = COMPANIES[index % COMPANIES.length];
  const primaryLocation = LOCATIONS[index % LOCATIONS.length];
  const location = index % 4 === 0 && primaryLocation !== 'Remote'
    ? [primaryLocation, 'Remote']
    : [primaryLocation];

  const manualJob = index % 3 === 0;
  const job: ApplicationJobReferenceV1 = manualJob
    ? {
        jobId,
        title,
        companyName,
        location,
        source: ['manual'],
        jobOrigin: 'manual',
      }
    : {
        jobId,
        title,
        companyName,
        location,
        source: ['synthetic-feed'],
        jobOrigin: 'source',
        originalUrl: `https://jobs.example.invalid/synthetic/${jobId}`,
      };

  const coverLetterDraft =
    status === 'draft'
      ? index % 2 === 0
        ? ''
        : `Synthetic draft cover letter for ${title} at ${companyName}.`
      : `Synthetic cover letter for ${title} at ${companyName}.`;

  const coverLetterVersions: CoverLetterVersionV1[] =
    coverLetterDraft.trim() && index % 5 === 0
      ? [
          {
            versionId: `stress-version-${suffix}-v1`,
            jobId,
            createdAt: updatedAt,
            content: coverLetterDraft,
            source: index % 2 === 0 ? 'generated' : 'manual',
            language: 'de',
          },
        ]
      : [];

  const cvReference =
    index % 4 === 0
      ? {
          cvId: 'synthetic-cv-01',
          label: 'Synthetic QA CV',
          cvSource: 'uploaded' as const,
        }
      : undefined;

  const base = createSessionApplication({
    localId,
    now: createdAt,
    coverLetter: coverLetterDraft,
    job,
    ...(applicationDate ? { applicationDate } : {}),
    ...(cvReference ? { cvReference } : {}),
  });

  const statusHistory: ApplicationStatusHistoryEntryV1[] = steps.map((step, stepIndex) => ({
    at: isoAt(stepTimes[stepIndex]),
    from: step.from,
    to: step.to,
  }));

  const followUp = syntheticFollowUp(index);
  const history = syntheticHistory(index, status, updatedAt);

  return {
    ...base,
    status,
    statusHistory,
    history,
    createdAt,
    updatedAt,
    ...(applicationDate ? { applicationDate } : {}),
    ...(index % 2 === 0
      ? { applicationChannel: CHANNELS[index % CHANNELS.length] }
      : {}),
    ...(status === 'interview' || status === 'offer'
      ? {
          contact: {
            name: 'Synthetic Contact',
            email: 'contact@example.invalid',
            phone: '+49 30 0000000',
          },
        }
      : {}),
    ...(index % 7 === 0 ? { notes: `Synthetic stress note ${suffix}.` } : {}),
    ...(status === 'offer'
      ? {
          salary: {
            expectation: {
              amount: 80000 + (index % 20) * 1000,
              currency: 'EUR',
              period: 'year' as const,
            },
            offer: {
              amount: 85000 + (index % 20) * 1000,
              currency: 'EUR',
              period: 'year' as const,
            },
          },
        }
      : {}),
    ...(followUp ? { followUp } : {}),
    documents: {
      coverLetterDraft,
      coverLetterVersions,
      documentStatus: coverLetterDraft.trim()
        ? status === 'draft'
          ? 'draft'
          : 'ready'
        : 'missing',
      ...(cvReference ? { cvReference } : {}),
    },
  };
}

function buildSyntheticApplications(count: number): SessionApplicationV1[] {
  return Array.from({ length: count }, (_, index) => buildSyntheticApplication(index));
}

const repository = createSessionApplicationRepository({
  initial: buildSyntheticApplications(applicationCount),
});

const qaUser = {
  sub: 'qa-synthetic-01l',
  email: 'qa-synthetic@example.invalid',
  name: 'Synthetic QA User',
};

function Harness() {
  const [openRequest, setOpenRequest] = useState<ApplicationsOpenRequest | null>(null);
  const openRequestNonceRef = useRef(0);

  const handleOpenApplicationsStatus = (status: ApplicationStatus) => {
    openRequestNonceRef.current += 1;
    setOpenRequest({
      kind: 'status',
      status,
      nonce: openRequestNonceRef.current,
    });
  };

  const handleOpenApplicationsCareer = () => {
    openRequestNonceRef.current += 1;
    setOpenRequest({
      kind: 'career',
      nonce: openRequestNonceRef.current,
    });
  };

  return (
    <main className="container legal-main layout-dashboard layout-profile-command">
      <ProfileParticles />
      <DashboardV2
        user={qaUser}
        isDemo={false}
        onLogout={() => {}}
        cvSection={<section aria-label="Synthetic QA CV">CV QA</section>}
        preferencesSection={<section aria-label="Synthetic QA preferences">Prefs QA</section>}
        applicationsSection={
          <ApplicationsSection
            repository={repository}
            storageMode="session"
            isAuthenticated={true}
            synthetic={true}
            authProfileKey="qa-synthetic-01l"
            openRequest={openRequest}
            onOpenRequestHandled={() => setOpenRequest(null)}
          />
        }
        careerSummaryRepository={repository}
        careerSummarySynthetic={true}
        onOpenApplicationsStatus={handleOpenApplicationsStatus}
        onOpenApplicationsCareer={handleOpenApplicationsCareer}
      />
    </main>
  );
}

createRoot(document.getElementById('harness-root') as HTMLElement).render(
  <StrictMode>
    <LangProvider>
      <Harness />
    </LangProvider>
  </StrictMode>,
);
