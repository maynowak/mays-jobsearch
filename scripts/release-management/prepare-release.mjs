#!/usr/bin/env node
// Release preparation module (JM-REL-01G, hardened in JM-REL-01H).
//
// Read-only by default: computes a deterministic release candidate from an
// explicit PR impact input and prints the proposed package.json, lockfile,
// changelog, footer and traceability changes. Writing requires --write and is
// only possible outside a git checkout (fixtures/tests), because release
// execution is a separate, human-approved gate — this module never bumps the
// real repository.
//
// Candidates are bound to their exact source commit and classified PR set:
// the ledger record carries `sourceCommit`, and idempotency/staleness/duplicate
// protection all compare that identity.
//
// Policy: docs/release-management/RELEASES.md
// Exit codes: 0 = prepared / no-op / no release required, 1 = blocked, 2 = malformed.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MalformedError } from "./lib/index-core.mjs";
import {
  isValidSemver,
  compareSemver,
  bumpVersion,
  parseReleaseEntries,
  changelogMentionsPr,
} from "./lib/changelog.mjs";
import { inspectFooter } from "./lib/release-consistency.mjs";
import { runBuildInfo, renderIdentity, parseIdentityText } from "./lib/build-metadata.mjs";
import { checkReportPath } from "./lib/safe-path.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const LEDGER_REL = join("docs", "release-management", "RELEASES.json");
const LEDGER_SCHEMA = 1;
const STATUSES = ["prepared", "applied", "released"];
// Historical ledger records retain their original, read-only lifecycle labels.
const LEGACY_LEDGER_STATUSES = new Set([
  "superseded-acceptance-failed",
  "superseded-never-released",
  "superseded-by-2.8.0-pending-provider-acceptance",
  "owner-approved",
]);

const IMPACTS = ["NONE", "PATCH", "MINOR", "MAJOR", "UNCLASSIFIED"];
// A candidate may be reused by a later release only when it is provably
// unreleased: superseded status, no tag, no GitHub release and no production deploy.
const isProvablyUnreleasedSuperseded = (record) =>
  record?.status === "superseded-never-released" &&
  Array.isArray(record.prs) && record.prs.length === 1 &&
  record.tag == null &&
  record.githubRelease == null &&
  (!Array.isArray(record.productionDeployments) || record.productionDeployments.length === 0);
const RANK = { NONE: 0, PATCH: 1, MINOR: 2, MAJOR: 3 };
const RELEASE_ID_RE = /^[a-z0-9][a-z0-9-]{2,63}$/;
// Historical ledger records predate the strict slug rule and use a numeric
// x.y.z suffix. Read compatibility is intentionally limited to that shape;
// new --release IDs still use RELEASE_ID_RE only.
const LEGACY_RELEASE_ID_RE = /^[a-z0-9][a-z0-9-]{2,50}(?:\.[0-9]+){2}$/;
const isLedgerReleaseId = (value) => value.length <= 64 && (RELEASE_ID_RE.test(value) || LEGACY_RELEASE_ID_RE.test(value));
const SOURCE_COMMIT_RE = /^([0-9a-f]{7,40}|fixture)$/;

const USAGE = `Usage: node scripts/release-management/prepare-release.mjs --release <id> --pr <N>:<IMPACT> [--pr ...] [options]

Release preparation (read-only dry run by default):
  - explicit PR impact input: NONE | PATCH | MINOR | MAJOR | UNCLASSIFIED
  - highest-impact aggregation (UNCLASSIFIED blocks the candidate)
  - deterministic next version and proposed package.json / package-lock.json / changelog
  - candidate bound to its exact source commit and classified PR set
  - footer contract plus hypothetical build-identity verification
  - report and auditlog traceability, idempotency and duplicate-release protection

Required:
  --release <id>     Release candidate id (slug, e.g. rel-2026-12-01)
  --pr <N>:<IMPACT>  Repeatable. Explicit classification per pull request

Options:
  --note <N>:<text>       Changelog bullet text for one PR (repeatable)
  --date <date>           Release date YYYY-MM-DD (default: today, UTC); must not be
                          older than the newest changelog entry (forward-only)
  --title <text>          Changelog title (default: "Release <next version>")
  --source-commit <sha>   Source commit the candidate is bound to (default: HEAD in a
                          git checkout, "fixture" outside)
  --root <dir>            Repository root (default: repository containing this script)
  --fixture               Explicit fixture mode: missing dynamic build metadata is a
                          documented exception. Refused inside a git checkout.
  --write                 Apply the proposal. Only allowed outside a git checkout.
  --help                  Show this help

Exit codes:
  0  prepared / already prepared (idempotent, validated) / no release required (NONE)
  1  blocked (UNCLASSIFIED, lock drift, duplicate PR, conflicting/stale candidate, date order, footer, dynamic metadata)
  2  malformed input (arguments, JSON, ledger schema, version)
`;

