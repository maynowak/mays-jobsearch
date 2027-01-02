import {
  HR_MOCEF_FORMAT,
  HR_MOCEF_SCHEMA_VERSION,
  HrMocefContractError,
  type HrMocefDataset,
  type HrMocefExchangeV1,
  type HrMocefOrigin,
  type HrMocefRelationship,
} from "./types";
import { validateHrMocefExchange } from "./validator";
import {
  resolveHrMocefSelection,
  type HrMocefBuildMetadata,
  type HrMocefExportSelection,
  type HrMocefReadModelInput,
  type HrMocefResolvedSelectionItem,
} from "./exportSelection";

const compareCodeUnits = (left: string, right: string): number =>
  left < right ? -1 : left > right ? 1 : 0;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const fail = (code: string, message: string, path: string): never => {
  throw new HrMocefContractError(code, message, path);
};

function omitNestedPlaceholderValues(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.map((entry) => {
    if (!isRecord(entry) || !Object.prototype.hasOwnProperty.call(entry, "placeholderValues")) {
      return entry;
    }
    const stripped = { ...entry };
    delete stripped.placeholderValues;
    return stripped;
  });
}

function projectDataset(
  item: HrMocefResolvedSelectionItem,
  selectedDatasetIds: ReadonlySet<string>,
): HrMocefDataset {
  const source = item.dataset as unknown as {
    datasetId: string;
    category: string;
    title: string;
    origin: HrMocefOrigin;
    sensitivity: HrMocefDataset["sensitivity"];
    missingData?: HrMocefDataset["missingData"];
    content: Record<string, unknown>;
  };
  const content: Record<string, unknown> = {};
  for (const field of item.fields) {
    const value = source.content[field];
    content[field] = source.category === "HR-COM" && field === "templates" && !item.includeSensitiveValues
      ? omitNestedPlaceholderValues(value)
      : value;
  }

  const origin: HrMocefOrigin = { ...source.origin };
  if (origin.sourceDatasetIds !== undefined) {
    const filtered = origin.sourceDatasetIds
      .filter((datasetId) => selectedDatasetIds.has(datasetId))
      .sort(compareCodeUnits);
    if (filtered.length > 0) origin.sourceDatasetIds = filtered;
    else delete origin.sourceDatasetIds;
  }

  const projected: Record<string, unknown> = {
    datasetId: source.datasetId,
    category: source.category,
    title: source.title,
    origin,
    sensitivity: source.sensitivity,
    includedFields: [...item.fields],
    content,
  };
  if (source.missingData !== undefined) {
    projected.missingData = source.missingData.map((entry) => ({ ...entry }));
  }
  return projected as unknown as HrMocefDataset;
}

/**
 * Pure W1 export builder: projects an explicit HR-MOCEF selection from the
 * existing read model into a validated HrMocefExchangeV1 document.
 *
 * No UI, download, import, persistence, network, external AI or clock/random
 * state is involved. Caller-supplied metadata keeps output deterministic.
 */
export function buildHrMocefExchange(
  readModel: HrMocefReadModelInput,
  selection: HrMocefExportSelection,
  metadata: HrMocefBuildMetadata,
): HrMocefExchangeV1 {
  if (!isRecord(metadata)) {
    return fail("hr_mocef_selection_invalid", "Expected metadata object", "$.metadata");
  }
  const resolved = resolveHrMocefSelection(readModel, selection);

  const projectedDatasets = resolved.items.map((item) => projectDataset(item, resolved.datasetIds));
  const supportedCategories = [...new Set(projectedDatasets.map((dataset) => dataset.category))];

  const projectedRelationships = (readModel.relationships as readonly HrMocefRelationship[])
    .filter((relationship) =>
      resolved.datasetIds.has(relationship.fromDatasetId)
      && resolved.datasetIds.has(relationship.toDatasetId))
    .map((relationship) => ({ ...relationship }))
    .sort((left, right) => compareCodeUnits(left.relationshipId, right.relationshipId));

  const document: Record<string, unknown> = {
    format: HR_MOCEF_FORMAT,
    schemaVersion: HR_MOCEF_SCHEMA_VERSION,
    exchangeId: metadata.exchangeId,
    generatedAt: metadata.generatedAt,
    ...(metadata.sourceVersion !== undefined ? { sourceVersion: metadata.sourceVersion } : {}),
    sourceSystem: "mays-jobsearch",
    supportedCategories,
    datasets: projectedDatasets,
    relationships: projectedRelationships,
  };

  return validateHrMocefExchange(document);
}
