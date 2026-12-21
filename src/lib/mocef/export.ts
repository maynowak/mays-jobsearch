import type { ApplicationRepository } from "../applications/repositoryTypes";
import type { SessionApplicationV1 } from "../applications/sessionApplications";
import { MOCEF_APPLICATION_FORMAT, MOCEF_MAX_BYTES, MOCEF_MAX_SNAPSHOT, MOCEF_SCHEMA_VERSION, MocefError, type MocefApplicationDocument, type MocefExportScope, type MocefSnapshot, type MocefStorage } from "./types";
import { normalizeMocefApplicationDate } from "./date";
import { documentId, nowIso, serializeApplicationDocument } from "./serializer";

export interface MocefExportSelection {
  includeContact?: boolean;
  includeNotes?: boolean;
  includeCoverLetters?: boolean;
  includeHistory?: boolean;
  includeDocuments?: boolean;
  includeCvReference?: boolean;
  includeSalary?: boolean;
  summaryOnly?: boolean;
}

export interface MocefExportedFile {
  fileName: string;
  markdown: string;
  document: MocefApplicationDocument;
  part: number;
  totalParts: number;
}

function cleanObject<T extends Record<string, unknown>>(value: T): T {
  for (const key of Object.keys(value)) {
    if (value[key] === undefined) delete value[key];
  }
  return value;
}

export function toMocefSnapshot(application: SessionApplicationV1, selection: MocefExportSelection = {}): MocefSnapshot {
  const documents = application.documents;
  const summaryOnly = selection.summaryOnly === true;
  const includeCoverLetters = selection.includeCoverLetters === true;
  const includeHistory = selection.includeHistory === true;
  const includeCv = selection.includeCvReference === true;
  // A direct caller selecting cover letters or the CV reference has selected
  // the documents block implicitly; the workspace already passes both flags.
  const includeDocuments = !summaryOnly && (
    selection.includeDocuments === true || includeCoverLetters || includeCv
  );
  const snapshot: MocefSnapshot = cleanObject({
    applicationId: application.localId,
    version: application.version,
    job: application.job,
    status: application.status,
    applicationDate: normalizeMocefApplicationDate(application.applicationDate),
    applicationChannel: application.applicationChannel,
    ...(includeDocuments
      ? {
          documents: cleanObject({
            coverLetterDraft: includeCoverLetters ? documents.coverLetterDraft : undefined,
            coverLetterVersions: includeCoverLetters ? documents.coverLetterVersions : undefined,
            cvReference: includeCv ? documents.cvReference : undefined,
            documentStatus: documents.documentStatus,
          }),
        }
      : {}),
    // Compact overview (summaryOnly) promises core fields only: no optional
    // category may widen it, even when a caller passes optional flags.
    contact: !summaryOnly && selection.includeContact === true ? application.contact : undefined,
    notes: !summaryOnly && selection.includeNotes === true ? application.notes : undefined,
    ...(summaryOnly
      ? {}
      : {
          // Salary expectation/offer is personal data and is redacted unless
          // explicitly selected by the owner.
          salary: selection.includeSalary === true ? application.salary : undefined,
          followUp: application.followUp
            ? cleanObject({
                ...application.followUp,
                // followUp.note is free text and must follow the notes opt-in.
                note: selection.includeNotes === true ? application.followUp.note : undefined,
              })
            : undefined,
        }),
    ...(includeHistory && !summaryOnly ? { statusHistory: application.statusHistory, history: application.history } : {}),
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  });
  return snapshot;
}

