import type { SessionApplicationV1 } from "../applications/sessionApplications";
import { computeCareerDashboard, type CareerDashboard } from "./dashboard";
import { validateCareerContext, type CareerContextV1 } from "./knowledge";
import { validateResearchContract, type ResearchContractV1 } from "./research";

export const CAREER_ANALYTICS_FORMAT = "mays.career-analytics" as const;
export const CAREER_ANALYTICS_SCHEMA_VERSION = 1 as const;

export interface CareerAnalyticsScope {
  asOf: string;
  timezone: string;
  population: "authorized-snapshot";
  synthetic?: boolean;
}

export interface CareerAnalyticsIssue {
  code: string;
  message: string;
}

export class CareerAnalyticsError extends Error {
  readonly issues: CareerAnalyticsIssue[];
  constructor(message: string, issues: CareerAnalyticsIssue[] = []) {
    super(message);
    this.name = "CareerAnalyticsError";
    this.issues = issues;
  }
}

export type CareerRecommendationKind =
  | "application-strategy"
  | "skill-development"
  | "follow-up"
  | "research-question"
  | "career-option";

export interface CareerRecommendationV1 {
  id: string;
  kind: CareerRecommendationKind;
  statement: string;
  basisSourceIds: string[];
  method: string;
  uncertainty: string;
  limitations: string;
  reviewStatus: "proposed";
  userDecision: "pending" | "accepted" | "rejected";
  synthetic: boolean;
}

export interface CareerAnalyticsInput {
  applications: SessionApplicationV1[];
  context: CareerContextV1;
  research?: ResearchContractV1;
  targetSkills?: string[];
  scope: CareerAnalyticsScope;
}

export interface CareerTimelinePoint {
  period: string;
  applications: number;
  responses: number;
  interviews: number;
}

export interface CareerAnalyticsArtifact {
  format: typeof CAREER_ANALYTICS_FORMAT;
  schemaVersion: typeof CAREER_ANALYTICS_SCHEMA_VERSION;
  scope: CareerAnalyticsScope;
  reviewStatus: "pending_user_review";
  dashboard: CareerDashboard;
  timeline: CareerTimelinePoint[];
  feedback: {
    medianDays: number | null;
    known: number;
    unknown: number;
    exclusions: string[];
  };
  activity: { period: string; applications: number }[];
  periods: {
    current: { days: number; applications: number; responses: number; interviews: number };
    previous: { days: number; applications: number; responses: number; interviews: number };
  };
  qualifications: {
    knownFacts: number;
    byCategory: Record<string, number>;
    evidenceStatus: Record<string, number>;
    targets: Array<{ target: string; matchedFactIds: string[]; matched: boolean }>;
  };
  research: {
    present: boolean;
    isolatedDraft: boolean;
    references: number;
    findings: number;
    evidenceStatus: Record<string, number>;
    warnings: string[];
  };
  recommendations: CareerRecommendationV1[];
  warnings: string[];
}

const APPLICATION_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,120}$/;
const DATE_PART_RE = /^\d{4}-\d{2}-\d{2}$/;

