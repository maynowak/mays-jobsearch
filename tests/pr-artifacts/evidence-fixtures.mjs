// Synthetic fixtures only. No real project evidence, secrets, CVs, applications or PII.

export const BASE_SHA = "1".repeat(40);
export const HEAD_SHA = "2".repeat(40);
export const OTHER_SHA = "3".repeat(40);

export function validEvidence(overrides = {}) {
  return {
    schemaVersion: 1,
    taskId: "JM-PR-ARTIFACT-MARKDOWN-01B",
    repository: "maynowak/mays-jobsearch",
    pullRequestNumber: 0,
    baseSha: BASE_SHA,
    headSha: HEAD_SHA,
    testedSha: HEAD_SHA,
    evidenceSource: "local-synthetic",
    evidenceTimestamp: "2026-12-17T12:00:00Z",
    artifactProfile: "A01",
    evidenceReferences: [
      {
        id: "REF-1",
        label: "Release verification contract",
        reference: "npm run release:verify",
        commitSha: HEAD_SHA,
      },
      {
        id: "REF-2",
        label: "PR artifact regression suite",
        reference: "npx vitest run tests/pr-artifacts",
        commitSha: HEAD_SHA,
      },
    ],
    verificationStatus: "PASS",
    engineeringStatus: "PASS",
    qaResult: "PASS",
    securityStatus: "PASS",
    publicationStatus: "NOT_RUN",
    ownerAuthorization: "NOT_APPLICABLE",
    did: ["Implemented strict evidence schema validation."],
    done: ["Rendered deterministic synthetic Markdown."],
    open: ["Controlled pilot publication remains separately authorized."],
    blocked: [],
    checks: [
      {
        id: "schema-validation",
        name: "Evidence schema validation",
        category: "engineering",
        status: "PASS",
        details: "Strict field allowlist and fail-closed validation.",
        testedSha: HEAD_SHA,
        evidenceRef: "REF-1",
      },
      {
        id: "markdown-render",
        name: "Markdown rendering contract",
        category: "quality",
        status: "PASS",
        details: "Stable section order, escaping and deterministic output.",
        testedSha: HEAD_SHA,
        evidenceRef: "REF-2",
      },
      {
        id: "security-sanitization",
        name: "Security and privacy sanitization",
        category: "security",
        status: "PASS",
        details: "Secret, PII, unsafe Markdown and size limits enforced.",
        testedSha: HEAD_SHA,
        evidenceRef: "REF-2",
      },
    ],
    metrics: [{ label: "Synthetic checks", value: 3 }],
    ...overrides,
  };
}

export function withChecks(checks, overrides = {}) {
  const base = validEvidence(overrides);
  return {
    ...base,
    checks: checks.map((check, index) => ({
      id: check.id ?? `check-${index + 1}`,
      name: check.name ?? `Synthetic check ${index + 1}`,
      category: check.category ?? "quality",
      status: check.status ?? "PASS",
      details: check.details ?? "Synthetic test evidence.",
      testedSha: check.testedSha ?? HEAD_SHA,
      ...(check.evidenceRef !== undefined ? { evidenceRef: check.evidenceRef } : { evidenceRef: "REF-1" }),
      ...check,
    })),
  };
}
