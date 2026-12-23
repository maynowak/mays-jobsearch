import { describe, expect, it } from "vitest";
import { createSessionApplicationRepository } from "../applications/sessionRepository";
import { createSessionApplication } from "../applications/sessionApplications";
import { buildChangesTemplate, buildPortfolioFiles, collectAllApplications } from "./export";
import { parseMocefMarkdown } from "./parser";
import { applyMocefImport, previewMocefImport } from "./preview";
import type { MocefApplicationDocument } from "./types";

function app(index: number) {
  return createSessionApplication({
    localId: `local-${index}`,
    now: "2026-12-07T09:00:00Z",
    job: {
      jobId: `manual:job-${index}`,
      title: `Synthetic Job ${index}`,
      companyName: "Synthetic Company",
      location: ["Darmstadt"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: `Synthetic letter ${index}`,
  });
}

function repo(count = 1) {
  return createSessionApplicationRepository({ initial: Array.from({ length: count }, (_, index) => app(index)) });
}

function changeDocument(op: MocefApplicationDocument["operations"][number]): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: `test-${Date.now()}`,
    generatedAt: "2026-12-07T09:00:00Z",
    language: "de",
    exportScope: "changes_only",
    snapshot: [],
    operations: [op],
    extensions: {},
  };
}

describe("MOCEF export/import", () => {
  it("exports supported fields, splits 251 entries and never silently truncates", async () => {
    const repository = repo(251);
    const all = await collectAllApplications(repository);
    expect(all).toHaveLength(251);
    const files = buildPortfolioFiles(all, "session", "full_authorized", {});
    expect(files.length).toBe(2);
    expect(files.reduce((sum, file) => sum + file.document.snapshot.length, 0)).toBe(251);
    expect(parseMocefMarkdown(files[0].markdown).kind).toBe("portfolio");
    const group = files[0].document.extensions?.["mays.exchange"];
    expect(group).toMatchObject({ part: 1, totalParts: 2, storage: "session" });
    expect(files[1].document.extensions?.["mays.exchange"]).toMatchObject({ part: 2, totalParts: 2, storage: "session" });
    expect((files[0].document.extensions?.["mays.exchange"] as { group?: string }).group).toBe(
      (files[1].document.extensions?.["mays.exchange"] as { group?: string }).group
    );
  });

  it("reports before/after stock counts for ready and blocked previews", async () => {
    const repository = repo(2);
    const readyDoc = changeDocument({
      operationId: "stock-ready-create",
      op: "create",
      input: {
        job: {
          jobId: "manual:stock-new-job",
          title: "Stock New Job",
          companyName: "Stock Company",
          location: ["Darmstadt"],
          source: ["manual"],
          jobOrigin: "manual",
        },
      },
    });
    const ready = await previewMocefImport(readyDoc, repository, "session");
    expect(ready.beforeCount).toBe(2);
    expect(ready.afterCount).toBe(3);

    const blockedDoc = changeDocument({
      operationId: "stock-duplicate-create",
      op: "create",
      input: {
        job: {
          jobId: "manual:job-0",
          title: "Stock Duplicate Job",
          companyName: "Stock Company",
          location: ["Darmstadt"],
          source: ["manual"],
          jobOrigin: "manual",
        },
      },
    });
    const blocked = await previewMocefImport(blockedDoc, repository, "session");
    expect(blocked.canApply).toBe(false);
    expect(blocked.beforeCount).toBe(2);
    expect(blocked.afterCount).toBe(2);
  });

  it("keeps summary exports compact and preserves storage context", () => {
    const all = [app(1)];
    const files = buildPortfolioFiles(all, "session", "selected_fields", { summaryOnly: true, includeContact: true, includeNotes: true });
    const snapshot = files[0].document.snapshot[0];
    expect(snapshot.contact).toBeUndefined();
    expect(snapshot.notes).toBeUndefined();
    expect(snapshot.documents).toBeUndefined();
    expect(snapshot.salary).toBeUndefined();
    expect(snapshot.followUp).toBeUndefined();
    expect(files[0].document.extensions?.["mays.exchange"]).toMatchObject({ part: 1, totalParts: 1, storage: "session" });
  });

  it("builds a changes template without making the portfolio writable", () => {
    const file = buildChangesTemplate([app(1)], "session");
    expect(file.document.kind).toBe("template");
    expect(file.document.operations).toHaveLength(0);
    expect(file.document.extensions?.["mays.targets"]).toHaveLength(1);
  });

  it("previews and atomically creates a session application", async () => {
    const repository = repo(0);
    const document = changeDocument({
      operationId: "create-1",
      op: "create",
      input: {
        job: { jobId: "manual:new", title: "New Synthetic Job", companyName: "Synthetic", location: ["Berlin"], source: ["manual"], jobOrigin: "manual" },
        notes: "Synthetic note",
      },
    });
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items[0].status).toBe("new");
    expect(preview.canApply).toBe(true);
    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
    expect((await collectAllApplications(repository))).toHaveLength(1);
  });

  it("updates only with the expected version and repells a stale preview", async () => {
    const repository = repo(1);
    const snapshot = (await collectAllApplications(repository))[0];
    const document = changeDocument({
      operationId: "update-1",
      op: "update",
      target: { storage: "session", id: snapshot.localId },
      expectedVersion: snapshot.version,
      changes: { followUp: { dueOn: "2026-12-20", status: "open" } },
    });
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items[0].status).toBe("update");
    await repository.update(snapshot.localId, { expectedVersion: snapshot.version, changes: { notes: "changed" } });
    await expect(applyMocefImport(document, repository, "session", preview.fingerprint, true)).rejects.toMatchObject({
      code: "mocef_preview_stale",
    });
  });

  it("blocks RIS mass import without touching the repository", async () => {
    const repository = repo(1);
    const snapshot = (await collectAllApplications(repository))[0];
    const document = changeDocument({
      operationId: "update-remote",
      op: "update",
      target: { storage: "ris", id: snapshot.localId },
      expectedVersion: snapshot.version,
      changes: { notes: "n" },
    });
    const preview = await previewMocefImport(document, repository, "remote");
    expect(preview.items[0].status).toBe("blocked");
    expect(preview.items[0].policyBlocked).toBe(true);
    expect(preview.items[0].proposedStatus).toBe("update");
    expect(preview.canApply).toBe(false);
    expect((await collectAllApplications(repository))[0].notes).toBe(snapshot.notes);

    const unknownDocument = changeDocument({
      operationId: "update-remote-unknown",
      op: "update",
      target: { storage: "ris", id: "remote-1" },
      expectedVersion: 1,
      changes: { notes: "n" },
    });
    const unknownPreview = await previewMocefImport(unknownDocument, repository, "remote");
    expect(unknownPreview.items[0].status).toBe("unknown_target");
    expect(unknownPreview.items[0].policyBlocked).toBeUndefined();
    expect(unknownPreview.canApply).toBe(false);
    expect((await collectAllApplications(repository))[0].notes).toBe(snapshot.notes);
  });

  it("requires explicit per-operation confirmation for draft to submitted, not generic batch or file flag", async () => {
    const repository = repo(1);
    const snapshot = (await collectAllApplications(repository))[0];
    const document = changeDocument({
      operationId: "submit-1",
      op: "transition_status",
      target: { storage: "session", id: snapshot.localId },
      expectedVersion: snapshot.version,
      to: "submitted",
      confirmed: true,
    });
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items[0].status).toBe("needs_confirmation");

    // A generic batch confirmation boolean never authorizes submission.
    await expect(
      applyMocefImport(document, repository, "session", preview.fingerprint, true),
    ).rejects.toMatchObject({ code: "mocef_confirmation_required" });
    const afterRejected = (await collectAllApplications(repository))[0];
    expect(afterRejected.status).toBe("draft");
    expect(afterRejected.version).toBe(snapshot.version);

    // Only the explicit per-operation confirmation ID authorizes submission.
    await applyMocefImport(
      document,
      repository,
      "session",
      preview.fingerprint,
      false,
      "",
      ["submit-1"],
    );
    expect((await collectAllApplications(repository))[0].status).toBe("submitted");
  });
});

