import { collectHrMocefReferenceWarnings } from './exportReferenceWarnings';
import {
  parseHrMocefJson,
  parseHrMocefMarkdown,
} from './validator';
import {
  HR_MOCEF_MAX_BYTES,
  HrMocefContractError,
  type HrMocefCategory,
  type HrMocefExchangeV1,
} from './types';

export type HrMocefImportFormat = 'json' | 'markdown';
export type HrMocefSemanticStatus = 'VALID' | 'WARNING' | 'INVALID' | 'NOT_FULLY_VERIFIED';
export type HrMocefImportFailureStage = 'INVALID_FILE' | 'INVALID_FORMAT' | 'INVALID_CONTRACT';

export type HrMocefImportErrorCode =
  | 'FILE_TOO_LARGE'
  | 'INVALID_FILE_SIZE'
  | 'INVALID_UTF8'
  | 'MULTIPLE_BOM'
  | 'EMPTY_FILE'
  | 'UNSUPPORTED_EXTENSION'
  | 'EXTENSION_CONTENT_MISMATCH'
  | 'AMBIGUOUS_CONTENT'
  | 'FILE_READ_FAILED'
  | 'INVALID_FORMAT'
  | 'UNSUPPORTED_CONTRACT';

export class HrMocefImportError extends Error {
  readonly stage: HrMocefImportFailureStage;
  readonly code: HrMocefImportErrorCode;

  constructor(stage: HrMocefImportFailureStage, code: HrMocefImportErrorCode) {
    super(code);
    this.name = 'HrMocefImportError';
    this.stage = stage;
    this.code = code;
  }
}

export interface HrMocefImportFile {
  name: string;
  size: number;
  arrayBuffer: () => Promise<ArrayBuffer>;
}

export interface HrMocefSemanticFinding {
  status: 'WARNING' | 'NOT_FULLY_VERIFIED';
  datasetId: string;
  category: HrMocefCategory;
  field: string;
  missingDatasetIds?: string[];
}

export interface HrMocefImportAnalysis {
  format: HrMocefImportFormat;
  fileName: string;
  fileSize: number;
  document: HrMocefExchangeV1;
  formatStatus: 'VALID';
  contractStatus: 'VALID';
  semanticStatus: HrMocefSemanticStatus;
  findings: HrMocefSemanticFinding[];
  categoryCount: number;
  datasetCount: number;
  fieldCount: number;
  validatedReferenceClasses: readonly string[];
}

const MAX_BYTES = HR_MOCEF_MAX_BYTES;

const UNVERIFIED_REFERENCE_FIELDS: Partial<Record<HrMocefCategory, readonly string[]>> = {
  'HR-REQ': [
    'requirements[].id (uniqueness)',
    'issues[].id (uniqueness)',
    'issues[].affectedRequirementIds',
    'reviewedIssueIds',
    'reviewedSafetyRequirementIds (target type unspecified in v1)',
  ],
  'HR-INT': [
    'agendaItems[].id (uniqueness)',
    'agendaItems[].questionIds',
    'questions[].id (uniqueness)',
    'questions[].requirementId',
    'safetyWarnings[].id (uniqueness)',
    'safetyWarnings[].requirementId',
  ],
  'HR-DEAD': ['activities[].stepId (cross-dataset HR-PROC reference)'],
  'HR-APP': [
    'stages[].id (uniqueness)',
    'stages[].dependsOnStageIds',
    'stages[].sourceStepId (cross-dataset HR-PROC reference)',
  ],
  'HR-COM': ['templates[].templateId (native-template allowlist/uniqueness)'],
  'HR-REP': ['metrics[].id (uniqueness)'],
};

const hasNonEmptyArray = (value: unknown): boolean => Array.isArray(value) && value.length > 0;

const contentHasUnverifiedReferences = (category: HrMocefCategory, content: Record<string, unknown>): boolean => {
  switch (category) {
    case 'HR-REQ':
      return hasNonEmptyArray(content.requirements)
        || hasNonEmptyArray(content.issues)
        || hasNonEmptyArray(content.reviewedIssueIds)
        || hasNonEmptyArray(content.reviewedSafetyRequirementIds);
    case 'HR-INT':
      return hasNonEmptyArray(content.agendaItems)
        || hasNonEmptyArray(content.questions)
        || hasNonEmptyArray(content.safetyWarnings);
    case 'HR-DEAD':
      return Array.isArray(content.activities)
        && content.activities.some((activity) => Boolean(activity) && typeof activity === 'object');
    case 'HR-APP':
      return hasNonEmptyArray(content.stages);
    case 'HR-COM':
      return hasNonEmptyArray(content.templates);
    case 'HR-REP':
      return hasNonEmptyArray(content.metrics);
    case 'HR-JOB':
    case 'HR-NW':
    case 'HR-PROC':
      return false;
  }
};

function semanticFindings(document: HrMocefExchangeV1): HrMocefSemanticFinding[] {
  const findings: HrMocefSemanticFinding[] = collectHrMocefReferenceWarnings(document).map((warning) => ({
    status: 'WARNING',
    datasetId: warning.datasetId,
    category: warning.category,
    field: warning.field,
    missingDatasetIds: warning.missingDatasetIds,
  }));

  for (const dataset of document.datasets) {
    const fields = UNVERIFIED_REFERENCE_FIELDS[dataset.category];
    if (!fields || !contentHasUnverifiedReferences(dataset.category, dataset.content as Record<string, unknown>)) continue;
    findings.push({
      status: 'NOT_FULLY_VERIFIED',
      datasetId: dataset.datasetId,
      category: dataset.category,
      field: fields.join('; '),
    });
  }
  return findings;
}