function parseImpact(token, where) {
  const impact = String(token).toUpperCase();
  if (!IMPACTS.includes(impact)) {
    throw new MalformedError(`${where}: unknown impact ${JSON.stringify(token)} (allowed: ${IMPACTS.join(", ")})`);
  }
  return impact;
}

function parseArgs(argv) {
  const opts = {
    root: DEFAULT_ROOT,
    release: null,
    prs: [],
    notes: new Map(),
    date: new Date().toISOString().slice(0, 10),
    title: null,
    sourceCommit: null,
    fixture: false,
    write: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--write") opts.write = true;
    else if (arg === "--fixture") opts.fixture = true;
    else if (arg === "--root") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--root requires a value");
      opts.root = resolve(value);
    } else if (arg === "--release") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--release requires a value");
      if (!RELEASE_ID_RE.test(value)) throw new MalformedError(`--release ${JSON.stringify(value)} is not a valid slug (a-z0-9-, 3-64 chars)`);
      opts.release = value;
    } else if (arg === "--pr") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--pr requires a value (N:IMPACT)");
      const [numberPart, impactPart, ...rest] = value.split(":");
      if (rest.length > 0 || numberPart === undefined || impactPart === undefined) {
        throw new MalformedError(`--pr ${JSON.stringify(value)} must use the form N:IMPACT`);
      }
      const pr = Number(numberPart);
      if (!Number.isInteger(pr) || pr <= 0) throw new MalformedError(`--pr: ${JSON.stringify(numberPart)} is not a positive PR number`);
      if (opts.prs.some((entry) => entry.pr === pr)) throw new MalformedError(`--pr: duplicate PR #${pr}`);
      opts.prs.push({ pr, impact: parseImpact(impactPart, `--pr #${pr}`) });
    } else if (arg === "--note") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--note requires a value (N:text)");
      const separator = value.indexOf(":");
      if (separator <= 0) throw new MalformedError(`--note ${JSON.stringify(value)} must use the form N:text`);
      const pr = Number(value.slice(0, separator));
      if (!Number.isInteger(pr) || pr <= 0) throw new MalformedError(`--note: ${JSON.stringify(value.slice(0, separator))} is not a positive PR number`);
      const text = value.slice(separator + 1).trim();
      if (text === "") throw new MalformedError(`--note for PR #${pr} is empty`);
      opts.notes.set(pr, text);
    } else if (arg === "--date") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--date requires a value");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new MalformedError(`--date ${JSON.stringify(value)} must be YYYY-MM-DD`);
      if (Number.isNaN(Date.parse(`${value}T00:00:00Z`))) throw new MalformedError(`--date ${JSON.stringify(value)} is not a real date`);
      opts.date = value;
    } else if (arg === "--title") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--title requires a value");
      if (value.trim() === "") throw new MalformedError("--title must not be empty (omit it to use the default title)");
      opts.title = value.trim();
    } else if (arg === "--source-commit") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--source-commit requires a value");
      if (!SOURCE_COMMIT_RE.test(value)) throw new MalformedError(`--source-commit ${JSON.stringify(value)} must be a 7-40 hex SHA or "fixture"`);
      opts.sourceCommit = value;
    } else throw new MalformedError(`unknown argument: ${arg}`);
  }

  if (opts.help) return opts;
  if (!opts.release) throw new MalformedError("--release is required");
  if (opts.prs.length === 0) throw new MalformedError("at least one --pr N:IMPACT is required");
  for (const pr of opts.notes.keys()) {
    if (!opts.prs.some((entry) => entry.pr === pr)) throw new MalformedError(`--note references PR #${pr} which has no --pr classification`);
  }
  return opts;
}

