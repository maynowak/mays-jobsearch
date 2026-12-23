import type { ApplicationRepository } from "../applications/repositoryTypes";
import type {
  ApplicationJobReferenceV1,
  ApplicationStatus,
  CoverLetterVersionV1,
} from "../applications/contractTypes";
import {
  addSessionCoverLetterVersion,
  addSessionFeedback,
  addSessionInterview,
  addSessionNote,
  transitionSessionStatus,
  updateSessionApplication,
  type SessionApplicationV1,
  type SessionApplicationUpdateChanges,
} from "../applications/sessionApplications";
import { canTransitionApplicationStatus } from "../applications/applicationDomain";
import { validateCreateApplicationDraftInput, validateFollowUp, validateUpdateApplicationDraftInput } from "../applications/applicationValidation";
import { collectAllApplications } from "./export";
import { canonicalDocument, nowIso, sha256Hex, stableStringify } from "./serializer";
import { MocefError, type MocefApplicationDocument, type MocefOperation, type MocefTarget } from "./types";

export type MocefPreviewStatus =
  | "new"
  | "update"
  | "unchanged"
  | "duplicate"
  | "version_conflict"
  | "unknown_target"
  | "storage_conflict"
  | "unsupported"
  | "needs_confirmation"
  | "blocked";

export interface MocefPreviewItem {
  operationId: string;
  op: MocefOperation["op"];
  status: MocefPreviewStatus;
  /**
   * U01: presentation-only field. Set for policy-blocked remote proposals to
   * the status the read-only classification produced (new/update/
   * needs_confirmation). It never participates in the schema, fingerprint,
   * canApply or apply path. Remote `unchanged` no-ops are not policy-blocked
   * and therefore never carry this marker.
   */
  proposedStatus?: MocefPreviewStatus;
  /**
   * U01: presentation-only marker. True when the operation classified as a
   * valid proposal but the RIS mass-import policy blocks it; the real status
   * stays "blocked" so every existing blocking/canApply rule keeps working.
   */
  policyBlocked?: boolean;
  targetId: string | null;
  title: string;
  before?: SessionApplicationV1;
  after?: Partial<SessionApplicationV1>;
  reasons: string[];
}

export interface MocefPreview {
  document: MocefApplicationDocument;
  storageMode: "session" | "remote";
  items: MocefPreviewItem[];
  fingerprint: string;
  canApply: boolean;
  warnings: string[];
  /** Stable key of the repository instance the preview was computed against. */
  repositoryKey?: string;
  /** Identity/context key supplied by the caller when the preview was computed. */
  contextKey?: string;
  /** Combined repository + context binding included in the fingerprint. */
  bindingKey?: string;
  /** Application stock in the repository before applying the preview. */
  beforeCount?: number;
  /** Projected application stock after applying the preview. */
  afterCount?: number;
}

export interface MocefRepositoryBinding {
  repositoryKey: string;
  contextKey: string;
  bindingKey: string;
}

const REMOTE_REPOSITORY_MARKER = Symbol.for("mays.applicationRepository.remote");
const repositoryKeys = new WeakMap<object, string>();
let nextRepositoryKey = 0;

/**
 * Stable identity for a repository instance. Never derived from data or
 * serialized: swapping repositories must change the binding so a stale
 * preview can never be applied to a different repository object.
 */
export function repositoryContextKey(repository: ApplicationRepository): string {
  if ((typeof repository !== "object" && typeof repository !== "function") || repository === null) {
    return "invalid-repository";
  }
  let key = repositoryKeys.get(repository as object);
  if (!key) {
    nextRepositoryKey += 1;
    key = `repository-${nextRepositoryKey}`;
    repositoryKeys.set(repository as object, key);
  }
  return key;
}

export function repositoryBinding(
  repository: ApplicationRepository,
  contextKey = "",
): MocefRepositoryBinding {
  const repositoryKey = repositoryContextKey(repository);
  const normalizedContext = contextKey ?? "";
  return {
    repositoryKey,
    contextKey: normalizedContext,
    bindingKey: `${repositoryKey}::${normalizedContext}`,
  };
}

/** Marker set by the RIS remote adapters; such repositories are never workflow targets. */
export function isRemoteApplicationRepository(repository: ApplicationRepository): boolean {
  if ((typeof repository !== "object" && typeof repository !== "function") || repository === null) {
    return false;
  }
  return (repository as unknown as Record<PropertyKey, unknown>)[REMOTE_REPOSITORY_MARKER] === true;
}

function targetFor(operation: MocefOperation): MocefTarget | null {
  return "target" in operation ? operation.target : null;
}

