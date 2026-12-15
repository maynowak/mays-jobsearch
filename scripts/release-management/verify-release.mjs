#!/usr/bin/env node
// Unified read-only release verification (JM-REL-01H).
//
// Orchestrates the existing validators as child processes — no validation logic
// is duplicated here. Every step is read-only; nothing is written, no network.
//
// Steps: version consistency, build metadata, release readiness, report index
// (drift check), reference integrity.
//
// Exit codes: 0 = all steps pass, 1 = at least one step failed, 2 = malformed argument.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { MalformedError } from "./lib/index-core.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const STEPS = [
  { label: "version consistency", script: "check-version-consistency.mjs", fixtureFlag: false },
  { label: "build metadata", script: "check-build-metadata.mjs", fixtureFlag: true },
  { label: "release readiness", script: "check-release-readiness.mjs", fixtureFlag: false },
  { label: "report index", script: "build-report-index.mjs", fixtureFlag: false },
  { label: "reference integrity", script: "check-reference-integrity.mjs", fixtureFlag: false },
  { label: "seo build artifacts", script: "../seo/validate-build-artifacts.mjs", fixtureFlag: false },
];

const USAGE = `Usage: node scripts/release-management/verify-release.mjs [--root <dir>] [--fixture] [--help]

Unified read-only release verification (spawns the existing validators):
  - version consistency (strict SemVer, both lock fields, footer order, changelog ordering/coverage)
  - build metadata (package/lock/footer/buildInfo static + dynamic)
  - release readiness (impact classification, blocking findings, report index presence, ledger schema and commit bindings)
  - report index (read-only drift check)
  - reference and link integrity

Options:
  --root <dir>  Repository root (default: repository containing this script; for fixtures).
  --fixture     Explicit fixture mode, forwarded only to the build-metadata step.
  --help        Show this help.

Exit codes:
  0  all steps pass
  1  at least one step failed or is blocked
  2  malformed argument
`;

function parseArgs(argv) {
  const opts = { root: DEFAULT_ROOT, fixture: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--fixture") opts.fixture = true;
    else if (arg === "--root") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--root requires a value");
      opts.root = resolve(value);
    } else if (arg.startsWith("--root=")) opts.root = resolve(arg.slice("--root=".length));
    else throw new MalformedError(`unknown argument: ${arg}`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }

  console.log(`release verify (read-only) — root: ${opts.root}${opts.fixture ? " (fixture mode)" : ""}`);
  const results = [];
  for (const step of STEPS) {
    const args = [join(HERE, step.script), "--root", opts.root];
    if (opts.fixture && step.fixtureFlag) args.push("--fixture");
    const child = spawnSync(process.execPath, args, { cwd: opts.root, encoding: "utf8" });
    const output = `${child.stdout || ""}${child.stderr || ""}`.trim();
    results.push({ label: step.label, status: child.status ?? 1, output });
    const verdict = child.status === 0 ? "PASS" : "FAIL";
    console.log(`  ${verdict}  ${step.label} (exit ${child.status})`);
    if (child.status !== 0) {
      for (const line of output.split("\n").slice(0, 12)) console.log(`         ${line}`);
    }
  }

  const failed = results.filter((result) => result.status !== 0);
  console.log(
    failed.length === 0
      ? `PASS — release verification: ${results.length}/${results.length} steps green`
      : `FAIL — release verification: ${results.length - failed.length}/${results.length} steps green (${failed.map((result) => result.label).join(", ")})`
  );
  return failed.length === 0 ? 0 : 1;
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
