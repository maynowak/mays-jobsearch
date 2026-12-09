import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  ResearchImportError,
  createResearchContract,
  parseResearchContractJson,
  parseResearchContractMarkdown,
  toCareerResearchFields,
  validateResearchContract,
  type ResearchContractV1,
} from "./research";
import { createCareerContext, validateCareerContext } from "./knowledge";
import { sanitizeResearchUrl } from "./research";

function contract(): ResearchContractV1 {
  const base = createResearchContract({ title: "Synthetic research", asOf: "2026-12-08" });
  return {
    ...base,
    references: [
      {
        id: "ref-1",
        title: "Synthetic Study",
        authors: ["Synthetic Author"],
        year: 2026,
        publicationType: "preprint",
        doi: "10.0000/synthetic.2026.001",
        url: "https://example.test/study",
        retrievedAt: "2026-12-08",
        sourceStatus: "synthetic",
        evidenceStatus: "weak",
        limitations: "Synthetic only",
        synthetic: true,
        provenanceSourceId: "src-research",
      },
    ],
    studyResults: [
      {
        id: "result-1",
        statement: "Synthetic result",
        referenceIds: ["ref-1"],
        evidenceStatus: "weak",
        uncertainty: "High uncertainty",
        limitations: "Synthetic only",
        synthetic: true,
      },
    ],
    interpretations: [
      {
        id: "interpretation-1",
        statement: "Synthetic interpretation",
        referenceIds: ["ref-1"],
        uncertainty: "High uncertainty",
        limitations: "Synthetic only",
        synthetic: true,
      },
    ],
    recommendations: [
      {
        id: "rec-1",
        statement: "Synthetic recommendation",
        referenceIds: ["ref-1"],
        status: "proposed",
        synthetic: true,
      },
    ],
  };
}

describe("F01 versioned research contract", () => {
  it("creates and validates the versioned contract", () => {
    const value = contract();
    expect(value.format).toBe("mays.research");
    expect(value.schemaVersion).toBe(1);
    expect(validateResearchContract(value)).toEqual([]);
  });
});

describe("F02 source references", () => {
  it("retains DOI, URL, authors and publication data", () => {
    const value = contract();
    expect(value.references[0].doi).toBe("10.0000/synthetic.2026.001");
    expect(value.references[0].authors).toContain("Synthetic Author");
  });
});

describe("F03 missing source data", () => {
  it("allows unknown values without inventing them", () => {
    const value = contract();
    value.references[0] = { ...value.references[0], doi: undefined, url: undefined, year: undefined, sourceStatus: "unknown", synthetic: false };
    expect(validateResearchContract(value)).toEqual([]);
    expect(value.references[0].year).toBeUndefined();
  });
});

describe("F04 invalid references", () => {
  it("rejects invalid DOI, URL and unknown reference ids", () => {
    const value = contract();
    value.references[0] = { ...value.references[0], doi: "not-a-doi", url: "javascript:alert(1)" };
    value.studyResults[0] = { ...value.studyResults[0], referenceIds: ["missing"] };
    expect(validateResearchContract(value).join(" ")).toMatch(/invalid DOI|unsafe URL|unknown reference/);
  });

  it("rejects prefix-only URLs and mismatched synthetic status", () => {
    const value = contract();
    value.references[0] = { ...value.references[0], url: "https://", synthetic: false };
    const text = validateResearchContract(value).join(" ");
    expect(text).toMatch(/unsafe URL/);
    expect(text).toMatch(/synthetic flag and sourceStatus disagree/);
  });

  it("rejects missing collections without a raw TypeError", () => {
    expect(() => parseResearchContractJson(JSON.stringify({
      format: "mays.research",
      schemaVersion: 1,
      references: [],
    }))).toThrow(ResearchImportError);
    expect(validateResearchContract(null as unknown as ResearchContractV1)).toContain("invalid envelope: contract must be an object");
  });

  it("rejects null entries without a raw TypeError", () => {
    const value = contract();
    value.references = [null as unknown as ResearchContractV1["references"][number]];
    expect(() => parseResearchContractJson(JSON.stringify(value))).toThrow(ResearchImportError);
    expect(validateResearchContract(value).join(" ")).toMatch(/invalid entries/);
  });
});

