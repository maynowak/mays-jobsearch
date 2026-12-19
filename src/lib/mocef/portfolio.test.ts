import { describe, expect, it } from "vitest";
import { createSessionApplication, type SessionApplicationV1 } from "../applications/sessionApplications";
import { buildPortfolioFiles, type MocefExportSelection } from "./export";
import { parseMocefMarkdown } from "./parser";
import { compareMocefPortfolio } from "./portfolio";
import type { MocefApplicationDocument } from "./types";

function app(index: number, overrides: Partial<SessionApplicationV1> = {}): SessionApplicationV1 {
  const base = createSessionApplication({
    localId: `portfolio-local-${index}`,
    now: "2026-12-07T09:00:00Z",
    job: {
      jobId: `manual:portfolio-job-${index}`,
      title: `Portfolio Job ${index}`,
      companyName: `Portfolio Company ${index}`,
      location: ["Darmstadt"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: `Synthetic letter ${index}`,
    applicationDate: "2026-12-17",
  });
  return {
    ...base,
    applicationDate: "2026-12-17",
    applicationChannel: "portal",
    contact: { name: `Contact ${index}`, email: `contact${index}@example.test`, phone: "+49 000 000" },
    notes: `Note ${index}`,
    followUp: { dueOn: "2026-12-20", status: "open", note: `Follow-up ${index}` },
    ...overrides,
  };
}

function parsedPortfolio(
  applications: SessionApplicationV1[],
  storage: "session" | "ris",
  scope: "selected_fields" | "full_authorized" = "selected_fields",
  selection: MocefExportSelection = {},
): MocefApplicationDocument {
  const files = buildPortfolioFiles(applications, storage, scope, selection);
  return parseMocefMarkdown(files[0].markdown).document as MocefApplicationDocument;
}

describe("MOCEF read-only portfolio comparison", () => {
  it("detects an unchanged own export as unchanged (session and remote) using date normalization", () => {
    const applications = [app(1), app(2)];
    const sessionDoc = parsedPortfolio(applications, "session", "selected_fields", {
      includeNotes: true,
      includeContact: true,
      includeHistory: true,
    });
    const session = compareMocefPortfolio(sessionDoc, applications, "session");
    expect(session.readOnly).toBe(true);
    expect(session.unchanged).toBe(true);
    expect(session.differences).toEqual([]);
    expect(session.documentStorage).toBe("session");
    expect(session.currentStorage).toBe("session");

    const remoteDoc = parsedPortfolio(applications, "ris", "full_authorized");
    const remote = compareMocefPortfolio(remoteDoc, applications, "remote");
    expect(remote.unchanged).toBe(true);
    expect(remote.differences).toEqual([]);
    expect(remote.documentStorage).toBe("ris");
    expect(remote.currentStorage).toBe("ris");
  });

  it("reports changed fields using only fields present in the snapshot", () => {
    const current = app(1);
    const exported = parsedPortfolio([current], "session", "selected_fields", {
      includeNotes: true,
      includeContact: true,
    });
    const changed: SessionApplicationV1 = {
      ...current,
      notes: "Changed note",
      job: { ...current.job, title: "Changed title" },
      contact: { ...current.contact, name: "Changed contact" },
    };
    const comparison = compareMocefPortfolio(exported, [changed], "session");
    expect(comparison.unchanged).toBe(false);
    expect(comparison.differences).toHaveLength(1);
    expect(comparison.differences[0]).toMatchObject({
      kind: "changed",
      applicationId: current.localId,
      title: "Portfolio Job 1",
    });
    expect(comparison.differences[0].fields).toEqual(["contact.name", "job.title", "notes"]);
  });

  it("never treats omitted or non-exported fields as differences or deletions", () => {
    const current = app(1);
    const summary = parsedPortfolio([current], "session", "selected_fields", { summaryOnly: true });
    const changedOmittedFields: SessionApplicationV1 = {
      ...current,
      notes: "Changed but not exported",
      contact: { name: "Changed but not exported" },
      followUp: { dueOn: "2026-12-30", status: "completed" },
    };
    const comparison = compareMocefPortfolio(summary, [changedOmittedFields], "session");
    expect(comparison.unchanged).toBe(true);
    expect(comparison.differences).toEqual([]);
  });

  it("lists non-exported optional field groups without changing unchanged semantics", () => {
    const current = app(1);
    const summary = parsedPortfolio([current], "session", "selected_fields", { summaryOnly: true });
    const summaryComparison = compareMocefPortfolio(summary, [current], "session");
    expect(summaryComparison.unchanged).toBe(true);
    expect(summaryComparison.omittedOptionalGroups).toEqual([
      "contact",
      "notes",
      "coverLetters",
      "cvReference",
      "salary",
      "followUp",
      "history",
    ]);

    const partialDocument = parsedPortfolio([current], "session", "selected_fields", {
      includeContact: true,
      includeNotes: true,
    });
    const partial = compareMocefPortfolio(partialDocument, [current], "session");
    expect(partial.unchanged).toBe(true);
    expect(partial.omittedOptionalGroups).not.toContain("contact");
    expect(partial.omittedOptionalGroups).not.toContain("notes");
    expect(partial.omittedOptionalGroups).toContain("coverLetters");
    expect(partial.omittedOptionalGroups).toContain("cvReference");
    expect(partial.omittedOptionalGroups).toContain("salary");
    expect(partial.omittedOptionalGroups).toContain("history");

    const fullApp: SessionApplicationV1 = {
      ...current,
      salary: { expectation: { amount: 60000, currency: "EUR", period: "year" } },
      documents: { ...current.documents, cvReference: { cvId: "cv-1" } },
    };
    const fullDocument = parsedPortfolio([fullApp], "session", "full_authorized", {
      includeContact: true,
      includeNotes: true,
      includeCoverLetters: true,
      includeCvReference: true,
      includeSalary: true,
      includeHistory: true,
    });
    const full = compareMocefPortfolio(fullDocument, [fullApp], "session");
    expect(full.unchanged).toBe(true);
    expect(full.omittedOptionalGroups).toEqual([]);
  });

  it("treats selected_fields as a subset and does not imply missing repository entries are deletions", () => {
    const applications = [app(1), app(2)];
    const selected = parsedPortfolio([applications[0]], "session", "selected_fields");
    const comparison = compareMocefPortfolio(selected, applications, "session");
    expect(comparison.exportScope).toBe("selected_fields");
    expect(comparison.unchanged).toBe(true);
    expect(comparison.differences).toEqual([]);
    expect(comparison.repositoryCount).toBe(2);
    expect(comparison.snapshotCount).toBe(1);
  });

  it("compares full_authorized single-part inventory completeness read-only", () => {
    const applications = [app(1), app(2)];
    const partial = parsedPortfolio([applications[0]], "session", "full_authorized");
    const comparison = compareMocefPortfolio(partial, applications, "session");
    expect(comparison.unchanged).toBe(false);
    expect(comparison.differences).toContainEqual({
      kind: "missing_in_export",
      applicationId: applications[1].localId,
      title: "Portfolio Job 2",
      fields: [],
    });

    const complete = parsedPortfolio(applications, "session", "full_authorized");
    expect(compareMocefPortfolio(complete, applications, "session").unchanged).toBe(true);
  });

  it("does not false-delete for multipart full_authorized exports", () => {
    const applications = [app(1), app(2)];
    const document = parsedPortfolio([applications[0]], "session", "full_authorized");
    document.extensions = {
      "mays.exchange": { group: "group-1", part: 1, totalParts: 2, storage: "session" },
      "mays.partition": { part: 1, totalParts: 2, storage: "session" },
    };
    const comparison = compareMocefPortfolio(document, applications, "session");
    expect(comparison.multipart).toBe(true);
    expect(comparison.part).toBe(1);
    expect(comparison.totalParts).toBe(2);
    expect(comparison.differences).toEqual([]);
    expect(comparison.unchanged).toBe(true);
  });

  it("reports a target missing from the repository as a difference", () => {
    const current = app(1);
    const document = parsedPortfolio([current], "session", "selected_fields");
    const comparison = compareMocefPortfolio(document, [], "session");
    expect(comparison.unchanged).toBe(false);
    expect(comparison.differences).toContainEqual({
      kind: "missing_in_repository",
      applicationId: current.localId,
      title: "Portfolio Job 1",
      fields: [],
    });
  });

  it("never reports unchanged for storage mismatch, unknown storage or invalid metadata", () => {
    const applications = [app(1)];
    const risDocument = parsedPortfolio(applications, "ris", "selected_fields");
    const mismatch = compareMocefPortfolio(risDocument, applications, "session");
    expect(mismatch.storageMatches).toBe(false);
    expect(mismatch.unchanged).toBe(false);
    expect(mismatch.differences[0].kind).toBe("storage_mismatch");

    const unknown = parsedPortfolio(applications, "session", "selected_fields");
    delete unknown.extensions;
    const unknownComparison = compareMocefPortfolio(unknown, applications, "session");
    expect(unknownComparison.documentStorage).toBe("unknown");
    expect(unknownComparison.unchanged).toBe(false);
    expect(unknownComparison.differences[0].kind).toBe("storage_unknown");

    const external = parsedPortfolio(applications, "session", "selected_fields");
    external.extensions = { "mays.exchange": { group: "g", part: 1, totalParts: 1, storage: "external" } };
    const externalComparison = compareMocefPortfolio(external, applications, "session");
    expect(externalComparison.unchanged).toBe(false);
    expect(externalComparison.differences.some((difference) => difference.kind === "storage_mismatch")).toBe(true);

    const invalidMetadata = parsedPortfolio(applications, "session", "selected_fields");
    invalidMetadata.extensions = {
      "mays.exchange": { group: "g", part: 2, totalParts: 1, storage: "session" },
    };
    const invalidComparison = compareMocefPortfolio(invalidMetadata, applications, "session");
    expect(invalidComparison.metadataValid).toBe(false);
    expect(invalidComparison.unchanged).toBe(false);
    expect(invalidComparison.differences.some((difference) => difference.kind === "metadata_invalid")).toBe(true);
  });

  it("reports invalid stored current dates as a change instead of throwing or false unchanged", () => {
    const exported = app(1);
    const document = parsedPortfolio([exported], "session", "selected_fields");
    const invalidCurrent: SessionApplicationV1 = { ...exported, applicationDate: "2026-02-30" };
    const comparison = compareMocefPortfolio(document, [invalidCurrent], "session");
    expect(comparison.unchanged).toBe(false);
    expect(comparison.differences[0].kind).toBe("changed");
    expect(comparison.differences[0].fields).toContain("applicationDate");
  });

  it("flags duplicate snapshot application ids instead of confirming unchanged", () => {
    const current = app(1);
    const document = parsedPortfolio([current], "session", "selected_fields");
    document.snapshot = [document.snapshot[0], document.snapshot[0]];
    const comparison = compareMocefPortfolio(document, [current], "session");
    expect(comparison.unchanged).toBe(false);
    expect(comparison.differences.some((difference) => difference.kind === "duplicate_in_export")).toBe(true);
  });
});
