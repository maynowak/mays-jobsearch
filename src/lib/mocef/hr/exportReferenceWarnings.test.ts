import { describe, expect, it } from "vitest";
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from "./fixtures";
import { buildHrMocefExchange } from "./exportBuilder";
import type { HrMocefDataset, HrMocefRelationship } from "./types";
import { collectHrMocefReferenceWarnings } from "./exportReferenceWarnings";

const metadata = {
  exchangeId: "synthetic-reference-warning-test",
  generatedAt: "2026-12-28T10:00:00.000Z",
};

function readModel() {
  const clone = structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1);
  return {
    datasets: clone.datasets as unknown as HrMocefDataset[],
    relationships: clone.relationships as unknown as HrMocefRelationship[],
  };
}

describe("HR MOCEF W2 reference warning helper", () => {
  it("reports content-internal dataset references missing from a partial selection", () => {
    const model = readModel();
    const report = model.datasets.find((dataset) => dataset.datasetId === "dataset-report-01");
    expect(report).toBeDefined();
    if (!report) return;
    const document = buildHrMocefExchange(
      model,
      { datasets: [{ datasetId: report.datasetId, fields: ["metrics"] }] },
      metadata,
    );
    expect(collectHrMocefReferenceWarnings(document)).toEqual([
      {
        datasetId: "dataset-report-01",
        category: "HR-REP",
        field: "metrics[].sourceDatasetIds",
        missingDatasetIds: ["dataset-process-01"],
      },
    ]);
  });

  it("returns no warning when the referenced process dataset is included", () => {
    const model = readModel();
    const report = model.datasets.find((dataset) => dataset.datasetId === "dataset-report-01");
    const process = model.datasets.find((dataset) => dataset.datasetId === "dataset-process-01");
    expect(report).toBeDefined();
    expect(process).toBeDefined();
    if (!report || !process) return;
    const document = buildHrMocefExchange(
      model,
      {
        datasets: [
          { datasetId: report.datasetId, fields: ["metrics"] },
          { datasetId: process.datasetId, fields: ["source"] },
        ],
      },
      metadata,
    );
    expect(collectHrMocefReferenceWarnings(document)).toEqual([]);
  });
});
