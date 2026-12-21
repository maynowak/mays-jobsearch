import { describe, expect, it } from "vitest";
import { createSessionApplicationRepository } from "../applications/sessionRepository";
import { createRemoteApplicationRepository } from "../applications/remoteSessionRepository";
import { applyMocefImport, previewMocefImport, repositoryBinding, repositoryContextKey } from "./preview";
import type { MocefApplicationDocument } from "./types";

function createDocument(operationId = "create-1"): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "preview-binding-doc",
    generatedAt: "2026-12-07T12:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations: [{
      operationId,
      op: "create",
      input: {
        job: {
          jobId: "binding-job-1",
          title: "Binding Engineer",
          companyName: "Binding GmbH",
          location: ["Berlin"],
          source: ["manual"],
          jobOrigin: "manual",
        },
      },
    }],
  };
}

function updateDocument(targetId: string): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "preview-binding-update",
    generatedAt: "2026-12-07T12:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations: [{
      operationId: "update-1",
      op: "update",
      target: { storage: "session", id: targetId },
      expectedVersion: 1,
      changes: { notes: "should not be written" },
    }],
  };
}

describe("MOCEF preview repository/context binding", () => {
  it("returns stable repository/context metadata and binds it into the fingerprint", async () => {
    const repoA = createSessionApplicationRepository({ initial: [] });
    const repoB = createSessionApplicationRepository({ initial: [] });
    const doc = createDocument();

    const previewA = await previewMocefImport(doc, repoA, "session", "profile-a");
    const previewARepeat = await previewMocefImport(doc, repoA, "session", "profile-a");
    const previewB = await previewMocefImport(doc, repoB, "session", "profile-a");
    const previewOtherContext = await previewMocefImport(doc, repoA, "session", "profile-b");

    expect(previewA.repositoryKey).toBe(repositoryContextKey(repoA));
    expect(previewA.contextKey).toBe("profile-a");
    expect(previewA.bindingKey).toBe(repositoryBinding(repoA, "profile-a").bindingKey);
    expect(previewA.fingerprint).toBe(previewARepeat.fingerprint);
    expect(previewA.fingerprint).not.toBe(previewB.fingerprint);
    expect(previewA.fingerprint).not.toBe(previewOtherContext.fingerprint);
  });

  it("applies with the same repository and context binding", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const doc = createDocument();
    const preview = await previewMocefImport(doc, repository, "session", "profile-a");
    await applyMocefImport(doc, repository, "session", preview.fingerprint, true, "profile-a");
    expect((await repository.list()).items).toHaveLength(1);
  });

  it("rejects a preview applied to a different repository instance with zero writes", async () => {
    const repoA = createSessionApplicationRepository({ initial: [] });
    const repoB = createSessionApplicationRepository({ initial: [] });
    const doc = createDocument();
    const preview = await previewMocefImport(doc, repoA, "session", "profile-a");

    await expect(
      applyMocefImport(doc, repoB, "session", preview.fingerprint, true, "profile-a"),
    ).rejects.toMatchObject({ code: "mocef_preview_stale" });
    expect((await repoA.list()).items).toHaveLength(0);
    expect((await repoB.list()).items).toHaveLength(0);
  });

  it("rejects a preview applied to a changed identity context with zero writes", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const doc = createDocument();
    const preview = await previewMocefImport(doc, repository, "session", "profile-a");

    await expect(
      applyMocefImport(doc, repository, "session", preview.fingerprint, true, "profile-b"),
    ).rejects.toMatchObject({ code: "mocef_preview_stale" });
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("keeps the batch clone fingerprint stable for same-repository updates", async () => {
    const initial = await createSessionApplicationRepository({ initial: [] }).create({
      job: {
        jobId: "binding-update-job",
        title: "Update Job",
        companyName: "Binding GmbH",
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
      coverLetter: "",
    });
    const repository = createSessionApplicationRepository({ initial: [initial] });
    const doc = updateDocument(initial.localId);
    const preview = await previewMocefImport(doc, repository, "session", "profile-a");
    expect(preview.items[0].status).toBe("update");
    await applyMocefImport(doc, repository, "session", preview.fingerprint, true, "profile-a");
    const [updated] = (await repository.list()).items;
    expect(updated.notes).toBe("should not be written");
  });

  it("blocks remote storage and remote repository adapters", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const doc = createDocument();
    const remotePreview = await previewMocefImport(doc, repository, "remote");
    expect(remotePreview.canApply).toBe(false);
    await expect(
      applyMocefImport(doc, repository, "remote", remotePreview.fingerprint, true),
    ).rejects.toMatchObject({ code: "mocef_ris_import_blocked" });

    const remote = createRemoteApplicationRepository({
      list: async () => ({ items: [], nextCursor: null }),
      get: async () => { throw new Error("unused"); },
      create: async () => { throw new Error("unused"); },
      update: async () => { throw new Error("unused"); },
      transitionStatus: async () => { throw new Error("unused"); },
      addFeedback: async () => { throw new Error("unused"); },
      addInterview: async () => { throw new Error("unused"); },
      addNote: async () => { throw new Error("unused"); },
      addCoverLetterVersion: async () => { throw new Error("unused"); },
      export: async () => { throw new Error("unused"); },
      delete: async () => ({ schemaVersion: 1, applicationId: "x", ownerId: "o", deletedAt: "2026-12-07T12:00:00Z" }),
    });
    const sessionPreview = await previewMocefImport(doc, remote, "session");
    expect(sessionPreview.canApply).toBe(false);
    await expect(
      applyMocefImport(doc, remote, "session", sessionPreview.fingerprint, true),
    ).rejects.toMatchObject({ code: "mocef_ris_import_blocked" });
  });
});
