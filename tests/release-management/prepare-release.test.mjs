// JM-REL-01G — version automation regression suite.
//
// Exercises scripts/release-management/prepare-release.mjs against isolated
// fixture roots: NONE, PATCH, MINOR, MAJOR, UNCLASSIFIED, aggregation,
// idempotency, duplicate protection, concurrent candidates, forward-only dates,
// explicit write mode (fixtures only) and malformed input.
import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createFixture, defaultPackageLock, footerSource, FIXTURE_VERSION, FIXTURE_NEXT_PATCH } from "./fixture-root.mjs";

const fixtures = [];
function fixture(overrides) {
  const created = createFixture(overrides);
  fixtures.push(created);
  return created;
}
afterEach(() => {
  while (fixtures.length) fixtures.pop().cleanup();
});

const read = (created, rel) => readFileSync(join(created.root, rel), "utf8");
const run = (created, args) => created.run("prepare-release.mjs", ["--root", created.root, ...args]);

function snapshot(created) {
  return {
    pkg: read(created, "package.json"),
    lock: read(created, "package-lock.json"),
    changelog: read(created, "docs/CHANGELOG.md"),
    ledgerExists: (() => {
      try {
        read(created, "docs/release-management/RELEASES.json");
        return true;
      } catch {
        return false;
      }
    })(),
  };
}

