// Synthetic Workstream C fixtures. No real GitHub API calls or real data.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { GitHubArtifactClient } from "../../scripts/pr-artifacts/github-client.mjs";
import { createMockGitHubFetch } from "../../scripts/pr-artifacts/mock-github.mjs";

export const REPO = "maynowak/mays-jobsearch";
export const PR_NUMBER = 42;
export const RUN_ID = "123456789";
export const RUN_ATTEMPT = 1;
export const BASE_SHA = "1".repeat(40);
export const HEAD_SHA = "2".repeat(40);
export const OTHER_SHA = "3".repeat(40);
export const REPORT_PATH = "docs/reports/JM-PR-ARTIFACT-MARKDOWN-01B-EXECUTION-REPORT.md";
export const REVIEW_PATH = "docs/reports/JM-PR-ARTIFACT-MARKDOWN-01C-EXECUTION-REPORT.md";

export function reviewLifecyclePayload(overrides = {}) {
  return {
    reviewerIdentity: "Claude Haiku 5.5",
    reviewerModel: "opencode-go/claude-haiku-5-5",
    sourceReportPath: REPORT_PATH,
    rounds: [
      {
        round: 1,
        verdict: "FAIL",
        findings: [
          {
            id: "H1",
            severity: "HIGH",
            blocking: true,
            summary: "Fail-open stale evidence path found during review.",
            status: "FIXED",
          },
        ],
      },
      {
        round: 2,
        verdict: "PASS_WITH_NOTES",
        findings: [
          {
            id: "M1",
            severity: "MEDIUM",
            blocking: false,
            summary: "Residual risk documented and accepted.",
            status: "ACCEPTED",
          },
        ],
      },
    ],
    correctionRounds: 1,
    finalResult: "PASS_WITH_NOTES",
    residualRisks: ["Pattern-based secret detection residual."],
    ownerDecision: "PENDING",
    ...overrides,
  };
}

export function publisherEvidence(overrides = {}) {
  return {
    schemaVersion: 1,
    taskId: "JM-PR-ARTIFACT-MARKDOWN-01C",
    repository: REPO,
    pullRequestNumber: PR_NUMBER,
    baseSha: BASE_SHA,
    headSha: HEAD_SHA,
    testedSha: HEAD_SHA,
    evidenceSource: "github-actions",
    workflowRunId: RUN_ID,
    workflowRunAttempt: RUN_ATTEMPT,
    evidenceTimestamp: "2026-12-17T15:00:00Z",
    artifactProfile: "A01",
    evidenceReferences: [
      {
        id: "REF-REPORT",
        label: "Workstream B execution report",
        reference: REPORT_PATH,
        commitSha: HEAD_SHA,
        link: { kind: "report-path", path: REPORT_PATH },
      },
      {
        id: "REF-WORKFLOW",
        label: "Workflow run provenance",
        reference: `workflow run ${RUN_ID} attempt ${RUN_ATTEMPT}`,
        commitSha: HEAD_SHA,
        link: { kind: "workflow-run" },
      },
      {
        id: "REF-COMMIT",
        label: "Tested commit",
        reference: "commit identity",
        commitSha: HEAD_SHA,
        link: { kind: "commit" },
      },
      {
        id: "REF-PR",
        label: "Pull request metadata",
        reference: "PR metadata",
        commitSha: HEAD_SHA,
        link: { kind: "pr" },
      },
    ],
    verificationStatus: "PASS",
    engineeringStatus: "PASS",
    qaResult: "PASS",
    securityStatus: "PASS",
    publicationStatus: "NOT_RUN",
    ownerAuthorization: "PENDING",
    did: ["Implemented deterministic collection and publisher modules."],
    done: ["Validated synthetic evidence package and markdown."],
    open: ["Live publication remains disabled pending Workstream D approval."],
    blocked: ["No live GitHub write token used."],
    checks: [
      {
        id: "schema-validation",
        name: "Evidence schema validation",
        category: "engineering",
        status: "PASS",
        details: "Strict validation and provenance checks.",
        testedSha: HEAD_SHA,
        evidenceRef: "REF-REPORT",
      },
      {
        id: "markdown-render",
        name: "Deterministic markdown rendering",
        category: "quality",
        status: "PASS",
        details: "Stable rendering with semantic/content hashes.",
        testedSha: HEAD_SHA,
        evidenceRef: "REF-REPORT",
      },
      {
        id: "security-sanitization",
        name: "Security and privacy sanitization",
        category: "security",
        status: "PASS",
        details: "Secret, PII, active content and size protections verified.",
        testedSha: HEAD_SHA,
        evidenceRef: "REF-REPORT",
      },
    ],
    metrics: [{ label: "Synthetic checks", value: 3 }],
    reviewLifecycle: {
      reviewerIdentity: "Claude Haiku 5.5",
      reviewerModel: "opencode-go/claude-haiku-5-5",
      sourceReferenceId: "REF-REPORT",
      rounds: reviewLifecyclePayload().rounds,
      correctionRounds: 1,
      finalResult: "PASS_WITH_NOTES",
      residualRisks: ["Pattern-based secret detection residual."],
      ownerDecision: "PENDING",
    },
    ...overrides,
  };
}

