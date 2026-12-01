// JM-REL-01H — PR release-classification gate regression suite.
//
// Verifies the read-only classifier (scripts/release-management/check-pr-classification.mjs):
// complete classifications pass, missing/conflicting/unknown classifications and
// missing documentation block the gate, malformed input exits 2.
import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createFixture } from "./fixture-root.mjs";

const fixtures = [];
function fixture(overrides) {
  const created = createFixture(overrides);
  fixtures.push(created);
  return created;
}
afterEach(() => {
  while (fixtures.length) fixtures.pop().cleanup();
});

const REPORT = "# Candidate report\n\nEvidence.\n";
const CHANGELOG_WITH_42 = `# Changelog

2026-12-01 — Release (PR #42)

- Entry.
`;

function body(overrides = {}) {
  const fields = {
    "Release impact": "PATCH",
    "Task ID": "JM-REL-01H",
    "Report reference": "docs/reports/TASK-REPORT.md",
    "Changelog requirement": "required",
    "Test evidence": "npx vitest run tests/release-management",
    "Release approval status": "pending",
    ...overrides,
  };
  return `## Summary\n\nSomething.\n\n## Release classification\n\n${Object.entries(fields)
    .filter(([, value]) => value !== null)
    .map(([label, value]) => `- ${label}: ${value}`)
    .join("\n")}\n`;
}

function withBody(fields, overrides = {}) {
  return fixture({
    changelog: CHANGELOG_WITH_42,
    ...overrides,
    files: {
      "docs/reports/TASK-REPORT.md": REPORT,
      "pr-body.md": body(fields),
      ...(overrides.files || {}),
    },
  });
}

const runPr = (created, args = []) => created.run("check-pr-classification.mjs", ["--root", created.root, ...args]);
const bodyArg = (created) => ["--body-file", join(created.root, "pr-body.md")];

describe("PR classification — valid inputs", () => {
  it("passes a complete classification with verified changelog coverage", () => {
    const created = withBody({});
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status, result.stdout).toBe(0);
  });

  it("accepts markdown bold labels and a markdown report link", () => {
    const created = withBody({
      "Release impact": "NONE",
      "Report reference": "[report](docs/reports/TASK-REPORT.md)",
      "Changelog requirement": "not required",
    });
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status, result.stdout).toBe(0);
  });

  it("allows docs-only NONE without a changelog entry", () => {
    const created = withBody({ "Release impact": "NONE", "Changelog requirement": "not required" });
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status, result.stdout).toBe(0);
  });
});

describe("REL-F16 — empty mandatory fields block", () => {
  it.each([
    ["release impact", "- Release impact: PATCH"],
    ["task id", "- Task ID: JM-REL-01H"],
    ["report reference", "- Report reference: docs/reports/TASK-REPORT.md"],
    ["changelog requirement", "- Changelog requirement: required"],
    ["test evidence", "- Test evidence: npx vitest run tests/release-management"],
    ["release approval status", "- Release approval status: pending"],
  ])("blocks an empty %s", (label, line) => {
    const created = withBody({});
    const emptyValue = body().replace(line, `${line.split(":")[0]}:   `);
    writeFileSync(join(created.root, "pr-body.md"), emptyValue, "utf8");
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(`empty classification field: ${label}`);
    expect(result.stdout).not.toContain("PR classification: PASS");
  });
});

describe("PR classification — classifications must block", () => {
  it.each([
    [{ "Task ID": null }, "missing classification field: task id"],
    [{ "Release impact": "HOTFIX" }, "unknown release impact"],
    [{ "Release impact": "UNCLASSIFIED" }, "classification unresolved"],
    [{ "Release approval status": "lgtm" }, "release approval status must be one of"],
    [{ "Test evidence": "looks good" }, "test evidence must reference a command or a test path"],
    [{ "Report reference": "docs/reports/MISSING.md" }, "does not exist"],
    [{ "Report reference": "docs/CHANGELOG.md" }, "escapes docs/reports"],
    [{ "Changelog requirement": "maybe" }, 'must be "required" or "not required"'],
    [{ "Changelog requirement": "not required" }, "contradicts release impact PATCH"],
  ])("blocks %j", (fields, message) => {
    const created = withBody(fields);
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(message);
    expect(result.stdout).not.toContain("PR classification: PASS");
  });

  it("blocks conflicting release impacts", () => {
    const created = withBody({});
    const conflicting = body().replace(
      "- Release impact: PATCH",
      "- Release impact: PATCH\n- Release impact: MAJOR"
    );
    writeFileSync(join(created.root, "pr-body.md"), conflicting, "utf8");
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("conflicting values for release impact");
  });

  it("blocks a required changelog whose entry is missing", () => {
    const created = withBody({});
    const result = runPr(created, [...bodyArg(created), "--pr", "43"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("changelog entry for PR #43 is missing");
  });

  it("blocks a required changelog when the PR number is not provided", () => {
    const created = withBody({});
    const result = runPr(created, bodyArg(created));
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('cannot be verified without --pr');
  });
});

describe("REL-F20 — canonical report-path containment", () => {
  function withReport(reference) {
    const created = withBody({ "Report reference": reference });
    return created;
  }

  it("blocks a traversing report path", () => {
    const created = withReport("docs/reports/../CHANGELOG.md");
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("escapes docs/reports");
  });

  it("blocks a non-canonical report path", () => {
    const created = withReport("docs/reports/./TASK-REPORT.md");
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("is not a canonical docs/reports path");
  });

  it("blocks an absolute report path", () => {
    const created = withReport("/tmp/report.md");
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("absolute paths are not allowed");
  });

  it("blocks a symlinked report path", () => {
    const created = withReport("docs/reports/link.md");
    mkdirSync(join(created.root, "outside"), { recursive: true });
    writeFileSync(join(created.root, "outside", "real.md"), "# real\n", "utf8");
    symlinkSync(join(created.root, "outside", "real.md"), join(created.root, "docs", "reports", "link.md"));
    const result = runPr(created, [...bodyArg(created), "--pr", "42"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("is a symlink (not allowed)");
  });
});

describe("PR classification — malformed input exits 2", () => {
  it("rejects a missing body file", () => {
    const created = fixture();
    const result = runPr(created, ["--body-file", join(created.root, "nope.md")]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("body file not found");
  });

  it("rejects a missing --body-file", () => {
    const result = runPr(fixture());
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("--body-file is required");
  });

  it("rejects an unknown argument", () => {
    const created = fixture();
    const result = runPr(created, [...bodyArg(created), "--bogus"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("unknown argument: --bogus");
  });

  it("prints help", () => {
    const result = runPr(fixture(), ["--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Exit codes:");
  });
});
