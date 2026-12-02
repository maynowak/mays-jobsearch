#!/usr/bin/env node
// Version & changelog consistency validator (JM-REL-01D, hardened in JM-REL-01E).
//
// Read-only frontend over lib/release-consistency.mjs (single validation
// routine shared with check-release-readiness.mjs).
//
// Exit codes: 0 = pass, 1 = findings, 2 = malformed input (fail-closed).
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MalformedError } from "./lib/index-core.mjs";
import { collectConsistencyFindings } from "./lib/release-consistency.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const USAGE = `Usage: node scripts/release-management/check-version-consistency.mjs [--root <dir>]

Version and changelog consistency validator (read-only):
  - package.json version must be strict SemVer (X.Y.Z)
  - package-lock.json version and packages[""].version are validated independently
  - Footer.tsx must render version · env · branch · commitSha in exactly this order
  - changelog release entries must be newest-first
  - auditlog PR merge records must be covered by the changelog or an explicit,
    evidence-backed exception (lib/changelog-exceptions.mjs)

Options:
  --root <dir>  Repository root (default: repository containing this script; for tests).
  --help        Show this help.

Exit codes:
  0  pass
  1  findings (ordering, SemVer, lock, footer, coverage)
  2  malformed input (missing/unreadable file, invalid JSON, unknown argument)
`;

function parseArgs(argv) {
  const opts = { root: DEFAULT_ROOT, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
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

  const { findings, info } = collectConsistencyFindings(opts.root);

  if (findings.length === 0) {
    console.log("version consistency: PASS");
    for (const line of info) console.log(`  - ${line}`);
    return 0;
  }
  console.log(`version consistency: FAIL — ${findings.length} finding(s)`);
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
