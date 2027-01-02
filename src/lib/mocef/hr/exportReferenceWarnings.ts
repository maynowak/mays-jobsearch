import type { HrMocefCategory, HrMocefExchangeV1 } from "./types";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export interface HrMocefReferenceWarning {
  datasetId: string;
  category: HrMocefCategory;
  field: string;
  missingDatasetIds: string[];
}

/**
 * W2 OPTION_A_WARN_AND_DISCLOSE helper. It is read-only diagnostics and does
 * not change the W1 document or the v1 validator.
 */
export function collectHrMocefReferenceWarnings(document: HrMocefExchangeV1): HrMocefReferenceWarning[] {
  const includedDatasetIds = new Set(document.datasets.map((dataset) => dataset.datasetId));
  const warnings: HrMocefReferenceWarning[] = [];

  for (const dataset of document.datasets) {
    if (dataset.category !== "HR-REP") continue;
    const content = dataset.content as unknown as { metrics?: unknown };
    if (!Array.isArray(content.metrics)) continue;
    const missing = new Set<string>();
    for (const metric of content.metrics) {
      if (!isRecord(metric) || !Array.isArray(metric.sourceDatasetIds)) continue;
      for (const sourceId of metric.sourceDatasetIds) {
        if (typeof sourceId === "string" && !includedDatasetIds.has(sourceId)) missing.add(sourceId);
      }
    }
    if (missing.size > 0) {
      warnings.push({
        datasetId: dataset.datasetId,
        category: dataset.category,
        field: "metrics[].sourceDatasetIds",
        missingDatasetIds: [...missing].sort(),
      });
    }
  }

  return warnings;
}