function readJson(root, relativePath, { optional = false } = {}) {
  const absolute = join(root, relativePath);
  // Read without a separate existence check: these paths are written later in
  // --write mode, and check-then-use is a TOCTOU race (CodeQL js/file-system-race).
  let text;
  try {
    text = readFileSync(absolute, "utf8");
  } catch (error) {
    if (optional && error.code === "ENOENT") return null;
    throw new MalformedError(`${relativePath} not found under ${root} (${error.code || error.message})`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new MalformedError(`${relativePath} is not valid JSON: ${error.message}`);
  }
}

function aggregateImpact(prs) {
  let best = "NONE";
  for (const { impact } of prs) {
    if (impact === "UNCLASSIFIED") {
      const offender = prs.find((entry) => entry.impact === "UNCLASSIFIED");
      return { category: "UNCLASSIFIED", reason: `PR #${offender.pr} is unclassified` };
    }
    if (RANK[impact] > RANK[best]) best = impact;
  }
  return { category: best, reason: `highest classification among ${prs.length} PR(s)` };
}

// Candidate identity: complete release content — date, exact source commit,
// title (changelog heading) and the classified PR set with notes (REL-F19).
function candidateSignature({ date, sourceCommit, title, prs }) {
  return JSON.stringify({
    date,
    sourceCommit,
    title,
    prs: [...prs]
      .map((entry) => ({ pr: entry.pr, impact: entry.impact, note: entry.note ?? null }))
      .sort((a, b) => a.pr - b.pr),
  });
}

function recordSignature(record) {
  return candidateSignature({
    date: record.date,
    sourceCommit: record.sourceCommit,
    title: record.title,
    prs: record.prs,
  });
}

// Strict ledger schema: structural corruption fails closed (exit 2), because a
// damaged ledger cannot be used for release decisions.
function loadLedger(root) {
  const ledger = readJson(root, LEDGER_REL, { optional: true });
  if (ledger === null) return { schemaVersion: LEDGER_SCHEMA, releases: [] };

  if (!ledger || typeof ledger !== "object" || !Array.isArray(ledger.releases)) {
    throw new MalformedError(`${LEDGER_REL} must be an object with a "releases" array`);
  }
  if (ledger.schemaVersion !== LEDGER_SCHEMA) {
    throw new MalformedError(`${LEDGER_REL} uses schemaVersion ${JSON.stringify(ledger.schemaVersion)}, expected ${LEDGER_SCHEMA}`);
  }

  const ids = new Set();
  const coveredPrs = new Map();
  for (const [index, record] of ledger.releases.entries()) {
    const where = `${LEDGER_REL} releases[${index}]`;
    if (!record || typeof record !== "object") throw new MalformedError(`${where} is not an object`);
    if (!isLedgerReleaseId(String(record.releaseId))) throw new MalformedError(`${where}: invalid releaseId ${JSON.stringify(record.releaseId)}`);
    if (ids.has(record.releaseId)) throw new MalformedError(`${where}: duplicate releaseId ${record.releaseId}`);
    ids.add(record.releaseId);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(record.date))) throw new MalformedError(`${where}: invalid date ${JSON.stringify(record.date)}`);
    for (const field of ["baseVersion", "version"]) {
      if (!isValidSemver(String(record[field]))) throw new MalformedError(`${where}: ${field} ${JSON.stringify(record[field])} is not strict SemVer`);
    }
    if (!IMPACTS.includes(record.impact) || record.impact === "UNCLASSIFIED") {
      throw new MalformedError(`${where}: invalid recorded impact ${JSON.stringify(record.impact)}`);
    }
    if (typeof record.title !== "string" || record.title.trim() === "") {
      throw new MalformedError(`${where}: title is required (complete candidate identity)`);
    }
    if (!STATUSES.includes(record.status) && !LEGACY_LEDGER_STATUSES.has(record.status)) {
      throw new MalformedError(`${where}: invalid status ${JSON.stringify(record.status)}`);
    }
    if (!SOURCE_COMMIT_RE.test(String(record.sourceCommit))) throw new MalformedError(`${where}: invalid sourceCommit ${JSON.stringify(record.sourceCommit)}`);
    if (!Array.isArray(record.prs) || record.prs.length === 0) throw new MalformedError(`${where}: prs must be a non-empty array`);
    for (const entry of record.prs) {
      if (!Number.isInteger(entry.pr) || entry.pr <= 0) throw new MalformedError(`${where}: invalid PR number ${JSON.stringify(entry.pr)}`);
      if (!IMPACTS.includes(entry.impact)) throw new MalformedError(`${where}: invalid PR impact ${JSON.stringify(entry.impact)}`);
      if (isProvablyUnreleasedSuperseded(record)) continue;
      if (coveredPrs.has(entry.pr)) {
        throw new MalformedError(`${where}: PR #${entry.pr} already belongs to release ${coveredPrs.get(entry.pr)} (duplicate protection)`);
      }
      coveredPrs.set(entry.pr, record.releaseId);
    }
    if (!record.trace || typeof record.trace.report !== "string" || record.trace.report === "" || typeof record.trace.auditlog !== "string" || record.trace.auditlog === "") {
      throw new MalformedError(`${where}: trace.report and trace.auditlog are required`);
    }
    const tracePath = checkReportPath(root, record.trace.report, { requireExists: false });
    if (!tracePath.ok) {
      throw new MalformedError(`${where}: trace.report ${JSON.stringify(record.trace.report)} ${tracePath.reason}`);
    }
  }
  return ledger;
}