describe("MOCEF review regressions", () => {
  it("scopes create idempotency to document + payload and never rewrites another job", async () => {
    const repository = repo(0);
    const first = changeDocument({
      operationId: "create-reused",
      op: "create",
      input: {
        job: { jobId: "manual:first", title: "First", companyName: "Synthetic", location: ["Berlin"], source: ["manual"], jobOrigin: "manual" },
        notes: "first note",
      },
    });
    first.documentId = "document-a";
    const firstPreview = await previewMocefImport(first, repository, "session");
    await applyMocefImport(first, repository, "session", firstPreview.fingerprint, true);

    const second = changeDocument({
      operationId: "create-reused",
      op: "create",
      input: {
        job: { jobId: "manual:second", title: "Second", companyName: "Synthetic", location: ["Berlin"], source: ["manual"], jobOrigin: "manual" },
        notes: "second note",
      },
    });
    second.documentId = "document-b";
    const secondPreview = await previewMocefImport(second, repository, "session");
    expect(secondPreview.items[0].status).toBe("new");
    await applyMocefImport(second, repository, "session", secondPreview.fingerprint, true);

    const all = await collectAllApplications(repository);
    expect(all).toHaveLength(2);
    expect(all.find((application) => application.job.jobId === "manual:first")?.notes).toBe("first note");
    expect(all.find((application) => application.job.jobId === "manual:second")?.notes).toBe("second note");
  });

  it("keeps multiple operations on the same target previewable and applicable in order", async () => {
    const repository = repo(1);
    const snapshot = (await collectAllApplications(repository))[0];
    const document = changeDocument({
      operationId: "multi-1",
      op: "update",
      target: { storage: "session", id: snapshot.localId },
      expectedVersion: 1,
      changes: { notes: "first update" },
    });
    document.operations.push({
      operationId: "multi-2",
      op: "update",
      target: { storage: "session", id: snapshot.localId },
      expectedVersion: 2,
      changes: { notes: "second update" },
    });
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items.map((item) => item.status)).toEqual(["update", "update"]);
    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
    const updated = (await collectAllApplications(repository))[0];
    expect(updated.notes).toBe("second update");
    expect(updated.version).toBe(3);
  });

  it("discards a private batch clone without touching the active repository", async () => {
    const repository = repo(1);
    await expect(repository.runBatch?.(async (active) => {
      active.invalidate();
      throw new Error("cancel");
    })).rejects.toThrow("cancel");
    expect(await collectAllApplications(repository)).toHaveLength(1);
  });

  it("excludes free-text follow-up notes unless notes are explicitly included", async () => {
    const repository = repo(1);
    const snapshot = (await collectAllApplications(repository))[0];
    await repository.update(snapshot.localId, {
      expectedVersion: snapshot.version,
      changes: { notes: "private note", followUp: { dueOn: "2026-12-20", status: "open", note: "private follow-up" } },
    });
    const all = await collectAllApplications(repository);
    const files = buildPortfolioFiles(all, "session", "selected_fields", {});
    const first = files[0].document.snapshot[0];
    expect(first.notes).toBeUndefined();
    expect(first.followUp?.note).toBeUndefined();
    expect(first.followUp?.dueOn).toBe("2026-12-20");
  });
});

