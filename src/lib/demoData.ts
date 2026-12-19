/**
 * JM-DEMO-01: Synthetic demo data for one-click demo mode.
 * All data is expressly fictitious - keine echten Benutzerdaten.
 * Demo-Modus — alle personenbezogenen Angaben sind fiktiv.
 */

import type { ApplicationChannel, ApplicationStatus } from './applications/contractTypes';
import type { SessionApplicationV1 } from './applications/sessionApplications';
import { createCareerContext, type CareerContextV1 } from './career/knowledge';

// IT-Bewerberprofil - synthetic data
export const DEMO_IT_PROFILE = {
  skills: "Java, Python, AWS, Terraform, Docker, React, TypeScript",
  targetRoles: "Software Engineer, Full Stack Developer, Cloud Engineer",
  city: "Berlin, Germany",
  radiusKm: 50,
  workModes: ["remote", "hybrid"] as const,
  employmentTypes: ["full_time"] as const,
};

// Synthetic professional experience
export const DEMO_EXPERIENCE = [
  {
    id: "exp-1",
    title: "Senior Software Engineer",
    company: "Tech GmbH",
    location: "Berlin, Germany",
    startDate: "2023-01",
    endDate: "present",
    description: "Entwicklung und Wartung von Enterprise-Anwendungen mit Java und Spring Boot.",
  },
  {
    id: "exp-2",
    title: "DevOps Engineer",
    company: "Cloud Solutions Ltd.",
    location: "Munich, Germany",
    startDate: "2022-06",
    endDate: "2022-12",
    description: "CI/CD-Pipelines mit Terraform und Docker implemented und Cloud-Infrastruktur auf AWS bereitgestellt.",
  },
  {
    id: "exp-3",
    title: "Junior Developer",
    company: "Startup XY",
    location: "Hamburg, Germany",
    startDate: "2021-03",
    endDate: "2022-05",
    description: "Entwicklung von React-Komponenten und TypeScript-Utilities für interne Tools.",
  },
];

// Synthetic education
export const DEMO_EDUCATION = [
  {
    id: "edu-1",
    degree: "Bachelor of Science in Informatik",
    institution: "Technische Universität Berlin",
    field: "Software Engineering",
    graduation: "2021",
  },
  {
    id: "edu-2",
    degree: "AWS Certified Solutions Architect",
    institution: "Amazon Web Services",
    field: "Cloud Architecture",
    graduation: "2023",
  },
];

// Example ATS profile
export const DEMO_ATS_PROFILE = {
  skills: ["Java", "Python", "AWS", "Terraform", "Docker", "React", "TypeScript"],
  experienceLevel: "Senior",
  targetRoles: ["Software Engineer", "Full Stack Developer", "Cloud Engineer"],
  location: "Berlin, Germany",
};

// Example search profile
export const DEMO_SEARCH_PROFILE = {
  keywords: "Java Python AWS Terraform Docker",
  preferredLocations: ["Berlin", "Munich", "Hamburg"],
  desiredSalary: "80000-100000 EUR",
  workModePreferences: ["remote", "hybrid"],
};

// Example application
export const DEMO_APPLICATION = {
  id: "demo-app-1",
  jobTitle: "Software Engineer",
  company: "Tech GmbH",
  status: "saved",
  appliedDate: "2024-01-15",
  cvId: "demo-cv-1",
};

// Demo notice component - displayed in dashboard when isDemo is true
export const DEMO_NOTICE_TEXT = "Demo-Modus — alle personenbezogenen Angaben sind fiktiv.";

// Demo mode badge text
export const DEMO_BADGE_TEXT = "DEV MODE: Demo data";

/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01I: deterministic synthetic dataset for the
 * public demo mode. Every value is derived from the supplied reference date
 * (no randomness) and every visible name/company is explicitly synthetic.
 */
const DEMO_DAY_MS = 86_400_000;
const DEMO_HOUR_MS = 3_600_000;

export const DEMO_DASHBOARD_APPLICATION_COUNT = 32;

