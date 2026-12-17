// Workstream B — strict evidence contract and security/privacy regression tests.
import { describe, expect, it } from "vitest";
import {
  EvidenceValidationError,
  STATES,
  computeSemanticHash,
  generateArtifact,
  validateEvidence,
} from "../../scripts/pr-artifacts/index.mjs";
import { HEAD_SHA, OTHER_SHA, validEvidence } from "./evidence-fixtures.mjs";

const codes = (result) => result.errors.map((issue) => issue.code);
const expectInvalid = (input, code) => {
  const result = validateEvidence(input);
  expect(result.ok).toBe(false);
  expect(codes(result)).toContain(code);
  return result;
};

describe("evidence schema v1 — positive contract", () => {
  it("valid evidence passes strict validation and exposes schemaVersion 1", () => {
    const result = validateEvidence(validEvidence());
    expect(result.ok, JSON.stringify(result.errors)).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.value.schemaVersion).toBe(1);
    expect(result.value.checks).toHaveLength(3);
    expect(Object.values(STATES)).toContain("ACCESS_BLOCKED");
  });

  it("accepts github-actions evidence only with workflow run metadata", () => {
    const withRun = validEvidence({
      evidenceSource: "github-actions",
      pullRequestNumber: 1,
      workflowRunId: "123456789",
      workflowRunAttempt: 2,
    });
    expect(validateEvidence(withRun).ok).toBe(true);
    const missing = validateEvidence(
      validEvidence({ evidenceSource: "github-actions", pullRequestNumber: 1 })
    );
    expect(missing.ok).toBe(false);
    expect(codes(missing)).toEqual(expect.arrayContaining(["MISSING_FIELD", "MISSING_FIELD"]));
  });

  it("rejects unknown schemas and unknown allowlist fields fail-closed", () => {
    expectInvalid(validEvidence({ schemaVersion: 2 }), "UNSUPPORTED_SCHEMA_VERSION");
    expectInvalid({ ...validEvidence(), unexpected: "not allowlisted" }, "UNKNOWN_FIELD");
    expectInvalid(
      { ...validEvidence(), checks: [{ ...validEvidence().checks[0], extra: "not allowlisted" }] },
      "UNKNOWN_FIELD"
    );
  });

  it("handles malformed evidence input safely without throwing", () => {
    for (const malformed of [null, [], "not an object", 42]) {
      expectInvalid(malformed, "INVALID_INPUT");
    }
  });

  it("rejects missing mandatory fields and malformed SHAs", () => {
    const missing = { ...validEvidence() };
    delete missing.taskId;
    expectInvalid(missing, "MISSING_FIELD");
    for (const badSha of ["abc123", "A".repeat(40), "g".repeat(40), "1".repeat(39)]) {
      expectInvalid(validEvidence({ testedSha: badSha }), "INVALID_SHA");
    }
  });

  it("rejects check-level tested-SHA mismatch and stale PASS evidence", () => {
    const mismatch = validEvidence();
    mismatch.checks[0].testedSha = OTHER_SHA;
    expectInvalid(mismatch, "TESTED_SHA_MISMATCH");

    expectInvalid(
      validEvidence({ headSha: HEAD_SHA, testedSha: OTHER_SHA, verificationStatus: "PASS" }),
      "STALE_EVIDENCE_REQUIRES_STALE_STATUS"
    );
    const stale = validateEvidence(
      validEvidence({
        headSha: HEAD_SHA,
        testedSha: OTHER_SHA,
        verificationStatus: "STALE",
        engineeringStatus: "STALE",
        qaResult: "STALE",
        securityStatus: "STALE",
        evidenceReferences: [
          { id: "REF-1", label: "Stale reference", reference: "synthetic stale evidence", commitSha: OTHER_SHA },
        ],
        checks: [
          {
            id: "stale-check",
            name: "Stale check",
            category: "quality",
            status: "STALE",
            details: "Older tested commit.",
            testedSha: OTHER_SHA,
            evidenceRef: "REF-1",
          },
        ],
      })
    );
    expect(stale.ok, JSON.stringify(stale.errors)).toBe(true);
  });

  it("rejects missing evidence when PASS is claimed without references/checks", () => {
    expectInvalid(
      validEvidence({
        evidenceReferences: [],
        checks: [],
        did: [],
        done: [],
        open: [],
        blocked: [],
        metrics: [],
        verificationStatus: "PASS",
      }),
      "MISSING_EVIDENCE_FOR_PASS"
    );
    expectInvalid(
      validEvidence({
        checks: [
          {
            id: "not-run",
            name: "Not executed",
            category: "quality",
            status: "NOT_RUN",
            details: "No evidence collected.",
          },
        ],
        verificationStatus: "PASS",
      }),
      "MISSING_EVIDENCE_FOR_PASS"
    );
  });

  it("rejects conflicting duplicate check evidence and PASS with a failing check", () => {
    const duplicate = validEvidence();
    duplicate.checks.push({
      ...duplicate.checks[0],
      status: "FAIL",
      details: "Conflicting result.",
    });
    expectInvalid(duplicate, "CONFLICTING_EVIDENCE");

    expectInvalid(
      validEvidence({
        verificationStatus: "PASS",
        checks: [
          {
            id: "failing-check",
            name: "Failing check",
            category: "quality",
            status: "FAIL",
            details: "Failed test case.",
          },
        ],
      }),
      "CONFLICTING_EVIDENCE"
    );
  });

  it("rejects stale PASS dimensions/checks and PASS dimensions hidden under non-PASS verification", () => {
    const staleBase = {
      testedSha: OTHER_SHA,
      verificationStatus: "STALE",
      engineeringStatus: "STALE",
      qaResult: "STALE",
      securityStatus: "STALE",
      evidenceReferences: [
        { id: "REF-1", label: "Stale reference", reference: "synthetic stale evidence", commitSha: OTHER_SHA },
      ],
    };
    expectInvalid(validEvidence({ ...staleBase, engineeringStatus: "PASS" }), "STALE_EVIDENCE_CANNOT_PASS");
    expectInvalid(
      validEvidence({
        ...staleBase,
        checks: [
          {
            id: "stale-pass-check",
            name: "Stale PASS check",
            category: "quality",
            status: "PASS",
            details: "Old commit marked PASS.",
            testedSha: OTHER_SHA,
            evidenceRef: "REF-1",
          },
        ],
      }),
      "STALE_EVIDENCE_CANNOT_PASS"
    );
    expectInvalid(
      validEvidence({
        verificationStatus: "NOT_RUN",
        engineeringStatus: "PASS",
      }),
      "PASS_DIMENSION_REQUIRES_PASS_VERIFICATION"
    );
  });

  it("requires machine checks for PASS and rejects PASS beside skipped checks", () => {
    expectInvalid(
      validEvidence({
        verificationStatus: "PASS",
        engineeringStatus: "PASS",
        qaResult: "PASS",
        securityStatus: "PASS",
        checks: [],
        did: ["Narrative only."],
        done: ["Narrative only."],
        metrics: [{ label: "Narrative", value: 1 }],
      }),
      "MISSING_EVIDENCE_FOR_PASS"
    );
    expectInvalid(
      validEvidence({
        checks: [
          ...validEvidence().checks,
          {
            id: "skipped-pair",
            name: "Skipped sibling",
            category: "quality",
            status: "SKIPPED",
            details: "Skipped sibling check.",
            evidenceRef: "REF-1",
          },
        ],
      }),
      "MISSING_EVIDENCE_FOR_PASS"
    );
  });

  it("rejects non-pass evidence in unsupported categories for A03-A06 profiles", () => {
    expectInvalid(
      validEvidence({
        artifactProfile: "A03",
        checks: [
          {
            id: "ux-fail",
            name: "UX fail in security profile",
            category: "ux",
            status: "FAIL",
            details: "Must not be hidden as NOT_APPLICABLE.",
          },
        ],
      }),
      "UNSUPPORTED_PROFILE_CHECK"
    );
  });

  it("requires commit-specific references and reserves PR 0 for local-synthetic evidence", () => {
    const missingCommit = validEvidence();
    delete missingCommit.evidenceReferences[0].commitSha;
    expectInvalid(missingCommit, "MISSING_FIELD");

    const mismatchedCommit = validEvidence();
    mismatchedCommit.evidenceReferences[0].commitSha = OTHER_SHA;
    expectInvalid(mismatchedCommit, "REFERENCE_SHA_MISMATCH");

    expectInvalid(
      validEvidence({ pullRequestNumber: 0, evidenceSource: "manual" }),
      "INVALID_PR_NUMBER"
    );
  });

  it("allows explicit failed, skipped, partial and cancelled evidence states without inference", () => {
    expect(
      validateEvidence(
        validEvidence({
          verificationStatus: "FAIL",
          engineeringStatus: "FAIL",
          qaResult: "FAIL",
          securityStatus: "NOT_RUN",
          checks: [{ id: "failed-test", name: "Failed test", category: "quality", status: "FAIL", details: "Failed assertion." }],
        })
      ).ok
    ).toBe(true);
    expect(
      validateEvidence(
        validEvidence({
          verificationStatus: "SKIPPED",
          engineeringStatus: "SKIPPED",
          qaResult: "SKIPPED",
          securityStatus: "NOT_RUN",
          checks: [{ id: "skipped-test", name: "Skipped test", category: "quality", status: "SKIPPED", details: "Cancelled before execution." }],
        })
      ).ok
    ).toBe(true);
    expect(
      validateEvidence(
        validEvidence({
          verificationStatus: "PARTIAL",
          engineeringStatus: "PARTIAL",
          qaResult: "PARTIAL",
          securityStatus: "NOT_RUN",
          ownerAuthorization: "PENDING",
          checks: [{ id: "partial-test", name: "Partial test", category: "quality", status: "PARTIAL", details: "Only one viewport checked." }],
        })
      ).ok
    ).toBe(true);
  });
});

