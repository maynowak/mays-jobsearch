// JM-CAREER-DASHBOARD-ANALYTICS-01 — shared, theme-independent chart model for
// the single Career Dashboard.
//
// Data honesty rules for this selector:
// - Confirmed stock is derived only from deduplicated SessionApplicationV1
//   records. CareerContext entries and unconfirmed proposals never add to it.
// - `applicationDate` is the only event date used for timeline/bars. Missing or
//   invalid dates are counted separately and are never replaced by `createdAt`.
// - Unknown sources are counted separately; source counts never double-count an
//   application with multiple source ids.
// - Shares are `null` when the denominator is zero (rendered as N/A, not 0%).
import type { ApplicationStatus } from "../applications/contractTypes";
import type { SessionApplicationV1 } from "../applications/sessionApplications";
import { uniqueApplications, type CareerDashboardScope } from "./dashboard";
import type { CareerContextV1 } from "./knowledge";

export type CareerDashboardTimeframe = "30d" | "90d" | "12m" | "all";
export type CareerDashboardBucket = "day" | "week" | "month" | "quarter" | "year";

export interface CareerDashboardChartDatum {
  id: string;
  label: string;
  count: number;
  share: number | null;
}

export interface CareerDashboardTimelineDatum {
  key: string;
  label: string;
  applications: number;
  cumulative: number;
  share: number | null;
}

export interface CareerDashboardSourceDatum {
  id: string;
  label: string;
  count: number;
  share: number | null;
}

export interface CareerDashboardChartData {
  scope: CareerDashboardScope;
  timeframe: CareerDashboardTimeframe;
  bucket: CareerDashboardBucket;
  confirmedApplications: number;
  filteredApplications: number;
  unknownDateApplications: number;
  duplicateInputCount: number;
  statusDistribution: Array<{ status: ApplicationStatus; count: number; share: number | null }>;
  timeline: CareerDashboardTimelineDatum[];
  sources: CareerDashboardSourceDatum[];
  opportunities: { count: number; source: "career-context-accepted-recommendations"; note: string };
  unconfirmedProposals: number;
  unknownSourceApplications: number;
  dataQuality: {
    confirmedApplications: number;
    unknownDates: number;
    unknownSources: number;
    unconfirmedProposals: number;
    duplicateInputs: number;
  };
  notes: string[];
}

/** Stable order for the status chart; every ApplicationStatus appears exactly once. */
const STATUS_ORDER: readonly ApplicationStatus[] = [
  "draft",
  "submitted",
  "feedback",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
];

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/;

/** The Merkliste is intentionally out of scope; this note is always shown. */
const OPPORTUNITY_NOTE = "Merkliste bleibt spätere Erweiterung; keine fiktiven Kennzahlen.";

const NOTES: readonly string[] = [
  "confirmedApplications zählt ausschließlich deduplizierte SessionApplicationV1-Einträge; CareerContext und unbestätigte Vorschläge zählen nicht als bestätigte Bewerbungen.",
  "Bewerbungen ohne gültiges applicationDate werden separat als unknownDateApplications geführt; createdAt wird nicht als Ersatzdatum verwendet.",
  "Status-Verteilung, Quellen und fehlende Quellen nutzen denselben gefilterten Gesamtbestand filteredApplications als Bezugsgröße; die Timeline nutzt nur Bewerbungen mit bekanntem applicationDate.",
  "Quellen zählen nur die erste nicht-leere job.source je Bewerbung; alle Quellenanteile sind count / filteredApplications, unknownSourceApplications bleibt separat.",
  "Opportunities stammen ausschließlich aus akzeptierten CareerContext-Empfehlungen; unconfirmedProposals bleiben getrennt.",
];

