import { describe, expect, it } from "vitest";
import type { SessionApplicationV1 } from "../applications/sessionApplications";
import { buildCareerAnalytics, toCareerAnalyticsExchangeArtifact, validateCareerAnalyticsInput } from "./analytics";
import { createCareerContext, validateCareerContext, type CareerContextV1 } from "./knowledge";
import { createResearchContract, parseResearchContractJson, toCareerResearchFields, type ResearchContractV1 } from "./research";

const scope = { asOf: "2026-12-08T12:00:00Z", timezone: "Europe/Berlin", population: "authorized-snapshot" as const, synthetic: true };

function app(id: string, overrides: Partial<SessionApplicationV1> = {}): SessionApplicationV1 {
  return {
    schemaVersion: 1,
    localId: id,
    job: { jobId: `job-${id}`, title: `Job ${id}`, companyName: "Synthetic", location: ["Berlin"], source: ["manual"], jobOrigin: "manual" },
    documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    applicationDate: "2026-11-01T00:00:00Z",
    status: "submitted",
    statusHistory: [],
    history: [],
    version: 1,
    ...overrides,
  };
}

function context(): CareerContextV1 {
  const base = createCareerContext({ documentId: "analytics-1", asOf: "2026-12-08" });
  return {
    ...base,
    sources: [
      { id: "src-user", type: "user_statement", label: "Synthetic user", synthetic: true, sensitivity: "personal", locator: "private-locator" },
    ],
    facts: [
      { id: "fact-skill", category: "skill", statement: "TypeScript", evidenceStatus: "self_reported", sourceIds: ["src-user"], reviewStatus: "pending_user_review", synthetic: true },
      { id: "fact-goal", category: "goal", statement: "Senior Frontend", evidenceStatus: "self_reported", sourceIds: ["src-user"], reviewStatus: "pending_user_review", synthetic: true },
    ],
  };
}

function research(): ResearchContractV1 {
  const base = createResearchContract({ title: "Synthetic research", asOf: "2026-12-08" });
  return {
    ...base,
    references: [{
      id: "ref-1", title: "Synthetic Study", authors: ["Synthetic Author"], year: 2026, publicationType: "preprint",
      url: "https://example.test/study", retrievedAt: "2026-12-08", sourceStatus: "synthetic", evidenceStatus: "unknown",
      limitations: "Synthetic only", synthetic: true, provenanceSourceId: "src-research",
    }],
    studyResults: [{
      id: "result-1", statement: "Synthetic result", referenceIds: ["ref-1"], evidenceStatus: "unknown",
      uncertainty: "High", limitations: "Synthetic only", synthetic: true,
    }],
  };
}

describe("G01 population and denominators", () => {
  it("uses submitted-or-later for response rate and keeps denominators transparent", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1", { status: "interview" }), app("2")], context: context(), scope });
    expect(artifact.dashboard.responseRate.denominator).toBe(2);
    expect(artifact.dashboard.responseRate.numerator).toBe(1);
  });
});

describe("G02 timeline and boundaries", () => {
  it("groups deduplicated applications by month", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1"), app("2", { applicationDate: "2026-12-01T00:00:00Z" })], context: context(), scope });
    expect(artifact.timeline.map((point) => point.period)).toEqual(["2026-11", "2026-12"]);
    expect(artifact.periods.current.applications).toBe(1);
    expect(artifact.periods.previous.applications).toBe(1);
  });
});

describe("G03 missing data/N/A", () => {
  it("keeps zero-denominator rates N/A", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1", { status: "draft" })], context: context(), scope });
    expect(artifact.dashboard.responseRate.value).toBeNull();
    expect(artifact.feedback.medianDays).toBeNull();
  });
});

describe("G04 deduplication", () => {
  it("keeps the highest-version application", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1", { version: 1, status: "draft" }), app("1", { version: 2, status: "submitted" })], context: context(), scope });
    expect(artifact.dashboard.totalApplications.value).toBe(1);
    expect(artifact.dashboard.activeApplications.value).toBe(1);
  });
});

describe("G05 qualification match", () => {
  it("matches targets against known facts without mutating the context", () => {
    const base = context();
    const before = JSON.stringify(base);
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: base, targetSkills: ["TypeScript"], scope });
    expect(artifact.qualifications.targets[0].matched).toBe(true);
    expect(artifact.qualifications.targets[0].matchedFactIds).toEqual(["fact-skill"]);
    expect(JSON.stringify(base)).toBe(before);
  });

  it("does not match Java inside JavaScript", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), targetSkills: ["Java"], scope });
    expect(artifact.qualifications.targets[0].matched).toBe(false);
  });
});

describe("G06 source traceability", () => {
  it("attaches source ids and methods to recommendations", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), targetSkills: ["Rust"], scope });
    expect(artifact.recommendations.every((recommendation) => recommendation.basisSourceIds.length > 0)).toBe(true);
    expect(artifact.recommendations.every((recommendation) => recommendation.method.length > 0)).toBe(true);
  });
});

describe("G07 research draft isolation", () => {
  it("marks pending research as isolated and forces strong draft evidence to unknown", () => {
    const draft = research();
    draft.kind = "research-draft";
    draft.reviewStatus = "pending_user_review";
    draft.studyResults[0] = { ...draft.studyResults[0], evidenceStatus: "strong" };
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), research: draft, scope });
    expect(artifact.research.isolatedDraft).toBe(true);
    expect(artifact.research.evidenceStatus.unknown).toBe(1);
    expect(artifact.research.evidenceStatus.strong).toBeUndefined();
    expect(artifact.research.warnings.join(" ")).toMatch(/isolated|forced to unknown/);
  });
});