export function trustedMetadata(evidence, overrides = {}) {
  const base = {
    pullRequest: {
      number: evidence.pullRequestNumber,
      state: "open",
      draft: true,
      base: { sha: evidence.baseSha, repo: { full_name: evidence.repository } },
      head: { sha: evidence.testedSha, repo: { full_name: evidence.repository } },
    },
    workflowRun: {
      id: Number(evidence.workflowRunId),
      run_attempt: evidence.workflowRunAttempt,
      name: "PR Artifacts Evidence",
      path: ".github/workflows/pr-artifacts-evidence.yml",
      event: "pull_request",
      status: "completed",
      conclusion: "success",
      head_sha: evidence.testedSha,
      head_repository: { full_name: evidence.repository },
      repository: { full_name: evidence.repository },
      pull_requests: [
        {
          number: evidence.pullRequestNumber,
          head: { sha: evidence.testedSha },
          base: { sha: evidence.baseSha },
        },
      ],
    },
  };
  return {
    ...base,
    ...overrides,
    pullRequest: { ...base.pullRequest, ...(overrides.pullRequest ?? {}) },
    workflowRun: { ...base.workflowRun, ...(overrides.workflowRun ?? {}) },
  };
}

export function createMockClient(evidence, mockOverrides = {}) {
  const mock = createMockGitHubFetch({
    repository: evidence.repository,
    pullRequestNumber: evidence.pullRequestNumber,
    baseSha: evidence.baseSha,
    headSha: evidence.testedSha,
    workflowRunId: evidence.workflowRunId,
    workflowRunAttempt: evidence.workflowRunAttempt,
    ...mockOverrides,
  });
  const client = new GitHubArtifactClient({ token: "mock-token-no-network", fetchImpl: mock.fetchImpl });
  return { ...mock, client };
}

export function createMockClientFromTrusted(trusted) {
  const pr = trusted.pullRequest;
  const run = trusted.workflowRun;
  const repository = pr.base.repo.full_name;
  const mock = createMockGitHubFetch({
    repository,
    pullRequestNumber: pr.number,
    baseSha: pr.base.sha,
    headSha: pr.head.sha,
    workflowRunId: run.id,
    workflowRunAttempt: run.run_attempt,
    workflowName: run.name,
    workflowPath: run.path,
  });
  mock.state.pullRequest = JSON.parse(JSON.stringify(pr));
  mock.state.workflowRun = JSON.parse(JSON.stringify(run));
  const client = new GitHubArtifactClient({ token: "mock-token-no-network", fetchImpl: mock.fetchImpl });
  return { ...mock, client };
}