describe("prepare-release — deterministic version calculation", () => {
  it.each([
    ["NONE", ["13:NONE"], "no release required", FIXTURE_VERSION],
    ["PATCH", ["10:PATCH"], "next version", FIXTURE_NEXT_PATCH],
    ["MINOR", ["10:MINOR"], "next version", "1.1.0"],
    ["MAJOR", ["10:MAJOR"], "next version", "2.0.0"],
  ])("%s is computed deterministically", (_label, prs, expectedText, expectedVersion) => {
    const args = prs.flatMap((value) => ["--pr", value]);
    const result = run(fixture(), ["--release", "rel-calc", ...args]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(expectedText);
    expect(result.stdout).toContain(expectedVersion);
  });

  it.each([
    [["10:PATCH", "11:MINOR"], "MINOR", "1.1.0"],
    [["10:NONE", "11:PATCH"], "PATCH", "1.0.1"],
    [["10:MINOR", "11:MAJOR"], "MAJOR", "2.0.0"],
    [["10:NONE"], "no release required", "unchanged"],
  ])("highest impact wins for %j", (prs, expectedImpact, expectedVersion) => {
    const result = run(fixture(), ["--release", "rel-agg", ...prs.flatMap((value) => ["--pr", value])]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(expectedImpact);
    expect(result.stdout).toContain(expectedVersion);
  });

  it("UNCLASSIFIED blocks the candidate without a version proposal", () => {
    const result = run(fixture(), ["--release", "rel-unc", "--pr", "10:PATCH", "--pr", "11:UNCLASSIFIED"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("BLOCKED");
    expect(result.stdout).toContain("UNCLASSIFIED");
    expect(result.stdout).not.toContain("next version:");
  });
});

describe("prepare-release — dry run is read-only", () => {
  it("does not modify any file without --write", () => {
    const created = fixture();
    const before = snapshot(created);
    const result = run(created, ["--release", "rel-readonly", "--pr", "10:PATCH"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("dry-run");
    expect(result.stdout).toContain("no files modified");
    expect(snapshot(created)).toEqual(before);
  });

  it("prints the proposed package, lock, changelog, footer and trace changes", () => {
    const result = run(fixture(), ["--release", "rel-plan", "--pr", "10:PATCH"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`current version: ${FIXTURE_VERSION}`);
    expect(result.stdout).toContain(`next version: ${FIXTURE_NEXT_PATCH}`);
    expect(result.stdout).toContain(`package-lock.json: "version" and packages[""].version -> ${FIXTURE_NEXT_PATCH}`);
    expect(result.stdout).toContain("changelog: insert line");
    expect(result.stdout).toContain("footer: contract ok");
    expect(result.stdout).toContain("trace: report=");
    expect(result.stdout).toContain("trace: auditlog=");
  });
});

describe("prepare-release — explicit write mode (fixtures only)", () => {
  it("updates package.json, both lock fields, changelog and ledger", () => {
    const created = fixture();
    const result = run(created, ["--release", "rel-write", "--pr", "10:PATCH", "--note", "10:stabiler Fix", "--title", "Stabilitäts-Release", "--date", "2026-12-01", "--write"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("written:");

    const pkg = JSON.parse(read(created, "package.json"));
    expect(pkg.version).toBe(FIXTURE_NEXT_PATCH);
    const lock = JSON.parse(read(created, "package-lock.json"));
    expect(lock.version).toBe(FIXTURE_NEXT_PATCH);
    expect(lock.packages[""].version).toBe(FIXTURE_NEXT_PATCH);

    const changelog = read(created, "docs/CHANGELOG.md");
    expect(changelog.startsWith("# Changelog\n\n2026-12-01 — Stabilitäts-Release\n")).toBe(true);
    expect(changelog).toContain("- PR #10 (PATCH): stabiler Fix");
    expect(changelog).toContain("2026-11-25 — Consolidation (PR #66)");

    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    expect(ledger.schemaVersion).toBe(1);
    expect(ledger.releases).toHaveLength(1);
    expect(ledger.releases[0]).toMatchObject({
      releaseId: "rel-write",
      baseVersion: FIXTURE_VERSION,
      version: FIXTURE_NEXT_PATCH,
      impact: "PATCH",
      status: "prepared",
    });
    expect(ledger.releases[0].trace.report).toBe("docs/reports/REL-WRITE-RELEASE-CANDIDATE.md");
    expect(ledger.releases[0].trace.auditlog).toContain("RELEASE-KANDIDAT");
  });

  it("is idempotent: the same candidate twice is a no-op", () => {
    const created = fixture();
    const args = ["--release", "rel-idem", "--pr", "10:PATCH", "--write"];
    expect(run(created, args).status).toBe(0);
    const afterFirst = snapshot(created);
    const second = run(created, args);
    expect(second.status).toBe(0);
    expect(second.stdout).toContain("already prepared");
    expect(snapshot(created)).toEqual(afterFirst);
  });

  it("rejects a reused release id with different content", () => {
    const created = fixture();
    run(created, ["--release", "rel-conflict", "--pr", "10:PATCH", "--write"]);
    const conflict = run(created, ["--release", "rel-conflict", "--pr", "11:MINOR"]);
    expect(conflict.status).toBe(1);
    expect(conflict.stdout).toContain("already prepared with different content");
  });

  it("blocks a PR that already belongs to another prepared release", () => {
    const created = fixture();
    run(created, ["--release", "rel-one", "--pr", "10:PATCH", "--write"]);
    const duplicate = run(created, ["--release", "rel-two", "--pr", "10:MINOR"]);
    expect(duplicate.status).toBe(1);
    expect(duplicate.stdout).toContain("duplicate release protection");
  });

  it("blocks concurrent candidates from the same base that target the same version", () => {
    const created = fixture();
    run(created, ["--release", "rel-alpha", "--pr", "10:PATCH", "--write"]);
    // Simulate a parallel branch: the second candidate is prepared from the same base.
    const pkg = JSON.parse(read(created, "package.json"));
    pkg.version = FIXTURE_VERSION;
    writeFileSync(join(created.root, "package.json"), JSON.stringify(pkg, null, 2) + "\n", "utf8");
    const lock = JSON.parse(read(created, "package-lock.json"));
    lock.version = FIXTURE_VERSION;
    lock.packages[""].version = FIXTURE_VERSION;
    writeFileSync(join(created.root, "package-lock.json"), JSON.stringify(lock, null, 2) + "\n", "utf8");

    const concurrent = run(created, ["--release", "rel-beta", "--pr", "11:PATCH"]);
    expect(concurrent.status).toBe(1);
    expect(concurrent.stdout).toContain("already targets version");
  });

  it("refuses to write inside a git checkout", () => {
    const created = fixture();
    mkdirSync(join(created.root, ".git"));
    const result = run(created, ["--release", "rel-git", "--pr", "10:PATCH", "--write"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("--write refused: git checkout detected");
  });

  it("does not write anything for a NONE candidate", () => {
    const created = fixture();
    const before = snapshot(created);
    const result = run(created, ["--release", "rel-none", "--pr", "10:NONE", "--write"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("no release required");
    expect(snapshot(created)).toEqual(before);
  });
});

describe("prepare-release — policy guard rails", () => {
  it("blocks a retrospective date older than the newest changelog entry", () => {
    const result = run(fixture(), ["--release", "rel-past", "--pr", "10:PATCH", "--date", "2026-11-01"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("retrospective releases are not allowed");
  });

  it("blocks lockfile drift", () => {
    const lock = defaultPackageLock();
    lock.packages[""].version = FIXTURE_NEXT_PATCH;
    const result = run(fixture({ packageLock: lock }), ["--release", "rel-lock", "--pr", "10:PATCH"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('package-lock.json packages[""].version');
  });

  it("blocks a broken footer contract", () => {
    const result = run(fixture({ footer: footerSource({ order: ["version", "env", "commitSha", "branch"] }) }), [
      "--release", "rel-footer", "--pr", "10:PATCH",
    ]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('footer field order is "version · env · commitSha · branch"');
  });
});

describe("prepare-release — malformed input exits 2", () => {
  it.each([
    [["--release", "rel-x", "--pr", "10:HOTFIX"], "unknown impact"],
    [["--pr", "10:PATCH"], "--release is required"],
    [["--release", "rel-x"], "at least one --pr"],
    [["--release", "rel-x", "--pr", "10"], "must use the form N:IMPACT"],
    [["--release", "rel-x", "--pr", "0:PATCH"], "not a positive PR number"],
    [["--release", "rel-x", "--pr", "10:PATCH", "--pr", "10:MINOR"], "duplicate PR"],
    [["--release", "rel-x", "--pr", "10:PATCH", "--note", "11:text"], "has no --pr classification"],
    [["--release", "rel-x", "--pr", "10:PATCH", "--date", "2026-13-01"], "is not a real date"],
    [["--release", "rel-x", "--pr", "10:PATCH", "--date", "01.12.2026"], "must be YYYY-MM-DD"],
    [["--release", "rel-x", "--pr", "10:PATCH", "--bogus"], "unknown argument"],
    [["--release", "REL_INVALID", "--pr", "10:PATCH"], "not a valid slug"],
  ])("rejects %j", (args, message) => {
    const result = run(fixture(), args);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(message);
  });

  it("rejects invalid package.json", () => {
    const result = run(fixture({ files: { "package.json": "{ broken" } }), ["--release", "rel-x", "--pr", "10:PATCH"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("package.json is not valid JSON");
  });

  it("prints help", () => {
    const result = run(fixture(), ["--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Exit codes:");
  });
});
