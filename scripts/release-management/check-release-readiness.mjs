#!/usr/bin/env node
// Release readiness dry-run (JM-REL-01D/F, hardened in JM-REL-01E).
//
// Read-only: no filesystem mutation, no network, no deploy, no push, no tag.
// A proposed version is NOT an approved release.
//
// The gate reuses lib/release-consistency.mjs — the same rules as
// check-version-consistency.mjs — and lib/release-ledger.mjs — the same schema
// and commit-binding contract as prepare-release.mjs — so a readiness PASS can
// only be printed when every consistency and ledger finding is resolved. There
// is no unconditional PASS path.
//
// Ledger schema/commit-binding findings are reported as blocking findings
// (exit 1), including malformed ledger JSON. Other malformed inputs exit 2.
//
// Exit codes: 0 = PASS, 1 = FAIL (blocking findings, including ledger findings), 2 = malformed input.
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MalformedError } from "./lib/index-core.mjs";
import {
  collectConsistencyFindings,
  classifyPendingImpact,
  REPORT_INDEX_REL,
} from "./lib/release-consistency.mjs";
import { collectLedgerFindings } from "./lib/release-ledger.mjs";
import { bumpVersion, parseSemver } from "./lib/changelog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const USAGE = `Usage: node scripts/release-management/check-release-readiness.mjs [--root <dir>]

Release readiness dry-run (read-only):
  - current version and strict SemVer validity
  - package.json / package-lock.json consistency (both lock version fields)
  - Footer build identity order (version · env · branch · commitSha)
  - changelog ordering and auditlog PR coverage (with explicit exceptions)
  - report index presence
  - release ledger schema, record consistency and source/release commit bindings
  - release impact classification; UNCLASSIFIED blocks (never silently NONE)

Options:
  --root <dir>  Repository root (default: repository containing this script; for tests).
  --help        Show this help.

Exit codes:
  0  PASS (no blocking findings, report index present)
  1  FAIL (blocking findings reported above; ledger schema/commit findings included)
  2  MALFORMED (missing/unreadable non-ledger input, invalid non-ledger JSON, unknown argument)

A proposed version is NOT an approved release. No deploy, push, tag or merge.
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

  const { findings, info, details } = collectConsistencyFindings(opts.root);
  const { pkgVersion } = details;
  const reportIndexExists = existsSync(join(opts.root, REPORT_INDEX_REL));
  const ledgerResult = collectLedgerFindings(opts.root);

  // Impact is derived from pending Unreleased text only; historical appendix
  // sections never influence the proposal.
  const impact = classifyPendingImpact(details.changelog);
  const proposedNext = parseSemver(pkgVersion) ? bumpVersion(pkgVersion, impact.category) : null;

  const lines = [];
  lines.push(`current version: ${pkgVersion}`);
  lines.push(`release impact: ${impact.category} — ${impact.reason}`);
  const noProposalReason = !parseSemver(pkgVersion)
    ? "current version is not strict SemVer"
    : impact.category === "UNCLASSIFIED"
      ? "impact UNCLASSIFIED — explicit classification required"
      : "no proposal";
  lines.push(
    proposedNext === null
      ? `proposed next version: none (${noProposalReason})`
      : `proposed next version: ${proposedNext} (proposal only, never an approved release)`
  );
  lines.push(`report index: ${reportIndexExists ? `${REPORT_INDEX_REL} present` : `${REPORT_INDEX_REL} MISSING`}`);
  lines.push(`ledger integrity: ${ledgerResult.findings.length === 0 ? "PASS" : `${ledgerResult.findings.length} finding(s)`}`);
  lines.push(`consistency: ${findings.length} finding(s)`);

  const blocking = [...findings, ...ledgerResult.findings];
  if (!reportIndexExists) blocking.push(`report index missing: ${REPORT_INDEX_REL}`);
  // REL-F14: an unknown pending impact must block, never degrade to NONE.
  if (impact.category === "UNCLASSIFIED") {
    blocking.push(
      "release impact UNCLASSIFIED — pending changes require an explicit PR classification (see docs/release-management/RELEASES.md)"
    );
  }

  if (blocking.length === 0) {
    console.log("release readiness: PASS");
    for (const line of lines) console.log(`  ${line}`);
    for (const line of info) console.log(`  + ${line}`);
    return 0;
  }

  console.log(`release readiness: FAIL — ${blocking.length} blocking finding(s)`);
  for (const line of lines) console.log(`  ${line}`);
  for (const line of blocking) console.log(`  - ${line}`);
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
