// Workstream C — secure publisher, provenance, dedupe, retries and mock acceptance tests.
import { describe, expect, it } from "vitest";
import {
  COLLECTOR_ADAPTER_IDS,
  GitHubArtifactClient,
  buildFallbackJobSummary,
  createPackageManifest,
  preparePublication,
  publishArtifact,
} from "../../scripts/pr-artifacts/index.mjs";
import {
  BASE_SHA,
  HEAD_SHA,
  OTHER_SHA,
  PR_NUMBER,
  REPO,
  RUN_ATTEMPT,
  RUN_ID,
  createMockClient,
  createMockClientFromTrusted,
  publisherEvidence,
  trustedMetadata,
} from "./c-fixtures.mjs";

function packageFor(evidence) {
  return createPackageManifest(evidence, { sourceAdapters: ["vitest"] });
}

function evidenceForSha(sha) {
  const base = publisherEvidence();
  return publisherEvidence({
    headSha: sha,
    testedSha: sha,
    evidenceReferences: base.evidenceReferences.map((reference) => ({ ...reference, commitSha: sha })),
    checks: base.checks.map((check) => ({ ...check, testedSha: sha })),
  });
}

function mockResponse(status, body = {}, headers = {}) {
  const headerMap = new Map(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), String(value)]));
  const text = JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => headerMap.get(String(name).toLowerCase()) ?? null },
    json: async () => JSON.parse(text),
    text: async () => text,
  };
}

async function publishMock(evidence, { client, sleepImpl = async () => {}, maxRetries = 2, retryAfterCapSeconds = 60, retryBaseDelayMs = 1, allowedWorkflows } = {}) {
  const mock = client ?? createMockClient(evidence);
  if (!mock.client) throw new Error("expected mock bundle");
  const result = await publishArtifact({
    evidence,
    packageManifest: packageFor(evidence),
    client: mock.client,
    mode: "mock",
    sleepImpl,
    maxRetries,
    retryAfterCapSeconds,
    retryBaseDelayMs,
    ...(allowedWorkflows ? { allowedWorkflows } : {}),
  });
  return { result, mock };
}

describe("dry-run default and live-write denial", () => {
  it("prepares a PUT request in PREPARED state and defaults publishArtifact to DRY_RUN without network", async () => {
    const evidence = publisherEvidence();
    const packageManifest = packageFor(evidence);
    const prepared = preparePublication({ evidence, packageManifest, trusted: trustedMetadata(evidence) });
    expect(prepared.state).toBe("PREPARED");
    expect(prepared.request.method).toBe("PUT");
    expect(prepared.request.path).toBe(`/repos/${REPO}/pulls/${PR_NUMBER}/artifacts/jm-a01-engineering-summary`);
    expect(prepared.request.headers["X-GitHub-Api-Version"]).toBe("2026-03-10");
    expect(prepared.request.body.type).toBe("generic");
    expect(prepared.request.body.commit_oid).toBe(HEAD_SHA);
    expect(prepared.request.body.body).toContain("[Workstream B execution report](https://github.com/maynowak/mays-jobsearch/blob/");

    const dry = await publishArtifact({ evidence, packageManifest, trusted: trustedMetadata(evidence) });
    expect(dry.state).toBe("DRY_RUN");
    expect(dry.reason).toBe("DRY_RUN_NO_NETWORK_WRITE");
    expect(dry.published).toBe(false);
    expect(dry.request.body.body).toBe(prepared.request.body.body);
    expect(dry.jobSummary).toContain("Publication state: **DRY_RUN**");
  });

  it("denies live mode fail-closed before any client call", async () => {
    const evidence = publisherEvidence();
    let calls = 0;
    const fakeClient = {
      async getPullRequest() { calls += 1; throw new Error("must not call"); },
      async getWorkflowRun() { calls += 1; throw new Error("must not call"); },
      async listArtifacts() { calls += 1; throw new Error("must not call"); },
      async getArtifact() { calls += 1; throw new Error("must not call"); },
      async putArtifact() { calls += 1; throw new Error("must not call"); },
    };
    const result = await publishArtifact({
      evidence,
      packageManifest: packageFor(evidence),
      trusted: trustedMetadata(evidence),
      client: fakeClient,
      mode: "live",
    });
    expect(result.state).toBe("NOT_PUBLISHED");
    expect(result.reason).toBe("LIVE_PUBLICATION_DISABLED_IN_WORKSTREAM_C");
    expect(calls).toBe(0);
  });

  it("rejects invalid evidence and tampered package manifests", async () => {
    const evidence = publisherEvidence();
    const invalidEvidence = { ...evidence };
    delete invalidEvidence.taskId;
    const invalid = await publishArtifact({
      evidence: invalidEvidence,
      packageManifest: packageFor(evidence),
      trusted: trustedMetadata(evidence),
    });
    expect(invalid.state).toBe("FAILED");
    expect(invalid.reason).toBe("EVIDENCE_INVALID");

    const manifest = packageFor(evidence);
    manifest.evidenceSha256 = "0".repeat(64);
    const tampered = await publishArtifact({
      evidence,
      packageManifest: manifest,
      trusted: trustedMetadata(evidence),
    });
    expect(tampered.state).toBe("FAILED");
    expect(tampered.reason).toBe("PACKAGE_MANIFEST_INVALID");
  });
});

