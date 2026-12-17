#!/usr/bin/env node
// Secure native PR Artifact publisher (Workstream C local mock/dry-run only).
// Default mode is DRY_RUN; live writes are disabled fail-closed.
// No real GitHub API write occurs in Workstream C.

import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS,
  PILOT_ARTIFACT_NAMES,
  PROFILE_CONTRACTS,
  PUBLISHER_STATES,
} from "./constants.mjs";
import { CollectorError } from "./errors.mjs";
import { GitHubApiError, GitHubArtifactClient } from "./github-client.mjs";
import { validatePackageManifest } from "./manifest.mjs";
import { createMockGitHubFetch } from "./mock-github.mjs";
import { validateOwnerPilotProvenance, validateProvenance } from "./provenance.mjs";
import { generateArtifact } from "./render.mjs";
import { SafeReadError, assertSupportedFilesystemSecurity, readBoundedRegularFile } from "./safe-io.mjs";
import { escapeMarkdownText } from "./sanitize.mjs";
import { assertValidEvidence, EvidenceValidationError } from "./validate.mjs";

const REPO_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;

export { PUBLISHER_STATES };

function failureResult(state, reason, extra = {}) {
  return {
    state,
    reason,
    published: false,
    ...extra,
  };
}

function parseRenderedMetadata(markdown) {
  if (typeof markdown !== "string") return null;
  const rows = new Map();
  for (const line of markdown.split("\n")) {
    const match = /^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/.exec(line);
    if (!match) continue;
    rows.set(match[1].trim(), match[2].trim());
  }
  const pr = Number(rows.get("PR number"));
  const identity = {
    repository: rows.get("Repository"),
    pullRequestNumber: pr,
    artifactName: rows.get("Artifact name"),
    testedSha: rows.get("Actually tested SHA"),
    semanticHash: rows.get("Semantic evidence hash"),
  };
  if (
    !identity.repository ||
    !Number.isInteger(pr) ||
    !identity.artifactName ||
    !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(identity.testedSha ?? "") ||
    !/^[0-9a-f]{64}$/.test(identity.semanticHash ?? "")
  ) {
    return null;
  }
  return identity;
}

function fullBodyHash(body) {
  return createHash("sha256").update(String(body), "utf8").digest("hex");
}

export function buildFallbackJobSummary({ evidence, result }) {
  const lines = [];
  lines.push("## PR Artifact publication fallback");
  lines.push("");
  lines.push("Publication is independent from QA and is not release authorization. Canonical repository reports remain the source of truth.");
  lines.push("");
  const e = evidence && typeof evidence === "object" ? evidence : {};
  lines.push(`- Task ID: ${escapeMarkdownText(String(e.taskId ?? "UNKNOWN"))}`);
  lines.push(`- Repository: ${escapeMarkdownText(String(e.repository ?? "UNKNOWN"))}`);
  lines.push(`- PR number: ${escapeMarkdownText(String(e.pullRequestNumber ?? "UNKNOWN"))}`);
  lines.push(`- Artifact profile: ${escapeMarkdownText(String(e.artifactProfile ?? "UNKNOWN"))}`);
  lines.push(`- Actually tested SHA: ${escapeMarkdownText(String(e.testedSha ?? "UNKNOWN"))}`);
  lines.push(`- QA result: ${escapeMarkdownText(String(e.qaResult ?? "UNKNOWN"))}`);
  lines.push(`- Verification status: ${escapeMarkdownText(String(e.verificationStatus ?? "UNKNOWN"))}`);
  lines.push(`- Publication state: **${escapeMarkdownText(String(result?.state ?? "UNKNOWN"))}**`);
  lines.push(`- Publication reason: ${escapeMarkdownText(String(result?.reason ?? "UNKNOWN"))}`);
  lines.push("");
  lines.push("No artifact content was executed and no external assets were embedded.");
  lines.push("");
  return lines.join("\n");
}

