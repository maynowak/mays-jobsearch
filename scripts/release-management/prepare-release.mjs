#!/usr/bin/env node
// Release preparation module (JM-REL-01G, version automation).
//
// Read-only by default: computes a deterministic release candidate from an
// explicit PR impact input and prints the proposed package.json, lockfile,
// changelog, footer and traceability changes. Writing requires --write and is
// only possible outside a git checkout (fixtures/tests), because release
// execution is a separate, human-approved gate — this module never bumps the
// real repository.
//
// Policy: docs/release-management/RELEASES.md
// Exit codes: 0 = prepared / no-op / no release required, 1 = blocked, 2 = malformed.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MalformedError } from "./lib/index-core.mjs";
import {
  isValidSemver,
  bumpVersion,
  parseReleaseEntries,
} from "./lib/changelog.mjs";
import { inspectFooter } from "./lib/release-consistency.mjs";
import { runBuildInfo, renderIdentity, parseIdentityText } from "./lib/build-metadata.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const LEDGER_REL = join("docs", "release-management", "RELEASES.json");
const LEDGER_SCHEMA = 1;

const IMPACTS = ["NONE", "PATCH", "MINOR", "MAJOR", "UNCLASSIFIED"];
const RANK = { NONE: 0, PATCH: 1, MINOR: 2, MAJOR: 3 };
const RELEASE_ID_RE = /^[a-z0-9][a-z0-9-]{2,63}$/;

const USAGE = `Usage: node scripts/release-management/prepare-release.mjs --release <id> --pr <N>:<IMPACT> [--pr ...] [options]

Release preparation (read-only dry run by default):
  - explicit PR impact input: NONE | PATCH | MINOR | MAJOR | UNCLASSIFIED
  - highest-impact aggregation (UNCLASSIFIED blocks the candidate)
  - deterministic next version and proposed package.json / package-lock.json / changelog
  - footer contract plus hypothetical build-identity verification
  - report and auditlog traceability, idempotency and duplicate-release protection

Required:
  --release <id>     Release candidate id (slug, e.g. rel-2026-12-01)
  --pr <N>:<IMPACT>  Repeatable. Explicit classification per pull request

Options:
  --note <N>:<text>  Changelog bullet text for one PR (repeatable)
  --date <date>      Release date YYYY-MM-DD (default: today, UTC); must not be older
                     than the newest changelog entry (forward-only)
  --title <text>     Changelog title (default: "Release <next version>")
  --root <dir>       Repository root (default: repository containing this script)
  --write            Apply the proposal. Only allowed outside a git checkout (fixtures);
                     release execution requires a separate human approval.
  --help             Show this help

Exit codes:
  0  prepared / already prepared (idempotent) / no release required (NONE)
  1  blocked (UNCLASSIFIED, lock drift, duplicate PR, conflicting candidate, date order, footer)
  2  malformed input (arguments, JSON, version)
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
    write: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--write") opts.write = true;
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
      opts.title = value.trim();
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
  if (!existsSync(absolute)) {
    if (optional) return null;
    throw new MalformedError(`${relativePath} not found under ${root}`);
  }
  try {
    return JSON.parse(readFileSync(absolute, "utf8"));
  } catch (error) {
    throw new MalformedError(`${relativePath} is not valid JSON: ${error.message}`);
  }
}

function aggregateImpact(prs) {
  let best = "NONE";
  for (const { impact } of prs) {
    if (impact === "UNCLASSIFIED") return { category: "UNCLASSIFIED", reason: `PR #${prs.find((entry) => entry.impact === "UNCLASSIFIED").pr} is unclassified` };
    if (RANK[impact] > RANK[best]) best = impact;
  }
  return { category: best, reason: `highest classification among ${prs.length} PR(s)` };
}

// Idempotency compares the declared inputs (date + explicit PR classifications),
// not the derived version: after a write the base version moved on, so a repeated
// invocation must still be recognised as the same candidate.
function candidateSignature({ date, prs }) {
  return JSON.stringify({
    date,
    prs: [...prs]
      .map((entry) => ({ pr: entry.pr, impact: entry.impact, note: entry.note ?? null }))
      .sort((a, b) => a.pr - b.pr),
  });
}

function recordSignature(record) {
  return candidateSignature({ date: record.date, prs: record.prs });
}

