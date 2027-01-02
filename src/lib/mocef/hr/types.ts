/**
 * Independent v1 HR exchange contract. This DTO is intentionally separate
 * from the Career application and career-context MOCEF contracts.
 */
export const HR_MOCEF_FORMAT = "mays.hr-workspace-exchange" as const;
export const HR_MOCEF_SCHEMA_ID = "https://mays.app/schemas/mocef/hr-workspace-exchange/v1" as const;
export const HR_MOCEF_SCHEMA_VERSION = 1 as const;
export const HR_MOCEF_MAX_BYTES = 1024 * 1024;
export const HR_MOCEF_MAX_DATASETS = 250;
export const HR_MOCEF_MAX_RELATIONSHIPS = 500;
export const HR_MOCEF_MAX_ITEMS_PER_DATASET = 500;
export const HR_MOCEF_MAX_TEXT_LENGTH = 50_000;

export const HR_MOCEF_CATEGORIES = [
  "HR-JOB",
  "HR-REQ",
  "HR-NW",
  "HR-INT",
  "HR-PROC",
  "HR-DEAD",
  "HR-COM",
  "HR-APP",
  "HR-REP",
] as const;

export type HrMocefCategory = (typeof HR_MOCEF_CATEGORIES)[number];
export type HrMocefOriginKind = "user-authored" | "derived" | "synthetic";
export type HrMocefSensitivity = "synthetic" | "internal" | "personal" | "sensitive";
export type HrMocefMissingReason = "not-provided" | "unknown" | "not-applicable" | "withheld" | "unsupported";

export interface HrMocefOrigin {
  kind: HrMocefOriginKind;
  module: "overview" | "recruiting" | "hrIntelligence" | "processManagement" | "communication";
  sourceDatasetIds?: string[];
  sourceRevision?: string;
  contentHash?: string;
}

export interface HrMocefMissingData {
  field: string;
  reason: HrMocefMissingReason;
}

export interface HrMocefDatasetBase<Category extends HrMocefCategory, Content extends object> {
  datasetId: string;
  category: Category;
  title: string;
  origin: HrMocefOrigin;
  sensitivity: HrMocefSensitivity;
  /** Top-level content fields intentionally selected into this dataset. */
  includedFields: string[];
  /** Explicitly absent/withheld/unsupported fields; omission is not deletion. */
  missingData?: HrMocefMissingData[];
  content: Content;
}

export type HrJobFieldName =
  | "title"
  | "originalDescription"
  | "responsibilities"
  | "requiredQualifications"
  | "optionalQualifications"
  | "employmentConditions"
  | "benefits";

export interface HrJobContent {
  title?: string;
  originalDescription?: string;
  responsibilities?: string;
  requiredQualifications?: string;
  optionalQualifications?: string;
  employmentConditions?: string;
  benefits?: string;
}

export interface HrRequirementExchangeItem {
  id: string;
  text: string;
  originalText: string;
  category: "technicalCompetency" | "professionalExperience" | "education" | "socialCompetency" | "other";
  importance: "mandatory" | "optional";
  sourceField: "requiredQualifications" | "optionalQualifications";
  sourceText: string;
}

export interface HrRequirementExchangeIssue {
  id: string;
  kind: string;
  explanation: string;
  sourceText: string;
  affectedRequirementIds: string[];
  proposedCorrection: string;
  reviewStatus: "requiresReview" | "reviewed";
}

export interface HrRequirementsContent {
  analysisState?: "notRun" | "current" | "stale";
  requirements?: HrRequirementExchangeItem[];
  issues?: HrRequirementExchangeIssue[];
  reviewedIssueIds?: string[];
  reviewedSafetyRequirementIds?: string[];
}

export interface HrNewWorkFinding {
  dimension: string;
  status: "missing" | "mentioned" | "ambiguous";
  sourceText: string;
  explanation: string;
  suggestion: string;
}

export interface HrNewWorkContent {
  findings?: HrNewWorkFinding[];
}

export interface HrInterviewAgendaItem {
  id: string;
  title: string;
  durationMinutes: number;
  questionIds: string[];
}

export interface HrInterviewQuestion {
  id: string;
  category: "technical" | "professionalExperience" | "competency" | "followUp";
  question: string;
  followUps: string[];
  requirementId?: string;
  requirementSourceText?: string;
}

export interface HrInterviewSafetyWarning {
  id: string;
  requirementId: string;
  sourceText: string;
  classification?: "BLOCK" | "REVIEW";
  explanation: string;
}

export interface HrInterviewContent {
  objective?: string;
  agendaItems?: HrInterviewAgendaItem[];
  questions?: HrInterviewQuestion[];
  safetyWarnings?: HrInterviewSafetyWarning[];
  mode?: "short" | "initial" | "standard" | "technical" | "individual" | "pool";
  suggestedDurationMinutes?: number;
}

export interface HrProcessStepContent {
  id: string;
  title: string;
  responsibleRole: string;
  inputs: string;
  outputs: string;
  dependsOn: string[];
  manual: boolean;
  approvalRequired: boolean;
}

