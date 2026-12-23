import { describe, expect, it } from "vitest";
import type { ApplicationStatus } from "../applications/contractTypes";
import type { SessionApplicationV1 } from "../applications/sessionApplications";
import { createCareerContext, type CareerContextV1 } from "./knowledge";
import {
  buildCareerDashboardChartData,
  type CareerDashboardBucket,
  type CareerDashboardTimeframe,
} from "./dashboardAnalytics";
import type { CareerDashboardScope } from "./dashboard";

const SCOPE: CareerDashboardScope = {
  asOf: "2026-12-15",
  timezone: "Europe/Berlin",
  population: "authorized-snapshot",
  synthetic: true,
};

const STATUS_ORDER: readonly ApplicationStatus[] = [
  "draft",
  "submitted",
  "feedback",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
];

function syntheticApp(
  overrides: Partial<SessionApplicationV1> & { localId: string },
): SessionApplicationV1 {
  const { localId, job, ...rest } = overrides;
  return {
    schemaVersion: 1,
    localId,
    job: {
      jobId: `synthetic-job-${localId}`,
      title: `Synthetic Role ${localId}`,
      companyName: `Synthetic Company ${localId}`,
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
      ...job,
    },
    documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    applicationDate: "2026-01-01T00:00:00Z",
    status: "submitted",
    statusHistory: [],
    history: [],
    version: 1,
    ...rest,
  };
}

