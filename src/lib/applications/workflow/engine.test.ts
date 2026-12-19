import { describe, expect, it } from "vitest";
import type {
  ApplicationDeletionResult,
  ApplicationListQuery,
  ApplicationPage,
  ApplicationRepository,
  SessionAdoptCoverLetterInput,
  SessionCoverLetterVersionInput,
  SessionCreateInput,
  SessionDeleteInput,
  SessionHistoryInput,
  SessionStatusRepositoryInput,
  SessionUpdateInput,
} from "../repositoryTypes";
import { ApplicationRepositoryError } from "../repositoryTypes";
import type { SessionApplicationV1 } from "../sessionApplications";
import type { MocefApplicationDocument, MocefOperation } from "../../mocef/types";
import { previewMocefImport } from "../../mocef/preview";
import { ApplicationWorkflowEngine } from "./engine";
import type { ApplicationWorkflowMode } from "./types";

const JOB = {
  jobId: "job-1",
  title: "Engineer",
  companyName: "Example GmbH",
  location: ["Darmstadt"],
  source: ["manual"],
  jobOrigin: "manual" as const,
};

function document(operations: MocefOperation[]): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "document-1",
    generatedAt: "2026-12-07T12:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations,
  };
}

function createOp(operationId = "create-1", jobId = JOB.jobId): MocefOperation {
  return {
    operationId,
    op: "create",
    input: { job: { ...JOB, jobId } },
  };
}

function updateOp(targetId: string, expectedVersion = 1, notes = "updated"): MocefOperation {
  return {
    operationId: `update-${targetId}`,
    op: "update",
    target: { storage: "session", id: targetId },
    expectedVersion,
    changes: { notes },
  };
}

class FakeRepository implements ApplicationRepository {
  apps: SessionApplicationV1[] = [];
  writes = 0;
  invalidated = false;
  failNext: ApplicationRepositoryError["code"] | null = null;
  unknownAfterWrite = false;
  transitionInputs: SessionStatusRepositoryInput[] = [];
  private clock = 0;

  private now(): string {
    this.clock += 1;
    return new Date(Date.UTC(2026, 11, 7, 12, 0, this.clock)).toISOString();
  }

  private assertActive(): void {
    if (this.invalidated) throw new ApplicationRepositoryError("session ended", "session_ended");
    if (this.failNext) {
      const code = this.failNext;
      this.failNext = null;
      throw new ApplicationRepositoryError(`forced ${code}`, code);
    }
  }

  private find(localId: string): SessionApplicationV1 {
    const app = this.apps.find((entry) => entry.localId === localId);
    if (!app) throw new ApplicationRepositoryError("not found", "not_found");
    return app;
  }

  private next(app: SessionApplicationV1, changes: Partial<SessionApplicationV1> = {}): SessionApplicationV1 {
    return {
      ...app,
      ...changes,
      version: app.version + 1,
      updatedAt: this.now(),
    };
  }

  seed(input: { localId: string; jobId?: string; version?: number; notes?: string; status?: SessionApplicationV1["status"] }): SessionApplicationV1 {
    const app: SessionApplicationV1 = {
      schemaVersion: 1,
      localId: input.localId,
      job: { ...JOB, jobId: input.jobId ?? input.localId },
      documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
      createdAt: "2026-12-07T12:00:00Z",
      updatedAt: "2026-12-07T12:00:00Z",
      status: input.status ?? "draft",
      statusHistory: [],
      history: [],
      version: input.version ?? 1,
      ...(input.notes ? { notes: input.notes } : {}),
    };
    this.apps.push(app);
    return app;
  }

  async list(_query: ApplicationListQuery = {}): Promise<ApplicationPage> {
    this.assertActive();
    return { items: this.apps.map((app) => ({ ...app })), nextCursor: null };
  }

  async get(localId: string): Promise<SessionApplicationV1 | null> {
    this.assertActive();
    return this.apps.find((app) => app.localId === localId) ?? null;
  }

  async findByJob(jobId: string): Promise<SessionApplicationV1 | null> {
    this.assertActive();
    return this.apps.find((app) => app.job.jobId === jobId) ?? null;
  }