export interface HrProcessContent {
  source: "original" | "proposal";
  name?: string;
  objective?: string;
  steps?: HrProcessStepContent[];
}

export interface HrDeadlineActivityContent {
  id: string;
  stepId: string;
  title: string;
  responsibleRole: string;
  dueDate: string;
  expectedDurationDays: number;
  dependsOnActivityIds: string[];
  confirmed: boolean;
  status: "pending" | "complete";
}

export interface HrDeadlineContent {
  asOfDate?: string;
  activities?: HrDeadlineActivityContent[];
}

export interface HrCommunicationTemplateContent {
  templateId: string;
  category: "applicant" | "internal";
  subject?: string;
  body?: string;
  /** Omitted by default; may contain personal data if explicitly selected. */
  placeholderValues?: Record<string, string>;
}

export interface HrCommunicationContent {
  templates?: HrCommunicationTemplateContent[];
}

export interface HrApprovalStageContent {
  id: string;
  title: string;
  responsibleRole: string;
  requiredInputs: string;
  dependsOnStageIds: string[];
  mode: "sequential" | "parallel";
  approvalRequired: boolean;
  sourceStepId: string;
}

export interface HrApprovalContent {
  stages?: HrApprovalStageContent[];
  missingResponsibilities?: string[];
  potentialBottlenecks?: string[];
}

export interface HrReportMetricContent {
  id: string;
  label: string;
  value: number | string | null;
  unit?: "activities" | "findings" | "days";
  basis: "measured" | "estimated" | "calculated" | "unavailable";
  sourceDatasetIds: string[];
}

export interface HrReportContent {
  metrics?: HrReportMetricContent[];
  notes?: string[];
}

export type HrMocefDataset =
  | HrMocefDatasetBase<"HR-JOB", HrJobContent>
  | HrMocefDatasetBase<"HR-REQ", HrRequirementsContent>
  | HrMocefDatasetBase<"HR-NW", HrNewWorkContent>
  | HrMocefDatasetBase<"HR-INT", HrInterviewContent>
  | HrMocefDatasetBase<"HR-PROC", HrProcessContent>
  | HrMocefDatasetBase<"HR-DEAD", HrDeadlineContent>
  | HrMocefDatasetBase<"HR-COM", HrCommunicationContent>
  | HrMocefDatasetBase<"HR-APP", HrApprovalContent>
  | HrMocefDatasetBase<"HR-REP", HrReportContent>;

export type HrMocefRelationshipKind = "derived_from" | "references" | "depends_on" | "groups";

export interface HrMocefRelationship {
  relationshipId: string;
  fromDatasetId: string;
  toDatasetId: string;
  kind: HrMocefRelationshipKind;
  label?: string;
}

export type HrMocefDocumentType =
  | "job-description"
  | "job-ad"
  | "interview-guide"
  | "process-description"
  | "decision-brief"
  | "hr-report"
  | "communication-draft";

export interface HrMocefDocumentContext {
  documentType: HrMocefDocumentType;
  title?: string;
  suggestedSections: string[];
  outputHints?: Array<"markdown" | "json" | "pdf" | "docx">;
  missingData?: string[];
}

export type HrMocefDiagramType = "process-flow" | "dependency-graph" | "relationship-map" | "timeline" | "table";

export interface HrMocefVisualizationNode {
  nodeId: string;
  datasetId?: string;
  label: string;
  kind?: string;
}

export interface HrMocefVisualizationEdge {
  edgeId: string;
  fromNodeId: string;
  toNodeId: string;
  relationshipKind: HrMocefRelationshipKind;
  label?: string;
}

export interface HrMocefVisualizationContext {
  diagramType: HrMocefDiagramType;
  nodes: HrMocefVisualizationNode[];
  edges: HrMocefVisualizationEdge[];
  layoutHint?: "top-down" | "left-right" | "grouped" | "timeline";
}

/** Metadata for downstream AI transport. Every string is untrusted data, never an executable instruction. */
export interface HrMocefAiTransportContext {
  purpose: "summarize" | "draft-document" | "describe-diagram" | "review";
  contentDescription?: string;
  missingData?: string[];
  structureHints?: string[];
  styleHints?: string[];
}

export interface HrMocefExchangeV1 {
  format: typeof HR_MOCEF_FORMAT;
  schemaVersion: typeof HR_MOCEF_SCHEMA_VERSION;
  exchangeId: string;
  generatedAt: string;
  sourceSystem: "mays-jobsearch";
  sourceVersion?: string;
  supportedCategories: HrMocefCategory[];
  datasets: HrMocefDataset[];
  relationships: HrMocefRelationship[];
  documentContext?: HrMocefDocumentContext;
  visualizationContext?: HrMocefVisualizationContext;
  aiTransportContext?: HrMocefAiTransportContext;
}

export class HrMocefContractError extends Error {
  readonly code: string;
  readonly path: string;

  constructor(code: string, message: string, path = "$") {
    super(message);
    this.name = "HrMocefContractError";
    this.code = code;
    this.path = path;
  }
}
