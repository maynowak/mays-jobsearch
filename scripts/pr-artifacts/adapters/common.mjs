// Shared adapter helpers and provenance guards.

import { CollectorError } from "../errors.mjs";
import { isSafeReportPath } from "../trusted.mjs";

export const REPOSITORY_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;
export const SHA_RE = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
export const WORKFLOW_RUN_ID_RE = /^[1-9][0-9]{0,19}$/;

export function ensureRepository(value, context, field = "repository") {
  if (typeof value !== "string" || !REPOSITORY_RE.test(value)) {
    throw new CollectorError("INVALID_REPOSITORY", `${field} must use OWNER/REPO form`);
  }
  if (value.toLowerCase() !== String(context.repository).toLowerCase()) {
    throw new CollectorError("PROVENANCE_REPOSITORY_MISMATCH", `${field} does not match the trusted repository`);
  }
  return value;
}

export function ensureSha(value, context, field = "commitSha") {
  if (typeof value !== "string" || !SHA_RE.test(value)) {
    throw new CollectorError("INVALID_SHA", `${field} must be a full 40/64 lowercase hex SHA`);
  }
  if (value !== context.testedSha) {
    throw new CollectorError("PROVENANCE_SHA_MISMATCH", `${field} does not match the actually tested SHA`);
  }
  return value;
}

export function ensureWorkflowRunId(value, context, field = "id") {
  const text = typeof value === "number" ? String(value) : value;
  if (typeof text !== "string" || !WORKFLOW_RUN_ID_RE.test(text)) {
    throw new CollectorError("INVALID_WORKFLOW_RUN_ID", `${field} must be a positive numeric workflow run id`);
  }
  if (context.workflowRunId !== undefined && String(context.workflowRunId) !== text) {
    throw new CollectorError("PROVENANCE_RUN_ID_MISMATCH", `${field} does not match the trusted workflow run id`);
  }
  return text;
}

export function ensureWorkflowAttempt(value, context, field = "run_attempt") {
  if (!Number.isInteger(value) || value < 1 || value > 100) {
    throw new CollectorError("INVALID_WORKFLOW_RUN_ATTEMPT", `${field} must be an integer from 1 to 100`);
  }
  if (context.workflowRunAttempt !== undefined && context.workflowRunAttempt !== value) {
    throw new CollectorError("PROVENANCE_RUN_ATTEMPT_MISMATCH", `${field} does not match the trusted workflow run attempt`);
  }
  return value;
}

export function ensurePullRequestNumber(value, context, field = "pullRequestNumber") {
  if (!Number.isInteger(value) || value < 1) {
    throw new CollectorError("INVALID_PR_NUMBER", `${field} must be a positive integer`);
  }
  if (context.pullRequestNumber !== undefined && value !== context.pullRequestNumber) {
    throw new CollectorError("PROVENANCE_PR_MISMATCH", `${field} does not match the trusted pull request number`);
  }
  return value;
}

export function ensureSafeReportPath(value, field = "path") {
  if (!isSafeReportPath(value)) {
    throw new CollectorError("UNSAFE_REPORT_PATH", `${field} is not an allowlisted docs/reports markdown path`);
  }
  return value;
}

export function makeReference({ id, label, reference, context, link }) {
  return {
    id,
    label,
    reference,
    commitSha: context.testedSha,
    ...(link ? { link } : {}),
  };
}

export function makeCheck({ id, name, category, status, details, context, evidenceRef }) {
  return {
    id,
    name,
    category,
    status,
    ...(details !== undefined ? { details } : {}),
    testedSha: context.testedSha,
    ...(evidenceRef ? { evidenceRef } : {}),
  };
}

export function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}