function syntheticContext(
  recommendations: ReadonlyArray<{ id: string; status: "proposed" | "accepted" | "rejected" }>,
): CareerContextV1 {
  const context = createCareerContext({
    documentId: "synthetic-career-context",
    language: "de",
    asOf: "2026-12-15",
  });
  return {
    ...context,
    recommendations: recommendations.map((entry) => ({
      id: entry.id,
      statement: `Synthetic recommendation ${entry.id}`,
      sourceIds: ["synthetic-source-1"],
      status: entry.status,
      synthetic: true,
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* Concrete fixture A: 36 confirmed applications across all 7 statuses        */
/*   3 draft, 7 submitted, 4 feedback, 5 interview, 2 offer,                  */
/*   13 rejected, 2 withdrawn                                                 */
/*   3 unknown application dates (missing / invalid / impossible),            */
/*   4 unknown sources.                                                       */
/* -------------------------------------------------------------------------- */

const FIXTURE_STATUSES: readonly ApplicationStatus[] = [
  ...Array.from({ length: 3 }, () => "draft" as const),
  ...Array.from({ length: 7 }, () => "submitted" as const),
  ...Array.from({ length: 4 }, () => "feedback" as const),
  ...Array.from({ length: 5 }, () => "interview" as const),
  ...Array.from({ length: 2 }, () => "offer" as const),
  ...Array.from({ length: 13 }, () => "rejected" as const),
  ...Array.from({ length: 2 }, () => "withdrawn" as const),
];

const FIXTURE_UNKNOWN_DATE_IDS = new Set([2, 12, 30]);
const FIXTURE_UNKNOWN_SOURCE_IDS = new Set([0, 10, 22, 34]);

const FIXTURE_DATES: Readonly<Record<number, string>> = {
  0: "2026-01-10",
  1: "2026-01-20",
  3: "2026-02-05",
  4: "2026-02-14",
  5: "2026-03-01",
  6: "2026-03-15",
  7: "2026-03-28",
  8: "2026-04-02",
  9: "2026-04-18",
  10: "2026-05-09",
  11: "2026-05-21",
  13: "2026-06-03",
  14: "2026-06-17",
  15: "2026-07-01",
  16: "2026-07-12",
  17: "2026-08-04",
  18: "2026-08-19",
  19: "2026-09-02",
  20: "2026-09-16",
  21: "2026-09-30",
  22: "2026-10-05",
  23: "2026-10-11",
  24: "2026-10-22",
  25: "2026-11-01",
  26: "2026-11-07",
  27: "2026-11-18",
  28: "2026-11-29",
  29: "2026-12-01",
  31: "2026-12-05",
  32: "2026-12-09",
  33: "2026-12-12",
  34: "2026-12-14",
  35: "2026-12-15",
};

const FIXTURE_DATE_OVERRIDES: Readonly<Record<number, { applicationDate?: string }>> = {
  // 2: missing applicationDate entirely (explicit undefined overrides the template)
  2: { applicationDate: undefined },
  12: { applicationDate: "not-a-date" },
  30: { applicationDate: "2026-02-30" },
};

function fixtureSource(index: number): string[] {
  if (FIXTURE_UNKNOWN_SOURCE_IDS.has(index)) return [];
  const mod = index % 3;
  if (mod === 0) return ["manual"];
  if (mod === 1) return ["arbeitnow"];
  return ["arbeitsagentur"];
}

function buildFixtureApplications(): SessionApplicationV1[] {
  return Array.from({ length: 36 }, (_, index) => {
    const unknownDate = FIXTURE_UNKNOWN_DATE_IDS.has(index);
    const date = FIXTURE_DATES[index];
    const overrides: Partial<SessionApplicationV1> & { localId: string } = {
      localId: `synthetic-app-${String(index).padStart(2, "0")}`,
      status: FIXTURE_STATUSES[index],
      version: 1,
      createdAt: unknownDate ? "2026-12-14T10:00:00Z" : "2026-01-01T00:00:00Z",
      updatedAt: "2026-12-14T11:00:00Z",
      job: {
        jobId: `synthetic-job-${index}`,
        title: `Synthetic Role ${index}`,
        companyName: `Synthetic Company ${index}`,
        location: ["Berlin"],
        source: fixtureSource(index),
        jobOrigin: "manual",
      },
      ...(unknownDate
        ? FIXTURE_DATE_OVERRIDES[index]
        : { applicationDate: `${date}T00:00:00Z` }),
    };
    return syntheticApp(overrides);
  });
}

function buildFixtureContext(): CareerContextV1 {
  return syntheticContext([
    { id: "synthetic-rec-1", status: "accepted" },
    { id: "synthetic-rec-2", status: "accepted" },
    { id: "synthetic-rec-3", status: "accepted" },
    { id: "synthetic-rec-4", status: "proposed" },
    { id: "synthetic-rec-5", status: "proposed" },
    { id: "synthetic-rec-6", status: "rejected" },
  ]);
}

describe("career dashboard analytics — dedup", () => {
  it("keeps the highest version even when an older version has a newer updatedAt", () => {
    const raw: SessionApplicationV1[] = [
      syntheticApp({
        localId: "dup-version",
        version: 1,
        updatedAt: "2026-12-09T00:00:00Z",
        status: "draft",
        applicationDate: "2026-01-01T00:00:00Z",
        job: { jobId: "j1", title: "T1", companyName: "C1", location: ["Berlin"], source: ["arbeitnow"] },
      }),
      syntheticApp({
        localId: "dup-version",
        version: 2,
        updatedAt: "2026-02-01T00:00:00Z",
        status: "submitted",
        applicationDate: "2026-02-02T00:00:00Z",
        job: { jobId: "j2", title: "T2", companyName: "C2", location: ["Berlin"], source: ["manual"] },
      }),
    ];
    const result = buildCareerDashboardChartData({ applications: raw, scope: SCOPE });
    expect(result.confirmedApplications).toBe(1);
    expect(result.filteredApplications).toBe(1);
    expect(result.duplicateInputCount).toBe(1);
    expect(result.dataQuality.duplicateInputs).toBe(1);
    expect(result.statusDistribution.find((entry) => entry.status === "submitted")?.count).toBe(1);
    expect(result.timeline.map((entry) => [entry.key, entry.applications])).toEqual([["2026-02", 1]]);
    expect(result.sources.map((entry) => [entry.id, entry.count])).toEqual([["manual", 1]]);
  });

  it("keeps the latest updatedAt when versions are equal", () => {
    const raw: SessionApplicationV1[] = [
      syntheticApp({
        localId: "dup-updated",
        version: 3,
        updatedAt: "2026-01-05T00:00:00Z",
        status: "draft",
        applicationDate: "2026-01-05T00:00:00Z",
      }),
      syntheticApp({
        localId: "dup-updated",
        version: 3,
        updatedAt: "2026-06-05T00:00:00Z",
        status: "interview",
        applicationDate: "2026-06-06T00:00:00Z",
      }),
    ];
    const result = buildCareerDashboardChartData({ applications: raw, scope: SCOPE });
    expect(result.confirmedApplications).toBe(1);
    expect(result.duplicateInputCount).toBe(1);
    expect(result.statusDistribution.find((entry) => entry.status === "interview")?.count).toBe(1);
    expect(result.statusDistribution.find((entry) => entry.status === "draft")?.count).toBe(0);
    expect(result.timeline.map((entry) => entry.key)).toEqual(["2026-06"]);
  });

  it("counts every dropped duplicate input (triple record = 2 duplicates)", () => {
    const raw: SessionApplicationV1[] = [
      syntheticApp({ localId: "triple", version: 1, status: "draft" }),
      syntheticApp({ localId: "triple", version: 2, status: "submitted" }),
      syntheticApp({ localId: "triple", version: 3, status: "offer" }),
      syntheticApp({ localId: "unique", version: 1, status: "rejected" }),
    ];
    const result = buildCareerDashboardChartData({ applications: raw, scope: SCOPE });
    expect(result.confirmedApplications).toBe(2);
    expect(result.duplicateInputCount).toBe(2);
    expect(result.dataQuality.duplicateInputs).toBe(2);
    expect(result.statusDistribution.reduce((sum, entry) => sum + entry.count, 0)).toBe(2);
  });
});

describe("career dashboard analytics — fixture A (36 confirmed) and empty stock", () => {
  it("fixture is synthetic-only (synthetic scope flag, synthetic names, fixed dates)", () => {
    const applications = buildFixtureApplications();
    const context = buildFixtureContext();
    expect(SCOPE.synthetic).toBe(true);
    expect(applications).toHaveLength(36);
    expect(applications.every((application) => application.localId.startsWith("synthetic-"))).toBe(true);
    expect(applications.every((application) => application.job.companyName.startsWith("Synthetic"))).toBe(true);
    expect(applications.every((application) => application.job.title.startsWith("Synthetic"))).toBe(true);
    expect(context.documentId).toBe("synthetic-career-context");
    expect(context.recommendations.every((recommendation) => recommendation.synthetic)).toBe(true);
    expect(new Set(applications.map((application) => application.localId)).size).toBe(36);
  });

  it("derives exact status distribution, unknown dates, unknown sources and opportunities", () => {
    const result = buildCareerDashboardChartData({
      applications: buildFixtureApplications(),
      context: buildFixtureContext(),
      scope: SCOPE,
    });

    expect(result.scope).toEqual(SCOPE);
    expect(result.timeframe).toBe("all");
    expect(result.bucket).toBe("month");
    expect(result.confirmedApplications).toBe(36);
    expect(result.filteredApplications).toBe(36);
    expect(result.duplicateInputCount).toBe(0);
    expect(result.unknownDateApplications).toBe(3);
    expect(result.unknownSourceApplications).toBe(4);

    expect(result.statusDistribution.map((entry) => entry.status)).toEqual(STATUS_ORDER);
    expect(
      result.statusDistribution.map((entry) => [entry.status, entry.count]),
    ).toEqual([
      ["draft", 3],
      ["submitted", 7],
      ["feedback", 4],
      ["interview", 5],
      ["offer", 2],
      ["rejected", 13],
      ["withdrawn", 2],
    ]);
    expect(result.statusDistribution.map((entry) => entry.share)).toEqual([
      3 / 36,
      7 / 36,
      4 / 36,
      5 / 36,
      2 / 36,
      13 / 36,
      2 / 36,
    ]);
    expect(result.statusDistribution.reduce((sum, entry) => sum + entry.count, 0)).toBe(
      result.filteredApplications,
    );

    expect(result.sources.map((entry) => [entry.id, entry.count])).toEqual([
      ["arbeitsagentur", 12],
      ["manual", 11],
      ["arbeitnow", 9],
    ]);
    expect(result.sources.map((entry) => entry.share)).toEqual([12 / 36, 11 / 36, 9 / 36]);
    const knownSourceSum = result.sources.reduce((sum, entry) => sum + entry.count, 0);
    expect(knownSourceSum).toBe(32);
    expect(knownSourceSum + result.unknownSourceApplications).toBe(result.filteredApplications);

    expect(result.opportunities.count).toBe(3);
    expect(result.opportunities.source).toBe("career-context-accepted-recommendations");
    expect(result.opportunities.note).toContain("Merkliste");
    expect(result.unconfirmedProposals).toBe(2);

    expect(result.dataQuality).toEqual({
      confirmedApplications: 36,
      unknownDates: 3,
      unknownSources: 4,
      unconfirmedProposals: 2,
      duplicateInputs: 0,
    });
    expect(result.notes).toHaveLength(5);
    expect(result.notes.join(" ")).toContain("createdAt");
  });

  it("never falls back to createdAt for unknown dates and invents no empty buckets", () => {
    // All three unknown-date applications have createdAt on 2026-12-14; if the
    // selector fell back to createdAt, December would be 9 instead of 6 and the
    // timeline total would be 36 instead of 33.
    const result = buildCareerDashboardChartData({
      applications: buildFixtureApplications(),
      scope: SCOPE,
    });
    expect(result.timeline.map((entry) => [entry.key, entry.applications])).toEqual([
      ["2026-01", 2],
      ["2026-02", 2],
      ["2026-03", 3],
      ["2026-04", 2],
      ["2026-05", 2],
      ["2026-06", 2],
      ["2026-07", 2],
      ["2026-08", 2],
      ["2026-09", 3],
      ["2026-10", 3],
      ["2026-11", 4],
      ["2026-12", 6],
    ]);
    expect(result.timeline.reduce((sum, entry) => sum + entry.applications, 0)).toBe(33);
    expect(result.timeline.reduce((sum, entry) => sum + entry.applications, 0)).toBe(
      result.filteredApplications - result.unknownDateApplications,
    );
    expect(result.timeline[result.timeline.length - 1].cumulative).toBe(33);
    expect(result.timeline.map((entry) => entry.share)).toEqual([
      2 / 33,
      2 / 33,
      3 / 33,
      2 / 33,
      2 / 33,
      2 / 33,
      2 / 33,
      2 / 33,
      3 / 33,
      3 / 33,
      4 / 33,
      6 / 33,
    ]);
  });

  it("handles empty stock honestly: shares are null, timelines/sources empty, opportunities zero", () => {
    const result = buildCareerDashboardChartData({ applications: [], scope: SCOPE });
    expect(result.confirmedApplications).toBe(0);
    expect(result.filteredApplications).toBe(0);
    expect(result.unknownDateApplications).toBe(0);
    expect(result.duplicateInputCount).toBe(0);
    expect(result.statusDistribution.map((entry) => entry.status)).toEqual(STATUS_ORDER);
    expect(result.statusDistribution.every((entry) => entry.count === 0)).toBe(true);
    expect(result.statusDistribution.every((entry) => entry.share === null)).toBe(true);
    expect(result.timeline).toEqual([]);
    expect(result.sources).toEqual([]);
    expect(result.unknownSourceApplications).toBe(0);
    expect(result.opportunities.count).toBe(0);
    expect(result.unconfirmedProposals).toBe(0);
    expect(result.dataQuality).toEqual({
      confirmedApplications: 0,
      unknownDates: 0,
      unknownSources: 0,
      unconfirmedProposals: 0,
      duplicateInputs: 0,
    });
  });
});

describe("career dashboard analytics — timeframe filtering", () => {
  const boundaryScope: CareerDashboardScope = {
    asOf: "2026-06-15",
    timezone: "Europe/Berlin",
    population: "authorized-snapshot",
    synthetic: true,
  };

  function boundaryApplications(): SessionApplicationV1[] {
    return [
      syntheticApp({
        localId: "within-30d-start",
        applicationDate: "2026-05-16",
        status: "submitted",
        job: { jobId: "j1", title: "T", companyName: "C", location: ["Berlin"], source: ["manual"] },
      }),
      syntheticApp({
        localId: "before-30d",
        applicationDate: "2026-05-15",
        status: "draft",
        job: { jobId: "j2", title: "T", companyName: "C", location: ["Berlin"], source: ["manual"] },
      }),
      syntheticApp({
        localId: "within-90d-start",
        applicationDate: "2026-03-17",
        status: "interview",
        job: { jobId: "j3", title: "T", companyName: "C", location: ["Berlin"], source: ["arbeitnow"] },
      }),
      syntheticApp({
        localId: "before-90d",
        applicationDate: "2026-03-16",
        status: "rejected",
        job: { jobId: "j4", title: "T", companyName: "C", location: ["Berlin"], source: ["arbeitnow"] },
      }),
      syntheticApp({
        localId: "within-12m-start",
        applicationDate: "2025-06-15",
        status: "offer",
        job: { jobId: "j5", title: "T", companyName: "C", location: ["Berlin"], source: ["stepstone"] },
      }),
      syntheticApp({
        localId: "before-12m",
        applicationDate: "2025-06-14",
        status: "withdrawn",
        job: { jobId: "j6", title: "T", companyName: "C", location: ["Berlin"], source: ["stepstone"] },
      }),
      syntheticApp({
        localId: "at-as-of",
        applicationDate: "2026-06-15",
        status: "submitted",
        job: { jobId: "j7", title: "T", companyName: "C", location: ["Berlin"], source: ["manual"] },
      }),
      syntheticApp({
        localId: "unknown-date",
        applicationDate: "invalid-date",
        createdAt: "2026-06-14T10:00:00Z",
        status: "feedback",
        job: { jobId: "j8", title: "T", companyName: "C", location: ["Berlin"], source: [] },
      }),
    ];
  }

  it("applies inclusive start/end boundaries for 30d, 90d, 12m and all", () => {
    const applications = boundaryApplications();
    const expected: Record<CareerDashboardTimeframe, number> = {
      "30d": 2, // 2026-05-16 (inclusive start) and 2026-06-15 (inclusive end)
      "90d": 4, // + 2026-03-17 and 2026-05-15
      "12m": 6, // + 2025-06-15 (inclusive) and 2026-03-16
      all: 8, // + 2025-06-14 and the unknown-date entry
    };
    for (const timeframe of ["30d", "90d", "12m", "all"] as const) {
      const result = buildCareerDashboardChartData({
        applications,
        scope: boundaryScope,
        timeframe,
      });
      expect(result.timeframe).toBe(timeframe);
      expect(result.confirmedApplications).toBe(8);
      expect(result.filteredApplications).toBe(expected[timeframe]);
      expect(result.unknownDateApplications).toBe(1);
      expect(
        result.statusDistribution.reduce((sum, entry) => sum + entry.count, 0),
      ).toBe(result.filteredApplications);
      expect(
        result.sources.reduce((sum, entry) => sum + entry.count, 0) +
          result.unknownSourceApplications,
      ).toBe(result.filteredApplications);
    }
  });

  it("keeps unknown dates separate in every timeframe and excludes them from bounded filtered stock", () => {
    const applications = boundaryApplications();
    for (const timeframe of ["30d", "90d", "12m", "all"] as const) {
      const result = buildCareerDashboardChartData({
        applications,
        scope: boundaryScope,
        timeframe,
      });
      expect(result.unknownDateApplications).toBe(1);
      // No timeline entry may be derived from the unknown date or createdAt.
      const timelineTotal = result.timeline.reduce((sum, entry) => sum + entry.applications, 0);
      if (timeframe === "all") {
        expect(timelineTotal).toBe(7);
        expect(result.filteredApplications).toBe(8);
      } else {
        expect(timelineTotal).toBe(result.filteredApplications);
      }
    }
  });

  it("uses consistent status/source shares for the 90d window", () => {
    const result = buildCareerDashboardChartData({
      applications: boundaryApplications(),
      scope: boundaryScope,
      timeframe: "90d",
    });
    expect(result.filteredApplications).toBe(4);
    expect(result.statusDistribution.map((entry) => [entry.status, entry.count, entry.share])).toEqual([
      ["draft", 1, 1 / 4],
      ["submitted", 2, 2 / 4],
      ["feedback", 0, 0],
      ["interview", 1, 1 / 4],
      ["offer", 0, 0],
      ["rejected", 0, 0],
      ["withdrawn", 0, 0],
    ]);
  });

  it("uses status/source denominator filteredApplications and timeline denominator known-date filtered stock", () => {
    const result = buildCareerDashboardChartData({
      applications: boundaryApplications(),
      scope: boundaryScope,
      timeframe: "all",
    });
    expect(result.filteredApplications).toBe(8);
    expect(result.statusDistribution.find((entry) => entry.status === "submitted")?.share).toBe(2 / 8);
    expect(result.sources.map((entry) => [entry.id, entry.count, entry.share])).toEqual([
      ["manual", 3, 3 / 8],
      ["arbeitnow", 2, 2 / 8],
      ["stepstone", 2, 2 / 8],
    ]);
    expect(result.unknownSourceApplications).toBe(1);
    expect(result.timeline.reduce((sum, entry) => sum + entry.applications, 0)).toBe(7);
    expect(result.timeline.map((entry) => [entry.key, entry.applications, entry.share])).toEqual([
      ["2025-06", 2, 2 / 7],
      ["2026-03", 2, 2 / 7],
      ["2026-05", 2, 2 / 7],
      ["2026-06", 1, 1 / 7],
    ]);
  });

  it("empty window with only unknown dates yields zero filtered applications and null shares", () => {
    const result = buildCareerDashboardChartData({
      applications: [
        syntheticApp({
          localId: "only-unknown",
          applicationDate: undefined,
          createdAt: "2026-06-14T10:00:00Z",
          status: "submitted",
          job: { jobId: "j", title: "T", companyName: "C", location: ["Berlin"], source: ["manual"] },
        }),
      ],
      scope: boundaryScope,
      timeframe: "30d",
    });
    expect(result.unknownDateApplications).toBe(1);
    expect(result.filteredApplications).toBe(0);
    expect(result.statusDistribution.every((entry) => entry.share === null)).toBe(true);
    expect(result.statusDistribution.every((entry) => entry.count === 0)).toBe(true);
    expect(result.timeline).toEqual([]);
    expect(result.sources).toEqual([]);
    expect(result.unknownSourceApplications).toBe(0);
  });

  it("defaults buckets by timeframe (30d=day, 90d=week, 12m/month=month) while explicit buckets win", () => {
    const cases: Array<[CareerDashboardTimeframe, CareerDashboardBucket]> = [
      ["30d", "day"],
      ["90d", "week"],
      ["12m", "month"],
      ["all", "month"],
    ];
    for (const [timeframe, expectedBucket] of cases) {
      const result = buildCareerDashboardChartData({
        applications: [],
        scope: SCOPE,
        timeframe,
      });
      expect(result.bucket).toBe(expectedBucket);
    }
    const explicit = buildCareerDashboardChartData({
      applications: [],
      scope: SCOPE,
      timeframe: "30d",
      bucket: "year",
    });
    expect(explicit.bucket).toBe("year");
  });
});

describe("career dashboard analytics — buckets, cumulative sums and no invented buckets", () => {
  const scope: CareerDashboardScope = {
    asOf: "2026-06-30",
    timezone: "Europe/Berlin",
    population: "authorized-snapshot",
    synthetic: true,
  };
  const dates = [
    "2025-12-29",
    "2026-01-01",
    "2026-01-04",
    "2026-01-05",
    "2026-03-31",
    "2026-04-01",
  ];

  function bucketApplications(): SessionApplicationV1[] {
    return dates.map((date, index) =>
      syntheticApp({
        localId: `bucket-${index}`,
        applicationDate: `${date}T00:00:00Z`,
        status: index % 2 === 0 ? "submitted" : "rejected",
        job: { jobId: `j-${index}`, title: "T", companyName: "C", location: ["Berlin"], source: ["manual"] },
      }),
    );
  }

  it("builds chronological day, week, month, quarter and year keys with exact totals", () => {
    const expected: Record<CareerDashboardBucket, { keys: string[]; counts: number[]; cumulative: number[] }> = {
      day: {
        keys: dates,
        counts: [1, 1, 1, 1, 1, 1],
        cumulative: [1, 2, 3, 4, 5, 6],
      },
      week: {
        keys: ["2026-W01", "2026-W02", "2026-W14"],
        counts: [3, 1, 2],
        cumulative: [3, 4, 6],
      },
      month: {
        keys: ["2025-12", "2026-01", "2026-03", "2026-04"],
        counts: [1, 3, 1, 1],
        cumulative: [1, 4, 5, 6],
      },
      quarter: {
        keys: ["2025-Q4", "2026-Q1", "2026-Q2"],
        counts: [1, 4, 1],
        cumulative: [1, 5, 6],
      },
      year: {
        keys: ["2025", "2026"],
        counts: [1, 5],
        cumulative: [1, 6],
      },
    };
    for (const bucket of ["day", "week", "month", "quarter", "year"] as const) {
      const result = buildCareerDashboardChartData({
        applications: bucketApplications(),
        scope,
        timeframe: "all",
        bucket,
      });
      expect(result.bucket).toBe(bucket);
      expect(result.timeline.map((entry) => entry.key)).toEqual(expected[bucket].keys);
      expect(result.timeline.map((entry) => entry.applications)).toEqual(expected[bucket].counts);
      expect(result.timeline.map((entry) => entry.cumulative)).toEqual(expected[bucket].cumulative);
      expect(result.timeline.map((entry) => entry.share)).toEqual(
        expected[bucket].counts.map((count) => count / 6),
      );
      const sorted = [...result.timeline.map((entry) => entry.key)].sort();
      expect(result.timeline.map((entry) => entry.key)).toEqual(sorted);
    }
  });

  it("does not invent zero buckets for gaps", () => {
    const monthly = buildCareerDashboardChartData({
      applications: bucketApplications(),
      scope,
      bucket: "month",
    });
    expect(monthly.timeline.map((entry) => entry.key)).toEqual([
      "2025-12",
      "2026-01",
      "2026-03",
      "2026-04",
    ]);
    expect(monthly.timeline.some((entry) => entry.key === "2026-02")).toBe(false);

    const daily = buildCareerDashboardChartData({
      applications: [bucketApplications()[0]],
      scope,
      bucket: "day",
    });
    expect(daily.timeline).toEqual([
      { key: "2025-12-29", label: "2025-12-29", applications: 1, cumulative: 1, share: 1 },
    ]);
  });

  it("does not mutate its inputs or share returned arrays across calls", () => {
    const applications = bucketApplications();
    const context = syntheticContext([{ id: "rec", status: "accepted" }]);
    const input = {
      applications,
      context,
      scope: { ...scope },
      timeframe: "all" as const,
      bucket: "month" as const,
    };
    const snapshot = JSON.parse(JSON.stringify(input)) as typeof input;
    const first = buildCareerDashboardChartData(input);
    expect(input).toEqual(snapshot);
    expect(first.notes).not.toBe(input);
    expect(first.timeline).not.toBe(input.applications);
    const second = buildCareerDashboardChartData(input);
    expect(second).toEqual(first);
    expect(second.timeline).not.toBe(first.timeline);
    expect(second.statusDistribution).not.toBe(first.statusDistribution);
  });
});

describe("career dashboard analytics — sources", () => {
  it("counts only the primary (first non-empty trimmed) source, never double-counting multi-source apps", () => {
    const applications: SessionApplicationV1[] = [
      syntheticApp({
        localId: "multi-a",
        job: { jobId: "j1", title: "T", companyName: "C", location: ["Berlin"], source: [" manual ", "arbeitnow"] },
      }),
      syntheticApp({
        localId: "multi-b",
        job: { jobId: "j2", title: "T", companyName: "C", location: ["Berlin"], source: ["arbeitnow", "manual"] },
      }),
      syntheticApp({
        localId: "blank-first",
        job: { jobId: "j3", title: "T", companyName: "C", location: ["Berlin"], source: ["", "  ", "stepstone"] },
      }),
      syntheticApp({
        localId: "no-source",
        job: { jobId: "j4", title: "T", companyName: "C", location: ["Berlin"], source: [] },
      }),
      syntheticApp({
        localId: "blank-only",
        job: { jobId: "j5", title: "T", companyName: "C", location: ["Berlin"], source: ["   "] },
      }),
      syntheticApp({
        localId: "arbeitnow-only",
        job: { jobId: "j6", title: "T", companyName: "C", location: ["Berlin"], source: ["arbeitnow"] },
      }),
    ];
    const result = buildCareerDashboardChartData({ applications, scope: SCOPE });
    expect(result.filteredApplications).toBe(6);
    expect(result.unknownSourceApplications).toBe(2);
    expect(result.sources.map((entry) => [entry.id, entry.count])).toEqual([
      ["arbeitnow", 2],
      ["manual", 1],
      ["stepstone", 1],
    ]);
    expect(result.sources.map((entry) => entry.share)).toEqual([2 / 6, 1 / 6, 1 / 6]);
    expect(result.sources.reduce((sum, entry) => sum + entry.count, 0) + result.unknownSourceApplications).toBe(
      result.filteredApplications,
    );
    // Multi-source apps contributed exactly once each.
    expect(result.sources.reduce((sum, entry) => sum + entry.count, 0)).toBe(4);
  });

  it("keeps unknown sources separate when every application has no source", () => {
    const applications = [
      syntheticApp({
        localId: "unknown-1",
        job: { jobId: "j1", title: "T", companyName: "C", location: ["Berlin"], source: [] },
      }),
      syntheticApp({
        localId: "unknown-2",
        job: { jobId: "j2", title: "T", companyName: "C", location: ["Berlin"], source: [""] },
      }),
    ];
    const result = buildCareerDashboardChartData({ applications, scope: SCOPE });
    expect(result.filteredApplications).toBe(2);
    expect(result.sources).toEqual([]);
    expect(result.unknownSourceApplications).toBe(2);
    expect(result.unknownSourceApplications).toBe(result.filteredApplications);
  });
});

describe("career dashboard analytics — opportunities and proposals", () => {
  it("counts accepted career-context recommendations only and proposed ones separately", () => {
    const context = syntheticContext([
      { id: "a1", status: "accepted" },
      { id: "a2", status: "accepted" },
      { id: "a3", status: "accepted" },
      { id: "p1", status: "proposed" },
      { id: "p2", status: "proposed" },
      { id: "r1", status: "rejected" },
    ]);
    const result = buildCareerDashboardChartData({
      applications: buildFixtureApplications(),
      context,
      scope: SCOPE,
    });
    expect(result.opportunities.count).toBe(3);
    expect(result.unconfirmedProposals).toBe(2);
    expect(result.dataQuality.unconfirmedProposals).toBe(2);
  });

  it("returns 0 when context is absent or null and never derives confirmed applications from context", () => {
    const context = syntheticContext([
      { id: "a1", status: "accepted" },
      { id: "a2", status: "accepted" },
      { id: "p1", status: "proposed" },
    ]);
    const withApps = buildCareerDashboardChartData({
      applications: [syntheticApp({ localId: "one-app" })],
      context,
      scope: SCOPE,
    });
    expect(withApps.confirmedApplications).toBe(1);
    expect(withApps.opportunities.count).toBe(2);

    const withoutContext = buildCareerDashboardChartData({
      applications: [syntheticApp({ localId: "one-app" })],
      scope: SCOPE,
    });
    expect(withoutContext.opportunities.count).toBe(0);
    expect(withoutContext.unconfirmedProposals).toBe(0);

    const nullContext = buildCareerDashboardChartData({
      applications: [syntheticApp({ localId: "one-app" })],
      context: null,
      scope: SCOPE,
    });
    expect(nullContext.opportunities.count).toBe(0);
    expect(nullContext.unconfirmedProposals).toBe(0);

    const noApplications = buildCareerDashboardChartData({
      applications: [],
      context,
      scope: SCOPE,
    });
    expect(noApplications.confirmedApplications).toBe(0);
    expect(noApplications.filteredApplications).toBe(0);
    expect(noApplications.opportunities.count).toBe(2);
    expect(noApplications.unconfirmedProposals).toBe(1);
    expect(noApplications.statusDistribution.every((entry) => entry.count === 0)).toBe(true);
    expect(noApplications.timeline).toEqual([]);
    expect(noApplications.sources).toEqual([]);
    expect(noApplications.opportunities.source).toBe("career-context-accepted-recommendations");
    expect(noApplications.opportunities.note).toContain("Merkliste");
    expect(noApplications.opportunities.note).toContain("keine fiktiven Kennzahlen");
  });
});

describe("career dashboard analytics — scope validation (negative)", () => {
  it("rejects missing or invalid timezone and invalid asOf", () => {
    expect(() =>
      buildCareerDashboardChartData({
        applications: [],
        scope: { ...SCOPE, timezone: "  " },
      }),
    ).toThrow(/timezone is required/);
    expect(() =>
      buildCareerDashboardChartData({
        applications: [],
        scope: { ...SCOPE, timezone: "Mars/Olympus" },
      }),
    ).toThrow(/timezone is invalid/);
    expect(() =>
      buildCareerDashboardChartData({
        applications: [],
        scope: { ...SCOPE, asOf: "not-a-date" },
      }),
    ).toThrow(/asOf must be a valid ISO date or timestamp/);
  });
});
