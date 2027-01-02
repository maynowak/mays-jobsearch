import { describe, expect, it } from "vitest";
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from "./fixtures";
import { buildHrMocefExchange } from "./exportBuilder";
import type {
  HrMocefBuildMetadata,
  HrMocefExportSelection,
  HrMocefReadModelInput,
} from "./exportSelection";
import {
  HR_MOCEF_CATEGORIES,
  HrMocefContractError,
  type HrMocefDataset,
  type HrMocefRelationship,
} from "./types";
import { parseHrMocefJson, parseHrMocefMarkdown, validateHrMocefExchange } from "./validator";
import { serializeHrMocefJson, serializeHrMocefMarkdown } from "./serializer";

const metadata: HrMocefBuildMetadata = {
  exchangeId: "synthetic-hr-exchange-w1",
  generatedAt: "2026-12-28T10:00:00.000Z",
  sourceVersion: "2.18.0-w1-test",
};

function fixtureReadModel(): HrMocefReadModelInput {
  const clone = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
  return {
    datasets: clone.datasets as unknown as HrMocefDataset[],
    relationships: clone.relationships as unknown as HrMocefRelationship[],
  };
}

function selectAll(readModel: HrMocefReadModelInput): HrMocefExportSelection {
  return {
    datasets: readModel.datasets.map((dataset) => ({
      datasetId: dataset.datasetId,
      fields: [...dataset.includedFields],
    })),
  };
}

function expectContractError(action: () => unknown, code: string, path?: string): void {
  try {
    action();
    throw new Error(`Expected HrMocefContractError ${code}`);
  } catch (error) {
    expect(error).toBeInstanceOf(HrMocefContractError);
    const contractError = error as HrMocefContractError;
    expect(contractError.code).toBe(code);
    if (path) expect(contractError.path).toContain(path);
  }
}

