import {
  CAREER_CONTEXT_FORMAT,
  CAREER_CONTEXT_SCHEMA_VERSION,
  mergeCareerContext,
  validateCareerContext,
  type CareerContextMergeConflict,
  type CareerContextV1,
} from "./knowledge";
import { sanitizeResearchUrl } from "./research";

export const CAREER_CONTEXT_MARKDOWN_MAX_BYTES = 256 * 1024;
export const CAREER_CONTEXT_MAX_ENTITIES = 500;
export const CAREER_CONTEXT_MAX_DEPTH = 8;

export interface CareerContextExchangeIssue {
  code: string;
  message: string;
  /** Safe affected field/entity name for grouped diagnostics, never personal data. */
  field?: string;
}

export class CareerContextExchangeError extends Error {
  readonly issues: CareerContextExchangeIssue[];

  constructor(message: string, issues: CareerContextExchangeIssue[] = []) {
    super(message);
    this.name = "CareerContextExchangeError";
    this.issues = issues;
  }
}

export interface CareerContextExportOptions {
  /** Locator is omitted by default because it can contain local paths or personal data. */
  includeLocator?: boolean;
}

export interface CareerContextImportPreview {
  incoming: CareerContextV1;
  errors: CareerContextExchangeIssue[];
  warnings: string[];
  additions: Record<string, number>;
  conflicts: CareerContextMergeConflict[];
  duplicateIds: string[];
  sourceErrors: string[];
  synthetic: boolean;
  requiresConfirmation: true;
}

export interface CareerContextApplyResult {
  context: CareerContextV1;
  conflicts: CareerContextMergeConflict[];
}

interface ParsedCareerContextDrops {
  extensions: boolean;
  locators: boolean;
  strengthReset: boolean;
}

// Parser-scoped dropped-field facts, so preview warnings also fire on the real
// Markdown/JSON import path after the parser has already stripped these fields.
const parsedCareerContextDrops = new WeakMap<CareerContextV1, ParsedCareerContextDrops>();

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidEntries(label: string, values: unknown): CareerContextExchangeIssue[] {
  if (!Array.isArray(values)) return [{ code: "structure", message: `${label} muss ein Array sein.`, field: label }];
  const invalid = values.some((value) => !isRecord(value) || typeof value.id !== "string");
  return invalid
    ? [{ code: "structure", message: `${label} enthält null oder nicht-objektförmige Einträge.`, field: label }]
    : [];
}

function entityCount(context: CareerContextV1): number {
  return (
    context.sources.length +
    context.facts.length +
    context.derivedMetrics.length +
    context.researchReferences.length +
    context.researchFindings.length +
    context.recommendations.length
  );
}

function allCollections(context: CareerContextV1): boolean {
  return Array.isArray(context.sources) && Array.isArray(context.facts) &&
    Array.isArray(context.derivedMetrics) && Array.isArray(context.researchReferences) &&
    Array.isArray(context.researchFindings) && Array.isArray(context.recommendations) &&
    Array.isArray(context.openQuestions);
}

function objectDepth(value: unknown, depth = 0): number {
  if (depth > CAREER_CONTEXT_MAX_DEPTH) return depth;
  if (value === null || typeof value !== "object") return depth;
  if (Array.isArray(value)) {
    return value.reduce<number>((max, item) => Math.max(max, objectDepth(item, depth + 1)), depth);
  }
  return Object.values(value as Record<string, unknown>).reduce<number>(
    (max, item) => Math.max(max, objectDepth(item, depth + 1)),
    depth,
  );
}

function duplicateIds(context: CareerContextV1): string[] {
  const collections: Array<[string, Array<{ id: string }>]> = [
    ["source", context.sources],
    ["fact", context.facts],
    ["derivedMetric", context.derivedMetrics],
    ["researchReference", context.researchReferences],
    ["researchFinding", context.researchFindings],
    ["recommendation", context.recommendations],
  ];
  const duplicates: string[] = [];
  for (const [label, values] of collections) {
    const seen = new Set<string>();
    for (const value of values) {
      if (seen.has(value.id)) duplicates.push(`${label}:${value.id}`);
      seen.add(value.id);
    }
  }
  return duplicates.sort();
}

