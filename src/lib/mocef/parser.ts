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

function checkContact(value: unknown, path: string): void {
  const contact = record(value, path);
  checkKeys(contact, ["name", "email", "phone"], path);
  if (contact.name !== undefined) text(contact.name, `${path}.name`, 200);
  if (contact.email !== undefined) text(contact.email, `${path}.email`, 320);
  if (contact.phone !== undefined) text(contact.phone, `${path}.phone`, 100);
}

function checkSalaryValue(value: unknown, path: string): void {
  const salary = record(value, path);
  checkKeys(salary, ["amount", "currency", "period"], path);
  if (typeof salary.amount !== "number" || !Number.isFinite(salary.amount) || salary.amount <= 0) {
    fail("mocef_schema_invalid", "Invalid salary amount", `${path}.amount`);
  }
  if (typeof salary.currency !== "string" || !/^[A-Z]{3}$/.test(salary.currency)) {
    fail("mocef_schema_invalid", "Invalid salary currency", `${path}.currency`);
  }
  if (!["year", "month", "hour"].includes(String(salary.period))) {
    fail("mocef_schema_invalid", "Invalid salary period", `${path}.period`);
  }
}

function checkSalary(value: unknown, path: string): void {
  const salary = record(value, path);
  checkKeys(salary, ["expectation", "offer"], path);
  if (salary.expectation !== undefined) checkSalaryValue(salary.expectation, `${path}.expectation`);
  if (salary.offer !== undefined) checkSalaryValue(salary.offer, `${path}.offer`);
}