describe("HR MOCEF W1 export builder / selection projection", () => {
  it("W1-UT-01 projects one selected category and validates the document", () => {
    const readModel = fixtureReadModel();
    const job = readModel.datasets.find((dataset) => dataset.category === "HR-JOB");
    expect(job).toBeDefined();
    if (!job) return;

    const document = buildHrMocefExchange(
      readModel,
      { datasets: [{ datasetId: job.datasetId, fields: ["requiredQualifications"] }] },
      metadata,
    );

    expect(document.format).toBe("mays.hr-workspace-exchange");
    expect(document.schemaVersion).toBe(1);
    expect(document.sourceSystem).toBe("mays-jobsearch");
    expect(document.exchangeId).toBe(metadata.exchangeId);
    expect(document.generatedAt).toBe(metadata.generatedAt);
    expect(document.sourceVersion).toBe(metadata.sourceVersion);
    expect(document.supportedCategories).toEqual(["HR-JOB"]);
    expect(document.datasets).toHaveLength(1);
    expect(document.datasets[0].datasetId).toBe(job.datasetId);
    expect(document.datasets[0].includedFields).toEqual(["requiredQualifications"]);
    expect(document.datasets[0].content).toEqual({ requiredQualifications: "Kubernetes; Terraform" });
    expect(document.relationships).toEqual([]);
    expect(validateHrMocefExchange(document)).toEqual(document);
  });

  it("W1-UT-02 projects multiple categories and only relationships with selected endpoints", () => {
    const readModel = fixtureReadModel();
    const job = readModel.datasets.find((dataset) => dataset.datasetId === "dataset-job-01");
    const requirements = readModel.datasets.find((dataset) => dataset.datasetId === "dataset-req-01");
    expect(job).toBeDefined();
    expect(requirements).toBeDefined();
    if (!job || !requirements) return;

    const document = buildHrMocefExchange(
      readModel,
      {
        datasets: [
          { datasetId: requirements.datasetId, fields: [...requirements.includedFields] },
          { datasetId: job.datasetId, fields: [...job.includedFields] },
        ],
      },
      metadata,
    );

    expect(document.supportedCategories).toEqual(["HR-JOB", "HR-REQ"]);
    expect(document.datasets.map((dataset) => dataset.datasetId)).toEqual(["dataset-job-01", "dataset-req-01"]);
    expect(document.relationships.map((relationship) => relationship.relationshipId)).toEqual(["rel-req-job"]);
    expect(document.datasets[1].origin.sourceDatasetIds).toEqual(["dataset-job-01"]);
    expect(validateHrMocefExchange(document)).toEqual(document);
  });

  it("W1-UT-03 projects all nine categories in canonical order", () => {
    const readModel = fixtureReadModel();
    const selection = {
      datasets: [...selectAll(readModel).datasets].reverse(),
    };
    const document = buildHrMocefExchange(readModel, selection, metadata);

    expect(document.supportedCategories).toEqual([...HR_MOCEF_CATEGORIES]);
    expect(document.datasets).toHaveLength(9);
    expect(document.datasets.map((dataset) => dataset.category)).toEqual([...HR_MOCEF_CATEGORIES]);
    expect(validateHrMocefExchange(document)).toEqual(document);
  });

  it("W1-UT-04 projects only explicitly selected fields with matching includedFields", () => {
    const readModel = fixtureReadModel();
    const job = readModel.datasets.find((dataset) => dataset.category === "HR-JOB");
    expect(job).toBeDefined();
    if (!job) return;

    const document = buildHrMocefExchange(
      readModel,
      { datasets: [{ datasetId: job.datasetId, fields: ["title"] }] },
      metadata,
    );
    const projected = document.datasets[0];

    expect(projected.includedFields).toEqual(["title"]);
    expect(Object.keys(projected.content)).toEqual(["title"]);
    expect(projected.content).toEqual({ title: "Cloud Engineer (synthetic)" });
    expect(projected.content).not.toHaveProperty("requiredQualifications");
    expect(projected.includedFields).not.toContain("requiredQualifications");
  });

  it("W1-UT-05 rejects empty and invalid selections with structured errors", () => {
    const readModel = fixtureReadModel();
    const job = readModel.datasets.find((dataset) => dataset.category === "HR-JOB");
    expect(job).toBeDefined();
    if (!job) return;
    const firstField = job.includedFields[0];

    expectContractError(
      () => buildHrMocefExchange(readModel, { datasets: [] }, metadata),
      "hr_mocef_selection_empty",
      "$.selection.datasets",
    );
    expectContractError(
      () => buildHrMocefExchange(readModel, { datasets: [{ datasetId: job.datasetId, fields: [] }] }, metadata),
      "hr_mocef_selection_fields_empty",
      "$.selection.datasets[0].fields",
    );
    expectContractError(
      () => buildHrMocefExchange(readModel, { datasets: [{ datasetId: "missing-dataset", fields: [firstField] }] }, metadata),
      "hr_mocef_selection_dataset_unknown",
      "$.selection.datasets[0].datasetId",
    );
    expectContractError(
      () => buildHrMocefExchange(
        readModel,
        {
          datasets: [
            { datasetId: job.datasetId, fields: [firstField] },
            { datasetId: job.datasetId, fields: [firstField] },
          ],
        },
        metadata,
      ),
      "hr_mocef_selection_dataset_duplicate",
      "$.selection.datasets[1].datasetId",
    );
    expectContractError(
      () => buildHrMocefExchange(readModel, { datasets: [{ datasetId: job.datasetId, fields: ["missingField"] }] }, metadata),
      "hr_mocef_selection_field_unknown",
      "$.selection.datasets[0].fields[0]",
    );
    expectContractError(
      () => buildHrMocefExchange(
        readModel,
        { datasets: [{ datasetId: job.datasetId, fields: [firstField, firstField] }] },
        metadata,
      ),
      "hr_mocef_selection_field_duplicate",
      "$.selection.datasets[0].fields[1]",
    );
    expectContractError(
      () => buildHrMocefExchange(readModel, selectAll(readModel), { ...metadata, generatedAt: "not-a-date" }),
      "hr_mocef_date",
      "$.generatedAt",
    );
  });

  it("W1-UT-06 filters top-level origin and relationship references to selected endpoints", () => {
    const readModel = fixtureReadModel();
    const requirements = readModel.datasets.find((dataset) => dataset.datasetId === "dataset-req-01");
    expect(requirements).toBeDefined();
    if (!requirements) return;

    const document = buildHrMocefExchange(
      readModel,
      { datasets: [{ datasetId: requirements.datasetId, fields: [...requirements.includedFields] }] },
      metadata,
    );

    expect(document.datasets[0].origin.kind).toBe("derived");
    expect(document.datasets[0].origin.sourceDatasetIds).toBeUndefined();
    expect(document.relationships).toEqual([]);
    expect(validateHrMocefExchange(document)).toEqual(document);

    const report = readModel.datasets.find((dataset) => dataset.datasetId === "dataset-report-01");
    expect(report).toBeDefined();
    if (!report) return;
    const reportDocument = buildHrMocefExchange(
      readModel,
      { datasets: [{ datasetId: report.datasetId, fields: [...report.includedFields] }] },
      metadata,
    );
    const reportMetrics = (reportDocument.datasets[0].content as unknown as {
      metrics: Array<{ sourceDatasetIds: string[] }>;
    }).metrics;
    expect(reportMetrics[0].sourceDatasetIds).toEqual(["dataset-process-01"]);
    expect(reportDocument.datasets[0].origin.sourceDatasetIds).toBeUndefined();
    expect(validateHrMocefExchange(reportDocument)).toEqual(reportDocument);
  });

  it("W1-UT-07 produces deterministic canonical output independent of caller order", () => {
    const readModel = fixtureReadModel();
    const selection = selectAll(readModel);
    const reversedSelection: HrMocefExportSelection = {
      datasets: [...selection.datasets].reverse().map((item) => ({
        ...item,
        fields: [...item.fields].reverse(),
      })),
    };
    const reversedReadModel: HrMocefReadModelInput = {
      datasets: [...readModel.datasets].reverse(),
      relationships: [...readModel.relationships].reverse(),
    };

    const first = buildHrMocefExchange(readModel, selection, metadata);
    const second = buildHrMocefExchange(readModel, selection, metadata);
    const reordered = buildHrMocefExchange(reversedReadModel, reversedSelection, metadata);

    expect(serializeHrMocefJson(first)).toBe(serializeHrMocefJson(second));
    expect(serializeHrMocefJson(first)).toBe(serializeHrMocefJson(reordered));
    expect(first.datasets.map((dataset) => dataset.category)).toEqual([...HR_MOCEF_CATEGORIES]);
    expect(first.datasets.every((dataset) => dataset.includedFields.every((field, index, fields) =>
      index === 0 || (fields[index - 1] ?? "") < field))).toBe(true);
    expect(first.relationships.map((relationship) => relationship.relationshipId)).toEqual(
      [...first.relationships.map((relationship) => relationship.relationshipId)].sort(),
    );
  });

  it("W1-UT-08 remains compatible with the existing validator, parser and serializer", () => {
    const readModel = fixtureReadModel();
    const document = buildHrMocefExchange(readModel, selectAll(readModel), metadata);
    const json = serializeHrMocefJson(document);
    const markdown = serializeHrMocefMarkdown(document);

    expect(validateHrMocefExchange(document)).toEqual(document);
    expect(parseHrMocefJson(json)).toEqual(document);
    expect(parseHrMocefMarkdown(markdown)).toEqual(document);
    expect(() => buildHrMocefExchange(
      { datasets: "invalid" as unknown as HrMocefReadModelInput["datasets"], relationships: [] },
      selectAll(readModel),
      metadata,
    )).toThrowError(HrMocefContractError);
  });

  it("W1-UT-09 applies privacy-safe defaults for HR-COM placeholder values and preserves provenance", () => {
    const readModel = fixtureReadModel();
    const communication = readModel.datasets.find((dataset) => dataset.category === "HR-COM");
    expect(communication).toBeDefined();
    if (!communication) return;
    const communicationContent = communication.content as unknown as {
      templates: Array<Record<string, unknown>>;
    };
    communicationContent.templates[0] = {
      ...communicationContent.templates[0],
      placeholderValues: { candidateName: "Synthetic Candidate" },
    };

    const defaultDocument = buildHrMocefExchange(
      readModel,
      { datasets: [{ datasetId: communication.datasetId, fields: ["templates"] }] },
      metadata,
    );
    const defaultTemplate = (defaultDocument.datasets[0].content as unknown as {
      templates: Array<Record<string, unknown>>;
    }).templates[0];
    expect(defaultTemplate).not.toHaveProperty("placeholderValues");
    expect(defaultTemplate.templateId).toBe("applicationAcknowledgement");
    expect(defaultDocument.datasets[0].origin).toEqual(communication.origin);
    expect(defaultDocument.datasets[0].origin.kind).toBe("user-authored");
    expect(defaultDocument.datasets[0].sensitivity).toBe("synthetic");
    expect(communicationContent.templates[0].placeholderValues).toEqual({ candidateName: "Synthetic Candidate" });

    const explicitDocument = buildHrMocefExchange(
      readModel,
      { datasets: [{ datasetId: communication.datasetId, fields: ["templates"], includeSensitiveValues: true }] },
      metadata,
    );
    const explicitTemplate = (explicitDocument.datasets[0].content as unknown as {
      templates: Array<Record<string, unknown>>;
    }).templates[0];
    expect(explicitTemplate.placeholderValues).toEqual({ candidateName: "Synthetic Candidate" });
    expect(validateHrMocefExchange(explicitDocument)).toEqual(explicitDocument);
  });

  it("W1-UT-10 does not mutate the read model, selection or metadata and adds no optional contexts", () => {
    const readModel = fixtureReadModel();
    const selection = selectAll(readModel);
    const readModelBefore = structuredClone(readModel);
    const selectionBefore = structuredClone(selection);
    const metadataBefore = structuredClone(metadata);

    const document = buildHrMocefExchange(readModel, selection, metadata);

    expect(readModel).toEqual(readModelBefore);
    expect(selection).toEqual(selectionBefore);
    expect(metadata).toEqual(metadataBefore);
    expect(document).not.toHaveProperty("documentContext");
    expect(document).not.toHaveProperty("visualizationContext");
    expect(document).not.toHaveProperty("aiTransportContext");
  });

  it("W1-UT-11 does not invent datasets for empty categories or missing sources", () => {
    const readModel = fixtureReadModel();
    const withoutJob: HrMocefReadModelInput = {
      datasets: readModel.datasets.filter((dataset) => dataset.category !== "HR-JOB"),
      relationships: readModel.relationships.filter((relationship) =>
        relationship.fromDatasetId !== "dataset-job-01" && relationship.toDatasetId !== "dataset-job-01"),
    };
    expectContractError(
      () => buildHrMocefExchange(
        withoutJob,
        { datasets: [{ datasetId: "dataset-job-01", fields: ["title"] }] },
        metadata,
      ),
      "hr_mocef_selection_dataset_unknown",
      "$.selection.datasets[0].datasetId",
    );

    const newWork = withoutJob.datasets.find((dataset) => dataset.category === "HR-NW");
    expect(newWork).toBeDefined();
    if (!newWork) return;
    const document = buildHrMocefExchange(
      withoutJob,
      { datasets: [{ datasetId: newWork.datasetId, fields: ["findings"] }] },
      metadata,
    );
    expect(document.supportedCategories).toEqual(["HR-NW"]);
    expect(document.datasets).toHaveLength(1);
    expect(document.datasets[0].origin.sourceDatasetIds).toBeUndefined();
    expect(validateHrMocefExchange(document)).toEqual(document);
  });

  it("W1-UT-12 stays within the W1 schema/output scope and rejects invalid opt-in metadata", () => {
    const readModel = fixtureReadModel();
    const job = readModel.datasets.find((dataset) => dataset.category === "HR-JOB");
    expect(job).toBeDefined();
    if (!job) return;
    const document = buildHrMocefExchange(
      readModel,
      { datasets: [{ datasetId: job.datasetId, fields: ["title"] }] },
      metadata,
    );

    expect(document.format).toBe("mays.hr-workspace-exchange");
    expect(document.schemaVersion).toBe(1);
    expect(document.sourceSystem).toBe("mays-jobsearch");
    expect(document).not.toHaveProperty("documentContext");
    expect(document).not.toHaveProperty("visualizationContext");
    expect(document).not.toHaveProperty("aiTransportContext");
    expectContractError(
      () => buildHrMocefExchange(
        readModel,
        {
          datasets: [{
            datasetId: job.datasetId,
            fields: ["title"],
            includeSensitiveValues: "yes" as unknown as boolean,
          }],
        },
        metadata,
      ),
      "hr_mocef_selection_invalid",
      "includeSensitiveValues",
    );
  });
});
