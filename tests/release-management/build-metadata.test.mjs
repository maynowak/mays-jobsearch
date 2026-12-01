// JM-REL-01E — Build metadata verification.
//
// Read-only: filesystem reads plus a child Node process that executes the real
// buildInfo.ts (Node type stripping, no extra dependency, no product change).
// No network, no filesystem mutation beyond a throw-away non-git directory.
//
// Verified:
//   - package.json version is strict SemVer and still 2.2.0 (no bump)
//   - both package-lock.json version fields match independently
//   - Footer.tsx renders version · env · branch · commitSha in exactly this order
//   - buildInfo() provides the four build-time defines, truncates the Git SHA to
//     7 characters and keeps the visible "dev" fallback when Git is unavailable
import { afterEach, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { inspectFooter } from "../../scripts/release-management/lib/release-consistency.mjs";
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

  it("version stays 2.2.0 (build metadata review, no bump)", () => {
    expect(pkg.version).toBe("2.2.0");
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
