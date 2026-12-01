// JM-REL-01E — Build metadata verification.
//
// Read-only: filesystem reads plus a child Node process that executes the real
// buildInfo.ts (Node type stripping, no extra dependency, no product change).
// No network, no filesystem mutation beyond a throw-away non-git directory.
//
// Verified:
//   - package.json is the only version source (no pinned version in the tests)
//   - both package-lock.json version fields match independently
//   - Footer.tsx renders version · env · branch · commitSha in exactly this order
//   - buildInfo() provides the four build-time defines, truncates the Git SHA to
//     7 characters and keeps the visible "dev" fallback when Git is unavailable
import { afterEach, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { inspectFooter } from "../../scripts/release-management/lib/release-consistency.mjs";
import { createFixture, fixtureBuildInfo, FIXTURE_VERSION } from "./fixture-root.mjs";
import { isValidSemver } from "../../scripts/release-management/lib/changelog.mjs";

const ROOT = process.cwd();
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const lock = JSON.parse(readFileSync(join(ROOT, "package-lock.json"), "utf8"));
const footerSource = readFileSync(join(ROOT, "src", "components", "Footer.tsx"), "utf8");
const BUILD_INFO_URL = pathToFileURL(join(ROOT, "buildInfo.ts")).href;

const ENV_KEYS = ["VERCEL_ENV", "VERCEL_GIT_COMMIT_SHA", "VERCEL_GIT_COMMIT_REF"];
const tempDirs = [];

afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop(), { recursive: true, force: true });
});

function runBuildInfo({ env = {}, cwd = ROOT } = {}) {
  const childEnv = { ...process.env, ...env };
  for (const key of ENV_KEYS) {
    if (!(key in env)) delete childEnv[key];
  }
  const script = `import(${JSON.stringify(BUILD_INFO_URL)}).then((m) => console.log(JSON.stringify(m.buildInfo())))`;
  const child = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "-e", script], {
    cwd,
    encoding: "utf8",
    env: childEnv,
  });
  expect(child.status, child.stderr).toBe(0);
  return JSON.parse(child.stdout.trim());
}

function git(args) {
  const child = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  return child.stdout.trim();
}

describe("JM-REL-01E: version single source", () => {
  it("package.json version is strict SemVer", () => {
    expect(isValidSemver(pkg.version)).toBe(true);
  });

  it("buildInfo.ts does not duplicate the version (no second source)", () => {
    const buildInfoSource = readFileSync(join(ROOT, "buildInfo.ts"), "utf8");
    expect(buildInfoSource).not.toMatch(/\b\d+\.\d+\.\d+\b/);
  });

  it("package-lock.json root version equals package.json", () => {
    expect(lock.version).toBe(pkg.version);
  });

  it("package-lock.json packages[\"\"].version equals package.json", () => {
    expect(lock.packages?.[""]?.version).toBe(pkg.version);
  });
});

describe("JM-REL-01E: Footer renders the exact four-part build identity", () => {
  it("field order is version · env · branch · commitSha", () => {
    const footer = inspectFooter(footerSource);
    expect(footer.found).toBe(true);
    expect(footer.roles).toEqual(["label", "version", "env", "branch", "commitSha"]);
    expect(footer.orderOk).toBe(true);
    expect(footer.separatorProblems).toEqual([]);
  });

  it("the identity paragraph keeps the footer-version class and the footer shell", () => {
    expect(footerSource).toContain('<footer className="footer">');
    expect(footerSource).toContain('<p className="footer-version">');
  });

  it("exactly four identity expressions are rendered (no extra field)", () => {
    const footer = inspectFooter(footerSource);
    expect(footer.roles.filter((role) => role !== "label")).toHaveLength(4);
  });

  it("the i18n label prefix is preserved", () => {
    expect(footerSource).toContain('{t("footer.version")}');
  });
});

