#!/usr/bin/env node
// Read-only build-metadata verifier (JM-REL-01G, REL-F15).
//
// Reusable entry point for the build-identity contract:
//   - package.json is the single authoritative version source (strict SemVer)
//   - both package-lock.json version fields are synchronized
//   - Footer.tsx renders version · env · branch · commitSha in exactly this order
//   - buildInfo.ts provides the four Vite defines, development fallback, 7-char
//     SHA and a visible "dev" fallback (no substituted main/branch)
//   - optional: a hypothetical version is rendered against the real build
//     metadata functions and validated against the same contract
//
// Exit codes: 0 = pass, 1 = findings, 2 = malformed input (fail-closed).
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MalformedError } from "./lib/index-core.mjs";
import { isValidSemver } from "./lib/changelog.mjs";
import { inspectFooter } from "./lib/release-consistency.mjs";
import {
  BUILD_INFO_REL,
  inspectBuildInfoSource,
  runBuildInfo,
  parseIdentityText,
  renderIdentity,
} from "./lib/build-metadata.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const USAGE = `Usage: node scripts/release-management/check-build-metadata.mjs [--root <dir>] [--fixture] [--version <X.Y.Z>] [--env <label>] [--branch <name>] [--sha <7hex>]

Read-only build-metadata verifier:
  - package.json version (strict SemVer) is the single version source
  - package-lock.json version and packages[""].version are synchronized
  - Footer.tsx field order version · env · branch · commitSha
  - buildInfo.ts static contract + real buildInfo() execution (dynamic)
  - optional hypothetical release: renders "Version {v} · {env} · {branch} · {sha}"
    and validates it against the same contract

Options:
  --root <dir>    Repository root (default: repository containing this script; for fixtures).
  --fixture       Explicit fixture mode: missing/failed dynamic build metadata is tolerated as a
                  documented exception. Refused inside a git checkout (repository gates must block).
  --version <v>   Hypothetical release version to verify (no write, no bump).
  --env <label>   Environment label for the hypothetical footer (default: dynamic value).
  --branch <n>    Branch label for the hypothetical footer (default: dynamic value).
  --sha <7hex>    Short commit SHA for the hypothetical footer (default: dynamic value).
  --help          Show this help.

Exit codes:
  0  pass
  1  findings (version/lock/footer/buildInfo contract)
  2  malformed input (missing/unreadable file, invalid JSON, unknown argument)