function validCalendarDate(value: string): boolean {
  if (!DATE_PART_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function uniqueApplications(applications: SessionApplicationV1[]): SessionApplicationV1[] {
  const unique = new Map<string, SessionApplicationV1>();
  for (const application of applications) {
    const current = unique.get(application.localId);
    if (!current || application.version > current.version || (application.version === current.version && application.updatedAt > current.updatedAt)) {
      unique.set(application.localId, application);
    }
  }
  return [...unique.values()];
}

function inputIssues(input: CareerAnalyticsInput): CareerAnalyticsIssue[] {
  if (!isRecord(input)) return [{ code: "input", message: "Analytics input must be an object." }];
  const issues: CareerAnalyticsIssue[] = [];
  const scope = isRecord(input.scope) ? input.scope : null;
  if (!scope || typeof scope.asOf !== "string" || !validTimestamp(scope.asOf)) {
    issues.push({ code: "date", message: "scope.asOf must be a valid date or ISO timestamp." });
  }
  if (!scope || typeof scope.timezone !== "string" || !scope.timezone.trim()) {
    issues.push({ code: "scope", message: "scope.timezone is required." });
  } else {
    try { new Intl.DateTimeFormat("en-CA", { timeZone: scope.timezone }).format(new Date()); }
    catch { issues.push({ code: "scope", message: "scope.timezone is invalid." }); }
  }
  if (scope && scope.population !== "authorized-snapshot") {
    issues.push({ code: "scope", message: "only authorized-snapshot population is supported." });
  }
  if (input.targetSkills !== undefined && (!Array.isArray(input.targetSkills) || input.targetSkills.some((target) => typeof target !== "string"))) {
    issues.push({ code: "targetSkills", message: "targetSkills must be an array of strings." });
  }
  if (!Array.isArray(input.applications)) issues.push({ code: "structure", message: "applications must be an array." });
  else if (input.applications.some((application) => !isRecord(application) || typeof application.localId !== "string" || !APPLICATION_ID_RE.test(application.localId))) {
    issues.push({ code: "structure", message: "applications contain a null or invalid entry." });
  }
  if (input.applications && Array.isArray(input.applications)) {
    for (const application of input.applications) {
      if (!isRecord(application) || typeof application.localId !== "string") continue;
      if (!isRecord(application.job)) issues.push({ code: "structure", message: `application ${application.localId} has invalid job.` });
      if (typeof application.createdAt !== "string" || !validTimestamp(application.createdAt)) {
        issues.push({ code: "date", message: `application ${application.localId} has invalid createdAt.` });
      }
      if (typeof application.updatedAt !== "string" || !validTimestamp(application.updatedAt)) {
        issues.push({ code: "date", message: `application ${application.localId} has invalid updatedAt.` });
      }
      if (application.applicationDate !== undefined && (typeof application.applicationDate !== "string" || !validTimestamp(application.applicationDate))) {
        issues.push({ code: "date", message: `application ${application.localId} has invalid applicationDate.` });
      }
      if (!Array.isArray(application.statusHistory) || application.statusHistory.some((entry) => !isRecord(entry) || typeof entry.at !== "string" || !validTimestamp(entry.at) || typeof entry.to !== "string")) {
        issues.push({ code: "structure", message: `application ${application.localId} has invalid statusHistory.` });
      }
      if (!Array.isArray(application.history) || application.history.some((entry) => !isRecord(entry) || typeof entry.id !== "string" || (entry.at !== undefined && (typeof entry.at !== "string" || !validTimestamp(entry.at))))) {
        issues.push({ code: "structure", message: `application ${application.localId} has invalid history.` });
      }
      if (application.followUp !== undefined && (!isRecord(application.followUp) || typeof application.followUp.dueOn !== "string")) {
        issues.push({ code: "structure", message: `application ${application.localId} has invalid followUp.` });
      }
    }
  }
  if (!isRecord(input.context)) issues.push({ code: "context", message: "context is required." });
  else {
    const context = input.context as unknown as CareerContextV1;
    if (!Array.isArray(context.sources) || !Array.isArray(context.facts) || !Array.isArray(context.derivedMetrics) ||
      !Array.isArray(context.researchReferences) || !Array.isArray(context.researchFindings) || !Array.isArray(context.recommendations) ||
      !Array.isArray(context.openQuestions)) {
      issues.push({ code: "context", message: "context collections must be arrays." });
    } else {
      try {
        issues.push(...validateCareerContext(context).map((message) => ({ code: "context", message })));
      } catch (error) {
        issues.push({ code: "context", message: error instanceof Error ? error.message : "context validation failed." });
      }
    }
  }
  if (input.research !== undefined) {
    try {
      issues.push(...validateResearchContract(input.research).map((message) => ({ code: "research", message })));
    } catch (error) {
      issues.push({ code: "research", message: error instanceof Error ? error.message : "research validation failed." });
    }
  }
  return issues;
}

function syntheticContext(context: CareerContextV1): boolean {
  return context.sources.some((source) => source.synthetic) || context.facts.some((fact) => fact.synthetic) ||
    context.researchReferences.some((reference) => reference.synthetic) || context.researchFindings.some((finding) => finding.synthetic);
}

function responseCount(application: SessionApplicationV1): number {
  return application.statusHistory.some((entry) => ["feedback", "interview", "offer", "rejected"].includes(entry.to)) ||
    application.history.some((entry) => entry.kind === "feedback" || entry.kind === "interview") ? 1 : 0;
}

function monthInTimezone(value: string, timezone: string): string | null {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return null;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit" }).formatToParts(new Date(parsed));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}`;
}

function buildTimeline(applications: SessionApplicationV1[], timezone: string): CareerTimelinePoint[] {
  const byMonth = new Map<string, CareerTimelinePoint>();
  for (const application of applications) {
    const timestamp = application.applicationDate ?? application.createdAt;
    const period = monthInTimezone(timestamp, timezone);
    if (!period) continue;
    const point = byMonth.get(period) ?? { period, applications: 0, responses: 0, interviews: 0 };
    point.applications += 1;
    point.responses += responseCount(application);
    if (application.status === "interview" || application.history.some((entry) => entry.kind === "interview")) point.interviews += 1;
    byMonth.set(period, point);
  }
  return [...byMonth.values()].sort((a, b) => a.period.localeCompare(b.period));
}

function countInWindow(applications: SessionApplicationV1[], start: number, end: number): { applications: number; responses: number; interviews: number } {
  let count = 0;
  let responses = 0;
  let interviews = 0;
  for (const application of applications) {
    const timestamp = Date.parse(application.applicationDate ?? application.createdAt);
    if (!Number.isFinite(timestamp) || timestamp < start || timestamp >= end) continue;
    count += 1;
    responses += responseCount(application);
    if (application.status === "interview" || application.history.some((entry) => entry.kind === "interview")) interviews += 1;
  }
  return { applications: count, responses, interviews };
}

function validTimestamp(value: unknown): boolean {
  if (typeof value !== "string" || value.length === 0 || value.length > 40 || /\s/.test(value)) return false;
  const datePart = value.slice(0, 10);
  if (!validCalendarDate(datePart)) return false;
  if (value.length === 10) return true;
  const timePart = value.slice(10);
  if (!/^T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(timePart)) return false;
  return Number.isFinite(Date.parse(value));
}

function buildQualifications(context: CareerContextV1, targets: string[]): CareerAnalyticsArtifact["qualifications"] {
  const byCategory: Record<string, number> = {};
  const evidenceStatus: Record<string, number> = {};
  for (const fact of context.facts) {
    byCategory[fact.category] = (byCategory[fact.category] ?? 0) + 1;
    evidenceStatus[fact.evidenceStatus] = (evidenceStatus[fact.evidenceStatus] ?? 0) + 1;
  }
  return {
    knownFacts: context.facts.length,
    byCategory,
    evidenceStatus,
    targets: targets.map((target) => {
      const normalized = target.trim().toLowerCase();
      const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matcher = normalized.length >= 2 ? new RegExp(`\\b${escaped}\\b`, "i") : null;
      const matched = matcher ? context.facts.filter((fact) => matcher.test(fact.statement)) : [];
      return {
        target,
        matchedFactIds: matched.map((fact) => fact.id),
        matched: normalized.length > 0 && matched.length > 0,
      };
    }),
  };
}

function buildResearch(research?: ResearchContractV1): CareerAnalyticsArtifact["research"] {
  if (!research) {
    return { present: false, isolatedDraft: false, references: 0, findings: 0, evidenceStatus: {}, warnings: ["no research contract supplied"] };
  }
  const evidenceStatus: Record<string, number> = { unknown: research.studyResults.length };
  const isolatedDraft = research.kind === "research-draft" || research.reviewStatus !== "accepted";
  const warnings: string[] = ["no trusted scientific verification process; effective evidence is unknown"];
  if (isolatedDraft) warnings.push("research draft is isolated from approved career facts");
  return {
    present: true,
    isolatedDraft,
    references: research.references.length,
    findings: research.studyResults.length,
    evidenceStatus,
    warnings,
  };
}

function recommendation(
  id: string,
  kind: CareerRecommendationKind,
  statement: string,
  basisSourceIds: string[],
  method: string,
  uncertainty: string,
  limitations: string,
  synthetic: boolean,
): CareerRecommendationV1 {
  return {
    id,
    kind,
    statement,
    basisSourceIds,
    method,
    uncertainty,
    limitations,
    reviewStatus: "proposed",
    userDecision: "pending",
    synthetic,
  };
}

function buildRecommendations(
  dashboard: CareerDashboard,
  qualifications: CareerAnalyticsArtifact["qualifications"],
  research: CareerAnalyticsArtifact["research"],
  context: CareerContextV1,
  synthetic: boolean,
): CareerRecommendationV1[] {
  const sourceIds = context.sources.map((source) => source.id);
  const matchedTargets = qualifications.targets.filter((target) => target.matched).length;
  const missingTargets = qualifications.targets.filter((target) => !target.matched).length;
  const recommendations: CareerRecommendationV1[] = [];

  if (dashboard.responseRate.value !== null && dashboard.responseRate.value < 0.5) {
    recommendations.push(recommendation(
      "analytics-response-strategy",
      "application-strategy",
      "Die Rückmeldungsquote liegt unter 50 %; prüfe Bewerbungsunterlagen und Zielrollen, bevor du das Volumen erhöhst.",
      sourceIds,
      "responseRate = responseCount / submittedOrLater; threshold 0.5",
      "Die Quote ist beobachtend, nicht kausal.",
      "Kleine Populationen und unbekannte Rückmeldungen können die Quote verzerren.",
      synthetic,
    ));
  }
  if (missingTargets > 0) {
    recommendations.push(recommendation(
      "analytics-skill-development",
      "skill-development",
      "Für mindestens ein Zielmerkmal liegt noch kein belegter Kontext-Fakt vor; ergänze eine Quelle oder ein Lernartefakt.",
      sourceIds,
      "target match against context facts by statement substring",
      "Die Zielmerkmale sind nutzerdefiniert; fehlende Treffer bedeuten nicht automatisch fehlende Qualifikation.",
      "Keine automatische Profiländerung; Quellenprüfung erforderlich.",
      synthetic,
    ));
  } else if (matchedTargets > 0) {
    recommendations.push(recommendation(
      "analytics-qualification-review",
      "career-option",
      "Belegte Zielmerkmale sind vorhanden; prüfe die Quellen und entscheide, ob sie für eine Positionierung genutzt werden.",
      sourceIds,
      "target match against context facts; evidence status preserved",
      "Treffer sind textbasiert und nicht automatisch gleichwertig mit einer formalen Qualifikation.",
      "Keine automatische Übernahme; Nutzerentscheidung erforderlich.",
      synthetic,
    ));
  }
  if (dashboard.overdueFollowUps.value && dashboard.overdueFollowUps.value > 0) {
    recommendations.push(recommendation(
      "analytics-follow-up",
      "follow-up",
      "Offene überfällige Wiedervorlagen prüfen und mit einer bewussten Entscheidung aktualisieren.",
      sourceIds,
      "overdueFollowUps > 0 from dashboard calendar boundary",
      "Fälligkeit ist kalenderbasiert; keine Aussage über Arbeitgeberverhalten.",
      "Keine automatische Kontaktaufnahme.",
      synthetic,
    ));
  }
  if (research.isolatedDraft) {
    recommendations.push(recommendation(
      "analytics-research-question",
      "research-question",
      "Research-Drafts sind von bestätigten Aussagen isoliert; formuliere vor einer Empfehlung eine reviewbare Forschungsfrage.",
      sourceIds,
      "research draft isolation gate",
      "Evidenzstatus bleibt unknown oder unverified, bis eine nachvollziehbare Bewertung vorliegt.",
      "Keine externe Recherche und keine wissenschaftliche Bestätigung durch Referenzangabe.",
      synthetic,
    ));
  }
  if (recommendations.length === 0) {
    recommendations.push(recommendation(
      "analytics-data-review",
      "research-question",
      "Die Datenlage reicht für keine belastbare Strategieempfehlung; prüfe zunächst Population, Quellen und fehlende Zeiträume.",
      sourceIds,
      "no threshold-based recommendation triggered",
      "Fehlende Daten sind nicht gleich fehlende Aktivität.",
      "Keine automatische Aktion.",
      synthetic,
    ));
  }
  return recommendations;
}

export function validateCareerAnalyticsInput(input: CareerAnalyticsInput): CareerAnalyticsIssue[] {
  return inputIssues(input);
}

export function buildCareerAnalytics(input: CareerAnalyticsInput): CareerAnalyticsArtifact {
  const issues = inputIssues(input);
  if (issues.length > 0) throw new CareerAnalyticsError("Career analytics input is invalid.", issues);
  const applications = uniqueApplications(input.applications);
  const dashboard = computeCareerDashboard(applications, {
    asOf: input.scope.asOf,
    timezone: input.scope.timezone,
    population: input.scope.population,
    synthetic: input.scope.synthetic,
  });
  const timeline = buildTimeline(applications, input.scope.timezone);
  const asOf = Date.parse(input.scope.asOf);
  const current = countInWindow(applications, asOf - 30 * 86_400_000, asOf);
  const previous = countInWindow(applications, asOf - 60 * 86_400_000, asOf - 30 * 86_400_000);
  const qualification = buildQualifications(input.context, input.targetSkills ?? []);
  const research = buildResearch(input.research);
  const synthetic = input.scope.synthetic === true || syntheticContext(input.context) ||
    Boolean(input.research?.references.some((reference) => reference.synthetic)) ||
    Boolean(input.research?.studyResults.some((result) => result.synthetic)) ||
    Boolean(input.research?.interpretations.some((interpretation) => interpretation.synthetic)) ||
    Boolean(input.research?.recommendations.some((recommendation) => recommendation.synthetic));
  const recommendations = buildRecommendations(dashboard, qualification, research, input.context, synthetic);
  const responseDurations = dashboard.medianTimeToFirstResponseDays;
  return {
    format: CAREER_ANALYTICS_FORMAT,
    schemaVersion: CAREER_ANALYTICS_SCHEMA_VERSION,
    scope: input.scope,
    reviewStatus: "pending_user_review",
    dashboard,
    timeline,
    feedback: {
      medianDays: responseDurations.value,
      known: responseDurations.denominator ?? 0,
      unknown: Math.max(0, applications.length - (responseDurations.denominator ?? 0)),
      exclusions: responseDurations.exclusions,
    },
    activity: timeline.map((point) => ({ period: point.period, applications: point.applications })),
    periods: { current: { days: 30, ...current }, previous: { days: 30, ...previous } },
    qualifications: qualification,
    research,
    recommendations,
    warnings: [
      ...(dashboard.responseRate.value === null ? ["no response-rate denominator"] : []),
      ...research.warnings,
    ],
  };
}

/** MOCEF-compatible structured artifact; no secrets, locators or raw CV data. */
export function toCareerAnalyticsExchangeArtifact(artifact: CareerAnalyticsArtifact): CareerAnalyticsArtifact {
  return JSON.parse(JSON.stringify({
    ...artifact,
    reviewStatus: "pending_user_review",
    recommendations: artifact.recommendations.map((recommendation) => ({ ...recommendation, reviewStatus: "proposed", userDecision: "pending" })),
  })) as CareerAnalyticsArtifact;
}

export function formatCareerAnalyticsArtifact(artifact: CareerAnalyticsArtifact): string {
  return JSON.stringify(toCareerAnalyticsExchangeArtifact(artifact), null, 2);
}