function shapeIssues(context: CareerContextV1): CareerContextExchangeIssue[] {
  const issues: CareerContextExchangeIssue[] = [];
  if (typeof context !== "object" || context === null) {
    return [{ code: "envelope", message: "Der Kontext muss ein JSON-Objekt sein." }];
  }
  if (context.format !== CAREER_CONTEXT_FORMAT) {
    issues.push({ code: "format", message: "Unbekanntes Format; erwartet wird mays.career-context." });
  }
  if (context.schemaVersion !== CAREER_CONTEXT_SCHEMA_VERSION) {
    issues.push({ code: "schemaVersion", message: "Unbekannte Schema-Version; Import abgelehnt." });
  }
  const arrays: Array<[string, unknown]> = [
    ["sources", context.sources],
    ["facts", context.facts],
    ["derivedMetrics", context.derivedMetrics],
    ["researchReferences", context.researchReferences],
    ["researchFindings", context.researchFindings],
    ["recommendations", context.recommendations],
    ["openQuestions", context.openQuestions],
  ];
  for (const [name, value] of arrays) {
    if (!Array.isArray(value)) issues.push({ code: "structure", message: `${name} muss ein Array sein.`, field: name });
  }
  issues.push(
    ...invalidEntries("sources", context.sources),
    ...invalidEntries("facts", context.facts),
    ...invalidEntries("derivedMetrics", context.derivedMetrics),
    ...invalidEntries("researchReferences", context.researchReferences),
    ...invalidEntries("researchFindings", context.researchFindings),
    ...invalidEntries("recommendations", context.recommendations),
  );
  if (allCollections(context) && entityCount(context) > CAREER_CONTEXT_MAX_ENTITIES) {
    issues.push({
      code: "size",
      message: `Zu viele Einträge (${entityCount(context)} > ${CAREER_CONTEXT_MAX_ENTITIES}).`,
    });
  }
  if (objectDepth(context) > CAREER_CONTEXT_MAX_DEPTH) {
    issues.push({ code: "depth", message: `Verschachtelung zu tief (> ${CAREER_CONTEXT_MAX_DEPTH}).` });
  }
  return issues;
}

function validationIssues(context: CareerContextV1): CareerContextExchangeIssue[] {
  let errors: string[] = [];
  try {
    errors = validateCareerContext(context);
  } catch (error) {
    return [{ code: "validation", message: error instanceof Error ? error.message : "Validierung fehlgeschlagen." }];
  }
  return errors.map((message) => ({ code: "validation", message }));
}

function sourceReferenceErrors(context: CareerContextV1): string[] {
  const sourceIds = new Set(context.sources.map((source) => source.id));
  const errors: string[] = [];
  for (const fact of context.facts) {
    for (const sourceId of fact.sourceIds) {
      if (!sourceIds.has(sourceId)) errors.push(`fact ${fact.id} references unknown source ${sourceId}`);
    }
  }
  for (const metric of context.derivedMetrics) {
    for (const sourceId of metric.sourceIds) {
      if (!sourceIds.has(sourceId)) errors.push(`derived metric ${metric.id} references unknown source ${sourceId}`);
    }
  }
  for (const reference of context.researchReferences) {
    if (!sourceIds.has(reference.provenanceSourceId)) {
      errors.push(`reference ${reference.id} has unknown provenance source ${reference.provenanceSourceId}`);
    }
  }
  for (const finding of context.researchFindings) {
    const referenceIds = new Set(context.researchReferences.map((reference) => reference.id));
    for (const referenceId of finding.referenceIds) {
      if (!referenceIds.has(referenceId)) errors.push(`finding ${finding.id} references unknown research reference ${referenceId}`);
    }
  }
  for (const recommendation of context.recommendations) {
    for (const sourceId of recommendation.sourceIds) {
      if (!sourceIds.has(sourceId)) errors.push(`recommendation ${recommendation.id} references unknown source ${sourceId}`);
    }
  }
  return errors;
}

