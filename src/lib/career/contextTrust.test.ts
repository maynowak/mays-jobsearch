import { describe, expect, it } from "vitest";
import { createCareerContext, type CareerContextV1 } from "./knowledge";
import { previewCareerContextImport } from "./contextExchange";

const source = {
  id: "src-cv",
  type: "cv" as const,
  label: "Lebenslauf",
  synthetic: true,
  sensitivity: "personal" as const,
  referenceId: "cvref01",
};

function incoming(evidenceStatus: "source_supported" | "self_reported", synthetic = true): CareerContextV1 {
  return {
    ...createCareerContext({ documentId: "fa04-trust", language: "de", asOf: "2026-12-13" }),
    kind: "context",
    sources: [source],
    facts: [
      {
        id: "fact-1",
        category: "qualification",
        statement: "Synthetische Qualifikation",
        evidenceStatus,
        sourceIds: [source.id],
        reviewStatus: "accepted",
        synthetic,
      },
    ],
  } as CareerContextV1;
}

describe("FA04 trust model on import", () => {
  it("downgrades a source_supported claim that rests only on synthetic sources", () => {
    const base = createCareerContext({ documentId: "base", language: "de", asOf: "2026-12-13" });
    const preview = previewCareerContextImport(base, incoming("source_supported"));
    const fact = preview.incoming.facts.find((entry) => entry.id === "fact-1");
    expect(fact?.evidenceStatus).toBe("self_reported");
    expect(fact?.reviewStatus).toBe("pending_user_review");
    // Provenance is preserved, not invented.
    expect(fact?.sourceIds).toEqual([source.id]);
  });

  it("keeps an already self_reported claim unchanged", () => {
    const base = createCareerContext({ documentId: "base", language: "de", asOf: "2026-12-13" });
    const preview = previewCareerContextImport(base, incoming("self_reported"));
    const fact = preview.incoming.facts.find((entry) => entry.id === "fact-1");
    expect(fact?.evidenceStatus).toBe("self_reported");
  });

  it("never leaves an imported fact in an accepted review state", () => {
    const base = createCareerContext({ documentId: "base", language: "de", asOf: "2026-12-13" });
    const preview = previewCareerContextImport(base, incoming("source_supported"));
    expect(preview.incoming.facts.every((entry) => entry.reviewStatus === "pending_user_review")).toBe(true);
    expect(preview.incoming.reviewStatus).toBe("pending_user_review");
  });
});