export function sourcePayloads(evidence) {
  return {
    "pr-classification": [
      "## Release classification",
      "",
      "- Release impact: NONE",
      "- Task ID: JM-PR-ARTIFACT-MARKDOWN-01C",
      `- Report reference: ${REPORT_PATH}`,
      "- Changelog requirement: not required",
      "- Test evidence: npx vitest run tests/pr-artifacts — 52/52 PASS",
      "- Release approval status: pending",
      "",
    ].join("\n"),
    "workflow-run": {
      id: Number(evidence.workflowRunId),
      run_attempt: evidence.workflowRunAttempt,
      name: "PR Artifacts Evidence",
      path: ".github/workflows/pr-artifacts-evidence.yml",
      event: "pull_request",
      status: "completed",
      conclusion: "success",
      head_sha: evidence.testedSha,
      base_sha: evidence.baseSha,
      head_repository: { full_name: evidence.repository },
      repository: { full_name: evidence.repository },
      pull_requests: [
        {
          number: evidence.pullRequestNumber,
          head: { sha: evidence.testedSha },
          base: { sha: evidence.baseSha },
        },
      ],
    },
    vitest: {
      numTotalTests: 52,
      numPassedTests: 52,
      numFailedTests: 0,
      numPendingTests: 0,
      numTodoTests: 0,
      success: true,
      testResults: [{ name: "tests/pr-artifacts" }],
    },
    playwright: {
      stats: { expected: 12, unexpected: 0, skipped: 0, flaky: 0 },
      errors: [],
    },
    codeql: {
      repository: evidence.repository,
      commitSha: evidence.testedSha,
      analysisStatus: "success",
      alerts: { open: 0 },
    },
    "task-reports": {
      reports: [{ path: REPORT_PATH, label: "Workstream B execution report", commitSha: evidence.testedSha }],
    },
    "review-lifecycle": reviewLifecyclePayload(),
    "release-readiness": {
      version: "2.15.1",
      latestRelease: {
        releaseId: "rel-2026-12-16-2-15-1",
        baseVersion: "2.15.0",
        version: "2.15.1",
        impact: "PATCH",
        prs: [{ pr: 162, impact: "PATCH" }],
        status: "released",
      },
      verification: { exitCode: 0 },
    },
    "seo-validator": {
      ok: true,
      url: "https://www.mays-job-matcher.app",
      sha: evidence.testedSha,
      sitemapUrls: 19,
    },
  };
}

export function writeSourceFiles(root, payloadOverrides = {}, adapterIds = []) {
  const evidence = publisherEvidence();
  const payloads = { ...sourcePayloads(evidence), ...payloadOverrides };
  const sources = [];
  for (const adapterId of adapterIds) {
    const payload = payloads[adapterId];
    const isMarkdown = adapterId === "pr-classification";
    const relativePath = `inputs/${adapterId}.${isMarkdown ? "md" : "json"}`;
    const absolute = join(root, relativePath);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, isMarkdown ? payload : JSON.stringify(payload, null, 2) + "\n", "utf8");
    sources.push({ adapter: adapterId, path: relativePath });
  }
  return sources;
}

export function writeCollectorManifest(root, { evidence = publisherEvidence(), adapters = [], overrides = {} } = {}) {
  const sources = writeSourceFiles(root, overrides.payloadOverrides ?? {}, adapters);
  const manifest = {
    schemaVersion: 1,
    taskId: evidence.taskId,
    repository: evidence.repository,
    pullRequestNumber: evidence.pullRequestNumber,
    baseSha: evidence.baseSha,
    headSha: evidence.headSha,
    testedSha: evidence.testedSha,
    evidenceSource: "local-synthetic",
    workflowRunId: evidence.workflowRunId,
    workflowRunAttempt: evidence.workflowRunAttempt,
    evidenceTimestamp: evidence.evidenceTimestamp,
    artifactProfile: evidence.artifactProfile,
    ownerAuthorization: evidence.ownerAuthorization,
    did: evidence.did,
    done: evidence.done,
    open: evidence.open,
    blocked: evidence.blocked,
    sources,
    ...(overrides.manifest ?? {}),
  };
  const manifestPath = join(root, "manifest.json");
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return { manifestPath, manifest, evidence };
}
