// JM-RELEASE-LEDGER-INTEGRITY-01 — shared ledger contract regression suite.
//
// release:verify (through check-release-readiness) and prepare-release must
// reject the same missing, invalid or unresolvable commit bindings. The real
// repository ledger is also asserted against the shared contract.
import { afterEach, describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  createFixture,
  fixtureBuildInfo,
  FIXTURE_VERSION,
  FIXTURE_NEXT_PATCH,
  REPO_ROOT,
} from "./fixture-root.mjs";
import { loadLedger } from "../../scripts/release-management/lib/release-ledger.mjs";

const fixtures = [];
function fixture(overrides = {}) {
  const created = createFixture({
    ...overrides,
    files: { "buildInfo.ts": fixtureBuildInfo(), ...(overrides.files || {}) },
  });
  fixtures.push(created);
  return created;
}
afterEach(() => {
  while (fixtures.length) fixtures.pop().cleanup();
});

function writeFile(created, relativePath, content) {
  const absolute = join(created.root, relativePath);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, content, "utf8");
}

// Minimal ledger record shared by the negative cases.
function ledgerRecord(overrides = {}) {
  return {
    releaseId: "rel-fixture-ledger",
    title: "Fixture Release",
    date: "2026-11-26",
    baseVersion: FIXTURE_VERSION,
    version: FIXTURE_NEXT_PATCH,
    impact: "PATCH",
    sourceCommit: "abc1234",
    prs: [{ pr: 99, impact: "PATCH" }],
    status: "prepared",
    trace: {
      report: "docs/reports/REL-FIXTURE-LEDGER-RELEASE-CANDIDATE.md",
      auditlog: "fixture",
    },
    ...overrides,
  };
}

function fixtureWithLedger(record = ledgerRecord(), overrides = {}) {
  return fixture({
    ...overrides,
    files: {
      "buildInfo.ts": fixtureBuildInfo(),
      "docs/release-management/RELEASES.json": JSON.stringify({ schemaVersion: 1, releases: [record] }, null, 2) + "\n",
      ...(overrides.files || {}),
    },
  });
}

function writeLedger(created, record) {
  writeFile(
    created,
    "docs/release-management/RELEASES.json",
    JSON.stringify({ schemaVersion: 1, releases: [record] }, null, 2) + "\n"
  );
}

function gitFixture(record = ledgerRecord()) {
  const created = fixtureWithLedger(record);
  execSync("git init -q && git config user.email test@example.test && git config user.name Test && git add -A && git commit -qm init", {
    cwd: created.root,
    stdio: "ignore",
  });
  return created;
}

const readiness = (created) => created.runReleaseReadiness();
const prepare = (created, args = []) =>
  created.run("prepare-release.mjs", ["--root", created.root, "--fixture", ...args]);

