#!/usr/bin/env node
// Read-only validator for docs/release-management/REPORT_INDEX.json.
//
// Validates the stored index against schema, current repository state,
// auditlog references, report/asset references, link exceptions and the 01A
// historical baseline. Never writes. Exit codes: 0 = pass, 1 = validation
// findings (drift/regressions/schema-enum drift), 2 = malformed input (fail-closed).
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MalformedError, parseIndexJson, buildIndex, compareIndex,
  loadBaselineOverride, INDEX_JSON, SCHEMA_VERSION,
  SHA_EVIDENCE_FILE, shaEvidenceHash, loadShaEvidence,
} from "./lib/index-core.mjs";
import { BASELINE_01A, ACCOUNTED_REPORTS, ACCOUNTED_REPORTS_POST_01A, POST_01A_SHA_TOKENS } from "./lib/baseline-01a.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const USAGE = `Usage: node scripts/release-management/validate-report-index.mjs [--root <dir>] [--baseline <file>]

Read-only validation of REPORT_INDEX.json against the repository.
Checks: schema, index drift, auditlog reference validation, report and asset
reference validation, duplicate detection, historical exception handling and
explicit accounting for reports added by release-management tasks.

Options:
  --baseline <f> JSON file with {"baseline": ..., "accounted": ...} overriding the 01A
                 baseline (tests / alternate roots only).

Exit codes:
  0  validation pass
  1  findings (drift or regressions)
  2  malformed input (fail-closed; missing/invalid/corrupt index)
`;

function parseArgs(argv) {
  const opts = { root: DEFAULT_ROOT, help: false, baselineFile: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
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

try {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    process.exit(0);
  }

  let baseline = { ...BASELINE_01A, unresolvedShaTokens: [...BASELINE_01A.unresolvedShaTokens, ...POST_01A_SHA_TOKENS] };
  let accounted = { ...ACCOUNTED_REPORTS, ...ACCOUNTED_REPORTS_POST_01A };
  if (opts.baselineFile) ({ baseline, accounted } = loadBaselineOverride(opts.baselineFile));

  const jsonPath = join(opts.root, INDEX_JSON);
  if (!existsSync(jsonPath)) {
    throw new MalformedError(`${INDEX_JSON} not found — generate it with build-report-index.mjs --write`);
  }
  const parsed = parseIndexJson(readFileSync(jsonPath, "utf8"), INDEX_JSON);
  if (parsed.version !== SCHEMA_VERSION) {
    console.error(`findings: index uses schema v${parsed.version}, current schema is v${SCHEMA_VERSION} — run build-report-index.mjs --write`);
    process.exit(1);
  }
  const index = parsed.index;

  const current = buildIndex(opts.root, {
    existing: index,
    baseline,
    accounted,
  });
  const drift = compareIndex(index, current);
  const findings = [...current.validation.regressions];

  const trustedEvidence = loadShaEvidence(opts.root);
  if (!trustedEvidence || typeof trustedEvidence.shaTokenEvidenceSha256 !== "string") {
    findings.push(`SHA evidence trust anchor missing: ${SHA_EVIDENCE_FILE}`);
  } else {
    const actualEvidenceHash = shaEvidenceHash(current.reconciliation.shaTokenEvidence);
    if (actualEvidenceHash !== trustedEvidence.shaTokenEvidenceSha256) {
      findings.push(
        `SHA evidence hash mismatch: trusted ${trustedEvidence.shaTokenEvidenceSha256.slice(0, 12)}… != actual ${actualEvidenceHash.slice(0, 12)}…`
      );
    }
  }

  if (!drift.jsonEqual || drift.added.length || drift.removed.length || drift.changed.length) {
    for (const p of drift.added) findings.push(`index drift: new report not indexed: ${p}`);
    for (const p of drift.removed) findings.push(`index drift: indexed report gone: ${p}`);
    for (const p of drift.changed) findings.push(`index drift: changed report not updated: ${p}`);
    if (!drift.added.length && !drift.removed.length && !drift.changed.length) {
      findings.push("index drift: serialized index differs from regenerated index");
    }
  }

  const r = index.reconciliation;
  console.log(`index: ${index.counts.topLevelReports} reports, schema v${index.schemaVersion}`);
  console.log(`auditlog: ${r.auditlog.entries} entries (${r.auditlog.firstEntry} .. ${r.auditlog.lastEntry}), ${r.auditlog.reportRefs} report refs, missing refs: ${r.missingReports.length} (baseline: ${baseline.missingReports.length})`);
  console.log(`references: ${index.counts.topLevelReports - r.unreferencedCount} referenced, ${r.unreferencedCount} unreferenced (baseline ${baseline.unreferencedReports}), assets ${index.counts.orphanedAssets}/${index.counts.assets} orphaned (baseline ${baseline.orphanAssets})`);
  // JM-REL-03D-POST-MERGE: the stored index no longer snapshots merge-dependent
  // PR facts; print the live values (recomputed from git + auditlog text).
  const liveUnverified = current.reconciliation.auditlog.prsUnverified;
  console.log(`prs: ${r.auditlog.prs.length} in auditlog, unverified: ${liveUnverified.length} (live)`);
  console.log(`sha tokens: ${r.shaTokenClasses.tokens} (verified=${r.shaTokenClasses.verified}), unresolved: ${r.shaTokenClasses.unresolved.length} (baseline ${baseline.unresolvedShaTokens.length})`);
  console.log(`historical exceptions acknowledged: ${current.validation.historicalExceptions.length}, resolved since 01A: ${current.validation.resolvedSinceBaseline.length}`);
  for (const x of current.validation.historicalExceptions) console.log(`  historical: ${x}`);
  for (const x of current.validation.resolvedSinceBaseline) console.log(`  resolved: ${x}`);
  console.log(`accounted task reports present: ${current.validation.accountedReportsPresent.join(", ") || "none"}`);
  console.log(`unclassified reports: ${current.validation.unclassified.length}`);

  if (findings.length) {
    console.log(`FAIL — ${findings.length} finding(s):`);
    for (const f of findings) console.log(`  - ${f}`);
    process.exit(1);
  }
  console.log("PASS — index in sync, no regressions, historical exceptions match baseline");
  process.exit(0);
} catch (e) {
  if (e instanceof MalformedError) {
    console.error(`malformed: ${e.message}`);
    process.exit(2);
  }
  console.error(`error: ${e && e.stack ? e.stack : e}`);
  process.exit(2);
}