describe("mock mode is decoupled from untrusted evidence identity", () => {
  it("rejects forged repository evidence against an independently trusted mock server state", async () => {
    const trustedEvidence = publisherEvidence();
    const mock = createMockClientFromTrusted(trustedMetadata(trustedEvidence));
    const forged = publisherEvidence({ repository: "attacker/forged-repo" });
    const trustedFixture = trustedMetadata(trustedEvidence);
    const result = await publishArtifact({
      evidence: forged,
      packageManifest: packageFor(forged),
      trusted: trustedFixture,
      client: mock.client,
      mode: "mock",
      sleepImpl: async () => {},
    });
    expect(result.state).toBe("FAILED");
    expect(result.reason).toBe("PROVENANCE_REPOSITORY_MISMATCH");
    expect(result.published).toBe(false);
    expect(mock.state.artifacts).toHaveLength(0);

    // Without an explicit trusted fixture, the independent mock server still rejects the forged path.
    const noFixture = await publishArtifact({
      evidence: forged,
      packageManifest: packageFor(forged),
      client: mock.client,
      mode: "mock",
      sleepImpl: async () => {},
    });
    expect(noFixture.state).toBe("ACCESS_BLOCKED");
    expect(noFixture.published).toBe(false);
  });

  it("rejects forged workflow run metadata against independently trusted mock metadata", async () => {
    const trustedEvidence = publisherEvidence();
    const mock = createMockClientFromTrusted(trustedMetadata(trustedEvidence));
    const forged = publisherEvidence({ workflowRunId: "987654321" });
    const result = await publishArtifact({
      evidence: forged,
      packageManifest: packageFor(forged),
      trusted: trustedMetadata(trustedEvidence),
      client: mock.client,
      mode: "mock",
      sleepImpl: async () => {},
    });
    expect(result.state).toBe("FAILED");
    expect(result.reason).toBe("PROVENANCE_RUN_ID_MISMATCH");
    expect(result.published).toBe(false);
    expect(mock.state.artifacts).toHaveLength(0);
  });
});

