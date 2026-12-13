import { describe, expect, it } from "vitest";
import {
  createCareerContext,
  mergeCareerContext,
  reviewFact,
  reviewRecommendation,
  validateCareerContext,
  type CareerContextV1,
} from "./knowledge";

function context(): CareerContextV1 {
  const base = createCareerContext({ documentId: "career-1", asOf: "2026-12-08" });
  return {
    ...base,
    sources: [
      { id: "src-user", type: "user_statement", label: "Synthetic user", synthetic: true, sensitivity: "personal" },
      { id: "src-research", type: "research", label: "Synthetic paper", synthetic: true, sensitivity: "public" },
      { id: "src-cv", type: "cv", label: "CV ref", synthetic: true, sensitivity: "personal", referenceId: "cv-1" },
    ],
    facts: [
      {
        id: "fact-1", category: "skill", statement: "TypeScript", evidenceStatus: "self_reported",
        sourceIds: ["src-user"], reviewStatus: "pending_user_review", synthetic: true,
      },
      {
        id: "fact-2", category: "skill", statement: "Research-aware", evidenceStatus: "research_supported",
        sourceIds: ["src-research"], reviewStatus: "pending_user_review", synthetic: true,
      },
    ],
    derivedMetrics: [],
    researchReferences: [{
      id: "ref-1", citation: "Synthetic citation", sourceType: "preprint", synthetic: true,
      provenanceSourceId: "src-research", url: "https://example.test/paper",
    }],
    researchFindings: [{
      id: "finding-1", statement: "Synthetic finding", referenceIds: ["ref-1"], strength: "weak",
      limitations: "Synthetic only", synthetic: true,
    }],
    recommendations: [{
      id: "rec-1", statement: "Practice TypeScript", sourceIds: ["src-user"], status: "proposed", synthetic: true,
    }],
  };
}

describe("career knowledge context", () => {
  it("validates a complete synthetic context", () => {
    expect(validateCareerContext(context())).toEqual([]);
  });

  it("requires source evidence for facts", () => {
    const c = context();
    c.facts[0] = { ...c.facts[0], sourceIds: [] };
    expect(validateCareerContext(c).join(" ")).toMatch(/at least one source/);
  });

  it("rejects unknown source references", () => {
    const c = context();
    c.facts[0] = { ...c.facts[0], sourceIds: ["missing"] };
    expect(validateCareerContext(c).join(" ")).toMatch(/unknown source/);
  });

  it("requires research findings to reference known research", () => {
    const c = context();
    c.researchFindings[0] = { ...c.researchFindings[0], referenceIds: ["missing"] };
    expect(validateCareerContext(c).join(" ")).toMatch(/unknown research/);
  });

  it("rejects secret sources", () => {
    const c = context();
    c.sources.push({ id: "secret", type: "external_document", label: "Secret", synthetic: false, sensitivity: "secret" });
    expect(validateCareerContext(c).join(" ")).toMatch(/secret source/);
  });

  it("requires opaque CV references", () => {
    const c = context();
    c.sources = c.sources.map((s) => s.id === "src-cv" ? { ...s, referenceId: undefined } : s);
    expect(validateCareerContext(c).join(" ")).toMatch(/opaque referenceId/);
  });

  it("keeps recommendations proposed until explicit review", () => {
    const c = context();
    expect(c.recommendations[0].status).toBe("proposed");
    const reviewed = reviewRecommendation(c, "rec-1", "accepted");
    expect(reviewed.recommendations[0].status).toBe("accepted");
    expect(c.recommendations[0].status).toBe("proposed");
  });

  it("keeps fact provenance while reviewing", () => {
    const c = context();
    const reviewed = reviewFact(c, "fact-1", "accepted");
    expect(reviewed.facts[0].reviewStatus).toBe("accepted");
    expect(reviewed.facts[0].sourceIds).toEqual(["src-user"]);
  });

  it("merges additively and reports conflicting ids", () => {
    const base = context();
    const incoming = context();
    incoming.facts.push({
      id: "fact-3", category: "project", statement: "New project", evidenceStatus: "self_reported",
      sourceIds: ["src-user"], reviewStatus: "pending_user_review", synthetic: true,
    });
    incoming.facts[0] = { ...incoming.facts[0], statement: "Different statement" };
    const result = mergeCareerContext(base, incoming);
    expect(result.context.facts).toHaveLength(3);
    expect(result.conflicts).toContainEqual({ entity: "fact", id: "fact-1", reason: "same id with different content" });
  });

  it("does not auto-promote review status during merge", () => {
    const base = context();
    const incoming = context();
    incoming.reviewStatus = "accepted";
    const result = mergeCareerContext(base, incoming);
    expect(result.context.reviewStatus).toBe("pending_user_review");
  });

  it("rejects unsafe research URLs", () => {
    const c = context();
    c.researchReferences[0] = { ...c.researchReferences[0], url: "javascript:alert(1)" };
    expect(validateCareerContext(c).join(" ")).toMatch(/unsafe URL/);
  });
});

describe("career knowledge review corrections", () => {
  it("rejects recommendation sources that do not exist", () => {
    const c = context();
    c.recommendations[0] = { ...c.recommendations[0], sourceIds: ["missing"] };
    expect(validateCareerContext(c).join(" ")).toMatch(/recommendation rec-1 references unknown source/);
  });

  it("rejects derived metrics without a valid source and method scope", () => {
    const c = context();
    c.derivedMetrics = [{ id: "metric-1", name: "Rate", value: 1, method: "test method", scope: "synthetic snapshot", asOf: "2026-12-08", sourceIds: ["missing"] }];
    expect(validateCareerContext(c).join(" ")).toMatch(/invalid derived metric|unknown source/);
  });

  it("detects non-statement field changes during merge", () => {
    const base = context();
    const incoming = context();
    incoming.facts[0] = { ...incoming.facts[0], sourceIds: ["src-research"] };
    const result = mergeCareerContext(base, incoming);
    expect(result.conflicts.some((conflict) => conflict.id === "fact-1")).toBe(true);
  });
});
describe("D contract closure", () => {
  it("retains a valid derived metric through merge", () => {
    const base = context();
    const incoming = context();
    incoming.derivedMetrics = [{ id: "metric-positive", name: "Rate", value: 0.5, method: "count/total", scope: "snapshot", asOf: "2026-12-08", sourceIds: ["src-user"] }];
    const result = mergeCareerContext(base, incoming);
    expect(result.context.derivedMetrics).toHaveLength(1);
    expect(result.context.derivedMetrics[0].id).toBe("metric-positive");
  });

  it("retains extensions through merge", () => {
    const base = context();
    const incoming = context();
    base.extensions = { "mays.planning": { source: "base" } };
    incoming.extensions = { "mays.research": { source: "incoming" } };
    const result = mergeCareerContext(base, incoming);
    expect(result.context.extensions).toHaveProperty("mays.planning");
    expect(result.context.extensions).toHaveProperty("mays.research");
  });
});
