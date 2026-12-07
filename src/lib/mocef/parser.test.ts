import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseMocefMarkdown } from "./parser";
import { MocefError } from "./types";

const example = (name: string) => readFileSync(resolve(process.cwd(), `docs/architecture/career-intelligence/examples/${name}`), "utf8");

describe("MOCEF parser", () => {
  it("parses the synthetic application and career examples", () => {
    expect(parseMocefMarkdown(example("02-single-application.md")).kind).toBe("changes");
    expect(parseMocefMarkdown(example("08-personal-career-context.md")).kind).toBe("career-context");
  });

  it("supports BOM and CRLF without changing semantics", () => {
    const source = `\uFEFF${example("01-empty-ai-template.md").replace(/\n/g, "\r\n")}`;
    expect(parseMocefMarkdown(source).kind).toBe("template");
  });

  it("rejects duplicate JSON keys", () => {
    const source = "## Maschinendaten\n\n```json\n{\"format\":\"mays.application-exchange\",\"schemaVersion\":1,\"schemaVersion\":1}\n```\n";
    expect(() => parseMocefMarkdown(source)).toThrowError(MocefError);
    try { parseMocefMarkdown(source); } catch (error) { expect((error as MocefError).code).toBe("mocef_json_invalid"); }
  });

  it("rejects multiple machine blocks and unknown major versions", () => {
    const two = "## Maschinendaten\n\n```json\n{}\n```\n```json\n{}\n```\n";
    expect(() => parseMocefMarkdown(two)).toThrowError(/more than one/i);
    const sections = "## Maschinendaten\n\n```json\n{}\n```\n\n## Maschinendaten\n\n```json\n{}\n```\n";
    expect(() => parseMocefMarkdown(sections)).toThrowError(/Multiple Maschinendaten sections/i);
    const unknown = "## Maschinendaten\n\n```json\n{\"format\":\"mays.application-exchange\",\"schemaVersion\":99}\n```\n";
    expect(() => parseMocefMarkdown(unknown)).toThrowError(/schemaVersion/i);
  });

  it("rejects write operations in a portfolio snapshot", () => {
    const source = example("05-incremental-update.md").replace('"kind": "changes"', '"kind": "portfolio"');
    expect(() => parseMocefMarkdown(source)).toThrowError(/read-only/i);
  });

  it("rejects source jobs without a URL", () => {
    const source = example("04-full-portfolio-export.md").replace(/"originalUrl"\s*:\s*"https:\/\/example\.org\/jobs\/synthetic-job-201",?/, "");
    expect(() => parseMocefMarkdown(source)).toThrowError(/originalUrl/i);
  });

  it("parses every committed application template and example", () => {
    const roots = ["examples", "templates"];
    for (const root of roots) {
      const dir = resolve(process.cwd(), `docs/architecture/career-intelligence/${root}`);
      for (const file of readdirSync(dir).filter((name) => name.endsWith(".md"))) {
        expect(() => parseMocefMarkdown(readFileSync(resolve(dir, file), "utf8")), `${root}/${file}`).not.toThrow();
      }
    }
  });

  it("infers source jobs from non-manual sources and requires a URL", () => {
    const source = example("04-full-portfolio-export.md")
      .replace(/"originalUrl"\s*:\s*"https:\/\/example\.org\/jobs\/synthetic-job-201",?/, "")
      .replace(', "jobOrigin": "source"', "");
    expect(() => parseMocefMarkdown(source)).toThrowError(/originalUrl/i);
  });
});
