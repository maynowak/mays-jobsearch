// JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F: content-only import detection.
//
// After a file is selected, the shared import dialog must recognize the
// document format and kind from the VALIDATED content only. The file name is
// never inspected here — there is intentionally no name/extension heuristic.
// Detection reuses the existing production validators unchanged:
//   - src/lib/mocef/parser.ts        (parseMocefMarkdown)
//   - src/lib/career/contextExchange.ts (parseCareerContextMarkdown)
// No parser logic is duplicated or weakened in this module.

import { CareerContextExchangeError, parseCareerContextMarkdown } from '../career/contextExchange';
import { parseMocefMarkdown } from '../mocef/parser';
import { MocefError, type MocefKind } from '../mocef/types';

export type ExchangeImportTarget = 'mocef' | 'career-context';

export type ExchangeImportKind = 'portfolio' | 'changes' | 'template' | 'conflict' | 'career-context';

export interface DetectedExchangeImport {
  status: 'valid' | 'invalid';
  format: 'mocef' | 'career-context' | null;
  kind: ExchangeImportKind | null;
  target: ExchangeImportTarget | null;
  errorKey?: string;
}

export interface ExchangeImportFilePayload {
  name: string;
  size: number;
  markdown: string;
}

export interface ExchangeIncomingImport {
  id: number;
  target: ExchangeImportTarget;
  file: ExchangeImportFilePayload;
}

/** MOCEF error code -> existing i18n key (same mapping the workspace shows). */
const MOCEF_ERROR_KEYS: Record<string, string> = {
  mocef_too_large: 'mocef.import.tooLarge',
  mocef_block_missing: 'mocef.import.error.missingBlock',
  mocef_block_ambiguous: 'mocef.import.error.ambiguousBlock',
  mocef_json_invalid: 'mocef.import.error.json',
  mocef_schema_unsupported: 'mocef.import.error.unsupported',
  mocef_kind_invalid: 'mocef.import.error.kind',
  mocef_schema_invalid: 'mocef.import.error.schema',
  mocef_owner_forbidden: 'mocef.import.error.owner',
  mocef_operation_unsupported: 'mocef.import.error.operation',
  mocef_expected_version_required: 'mocef.import.error.expectedVersion',
  mocef_duplicate_operation_id: 'mocef.import.error.duplicateOperation',
  mocef_storage_conflict: 'mocef.import.error.storage',
};

/** Career-context issue code -> existing i18n key (same mapping the exchange shows). */
const CAREER_ISSUE_KEYS: Record<string, string> = {
  size: 'career.context.issue.size',
  format: 'career.context.issue.format',
  schemaVersion: 'career.context.issue.schemaVersion',
  validation: 'career.context.issue.validation',
  envelope: 'career.context.issue.envelope',
  json: 'career.context.issue.json',
  'json-blocks': 'career.context.issue.jsonBlocks',
  structure: 'career.context.issue.structure',
  depth: 'career.context.issue.depth',
  'url-text': 'career.context.issue.urlText',
  url: 'career.context.issue.url',
  locator: 'career.context.issue.locator',
  confirmation: 'career.context.issue.confirmation',
  duplicate: 'career.context.issue.duplicate',
  'source-reference': 'career.context.issue.sourceReference',
  conflict: 'career.context.issue.conflict',
  'mocef-format': 'career.context.issue.mocef',
};

export function mocefImportErrorKey(code: string): string {
  return MOCEF_ERROR_KEYS[code] ?? 'mocef.import.invalid';
}

export function careerIssueErrorKey(code: string): string {
  return CAREER_ISSUE_KEYS[code] ?? 'career.context.issue.generic';
}

function errorCode(error: unknown): string {
  return error instanceof MocefError ? error.code : '';
}

function careerIssueCodes(error: unknown): string[] {
  return error instanceof CareerContextExchangeError ? error.issues.map((issue) => issue.code) : [];
}

function careerErrorKey(error: unknown): string {
  if (error instanceof CareerContextExchangeError) {
    const first = error.issues[0]?.code;
    if (first) return careerIssueErrorKey(first);
  }
  return 'career.context.errorRead';
}

function invalid(errorKey: string): DetectedExchangeImport {
  return { status: 'invalid', format: null, kind: null, target: null, errorKey };
}

/**
 * Detects the import format, document kind and target area from validated
 * Markdown content only. Never looks at a file name or extension.
 *
 * Order of the existing validators:
 * 1. parseMocefMarkdown: a valid MOCEF application document (portfolio,
 *    changes, template, conflict) is a MOCEF import.
 * 2. parseCareerContextMarkdown: a valid career-context export is a
 *    career-context import. A career document that only passes the MOCEF
 *    envelope validation (kind "career-context") must additionally pass this
 *    full career-context validation before it is accepted.
 * 3. Otherwise the content is invalid and the error key names the concrete
 *    cause of the validator that best explains the input.
 *
 * `currentTarget` only tunes the error message for input that has neither a
 * MOCEF machine block nor a valid career-context payload (e.g. arbitrary
 * prose): the source area names the expected machine block. Status, format,
 * kind and target of the detection result never depend on it.
 */
export function detectExchangeImport(
  markdown: string,
  currentTarget?: ExchangeImportTarget,
): DetectedExchangeImport {
  let mocefKind: MocefKind | 'career-context' | null = null;
  let mocefError: unknown = null;
  try {
    const parsed = parseMocefMarkdown(markdown);
    mocefKind = parsed.kind;
  } catch (error) {
    mocefError = error;
  }

  if (mocefKind !== null && mocefKind !== 'career-context') {
    return { status: 'valid', format: 'mocef', kind: mocefKind, target: 'mocef' };
  }

  // Full career-context validation, also for a MOCEF-envelope career document.
  try {
    parseCareerContextMarkdown(markdown);
    return { status: 'valid', format: 'career-context', kind: 'career-context', target: 'career-context' };
  } catch (careerError) {
    if (mocefKind === 'career-context') {
      // Envelope parsed, but the career payload itself is invalid.
      return invalid(careerErrorKey(careerError));
    }
    const code = errorCode(mocefError);
    if (careerIssueCodes(careerError).includes('mocef-format')) {
      // The content is MOCEF application data that is not a valid career
      // context: report the concrete MOCEF cause instead of a career issue.
      return invalid(mocefImportErrorKey(code));
    }
    if (code && code !== 'mocef_block_missing') {
      // A MOCEF machine block was found but failed MOCEF validation.
      return invalid(mocefImportErrorKey(code));
    }
    if (currentTarget === 'mocef') {
      // Arbitrary prose or a non-MOCEF JSON block selected in the MOCEF area:
      // the expected MOCEF machine block is missing.
      return invalid(mocefImportErrorKey('mocef_block_missing'));
    }
    return invalid(careerErrorKey(careerError));
  }
}