describe("JM-REL-01E: buildInfo() environment metadata", () => {
  it("falls back to the visible 'development' label when VERCEL_ENV is absent", () => {
    expect(JSON.parse(runBuildInfo().__APP_ENV__)).toBe("development");
  });

  it("uses VERCEL_ENV=preview / production verbatim", () => {
    expect(JSON.parse(runBuildInfo({ env: { VERCEL_ENV: "preview" } }).__APP_ENV__)).toBe("preview");
    expect(JSON.parse(runBuildInfo({ env: { VERCEL_ENV: "production" } }).__APP_ENV__)).toBe("production");
  });

  it("version define comes from package.json (no second version source)", () => {
    expect(JSON.parse(runBuildInfo().__APP_VERSION__)).toBe(pkg.version);
  });
});

describe("JM-REL-01E: buildInfo() Git identity", () => {
  it("truncates VERCEL_GIT_COMMIT_SHA to 7 characters", () => {
    const sha = "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678";
    expect(JSON.parse(runBuildInfo({ env: { VERCEL_GIT_COMMIT_SHA: sha } }).__APP_COMMIT_SHA__)).toBe("a1b2c3d");
  });

  it("prefers VERCEL_GIT_COMMIT_REF for the branch", () => {
    const branch = "feature/jm-release-management-01";
    expect(JSON.parse(runBuildInfo({ env: { VERCEL_GIT_COMMIT_REF: branch } }).__APP_BRANCH__)).toBe(branch);
  });

  it("uses the local 7-char Git SHA and branch when Vercel variables are absent", () => {
    const definitions = runBuildInfo();
    expect(JSON.parse(definitions.__APP_COMMIT_SHA__)).toMatch(/^[0-9a-f]{7}$/);
    expect(JSON.parse(definitions.__APP_COMMIT_SHA__)).toBe(git(["rev-parse", "--short=7", "HEAD"]));
    expect(JSON.parse(definitions.__APP_BRANCH__)).toBe(git(["rev-parse", "--abbrev-ref", "HEAD"]));
  });

  it("keeps the visible 'dev' fallback when Git is unavailable (never substitutes main)", () => {
    const nonGitDir = mkdtempSync(join(tmpdir(), "jm-rel-nogit-"));
    tempDirs.push(nonGitDir);
    const definitions = runBuildInfo({ cwd: nonGitDir });
    expect(JSON.parse(definitions.__APP_COMMIT_SHA__)).toBe("dev");
    expect(JSON.parse(definitions.__APP_BRANCH__)).toBe("dev");
    expect(JSON.parse(definitions.__APP_BRANCH__)).not.toBe("main");
  });

  it("emits JSON-stringified define values", () => {
    for (const value of Object.values(runBuildInfo())) {
      expect(() => JSON.parse(value)).not.toThrow();
    }
  });
});

const FIXTURE_BUILD_INFO = fixtureBuildInfo();