function isCalendarDate(value: string): boolean {
  if (!DATE_ONLY_RE.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function calendarDateInTimeZone(timestamp: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(timestamp));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * Resolves a value to a calendar date (YYYY-MM-DD) in the reporting timezone.
 * Accepts ISO date-only strings and ISO datetimes; anything else is unknown.
 */
function knownApplicationDate(value: unknown, timeZone: string): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (DATE_ONLY_RE.test(trimmed)) return isCalendarDate(trimmed) ? trimmed : null;
  if (!ISO_DATETIME_RE.test(trimmed) || !isCalendarDate(trimmed.slice(0, 10))) return null;
  const timestamp = Date.parse(trimmed);
  if (!Number.isFinite(timestamp)) return null;
  return calendarDateInTimeZone(timestamp, timeZone);
}

function addCalendarDays(date: string, days: number): string {
  const timestamp = Date.parse(`${date}T00:00:00.000Z`) + days * 86_400_000;
  return new Date(timestamp).toISOString().slice(0, 10);
}

function addCalendarMonths(date: string, months: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const zeroBasedMonth = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(zeroBasedMonth / 12);
  const targetMonth = zeroBasedMonth % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return `${String(targetYear).padStart(4, "0")}-${String(targetMonth + 1).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

/**
 * Window start is inclusive, per contract: [asOf - N days, asOf].
 * 30d/90d subtract calendar days; 12m subtracts calendar months.
 */
function timeframeStart(timeframe: CareerDashboardTimeframe, endDay: string): string | null {
  if (timeframe === "30d") return addCalendarDays(endDay, -30);
  if (timeframe === "90d") return addCalendarDays(endDay, -90);
  if (timeframe === "12m") return addCalendarMonths(endDay, -12);
  return null;
}

function defaultBucket(timeframe: CareerDashboardTimeframe): CareerDashboardBucket {
  if (timeframe === "30d") return "day";
  if (timeframe === "90d") return "week";
  return "month";
}

function isoWeekKey(date: string): string {
  const timestamp = Date.parse(`${date}T00:00:00.000Z`);
  const dayOfWeek = new Date(timestamp).getUTCDay() || 7;
  const thursday = timestamp + (4 - dayOfWeek) * 86_400_000;
  const weekYear = new Date(thursday).getUTCFullYear();
  const januaryFourth = Date.parse(`${weekYear}-01-04T00:00:00.000Z`);
  const januaryFourthDay = new Date(januaryFourth).getUTCDay() || 7;
  const firstMonday = januaryFourth + (1 - januaryFourthDay) * 86_400_000;
  const week = Math.floor((timestamp - firstMonday) / (7 * 86_400_000)) + 1;
  return `${weekYear}-W${String(week).padStart(2, "0")}`;
}

function bucketKey(date: string, bucket: CareerDashboardBucket): string {
  switch (bucket) {
    case "day":
      return date;
    case "week":
      return isoWeekKey(date);
    case "month":
      return date.slice(0, 7);
    case "quarter":
      return `${date.slice(0, 4)}-Q${Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1}`;
    case "year":
      return date.slice(0, 4);
  }
}

/** Primary source = first non-empty job.source entry, so multi-source apps count once. */
function primarySource(application: SessionApplicationV1): string | null {
  const values = Array.isArray(application.job.source) ? application.job.source : [];
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function assertScope(scope: CareerDashboardScope): void {
  if (!scope || typeof scope.timezone !== "string" || !scope.timezone.trim()) {
    throw new Error("career dashboard analytics: scope.timezone is required.");
  }
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: scope.timezone }).format(new Date());
  } catch {
    throw new Error("career dashboard analytics: scope.timezone is invalid.");
  }
  if (typeof scope.asOf !== "string" || !knownApplicationDate(scope.asOf, scope.timezone)) {
    throw new Error("career dashboard analytics: scope.asOf must be a valid ISO date or timestamp.");
  }
}

export function buildCareerDashboardChartData(input: {
  applications: SessionApplicationV1[];
  context?: CareerContextV1 | null;
  scope: CareerDashboardScope;
  timeframe?: CareerDashboardTimeframe;
  bucket?: CareerDashboardBucket;
}): CareerDashboardChartData {
  const scope = input.scope;
  assertScope(scope);
  const timezone = scope.timezone;
  const timeframe = input.timeframe ?? "all";
  const bucket = input.bucket ?? defaultBucket(timeframe);
  const endDay = knownApplicationDate(scope.asOf, timezone);
  if (endDay === null) throw new Error("career dashboard analytics: scope.asOf is invalid.");
  const startDay = timeframeStart(timeframe, endDay);

  const rawApplications = Array.isArray(input.applications) ? input.applications : [];
  const applications = uniqueApplications(rawApplications);
  const duplicateInputCount = rawApplications.length - applications.length;

  // Unknown dates are always counted over the full deduplicated stock because a
  // missing date cannot be placed inside a timeframe window.
  const dated = applications.map((application) => ({
    application,
    date: knownApplicationDate(application.applicationDate, timezone),
  }));
  const unknownDateApplications = dated.filter((entry) => entry.date === null).length;
  const filteredEntries = startDay === null
    ? dated
    : dated.filter((entry) => entry.date !== null && entry.date >= startDay && entry.date <= endDay);
  const filteredApplications = filteredEntries.map((entry) => entry.application);

  const statusDistribution = STATUS_ORDER.map((status) => {
    const count = filteredApplications.filter((application) => application.status === status).length;
    return {
      status,
      count,
      share: filteredApplications.length === 0 ? null : count / filteredApplications.length,
    };
  });

  // Timeline uses known event dates only; no empty periods are invented.
  const byBucket = new Map<string, number>();
  for (const entry of filteredEntries) {
    if (entry.date === null) continue;
    const key = bucketKey(entry.date, bucket);
    byBucket.set(key, (byBucket.get(key) ?? 0) + 1);
  }
  const timelineTotal = [...byBucket.values()].reduce((sum, count) => sum + count, 0);
  let cumulative = 0;
  const timeline = [...byBucket.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, count]) => {
      cumulative += count;
      return {
        key,
        label: key,
        applications: count,
        cumulative,
        // Share denominator is the sum of timeline applications (known-date filtered).
        share: timelineTotal === 0 ? null : count / timelineTotal,
      };
    });

  // Sources count the primary source only; unknown sources stay separate, so
  // sum(source counts) + unknownSourceApplications === filteredApplications.
  const bySource = new Map<string, number>();
  let unknownSourceApplications = 0;
  for (const application of filteredApplications) {
    const source = primarySource(application);
    if (source === null) {
      unknownSourceApplications += 1;
      continue;
    }
    bySource.set(source, (bySource.get(source) ?? 0) + 1);
  }
  const filteredTotal = filteredApplications.length;
  const sources = [...bySource.entries()]
    .sort(([leftId, leftCount], [rightId, rightCount]) => rightCount - leftCount || leftId.localeCompare(rightId))
    .map(([id, count]) => ({
      id,
      label: id,
      count,
      // P4: every source share (including the explicit no-source row) uses
      // the displayed filtered stock as the single denominator.
      share: filteredTotal === 0 ? null : count / filteredTotal,
    }));

  const context = input.context ?? null;
  const recommendations = context && Array.isArray(context.recommendations) ? context.recommendations : [];
  const acceptedRecommendations = recommendations.filter((recommendation) => recommendation.status === "accepted").length;
  const unconfirmedProposals = recommendations.filter((recommendation) => recommendation.status === "proposed").length;

  return {
    scope,
    timeframe,
    bucket,
    confirmedApplications: applications.length,
    filteredApplications: filteredApplications.length,
    unknownDateApplications,
    duplicateInputCount,
    statusDistribution,
    timeline,
    sources,
    opportunities: {
      count: acceptedRecommendations,
      source: "career-context-accepted-recommendations",
      note: OPPORTUNITY_NOTE,
    },
    unconfirmedProposals,
    unknownSourceApplications,
    dataQuality: {
      confirmedApplications: applications.length,
      unknownDates: unknownDateApplications,
      unknownSources: unknownSourceApplications,
      unconfirmedProposals,
      duplicateInputs: duplicateInputCount,
    },
    notes: [...NOTES],
  };
}