describe("G08 unknown evidence", () => {
  it("keeps unknown evidence unknown", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), research: research(), scope });
    expect(artifact.research.evidenceStatus.unknown).toBe(1);
    expect(artifact.research.evidenceStatus.strong).toBeUndefined();
  });

  it("keeps unknown evidence on an accepted research contract", () => {
    const accepted = research();
    accepted.kind = "research";
    accepted.reviewStatus = "accepted";
    accepted.studyResults[0] = { ...accepted.studyResults[0], evidenceStatus: "strong" };
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), research: accepted, scope });
    expect(artifact.research.isolatedDraft).toBe(false);
    expect(artifact.research.evidenceStatus.unknown).toBe(1);
    expect(artifact.research.evidenceStatus.strong).toBeUndefined();
  });
});

describe("G09 synthetic provenance", () => {
  it("preserves synthetic markers through recommendations", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), scope });
    expect(artifact.recommendations.every((recommendation) => recommendation.synthetic)).toBe(true);
    expect(artifact.research).toBeDefined();
  });
});

describe("G10 recommendations stay proposed", () => {
  it("returns proposed recommendations with pending user decision", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), scope });
    expect(artifact.recommendations.length).toBeGreaterThan(0);
    expect(artifact.recommendations.every((recommendation) => recommendation.reviewStatus === "proposed")).toBe(true);
    expect(artifact.recommendations.every((recommendation) => recommendation.userDecision === "pending")).toBe(true);
  });
});

describe("G11 no automatic changes", () => {
  it("does not mutate applications or context", () => {
    const applications = [app("1")];
    const base = context();
    const appsBefore = JSON.stringify(applications);
    const contextBefore = JSON.stringify(base);
    buildCareerAnalytics({ applications, context: base, scope });
    expect(JSON.stringify(applications)).toBe(appsBefore);
    expect(JSON.stringify(base)).toBe(contextBefore);
  });
});

describe("G12 privacy", () => {
  it("omits context locators and secret data from the exchange artifact", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), scope });
    const exchange = toCareerAnalyticsExchangeArtifact(artifact);
    const json = JSON.stringify(exchange);
    expect(json).not.toContain("private-locator");
    expect(exchange.reviewStatus).toBe("pending_user_review");
    expect(exchange.recommendations.every((recommendation) => recommendation.reviewStatus === "proposed")).toBe(true);
  });
});

describe("G13 untrusted input", () => {
  it("rejects null or malformed application entries with structured issues", () => {
    const invalid = { applications: [null], context: context(), scope } as unknown as Parameters<typeof validateCareerAnalyticsInput>[0];
    const issues = validateCareerAnalyticsInput(invalid);
    expect(issues.some((issue) => issue.code === "structure")).toBe(true);
  });

  it("rejects non-string asOf and invalid timezone", () => {
    const invalid = { applications: [app("1")], context: context(), scope: { ...scope, asOf: 42, timezone: "Not/AZone" } } as unknown as Parameters<typeof validateCareerAnalyticsInput>[0];
    const issues = validateCareerAnalyticsInput(invalid);
    expect(issues.some((issue) => issue.code === "date")).toBe(true);
    expect(issues.some((issue) => issue.code === "scope")).toBe(true);
  });

  it("rejects date strings with trailing junk", () => {
    const invalid = { applications: [app("1")], context: context(), scope: { ...scope, asOf: "2026-12-08xyz" } } as unknown as Parameters<typeof validateCareerAnalyticsInput>[0];
    const issues = validateCareerAnalyticsInput(invalid);
    expect(issues.some((issue) => issue.code === "date")).toBe(true);
  });

  it("rejects impossible calendar dates and offset-less timestamps", () => {
    for (const asOf of ["2026-02-30", "2026-12-08T12:00"]) {
      const invalid = { applications: [app("1")], context: context(), scope: { ...scope, asOf } } as unknown as Parameters<typeof validateCareerAnalyticsInput>[0];
      expect(validateCareerAnalyticsInput(invalid).some((issue) => issue.code === "date")).toBe(true);
    }
  });
});

describe("G14 D/E/F compatibility", () => {
  it("produces an artifact from valid D and F contracts", () => {
    const artifact = buildCareerAnalytics({ applications: [app("1")], context: context(), research: research(), scope });
    expect(artifact.format).toBe("mays.career-analytics");
    expect(artifact.research.references).toBe(1);
    expect(artifact.qualifications.knownFacts).toBe(2);
  });

  it("roundtrips F through the parser and maps into a D-valid context", () => {
    const parsed = parseResearchContractJson(JSON.stringify(research()));
    const mapped = toCareerResearchFields(parsed);
    const base = context();
    const dValid = {
      ...base,
      sources: [...base.sources, { id: "src-research", type: "research" as const, label: "Synthetic research", synthetic: true, sensitivity: "public" as const }],
      researchReferences: mapped.researchReferences,
      researchFindings: mapped.researchFindings,
    };
    expect(validateCareerContext(dValid)).toEqual([]);
  });
});

describe("G15 reproducibility", () => {
  it("returns identical output for identical input", () => {
    const input = { applications: [app("1")], context: context(), research: research(), scope };
    expect(buildCareerAnalytics(input)).toEqual(buildCareerAnalytics(input));
  });
});
