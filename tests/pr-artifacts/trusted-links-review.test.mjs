// Workstream C — trusted structured references and review lifecycle contract tests.
import { describe, expect, it } from "vitest";
import {
  generateArtifact,
  validateEvidence,
} from "../../scripts/pr-artifacts/index.mjs";
import {
  HEAD_SHA,
  REPORT_PATH,
  REVIEW_PATH,
  RUN_ATTEMPT,
  RUN_ID,
  publisherEvidence,
  reviewLifecyclePayload,
} from "./c-fixtures.mjs";

const codes = (result) => result.errors.map((issue) => issue.code);
const expectInvalid = (input, code) => {
  const result = validateEvidence(input);
  expect(result.ok).toBe(false);
  expect(codes(result)).toContain(code);
  return result;
};

describe("trusted structured clickable references", () => {
  it("renders renderer-generated same-repository links for all supported trusted kinds", () => {
    const result = generateArtifact(publisherEvidence());
    const base = `https://github.com/maynowak/mays-jobsearch`;
    expect(result.markdown).toContain("**Trust boundary:** Evidence content is PR self-reported unless independently attested");
    expect(result.markdown).toContain(
      `[Workstream B execution report](${base}/blob/${HEAD_SHA}/${REPORT_PATH})`
    );
    expect(result.markdown).toContain(
      `[Workflow run provenance](${base}/actions/runs/${RUN_ID}/attempts/${RUN_ATTEMPT})`
    );
    expect(result.markdown).toContain(`[Tested commit](${base}/commit/${HEAD_SHA})`);
    expect(result.markdown).toContain(`[Pull request metadata](${base}/pull/42)`);

    const synthetic = generateArtifact(publisherEvidence({ evidenceSource: "local-synthetic" }));
    expect(synthetic.markdown).toContain("**Synthetic evidence:** local synthetic input — not real project acceptance and not published.");
  });

  it("rejects untrusted free-text URLs and unsafe schemes even when labels look trusted", () => {
    for (const unsafe of [
      "https://evil.example/report",
      "http://example.test/x",
      "javascript:alert(1)",
      "www.example.test",
    ]) {
      const evidence = publisherEvidence();
      evidence.evidenceReferences[0].reference = unsafe;
      expectInvalid(evidence, "UNSAFE_MARKDOWN_CONTENT");
    }
  });

  it.each([
    "../package.json",
    "/docs/reports/x.md",
    "docs/reports/../x.md",
    "docs/reports/%2e%2e/x.md",
    "docs/reports/a\\b.md",
    "docs/reports//x.md",
    "docs/reports/x.txt",
    "docs/reports/.hidden.md",
    "docs/reports/x.md%00",
  ])("rejects unsafe report-path link %s", (path) => {
    const evidence = publisherEvidence();
    evidence.evidenceReferences[0].link = { kind: "report-path", path };
    expectInvalid(evidence, "UNSAFE_REPORT_PATH");
  });

  it("rejects dot-segment repository identities that could produce unsafe links", () => {
    for (const repository of ["../..", "owner/..", "../repo", ".owner/repo", "owner/repo/extra"]) {
      expectInvalid(publisherEvidence({ repository }), "INVALID_REPOSITORY");
    }
  });

  it("rejects unknown link kinds, extra link fields and missing workflow provenance", () => {
    const unknownKind = publisherEvidence();
    unknownKind.evidenceReferences[0].link = { kind: "external", path: REPORT_PATH };
    expectInvalid(unknownKind, "INVALID_TRUSTED_LINK");

    const extraField = publisherEvidence();
    extraField.evidenceReferences[0].link = { kind: "pr", path: "docs/reports/x.md" };
    expectInvalid(extraField, "INVALID_TRUSTED_LINK");

    const missingWorkflow = publisherEvidence();
    delete missingWorkflow.workflowRunId;
    delete missingWorkflow.workflowRunAttempt;
    missingWorkflow.evidenceSource = "local-synthetic";
    expectInvalid(missingWorkflow, "INVALID_TRUSTED_LINK");

    const zeroPr = publisherEvidence({
      pullRequestNumber: 0,
      evidenceSource: "local-synthetic",
      evidenceReferences: [
        {
          id: "REF-PR",
          label: "PR",
          reference: "PR metadata",
          commitSha: HEAD_SHA,
          link: { kind: "pr" },
        },
      ],
      workflowRunId: RUN_ID,
      workflowRunAttempt: RUN_ATTEMPT,
    });
    expectInvalid(zeroPr, "INVALID_TRUSTED_LINK");
  });
});

