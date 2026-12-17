// Controlled trusted-reference validation and URL generation.
// Only structured same-repository identifiers can produce clickable links;
// free-text evidence URLs remain rejected by sanitize.mjs.

import { ALLOWED_REFERENCE_LINK_FIELDS, TRUSTED_LINK_KIND_SET } from "./constants.mjs";
import { isPlainObject } from "./sanitize.mjs";

const REPOSITORY_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;
const SHA_RE = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const REPORT_PATH_RE = /^docs\/reports\/[A-Za-z0-9][A-Za-z0-9._/-]*\.md$/;
const WORKFLOW_RUN_ID_RE = /^[1-9][0-9]{0,19}$/;

export function isSafeReportPath(value) {
  if (typeof value !== "string" || value.length > 240) return false;
  if (!REPORT_PATH_RE.test(value)) return false;
  if (value.includes("\\") || value.includes("%") || value.includes("//")) return false;
  const segments = value.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) return false;
  return true;
}

export function validateTrustedLink(link, context) {
  const errors = [];
  if (!isPlainObject(link)) {
    return { ok: false, errors: [{ code: "INVALID_TRUSTED_LINK", message: "Trusted link must be a structured object" }] };
  }
  for (const key of Object.keys(link)) {
    if (!ALLOWED_REFERENCE_LINK_FIELDS.includes(key)) {
      errors.push({ code: "INVALID_TRUSTED_LINK", message: "Unknown trusted link field" });
    }
  }
  if (!TRUSTED_LINK_KIND_SET.has(link.kind)) {
    errors.push({ code: "INVALID_TRUSTED_LINK", message: "Unsupported trusted link kind" });
    return { ok: false, errors };
  }
  if (link.kind === "report-path") {
    if (!isSafeReportPath(link.path)) {
      errors.push({ code: "UNSAFE_REPORT_PATH", message: "Report path must be an allowlisted docs/reports markdown path" });
    }
    if (!SHA_RE.test(String(context.testedSha ?? ""))) {
      errors.push({ code: "INVALID_TRUSTED_LINK", message: "Report path link requires a valid tested commit" });
    }
  } else if (link.path !== undefined) {
    errors.push({ code: "INVALID_TRUSTED_LINK", message: "Only report-path links may carry a path" });
  }
  if (link.kind === "pr") {
    if (!Number.isInteger(context.pullRequestNumber) || context.pullRequestNumber < 1) {
      errors.push({ code: "INVALID_TRUSTED_LINK", message: "PR link requires a positive same-repository PR number" });
    }
  }
  if (link.kind === "commit" && !SHA_RE.test(String(context.testedSha ?? ""))) {
    errors.push({ code: "INVALID_TRUSTED_LINK", message: "Commit link requires a full tested SHA" });
  }
  if (link.kind === "workflow-run") {
    if (
      !WORKFLOW_RUN_ID_RE.test(String(context.workflowRunId ?? "")) ||
      !Number.isInteger(context.workflowRunAttempt) ||
      context.workflowRunAttempt < 1 ||
      context.workflowRunAttempt > 100
    ) {
      errors.push({
        code: "INVALID_TRUSTED_LINK",
        message: "Workflow link requires validated workflow run ID and attempt provenance",
      });
    }
  }
  if (!REPOSITORY_RE.test(String(context.repository ?? ""))) {
    errors.push({ code: "INVALID_TRUSTED_LINK", message: "Trusted link requires a valid same-repository identity" });
  }
  return errors.length === 0 ? { ok: true, errors: [] } : { ok: false, errors };
}

export function buildTrustedLink(link, context) {
  const result = validateTrustedLink(link, context);
  if (!result.ok) throw new Error(result.errors[0].message);
  const repo = context.repository;
  if (link.kind === "pr") return `https://github.com/${repo}/pull/${context.pullRequestNumber}`;
  if (link.kind === "commit") return `https://github.com/${repo}/commit/${context.testedSha}`;
  if (link.kind === "workflow-run") {
    return `https://github.com/${repo}/actions/runs/${context.workflowRunId}/attempts/${context.workflowRunAttempt}`;
  }
  // report-path: bound to the actually tested commit
  return `https://github.com/${repo}/blob/${context.testedSha}/${link.path}`;
}