function validateCreate(operation: Extract<MocefOperation, { op: "create" }>): void {
  const { followUp, ...draft } = operation.input;
  validateCreateApplicationDraftInput(draft);
  if (followUp !== undefined) validateFollowUp(followUp);
}

function validateUpdate(operation: Extract<MocefOperation, { op: "update" }>): void {
  const changes = operation.changes;
  const draft: Record<string, unknown> = { expectedVersion: operation.expectedVersion };
  if (changes.documents !== undefined) draft.documents = changes.documents;
  for (const key of ["applicationDate", "applicationChannel", "contact", "notes", "salary", "followUp"] as const) {
    const value = changes[key];
    if (value !== undefined && value !== null) draft[key] = value;
  }
  validateUpdateApplicationDraftInput(draft);
}

function storageMatches(mode: "session" | "remote", target: MocefTarget): boolean {
  return (mode === "session" && target.storage === "session") || (mode === "remote" && target.storage === "ris");
}

function updateChanges(operation: Extract<MocefOperation, { op: "update" }>): SessionApplicationUpdateChanges {
  const changes = operation.changes;
  const output: SessionApplicationUpdateChanges = {};
  if (changes.documents) {
    if (changes.documents.coverLetterVersions) {
      throw new MocefError("mocef_operation_unsupported", "Update cannot replace cover-letter versions; use add_cover_letter_version");
    }
    if (changes.documents.coverLetterDraft !== undefined) output.coverLetterDraft = changes.documents.coverLetterDraft;
    if (changes.documents.documentStatus !== undefined) output.documentStatus = changes.documents.documentStatus;
    if (changes.documents.cvReference !== undefined) output.cvReference = changes.documents.cvReference;
  }
  if (changes.applicationDate !== undefined) output.applicationDate = changes.applicationDate;
  if (changes.applicationChannel !== undefined) output.applicationChannel = changes.applicationChannel;
  if (changes.contact !== undefined) output.contact = changes.contact;
  if (changes.notes !== undefined) output.notes = changes.notes;
  if (changes.salary !== undefined) output.salary = changes.salary;
  if (changes.followUp !== undefined) output.followUp = changes.followUp;
  return output;
}

function operationTitle(operation: MocefOperation): string {
  if (operation.op === "create") return operation.input.job.title;
  return operation.target.id;
}

function createAfter(operation: Extract<MocefOperation, { op: "create" }>): Partial<SessionApplicationV1> {
  return {
    job: operation.input.job,
    applicationDate: operation.input.applicationDate,
    applicationChannel: operation.input.applicationChannel,
    contact: operation.input.contact,
    notes: operation.input.notes,
    salary: operation.input.salary,
    followUp: operation.input.followUp,
    status: "draft",
    documents: {
      coverLetterDraft: operation.input.documents?.coverLetterDraft ?? "",
      coverLetterVersions: operation.input.documents?.coverLetterVersions ?? [],
      documentStatus: operation.input.documents?.documentStatus
        ?? ((operation.input.documents?.coverLetterDraft ?? "").trim() ? "draft" : "missing"),
      ...(operation.input.documents?.cvReference ? { cvReference: operation.input.documents.cvReference } : {}),
    },
  } as Partial<SessionApplicationV1>;
}

function item(
  operation: MocefOperation,
  status: MocefPreviewStatus,
  reasons: string[] = [],
  before?: SessionApplicationV1,
  after?: Partial<SessionApplicationV1>,
): MocefPreviewItem {
  return {
    operationId: operation.operationId,
    op: operation.op,
    status,
    targetId: targetFor(operation)?.id ?? null,
    title: operationTitle(operation),
    ...(before ? { before } : {}),
    ...(after ? { after } : {}),
    reasons,
  };
}

export async function previewMocefImport(
  document: MocefApplicationDocument,
  repository: ApplicationRepository,
  storageMode: "session" | "remote",
  contextKey = "",
): Promise<MocefPreview> {
  return previewMocefImportForBinding(
    document,
    repository,
    storageMode,
    repositoryBinding(repository, contextKey),
  );
}