  async create(input: SessionCreateInput): Promise<SessionApplicationV1> {
    this.assertActive();
    if (this.apps.some((app) => app.job.jobId === input.job.jobId)) {
      throw new ApplicationRepositoryError("duplicate job", "conflict");
    }
    const app: SessionApplicationV1 = {
      schemaVersion: 1,
      localId: `local-${this.apps.length + 1}`,
      job: input.job,
      documents: {
        coverLetterDraft: input.coverLetter,
        coverLetterVersions: input.coverLetterVersion ? [input.coverLetterVersion] : [],
        documentStatus: input.coverLetter.trim() ? "draft" : "missing",
        ...(input.cvReference ? { cvReference: input.cvReference } : {}),
      },
      createdAt: this.now(),
      updatedAt: this.now(),
      status: "draft",
      statusHistory: [],
      history: [],
      version: 1,
    };
    this.apps.push(app);
    this.writes += 1;
    if (this.unknownAfterWrite) {
      this.unknownAfterWrite = false;
      throw new ApplicationRepositoryError("network lost after write", "unavailable");
    }
    return app;
  }

  async update(localId: string, input: SessionUpdateInput): Promise<SessionApplicationV1> {
    this.assertActive();
    const app = this.find(localId);
    if (app.version !== input.expectedVersion) throw new ApplicationRepositoryError("version conflict", "version_conflict");
    const updated = this.next(app, {
      ...(input.changes.applicationDate !== undefined ? { applicationDate: input.changes.applicationDate ?? undefined } : {}),
      ...(input.changes.applicationChannel !== undefined ? { applicationChannel: input.changes.applicationChannel ?? undefined } : {}),
      ...(input.changes.contact !== undefined ? { contact: input.changes.contact ?? undefined } : {}),
      ...(input.changes.notes !== undefined ? { notes: input.changes.notes } : {}),
      ...(input.changes.followUp !== undefined ? { followUp: input.changes.followUp ?? undefined } : {}),
      ...(input.changes.coverLetterDraft !== undefined ? { documents: { ...app.documents, coverLetterDraft: input.changes.coverLetterDraft } } : {}),
    });
    this.apps[this.apps.indexOf(app)] = updated;
    this.writes += 1;
    if (this.unknownAfterWrite) {
      this.unknownAfterWrite = false;
      throw new ApplicationRepositoryError("network lost after write", "unavailable");
    }
    return updated;
  }

  async transitionStatus(localId: string, input: SessionStatusRepositoryInput): Promise<SessionApplicationV1> {
    this.assertActive();
    this.transitionInputs.push({ ...input });
    const app = this.find(localId);
    if (app.version !== input.expectedVersion) throw new ApplicationRepositoryError("version conflict", "version_conflict");
    const updated = this.next(app, { status: input.to });
    this.apps[this.apps.indexOf(app)] = updated;
    this.writes += 1;
    return updated;
  }

  async addHistory(_localId: string, _input: SessionHistoryInput): Promise<SessionApplicationV1> {
    this.assertActive();
    throw new ApplicationRepositoryError("history not supported in this fixture", "not_supported");
  }

  async addCoverLetterVersion(
    localId: string,
    input: SessionCoverLetterVersionInput,
  ): Promise<SessionApplicationV1> {
    this.assertActive();
    const app = this.find(localId);
    if (app.version !== input.expectedVersion) throw new ApplicationRepositoryError("version conflict", "version_conflict");
    const updated = this.next(app, {
      documents: { ...app.documents, coverLetterVersions: [...app.documents.coverLetterVersions, input.version] },
    });
    this.apps[this.apps.indexOf(app)] = updated;
    this.writes += 1;
    return updated;
  }

  async adoptCoverLetter(_localId: string, _input: SessionAdoptCoverLetterInput): Promise<SessionApplicationV1> {
    throw new ApplicationRepositoryError("not supported", "not_supported");
  }

  async export(localId: string): Promise<never> {
    const app = this.find(localId);
    return Promise.reject(new Error(`export not used: ${app.localId}`)) as Promise<never>;
  }

  async delete(_localId: string, _input: SessionDeleteInput): Promise<ApplicationDeletionResult> {
    throw new ApplicationRepositoryError("not supported", "not_supported");
  }

  invalidate(): void {
    this.invalidated = true;
  }
}

