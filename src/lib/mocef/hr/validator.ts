import { parseJsonStrict } from "../json";
import {
  HR_MOCEF_CATEGORIES,
  HR_MOCEF_FORMAT,
  HR_MOCEF_MAX_BYTES,
  HR_MOCEF_MAX_DATASETS,
  HR_MOCEF_MAX_ITEMS_PER_DATASET,
  HR_MOCEF_MAX_RELATIONSHIPS,
  HR_MOCEF_MAX_TEXT_LENGTH,
  HR_MOCEF_SCHEMA_VERSION,
  HrMocefContractError,
  type HrMocefCategory,
  type HrMocefExchangeV1,
} from "./types";

type JsonRecord = Record<string, unknown>;

const fail = (code: string, message: string, path: string): never => {
  throw new HrMocefContractError(code, message, path);
};

const isRecord = (value: unknown): value is JsonRecord =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const record = (value: unknown, path: string): JsonRecord => {
  if (!isRecord(value)) return fail("hr_mocef_type", "Expected object", path);
  return value;
};

const checkKeys = (value: JsonRecord, allowed: readonly string[], path: string): void => {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(value)) {
    if (!allowedSet.has(key)) fail("hr_mocef_unknown_field", "Unknown field", `${path}.${key}`);
  }
};

const stringValue = (
  value: unknown,
  path: string,
  options: { max?: number; allowEmpty?: boolean } = {},
): string => {
  const max = options.max ?? HR_MOCEF_MAX_TEXT_LENGTH;
  if (typeof value !== "string") return fail("hr_mocef_type", "Expected string", path);
  const text = value as string;
  if (!options.allowEmpty && text.trim().length === 0) fail("hr_mocef_required", "String must not be empty", path);
  if (text.length > max) fail("hr_mocef_limit", `String exceeds ${max} characters`, path);
  return text;
};

const optionalString = (value: unknown, path: string, max?: number): void => {
  if (value !== undefined) stringValue(value, path, { max, allowEmpty: true });
};

const enumValue = <T extends string>(value: unknown, allowed: readonly T[], path: string): T => {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    fail("hr_mocef_enum", "Unsupported enum value", path);
  }
  return value as T;
};

const boolValue = (value: unknown, path: string): void => {
  if (typeof value !== "boolean") fail("hr_mocef_type", "Expected boolean", path);
};

const numberValue = (value: unknown, path: string, min = Number.NEGATIVE_INFINITY): void => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min) {
    fail("hr_mocef_number", "Expected finite number within range", path);
  }
};

const stringArray = (value: unknown, path: string, max = HR_MOCEF_MAX_ITEMS_PER_DATASET): string[] => {
  if (!Array.isArray(value) || value.length > max) return fail("hr_mocef_array", "Expected bounded string array", path);
  return (value as unknown[]).map((item, index) => stringValue(item, `${path}[${index}]`, { max: 500 }));
};

const objectArray = (value: unknown, path: string, max = HR_MOCEF_MAX_ITEMS_PER_DATASET): JsonRecord[] => {
  if (!Array.isArray(value) || value.length > max) return fail("hr_mocef_array", "Expected bounded object array", path);
  return (value as unknown[]).map((item, index) => record(item, `${path}[${index}]`));
};

