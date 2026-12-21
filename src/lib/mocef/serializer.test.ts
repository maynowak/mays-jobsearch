import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApplicationSalaryContextV1 } from "../applications/contractTypes";
import { createSessionApplicationRepository } from "../applications/sessionRepository";
import { createSessionApplication } from "../applications/sessionApplications";
import {
  buildChangesTemplate,
  buildConflictReport,
  buildPortfolioFiles,
  buildTemplate,
  collectAllApplications,
} from "./export";
import { parseMocefMarkdown, validateApplicationDocument } from "./parser";
import { applyMocefImport, previewMocefImport } from "./preview";
import { documentId } from "./serializer";
import { MocefError, type MocefApplicationDocument, type MocefOperation, type MocefSnapshot } from "./types";

const SERIALIZER_SOURCE = readFileSync(resolve(process.cwd(), "src/lib/mocef/serializer.ts"), "utf8");
const FIXED_UUID = "123e4567-e89b-42d3-a456-426614174000";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function forbidMathRandom() {
  return vi.spyOn(Math, "random").mockImplementation(() => {
    throw new Error("Math.random must not be called");
  });
}

function deterministicGetRandomValues() {
  return vi.fn((array: Uint8Array) => {
    for (let index = 0; index < array.length; index += 1) array[index] = index + 1;
    return array;
  });
}

function syntheticJob(index: number) {
  return {
    jobId: `manual:job-${index}`,
    title: `Synthetic Job ${index}`,
    companyName: "Synthetic Company",
    location: ["Darmstadt"],
    source: ["manual"],
    jobOrigin: "manual" as const,
  };
}

function application(index: number) {
  return createSessionApplication({
    localId: `local-${index}`,
    now: "2026-12-07T09:00:00Z",
    job: syntheticJob(index),
    coverLetter: `Synthetic letter ${index}`,
  });
}

const VALID_SALARY: ApplicationSalaryContextV1 = {
  expectation: { amount: 65000, currency: "EUR", period: "year" },
  offer: { amount: 72000, currency: "EUR", period: "month" },
};

function changesDocument(operations: MocefOperation[]): MocefApplicationDocument {
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "changes",
    documentId: "salary-regression-doc",
    generatedAt: "2026-12-08T09:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "changes_only",
    snapshot: [],
    operations,
    extensions: {},
  };
}

function portfolioDocumentWithSalary(salary: unknown): MocefApplicationDocument {
  const snapshot = {
    applicationId: "salary-snapshot",
    version: 1,
    job: syntheticJob(1),
    status: "draft",
    salary,
  } as unknown as MocefSnapshot;
  return {
    format: "mays.application-exchange",
    schemaVersion: 1,
    kind: "portfolio",
    documentId: "salary-snapshot-doc",
    generatedAt: "2026-12-08T09:00:00Z",
    language: "de",
    producer: { kind: "human" },
    exportScope: "selected_fields",
    snapshot: [snapshot],
    operations: [],
    extensions: {},
  };
}

