// Shared release-ledger contract (JM-REL-01H, hardened in JM-RELEASE-LEDGER-INTEGRITY-01).
//
// Single source of truth for the ledger schema and commit bindings:
// - prepare-release.mjs uses `loadLedger` fail-closed (exit 2 on malformed input)
// - check-release-readiness.mjs uses `collectLedgerFindings` (blocking findings)
// - verify-release.mjs runs check-release-readiness as one of its steps
//
// A ledger record must identify its exact source commit and, when present, its
// release commit. Commit bindings are validated syntactically everywhere and
// resolved against the repository in git checkouts. `fixture` is only a
// non-git fixture escape hatch; it can never satisfy a real checkout.
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { MalformedError } from "./index-core.mjs";
import { isValidSemver, bumpVersion } from "./changelog.mjs";
import { checkReportPath } from "./safe-path.mjs";

export const LEDGER_REL = join("docs", "release-management", "RELEASES.json");
export const LEDGER_SCHEMA = 1;
export const STATUSES = ["prepared", "applied", "released"];
// Historical ledger records retain their original, read-only lifecycle labels.
export const LEGACY_LEDGER_STATUSES = new Set([
  "superseded-acceptance-failed",
  "superseded-never-released",
  "superseded-by-2.8.0-pending-provider-acceptance",
  "owner-approved",
]);
export const IMPACTS = ["NONE", "PATCH", "MINOR", "MAJOR", "UNCLASSIFIED"];
export const RANK = { NONE: 0, PATCH: 1, MINOR: 2, MAJOR: 3 };
export const RELEASE_ID_RE = /^[a-z0-9][a-z0-9-]{2,63}$/;
// Historical ledger records predate the strict slug rule and use a numeric
// x.y.z suffix. Read compatibility is intentionally limited to that shape;
// new --release IDs still use RELEASE_ID_RE only.
export const LEGACY_RELEASE_ID_RE = /^[a-z0-9][a-z0-9-]{2,50}(?:\.[0-9]+){2}$/;
export const SOURCE_COMMIT_RE = /^([0-9a-f]{7,40}|fixture)$/;
export const RELEASE_COMMIT_RE = /^[0-9a-f]{7,40}$/;

// A candidate may be reused by a later release only when it is provably
// unreleased: superseded status, no tag, no GitHub release and no production deploy.
export const isProvablyUnreleasedSuperseded = (record) =>
  record?.status === "superseded-never-released" &&
  Array.isArray(record.prs) && record.prs.length === 1 &&
  record.tag == null &&
  record.githubRelease == null &&
  (!Array.isArray(record.productionDeployments) || record.productionDeployments.length === 0);

export const isLedgerReleaseId = (value) =>
  value.length <= 64 && (RELEASE_ID_RE.test(value) || LEGACY_RELEASE_ID_RE.test(value));

export function aggregateImpact(prs) {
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

// Internal consistency of a stored record: impact aggregation and version
// derivation must still reproduce the recorded values.
export function validateRecord(record) {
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

function readLedger(root) {
  const absolute = join(root, LEDGER_REL);
  // Read without a separate existence check: check-then-use is a TOCTOU race.
  let text;
  try {
    text = readFileSync(absolute, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new MalformedError(`${LEDGER_REL} not found under ${root} (${error.code || error.message})`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new MalformedError(`${LEDGER_REL} is not valid JSON: ${error.message}`);
  }
}

function assertResolvableCommit(root, sha, label, where, cache) {
  if (!existsSync(join(root, ".git"))) return;
  if (sha === "fixture") {
    throw new MalformedError(`${where}: ${label} ${JSON.stringify(sha)} is not a resolvable commit in this checkout`);
  }
  const cacheKey = `${label}:${sha}`;
  if (!cache.has(cacheKey)) {
    const result = spawnSync("git", ["cat-file", "-e", `${sha}^{commit}`], { cwd: root, encoding: "utf8" });
    cache.set(cacheKey, result.status === 0);
  }
  if (!cache.get(cacheKey)) {
    throw new MalformedError(`${where}: ${label} ${sha} is not a resolvable commit in this checkout`);
  }
}

// Strict ledger schema: structural corruption and unprovable commit bindings
// fail closed (exit 2 in prepare-release), because a damaged ledger cannot be
// used for release decisions.
export function loadLedger(root) {
  const ledger = readLedger(root);
  if (ledger === null) return { schemaVersion: LEDGER_SCHEMA, releases: [] };

  if (!ledger || typeof ledger !== "object" || !Array.isArray(ledger.releases)) {
    throw new MalformedError(`${LEDGER_REL} must be an object with a "releases" array`);
  }
  if (ledger.schemaVersion !== LEDGER_SCHEMA) {
    throw new MalformedError(`${LEDGER_REL} uses schemaVersion ${JSON.stringify(ledger.schemaVersion)}, expected ${LEDGER_SCHEMA}`);
  }

  const ids = new Set();
  const coveredPrs = new Map();
  const commitCache = new Map();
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
    if (record.sourceCommit === undefined || record.sourceCommit === null || record.sourceCommit === "") {
      throw new MalformedError(`${where}: sourceCommit is required`);
    }
    if (!SOURCE_COMMIT_RE.test(String(record.sourceCommit))) throw new MalformedError(`${where}: invalid sourceCommit ${JSON.stringify(record.sourceCommit)}`);
    assertResolvableCommit(root, String(record.sourceCommit), "sourceCommit", where, commitCache);
    if (record.releaseCommit !== undefined && record.releaseCommit !== null) {
      if (!RELEASE_COMMIT_RE.test(String(record.releaseCommit))) {
        throw new MalformedError(`${where}: invalid releaseCommit ${JSON.stringify(record.releaseCommit)}`);
      }
      assertResolvableCommit(root, String(record.releaseCommit), "releaseCommit", where, commitCache);
    }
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

// Shared blocking view for release readiness / release:verify. The schema and
// commit checks are identical to prepare-release; record-derived impact/version
// checks are added so every persisted release decision is reproducible.
export function collectLedgerFindings(root) {
  let ledger;
  try {
    ledger = loadLedger(root);
  } catch (error) {
    if (error instanceof MalformedError) return { ledger: null, findings: [error.message] };
    throw error;
  }
  const findings = [];
  for (const record of ledger.releases) {
    for (const problem of validateRecord(record)) {
      findings.push(`ledger record ${record.releaseId}: ${problem}`);
    }
  }
  return { ledger, findings };
}
