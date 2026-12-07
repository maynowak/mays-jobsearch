// JM-REL-01G — version automation regression suite.
//
// Exercises scripts/release-management/prepare-release.mjs against isolated
// fixture roots: NONE, PATCH, MINOR, MAJOR, UNCLASSIFIED, aggregation,
// idempotency, duplicate protection, concurrent candidates, forward-only dates,
// explicit write mode (fixtures only) and malformed input.
import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";
import { createFixture, defaultPackageLock, footerSource, fixtureBuildInfo, FIXTURE_VERSION, FIXTURE_NEXT_PATCH } from "./fixture-root.mjs";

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

function withBuildInfo(overrides = {}) {
  return fixture({ ...overrides, files: { "buildInfo.ts": fixtureBuildInfo(), ...(overrides.files || {}) } });
}
const run = (created, args) => created.run("prepare-release.mjs", ["--root", created.root, "--fixture", ...args]);
const runRaw = (created, args) => created.run("prepare-release.mjs", ["--root", created.root, ...args]);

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

  it("does not let a superseded never-released candidate block the active release PR", () => {
    const created = fixture();
    run(created, ["--release", "rel-old", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].status = "superseded-never-released";
    ledger.releases[0].tag = null;
    ledger.releases[0].githubRelease = null;
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-current", "--pr", "10:PATCH"]);
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain("dry-run");
  });

  it("keeps duplicate protection for a multi-PR superseded candidate", () => {
    const created = fixture();
    run(created, ["--release", "rel-old", "--pr", "10:PATCH", "--pr", "11:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].status = "superseded-never-released";
    ledger.releases[0].tag = null;
    ledger.releases[0].githubRelease = null;
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-current", "--pr", "10:PATCH"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("duplicate release protection");
  });

  it("keeps duplicate protection for a superseded candidate with a GitHub release", () => {
    const created = fixture();
    run(created, ["--release", "rel-old", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].status = "superseded-never-released";
    ledger.releases[0].tag = null;
    ledger.releases[0].githubRelease = "https://github.com/example/releases/tag/v1.0.1";
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-current", "--pr", "10:PATCH"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("duplicate release protection");
  });

  it("keeps duplicate protection for a superseded candidate with a published tag", () => {
    const created = fixture();
    run(created, ["--release", "rel-old", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].status = "superseded-never-released";
    ledger.releases[0].tag = "v1.0.1";
    ledger.releases[0].githubRelease = null;
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-current", "--pr", "10:PATCH"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("duplicate release protection");
  });

  it("keeps duplicate protection for a superseded candidate with a production deployment", () => {
    const created = fixture();
    run(created, ["--release", "rel-old", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].status = "superseded-never-released";
    ledger.releases[0].tag = null;
    ledger.releases[0].githubRelease = null;
    ledger.releases[0].productionDeployments = ["dpl_example"];
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-current", "--pr", "10:PATCH"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("duplicate release protection");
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
    const result = runRaw(created, ["--release", "rel-git", "--pr", "10:PATCH", "--write"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("--write refused: git checkout detected");
  });

  it("refuses an explicit fixture exception inside a git checkout", () => {
    const created = fixture();
    mkdirSync(join(created.root, ".git"));
    const result = runRaw(created, ["--release", "rel-git2", "--pr", "10:PATCH", "--fixture"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("--fixture refused: git checkout detected");
  });

  it("blocks when dynamic build metadata is missing and no fixture exception is declared", () => {
    const result = runRaw(fixture(), ["--release", "rel-dyn", "--pr", "10:PATCH"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("dynamic build-metadata verification failed");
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
    [["--release", "rel-x", "--pr", "10:PATCH", "--title", "   "], "--title must not be empty"],
    [["--release", "REL_INVALID", "--pr", "10:PATCH"], "not a valid slug"],
  ])("rejects %j", (args, message) => {
    const result = run(fixture(), args);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(message);
  });

  it("rejects a missing package.json", () => {
    const result = run(fixture({ files: { "package.json": null } }), ["--release", "rel-x", "--pr", "10:PATCH"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("package.json not found");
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

describe("prepare-release — candidate identity and ledger hardening (01H)", () => {

  it("binds the candidate to its source commit and renders the hypothetical footer from real build metadata", () => {
    const created = withBuildInfo();
    const result = run(created, ["--release", "rel-bind", "--pr", "10:PATCH", "--source-commit", "abc1234", "--write"]);
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain("source commit: abc1234");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    expect(ledger.releases[0].sourceCommit).toBe("abc1234");
    expect(ledger.releases[0].prs).toEqual([{ pr: 10, impact: "PATCH", note: null }]);
    expect(ledger.releases[0].trace.report).toBe("docs/reports/REL-BIND-RELEASE-CANDIDATE.md");
  });

  it("rejects a repeated candidate whose source commit changed", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-src", "--pr", "10:PATCH", "--source-commit", "abc1234", "--write"]);
    const repeat = run(created, ["--release", "rel-src", "--pr", "10:PATCH", "--source-commit", "def5678"]);
    expect(repeat.status).toBe(1);
    expect(repeat.stdout).toContain("candidate identity mismatch");
  });

  it("idempotent no-op still validates the stored record", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-valid", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].version = "9.9.9";
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    // explicit title keeps the identity stable so the record validation is reached
    const repeat = run(created, ["--release", "rel-valid", "--pr", "10:PATCH", "--title", `Release ${FIXTURE_NEXT_PATCH}`]);
    expect(repeat.status).toBe(1);
    expect(repeat.stdout).toContain("does not match");
  });

  it("idempotent no-op blocks when the recorded impact no longer matches its PRs", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-agg2", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].impact = "MINOR";
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const repeat = run(created, ["--release", "rel-agg2", "--pr", "10:PATCH"]);
    expect(repeat.status).toBe(1);
    expect(repeat.stdout).toContain("does not equal the aggregation");
  });

  it("blocks a stale candidate bound to a different source commit on the same base", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-stale-a", "--pr", "10:PATCH", "--source-commit", "abc1234", "--write"]);
    const pkg = JSON.parse(read(created, "package.json"));
    pkg.version = FIXTURE_VERSION;
    writeFileSync(join(created.root, "package.json"), JSON.stringify(pkg, null, 2) + "\n", "utf8");
    const lock = JSON.parse(read(created, "package-lock.json"));
    lock.version = FIXTURE_VERSION;
    lock.packages[""].version = FIXTURE_VERSION;
    writeFileSync(join(created.root, "package-lock.json"), JSON.stringify(lock, null, 2) + "\n", "utf8");

    const stale = run(created, ["--release", "rel-stale-b", "--pr", "11:MINOR", "--source-commit", "def5678"]);
    expect(stale.status).toBe(1);
    expect(stale.stdout).toContain("stale candidate rel-stale-a");
  });

  it.each([
    ["schemaVersion", (ledger) => { ledger.schemaVersion = 2; }, "expected 1"],
    ["duplicate release id", (ledger) => { ledger.releases.push({ ...ledger.releases[0] }); }, "duplicate releaseId"],
    ["invalid status", (ledger) => { ledger.releases[0].status = "done"; }, "invalid status"],
    ["missing trace", (ledger) => { delete ledger.releases[0].trace; }, "trace.report and trace.auditlog are required"],
    ["invalid source commit", (ledger) => { ledger.releases[0].sourceCommit = "xyz"; }, "invalid sourceCommit"],
  ])("rejects an invalid ledger (%s) with exit 2", (_label, mutate, message) => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-schema", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    mutate(ledger);
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-other", "--pr", "12:MINOR"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(message);
  });

  it("rejects a traversing trace.report in the ledger", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-trace", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].trace.report = "docs/reports/../package.json.md";
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-other", "--pr", "12:MINOR"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("escapes docs/reports");
  });

  it("rejects a symlinked trace.report in the ledger", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-trace2", "--pr", "10:PATCH", "--write"]);
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    const tracePath = join(created.root, ledger.releases[0].trace.report);
    mkdirSync(join(created.root, "docs", "reports"), { recursive: true });
    mkdirSync(join(created.root, "outside"), { recursive: true });
    writeFileSync(join(created.root, "outside", "real.md"), "# real\n", "utf8");
    symlinkSync(join(created.root, "outside", "real.md"), tracePath);
    const result = run(created, ["--release", "rel-other2", "--pr", "12:MINOR"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("is a symlink (not allowed)");
  });

  it("rejects a ledger with a PR that belongs to two releases", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-dup-a", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases.push({
      ...ledger.releases[0],
      releaseId: "rel-dup-b",
      version: "1.0.2",
      trace: { report: "docs/reports/REL-DUP-B-RELEASE-CANDIDATE.md", auditlog: "x" },
    });
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-dup-c", "--pr", "12:MINOR"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("duplicate protection");
  });
});

describe("prepare-release — REL-F17 source-commit verification", () => {
  function gitFixture() {
    const created = fixture({ files: { "buildInfo.ts": fixtureBuildInfo() } });
    execSync(
      "git init -q && git config user.email test@example.test && git config user.name Test && git add -A && git commit -qm init",
      { cwd: created.root }
    );
    return created;
  }

  it("blocks an explicit source commit that does not match the repository HEAD", () => {
    const created = gitFixture();
    const result = runRaw(created, ["--release", "rel-f17", "--pr", "10:PATCH", "--source-commit", "deadbee"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("does not match the repository HEAD");
  });

  it("accepts an explicit source commit that is a prefix of HEAD", () => {
    const created = gitFixture();
    const head = execSync("git rev-parse HEAD", { cwd: created.root, encoding: "utf8" }).trim();
    const result = runRaw(created, ["--release", "rel-f17b", "--pr", "10:PATCH", "--source-commit", head.slice(0, 7)]);
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain(`source commit: ${head}`);
  });

  it("rejects an explicit source commit outside a git checkout unless --fixture is declared", () => {
    const created = fixture({ files: { "buildInfo.ts": fixtureBuildInfo() } });
    const result = runRaw(created, ["--release", "rel-f17c", "--pr", "10:PATCH", "--source-commit", "abc1234"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("cannot be verified outside a git checkout");
  });
});

describe("prepare-release — REL-F18 idempotent no-op does not bypass gates", () => {
  it("blocks the no-op when the footer contract is broken", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-f18-footer", "--pr", "10:PATCH", "--write"]);
    writeFileSync(
      join(created.root, "src", "components", "Footer.tsx"),
      '<p className="footer-version">{t("footer.version")} {version} · {env} · {commitSha} · {branch}</p>\n',
      "utf8"
    );
    const result = run(created, ["--release", "rel-f18-footer", "--pr", "10:PATCH"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('footer field order is "version · env · commitSha · branch"');
    expect(result.stdout).not.toContain("idempotent no-op");
  });

  it("blocks the no-op when dynamic build metadata disappeared and no fixture exception is declared", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-f18-dyn", "--pr", "10:PATCH", "--write"]);
    rmSync(join(created.root, "buildInfo.ts"));
    const blocked = runRaw(created, ["--release", "rel-f18-dyn", "--pr", "10:PATCH"]);
    expect(blocked.status).toBe(1);
    expect(blocked.stdout).toContain("dynamic build-metadata verification failed");

    const allowed = run(created, ["--release", "rel-f18-dyn", "--pr", "10:PATCH"]);
    expect(allowed.status, allowed.stdout).toBe(0);
    expect(allowed.stdout).toContain("explicit fixture exception");
  });

  it("blocks the no-op when the prepared changelog coverage disappeared", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-f18-cl", "--pr", "42:PATCH", "--write"]);
    writeFileSync(join(created.root, "docs", "CHANGELOG.md"), "# Changelog\n\n2026-11-25 — Consolidation (PR #66)\n\n- Entry.\n", "utf8");
    const result = run(created, ["--release", "rel-f18-cl", "--pr", "42:PATCH"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("changelog coverage lost: PR #42");
  });
});

describe("prepare-release — REL-F19 candidate identity includes the title", () => {
  it("blocks a repeated candidate whose title differs", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-title", "--pr", "10:PATCH", "--title", "Alpha", "--write"]);
    const repeat = run(created, ["--release", "rel-title", "--pr", "10:PATCH", "--title", "Beta"]);
    expect(repeat.status).toBe(1);
    expect(repeat.stdout).toContain("already prepared with different content");
  });

  it("reproduces the default title and stays idempotent without an explicit title", () => {
    const created = withBuildInfo();
    expect(run(created, ["--release", "rel-title2", "--pr", "10:PATCH", "--write"]).status).toBe(0);
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    expect(ledger.releases[0].title).toBe(`Release ${FIXTURE_NEXT_PATCH}`);
    const repeat = run(created, ["--release", "rel-title2", "--pr", "10:PATCH"]);
    expect(repeat.status, repeat.stdout).toBe(0);
    expect(repeat.stdout).toContain("idempotent no-op");
  });

  it("rejects a ledger record without a title", () => {
    const created = withBuildInfo();
    run(created, ["--release", "rel-title3", "--pr", "10:PATCH", "--write"]);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    delete ledger.releases[0].title;
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-title4", "--pr", "12:MINOR"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("title is required");
  });
});

describe("prepare-release — historical release-id compatibility", () => {
  it("loads a historical dotted ledger id without rewriting it", () => {
    const created = withBuildInfo();
    expect(run(created, ["--release", "rel-legacy", "--pr", "10:PATCH", "--write"]).status).toBe(0);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].releaseId = "rel-2026-12-03-2.4.0";
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-next", "--pr", "11:PATCH"]);
    expect(result.stderr).not.toContain("invalid releaseId");
    expect(JSON.parse(read(created, "docs/release-management/RELEASES.json")).releases[0].releaseId).toBe("rel-2026-12-03-2.4.0");
  });

  it("keeps new release ids strict and rejects dotted CLI ids", () => {
    const created = fixture();
    const result = run(created, ["--release", "rel-2026-12-07-2.9.1", "--pr", "12:PATCH"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("not a valid slug");
  });

  it("rejects traversal-shaped ledger ids", () => {
    const created = withBuildInfo();
    expect(run(created, ["--release", "rel-traversal", "--pr", "12:PATCH", "--write"]).status).toBe(0);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].releaseId = "rel-2026-12-03-2.4.0/../../x";
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-next2", "--pr", "13:PATCH"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("invalid releaseId");
  });


  it("loads historical lifecycle statuses without rewriting them", () => {
    const created = withBuildInfo();
    expect(run(created, ["--release", "rel-status", "--pr", "14:PATCH", "--write"]).status).toBe(0);
    const ledgerPath = join(created.root, "docs/release-management/RELEASES.json");
    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    ledger.releases[0].status = "owner-approved";
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n", "utf8");
    const result = run(created, ["--release", "rel-next3", "--pr", "15:PATCH"]);
    expect(result.stderr).not.toContain("invalid status");
    expect(JSON.parse(read(created, "docs/release-management/RELEASES.json")).releases[0].status).toBe("owner-approved");
  });
});
