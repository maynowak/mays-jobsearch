import { parseJsonStrict } from "./json";
import {
  MOCEF_APPLICATION_FORMAT,
  MOCEF_CAREER_FORMAT,
  MOCEF_MAX_BYTES,
  MOCEF_MAX_OPERATIONS,
  MOCEF_MAX_SNAPSHOT,
  MOCEF_SCHEMA_VERSION,
  MocefError,
  type MocefApplicationDocument,
  type MocefCareerDocument,
  type MocefDocument,
  type MocefKind,
  type MocefOperation,
  type MocefSnapshot,
  type MocefTarget,
} from "./types";

const HEADING = /^##\s+Maschinendaten\s*$/im;
const FENCE = /```([^\n]*)\n([\s\S]*?)\n```/g;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T/;
const STATUSES = new Set(["draft", "submitted", "feedback", "interview", "offer", "rejected", "withdrawn"]);
const CHANNELS = new Set(["online", "email", "portal", "postal", "other"]);
const KINDS = new Set(["template", "changes", "portfolio", "conflict"]);
const SCOPES = new Set(["template", "changes_only", "selected_fields", "full_authorized", "conflict_report"]);
const STORAGES = new Set(["session", "ris", "external"]);
const EXTENSION_KEY = /^[a-z0-9]+(?:[.-][a-z0-9]+)+(?::[A-Za-z0-9._-]+)?$/;

export interface MocefParseResult {
  document: MocefDocument;
  kind: MocefKind | "career-context";
  machineText: string;
  normalizedMarkdown: string;
}

function fail(code: string, message: string, path = "$"): never {
  throw new MocefError(code, message, path);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("mocef_schema_invalid", "Expected an object", path);
  return value as Record<string, unknown>;
}

function text(value: unknown, path: string, max = 100000, required = true): string | undefined {
  if (value === undefined || value === null) {
    if (required) fail("mocef_schema_invalid", "Required text field is missing", path);
    return undefined;
  }
  if (typeof value !== "string" || value.length > max) fail("mocef_schema_invalid", "Invalid text field", path);
  return value;
}

function array(value: unknown, path: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) fail("mocef_schema_invalid", "Invalid array or limit exceeded", path);
  return value;
}

function checkKeys(value: Record<string, unknown>, allowed: readonly string[], path: string): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) fail("mocef_schema_invalid", `Unsupported field: ${key}`, `${path}.${key}`);
  }
}

function checkExtensions(value: unknown): void {
  if (value === undefined) return;
  const extensions = record(value, "$.extensions");
  for (const key of Object.keys(extensions)) {
    if (!EXTENSION_KEY.test(key)) fail("mocef_schema_invalid", "Extension key is not namespaced", `$.extensions.${key}`);
  }
}

function checkDate(value: unknown, path: string, dateOnly = false): string {
  const string = text(value, path, 100) as string;
  if (dateOnly ? !DATE.test(string) : !ISO.test(string) || !Number.isFinite(Date.parse(string))) {
    fail("mocef_schema_invalid", "Invalid date", path);
  }
  return string;
}

function checkTarget(value: unknown): MocefTarget {
  const target = record(value, "$.target");
  checkKeys(target, ["storage", "id"], "$.target");
  if (!STORAGES.has(String(target.storage))) fail("mocef_storage_conflict", "Invalid storage target", "$.target.storage");
  if (!text(target.id, "$.target.id", 200)) fail("mocef_schema_invalid", "Target id required", "$.target.id");
  return target as unknown as MocefTarget;
}