async function previewMocefImportForBinding(
  document: MocefApplicationDocument,
  repository: ApplicationRepository,
  storageMode: "session" | "remote",
  binding: MocefRepositoryBinding,
): Promise<MocefPreview> {
  if (document.kind !== "changes") {
    throw new MocefError("mocef_operation_unsupported", "Only changes documents can be imported");
  }
  const applications = await collectAllApplications(repository);
  const previewApplications = new Map(applications.map((application) => [application.localId, application]));
  const items: MocefPreviewItem[] = [];
  const warnings: string[] = [];
  const pendingCreateJobs = new Set<string>();
  // Example 07 carries the proposed external deadline at document level as
  // extensions.mays.planning. v1 never persists it, but must not drop it
  // silently either.
  const planningExtension = document.extensions?.["mays.planning"];
  if (planningExtension && typeof planningExtension === "object" && !Array.isArray(planningExtension)) {
    const deadline = (planningExtension as Record<string, unknown>).applicationDeadline;
    if (typeof deadline === "string" && deadline) {
      warnings.push("Application deadline is planning-only and will not be persisted.");
    }
  }
  // U01: the per-operation classification is read-only against the repository
  // (it only simulates on the in-memory preview maps) and runs identically for
  // session and remote mode. Remote mode never short-circuits to "blocked"
  // before the fachlicher Vergleich; only afterwards are valid proposals
  // presented as policy-blocked while real conflicts keep their real status
  // and remote unchanged no-ops stay unchanged (nothing would be written).
  const PROPOSAL_STATUSES = new Set<MocefPreviewStatus>([
    "new", "update", "needs_confirmation",
  ]);
  const RIS_BLOCK_REASON = "RIS mass import is blocked; existing data stays unchanged";

  const classifyOperation = (operation: MocefOperation): MocefPreviewItem => {
    if (operation.op === "create") {
      const job = operation.input.job as ApplicationJobReferenceV1;
      const duplicate = applications.some((application) => application.job.jobId === job.jobId) || pendingCreateJobs.has(job.jobId);
      if (duplicate) {
        return item(operation, "duplicate", ["An application for this job already exists"]);
      }
      try {
        validateCreate(operation);
      } catch (error) {
        return item(operation, "unsupported", [error instanceof Error ? error.message : "Invalid create input"]);
      }
      pendingCreateJobs.add(job.jobId);
      if (operation.input.documents?.coverLetterVersions && operation.input.documents.coverLetterVersions.length > 1) {
        return item(operation, "unsupported", ["A create cannot accept multiple cover-letter versions"]);
      }
      if (operation.planning?.applicationDeadline) warnings.push("Application deadline is planning-only and will not be persisted.");
      return item(operation, "new", [], undefined, createAfter(operation));
    }
    const target = targetFor(operation);
    const application = previewApplications.get((target as MocefTarget).id) ?? null;
    if (!application) {
      return item(operation, "unknown_target", ["Target application was not found"]);
    }
    if (operation.expectedVersion !== application.version) {
      return item(operation, "version_conflict", [`Expected version ${operation.expectedVersion}, current ${application.version}`], application);
    }
    if (operation.op === "update") {
      try {
        validateUpdate(operation);
        const changes = updateChanges(operation);
        if (Object.keys(changes).length === 0) {
          return item(operation, "unchanged", [], application);
        }
        const after = updateSessionApplication(application, application.version, changes, nowIso());
        previewApplications.set(application.localId, after);
        return item(operation, "update", [], application, after);
      } catch (error) {
        return item(operation, "unsupported", [error instanceof Error ? error.message : "Unsupported update"], application);
      }
    }
    if (operation.op === "transition_status") {
      if (!canTransitionApplicationStatus(application.status, operation.to as ApplicationStatus)) {
        return item(operation, "unsupported", [`Invalid status transition ${application.status} -> ${operation.to}`], application);
      }
      try {
        const after = transitionSessionStatus(application, {
          expectedVersion: application.version,
          to: operation.to,
          at: operation.at ?? nowIso(),
          ...(operation.note === undefined ? {} : { note: operation.note }),
          // Simulation only; UI confirmation is still required before apply.
          confirmed: true,
        });
        if (application.status === "draft" && operation.to === "submitted") {
          previewApplications.set(application.localId, after);
          return item(operation, "needs_confirmation", ["Submission requires explicit user confirmation"], application, after);
        }
        previewApplications.set(application.localId, after);
        return item(operation, "update", [], application, after);
      } catch (error) {
        return item(operation, "unsupported", [error instanceof Error ? error.message : "Invalid transition"], application);
      }
    }
    if (operation.op === "append_history") {
      if (application.status === "draft") {
        return item(operation, "unsupported", ["History cannot be added to a draft"], application);
      }
      if (application.history.some((entry) => entry.id === operation.event.id)) {
        return item(operation, "unsupported", ["History event ID already exists"], application);
      }
      try {
        const event = operation.event;
        const after = event.kind === "feedback"
          ? addSessionFeedback(application, {
              expectedVersion: application.version, id: event.id, at: event.at, text: event.text,
            })
          : event.kind === "interview"
            ? addSessionInterview(application, {
                expectedVersion: application.version, id: event.id, at: event.at,
                scheduledAt: event.scheduledAt, ...(event.note === undefined ? {} : { note: event.note }),
              })
            : addSessionNote(application, {
                expectedVersion: application.version, id: event.id, at: event.at, text: event.text,
              });
        previewApplications.set(application.localId, after);
        return item(operation, "update", [], application, after);
      } catch (error) {
        return item(operation, "unsupported", [error instanceof Error ? error.message : "Invalid history event"], application);
      }
    }
    if (operation.op === "set_follow_up") {
      try {
        const after = updateSessionApplication(application, application.version, { followUp: operation.followUp }, nowIso());
        previewApplications.set(application.localId, after);
        return item(operation, "update", [], application, after);
      } catch (error) {
        return item(operation, "unsupported", [error instanceof Error ? error.message : "Invalid follow-up"], application);
      }
    }
    if (operation.op === "add_cover_letter_version") {
      if (operation.version.jobId !== application.job.jobId) {
        return item(operation, "unsupported", ["Cover-letter version belongs to another job"], application);
      }
      if (!Number.isFinite(Date.parse(operation.version.createdAt))) {
        return item(operation, "unsupported", ["Invalid cover-letter version timestamp"], application);
      }
      try {
        const after = addSessionCoverLetterVersion(application, {
          expectedVersion: application.version,
          version: operation.version,
        });
        previewApplications.set(application.localId, after);
        return item(operation, "update", [], application, after);
      } catch (error) {
        return item(operation, "unsupported", [error instanceof Error ? error.message : "Invalid cover-letter version"], application);
      }
    }
    return item(operation, "unsupported", ["Unsupported operation"], undefined);
  };

  for (const operation of document.operations) {
    const target = targetFor(operation);
    if (target && !storageMatches(storageMode, target)) {
      items.push(item(operation, "storage_conflict", ["Target storage does not match the active repository"]));
      continue;
    }
    const classified = classifyOperation(operation);
    if (storageMode === "remote" && PROPOSAL_STATUSES.has(classified.status)) {
      // Valid write proposal under the RIS mass-import policy: keep the
      // read-only classification result as the planned status, present the
      // operation as policy-blocked and never claim a conflict that was not
      // verified. `unchanged` no-ops fall through unchanged: there is nothing
      // to write, so they must not be reported as policy-blocked or blocked.
      items.push({
        ...classified,
        status: "blocked",
        policyBlocked: true,
        proposedStatus: classified.status,
        reasons: [RIS_BLOCK_REASON],
      });
      continue;
    }
    items.push(classified);
  }
  const fingerprint = await sha256Hex(canonicalDocument({
    document,
    storageMode,
    repositoryKey: binding.repositoryKey,
    contextKey: binding.contextKey,
    versions: applications.map((application) => [application.localId, application.version, application.updatedAt]),
  } as never));
  const blockingStatuses = new Set<MocefPreviewStatus>([
    "duplicate", "version_conflict", "unknown_target", "storage_conflict", "unsupported", "blocked",
  ]);
  const canApply =
    storageMode === "session" &&
    !isRemoteApplicationRepository(repository) &&
    typeof repository.runBatch === "function" &&
    !items.some((entry) => blockingStatuses.has(entry.status));
  const beforeCount = applications.length;
  const projectedCreates = items.filter((entry) => entry.status === "new").length;
  const afterCount = beforeCount + projectedCreates;
  return {
    document,
    storageMode,
    items,
    fingerprint,
    canApply,
    warnings,
    repositoryKey: binding.repositoryKey,
    contextKey: binding.contextKey,
    bindingKey: binding.bindingKey,
    beforeCount,
    afterCount,
  };
}

