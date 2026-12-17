// Adapter 6: task-specific audit and execution report references.
import { CollectorError } from "../errors.mjs";
import { ensureSafeReportPath, ensureSha, isNonNegativeInteger, makeCheck, makeReference } from "./common.mjs";

export const metadata = Object.freeze({
  adapterId: "task-reports",
  format: "json",
  supportedSourceFormat: "Structured report-reference JSON {reports:[{path, commitSha, label?}]}; no report contents.",
  requiredProvenance: "Allowlisted docs/reports markdown path, full commit SHA equal to testedSha, repository binding from manifest.",
  actuallyTestedSha: "Each report commitSha must equal context.testedSha.",
  freshness: "Same tested commit only; paths are commit-bound trusted references.",
  trustClassification: "validated structured references only (no arbitrary file inclusion).",
  statusMapping: {
    "one or more valid references": "PASS",
    "empty report list": "NO_DATA",
    "invalid path/SHA": "malformed package (CollectorError)",
  },
  unsupportedCategories: ["No report body, auditlog contents, raw logs or arbitrary repository paths are included."],
  missingDataBehavior: "Empty list maps to NO_DATA; malformed paths reference a fail-closed error.",
});

export function collect(payload, context) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new CollectorError("TASK_REPORTS_MALFORMED", "Task report references must be a JSON object");
  }
  for (const key of Object.keys(payload)) {
    if (key !== "reports") throw new CollectorError("TASK_REPORTS_MALFORMED", "Unknown task-report field");
  }
  if (!Array.isArray(payload.reports) || payload.reports.length > 20) {
    throw new CollectorError("TASK_REPORTS_MALFORMED", "reports must be an array of at most 20 entries");
  }
  const references = [];
  payload.reports.forEach((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new CollectorError("TASK_REPORTS_MALFORMED", "Each report reference must be an object");
    }
    for (const key of Object.keys(entry)) {
      if (!["path", "label", "commitSha"].includes(key)) {
        throw new CollectorError("TASK_REPORTS_MALFORMED", "Unknown report reference field");
      }
    }
    const path = ensureSafeReportPath(entry.path, `reports[${index}].path`);
    const commitSha = ensureSha(entry.commitSha, context, `reports[${index}].commitSha`);
    if (entry.label !== undefined && typeof entry.label !== "string") {
      throw new CollectorError("TASK_REPORTS_MALFORMED", "Report label must be a string");
    }
    references.push(
      makeReference({
        id: `ref-report-${index + 1}`,
        label: entry.label ?? `Task report ${index + 1}`,
        reference: path,
        context: { ...context, testedSha: commitSha },
        link: { kind: "report-path", path },
      })
    );
  });
  const status = references.length > 0 ? "PASS" : "NO_DATA";
  const metrics = [{ label: "Task report references", value: references.length }];
  if (!isNonNegativeInteger(references.length)) throw new CollectorError("TASK_REPORTS_MALFORMED", "Invalid count");
  return {
    checks: [
      makeCheck({
        context,
        id: "task-reports",
        name: "Task-specific report references",
        category: "governance",
        status,
        details: references.length ? `Validated ${references.length} commit-bound task report reference(s)` : "No task report references supplied",
        evidenceRef: references.length ? "ref-report-1" : undefined,
      }),
    ],
    references,
    metrics,
  };
}