function checkJob(value: unknown, path: string): void {
  const job = record(value, path);
  checkKeys(job, ["jobId", "title", "companyName", "location", "source", "originalUrl", "jobOrigin"], path);
  text(job.jobId, `${path}.jobId`, 200);
  text(job.title, `${path}.title`, 500);
  text(job.companyName, `${path}.companyName`, 500);
  array(job.location, `${path}.location`, 20).forEach((entry, index) => text(entry, `${path}.location[${index}]`, 200));
  const sources = array(job.source, `${path}.source`, 20);
  sources.forEach((entry, index) => text(entry, `${path}.source[${index}]`, 100));
  if (job.originalUrl !== undefined) {
    const url = text(job.originalUrl, `${path}.originalUrl`, 2000) as string;
    if (!/^https?:\/\//.test(url)) fail("mocef_schema_invalid", "Job URL must be http(s)", `${path}.originalUrl`);
  }
  if (job.jobOrigin !== undefined && job.jobOrigin !== "source" && job.jobOrigin !== "manual") {
    fail("mocef_schema_invalid", "Invalid jobOrigin", `${path}.jobOrigin`);
  }
  const inferredSource = job.jobOrigin === undefined && sources.some((source) => source !== "manual");
  if ((job.jobOrigin === "source" || inferredSource) && !job.originalUrl) {
    fail("mocef_schema_invalid", "Source jobs require originalUrl", `${path}.originalUrl`);
  }
}

function checkDocuments(value: unknown, path: string): void {
  const docs = record(value, path);
  checkKeys(docs, ["coverLetterDraft", "coverLetterVersions", "cvReference", "documentStatus"], path);
  if (docs.coverLetterDraft !== undefined) text(docs.coverLetterDraft, `${path}.coverLetterDraft`, 50000);
  if (docs.documentStatus !== undefined && !["missing", "draft", "ready"].includes(String(docs.documentStatus))) {
    fail("mocef_schema_invalid", "Invalid document status", `${path}.documentStatus`);
  }
  if (docs.cvReference !== undefined) {
    const cv = record(docs.cvReference, `${path}.cvReference`);
    checkKeys(cv, ["cvId", "documentId", "label", "cvSource"], `${path}.cvReference`);
    text(cv.cvId, `${path}.cvReference.cvId`, 200);
    if (cv.cvSource !== undefined && cv.cvSource !== "uploaded" && cv.cvSource !== "builder") {
      fail("mocef_schema_invalid", "Invalid CV source", `${path}.cvReference.cvSource`);
    }
  }
  if (docs.coverLetterVersions !== undefined) {
    array(docs.coverLetterVersions, `${path}.coverLetterVersions`, 100).forEach((entry, index) => {
      const version = record(entry, `${path}.coverLetterVersions[${index}]`);
      checkKeys(version, ["versionId", "jobId", "createdAt", "content", "source", "language", "model"], `${path}.coverLetterVersions[${index}]`);
      text(version.versionId, `${path}.coverLetterVersions[${index}].versionId`, 200);
      text(version.jobId, `${path}.coverLetterVersions[${index}].jobId`, 200);
      text(version.content, `${path}.coverLetterVersions[${index}].content`, 50000);
      if (!["generated", "revised", "manual"].includes(String(version.source))) {
        fail("mocef_schema_invalid", "Invalid cover-letter source", `${path}.coverLetterVersions[${index}].source`);
      }
      if (version.createdAt !== undefined) checkDate(version.createdAt, `${path}.coverLetterVersions[${index}].createdAt`);
    });
  }
}

function checkFollowUp(value: unknown, path: string, allowNull = false): void {
  if (value === null && allowNull) return;
  const followUp = record(value, path);
  checkKeys(followUp, ["dueOn", "note", "status", "completedAt"], path);
  checkDate(followUp.dueOn, `${path}.dueOn`, true);
  if (followUp.status !== "open" && followUp.status !== "completed") fail("mocef_schema_invalid", "Invalid follow-up status", `${path}.status`);
  if (followUp.note !== undefined) text(followUp.note, `${path}.note`, 2000);
  if (followUp.completedAt !== undefined) checkDate(followUp.completedAt, `${path}.completedAt`);
}

function checkSnapshot(value: unknown, index: number): MocefSnapshot {
  const path = `$.snapshot[${index}]`;
  const snapshot = record(value, path);
  checkKeys(snapshot, ["applicationId", "version", "job", "status", "applicationDate", "applicationChannel", "documents", "contact", "notes", "salary", "followUp", "statusHistory", "history", "createdAt", "updatedAt"], path);
  text(snapshot.applicationId, `${path}.applicationId`, 200);
  if (!Number.isInteger(snapshot.version) || Number(snapshot.version) < 1) fail("mocef_schema_invalid", "version must be positive", `${path}.version`);
  checkJob(snapshot.job, `${path}.job`);
  if (!STATUSES.has(String(snapshot.status))) fail("mocef_schema_invalid", "Invalid application status", `${path}.status`);
  if (snapshot.documents !== undefined) checkDocuments(snapshot.documents, `${path}.documents`);
  if (snapshot.notes !== undefined) text(snapshot.notes, `${path}.notes`, 10000);
  if (snapshot.followUp !== undefined) checkFollowUp(snapshot.followUp, `${path}.followUp`);
  if (snapshot.contact !== undefined) {
    const contact = record(snapshot.contact, `${path}.contact`);
    checkKeys(contact, ["name", "email", "phone"], `${path}.contact`);
    if (contact.name !== undefined) text(contact.name, `${path}.contact.name`, 500);
    if (contact.email !== undefined) text(contact.email, `${path}.contact.email`, 500);
    if (contact.phone !== undefined) text(contact.phone, `${path}.contact.phone`, 500);
  }
  return snapshot as unknown as MocefSnapshot;
}

function checkHistoryEvent(value: unknown, path: string): void {
  const event = record(value, path);
  checkKeys(event, ["kind", "id", "at", "text", "scheduledAt", "note"], path);
  if (!["feedback", "interview", "note"].includes(String(event.kind))) fail("mocef_schema_invalid", "Invalid history kind", `${path}.kind`);
  text(event.id, `${path}.id`, 200);
  checkDate(event.at, `${path}.at`);
  if (event.kind === "interview") checkDate(event.scheduledAt, `${path}.scheduledAt`);
  else text(event.text, `${path}.text`, 5000);
  if (event.note !== undefined) text(event.note, `${path}.note`, 2000);
}

function checkOperation(value: unknown, index: number): MocefOperation {
  const path = `$.operations[${index}]`;
  const operation = record(value, path);
  text(operation.operationId, `${path}.operationId`, 200);
  if (typeof operation.op !== "string") fail("mocef_operation_unsupported", "Operation is missing", `${path}.op`);
  if (operation.op === "create") {
    checkKeys(operation, ["operationId", "op", "input", "planning"], path);
    const input = record(operation.input, `${path}.input`);
    checkKeys(input, ["job", "documents", "applicationDate", "applicationChannel", "contact", "notes", "salary", "followUp"], `${path}.input`);
    checkJob(input.job, `${path}.input.job`);
    if (input.documents !== undefined) checkDocuments(input.documents, `${path}.input.documents`);
    if (input.notes !== undefined) text(input.notes, `${path}.input.notes`, 10000);
    if (input.applicationDate !== undefined) checkDate(input.applicationDate, `${path}.input.applicationDate`);
    if (input.applicationChannel !== undefined && !CHANNELS.has(String(input.applicationChannel))) fail("mocef_schema_invalid", "Invalid channel", `${path}.input.applicationChannel`);
    if (input.followUp !== undefined) checkFollowUp(input.followUp, `${path}.input.followUp`);
    if (operation.planning !== undefined) {
      const planning = record(operation.planning, `${path}.planning`);
      checkKeys(planning, ["applicationDeadline", "source", "verification"], `${path}.planning`);
      if (planning.applicationDeadline !== undefined) checkDate(planning.applicationDeadline, `${path}.planning.applicationDeadline`, true);
    }
    return operation as unknown as MocefOperation;
  }
  if (!["update", "transition_status", "append_history", "set_follow_up", "add_cover_letter_version"].includes(String(operation.op))) {
    fail("mocef_operation_unsupported", `Unsupported operation: ${String(operation.op)}`, `${path}.op`);
  }
  checkTarget(operation.target);
  if (!Number.isInteger(operation.expectedVersion) || Number(operation.expectedVersion) < 1) {
    fail("mocef_expected_version_required", "expectedVersion is required", `${path}.expectedVersion`);
  }
  if (operation.op === "update") {
    checkKeys(operation, ["operationId", "op", "target", "expectedVersion", "changes"], path);
    const changes = record(operation.changes, `${path}.changes`);
    for (const forbidden of ["job", "status", "version", "applicationId", "ownerId"]) {
      if (forbidden in changes) fail("mocef_owner_forbidden", `Unsupported change field: ${forbidden}`, `${path}.changes.${forbidden}`);
    }
    checkKeys(changes, ["documents", "applicationDate", "applicationChannel", "contact", "notes", "salary", "followUp"], `${path}.changes`);
    if (changes.documents !== undefined) checkDocuments(changes.documents, `${path}.changes.documents`);
    if (changes.notes !== undefined) text(changes.notes, `${path}.changes.notes`, 10000);
    if (changes.followUp !== undefined) checkFollowUp(changes.followUp, `${path}.changes.followUp`, true);
  } else if (operation.op === "transition_status") {
    checkKeys(operation, ["operationId", "op", "target", "expectedVersion", "to", "at", "note", "confirmed"], path);
    if (!STATUSES.has(String(operation.to))) fail("mocef_schema_invalid", "Invalid target status", `${path}.to`);
    if (operation.at !== undefined) checkDate(operation.at, `${path}.at`);
    if (operation.note !== undefined) text(operation.note, `${path}.note`, 2000);
  } else if (operation.op === "append_history") {
    checkKeys(operation, ["operationId", "op", "target", "expectedVersion", "event"], path);
    checkHistoryEvent(operation.event, `${path}.event`);
  } else if (operation.op === "set_follow_up") {
    checkKeys(operation, ["operationId", "op", "target", "expectedVersion", "followUp"], path);
    checkFollowUp(operation.followUp, `${path}.followUp`, true);
  } else if (operation.op === "add_cover_letter_version") {
    checkKeys(operation, ["operationId", "op", "target", "expectedVersion", "version"], path);
    const version = record(operation.version, `${path}.version`);
    checkKeys(version, ["versionId", "jobId", "createdAt", "content", "source", "language", "model"], `${path}.version`);
    text(version.versionId, `${path}.version.versionId`, 200);
    text(version.jobId, `${path}.version.jobId`, 200);
    text(version.content, `${path}.version.content`, 50000);
    if (!["generated", "revised", "manual"].includes(String(version.source))) fail("mocef_schema_invalid", "Invalid source", `${path}.version.source`);
  }
  return operation as unknown as MocefOperation;
}

export function validateApplicationDocument(value: unknown): MocefApplicationDocument {
  const doc = record(value, "$");
  checkKeys(doc, ["format", "schemaVersion", "kind", "documentId", "generatedAt", "language", "producer", "exportScope", "snapshot", "operations", "conflict", "extensions"], "$");
  if (doc.format !== MOCEF_APPLICATION_FORMAT) fail("mocef_schema_unsupported", "Unknown format", "$.format");
  if (doc.schemaVersion !== MOCEF_SCHEMA_VERSION) fail("mocef_schema_unsupported", "Unsupported schemaVersion", "$.schemaVersion");
  if (!KINDS.has(String(doc.kind))) fail("mocef_kind_invalid", "Unknown kind", "$.kind");
  text(doc.documentId, "$.documentId", 200);
  checkDate(doc.generatedAt, "$.generatedAt");
  if (!SCOPES.has(String(doc.exportScope))) fail("mocef_schema_invalid", "Unknown exportScope", "$.exportScope");
  const snapshot = array(doc.snapshot, "$.snapshot", MOCEF_MAX_SNAPSHOT);
  const operations = array(doc.operations, "$.operations", MOCEF_MAX_OPERATIONS);
  checkExtensions(doc.extensions);
  if (doc.kind === "template" && (snapshot.length || operations.length)) fail("mocef_schema_invalid", "Template must be empty", "$.kind");
  if (doc.kind === "portfolio" && operations.length) fail("mocef_schema_invalid", "Portfolio is read-only", "$.operations");
  if (doc.kind === "changes" && operations.length === 0) fail("mocef_schema_invalid", "Changes require operations", "$.operations");
  if (doc.kind === "conflict" && !doc.conflict) fail("mocef_schema_invalid", "Conflict report requires conflict", "$.conflict");
  snapshot.forEach((entry, index) => checkSnapshot(entry, index));
  const ids = new Set<string>();
  operations.forEach((entry, index) => {
    const operation = checkOperation(entry, index);
    if (ids.has(operation.operationId)) fail("mocef_duplicate_operation_id", "Duplicate operationId", `$.operations[${index}].operationId`);
    ids.add(operation.operationId);
  });
  if (doc.format === MOCEF_APPLICATION_FORMAT) return doc as unknown as MocefApplicationDocument;
  return fail("mocef_schema_unsupported", "Unsupported format", "$.format");
}

// Career-context validation is intentionally envelope/array-bound only. It does
// not claim semantic completeness for facts, research provenance or recommendations.
export function validateCareerDocument(value: unknown): MocefCareerDocument {
  const doc = record(value, "$");
  if (doc.format !== MOCEF_CAREER_FORMAT) fail("mocef_schema_unsupported", "Unknown career format", "$.format");
  if (doc.schemaVersion !== MOCEF_SCHEMA_VERSION) fail("mocef_schema_unsupported", "Unsupported schemaVersion", "$.schemaVersion");
  if (doc.kind !== "context-draft" && doc.kind !== "context") fail("mocef_kind_invalid", "Unknown career kind", "$.kind");
  text(doc.documentId, "$.documentId", 200);
  if (doc.language !== "de" && doc.language !== "en") fail("mocef_schema_invalid", "Invalid language", "$.language");
  checkDate(doc.asOf, "$.asOf", true);
  for (const key of ["sources", "facts", "derivedMetrics", "researchReferences", "researchFindings", "recommendations", "openQuestions"]) {
    array(doc[key], `$.${key}`, 500);
  }
  if (!["pending_user_review", "accepted", "rejected", "superseded"].includes(String(doc.reviewStatus))) {
    fail("mocef_schema_invalid", "Invalid reviewStatus", "$.reviewStatus");
  }
  checkExtensions(doc.extensions);
  return doc as unknown as MocefCareerDocument;
}

export function extractMachinePayload(markdown: string): { machineText: string; normalizedMarkdown: string } {
  let normalized = markdown.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (new TextEncoder().encode(normalized).length > MOCEF_MAX_BYTES) fail("mocef_too_large", "MOCEF file exceeds 1 MiB");
  const heading = HEADING.exec(normalized);
  if (!heading) fail("mocef_block_missing", "No Maschinendaten section");
  if ((normalized.match(/^##\s+Maschinendaten\s*$/gim) ?? []).length > 1) {
    fail("mocef_block_ambiguous", "Multiple Maschinendaten sections");
  }
  const start = heading.index + heading[0].length;
  const rest = normalized.slice(start);
  const nextHeading = rest.search(/^##\s+/m);
  const section = nextHeading >= 0 ? rest.slice(0, nextHeading) : rest;
  FENCE.lastIndex = 0;
  const fences = [...section.matchAll(FENCE)];
  if (fences.length === 0) fail("mocef_block_missing", "No machine block");
  if (fences.length > 1) fail("mocef_block_ambiguous", "More than one machine block");
  const language = fences[0][1].trim().toLowerCase();
  if (language !== "json") fail("mocef_block_ambiguous", "Machine block must be a json fence");
  const machineText = fences[0][2];
  if (new TextEncoder().encode(machineText).length > MOCEF_MAX_BYTES) fail("mocef_too_large", "Machine block is too large");
  return { machineText, normalizedMarkdown: normalized };
}

export function parseMocefMarkdown(markdown: string): MocefParseResult {
  const { machineText, normalizedMarkdown } = extractMachinePayload(markdown);
  const value = parseJsonStrict(machineText);
  const format = (value as Record<string, unknown>)?.format;
  const document = format === MOCEF_CAREER_FORMAT
    ? validateCareerDocument(value)
    : validateApplicationDocument(value);
  const kind = format === MOCEF_CAREER_FORMAT ? "career-context" : (document as MocefApplicationDocument).kind;
  return { document, kind, machineText, normalizedMarkdown };
}
