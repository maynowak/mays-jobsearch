// Versioned PR Artifact evidence contract constants.
// Workstream B: deterministic validation/rendering only; no GitHub API calls.

export const EVIDENCE_SCHEMA_VERSION = 1;

export const MAX_BODY_BYTES_DEFAULT = 256 * 1024;
export const MAX_TEXT_LENGTH = 4000;
export const MAX_SHORT_TEXT_LENGTH = 300;
export const MAX_REFERENCE_TEXT_LENGTH = 1000;
export const MAX_LIST_ITEMS = 100;
export const MAX_CHECKS = 500;
export const MAX_REFERENCES = 100;
export const MAX_METRICS = 100;

export const STATES = Object.freeze({
  PASS: "PASS",
  FAIL: "FAIL",
  PARTIAL: "PARTIAL",
  SKIPPED: "SKIPPED",
  NOT_RUN: "NOT_RUN",
  NOT_APPLICABLE: "NOT_APPLICABLE",
  NO_DATA: "NO_DATA",
  ACCESS_BLOCKED: "ACCESS_BLOCKED",
  STALE: "STALE",
  BLOCKED: "BLOCKED",
});

export const STATE_VALUES = Object.freeze(Object.values(STATES));
export const STATE_SET = new Set(STATE_VALUES);

export const OWNER_AUTHORIZATION_VALUES = Object.freeze([
  "NOT_APPLICABLE",
  "NOT_REQUIRED",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "BLOCKED",
]);
export const OWNER_AUTHORIZATION_SET = new Set(OWNER_AUTHORIZATION_VALUES);

export const EVIDENCE_SOURCE_VALUES = Object.freeze([
  "local-synthetic",
  "github-actions",
  "release-management",
  "vitest",
  "playwright",
  "codeql",
  "manual",
]);
export const EVIDENCE_SOURCE_SET = new Set(EVIDENCE_SOURCE_VALUES);

export const CATEGORY_VALUES = Object.freeze([
  "engineering",
  "quality",
  "security",
  "privacy",
  "ux",
  "release",
  "governance",
  "seo",
  "geo",
  "general",
]);
export const CATEGORY_SET = new Set(CATEGORY_VALUES);

export const PROFILE_IDS = Object.freeze(["A01", "A02", "A03", "A04", "A05", "A06"]);

export const PROFILE_CONTRACTS = Object.freeze({
  A01: Object.freeze({
    id: "A01",
    title: "Engineering Summary",
    artifactName: "jm-a01-engineering-summary",
    categories: CATEGORY_VALUES,
    complete: true,
  }),
  A02: Object.freeze({
    id: "A02",
    title: "Quality Acceptance",
    artifactName: "jm-a02-quality-acceptance",
    categories: CATEGORY_VALUES,
    complete: true,
  }),
  A03: Object.freeze({
    id: "A03",
    title: "Security and Privacy",
    artifactName: "jm-a03-security-privacy",
    categories: Object.freeze(["security", "privacy", "governance", "general"]),
    complete: false,
  }),
  A04: Object.freeze({
    id: "A04",
    title: "UX Visual Acceptance",
    artifactName: "jm-a04-ux-visual-acceptance",
    categories: Object.freeze(["ux", "engineering", "general"]),
    complete: false,
  }),
  A05: Object.freeze({
    id: "A05",
    title: "Release Readiness",
    artifactName: "jm-a05-release-readiness",
    categories: Object.freeze(["release", "governance", "quality", "security", "engineering", "general"]),
    complete: false,
  }),
  A06: Object.freeze({
    id: "A06",
    title: "SEO and GEO Acceptance",
    artifactName: "jm-a06-seo-geo-acceptance",
    categories: Object.freeze(["seo", "geo", "engineering", "general"]),
    complete: false,
  }),
});

// Volatile execution metadata is excluded from semantic duplicate detection.
export const VOLATILE_SEMANTIC_FIELDS = Object.freeze([
  "workflowRunId",
  "workflowRunAttempt",
  "evidenceTimestamp",
]);

// Explicit evidence-field allowlists. Unknown fields are rejected fail-closed.
export const ALLOWED_TOP_LEVEL_FIELDS = Object.freeze([
  "schemaVersion",
  "taskId",
  "repository",
  "pullRequestNumber",
  "baseSha",
  "headSha",
  "testedSha",
  "evidenceSource",
  "workflowRunId",
  "workflowRunAttempt",
  "evidenceTimestamp",
  "artifactProfile",
  "evidenceReferences",
  "verificationStatus",
  "engineeringStatus",
  "qaResult",
  "securityStatus",
  "publicationStatus",
  "ownerAuthorization",
  "did",
  "done",
  "open",
  "blocked",
  "checks",
  "metrics",
]);

export const ALLOWED_REFERENCE_FIELDS = Object.freeze(["id", "label", "reference", "commitSha"]);
export const ALLOWED_CHECK_FIELDS = Object.freeze([
  "id",
  "name",
  "category",
  "status",
  "details",
  "testedSha",
  "evidenceRef",
]);
export const ALLOWED_METRIC_FIELDS = Object.freeze(["label", "value"]);