async function applyOperation(
  repository: ApplicationRepository,
  operation: MocefOperation,
  explicitSubmissionConfirmed: boolean,
  documentId: string,
): Promise<void> {
  if (operation.op === "create") {
    const input = operation.input;
    const created = await repository.create({
      job: input.job,
      coverLetter: input.documents?.coverLetterDraft ?? "",
      cvReference: input.documents?.cvReference,
      coverLetterVersion: input.documents?.coverLetterVersions?.[0] as CoverLetterVersionV1 | undefined,
      idempotencyKey: `mocef:${documentId}:${operation.operationId}:${await sha256Hex(stableStringify(operation))}`,
    });
    const changes: SessionApplicationUpdateChanges = {};
    if (input.applicationDate !== undefined) changes.applicationDate = input.applicationDate;
    if (input.applicationChannel !== undefined) changes.applicationChannel = input.applicationChannel;
    if (input.contact !== undefined) changes.contact = input.contact;
    if (input.notes !== undefined) changes.notes = input.notes;
    if (input.salary !== undefined) changes.salary = input.salary;
    if (input.followUp !== undefined) changes.followUp = input.followUp;
    if (input.documents?.documentStatus !== undefined) changes.documentStatus = input.documents.documentStatus;
    if (Object.keys(changes).length) {
      await repository.update(created.localId, { expectedVersion: created.version, changes });
    }
    return;
  }
  const target = operation.target;
  if (target.storage !== "session") throw new MocefError("mocef_storage_conflict", "Session apply only accepts session targets");
  if (operation.op === "update") {
    await repository.update(target.id, { expectedVersion: operation.expectedVersion, changes: updateChanges(operation) });
    return;
  }
  if (operation.op === "transition_status") {
    await repository.transitionStatus(target.id, {
      expectedVersion: operation.expectedVersion,
      to: operation.to,
      at: operation.at ?? nowIso(),
      ...(operation.note ? { note: operation.note } : {}),
      // A flag inside an imported file or a generic batch confirmation is
      // never per-item user confirmation; only an explicit submitted
      // operation ID (checked before this call) may set confirmed.
      ...(explicitSubmissionConfirmed ? { confirmed: true } : {}),
    });
    return;
  }
  if (operation.op === "append_history") {
    await repository.addHistory(target.id, { ...operation.event, expectedVersion: operation.expectedVersion });
    return;
  }
  if (operation.op === "set_follow_up") {
    await repository.update(target.id, { expectedVersion: operation.expectedVersion, changes: { followUp: operation.followUp } });
    return;
  }
  if (operation.op === "add_cover_letter_version") {
    await repository.addCoverLetterVersion(target.id, { expectedVersion: operation.expectedVersion, version: operation.version });
    return;
  }
  throw new MocefError("mocef_operation_unsupported", "Unsupported MOCEF operation");
}

