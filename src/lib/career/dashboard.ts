import type { SessionApplicationV1 } from "../applications/sessionApplications";
import type { ApplicationStatus } from "../applications/contractTypes";

export interface CareerDashboardScope {
  asOf: string;
  timezone: string;
  population: "authorized-snapshot";
  synthetic?: boolean;
}

export interface CareerDashboardMetric {
  value: number | null;
  numerator?: number;
  denominator?: number;
  unit: "count" | "ratio" | "days";
  scope: CareerDashboardScope;
  exclusions: string[];
}

export interface CareerDashboard {
  scope: CareerDashboardScope;
  totalApplications: CareerDashboardMetric;
  activeApplications: CareerDashboardMetric;
  drafts: CareerDashboardMetric;
  submittedOrLater: CareerDashboardMetric;
  responseCount: CareerDashboardMetric;
  responseRate: CareerDashboardMetric;
  interviewCount: CareerDashboardMetric;
  interviewRate: CareerDashboardMetric;
  offerCount: CareerDashboardMetric;
  offerRate: CareerDashboardMetric;
  rejectionCount: CareerDashboardMetric;
  withdrawnCount: CareerDashboardMetric;
  overdueFollowUps: CareerDashboardMetric;
  followUpsNext7Days: CareerDashboardMetric;
  upcomingInterviews7: CareerDashboardMetric;
  upcomingInterviews30: CareerDashboardMetric;
  staleDrafts: CareerDashboardMetric;
  sourceDistribution: Record<string, number>;
  channelDistribution: Record<string, number>;
  medianTimeToFirstResponseDays: CareerDashboardMetric;
}

const ACTIVE: ApplicationStatus[] = ["submitted", "feedback", "interview", "offer"];
const RESPONSE: ApplicationStatus[] = ["feedback", "interview", "offer", "rejected"];
const SUBMITTED_OR_LATER: ApplicationStatus[] = ["submitted", "feedback", "interview", "offer", "rejected"];

/** Shared dedup: highest version, then latest updatedAt, per localId. */
export function uniqueApplications(applications: SessionApplicationV1[]): SessionApplicationV1[] {
  const unique = new Map<string, SessionApplicationV1>();
  for (const application of applications) {
    const current = unique.get(application.localId);
    if (!current || application.version > current.version || (application.version === current.version && application.updatedAt > current.updatedAt)) {
      unique.set(application.localId, application);
    }
  }
  return [...unique.values()];
}