function validatePublisherOptions(options) {
  const mode = options.mode ?? "dry-run";
  if (!["dry-run", "mock", "live", "owner-pilot"].includes(mode)) throw new TypeError("mode must be dry-run, mock, live or owner-pilot");
  const maxRetries = options.maxRetries ?? 2;
  if (!Number.isInteger(maxRetries) || maxRetries < 0 || maxRetries > 5) throw new TypeError("maxRetries must be 0..5");
  const retryAfterCapSeconds = options.retryAfterCapSeconds ?? 60;
  if (!Number.isFinite(retryAfterCapSeconds) || retryAfterCapSeconds < 0) throw new TypeError("retryAfterCapSeconds must be non-negative");
  const retryBaseDelayMs = options.retryBaseDelayMs ?? 100;
  if (!Number.isFinite(retryBaseDelayMs) || retryBaseDelayMs < 0) throw new TypeError("retryBaseDelayMs must be non-negative");
  return { mode, maxRetries, retryAfterCapSeconds, retryBaseDelayMs };
}

function provenanceFailureState(provenance) {
  if (provenance.stale) return "STALE";
  if (provenance.codes.includes("TRUSTED_METADATA_MISSING")) return "FAILED";
  return "FAILED";
}

function mapApiError(error) {
  if (!(error instanceof GitHubApiError)) {
    return failureResult("FAILED", "UNEXPECTED_ERROR");
  }
  if (error.status === 401 || error.status === 403) return failureResult("ACCESS_BLOCKED", "API_ACCESS_DENIED", { status: error.status });
  if (error.status === 404) return failureResult("ACCESS_BLOCKED", "API_NOT_FOUND_OR_UNAVAILABLE", { status: error.status });
  if (error.status === 429) return failureResult("THROTTLED", "API_THROTTLED", { status: 429, retryAfterSeconds: error.retryAfterSeconds });
  if (error.status === 409) return failureResult("FAILED", "REMOTE_CONFLICT", { status: 409 });
  if (error.status === 400 || error.status === 422) return failureResult("FAILED", "API_VALIDATION_FAILED", { status: error.status });
  if (error.network) return failureResult("FAILED", "NETWORK_FAILURE", { network: true });
  return failureResult("FAILED", "API_SERVER_ERROR", { status: error.status });
}

