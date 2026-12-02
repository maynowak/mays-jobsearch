// JM-REL-01H — end-to-end release simulation on isolated fixtures.
//
// Demonstrates the complete release-preparation flow with the real CLIs:
// docs-only (NONE), bugfix (PATCH), feature (MINOR), breaking (MAJOR), multiple
// PRs (highest impact), unclassified (BLOCKED), concurrent/stale (BLOCKED),
// approved preparation (package + both lock fields + changelog + ledger + trace),
// idempotent repetition, actual build metadata with the fixture version and the
// unchanged footer contract.
//
// The real repository is never touched: every fixture is a temporary root.
import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { join } from "node:path";
import { createFixture, fixtureBuildInfo, FIXTURE_VERSION, FIXTURE_NEXT_PATCH } from "./fixture-root.mjs";

const fixtures = [];
function fixture(overrides = {}) {
  const created = createFixture({ ...overrides, files: { "buildInfo.ts": fixtureBuildInfo(), ...(overrides.files || {}) } });
  fixtures.push(created);
  return created;
}
afterEach(() => {
  while (fixtures.length) fixtures.pop().cleanup();
});

const read = (created, rel) => readFileSync(join(created.root, rel), "utf8");
const prepare = (created, args) => created.run("prepare-release.mjs", ["--root", created.root, "--fixture", ...args]);
const metadata = (created, args = []) => created.run("check-build-metadata.mjs", ["--root", created.root, "--fixture", ...args]);
const consistency = (created) => created.run("check-version-consistency.mjs", ["--root", created.root]);

function snapshot(created) {
  return [read(created, "package.json"), read(created, "package-lock.json"), read(created, "docs/CHANGELOG.md")];
}

