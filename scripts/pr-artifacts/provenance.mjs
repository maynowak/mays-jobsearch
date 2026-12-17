// Trusted GitHub provenance validation. Evidence fields are never trusted
// alone: repository, PR, workflow identity/run/attempt and current head are
// cross-checked against trusted metadata supplied by GitHub/event context.

import { DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS } from "./constants.mjs";
import { isPlainObject } from "./sanitize.mjs";

const STALE_CODES = new Set([
  "CURRENT_HEAD_DRIFT",
  "TESTED_SHA_NOT_CURRENT_HEAD",
  "HEAD_SHA_DRIFT",
  "BASE_SHA_DRIFT",
  "PR_NOT_OPEN",
  "SUPERSEDED_RUN_ATTEMPT",
]);

function add(errors, code, field, message) {
  errors.push({ code, field, message });
}

function repoName(value) {
  if (!value || typeof value !== "object") return null;
  return typeof value.full_name === "string" ? value.full_name : null;
}

export function validateProvenance(evidence, trusted, { allowedWorkflows = DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS } = {}) {
  const errors = [];
  if (!isPlainObject(trusted)) {
    add(errors, "TRUSTED_METADATA_MISSING", "trusted", "Trusted GitHub metadata is required");
    return { ok: false, stale: false, codes: [], errors };
  }
  const pr = trusted.pullRequest;
  const run = trusted.workflowRun;
  if (!isPlainObject(pr)) {
    add(errors, "TRUSTED_METADATA_MISSING", "trusted.pullRequest", "Trusted pull request metadata is required");
  }
  if (!isPlainObject(run)) {
    add(errors, "TRUSTED_METADATA_MISSING", "trusted.workflowRun", "Trusted workflow run metadata is required");
  }
  if (errors.length > 0) {
    return { ok: false, stale: false, codes: errors.map((issue) => issue.code), errors };
  }

  const repository = evidence.repository;
  const prBaseRepo = repoName(pr.base && pr.base.repo);
  const prHeadRepo = repoName(pr.head && pr.head.repo);
  const runRepo = repoName(run.repository);
  const runHeadRepo = repoName(run.head_repository);
  if (prBaseRepo !== repository) {
    add(errors, "PROVENANCE_REPOSITORY_MISMATCH", "pullRequest.base.repo.full_name", "PR base repository does not match evidence repository");
  }
  if (prHeadRepo !== repository || runHeadRepo !== repository) {
    add(errors, "FORK_EVIDENCE_REJECTED", "pullRequest.head.repo.full_name", "External fork or mismatched head repository is not allowed");
  }
  if (runRepo !== null && runRepo !== repository) {
    add(errors, "PROVENANCE_REPOSITORY_MISMATCH", "workflowRun.repository.full_name", "Workflow repository does not match evidence repository");
  }
  if (pr.number !== evidence.pullRequestNumber) {
    add(errors, "PROVENANCE_PR_MISMATCH", "pullRequest.number", "PR number does not match evidence");
  }
  if (pr.state !== "open") {
    add(errors, "PR_NOT_OPEN", "pullRequest.state", "Pull request is not open");
  }
  const currentHead = pr.head && pr.head.sha;
  const baseSha = pr.base && pr.base.sha;
  if (currentHead !== evidence.testedSha) {
    add(errors, "CURRENT_HEAD_DRIFT", "pullRequest.head.sha", "Actually tested SHA does not match the current PR head");
  }
  if (currentHead !== evidence.headSha) {
    add(errors, "HEAD_SHA_DRIFT", "pullRequest.head.sha", "PR head SHA does not match the current trusted PR head");
  }
  if (baseSha !== evidence.baseSha) {
    add(errors, "BASE_SHA_DRIFT", "pullRequest.base.sha", "PR base SHA does not match the trusted base");
  }

  if (String(run.id) !== String(evidence.workflowRunId)) {
    add(errors, "PROVENANCE_RUN_ID_MISMATCH", "workflowRun.id", "Trusted workflow run id does not match evidence");
  }
  if (Number(run.run_attempt) !== Number(evidence.workflowRunAttempt)) {
    const code =
      Number(evidence.workflowRunAttempt) < Number(run.run_attempt)
        ? "SUPERSEDED_RUN_ATTEMPT"
        : "PROVENANCE_RUN_ATTEMPT_MISMATCH";
    add(errors, code, "workflowRun.run_attempt", "Trusted workflow attempt does not match evidence");
  }
  const workflowAllowed = allowedWorkflows.includes(run.name) && allowedWorkflows.includes(run.path);
  if (!workflowAllowed) {
    add(errors, "PROVENANCE_WORKFLOW_NOT_ALLOWLISTED", "workflowRun.name", "Originating workflow is not allowlisted");
  }
  if (run.event !== "pull_request") {
    add(errors, "PROVENANCE_EVENT_INVALID", "workflowRun.event", "Originating workflow event must be pull_request");
  }
  if (run.status !== "completed") {
    add(errors, "PROVENANCE_WORKFLOW_NOT_COMPLETED", "workflowRun.status", "Originating workflow run is not completed");
  }
  if (run.conclusion !== "success") {
    add(errors, "PROVENANCE_WORKFLOW_NOT_SUCCESS", "workflowRun.conclusion", "Originating workflow run did not complete successfully");
  }
  if (run.head_sha !== evidence.testedSha) {
    add(errors, "WORKFLOW_HEAD_SHA_MISMATCH", "workflowRun.head_sha", "Workflow head SHA does not match tested SHA");
  }
  if (!Array.isArray(run.pull_requests) || run.pull_requests.length === 0) {
    add(errors, "PROVENANCE_PR_MISMATCH", "workflowRun.pull_requests", "Workflow run has no PR association");
  } else {
    const matches = run.pull_requests.filter((entry) => {
      if (!entry || typeof entry !== "object") return false;
      if (entry.number !== evidence.pullRequestNumber) return false;
      if (!entry.head || entry.head.sha !== evidence.testedSha) return false;
      if (entry.base && entry.base.sha !== undefined && entry.base.sha !== evidence.baseSha) return false;
      return true;
    });
    if (matches.length !== 1) {
      add(errors, "PROVENANCE_PR_MISMATCH", "workflowRun.pull_requests", "Workflow run PR association does not match trusted PR/base/head");
    }
  }
  if (String(run.run_attempt) !== String(evidence.workflowRunAttempt) || !Number.isInteger(Number(run.run_attempt))) {
    add(errors, "PROVENANCE_RUN_ATTEMPT_MISMATCH", "workflowRun.run_attempt", "Workflow run attempt is invalid");
  }

  const codes = errors.map((issue) => issue.code);
  const stale = codes.some((code) => STALE_CODES.has(code));
  return { ok: errors.length === 0, stale, codes, errors };
}