export function preparePublication({ evidence, packageManifest, trusted, allowedWorkflows = DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS, maxBytes, requireTrusted = true, requireWorkflowMetadata = true } = {}) {
  try {
    assertSupportedFilesystemSecurity();
  } catch (error) {
    if (error instanceof SafeReadError) {
      return failureResult("FAILED", "UNSUPPORTED_PLATFORM_SECURITY", { detail: error.kind });
    }
    throw error;
  }
  let normalized;
  try {
    normalized = assertValidEvidence(evidence);
  } catch (error) {
    if (error instanceof EvidenceValidationError) {
      return failureResult("FAILED", "EVIDENCE_INVALID", { errors: error.errors });
    }
    throw error;
  }
  if (!REPO_RE.test(normalized.repository) || !Number.isInteger(normalized.pullRequestNumber) || normalized.pullRequestNumber < 1) {
    return failureResult("FAILED", "PROVENANCE_INVALID", { errors: [{ code: "INVALID_REPOSITORY_OR_PR", field: "repository" }] });
  }
  if (requireWorkflowMetadata && (!normalized.workflowRunId || !normalized.workflowRunAttempt)) {
    return failureResult("FAILED", "PROVENANCE_MISSING", { errors: [{ code: "MISSING_WORKFLOW_METADATA", field: "workflowRunId" }] });
  }
  const manifestCheck = validatePackageManifest(packageManifest, normalized);
  if (!manifestCheck.ok) {
    return failureResult("FAILED", "PACKAGE_MANIFEST_INVALID", { errors: manifestCheck.errors });
  }
  let rendered;
  try {
    rendered = generateArtifact(normalized, maxBytes !== undefined ? { maxBytes } : {});
  } catch (error) {
    if (error instanceof EvidenceValidationError) return failureResult("FAILED", "RENDER_FAILED", { errors: error.errors });
    throw error;
  }
  let provenance = null;
  if (trusted === undefined || trusted === null) {
    if (requireTrusted) {
      return failureResult("FAILED", "TRUSTED_METADATA_MISSING", { errors: [{ code: "TRUSTED_METADATA_MISSING", field: "trusted" }] });
    }
  } else {
    provenance = validateProvenance(normalized, trusted, { allowedWorkflows });
    if (!provenance.ok) {
      return failureResult(provenanceFailureState(provenance), provenance.codes[0] ?? "PROVENANCE_INVALID", {
        errors: provenance.errors,
        codes: provenance.codes,
        stale: provenance.stale,
      });
    }
  }
  const profile = PROFILE_CONTRACTS[normalized.artifactProfile];
  const artifactName = normalized.artifactName ?? profile.artifactName;
  const [owner, repo] = normalized.repository.split("/");
  const identity = {
    repository: normalized.repository,
    pullRequestNumber: normalized.pullRequestNumber,
    artifactProfile: normalized.artifactProfile,
    artifactName,
    testedSha: normalized.testedSha,
    semanticHash: rendered.semanticHash,
    contentHash: rendered.contentHash,
    bodyBytes: rendered.bytes,
  };
  const request = {
    method: "PUT",
    path: `/repos/${owner}/${repo}/pulls/${normalized.pullRequestNumber}/artifacts/${encodeURIComponent(artifactName)}`,
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2026-03-10",
      "Content-Type": "application/json",
    },
    body: {
      type: "generic",
      body: rendered.markdown,
      commit_oid: normalized.testedSha,
    },
  };
  return {
    state: "PREPARED",
    reason: "PREPARED",
    published: false,
    request,
    identity,
    evidence: normalized,
    markdown: rendered.markdown,
    semanticHash: rendered.semanticHash,
    contentHash: rendered.contentHash,
    provenance,
  };
}

async function inspectExistingArtifact(client, normalized, identity, owner, repo) {
  const existingList = await client.listArtifacts(owner, repo, normalized.pullRequestNumber);
  const matches = existingList.filter((artifact) => artifact && artifact.name === identity.artifactName);
  if (matches.length > 1) {
    return { action: "conflict", reason: "MULTIPLE_REMOTE_ARTIFACTS" };
  }
  if (matches.length === 0) return { action: "create" };
  const listed = matches[0];
  const identifier = listed.number !== undefined ? listed.number : listed.id;
  if (identifier === undefined || identifier === null) return { action: "conflict", reason: "REMOTE_ARTIFACT_CONFLICT" };
  const detail = await client.getArtifact(owner, repo, normalized.pullRequestNumber, identifier);
  const artifact = detail && detail.artifact ? detail.artifact : detail;
  if (!artifact || typeof artifact !== "object" || typeof artifact.body !== "string") {
    return { action: "conflict", reason: "REMOTE_ARTIFACT_CONFLICT" };
  }
  const remoteIdentity = parseRenderedMetadata(artifact.body);
  if (!remoteIdentity) return { action: "conflict", reason: "REMOTE_ARTIFACT_UNPARSEABLE" };
  if (
    remoteIdentity.repository !== identity.repository ||
    remoteIdentity.pullRequestNumber !== identity.pullRequestNumber ||
    remoteIdentity.artifactName !== identity.artifactName
  ) {
    return { action: "conflict", reason: "REMOTE_ARTIFACT_IDENTITY_CONFLICT" };
  }
  if (
    remoteIdentity.testedSha === identity.testedSha &&
    remoteIdentity.semanticHash === identity.semanticHash &&
    artifact.commit_oid === identity.testedSha
  ) {
    return {
      action: "unchanged",
      artifactNumber: artifact.number,
      artifactId: artifact.id,
      remote: artifact,
      bodyHashMatches: fullBodyHash(artifact.body) === identity.contentHash,
    };
  }
  if (remoteIdentity.testedSha === identity.testedSha && remoteIdentity.semanticHash === identity.semanticHash) {
    return {
      action: "update",
      reason: "REMOTE_ASSOCIATION_MISMATCH",
      artifactNumber: artifact.number,
      artifactId: artifact.id,
    };
  }
  return {
    action: "update",
    reason: "NEW_TESTED_SHA_OR_SEMANTIC_CONTENT",
    artifactNumber: artifact.number,
    artifactId: artifact.id,
  };
}

