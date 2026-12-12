#!/usr/bin/env node
// Report index generator / drift detector.
//
// Default mode is READ-ONLY: builds the current index in memory, compares it
// against docs/release-management/REPORT_INDEX.json and reports drift.
// Writing requires the explicit --write flag. Exit codes: 0 = in sync / written
// without regressions, 1 = drift or regressions detected, 2 = malformed input
// (fail-closed; nothing is written).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MalformedError, parseIndexJson, buildIndex, compareIndex, renderMarkdown,
  stableStringify, loadBaselineOverride, INDEX_JSON, INDEX_MD,
  SCHEMA_VERSION, diffIndex, stripMergeDependent,
  SHA_EVIDENCE_FILE, shaEvidenceHash, loadShaEvidence,
} from "./lib/index-core.mjs";
import { BASELINE_01A, ACCOUNTED_REPORTS, ACCOUNTED_REPORTS_POST_01A, POST_01A_SHA_TOKENS } from "./lib/baseline-01a.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const USAGE = `Usage: node scripts/release-management/build-report-index.mjs [--root <dir>] [--write]

Builds the deterministic report index from docs/reports/**, docs/AI_AUDITLOG.md,
git history and the documentation link scan.

Options:
  --write        Explicit write mode: update REPORT_INDEX.json and REPORT_INDEX.md.
                 Without this flag the filesystem is never modified (read-only drift check).
  --accept-evidence <reason>
                 Deliberately accept a changed SHA evidence snapshot. Requires a non-empty
                 review reason; without it a hash mismatch fails closed.
  --root <dir>   Repository root (default: repository containing this script; mainly for tests).
  --baseline <f> JSON file with {"baseline": ..., "accounted": ...} overriding the 01A
                 baseline (tests / alternate roots only).
  --help         Show this help.

Exit codes:
  0  index in sync (or written, no regressions)
  1  drift detected / validation regressions present
  2  malformed input or internal error (fail-closed, nothing written)
`;

export function parseArgs(argv) {
  const opts = { root: DEFAULT_ROOT, write: false, help: false, baselineFile: null, acceptEvidence: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--write") opts.write = true;
    else if (a === "--accept-evidence") {
      const reason = argv[++i];
      if (!reason || !reason.trim()) throw new MalformedError("--accept-evidence requires a review reason");
      opts.acceptEvidence = reason.trim();
    }
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--root") {
      const v = argv[++i];
      if (!v) throw new MalformedError("--root requires a value");
      opts.root = resolve(v);
    } else if (a.startsWith("--root=")) opts.root = resolve(a.slice("--root=".length));
    else if (a === "--baseline") {
      const v = argv[++i];
      if (!v) throw new MalformedError("--baseline requires a value");
      opts.baselineFile = resolve(v);
    } else if (a.startsWith("--baseline=")) opts.baselineFile = resolve(a.slice("--baseline=".length));
    else throw new MalformedError(`unknown argument: ${a}`);
  }
  return opts;
}

function printValidation(validation) {
  console.log(`validation: ${validation.status.toUpperCase()} — regressions=${validation.regressions.length}, historical exceptions=${validation.historicalExceptions.length}, unclassified=${validation.unclassified.length}`);
  for (const g of validation.regressions) console.log(`  REGRESSION: ${g}`);
}

try {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    process.exit(0);
  }
  // Accepting evidence mutates the trust anchor and is only legal in the same
  // explicit write run that persists the reviewed index. A read-only probe must
  // never be able to change the anchor.
  if (opts.acceptEvidence && !opts.write) {
    throw new MalformedError("--accept-evidence requires --write");
  }

  const jsonPath = join(opts.root, INDEX_JSON);
  const mdPath = join(opts.root, INDEX_MD);

  let baseline = { ...BASELINE_01A, unresolvedShaTokens: [...BASELINE_01A.unresolvedShaTokens, ...POST_01A_SHA_TOKENS] };
  let accounted = { ...ACCOUNTED_REPORTS, ...ACCOUNTED_REPORTS_POST_01A };
  if (opts.baselineFile) ({ baseline, accounted } = loadBaselineOverride(opts.baselineFile));

  // Read without a separate existence check: a check-then-use on a path that is
  // later written is a TOCTOU race (CodeQL js/file-system-race).
  let parsed = null;
  try {
    parsed = parseIndexJson(readFileSync(jsonPath, "utf8"), INDEX_JSON);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const existing = parsed ? parsed.index : null;
  const index = buildIndex(opts.root, {
    existing,
    baseline,
    accounted,
  });

  // The generated index is not a trust anchor. Its SHA evidence snapshot must
  // match the separately reviewed SHA_EVIDENCE.json hash. A manually edited
  // snapshot entry (for example an unknown token marked "verified") fails here.
  const trustedEvidence = loadShaEvidence(opts.root);
  if (!trustedEvidence || typeof trustedEvidence.shaTokenEvidenceSha256 !== "string") {
    console.error(`SHA evidence: FAIL — ${SHA_EVIDENCE_FILE} is missing or has no shaTokenEvidenceSha256`);
    console.error("Create it once for the repository, then update it deliberately with --accept-evidence for reviewed changes.");
    process.exit(2);
  }
  const actualEvidenceHash = shaEvidenceHash(index.reconciliation.shaTokenEvidence);
  if (actualEvidenceHash !== trustedEvidence.shaTokenEvidenceSha256) {
    if (!opts.acceptEvidence) {
      console.log("SHA EVIDENCE: FAIL — evidence hash mismatch (generated index is not trusted)");
      console.log(`  trusted: ${trustedEvidence.shaTokenEvidenceSha256}`);
      console.log(`  actual:  ${actualEvidenceHash}`);
      console.log("  A reviewed evidence change must be accepted explicitly with --accept-evidence \"<reason>\".");
      process.exit(1);
    }
    writeFileSync(
      join(opts.root, ...SHA_EVIDENCE_FILE.split("/")),
      `${JSON.stringify({
        version: 1,
        shaTokenEvidenceSha256: actualEvidenceHash,
        reviewReason: opts.acceptEvidence,
      }, null, 2)}\n`
    );
    console.log(`SHA evidence: accepted reviewed evidence change (${actualEvidenceHash.slice(0, 12)}…)`);
  }

  console.log(`reports: ${index.counts.topLevelReports} top-level, ${index.counts.nestedReports} nested, ${index.counts.assets} assets, ${index.counts.orphanedAssets} orphaned`);
  printValidation(index.validation);

  if (opts.write) {
    mkdirSync(dirname(jsonPath), { recursive: true });
    // JM-REL-03D-POST-MERGE: serialize without merge-dependent git facts so a
    // later merge cannot stale the committed artifact (drift stays content-only).
    writeFileSync(jsonPath, stableStringify(stripMergeDependent(index)));
    writeFileSync(mdPath, renderMarkdown(index));
    console.log(`written: ${INDEX_JSON}`);
    console.log(`written: ${INDEX_MD}`);
    process.exit(index.validation.regressions.length ? 1 : 0);
  }

  // Read-only drift detection.
  if (!existing) {
    console.log(`DRIFT: ${INDEX_JSON} missing — run with --write to create it`);
    process.exit(1);
  }
  if (parsed.version !== SCHEMA_VERSION) {
    console.log(`DRIFT: ${INDEX_JSON} uses schema v${parsed.version} — run with --write to migrate to v${SCHEMA_VERSION}`);
    process.exit(1);
  }
  const drift = compareIndex(existing, index);
  if (drift.jsonEqual && !drift.added.length && !drift.removed.length && !drift.changed.length) {
    console.log("drift: none (index in sync)");
    process.exit(index.validation.regressions.length ? 1 : 0);
  }
  console.log(`DRIFT: index differs from repository state (jsonEqual=${drift.jsonEqual})`);
  for (const line of diffIndex(existing, index)) console.log(`  drift detail: ${line}`);
  for (const p of drift.added) console.log(`  new report not in index: ${p}`);
  for (const p of drift.removed) console.log(`  indexed report gone: ${p}`);
  for (const p of drift.changed) console.log(`  changed report: ${p}`);
  console.log(`  run with --write to update ${INDEX_JSON} and ${INDEX_MD}`);
  process.exit(1);
} catch (e) {
  if (e instanceof MalformedError) {
    console.error(`malformed: ${e.message}`);
    process.exit(2);
  }
  console.error(`error: ${e && e.stack ? e.stack : e}`);
  process.exit(2);
}