describe("security and privacy sanitization", () => {
  it("rejects secret-bearing input without echoing the secret", () => {
    const fakeSecret = "ghp_" + "A".repeat(24);
    const evidence = validEvidence({
      checks: [
        {
          id: "secret-case",
          name: "Secret case",
          category: "security",
          status: "PASS",
          details: "token=" + fakeSecret,
        },
      ],
    });
    const result = expectInvalid(evidence, "SECRET_OR_PII_DETECTED");
    expect(JSON.stringify(result.errors)).not.toContain(fakeSecret);
  });

  it.each([
    ["email", ["jane", "doe"].join(".") + "@" + ["example", "test"].join(".")],
    ["phone", "+49 " + "170 1234567"],
  ])("rejects PII-bearing input (%s) without echoing it", (_kind, pii) => {
    const evidence = validEvidence({
      evidenceReferences: [
        { id: "REF-PII", label: `Contact ${pii}`, reference: "synthetic reference" },
      ],
    });
    const result = expectInvalid(evidence, "SECRET_OR_PII_DETECTED");
    expect(JSON.stringify(result.errors)).not.toContain(pii);
  });

  it.each([
    ["active script tag", "<script>alert(1)</script>"],
    ["javascript markdown link", "[click](javascript:alert(1))"],
    ["embedded image", "![image](https://example.invalid/pixel.png)"],
    ["event handler", '<div onclick="alert(1)">x</div>'],
  ])("rejects unsafe Markdown content (%s)", (_label, unsafe) => {
    expectInvalid(
      validEvidence({
        checks: [
          {
            id: "unsafe-case",
            name: "Unsafe case",
            category: "general",
            status: "PASS",
            details: unsafe,
          },
        ],
      }),
      "UNSAFE_MARKDOWN_CONTENT"
    );
  });

  it.each([
    ["C1 control", "bad\u0085value"],
    ["bidi override", "bad\u202evalue"],
    ["zero-width space", "bad\u200bvalue"],
    ["byte-order mark", "bad\ufeffvalue"],
  ])("rejects invisible/control characters (%s)", (_label, unsafe) => {
    expectInvalid(
      validEvidence({
        checks: [
          {
            id: "control-case",
            name: "Control case",
            category: "general",
            status: "PASS",
            details: unsafe,
          },
        ],
      }),
      "INVALID_CONTROL_CHAR"
    );
  });

  it.each([
    ["https URL", "https://example.test/report"],
    ["www URL", "www.example.test/report"],
  ])("rejects bare URLs (%s)", (_label, unsafe) => {
    expectInvalid(
      validEvidence({
        checks: [
          {
            id: "url-case",
            name: "URL case",
            category: "general",
            status: "PASS",
            details: unsafe,
          },
        ],
      }),
      "UNSAFE_MARKDOWN_CONTENT"
    );
  });

  it("rejects bare 12-digit AWS account IDs and Slack tokens", () => {
    expectInvalid(
      validEvidence({
        checks: [
          {
            id: "aws-account-case",
            name: "AWS account case",
            category: "security",
            status: "PASS",
            details: "Account 240571105849 must not be published.",
          },
        ],
      }),
      "SECRET_OR_PII_DETECTED"
    );
    const slackToken = ["xoxb", "1234567890", "abcdefghijklmnop"].join("-");
    const result = expectInvalid(
      validEvidence({
        checks: [
          {
            id: "slack-token-case",
            name: "Slack token case",
            category: "security",
            status: "PASS",
            details: slackToken,
          },
        ],
      }),
      "SECRET_OR_PII_DETECTED"
    );
    expect(JSON.stringify(result.errors)).not.toContain(slackToken);
  });

  it.each([
    ["GitLab PAT", ["glpat", "A".repeat(20)].join("-")],
    ["Google API key", "AIza" + "B".repeat(35)],
  ])("rejects additional secret format (%s) without echoing it", (_label, secret) => {
    const result = expectInvalid(
      validEvidence({
        checks: [
          {
            id: "additional-secret-case",
            name: "Additional secret case",
            category: "security",
            status: "PASS",
            details: secret,
          },
        ],
      }),
      "SECRET_OR_PII_DETECTED"
    );
    expect(JSON.stringify(result.errors)).not.toContain(secret);
  });

  it("does not falsely reject ordinary File: prose while still blocking active content", () => {
    const evidence = validEvidence();
    evidence.checks[0].details = "File: report.md";
    expect(validateEvidence(evidence).ok).toBe(true);
  });

  it("escapes underscore emphasis while keeping enum identifiers readable", () => {
    const evidence = validEvidence();
    evidence.checks[0].details = "Text with _emphasis_ marker.";
    const markdown = generateArtifact(evidence).markdown;
    expect(markdown).toContain("Text with \\_emphasis\\_ marker.");
    expect(markdown).toContain("NOT_RUN");
  });

  it("rejects oversized rendered reports at the configurable body limit", () => {
    expect(() => generateArtifact(validEvidence(), { maxBytes: 100 })).toThrow(EvidenceValidationError);
    try {
      generateArtifact(validEvidence(), { maxBytes: 100 });
    } catch (error) {
      expect(error.code).toBe("REPORT_TOO_LARGE");
      expect(error.errors[0].message).toContain("exceeds configured limit 100 bytes");
    }
  });

  it("keeps semantic hashes stable across volatile run metadata", () => {
    const first = generateArtifact(
      validEvidence({
        evidenceSource: "github-actions",
        pullRequestNumber: 1,
        workflowRunId: "111111111",
        workflowRunAttempt: 1,
      })
    );
    const rerun = generateArtifact(
      validEvidence({
        evidenceSource: "github-actions",
        pullRequestNumber: 1,
        workflowRunId: "9876543210",
        workflowRunAttempt: 2,
        evidenceTimestamp: "2026-12-18T00:00:00Z",
      })
    );
    expect(rerun.semanticHash).toBe(first.semanticHash);
    expect(rerun.contentHash).not.toBe(first.contentHash);
    expect(computeSemanticHash(validEvidence({ evidenceTimestamp: "2026-12-19T00:00:00Z" }))).toBe(
      computeSemanticHash(validEvidence())
    );

    const changedEvidence = validEvidence();
    changedEvidence.checks[0] = { ...changedEvidence.checks[0], details: "Different result." };
    const changed = generateArtifact(changedEvidence);
    expect(changed.semanticHash).not.toBe(first.semanticHash);
  });
});
