// Single release-consistency validation routine (JM-REL-01D/01E).
//
// Consumed by both CLIs — check-version-consistency.mjs (reporting frontend)
// and check-release-readiness.mjs (gate frontend). There is deliberately no
// second implementation of the rules and no second readiness calculation.
//
// Read-only: reads package.json, package-lock.json, src/components/Footer.tsx,
// docs/CHANGELOG.md, docs/AI_AUDITLOG.md. Never writes, never calls git.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MalformedError } from "./index-core.mjs";
import {
  isValidSemver,
  parseReleaseEntries,
  checkReleaseOrdering,
  checkCoverage,
  validateExceptions,
} from "./changelog.mjs";
import { CHANGELOG_COVERAGE_EXCEPTIONS } from "./changelog-exceptions.mjs";

export const FOOTER_REL = join("src", "components", "Footer.tsx");
export const CHANGELOG_REL = join("docs", "CHANGELOG.md");
export const AUDITLOG_REL = join("docs", "AI_AUDITLOG.md");
export const REPORT_INDEX_REL = join("docs", "release-management", "REPORT_INDEX.json");

const EXPECTED_FOOTER_ROLES = ["label", "version", "env", "branch", "commitSha"];
const ROLE_BY_EXPRESSION = {
  't("footer.version")': "label",
  version: "version",
  env: "env",
  branch: "branch",
  commitSha: "commitSha",
};

export function readRequired(root, relativePath) {
  const absolute = join(root, relativePath);
  if (!existsSync(absolute)) throw new MalformedError(`${relativePath} not found under ${root}`);
  try {
    return readFileSync(absolute, "utf8");
  } catch (error) {
    throw new MalformedError(`${relativePath} is not readable: ${error.message}`);
  }
}

export function readJson(root, relativePath) {
  const text = readRequired(root, relativePath);
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new MalformedError(`${relativePath} is not valid JSON: ${error.message}`);
  }
}