function calendarDate(value: string, timeZone: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function day(value: string, timeZone: string): number {
  return Date.parse(`${calendarDate(value, timeZone)}T00:00:00.000Z`);
}

function metric(
  value: number | null,
  scope: CareerDashboardScope,
  unit: "count" | "ratio" | "days",
  numerator?: number,
  denominator?: number,
  exclusions: string[] = [],
): CareerDashboardMetric {
  return { value, unit, scope, exclusions, ...(numerator === undefined ? {} : { numerator }), ...(denominator === undefined ? {} : { denominator }) };
}

function ratio(numerator: number, denominator: number, scope: CareerDashboardScope): CareerDashboardMetric {
  if (denominator === 0) return metric(null, scope, "ratio", numerator, denominator, ["zero denominator"]);
  return metric(numerator / denominator, scope, "ratio", numerator, denominator);
}

function firstResponseAt(application: SessionApplicationV1): number | null {
  const responseHistory = application.history
    .filter((entry) => entry.kind === "feedback" || entry.kind === "interview")
    .map((entry) => Date.parse(entry.at))
    .filter((value) => Number.isFinite(value));
  const responseStatus = application.statusHistory
    .filter((entry) => ["feedback", "interview", "offer", "rejected"].includes(entry.to))
    .map((entry) => Date.parse(entry.at))
    .filter((value) => Number.isFinite(value));
  const values = [...responseHistory, ...responseStatus];
  return values.length ? Math.min(...values) : null;
}

function median(values: number[]): number | null {
  if (values.length < 2) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function computeCareerDashboard(
  applications: SessionApplicationV1[],
  scope: CareerDashboardScope,
): CareerDashboard {
  const apps = uniqueApplications(applications);
  const now = Date.parse(scope.asOf);
  const today = day(scope.asOf, scope.timezone);
  const count = (predicate: (application: SessionApplicationV1) => boolean) => apps.filter(predicate).length;
  const sourceDistribution: Record<string, number> = {};
  const channelDistribution: Record<string, number> = {};
  for (const application of apps) {
    const source = application.job.source.map((value) => value.trim()).find((value) => value.length > 0) ?? "unknown";
    sourceDistribution[source] = (sourceDistribution[source] ?? 0) + 1;
    const channel = application.applicationChannel ?? "unknown";
    channelDistribution[channel] = (channelDistribution[channel] ?? 0) + 1;
  }
  const openFollowUps = apps.filter((application) => application.followUp?.status === "open");
  const interviews = apps.flatMap((application) =>
    application.history
      .filter((entry) => entry.kind === "interview")
      .map((entry) => ({ application, at: Date.parse(entry.scheduledAt) }))
  );
  const responseDurations = apps
    .map((application) => {
      const response = firstResponseAt(application);
      const start = application.applicationDate ? Date.parse(application.applicationDate) : null;
      return response !== null && start !== null ? (response - start) / 86_400_000 : null;
    })
    .filter((value): value is number => value !== null && value >= 0);

  return {
    scope,
    totalApplications: metric(apps.length, scope, "count"),
    activeApplications: metric(count((application) => ACTIVE.includes(application.status)), scope, "count"),
    drafts: metric(count((application) => application.status === "draft"), scope, "count"),
    submittedOrLater: metric(count((application) => SUBMITTED_OR_LATER.includes(application.status)), scope, "count"),
    responseCount: metric(count((application) => SUBMITTED_OR_LATER.includes(application.status) && (RESPONSE.includes(application.status) || firstResponseAt(application) !== null)), scope, "count"),
    responseRate: ratio(
      count((application) => SUBMITTED_OR_LATER.includes(application.status) && (RESPONSE.includes(application.status) || firstResponseAt(application) !== null)),
      count((application) => SUBMITTED_OR_LATER.includes(application.status)),
      scope,
    ),
    interviewCount: metric(count((application) => application.status === "interview" || application.history.some((entry) => entry.kind === "interview")), scope, "count"),
    interviewRate: ratio(
      count((application) => SUBMITTED_OR_LATER.includes(application.status) && (application.status === "interview" || application.history.some((entry) => entry.kind === "interview"))),
      count((application) => SUBMITTED_OR_LATER.includes(application.status)),
      scope,
    ),
    offerCount: metric(count((application) => application.status === "offer"), scope, "count"),
    offerRate: ratio(count((application) => application.status === "offer"), count((application) => SUBMITTED_OR_LATER.includes(application.status)), scope),
    rejectionCount: metric(count((application) => application.status === "rejected"), scope, "count"),
    withdrawnCount: metric(count((application) => application.status === "withdrawn"), scope, "count"),
    overdueFollowUps: metric(openFollowUps.filter((application) => day(application.followUp!.dueOn, scope.timezone) < today).length, scope, "count"),
    followUpsNext7Days: metric(openFollowUps.filter((application) => {
      const due = day(application.followUp!.dueOn, scope.timezone);
      return due >= today && due < today + 7 * 86_400_000;
    }).length, scope, "count"),
    upcomingInterviews7: metric(interviews.filter((entry) => entry.at >= now && entry.at < now + 7 * 86_400_000).length, scope, "count"),
    upcomingInterviews30: metric(interviews.filter((entry) => entry.at >= now && entry.at < now + 30 * 86_400_000).length, scope, "count"),
    staleDrafts: metric(apps.filter((application) => application.status === "draft" && now - Date.parse(application.updatedAt) >= 14 * 86_400_000).length, scope, "count"),
    sourceDistribution,
    channelDistribution,
    medianTimeToFirstResponseDays: metric(median(responseDurations), scope, "days", undefined, responseDurations.length, ["requires at least two known response timestamps"]),
  };
}

export function formatMetric(metricValue: CareerDashboardMetric, naLabel = "N/A"): string {
  if (metricValue.value === null) return naLabel;
  if (metricValue.unit === "ratio") return `${Math.round(metricValue.value * 100)}%`;
  if (metricValue.unit === "days") return `${metricValue.value.toFixed(1)} d`;
  return String(metricValue.value);
}