const DEMO_APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  'draft', 'submitted', 'rejected', 'interview', 'feedback', 'submitted', 'offer', 'withdrawn',
  'rejected', 'submitted', 'draft', 'interview', 'rejected', 'feedback', 'submitted', 'offer',
  'rejected', 'interview', 'submitted', 'rejected', 'feedback', 'draft', 'submitted', 'withdrawn',
  'rejected', 'interview', 'submitted', 'rejected', 'feedback', 'withdrawn', 'submitted', 'rejected',
];

const DEMO_APPLICATION_DAYS_AGO: readonly number[] = [
  2, 5, 12, 18, 25, 33, 40, 48,
  55, 62, 70, 78, 86, 94, 102, 112,
  121, 131, 142, 152, 163, 174, 185, 196,
  208, 220, 232, 244, 256, 275, 300, 330,
];

const DEMO_APPLICATION_CHANNELS: readonly (ApplicationChannel | undefined)[] = [
  'online', 'portal', 'email', 'portal', 'online', 'email', undefined, 'postal',
  'portal', 'online', 'email', 'portal', 'online', 'email', 'other', 'portal',
  'email', 'online', 'portal', 'email', 'online', 'portal', undefined, 'email',
  'portal', 'online', 'email', 'portal', 'online', 'other', 'portal', 'email',
];

const DEMO_UNKNOWN_DATE_INDICES = new Set([5, 16, 27]);
const DEMO_UNKNOWN_SOURCE_INDICES = new Set([7, 19, 28]);

const DEMO_ROLES = [
  'Software Engineer',
  'Frontend Developer',
  'Cloud Engineer',
  'Data Engineer',
  'DevOps Engineer',
  'Full Stack Developer',
  'QA Engineer',
  'Platform Engineer',
] as const;

const DEMO_COMPANIES = [
  'Beispiel GmbH',
  'Musterfirma AG',
  'Platzhalter Solutions',
  'Fiktiv Tech',
  'Demo Labs',
  'Synthetik Systems',
  'Sample Works',
  'Testhaus GmbH',
] as const;

const DEMO_LOCATIONS = ['Berlin', 'München', 'Hamburg', 'Remote'] as const;

const DEMO_INTERVIEW_OFFSET_DAYS: Readonly<Record<number, number>> = {
  3: 3,
  6: -20,
  11: 10,
  15: -15,
  17: -6,
  25: 22,
};

const DEMO_FOLLOW_UP_PLAN: Readonly<
  Record<number, { offsetDays: number; status: 'open' | 'completed'; completedOffsetDays?: number }>
> = {
  1: { offsetDays: -3, status: 'open' },
  4: { offsetDays: -1, status: 'open' },
  9: { offsetDays: 2, status: 'open' },
  14: { offsetDays: -12, status: 'completed', completedOffsetDays: -10 },
  17: { offsetDays: 5, status: 'open' },
  22: { offsetDays: 6, status: 'open' },
};

interface DemoStatusStep {
  from: ApplicationStatus | null;
  to: ApplicationStatus;
}

function demoBaseDate(referenceDate: Date): Date {
  return Number.isFinite(referenceDate.getTime()) ? referenceDate : new Date();
}

function demoCalendarDay(referenceDate: Date, offsetDays: number): string {
  const base = demoBaseDate(referenceDate);
  const midnight = Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate());
  return new Date(midnight + offsetDays * DEMO_DAY_MS).toISOString().slice(0, 10);
}

function demoIsoFromMs(ms: number): string {
  return new Date(ms).toISOString();
}

function demoStatusSteps(status: ApplicationStatus, variant: number): DemoStatusStep[] {
  const draft: DemoStatusStep = { from: null, to: 'draft' };
  const submitted: DemoStatusStep = { from: 'draft', to: 'submitted' };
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
        : [draft, submitted, { from: 'submitted', to: 'feedback' }, { from: 'feedback', to: 'interview' }];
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
        : [draft, submitted, { from: 'submitted', to: 'feedback' }, { from: 'feedback', to: 'rejected' }];
    case 'withdrawn':
      return [draft, submitted, { from: 'submitted', to: 'withdrawn' }];
  }
}