describe("provenance validation — forged metadata and stale/head boundaries", () => {
  it.each([
    ["forged workflow name", { workflowRun: { name: "Untrusted Workflow" } }, "FAILED", "PROVENANCE_WORKFLOW_NOT_ALLOWLISTED"],
    ["wrong repository", { pullRequest: { base: { sha: BASE_SHA, repo: { full_name: "other/repo" } }, head: { sha: HEAD_SHA, repo: { full_name: REPO } } } }, "FAILED", "PROVENANCE_REPOSITORY_MISMATCH"],
    ["external fork head", { pullRequest: { number: PR_NUMBER, state: "open", base: { sha: BASE_SHA, repo: { full_name: REPO } }, head: { sha: HEAD_SHA, repo: { full_name: "fork/repo" } } } }, "FAILED", "FORK_EVIDENCE_REJECTED"],
    ["incorrect PR number", { pullRequest: { number: 99 } }, "FAILED", "PROVENANCE_PR_MISMATCH"],
    ["wrong run id", { workflowRun: { id: 999 } }, "FAILED", "PROVENANCE_RUN_ID_MISMATCH"],
    ["wrong run attempt", { workflowRun: { run_attempt: 2 } }, "STALE", "SUPERSEDED_RUN_ATTEMPT"],
    ["wrong event", { workflowRun: { event: "push" } }, "FAILED", "PROVENANCE_EVENT_INVALID"],
    ["not completed", { workflowRun: { status: "in_progress" } }, "FAILED", "PROVENANCE_WORKFLOW_NOT_COMPLETED"],
    ["conclusion failure", { workflowRun: { conclusion: "failure" } }, "FAILED", "PROVENANCE_WORKFLOW_NOT_SUCCESS"],
    ["closed PR", { pullRequest: { state: "closed" } }, "STALE", "PR_NOT_OPEN"],
    ["current head drift", { pullRequest: { head: { sha: OTHER_SHA, repo: { full_name: REPO } } }, workflowRun: { head_sha: OTHER_SHA } }, "STALE", "CURRENT_HEAD_DRIFT"],
    ["base SHA drift", { pullRequest: { base: { sha: OTHER_SHA, repo: { full_name: REPO } } } }, "STALE", "BASE_SHA_DRIFT"],
    ["missing workflow PR association", { workflowRun: { pull_requests: [] } }, "FAILED", "PROVENANCE_PR_MISMATCH"],
  ])("rejects %s", async (_label, overrides, expectedState, expectedReason) => {
    const evidence = publisherEvidence();
    const trusted = trustedMetadata(evidence, overrides);
    const result = await publishArtifact({ evidence, packageManifest: packageFor(evidence), trusted });
    expect(result.state).toBe(expectedState);
    expect(result.reason).toBe(expectedReason);
    expect(result.published).toBe(false);
  });

  it("rejects evidence with wrong tested SHA through STALE schema/provenance boundary", async () => {
    const evidence = publisherEvidence();
    const trusted = trustedMetadata(evidence, { pullRequest: { head: { sha: OTHER_SHA, repo: { full_name: REPO } } } });
    const result = await publishArtifact({ evidence, packageManifest: packageFor(evidence), trusted });
    expect(result.state).toBe("STALE");
    expect(["CURRENT_HEAD_DRIFT", "HEAD_SHA_DRIFT"]).toContain(result.reason);
  });

  it("rejects missing trusted metadata and missing workflow identifiers", async () => {
    const evidence = publisherEvidence();
    const missingTrusted = await publishArtifact({ evidence, packageManifest: packageFor(evidence), trusted: undefined });
    expect(missingTrusted.state).toBe("FAILED");
    expect(missingTrusted.reason).toBe("TRUSTED_METADATA_MISSING");

    const noWorkflow = publisherEvidence({
      evidenceSource: "local-synthetic",
      evidenceReferences: publisherEvidence().evidenceReferences.filter((reference) => reference.id !== "REF-WORKFLOW"),
    });
    delete noWorkflow.workflowRunId;
    delete noWorkflow.workflowRunAttempt;
    const missingWorkflow = await publishArtifact({
      evidence: noWorkflow,
      packageManifest: packageFor(noWorkflow),
      trusted: trustedMetadata(noWorkflow),
    });
    expect(missingWorkflow.state).toBe("FAILED");
    expect(missingWorkflow.reason).toBe("PROVENANCE_MISSING");
  });
});