describe("JM-REL-01G: reusable build-metadata CLI entry point (REL-F15)", () => {
  const CLI = join(ROOT, "scripts", "release-management", "check-build-metadata.mjs");
  const runCli = (created, args = []) => created.run("check-build-metadata.mjs", ["--root", created.root, "--fixture", ...args]);
  const runRaw = (created, args = []) => created.run("check-build-metadata.mjs", ["--root", created.root, ...args]);

  it("verifies the real repository including the dynamic buildInfo() run", () => {
    const result = spawnSync(process.execPath, [CLI], { cwd: ROOT, encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("build metadata: PASS");
    expect(result.stdout).toContain("Footer.tsx: order version · env · branch · commitSha");
    expect(result.stdout).toContain("dynamic buildInfo()");
  });

  it("renders a hypothetical release against the actual contract", () => {
    const result = spawnSync(
      process.execPath,
      [CLI, "--version", "9.9.9", "--env", "preview", "--branch", "feature/x", "--sha", "abc1234"],
      { cwd: ROOT, encoding: "utf8" }
    );
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('hypothetical footer: "Version 9.9.9 · preview · feature/x · abc1234"');
  });

  it("rejects a hypothetical version that is not strict SemVer", () => {
    const result = spawnSync(process.execPath, [CLI, "--version", "9.9", "--env", "preview", "--branch", "x", "--sha", "abc1234"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("is not strict SemVer");
  });

  it("fixture: verifies package, lock, footer and dynamic buildInfo", () => {
    const created = createFixture({ files: { "buildInfo.ts": FIXTURE_BUILD_INFO } });
    try {
      const result = runCli(created);
      expect(result.status, result.stdout + result.stderr).toBe(0);
      expect(result.stdout).toContain(`package.json version: ${FIXTURE_VERSION}`);
      expect(result.stdout).toContain("package-lock.json: both version fields synchronized");
      expect(result.stdout).toContain(`dynamic buildInfo(): version ${FIXTURE_VERSION}`);
    } finally {
      created.cleanup();
    }
  });

  it("fixture: reports lock drift as finding", () => {
    const created = createFixture({ files: { "package-lock.json": JSON.stringify({ name: "x", version: "9.9.9", packages: { "": { version: FIXTURE_VERSION } } }) } });
    try {
      const result = runCli(created);
      expect(result.status).toBe(1);
      expect(result.stdout).toContain('package-lock.json "version" "9.9.9" does not match');
    } finally {
      created.cleanup();
    }
  });

  it("fixture: reports a broken footer order as finding", () => {
    const created = createFixture({ footer: '<p className="footer-version">{t("footer.version")} {version} · {env} · {commitSha} · {branch}</p>' });
    try {
      const result = runCli(created);
      expect(result.status).toBe(1);
      expect(result.stdout).toContain('footer field order is "version · env · commitSha · branch"');
    } finally {
      created.cleanup();
    }
  });

  it("fixture: detects a hardcoded version literal in buildInfo.ts", () => {
    const created = createFixture({
      files: { "buildInfo.ts": FIXTURE_BUILD_INFO.replace('String(pkg.version)', '"1.0.0"') },
    });
    try {
      const result = runCli(created);
      expect(result.status).toBe(1);
      expect(result.stdout).toContain("hardcoded version literal found");
    } finally {
      created.cleanup();
    }
  });

  it("fixture: without buildInfo.ts the exception is explicit and allowed only with --fixture", () => {
    const created = createFixture();
    try {
      const result = runCli(created);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("explicit fixture exception");
      expect(result.stdout).toContain("mode: fixture");
    } finally {
      created.cleanup();
    }
  });

  it("repository gate: missing buildInfo.ts blocks when no fixture exception is declared", () => {
    const created = createFixture();
    try {
      const result = runRaw(created);
      expect(result.status).toBe(1);
      expect(result.stdout).toContain("dynamic build-metadata verification is mandatory for repository gates");
    } finally {
      created.cleanup();
    }
  });

  it("repository gate: a failing dynamic buildInfo() blocks without a fixture exception", () => {
    const throwingSource = FIXTURE_BUILD_INFO.replace(
      "export function buildInfo() {",
      "export function buildInfo() {\n  throw new Error('boom');"
    );
    const created = createFixture({ files: { "buildInfo.ts": throwingSource } });
    try {
      const blocked = runRaw(created);
      expect(blocked.status).toBe(1);
      expect(blocked.stdout).toContain("dynamic build-metadata verification failed");

      const allowed = runCli(created);
      expect(allowed.status).toBe(0);
      expect(allowed.stdout).toContain("explicit fixture exception");
    } finally {
      created.cleanup();
    }
  });

  it("refuses --fixture inside a git checkout", () => {
    const created = createFixture({ files: { "buildInfo.ts": FIXTURE_BUILD_INFO } });
    try {
      mkdirSync(join(created.root, ".git"));
      const result = runCli(created);
      expect(result.status).toBe(2);
      expect(result.stderr).toContain("--fixture refused: git checkout detected");
    } finally {
      created.cleanup();
    }
  });

  it("unknown argument exits 2", () => {
    const created = createFixture();
    try {
      const result = runCli(created, ["--bogus"]);
      expect(result.status).toBe(2);
      expect(result.stderr).toContain("unknown argument: --bogus");
    } finally {
      created.cleanup();
    }
  });
});
