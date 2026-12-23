import { describe, expect, it } from "vitest";
import { createSessionApplicationRepository } from "../applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../applications/sessionApplications";
import { buildConflictReport, buildPortfolioFiles, collectAllApplications, toMocefSnapshot, type MocefExportSelection } from "./export";
import { parseMocefMarkdown, validateApplicationDocument } from "./parser";
import { serializeApplicationDocument } from "./serializer";
import { applyMocefImport, previewMocefImport } from "./preview";
import { MocefError, type MocefApplicationDocument, type MocefOperation } from "./types";
import {
  applyCareerContextImport,
  exportCareerContextMarkdown,
  parseAndPreviewCareerContextMarkdown,
  parseCareerContextMarkdown,
  previewCareerContextImport,
} from "../career/contextExchange";
import { createCareerContext, type CareerContextV1 } from "../career/knowledge";
import {
  clearOtherCareerContextSessions,
  readCareerContextSession,
  writeCareerContextSession,
} from "../career/contextSession";

const ALL_SELECTION: MocefExportSelection = {
  includeContact: true,
  includeNotes: true,
  includeCoverLetters: true,
  includeHistory: true,
  includeCvReference: true,
  includeSalary: true,
};

function syntheticJob(jobId: string, title = "Synthetic Job") {
  return {
    jobId,
    title,
    companyName: "Synthetic Company",
    location: ["Darmstadt"],
    source: ["manual"],
    jobOrigin: "manual" as const,
  };
}

function fullApplication(): SessionApplicationV1 {
  const base = createSessionApplication({
    localId: "local-1",
    now: "2026-12-07T09:00:00Z",
    job: syntheticJob("manual:job-1"),
    coverLetter: "Synthetic letter content",
    cvReference: { cvId: "cv-1", documentId: "doc-1", label: "Synthetic CV", cvSource: "uploaded" },
  });
  return {
    ...base,
    status: "submitted",
    statusHistory: [
      { at: "2026-12-07T09:00:00Z", from: null, to: "draft" },
      { at: "2026-12-07T10:00:00Z", from: "draft", to: "submitted" },
    ],
    history: [
      { kind: "feedback", id: "hist-1", at: "2026-12-07T11:00:00Z", text: "Synthetic feedback" },
      {
        kind: "interview",
        id: "hist-2",
        at: "2026-12-07T12:00:00Z",
        scheduledAt: "2026-12-10T10:00:00Z",
        note: "Synthetic appointment",
      },
    ],
    documents: {
      ...base.documents,
      coverLetterVersions: [
        {
          versionId: "clv-1",
          jobId: "manual:job-1",
          createdAt: "2026-12-07T09:05:00Z",
          content: "Synthetic version content",
          source: "manual",
          language: "de",
          model: "synthetic-model",
        },
      ],
      documentStatus: "draft",
    },
    applicationDate: "2026-12-07T09:30:00Z",
    applicationChannel: "portal",
    contact: { name: "Synthetic Contact", email: "contact@example.test", phone: "+49 000 000" },
    notes: "Synthetic free note",
    salary: {
      expectation: { amount: 65000, currency: "EUR", period: "year" },
      offer: { amount: 70000, currency: "EUR", period: "year" },
    },
    followUp: { dueOn: "2026-12-20", status: "open", note: "Synthetic follow-up note" },
  };
}

function applicationDocument(
  operations: MocefOperation[],
  extra: Partial<MocefApplicationDocument> = {},
): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "completeness-doc",
    generatedAt: "2026-12-08T09:00:00Z",
    language: "de",
    producer: { kind: "human", name: "synthetic" },
    exportScope: "changes_only",
    snapshot: [],
    operations,
    extensions: {},
    ...extra,
  };
}