function assertValid(context: CareerContextV1): void {
  const issues = [...shapeIssues(context), ...validationIssues(context)];
  if (issues.length > 0) {
    throw new CareerContextExchangeError("Der Karriere-Kontext ist ungültig.", issues);
  }
}

function sanitizeResearchReferences(
  references: CareerContextV1["researchReferences"],
): { references: CareerContextV1["researchReferences"]; errors: CareerContextExchangeIssue[] } {
  const errors: CareerContextExchangeIssue[] = [];
  const sanitized = references.map((reference) => {
    const raw = reference as unknown;
    if (!isRecord(raw)) return reference;
    if (reference.url === undefined) return reference;
    const safe = sanitizeResearchUrl(reference.url);
    if (safe === null) {
      errors.push({ code: "url", message: `reference ${reference.id} has an unsafe or credential-bearing URL.` });
      return { ...reference, url: undefined };
    }
    return { ...reference, url: safe };
  });
  return { references: sanitized, errors };
}

function unsafeTextIssues(value: unknown): CareerContextExchangeIssue[] {
  const issues: CareerContextExchangeIssue[] = [];
  const visit = (node: unknown): void => {
    if (typeof node === "string") {
      const urls = node.match(/https?:\/\/[^\s<>"']+/gi) ?? [];
      for (const raw of urls) {
        const candidate = raw.replace(/[),.;:!?]+$/, "");
        const safe = sanitizeResearchUrl(candidate);
        if (safe === null || safe !== candidate || /\/(?:token|secret|password|api[-_]?key|access[-_]?token)\//i.test(candidate)) {
          issues.push({ code: "url-text", message: "Freitext enthält eine unsichere oder vertrauliche URL." });
        }
      }
      const schemeLess = [
        /(?:^|\s)([^\s:@]+:[^\s@]+@[^\s]+)/i,
        /(?:^|\s)(\/\/[^\s]+)/i,
        /(?:^|\s)((?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}\/[^\s]*(?:token|api[-_]?key|access[-_]?token)=[^\s]+)/i,
      ];
      if (schemeLess.some((pattern) => pattern.test(node))) {
        issues.push({ code: "url-text", message: "Freitext enthält eine unsichere scheme-less Referenz." });
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const entry of node) visit(entry);
      return;
    }
    if (isRecord(node)) {
      for (const entry of Object.values(node)) visit(entry);
    }
  };
  visit(value);
  return [...new Map(issues.map((issue) => [issue.message, issue])).values()];
}

function withoutStructuredUrls(context: CareerContextV1): CareerContextV1 {
  const copy = clone(context);
  copy.sources = copy.sources.map((source) => {
    const next = { ...source };
    delete next.locator;
    return next;
  });
  copy.researchReferences = copy.researchReferences.map((reference) => {
    const next = { ...reference };
    delete next.url;
    return next;
  });
  return copy;
}

export function exportCareerContextMarkdown(
  context: CareerContextV1,
  options: CareerContextExportOptions = {},
): string {
  assertValid(context);
  const textIssues = unsafeTextIssues(withoutStructuredUrls(context));
  if (textIssues.length > 0) {
    throw new CareerContextExchangeError("Karriere-Kontext enthält unsichere Freitext-URLs.", textIssues);
  }
  const safe = clone(context);
  const sanitizedReferences = sanitizeResearchReferences(safe.researchReferences);
  if (sanitizedReferences.errors.length > 0) {
    throw new CareerContextExchangeError("Karriere-Kontext enthält unsichere Referenz-URLs.", sanitizedReferences.errors);
  }
  safe.researchReferences = sanitizedReferences.references;
  const locatorErrors: CareerContextExchangeIssue[] = [];
  safe.sources = safe.sources.map((source) => {
    const next = { ...source };
    if (!options.includeLocator) {
      delete next.locator;
    } else if (next.locator !== undefined) {
      if (typeof next.locator !== "string") {
        locatorErrors.push({ code: "locator", message: `source ${source.id} has a non-string locator.` });
      } else {
        const trimmed = next.locator.trim();
        const looksLikeUrl = /[@?#=/:]/.test(trimmed) || trimmed.includes("://");
        if (looksLikeUrl) {
          const safeLocator = /^https?:\/\//i.test(trimmed) ? sanitizeResearchUrl(trimmed) : null;
          if (safeLocator === null) {
            locatorErrors.push({ code: "locator", message: `source ${source.id} has an unsafe locator URL.` });
          } else {
            next.locator = safeLocator;
          }
        } else {
          next.locator = trimmed;
        }
      }
    }
    return next;
  });
  if (locatorErrors.length > 0) {
    throw new CareerContextExchangeError("Karriere-Kontext enthält unsichere Locator-URLs.", locatorErrors);
  }
  // Extensions are intentionally not exported: they are opaque consumer data and
  // may contain local identifiers that are not part of the portable exchange.
  delete safe.extensions;
  const json = JSON.stringify(safe, null, 2).replace(/`/g, "\\u0060");
  const english = context.language === "en";
  return [
    english ? "# Mays Career Context" : "# Mays Karriere-Kontext",
    "",
    english ? `- Format: ${CAREER_CONTEXT_FORMAT}` : `- Format: ${CAREER_CONTEXT_FORMAT}`,
    english ? `- Schema version: ${CAREER_CONTEXT_SCHEMA_VERSION}` : `- Schema-Version: ${CAREER_CONTEXT_SCHEMA_VERSION}`,
    english ? `- Document: ${safe.documentId}` : `- Dokument: ${safe.documentId}`,
    english ? `- As of: ${safe.asOf}` : `- Stand: ${safe.asOf}`,
    english
      ? `- Sources: ${safe.sources.length}; facts: ${safe.facts.length}; recommendations: ${safe.recommendations.length}`
      : `- Quellen: ${safe.sources.length}; Fakten: ${safe.facts.length}; Empfehlungen: ${safe.recommendations.length}`,
    "",
    english
      ? "> This export contains no raw CV data, contact details or secrets. It is a synthetic or user-controlled exchange."
      : "> Dieser Export enthält keine CV-Rohdaten, keine Kontaktdaten und keine Secrets. Er ist ein synthetischer bzw. nutzergesteuerter Datenaustausch.",
    "",
    "```json",
    json,
    "```",
    "",
  ].join("\n");
}

function fencedJsonBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  const re = /```json[ \t]*\r?\n([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(markdown)) !== null) blocks.push(match[1]);
  return blocks;
}

export function parseCareerContextJson(input: string): CareerContextV1 {
  if (byteLength(input) > CAREER_CONTEXT_MARKDOWN_MAX_BYTES) {
    throw new CareerContextExchangeError("Der Import ist zu groß.", [
      { code: "size", message: `Maximal ${CAREER_CONTEXT_MARKDOWN_MAX_BYTES} Bytes erlaubt.` },
    ]);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch {
    throw new CareerContextExchangeError("Ungültiges JSON im Karriere-Kontext.", [
      { code: "json", message: "Der JSON-Block konnte nicht geparst werden." },
    ]);
  }
  if (typeof parsed !== "object" || parsed === null) {
    throw new CareerContextExchangeError("Ungültiger Karriere-Kontext.", [
      { code: "envelope", message: "Der JSON-Block muss ein Objekt enthalten." },
    ]);
  }
  // A MOCEF application exchange document is a different format. Report one
  // targeted format hint before generic shape/structure checks.
  if (isRecord(parsed) && parsed.format === "mays.application-exchange") {
    throw new CareerContextExchangeError("MOCEF-Bewerbungsdaten sind kein Karriere-Kontext.", [
      { code: "mocef-format", message: "MOCEF application data is not a career context." },
    ]);
  }
  const candidate = parsed as CareerContextV1;
  if (objectDepth(candidate) > CAREER_CONTEXT_MAX_DEPTH) {
    throw new CareerContextExchangeError("Karriere-Kontext abgelehnt.", [
      { code: "depth", message: `Verschachtelung zu tief (> ${CAREER_CONTEXT_MAX_DEPTH}).` },
    ]);
  }
  // Imported extensions are untrusted and unused by this exchange; do not merge
  // opaque consumer payloads into the target context.
  const droppedExtensions = isRecord(candidate.extensions) && Object.keys(candidate.extensions).length > 0;
  delete candidate.extensions;
  const issues = shapeIssues(candidate);
  if (issues.length > 0) throw new CareerContextExchangeError("Karriere-Kontext abgelehnt.", issues);
  assertValid(candidate);
  const droppedLocators = candidate.sources.some((source) => isRecord(source) && source.locator !== undefined);
  candidate.sources = candidate.sources.map((source) => {
    const next = { ...source };
    delete next.locator;
    return next;
  });
  const sanitizedReferences = sanitizeResearchReferences(candidate.researchReferences);
  if (sanitizedReferences.errors.length > 0) {
    throw new CareerContextExchangeError("Karriere-Kontext enthält unsichere Referenz-URLs.", sanitizedReferences.errors);
  }
  candidate.researchReferences = sanitizedReferences.references;
  const droppedStrength = candidate.researchFindings.some(
    (finding) => isRecord(finding) && finding.strength !== undefined && finding.strength !== "unknown",
  );
  candidate.researchFindings = candidate.researchFindings.map((finding) => ({ ...finding, strength: "unknown" }));
  parsedCareerContextDrops.set(candidate, {
    extensions: droppedExtensions,
    locators: droppedLocators,
    strengthReset: droppedStrength,
  });
  return candidate;
}

export function parseCareerContextMarkdown(markdown: string): CareerContextV1 {
  if (byteLength(markdown) > CAREER_CONTEXT_MARKDOWN_MAX_BYTES) {
    throw new CareerContextExchangeError("Der Markdown-Import ist zu groß.", [
      { code: "size", message: `Maximal ${CAREER_CONTEXT_MARKDOWN_MAX_BYTES} Bytes erlaubt.` },
    ]);
  }
  // Normalize LF/CRLF/CR-only line endings at the Markdown parse boundary so
  // CR-only exports parse; the JSON payload validation itself is unchanged.
  const normalized = markdown.replace(/\r\n?/g, "\n");
  const blocks = fencedJsonBlocks(normalized);
  if (blocks.length !== 1) {
    throw new CareerContextExchangeError("Mehrdeutiger Markdown-Import.", [
      {
        code: "json-blocks",
        message: `Genau ein JSON-Block wird erwartet; gefunden: ${blocks.length}.`,
      },
    ]);
  }
  return parseCareerContextJson(blocks[0]);
}

function additions(base: CareerContextV1, incoming: CareerContextV1): Record<string, number> {
  const collections: Array<[string, Array<{ id: string }>, Array<{ id: string }>]> = [
    ["sources", base.sources, incoming.sources],
    ["facts", base.facts, incoming.facts],
    ["derivedMetrics", base.derivedMetrics, incoming.derivedMetrics],
    ["researchReferences", base.researchReferences, incoming.researchReferences],
    ["researchFindings", base.researchFindings, incoming.researchFindings],
    ["recommendations", base.recommendations, incoming.recommendations],
  ];
  const result: Record<string, number> = {};
  for (const [name, existing, next] of collections) {
    const ids = new Set(existing.map((entry) => entry.id));
    result[name] = next.filter((entry) => !ids.has(entry.id)).length;
  }
  return result;
}

function safeRejectedInput(base: CareerContextV1): CareerContextV1 {
  return {
    format: CAREER_CONTEXT_FORMAT,
    schemaVersion: CAREER_CONTEXT_SCHEMA_VERSION,
    kind: "context-draft",
    documentId: "rejected-import",
    language: "de",
    asOf: base.asOf,
    sources: [],
    facts: [],
    derivedMetrics: [],
    researchReferences: [],
    researchFindings: [],
    recommendations: [],
    openQuestions: [],
    reviewStatus: "pending_user_review",
  };
}

function structuralPreview(
  base: CareerContextV1,
  errors: CareerContextExchangeIssue[],
): CareerContextImportPreview {
  return {
    incoming: safeRejectedInput(base),
    errors,
    warnings: [],
    additions: {
      sources: 0,
      facts: 0,
      derivedMetrics: 0,
      researchReferences: 0,
      researchFindings: 0,
      recommendations: 0,
    },
    conflicts: [],
    duplicateIds: [],
    sourceErrors: [],
    synthetic: false,
    requiresConfirmation: true,
  };
}

export function previewCareerContextImport(
  base: CareerContextV1,
  incoming: CareerContextV1,
): CareerContextImportPreview {
  assertValid(base);
  if (!isRecord(incoming)) {
    return structuralPreview(base, [{ code: "envelope", message: "Der Preview-Input muss ein Objekt sein." }]);
  }
  if ((incoming as unknown as Record<string, unknown>).format === "mays.application-exchange") {
    return structuralPreview(base, [{ code: "mocef-format", message: "MOCEF application data is not a career context." }]);
  }
  const structural = shapeIssues(incoming);
  if (structural.length > 0) return structuralPreview(base, structural);
  const textIssues = unsafeTextIssues(withoutStructuredUrls(incoming));
  if (textIssues.length > 0) return structuralPreview(base, textIssues);
  const normalized = clone(incoming);
  delete normalized.extensions;
  normalized.sources = normalized.sources.map((source) => {
    const next = { ...source };
    delete next.locator;
    return next;
  });
  const normalizedReferences = sanitizeResearchReferences(normalized.researchReferences);
  normalized.researchReferences = normalizedReferences.references;
  normalized.researchFindings = normalized.researchFindings.map((finding) => ({ ...finding, strength: "unknown" }));
  normalized.kind = "context-draft";
  normalized.reviewStatus = "pending_user_review";
  // Trust model: an import can never elevate evidence. A fact that already
  // exists in the base keeps its reviewed status; a new fact is capped at
  // "self_reported", because neither a synthetic nor a non-synthetic source is
  // verified just by being declared in the document. Provenance stays intact.
  const baseFactStatus = new Map(base.facts.map((fact) => [fact.id, fact.evidenceStatus]));
  normalized.facts = normalized.facts.map((fact) => {
    const existingStatus = baseFactStatus.get(fact.id);
    const capped = existingStatus ?? "self_reported";
    const order = ["unknown", "self_reported", "source_supported", "derived", "research_supported"];
    const finalStatus = order.indexOf(fact.evidenceStatus) <= order.indexOf(capped)
      ? fact.evidenceStatus
      : capped;
    return {
      ...fact,
      evidenceStatus: existingStatus ? existingStatus : finalStatus,
      reviewStatus: "pending_user_review",
    };
  });
  normalized.recommendations = normalized.recommendations.map((recommendation) => ({
    ...recommendation,
    status: "proposed",
  }));

  const errors = [...normalizedReferences.errors, ...shapeIssues(normalized), ...validationIssues(normalized)];
  const duplicates = duplicateIds(normalized);
  if (duplicates.length > 0) {
    errors.push({
      code: "duplicate",
      message: `Doppelte Identitäten im Import: ${duplicates.join(", ")}`,
    });
  }
  const sourceErrors = sourceReferenceErrors(normalized);
  for (const error of sourceErrors) errors.push({ code: "source-reference", message: error });
  const normalizedBase = clone(base);
  normalizedBase.researchFindings = normalizedBase.researchFindings.map((finding) => ({ ...finding, strength: "unknown" }));
  const merged = mergeCareerContext(normalizedBase, normalized);
  const synthetic =
    normalized.sources.some((source) => source.synthetic) ||
    normalized.facts.some((fact) => fact.synthetic) ||
    normalized.researchReferences.some((reference) => reference.synthetic) ||
    normalized.researchFindings.some((finding) => finding.synthetic) ||
    normalized.recommendations.some((recommendation) => recommendation.synthetic);
  const warnings: string[] = [];
  const parsedDrops = parsedCareerContextDrops.get(incoming);
  if (merged.conflicts.length > 0) warnings.push("Konflikte erfordern eine explizite Prüfung.");
  if (
    parsedDrops?.extensions === true ||
    (isRecord(incoming.extensions) && Object.keys(incoming.extensions).length > 0)
  ) {
    warnings.push("Extensions are not imported.");
  }
  if (
    parsedDrops?.locators === true ||
    incoming.sources.some((source) => isRecord(source) && source.locator !== undefined)
  ) {
    warnings.push("Source locators are removed on import.");
  }
  if (
    parsedDrops?.strengthReset === true ||
    incoming.researchFindings.some((finding) => isRecord(finding) && finding.strength !== undefined && finding.strength !== "unknown")
  ) {
    warnings.push("Research finding strength is reset to unknown.");
  }
  if (
    incoming.reviewStatus !== "pending_user_review" ||
    incoming.facts.some((fact) => isRecord(fact) && fact.reviewStatus !== "pending_user_review") ||
    incoming.recommendations.some((recommendation) => isRecord(recommendation) && recommendation.status !== "proposed")
  ) {
    warnings.push("Review status is reset to pending_user_review/proposed on import.");
  }
  return {
    incoming: normalized,
    errors,
    warnings,
    additions: additions(base, normalized),
    conflicts: merged.conflicts,
    duplicateIds: duplicates,
    sourceErrors,
    synthetic,
    requiresConfirmation: true,
  };
}

export function applyCareerContextImport(
  base: CareerContextV1,
  preview: CareerContextImportPreview,
  confirmed: boolean,
): CareerContextApplyResult {
  if (confirmed !== true) {
    throw new CareerContextExchangeError("Import nicht bestätigt.", [
      { code: "confirmation", message: "Der Import darf erst nach expliziter Benutzerprüfung übernommen werden." },
    ]);
  }
  if (preview.errors.length > 0) {
    throw new CareerContextExchangeError("Import enthält Fehler.", preview.errors);
  }
  const checked = previewCareerContextImport(base, preview.incoming);
  if (checked.errors.length > 0 || checked.conflicts.length > 0) {
    throw new CareerContextExchangeError("Import ist nicht konfliktfrei.", [
      ...checked.errors,
      ...checked.conflicts.map((conflict) => ({
        code: "conflict",
        message: `${conflict.entity}:${conflict.id} — ${conflict.reason}`,
      })),
    ]);
  }
  const normalizedBase = clone(base);
  normalizedBase.researchFindings = normalizedBase.researchFindings.map((finding) => ({ ...finding, strength: "unknown" }));
  const merged = mergeCareerContext(normalizedBase, checked.incoming);
  return {
    context: {
      ...merged.context,
      reviewStatus: "pending_user_review",
    },
    conflicts: merged.conflicts,
  };
}

export function parseAndPreviewCareerContextMarkdown(
  base: CareerContextV1,
  markdown: string,
): CareerContextImportPreview {
  return previewCareerContextImport(base, parseCareerContextMarkdown(markdown));
}
