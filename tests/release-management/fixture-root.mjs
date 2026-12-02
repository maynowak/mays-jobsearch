// Fixture helper for the release-management CLI regression suites.
//
// Builds a throw-away repository root (package.json, package-lock.json,
// src/components/Footer.tsx, docs/CHANGELOG.md, docs/AI_AUDITLOG.md and the
// report index) so the validators can be exercised against deliberately valid
// and deliberately invalid inputs. Nothing here touches the real repository.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(HERE, "..", "..");
export const SCRIPTS_DIR = join(REPO_ROOT, "scripts", "release-management");

export const DEFAULT_CHANGELOG = `# Changelog

2026-11-25 — Consolidation (PR #66)

- Entry.

2026-11-22 — Previous release (PR #10)

- Entry.
`;

export const DEFAULT_AUDITLOG = `# AI Auditlog

2026-11-25 — Consolidation
- Merge: PR [#66](https://github.com/maynowak/mays-jobsearch/pull/66) \`MERGED\` am \`2026-11-25T10:00:00Z\`.
`;

// Mirrors the rendered build-identity paragraph of src/components/Footer.tsx.
export function footerSource({
  order = ["version", "env", "branch", "commitSha"],
  separator = " · ",
  label = 't("footer.version")',
} = {}) {
  const expression = {
    version: "{version}",
    env: "{env}",
    branch: "{branch}",
    commitSha: "{commitSha}",
  };
  return `export default function Footer() {
  return (
    <footer className="footer">
      <p className="footer-version">
        {${label}} ${order.map((role) => expression[role]).join(separator)}
      </p>
    </footer>
  );
}
`;
}

// Symbolic fixture version: reusable suites must never pin the repository's
// real version (REL-F13).
export const FIXTURE_VERSION = "1.0.0";
export const FIXTURE_NEXT_PATCH = "1.0.1";

// Faithful minimal buildInfo.ts for fixtures: satisfies the static contract and
// executes dynamically (no git call, deterministic VERCEL_* handling).
export function fixtureBuildInfo() {
  return `import { readFileSync } from "node:fs";
export function buildInfo() {
  const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
  const appVersion = String(pkg.version);
  const appEnv = process.env.VERCEL_ENV ?? "development";
  const vercelSha = process.env.VERCEL_GIT_COMMIT_SHA ?? null;
  const vercelRef = process.env.VERCEL_GIT_COMMIT_REF ?? null;
  const commitSha = (vercelSha ?? "dev").slice(0, 7);
  const branch = vercelRef ?? "dev";
  return {
    __APP_VERSION__: JSON.stringify(appVersion),
    __APP_ENV__: JSON.stringify(appEnv),
    __APP_COMMIT_SHA__: JSON.stringify(commitSha),
    __APP_BRANCH__: JSON.stringify(branch),
  };
}`;
}

export function defaultPackageJson(version = FIXTURE_VERSION) {
  return { name: "fixture", private: true, version };
}

export function defaultPackageLock(version = FIXTURE_VERSION) {
  return {
    name: "fixture",
    version,
    lockfileVersion: 3,
    packages: { "": { name: "fixture", version } },
  };
}

export function createFixture(overrides = {}) {
  const root = mkdtempSync(join(tmpdir(), "jm-rel-fixture-"));
  const files = {
    "package.json": JSON.stringify(overrides.packageJson ?? defaultPackageJson(), null, 2) + "\n",
    "package-lock.json": JSON.stringify(overrides.packageLock ?? defaultPackageLock(), null, 2) + "\n",
    "src/components/Footer.tsx": overrides.footer ?? footerSource(),
    "docs/CHANGELOG.md": overrides.changelog ?? DEFAULT_CHANGELOG,
    "docs/AI_AUDITLOG.md": overrides.auditlog ?? DEFAULT_AUDITLOG,
    "docs/release-management/REPORT_INDEX.json": overrides.reportIndex ?? '{ "schemaVersion": 2 }\n',
    ...(overrides.files || {}),
  };

  for (const [relativePath, content] of Object.entries(files)) {
    if (content === null) continue; // explicit "file must not exist"
    const absolute = join(root, relativePath);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, content, "utf8");
  }

  return {
    root,
    cleanup() {
      rmSync(root, { recursive: true, force: true });
    },
    run(script, args = []) {
      const result = spawnSync(process.execPath, [join(SCRIPTS_DIR, script), ...args], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      return { status: result.status, stdout: result.stdout || "", stderr: result.stderr || "" };
    },
    runVersionConsistency(args = []) {
      return this.run("check-version-consistency.mjs", ["--root", root, ...args]);
    },
    runReleaseReadiness(args = []) {
      return this.run("check-release-readiness.mjs", ["--root", root, ...args]);
    },
  };
}