describe("release simulation — impact classes drive the version", () => {
  it("docs-only PR: no release, version unchanged", () => {
    const created = fixture();
    const before = snapshot(created);
    const result = prepare(created, ["--release", "sim-docs", "--pr", "90:NONE"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("no release required");
    expect(snapshot(created)).toEqual(before);
  });

  it("bugfix PR: PATCH", () => {
    const result = prepare(fixture(), ["--release", "sim-fix", "--pr", "91:PATCH"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`next version: ${FIXTURE_NEXT_PATCH}`);
  });

  it("feature PR: MINOR", () => {
    const result = prepare(fixture(), ["--release", "sim-feature", "--pr", "92:MINOR"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("next version: 1.1.0");
  });

  it("breaking change: MAJOR", () => {
    const result = prepare(fixture(), ["--release", "sim-breaking", "--pr", "93:MAJOR"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("next version: 2.0.0");
  });

  it("multiple PRs: highest impact wins", () => {
    const result = prepare(fixture(), ["--release", "sim-multi", "--pr", "94:NONE", "--pr", "95:PATCH", "--pr", "96:MINOR"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("aggregate impact: MINOR");
    expect(result.stdout).toContain("next version: 1.1.0");
  });

  it("unclassified PR: BLOCKED without a version proposal", () => {
    const result = prepare(fixture(), ["--release", "sim-unc", "--pr", "97:UNCLASSIFIED"]);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("UNCLASSIFIED");
    expect(result.stdout).not.toContain("next version:");
  });
});

describe("release simulation — candidate protection", () => {
  it("concurrent candidates on the same base and target are blocked", () => {
    const created = fixture();
    prepare(created, ["--release", "sim-a", "--pr", "80:PATCH", "--write"]);
    const pkg = JSON.parse(read(created, "package.json"));
    pkg.version = FIXTURE_VERSION;
    writeFileSync(join(created.root, "package.json"), JSON.stringify(pkg, null, 2) + "\n", "utf8");
    const lock = JSON.parse(read(created, "package-lock.json"));
    lock.version = FIXTURE_VERSION;
    lock.packages[""].version = FIXTURE_VERSION;
    writeFileSync(join(created.root, "package-lock.json"), JSON.stringify(lock, null, 2) + "\n", "utf8");

    const concurrent = prepare(created, ["--release", "sim-b", "--pr", "81:PATCH"]);
    expect(concurrent.status).toBe(1);
    expect(concurrent.stdout).toContain("already targets version");
  });

  it("stale candidates bound to another source commit are blocked", () => {
    const created = fixture();
    prepare(created, ["--release", "sim-old", "--pr", "82:PATCH", "--source-commit", "aaaaaaa", "--write"]);
    const pkg = JSON.parse(read(created, "package.json"));
    pkg.version = FIXTURE_VERSION;
    writeFileSync(join(created.root, "package.json"), JSON.stringify(pkg, null, 2) + "\n", "utf8");
    const lock = JSON.parse(read(created, "package-lock.json"));
    lock.version = FIXTURE_VERSION;
    lock.packages[""].version = FIXTURE_VERSION;
    writeFileSync(join(created.root, "package-lock.json"), JSON.stringify(lock, null, 2) + "\n", "utf8");

    const stale = prepare(created, ["--release", "sim-new", "--pr", "83:MINOR", "--source-commit", "bbbbbbb"]);
    expect(stale.status).toBe(1);
    expect(stale.stdout).toContain("stale candidate sim-old");
  });
});

describe("release simulation — approved preparation and traceability", () => {
  it("updates package.json, both lockfile fields, changelog, ledger and trace", () => {
    const created = fixture();
    const result = prepare(created, [
      "--release", "sim-approved",
      "--pr", "42:PATCH",
      "--note", "42:behebt den Wrapper",
      "--title", "Simulation Release",
      "--date", "2026-12-01",
      "--source-commit", "abc1234",
      "--write",
    ]);
    expect(result.status, result.stdout + result.stderr).toBe(0);

    const pkg = JSON.parse(read(created, "package.json"));
    expect(pkg.version).toBe(FIXTURE_NEXT_PATCH);
    const lock = JSON.parse(read(created, "package-lock.json"));
    expect(lock.version).toBe(FIXTURE_NEXT_PATCH);
    expect(lock.packages[""].version).toBe(FIXTURE_NEXT_PATCH);

    const changelog = read(created, "docs/CHANGELOG.md");
    expect(changelog.startsWith("# Changelog\n\n2026-12-01 — Simulation Release\n")).toBe(true);
    expect(changelog).toContain("- PR #42 (PATCH): behebt den Wrapper");
    expect(changelog).toContain("2026-11-25 — Consolidation (PR #66)");

    const ledger = JSON.parse(read(created, "docs/release-management/RELEASES.json"));
    expect(ledger.releases).toHaveLength(1);
    const record = ledger.releases[0];
    expect(record).toMatchObject({
      releaseId: "sim-approved",
      date: "2026-12-01",
      baseVersion: FIXTURE_VERSION,
      version: FIXTURE_NEXT_PATCH,
      impact: "PATCH",
      sourceCommit: "abc1234",
      status: "prepared",
    });
    expect(record.prs).toEqual([{ pr: 42, impact: "PATCH", note: "behebt den Wrapper" }]);
    expect(record.trace.report).toBe("docs/reports/SIM-APPROVED-RELEASE-CANDIDATE.md");
    expect(record.trace.auditlog).toContain("RELEASE-KANDIDAT");
    expect(record.trace.auditlog).toContain("Freigabe/Ausführung offen");

    // The traced report is produced by the human/task step; the ledger path is exact.
    const tracedReport = join(created.root, record.trace.report);
    mkdirSync(dirname(tracedReport), { recursive: true });
    writeFileSync(tracedReport, `# ${record.releaseId}\n\nCandidate ${FIXTURE_NEXT_PATCH}.\n`, "utf8");
    expect(read(created, record.trace.report)).toContain(FIXTURE_NEXT_PATCH);

    // The prepared repository still satisfies the consistency gate.
    const gate = consistency(created);
    expect(gate.status, gate.stdout).toBe(0);
  });

  it("repeated preparation is an idempotent, validated no-op", () => {
    const created = fixture();
    const args = ["--release", "sim-idem", "--pr", "42:PATCH", "--source-commit", "abc1234", "--write"];
    expect(prepare(created, args).status).toBe(0);
    const afterFirst = snapshot(created);
    const second = prepare(created, ["--release", "sim-idem", "--pr", "42:PATCH", "--source-commit", "abc1234"]);
    expect(second.status).toBe(0);
    expect(second.stdout).toContain("idempotent no-op");
    expect(snapshot(created)).toEqual(afterFirst);
  });

  it("actual build metadata uses the prepared fixture version", () => {
    const created = fixture();
    prepare(created, ["--release", "sim-meta", "--pr", "42:PATCH", "--write"]);
    const result = metadata(created);
    expect(result.status, result.stdout).toBe(0);
    expect(result.stdout).toContain(`package.json version: ${FIXTURE_NEXT_PATCH}`);
    expect(result.stdout).toContain(`dynamic buildInfo(): version ${FIXTURE_NEXT_PATCH}`);
  });

  it("hypothetical release keeps the footer contract", () => {
    const created = fixture();
    const result = metadata(created, ["--version", "1.0.1", "--env", "production", "--branch", "main", "--sha", "abc1234"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('hypothetical footer: "Version 1.0.1 · production · main · abc1234"');
  });
});
