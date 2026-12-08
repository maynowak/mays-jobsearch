import type { SessionApplicationV1 } from "../applications/sessionApplications";

export type PlanningItemKind = "deadline" | "followUp" | "interview";
export type PlanningPriority = "low" | "medium" | "high";

export interface PlanningDeadlineV1 {
  applicationId: string;
  dueOn: string;
  reviewed: boolean;
  source?: string;
}

export interface PlanningItemV1 {
  id: string;
  applicationId: string;
  kind: PlanningItemKind;
  dueOn: string;
  title: string;
  priority: PlanningPriority;
  overdue: boolean;
  status: "open" | "completed" | "cancelled";
  source: "application" | "planning-extension";
}

export interface CareerPlanningV1 {
  asOf: string;
  timezone: string;
  items: PlanningItemV1[];
  counts: {
    deadlines: number;
    followUps: number;
    interviews: number;
    overdue: number;
    next7Days: number;
  };
  warnings: string[];
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseDate(value: string): number {
  if (!DATE_RE.test(value)) throw new Error(`invalid planning date: ${value}`);
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    throw new Error(`invalid planning date: ${value}`);
  }
  return timestamp;
}

function priorityFor(due: number, today: number): PlanningPriority {
  const days = Math.floor((due - today) / 86_400_000);
  if (days < 0 || days <= 3) return "high";
  if (days <= 14) return "medium";
  return "low";
}

export function buildCareerPlanning(
  applications: SessionApplicationV1[],
  deadlines: PlanningDeadlineV1[],
  options: { asOf?: string; timezone?: string } = {},
): CareerPlanningV1 {
  const asOf = options.asOf ?? new Date().toISOString().slice(0, 10);
  const today = parseDate(asOf.slice(0, 10));
  const byId = new Map(applications.map((application) => [application.localId, application]));
  const warnings: string[] = [];
  const items: PlanningItemV1[] = [];

  for (const deadline of deadlines) {
    const application = byId.get(deadline.applicationId);
    if (!application) {
      warnings.push(`deadline target missing: ${deadline.applicationId}`);
      continue;
    }
    if (!deadline.reviewed) {
      warnings.push(`unreviewed deadline skipped: ${deadline.applicationId}`);
      continue;
    }
    let due: number;
    try { due = parseDate(deadline.dueOn); } catch { warnings.push(`invalid deadline skipped: ${deadline.applicationId}`); continue; }
    items.push({
      id: `deadline:${deadline.applicationId}`,
      applicationId: deadline.applicationId,
      kind: "deadline",
      dueOn: deadline.dueOn,
      title: application.job.title,
      priority: priorityFor(due, today),
      overdue: due < today,
      status: "open",
      source: "planning-extension",
    });
  }

  for (const application of applications) {
    if (application.followUp?.status === "open") {
      let due: number;
      try { due = parseDate(application.followUp.dueOn); } catch { warnings.push(`invalid follow-up skipped: ${application.localId}`); continue; }
      items.push({
        id: `followUp:${application.localId}`,
        applicationId: application.localId,
        kind: "followUp",
        dueOn: application.followUp.dueOn,
        title: application.job.title,
        priority: priorityFor(due, today),
        overdue: due < today,
        status: "open",
        source: "application",
      });
    }
    for (const entry of application.history) {
      if (entry.kind !== "interview") continue;
      const date = entry.scheduledAt.slice(0, 10);
      let due: number;
      try { due = parseDate(date); } catch { warnings.push(`invalid interview skipped: ${application.localId}`); continue; }
      items.push({
        id: `interview:${application.localId}:${entry.id}`,
        applicationId: application.localId,
        kind: "interview",
        dueOn: date,
        title: application.job.title,
        priority: priorityFor(due, today),
        overdue: due < today,
        status: "open",
        source: "application",
      });
    }
  }

  items.sort((a, b) => {
    const byDate = a.dueOn.localeCompare(b.dueOn);
    if (byDate !== 0) return byDate;
    const rank = { high: 0, medium: 1, low: 2 } as const;
    return rank[a.priority] - rank[b.priority] || a.kind.localeCompare(b.kind);
  });

  return {
    asOf,
    timezone: options.timezone ?? "Europe/Berlin",
    items,
    counts: {
      deadlines: items.filter((item) => item.kind === "deadline").length,
      followUps: items.filter((item) => item.kind === "followUp").length,
      interviews: items.filter((item) => item.kind === "interview").length,
      overdue: items.filter((item) => item.overdue).length,
      next7Days: items.filter((item) => {
        const due = parseDate(item.dueOn);
        return due >= today && due < today + 7 * 86_400_000;
      }).length,
    },
    warnings,
  };
}