export async function collectAllApplications(repository: ApplicationRepository, signal?: AbortSignal): Promise<SessionApplicationV1[]> {
  const all: SessionApplicationV1[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | null = null;
  do {
    const page = await repository.list({ cursor: cursor ?? undefined, limit: 100, signal });
    all.push(...page.items);
    cursor = page.nextCursor;
    if (cursor && seenCursors.has(cursor)) throw new MocefError("mocef_pagination_loop", "Repository pagination loop detected");
    if (cursor) seenCursors.add(cursor);
    if (all.length > 10000) throw new MocefError("mocef_too_large", "Application set exceeds the safe export limit");
  } while (cursor);
  return all;
}

function portfolioDocument(
  applications: SessionApplicationV1[],
  storage: MocefStorage,
  scope: MocefExportScope,
  selection: MocefExportSelection,
  part: number,
  totalParts: number,
  group: string,
): MocefApplicationDocument {
  return {
    format: MOCEF_APPLICATION_FORMAT,
    schemaVersion: MOCEF_SCHEMA_VERSION,
    kind: "portfolio",
    documentId: `${group}-${part}`,
    generatedAt: nowIso(),
    language: "de",
    producer: { kind: "jobsearch", name: "mays-job-matcher" },
    exportScope: scope,
    snapshot: applications.map((application) => toMocefSnapshot(application, selection)),
    operations: [],
    extensions: {
      "mays.exchange": { group, part, totalParts, storage },
      ...(totalParts > 1 ? { "mays.partition": { part, totalParts, storage } } : {}),
    },
  };
}

export function buildPortfolioFiles(
  applications: SessionApplicationV1[],
  storage: MocefStorage,
  scope: MocefExportScope,
  selection: MocefExportSelection = {},
): MocefExportedFile[] {
  const group = documentId("mocef-export");
  if (applications.length === 0) {
    const empty = portfolioDocument([], storage, scope, selection, 1, 1, group);
    return [{ fileName: `mocef-${storage}-empty.md`, markdown: serializeApplicationDocument(empty), document: empty, part: 1, totalParts: 1 }];
  }
  const chunks: SessionApplicationV1[][] = [];
  let current: SessionApplicationV1[] = [];
  for (const application of applications) {
    const candidate = [...current, application];
    const tentative = portfolioDocument(candidate, storage, scope, selection, 1, 1, group);
    let tentativeMarkdown = "";
    try {
      tentativeMarkdown = serializeApplicationDocument(tentative);
    } catch {
      tentativeMarkdown = "";
    }
    if (candidate.length <= MOCEF_MAX_SNAPSHOT && tentativeMarkdown && new TextEncoder().encode(tentativeMarkdown).length <= MOCEF_MAX_BYTES) {
      current = candidate;
    } else {
      if (!current.length) throw new MocefError("mocef_too_large", "A single application exceeds the MOCEF export budget");
      chunks.push(current);
      current = [application];
    }
  }
  if (current.length) chunks.push(current);
  return chunks.map((chunk, index) => {
    const document = portfolioDocument(chunk, storage, scope, selection, index + 1, chunks.length, group);
    const part = index + 1;
    const markdown = serializeApplicationDocument(document);
    if (new TextEncoder().encode(markdown).length > MOCEF_MAX_BYTES) {
      throw new MocefError("mocef_too_large", "Serialized MOCEF part exceeds 1 MiB");
    }
    return { fileName: `mocef-${storage}-${part}-of-${chunks.length}.md`, markdown, document, part, totalParts: chunks.length };
  });
}

export function buildTemplate(lang: "de" | "en" = "de"): MocefExportedFile {
  const document: MocefApplicationDocument = {
    format: MOCEF_APPLICATION_FORMAT,
    schemaVersion: MOCEF_SCHEMA_VERSION,
    kind: "template",
    documentId: documentId("mocef-template"),
    generatedAt: nowIso(),
    language: lang,
    producer: { kind: "jobsearch", name: "mays-job-matcher" },
    exportScope: "template",
    snapshot: [],
    operations: [],
    extensions: {},
  };
  return { fileName: "mocef-ai-template.md", markdown: serializeApplicationDocument(document, "MOCEF — KI-Vorlage"), document, part: 1, totalParts: 1 };
}

/**
 * Builds the downloadable synthetic MOCEF portfolio example. Exported so the
 * owner acceptance test can verify that this self-exported file is recognized
 * by content-only detection like every other export (behavior unchanged).
 */
export function buildSyntheticExample(): MocefExportedFile {
  const document: MocefApplicationDocument = {
    format: MOCEF_APPLICATION_FORMAT,
    schemaVersion: MOCEF_SCHEMA_VERSION,
    kind: "portfolio",
    documentId: `mocef-synthetic-${Date.now()}`,
    generatedAt: nowIso(),
    language: "de",
    producer: { kind: "jobsearch", name: "mays-job-matcher" },
    exportScope: "selected_fields",
    snapshot: [{
      applicationId: "synthetic-example-application",
      version: 1,
      job: {
        jobId: "synthetic-example-job",
        title: "Cloud Engineer (synthetisch)",
        companyName: "Beispiel GmbH (synthetisch)",
        location: ["Darmstadt"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      status: "draft",
      documents: { documentStatus: "draft" },
    }],
    operations: [],
    extensions: {},
  };
  return {
    fileName: "mocef-synthetic-example.md",
    markdown: serializeApplicationDocument(document, "MOCEF — Synthetisches Beispiel"),
    document,
    part: 1,
    totalParts: 1,
  };
}

export function buildChangesTemplate(applications: SessionApplicationV1[], storage: MocefStorage): MocefExportedFile {
  const targets = applications.map((application) => ({ storage, id: application.localId, version: application.version }));
  const document: MocefApplicationDocument = {
    format: MOCEF_APPLICATION_FORMAT,
    schemaVersion: MOCEF_SCHEMA_VERSION,
    kind: "template",
    documentId: documentId("mocef-changes-template"),
    generatedAt: nowIso(),
    language: "de",
    producer: { kind: "jobsearch", name: "mays-job-matcher" },
    exportScope: "template",
    snapshot: [],
    operations: [],
    extensions: { "mays.targets": targets },
  };
  return { fileName: "mocef-changes-template.md", markdown: serializeApplicationDocument(document, "MOCEF — Changes-Vorlage"), document, part: 1, totalParts: 1 };
}

export interface MocefConflictReportInput {
  storage: MocefStorage;
  targetId: string;
  expectedVersion?: number;
  actualVersion?: number;
  operationId?: string;
  safeReason?: string;
}

const CONFLICT_SAFE_REASON_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 .,;()_-]{0,499}$/;

/**
 * Builds the contract-defined read-only conflict report (`kind: "conflict"`,
 * `exportScope: "conflict_report"`). It carries only safe metadata: no notes,
 * contact data, CV content or free-form application text.
 */
export function buildConflictReport(input: MocefConflictReportInput): MocefExportedFile {
  const targetId = String(input.targetId ?? "").trim();
  if (!targetId) throw new MocefError("mocef_schema_invalid", "Conflict target id is required", "$.conflict.target.id");
  let safeReason: string | undefined;
  if (input.safeReason !== undefined) {
    if (typeof input.safeReason !== "string") {
      throw new MocefError("mocef_schema_invalid", "Conflict safe reason must be a string", "$.conflict.safeReason");
    }
    const trimmed = input.safeReason.trim();
    if (trimmed) {
      if (!CONFLICT_SAFE_REASON_PATTERN.test(trimmed)) {
        throw new MocefError(
          "mocef_schema_invalid",
          "Conflict safe reason contains unsupported characters or exceeds 500 characters",
          "$.conflict.safeReason",
        );
      }
      safeReason = trimmed;
    }
  }
  const conflict: NonNullable<MocefApplicationDocument["conflict"]> = {
    target: { storage: input.storage, id: targetId },
    ...(Number.isInteger(input.expectedVersion) && (input.expectedVersion as number) >= 1
      ? { expectedVersion: input.expectedVersion }
      : {}),
    ...(Number.isInteger(input.actualVersion) && (input.actualVersion as number) >= 1
      ? { actualVersion: input.actualVersion }
      : {}),
    ...(input.operationId ? { operationId: input.operationId.slice(0, 200) } : {}),
    ...(safeReason ? { safeReason } : {}),
  };
  const document: MocefApplicationDocument = {
    format: MOCEF_APPLICATION_FORMAT,
    schemaVersion: MOCEF_SCHEMA_VERSION,
    kind: "conflict",
    documentId: documentId("mocef-conflict"),
    generatedAt: nowIso(),
    language: "de",
    producer: { kind: "jobsearch", name: "mays-job-matcher" },
    exportScope: "conflict_report",
    snapshot: [],
    operations: [],
    conflict,
    extensions: {},
  };
  return {
    fileName: `mocef-${input.storage}-conflict.md`,
    markdown: serializeApplicationDocument(document, "MOCEF — Konfliktbericht"),
    document,
    part: 1,
    totalParts: 1,
  };
}
