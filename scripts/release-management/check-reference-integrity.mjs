#!/usr/bin/env node
// Reference & link integrity checker (JM-REL-01C).
//
// Read-only by default (no filesystem mutation, no network). Uses the stored
// REPORT_INDEX.json as the historical exception store: previously identified
// broken links and missing references pass, anything new is a regression.
// --external additionally verifies http(s) links and distinguishes network
// failures ("unreachable") from genuinely missing targets ("missing", 404/410).
// Exit codes: 0 = pass, 1 = findings/regressions, 2 = malformed input (fail-closed).
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MalformedError, parseIndexJson, INDEX_JSON, collectMarkdownFiles,
  SCHEMA_VERSION,
} from "./lib/index-core.mjs";
import {
  buildReferenceReport, uniqueExternalUrls, verifyExternal,
} from "./lib/refcheck.mjs";
import { FOREIGN_REPOSITORIES } from "./lib/refexceptions.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const USAGE = `Usage: node scripts/release-management/check-reference-integrity.mjs [--root <dir>] [--external]

Validates reference and link integrity (read-only):
  - auditlog-to-report references
  - report-to-report and report-to-asset path mentions
  - relative markdown links and anchors
  - repository-root-relative paths and github.com repository references
  - missing targets, ambiguous candidates and historical exceptions vs regressions

Historical store: docs/release-management/REPORT_INDEX.json (schema v2) plus the
explicit evidence registry in lib/refexceptions.mjs — never expanded automatically.

Options:
  --root <dir>  Repository root (default: repository containing this script).
  --external    Also verify http(s) links over the network. Network failures are
                reported as "unreachable" and are NOT treated as missing targets.
                Mays-RIS repository links are never fetched (boundary).
  --help        Show this help.

Exit codes:
  0  pass (only historical exceptions / info)
  1  findings: newly introduced regressions (or external links answered 404/410)
  2  malformed input (fail-closed; missing/invalid index)
`;

function parseArgs(argv) {
  const opts = { root: DEFAULT_ROOT, external: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--external") opts.external = true;
    else if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--root") {
      const v = argv[++i];
      if (!v) throw new MalformedError("--root requires a value");
      opts.root = resolve(v);
    } else if (a.startsWith("--root=")) opts.root = resolve(a.slice("--root=".length));
    else throw new MalformedError(`unknown argument: ${a}`);
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }

  const indexPath = join(opts.root, INDEX_JSON);
  if (!existsSync(indexPath)) {
    throw new MalformedError(`${INDEX_JSON} not found — run build-report-index.mjs --write first (historical store)`);
  }
  const parsed = parseIndexJson(readFileSync(indexPath, "utf8"), INDEX_JSON);
  if (parsed.version !== SCHEMA_VERSION) {
    console.error(`findings: index uses schema v${parsed.version}, current schema is v${SCHEMA_VERSION} — run build-report-index.mjs --write`);
    return 1;
  }

  const report = buildReferenceReport(opts.root, { index: parsed.index });
  const s = report.stats;
  console.log(`reference integrity (read-only, historical store: ${INDEX_JSON} schema v${SCHEMA_VERSION})`);
  console.log(`links: ${s.links} total, ${s.localLinks} local, ${s.externalLinks} external, broken ${s.broken} (historical: ${report.historical.filter((h) => h.startsWith("broken documentation links")).length ? "see list" : "0"}, new: ${report.findings.filter((f) => f.startsWith("new broken")).length})`);
  console.log(`auditlog references: ${s.auditRefs}, missing: ${s.auditMissing}`);
  console.log(`path mentions: ${s.pathMentions} checked, missing: ${s.pathMentionsMissing}`);
  console.log(`asset mentions: ${s.assetMentions} checked, missing: ${s.assetMentionsMissing}`);
  console.log(`anchors: ${s.anchorsChecked} checked, missing: ${s.anchorsMissing}`);
  console.log(`github: PR links verified locally ${s.prVerified}, unverifiable ${s.prUnverifiable}; blob/tree paths ok ${s.blobVerified}, missing ${s.blobMissing}, unverifiable ${s.blobUnverifiable}`);
  if (s.foreignRepos.length) console.log(`foreign repository references found: ${s.foreignRepos.join(", ")} (never fetched here)`);

  let external = null;
  if (opts.external) {
    const urls = uniqueExternalUrls(opts.root, collectMarkdownFiles(opts.root));
    external = await verifyExternal(urls, { excludeRepos: FOREIGN_REPOSITORIES });
    console.log(`external: checked ${external.checked.length}, ok ${external.ok.length}, missing ${external.missing.length}, unreachable (network) ${external.unreachable.length}, server errors ${external.errors.length}, excluded (boundary) ${external.excluded.length}`);
    for (const m of external.missing) report.findings.push(`external link missing (HTTP ${m.status}): ${m.url}`);
    for (const u of external.unreachable) report.info.push(`external link unreachable (network failure, not missing): ${u.url} [${u.reason}]`);
    for (const e of external.errors) report.info.push(`external link server error: ${e.url} [HTTP ${e.status}]`);
    for (const x of external.excluded) report.info.push(`external link excluded by boundary (never fetched): ${x}`);
  } else {
    console.log("external: skipped (offline default; use --external to verify http(s) links)");
  }

  console.log(`historical exceptions acknowledged: ${report.historical.length}, info: ${report.info.length}`);
  for (const h of report.historical) console.log(`  historical: ${h}`);
  if (report.findings.length) {
    console.log(`FAIL — ${report.findings.length} finding(s):`);
    for (const f of report.findings) console.log(`  - ${f}`);
    return 1;
  }
  console.log("PASS — no newly introduced reference or link regressions");
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    if (e instanceof MalformedError) {
      console.error(`malformed: ${e.message}`);
      process.exit(2);
    }
    console.error(`error: ${e && e.stack ? e.stack : e}`);
    process.exit(2);
  });