function parseErrorStage(error: unknown): HrMocefImportFailureStage {
  if (!(error instanceof HrMocefContractError)) return 'INVALID_FORMAT';
  if (['hr_mocef_format', 'hr_mocef_version', 'hr_mocef_source', 'hr_mocef_json_invalid', 'hr_mocef_machine_section', 'hr_mocef_machine_block'].includes(error.code)) {
    return 'INVALID_FORMAT';
  }
  return 'INVALID_CONTRACT';
}

function parseContent(text: string, format: HrMocefImportFormat): HrMocefExchangeV1 | null {
  try {
    return format === 'json' ? parseHrMocefJson(text) : parseHrMocefMarkdown(text);
  } catch {
    return null;
  }
}

function parseContentOrThrow(text: string, extensionFormat: HrMocefImportFormat): HrMocefExchangeV1 {
  const json = parseContent(text, 'json');
  const markdown = parseContent(text, 'markdown');
  if (json && markdown) throw new HrMocefImportError('INVALID_FORMAT', 'AMBIGUOUS_CONTENT');
  const detectedFormat: HrMocefImportFormat | null = json ? 'json' : markdown ? 'markdown' : null;
  if (detectedFormat && detectedFormat !== extensionFormat) {
    throw new HrMocefImportError('INVALID_FORMAT', 'EXTENSION_CONTENT_MISMATCH');
  }
  if (detectedFormat === 'json' && json) return json;
  if (detectedFormat === 'markdown' && markdown) return markdown;

  try {
    return extensionFormat === 'json' ? parseHrMocefJson(text) : parseHrMocefMarkdown(text);
  } catch (error) {
    if (error instanceof HrMocefContractError && parseErrorStage(error) === 'INVALID_CONTRACT') {
      throw new HrMocefImportError('INVALID_CONTRACT', 'UNSUPPORTED_CONTRACT');
    }
    throw new HrMocefImportError('INVALID_FORMAT', 'INVALID_FORMAT');
  }
}

export async function analyzeHrMocefImportFile(file: HrMocefImportFile): Promise<HrMocefImportAnalysis> {
  if (!Number.isFinite(file.size) || file.size < 0) {
    throw new HrMocefImportError('INVALID_FILE', 'INVALID_FILE_SIZE');
  }
  if (file.size > MAX_BYTES) throw new HrMocefImportError('INVALID_FILE', 'FILE_TOO_LARGE');

  const extension = file.name.toLowerCase().split('.').pop();
  const format: HrMocefImportFormat | null = extension === 'json'
    ? 'json'
    : extension === 'md'
      ? 'markdown'
      : null;
  if (!format) throw new HrMocefImportError('INVALID_FORMAT', 'UNSUPPORTED_EXTENSION');

  let bytes: ArrayBuffer;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    throw new HrMocefImportError('INVALID_FILE', 'FILE_READ_FAILED');
  }
  if (bytes.byteLength > MAX_BYTES) throw new HrMocefImportError('INVALID_FILE', 'FILE_TOO_LARGE');

  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new HrMocefImportError('INVALID_FILE', 'INVALID_UTF8');
  }
  if (text.startsWith('\uFEFF')) text = text.slice(1);
  if (text.startsWith('\uFEFF')) throw new HrMocefImportError('INVALID_FILE', 'MULTIPLE_BOM');
  if (new TextEncoder().encode(text).byteLength > MAX_BYTES) {
    throw new HrMocefImportError('INVALID_FILE', 'FILE_TOO_LARGE');
  }
  if (!text.trim()) throw new HrMocefImportError('INVALID_FILE', 'EMPTY_FILE');

  const document = parseContentOrThrow(text, format);
  const findings = semanticFindings(document);
  const semanticStatus: HrMocefSemanticStatus = findings.some((finding) => finding.status === 'NOT_FULLY_VERIFIED')
    ? 'NOT_FULLY_VERIFIED'
    : findings.some((finding) => finding.status === 'WARNING')
      ? 'WARNING'
      : 'VALID';
  const categories = new Set(document.datasets.map((dataset) => dataset.category));
  return {
    format,
    fileName: file.name,
    fileSize: file.size,
    document,
    formatStatus: 'VALID',
    contractStatus: 'VALID',
    semanticStatus,
    findings,
    categoryCount: categories.size,
    datasetCount: document.datasets.length,
    fieldCount: document.datasets.reduce((total, dataset) => total + dataset.includedFields.length, 0),
    validatedReferenceClasses: [
      'origin.sourceDatasetIds',
      'relationships.fromDatasetId/toDatasetId',
      'visualizationContext.datasetId/node IDs',
      'HR-PROC.steps[].id/dependsOn',
      'HR-DEAD.activities[].id/dependsOnActivityIds',
    ],
  };
}

export const HR_MOCEF_IMPORT_MAX_BYTES = MAX_BYTES;
