import { describe, expect, it } from "vitest";
import type { SessionApplicationV1 } from "../applications/sessionApplications";
import { computeCareerDashboard } from "./dashboard";

const scope = { asOf: "2026-12-08T12:00:00Z", timezone: "Europe/Berlin", population: "authorized-snapshot" as const };

function app(id: string, overrides: Partial<SessionApplicationV1> = {}): SessionApplicationV1 {
  return {
    schemaVersion: 1,
    localId: id,
    job: { jobId: `job-${id}`, title: `Job ${id}`, companyName: "Synthetic", location: ["Berlin"], source: ["manual"], jobOrigin: "manual" },
    documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    status: "submitted",
    statusHistory: [],
    history: [],
    version: 1,
    ...overrides,
  };
}

describe("career dashboard metrics", () => {
  it("deduplicates applications by id", () => {
    const result = computeCareerDashboard([app("1"), app("1")], scope);
    expect(result.totalApplications.value).toBe(1);
  });

  it("returns N/A for zero denominators", () => {
    const result = computeCareerDashboard([app("1", { status: "draft" })], scope);
    expect(result.responseRate.value).toBeNull();
    expect(result.offerRate.value).toBeNull();
  });

  it("separates active and draft applications", () => {
    const result = computeCareerDashboard([app("1"), app("2", { status: "draft" }), app("3", { status: "rejected" })], scope);
    expect(result.activeApplications.value).toBe(1);
    expect(result.drafts.value).toBe(1);
    expect(result.rejectionCount.value).toBe(1);
  });

  it("computes response and interview rates with the submitted-or-later denominator", () => {
    const result = computeCareerDashboard([
      app("1", { status: "interview" }),
      app("2", { status: "submitted" }),
      app("3", { status: "withdrawn" }),
    ], scope);
    expect(result.responseRate.numerator).toBe(1);
    expect(result.responseRate.denominator).toBe(2);
    expect(result.interviewRate.value).toBe(0.5);
  });

  it("counts overdue and next-seven-day follow-ups separately", () => {
    const result = computeCareerDashboard([
      app("1", { followUp: { dueOn: "2026-12-07", status: "open" } }),
      app("2", { followUp: { dueOn: "2026-12-10", status: "open" } }),
      app("3", { followUp: { dueOn: "2026-12-01", status: "completed" } }),
    ], scope);
    expect(result.overdueFollowUps.value).toBe(1);
    expect(result.followUpsNext7Days.value).toBe(1);
  });

  it("counts interview appointments in separate windows", () => {
    const result = computeCareerDashboard([
      app("1", { history: [{ kind: "interview", id: "i1", at: "2026-12-01T00:00:00Z", scheduledAt: "2026-12-10T10:00:00Z" }] }),
      app("2", { history: [{ kind: "interview", id: "i2", at: "2026-12-01T00:00:00Z", scheduledAt: "2027-01-01T10:00:00Z" }] }),
    ], scope);
    expect(result.upcomingInterviews7.value).toBe(1);
    expect(result.upcomingInterviews30.value).toBe(2);
  });

  it("flags stale drafts after 14 days", () => {
    const result = computeCareerDashboard([app("1", { status: "draft", updatedAt: "2026-11-01T00:00:00Z" })], scope);
    expect(result.staleDrafts.value).toBe(1);
  });

  it("groups source and channel without claiming quality", () => {
    const result = computeCareerDashboard([
      app("1", { job: { ...app("1").job, source: ["manual"] }, applicationChannel: "online" }),
      app("2", { applicationChannel: "email" }),
    ], scope);
    expect(result.sourceDistribution.manual).toBe(2);
    expect(result.channelDistribution.online).toBe(1);
    expect(result.channelDistribution.email).toBe(1);
  });

  it("requires two timestamps for median response time", () => {
    const result = computeCareerDashboard([app("1")], scope);
    expect(result.medianTimeToFirstResponseDays.value).toBeNull();
    expect(result.medianTimeToFirstResponseDays.exclusions).toContain("requires at least two known response timestamps");
  });
  it("uses the reporting timezone for calendar boundaries", () => {
    const result = computeCareerDashboard([
      app("1", { followUp: { dueOn: "2026-12-08", status: "open" } }),
    ], { asOf: "2026-12-08T23:30:00Z", timezone: "Europe/Berlin", population: "authorized-snapshot" });
    expect(result.overdueFollowUps.value).toBe(1);
    expect(result.followUpsNext7Days.value).toBe(0);
  });

  it("does not count withdrawn response history in the response numerator", () => {
    const result = computeCareerDashboard([
      app("1", { status: "submitted" }),
      app("2", { status: "withdrawn", history: [{ kind: "feedback", id: "f1", at: "2026-12-01T00:00:00Z", text: "response" }] }),
    ], scope);
    expect(result.responseRate.value).toBe(0);
  });

  it("keeps the highest version for duplicate ids", () => {
    const result = computeCareerDashboard([
      app("1", { version: 1, status: "draft" }),
      app("1", { version: 2, status: "submitted" }),
    ], scope);
    expect(result.totalApplications.value).toBe(1);
    expect(result.activeApplications.value).toBe(1);
  });
  it("keeps an interview later today in the upcoming window", () => {
    const result = computeCareerDashboard([
      app("1", { history: [{ kind: "interview", id: "i1", at: "2026-12-08T08:00:00Z", scheduledAt: "2026-12-08T18:00:00Z" }] }),
    ], { asOf: "2026-12-08T12:00:00Z", timezone: "Europe/Berlin", population: "authorized-snapshot" });
    expect(result.upcomingInterviews7.value).toBe(1);
  });
});