function expectSchemaInvalid(value: unknown): void {
  try {
    validateApplicationDocument(value);
    expect.unreachable("expected mocef_schema_invalid");
  } catch (error) {
    expect(error).toBeInstanceOf(MocefError);
    expect((error as MocefError).code).toBe("mocef_schema_invalid");
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("MOCEF documentId secure randomness", () => {
  it("uses a secure random source and never Math.random in serializer.ts", () => {
    expect(SERIALIZER_SOURCE).not.toContain("Math.random");
    expect(SERIALIZER_SOURCE).toContain("secureRandomIdSuffix");
    expect(SERIALIZER_SOURCE).toContain('from "../secureRandomId"');
  });

  it("prefers crypto.randomUUID while never calling Math.random", () => {
    const randomUUID = vi.fn(() => FIXED_UUID);
    vi.stubGlobal("crypto", { randomUUID });
    const random = forbidMathRandom();

    const id = documentId("mocef-test");

    expect(randomUUID).toHaveBeenCalledTimes(1);
    expect(random).not.toHaveBeenCalled();
    expect(id).toBe(`mocef-test-${FIXED_UUID}`);
    expect(id.slice("mocef-test-".length)).toMatch(UUID_PATTERN);
  });

  it("falls back to Web Crypto getRandomValues without Math.random when randomUUID is missing", () => {
    const getRandomValues = deterministicGetRandomValues();
    vi.stubGlobal("crypto", { getRandomValues });
    const random = forbidMathRandom();

    const id = documentId("prefix");

    expect(getRandomValues).toHaveBeenCalledTimes(1);
    expect((getRandomValues.mock.calls[0][0] as Uint8Array)).toHaveLength(7);
    expect(random).not.toHaveBeenCalled();
    expect(id).toMatch(/^prefix-\d+-[0-9a-z]{7}$/);
    expect(id).toMatch(/^prefix-\d+-1234567$/);
  });

  it("fails closed when Web Crypto is unavailable instead of falling back to Math.random", () => {
    const random = forbidMathRandom();

    vi.stubGlobal("crypto", undefined);
    expect(() => documentId("prefix")).toThrow(/secure random source/i);

    vi.stubGlobal("crypto", {});
    expect(() => documentId("prefix")).toThrow(/secure random source/i);

    vi.stubGlobal("crypto", { getRandomValues: undefined });
    expect(() => documentId("prefix")).toThrow(/secure random source/i);

    expect(random).not.toHaveBeenCalled();
  });
});

describe("MOCEF export flows use the secure documentId source", () => {
  it("keeps all four export dataflows schema- and parser-compatible without Math.random", () => {
    const randomUUID = vi.fn(() => FIXED_UUID);
    const getRandomValues = deterministicGetRandomValues();
    vi.stubGlobal("crypto", { randomUUID, getRandomValues });
    const random = forbidMathRandom();

    const portfolio = buildPortfolioFiles([application(1)], "session", "full_authorized", {});
    const template = buildTemplate("de");
    const changesTemplate = buildChangesTemplate([application(1)], "session");
    const conflict = buildConflictReport({
      storage: "session",
      targetId: "local-1",
      expectedVersion: 1,
      actualVersion: 2,
      safeReason: "Version mismatch",
    });

    expect(portfolio[0].document.documentId).toBe(`mocef-export-${FIXED_UUID}-1`);
    expect(template.document.documentId).toBe(`mocef-template-${FIXED_UUID}`);
    expect(changesTemplate.document.documentId).toBe(`mocef-changes-template-${FIXED_UUID}`);
    expect(conflict.document.documentId).toBe(`mocef-conflict-${FIXED_UUID}`);

    expect(randomUUID).toHaveBeenCalledTimes(4);
    expect(getRandomValues).not.toHaveBeenCalled();
    expect(random).not.toHaveBeenCalled();

    const parsedPortfolio = parseMocefMarkdown(portfolio[0].markdown);
    const parsedTemplate = parseMocefMarkdown(template.markdown);
    const parsedChangesTemplate = parseMocefMarkdown(changesTemplate.markdown);
    const parsedConflict = parseMocefMarkdown(conflict.markdown);

    expect(parsedPortfolio.kind).toBe("portfolio");
    expect(parsedTemplate.kind).toBe("template");
    expect(parsedChangesTemplate.kind).toBe("template");
    expect(parsedConflict.kind).toBe("conflict");
    expect(parsedPortfolio.document.documentId).toBe(portfolio[0].document.documentId);
    expect(parsedTemplate.document.documentId).toBe(template.document.documentId);
    expect(parsedChangesTemplate.document.documentId).toBe(changesTemplate.document.documentId);
    expect(parsedConflict.document.documentId).toBe(conflict.document.documentId);
    expect(() => validateApplicationDocument(portfolio[0].document)).not.toThrow();
    expect(() => validateApplicationDocument(template.document)).not.toThrow();
    expect(() => validateApplicationDocument(changesTemplate.document)).not.toThrow();
    expect(() => validateApplicationDocument(conflict.document)).not.toThrow();
  });

  it("uses the safe timestamp-suffix fallback for exports when randomUUID is missing", () => {
    const getRandomValues = deterministicGetRandomValues();
    vi.stubGlobal("crypto", { getRandomValues });
    const random = forbidMathRandom();

    const template = buildTemplate("de");

    expect(template.document.documentId).toMatch(/^mocef-template-\d+-1234567$/);
    expect(getRandomValues).toHaveBeenCalledTimes(1);
    expect(random).not.toHaveBeenCalled();
    expect(parseMocefMarkdown(template.markdown).kind).toBe("template");
  });
});

describe("MOCEF salary parser and preview regressions", () => {
  it("accepts valid salary expectation and offer on snapshot, create and update paths", () => {
    const snapshotDocument = portfolioDocumentWithSalary(VALID_SALARY);
    expect(() => validateApplicationDocument(snapshotDocument)).not.toThrow();

    const createDocument = changesDocument([{
      operationId: "salary-create-valid",
      op: "create",
      input: { job: syntheticJob(10), salary: VALID_SALARY },
    }]);
    expect(() => validateApplicationDocument(createDocument)).not.toThrow();

    const updateDocument = changesDocument([{
      operationId: "salary-update-valid",
      op: "update",
      target: { storage: "session", id: "local-1" },
      expectedVersion: 1,
      changes: { salary: VALID_SALARY },
    }]);
    expect(() => validateApplicationDocument(updateDocument)).not.toThrow();
  });

  it("rejects invalid salary amount, currency, period and unexpected keys", () => {
    expectSchemaInvalid(portfolioDocumentWithSalary({
      expectation: { amount: 0, currency: "EUR", period: "year" },
    }));
    expectSchemaInvalid(portfolioDocumentWithSalary({
      offer: { amount: 70000, currency: "eur", period: "year" },
    }));
    expectSchemaInvalid(portfolioDocumentWithSalary({
      expectation: { amount: 60000, currency: "EUR", period: "week" },
    }));
    expectSchemaInvalid(portfolioDocumentWithSalary({
      offer: { amount: 70000, currency: "EUR", period: "year", bonus: 1000 },
    }));

    expectSchemaInvalid(changesDocument([{
      operationId: "salary-create-invalid",
      op: "create",
      input: {
        job: syntheticJob(11),
        salary: { expectation: { amount: -1, currency: "EUR", period: "year" } },
      },
    }]));
    expectSchemaInvalid(changesDocument([{
      operationId: "salary-update-invalid",
      op: "update",
      target: { storage: "session", id: "local-1" },
      expectedVersion: 1,
      changes: { salary: { offer: { amount: 70000, currency: "EURO", period: "year" } } },
    }]));
  });

  it("preserves salary unchanged through preview and apply for create", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const document = changesDocument([{
      operationId: "salary-create",
      op: "create",
      input: {
        job: syntheticJob(20),
        salary: VALID_SALARY,
      },
    }]);

    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.canApply).toBe(true);
    expect(preview.items[0].status).toBe("new");
    expect(preview.items[0].after?.salary).toEqual(VALID_SALARY);

    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
    const [created] = await collectAllApplications(repository);
    expect(created.salary).toEqual(VALID_SALARY);
  });

  it("preserves salary unchanged through preview and apply for update", async () => {
    const repository = createSessionApplicationRepository({ initial: [application(30)] });
    const [existing] = await collectAllApplications(repository);
    const document = changesDocument([{
      operationId: "salary-update",
      op: "update",
      target: { storage: "session", id: existing.localId },
      expectedVersion: existing.version,
      changes: { salary: VALID_SALARY },
    }]);

    const preview = await previewMocefImport(document, repository, "session");
    expect(preview.canApply).toBe(true);
    expect(preview.items[0].status).toBe("update");
    expect(preview.items[0].after?.salary).toEqual(VALID_SALARY);

    await applyMocefImport(document, repository, "session", preview.fingerprint, true);
    const [updated] = await collectAllApplications(repository);
    expect(updated.salary).toEqual(VALID_SALARY);
    expect(updated.version).toBe(existing.version + 1);
  });
});