function expectMocefError(action: () => unknown, code: string): void {
  let caught: unknown;
  try {
    action();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(MocefError);
  expect((caught as MocefError).code).toBe(code);
}

function fullCareerContext(): CareerContextV1 {
  const base = createCareerContext({ documentId: "career-roundtrip", language: "en", asOf: "2026-12-08" });
  return {
    ...base,
    sources: [
      {
        id: "src-cv",
        type: "cv",
        label: "Synthetic CV",
        synthetic: true,
        sensitivity: "personal",
        referenceId: "cv-ref-1",
        coverage: "Synthetic coverage",
      },
      {
        id: "src-research",
        type: "research",
        label: "Synthetic research",
        synthetic: true,
        sensitivity: "public",
      },
    ],
    facts: [
      {
        id: "fact-1",
        category: "skill",
        statement: "TypeScript",
        evidenceStatus: "self_reported",
        sourceIds: ["src-cv"],
        reviewStatus: "pending_user_review",
        synthetic: true,
      },
    ],
    derivedMetrics: [
      {
        id: "metric-1",
        name: "Synthetic count",
        value: 2,
        method: "count",
        scope: "synthetic export",
        asOf: "2026-12-08",
        sourceIds: ["src-cv"],
      },
    ],
    researchReferences: [
      {
        id: "ref-1",
        citation: "Synthetic reference",
        sourceType: "preprint",
        synthetic: true,
        provenanceSourceId: "src-research",
        url: "https://example.test/paper",
      },
    ],
    researchFindings: [
      {
        id: "finding-1",
        statement: "Synthetic finding",
        referenceIds: ["ref-1"],
        strength: "weak",
        limitations: "Synthetic only",
        synthetic: true,
      },
    ],
    recommendations: [
      {
        id: "rec-1",
        statement: "Practice TypeScript",
        sourceIds: ["src-cv"],
        status: "proposed",
        synthetic: true,
      },
    ],
    openQuestions: ["Synthetic question?"],
  };
}

describe("MOCEF_EXPORT_CONTRACT", () => {
  it("redacts personal categories and salary by default", () => {
    const source = fullApplication();
    const files = buildPortfolioFiles([source], "session", "full_authorized", {});
    const snapshot = files[0].document.snapshot[0];
    expect(snapshot.job).toEqual(source.job);
    expect(snapshot.status).toBe("submitted");
    expect(snapshot.followUp?.dueOn).toBe("2026-12-20");
    expect(snapshot.followUp?.note).toBeUndefined();
    expect(snapshot.contact).toBeUndefined();
    expect(snapshot.notes).toBeUndefined();
    expect(snapshot.salary).toBeUndefined();
    expect(snapshot.documents).toBeUndefined();
    expect(snapshot.statusHistory).toBeUndefined();
    expect(snapshot.history).toBeUndefined();
    for (const privateValue of [
      "Synthetic Contact",
      "contact@example.test",
      "+49 000 000",
      "Synthetic free note",
      "Synthetic letter content",
      "Synthetic version content",
      "cv-1",
      "65000",
      "Synthetic feedback",
      "Synthetic appointment",
      "Synthetic follow-up note",
    ]) {
      expect(files[0].markdown).not.toContain(privateValue);
    }
  });

  it("includes every agreed category only when explicitly selected", () => {
    const source = fullApplication();
    const snapshot = toMocefSnapshot(source, ALL_SELECTION);
    expect(snapshot.contact).toEqual(source.contact);
    expect(snapshot.notes).toBe(source.notes);
    expect(snapshot.salary).toEqual(source.salary);
    expect(snapshot.followUp?.note).toBe("Synthetic follow-up note");
    expect(snapshot.documents?.coverLetterDraft).toBe("Synthetic letter content");
    expect(snapshot.documents?.coverLetterVersions).toEqual(source.documents.coverLetterVersions);
    expect(snapshot.documents?.cvReference).toEqual(source.documents.cvReference);
    expect(snapshot.documents?.documentStatus).toBe("draft");
    expect(snapshot.statusHistory).toEqual(source.statusHistory);
    expect(snapshot.history).toEqual(source.history);
  });

  it("implicitly includes the documents block for direct cover-letter or CV selection", () => {
    const source = fullApplication();
    const letters = toMocefSnapshot(source, { includeCoverLetters: true });
    expect(letters.documents?.coverLetterDraft).toBe("Synthetic letter content");
    expect(letters.documents?.coverLetterVersions).toHaveLength(1);
    expect(letters.documents?.cvReference).toBeUndefined();

    const cv = toMocefSnapshot(source, { includeCvReference: true });
    expect(cv.documents?.cvReference).toEqual(source.documents.cvReference);
    expect(cv.documents?.coverLetterDraft).toBeUndefined();
    expect(cv.documents?.coverLetterVersions).toBeUndefined();
  });

  it("builds a contract-valid read-only conflict report with safe metadata only", () => {
    const file = buildConflictReport({
      storage: "session",
      targetId: "local-1",
      expectedVersion: 3,
      actualVersion: 4,
      operationId: "op-1",
      safeReason: "Application changed since export",
    });
    expect(file.document.kind).toBe("conflict");
    expect(file.document.exportScope).toBe("conflict_report");
    expect(file.document.snapshot).toEqual([]);
    expect(file.document.operations).toEqual([]);
    expect(file.document.conflict).toMatchObject({
      target: { storage: "session", id: "local-1" },
      expectedVersion: 3,
      actualVersion: 4,
      operationId: "op-1",
      safeReason: "Application changed since export",
    });
    const parsed = parseMocefMarkdown(file.markdown);
    expect(parsed.kind).toBe("conflict");
    expect(() => buildConflictReport({ storage: "session", targetId: "  " })).toThrowError(MocefError);
  });

  it("validates conflict report safe reasons against hostile input", () => {
    for (const safeReason of [
      "https://user:pass@example.test/x",
      "Application changed since export\n<script>alert(1)</script>",
      "secret: token=abc123",
      "x".repeat(501),
    ]) {
      expectMocefError(
        () => buildConflictReport({ storage: "session", targetId: "local-1", safeReason }),
        "mocef_schema_invalid",
      );
    }
    const file = buildConflictReport({
      storage: "session",
      targetId: "local-1",
      safeReason: "  Version conflict (retry)  ",
    });
    expect(file.document.conflict?.safeReason).toBe("Version conflict (retry)");
  });
});

describe("MOCEF_IMPORT_CONTRACT", () => {
  it("previews and applies a complete create operation without persisting planning", async () => {
    const repository = createSessionApplicationRepository({
      initial: [],
      idFactory: () => "local-created",
      now: () => "2026-12-08T10:00:00Z",
    });
    const document = applicationDocument([
      {
        operationId: "create-all",
        op: "create",
        input: {
          job: syntheticJob("manual:create-job", "Created Synthetic Job"),
          documents: {
            coverLetterDraft: "Synthetic draft",
            coverLetterVersions: [
              {
                versionId: "clv-1",
                jobId: "manual:create-job",
                createdAt: "2026-12-08T09:30:00Z",
                content: "Synthetic version",
                source: "manual",
                language: "de",
                model: "synthetic-model",
              },
            ],
            cvReference: { cvId: "cv-1", documentId: "doc-1", label: "Synthetic CV", cvSource: "uploaded" },
            documentStatus: "ready",
          },
          applicationDate: "2026-12-08T09:00:00Z",
          applicationChannel: "online",
          contact: { name: "Synthetic Contact", email: "contact@example.test", phone: "+49 000 000" },
          notes: "Synthetic free note",
          salary: { offer: { amount: 70000, currency: "EUR", period: "year" } },
          followUp: { dueOn: "2026-12-20", status: "open", note: "Synthetic follow-up note" },
        },
        planning: {
          applicationDeadline: "2026-12-31",
          source: "Synthetic posting",
          verification: "user_review_required",
        },
      },
    ]);
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.canApply).toBe(true);
    expect(preview.items[0].status).toBe("new");
    expect(preview.warnings.join(" ")).toMatch(/deadline/i);
    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
    const [created] = await collectAllApplications(repository);
    expect(created.localId).toBe("local-created");
    expect(created.job).toEqual(syntheticJob("manual:create-job", "Created Synthetic Job"));
    expect(created.documents.coverLetterDraft).toBe("Synthetic draft");
    expect(created.documents.coverLetterVersions).toHaveLength(1);
    expect(created.documents.cvReference?.cvId).toBe("cv-1");
    expect(created.documents.documentStatus).toBe("ready");
    expect(created.applicationDate).toBe("2026-12-08T09:00:00Z");
    expect(created.applicationChannel).toBe("online");
    expect(created.contact?.email).toBe("contact@example.test");
    expect(created.notes).toBe("Synthetic free note");
    expect(created.salary?.offer?.amount).toBe(70000);
    expect(created.followUp?.note).toBe("Synthetic follow-up note");
    expect(created.status).toBe("draft");
    expect("applicationDeadline" in created).toBe(false);
  });

  it("warns about the document-level planning extension and never persists it", async () => {
    const source = fullApplication();
    const repository = createSessionApplicationRepository({ initial: [source] });
    const document = applicationDocument(
      [
        {
          operationId: "update-note",
          op: "update",
          target: { storage: "session", id: source.localId },
          expectedVersion: source.version,
          changes: { notes: "Changed synthetic note" },
        },
      ],
      {
        extensions: {
          "mays.planning": { applicationDeadline: "2026-12-31", verification: "user_review_required" },
        },
      },
    );
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items[0].status).toBe("update");
    expect(preview.warnings.join(" ")).toMatch(/deadline/i);
    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
    const [updated] = await collectAllApplications(repository);
    expect(updated.notes).toBe("Changed synthetic note");
    expect("applicationDeadline" in updated).toBe(false);
  });

  it("rejects duplicate history IDs on a target and keeps the import blocked", async () => {
    const source = fullApplication();
    const repository = createSessionApplicationRepository({ initial: [source] });
    const document = applicationDocument([
      {
        operationId: "hist-dup",
        op: "append_history",
        target: { storage: "session", id: source.localId },
        expectedVersion: source.version,
        event: { kind: "note", id: "hist-1", at: "2026-12-08T09:00:00Z", text: "Duplicate id" },
      },
    ]);
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items[0].status).toBe("unsupported");
    expect(preview.items[0].reasons.join(" ")).toMatch(/already exists/i);
    expect(preview.canApply).toBe(false);
    await expect(applyMocefImport(document, repository, "session", preview.fingerprint, true)).rejects.toMatchObject({
      code: "mocef_conflict",
    });
    const [unchanged] = await collectAllApplications(repository);
    expect(unchanged.history).toHaveLength(2);
  });

  it("validates schema gaps: salary, references, update fields, kind/scope and conflict body", () => {
    const baseSnapshot = toMocefSnapshot(fullApplication(), ALL_SELECTION);
    const snapshotDoc = applicationDocument([], { kind: "portfolio", exportScope: "selected_fields", snapshot: [baseSnapshot] });

    const badSalary = JSON.parse(JSON.stringify(snapshotDoc)) as MocefApplicationDocument;
    badSalary.snapshot[0].salary = { expectation: { amount: 0, currency: "EUR", period: "year" } };
    expectMocefError(() => validateApplicationDocument(badSalary), "mocef_schema_invalid");

    const badVersionRef = JSON.parse(JSON.stringify(snapshotDoc)) as MocefApplicationDocument;
    badVersionRef.snapshot[0].documents!.coverLetterVersions![0].jobId = "manual:other-job";
    expectMocefError(() => validateApplicationDocument(badVersionRef), "mocef_schema_invalid");

    const duplicateVersionIds = JSON.parse(JSON.stringify(snapshotDoc)) as MocefApplicationDocument;
    duplicateVersionIds.snapshot[0].documents!.coverLetterVersions!.push(
      { ...duplicateVersionIds.snapshot[0].documents!.coverLetterVersions![0] },
    );
    expectMocefError(() => validateApplicationDocument(duplicateVersionIds), "mocef_schema_invalid");

    const duplicateHistoryIds = JSON.parse(JSON.stringify(snapshotDoc)) as MocefApplicationDocument;
    duplicateHistoryIds.snapshot[0].history!.push({
      kind: "feedback",
      id: "hist-1",
      at: "2026-12-08T09:00:00Z",
      text: "Duplicate history id",
    });
    expectMocefError(() => validateApplicationDocument(duplicateHistoryIds), "mocef_schema_invalid");

    const badUpdate = applicationDocument([
      {
        operationId: "bad-update",
        op: "update",
        target: { storage: "session", id: "local-1" },
        expectedVersion: 1,
        changes: { applicationChannel: "fax" as never },
      },
    ]);
    expectMocefError(() => parseMocefMarkdown(serializeApplicationDocument(badUpdate)), "mocef_schema_invalid");

    const badCreateContact = applicationDocument([
      {
        operationId: "bad-contact",
        op: "create",
        input: { job: syntheticJob("manual:bad"), contact: { email: "x".repeat(321) } },
      },
    ]);
    expectMocefError(() => validateApplicationDocument(badCreateContact), "mocef_schema_invalid");

    const badScope = applicationDocument(
      [{ operationId: "create-1", op: "create", input: { job: syntheticJob("manual:one") } }],
      { kind: "portfolio", exportScope: "changes_only", operations: [] },
    );
    expectMocefError(() => validateApplicationDocument(badScope), "mocef_schema_invalid");

    const badConflict = applicationDocument([], {
      kind: "conflict",
      exportScope: "conflict_report",
      conflict: { target: { storage: "session", id: "local-1" }, expectedVersion: 0 },
    });
    expectMocefError(() => validateApplicationDocument(badConflict), "mocef_schema_invalid");

    const conflictWrongScope = applicationDocument([], {
      kind: "conflict",
      exportScope: "changes_only",
      conflict: { target: { storage: "session", id: "local-1" } },
    });
    expectMocefError(() => validateApplicationDocument(conflictWrongScope), "mocef_schema_invalid");

    const templateWrongScope = applicationDocument([], {
      kind: "template",
      exportScope: "changes_only",
      operations: [],
    });
    expectMocefError(() => validateApplicationDocument(templateWrongScope), "mocef_schema_invalid");
  });

  it("applies all-or-nothing in preview and rejects conflict documents", async () => {
    const existing = fullApplication();
    const repository = createSessionApplicationRepository({ initial: [existing] });
    const document = applicationDocument([
      { operationId: "create-ok", op: "create", input: { job: syntheticJob("manual:new-job") } },
      {
        operationId: "stale-update",
        op: "update",
        target: { storage: "session", id: existing.localId },
        expectedVersion: existing.version + 5,
        changes: { notes: "Do not apply" },
      },
    ]);
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items.map((item) => item.status)).toEqual(["new", "version_conflict"]);
    expect(preview.canApply).toBe(false);
    await expect(applyMocefImport(document, repository, "session", preview.fingerprint, true)).rejects.toMatchObject({
      code: "mocef_conflict",
    });
    expect(await collectAllApplications(repository)).toHaveLength(1);

    const conflictReport = buildConflictReport({ storage: "session", targetId: existing.localId });
    await expect(previewMocefImport(conflictReport.document, repository, "session")).rejects.toMatchObject({
      code: "mocef_operation_unsupported",
    });
    expect(await collectAllApplications(repository)).toHaveLength(1);
  });
});