describe("JM-RELEASE-LEDGER-INTEGRITY-01 — shared release:verify / prepare-release contract", () => {
  it("positive: a complete ledger passes readiness and preparation", () => {
    const created = fixtureWithLedger();
    const gate = readiness(created);
    expect(gate.status, gate.stdout + gate.stderr).toBe(0);
    expect(gate.stdout).toContain("ledger integrity: PASS");
    expect(gate.stdout).toContain("release readiness: PASS");

    const prepared = prepare(created, ["--release", "rel-next", "--pr", "100:NONE", "--source-commit", "abc1234"]);
    expect(prepared.status, prepared.stdout + prepared.stderr).toBe(0);
    expect(prepared.stdout).toContain("no release required");
  });

  it("negative: missing sourceCommit blocks readiness and fails prepare-release closed", () => {
    const record = ledgerRecord();
    delete record.sourceCommit;
    const created = fixtureWithLedger(record);

    const gate = readiness(created);
    expect(gate.status).toBe(1);
    expect(gate.stdout).toContain("sourceCommit is required");
    expect(gate.stdout).not.toContain("release readiness: PASS");

    const prepared = prepare(created, ["--release", "rel-missing-src", "--pr", "100:PATCH"]);
    expect(prepared.status).toBe(2);
    expect(prepared.stderr).toContain("sourceCommit is required");
  });

  it("negative: invalid sourceCommit is rejected by both gates", () => {
    const created = fixtureWithLedger(ledgerRecord({ sourceCommit: "xyz" }));
    const gate = readiness(created);
    expect(gate.status).toBe(1);
    expect(gate.stdout).toContain("invalid sourceCommit");
    const prepared = prepare(created, ["--release", "rel-bad-src", "--pr", "100:PATCH"]);
    expect(prepared.status).toBe(2);
    expect(prepared.stderr).toContain("invalid sourceCommit");
  });

  it("positive: fixture sourceCommit is accepted only outside a git checkout", () => {
    const created = fixtureWithLedger(ledgerRecord({ sourceCommit: "fixture" }));
    const gate = readiness(created);
    expect(gate.status, gate.stdout + gate.stderr).toBe(0);
    expect(gate.stdout).toContain("ledger integrity: PASS");
  });

  it("negative: fixture sourceCommit is rejected inside a git checkout", () => {
    const created = gitFixture(ledgerRecord({ sourceCommit: "fixture" }));
    const gate = readiness(created);
    expect(gate.status).toBe(1);
    expect(gate.stdout).toContain("is not a resolvable commit");
    const prepared = created.run("prepare-release.mjs", ["--root", created.root, "--release", "rel-fixture-src", "--pr", "100:PATCH"]);
    expect(prepared.status).toBe(2);
    expect(prepared.stderr).toContain("is not a resolvable commit");
  });

  it("positive: sourceCommit resolves to a real commit in a git checkout", () => {
    const created = fixtureWithLedger();
    execSync("git init -q && git config user.email test@example.test && git config user.name Test && git add -A && git commit -qm init", {
      cwd: created.root,
      stdio: "ignore",
    });
    const head = execSync("git rev-parse HEAD", { cwd: created.root, encoding: "utf8" }).trim();
    writeLedger(created, ledgerRecord({ sourceCommit: head }));

    const gate = readiness(created);
    expect(gate.status, gate.stdout + gate.stderr).toBe(0);
    expect(gate.stdout).toContain("ledger integrity: PASS");
  });

  it("negative: unresolvable sourceCommit in a git checkout is fail-closed", () => {
    const created = gitFixture(ledgerRecord({ sourceCommit: "0".repeat(40) }));
    const gate = readiness(created);
    expect(gate.status).toBe(1);
    expect(gate.stdout).toContain("sourceCommit 0000000000000000000000000000000000000000 is not a resolvable commit");

    const prepared = created.run("prepare-release.mjs", ["--root", created.root, "--release", "rel-unresolved", "--pr", "100:PATCH"]);
    expect(prepared.status).toBe(2);
    expect(prepared.stderr).toContain("is not a resolvable commit");
  });

  it("negative: unresolvable releaseCommit is fail-closed", () => {
    const record = ledgerRecord();
    const created = fixtureWithLedger(record);
    execSync("git init -q && git config user.email test@example.test && git config user.name Test && git add -A && git commit -qm init", {
      cwd: created.root,
      stdio: "ignore",
    });
    const head = execSync("git rev-parse HEAD", { cwd: created.root, encoding: "utf8" }).trim();
    writeLedger(created, ledgerRecord({ sourceCommit: head, releaseCommit: "f".repeat(40), tag: "v1.0.1", githubRelease: "v1.0.1" }));

    const gate = readiness(created);
    expect(gate.status).toBe(1);
    expect(gate.stdout).toContain("releaseCommit ffffffffffffffffffffffffffffffffffffffff is not a resolvable commit");

    const prepared = created.run("prepare-release.mjs", ["--root", created.root, "--release", "rel-bad-rel", "--pr", "100:PATCH"]);
    expect(prepared.status).toBe(2);
    expect(prepared.stderr).toContain("releaseCommit ffffffffffffffffffffffffffffffffffffffff is not a resolvable commit");
  });

  it("negative: inconsistent recorded impact/version blocks readiness and prepare-release", () => {
    const created = fixtureWithLedger(ledgerRecord({ version: "9.9.9" }));
    const gate = readiness(created);
    expect(gate.status).toBe(1);
    expect(gate.stdout).toContain("recorded version 9.9.9 does not match");

    const prepared = prepare(created, ["--release", "rel-bad-version", "--pr", "100:PATCH"]);
    expect(prepared.status).toBe(1);
    expect(prepared.stdout).toContain("recorded version 9.9.9 does not match");
  });

  it("negative: malformed ledger JSON blocks readiness and exits prepare-release malformed", () => {
    const created = fixtureWithLedger();
    writeFile(created, "docs/release-management/RELEASES.json", "{ broken\n");

    const gate = readiness(created);
    expect(gate.status).toBe(1);
    expect(gate.stdout).toContain("is not valid JSON");

    const prepared = prepare(created, ["--release", "rel-bad-json", "--pr", "100:PATCH"]);
    expect(prepared.status).toBe(2);
    expect(prepared.stderr).toContain("is not valid JSON");
  });
});

describe("JM-RELEASE-LEDGER-INTEGRITY-01 — repository ledger audit", () => {
  it("all repository records carry a valid sourceCommit and match the shared contract", () => {
    const ledger = loadLedger(REPO_ROOT);
    expect(ledger.releases.length).toBeGreaterThan(20);
    for (const record of ledger.releases) {
      expect(record.sourceCommit, `${record.releaseId} sourceCommit`).toMatch(/^([0-9a-f]{7,40}|fixture)$/);
    }
    const byVersion = Object.fromEntries(ledger.releases.map((record) => [record.version, record]));
    expect(byVersion["2.14.2"].sourceCommit).toBe("c4d9ff23083c18a5c273645a80e52c38d37ec6a2");
    expect(byVersion["2.14.3"].sourceCommit).toBe("79a7a967f76a86a67212813a83af48e5d67b482a");
  });
});