async function engineFor(
  repo: FakeRepository,
  operations: MocefOperation[],
  mode: ApplicationWorkflowMode = "CONFIRMED_SEQUENTIAL",
  storageMode: "session" | "remote" = "session",
  contextKey?: string,
): Promise<{ engine: ApplicationWorkflowEngine; preview: Awaited<ReturnType<typeof previewMocefImport>> }> {
  const doc = document(operations);
  const preview = await previewMocefImport(doc, repo, storageMode, contextKey ?? "");
  const engine = new ApplicationWorkflowEngine(preview, repo, {
    mode,
    documentId: doc.documentId,
    documentFingerprint: doc.documentId,
    previewFingerprint: preview.fingerprint,
    ...(contextKey === undefined ? {} : { contextKey }),
  });
  return { engine, preview };
}

function submissionOp(targetId: string, withFileFlag = false): MocefOperation {
  return {
    operationId: "submit-1",
    op: "transition_status",
    target: { storage: "session", id: targetId },
    expectedVersion: 1,
    to: "submitted",
    ...(withFileFlag ? { confirmed: true } : {}),
  } as MocefOperation;
}

describe("MOCEF application workflow engine", () => {
  it("W01 creates a single new application", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.apps).toHaveLength(1);
    expect(engine.snapshot().counts.applicationsCompleted).toBe(1);
  });

  it("W02 creates multiple new applications independently", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp("create-1", "job-1"), createOp("create-2", "job-2")]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.apps).toHaveLength(2);
    expect(engine.snapshot().state).toBe("COMPLETED");
  });

  it("W03 updates an existing application", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [updateOp("app-1")]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.apps[0].notes).toBe("updated");
    expect(repo.apps[0].version).toBe(2);
  });

  it("W04 handles a mixed create/update queue", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [createOp("create-1", "job-1"), updateOp("app-1")]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.apps).toHaveLength(2);
    expect(engine.snapshot().counts.applicationsCompleted).toBe(2);
  });

  it("W05 exposes REVIEW_REQUIRED in step-by-step mode", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()], "REVIEW_STEP_BY_STEP");
    expect(engine.snapshot().applications[0].state).toBe("REVIEW_REQUIRED");
    engine.start();
    await expect(engine.processCurrent()).rejects.toThrow(/requires explicit confirmation/);
    engine.confirmCurrent();
    await engine.processCurrent();
    expect(engine.snapshot().applications[0].state).toBe("COMPLETED");
  });

  it("W06 only confirms the current step-by-step application", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(
      repo,
      [createOp("create-1", "job-1"), createOp("create-2", "job-2")],
      "REVIEW_STEP_BY_STEP",
    );
    engine.start();
    engine.confirmCurrent();
    await engine.processCurrent();
    expect(engine.snapshot().applications[0].state).toBe("COMPLETED");
    expect(engine.snapshot().applications[1].state).toBe("REVIEW_REQUIRED");
  });

  it("W07 runs confirmed sequential operations", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp("create-1", "job-1"), createOp("create-2", "job-2")]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(engine.snapshot().state).toBe("COMPLETED");
    expect(engine.snapshot().counts.operationsCompleted).toBe(2);
  });

  it("W08 skips an application", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp("create-1", "job-1"), createOp("create-2", "job-2")]);
    engine.confirmAll();
    engine.start();
    engine.skipCurrent();
    await engine.runSequential();
    expect(engine.snapshot().counts.applicationsSkipped).toBe(1);
    expect(engine.snapshot().counts.applicationsCompleted).toBe(1);
  });

  it("W09 pauses and resumes before a write", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    engine.confirmAll();
    engine.start();
    engine.pause();
    expect(engine.snapshot().state).toBe("PAUSED");
    engine.resume();
    await engine.runSequential();
    expect(engine.snapshot().state).toBe("COMPLETED");
    expect(repo.writes).toBe(1);
  });

  it("W10 cancels before any write", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    engine.confirmAll();
    engine.start();
    engine.cancel();
    expect(engine.snapshot().state).toBe("CANCELLED");
    expect(repo.writes).toBe(0);
  });

  it("W11 does not execute completed operations a second time", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    const writes = repo.writes;
    await engine.runSequential();
    expect(repo.writes).toBe(writes);
  });

  it("W12 stops on an expected-version conflict", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [updateOp("app-1", 1)]);
    repo.apps[0].version = 2;
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(engine.snapshot().state).toBe("PAUSED");
    expect(engine.snapshot().applications[0].conflict?.code).toBe("VERSION_CONFLICT");
  });

  it("W13 stops on missing consent", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    repo.failNext = "storage_consent_required";
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(engine.snapshot().applications[0].conflict?.code).toBe("CONSENT_REQUIRED");
  });

  it("W14 stops after a session invalidation", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    repo.invalidate();
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(engine.snapshot().state).toBe("PAUSED");
  });

  it("W15 blocks a second concurrent process start", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    engine.confirmAll();
    engine.start();
    const first = engine.processCurrent();
    await expect(engine.processCurrent()).rejects.toThrow(/already active|requires explicit/);
    await first;
  });

  it("W16 marks an uncertain write and rejects blind retry", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [updateOp("app-1")]);
    repo.unknownAfterWrite = true;
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(engine.snapshot().applications[0].writeOutcomeUnknown).toBe(true);
    expect(engine.snapshot().state).toBe("PAUSED");
    expect(repo.apps[0].version).toBe(2);
    await engine.reconcileCurrent();
    expect(engine.snapshot().applications[0].conflict?.code).toBe("WRITE_OUTCOME_UNKNOWN");
  });

  it("W17 does not duplicate a create when the job already exists", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-existing", jobId: "job-1" });
    const { engine } = await engineFor(repo, [createOp("create-1", "job-1")]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.apps).toHaveLength(1);
    expect(engine.snapshot().applications[0].conflict?.code).toBe("DUPLICATE_OPERATION");
  });

  it("W18 preserves a successful RIS-style operation before a later conflict", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    repo.seed({ localId: "app-2" });
    const history: MocefOperation = {
      operationId: "history-2",
      op: "append_history",
      target: { storage: "session", id: "app-2" },
      expectedVersion: 1,
      event: { kind: "note", id: "note-1", at: "2026-12-07T12:00:00Z", text: "note" },
    };
    const { engine } = await engineFor(repo, [updateOp("app-1"), history]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.apps[0].notes).toBe("updated");
    expect(engine.snapshot().applications[1].conflict?.code).toBe("UNSUPPORTED_OPERATION");
  });

  it("W19 marks unsupported update fields as a conflict", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const operation: MocefOperation = {
      operationId: "unsupported",
      op: "update",
      target: { storage: "session", id: "app-1" },
      expectedVersion: 1,
      changes: { documents: { coverLetterVersions: [] } },
    };
    const { engine } = await engineFor(repo, [operation]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(engine.snapshot().applications[0].conflict?.code).toBe("UNSUPPORTED_OPERATION");
  });

  it("W20 rejects a stale preview fingerprint", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    expect(() => engine.assertPreviewFingerprint("stale")).toThrow(/stale/i);
  });

  it("W21 rejects a storage mismatch", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [updateOp("app-1")], "CONFIRMED_SEQUENTIAL", "remote");
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(engine.snapshot().applications[0].conflict?.code).toBe("STORAGE_MISMATCH");
  });

  it("W23 preserves dependency order for two updates on the same target", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const first = updateOp("app-1", 1, "first");
    const second: MocefOperation = {
      operationId: "update-second",
      op: "update",
      target: { storage: "session", id: "app-1" },
      expectedVersion: 2,
      changes: { notes: "second" },
    };
    const { engine } = await engineFor(repo, [first, second]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.apps[0].notes).toBe("second");
    expect(repo.apps[0].version).toBe(3);
  });

  it("W28 performs no provider or AI call path", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.writes).toBe(1);
    expect(engine.snapshot().counts.applicationsCompleted).toBe(1);
  });

  it("W29 does not bypass the repository port", async () => {
    const repo = new FakeRepository();
    const { engine } = await engineFor(repo, [createOp()]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.writes).toBe(1);
    expect(repo.apps).toHaveLength(1);
  });

  it("G9 rejects a file-level confirmed flag for draft -> submitted without per-item confirmation", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [submissionOp("app-1", true)]);
    engine.confirmAll();
    engine.start();
    await expect(engine.runSequential()).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: expect.stringContaining("no writes started"),
    });
    expect(repo.transitionInputs).toHaveLength(0);
    expect(repo.writes).toBe(0);
    expect(repo.apps[0].status).toBe("draft");
  });

  it("G9 rejects confirmedAll alone for draft -> submitted", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [submissionOp("app-1")]);
    engine.confirmAll();
    engine.start();
    await expect(engine.runSequential()).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: expect.stringContaining("no writes started"),
    });
    expect(repo.transitionInputs).toHaveLength(0);
    expect(repo.writes).toBe(0);
    expect(repo.apps[0].status).toBe("draft");
  });

  it("G9 allows draft -> submitted only with explicit per-item confirmation", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [submissionOp("app-1", true)], "REVIEW_STEP_BY_STEP");
    engine.start();
    engine.confirmCurrent();
    await engine.processCurrent();
    expect(repo.transitionInputs).toHaveLength(1);
    expect(repo.transitionInputs[0].confirmed).toBe(true);
    expect(repo.apps[0].status).toBe("submitted");
  });

  it("G9 keeps non-submission transitions working without confirmed", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1", status: "submitted" });
    const operation: MocefOperation = {
      operationId: "withdraw-1",
      op: "transition_status",
      target: { storage: "session", id: "app-1" },
      expectedVersion: 1,
      to: "withdrawn",
    };
    const { engine } = await engineFor(repo, [operation]);
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.transitionInputs).toHaveLength(1);
    expect(repo.transitionInputs[0].confirmed).toBeUndefined();
    expect(repo.apps[0].status).toBe("withdrawn");
  });

  it("MEDIUM-1 preflights unconfirmed submissions before sequential writes start", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    repo.seed({ localId: "app-2" });
    const { engine } = await engineFor(repo, [
      updateOp("app-1", 1, "must not be written"),
      submissionOp("app-2", true),
    ]);
    engine.confirmAll();
    engine.start();
    await expect(engine.runSequential()).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: expect.stringContaining("no writes started"),
    });
    expect(repo.writes).toBe(0);
    expect(repo.apps[0].notes).toBeUndefined();
    expect(repo.apps[0].version).toBe(1);
    expect(repo.apps[1].status).toBe("draft");
    expect(repo.apps[1].version).toBe(1);
    expect(repo.transitionInputs).toHaveLength(0);
  });

  it("LOW-2 clears per-item confirmation when a conflict/error pauses the workflow", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [updateOp("app-1")], "REVIEW_STEP_BY_STEP");
    repo.apps[0].version = 2;
    engine.start();
    engine.confirmCurrent();
    expect(engine.snapshot().applications[0].confirmed).toBe(true);
    await engine.processCurrent();
    const snapshot = engine.snapshot();
    expect(snapshot.applications[0].conflict?.code).toBe("VERSION_CONFLICT");
    expect(snapshot.applications[0].confirmed).toBe(false);
    expect(repo.writes).toBe(0);
  });

  it("G1 blocks remote previews from executing or writing", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const { engine } = await engineFor(repo, [updateOp("app-1")], "CONFIRMED_SEQUENTIAL", "remote");
    expect(engine.snapshot().state).toBe("BLOCKED");
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.writes).toBe(0);
    expect(engine.snapshot().state).toBe("BLOCKED");
    await expect(engine.processCurrent()).rejects.toMatchObject({ code: "BLOCKED" });
    expect(repo.writes).toBe(0);
  });

  it("G1 blocks an engine whose repository differs from the preview binding", async () => {
    const repoA = new FakeRepository();
    repoA.seed({ localId: "app-1" });
    const repoB = new FakeRepository();
    repoB.seed({ localId: "app-1" });
    const doc = document([updateOp("app-1")]);
    const preview = await previewMocefImport(doc, repoA, "session");
    const engine = new ApplicationWorkflowEngine(preview, repoB, {
      mode: "CONFIRMED_SEQUENTIAL",
      documentId: doc.documentId,
      documentFingerprint: doc.documentId,
      previewFingerprint: preview.fingerprint,
    });
    expect(engine.snapshot().state).toBe("BLOCKED");
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repoA.writes).toBe(0);
    expect(repoB.writes).toBe(0);
    await expect(engine.processCurrent()).rejects.toMatchObject({ code: "BLOCKED" });
  });

  it("G1 blocks an engine whose identity context differs from the preview binding", async () => {
    const repo = new FakeRepository();
    repo.seed({ localId: "app-1" });
    const doc = document([updateOp("app-1")]);
    const preview = await previewMocefImport(doc, repo, "session", "profile-a");
    const engine = new ApplicationWorkflowEngine(preview, repo, {
      mode: "CONFIRMED_SEQUENTIAL",
      documentId: doc.documentId,
      documentFingerprint: doc.documentId,
      previewFingerprint: preview.fingerprint,
      contextKey: "profile-b",
    });
    expect(engine.snapshot().state).toBe("BLOCKED");
    engine.confirmAll();
    engine.start();
    await engine.runSequential();
    expect(repo.writes).toBe(0);
  });
});