export async function applyMocefImport(
  document: MocefApplicationDocument,
  repository: ApplicationRepository,
  storageMode: "session" | "remote",
  expectedFingerprint: string,
  userConfirmed: boolean,
  contextKey = "",
  confirmedOperationIds: readonly string[] = [],
): Promise<MocefPreviewItem[]> {
  // The generic batch confirmation flag is retained for backward
  // compatibility with non-submission imports, but it never authorizes a
  // draft -> submitted transition.
  void userConfirmed;
  if (storageMode !== "session") throw new MocefError("mocef_ris_import_blocked", "RIS mass import is blocked");
  if (isRemoteApplicationRepository(repository)) {
    throw new MocefError("mocef_ris_import_blocked", "RIS mass import is blocked");
  }
  const confirmedSubmissionIds = new Set(
    confirmedOperationIds.filter((operationId): operationId is string => typeof operationId === "string"),
  );
  for (const operation of document.operations) {
    if (operation.op !== "transition_status" || operation.to !== "submitted") continue;
    if (!confirmedSubmissionIds.has(operation.operationId)) {
      throw new MocefError(
        "mocef_confirmation_required",
        "Submission requires explicit per-operation user confirmation",
      );
    }
  }
  if (!repository.runBatch) throw new MocefError("mocef_unsupported_repository", "This repository has no atomic batch boundary");
  // Capture the caller's repository binding before runBatch swaps in its
  // private clone; the clone is an implementation detail of the atomic write,
  // not a different repository identity.
  const binding = repositoryBinding(repository, contextKey);
  return repository.runBatch(async (active) => {
    // Recompute the fingerprint against the state inside the same locked
    // transaction boundary. A preview produced before another write is stale.
    const preview = await previewMocefImportForBinding(document, active, storageMode, binding);
    if (preview.fingerprint !== expectedFingerprint) {
      throw new MocefError("mocef_preview_stale", "Preview is stale; reload the applications and preview again");
    }
    if (!preview.canApply) throw new MocefError("mocef_conflict", "Import has blocking preview items");
    for (const operation of document.operations) {
      const item = preview.items.find((entry) => entry.operationId === operation.operationId);
      if (item?.status === "unchanged") continue;
      const explicitSubmissionConfirmed =
        operation.op === "transition_status" &&
        operation.to === "submitted" &&
        confirmedSubmissionIds.has(operation.operationId);
      await applyOperation(active, operation, explicitSubmissionConfirmed, document.documentId);
    }
    return preview.items;
  });
}

export function isBlockingPreview(item: MocefPreviewItem): boolean {
  return !["new", "update", "unchanged", "needs_confirmation"].includes(item.status);
}