export function validateOwnerPilotProvenance(
  evidence,
  pullRequest,
  { authorizedPullRequestNumber, authorizedHeadSha } = {}
) {
  const errors = [];
  if (!isPlainObject(pullRequest)) {
    add(errors, "OWNER_PILOT_PR_METADATA_MISSING", "pullRequest", "Trusted pull request metadata is required for owner-authenticated pilot publication");
    return { ok: false, stale: false, codes: errors.map((issue) => issue.code), errors };
  }
  if (!Number.isInteger(authorizedPullRequestNumber) || authorizedPullRequestNumber < 1) {
    add(errors, "OWNER_PILOT_AUTHORIZATION_SCOPE_MISMATCH", "authorizedPullRequestNumber", "Explicit authorized pilot PR number is required");
  } else if (evidence.pullRequestNumber !== authorizedPullRequestNumber) {
    add(errors, "OWNER_PILOT_UNAUTHORIZED_PR", "evidence.pullRequestNumber", "Evidence PR number does not match the explicitly authorized pilot PR");
  }
  if (typeof authorizedHeadSha !== "string" || !/^[0-9a-f]{40}$/.test(authorizedHeadSha)) {
    add(errors, "OWNER_PILOT_AUTHORIZATION_SCOPE_MISMATCH", "authorizedHeadSha", "Explicit authorized pilot HEAD SHA is required");
  } else {
    if (evidence.headSha !== authorizedHeadSha || evidence.testedSha !== authorizedHeadSha) {
      add(errors, "OWNER_PILOT_UNAUTHORIZED_HEAD", "evidence.headSha", "Evidence head/tested SHA does not match the explicitly authorized pilot HEAD");
    }
    if (pullRequest.head && pullRequest.head.sha !== authorizedHeadSha) {
      add(errors, "OWNER_PILOT_UNAUTHORIZED_HEAD", "pullRequest.head.sha", "Current PR head does not match the explicitly authorized pilot HEAD");
    }
  }
  if (pullRequest.draft !== true) {
    add(errors, "OWNER_PILOT_PR_NOT_DRAFT", "pullRequest.draft", "Owner pilot publication is restricted to an explicitly authorized draft PR");
  }
  const repository = evidence.repository;
  const prBaseRepo = repoName(pullRequest.base && pullRequest.base.repo);
  const prHeadRepo = repoName(pullRequest.head && pullRequest.head.repo);
  if (prBaseRepo !== repository) {
    add(errors, "PROVENANCE_REPOSITORY_MISMATCH", "pullRequest.base.repo.full_name", "PR base repository does not match evidence repository");
  }
  if (prHeadRepo !== repository) {
    add(errors, "FORK_EVIDENCE_REJECTED", "pullRequest.head.repo.full_name", "External fork or mismatched head repository is not allowed");
  }
  if (pullRequest.number !== evidence.pullRequestNumber) {
    add(errors, "PROVENANCE_PR_MISMATCH", "pullRequest.number", "PR number does not match evidence");
  }
  if (pullRequest.state !== "open") {
    add(errors, "PR_NOT_OPEN", "pullRequest.state", "Pull request is not open");
  }
  const currentHead = pullRequest.head && pullRequest.head.sha;
  const baseSha = pullRequest.base && pullRequest.base.sha;
  if (currentHead !== evidence.testedSha) {
    add(errors, "CURRENT_HEAD_DRIFT", "pullRequest.head.sha", "Actually tested SHA does not match the current PR head");
  }
  if (currentHead !== evidence.headSha) {
    add(errors, "HEAD_SHA_DRIFT", "pullRequest.head.sha", "PR head SHA does not match the current trusted PR head");
  }
  if (baseSha !== evidence.baseSha) {
    add(errors, "BASE_SHA_DRIFT", "pullRequest.base.sha", "PR base SHA does not match the trusted base");
  }
  const codes = errors.map((issue) => issue.code);
  return { ok: errors.length === 0, stale: codes.some((code) => STALE_CODES.has(code)), codes, errors };
}