describe("MOCEF_ROUNDTRIP_CONTRACT", () => {
  it("preserves the full application snapshot through export → parse", () => {
    const source = fullApplication();
    const files = buildPortfolioFiles([source], "session", "full_authorized", ALL_SELECTION);
    const parsed = parseMocefMarkdown(files[0].markdown);
    expect(parsed.kind).toBe("portfolio");
    const document = parsed.document as MocefApplicationDocument;
    expect(document.snapshot).toEqual([toMocefSnapshot(source, ALL_SELECTION)]);
  });

  it("preserves all agreed values through import → export → parse", async () => {
    const repository = createSessionApplicationRepository({
      initial: [],
      idFactory: () => "local-created",
      now: () => "2026-12-08T10:00:00Z",
    });
    const job = syntheticJob("manual:roundtrip", "Roundtrip Synthetic Job");
    const document = applicationDocument([
      {
        operationId: "roundtrip-create",
        op: "create",
        input: {
          job,
          documents: {
            coverLetterDraft: "Synthetic roundtrip draft",
            coverLetterVersions: [
              {
                versionId: "clv-rt",
                jobId: job.jobId,
                createdAt: "2026-12-08T09:30:00Z",
                content: "Synthetic roundtrip version",
                source: "generated",
                language: "en",
                model: "synthetic-model",
              },
            ],
            cvReference: { cvId: "cv-rt", documentId: "doc-rt", label: "Synthetic CV", cvSource: "uploaded" },
            documentStatus: "ready",
          },
          applicationDate: "2026-12-08T09:00:00Z",
          applicationChannel: "email",
          contact: { name: "Synthetic Contact", email: "contact@example.test", phone: "+49 000 000" },
          notes: "Synthetic roundtrip note",
          salary: { expectation: { amount: 65000, currency: "EUR", period: "year" } },
          followUp: { dueOn: "2026-12-20", status: "open", note: "Synthetic roundtrip follow-up" },
        },
      },
    ]);
    const preview = await previewMocefImport(document, repository, "session");
    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
    const [created] = await collectAllApplications(repository);

    const files = buildPortfolioFiles([created], "session", "full_authorized", ALL_SELECTION);
    const parsed = parseMocefMarkdown(files[0].markdown);
    const snapshot = (parsed.document as MocefApplicationDocument).snapshot[0];
    expect(snapshot).toEqual(toMocefSnapshot(created, ALL_SELECTION));
    expect(snapshot.applicationId).toBe("local-created");
    expect(snapshot.job).toEqual(job);
    expect(snapshot.status).toBe("draft");
    expect(snapshot.applicationDate).toBe("2026-12-08T09:00:00Z");
    expect(snapshot.applicationChannel).toBe("email");
    expect(snapshot.contact).toEqual(created.contact);
    expect(snapshot.notes).toBe("Synthetic roundtrip note");
    expect(snapshot.salary).toEqual(created.salary);
    expect(snapshot.followUp).toEqual(created.followUp);
    expect(snapshot.documents).toEqual(created.documents);
    expect(snapshot.createdAt).toBe(created.createdAt);
    expect(snapshot.updatedAt).toBe(created.updatedAt);
  });

  it("preserves the portable career context through export → parse → preview → apply → export", () => {
    const original = fullCareerContext();
    const parsed = parseCareerContextMarkdown(exportCareerContextMarkdown(original));
    expect(parsed.documentId).toBe(original.documentId);
    expect(parsed.sources).toEqual(original.sources);
    expect(parsed.facts).toEqual(original.facts);
    expect(parsed.derivedMetrics).toEqual(original.derivedMetrics);
    expect(parsed.researchReferences).toEqual(original.researchReferences);
    expect(parsed.researchFindings).toEqual(
      original.researchFindings.map((finding) => ({ ...finding, strength: "unknown" })),
    );
    expect(parsed.recommendations).toEqual(original.recommendations);
    expect(parsed.openQuestions).toEqual(original.openQuestions);

    const base = createCareerContext({ documentId: "career-base", language: "en", asOf: "2026-12-08" });
    const preview = previewCareerContextImport(base, parsed);
    expect(preview.errors).toEqual([]);
    expect(preview.conflicts).toEqual([]);
    const applied = applyCareerContextImport(base, preview, true);
    const reParsed = parseCareerContextMarkdown(exportCareerContextMarkdown(applied.context));
    expect(reParsed.sources).toEqual(original.sources);
    expect(reParsed.facts).toEqual(original.facts);
    expect(reParsed.derivedMetrics).toEqual(original.derivedMetrics);
    expect(reParsed.researchReferences).toEqual(original.researchReferences);
    expect(reParsed.researchFindings[0].strength).toBe("unknown");
    expect(reParsed.recommendations).toEqual(original.recommendations);
    expect(reParsed.openQuestions).toEqual(original.openQuestions);
    expect(reParsed.reviewStatus).toBe("pending_user_review");
  });
});