describe("mock publisher lifecycle — create, unchanged, update, stale and read-back", () => {
  it("creates an artifact through the mock API, associates tested SHA and verifies read-back", async () => {
    const evidence = publisherEvidence();
    const { result, mock } = await publishMock(evidence);
    expect(result.state).toBe("PUBLISHED");
    expect(result.reason).toBe("CREATED");
    expect(result.httpStatus).toBe(201);
    expect(result.published).toBe(true);
    expect(mock.state.artifacts).toHaveLength(1);
    const artifact = mock.state.artifacts[0];
    expect(artifact.name).toBe("jm-a01-engineering-summary");
    expect(artifact.commitOid).toBe(HEAD_SHA);
    expect(artifact.versions).toHaveLength(1);
    expect(artifact.body).toContain("## Review Lifecycle");
    expect(artifact.body).toContain("https://github.com/maynowak/mays-jobsearch/blob/");
    expect(result.identity.semanticHash).toMatch(/^[0-9a-f]{64}$/);
    expect(result.identity.contentHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("skips unchanged semantic content despite volatile timestamp/run metadata changes", async () => {
    const evidence = publisherEvidence();
    const { mock } = await publishMock(evidence);
    expect(mock.state.artifacts).toHaveLength(1);
    const versionsBefore = mock.state.artifacts[0].versions.length;

    const timestampOnly = publisherEvidence({ evidenceTimestamp: "2026-12-17T16:00:00Z" });
    const first = await publishResultWithMockClient(timestampOnly, mock);
    expect(first.state).toBe("UNCHANGED");
    expect(first.reason).toBe("SEMANTIC_CONTENT_UNCHANGED");
    expect(first.bodyHashMatches).toBe(false);
    expect(mock.state.artifacts[0].versions).toHaveLength(versionsBefore);

    // New run id/attempt/timestamp must also keep semantic identity and skip.
    mock.state.workflowRun.id = 987654321;
    mock.state.workflowRun.run_attempt = 2;
    const runMetadataChanged = publisherEvidence({
      workflowRunId: "987654321",
      workflowRunAttempt: 2,
      evidenceTimestamp: "2026-12-17T17:00:00Z",
    });
    const second = await publishResultWithMockClient(runMetadataChanged, mock);
    expect(second.state).toBe("UNCHANGED");
    expect(second.semanticHash).toBe(first.semanticHash);
    expect(mock.state.artifacts[0].versions).toHaveLength(versionsBefore);
  });

  it("updates when semantic content changes and when a different HEAD has identical narrative", async () => {
    const evidence = publisherEvidence();
    const { mock } = await publishMock(evidence);

    const changed = publisherEvidence();
    changed.checks[0] = { ...changed.checks[0], details: "Changed semantic evidence result." };
    const updated = await publishResultWithMockClient(changed, mock);
    expect(updated.state).toBe("PUBLISHED");
    expect(updated.reason).toBe("UPDATED");
    expect(updated.httpStatus).toBe(200);
    expect(mock.state.artifacts[0].versions).toHaveLength(2);

    const newHead = evidenceForSha(OTHER_SHA);
    mock.state.pullRequest.head.sha = OTHER_SHA;
    mock.state.workflowRun.head_sha = OTHER_SHA;
    mock.state.workflowRun.pull_requests[0].head.sha = OTHER_SHA;
    const headUpdate = await publishResultWithMockClient(newHead, mock);
    expect(headUpdate.state).toBe("PUBLISHED");
    expect(headUpdate.reason).toBe("UPDATED");
    expect(headUpdate.semanticHash).not.toBe(updated.semanticHash);
    expect(mock.state.artifacts[0].commitOid).toBe(OTHER_SHA);
    expect(mock.state.artifacts[0].versions).toHaveLength(3);
  });

  it("verifies stored association before skipping and repairs mismatched association", async () => {
    const evidence = publisherEvidence();
    const { mock } = await publishMock(evidence);
    mock.state.artifacts[0].commitOid = null;
    const result = await publishResultWithMockClient(evidence, mock);
    expect(result.state).toBe("PUBLISHED");
    expect(result.reason).toBe("UPDATED");
    expect(mock.state.artifacts[0].commitOid).toBe(HEAD_SHA);
    expect(mock.state.artifacts[0].versions).toHaveLength(2);
  });

  it("fails closed on remote artifact identity conflict or multiple matching artifacts", async () => {
    const evidence = publisherEvidence();
    const { mock } = await publishMock(evidence);
    mock.state.artifacts[0].body = mock.state.artifacts[0].body.replace(REPO, "other/repo");
    const conflict = await publishResultWithMockClient(evidence, mock);
    expect(conflict.state).toBe("FAILED");
    expect(conflict.reason).toBe("REMOTE_ARTIFACT_IDENTITY_CONFLICT");

    const second = createMockClient(evidence);
    await publishResultWithMockClient(evidence, second);
    second.state.artifacts.push({ ...second.state.artifacts[0], number: 99, id: 9999 });
    const multiple = await publishResultWithMockClient(evidence, second);
    expect(multiple.state).toBe("FAILED");
    expect(multiple.reason).toBe("MULTIPLE_REMOTE_ARTIFACTS");
  });

  it("rejects stale current HEAD before publication and detects HEAD drift after publication", async () => {
    const evidence = publisherEvidence();
    const staleMock = createMockClient(evidence);
    staleMock.state.pullRequest.head.sha = OTHER_SHA;
    const stale = await publishResultWithMockClient(evidence, staleMock);
    expect(stale.state).toBe("STALE");
    expect(stale.published).toBe(false);
    expect(staleMock.state.artifacts).toHaveLength(0);

    const raceMock = createMockClient(evidence);
    let putSeen = false;
    const baseFetch = raceMock.fetchImpl;
    const wrappedFetch = async (url, options = {}) => {
      const method = (options.method ?? "GET").toUpperCase();
      const response = await baseFetch(url, options);
      if (method === "PUT") {
        putSeen = true;
        raceMock.state.pullRequest.head.sha = OTHER_SHA;
        raceMock.state.workflowRun.head_sha = OTHER_SHA;
      }
      return response;
    };
    const client = new GitHubArtifactClient({ token: "mock-token-no-network", fetchImpl: wrappedFetch });
    const result = await publishResultWithMockClient(evidence, raceMock, { client });
    expect(putSeen).toBe(true);
    expect(result.state).toBe("STALE");
    expect(result.reason).toBe("HEAD_CHANGED_AFTER_PUBLICATION");
    expect(result.published).toBe(true);
    expect(result.staleAfterPublication).toBe(true);
  });
});

async function publishResultWithMockClient(evidence, mock, extra = {}) {
  return publishArtifact({
    evidence,
    packageManifest: packageFor(evidence),
    client: extra.client ?? mock.client,
    mode: "mock",
    sleepImpl: async () => {},
    ...extra,
  });
}

describe("API error handling, retries, ambiguity and fallback summary", () => {
  it.each([
    [401, "ACCESS_BLOCKED", "API_ACCESS_DENIED"],
    [403, "ACCESS_BLOCKED", "API_ACCESS_DENIED"],
    [404, "ACCESS_BLOCKED", "API_NOT_FOUND_OR_UNAVAILABLE"],
    [400, "FAILED", "API_VALIDATION_FAILED"],
    [409, "FAILED", "REMOTE_CONFLICT"],
    [422, "FAILED", "API_VALIDATION_FAILED"],
  ])("maps HTTP %s to %s/%s and provides sanitized fallback summary", async (status, expectedState, expectedReason) => {
    const evidence = publisherEvidence();
    const mock = createMockClient(evidence);
    const fetchImpl = async (url, options = {}) => {
      const method = (options.method ?? "GET").toUpperCase();
      if (method === "PUT") return mockResponse(status, { message: "error" });
      return mock.fetchImpl(url, options);
    };
    const client = new GitHubArtifactClient({ token: "mock-token-no-network", fetchImpl });
    const result = await publishResultWithMockClient(evidence, mock, { client });
    expect(result.state).toBe(expectedState);
    expect(result.reason).toBe(expectedReason);
    expect(result.jobSummary).toContain(`Publication state: **${expectedState}**`);
    expect(result.jobSummary).toContain(expectedReason);
    expect(result.jobSummary).toContain("Canonical repository reports remain the source of truth");
  });

  it("bounds 429 retries, respects Retry-After, and maps exhausted/capped throttling to THROTTLED", async () => {
    const evidence = publisherEvidence();
    const mock = createMockClient(evidence);
    const baseFetch = mock.fetchImpl;
    let putCalls = 0;
    const sleeps = [];
    const fetchImpl = async (url, options = {}) => {
      const method = (options.method ?? "GET").toUpperCase();
      if (method === "PUT") {
        putCalls += 1;
        if (putCalls <= 2) return mockResponse(429, { message: "throttled" }, { "retry-after": "2" });
      }
      return baseFetch(url, options);
    };
    const client = new GitHubArtifactClient({ token: "mock-token-no-network", fetchImpl });
    const result = await publishResultWithMockClient(evidence, mock, {
      client,
      maxRetries: 2,
      retryAfterCapSeconds: 60,
      sleepImpl: async (ms) => sleeps.push(ms),
    });
    expect(result.state).toBe("PUBLISHED");
    expect(result.retries).toBe(2);
    expect(putCalls).toBe(3);
    expect(sleeps).toEqual([2000, 2000]);

    const alwaysMock = createMockClient(evidence);
    let alwaysCalls = 0;
    const alwaysClient = new GitHubArtifactClient({
      token: "mock-token-no-network",
      fetchImpl: async (url, options = {}) => {
        const method = (options.method ?? "GET").toUpperCase();
        if (method === "PUT") {
          alwaysCalls += 1;
          return mockResponse(429, { message: "throttled" }, { "retry-after": "1" });
        }
        return alwaysMock.fetchImpl(url, options);
      },
    });
    const exhausted = await publishResultWithMockClient(evidence, alwaysMock, {
      client: alwaysClient,
      maxRetries: 2,
      sleepImpl: async () => {},
    });
    expect(exhausted.state).toBe("THROTTLED");
    expect(exhausted.reason).toBe("THROTTLED_RETRIES_EXHAUSTED");
    expect(alwaysCalls).toBe(3);

    const cappedMock = createMockClient(evidence);
    let cappedCalls = 0;
    const cappedClient = new GitHubArtifactClient({
      token: "mock-token-no-network",
      fetchImpl: async (url, options = {}) => {
        const method = (options.method ?? "GET").toUpperCase();
        if (method === "PUT") {
          cappedCalls += 1;
          return mockResponse(429, { message: "throttled" }, { "retry-after": "120" });
        }
        return cappedMock.fetchImpl(url, options);
      },
    });
    const capped = await publishResultWithMockClient(evidence, cappedMock, {
      client: cappedClient,
      maxRetries: 2,
      retryAfterCapSeconds: 60,
      sleepImpl: async () => {},
    });
    expect(capped.state).toBe("THROTTLED");
    expect(capped.reason).toBe("RETRY_AFTER_EXCEEDS_CAP");
    expect(cappedCalls).toBe(1);
  });

  it("retries transient 503/500 responses within bound and fails after exhaustion", async () => {
    const evidence = publisherEvidence();
    const mock = createMockClient(evidence);
    let calls = 0;
    const sleeps = [];
    const client = new GitHubArtifactClient({
      token: "mock-token-no-network",
      fetchImpl: async (url, options = {}) => {
        const method = (options.method ?? "GET").toUpperCase();
        if (method === "PUT") {
          calls += 1;
          if (calls === 1) return mockResponse(503, { message: "unavailable" });
        }
        return mock.fetchImpl(url, options);
      },
    });
    const success = await publishResultWithMockClient(evidence, mock, {
      client,
      maxRetries: 2,
      retryBaseDelayMs: 5,
      sleepImpl: async (ms) => sleeps.push(ms),
    });
    expect(success.state).toBe("PUBLISHED");
    expect(success.retries).toBe(1);
    expect(sleeps).toEqual([5]);

    const failMock = createMockClient(evidence);
    let failCalls = 0;
    const failClient = new GitHubArtifactClient({
      token: "mock-token-no-network",
      fetchImpl: async (url, options = {}) => {
        const method = (options.method ?? "GET").toUpperCase();
        if (method === "PUT") {
          failCalls += 1;
          return mockResponse(503, { message: "unavailable" });
        }
        return failMock.fetchImpl(url, options);
      },
    });
    const failed = await publishResultWithMockClient(evidence, failMock, {
      client: failClient,
      maxRetries: 2,
      retryBaseDelayMs: 5,
      sleepImpl: async () => {},
    });
    expect(failed.state).toBe("FAILED");
    expect(failed.reason).toBe("API_SERVER_ERROR");
    expect(failCalls).toBe(3);
    expect(failed.jobSummary).toContain("Publication state: **FAILED**");
  });

  it("reconciles a lost successful write instead of retrying, and rejects ambiguous writes", async () => {
    const evidence = publisherEvidence();
    const lostMock = createMockClient(evidence);
    const baseFetch = lostMock.fetchImpl;
    let putCalls = 0;
    const loseResponseClient = new GitHubArtifactClient({
      token: "mock-token-no-network",
      fetchImpl: async (url, options = {}) => {
        const method = (options.method ?? "GET").toUpperCase();
        if (method === "PUT") {
          putCalls += 1;
          await baseFetch(url, options); // write succeeded server-side
          throw new Error("socket hang up");
        }
        return baseFetch(url, options);
      },
    });
    const reconciled = await publishResultWithMockClient(evidence, lostMock, {
      client: loseResponseClient,
      maxRetries: 2,
    });
    expect(reconciled.state).toBe("PUBLISHED");
    expect(reconciled.reason).toBe("PUBLISHED_RECONCILED_AFTER_AMBIGUOUS_WRITE");
    expect(reconciled.reconciledAmbiguous).toBe(true);
    expect(putCalls).toBe(1);

    const beforeWriteMock = createMockClient(evidence);
    let beforeWritePutCalls = 0;
    const beforeWriteClient = new GitHubArtifactClient({
      token: "mock-token-no-network",
      fetchImpl: async (url, options = {}) => {
        const method = (options.method ?? "GET").toUpperCase();
        if (method === "PUT") {
          beforeWritePutCalls += 1;
          throw new Error("connect ETIMEDOUT");
        }
        return beforeWriteMock.fetchImpl(url, options);
      },
    });
    const ambiguous = await publishResultWithMockClient(evidence, beforeWriteMock, {
      client: beforeWriteClient,
      maxRetries: 2,
    });
    expect(ambiguous.state).toBe("FAILED");
    expect(ambiguous.reason).toBe("AMBIGUOUS_WRITE_UNRESOLVED");
    expect(beforeWritePutCalls).toBe(1);
    expect(beforeWriteMock.state.artifacts).toHaveLength(0);
  });

  it("detects read-back mismatch and keeps fallback summary sanitized", async () => {
    const evidence = publisherEvidence();
    const mock = createMockClient(evidence);
    const baseFetch = mock.fetchImpl;
    let putDone = false;
    let tampered = false;
    const client = new GitHubArtifactClient({
      token: "mock-token-no-network",
      fetchImpl: async (url, options = {}) => {
        const method = (options.method ?? "GET").toUpperCase();
        if (method === "PUT") {
          const response = await baseFetch(url, options);
          putDone = true;
          return response;
        }
        const parsed = new URL(url);
        if (putDone && !tampered && method === "GET" && parsed.pathname.includes("/artifacts/") && !parsed.pathname.endsWith("/artifacts")) {
          tampered = true;
          mock.state.artifacts[0].body = "tampered remote body";
        }
        return baseFetch(url, options);
      },
    });
    const result = await publishResultWithMockClient(evidence, mock, { client });
    expect(result.state).toBe("FAILED");
    expect(result.reason).toBe("READBACK_BODY_MISMATCH");
    expect(result.jobSummary).toContain("Publication state: **FAILED**");
    expect(result.jobSummary).not.toContain("tampered remote body");
  });

  it("builds sanitized fallback summary with escaped text and no external links", () => {
    const evidence = publisherEvidence();
    const summary = buildFallbackJobSummary({
      evidence,
      result: { state: "ACCESS_BLOCKED", reason: "API_ACCESS_DENIED<script>" },
    });
    expect(summary).toContain("Publication state: **ACCESS_BLOCKED**");
    expect(summary).toContain("API_ACCESS_DENIED&lt;script&gt;");
    expect(summary).not.toContain("https://");
  });
});