describe("MOCEF preview domain fidelity", () => {
  it("shows and applies the actual document, follow-up, transition and history changes", async () => {
    const repository = repo(1);
    const original = (await collectAllApplications(repository))[0];
    const document = changeDocument({
      operationId: "domain-1",
      op: "update",
      target: { storage: "session", id: original.localId },
      expectedVersion: 1,
      changes: {
        documents: { coverLetterDraft: "Revised draft", documentStatus: "ready" },
        followUp: { dueOn: "2026-12-20", status: "open", note: "Follow up" },
      },
    });
    document.operations.push({
      operationId: "domain-2",
      op: "transition_status",
      target: { storage: "session", id: original.localId },
      expectedVersion: 2,
      to: "submitted",
      at: "2026-12-07T10:00:00Z",
    });
    document.operations.push({
      operationId: "domain-3",
      op: "append_history",
      target: { storage: "session", id: original.localId },
      expectedVersion: 3,
      event: { kind: "feedback", id: "feedback-1", at: "2026-12-07T11:00:00Z", text: "Positive feedback" },
    });
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items.map((item) => item.status)).toEqual(["update", "needs_confirmation", "update"]);
    expect(preview.items[0].after?.documents?.coverLetterDraft).toBe("Revised draft");
    expect(preview.items[0].after?.documents?.documentStatus).toBe("ready");
    expect(preview.items[0].after?.followUp?.dueOn).toBe("2026-12-20");
    expect(preview.items[1].after?.status).toBe("submitted");
    expect(preview.items[1].after?.version).toBe(3);
    expect(preview.items[2].after?.history?.at(-1)).toMatchObject({ kind: "feedback", text: "Positive feedback" });
    await applyMocefImport(
      document,
      repository,
      "session",
      preview.fingerprint,
      true,
      "",
      ["domain-2"],
    );
    const applied = (await collectAllApplications(repository))[0];
    expect(applied.documents.coverLetterDraft).toBe("Revised draft");
    expect(applied.documents.documentStatus).toBe("ready");
    expect(applied.followUp?.note).toBe("Follow up");
    expect(applied.status).toBe("submitted");
    expect(applied.history.at(-1)).toMatchObject({ kind: "feedback", text: "Positive feedback" });
    expect(applied.version).toBe(4);
  });
});