function demoSourceFor(index: number): Pick<SessionApplicationV1['job'], 'source' | 'jobOrigin' | 'originalUrl'> {
  if (DEMO_UNKNOWN_SOURCE_INDICES.has(index)) {
    // Empty source list exercises the dashboard's "unknown sources" data quality.
    return { source: [], jobOrigin: 'manual' };
  }
  const suffix = String(index + 1).padStart(2, '0');
  const mod = index % 3;
  if (mod === 0) return { source: ['manual'], jobOrigin: 'manual' };
  if (mod === 1) {
    return {
      source: ['arbeitnow'],
      jobOrigin: 'source',
      originalUrl: `https://demo.example.invalid/jobs/demo-${suffix}`,
    };
  }
  return {
    source: ['arbeitsagentur'],
    jobOrigin: 'source',
    originalUrl: `https://demo.example.invalid/jobs/agentur-${suffix}`,
  };
}

function demoHistoryFor(
  index: number,
  status: ApplicationStatus,
  latestMs: number,
  latestIso: string,
  referenceMs: number,
): SessionApplicationV1['history'] {
  const entries: SessionApplicationV1['history'] = [];
  const suffix = String(index + 1).padStart(2, '0');
  if (status === 'feedback' || status === 'offer' || (status === 'rejected' && index % 3 === 0)) {
    entries.push({
      kind: 'feedback',
      id: `demo-history-${suffix}-feedback`,
      at: demoIsoFromMs(latestMs - 2 * DEMO_HOUR_MS),
      text: 'Synthetisches Demo-Feedback (keine echten Daten).',
    });
  }
  if (status === 'interview' || status === 'offer') {
    const scheduledOffsetDays = DEMO_INTERVIEW_OFFSET_DAYS[index] ?? -2;
    entries.push({
      kind: 'interview',
      id: `demo-history-${suffix}-interview`,
      at: demoIsoFromMs(latestMs - DEMO_HOUR_MS),
      scheduledAt: demoIsoFromMs(
        referenceMs + scheduledOffsetDays * DEMO_DAY_MS + 10 * DEMO_HOUR_MS,
      ),
      note: 'Synthetisches Demo-Gespräch.',
    });
  }
  if (index % 5 === 0) {
    entries.push({
      kind: 'note',
      id: `demo-history-${suffix}-note`,
      at: latestIso,
      text: 'Synthetische Demo-Notiz.',
    });
  }
  return entries;
}

function demoFollowUpFor(
  index: number,
  referenceDate: Date,
): SessionApplicationV1['followUp'] {
  const plan = DEMO_FOLLOW_UP_PLAN[index];
  if (!plan) return undefined;
  const dueOn = demoCalendarDay(referenceDate, plan.offsetDays);
  if (plan.status === 'completed') {
    return {
      dueOn,
      note: 'Synthetisches Demo-Nachfassen (abgeschlossen).',
      status: 'completed',
      completedAt: demoIsoFromMs(
        demoBaseDate(referenceDate).getTime() + (plan.completedOffsetDays ?? 0) * DEMO_DAY_MS,
      ),
    };
  }
  return {
    dueOn,
    note: 'Synthetisches Demo-Nachfassen (offen).',
    status: 'open',
  };
}

