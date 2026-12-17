// Adapter 1: PR classification and metadata via existing release-management validator.
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CollectorError } from "../errors.mjs";
import { isSafeReportPath } from "../trusted.mjs";
import { makeCheck, makeReference } from "./common.mjs";

const VALIDATOR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "release-management",
  "check-pr-classification.mjs"
);

export const metadata = Object.freeze({
  adapterId: "pr-classification",
  format: "markdown",
  supportedSourceFormat: "PR body Markdown with the release-classification block; validated by scripts/release-management/check-pr-classification.mjs",
  requiredProvenance: "Trusted repository root, PR number, package repository identity; validator verifies report reference and changelog rule.",
  actuallyTestedSha: "Context testedSha is bound by collector manifest; report path reference is commit-bound.",
  freshness: "Evaluated at collection time by the existing validator.",
  trustClassification: "trusted-structured validator output (untrusted input text handled read-only).",
  statusMapping: {
    "validator exit 0": "PASS",
    "validator exit 1": "FAIL",
    "validator exit 2": "malformed package (CollectorError)",
    "missing source": "NO_DATA",
  },
  unsupportedCategories: ["No arbitrary PR narrative is converted to PASS evidence."],
  missingDataBehavior: "Missing/malformed validator output fails closed or maps to NO_DATA; never inferred PASS.",
});

function field(body, name) {
  const match = new RegExp(`^-\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:\\s*(.+)$`, "im").exec(body);
  return match ? match[1].trim() : null;
}

export function collect(body, context) {
  if (typeof body !== "string" || body.trim() === "") {
    throw new CollectorError("PR_CLASSIFICATION_MALFORMED", "PR classification body is missing or not Markdown text");
  }
  const args = [VALIDATOR, "--root", context.repoRoot, "--body-file", context.sourcePath];
  if (Number.isInteger(context.pullRequestNumber) && context.pullRequestNumber > 0) {
    args.push("--pr", String(context.pullRequestNumber));
  }
  const result = spawnSync(process.execPath, args, { cwd: context.repoRoot, encoding: "utf8" });
  if (result.status === null || result.status >= 2) {
    throw new CollectorError("PR_CLASSIFICATION_MALFORMED", "Existing PR classification validator reported malformed input");
  }
  const status = result.status === 0 ? "PASS" : "FAIL";
  const taskId = field(body, "Task ID") ?? "NOT_APPLICABLE";
  const impact = field(body, "Release impact") ?? "NOT_APPLICABLE";
  const approval = field(body, "Release approval status") ?? "NOT_APPLICABLE";
  const reportPath = field(body, "Report reference");
  const references = [];
  if (reportPath && isSafeReportPath(reportPath)) {
    references.push(
      makeReference({
        id: "ref-pr-report",
        label: "PR classification report",
        reference: reportPath,
        context,
        link: { kind: "report-path", path: reportPath },
      })
    );
  }
  return {
    checks: [
      makeCheck({
        context,
        id: "pr-classification",
        name: "PR classification and metadata",
        category: "governance",
        status,
        details: `Existing PR classification validator exit ${result.status}; task ${taskId}; impact ${impact}; approval ${approval}`,
        evidenceRef: references.length ? "ref-pr-report" : undefined,
      }),
    ],
    references,
    metrics: [],
  };
}
