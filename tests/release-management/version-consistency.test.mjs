// JM-REL-01E-QA — regression suite for the version/changelog consistency
// validator (REL-F01 … REL-F06).
//
// Every finding gets a negative test (deliberately invalid fixture must fail
// with exit code 1 and a precise message) plus a positive control (valid
// fixture must pass). Malformed input must fail closed with exit code 2.
import { afterEach, describe, expect, it } from "vitest";
import {
  createFixture,
  defaultPackageLock,
  footerSource,
  DEFAULT_AUDITLOG,
  FIXTURE_VERSION,
  FIXTURE_NEXT_PATCH,
} from "./fixture-root.mjs";
import {
  parseReleaseEntries,
  checkReleaseOrdering,
  detectAuditlogPrs,
  changelogMentionsPr,
  checkCoverage,
  validateExceptions,
} from "../../scripts/release-management/lib/changelog.mjs";

const fixtures = [];
function fixture(overrides) {
  const created = createFixture(overrides);
  fixtures.push(created);
  return created;
}
afterEach(() => {
  while (fixtures.length) fixtures.pop().cleanup();
});

describe("REL-F01 — changelog ordering is validated, not assumed", () => {
  it("positive: newest-first release entries pass", () => {
    const result = fixture().runVersionConsistency();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("version consistency: PASS");
    expect(result.stdout).toContain("changelog ordering: 2 release entries, newest-first");
  });

  it("negative: an older entry followed by a newer entry fails", () => {
    const result = fixture({
      changelog: `# Changelog

2026-11-20 — Older release (PR #12)

- Entry.

2026-11-25 — Newer release (PR #66)

- Entry.
`,
    }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(
      /changelog ordering: line \d+ \(2026-11-25\) is newer than preceding release entry at line \d+ \(2026-11-20\)/
    );
  });

  it("negative: a third entry out of place is reported", () => {
    const result = fixture({
      changelog: `# Changelog

2026-11-25 — A (PR #66)

- Entry.

2026-11-18 — B (PR #67)

- Entry.

2026-11-22 — C (PR #68)

- Entry.
`,
    }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(/2026-11-22\) is newer than preceding release entry at line \d+ \(2026-11-18\)/);
  });

  it("positive: equal dates (several releases per day) are allowed", () => {
    const result = fixture({
      changelog: `# Changelog

2026-11-25 — A (PR #66)

- Entry.

2026-11-25 — B (PR #67)

- Entry.
`,
    }).runVersionConsistency();
    expect(result.status).toBe(0);
  });

  it("negative: a changelog without release entries fails", () => {
    const result = fixture({
      changelog: "# Changelog\n\n- Nothing released yet.\n",
    }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("no release entry (YYYY-MM-DD — Title)");
  });
});

describe("REL-F02 — strict SemVer validation", () => {
  it.each(["1.0", "v1.0.0", "01.0.0", "1.0.0-beta.1", "1.0.0+build", ""])(
    "negative: package.json version %j is rejected",
    (version) => {
      const result = fixture({
        packageJson: { name: "fixture", private: true, version },
        packageLock: defaultPackageLock(version),
      }).runVersionConsistency();
      expect(result.status).toBe(1);
      expect(result.stdout).toContain("is not strict SemVer (expected X.Y.Z");
    }
  );

  it("positive: strict X.Y.Z passes", () => {
    const result = fixture().runVersionConsistency();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`package.json version: ${FIXTURE_VERSION} (strict SemVer)`);
  });
});

describe("REL-F03 — exact Footer field order version · env · branch · commitSha", () => {
  it("negative: branch/commitSha swapped is rejected with the actual order", () => {
    const result = fixture({
      footer: footerSource({ order: ["version", "env", "commitSha", "branch"] }),
    }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(
      'Footer.tsx: footer field order is "version · env · commitSha · branch", expected "version · env · branch · commitSha"'
    );
  });

  it("negative: a missing field is rejected", () => {
    const result = fixture({
      footer: footerSource({ order: ["version", "env", "branch"] }),
    }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('footer field order is "version · env · branch"');
  });

  it("negative: a missing footer paragraph is rejected", () => {
    const result = fixture({ footer: '<footer className="footer">no identity</footer>\n' }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('<p className="footer-version"> paragraph not found');
  });

  it("negative: wrong separator is rejected", () => {
    const result = fixture({ footer: footerSource({ separator: ", " }) }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('expected " · " between version and env, found ", "');
  });

  it("positive: single-quoted i18n key is accepted", () => {
    const result = fixture({ footer: footerSource({ label: "t('footer.version')" }) }).runVersionConsistency();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Footer.tsx: order version · env · branch · commitSha");
  });
});

describe("REL-F04 — both package-lock version fields validated independently", () => {
  it("negative: only the root \"version\" drifting is reported", () => {
    const lock = defaultPackageLock();
    lock.version = FIXTURE_NEXT_PATCH;
    const result = fixture({ packageLock: lock }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(`package-lock.json "version" "${FIXTURE_NEXT_PATCH}" does not match package.json "${FIXTURE_VERSION}"`);
    expect(result.stdout).not.toContain(`packages[""].version "${FIXTURE_NEXT_PATCH}"`);
  });

  it("negative: only packages[\"\"].version drifting is reported", () => {
    const lock = defaultPackageLock();
    lock.packages[""].version = FIXTURE_NEXT_PATCH;
    const result = fixture({ packageLock: lock }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(`package-lock.json packages[""].version "${FIXTURE_NEXT_PATCH}" does not match package.json "${FIXTURE_VERSION}"`);
    expect(result.stdout).not.toContain(`package-lock.json "version" "${FIXTURE_NEXT_PATCH}"`);
  });

  it("negative: a missing root \"version\" is reported", () => {
    const lock = defaultPackageLock();
    delete lock.version;
    const result = fixture({ packageLock: lock }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('package-lock.json "version" is missing');
  });

  it("negative: a missing packages[\"\"] entry is reported", () => {
    const lock = defaultPackageLock();
    delete lock.packages;
    const result = fixture({ packageLock: lock }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('package-lock.json packages[""].version is missing');
  });

  it("positive: both fields equal package.json passes", () => {
    const result = fixture().runVersionConsistency();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`package-lock.json "version": ${FIXTURE_VERSION}`);
    expect(result.stdout).toContain(`package-lock.json packages[""].version: ${FIXTURE_VERSION}`);
  });
});

describe("REL-F05 — unresolved changelog coverage is an actionable finding", () => {
  it("negative: an auditlog PR without changelog entry is reported", () => {
    const result = fixture({
      auditlog: `${DEFAULT_AUDITLOG}- Merge: PR [#123](https://github.com/maynowak/mays-jobsearch/pull/123) \`MERGED\` am \`2026-11-26T10:00:00Z\`.\n`,
    }).runVersionConsistency();
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(/changelog coverage unresolved: PR #123 \(auditlog line \d+\)/);
  });

  it("positive: the same PR documented in the changelog passes", () => {
    const result = fixture({
      changelog: `${"# Changelog"}\n\n2026-11-26 — Hotfix (PR #123)\n\n- Entry.\n\n2026-11-25 — Consolidation (PR #66)\n\n- Entry.\n`,
      auditlog: `${DEFAULT_AUDITLOG}- Merge: PR [#123](https://github.com/maynowak/mays-jobsearch/pull/123) \`MERGED\` am \`2026-11-26T10:00:00Z\`.\n`,
    }).runVersionConsistency();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("2 covered");
  });

  it("positive: open/draft PR statements are not coverage records", () => {
    const result = fixture({
      auditlog: "- PR [#25](https://github.com/maynowak/mays-jobsearch/pull/25) OPEN, not draft; branch `x`.\n",
    }).runVersionConsistency();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("0 auditlog PRs");
  });

  it("lib: coverage classifies covered / excepted / unresolved and detects stale exceptions", () => {
    const auditlog = [
      "PR [#1](https://example.test/1) merged",
      "PR [#2](https://example.test/2) merged",
      "PR [#3](https://example.test/3) merged",
      "PR [#4](https://example.test/4) OPEN, not draft",
    ].join("\n");
    const changelog = "2026-11-25 — Release (PR #1)\n";
    const exceptions = [{ pr: 2, type: "documentation-only", reason: "docs", evidence: "diff" }, {
      pr: 99, type: "documentation-only", reason: "docs", evidence: "diff",
    }];
    const coverage = checkCoverage({ changelogText: changelog, auditlogText: auditlog, exceptions });
    expect(coverage.covered).toEqual([1]);
    expect(coverage.excepted.map((entry) => entry.pr)).toEqual([2]);
    expect(coverage.unresolved.map((entry) => entry.pr)).toEqual([3]);
    expect(coverage.staleExceptions.map((entry) => entry.pr)).toEqual([99]);
  });

  it("lib: exception entries without evidence are rejected", () => {
    expect(validateExceptions([{ pr: 1, type: "t", reason: "r", evidence: "  " }])).toContainEqual(
      'exception for PR #1 is missing "evidence"'
    );
    expect(validateExceptions([{ pr: 1, type: "t", reason: "r", evidence: "e" }, { pr: 1, type: "t", reason: "r", evidence: "e" }]))
      .toContainEqual("duplicate exception for PR #1");
  });

  it("lib: #58 does not cover #580 and vice versa", () => {
    expect(changelogMentionsPr("release #580 shipped", 58)).toBe(false);
    expect(changelogMentionsPr("release #58 shipped", 58)).toBe(true);
  });
});

describe("REL-F06 — CLI strictness and malformed-input exit code 2", () => {
  it("negative: unknown argument exits 2", () => {
    const result = fixture().runVersionConsistency(["--bogus"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("malformed: unknown argument: --bogus");
  });

  it("negative: --root without value exits 2", () => {
    const result = fixture().run("check-version-consistency.mjs", ["--root"]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("malformed: --root requires a value");
  });

  it("negative: invalid JSON exits 2", () => {
    const result = fixture({ files: { "package.json": "{ not json" } }).runVersionConsistency();
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("malformed: package.json is not valid JSON");
  });

  it("negative: missing required file exits 2", () => {
    const result = fixture({ files: { "docs/CHANGELOG.md": null } }).runVersionConsistency();
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("malformed: docs/CHANGELOG.md not found");
  });

  it("positive: --root=<dir> form is supported", () => {
    const created = fixture();
    const result = created.run("check-version-consistency.mjs", [`--root=${created.root}`]);
    expect(result.status).toBe(0);
  });

  it("positive: --help exits 0", () => {
    const result = fixture().runVersionConsistency(["--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Exit codes:");
  });
});

describe("real repository sanity", () => {
  it("exception registry matches the real auditlog (no stale, evidence-backed entries)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const { CHANGELOG_COVERAGE_EXCEPTIONS } = await import(
      "../../scripts/release-management/lib/changelog-exceptions.mjs"
    );
    const root = process.cwd();
    const coverage = checkCoverage({
      changelogText: readFileSync(join(root, "docs", "CHANGELOG.md"), "utf8"),
      auditlogText: readFileSync(join(root, "docs", "AI_AUDITLOG.md"), "utf8"),
      exceptions: CHANGELOG_COVERAGE_EXCEPTIONS,
    });
    expect(validateExceptions(CHANGELOG_COVERAGE_EXCEPTIONS)).toEqual([]);
    expect(coverage.staleExceptions).toEqual([]);
    expect(coverage.excepted.map((entry) => entry.pr)).toEqual([4, 56, 67, 87]);
  });

  it("the CLI runs against the real repository without a malformed exit", () => {
    const result = fixture().run("check-version-consistency.mjs", []);
    expect(result.status === 0 || result.status === 1).toBe(true);
    expect(result.stdout).toMatch(/version consistency: (PASS|FAIL)/);
  });
});

describe("changelog parsing primitives", () => {
  it("ignores Unreleased sections and fenced code in release entries", () => {
    const entries = parseReleaseEntries(`# Changelog

2026-11-25 — A (PR #66)

\`\`\`
2026-01-01 — Not an entry (fenced)
\`\`\`

Unreleased — 2026-11-19

2026-11-22 — B (PR #10)
`);
    expect(entries.map((entry) => entry.title)).toEqual(["A (PR #66)", "B (PR #10)"]);
  });

  it("allows equal dates but reports newer-than-previous", () => {
    expect(checkReleaseOrdering([
      { date: "2026-11-25", line: 1, title: "a" },
      { date: "2026-11-25", line: 5, title: "b" },
      { date: "2026-11-20", line: 9, title: "c" },
    ])).toEqual([]);
    expect(checkReleaseOrdering([
      { date: "2026-11-20", line: 1, title: "a" },
      { date: "2026-11-25", line: 5, title: "b" },
    ])).toHaveLength(1);
  });

  it("detects auditlog PR records once and skips open/draft lines", () => {
    const records = detectAuditlogPrs([
      "PR [#4](https://example.test/4) merged",
      "PR [#4](https://example.test/4) again",
      "PR [#25](https://example.test/25) OPEN, not draft",
      "PR [#26](https://example.test/26) DRAFT",
    ].join("\n"));
    expect(records.map((record) => record.pr)).toEqual([4]);
  });
});