function loadLedger(root) {
  const ledger = readJson(root, LEDGER_REL, { optional: true });
  if (ledger === null) return { schemaVersion: LEDGER_SCHEMA, releases: [] };
  if (!ledger || typeof ledger !== "object" || !Array.isArray(ledger.releases)) {
    throw new MalformedError(`${LEDGER_REL} must be an object with a "releases" array`);
  }
  return ledger;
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

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }

  const findings = [];
  const info = [];

  // --- idempotency: repeated identical candidate is a no-op ---
  const ledger = loadLedger(opts.root);
  const existing = ledger.releases.find((entry) => entry.releaseId === opts.release) || null;
  if (existing && recordSignature(existing) === candidateSignature({
    date: opts.date,
    prs: opts.prs.map((entry) => ({ ...entry, note: opts.notes.get(entry.pr) ?? null })),
  })) {
    console.log("release preparation: already prepared (idempotent no-op)");
    console.log(`  release: ${opts.release}`);
    console.log(`  version: ${existing.version}`);
    console.log("  mode: no files modified");
    return 0;
  }

  // --- authoritative version source ---
  const pkg = readJson(opts.root, "package.json");
  const currentVersion = typeof pkg.version === "string" ? pkg.version : String(pkg.version);
  if (!isValidSemver(currentVersion)) {
    findings.push(`package.json version ${JSON.stringify(pkg.version)} is not strict SemVer`);
  }

  // --- lock synchronization (both fields) ---
  const lock = readJson(opts.root, "package-lock.json");
  const packagesEntry = lock.packages && typeof lock.packages === "object" ? lock.packages[""] : undefined;
  for (const [label, value] of [
    ['package-lock.json "version"', lock.version],
    ['package-lock.json packages[""].version', packagesEntry && packagesEntry.version],
  ]) {
    if (value === undefined) findings.push(`${label} is missing`);
    else if (String(value) !== currentVersion) findings.push(`${label} ${JSON.stringify(value)} does not match package.json ${JSON.stringify(currentVersion)}`);
  }

  // --- changelog and forward-only date ---
  const changelogPath = join(opts.root, "docs", "CHANGELOG.md");
  if (!existsSync(changelogPath)) throw new MalformedError("docs/CHANGELOG.md not found");
  const changelog = readFileSync(changelogPath, "utf8");
  const releaseEntries = parseReleaseEntries(changelog);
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

  // --- duplicate / concurrent release protection (existing id resolved above) ---
  if (existing) {
    findings.push(`release id ${opts.release} is already prepared with different content — choose a new id or use the existing plan`);
  } else {
    for (const entry of ledger.releases) {
      for (const { pr } of opts.prs) {
        if (entry.prs.some((prior) => prior.pr === pr)) {
          findings.push(`PR #${pr} is already part of release ${entry.releaseId} — duplicate release protection`);
        }
      }
      if (nextVersion !== null && entry.version === nextVersion && entry.baseVersion === currentVersion) {
        findings.push(`another prepared candidate (${entry.releaseId}) already targets version ${nextVersion} — merge the candidates or choose a distinct impact`);
      }
    }
  }

  // --- footer contract + hypothetical build identity ---
  const footerPath = join(opts.root, "src", "components", "Footer.tsx");
  if (!existsSync(footerPath)) throw new MalformedError("src/components/Footer.tsx not found");
  const footer = inspectFooter(readFileSync(footerPath, "utf8"));
  if (!footer.found) findings.push('Footer.tsx: <p className="footer-version"> paragraph not found');
  else if (!footer.orderOk) findings.push(`Footer.tsx: footer field order is "${footer.actualOrder}", expected "version · env · branch · commitSha"`);

  let hypothetical = null;
  if (nextVersion !== null) {
    const dynamic = runBuildInfo(opts.root);
    if (dynamic.ok) {
      const identity = {
        version: nextVersion,
        env: JSON.parse(dynamic.definitions.__APP_ENV__),
        branch: JSON.parse(dynamic.definitions.__APP_BRANCH__),
        commitSha: JSON.parse(dynamic.definitions.__APP_COMMIT_SHA__),
      };
      const rendered = renderIdentity(identity);
      const parsed = parseIdentityText(rendered);
      if (!parsed.ok) findings.push(`hypothetical footer rejected: ${parsed.reason}`);
      else hypothetical = rendered;
    }
  }

  if (aggregate.category === "NONE" && findings.length === 0) {
    console.log("release preparation: no release required (aggregate impact NONE)");
    console.log(`  release: ${opts.release}`);
    console.log(`  current version: ${currentVersion} (unchanged)`);
    console.log(`  pr impacts: ${opts.prs.map((entry) => `#${entry.pr} ${entry.impact}`).join(", ")}`);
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
  const auditlogLine = `${opts.date} · ${opts.release} — RELEASE-KANDIDAT: ${currentVersion} → ${nextVersion} (${aggregate.category}; ${opts.prs.map((entry) => `#${entry.pr} ${entry.impact}`).join(", ")}) — Freigabe/Ausführung offen`;

  console.log("release preparation: dry-run (read-only)");
  console.log(`  release: ${opts.release}`);
  console.log(`  date: ${opts.date}`);
  console.log(`  current version: ${currentVersion}`);
  console.log(`  pr impacts: ${opts.prs.map((entry) => `#${entry.pr} ${entry.impact}`).join(", ")}`);
  console.log(`  aggregate impact: ${aggregate.category}`);
  console.log(`  next version: ${nextVersion}`);
  console.log(`  package.json: "version": ${JSON.stringify(nextVersion)}`);
  console.log(`  package-lock.json: "version" and packages[""].version -> ${nextVersion}`);
  console.log(`  changelog: insert line "${opts.date} — ${title}" with ${opts.prs.length} bullet(s)`);
  console.log(`  footer: contract ok${hypothetical ? `; hypothetical "${hypothetical}"` : " (dynamic build metadata unavailable)"}`);
  console.log(`  trace: report=${reportPath}`);
  console.log(`  trace: auditlog=${auditlogLine}`);
  info.push(`impact reason: ${aggregate.reason}`);

  if (!opts.write) {
    console.log("  mode: dry-run (no files modified; --write is fixture-only)");
    for (const line of info) console.log(`  + ${line}`);
    return 0;
  }

  // --- explicit write mode (fixtures only) ---
  if (existsSync(join(opts.root, ".git"))) {
    throw new MalformedError(
      "--write refused: git checkout detected (release execution needs an explicit human approval; this module prepares fixtures only)"
    );
  }

  pkg.version = nextVersion;
  writeJson(opts.root, "package.json", pkg);
  lock.version = nextVersion;
  if (lock.packages && lock.packages[""]) lock.packages[""].version = nextVersion;
  writeJson(opts.root, "package-lock.json", lock);
  writeFileSync(changelogPath, insertChangelogEntry(changelog, block), "utf8");

  ledger.releases.push({
    releaseId: opts.release,
    date: opts.date,
    baseVersion: currentVersion,
    version: nextVersion,
    impact: aggregate.category,
    prs: opts.prs.map((entry) => ({ pr: entry.pr, impact: entry.impact, note: opts.notes.get(entry.pr) ?? null })),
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