describe("MOCEF_PRIVACY_CONTRACT", () => {
  it("rejects ownerId and server-owned fields at snapshot and create boundaries", () => {
    const snapshotDoc = applicationDocument([], {
      kind: "portfolio",
      exportScope: "selected_fields",
      snapshot: [{ applicationId: "local-1", version: 1, job: syntheticJob("manual:job-1"), status: "draft" }],
    });
    (snapshotDoc.snapshot[0] as unknown as Record<string, unknown>).ownerId = "another-owner";
    expectMocefError(() => validateApplicationDocument(snapshotDoc), "mocef_owner_forbidden");

    for (const forbidden of ["ownerId", "applicationId", "version", "status", "createdAt", "updatedAt"]) {
      const doc = applicationDocument([
        {
          operationId: "create-forbidden",
          op: "create",
          input: { job: syntheticJob("manual:job-1"), [forbidden]: "injected" } as never,
        },
      ]);
      expectMocefError(() => validateApplicationDocument(doc), "mocef_owner_forbidden");
    }

    const updateInjected = applicationDocument([
      {
        operationId: "update-owner",
        op: "update",
        target: { storage: "session", id: "local-1" },
        expectedVersion: 1,
        changes: { ownerId: "injected" } as never,
      },
    ]);
    expectMocefError(() => validateApplicationDocument(updateInjected), "mocef_owner_forbidden");
  });

  it("never exports ownerId or unselected personal values", () => {
    const files = buildPortfolioFiles([fullApplication()], "session", "selected_fields", { summaryOnly: true });
    const markdown = files[0].markdown;
    expect(markdown).not.toContain("ownerId");
    expect(markdown).not.toContain("Synthetic Contact");
    expect(markdown).not.toContain("Synthetic free note");
    expect(markdown).not.toContain("65000");
    expect(markdown).not.toContain("Synthetic letter content");
  });

  it("blocks RIS mass import and marks foreign storage targets as conflicts", async () => {
    const existing = fullApplication();
    const repository = createSessionApplicationRepository({ initial: [existing] });
    const doc = applicationDocument([
      {
        operationId: "ris-update",
        op: "update",
        target: { storage: "ris", id: existing.localId },
        expectedVersion: existing.version,
        changes: { notes: "Remote change" },
      },
    ]);
    const remotePreview = await previewMocefImport(doc, repository, "remote");
    expect(remotePreview.items[0].status).toBe("blocked");
    expect(remotePreview.items[0].policyBlocked).toBe(true);
    expect(remotePreview.items[0].proposedStatus).toBe("update");
    expect(remotePreview.canApply).toBe(false);

    const unknownDoc = applicationDocument([
      {
        operationId: "ris-unknown",
        op: "update",
        target: { storage: "ris", id: "remote-1" },
        expectedVersion: 1,
        changes: { notes: "Remote unknown" },
      },
    ]);
    const unknownPreview = await previewMocefImport(unknownDoc, repository, "remote");
    expect(unknownPreview.items[0].status).toBe("unknown_target");
    expect(unknownPreview.items[0].policyBlocked).toBeUndefined();
    expect(unknownPreview.canApply).toBe(false);

    const sessionPreview = await previewMocefImport(doc, repository, "session");
    expect(sessionPreview.items[0].status).toBe("storage_conflict");
    expect(sessionPreview.canApply).toBe(false);

    await expect(applyMocefImport(doc, repository, "remote", "fingerprint", true)).rejects.toMatchObject({
      code: "mocef_ris_import_blocked",
    });
    expect(await collectAllApplications(repository)).toHaveLength(1);
    expect((await collectAllApplications(repository))[0].notes).toBe(existing.notes);

    const externalDoc = applicationDocument([
      {
        operationId: "external-update",
        op: "update",
        target: { storage: "external", id: "external-1" },
        expectedVersion: 1,
        changes: { notes: "External change" },
      },
    ]);
    expectMocefError(() => parseMocefMarkdown(serializeApplicationDocument(externalDoc)), "mocef_storage_conflict");
  });

  it("keeps career-context privacy boundaries and warns about normalizations", () => {
    const context = fullCareerContext();
    const sensitive = {
      ...context,
      extensions: { "mays.local": { localId: "local-only-id" } },
      sources: context.sources.map((source, index) =>
        index === 0 ? { ...source, locator: "private-local-locator" } : source,
      ),
      researchFindings: context.researchFindings.map((finding) => ({ ...finding, strength: "strong" as const })),
      recommendations: context.recommendations.map((recommendation) => ({ ...recommendation, status: "accepted" as const })),
    };
    const markdown = exportCareerContextMarkdown(sensitive);
    expect(markdown).not.toContain("private-local-locator");
    expect(markdown).not.toContain("local-only-id");

    const preview = previewCareerContextImport(
      createCareerContext({ documentId: "career-base", language: "en", asOf: "2026-12-08" }),
      sensitive,
    );
    expect(preview.incoming.extensions).toBeUndefined();
    expect(preview.incoming.sources[0].locator).toBeUndefined();
    expect(preview.incoming.researchFindings[0].strength).toBe("unknown");
    expect(preview.incoming.recommendations[0].status).toBe("proposed");
    const warnings = preview.warnings.join(" ");
    expect(warnings).toMatch(/Extensions are not imported/);
    expect(warnings).toMatch(/locators are removed/);
    expect(warnings).toMatch(/strength is reset/);
    expect(warnings).toMatch(/Review status is reset/);

    const secret = fullCareerContext();
    secret.sources.push({
      id: "src-secret",
      type: "external_document",
      label: "Secret",
      synthetic: false,
      sensitivity: "secret",
    });
    expect(() => exportCareerContextMarkdown(secret)).toThrowError();
  });

  it("emits career-context normalization warnings on the real Markdown import path", () => {
    const context = fullCareerContext();
    const sensitive = {
      ...context,
      reviewStatus: "accepted" as const,
      extensions: { "mays.local": { localId: "local-only-id" } },
      sources: context.sources.map((source, index) =>
        index === 0 ? { ...source, locator: "private-local-locator" } : source,
      ),
      researchFindings: context.researchFindings.map((finding) => ({ ...finding, strength: "strong" as const })),
      recommendations: context.recommendations.map((recommendation) => ({ ...recommendation, status: "accepted" as const })),
    };
    const markdown = `\`\`\`json\n${JSON.stringify(sensitive)}\n\`\`\``;
    const parsed = parseCareerContextMarkdown(markdown);
    expect(parsed.extensions).toBeUndefined();
    expect(parsed.sources[0].locator).toBeUndefined();
    expect(parsed.researchFindings[0].strength).toBe("unknown");
    const preview = parseAndPreviewCareerContextMarkdown(
      createCareerContext({ documentId: "career-base", language: "en", asOf: "2026-12-08" }),
      markdown,
    );
    expect(preview.errors).toEqual([]);
    const warnings = preview.warnings.join(" ");
    expect(warnings).toMatch(/Extensions are not imported/);
    expect(warnings).toMatch(/locators are removed/);
    expect(warnings).toMatch(/strength is reset/);
    expect(warnings).toMatch(/Review status is reset/);
  });

  it("binds career-context session storage to the active identity", () => {
    sessionStorage.clear();
    const context = createCareerContext({ documentId: "identity-a", language: "de", asOf: "2026-12-08" });
    writeCareerContextSession("profile-a", context);
    writeCareerContextSession("profile-b", { ...context, documentId: "identity-b" });
    clearOtherCareerContextSessions("profile-a");
    expect(readCareerContextSession("profile-b")).toBeNull();
    expect(readCareerContextSession("profile-a")?.documentId).toBe("identity-a");
    sessionStorage.clear();
  });
});
