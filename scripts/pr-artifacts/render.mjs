// Deterministic Markdown generation for local PR Artifact evidence.
// No network, no GitHub API calls, no file reads, no LLM calls.

import { createHash } from "node:crypto";
import {
  MAX_BODY_BYTES_DEFAULT,
  PROFILE_CONTRACTS,
  STATE_VALUES,
  VOLATILE_SEMANTIC_FIELDS,
} from "./constants.mjs";
import { EvidenceValidationError, assertValidEvidence, validateEvidence } from "./validate.mjs";
import { escapeMarkdownText, isPlainObject } from "./sanitize.mjs";
import { buildTrustedLink } from "./trusted.mjs";

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (isPlainObject(value)) {
    const output = {};
    for (const key of Object.keys(value).sort()) output[key] = canonicalize(value[key]);
    return output;
  }
  return value;
}

function semanticPayLoad(normalized) {
  const payload = { ...normalized };
  for (const field of VOLATILE_SEMANTIC_FIELDS) delete payload[field];
  return canonicalize(payload);
}

function semanticHashNormalized(normalized) {
  return createHash("sha256").update(JSON.stringify(semanticPayLoad(normalized)), "utf8").digest("hex");
}

export function computeSemanticHash(input) {
  const normalized = assertValidEvidence(input);
  return semanticHashNormalized(normalized);
}

export function computeContentHash(markdown) {
  if (typeof markdown !== "string") throw new TypeError("Markdown content must be a string");
  return createHash("sha256").update(markdown, "utf8").digest("hex");
}

function text(value) {
  return escapeMarkdownText(String(value));
}

function listBlock(items, emptyMessage = "NO_DATA — no entries supplied.") {
  if (!Array.isArray(items) || items.length === 0) return [`- ${emptyMessage}`];
  return items.map((item) => `- ${text(item)}`);
}