// Internal consistency of a stored candidate: impact aggregation and version
// derivation must still reproduce the recorded values.
function validateRecord(record) {
  const problems = [];
  const aggregation = aggregateImpact(record.prs);
  if (aggregation.category !== record.impact) {
    problems.push(`recorded impact ${record.impact} does not equal the aggregation of its PRs (${aggregation.category})`);
  }
  const expected = bumpVersion(record.baseVersion, record.impact);
  if (expected !== record.version) {
    problems.push(`recorded version ${record.version} does not match ${record.baseVersion} + ${record.impact} (expected ${expected})`);
  }
  return problems;
}

function gitHead(root) {
  if (!existsSync(join(root, ".git"))) return null;
  const child = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" });
  return child.status === 0 ? child.stdout.trim() : null;
}

function changelogBlock({ date, title, prs, notes }) {
  const bullets = prs.map(({ pr, impact }) => {
    const note = notes.get(pr);
    return note ? `- PR #${pr} (${impact}): ${note}` : `- PR #${pr} (${impact})`;
  });
  return `${date} — ${title}\n\n${bullets.join("\n")}\n`;
}

function insertChangelogEntry(changelog, block) {
  const header = "# Changelog\n\n";
  if (!changelog.startsWith(header)) {
    throw new MalformedError('docs/CHANGELOG.md must start with "# Changelog" followed by a blank line');
  }
  return header + block + "\n" + changelog.slice(header.length);
}

function writeJson(root, relativePath, value) {
  writeFileSync(join(root, relativePath), JSON.stringify(value, null, 2) + "\n", "utf8");
}

// Mandatory metadata gates, shared by the normal and the idempotent path.
function verifyFooterContract(footer, findings, info) {
  if (!footer.found) {
    findings.push('Footer.tsx: <p className="footer-version"> paragraph not found');
    return;
  }
  if (!footer.orderOk) {
    findings.push(`Footer.tsx: footer field order is "${footer.actualOrder}", expected "version · env · branch · commitSha"`);
  }
  findings.push(...footer.separatorProblems);
  if (footer.orderOk && footer.separatorProblems.length === 0) {
    info.push("Footer.tsx: order version · env · branch · commitSha");
  }
}

