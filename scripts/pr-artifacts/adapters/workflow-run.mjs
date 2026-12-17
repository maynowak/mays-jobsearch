// Adapter 2: GitHub Actions workflow conclusions and run provenance.
import { CollectorError } from "../errors.mjs";
import {
  ensurePullRequestNumber,
  ensureRepository,
  ensureSha,
  ensureWorkflowAttempt,
  ensureWorkflowRunId,
  makeCheck,
  makeReference,
} from "./common.mjs";

export const metadata = Object.freeze({
  adapterId: "workflow-run",
  format: "json",
  supportedSourceFormat: "Trusted GitHub Actions workflow run metadata JSON (run id/attempt, name/path, event, status, conclusion, head/base SHA, repository, pull_requests).",
  requiredProvenance: "Repository identity, allowlisted workflow path/name, pull_request event, run id/attempt, completed status/conclusion, PR number and head/base SHA.",
  actuallyTestedSha: "Must equal context.testedSha and the PR association head SHA.",
  freshness: "Evaluated at collection time; publisher rechecks current PR head before/after publication.",
  trustClassification: "trusted GitHub metadata after cross-check (not artifact claims alone).",
  statusMapping: {
    "completed+success": "PASS",
    "completed+failure/timed_out/startup_failure/action_required": "FAIL",
    "completed+cancelled/skipped": "SKIPPED",
    "not completed": "NOT_RUN",
    "unknown/missing conclusion": "NO_DATA",
  },
  unsupportedCategories: ["No raw CI logs or free-form step logs are accepted."],
  missingDataBehavior: "Missing completion/conclusion maps to NOT_RUN/NO_DATA; malformed metadata fails closed.",
});

function fail(code, message) {
  throw new CollectorError(code, message);
}

export function collect(payload, context) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    fail("WORKFLOW_RUN_MALFORMED", "Workflow run metadata must be a JSON object");
  }
  const repositoryName =
    (payload.head_repository && payload.head_repository.full_name) ||
    (payload.repository && payload.repository.full_name) ||
    null;
  ensureRepository(repositoryName, context, "head_repository.full_name");
  if (payload.repository && payload.repository.full_name) {
    ensureRepository(payload.repository.full_name, context, "repository.full_name");
  }
  if (typeof payload.event !== "string" || payload.event !== "pull_request") {
    fail("PROVENANCE_EVENT_MISMATCH", "Workflow run event must be pull_request");
  }
  if (!Number.isInteger(payload.id) || !Number.isInteger(payload.run_attempt)) {
    fail("WORKFLOW_RUN_MALFORMED", "Workflow run id and attempt are required integers");
  }
  const runId = ensureWorkflowRunId(payload.id, context, "id");
  const attempt = ensureWorkflowAttempt(payload.run_attempt, context, "run_attempt");
  if (typeof payload.name !== "string" || payload.name.trim() === "") {
    fail("WORKFLOW_RUN_MALFORMED", "Workflow name is required");
  }
  const allowedWorkflows = context.allowedWorkflows ?? [];
  if (typeof payload.path !== "string" || payload.path.trim() === "") {
    fail("WORKFLOW_RUN_MALFORMED", "Workflow path is required");
  }
  const identityOk = allowedWorkflows.includes(payload.name) && allowedWorkflows.includes(payload.path);
  if (!identityOk) {
    fail("PROVENANCE_WORKFLOW_NOT_ALLOWLISTED", "Workflow identity is not allowlisted for PR artifact evidence");
  }
  if (payload.head_sha === undefined) fail("WORKFLOW_RUN_MALFORMED", "head_sha is required");
  ensureSha(payload.head_sha, context, "head_sha");
  if (payload.base_sha !== undefined) {
    if (typeof payload.base_sha !== "string" || payload.base_sha !== context.baseSha) {
      fail("PROVENANCE_BASE_SHA_MISMATCH", "Workflow base SHA does not match the trusted base SHA");
    }
  }
  if (!Array.isArray(payload.pull_requests) || payload.pull_requests.length === 0) {
    fail("PROVENANCE_PR_MISMATCH", "Workflow run is missing trusted pull request associations");
  }
  const matches = payload.pull_requests.filter((entry) => {
    if (!entry || typeof entry !== "object" || !Number.isInteger(entry.number)) return false;
    if (entry.number !== context.pullRequestNumber) return false;
    const headSha = entry.head && entry.head.sha;
    const baseSha = entry.base && entry.base.sha;
    if (headSha !== context.testedSha) return false;
    if (baseSha !== undefined && baseSha !== context.baseSha) return false;
    return true;
  });
  if (matches.length !== 1) {
    fail("PROVENANCE_PR_MISMATCH", "Workflow run PR association does not match trusted PR/base/head metadata");
  }
  ensurePullRequestNumber(matches[0].number, context, "pull_requests.number");

  let status = "NO_DATA";
  if (payload.status !== "completed") {
    status = "NOT_RUN";
  } else if (payload.conclusion === "success") {
    status = "PASS";
  } else if (["failure", "timed_out", "startup_failure", "action_required"].includes(payload.conclusion)) {
    status = "FAIL";
  } else if (["cancelled", "skipped"].includes(payload.conclusion)) {
    status = "SKIPPED";
  } else {
    status = "NO_DATA";
  }

  const references = [
    makeReference({
      id: "ref-workflow-run",
      label: "Workflow run provenance",
      reference: `workflow run ${runId} attempt ${attempt}`,
      context,
      ...(context.workflowRunId && context.workflowRunAttempt
        ? { link: { kind: "workflow-run" } }
        : {}),
    }),
  ];
  const conclusion = payload.conclusion ?? "UNKNOWN";
  return {
    checks: [
      makeCheck({
        context,
        id: "workflow-run",
        name: "GitHub Actions workflow provenance",
        category: "engineering",
        status,
        details: `Workflow ${payload.name}; event ${payload.event}; status ${payload.status}; conclusion ${conclusion}`,
        evidenceRef: "ref-workflow-run",
      }),
    ],
    references,
    metrics: [],
  };
}
