import { describe, expect, it } from "vitest";
import { applyMocefImport, previewMocefImport } from "../../mocef/preview";
import { toMocefSnapshot } from "../../mocef/export";
import { createSessionApplicationRepository } from "../sessionRepository";
import type { SessionApplicationV1 } from "../sessionApplications";
import type { MocefApplicationDocument } from "../../mocef/types";

function document(): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "acceptance-w24",
    generatedAt: "2026-12-07T12:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations: [{
      operationId: "acceptance-create",
      op: "create",
      input: {
        job: {
          jobId: "acceptance-job",
          title: "Acceptance Engineer",
          companyName: "Acceptance GmbH",
          location: ["Berlin"],
          source: ["manual"],
          jobOrigin: "manual",
        },
        contact: { name: "Private Contact", email: "private@example.test" },
        notes: "private notes",
      },
    }],
  };
}

function application(): SessionApplicationV1 {
  return {
    schemaVersion: 1,
    localId: "acceptance-app",
    job: {
      jobId: "acceptance-job",
      title: "Acceptance Engineer",
      companyName: "Acceptance GmbH",
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
    createdAt: "2026-12-07T12:00:00Z",
    updatedAt: "2026-12-07T12:00:00Z",
    status: "draft",
    statusHistory: [],
    history: [],
    version: 1,
    contact: { name: "Private Contact", email: "private@example.test" },
    notes: "private notes",
  };
}

describe("W24–W25 acceptance invariants", () => {
  it("W24 keeps the atomic session import unchanged", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const doc = document();
    const preview = await previewMocefImport(doc, repository, "session");
    await applyMocefImport(doc, repository, "session", preview.fingerprint, true);
    expect((await repository.list()).items).toHaveLength(1);
  });

  it("W25 keeps contact and notes out of the default export", () => {
    const app = application();
    const defaults = toMocefSnapshot(app);
    expect(defaults.contact).toBeUndefined();
    expect(defaults.notes).toBeUndefined();
    const selected = toMocefSnapshot(app, { includeContact: true, includeNotes: true });
    expect(selected.contact).toEqual({ name: "Private Contact", email: "private@example.test" });
    expect(selected.notes).toBe("private notes");
  });
});
