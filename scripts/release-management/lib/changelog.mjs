// Shared release-consistency primitives (JM-REL-01D / JM-REL-01E hardening).
//
// Single source of truth for strict SemVer validation, release-entry ordering,
// auditlog PR coverage detection and explicit exception handling.
// check-version-consistency.mjs and check-release-readiness.mjs both consume
// these helpers — there is deliberately no second implementation.
//
// Read-only: pure functions over text. No filesystem, no git, no network.

// Strict SemVer: X.Y.Z only — no leading zeros, no "v" prefix, no pre-release
// or build metadata. The project ships plain numeric versions (X.Y.Z); anything
// else is reported as a finding instead of being silently accepted.
export const STRICT_SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function isValidSemver(value) {
  return typeof value === "string" && STRICT_SEMVER_RE.test(value);
}

export function parseSemver(value) {
  if (!isValidSemver(value)) return null;
  const [major, minor, patch] = value.split(".").map((part) => Number(part));
  return { major, minor, patch };
}

// Numeric SemVer comparison for forward-only checks (-1 / 0 / 1, null if invalid).
export function compareSemver(a, b) {
  if (!isValidSemver(a) || !isValidSemver(b)) return null;
  const left = parseSemver(a);
  const right = parseSemver(b);
  for (const key of ["major", "minor", "patch"]) {
    if (left[key] !== right[key]) return left[key] < right[key] ? -1 : 1;
  }
  return 0;
}

// Proposed next version for a release impact. Never writes anything: the
// proposal is informational and never an approved release.
export function bumpVersion(current, impact) {
  const parsed = parseSemver(current);
  if (!parsed) return null;
  if (impact === "NONE") return current;
  if (impact === "PATCH") return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
  if (impact === "MINOR") return `${parsed.major}.${parsed.minor + 1}.0`;
  if (impact === "MAJOR") return `${parsed.major + 1}.0.0`;
  return null;
}

// Release entries are the dated lines "YYYY-MM-DD — Title" (optionally rendered
// as a "## " heading). "Unreleased — ..." sections and version-only headings are
// intentionally NOT release entries: the append-only history below the release
// block is not an ordered release list (docs/CHANGELOG.md jumps 2026-10-29 →
// 2026-08-13 in the historical appendix). Ordering is validated on the release
// entries only.
export function parseReleaseEntries(changelogText) {
  const entries = [];
  const lines = String(changelogText).split("\n");
  let fenced = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const match = line.match(/^(?:##\s+)?(\d{4}-\d{2}-\d{2})\s+—\s+(.+?)\s*$/);
    if (match) entries.push({ date: match[1], title: match[2], line: i + 1 });
  }
  return entries;
}

// Release entries must be newest-first. Equal dates are allowed (several
// releases per day); a later line with an older date than its predecessor is a
// genuine ordering violation and is reported with both line numbers.
export function checkReleaseOrdering(entries) {
  const violations = [];
  for (let i = 1; i < entries.length; i++) {
    const previous = entries[i - 1];
    const current = entries[i];
    if (current.date > previous.date) {
      violations.push({
        line: current.line,
        date: current.date,
        title: current.title,
        previousDate: previous.date,
        previousLine: previous.line,
      });
    }
  }
  return violations;
}

// Auditlog PR coverage detection: a PR belongs to the coverage set when the
// auditlog references it as `PR [#N](...)` and the same line does not state an
// open/draft state (e.g. `PR [#25](...) OPEN, not draft`). Merge evidence is
// recorded inline; the first occurrence is used as evidence pointer.
export function detectAuditlogPrs(auditlogText) {
  const found = new Map();
  const lines = String(auditlogText).split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const references = [...line.matchAll(/\bPR\s+\[#(\d+)\]\([^)]*\)/g)];
    if (references.length === 0) continue;
    if (/\b(OPEN|DRAFT|offen)\b/.test(line)) continue;
    for (const reference of references) {
      const pr = Number(reference[1]);
      if (!found.has(pr)) {
        found.set(pr, { pr, line: i + 1, evidence: line.trim().slice(0, 200) });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.pr - b.pr);
}

// A PR number is "covered" when the changelog references `#N` as a standalone
// token (no digit before/after, so #58 does not match #580).
export function changelogMentionsPr(changelogText, pr) {
  return new RegExp(`(^|[^0-9])#${pr}(?![0-9])`).test(String(changelogText));
}

// Exception registry hygiene: every entry must carry a machine-readable type,
// a human reason and verifiable evidence. Empty entries are rejected so the
// registry cannot be used as a silent allow-list.
export function validateExceptions(exceptions) {
  const problems = [];
  const seen = new Set();
  for (const entry of exceptions) {
    if (!Number.isInteger(entry.pr) || entry.pr <= 0) {
      problems.push(`invalid PR number: ${JSON.stringify(entry.pr)}`);
      continue;
    }
    if (seen.has(entry.pr)) problems.push(`duplicate exception for PR #${entry.pr}`);
    seen.add(entry.pr);
    for (const field of ["type", "reason", "evidence"]) {
      if (typeof entry[field] !== "string" || entry[field].trim() === "") {
        problems.push(`exception for PR #${entry.pr} is missing "${field}"`);
      }
    }
  }
  return problems;
}

// Classifies every detected auditlog PR as covered / excepted / unresolved and
// reports exceptions that no longer match any detected PR (registry rot).
export function checkCoverage({ changelogText, auditlogText, exceptions = [] }) {
  const records = detectAuditlogPrs(auditlogText);
  const exceptionByPr = new Map(exceptions.map((entry) => [entry.pr, entry]));
  const covered = [];
  const excepted = [];
  const unresolved = [];
  for (const record of records) {
    if (changelogMentionsPr(changelogText, record.pr)) {
      covered.push(record.pr);
      continue;
    }
    const exception = exceptionByPr.get(record.pr);
    if (exception) {
      excepted.push({ ...record, exception });
      continue;
    }
    unresolved.push(record);
  }
  const detected = new Set(records.map((record) => record.pr));
  const staleExceptions = exceptions.filter((entry) => !detected.has(entry.pr));
  return { records, covered, excepted, unresolved, staleExceptions };
}