function buildDemoApplication(referenceDate: Date, index: number): SessionApplicationV1 {
  const reference = demoBaseDate(referenceDate);
  const referenceMs = reference.getTime();
  const suffix = String(index + 1).padStart(2, '0');
  const status = DEMO_APPLICATION_STATUSES[index];
  const daysAgo = DEMO_APPLICATION_DAYS_AGO[index];
  const latestMs = referenceMs - daysAgo * DEMO_DAY_MS;
  const steps = demoStatusSteps(status, index);
  const stepTimes = steps.map(
    (_, stepIndex) => latestMs - (steps.length - 1 - stepIndex) * 12 * DEMO_HOUR_MS,
  );
  const createdAt = demoIsoFromMs(stepTimes[0]);
  const updatedAt = demoIsoFromMs(latestMs);
  const submitStepIndex = steps.findIndex((step) => step.to === 'submitted');
  const applicationDayMs = submitStepIndex >= 0 ? stepTimes[submitStepIndex] : latestMs;
  const applicationDate = DEMO_UNKNOWN_DATE_INDICES.has(index)
    ? undefined
    : demoIsoFromMs(applicationDayMs).slice(0, 10);

  const role = DEMO_ROLES[index % DEMO_ROLES.length];
  const title = `Demo ${role}`;
  const companyName = `Synthetisch ${DEMO_COMPANIES[index % DEMO_COMPANIES.length]}`;
  const location = [DEMO_LOCATIONS[index % DEMO_LOCATIONS.length]];
  const jobId = `demo-job-${suffix}`;
  const sourceInfo = demoSourceFor(index);
  const job: SessionApplicationV1['job'] = {
    jobId,
    title,
    companyName,
    location,
    source: sourceInfo.source,
    ...(sourceInfo.jobOrigin ? { jobOrigin: sourceInfo.jobOrigin } : {}),
    ...(sourceInfo.originalUrl ? { originalUrl: sourceInfo.originalUrl } : {}),
  };

  const hasSubmitted = submitStepIndex >= 0;
  const coverLetterDraft = hasSubmitted
    ? `Synthetisches Demo-Anschreiben für ${title} bei ${companyName}.`
    : index % 2 === 0
      ? ''
      : `Synthetischer Demo-Entwurf für ${title} bei ${companyName}.`;
  const coverLetterVersions: SessionApplicationV1['documents']['coverLetterVersions'] =
    hasSubmitted && index % 3 === 0
      ? [
          {
            versionId: `demo-letter-${suffix}-v1`,
            jobId,
            createdAt: demoIsoFromMs(stepTimes[submitStepIndex]),
            content: coverLetterDraft,
            source: 'manual',
            language: 'de',
          },
        ]
      : [];
  const documents: SessionApplicationV1['documents'] = {
    coverLetterDraft,
    coverLetterVersions,
    documentStatus:
      coverLetterDraft.trim().length === 0
        ? 'missing'
        : status === 'draft'
          ? 'draft'
          : 'ready',
    ...(index % 2 === 0
      ? {
          cvReference: {
            cvId: 'demo-cv-01',
            label: 'Synthetischer Demo-CV',
            cvSource: 'uploaded' as const,
          },
        }
      : {}),
  };

  const statusHistory: SessionApplicationV1['statusHistory'] = steps.map((step, stepIndex) => ({
    at: demoIsoFromMs(stepTimes[stepIndex]),
    from: step.from,
    to: step.to,
  }));
  const history = demoHistoryFor(index, status, latestMs, updatedAt, referenceMs);
  const applicationChannel = DEMO_APPLICATION_CHANNELS[index];
  const followUp = demoFollowUpFor(index, referenceDate);
  const salary =
    status === 'offer'
      ? {
          expectation: { amount: 82000 + index * 100, currency: 'EUR', period: 'year' as const },
          offer: { amount: 85000 + index * 100, currency: 'EUR', period: 'year' as const },
        }
      : undefined;
  const contact =
    status === 'interview' || status === 'offer'
      ? {
          name: 'Demo Kontakt',
          email: 'demo.kontakt@example.invalid',
          phone: '+49 30 0000000',
        }
      : undefined;
  const notes = index % 4 === 0 ? 'Synthetische Demo-Notiz ohne Personenbezug.' : undefined;

  return {
    schemaVersion: 1,
    localId: `demo-app-${suffix}`,
    job,
    documents,
    createdAt,
    updatedAt,
    ...(applicationDate ? { applicationDate } : {}),
    ...(applicationChannel ? { applicationChannel } : {}),
    ...(contact ? { contact } : {}),
    ...(notes ? { notes } : {}),
    ...(salary ? { salary } : {}),
    ...(followUp ? { followUp } : {}),
    status,
    statusHistory,
    history,
    version: 1,
  };
}

