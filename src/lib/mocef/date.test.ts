import { describe, expect, it } from "vitest";
import { createSessionApplicationRepository } from "../applications/sessionRepository";
import { createSessionApplication, type SessionApplicationV1 } from "../applications/sessionApplications";
import { normalizeMocefApplicationDate } from "./date";
import { buildPortfolioFiles, collectAllApplications, toMocefSnapshot } from "./export";
import { parseMocefMarkdown, validateApplicationDocument } from "./parser";
import { applyMocefImport, previewMocefImport } from "./preview";
import { serializeApplicationDocument } from "./serializer";
import { MocefError, type MocefApplicationDocument } from "./types";

function dateOnlyApplication(localId = "date-local-1"): SessionApplicationV1 {
  const base = createSessionApplication({
    localId,
    now: "2026-12-07T09:00:00Z",
    job: {
      jobId: "manual:date-job",
      title: "Date Job",
      companyName: "Synthetic Company",
      location: ["Darmstadt"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: "Synthetic letter",
    applicationDate: "2026-12-17",
  });
  return {
    ...base,
    applicationChannel: "portal",
    contact: { name: "Synthetic Contact", email: "contact@example.test", phone: "+49 000 000" },
    notes: "Synthetic note",
    followUp: { dueOn: "2026-12-20", status: "open", note: "Synthetic follow-up" },
  };
}

function expectDateError(action: () => unknown): void {
  let caught: unknown;
  try {
    action();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(MocefError);
  expect((caught as MocefError).code).toBe("mocef_application_date_invalid");
}

describe("MOCEF export-boundary date normalization", () => {
  it("normalizes real calendar date-only values to technical UTC midnight", () => {
    expect(normalizeMocefApplicationDate("2026-12-17")).toBe("2026-12-17T00:00:00.000Z");
    expect(normalizeMocefApplicationDate("2024-02-29")).toBe("2024-02-29T00:00:00.000Z");
    expect(normalizeMocefApplicationDate(undefined)).toBeUndefined();
  });

  it("preserves valid ISO date-times with explicit Z or offset exactly as stored", () => {
    expect(normalizeMocefApplicationDate("2026-12-08T09:30:00Z")).toBe("2026-12-08T09:30:00Z");
    expect(normalizeMocefApplicationDate("2026-12-08T09:30:00.123Z")).toBe("2026-12-08T09:30:00.123Z");
    expect(normalizeMocefApplicationDate("2026-12-08T09:30:00+01:00")).toBe("2026-12-08T09:30:00+01:00");
    expect(normalizeMocefApplicationDate("2026-12-08T09:30:00-05:30")).toBe("2026-12-08T09:30:00-05:30");
    // 1-9 fractional digits: Date.parse may truncate internally, but the
    // returned wire value is preserved exactly as stored; 10 digits are invalid.
    expect(normalizeMocefApplicationDate("2026-12-08T09:30:00.123456789Z")).toBe("2026-12-08T09:30:00.123456789Z");
    expect(normalizeMocefApplicationDate("2026-12-08T09:30:00.123456789+01:00")).toBe(
      "2026-12-08T09:30:00.123456789+01:00",
    );
    expectDateError(() => normalizeMocefApplicationDate("2026-12-08T09:30:00.1234567890Z"));
  });

  it("documents ISO year 0000, leap-year and calendar-boundary behavior", () => {
    // Proleptic Gregorian / ISO 8601 four-digit year 0000: leap date accepted.
    expect(normalizeMocefApplicationDate("0000-02-29")).toBe("0000-02-29T00:00:00.000Z");
    expect(normalizeMocefApplicationDate("2000-02-29")).toBe("2000-02-29T00:00:00.000Z");
    expectDateError(() => normalizeMocefApplicationDate("1900-02-29"));
    expectDateError(() => normalizeMocefApplicationDate("0000-02-30"));
    expectDateError(() => normalizeMocefApplicationDate("0000-13-01"));
    expectDateError(() => normalizeMocefApplicationDate("10000-02-29"));
    expectDateError(() => normalizeMocefApplicationDate("-0001-02-29"));
    expectDateError(() => normalizeMocefApplicationDate("2026-2-3"));
  });

  it("rejects empty, non-string, impossible calendar dates and invalid date-times", () => {
    for (const invalid of [
      "",
      "   ",
      "2026-02-30",
      "2026-02-29",
      "2026-13-01",
      "2026-04-31",
      "2026-00-10",
      "2026-12-08T25:00:00Z",
      "2026-12-08T09:30:00", // missing explicit Z/offset
      "2026-02-30T09:30:00Z",
      "2026-12-08T09:30:00+25:00",
      "not-a-date",
    ]) {
      expectDateError(() => normalizeMocefApplicationDate(invalid));
    }
    for (const invalid of [null, 20261217, true, {}, ["2026-12-17"]] as unknown[]) {
      expectDateError(() => normalizeMocefApplicationDate(invalid));
    }
  });

  it("normalizes only at export, leaves stored data untouched and keeps dueOn/date-only fields separate", () => {
    const application = dateOnlyApplication();
    const snapshot = toMocefSnapshot(application, { includeNotes: true });
    expect(snapshot.applicationDate).toBe("2026-12-17T00:00:00.000Z");
    expect(snapshot.followUp?.dueOn).toBe("2026-12-20");
    expect(application.applicationDate).toBe("2026-12-17");
    expect(application.followUp?.dueOn).toBe("2026-12-20");

    const files = buildPortfolioFiles([application], "session", "full_authorized", {
      includeNotes: true,
      includeContact: true,
    });
    const parsed = parseMocefMarkdown(files[0].markdown);
    expect(parsed.kind).toBe("portfolio");
    const validated = validateApplicationDocument(JSON.parse(parsed.machineText));
    expect(validated.snapshot[0].applicationDate).toBe("2026-12-17T00:00:00.000Z");
    expect(validated.snapshot[0].followUp?.dueOn).toBe("2026-12-20");
    expect(application.applicationDate).toBe("2026-12-17");
    expect(files[0].document.snapshot[0].applicationDate).toBe("2026-12-17T00:00:00.000Z");
  });

  it("emits schema-valid selected, summary and full exports for date-only and offset values", () => {
    const dateOnly = dateOnlyApplication("date-local-1");
    const offset = { ...dateOnlyApplication("date-local-2"), applicationDate: "2026-12-18T09:30:00+01:00" };
    const selected = buildPortfolioFiles([dateOnly, offset], "session", "selected_fields", {});
    const summary = buildPortfolioFiles([dateOnly], "session", "selected_fields", {
      summaryOnly: true,
      includeContact: true,
      includeNotes: true,
    });
    const full = buildPortfolioFiles([dateOnly, offset], "ris", "full_authorized", {
      includeContact: true,
      includeNotes: true,
      includeCoverLetters: true,
      includeHistory: true,
      includeCvReference: true,
      includeSalary: true,
    });
    for (const file of [selected[0], summary[0], full[0]]) {
      expect(() => validateApplicationDocument(JSON.parse(parseMocefMarkdown(file.markdown).machineText))).not.toThrow();
    }
    expect(parseMocefMarkdown(selected[0].markdown).kind).toBe("portfolio");
    const validatedSelected = validateApplicationDocument(JSON.parse(parseMocefMarkdown(selected[0].markdown).machineText));
    expect(validatedSelected.snapshot.map((entry) => entry.applicationDate)).toEqual([
      "2026-12-17T00:00:00.000Z",
      "2026-12-18T09:30:00+01:00",
    ]);
  });

  it("blocks export with a typed error on an invalid stored date without mutating data or emitting invalid MOCEF", () => {
    const invalid = { ...dateOnlyApplication(), applicationDate: "2026-02-30" } as SessionApplicationV1;
    expectDateError(() => buildPortfolioFiles([invalid], "session", "selected_fields", {}));
    expect(invalid.applicationDate).toBe("2026-02-30");
  });

  it("keeps a stored date-only value unchanged when an update changes other fields", async () => {
    const application = dateOnlyApplication();
    const repository = createSessionApplicationRepository({ initial: [application] });
    const document: MocefApplicationDocument = {
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "changes",
      documentId: "update-preserves-date",
      generatedAt: "2026-12-08T10:00:00Z",
      language: "de",
      exportScope: "changes_only",
      snapshot: [],
      operations: [{
        operationId: "update-notes-only",
        op: "update",
        target: { storage: "session", id: application.localId },
        expectedVersion: application.version,
        changes: { notes: "Updated synthetic note" },
      }],
      extensions: {},
    };
    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.items[0].status).toBe("update");
    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
    const [stored] = (await collectAllApplications(repository));
    expect(stored.notes).toBe("Updated synthetic note");
    expect(stored.applicationDate).toBe("2026-12-17");
    expect(stored.version).toBe(application.version + 1);

    const files = buildPortfolioFiles([stored], "session", "selected_fields", {});
    const parsed = parseMocefMarkdown(files[0].markdown);
    expect((parsed.document as MocefApplicationDocument).snapshot[0].applicationDate).toBe("2026-12-17T00:00:00.000Z");
    expect(stored.applicationDate).toBe("2026-12-17");
  });

  it("keeps strict parser validation unchanged: date-only snapshot entries are still rejected", () => {
    const document: MocefApplicationDocument = {
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "portfolio",
      documentId: "strict-date-only",
      generatedAt: "2026-12-08T10:00:00Z",
      language: "de",
      exportScope: "selected_fields",
      snapshot: [{
        applicationId: "local-1",
        version: 1,
        job: {
          jobId: "manual:job",
          title: "Job",
          companyName: "Company",
          location: ["Berlin"],
          source: ["manual"],
          jobOrigin: "manual",
        },
        status: "draft",
        applicationDate: "2026-12-17",
      }],
      operations: [],
      extensions: {},
    };
    let caught: unknown;
    try {
      parseMocefMarkdown(serializeApplicationDocument(document));
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(MocefError);
    expect((caught as MocefError).code).toBe("mocef_schema_invalid");
  });
});