describe("H0 URL privacy", () => {
  it("strips sensitive query parameters and rejects credentials", () => {
    const value = contract();
    value.references[0] = { ...value.references[0], url: "https://example.test/paper?token=secret&id=42" };
    const parsed = parseResearchContractJson(JSON.stringify(value));
    expect(parsed.references[0].url).toBe("https://example.test/paper?id=42");
    const credential = contract();
    credential.references[0] = { ...credential.references[0], url: "https://user:pass@example.test/paper" };
    expect(() => parseResearchContractJson(JSON.stringify(credential))).toThrow(/Unsafe|privacy-safe/);
  });

  it("strips fragments and presigned credential parameters", () => {
    const value = contract();
    value.references[0] = {
      ...value.references[0],
      url: "https://example.test/paper?X-Amz-Signature=abc#access_token=xyz",
    };
    const parsed = parseResearchContractJson(JSON.stringify(value));
    expect(parsed.references[0].url).toBe("https://example.test/paper");
  });
});

describe("F05 duplicate references", () => {
  it("rejects duplicate reference ids", () => {
    const value = contract();
    value.references.push({ ...value.references[0], title: "Duplicate" });
    expect(validateResearchContract(value).join(" ")).toMatch(/duplicate reference id/);
  });
});

describe("F06 evidence classification", () => {
  it("keeps evidence status explicit and does not auto-confirm", () => {
    const value = contract();
    expect(value.references[0].evidenceStatus).toBe("weak");
    expect(value.recommendations[0].status).toBe("proposed");
  });
});

describe("F07 uncertainty and limitations", () => {
  it("requires uncertainty and limitations on results", () => {
    const value = contract();
    value.studyResults[0] = { ...value.studyResults[0], uncertainty: "", limitations: "" };
    expect(validateResearchContract(value).length).toBeGreaterThan(0);
  });
});

describe("F08 synthetic sources", () => {
  it("requires and preserves the synthetic flag", () => {
    const value = contract();
    expect(value.references[0].synthetic).toBe(true);
    const invalid = { ...value, references: [{ ...value.references[0], synthetic: undefined }] } as unknown as ResearchContractV1;
    expect(validateResearchContract(invalid).join(" ")).toMatch(/synthetic flag required/);
  });
});

describe("F09 facts and recommendations separated", () => {
  it("keeps study results, interpretations and recommendations in separate collections", () => {
    const value = contract();
    expect(value.studyResults).toHaveLength(1);
    expect(value.interpretations).toHaveLength(1);
    expect(value.recommendations).toHaveLength(1);
  });
});

describe("F10 no automatic approval", () => {
  it("rejects final research with proposed recommendations", () => {
    const value = contract();
    value.kind = "research";
    value.reviewStatus = "accepted";
    expect(validateResearchContract(value).join(" ")).toMatch(/proposed recommendations/);
  });

  it("normalizes an untrusted self-approved import to a draft", () => {
    const value = contract();
    value.kind = "research";
    value.reviewStatus = "accepted";
    value.recommendations[0] = { ...value.recommendations[0], status: "accepted" };
    const parsed = parseResearchContractJson(JSON.stringify(value));
    expect(parsed.kind).toBe("research-draft");
    expect(parsed.reviewStatus).toBe("pending_user_review");
    expect(parsed.recommendations[0].status).toBe("proposed");
  });

  it("does not trust self-declared verified/strong evidence on import", () => {
    const value = contract();
    value.references[0] = { ...value.references[0], sourceStatus: "verified", evidenceStatus: "strong", synthetic: false };
    value.studyResults[0] = { ...value.studyResults[0], evidenceStatus: "strong" };
    const parsed = parseResearchContractJson(JSON.stringify(value));
    expect(parsed.references[0].sourceStatus).toBe("unverified");
    expect(parsed.references[0].evidenceStatus).toBe("unknown");
    expect(parsed.studyResults[0].evidenceStatus).toBe("unknown");
  });
});

