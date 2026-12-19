import type { ApplicationRepository } from "../repositoryTypes";
import { ApplicationRepositoryError } from "../repositoryTypes";
import type {
  ApplicationRepositoryErrorCode,
} from "../repositoryTypes";
import type {
  ApplicationWorkflowApplication,
  ApplicationWorkflowConflictCode,
  ApplicationWorkflowCounts,
  ApplicationWorkflowMode,
  ApplicationWorkflowOperation,
  ApplicationWorkflowOptions,
  ApplicationWorkflowSnapshot,
  ApplicationWorkflowState,
} from "./types";
import type { SessionApplicationUpdateChanges } from "../sessionApplications";
import type { SessionApplicationV1 } from "../sessionApplications";
import type { MocefOperation } from "../../mocef/types";
import type { MocefPreview, MocefPreviewItem } from "../../mocef/preview";
import { isRemoteApplicationRepository, repositoryBinding } from "../../mocef/preview";
import { sha256Hex, stableStringify } from "../../mocef/serializer";

class WorkflowConflictError extends Error {
  readonly code: ApplicationWorkflowConflictCode;
  readonly operationId?: string;
  readonly targetId?: string;
  readonly expectedVersion?: number;
  readonly actualVersion?: number;

  constructor(
    code: ApplicationWorkflowConflictCode,
    message: string,
    details: {
      operationId?: string;
      targetId?: string;
      expectedVersion?: number;
      actualVersion?: number;
    } = {}
  ) {
    super(message);
    this.name = "WorkflowConflictError";
    this.code = code;
    this.operationId = details.operationId;
    this.targetId = details.targetId;
    this.expectedVersion = details.expectedVersion;
    this.actualVersion = details.actualVersion;
  }
}

const BLOCKING_PREVIEW_STATUSES = new Set([
  "duplicate",
  "version_conflict",
  "unknown_target",
  "storage_conflict",
  "unsupported",
  "blocked",
]);

function blockingCode(item: MocefPreviewItem): ApplicationWorkflowConflictCode {
  if (item.status === "duplicate") return "DUPLICATE_OPERATION";
  if (item.status === "version_conflict") return "VERSION_CONFLICT";
  if (item.status === "unknown_target") return "TARGET_MISSING";
  if (item.status === "storage_conflict") return "STORAGE_MISMATCH";
  if (item.status === "unsupported") return "UNSUPPORTED_OPERATION";
  return "BLOCKED";
}

function mapRepositoryError(error: unknown): WorkflowConflictError {
  if (error instanceof WorkflowConflictError) return error;
  if (error instanceof ApplicationRepositoryError) {
    const code: ApplicationRepositoryErrorCode = error.code;
    if (code === "version_conflict") return new WorkflowConflictError("VERSION_CONFLICT", error.message);
    if (code === "not_found") return new WorkflowConflictError("TARGET_MISSING", error.message);
    if (code === "storage_consent_required") return new WorkflowConflictError("CONSENT_REQUIRED", error.message);
    if (code === "owner_mismatch" || code === "forbidden" || code === "unauthorized") {
      return new WorkflowConflictError("OWNER_FORBIDDEN", error.message);
    }
    if (code === "not_supported") return new WorkflowConflictError("UNSUPPORTED_OPERATION", error.message);
    if (code === "unavailable") {
      return new WorkflowConflictError("WRITE_OUTCOME_UNKNOWN", error.message);
    }
    if (code === "validation_error") return new WorkflowConflictError("VALIDATION_ERROR", error.message);
    if (code === "aborted" || code === "session_ended") return new WorkflowConflictError("FAILED", error.message);
    return new WorkflowConflictError("FAILED", error.message);
  }
  return new WorkflowConflictError("FAILED", error instanceof Error ? error.message : "Workflow operation failed");
}

