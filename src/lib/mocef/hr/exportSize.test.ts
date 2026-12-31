import { describe, expect, it } from "vitest";
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from "./fixtures";
import { serializeHrMocefJson, serializeHrMocefMarkdown } from "./serializer";
import { HR_MOCEF_MAX_BYTES, HrMocefContractError, type HrMocefExchangeV1 } from "./types";

const UTF8 = new TextEncoder();

function captureError(action: () => unknown): HrMocefContractError {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(HrMocefContractError);
    return error as HrMocefContractError;
  }
  throw new Error("Expected HrMocefContractError");
}

function bulkDocument(templateCount: number, bodyChar: string): HrMocefExchangeV1 {
  const cloned = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as unknown as Record<string, unknown>;
  delete cloned.documentContext;
  delete cloned.visualizationContext;
  delete cloned.aiTransportContext;
  const source = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1).datasets.find(
    (dataset) => dataset.datasetId === "dataset-communication-01",
  );
  if (!source) throw new Error("Missing HR-COM fixture dataset");
  const template = {
    templateId: "bulk-0",
    category: "applicant",
    subject: "Synthetic bulk template",
    body: bodyChar.repeat(50_000),
  };
  return {
    ...cloned,
    supportedCategories: ["HR-COM"],
    datasets: [
      {
        ...source,
        includedFields: ["templates"],
        content: {
          templates: Array.from({ length: templateCount }, (_, index) => ({
            ...template,
            templateId: `bulk-${index}`,
          })),
        },
      },
    ],
    relationships: [],
  } as unknown as HrMocefExchangeV1;
}

describe("HR MOCEF W2 targeted correction — serializer file-size hardening", () => {
  it("serializes UTF-8 JSON and Markdown below 1 MiB with exact byte lengths", () => {
    const document = bulkDocument(4, "ä");
    const json = serializeHrMocefJson(document);
    const markdown = serializeHrMocefMarkdown(document);
    const jsonBytes = UTF8.encode(json).length;
    const markdownBytes = UTF8.encode(markdown).length;

    const templates = (document.datasets[0].content as unknown as { templates: Array<{ body: string }> }).templates;
    expect(jsonBytes).toBeGreaterThan(templates[0].body.length);
    expect(jsonBytes).toBeLessThanOrEqual(HR_MOCEF_MAX_BYTES);
    expect(markdownBytes).toBeLessThanOrEqual(HR_MOCEF_MAX_BYTES);
    expect(markdown).toContain("## Maschinendaten");
    expect(JSON.parse(json).supportedCategories).toEqual(["HR-COM"]);
  });

  it("rejects JSON and Markdown above 1 MiB based on UTF-8 bytes even when JS string length is below 1 MiB", () => {
    const document = bulkDocument(12, "ä");
    const rawString = JSON.stringify(document);
    const rawBytes = UTF8.encode(rawString).length;
    expect(rawString.length).toBeLessThan(HR_MOCEF_MAX_BYTES);
    expect(rawBytes).toBeGreaterThan(HR_MOCEF_MAX_BYTES);

    const jsonError = captureError(() => serializeHrMocefJson(document));
    expect(jsonError.code).toBe("hr_mocef_too_large");
    expect(jsonError.message).toContain(String(HR_MOCEF_MAX_BYTES));

    const markdownError = captureError(() => serializeHrMocefMarkdown(document));
    expect(markdownError.code).toBe("hr_mocef_too_large");
    expect(markdownError.message).toContain(String(HR_MOCEF_MAX_BYTES));
    expect(markdownError.message).not.toContain("ä");
    expect(markdownError.message).not.toContain("Synthetic bulk template");
  });
});