async function verifyReadback(client, normalized, identity, owner, repo, artifactIdentifier) {
  const detail = await client.getArtifact(owner, repo, normalized.pullRequestNumber, artifactIdentifier);
  const artifact = detail && detail.artifact ? detail.artifact : detail;
  if (!artifact || typeof artifact !== "object") return { ok: false, reason: "READBACK_MISSING" };
  if (artifact.name !== identity.artifactName) return { ok: false, reason: "READBACK_NAME_MISMATCH" };
  if (artifact.commit_oid !== identity.testedSha) return { ok: false, reason: "READBACK_COMMIT_MISMATCH" };
  if (fullBodyHash(artifact.body) !== identity.contentHash) return { ok: false, reason: "READBACK_BODY_MISMATCH" };
  const remoteIdentity = parseRenderedMetadata(artifact.body);
  if (
    !remoteIdentity ||
    remoteIdentity.semanticHash !== identity.semanticHash ||
    remoteIdentity.testedSha !== identity.testedSha ||
    remoteIdentity.repository !== identity.repository ||
    remoteIdentity.pullRequestNumber !== identity.pullRequestNumber
  ) {
    return { ok: false, reason: "READBACK_IDENTITY_MISMATCH" };
  }
  return { ok: true, artifactNumber: artifact.number, artifactId: artifact.id };
}

async function recheckHead(client, normalized, owner, repo) {
  const pr = await client.getPullRequest(owner, repo, normalized.pullRequestNumber);
  if (!pr || !pr.head || pr.head.sha !== normalized.testedSha) {
    return false;
  }
  return true;
}