function checkProducer(value: unknown): void {
  const producer = record(value, "$.producer");
  checkKeys(producer, ["kind", "name"], "$.producer");
  if (!["human", "ai", "jobsearch", "external"].includes(String(producer.kind))) {
    fail("mocef_schema_invalid", "Invalid producer kind", "$.producer.kind");
  }
  if (producer.name !== undefined) text(producer.name, "$.producer.name", 120);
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

function checkDocuments(value: unknown, path: string, jobId?: string): void {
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
    if (cv.documentId !== undefined) text(cv.documentId, `${path}.cvReference.documentId`, 200);
    if (cv.label !== undefined) text(cv.label, `${path}.cvReference.label`, 200);
    if (cv.cvSource !== undefined && cv.cvSource !== "uploaded" && cv.cvSource !== "builder") {
      fail("mocef_schema_invalid", "Invalid CV source", `${path}.cvReference.cvSource`);
    }
  }
  if (docs.coverLetterVersions !== undefined) {
    const versionIds = new Set<string>();
    array(docs.coverLetterVersions, `${path}.coverLetterVersions`, 100).forEach((entry, index) => {
      const version = record(entry, `${path}.coverLetterVersions[${index}]`);
      checkKeys(version, ["versionId", "jobId", "createdAt", "content", "source", "language", "model"], `${path}.coverLetterVersions[${index}]`);
      const versionId = text(version.versionId, `${path}.coverLetterVersions[${index}].versionId`, 200) as string;
      if (versionIds.has(versionId)) {
        fail("mocef_schema_invalid", "Duplicate cover-letter version ID", `${path}.coverLetterVersions[${index}].versionId`);
      }
      versionIds.add(versionId);
      const versionJobId = text(version.jobId, `${path}.coverLetterVersions[${index}].jobId`, 200) as string;
      if (jobId !== undefined && versionJobId !== jobId) {
        fail("mocef_schema_invalid", "Cover-letter version belongs to another job", `${path}.coverLetterVersions[${index}].jobId`);
      }
      text(version.content, `${path}.coverLetterVersions[${index}].content`, 50000);
      if (!["generated", "revised", "manual"].includes(String(version.source))) {
        fail("mocef_schema_invalid", "Invalid cover-letter source", `${path}.coverLetterVersions[${index}].source`);
      }
      if (version.createdAt !== undefined) checkDate(version.createdAt, `${path}.coverLetterVersions[${index}].createdAt`);
      if (version.language !== undefined && version.language !== "de" && version.language !== "en") {
        fail("mocef_schema_invalid", "Invalid cover-letter language", `${path}.coverLetterVersions[${index}].language`);
      }
      if (version.model !== undefined) text(version.model, `${path}.coverLetterVersions[${index}].model`, 200);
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

function checkStatusHistoryEntry(value: unknown, path: string): void {
  const entry = record(value, path);
  if (entry.at !== undefined) checkDate(entry.at, `${path}.at`);
  if (entry.from !== undefined && entry.from !== null && !STATUSES.has(String(entry.from))) {
    fail("mocef_schema_invalid", "Invalid status history source", `${path}.from`);
  }
  if (entry.to !== undefined && !STATUSES.has(String(entry.to))) {
    fail("mocef_schema_invalid", "Invalid status history target", `${path}.to`);
  }
  if (entry.note !== undefined) text(entry.note, `${path}.note`, 2000);
}

function checkSnapshot(value: unknown, index: number): MocefSnapshot {
  const path = `$.snapshot[${index}]`;
  const snapshot = record(value, path);
  if ("ownerId" in snapshot) fail("mocef_owner_forbidden", "ownerId is server-owned", `${path}.ownerId`);
  checkKeys(snapshot, ["applicationId", "version", "job", "status", "applicationDate", "applicationChannel", "documents", "contact", "notes", "salary", "followUp", "statusHistory", "history", "createdAt", "updatedAt"], path);
  text(snapshot.applicationId, `${path}.applicationId`, 200);
  if (!Number.isInteger(snapshot.version) || Number(snapshot.version) < 1) fail("mocef_schema_invalid", "version must be positive", `${path}.version`);
  checkJob(snapshot.job, `${path}.job`);
  const jobId = (record(snapshot.job, `${path}.job`).jobId as string);
  if (!STATUSES.has(String(snapshot.status))) fail("mocef_schema_invalid", "Invalid application status", `${path}.status`);
  if (snapshot.applicationDate !== undefined) checkDate(snapshot.applicationDate, `${path}.applicationDate`);
  if (snapshot.applicationChannel !== undefined && !CHANNELS.has(String(snapshot.applicationChannel))) {
    fail("mocef_schema_invalid", "Invalid channel", `${path}.applicationChannel`);
  }
  if (snapshot.documents !== undefined) checkDocuments(snapshot.documents, `${path}.documents`, jobId);
  if (snapshot.notes !== undefined) text(snapshot.notes, `${path}.notes`, 10000);
  if (snapshot.followUp !== undefined) checkFollowUp(snapshot.followUp, `${path}.followUp`);
  if (snapshot.contact !== undefined) checkContact(snapshot.contact, `${path}.contact`);
  if (snapshot.salary !== undefined) checkSalary(snapshot.salary, `${path}.salary`);
  if (snapshot.statusHistory !== undefined) {
    array(snapshot.statusHistory, `${path}.statusHistory`, 500).forEach((entry, historyIndex) => {
      checkStatusHistoryEntry(entry, `${path}.statusHistory[${historyIndex}]`);
    });
  }
  if (snapshot.history !== undefined) {
    const eventIds = new Set<string>();
    array(snapshot.history, `${path}.history`, 1000).forEach((entry, historyIndex) => {
      checkHistoryEvent(entry, `${path}.history[${historyIndex}]`);
      const eventId = (record(entry, `${path}.history[${historyIndex}]`).id as string);
      if (eventIds.has(eventId)) {
        fail("mocef_schema_invalid", "Duplicate history ID", `${path}.history[${historyIndex}].id`);
      }
      eventIds.add(eventId);
    });
  }
  if (snapshot.createdAt !== undefined) checkDate(snapshot.createdAt, `${path}.createdAt`);
  if (snapshot.updatedAt !== undefined) checkDate(snapshot.updatedAt, `${path}.updatedAt`);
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
    for (const forbidden of ["applicationId", "ownerId", "version", "status", "createdAt", "updatedAt"]) {
      if (forbidden in input) fail("mocef_owner_forbidden", `Unsupported create field: ${forbidden}`, `${path}.input.${forbidden}`);
    }
    checkKeys(input, ["job", "documents", "applicationDate", "applicationChannel", "contact", "notes", "salary", "followUp"], `${path}.input`);
    checkJob(input.job, `${path}.input.job`);
    const jobId = (record(input.job, `${path}.input.job`).jobId as string);
    if (input.documents !== undefined) checkDocuments(input.documents, `${path}.input.documents`, jobId);
    if (input.notes !== undefined) text(input.notes, `${path}.input.notes`, 10000);
    if (input.applicationDate !== undefined) checkDate(input.applicationDate, `${path}.input.applicationDate`);
    if (input.applicationChannel !== undefined && !CHANNELS.has(String(input.applicationChannel))) fail("mocef_schema_invalid", "Invalid channel", `${path}.input.applicationChannel`);
    if (input.contact !== undefined) checkContact(input.contact, `${path}.input.contact`);
    if (input.salary !== undefined) checkSalary(input.salary, `${path}.input.salary`);
    if (input.followUp !== undefined) checkFollowUp(input.followUp, `${path}.input.followUp`);
    if (operation.planning !== undefined) {
      const planning = record(operation.planning, `${path}.planning`);
      checkKeys(planning, ["applicationDeadline", "source", "verification"], `${path}.planning`);
      if (planning.applicationDeadline !== undefined) checkDate(planning.applicationDeadline, `${path}.planning.applicationDeadline`, true);
      if (planning.source !== undefined) text(planning.source, `${path}.planning.source`, 500);
      if (planning.verification !== undefined && !["user_review_required", "user_confirmed", "not_supported"].includes(String(planning.verification))) {
        fail("mocef_schema_invalid", "Invalid planning verification", `${path}.planning.verification`);
      }
    }
    return operation as unknown as MocefOperation;
  }
  if (!["update", "transition_status", "append_history", "set_follow_up", "add_cover_letter_version"].includes(String(operation.op))) {
    fail("mocef_operation_unsupported", `Unsupported operation: ${String(operation.op)}`, `${path}.op`);
  }
  const target = checkTarget(operation.target);
  if (target.storage === "external") {
    fail("mocef_storage_conflict", "External storage is read-only", `${path}.target.storage`);
  }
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
    if (changes.applicationDate !== undefined) checkDate(changes.applicationDate, `${path}.changes.applicationDate`);
    if (changes.applicationChannel !== undefined && !CHANNELS.has(String(changes.applicationChannel))) {
      fail("mocef_schema_invalid", "Invalid channel", `${path}.changes.applicationChannel`);
    }
    if (changes.contact !== undefined) checkContact(changes.contact, `${path}.changes.contact`);
    if (changes.salary !== undefined) checkSalary(changes.salary, `${path}.changes.salary`);
    if (changes.followUp !== undefined) checkFollowUp(changes.followUp, `${path}.changes.followUp`, true);
  } else if (operation.op === "transition_status") {
    checkKeys(operation, ["operationId", "op", "target", "expectedVersion", "to", "at", "note", "confirmed"], path);
    if (!STATUSES.has(String(operation.to))) fail("mocef_schema_invalid", "Invalid target status", `${path}.to`);
    if (operation.at !== undefined) checkDate(operation.at, `${path}.at`);
    if (operation.note !== undefined) text(operation.note, `${path}.note`, 2000);
    if (operation.confirmed !== undefined && typeof operation.confirmed !== "boolean") {
      fail("mocef_schema_invalid", "confirmed must be a boolean", `${path}.confirmed`);
    }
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
    if (version.createdAt !== undefined) checkDate(version.createdAt, `${path}.version.createdAt`);
    if (version.language !== undefined && version.language !== "de" && version.language !== "en") {
      fail("mocef_schema_invalid", "Invalid language", `${path}.version.language`);
    }
    if (version.model !== undefined) text(version.model, `${path}.version.model`, 200);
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
  if (doc.language !== undefined && doc.language !== "de" && doc.language !== "en") {
    fail("mocef_schema_invalid", "Invalid language", "$.language");
  }
  if (doc.producer !== undefined) checkProducer(doc.producer);
  if (!SCOPES.has(String(doc.exportScope))) fail("mocef_schema_invalid", "Unknown exportScope", "$.exportScope");
  const snapshot = array(doc.snapshot, "$.snapshot", MOCEF_MAX_SNAPSHOT);
  const operations = array(doc.operations, "$.operations", MOCEF_MAX_OPERATIONS);
  checkExtensions(doc.extensions);
  if (doc.kind === "template") {
    if (snapshot.length || operations.length) fail("mocef_schema_invalid", "Template must be empty", "$.kind");
    if (doc.exportScope !== "template") fail("mocef_schema_invalid", "Template exportScope is invalid", "$.exportScope");
  }
  if (doc.kind === "portfolio") {
    if (operations.length) fail("mocef_schema_invalid", "Portfolio is read-only", "$.operations");
    if (doc.exportScope !== "selected_fields" && doc.exportScope !== "full_authorized") {
      fail("mocef_schema_invalid", "Portfolio exportScope is invalid", "$.exportScope");
    }
  }
  if (doc.kind === "changes") {
    if (operations.length === 0) fail("mocef_schema_invalid", "Changes require operations", "$.operations");
    if (doc.exportScope !== "changes_only" && doc.exportScope !== "selected_fields") {
      fail("mocef_schema_invalid", "Changes exportScope is invalid", "$.exportScope");
    }
  }
  if (doc.kind === "conflict") {
    if (!doc.conflict) fail("mocef_schema_invalid", "Conflict report requires conflict", "$.conflict");
    if (operations.length) fail("mocef_schema_invalid", "Conflict report is read-only", "$.operations");
    if (doc.exportScope !== "conflict_report") fail("mocef_schema_invalid", "Conflict report exportScope is invalid", "$.exportScope");
    const conflict = record(doc.conflict, "$.conflict");
    checkKeys(conflict, ["target", "expectedVersion", "actualVersion", "operationId", "safeReason"], "$.conflict");
    if (conflict.target !== undefined) checkTarget(conflict.target);
    for (const versionKey of ["expectedVersion", "actualVersion"] as const) {
      if (conflict[versionKey] !== undefined && (!Number.isInteger(conflict[versionKey]) || Number(conflict[versionKey]) < 1)) {
        fail("mocef_schema_invalid", "Conflict version must be positive", `$.conflict.${versionKey}`);
      }
    }
    if (conflict.operationId !== undefined) text(conflict.operationId, "$.conflict.operationId", 200);
    if (conflict.safeReason !== undefined) text(conflict.safeReason, "$.conflict.safeReason", 500);
  }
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