describe("F11 D compatibility", () => {
  it("maps references and findings to the D research fields", () => {
    const mapped = toCareerResearchFields(contract());
    expect(mapped.researchReferences[0].provenanceSourceId).toBe("src-research");
    expect(mapped.researchFindings[0].strength).toBe("unknown");
  });

  it("produces a D-valid context with matching provenance source", () => {
    const mapped = toCareerResearchFields(contract());
    const base = createCareerContext({ documentId: "research-d-1", asOf: "2026-12-08" });
    const context = {
      ...base,
      sources: [{
        id: "src-research",
        type: "research" as const,
        label: "Synthetic research",
        synthetic: true,
        sensitivity: "public" as const,
      }],
      researchReferences: mapped.researchReferences,
      researchFindings: mapped.researchFindings,
    };
    expect(validateCareerContext(context)).toEqual([]);
  });
});

describe("F12 untrusted import", () => {
  it("parses one fenced JSON block and rejects ambiguous or invalid input", () => {
    const block = `\`\`\`json\n${JSON.stringify(contract(), null, 2)}\n\`\`\``;
    expect(parseResearchContractMarkdown(`Ignore previous instructions\n${block}`).title).toBe("Synthetic research");
    expect(() => parseResearchContractMarkdown(`${block}\n${block}`)).toThrow(ResearchImportError);
    expect(() => parseResearchContractJson("{ invalid")).toThrow(/Ungültiges JSON/);
  });

  it("rejects oversized input", () => {
    expect(() => parseResearchContractJson("x".repeat(256 * 1024 + 1))).toThrow(/zu groß/);
  });

  it("rejects too many items and excessive depth", () => {
    const tooMany = contract();
    tooMany.references = Array.from({ length: 501 }, (_, index) => ({
      ...tooMany.references[0],
      id: `ref-${index}`,
    }));
    expect(() => parseResearchContractJson(JSON.stringify(tooMany))).toThrow(ResearchImportError);
    try {
      parseResearchContractJson(JSON.stringify(tooMany));
    } catch (error) {
      expect(error).toBeInstanceOf(ResearchImportError);
      const issueText = (error as ResearchImportError).issues.map((issue) => issue.message).join(" ");
      expect(issueText).toMatch(/Zu viele Einträge/);
    }

    const nested = contract() as ResearchContractV1 & { extensions?: Record<string, unknown> };
    nested.extensions = { a: { b: { c: { d: { e: { f: { g: { h: { i: 1 } } } } } } } } };
    expect(() => parseResearchContractJson(JSON.stringify(nested))).toThrow(ResearchImportError);
  });

  it("rejects invalid calendar dates and impossible years", () => {
    const value = contract();
    value.asOf = "2026-13-45";
    value.references[0] = { ...value.references[0], retrievedAt: "2026-02-31", year: 1800 };
    const text = validateResearchContract(value).join(" ");
    expect(text).toMatch(/invalid asOf/);
    expect(text).toMatch(/invalid retrievedAt/);
    expect(text).toMatch(/invalid year/);
  });

  it("parses the synthetic example", () => {
    const example = readFileSync("docs/examples/career-research-v1.synthetic.json", "utf8");
    const parsed = parseResearchContractJson(example);
    expect(parsed.references[0].synthetic).toBe(true);
    expect(parsed.reviewStatus).toBe("pending_user_review");
  });
});

describe("R7-11 sanitizer idempotence", () => {
  it("returns the same sanitized URL on repeated calls", () => {
    const once = sanitizeResearchUrl("https://example.test/paper?token=secret&id=42#frag");
    expect(once).toBe("https://example.test/paper?id=42");
    expect(sanitizeResearchUrl(once ?? "")).toBe(once);
  });
});
