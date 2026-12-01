#!/usr/bin/env node
// Pull-request release classification gate (JM-REL-01H).
//
// Validates the release classification block of a PR body against the policy in
// docs/release-management/RELEASES.md. Read-only: reads the body file, the
// repository root (report + changelog references) and nothing else.
//
// Missing, malformed or conflicting classifications block the gate (exit 1).
// Exit codes: 0 = pass, 1 = findings, 2 = malformed input.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MalformedError } from "./lib/index-core.mjs";
import { checkReportPath } from "./lib/safe-path.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = resolve(HERE, "..", "..");

const IMPACTS = ["NONE", "PATCH", "MINOR", "MAJOR", "UNCLASSIFIED"];
const APPROVAL_STATUSES = ["pending", "approved", "not required"];

const FIELDS = [
  { key: "impact", label: "release impact" },
  { key: "task", label: "task id" },
  { key: "report", label: "report reference" },
  { key: "changelog", label: "changelog requirement" },
  { key: "tests", label: "test evidence" },
  { key: "approval", label: "release approval status" },
];

const USAGE = `Usage: node scripts/release-management/check-pr-classification.mjs --body-file <path> [--pr <number>] [--root <dir>]

Read-only PR release-classification gate:
  - Release impact: NONE | PATCH | MINOR | MAJOR | UNCLASSIFIED (UNCLASSIFIED blocks)
  - Task ID: non-empty task identifier
  - Report reference: existing docs/reports/*.md path
  - Changelog requirement: "required" | "not required" (contradictions block)
  - Test evidence: must reference a command or test path
  - Release approval status: pending | approved | not required

Missing, unknown or conflicting classifications block the gate. With
"--pr <number>", a "required" changelog is verified against docs/CHANGELOG.md.

Options:
  --body-file <path>  PR body markdown file (required)
  --pr <number>       Pull request number for changelog coverage verification
  --root <dir>        Repository root (default: repository containing this script)
  --help              Show this help

Exit codes:
  0  classification complete and consistent
  1  findings (missing/conflicting/incomplete classification or documentation)
  2  malformed input (missing body file, unknown argument)
`;

function parseArgs(argv) {
  const opts = { root: DEFAULT_ROOT, bodyFile: null, pr: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--body-file") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--body-file requires a value");
      opts.bodyFile = resolve(value);
    } else if (arg.startsWith("--body-file=")) opts.bodyFile = resolve(arg.slice("--body-file=".length));
    else if (arg === "--pr") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--pr requires a value");
      const pr = Number(value);
      if (!Number.isInteger(pr) || pr <= 0) throw new MalformedError(`--pr ${JSON.stringify(value)} is not a positive pull request number`);
      opts.pr = pr;
    } else if (arg === "--root") {
      const value = argv[++i];
      if (!value) throw new MalformedError("--root requires a value");
      opts.root = resolve(value);
    } else if (arg.startsWith("--root=")) opts.root = resolve(arg.slice("--root=".length));
    else throw new MalformedError(`unknown argument: ${arg}`);
  }
  if (opts.help) return opts;
  if (!opts.bodyFile) throw new MalformedError("--body-file is required");
  return opts;
}

function normalizeLine(line) {
  return line.replace(/^\s*[-*]\s*/, "").replace(/\*\*/g, "").trim();
}

function parseFields(body) {
  const values = new Map();
  for (const line of String(body).split("\n")) {
    const normalized = normalizeLine(line);
    const match = normalized.match(/^([A-Za-z][A-Za-z ]{2,40}?)\s*:\s*(.*)$/);
    if (!match) continue;
    const label = match[1].trim().toLowerCase();
    const field = FIELDS.find((entry) => entry.label === label);
    if (!field) continue;
    const value = match[2].trim();
    if (!values.has(field.key)) values.set(field.key, []);
    values.get(field.key).push(value);
  }
  return values;
}