function table(headers, rows) {
  const lines = [
    `| ${headers.map((header) => text(header)).join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
  ];
  for (const row of rows) {
    lines.push(
      `| ${row
        .map((cell) => (cell && typeof cell === "object" && typeof cell.markdown === "string" ? cell.markdown : text(cell)))
        .join(" | ")} |`
    );
  }
  return lines;
}

function referenceLabel(reference, normalized) {
  if (!reference.link) return reference.label;
  const url = buildTrustedLink(reference.link, {
    repository: normalized.repository,
    pullRequestNumber: normalized.pullRequestNumber,
    testedSha: normalized.testedSha,
    workflowRunId: normalized.workflowRunId,
    workflowRunAttempt: normalized.workflowRunAttempt,
  });
  return { markdown: `[${escapeMarkdownText(reference.label)}](${url})` };
}

function renderValidated(normalized, semanticHash) {
  const profile = PROFILE_CONTRACTS[normalized.artifactProfile];
  const supportedCategorySet = new Set(profile.categories);
  const supportedChecks = normalized.checks.filter((check) => supportedCategorySet.has(check.category));
  const unsupportedCount = normalized.checks.length - supportedChecks.length;
  const runId = normalized.workflowRunId ?? "NOT_APPLICABLE";
  const runAttempt = normalized.workflowRunAttempt !== undefined ? String(normalized.workflowRunAttempt) : "NOT_APPLICABLE";

  const lines = [];
  lines.push(`# ${profile.id} — ${text(profile.title)} (PR Artifact Markdown)`);
  lines.push("");
  lines.push(
    "> **Derived PR evidence presentation.** Canonical repository reports and validation evidence remain the source of truth. This document is a deterministic local rendering from validated evidence; no live GitHub publication is implied."
  );
  lines.push(
    "> **Trust boundary:** Evidence content is PR self-reported unless independently attested; publication is not release authorization."
  );
  if (normalized.evidenceSource === "local-synthetic") {
    lines.push("> **Synthetic evidence:** local synthetic input — not real project acceptance and not published.");
  }
  if (normalized.pullRequestNumber === 0 && normalized.evidenceSource === "local-synthetic") {
    lines.push(
      "> **Local template only:** PR number 0 and placeholder SHA — not publishable; bind to an authorized draft PR and verified HEAD before publication."
    );
  }
  if (normalized.attestations?.evidenceOrigin === "SYNTHETIC") {
    lines.push(">");
    lines.push("> **SYNTHETIC PILOT**");
    lines.push(">");
    lines.push("> **NOT PRODUCT ACCEPTANCE**");
    lines.push(">");
    lines.push("> **NOT RELEASE AUTHORIZATION**");
  }
  lines.push("");

  lines.push("## Metadata");
  lines.push("");
  lines.push(
    ...table(
      ["Field", "Value"],
      [
        ["Task ID", normalized.taskId],
        ["Repository", normalized.repository],
        ["PR number", String(normalized.pullRequestNumber)],
        ["Base SHA", normalized.baseSha],
        ["PR head SHA", normalized.headSha],
        ["Actually tested SHA", normalized.testedSha],
        ["Evidence source", normalized.evidenceSource],
        ["Source workflow / run ID", runId],
        ["Workflow run attempt", runAttempt],
        ["Evidence timestamp", normalized.evidenceTimestamp],
        ["Artifact profile", `${profile.id} — ${profile.title}`],
        ["Artifact name", normalized.artifactName ?? profile.artifactName],
        ["Evidence references", String(normalized.evidenceReferences.length)],
        ["Semantic evidence hash", semanticHash],
        ["Verification status", normalized.verificationStatus],
        ["Engineering status", normalized.engineeringStatus],
        ["QA result", normalized.qaResult],
        ["Security status", normalized.securityStatus],
        ["Publication status", normalized.publicationStatus],
        ["Owner authorization", normalized.ownerAuthorization],
      ]
    )
  );
  lines.push("");

  lines.push("## Status Overview");
  lines.push("");
  lines.push(
    ...table(
      ["Dimension", "Value"],
      [
        ["Verification status", normalized.verificationStatus],
        ["Engineering status", normalized.engineeringStatus],
        ["QA result", normalized.qaResult],
        ["Security status", normalized.securityStatus],
        ["Publication status", normalized.publicationStatus],
        ["Owner authorization", normalized.ownerAuthorization],
      ]
    )
  );
  lines.push("");

  if (normalized.attestations) {
    lines.push("## Evidence Attestations");
    lines.push("");
    lines.push(
      "MISSING means no attestation was supplied; it is not inferred from workflow success or publication."
    );
    lines.push("");
    lines.push(
      ...table(
        ["Attestation domain", "Class"],
        [
          ["Evidence origin", normalized.attestations.evidenceOrigin],
          ["QA", normalized.attestations.qa],
          ["Security", normalized.attestations.security],
          ["Platform workflow", normalized.attestations.platformWorkflow],
          ["Independent review", normalized.attestations.independentReview],
          ["Owner approval", normalized.attestations.ownerApproval],
        ]
      )
    );
    lines.push("");
  }

  lines.push("## DID");
  lines.push("");
  lines.push(...listBlock(normalized.did));
  lines.push("");
  lines.push("## DONE");
  lines.push("");
  lines.push(...listBlock(normalized.done));
  lines.push("");
  lines.push("## OPEN");
  lines.push("");
  lines.push(...listBlock(normalized.open));
  lines.push("");
  lines.push("## BLOCKED");
  lines.push("");
  lines.push(...listBlock(normalized.blocked));
  lines.push("");

  if (normalized.reviewLifecycle) {
    const review = normalized.reviewLifecycle;
    lines.push("## Review Lifecycle");
    lines.push("");
    lines.push(normalized.attestations?.evidenceOrigin === "SYNTHETIC" ? "### Synthetic Review State (not product acceptance)" : "### Current Acceptance");
    lines.push("");
    lines.push(
      ...table(
        ["Field", "Value"],
        [
          ["Final review result", review.finalResult],
          ["Owner decision", review.ownerDecision],
          ["Correction rounds", String(review.correctionRounds)],
          ["Reviewer identity", review.reviewerIdentity],
          ["Reviewer model", review.reviewerModel],
          ["Source review reference", review.sourceReferenceId],
          ["Residual risks", String(review.residualRisks.length)],
        ]
      )
    );
    lines.push("");
    lines.push("### Historical Review Rounds");
    lines.push("");
    const findingRows = [];
    for (const round of review.rounds) {
      if (round.findings.length === 0) {
        findingRows.push([String(round.round), round.verdict, "NOT_APPLICABLE", "NOT_APPLICABLE", "NOT_APPLICABLE", "NOT_APPLICABLE", "NOT_APPLICABLE"]);
      } else {
        for (const finding of round.findings) {
          findingRows.push([
            String(round.round),
            round.verdict,
            finding.id ?? "NOT_APPLICABLE",
            finding.severity,
            finding.blocking ? "YES" : "NO",
            finding.status,
            finding.summary,
          ]);
        }
      }
    }
    lines.push(...table(["Round", "Verdict", "Finding ID", "Severity", "Blocking", "Status", "Summary"], findingRows));
    lines.push("");
    lines.push("### Residual Risks");
    lines.push("");
    lines.push(...listBlock(review.residualRisks));
    lines.push("");
  }

  lines.push("## Metrics");
  lines.push("");
  if (normalized.metrics.length === 0) {
    lines.push("- NO_DATA — no metrics supplied.");
  } else {
    lines.push(...table(["Metric", "Value"], normalized.metrics.map((metric) => [metric.label, String(metric.value)])));
  }
  lines.push("");

  lines.push("## Evidence Checks");
  lines.push("");
  lines.push(`- Profile contract: ${profile.complete ? "complete (all categories supported)" : `supported categories: ${profile.categories.join(", ")}`}`);
  lines.push(
    `- Unsupported checks omitted by profile contract: ${unsupportedCount}${unsupportedCount > 0 ? " (omitted PASS/NOT_APPLICABLE only; non-pass unsupported checks are rejected)" : ""}`
  );
  lines.push("");
  if (supportedChecks.length === 0) {
    lines.push(
      normalized.checks.length === 0
        ? "- NO_DATA — no evidence checks supplied."
        : "- NO_DATA — no supported evidence checks supplied for this profile; unsupported checks are NOT_APPLICABLE."
    );
  } else {
    lines.push(
      ...table(
        ["ID", "Check", "Category", "Status", "Tested SHA", "Details", "Evidence ref"],
        supportedChecks.map((check) => [
          check.id,
          check.name,
          check.category,
          check.status,
          check.testedSha ?? normalized.testedSha,
          check.details ?? "NOT_APPLICABLE",
          check.evidenceRef ?? "NOT_APPLICABLE",
        ])
      )
    );
  }
  lines.push("");

  lines.push("## Check Status Counts");
  lines.push("");
  const counts = Object.fromEntries(STATE_VALUES.map((state) => [state, 0]));
  for (const check of supportedChecks) counts[check.status] += 1;
  lines.push(...table(["State", "Count"], STATE_VALUES.map((state) => [state, String(counts[state])])));
  lines.push("");

  lines.push("## Evidence References");
  lines.push("");
  if (normalized.evidenceReferences.length === 0) {
    lines.push("- NO_DATA — no evidence references supplied.");
  } else {
    lines.push(
      ...table(
        ["ID", "Label", "Reference", "Commit SHA"],
        normalized.evidenceReferences.map((reference) => [
          reference.id,
          referenceLabel(reference, normalized),
          reference.reference,
          reference.commitSha ?? "NOT_APPLICABLE",
        ])
      )
    );
  }
  lines.push("");

  lines.push("## Provenance");
  lines.push("");
  lines.push(`- Repository: ${text(normalized.repository)}`);
  lines.push(`- PR: ${text(normalized.repository)}#${normalized.pullRequestNumber}`);
  lines.push(`- Base SHA: ${text(normalized.baseSha)}`);
  lines.push(`- PR head SHA: ${text(normalized.headSha)}`);
  lines.push(`- Actually tested SHA: ${text(normalized.testedSha)}`);
  lines.push(`- Evidence source: ${text(normalized.evidenceSource)}`);
  lines.push(`- Source workflow / run ID: ${text(runId)}`);
  lines.push(`- Workflow run attempt: ${text(runAttempt)}`);
  lines.push(`- Evidence timestamp: ${text(normalized.evidenceTimestamp)}`);
  lines.push(`- Artifact profile: ${text(profile.id)} — ${text(profile.title)}`);
  lines.push(`- Semantic evidence hash (volatile run metadata excluded): ${text(semanticHash)}`);
  lines.push("");
  lines.push(
    "> No external assets or attachments are embedded. Evidence text is escaped; publication status and owner authorization remain separate from QA results."
  );
  lines.push("");
  return lines.join("\n");
}

function assertMaxBytesOption(options) {
  if (options === undefined || options === null || options.maxBytes === undefined) return MAX_BODY_BYTES_DEFAULT;
  if (!Number.isInteger(options.maxBytes) || options.maxBytes < 1) {
    throw new TypeError("maxBytes must be a positive integer");
  }
  return options.maxBytes;
}

export function generateArtifact(input, options = {}) {
  const normalized = assertValidEvidence(input);
  const maxBytes = assertMaxBytesOption(options);
  const semanticHash = semanticHashNormalized(normalized);
  const markdown = renderValidated(normalized, semanticHash);
  const bytes = Buffer.byteLength(markdown, "utf8");
  if (bytes > maxBytes) {
    throw new EvidenceValidationError([
      {
        code: "REPORT_TOO_LARGE",
        field: "markdown",
        message: `Rendered Markdown size ${bytes} bytes exceeds configured limit ${maxBytes} bytes`,
      },
    ]);
  }
  const profile = PROFILE_CONTRACTS[normalized.artifactProfile];
  return {
    status: "OK",
    schemaVersion: normalized.schemaVersion,
    artifactProfile: profile.id,
    profileTitle: profile.title,
    artifactName: normalized.artifactName ?? profile.artifactName,
    markdown,
    bytes,
    contentHash: computeContentHash(markdown),
    semanticHash,
    maxBytes,
  };
}

export function renderMarkdown(input, options = {}) {
  return generateArtifact(input, options).markdown;
}

export function validateAndSummarize(input) {
  const result = validateEvidence(input);
  if (!result.ok) return result;
  const profile = PROFILE_CONTRACTS[result.value.artifactProfile];
  return {
    ok: true,
    errors: [],
    value: result.value,
    artifactName: result.value.artifactName ?? profile.artifactName,
    profileTitle: profile.title,
  };
}
