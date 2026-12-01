// Build-metadata verification primitives (JM-REL-01G, REL-F15).
//
// Reusable entry point for the build-identity contract. Consumed by:
//   - scripts/release-management/check-build-metadata.mjs (read-only CLI)
//   - scripts/release-management/prepare-release.mjs (hypothetical release check)
//   - tests/release-management/build-metadata.test.mjs
//
// Read-only: files plus one optional child Node process that executes the real
// buildInfo.ts. Never writes, never calls git.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { isValidSemver } from "./changelog.mjs";

export const BUILD_INFO_REL = "buildInfo.ts";
export const APP_DEFINES = Object.freeze([
  "__APP_VERSION__",
  "__APP_ENV__",
  "__APP_COMMIT_SHA__",
  "__APP_BRANCH__",
]);

// A literal "1.2.3" inside buildInfo.ts would be a second version source.
const SEMVER_LITERAL = /\b\d+\.\d+\.\d+\b/;

// Static contract of buildInfo.ts: the four defines, the visible development
// fallback, the 7-character SHA truncation, the Vercel precedence and the fact
// that the version is read from package.json instead of being duplicated.
export function inspectBuildInfoSource(source) {
  const findings = [];
  if (!source) {
    return { findings: [`${BUILD_INFO_REL} not found`], info: [] };
  }
  for (const define of APP_DEFINES) {
    if (!source.includes(define)) findings.push(`${BUILD_INFO_REL}: define ${define} missing`);
  }
  if (!/VERCEL_ENV\s*\?\?\s*"development"/.test(source)) {
    findings.push(`${BUILD_INFO_REL}: VERCEL_ENV fallback "development" missing`);
  }
  if (!/slice\(\s*0\s*,\s*7\s*\)/.test(source)) {
    findings.push(`${BUILD_INFO_REL}: 7-character SHA truncation (.slice(0, 7)) missing`);
  }
  if (!/VERCEL_GIT_COMMIT_SHA/.test(source) || !/VERCEL_GIT_COMMIT_REF/.test(source)) {
    findings.push(`${BUILD_INFO_REL}: Vercel SHA/ref precedence missing`);
  }
  if ((source.match(/"dev"/g) || []).length < 2) {
    findings.push(`${BUILD_INFO_REL}: visible "dev" fallback for SHA and branch missing`);
  }
  if (!/\.\/package\.json/.test(source)) {
    findings.push(`${BUILD_INFO_REL}: version is not read from ./package.json`);
  }
  if (SEMVER_LITERAL.test(source)) {
    findings.push(`${BUILD_INFO_REL}: hardcoded version literal found (package.json must remain the only source)`);
  }
  return { findings, info: ["buildInfo.ts: static contract ok"] };
}

// Executes the real buildInfo() in a child Node process (type stripping where
// available). VERCEL_* variables are removed so the result is deterministic.
export function runBuildInfo(root) {
  const entry = join(root, BUILD_INFO_REL);
  if (!existsSync(entry)) {
    return { ok: false, reason: `${BUILD_INFO_REL} not found (dynamic check skipped)` };
  }
  const url = pathToFileURL(entry).href;
  const script = `import(${JSON.stringify(url)}).then((m) => console.log(JSON.stringify(m.buildInfo())))`;
  const env = { ...process.env };
  for (const key of ["VERCEL_ENV", "VERCEL_GIT_COMMIT_SHA", "VERCEL_GIT_COMMIT_REF"]) delete env[key];

  const attempts = [["--experimental-strip-types", "--no-warnings"], ["--no-warnings"]];
  let lastError = "";
  for (const flags of attempts) {
    const child = spawnSync(process.execPath, [...flags, "-e", script], { cwd: root, encoding: "utf8", env });
    if (child.status === 0) {
      try {
        return { ok: true, definitions: JSON.parse(String(child.stdout).trim()) };
      } catch (error) {
        lastError = `unparseable buildInfo() output: ${error.message}`;
        continue;
      }
    }
    lastError = String(child.stderr || "").trim().split("\n")[0] || `exit ${child.status}`;
  }
  return { ok: false, reason: `dynamic buildInfo() unavailable: ${lastError}` };
}

// Validates the rendered build-identity string against the footer contract.
export function parseIdentityText(text) {
  const match = String(text).trim().match(/^Version (\S+) · (\S+) · (\S+) · (\S+)$/);
  if (!match) return { ok: false, reason: `expected "Version {version} · {env} · {branch} · {sha}", got ${JSON.stringify(text)}` };
  const [, version, env, branch, commitSha] = match;
  const problems = [];
  if (!isValidSemver(version)) problems.push(`version ${JSON.stringify(version)} is not strict SemVer`);
  if (!/^(.{1,64})$/.test(env)) problems.push("environment label is empty or too long");
  if (!/^(.{1,200})$/.test(branch)) problems.push("branch label is empty or too long");
  // "dev" is the documented visible fallback when no Git SHA is available
  // (buildInfo.ts), never a substituted branch/commit.
  if (!/^([0-9a-f]{7}|dev)$/.test(commitSha)) {
    problems.push(`commitSha ${JSON.stringify(commitSha)} is neither a 7-character hex SHA nor the visible "dev" fallback`);
  }
  if (problems.length) return { ok: false, reason: problems.join("; ") };
  return { ok: true, fields: { version, env, branch, commitSha } };
}

export function renderIdentity({ version, env, branch, commitSha }) {
  return `Version ${version} · ${env} · ${branch} · ${commitSha}`;
}