function extractPath(value) {
  const link = value.match(/\]\(([^)]+)\)/);
  const raw = link ? link[1] : value;
  return raw.replace(/[`'"]/g, "").split(/\s+/)[0].trim();
}

function verify({ body, pr, root }) {
  const findings = [];
  const info = [];
  const values = parseFields(body);

  // presence + conflicts
  const resolved = {};
  for (const field of FIELDS) {
    const entries = values.get(field.key) || [];
    if (entries.length === 0) {
      findings.push(`missing classification field: ${field.label}`);
      continue;
    }
    const distinct = [...new Set(entries.map((value) => value.trim().toLowerCase()))];
    if (distinct.length > 1) {
      findings.push(`conflicting values for ${field.label}: ${entries.map((value) => JSON.stringify(value)).join(" vs ")}`);
      continue;
    }
    // REL-F16: a present but empty field is not a valid classification.
    if (entries[0].trim() === "") {
      findings.push(`empty classification field: ${field.label}`);
      continue;
    }
    resolved[field.key] = entries[0].trim();
  }

  // impact
  const impact = resolved.impact ? resolved.impact.toUpperCase() : null;
  if (resolved.impact) {
    if (!IMPACTS.includes(impact)) {
      findings.push(`unknown release impact ${JSON.stringify(resolved.impact)} (allowed: ${IMPACTS.join(", ")})`);
    } else if (impact === "UNCLASSIFIED") {
      findings.push("release impact UNCLASSIFIED — classification unresolved (blocks the gate)");
    } else {
      info.push(`impact: ${impact}`);
    }
  }

  // task id
  if (resolved.task) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{2,64}$/.test(resolved.task)) {
      findings.push(`task ID ${JSON.stringify(resolved.task)} is not a valid task identifier`);
    } else {
      info.push(`task: ${resolved.task}`);
    }
  }

  // report reference (canonical containment, no traversal, no symlinks)
  if (resolved.report) {
    const reportPath = extractPath(resolved.report);
    const checked = checkReportPath(root, reportPath, { requireExists: true });
    if (!checked.ok) {
      findings.push(`report reference ${JSON.stringify(reportPath)} ${checked.reason}`);
    } else {
      info.push(`report: ${checked.path}`);
    }
  }

  // changelog requirement
  if (resolved.changelog) {
    const requirement = resolved.changelog.toLowerCase();
    if (!/^not required\b/.test(requirement) && !/^required\b/.test(requirement)) {
      findings.push(`changelog requirement must be "required" or "not required", got ${JSON.stringify(resolved.changelog)}`);
    } else if (/^not required\b/.test(requirement)) {
      if (impact && impact !== "NONE") {
        findings.push(`changelog requirement "not required" contradicts release impact ${impact} (product changes need a changelog entry)`);
      } else {
        info.push("changelog: not required");
      }
    } else {
      if (pr === null) {
        findings.push('changelog requirement "required" cannot be verified without --pr');
      } else {
        const changelogPath = join(root, "docs", "CHANGELOG.md");
        if (!existsSync(changelogPath)) {
          findings.push("docs/CHANGELOG.md not found");
        } else {
          const changelog = readFileSync(changelogPath, "utf8");
          if (new RegExp(`(^|[^0-9])#${pr}(?![0-9])`).test(changelog)) {
            info.push(`changelog: #${pr} documented`);
          } else {
            findings.push(`changelog entry for PR #${pr} is missing (required by the classification)`);
          }
        }
      }
    }
  }

  // test evidence
  if (resolved.tests) {
    if (!/(npx\s|npm\s|node\s|vitest|tests\/|src\/|docs\/)/i.test(resolved.tests)) {
      findings.push("test evidence must reference a command or a test path");
    } else {
      info.push(`test evidence: ${resolved.tests}`);
    }
  }

  // approval status
  if (resolved.approval) {
    const approval = resolved.approval.toLowerCase().replace(/\s+/g, " ").trim();
    if (!APPROVAL_STATUSES.some((status) => approval === status || approval.startsWith(`${status} `))) {
      findings.push(`release approval status must be one of ${APPROVAL_STATUSES.join(", ")}, got ${JSON.stringify(resolved.approval)}`);
    } else {
      info.push(`approval: ${approval}`);
    }
  }

  return { findings, info };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  if (!existsSync(opts.bodyFile)) throw new MalformedError(`body file not found: ${opts.bodyFile}`);
  let body;
  try {
    body = readFileSync(opts.bodyFile, "utf8");
  } catch (error) {
    throw new MalformedError(`body file is not readable: ${error.message}`);
  }

  const { findings, info } = verify({ body, pr: opts.pr, root: opts.root });
  if (findings.length === 0) {
    console.log("PR classification: PASS");
    for (const line of info) console.log(`  - ${line}`);
    return 0;
  }
  console.log(`PR classification: FAIL — ${findings.length} finding(s)`);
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