function changesForUpdate(operation: Extract<MocefOperation, { op: "update" }>): SessionApplicationUpdateChanges {
  const changes = operation.changes;
  const output: SessionApplicationUpdateChanges = {};
  if (changes.documents) {
    if (changes.documents.coverLetterVersions) {
      throw new WorkflowConflictError(
        "UNSUPPORTED_OPERATION",
        "Update cannot replace cover-letter versions; use add_cover_letter_version"
      );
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

function createChanges(operation: Extract<MocefOperation, { op: "create" }>): SessionApplicationUpdateChanges {
  const input = operation.input;
  const output: SessionApplicationUpdateChanges = {};
  if (input.applicationDate !== undefined) output.applicationDate = input.applicationDate;
  if (input.applicationChannel !== undefined) output.applicationChannel = input.applicationChannel;
  if (input.contact !== undefined) output.contact = input.contact;
  if (input.notes !== undefined) output.notes = input.notes;
  if (input.salary !== undefined) output.salary = input.salary;
  if (input.followUp !== undefined) output.followUp = input.followUp;
  if (input.documents?.documentStatus !== undefined) output.documentStatus = input.documents.documentStatus;
  return output;
}

function emptyCounts(applications: ApplicationWorkflowApplication[]): ApplicationWorkflowCounts {
  const operations = applications.flatMap((application) => application.operations);
  return {
    applicationsTotal: applications.length,
    applicationsCompleted: applications.filter((application) => application.state === "COMPLETED").length,
    applicationsPending: applications.filter((application) =>
      ["PENDING", "REVIEW_REQUIRED", "PROCESSING", "PAUSED"].includes(application.state)
    ).length,
    applicationsSkipped: applications.filter((application) => application.state === "SKIPPED").length,
    applicationsConflict: applications.filter((application) => application.state === "CONFLICT").length,
    applicationsFailed: applications.filter((application) => application.state === "FAILED").length,
    operationsTotal: operations.length,
    operationsCompleted: operations.filter((operation) => operation.state === "COMPLETED").length,
  };
}

function cloneSnapshot(snapshot: ApplicationWorkflowSnapshot): ApplicationWorkflowSnapshot {
  return {
    ...snapshot,
    applications: snapshot.applications.map((application) => ({
      ...application,
      operations: application.operations.map((operation) => ({ ...operation })),
    })),
    counts: { ...snapshot.counts },
  };
}

export class ApplicationWorkflowEngine {
  private readonly repository: ApplicationRepository;
  private readonly mode: ApplicationWorkflowMode;
  private readonly documentFingerprint: string;
  private readonly previewFingerprint: string;
  private readonly now: () => string;
  private readonly idempotencySalt: string;
  private applications: ApplicationWorkflowApplication[];
  private state: ApplicationWorkflowState = "IDLE";
  private currentIndex = 0;
  private confirmedAll = false;
  private active = false;
  private lastError: string | undefined;
  private readonly blocked: boolean;
  private readonly blockReason: string;

  constructor(preview: MocefPreview, repository: ApplicationRepository, options: ApplicationWorkflowOptions) {
    this.repository = repository;
    this.mode = options.mode;
    this.documentFingerprint = options.documentFingerprint;
    this.previewFingerprint = options.previewFingerprint;
    this.now = options.now ?? (() => new Date().toISOString());
    this.idempotencySalt = options.idempotencySalt ?? options.documentId;
    this.applications = this.buildApplications(preview);

    const expectedContextKey = options.contextKey ?? "";
    const expectedBinding = repositoryBinding(repository, expectedContextKey);
    const previewContextKey = preview.contextKey ?? "";
    let blockReason = "";
    if (preview.storageMode !== "session") {
      blockReason = "Remote/RIS storage is blocked for workflow execution";
    } else if (isRemoteApplicationRepository(repository)) {
      blockReason = "Remote/RIS repositories cannot execute a session workflow";
    } else if (!preview.repositoryKey || preview.repositoryKey !== expectedBinding.repositoryKey) {
      blockReason = "Preview was computed for a different repository";
    } else if (previewContextKey !== expectedContextKey) {
      blockReason = "Preview was computed for a different identity context";
    } else if (preview.bindingKey && preview.bindingKey !== expectedBinding.bindingKey) {
      blockReason = "Preview binding does not match the active repository context";
    }
    this.blocked = blockReason.length > 0;
    this.blockReason = blockReason;
    if (this.blocked) {
      this.state = "BLOCKED";
      this.lastError = blockReason;
    }
  }

  private buildApplications(preview: MocefPreview): ApplicationWorkflowApplication[] {
    const operationById = new Map(preview.document.operations.map((operation) => [operation.operationId, operation]));
    const groups = new Map<string, ApplicationWorkflowApplication>();
    for (const item of preview.items) {
      const operation = operationById.get(item.operationId);
      if (!operation) continue;
      const key = operation.op === "create" ? `create:${operation.operationId}` : `target:${operation.target.id}`;
      let application = groups.get(key);
      if (!application) {
        application = {
          key,
          title: item.title,
          targetId: item.targetId,
          isCreate: operation.op === "create",
          state: "PENDING",
          operations: [],
          before: item.before,
          after: item.after,
          confirmed: false,
        };
        groups.set(key, application);
      }
      application.operations.push({
        operationId: operation.operationId,
        op: operation.op,
        source: operation,
        state: "PENDING",
      });
      if (BLOCKING_PREVIEW_STATUSES.has(item.status)) {
        application.state = "CONFLICT";
        application.conflict = {
          code: blockingCode(item),
          message: item.reasons.join("; ") || "Preview contains a blocking conflict",
          operationId: item.operationId,
          ...(item.targetId ? { targetId: item.targetId } : {}),
        };
      }
    }
    const result = [...groups.values()];
    if (this.mode === "REVIEW_STEP_BY_STEP") {
      const first = result.find((application) => application.state === "PENDING");
      if (first) first.state = "REVIEW_REQUIRED";
    }
    return result;
  }

  private assertActive(): void {
    if (this.active) throw new Error("A workflow write is already active");
    if (this.state === "CANCELLED") throw new Error("The workflow was cancelled");
  }

  private current(): ApplicationWorkflowApplication | undefined {
    return this.applications[this.currentIndex];
  }

  private setError(error: unknown, operation?: ApplicationWorkflowOperation): void {
    const mapped = mapRepositoryError(error);
    this.lastError = mapped.message;
    if (!operation) {
      this.state = "PAUSED";
      return;
    }
    operation.conflict = {
      code: mapped.code,
      message: mapped.message,
      operationId: operation.operationId,
      ...(mapped.targetId ? { targetId: mapped.targetId } : {}),
      ...(mapped.expectedVersion !== undefined ? { expectedVersion: mapped.expectedVersion } : {}),
      ...(mapped.actualVersion !== undefined ? { actualVersion: mapped.actualVersion } : {}),
    };
    operation.writeOutcomeUnknown = mapped.code === "WRITE_OUTCOME_UNKNOWN";
    const application = this.current();
    if (application) {
      // A confirmation belongs to a single execution attempt only; never let
      // it survive a conflict/error and authorize a later retry.
      application.confirmed = false;
      application.conflict = operation.conflict;
      if (mapped.code === "WRITE_OUTCOME_UNKNOWN") {
        application.state = "PAUSED";
        application.writeOutcomeUnknown = true;
      } else if (mapped.code === "FAILED" || mapped.code === "VALIDATION_ERROR") {
        application.state = "FAILED";
      } else {
        application.state = "CONFLICT";
      }
      for (const pending of application.operations) {
        if (pending.operationId !== operation.operationId && pending.state === "PENDING") pending.state = "SKIPPED";
      }
    }
    this.state = "PAUSED";
  }

  private async currentApplication(targetId: string): Promise<SessionApplicationV1> {
    const current = await this.repository.get(targetId);
    if (!current) {
      throw new WorkflowConflictError("TARGET_MISSING", "Target application was not found", { targetId });
    }
    return current;
  }

  private assertVersion(current: SessionApplicationV1, expectedVersion: number, operationId: string): void {
    if (current.version !== expectedVersion) {
      throw new WorkflowConflictError(
        "VERSION_CONFLICT",
        `Expected version ${expectedVersion}, current ${current.version}`,
        { operationId, targetId: current.localId, expectedVersion, actualVersion: current.version }
      );
    }
  }

  private async executeOperation(
    application: ApplicationWorkflowApplication,
    operation: ApplicationWorkflowOperation,
  ): Promise<SessionApplicationV1> {
    if (this.blocked) {
      throw new WorkflowConflictError("BLOCKED", this.blockReason, { operationId: operation.operationId });
    }
    const source = operation.source;
    if (source.op === "create") {
      const existing = await this.repository.findByJob(source.input.job.jobId);
      if (existing) {
        throw new WorkflowConflictError(
          "DUPLICATE_OPERATION",
          "An application for this job already exists",
          { operationId: source.operationId, targetId: existing.localId }
        );
      }
      const versions = source.input.documents?.coverLetterVersions ?? [];
      if (versions.length > 1) {
        throw new WorkflowConflictError("UNSUPPORTED_OPERATION", "A create cannot accept multiple cover-letter versions", {
          operationId: source.operationId,
        });
      }
      const created = await this.repository.create({
        job: source.input.job,
        coverLetter: source.input.documents?.coverLetterDraft ?? "",
        ...(source.input.documents?.cvReference ? { cvReference: source.input.documents.cvReference } : {}),
        ...(versions[0] ? { coverLetterVersion: versions[0] } : {}),
        idempotencyKey: `workflow:${this.idempotencySalt}:${source.operationId}:${await sha256Hex(stableStringify(source))}`,
      });
      application.targetId = created.localId;
      const changes = createChanges(source);
      if (Object.keys(changes).length > 0) {
        return await this.repository.update(created.localId, {
          expectedVersion: created.version,
          changes,
        });
      }
      return created;
    }

    const target = source.target;
    if (target.storage !== "session") {
      throw new WorkflowConflictError("STORAGE_MISMATCH", "Non-session targets are read-only in the session workflow", {
        operationId: source.operationId,
        targetId: target.id,
      });
    }
    const current = await this.currentApplication(target.id);
    this.assertVersion(current, source.expectedVersion, source.operationId);
    if (source.op === "update") {
      const changes = changesForUpdate(source);
      if (Object.keys(changes).length === 0) return current;
      return await this.repository.update(target.id, { expectedVersion: source.expectedVersion, changes });
    }
    if (source.op === "transition_status") {
      const requiresSubmissionConfirmation = source.to === "submitted" && current.status === "draft";
      // Only explicit per-item user confirmation (confirmCurrent) may authorize
      // draft -> submitted. Imported file flags, application fields and
      // confirmAll/confirmedAll are never user confirmation.
      if (requiresSubmissionConfirmation && application.confirmed !== true) {
        throw new WorkflowConflictError("VALIDATION_ERROR", "Submission requires explicit per-item user confirmation", {
          operationId: source.operationId,
          targetId: target.id,
        });
      }
      const perItemConfirmed = requiresSubmissionConfirmation && application.confirmed === true;
      return await this.repository.transitionStatus(target.id, {
        expectedVersion: source.expectedVersion,
        to: source.to,
        at: source.at ?? this.now(),
        ...(source.note ? { note: source.note } : {}),
        ...(perItemConfirmed ? { confirmed: true } : {}),
      });
    }
    if (source.op === "append_history") {
      return await this.repository.addHistory(target.id, {
        ...source.event,
        expectedVersion: source.expectedVersion,
      });
    }
    if (source.op === "set_follow_up") {
      return await this.repository.update(target.id, {
        expectedVersion: source.expectedVersion,
        changes: { followUp: source.followUp },
      });
    }
    return await this.repository.addCoverLetterVersion(target.id, {
      expectedVersion: source.expectedVersion,
      version: source.version,
    });
  }

  private async executeCurrent(): Promise<boolean> {
    const application = this.current();
    if (!application) {
      this.state = "COMPLETED";
      return false;
    }
    if (application.state === "CONFLICT" || application.state === "FAILED" || application.state === "PAUSED") {
      this.state = "PAUSED";
      return false;
    }
    this.active = true;
    application.state = "PROCESSING";
    try {
      for (const operation of application.operations) {
        if (operation.state === "COMPLETED" || operation.state === "SKIPPED") continue;
        operation.state = "PROCESSING";
        try {
          const result = await this.executeOperation(application, operation);
          operation.state = "COMPLETED";
          application.after = result;
        } catch (error) {
          this.setError(error, operation);
          return false;
        }
      }
      application.state = "COMPLETED";
      application.confirmed = false;
      this.currentIndex += 1;
      const next = this.current();
      if (next) {
        if (this.mode === "REVIEW_STEP_BY_STEP" && next.state === "PENDING") next.state = "REVIEW_REQUIRED";
      } else {
        this.state = "COMPLETED";
      }
      return true;
    } finally {
      this.active = false;
    }
  }

  assertPreviewFingerprint(fingerprint: string): void {
    if (fingerprint !== this.previewFingerprint) {
      throw new WorkflowConflictError("PREVIEW_STALE", "Preview is stale; reload and preview again");
    }
  }

  start(): ApplicationWorkflowSnapshot {
    if (this.blocked) return this.snapshot();
    this.assertActive();
    if (this.mode === "CONFIRMED_SEQUENTIAL" && !this.confirmedAll) {
      throw new Error("Confirmed sequential mode requires explicit overall confirmation");
    }
    this.state = "RUNNING";
    return this.snapshot();
  }

  confirmAll(): ApplicationWorkflowSnapshot {
    if (this.blocked) return this.snapshot();
    this.assertActive();
    this.confirmedAll = true;
    for (const application of this.applications) {
      if (application.state === "REVIEW_REQUIRED") application.state = "PENDING";
    }
    this.state = "RUNNING";
    return this.snapshot();
  }

  confirmCurrent(): ApplicationWorkflowSnapshot {
    if (this.blocked) {
      throw new WorkflowConflictError("BLOCKED", this.blockReason);
    }
    this.assertActive();
    const application = this.current();
    if (!application) throw new Error("No current application");
    if (application.state !== "PENDING" && application.state !== "REVIEW_REQUIRED") {
      throw new Error("The current application is not reviewable");
    }
    application.confirmed = true;
    application.state = "PENDING";
    this.state = "RUNNING";
    return this.snapshot();
  }

  async processCurrent(): Promise<ApplicationWorkflowSnapshot> {
    if (this.blocked) {
      throw new WorkflowConflictError("BLOCKED", this.blockReason);
    }
    this.assertActive();
    if (this.mode === "CONFIRMED_SEQUENTIAL" && !this.confirmedAll) {
      throw new Error("Confirmed sequential mode requires explicit overall confirmation");
    }
    const application = this.current();
    if (!application) {
      this.state = "COMPLETED";
      return this.snapshot();
    }
    if (this.mode === "REVIEW_STEP_BY_STEP" && !application.confirmed) {
      throw new Error("The current application requires explicit confirmation");
    }
    await this.executeCurrent();
    return this.snapshot();
  }

  async runSequential(): Promise<ApplicationWorkflowSnapshot> {
    if (this.blocked) return this.snapshot();
    this.assertActive();
    if (this.mode !== "CONFIRMED_SEQUENTIAL") throw new Error("Sequential execution requires CONFIRMED_SEQUENTIAL");
    if (!this.confirmedAll) throw new Error("Confirmed sequential mode requires explicit overall confirmation");
    const unconfirmedSubmission = this.applications
      .slice(this.currentIndex)
      .find((application) =>
        (application.state === "PENDING" || application.state === "REVIEW_REQUIRED") &&
        application.confirmed !== true &&
        application.operations.some((operation) =>
          operation.source.op === "transition_status" && operation.source.to === "submitted"
        )
      );
    if (unconfirmedSubmission) {
      const message = "Submission requires explicit per-item confirmation; no writes started";
      this.lastError = message;
      throw new WorkflowConflictError("VALIDATION_ERROR", message);
    }
    this.state = "RUNNING";
    while (this.state === "RUNNING" && this.currentIndex < this.applications.length) {
      const ok = await this.executeCurrent();
      if (!ok) break;
    }
    return this.snapshot();
  }

  skipCurrent(): ApplicationWorkflowSnapshot {
    this.assertActive();
    const application = this.current();
    if (!application) return this.snapshot();
    application.state = "SKIPPED";
    for (const operation of application.operations) {
      if (operation.state === "PENDING") operation.state = "SKIPPED";
    }
    this.currentIndex += 1;
    const next = this.current();
    if (next && this.mode === "REVIEW_STEP_BY_STEP" && next.state === "PENDING") next.state = "REVIEW_REQUIRED";
    if (!next) this.state = "COMPLETED";
    return this.snapshot();
  }

  /**
   * Called only after an existing create/edit form has completed its own
   * repository save. The result is read back before the queue advances.
   */
  async completeCurrentWith(saved: SessionApplicationV1): Promise<ApplicationWorkflowSnapshot> {
    if (this.blocked) {
      throw new WorkflowConflictError("BLOCKED", this.blockReason);
    }
    this.assertActive();
    const application = this.current();
    if (!application) throw new Error("No current application");
    if (!application.operations.every((operation) => operation.op === "create" || operation.op === "update")) {
      throw new Error("The current application has operations that require workflow execution");
    }
    const verified = await this.repository.get(saved.localId);
    if (!verified) {
      throw new WorkflowConflictError("WRITE_OUTCOME_UNKNOWN", "Saved application could not be verified");
    }
    application.targetId = verified.localId;
    application.after = verified;
    application.state = "COMPLETED";
    application.writeOutcomeUnknown = false;
    application.confirmed = false;
    for (const operation of application.operations) {
      operation.state = "COMPLETED";
    }
    this.currentIndex += 1;
    const next = this.current();
    if (next && this.mode === "REVIEW_STEP_BY_STEP" && next.state === "PENDING") {
      next.state = "REVIEW_REQUIRED";
    }
    if (!next) this.state = "COMPLETED";
    return this.snapshot();
  }

  pause(): ApplicationWorkflowSnapshot {
    if (this.active) throw new Error("Cannot pause during an active write");
    this.state = "PAUSED";
    return this.snapshot();
  }

  resume(): ApplicationWorkflowSnapshot {
    if (this.active) throw new Error("Cannot resume during an active write");
    this.state = "RUNNING";
    return this.snapshot();
  }

  cancel(): ApplicationWorkflowSnapshot {
    if (this.active) throw new Error("Cannot cancel during an active write");
    for (const application of this.applications) {
      for (const operation of application.operations) {
        if (operation.state === "PENDING") operation.state = "SKIPPED";
      }
      if (application.state === "PENDING" || application.state === "REVIEW_REQUIRED") application.state = "SKIPPED";
    }
    this.state = "CANCELLED";
    return this.snapshot();
  }

  /**
   * Read-only reconciliation for an uncertain write. It never retries a write
   * and never invents idempotency: an ambiguous result stays blocked.
   */
  async reconcileCurrent(): Promise<ApplicationWorkflowSnapshot> {
    if (this.blocked) {
      throw new WorkflowConflictError("BLOCKED", this.blockReason);
    }
    this.assertActive();
    const application = this.current();
    if (!application || !application.writeOutcomeUnknown) return this.snapshot();
    const operation = application.operations.find((entry) => entry.writeOutcomeUnknown);
    if (!operation) return this.snapshot();
    const source = operation.source;
    if (source.op === "create") {
      const existing = await this.repository.findByJob(source.input.job.jobId);
      if (existing) {
        application.targetId = existing.localId;
        application.after = existing;
        application.conflict = {
          code: "WRITE_OUTCOME_UNKNOWN",
          message: "A matching job exists, but findByJob alone is not proof of this create; owner decision required",
          operationId: operation.operationId,
          targetId: existing.localId,
          actualVersion: existing.version,
        };
        application.state = "CONFLICT";
        operation.state = "CONFLICT";
        this.state = "PAUSED";
        return this.snapshot();
      }
    } else {
      const current = await this.repository.get(source.target.id);
      if (current) {
        application.conflict = {
          code: "WRITE_OUTCOME_UNKNOWN",
          message: "Repository state changed but cannot be attributed safely; owner decision required",
          operationId: operation.operationId,
          targetId: source.target.id,
          expectedVersion: source.expectedVersion,
          actualVersion: current.version,
        };
        application.state = "CONFLICT";
        operation.state = "CONFLICT";
        this.state = "PAUSED";
        return this.snapshot();
      }
    }
    application.conflict = {
      code: "WRITE_OUTCOME_UNKNOWN",
      message: "No unambiguous repository result; owner decision required",
      operationId: operation.operationId,
      ...(application.targetId ? { targetId: application.targetId } : {}),
    };
    application.state = "CONFLICT";
    operation.state = "CONFLICT";
    this.state = "PAUSED";
    return this.snapshot();
  }

  /** Explicit owner decision after reconciliation; never invoked automatically. */
  markCurrentCompletedByOwner(): ApplicationWorkflowSnapshot {
    if (this.blocked) {
      throw new WorkflowConflictError("BLOCKED", this.blockReason);
    }
    this.assertActive();
    const application = this.current();
    if (!application || application.conflict?.code !== "WRITE_OUTCOME_UNKNOWN") {
      throw new Error("Only an uncertain write can be marked completed by the owner");
    }
    if (!application.targetId) throw new Error("The reconciled target identity is missing");
    application.state = "COMPLETED";
    application.writeOutcomeUnknown = false;
    for (const operation of application.operations) operation.state = "COMPLETED";
    this.currentIndex += 1;
    const next = this.current();
    if (next && this.mode === "REVIEW_STEP_BY_STEP" && next.state === "PENDING") next.state = "REVIEW_REQUIRED";
    if (!next) this.state = "COMPLETED";
    return this.snapshot();
  }

  snapshot(): ApplicationWorkflowSnapshot {
    const snapshot: ApplicationWorkflowSnapshot = {
      mode: this.mode,
      state: this.state,
      applications: this.applications,
      currentIndex: this.currentIndex,
      counts: emptyCounts(this.applications),
      confirmedAll: this.confirmedAll,
      documentFingerprint: this.documentFingerprint,
      ...(this.lastError ? { lastError: this.lastError } : {}),
      canResume: this.state === "PAUSED" && !this.active,
    };
    return cloneSnapshot(snapshot);
  }
}

export type { MocefPreview };