// Extracts the rendered field order of the build-identity paragraph. Only the
// rendered JSX expression order is the contract — the destructuring order in
// Footer.tsx is irrelevant.
export function inspectFooter(footerSource) {
  const block = footerSource.match(/<p\s+className="footer-version">([\s\S]*?)<\/p>/);
  if (!block) return { found: false };

  const inner = block[1].replace(/\s+/g, " ").trim();
  const matches = [...inner.matchAll(/\{([^{}]*)\}/g)].map((match) => ({
    expression: match[1].trim().replace(/'/g, '"'),
    index: match.index,
    length: match[0].length,
  }));
  const roles = matches.map((match) => ROLE_BY_EXPRESSION[match.expression] || `unknown:${match.expression}`);

  // Separators: the label is followed by a plain space, the four identity
  // fields are separated by " · " (contract: "Version {v} · {env} · {branch} · {sha}").
  const separatorProblems = [];
  for (let i = 1; i < matches.length; i++) {
    if (roles[i - 1] === "label") continue;
    const between = inner.slice(matches[i - 1].index + matches[i - 1].length, matches[i].index);
    if (!/^\s*·\s*$/.test(between)) {
      separatorProblems.push(
        `Footer.tsx: expected " · " between ${roles[i - 1]} and ${roles[i]}, found ${JSON.stringify(between)}`
      );
    }
  }

  const orderOk =
    roles.length === EXPECTED_FOOTER_ROLES.length &&
    roles.every((role, index) => role === EXPECTED_FOOTER_ROLES[index]);

  return {
    found: true,
    roles,
    orderOk,
    separatorProblems,
    actualOrder: roles.filter((role) => role !== "label").join(" · "),
  };
}

export function collectConsistencyFindings(root, { exceptions = CHANGELOG_COVERAGE_EXCEPTIONS } = {}) {
  const pkg = readJson(root, "package.json");
  const lock = readJson(root, "package-lock.json");
  const footerSource = readRequired(root, FOOTER_REL);
  const changelog = readRequired(root, CHANGELOG_REL);
  const auditlog = readRequired(root, AUDITLOG_REL);

  const findings = [];
  const info = [];

  // --- package.json version: strict SemVer ---
  const pkgVersion = typeof pkg.version === "string" ? pkg.version : String(pkg.version);
  if (!isValidSemver(pkgVersion)) {
    findings.push(
      `package.json version ${JSON.stringify(pkg.version)} is not strict SemVer (expected X.Y.Z)`
    );
  } else {
    info.push(`package.json version: ${pkgVersion} (strict SemVer)`);
  }

  // --- package-lock.json: both version fields validated independently ---
  const lockRootVersion = lock.version;
  const lockPackages = lock.packages && typeof lock.packages === "object" ? lock.packages[""] : undefined;
  const lockPackagesVersion = lockPackages && typeof lockPackages === "object" ? lockPackages.version : undefined;

  if (lockRootVersion === undefined) {
    findings.push('package-lock.json "version" is missing');
  } else if (String(lockRootVersion) !== pkgVersion) {
    findings.push(
      `package-lock.json "version" ${JSON.stringify(lockRootVersion)} does not match package.json ${JSON.stringify(pkgVersion)}`
    );
  } else {
    info.push(`package-lock.json "version": ${lockRootVersion}`);
  }

  if (lockPackagesVersion === undefined) {
    findings.push('package-lock.json packages[""].version is missing');
  } else if (String(lockPackagesVersion) !== pkgVersion) {
    findings.push(
      `package-lock.json packages[""].version ${JSON.stringify(lockPackagesVersion)} does not match package.json ${JSON.stringify(pkgVersion)}`
    );
  } else {
    info.push(`package-lock.json packages[""].version: ${lockPackagesVersion}`);
  }

  // --- Footer build identity order ---
  const footer = inspectFooter(footerSource);
  if (!footer.found) {
    findings.push('Footer.tsx: <p className="footer-version"> paragraph not found');
  } else {
    if (!footer.orderOk) {
      findings.push(
        `Footer.tsx: footer field order is "${footer.actualOrder}", expected "version · env · branch · commitSha"`
      );
    }
    findings.push(...footer.separatorProblems);
    if (footer.orderOk && footer.separatorProblems.length === 0) {
      info.push("Footer.tsx: order version · env · branch · commitSha");
    }
  }

  // --- changelog ordering ---
  const entries = parseReleaseEntries(changelog);
  const orderingViolations = checkReleaseOrdering(entries);
  for (const violation of orderingViolations) {
    findings.push(
      `changelog ordering: line ${violation.line} (${violation.date}) is newer than preceding release entry at line ${violation.previousLine} (${violation.previousDate})`
    );
  }
  if (entries.length === 0) {
    findings.push("changelog ordering: no release entry (YYYY-MM-DD — Title) found in docs/CHANGELOG.md");
  } else if (orderingViolations.length === 0) {
    info.push(`changelog ordering: ${entries.length} release entries, newest-first`);
  }

  // --- exception registry hygiene ---
  for (const problem of validateExceptions(exceptions)) {
    findings.push(`changelog exception registry: ${problem}`);
  }

  // --- auditlog PR coverage ---
  const coverage = checkCoverage({ changelogText: changelog, auditlogText: auditlog, exceptions });
  for (const record of coverage.unresolved) {
    findings.push(
      `changelog coverage unresolved: PR #${record.pr} (auditlog line ${record.line}) is not documented in docs/CHANGELOG.md and has no explicit exception`
    );
  }
  // Stale exceptions are informational: they cannot hide a coverage gap (the
  // PR is simply not referenced by the auditlog) and must not block a gate that
  // is also run against fixture roots. The real-repository registry integrity is
  // asserted by the test suite instead.
  for (const stale of coverage.staleExceptions) {
    info.push(
      `stale exception (informational): PR #${stale.pr} has an exception but no auditlog PR record`
    );
  }
  info.push(
    `changelog coverage: ${coverage.records.length} auditlog PRs, ${coverage.covered.length} covered, ${coverage.excepted.length} excepted, ${coverage.unresolved.length} unresolved`
  );

  return { findings, info, details: { pkgVersion, footer, entries, coverage, changelog } };
}

// Release impact is derived only from pending "Unreleased" sections that sit
// above the newest dated release entry. Historical Unreleased sections in the
// append-only appendix never influence the proposal.
//
// REL-F14: pending changes that cannot be classified are reported as
// UNCLASSIFIED — never silently as NONE. UNCLASSIFIED blocks the readiness gate
// and yields no version proposal (policy: docs/release-management/RELEASES.md).
export function classifyPendingImpact(changelog) {
  const entries = parseReleaseEntries(changelog);
  const firstReleaseLine = entries.length ? entries[0].line : Number.POSITIVE_INFINITY;
  const lines = String(changelog).split("\n");

  const pendingLines = [];
  let inPending = false;
  for (let i = 0; i < Math.min(lines.length, firstReleaseLine - 1); i++) {
    const line = lines[i];
    if (/^(?:##\s+)?Unreleased\b/.test(line)) {
      inPending = true;
      continue;
    }
    if (/^(?:##\s+)?\d{4}-\d{2}-\d{2}\s+—/.test(line)) inPending = false;
    if (inPending) pendingLines.push(line);
  }

  const pending = pendingLines.join("\n").trim();
  if (pending === "") {
    return {
      category: "NONE",
      reason: "no pending Unreleased section above the newest release entry",
      basisLines: [],
    };
  }

  const basisLines = pendingLines
    .map((line, index) => ({ line, number: index + 1 }))
    .filter(({ line }) => line.trim() !== "")
    .map(({ number }) => number);

  if (/breaking change|breaking:|inkompatibel/i.test(pending)) {
    return { category: "MAJOR", reason: "pending text declares a breaking change", basisLines };
  }
  if (/\bfeat\b|neue funkt|new feature|feature:/i.test(pending)) {
    return { category: "MINOR", reason: "pending text declares a feature", basisLines };
  }
  if (/\bfix\b|hotfix|bugfix|fehlerbehebung/i.test(pending)) {
    return { category: "PATCH", reason: "pending text declares a fix", basisLines };
  }
  return { category: "UNCLASSIFIED", reason: "pending changes present but no explicit release-impact classification", basisLines };
}
