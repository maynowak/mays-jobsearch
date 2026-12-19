import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { createSessionApplicationRepository } from "../applications/sessionRepository";
import { createSessionApplication } from "../applications/sessionApplications";
import { buildChangesTemplate, buildTemplate } from "./export";
import { parseMocefMarkdown } from "./parser";
import { previewMocefImport } from "./preview";
import { serializeApplicationDocument } from "./serializer";
import type { MocefApplicationDocument } from "./types";

const example = (name: string) =>
  readFileSync(resolve(process.cwd(), `docs/architecture/career-intelligence/examples/${name}`), "utf8");
const template = (name: string) =>
  readFileSync(resolve(process.cwd(), `docs/architecture/career-intelligence/templates/${name}`), "utf8");
const guide = () =>
  readFileSync(
    resolve(process.cwd(), "docs/architecture/career-intelligence/MOCEF-AI-COLLABORATION-GUIDE-V1.md"),
    "utf8",
  );

function application(localId: string, version: number) {
  const base = createSessionApplication({
    localId,
    now: "2026-12-07T09:00:00Z",
    job: {
      jobId: `manual:${localId}`,
      title: "Synthetic Job",
      companyName: "Synthetic Company",
      location: ["Berlin"],
      source: ["manual"],
      jobOrigin: "manual",
    },
    coverLetter: "Synthetic letter",
  });
  return { ...base, version, status: "feedback" as const };
}