/**
 * Deterministic synthetic application stock for the demo Career Dashboard.
 * 32 applications spread across the previous 12 months, covering all 7
 * statuses, several sources/channels and a few missing dates/sources.
 */
export function createDemoDashboardApplications(
  referenceDate: Date = new Date(),
): SessionApplicationV1[] {
  return Array.from({ length: DEMO_DASHBOARD_APPLICATION_COUNT }, (_, index) =>
    buildDemoApplication(referenceDate, index),
  );
}

/**
 * Deterministic synthetic career context for the demo dashboard. Sources and
 * recommendations are synthetic, valid and reference existing source ids so
 * the Opportunities card is populated from accepted recommendations only.
 */
export function createDemoCareerContext(
  referenceDate: Date = new Date(),
  language: 'de' | 'en' = 'de',
): CareerContextV1 {
  const asOf = demoCalendarDay(referenceDate, 0);
  const de = language === 'de';
  const context = createCareerContext({
    documentId: 'demo-career-context',
    language,
    asOf,
  });
  return {
    ...context,
    sources: [
      {
        id: 'demo-source-applications',
        type: 'application_snapshot',
        label: de
          ? 'Synthetischer Demo-Bewerbungsstand'
          : 'Synthetic demo application snapshot',
        synthetic: true,
        sensitivity: 'public',
        referenceId: 'demo-applications-snapshot',
        coverage: de
          ? '32 synthetische Bewerbungen der letzten 12 Monate'
          : '32 synthetic applications across the last 12 months',
      },
      {
        id: 'demo-source-cv',
        type: 'cv',
        label: de
          ? 'Synthetischer Demo-Lebenslauf'
          : 'Synthetic demo CV',
        synthetic: true,
        sensitivity: 'personal',
        referenceId: 'demo-cv-01',
      },
    ],
    facts: [
      {
        id: 'demo-fact-cloud-focus',
        category: 'goal',
        statement: de
          ? 'Synthetisch: Fokus auf Cloud- und Plattform-Rollen.'
          : 'Synthetic: focus on cloud and platform roles.',
        evidenceStatus: 'self_reported',
        sourceIds: ['demo-source-applications'],
        reviewStatus: 'accepted',
        synthetic: true,
      },
      {
        id: 'demo-fact-remote-preference',
        category: 'other',
        statement: de
          ? 'Synthetisch: Präferenz für Remote- und Hybrid-Arbeit.'
          : 'Synthetic: preference for remote and hybrid work.',
        evidenceStatus: 'self_reported',
        sourceIds: ['demo-source-cv'],
        reviewStatus: 'accepted',
        synthetic: true,
      },
    ],
    recommendations: [
      {
        id: 'demo-rec-follow-up',
        statement: de
          ? 'Synthetisch: Offene Nachfassen in dieser Woche bearbeiten.'
          : 'Synthetic: clear open follow-ups this week.',
        sourceIds: ['demo-source-applications'],
        status: 'accepted',
        synthetic: true,
      },
      {
        id: 'demo-rec-portfolio',
        statement: de
          ? 'Synthetisch: Portfolio um Cloud-Projekte ergänzen.'
          : 'Synthetic: add cloud projects to the portfolio.',
        sourceIds: ['demo-source-cv'],
        status: 'accepted',
        synthetic: true,
      },
      {
        id: 'demo-rec-networking',
        statement: de
          ? 'Synthetisch: Kontakte bei Demo-Unternehmen aufbauen.'
          : 'Synthetic: build contacts at demo companies.',
        sourceIds: ['demo-source-applications'],
        status: 'proposed',
        synthetic: true,
      },
      {
        id: 'demo-rec-certification',
        statement: de
          ? 'Synthetisch: Zertifizierung prüfen.'
          : 'Synthetic: consider a certification.',
        sourceIds: ['demo-source-cv'],
        status: 'proposed',
        synthetic: true,
      },
    ],
    openQuestions: [
      de
        ? 'Synthetisch: Welche Rolle passt am besten?'
        : 'Synthetic: which role fits best?',
    ],
  };
}