const isoDate = (value: unknown, path: string): void => {
  const text = stringValue(value, path, { max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) fail("hr_mocef_date", "Expected YYYY-MM-DD date", path);
  const date = new Date(`${text}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
    fail("hr_mocef_date", "Invalid calendar date", path);
  }
};

const isoDateTime = (value: unknown, path: string): void => {
  const text = stringValue(value, path, { max: 40 });
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(text)) {
    fail("hr_mocef_date", "Expected ISO date-time with explicit offset", path);
  }
  if (!Number.isFinite(Date.parse(text))) fail("hr_mocef_date", "Invalid date-time", path);
};

const uniqueStrings = (items: readonly string[], path: string): void => {
  if (new Set(items).size !== items.length) fail("hr_mocef_duplicate", "Duplicate value", path);
};

function validateOrigin(value: unknown, path: string): string[] {
  const origin = record(value, path);
  checkKeys(origin, ["kind", "module", "sourceDatasetIds", "sourceRevision", "contentHash"], path);
  enumValue(origin.kind, ["user-authored", "derived", "synthetic"] as const, `${path}.kind`);
  enumValue(origin.module, ["overview", "recruiting", "hrIntelligence", "processManagement", "communication"] as const, `${path}.module`);
  const sourceDatasetIds = origin.sourceDatasetIds === undefined
    ? []
    : stringArray(origin.sourceDatasetIds, `${path}.sourceDatasetIds`);
  uniqueStrings(sourceDatasetIds, `${path}.sourceDatasetIds`);
  optionalString(origin.sourceRevision, `${path}.sourceRevision`, 200);
  optionalString(origin.contentHash, `${path}.contentHash`, 128);
  return sourceDatasetIds;
}

function validateMissingData(value: unknown, path: string): void {
  for (const [index, item] of objectArray(value, path).entries()) {
    const itemPath = `${path}[${index}]`;
    checkKeys(item, ["field", "reason"], itemPath);
    stringValue(item.field, `${itemPath}.field`, { max: 200 });
    enumValue(item.reason, ["not-provided", "unknown", "not-applicable", "withheld", "unsupported"] as const, `${itemPath}.reason`);
  }
}

function validateJobContent(content: JsonRecord, path: string): void {
  const fields = ["title", "originalDescription", "responsibilities", "requiredQualifications", "optionalQualifications", "employmentConditions", "benefits"] as const;
  checkKeys(content, fields, path);
  for (const field of fields) optionalString(content[field], `${path}.${field}`);
}

function validateRequirementItems(value: unknown, path: string): void {
  for (const [index, item] of objectArray(value, path).entries()) {
    const itemPath = `${path}[${index}]`;
    checkKeys(item, ["id", "text", "originalText", "category", "importance", "sourceField", "sourceText"], itemPath);
    stringValue(item.id, `${itemPath}.id`, { max: 200 });
    stringValue(item.text, `${itemPath}.text`);
    stringValue(item.originalText, `${itemPath}.originalText`);
    enumValue(item.category, ["technicalCompetency", "professionalExperience", "education", "socialCompetency", "other"] as const, `${itemPath}.category`);
    enumValue(item.importance, ["mandatory", "optional"] as const, `${itemPath}.importance`);
    enumValue(item.sourceField, ["requiredQualifications", "optionalQualifications"] as const, `${itemPath}.sourceField`);
    stringValue(item.sourceText, `${itemPath}.sourceText`);
  }
}

function validateRequirementIssues(value: unknown, path: string): void {
  for (const [index, item] of objectArray(value, path).entries()) {
    const itemPath = `${path}[${index}]`;
    checkKeys(item, ["id", "kind", "explanation", "sourceText", "affectedRequirementIds", "proposedCorrection", "reviewStatus"], itemPath);
    stringValue(item.id, `${itemPath}.id`, { max: 200 });
    stringValue(item.kind, `${itemPath}.kind`, { max: 100 });
    stringValue(item.explanation, `${itemPath}.explanation`);
    stringValue(item.sourceText, `${itemPath}.sourceText`, { allowEmpty: true });
    stringArray(item.affectedRequirementIds, `${itemPath}.affectedRequirementIds`);
    stringValue(item.proposedCorrection, `${itemPath}.proposedCorrection`, { allowEmpty: true });
    enumValue(item.reviewStatus, ["requiresReview", "reviewed"] as const, `${itemPath}.reviewStatus`);
  }
}

function validateNewWorkContent(content: JsonRecord, path: string): void {
  checkKeys(content, ["findings"], path);
  if (content.findings === undefined) return;
  for (const [index, item] of objectArray(content.findings, `${path}.findings`).entries()) {
    const itemPath = `${path}.findings[${index}]`;
    checkKeys(item, ["dimension", "status", "sourceText", "explanation", "suggestion"], itemPath);
    stringValue(item.dimension, `${itemPath}.dimension`, { max: 100 });
    enumValue(item.status, ["missing", "mentioned", "ambiguous"] as const, `${itemPath}.status`);
    stringValue(item.sourceText, `${itemPath}.sourceText`, { allowEmpty: true });
    stringValue(item.explanation, `${itemPath}.explanation`);
    stringValue(item.suggestion, `${itemPath}.suggestion`);
  }
}

function validateInterviewContent(content: JsonRecord, path: string): void {
  checkKeys(content, ["objective", "agendaItems", "questions", "safetyWarnings", "mode", "suggestedDurationMinutes"], path);
  optionalString(content.objective, `${path}.objective`);
  if (content.mode !== undefined) enumValue(content.mode, ["short", "initial", "standard", "technical", "individual", "pool"] as const, `${path}.mode`);
  if (content.suggestedDurationMinutes !== undefined) numberValue(content.suggestedDurationMinutes, `${path}.suggestedDurationMinutes`, 0);
  if (content.agendaItems !== undefined) {
    for (const [index, item] of objectArray(content.agendaItems, `${path}.agendaItems`).entries()) {
      const itemPath = `${path}.agendaItems[${index}]`;
      checkKeys(item, ["id", "title", "durationMinutes", "questionIds"], itemPath);
      stringValue(item.id, `${itemPath}.id`, { max: 200 });
      stringValue(item.title, `${itemPath}.title`);
      numberValue(item.durationMinutes, `${itemPath}.durationMinutes`, 0);
      stringArray(item.questionIds, `${itemPath}.questionIds`);
    }
  }
  if (content.questions !== undefined) {
    for (const [index, item] of objectArray(content.questions, `${path}.questions`).entries()) {
      const itemPath = `${path}.questions[${index}]`;
      checkKeys(item, ["id", "category", "question", "followUps", "requirementId", "requirementSourceText"], itemPath);
      stringValue(item.id, `${itemPath}.id`, { max: 200 });
      enumValue(item.category, ["technical", "professionalExperience", "competency", "followUp"] as const, `${itemPath}.category`);
      stringValue(item.question, `${itemPath}.question`);
      stringArray(item.followUps, `${itemPath}.followUps`);
      optionalString(item.requirementId, `${itemPath}.requirementId`, 200);
      optionalString(item.requirementSourceText, `${itemPath}.requirementSourceText`);
    }
  }
  if (content.safetyWarnings !== undefined) {
    for (const [index, item] of objectArray(content.safetyWarnings, `${path}.safetyWarnings`).entries()) {
      const itemPath = `${path}.safetyWarnings[${index}]`;
      checkKeys(item, ["id", "requirementId", "sourceText", "classification", "explanation"], itemPath);
      stringValue(item.id, `${itemPath}.id`, { max: 200 });
      stringValue(item.requirementId, `${itemPath}.requirementId`, { max: 200 });
      stringValue(item.sourceText, `${itemPath}.sourceText`);
      if (item.classification !== undefined) {
        enumValue(item.classification, ["BLOCK", "REVIEW"] as const, `${itemPath}.classification`);
      }
      stringValue(item.explanation, `${itemPath}.explanation`);
    }
  }
}

function validateProcessContent(content: JsonRecord, path: string): void {
  checkKeys(content, ["source", "name", "objective", "steps"], path);
  enumValue(content.source, ["original", "proposal"] as const, `${path}.source`);
  optionalString(content.name, `${path}.name`);
  optionalString(content.objective, `${path}.objective`);
  if (content.steps === undefined) return;
  const stepIds = new Set<string>();
  const steps = objectArray(content.steps, `${path}.steps`);
  for (const [index, step] of steps.entries()) {
    const stepPath = `${path}.steps[${index}]`;
    checkKeys(step, ["id", "title", "responsibleRole", "inputs", "outputs", "dependsOn", "manual", "approvalRequired"], stepPath);
    const id = stringValue(step.id, `${stepPath}.id`, { max: 200 });
    if (stepIds.has(id)) fail("hr_mocef_duplicate", "Duplicate process step id", `${stepPath}.id`);
    stepIds.add(id);
    stringValue(step.title, `${stepPath}.title`, { allowEmpty: true });
    stringValue(step.responsibleRole, `${stepPath}.responsibleRole`, { allowEmpty: true });
    stringValue(step.inputs, `${stepPath}.inputs`, { allowEmpty: true });
    stringValue(step.outputs, `${stepPath}.outputs`, { allowEmpty: true });
    stringArray(step.dependsOn, `${stepPath}.dependsOn`);
    boolValue(step.manual, `${stepPath}.manual`);
    boolValue(step.approvalRequired, `${stepPath}.approvalRequired`);
  }
  for (const [index, step] of steps.entries()) {
    for (const dependency of stringArray(step.dependsOn, `${path}.steps[${index}].dependsOn`)) {
      if (!stepIds.has(dependency)) fail("hr_mocef_reference_missing", "Unknown process dependency", `${path}.steps[${index}].dependsOn`);
    }
  }
}

function validateDeadlineContent(content: JsonRecord, path: string): void {
  checkKeys(content, ["asOfDate", "activities"], path);
  if (content.asOfDate !== undefined && content.asOfDate !== "") isoDate(content.asOfDate, `${path}.asOfDate`);
  if (content.activities === undefined) return;
  const activityIds = new Set<string>();
  const activities = objectArray(content.activities, `${path}.activities`);
  for (const [index, item] of activities.entries()) {
    const itemPath = `${path}.activities[${index}]`;
    checkKeys(item, ["id", "stepId", "title", "responsibleRole", "dueDate", "expectedDurationDays", "dependsOnActivityIds", "confirmed", "status"], itemPath);
    const id = stringValue(item.id, `${itemPath}.id`, { max: 200 });
    if (activityIds.has(id)) fail("hr_mocef_duplicate", "Duplicate deadline activity id", `${itemPath}.id`);
    activityIds.add(id);
    stringValue(item.stepId, `${itemPath}.stepId`, { max: 200 });
    stringValue(item.title, `${itemPath}.title`, { allowEmpty: true });
    stringValue(item.responsibleRole, `${itemPath}.responsibleRole`, { allowEmpty: true });
    if (item.dueDate !== "") isoDate(item.dueDate, `${itemPath}.dueDate`);
    numberValue(item.expectedDurationDays, `${itemPath}.expectedDurationDays`, 0);
    stringArray(item.dependsOnActivityIds, `${itemPath}.dependsOnActivityIds`);
    boolValue(item.confirmed, `${itemPath}.confirmed`);
    enumValue(item.status, ["pending", "complete"] as const, `${itemPath}.status`);
  }
  for (const [index, item] of activities.entries()) {
    for (const dependency of stringArray(item.dependsOnActivityIds, `${path}.activities[${index}].dependsOnActivityIds`)) {
      if (!activityIds.has(dependency)) fail("hr_mocef_reference_missing", "Unknown deadline dependency", `${path}.activities[${index}].dependsOnActivityIds`);
    }
  }
}

function validateCommunicationContent(content: JsonRecord, path: string): void {
  checkKeys(content, ["templates"], path);
  if (content.templates === undefined) return;
  for (const [index, item] of objectArray(content.templates, `${path}.templates`).entries()) {
    const itemPath = `${path}.templates[${index}]`;
    checkKeys(item, ["templateId", "category", "subject", "body", "placeholderValues"], itemPath);
    stringValue(item.templateId, `${itemPath}.templateId`, { max: 100 });
    enumValue(item.category, ["applicant", "internal"] as const, `${itemPath}.category`);
    optionalString(item.subject, `${itemPath}.subject`);
    optionalString(item.body, `${itemPath}.body`);
    if (item.placeholderValues !== undefined) {
      const placeholders = record(item.placeholderValues, `${itemPath}.placeholderValues`);
      for (const [key, value] of Object.entries(placeholders)) {
        stringValue(key, `${itemPath}.placeholderValues key`, { max: 100 });
        stringValue(value, `${itemPath}.placeholderValues.${key}`, { allowEmpty: true });
      }
    }
  }
}

function validateApprovalContent(content: JsonRecord, path: string): void {
  checkKeys(content, ["stages", "missingResponsibilities", "potentialBottlenecks"], path);
  if (content.missingResponsibilities !== undefined) stringArray(content.missingResponsibilities, `${path}.missingResponsibilities`);
  if (content.potentialBottlenecks !== undefined) stringArray(content.potentialBottlenecks, `${path}.potentialBottlenecks`);
  if (content.stages === undefined) return;
  for (const [index, stage] of objectArray(content.stages, `${path}.stages`).entries()) {
    const stagePath = `${path}.stages[${index}]`;
    checkKeys(stage, ["id", "title", "responsibleRole", "requiredInputs", "dependsOnStageIds", "mode", "approvalRequired", "sourceStepId"], stagePath);
    stringValue(stage.id, `${stagePath}.id`, { max: 200 });
    stringValue(stage.title, `${stagePath}.title`, { allowEmpty: true });
    stringValue(stage.responsibleRole, `${stagePath}.responsibleRole`, { allowEmpty: true });
    stringValue(stage.requiredInputs, `${stagePath}.requiredInputs`, { allowEmpty: true });
    stringArray(stage.dependsOnStageIds, `${stagePath}.dependsOnStageIds`);
    enumValue(stage.mode, ["sequential", "parallel"] as const, `${stagePath}.mode`);
    boolValue(stage.approvalRequired, `${stagePath}.approvalRequired`);
    stringValue(stage.sourceStepId, `${stagePath}.sourceStepId`, { max: 200 });
  }
}

function validateReportContent(content: JsonRecord, path: string): void {
  checkKeys(content, ["metrics", "notes"], path);
  if (content.notes !== undefined) stringArray(content.notes, `${path}.notes`);
  if (content.metrics === undefined) return;
  for (const [index, metric] of objectArray(content.metrics, `${path}.metrics`).entries()) {
    const metricPath = `${path}.metrics[${index}]`;
    checkKeys(metric, ["id", "label", "value", "unit", "basis", "sourceDatasetIds"], metricPath);
    stringValue(metric.id, `${metricPath}.id`, { max: 200 });
    stringValue(metric.label, `${metricPath}.label`);
    if (metric.value !== null && typeof metric.value !== "string") numberValue(metric.value, `${metricPath}.value`);
    if (typeof metric.value === "string") stringValue(metric.value, `${metricPath}.value`, { allowEmpty: true });
    if (metric.unit !== undefined) enumValue(metric.unit, ["activities", "findings", "days"] as const, `${metricPath}.unit`);
    enumValue(metric.basis, ["measured", "estimated", "calculated", "unavailable"] as const, `${metricPath}.basis`);
    stringArray(metric.sourceDatasetIds, `${metricPath}.sourceDatasetIds`);
  }
}

function validateContent(category: HrMocefCategory, value: unknown, path: string): string[] {
  const content = record(value, path);
  switch (category) {
    case "HR-JOB": validateJobContent(content, path); break;
    case "HR-REQ":
      checkKeys(content, ["analysisState", "requirements", "issues", "reviewedIssueIds", "reviewedSafetyRequirementIds"], path);
      if (content.analysisState !== undefined) enumValue(content.analysisState, ["notRun", "current", "stale"] as const, `${path}.analysisState`);
      if (content.requirements !== undefined) validateRequirementItems(content.requirements, `${path}.requirements`);
      if (content.issues !== undefined) validateRequirementIssues(content.issues, `${path}.issues`);
      if (content.reviewedIssueIds !== undefined) stringArray(content.reviewedIssueIds, `${path}.reviewedIssueIds`);
      if (content.reviewedSafetyRequirementIds !== undefined) stringArray(content.reviewedSafetyRequirementIds, `${path}.reviewedSafetyRequirementIds`);
      break;
    case "HR-NW": validateNewWorkContent(content, path); break;
    case "HR-INT": validateInterviewContent(content, path); break;
    case "HR-PROC": validateProcessContent(content, path); break;
    case "HR-DEAD": validateDeadlineContent(content, path); break;
    case "HR-COM": validateCommunicationContent(content, path); break;
    case "HR-APP": validateApprovalContent(content, path); break;
    case "HR-REP": validateReportContent(content, path); break;
  }
  const keys = Object.keys(content);
  if (keys.length === 0) fail("hr_mocef_required", "Dataset content must include at least one selected field", path);
  return keys;
}

export function validateHrMocefExchange(value: unknown): HrMocefExchangeV1 {
  const document = record(value, "$");
  checkKeys(document, ["format", "schemaVersion", "exchangeId", "generatedAt", "sourceSystem", "sourceVersion", "supportedCategories", "datasets", "relationships", "documentContext", "visualizationContext", "aiTransportContext"], "$");
  if (document.format !== HR_MOCEF_FORMAT) fail("hr_mocef_format", "Unsupported HR MOCEF format", "$.format");
  if (document.schemaVersion !== HR_MOCEF_SCHEMA_VERSION) fail("hr_mocef_version", "Unsupported HR MOCEF schemaVersion", "$.schemaVersion");
  stringValue(document.exchangeId, "$.exchangeId", { max: 200 });
  isoDateTime(document.generatedAt, "$.generatedAt");
  if (document.sourceSystem !== "mays-jobsearch") fail("hr_mocef_source", "Unsupported source system", "$.sourceSystem");
  optionalString(document.sourceVersion, "$.sourceVersion", 100);

  const rawSupportedCategories = document.supportedCategories;
  if (!Array.isArray(rawSupportedCategories) || rawSupportedCategories.length === 0) {
    fail("hr_mocef_required", "supportedCategories must be a non-empty array", "$.supportedCategories");
  }
  const supportedCategories = rawSupportedCategories as unknown[];
  const categoryValues = supportedCategories.map((category, index) => enumValue(category, HR_MOCEF_CATEGORIES, `$.supportedCategories[${index}]`));
  uniqueStrings(categoryValues, "$.supportedCategories");

  const rawDatasets = document.datasets;
  if (!Array.isArray(rawDatasets) || rawDatasets.length > HR_MOCEF_MAX_DATASETS) {
    fail("hr_mocef_limit", `datasets exceeds ${HR_MOCEF_MAX_DATASETS}`, "$.datasets");
  }
  const datasetValues = rawDatasets as unknown[];
  const datasetIds = new Set<string>();
  const originReferences: Array<{ ids: string[]; path: string }> = [];
  datasetValues.forEach((rawDataset, index) => {
    const path = `$.datasets[${index}]`;
    const dataset = record(rawDataset, path);
    checkKeys(dataset, ["datasetId", "category", "title", "origin", "sensitivity", "includedFields", "missingData", "content"], path);
    const id = stringValue(dataset.datasetId, `${path}.datasetId`, { max: 200 });
    if (datasetIds.has(id)) fail("hr_mocef_duplicate", "Duplicate datasetId", `${path}.datasetId`);
    datasetIds.add(id);
    const category = enumValue(dataset.category, HR_MOCEF_CATEGORIES, `${path}.category`);
    if (!categoryValues.includes(category)) fail("hr_mocef_category", "Dataset category is not listed as supported", `${path}.category`);
    stringValue(dataset.title, `${path}.title`, { max: 500 });
    const originIds = validateOrigin(dataset.origin, `${path}.origin`);
    originReferences.push({ ids: originIds, path: `${path}.origin.sourceDatasetIds` });
    enumValue(dataset.sensitivity, ["synthetic", "internal", "personal", "sensitive"] as const, `${path}.sensitivity`);
    const includedFields = stringArray(dataset.includedFields, `${path}.includedFields`, 100);
    if (includedFields.length === 0) fail("hr_mocef_required", "includedFields must select at least one field", `${path}.includedFields`);
    uniqueStrings(includedFields, `${path}.includedFields`);
    if (dataset.missingData !== undefined) validateMissingData(dataset.missingData, `${path}.missingData`);
    const contentKeys = validateContent(category, dataset.content, `${path}.content`);
    if (contentKeys.length !== includedFields.length || contentKeys.some((key) => !includedFields.includes(key))) {
      fail("hr_mocef_selection", "includedFields must exactly match content keys", `${path}.includedFields`);
    }
  });

  for (const reference of originReferences) {
    for (const id of reference.ids) {
      if (!datasetIds.has(id)) fail("hr_mocef_reference_missing", "Unknown source dataset reference", reference.path);
    }
  }

  const rawRelationships = document.relationships;
  if (!Array.isArray(rawRelationships) || rawRelationships.length > HR_MOCEF_MAX_RELATIONSHIPS) {
    fail("hr_mocef_limit", `relationships exceeds ${HR_MOCEF_MAX_RELATIONSHIPS}`, "$.relationships");
  }
  const relationshipValues = rawRelationships as unknown[];
  const relationshipIds = new Set<string>();
  relationshipValues.forEach((rawRelationship, index) => {
    const path = `$.relationships[${index}]`;
    const relationship = record(rawRelationship, path);
    checkKeys(relationship, ["relationshipId", "fromDatasetId", "toDatasetId", "kind", "label"], path);
    const id = stringValue(relationship.relationshipId, `${path}.relationshipId`, { max: 200 });
    if (relationshipIds.has(id)) fail("hr_mocef_duplicate", "Duplicate relationshipId", `${path}.relationshipId`);
    relationshipIds.add(id);
    const from = stringValue(relationship.fromDatasetId, `${path}.fromDatasetId`, { max: 200 });
    const to = stringValue(relationship.toDatasetId, `${path}.toDatasetId`, { max: 200 });
    if (!datasetIds.has(from)) fail("hr_mocef_reference_missing", "Unknown relationship source", `${path}.fromDatasetId`);
    if (!datasetIds.has(to)) fail("hr_mocef_reference_missing", "Unknown relationship target", `${path}.toDatasetId`);
    enumValue(relationship.kind, ["derived_from", "references", "depends_on", "groups"] as const, `${path}.kind`);
    optionalString(relationship.label, `${path}.label`, 500);
  });

  if (document.documentContext !== undefined) validateDocumentContext(document.documentContext, "$.documentContext");
  if (document.visualizationContext !== undefined) validateVisualizationContext(document.visualizationContext, "$.visualizationContext", datasetIds);
  if (document.aiTransportContext !== undefined) validateAiTransportContext(document.aiTransportContext, "$.aiTransportContext");

  return document as unknown as HrMocefExchangeV1;
}

function validateDocumentContext(value: unknown, path: string): void {
  const context = record(value, path);
  checkKeys(context, ["documentType", "title", "suggestedSections", "outputHints", "missingData"], path);
  enumValue(context.documentType, ["job-description", "job-ad", "interview-guide", "process-description", "decision-brief", "hr-report", "communication-draft"] as const, `${path}.documentType`);
  optionalString(context.title, `${path}.title`, 500);
  stringArray(context.suggestedSections, `${path}.suggestedSections`, 100);
  if (context.outputHints !== undefined) {
    const outputHints = stringArray(context.outputHints, `${path}.outputHints`, 10);
    for (const [index, hint] of outputHints.entries()) {
      enumValue(hint, ["markdown", "json", "pdf", "docx"] as const, `${path}.outputHints[${index}]`);
    }
    uniqueStrings(outputHints, `${path}.outputHints`);
  }
  if (context.missingData !== undefined) stringArray(context.missingData, `${path}.missingData`);
}

function validateVisualizationContext(value: unknown, path: string, datasetIds: ReadonlySet<string>): void {
  const context = record(value, path);
  checkKeys(context, ["diagramType", "nodes", "edges", "layoutHint"], path);
  enumValue(context.diagramType, ["process-flow", "dependency-graph", "relationship-map", "timeline", "table"] as const, `${path}.diagramType`);
  if (context.layoutHint !== undefined) enumValue(context.layoutHint, ["top-down", "left-right", "grouped", "timeline"] as const, `${path}.layoutHint`);
  const nodeIds = new Set<string>();
  const nodes = objectArray(context.nodes, `${path}.nodes`);
  for (const [index, node] of nodes.entries()) {
    const nodePath = `${path}.nodes[${index}]`;
    checkKeys(node, ["nodeId", "datasetId", "label", "kind"], nodePath);
    const nodeId = stringValue(node.nodeId, `${nodePath}.nodeId`, { max: 200 });
    if (nodeIds.has(nodeId)) fail("hr_mocef_duplicate", "Duplicate visualization nodeId", `${nodePath}.nodeId`);
    nodeIds.add(nodeId);
    if (node.datasetId !== undefined && !datasetIds.has(stringValue(node.datasetId, `${nodePath}.datasetId`, { max: 200 }))) {
      fail("hr_mocef_reference_missing", "Unknown visualization dataset reference", `${nodePath}.datasetId`);
    }
    stringValue(node.label, `${nodePath}.label`, { max: 500 });
    optionalString(node.kind, `${nodePath}.kind`, 100);
  }
  for (const [index, edge] of objectArray(context.edges, `${path}.edges`).entries()) {
    const edgePath = `${path}.edges[${index}]`;
    checkKeys(edge, ["edgeId", "fromNodeId", "toNodeId", "relationshipKind", "label"], edgePath);
    stringValue(edge.edgeId, `${edgePath}.edgeId`, { max: 200 });
    const from = stringValue(edge.fromNodeId, `${edgePath}.fromNodeId`, { max: 200 });
    const to = stringValue(edge.toNodeId, `${edgePath}.toNodeId`, { max: 200 });
    if (!nodeIds.has(from)) fail("hr_mocef_reference_missing", "Unknown visualization source node", `${edgePath}.fromNodeId`);
    if (!nodeIds.has(to)) fail("hr_mocef_reference_missing", "Unknown visualization target node", `${edgePath}.toNodeId`);
    enumValue(edge.relationshipKind, ["derived_from", "references", "depends_on", "groups"] as const, `${edgePath}.relationshipKind`);
    optionalString(edge.label, `${edgePath}.label`, 500);
  }
}

function validateAiTransportContext(value: unknown, path: string): void {
  const context = record(value, path);
  // There is intentionally no `instructions`, `systemPrompt`, tool or endpoint field.
  checkKeys(context, ["purpose", "contentDescription", "missingData", "structureHints", "styleHints"], path);
  enumValue(context.purpose, ["summarize", "draft-document", "describe-diagram", "review"] as const, `${path}.purpose`);
  optionalString(context.contentDescription, `${path}.contentDescription`);
  if (context.missingData !== undefined) stringArray(context.missingData, `${path}.missingData`);
  if (context.structureHints !== undefined) stringArray(context.structureHints, `${path}.structureHints`);
  if (context.styleHints !== undefined) stringArray(context.styleHints, `${path}.styleHints`);
}

export function parseHrMocefJson(input: string): HrMocefExchangeV1 {
  if (new TextEncoder().encode(input).length > HR_MOCEF_MAX_BYTES) {
    fail("hr_mocef_too_large", `HR exchange exceeds ${HR_MOCEF_MAX_BYTES} bytes`, "$");
  }
  let parsed: unknown;
  try {
    parsed = parseJsonStrict(input, 32, { safeObjectKeys: true });
  } catch (error) {
    if (error instanceof HrMocefContractError) throw error;
    fail("hr_mocef_json_invalid", error instanceof Error ? error.message : "Invalid HR exchange JSON", "$");
  }
  return validateHrMocefExchange(parsed);
}

export function parseHrMocefMarkdown(input: string): HrMocefExchangeV1 {
  if (new TextEncoder().encode(input).length > HR_MOCEF_MAX_BYTES) {
    fail("hr_mocef_too_large", `HR exchange exceeds ${HR_MOCEF_MAX_BYTES} bytes`, "$");
  }
  const normalized = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const headings = [...normalized.matchAll(/^##\s+Maschinendaten\s*$/gim)];
  if (headings.length !== 1) fail("hr_mocef_machine_section", "Exactly one Maschinendaten section is required", "$");
  const sectionStart = headings[0].index! + headings[0][0].length;
  const remainder = normalized.slice(sectionStart);
  const nextHeading = remainder.search(/^##\s+/m);
  const section = nextHeading < 0 ? remainder : remainder.slice(0, nextHeading);
  const fences = [...section.matchAll(/```([^\n`]*)\n([\s\S]*?)```/g)];
  if (fences.length !== 1) fail("hr_mocef_machine_block", "Exactly one JSON machine block is required", "$");
  if (fences[0][1].trim().toLowerCase() !== "json") fail("hr_mocef_machine_block", "Machine block must be tagged json", "$");
  return parseHrMocefJson(fences[0][2]);
}
