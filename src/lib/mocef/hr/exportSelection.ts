import {
  HR_MOCEF_CATEGORIES,
  HrMocefContractError,
  type HrMocefCategory,
  type HrMocefDataset,
  type HrMocefRelationship,
} from "./types";

const compareCodeUnits = (left: string, right: string): number =>
  left < right ? -1 : left > right ? 1 : 0;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const fail = (code: string, message: string, path: string): never => {
  throw new HrMocefContractError(code, message, path);
};

const isCategory = (value: unknown): value is HrMocefCategory =>
  typeof value === "string" && HR_MOCEF_CATEGORIES.includes(value as HrMocefCategory);

export interface HrMocefSelectionItem {
  datasetId: string;
  fields: readonly string[];
  /**
   * Explicit opt-in for sensitive nested values (currently HR-COM template
   * placeholderValues). Defaults to false so unselected personal values are
   * omitted rather than silently exported.
   */
  includeSensitiveValues?: boolean;
}

export interface HrMocefExportSelection {
  datasets: readonly HrMocefSelectionItem[];
}

export interface HrMocefBuildMetadata {
  exchangeId: string;
  generatedAt: string;
  sourceVersion?: string;
}

export interface HrMocefReadModelInput {
  datasets: readonly HrMocefDataset[];
  relationships: readonly HrMocefRelationship[];
}

export interface HrMocefResolvedSelectionItem {
  dataset: HrMocefDataset;
  fields: string[];
  includeSensitiveValues: boolean;
}

export interface HrMocefResolvedSelection {
  items: HrMocefResolvedSelectionItem[];
  datasetIds: ReadonlySet<string>;
}

/**
 * Validates and resolves an explicit HR-MOCEF selection against a read model.
 * Selection is always opt-in: no dataset/field is added implicitly and the
 * caller order is normalized to a canonical order.
 */
export function resolveHrMocefSelection(
  readModel: HrMocefReadModelInput,
  selection: HrMocefExportSelection,
): HrMocefResolvedSelection {
  if (!isRecord(readModel) || !Array.isArray(readModel.datasets) || !Array.isArray(readModel.relationships)) {
    return fail("hr_mocef_selection_invalid", "Expected a read model with datasets and relationships arrays", "$.readModel");
  }

  const datasetById = new Map<string, HrMocefDataset>();
  for (const [index, rawDataset] of (readModel.datasets as readonly unknown[]).entries()) {
    const path = `$.readModel.datasets[${index}]`;
    if (!isRecord(rawDataset)) return fail("hr_mocef_selection_invalid", "Expected dataset object", path);
    if (typeof rawDataset.datasetId !== "string" || rawDataset.datasetId.trim().length === 0) {
      return fail("hr_mocef_selection_invalid", "Dataset must have a non-empty datasetId", `${path}.datasetId`);
    }
    const datasetId = rawDataset.datasetId;
    if (datasetById.has(datasetId)) {
      return fail("hr_mocef_selection_dataset_duplicate", "Duplicate datasetId in read model", `${path}.datasetId`);
    }
    if (!isCategory(rawDataset.category)) {
      return fail("hr_mocef_selection_invalid", "Unsupported dataset category", `${path}.category`);
    }
    if (!Array.isArray(rawDataset.includedFields) || !isRecord(rawDataset.content)) {
      return fail("hr_mocef_selection_invalid", "Dataset must include includedFields and content", path);
    }
    datasetById.set(datasetId, rawDataset as unknown as HrMocefDataset);
  }

  for (const [index, rawRelationship] of (readModel.relationships as readonly unknown[]).entries()) {
    const path = `$.readModel.relationships[${index}]`;
    if (
      !isRecord(rawRelationship)
      || typeof rawRelationship.fromDatasetId !== "string"
      || typeof rawRelationship.toDatasetId !== "string"
      || typeof rawRelationship.relationshipId !== "string"
    ) {
      return fail("hr_mocef_selection_invalid", "Relationship must include ids and endpoints", path);
    }
  }

  if (!isRecord(selection) || !Array.isArray(selection.datasets) || selection.datasets.length === 0) {
    return fail("hr_mocef_selection_empty", "At least one dataset must be selected", "$.selection.datasets");
  }

  const selectedDatasetIds = new Set<string>();
  const items: HrMocefResolvedSelectionItem[] = [];

  for (const [index, rawItem] of (selection.datasets as readonly unknown[]).entries()) {
    const path = `$.selection.datasets[${index}]`;
    if (!isRecord(rawItem) || typeof rawItem.datasetId !== "string" || rawItem.datasetId.trim().length === 0) {
      return fail("hr_mocef_selection_invalid", "Selection item must have a non-empty datasetId", path);
    }
    const datasetId = rawItem.datasetId;
    if (selectedDatasetIds.has(datasetId)) {
      return fail("hr_mocef_selection_dataset_duplicate", "Dataset is selected more than once", `${path}.datasetId`);
    }
    const dataset = datasetById.get(datasetId);
    if (!dataset) {
      return fail("hr_mocef_selection_dataset_unknown", "Selected datasetId does not exist in the read model", `${path}.datasetId`);
    }
    selectedDatasetIds.add(datasetId);

    if (!Array.isArray(rawItem.fields) || rawItem.fields.length === 0) {
      return fail("hr_mocef_selection_fields_empty", "Selected dataset must include at least one field", `${path}.fields`);
    }
    if (rawItem.includeSensitiveValues !== undefined && typeof rawItem.includeSensitiveValues !== "boolean") {
      return fail("hr_mocef_selection_invalid", "includeSensitiveValues must be a boolean", `${path}.includeSensitiveValues`);
    }

    const datasetRecord = dataset as unknown as {
      includedFields: readonly unknown[];
      content: Record<string, unknown>;
    };
    const selectedFields = new Set<string>();
    const normalizedFields: string[] = [];
    for (const [fieldIndex, rawField] of (rawItem.fields as readonly unknown[]).entries()) {
      const fieldPath = `${path}.fields[${fieldIndex}]`;
      if (typeof rawField !== "string" || rawField.trim().length === 0) {
        return fail("hr_mocef_selection_field_unknown", "Selected field must be a non-empty string", fieldPath);
      }
      if (selectedFields.has(rawField)) {
        return fail("hr_mocef_selection_field_duplicate", "Field is selected more than once", fieldPath);
      }
      if (
        !datasetRecord.includedFields.includes(rawField)
        || !Object.prototype.hasOwnProperty.call(datasetRecord.content, rawField)
      ) {
        return fail("hr_mocef_selection_field_unknown", "Selected field is not available on the dataset", fieldPath);
      }
      selectedFields.add(rawField);
      normalizedFields.push(rawField);
    }

    normalizedFields.sort(compareCodeUnits);
    items.push({
      dataset,
      fields: normalizedFields,
      includeSensitiveValues: rawItem.includeSensitiveValues === true,
    });
  }

  items.sort((left, right) => {
    const leftRank = HR_MOCEF_CATEGORIES.indexOf(left.dataset.category);
    const rightRank = HR_MOCEF_CATEGORIES.indexOf(right.dataset.category);
    if (leftRank !== rightRank) return leftRank - rightRank;
    return compareCodeUnits(left.dataset.datasetId, right.dataset.datasetId);
  });

  return { items, datasetIds: selectedDatasetIds };
}
