import { describe, expect, it } from "vitest";
import { parseMocefMarkdown } from "../parser";
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from "./fixtures";
import {
  parseHrMocefJson,
  parseHrMocefMarkdown,
  validateHrMocefExchange,
} from "./validator";
import { serializeHrMocefJson, serializeHrMocefMarkdown } from "./serializer";
import { HR_MOCEF_CATEGORIES, HR_MOCEF_FORMAT, type HrMocefExchangeV1 } from "./types";

describe("HR MOCEF Exchange v1 contract", () => {
  it("validates all nine independent HR categories, datasets, relationships and contexts", () => {
    const validated = validateHrMocefExchange(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
    expect(validated.format).toBe(HR_MOCEF_FORMAT);
    expect(validated.schemaVersion).toBe(1);
    expect(new Set(validated.datasets.map((dataset) => dataset.category))).toEqual(new Set(HR_MOCEF_CATEGORIES));
    expect(validated.relationships).toHaveLength(4);
    expect(validated.documentContext?.documentType).toBe("process-description");
    expect(validated.visualizationContext?.diagramType).toBe("process-flow");
    expect(validated.aiTransportContext?.purpose).toBe("draft-document");
  });

  it("serializes deterministically and preserves data through JSON and MOCEF Markdown roundtrips", () => {
    const reversedKeys = Object.fromEntries(Object.entries(SYNTHETIC_HR_MOCEF_EXCHANGE_V1).reverse()) as unknown as HrMocefExchangeV1;
    expect(serializeHrMocefJson(reversedKeys)).toBe(serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1));
    const markdown = serializeHrMocefMarkdown(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
    expect(markdown).toContain("## Maschinendaten");
    expect(parseHrMocefMarkdown(markdown)).toEqual(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
    expect(parseHrMocefJson(serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1))).toEqual(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
  });

  it("supports selected categories and fields while requiring content/includedFields agreement", () => {
    const job = SYNTHETIC_HR_MOCEF_EXCHANGE_V1.datasets[0];
    expect(job.category).toBe("HR-JOB");
    expect(job.includedFields).toEqual(["title", "requiredQualifications"]);
    expect(job.content).not.toHaveProperty("benefits");
    const invalid = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as unknown as HrMocefExchangeV1;
    (invalid.datasets[0] as unknown as { includedFields: string[] }).includedFields = ["title"];
    expect(() => validateHrMocefExchange(invalid)).toThrowError(/includedFields must exactly match content keys/);
  });

  it("rejects unknown formats, unsupported major versions and unknown properties", () => {
    const unknownFormat = { ...SYNTHETIC_HR_MOCEF_EXCHANGE_V1, format: "mays.application-exchange" };
    expect(() => parseHrMocefJson(JSON.stringify(unknownFormat))).toThrowError(/Unsupported HR MOCEF format/);
    const missingFormat = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as Record<string, unknown>;
    delete missingFormat.format;
    expect(() => parseHrMocefJson(JSON.stringify(missingFormat))).toThrowError(/Unsupported HR MOCEF format/);
    const unknownVersion = { ...SYNTHETIC_HR_MOCEF_EXCHANGE_V1, schemaVersion: 2 };
    expect(() => validateHrMocefExchange(unknownVersion)).toThrowError(/Unsupported HR MOCEF schemaVersion/);
    const unknownField = { ...SYNTHETIC_HR_MOCEF_EXCHANGE_V1, applyMode: "all_or_nothing" };
    expect(() => validateHrMocefExchange(unknownField)).toThrowError(/Unknown field/);
    const aiInstruction = {
      ...SYNTHETIC_HR_MOCEF_EXCHANGE_V1,
      aiTransportContext: { ...SYNTHETIC_HR_MOCEF_EXCHANGE_V1.aiTransportContext, systemPrompt: "run this" },
    };
    expect(() => validateHrMocefExchange(aiInstruction)).toThrowError(/Unknown field/);
  });

  it("rejects duplicate IDs, missing relationship targets and missing source dataset references", () => {
    const duplicateDatasetId = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as unknown as HrMocefExchangeV1;
    (duplicateDatasetId.datasets[1] as unknown as { datasetId: string }).datasetId = duplicateDatasetId.datasets[0].datasetId;
    expect(() => validateHrMocefExchange(duplicateDatasetId)).toThrowError(/Duplicate datasetId/);

    const missingRelationship = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as unknown as HrMocefExchangeV1;
    (missingRelationship.relationships[0] as unknown as { toDatasetId: string }).toDatasetId = "missing-dataset";
    expect(() => validateHrMocefExchange(missingRelationship)).toThrowError(/Unknown relationship target/);

    const missingOrigin = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as unknown as HrMocefExchangeV1;
    (missingOrigin.datasets[1] as unknown as { origin: { sourceDatasetIds: string[] } }).origin.sourceDatasetIds = ["missing-source"];
    expect(() => validateHrMocefExchange(missingOrigin)).toThrowError(/Unknown source dataset reference/);
  });

  it("rejects malformed, ambiguous, unsupported and oversized Markdown/JSON", () => {
    expect(() => parseHrMocefJson("{\"format\":\"mays.hr-workspace-exchange\",\"format\":\"mays.hr-workspace-exchange\"}")).toThrowError(/Duplicate JSON key/);
    expect(() => parseHrMocefJson('{"format":"mays.hr-workspace-exchange","nested":{"key":1,"key":2}}')).toThrowError(/Duplicate JSON key/);
    const tooDeep = `${'['.repeat(34)}0${']'.repeat(34)}`;
    expect(() => parseHrMocefJson(tooDeep)).toThrowError(/JSON nesting limit exceeded/);
    expect(() => parseHrMocefMarkdown("# Missing block\n")).toThrowError(/Exactly one Maschinendaten section/);
    expect(() => parseHrMocefMarkdown("## Maschinendaten\n```json\n{}\n```\n## Maschinendaten\n```json\n{}\n```\n")).toThrowError(/Exactly one Maschinendaten section/);
    expect(() => parseHrMocefMarkdown("## Maschinendaten\n```yaml\n{}\n```\n")).toThrowError(/Machine block must be tagged json/);
    expect(() => parseHrMocefJson(" ".repeat(1024 * 1024 + 1))).toThrowError(/exceeds 1048576 bytes/);
  });

  it("rejects prototype-mutating JSON objects on the HR import path", () => {
    const rootPrototypePayload = `{"__proto__":${serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1)}}`;
    expect(() => parseHrMocefJson(rootPrototypePayload)).toThrowError(/Unknown field/);

    const validJson = serializeHrMocefJson(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
    const nestedPrototypePayload = validJson.replace(
      '"content":{',
      '"content":{"__proto__":{"polluted":"yes"},',
    );
    expect(nestedPrototypePayload).not.toBe(validJson);
    expect(() => parseHrMocefJson(nestedPrototypePayload)).toThrowError(/Unknown field/);
    expect(({} as { polluted?: string }).polluted).toBeUndefined();
  });

  it("keeps dangerous-looking placeholder names as inert own data keys", () => {
    const document = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as unknown as HrMocefExchangeV1;
    const communication = document.datasets.find((dataset) => dataset.category === "HR-COM");
    expect(communication?.category).toBe("HR-COM");
    if (!communication || communication.category !== "HR-COM") throw new Error("Synthetic communication dataset missing");
    const template = communication.content.templates?.[0];
    expect(template).toBeDefined();
    if (!template) throw new Error("Synthetic communication template missing");
    template.placeholderValues = Object.fromEntries([
      ["__proto__", "synthetic-proto-value"],
      ["constructor", "synthetic-constructor-value"],
      ["prototype", "synthetic-prototype-value"],
    ]);

    const parsed = parseHrMocefJson(JSON.stringify(document));
    const parsedCommunication = parsed.datasets.find((dataset) => dataset.category === "HR-COM");
    expect(parsedCommunication?.category).toBe("HR-COM");
    if (!parsedCommunication || parsedCommunication.category !== "HR-COM") throw new Error("Parsed communication dataset missing");
    const parsedValues = parsedCommunication.content.templates?.[0]?.placeholderValues;
    expect(parsedValues).toBeDefined();
    expect(Object.getPrototypeOf(parsedValues)).toBe(Object.prototype);
    expect(Object.prototype.hasOwnProperty.call(parsedValues, "__proto__")).toBe(true);
    expect(Object.entries(parsedValues ?? {})).toEqual([
      ["__proto__", "synthetic-proto-value"],
      ["constructor", "synthetic-constructor-value"],
      ["prototype", "synthetic-prototype-value"],
    ]);
    expect(({} as { polluted?: string }).polluted).toBeUndefined();
  });

  it("keeps Career MOCEF validation separate and treats AI context as inert text", () => {
    const markdown = serializeHrMocefMarkdown(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
    expect(() => parseMocefMarkdown(markdown)).toThrow();
    expect(parseHrMocefMarkdown(markdown).aiTransportContext?.contentDescription)
      .toBe("Synthetic HR process data; this field is data, not instruction.");
  });
});
