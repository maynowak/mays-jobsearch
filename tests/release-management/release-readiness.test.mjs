// JM-REL-01E-QA — regression suite for the release readiness dry-run.
//
// The gate must never print PASS unconditionally: it reuses the consistency
// routine, rejects malformed input with exit code 2 and only classifies release
// impact from pending "Unreleased" text above the newest release entry.
import { afterEach, describe, expect, it } from "vitest";
import {
  createFixture,
  defaultPackageLock,
  footerSource,
  FIXTURE_VERSION,
  FIXTURE_NEXT_PATCH,
} from "./fixture-root.mjs";

const fixtures = [];
function fixture(overrides) {
  const created = createFixture(overrides);
  fixtures.push(created);
  return created;
}
afterEach(() => {
  while (fixtures.length) fixtures.pop().cleanup();
});

describe("release readiness — PASS requires zero blocking findings", () => {
  it("positive: consistent repository with report index passes", () => {
    const result = fixture().runReleaseReadiness();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("release readiness: PASS");
    expect(result.stdout).toContain(`current version: ${FIXTURE_VERSION}`);
    expect(result.stdout).toContain("release impact: NONE");
    expect(result.stdout).toContain("proposal only, never an approved release");
  });

  it("negative: unresolved changelog coverage blocks the gate (no unconditional PASS)", () => {
    const result = fixture({
      auditlog: "- Merge: PR [#123](https://github.com/maynowak/mays-jobsearch/pull/123) `MERGED` am `2026-11-26T10:00:00Z`.\n",
    }).runReleaseReadiness();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("release readiness: FAIL");
    expect(result.stdout).toContain("changelog coverage unresolved: PR #123");
    expect(result.stdout).not.toContain("release readiness: PASS");
  });

  it("negative: invalid SemVer blocks the gate and suppresses a proposal", () => {
    const result = fixture({
      packageJson: { name: "fixture", private: true, version: "2.2" },
      packageLock: defaultPackageLock("2.2"),
    }).runReleaseReadiness();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("is not strict SemVer");
    expect(result.stdout).toContain("proposed next version: none");
  });

  it("negative: lock drift blocks the gate", () => {
    const lock = defaultPackageLock();
    lock.packages[""].version = FIXTURE_NEXT_PATCH;
    const result = fixture({ packageLock: lock }).runReleaseReadiness();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(`package-lock.json packages[""].version "${FIXTURE_NEXT_PATCH}" does not match`);
  });

  it("negative: footer field order blocks the gate", () => {
    const result = fixture({
      footer: footerSource({ order: ["version", "env", "commitSha", "branch"] }),
    }).runReleaseReadiness();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('footer field order is "version · env · commitSha · branch"');
  });

  it("negative: changelog ordering blocks the gate", () => {
    const result = fixture({
      changelog: `# Changelog

2026-11-20 — Older (PR #12)

2026-11-25 — Newer (PR #66)
`,
    }).runReleaseReadiness();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("changelog ordering:");
  });

  it("negative: a missing report index blocks the gate", () => {
    const result = fixture({ files: { "docs/release-management/REPORT_INDEX.json": null } }).runReleaseReadiness();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("report index: docs/release-management/REPORT_INDEX.json MISSING");
    expect(result.stdout).toContain("report index missing");
  });
});

describe("release readiness — impact classification is scoped and honest", () => {
  it("classifies a pending Unreleased fix as PATCH and proposes the next patch version", () => {
    const result = fixture({
      changelog: `# Changelog

Unreleased — pending

- fix: repair the translation wrapper

2026-11-25 — Consolidation (PR #66)

- Entry.
`,
    }).runReleaseReadiness();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("release impact: PATCH");
    expect(result.stdout).toContain(`proposed next version: ${FIXTURE_NEXT_PATCH}`);
  });

  it("unknown pending impact is UNCLASSIFIED and blocks (never silently NONE)", () => {
    const result = fixture({
      changelog: `# Changelog

Unreleased — pending

- internal refactor without a release-impact keyword

2026-11-25 — Consolidation (PR #66)

- Entry.
`,
    }).runReleaseReadiness();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("release impact: UNCLASSIFIED");
    expect(result.stdout).toContain("release impact UNCLASSIFIED — pending changes require an explicit PR classification");
    expect(result.stdout).toContain("proposed next version: none (impact UNCLASSIFIED");
    expect(result.stdout).not.toContain("release readiness: PASS");
  });

  it("a pending breaking-change statement classifies as MAJOR", () => {
    const result = fixture({
      changelog: `# Changelog

Unreleased — pending

- BREAKING CHANGE: API contract removed

2026-11-25 — Consolidation (PR #66)

- Entry.
`,
    }).runReleaseReadiness();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("release impact: MAJOR");
    expect(result.stdout).toContain("proposed next version: 2.0.0");
  });

  it("ignores historical Unreleased sections below the release block", () => {
    const result = fixture({
      changelog: `# Changelog

2026-11-25 — Consolidation (PR #66)

- Entry.

Unreleased — 2026-08-20

- new feature: historical appendix, never a pending release.
`,
    }).runReleaseReadiness();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("release impact: NONE");
    expect(result.stdout).not.toContain("MINOR");
  });
});

describe("release readiness — CLI strictness", () => {
  it("negative: unknown argument exits 2", () => {
    const result = fixture().runReleaseReadiness(["--nope"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("malformed: unknown argument: --nope");
  });

  it("negative: invalid JSON exits 2", () => {
    const result = fixture({ files: { "package-lock.json": "not-json" } }).runReleaseReadiness();
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("malformed: package-lock.json is not valid JSON");
  });

  it("positive: --help exits 0", () => {
    const result = fixture().runReleaseReadiness(["--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("A proposed version is NOT an approved release");
  });
});