describe("review lifecycle contract", () => {
  it("preserves initial FAIL and correction evidence separately from current acceptance", () => {
    const result = generateArtifact(publisherEvidence());
    const md = result.markdown;
    expect(md).toContain("## Review Lifecycle");
    expect(md).toContain("### Current Acceptance");
    expect(md).toContain("| Final review result | PASS_WITH_NOTES |");
    expect(md).toContain("| Owner decision | PENDING |");
    expect(md).toContain("| Correction rounds | 1 |");
    expect(md).toContain("### Historical Review Rounds");
    expect(md).toContain("| 1 | FAIL | H1 | HIGH | YES | FIXED | Fail-open stale evidence path found during review. |");
    expect(md).toContain("| 2 | PASS_WITH_NOTES | M1 | MEDIUM | NO | ACCEPTED | Residual risk documented and accepted. |");
    expect(md).toContain("- Pattern-based secret detection residual.");
    expect(md.indexOf("### Current Acceptance")).toBeLessThan(md.indexOf("### Historical Review Rounds"));
  });

  it("rejects final result that conflicts with the latest review round", () => {
    const evidence = publisherEvidence();
    evidence.reviewLifecycle.finalResult = "FAIL";
    expectInvalid(evidence, "FINAL_REVIEW_RESULT_CONFLICT");
  });

  it("rejects missing source reference id and unknown reviewer fields", () => {
    const missingRef = publisherEvidence();
    missingRef.reviewLifecycle.sourceReferenceId = "REF-UNKNOWN";
    expectInvalid(missingRef, "UNKNOWN_EVIDENCE_REFERENCE");

    const unknownField = publisherEvidence();
    unknownField.reviewLifecycle.extra = "not allowlisted";
    expectInvalid(unknownField, "UNKNOWN_FIELD");
  });

  it("rejects invalid round numbering, correction rounds and finding fields", () => {
    const badRound = publisherEvidence();
    badRound.reviewLifecycle.rounds[0].round = 2;
    expectInvalid(badRound, "INVALID_REVIEW_ROUND");

    const badCorrection = publisherEvidence();
    badCorrection.reviewLifecycle.correctionRounds = 5;
    expectInvalid(badCorrection, "INVALID_CORRECTION_ROUNDS");

    const badSeverity = publisherEvidence();
    badSeverity.reviewLifecycle.rounds[0].findings[0].severity = "UNKNOWN";
    expectInvalid(badSeverity, "INVALID_FINDING_SEVERITY");

    const badStatus = publisherEvidence();
    badStatus.reviewLifecycle.rounds[0].findings[0].status = "MAYBE";
    expectInvalid(badStatus, "INVALID_FINDING_STATUS");

    const badBlocking = publisherEvidence();
    badBlocking.reviewLifecycle.rounds[0].findings[0].blocking = "yes";
    expectInvalid(badBlocking, "INVALID_TYPE");

    const badOwner = publisherEvidence();
    badOwner.reviewLifecycle.ownerDecision = "MAYBE";
    expectInvalid(badOwner, "INVALID_OWNER_AUTHORIZATION");

    const missingResidual = publisherEvidence();
    delete missingResidual.reviewLifecycle.residualRisks;
    expectInvalid(missingResidual, "MISSING_FIELD");
  });

  it("keeps review lifecycle optional for existing Workstream B evidence", () => {
    const evidence = publisherEvidence();
    delete evidence.reviewLifecycle;
    const result = validateEvidence(evidence);
    expect(result.ok, JSON.stringify(result.errors)).toBe(true);
    expect(generateArtifact(evidence).markdown).not.toContain("## Review Lifecycle");
  });

  it("validates synthetic review payload shape independently", () => {
    const payload = reviewLifecyclePayload();
    expect(payload.rounds[0].verdict).toBe("FAIL");
    expect(payload.finalResult).toBe("PASS_WITH_NOTES");
    expect(payload.correctionRounds).toBe(1);
    expect(typeof REVIEW_PATH).toBe("string");
  });
});