export async function publishArtifact({
  evidence,
  packageManifest,
  trusted,
  client,
  mode = "dry-run",
  allowedWorkflows = DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS,
  maxRetries,
  retryAfterCapSeconds,
  retryBaseDelayMs,
  sleepImpl = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms)),
  maxBytes,
  ownerPilotAuthorized = false,
  authorizedPullRequestNumber,
  authorizedHeadSha,
} = {}) {
  const opts = validatePublisherOptions({ mode, maxRetries, retryAfterCapSeconds, retryBaseDelayMs });
  try {
    assertSupportedFilesystemSecurity();
  } catch (error) {
    if (error instanceof SafeReadError) {
      return failureResult("FAILED", "UNSUPPORTED_PLATFORM_SECURITY", { detail: error.kind });
    }
    throw error;
  }
  if (opts.mode === "live") {
    return failureResult("NOT_PUBLISHED", "LIVE_PUBLICATION_DISABLED_IN_WORKSTREAM_C");
  }
  if (opts.mode === "owner-pilot" && ownerPilotAuthorized !== true) {
    return failureResult("NOT_PUBLISHED", "OWNER_PILOT_AUTHORIZATION_REQUIRED");
  }
  const useTrustedInPrepare = opts.mode === "dry-run" || (opts.mode === "mock" && trusted !== undefined && trusted !== null);
  const prepared = preparePublication({
    evidence,
    packageManifest,
    trusted: useTrustedInPrepare ? trusted : undefined,
    allowedWorkflows,
    maxBytes,
    requireTrusted: useTrustedInPrepare,
    requireWorkflowMetadata: opts.mode !== "owner-pilot",
  });
  if (prepared.state !== "PREPARED") return prepared;
  const normalized = prepared.evidence;
  const identity = prepared.identity;
  const [owner, repo] = normalized.repository.split("/");
  if (opts.mode === "dry-run") {
    const result = {
      state: "DRY_RUN",
      reason: "DRY_RUN_NO_NETWORK_WRITE",
      published: false,
      request: prepared.request,
      identity,
      semanticHash: prepared.semanticHash,
      contentHash: prepared.contentHash,
    };
    return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
  }
  if (!client) return failureResult("FAILED", "CLIENT_REQUIRED_FOR_MOCK_MODE");
  let trustedCheck;
  if (opts.mode === "owner-pilot") {
    const a = normalized.attestations;
    const expectedPilotName = PILOT_ARTIFACT_NAMES[normalized.artifactProfile];
    const scopeOk =
      normalized.evidenceSource === "local-synthetic" &&
      a &&
      a.evidenceOrigin === "SYNTHETIC" &&
      a.qa === "SYNTHETIC" &&
      a.security === "SYNTHETIC" &&
      ["MISSING", "SYNTHETIC"].includes(a.platformWorkflow) &&
      ["MISSING", "SYNTHETIC"].includes(a.ownerApproval) &&
      ["MISSING", "SYNTHETIC"].includes(a.independentReview) &&
      normalized.evidenceSource === "local-synthetic" &&
      ["PENDING", "NOT_APPLICABLE", "NOT_REQUIRED"].includes(normalized.ownerAuthorization) &&
      typeof normalized.artifactName === "string" &&
      expectedPilotName !== undefined &&
      normalized.artifactName === expectedPilotName &&
      Number.isInteger(authorizedPullRequestNumber) &&
      authorizedPullRequestNumber >= 1 &&
      normalized.pullRequestNumber === authorizedPullRequestNumber &&
      typeof authorizedHeadSha === "string" &&
      /^[0-9a-f]{40}$/.test(authorizedHeadSha) &&
      normalized.headSha === authorizedHeadSha &&
      normalized.testedSha === authorizedHeadSha &&
      !normalized.workflowRunId &&
      !normalized.workflowRunAttempt;
    if (!scopeOk) {
      const result = failureResult("FAILED", "OWNER_PILOT_AUTHORIZATION_SCOPE_MISMATCH");
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    try {
      const pullRequest = await client.getPullRequest(owner, repo, normalized.pullRequestNumber);
      trustedCheck = validateOwnerPilotProvenance(normalized, pullRequest, {
        authorizedPullRequestNumber,
        authorizedHeadSha,
      });
    } catch (error) {
      const result = mapApiError(error);
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
  } else {
    let trustedMetadata;
    try {
      const pullRequest = await client.getPullRequest(owner, repo, normalized.pullRequestNumber);
      const workflowRun = await client.getWorkflowRun(
        owner,
        repo,
        normalized.workflowRunId,
        normalized.workflowRunAttempt
      );
      trustedMetadata = { pullRequest, workflowRun };
    } catch (error) {
      const result = mapApiError(error);
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    trustedCheck = validateProvenance(normalized, trustedMetadata, { allowedWorkflows });
  }
  if (!trustedCheck.ok) {
    const result = failureResult(provenanceFailureState(trustedCheck), trustedCheck.codes[0] ?? "PROVENANCE_INVALID", {
      errors: trustedCheck.errors,
      codes: trustedCheck.codes,
      stale: trustedCheck.stale,
    });
    return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
  }

  try {
    if (!(await recheckHead(client, normalized, owner, repo))) {
      const result = failureResult("STALE", "CURRENT_HEAD_DRIFT_BEFORE_PUBLICATION");
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    const existing = await inspectExistingArtifact(client, normalized, identity, owner, repo);
    if (existing.action === "conflict") {
      const result = failureResult("FAILED", existing.reason);
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    if (existing.action === "unchanged") {
      if (!(await recheckHead(client, normalized, owner, repo))) {
        const result = failureResult("STALE", "CURRENT_HEAD_DRIFT_BEFORE_PUBLICATION");
        return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
      }
      const result = {
        state: "UNCHANGED",
        reason: "SEMANTIC_CONTENT_UNCHANGED",
        published: false,
        skipped: true,
        artifactNumber: existing.artifactNumber,
        artifactId: existing.artifactId,
        identity,
        semanticHash: prepared.semanticHash,
        contentHash: prepared.contentHash,
        bodyHashMatches: existing.bodyHashMatches,
      };
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    if (!(await recheckHead(client, normalized, owner, repo))) {
      const result = failureResult("STALE", "CURRENT_HEAD_DRIFT_BEFORE_PUBLICATION");
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }

    let writeResponse = null;
    let writeStatus = null;
    let attempt = 0;
    let reconciledAmbiguous = false;
    while (attempt <= opts.maxRetries) {
      try {
        writeResponse = await client.putArtifact(owner, repo, normalized.pullRequestNumber, identity.artifactName, {
          type: "generic",
          body: prepared.markdown,
          commitOid: normalized.testedSha,
        });
        writeStatus = writeResponse.status;
        break;
      } catch (error) {
        if (error instanceof GitHubApiError && error.network) {
          // Ambiguous write: reconcile remote state before deciding; never blindly retry PUT.
          try {
            const check = await inspectExistingArtifact(client, normalized, identity, owner, repo);
            if (check.action === "unchanged" && check.remote && fullBodyHash(check.remote.body) === identity.contentHash) {
              reconciledAmbiguous = true;
              writeResponse = { status: 200, data: check.remote };
              writeStatus = 200;
              break;
            }
            if (check.action === "conflict") {
              const result = failureResult("FAILED", "AMBIGUOUS_WRITE_REMOTE_CONFLICT");
              return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
            }
          } catch {
            // Fall through to ambiguous failure without retry.
          }
          const result = failureResult("FAILED", "AMBIGUOUS_WRITE_UNRESOLVED");
          return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
        }
        const status = error instanceof GitHubApiError ? error.status : null;
        if (status === 429) {
          if (attempt >= opts.maxRetries) {
            const result = failureResult("THROTTLED", "THROTTLED_RETRIES_EXHAUSTED", { retryAfterSeconds: error.retryAfterSeconds });
            return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
          }
          if (error.retryAfterSeconds !== null && error.retryAfterSeconds !== undefined && error.retryAfterSeconds > opts.retryAfterCapSeconds) {
            const result = failureResult("THROTTLED", "RETRY_AFTER_EXCEEDS_CAP", { retryAfterSeconds: error.retryAfterSeconds });
            return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
          }
          const delayMs =
            error.retryAfterSeconds !== null && error.retryAfterSeconds !== undefined
              ? Math.min(error.retryAfterSeconds, opts.retryAfterCapSeconds) * 1000
              : opts.retryBaseDelayMs * 2 ** attempt;
          await sleepImpl(delayMs);
          attempt += 1;
          continue;
        }
        if (status !== null && status >= 500) {
          if (attempt >= opts.maxRetries) {
            const result = mapApiError(error);
            return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
          }
          await sleepImpl(opts.retryBaseDelayMs * 2 ** attempt);
          attempt += 1;
          continue;
        }
        const result = mapApiError(error);
        return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
      }
    }
    if (!writeResponse || writeStatus === null) {
      const result = failureResult("FAILED", "PUBLICATION_FAILED");
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    const writtenArtifact = writeResponse.data && writeResponse.data.artifact ? writeResponse.data.artifact : writeResponse.data;
    const artifactIdentifier =
      writtenArtifact && (writtenArtifact.number !== undefined ? writtenArtifact.number : writtenArtifact.id);
    if (artifactIdentifier === undefined || artifactIdentifier === null) {
      const result = failureResult("FAILED", "WRITE_RESPONSE_MISSING_IDENTIFIER");
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    const readback = await verifyReadback(client, normalized, identity, owner, repo, artifactIdentifier);
    if (!readback.ok) {
      const result = failureResult("FAILED", readback.reason);
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    const headStillCurrent = await recheckHead(client, normalized, owner, repo);
    if (!headStillCurrent) {
      const result = {
        state: "STALE",
        reason: "HEAD_CHANGED_AFTER_PUBLICATION",
        published: true,
        staleAfterPublication: true,
        artifactNumber: readback.artifactNumber,
        artifactId: readback.artifactId,
        identity,
      };
      return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
    }
    const result = {
      state: "PUBLISHED",
      reason: reconciledAmbiguous ? "PUBLISHED_RECONCILED_AFTER_AMBIGUOUS_WRITE" : writeStatus === 201 ? "CREATED" : "UPDATED",
      published: true,
      artifactNumber: readback.artifactNumber,
      artifactId: readback.artifactId,
      httpStatus: writeStatus,
      retries: attempt,
      reconciledAmbiguous,
      identity,
      semanticHash: prepared.semanticHash,
      contentHash: prepared.contentHash,
      ...(opts.mode === "owner-pilot" ? { publicationMechanism: "OWNER_AUTHENTICATED_LOCAL_PILOT" } : {}),
    };
    return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
  } catch (error) {
    const result = mapApiError(error);
    return { ...result, jobSummary: buildFallbackJobSummary({ evidence: normalized, result }) };
  }
}

const USAGE = `Usage: node scripts/pr-artifacts/publish.mjs --evidence <evidence.json> --package-manifest <manifest.json> [--trusted <trusted.json>] [--mode dry-run|mock|live|owner-pilot] [--owner-authorized-pilot --authorized-pr-number <n> --authorized-head-sha <40-hex>] [--max-retries <0..5>]

Default mode is dry-run (no network). Workstream C live mode is denied fail-closed.
Mock mode uses an in-memory GitHub mock and requires explicit --trusted fixture.
Owner-pilot mode is a Workstream D local owner-authenticated pilot gate: it requires
--mode owner-pilot, --owner-authorized-pilot, --authorized-pr-number, --authorized-head-sha
and GH_TOKEN from existing local gh auth; no workflow/default-branch change is implied.
`;

function parseCliArgs(argv) {
  const opts = {
    evidence: null,
    packageManifest: null,
    trusted: null,
    mode: "dry-run",
    ownerAuthorizedPilot: false,
    authorizedPrNumber: null,
    authorizedHeadSha: null,
    maxRetries: null,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--evidence") opts.evidence = argv[++i];
    else if (arg === "--package-manifest") opts.packageManifest = argv[++i];
    else if (arg === "--trusted") opts.trusted = argv[++i];
    else if (arg === "--mode") opts.mode = argv[++i];
    else if (arg === "--owner-authorized-pilot") opts.ownerAuthorizedPilot = true;
    else if (arg === "--authorized-pr-number") opts.authorizedPrNumber = argv[++i];
    else if (arg === "--authorized-head-sha") opts.authorizedHeadSha = argv[++i];
    else if (arg === "--max-retries") opts.maxRetries = argv[++i];
    else throw new CollectorError("INVALID_ARGUMENT", `Unknown argument: ${arg}`);
  }
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseCliArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`malformed: ${error.message}`);
    return 2;
  }
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  try {
    assertSupportedFilesystemSecurity();
  } catch (error) {
    if (error instanceof SafeReadError) {
      console.error("malformed: filesystem security primitives are unsupported on this platform");
      return 2;
    }
    throw error;
  }
  if (!opts.evidence || !opts.packageManifest) {
    console.error("malformed: --evidence and --package-manifest are required");
    return 2;
  }
  let evidence;
  let packageManifest;
  let trusted;
  try {
    const readJson = (filePath) => {
      const buffer = readBoundedRegularFile(resolve(filePath), { maxBytes: 1024 * 1024 });
      return JSON.parse(buffer.toString("utf8"));
    };
    evidence = readJson(opts.evidence);
    packageManifest = readJson(opts.packageManifest);
    if (opts.trusted) trusted = readJson(opts.trusted);
  } catch {
    console.error("malformed: input files must be valid JSON");
    return 2;
  }
  if (opts.mode === "owner-pilot") {
    if (!opts.ownerAuthorizedPilot) {
      const result = await publishArtifact({ evidence, packageManifest, trusted, mode: "owner-pilot", ownerPilotAuthorized: false });
      console.log(JSON.stringify(result, null, 2));
      return 1;
    }
    const authorizedPullRequestNumber = Number(opts.authorizedPrNumber);
    if (
      !opts.authorizedPrNumber ||
      !Number.isInteger(authorizedPullRequestNumber) ||
      authorizedPullRequestNumber < 1 ||
      typeof opts.authorizedHeadSha !== "string" ||
      !/^[0-9a-f]{40}$/.test(opts.authorizedHeadSha)
    ) {
      console.error("malformed: --authorized-pr-number and full 40-hex --authorized-head-sha are required for owner-pilot mode");
      return 2;
    }
    let maxRetries = 0;
    if (opts.maxRetries !== null) {
      maxRetries = Number(opts.maxRetries);
      if (!Number.isInteger(maxRetries) || maxRetries < 0 || maxRetries > 5) {
        console.error("malformed: --max-retries must be an integer 0..5");
        return 2;
      }
    }
    const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
    if (!token) {
      console.error("malformed: GH_TOKEN is required for owner-pilot mode");
      return 2;
    }
    const client = new GitHubArtifactClient({ token });
    const result = await publishArtifact({
      evidence,
      packageManifest,
      trusted,
      client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber,
      authorizedHeadSha: opts.authorizedHeadSha,
      maxRetries,
    });
    console.log(JSON.stringify(result, null, 2));
    return result.state === "PUBLISHED" || result.state === "UNCHANGED" ? 0 : 1;
  }
  if (opts.mode === "live") {
    const result = await publishArtifact({ evidence, packageManifest, trusted, mode: "live" });
    console.log(JSON.stringify(result, null, 2));
    return 1;
  }
  if (opts.mode === "mock") {
    if (!trusted || !trusted.pullRequest || !trusted.workflowRun) {
      console.error("malformed: --trusted with pullRequest and workflowRun is required for mock mode");
      return 2;
    }
    const pr = trusted.pullRequest;
    const run = trusted.workflowRun;
    const repository = pr.base?.repo?.full_name;
    if (!repository || typeof pr.number !== "number" || typeof pr.head?.sha !== "string" || typeof run.id !== "number") {
      console.error("malformed: --trusted mock metadata is incomplete");
      return 2;
    }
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
    // The mock server state is derived from the explicitly supplied trusted
    // fixture, never from evidence fields.
    mock.state.pullRequest = JSON.parse(JSON.stringify(pr));
    mock.state.workflowRun = JSON.parse(JSON.stringify(run));
    const client = new GitHubArtifactClient({ token: "mock-token-no-network", fetchImpl: mock.fetchImpl });
    const result = await publishArtifact({
      evidence,
      packageManifest,
      trusted,
      client,
      mode: "mock",
    });
    console.log(JSON.stringify(result, null, 2));
    return result.state === "PUBLISHED" || result.state === "UNCHANGED" ? 0 : 1;
  }
  if (opts.mode !== "dry-run") {
    console.error("malformed: mode must be dry-run, mock, live or owner-pilot");
    return 2;
  }
  const result = await publishArtifact({ evidence, packageManifest, trusted, mode: "dry-run" });
  console.log(JSON.stringify(result, null, 2));
  return result.state === "DRY_RUN" ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exit(await main());
}
