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
    const document = changeDocument({
      operationId: "update-remote",
      op: "update",
      target: { storage: "ris", id: "remote-1" },
      expectedVersion: 1,
      changes: { notes: "n" },
    });
    const preview = await previewMocefImport(document, repository, "remote");
    expect(preview.items[0].status).toBe("blocked");
    expect(preview.canApply).toBe(false);
  });

  it("requires explicit user confirmation for draft to submitted, not a file flag", async () => {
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
    await expect(applyMocefImport(document, repository, "session", preview.fingerprint, false)).rejects.toMatchObject({
      code: "mocef_confirmation_required",
    });
    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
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

  it("does not resurrect applications after a session invalidation during a failed batch", async () => {
    const repository = repo(1);
    await expect(repository.runBatch?.(async (active) => {
      active.invalidate();
      throw new Error("cancel");
    })).rejects.toThrow("cancel");
    await expect(collectAllApplications(repository)).rejects.toThrow();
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