describe("MOCEF authoring templates and examples contract", () => {
  it("previews committed changes example 02 as a new create against a matching repository", async () => {
    const parsed = parseMocefMarkdown(example("02-single-application.md"));
    expect(parsed.kind).toBe("changes");
    const repository = createSessionApplicationRepository({ initial: [] });
    const preview = await previewMocefImport(parsed.document as MocefApplicationDocument, repository, "session");
    expect(preview.items[0].status).toBe("new");
    expect(preview.canApply).toBe(true);
    expect((await repository.list()).items).toHaveLength(0);
  });

  it("previews committed changes example 05 as an update with exact target and expectedVersion", async () => {
    const parsed = parseMocefMarkdown(example("05-incremental-update.md"));
    expect(parsed.kind).toBe("changes");
    const current = application("synthetic-app-301", 4);
    const repository = createSessionApplicationRepository({ initial: [current] });
    const preview = await previewMocefImport(parsed.document as MocefApplicationDocument, repository, "session");
    expect(preview.items[0].status).toBe("update");
    expect(preview.items[0].targetId).toBe("synthetic-app-301");
    expect(preview.canApply).toBe(true);
    const stored = (await repository.list()).items[0];
    expect(stored.version).toBe(4);
    expect(stored.followUp).toBeUndefined();
  });

  it("keeps the portfolio authoring template valid, read-only and explicit about converting to kind changes", () => {
    const raw = template("bewerbungsbestand-v1.md");
    const parsed = parseMocefMarkdown(raw);
    expect(parsed.kind).toBe("portfolio");
    const document = parsed.document as MocefApplicationDocument;
    expect(document.operations).toEqual([]);
    expect(document.exportScope).toBe("selected_fields");
    expect(raw).toContain('kind: "changes"');
    expect(raw).toContain('exportScope: "changes_only"');
    expect(raw).toContain("expectedVersion");
    expect(raw).not.toContain("Ergänze nur `operations`");
    expect(raw).toContain("niemals `operations` in einem `portfolio`- oder `template`-Dokument");
    expect(raw).toContain("Fehlende oder nicht exportierte Felder bedeuten keine Löschung");
  });

  it("keeps all committed examples/templates parser-valid and aligns AI guide output contract", () => {
    for (const file of [
      "01-empty-ai-template.md",
      "02-single-application.md",
      "03-bulk-import.md",
      "04-full-portfolio-export.md",
      "05-incremental-update.md",
      "06-version-conflict.md",
      "07-deadlines-and-appointments.md",
      "08-personal-career-context.md",
      "09-research-sources.md",
    ]) {
      expect(() => parseMocefMarkdown(example(file)), file).not.toThrow();
    }
    for (const file of ["bewerbungsbestand-v1.md", "bewerbung-vorlage-v1.md", "career-context-v1.md"]) {
      expect(() => parseMocefMarkdown(template(file)), file).not.toThrow();
    }
    const content = guide();
    expect(content).toContain('kind: "changes"');
    expect(content).toContain("read-only authoring input");
    expect(content).toContain("expectedVersion");
    expect(content).toContain("no implicit deletion");
    expect(content).toContain("Never invent");
    expect(content).toContain("No automatic");
    expect(content).toContain("non-empty read-only context snapshot");
    expect(content).toContain("never a write instruction or deletion source");
    expect(template("bewerbung-vorlage-v1.md")).toContain('"kind": "changes"');
    expect(template("bewerbung-vorlage-v1.md")).toContain('"exportScope": "changes_only"');
  });

  it("keeps every committed changes example valid with a consistent read-only snapshot rule", () => {
    const dir = resolve(process.cwd(), "docs/architecture/career-intelligence/examples");
    const allowedOps = new Set([
      "create",
      "update",
      "transition_status",
      "append_history",
      "set_follow_up",
      "add_cover_letter_version",
    ]);
    const changesExamples: Array<{ file: string; document: MocefApplicationDocument }> = [];
    for (const file of readdirSync(dir).filter((name) => name.endsWith(".md"))) {
      const parsed = parseMocefMarkdown(readFileSync(resolve(dir, file), "utf8"));
      if (parsed.kind !== "changes") continue;
      const document = parsed.document as MocefApplicationDocument;
      changesExamples.push({ file, document });
      expect(document.kind, file).toBe("changes");
      expect(Array.isArray(document.snapshot), file).toBe(true);
      expect(document.operations.length, file).toBeGreaterThan(0);
      for (const entry of document.snapshot) {
        expect(typeof entry.applicationId, file).toBe("string");
        expect(entry.applicationId.length, file).toBeGreaterThan(0);
        expect(Number.isInteger(entry.version) && entry.version >= 1, file).toBe(true);
      }
      const snapshotIds = new Set(document.snapshot.map((entry) => entry.applicationId));
      for (const operation of document.operations) {
        expect(allowedOps.has(operation.op), `${file}:${operation.operationId}`).toBe(true);
        expect(operation.op, `${file}:${operation.operationId}`).not.toBe("delete");
        if ("target" in operation) {
          // Write operations are grounded in the read-only snapshot context;
          // snapshot entries are never implicitly converted into deletions.
          expect(snapshotIds.has(operation.target.id), `${file}:${operation.operationId}`).toBe(true);
        }
      }
    }
    expect(changesExamples.length).toBeGreaterThanOrEqual(4);
    expect(changesExamples.some(({ document }) => document.snapshot.length === 0)).toBe(true);
    expect(changesExamples.some(({ document }) => document.snapshot.length > 0)).toBe(true);
    expect(changesExamples.map(({ file }) => file)).toEqual(expect.arrayContaining([
      "02-single-application.md",
      "03-bulk-import.md",
      "05-incremental-update.md",
      "07-deadlines-and-appointments.md",
    ]));
    expect(example("05-incremental-update.md")).toContain("schreibgeschützter Lesekontext");
    expect(example("07-deadlines-and-appointments.md")).toContain("schreibgeschützter Lesekontext");
  });

  it("keeps exported templates read-only authoring input, not auto-converted changes", async () => {
    const changesTemplate = buildChangesTemplate([application("local-1", 2)], "session");
    const parsedChanges = parseMocefMarkdown(changesTemplate.markdown);
    expect(parsedChanges.kind).toBe("template");
    const changesDocument = parsedChanges.document as MocefApplicationDocument;
    expect(changesDocument.kind).toBe("template");
    expect(changesDocument.exportScope).toBe("template");
    expect(changesDocument.snapshot).toEqual([]);
    expect(changesDocument.operations).toEqual([]);
    expect(changesDocument.extensions?.["mays.targets"]).toEqual([
      { storage: "session", id: "local-1", version: 2 },
    ]);
    expect(changesTemplate.markdown).toContain("schreibgeschützte Autoren-Eingaben");
    expect(changesTemplate.markdown).toContain('kind "changes"');

    const plainTemplate = buildTemplate("de");
    expect(parseMocefMarkdown(plainTemplate.markdown).kind).toBe("template");
    expect(plainTemplate.markdown).toContain('kind "changes"');

    const repository = createSessionApplicationRepository({ initial: [] });
    for (const document of [changesDocument, parseMocefMarkdown(plainTemplate.markdown).document as MocefApplicationDocument]) {
      await expect(previewMocefImport(document, repository, "session")).rejects.toMatchObject({
        code: "mocef_operation_unsupported",
      });
    }

    const exampleTemplate = parseMocefMarkdown(example("01-empty-ai-template.md"));
    expect(exampleTemplate.kind).toBe("template");
    expect(example("01-empty-ai-template.md")).toContain('kind: "changes"');

    const serialized = serializeApplicationDocument(changesDocument);
    expect(serialized).toContain("kind \"changes\"");
    expect(parseMocefMarkdown(serialized).kind).toBe("template");
  });
});
