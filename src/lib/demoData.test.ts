import { describe, expect, it } from 'vitest';
import {
  DEMO_DASHBOARD_APPLICATION_COUNT,
  createDemoCareerContext,
  createDemoDashboardApplications,
} from './demoData';
import { validateFollowUp } from './applications/applicationValidation';
import type { ApplicationChannel, ApplicationStatus } from './applications/contractTypes';
import type { SessionApplicationV1 } from './applications/sessionApplications';
import { validateCareerContext } from './career/knowledge';

const REFERENCE = new Date('2026-06-15T12:00:00.000Z');
const ALL_STATUSES: readonly ApplicationStatus[] = [
  'draft',
  'submitted',
  'feedback',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
];

function subtractMonths(dateOnly: string, months: number): string {
  const [year, month, day] = dateOnly.split('-').map(Number);
  const first = new Date(Date.UTC(year, month - 1 - months, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(day, lastDay)),
  )
    .toISOString()
    .slice(0, 10);
}

function assertIso(value: string): void {
  expect(Number.isFinite(Date.parse(value))).toBe(true);
}

describe('JM-CAREER-DASHBOARD-ANALYTICS-01I synthetic demo dataset', () => {
  it('creates a deterministic 30–36 application stock with explicit synthetic labels', () => {
    const applications = createDemoDashboardApplications(REFERENCE);
    const again = createDemoDashboardApplications(REFERENCE);

    expect(DEMO_DASHBOARD_APPLICATION_COUNT).toBe(32);
    expect(applications).toHaveLength(32);
    expect(applications.length).toBeGreaterThanOrEqual(30);
    expect(applications.length).toBeLessThanOrEqual(36);
    expect(applications).toEqual(again);

    const localIds = new Set(applications.map((application) => application.localId));
    const jobIds = new Set(applications.map((application) => application.job.jobId));
    expect(localIds.size).toBe(applications.length);
    expect(jobIds.size).toBe(applications.length);

    for (const application of applications) {
      expect(application.schemaVersion).toBe(1);
      expect(application.version).toBe(1);
      expect(application.job.title.startsWith('Demo ')).toBe(true);
      expect(application.job.companyName.startsWith('Synthetisch ')).toBe(true);
      expect(application.documents.coverLetterDraft).toEqual(expect.any(String));
      expect(Array.isArray(application.documents.coverLetterVersions)).toBe(true);
      expect(['missing', 'draft', 'ready']).toContain(application.documents.documentStatus);
      expect(Array.isArray(application.history)).toBe(true);
      expect(application.statusHistory.length).toBeGreaterThan(0);
      expect(application.statusHistory[0].from).toBeNull();
      expect(application.statusHistory[application.statusHistory.length - 1].to).toBe(
        application.status,
      );
      assertIso(application.createdAt);
      assertIso(application.updatedAt);
      for (const entry of application.statusHistory) {
        assertIso(entry.at);
      }
      for (const entry of application.history) {
        assertIso(entry.at);
        if (entry.kind === 'interview') assertIso(entry.scheduledAt);
      }
      if (application.applicationDate !== undefined) {
        expect(application.applicationDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      if (application.followUp !== undefined) {
        expect(() => validateFollowUp(application.followUp)).not.toThrow();
      }
    }
  });

  it('covers all seven statuses, multiple sources/channels and unknown samples', () => {
    const applications = createDemoDashboardApplications(REFERENCE);

    expect(new Set(applications.map((application) => application.status))).toEqual(
      new Set(ALL_STATUSES),
    );
    for (const status of ALL_STATUSES) {
      expect(applications.some((application) => application.status === status)).toBe(true);
    }

    const knownSources = new Set(
      applications.flatMap((application) => application.job.source),
    );
    expect(knownSources.size).toBeGreaterThanOrEqual(3);
    expect(knownSources.has('manual')).toBe(true);
    expect(knownSources.has('arbeitnow')).toBe(true);
    expect(knownSources.has('arbeitsagentur')).toBe(true);

    const unknownSourceCount = applications.filter(
      (application) => application.job.source.length === 0,
    ).length;
    expect(unknownSourceCount).toBeGreaterThanOrEqual(2);

    const knownChannels = new Set(
      applications
        .map((application) => application.applicationChannel)
        .filter((channel): channel is ApplicationChannel => channel !== undefined),
    );
    expect(knownChannels.size).toBeGreaterThanOrEqual(4);

    const unknownDateApplications = applications.filter(
      (application) => application.applicationDate === undefined,
    );
    expect(unknownDateApplications.length).toBeGreaterThanOrEqual(2);

    const referenceDay = REFERENCE.toISOString().slice(0, 10);
    const windowStart = subtractMonths(referenceDay, 12);
    const dated = applications.filter(
      (application): application is SessionApplicationV1 & { applicationDate: string } =>
        application.applicationDate !== undefined,
    );
    expect(dated.length).toBeLessThan(applications.length);
    for (const application of dated) {
      expect(application.applicationDate <= referenceDay).toBe(true);
      expect(application.applicationDate >= windowStart).toBe(true);
    }

    const months = new Set(dated.map((application) => application.applicationDate.slice(0, 7)));
    expect(months.size).toBeGreaterThanOrEqual(10);
  });

  it('keeps all 32 demo records chronologically consistent relative to a fixed reference instant', () => {
    const referenceMs = REFERENCE.getTime();
    const referenceIso = REFERENCE.toISOString();
    const referenceDay = referenceIso.slice(0, 10);
    const applications = createDemoDashboardApplications(REFERENCE);
    expect(applications).toHaveLength(32);

    let completedFollowUps = 0;
    let openFollowUps = 0;

    for (const application of applications) {
      const createdMs = Date.parse(application.createdAt);
      const updatedMs = Date.parse(application.updatedAt);
      expect(createdMs).toBeLessThanOrEqual(updatedMs);
      expect(updatedMs).toBeLessThanOrEqual(referenceMs);
      expect(application.createdAt <= referenceIso).toBe(true);
      expect(application.updatedAt <= referenceIso).toBe(true);

      for (const entry of application.statusHistory) {
        expect(Date.parse(entry.at)).toBeLessThanOrEqual(updatedMs);
      }
      for (const entry of application.history) {
        expect(Date.parse(entry.at)).toBeLessThanOrEqual(referenceMs);
        // interview scheduledAt is an intentional upcoming appointment and may
        // legitimately lie after the reference instant.
      }
      if (application.applicationDate !== undefined) {
        expect(application.applicationDate <= application.updatedAt.slice(0, 10)).toBe(true);
        expect(application.applicationDate <= referenceDay).toBe(true);
      }
      const followUp = application.followUp;
      if (!followUp) continue;
      if (followUp.status === 'completed') {
        completedFollowUps += 1;
        const completedAt = followUp.completedAt;
        expect(completedAt).toEqual(expect.any(String));
        const completedMs = Date.parse(completedAt as string);
        // UTC calendar-day vs reference-instant semantics: dueOn is a date-only
        // UTC calendar day derived from the reference UTC date, while
        // completedAt is an exact instant derived from referenceMs + offset.
        // A completed follow-up closes on/after its due UTC calendar day, was
        // created before completion and never lies after the reference instant.
        expect(Number.isFinite(completedMs)).toBe(true);
        expect((completedAt as string).slice(0, 10) >= followUp.dueOn).toBe(true);
        expect(completedMs).toBeGreaterThanOrEqual(Date.parse(`${followUp.dueOn}T00:00:00.000Z`));
        expect(completedMs).toBeGreaterThan(createdMs);
        expect(completedMs).toBeLessThanOrEqual(referenceMs);
      } else {
        openFollowUps += 1;
        expect('completedAt' in followUp).toBe(false);
        expect(followUp.completedAt).toBeUndefined();
      }
    }

    expect(completedFollowUps).toBe(1);
    expect(openFollowUps).toBe(5);
  });

  it('derives all dates relative to the supplied reference date', () => {
    const first = createDemoDashboardApplications(REFERENCE);
    const second = createDemoDashboardApplications(new Date('2026-09-15T12:00:00.000Z'));

    expect(second.map((application) => application.localId)).toEqual(
      first.map((application) => application.localId),
    );
    expect(second.map((application) => application.status)).toEqual(
      first.map((application) => application.status),
    );
    expect(second[0].applicationDate).not.toBe(first[0].applicationDate);
  });

  it('builds a valid synthetic career context with accepted and proposed recommendations', () => {
    const context = createDemoCareerContext(REFERENCE, 'de');

    expect(validateCareerContext(context)).toEqual([]);
    expect(context.asOf).toBe('2026-06-15');
    expect(context.sources.length).toBeGreaterThan(0);
    for (const source of context.sources) {
      expect(source.synthetic).toBe(true);
    }
    const sourceIds = new Set(context.sources.map((source) => source.id));
    const accepted = context.recommendations.filter((entry) => entry.status === 'accepted');
    const proposed = context.recommendations.filter((entry) => entry.status === 'proposed');
    expect(accepted.length).toBeGreaterThan(0);
    expect(proposed.length).toBeGreaterThan(0);
    for (const recommendation of context.recommendations) {
      expect(recommendation.synthetic).toBe(true);
      expect(recommendation.sourceIds.length).toBeGreaterThan(0);
      for (const sourceId of recommendation.sourceIds) {
        expect(sourceIds.has(sourceId)).toBe(true);
      }
    }

    const english = createDemoCareerContext(REFERENCE, 'en');
    expect(validateCareerContext(english)).toEqual([]);
    expect(english.language).toBe('en');
  });
});