function verifyDynamicMetadata(root, opts, findings, info, expectedVersion) {
  const dynamic = runBuildInfo(root);
  if (!dynamic.ok) {
    if (opts.fixture) {
      info.push(`explicit fixture exception: ${dynamic.reason}`);
    } else {
      findings.push(`dynamic build-metadata verification failed: ${dynamic.reason}`);
    }
    return { ok: false };
  }
  try {
    const builtVersion = JSON.parse(dynamic.definitions.__APP_VERSION__);
    if (expectedVersion && builtVersion !== expectedVersion) {
      findings.push(`dynamic buildInfo() version ${JSON.stringify(builtVersion)} does not match package.json ${JSON.stringify(expectedVersion)}`);
    }
    const sha = JSON.parse(dynamic.definitions.__APP_COMMIT_SHA__);
    if (!/^([0-9a-f]{7}|dev)$/.test(sha)) {
      findings.push(`dynamic buildInfo() commit SHA ${JSON.stringify(sha)} is neither a 7-character hex SHA nor "dev"`);
    }
  } catch (error) {
    findings.push(`dynamic buildInfo() defines are not JSON-stringified (${error.message})`);
  }
  return { ok: true, definitions: dynamic.definitions };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }

  const inGitCheckout = existsSync(join(opts.root, ".git"));
  if (opts.fixture && inGitCheckout) {
    throw new MalformedError("--fixture refused: git checkout detected (fixture exceptions are only allowed outside a checkout)");
  }
  if (opts.write && inGitCheckout) {
    throw new MalformedError(
      "--write refused: git checkout detected (release execution needs an explicit human approval; this module prepares fixtures only)"
    );
  }
  if (opts.fixture) console.log("mode: fixture (explicit exception for missing dynamic build metadata)");

  const findings = [];
  const info = [];

  // --- ledger (schema is validated fail-closed) ---
  const ledger = loadLedger(opts.root);
  const existing = ledger.releases.find((entry) => entry.releaseId === opts.release) || null;

  // --- authoritative version source + lock ---
  const pkg = readJson(opts.root, "package.json");
  const currentVersion = typeof pkg.version === "string" ? pkg.version : String(pkg.version);
  if (!isValidSemver(currentVersion)) {
    findings.push(`package.json version ${JSON.stringify(pkg.version)} is not strict SemVer`);
  }

  const lock = readJson(opts.root, "package-lock.json");
  const packagesEntry = lock.packages && typeof lock.packages === "object" ? lock.packages[""] : undefined;
  for (const [label, value] of [
    ['package-lock.json "version"', lock.version],
    ['package-lock.json packages[""].version', packagesEntry && packagesEntry.version],
  ]) {
    if (value === undefined) findings.push(`${label} is missing`);
    else if (String(value) !== currentVersion) findings.push(`${label} ${JSON.stringify(value)} does not match package.json ${JSON.stringify(currentVersion)}`);
  }

  // --- changelog, footer, source commit ---
  const changelogPath = join(opts.root, "docs", "CHANGELOG.md");
  let changelog;
  try {
    changelog = readFileSync(changelogPath, "utf8");
  } catch (error) {
    throw new MalformedError(`docs/CHANGELOG.md not found (${error.code || error.message})`);
  }
  const releaseEntries = parseReleaseEntries(changelog);

  const footerPath = join(opts.root, "src", "components", "Footer.tsx");
  if (!existsSync(footerPath)) throw new MalformedError("src/components/Footer.tsx not found");
  const footer = inspectFooter(readFileSync(footerPath, "utf8"));

  // Footer contract and dynamic build metadata are mandatory for both the new
  // candidate and the idempotent no-op (REL-F18).
  verifyFooterContract(footer, findings, info);
  const dynamicMetadata = verifyDynamicMetadata(opts.root, opts, findings, info, currentVersion);

  // REL-F17: an explicit source commit must match the verified repository source.
  const headCommit = gitHead(opts.root);
  let sourceCommit;
  if (opts.sourceCommit) {
    if (headCommit) {
      if (!headCommit.startsWith(opts.sourceCommit)) {
        findings.push(`--source-commit ${opts.sourceCommit} does not match the repository HEAD ${headCommit}`);
      }
      sourceCommit = headCommit;
    } else if (opts.fixture) {
      sourceCommit = opts.sourceCommit;
    } else {
      throw new MalformedError(
        "--source-commit cannot be verified outside a git checkout (use --fixture explicitly for synthetic candidates)"
      );
    }
  } else {
    sourceCommit = headCommit ?? "fixture";
  }
  const declaredPrs = opts.prs.map((entry) => ({ ...entry, note: opts.notes.get(entry.pr) ?? null }));
  // The default title depends on the version: for an existing candidate the
  // recorded version, otherwise the (not yet computed) next version.
  const signature = existing
    ? candidateSignature({
        date: opts.date,
        sourceCommit,
        title: opts.title || `Release ${existing.version}`,
        prs: declaredPrs,
      })
    : null;

  // --- idempotent candidate: validate ledger + version consistency before PASS ---
  if (existing) {
    if (recordSignature(existing) !== signature) {
      const sourceChanged = existing.sourceCommit !== sourceCommit;
      findings.push(
        sourceChanged
          ? `release id ${opts.release} is already prepared for source commit ${existing.sourceCommit} (requested ${sourceCommit}) — candidate identity mismatch`
          : `release id ${opts.release} is already prepared with different content — choose a new id or use the existing plan`
      );
    } else {
      const problems = validateRecord(existing);
      for (const problem of problems) findings.push(`ledger record ${opts.release}: ${problem}`);
      if (isValidSemver(currentVersion) && isValidSemver(existing.version) && compareSemver(existing.version, currentVersion) > 0) {
        findings.push(`ledger record ${opts.release} targets ${existing.version}, which is newer than package.json ${currentVersion}`);
      }
      for (const { pr } of existing.prs) {
        if (!changelogMentionsPr(changelog, pr)) {
          findings.push(`changelog coverage lost: PR #${pr} is no longer referenced in docs/CHANGELOG.md`);
        }
      }
      if (findings.length === 0) {
        console.log("release preparation: already prepared (idempotent no-op, ledger and version consistent)");
        console.log(`  release: ${opts.release}`);
        console.log(`  version: ${existing.version}`);
        console.log(`  source commit: ${existing.sourceCommit}`);
        for (const line of info) console.log(`  + ${line}`);
        console.log("  mode: no files modified");
        return 0;
      }
      console.log(`release preparation: BLOCKED — ${findings.length} finding(s)`);
      console.log(`  release: ${opts.release}`);
      for (const line of findings) console.log(`  - ${line}`);
      for (const line of info) console.log(`  + ${line}`);
      return 1;
    }
  }

  // --- forward-only date ---
  if (releaseEntries.length > 0 && opts.date < releaseEntries[0].date) {
    findings.push(
      `--date ${opts.date} is older than the newest changelog release entry (${releaseEntries[0].date}) — retrospective releases are not allowed`
    );
  }

  // --- impact aggregation ---
  const aggregate = aggregateImpact(opts.prs);
  if (aggregate.category === "UNCLASSIFIED") {
    findings.push(`impact aggregation UNCLASSIFIED — ${aggregate.reason}; explicit classification required (no version proposal)`);
  }

  // --- deterministic next version ---
  let nextVersion = null;
  if (findings.length === 0) {
    nextVersion = bumpVersion(currentVersion, aggregate.category);
    if (nextVersion === null) findings.push(`cannot derive a next version from ${JSON.stringify(currentVersion)} / ${aggregate.category}`);
    else if (RANK[aggregate.category] > 0 && nextVersion === currentVersion) findings.push("next version equals the current version for a non-NONE impact");
  }

  // --- duplicate / concurrent / stale candidate protection ---
  if (!existing) {
    for (const entry of ledger.releases) {
      if (isProvablyUnreleasedSuperseded(entry)) continue;
      for (const { pr } of opts.prs) {
        if (entry.prs.some((prior) => prior.pr === pr)) {
          findings.push(`PR #${pr} is already part of release ${entry.releaseId} — duplicate release protection`);
        }
      }
      if (nextVersion !== null && entry.version === nextVersion && entry.baseVersion === currentVersion) {
        findings.push(`another prepared candidate (${entry.releaseId}) already targets version ${nextVersion} — merge the candidates or choose a distinct impact`);
      }
      if (entry.baseVersion === currentVersion && entry.sourceCommit !== sourceCommit) {
        findings.push(
          `stale candidate ${entry.releaseId} is bound to source commit ${entry.sourceCommit} while this candidate is bound to ${sourceCommit} — resolve or remove it first`
        );
      }
    }
  }

  // --- hypothetical build identity (metadata was already validated above) ---
  let hypothetical = null;
  if (nextVersion !== null && dynamicMetadata.ok) {
    const identity = {
      version: nextVersion,
      env: JSON.parse(dynamicMetadata.definitions.__APP_ENV__),
      branch: JSON.parse(dynamicMetadata.definitions.__APP_BRANCH__),
      commitSha: JSON.parse(dynamicMetadata.definitions.__APP_COMMIT_SHA__),
    };
    const rendered = renderIdentity(identity);
    const parsed = parseIdentityText(rendered);
    if (!parsed.ok) findings.push(`hypothetical footer rejected: ${parsed.reason}`);
    else hypothetical = rendered;
  }

  if (aggregate.category === "NONE" && findings.length === 0) {
    console.log("release preparation: no release required (aggregate impact NONE)");
    console.log(`  release: ${opts.release}`);
    console.log(`  current version: ${currentVersion} (unchanged)`);
    console.log(`  pr impacts: ${opts.prs.map((entry) => `#${entry.pr} ${entry.impact}`).join(", ")}`);
    console.log(`  source commit: ${sourceCommit}`);
    console.log("  mode: dry-run (no files modified)");
    return 0;
  }

  if (findings.length > 0) {
    console.log(`release preparation: BLOCKED — ${findings.length} finding(s)`);
    console.log(`  release: ${opts.release}`);
    for (const line of findings) console.log(`  - ${line}`);
    if (nextVersion) console.log(`  + proposal withheld: ${currentVersion} -> ${nextVersion} (${aggregate.category})`);
    return 1;
  }

  const title = opts.title || `Release ${nextVersion}`;
  const block = changelogBlock({ date: opts.date, title, prs: opts.prs, notes: opts.notes });
  const reportPath = `docs/reports/${opts.release.toUpperCase()}-RELEASE-CANDIDATE.md`;
  const auditlogLine = `${opts.date} · ${opts.release} — RELEASE-KANDIDAT: ${currentVersion} → ${nextVersion} (${aggregate.category}; ${opts.prs.map((entry) => `#${entry.pr} ${entry.impact}`).join(", ")}) — Quelle ${sourceCommit} — Freigabe/Ausführung offen`;

  console.log("release preparation: dry-run (read-only)");
  console.log(`  release: ${opts.release}`);
  console.log(`  date: ${opts.date}`);
  console.log(`  source commit: ${sourceCommit}`);
  console.log(`  current version: ${currentVersion}`);
  console.log(`  pr impacts: ${opts.prs.map((entry) => `#${entry.pr} ${entry.impact}`).join(", ")}`);
  console.log(`  aggregate impact: ${aggregate.category}`);
  console.log(`  next version: ${nextVersion}`);
  console.log(`  package.json: "version": ${JSON.stringify(nextVersion)}`);
  console.log(`  package-lock.json: "version" and packages[""].version -> ${nextVersion}`);
  console.log(`  changelog: insert line "${opts.date} — ${title}" with ${opts.prs.length} bullet(s)`);
  console.log(`  footer: contract ok${hypothetical ? `; hypothetical "${hypothetical}"` : " (explicit fixture exception)"}`);
  console.log(`  trace: report=${reportPath}`);
  console.log(`  trace: auditlog=${auditlogLine}`);
  info.push(`impact reason: ${aggregate.reason}`);

  if (!opts.write) {
    console.log("  mode: dry-run (no files modified; --write is fixture-only)");
    for (const line of info) console.log(`  + ${line}`);
    return 0;
  }

  // --- explicit write mode (fixtures only) ---
  pkg.version = nextVersion;
  writeJson(opts.root, "package.json", pkg);
  lock.version = nextVersion;
  if (lock.packages && lock.packages[""]) lock.packages[""].version = nextVersion;
  writeJson(opts.root, "package-lock.json", lock);
  writeFileSync(changelogPath, insertChangelogEntry(changelog, block), "utf8");

  ledger.releases.push({
    releaseId: opts.release,
    title,
    date: opts.date,
    baseVersion: currentVersion,
    version: nextVersion,
    impact: aggregate.category,
    sourceCommit,
    prs: declaredPrs,
    status: "prepared",
    trace: { report: reportPath, auditlog: auditlogLine },
  });
  writeJson(opts.root, LEDGER_REL, { schemaVersion: LEDGER_SCHEMA, releases: ledger.releases });

  console.log("  mode: write (fixture)");
  console.log("  written: package.json, package-lock.json, docs/CHANGELOG.md, " + LEDGER_REL);
  console.log("released: false — approval and execution remain separate gates");
  return 0;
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