`;

function parseArgs(argv) {
  const opts = { root: DEFAULT_ROOT, fixture: false, version: null, env: null, branch: null, sha: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--fixture") opts.fixture = true;
    else if (arg === "--root") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--root requires a value");
      opts.root = resolve(value);
    } else if (arg.startsWith("--root=")) opts.root = resolve(arg.slice("--root=".length));
    else if (arg === "--version") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--version requires a value");
      opts.version = value;
    } else if (arg === "--env") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--env requires a value");
      opts.env = value;
    } else if (arg === "--branch") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--branch requires a value");
      opts.branch = value;
    } else if (arg === "--sha") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--sha requires a value");
      opts.sha = value;
    } else throw new MalformedError(`unknown argument: ${arg}`);
  }
  return opts;
}

function readJson(root, relativePath) {
  const absolute = join(root, relativePath);
  if (!existsSync(absolute)) throw new MalformedError(`${relativePath} not found under ${root}`);
  try {
    return JSON.parse(readFileSync(absolute, "utf8"));
  } catch (error) {
    throw new MalformedError(`${relativePath} is not valid JSON: ${error.message}`);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }

  if (opts.fixture && existsSync(join(opts.root, ".git"))) {
    throw new MalformedError(
      "--fixture refused: git checkout detected (fixture exceptions are only allowed outside a checkout; repository gates must block on missing dynamic build metadata)"
    );
  }
  if (opts.fixture) console.log("mode: fixture (explicit exception for missing dynamic build metadata)");

  const pkg = readJson(opts.root, "package.json");
  const lock = readJson(opts.root, "package-lock.json");
  const footerPath = join(opts.root, "src", "components", "Footer.tsx");
  if (!existsSync(footerPath)) throw new MalformedError(`src/components/Footer.tsx not found under ${opts.root}`);
  const footerSource = readFileSync(footerPath, "utf8");
  const buildInfoPath = join(opts.root, BUILD_INFO_REL);
  const buildInfoSource = existsSync(buildInfoPath) ? readFileSync(buildInfoPath, "utf8") : "";

  const findings = [];
  const info = [];

  // --- version source ---
  const version = typeof pkg.version === "string" ? pkg.version : String(pkg.version);
  if (!isValidSemver(version)) {
    findings.push(`package.json version ${JSON.stringify(pkg.version)} is not strict SemVer`);
  } else {
    info.push(`package.json version: ${version}`);
  }

  // --- lock synchronization (both fields, independently) ---
  const packagesEntry = lock.packages && typeof lock.packages === "object" ? lock.packages[""] : undefined;
  const lockVersions = [
    ["package-lock.json \"version\"", lock.version],
    ["package-lock.json packages[\"\"].version", packagesEntry && packagesEntry.version],
  ];
  for (const [label, value] of lockVersions) {
    if (value === undefined) findings.push(`${label} is missing`);
    else if (String(value) !== version) findings.push(`${label} ${JSON.stringify(value)} does not match package.json ${JSON.stringify(version)}`);
  }
  if (findings.length === 0) info.push("package-lock.json: both version fields synchronized");

  // --- footer contract ---
  const footer = inspectFooter(footerSource);
  if (!footer.found) findings.push('Footer.tsx: <p className="footer-version"> paragraph not found');
  else {
    if (!footer.orderOk) findings.push(`Footer.tsx: footer field order is "${footer.actualOrder}", expected "version · env · branch · commitSha"`);
    findings.push(...footer.separatorProblems);
    if (footer.orderOk && footer.separatorProblems.length === 0) info.push("Footer.tsx: order version · env · branch · commitSha");
  }

  // --- buildInfo static contract ---
  if (buildInfoSource) {
    const staticCheck = inspectBuildInfoSource(buildInfoSource);
    findings.push(...staticCheck.findings);
    info.push(...staticCheck.info);
  } else if (opts.fixture) {
    info.push(`explicit fixture exception: ${BUILD_INFO_REL} absent (static/dynamic buildInfo checks skipped)`);
  } else {
    findings.push(`${BUILD_INFO_REL} not found — dynamic build-metadata verification is mandatory for repository gates`);
  }

  // --- dynamic buildInfo() ---
  const dynamic = runBuildInfo(opts.root);
  let dynamicDefinitions = null;
  if (dynamic.ok) {
    dynamicDefinitions = dynamic.definitions;
    try {
      if (JSON.parse(dynamic.definitions.__APP_VERSION__) !== version) {
        findings.push(`${BUILD_INFO_REL}: __APP_VERSION__ does not equal package.json version`);
      }
      if (JSON.parse(dynamic.definitions.__APP_ENV__) !== "development") {
        findings.push(`${BUILD_INFO_REL}: environment fallback is not "development" without VERCEL_ENV`);
      }
      const sha = JSON.parse(dynamic.definitions.__APP_COMMIT_SHA__);
      if (!/^([0-9a-f]{7}|dev)$/.test(sha)) findings.push(`${BUILD_INFO_REL}: commit SHA ${JSON.stringify(sha)} is not 7 hex chars or "dev"`);
      if (String(JSON.parse(dynamic.definitions.__APP_BRANCH__)).length === 0) findings.push(`${BUILD_INFO_REL}: branch is empty`);
      info.push(`dynamic buildInfo(): version ${version}, env ${JSON.parse(dynamic.definitions.__APP_ENV__)}, sha ${sha}`);
    } catch (error) {
      findings.push(`${BUILD_INFO_REL}: dynamic defines are not JSON-stringified (${error.message})`);
    }
  } else if (opts.fixture) {
    info.push(`explicit fixture exception: ${dynamic.reason}`);
  } else {
    findings.push(`dynamic build-metadata verification failed: ${dynamic.reason}`);
  }

  // --- hypothetical release against the real build metadata ---
  if (opts.version !== null) {
    if (!isValidSemver(opts.version)) {
      findings.push(`--version ${JSON.stringify(opts.version)} is not strict SemVer`);
    } else {
      const env = opts.env ?? (dynamicDefinitions ? JSON.parse(dynamicDefinitions.__APP_ENV__) : null);
      const branch = opts.branch ?? (dynamicDefinitions ? JSON.parse(dynamicDefinitions.__APP_BRANCH__) : null);
      const sha = opts.sha ?? (dynamicDefinitions ? JSON.parse(dynamicDefinitions.__APP_COMMIT_SHA__) : null);
      if (!env || !branch || !sha) {
        throw new MalformedError(
          "hypothetical footer needs --env, --branch and --sha when dynamic build metadata is unavailable"
        );
      }
      const rendered = renderIdentity({ version: opts.version, env, branch, commitSha: sha });
      const identity = parseIdentityText(rendered);
      if (!identity.ok) findings.push(`hypothetical footer rejected: ${identity.reason}`);
      else info.push(`hypothetical footer: "${rendered}"`);

      if (dynamicDefinitions && JSON.parse(dynamicDefinitions.__APP_VERSION__) !== version) {
        findings.push("hypothetical footer would use a version that differs from package.json (bump not applied)");
      }
    }
  }

  if (findings.length === 0) {
    console.log("build metadata: PASS");
    for (const line of info) console.log(`  - ${line}`);
    return 0;
  }
  console.log(`build metadata: FAIL — ${findings.length} finding(s)`);
  for (const line of findings) console.log(`  - ${line}`);
  for (const line of info) console.log(`  + ${line}`);
  return 1;
}

try {
  process.exit(main());
} catch (error) {
  if (error instanceof MalformedError) {
    console.error(`malformed: ${error.message}`);
    process.exit(2);
  }
  console.error(`error: ${error && error.stack ? error.stack : error}`);
  process.exit(2);
}
