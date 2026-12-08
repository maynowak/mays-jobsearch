import { describe, expect, it } from "vitest";
import type { SessionApplicationV1 } from "../applications/sessionApplications";
import { buildCareerPlanning } from "./planning";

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

describe("career planning", () => {
  it("keeps deadlines, follow-ups and interviews separate", () => {
    const result = buildCareerPlanning([
      app("1", {
        followUp: { dueOn: "2026-12-09", status: "open" },
        history: [{ kind: "interview", id: "i1", at: "2026-12-01T00:00:00Z", scheduledAt: "2026-12-10T10:00:00Z" }],
      }),
    ], [{ applicationId: "1", dueOn: "2026-12-12", reviewed: true }], { asOf: "2026-12-08" });
    expect(result.counts).toMatchObject({ deadlines: 1, followUps: 1, interviews: 1 });
    expect(result.items.map((item) => item.kind).sort()).toEqual(["deadline", "followUp", "interview"]);
  });

  it("skips unreviewed deadlines", () => {
    const result = buildCareerPlanning([app("1")], [{ applicationId: "1", dueOn: "2026-12-12", reviewed: false }], { asOf: "2026-12-08" });
    expect(result.counts.deadlines).toBe(0);
    expect(result.warnings.join(" ")).toMatch(/unreviewed/);
  });

  it("reports missing deadline targets", () => {
    const result = buildCareerPlanning([], [{ applicationId: "missing", dueOn: "2026-12-12", reviewed: true }], { asOf: "2026-12-08" });
    expect(result.warnings.join(" ")).toMatch(/target missing/);
  });

  it("marks overdue items high priority", () => {
    const result = buildCareerPlanning([app("1", { followUp: { dueOn: "2026-12-01", status: "open" } })], [], { asOf: "2026-12-08" });
    expect(result.items[0]).toMatchObject({ overdue: true, priority: "high" });
  });

  it("counts next seven days only", () => {
    const result = buildCareerPlanning([
      app("1", { followUp: { dueOn: "2026-12-10", status: "open" } }),
      app("2", { followUp: { dueOn: "2026-12-20", status: "open" } }),
    ], [], { asOf: "2026-12-08" });
    expect(result.counts.next7Days).toBe(1);
  });

  it("sorts by date then priority", () => {
    const result = buildCareerPlanning([
      app("1", { followUp: { dueOn: "2026-12-10", status: "open" } }),
      app("2", { followUp: { dueOn: "2026-12-09", status: "open" } }),
    ], [], { asOf: "2026-12-08" });
    expect(result.items.map((item) => item.dueOn)).toEqual(["2026-12-09", "2026-12-10"]);
  });

  it("rejects invalid calendar dates", () => {
    const result = buildCareerPlanning([app("1", { followUp: { dueOn: "2026-02-30", status: "open" } })], [], { asOf: "2026-12-08" });
    expect(result.items).toHaveLength(0);
    expect(result.warnings.join(" ")).toMatch(/invalid follow-up/);
  });

  it("does not create external calendar actions", () => {
    const result = buildCareerPlanning([app("1", { followUp: { dueOn: "2026-12-09", status: "open" } })], [], { asOf: "2026-12-08" });
    expect(result.items[0].status).toBe("open");
    expect(result.items[0].source).toBe("application");
  });
  it("uses the reporting timezone at the day boundary", () => {
    const result = buildCareerPlanning([
      app("1", { followUp: { dueOn: "2026-12-08", status: "open" } }),
    ], [], { asOf: "2026-12-08T23:30:00Z", timezone: "Europe/Berlin" });
    expect(result.items[0].overdue).toBe(true);
  });

  it("converts interview timestamps to the reporting timezone", () => {
    const result = buildCareerPlanning([
      app("1", { history: [{ kind: "interview", id: "i1", at: "2026-12-01T00:00:00Z", scheduledAt: "2026-12-08T23:30:00Z" }] }),
    ], [], { asOf: "2026-12-08", timezone: "Europe/Berlin" });
    expect(result.items[0].dueOn).toBe("2026-12-09");
  });
  it("does not mark past interviews as overdue", () => {
    const result = buildCareerPlanning([
      app("1", { history: [{ kind: "interview", id: "i1", at: "2026-12-01T00:00:00Z", scheduledAt: "2026-12-01T10:00:00Z" }] }),
    ], [], { asOf: "2026-12-08" });
    expect(result.items[0].overdue).toBe(false);
    expect(result.counts.overdue).toBe(0);
  });

  it("skips malformed interview timestamps", () => {
    const result = buildCareerPlanning([
      app("1", { history: [{ kind: "interview", id: "i1", at: "2026-12-01T00:00:00Z", scheduledAt: "not-a-date" }] }),
    ], [], { asOf: "2026-12-08" });
    expect(result.items).toHaveLength(0);
    expect(result.warnings.join(" ")).toMatch(/invalid interview/);
  });
});
