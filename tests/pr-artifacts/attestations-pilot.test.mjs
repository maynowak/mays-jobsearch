// Workstream D1 — attestation contract, synthetic pilot labels and gated owner-pilot mode tests.
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ATTESTATION_VALUES,
  createPackageManifest,
  generateArtifact,
  publishArtifact,
  validateEvidence,
  validatePackageManifest,
} from "../../scripts/pr-artifacts/index.mjs";
import { HEAD_SHA, createMockClient, publisherEvidence } from "./c-fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..");
const PUBLISH_CLI = join(REPO_ROOT, "scripts", "pr-artifacts", "publish.mjs");

function pilotEvidence(overrides = {}) {
  const base = publisherEvidence();
  const { workflowRunId: _r, workflowRunAttempt: _a, ...withoutWorkflow } = base;
  return {
    ...withoutWorkflow,
    evidenceSource: "local-synthetic",
    artifactProfile: "A01",
    artifactName: "jm-pilot-a01-engineering-summary",
    evidenceReferences: base.evidenceReferences.filter((reference) => reference.id !== "REF-WORKFLOW"),
    verificationStatus: "NOT_APPLICABLE",
    engineeringStatus: "NOT_APPLICABLE",
    qaResult: "NOT_APPLICABLE",
    securityStatus: "NOT_APPLICABLE",
    checks: base.checks.map((check) => ({ ...check, status: "NOT_APPLICABLE" })),
    reviewLifecycle: {
      ...base.reviewLifecycle,
      rounds: [
        {
          round: 1,
          verdict: "FAIL",
          findings: [
            {
              id: "H1",
              severity: "HIGH",
              blocking: true,
              summary: "Synthetic historical finding retained for pilot usability display.",
              status: "FIXED",
            },
          ],
        },
        { round: 2, verdict: "NOT_RUN", findings: [] },
      ],
      correctionRounds: 1,
      finalResult: "NOT_RUN",
      ownerDecision: "PENDING",
    },
    attestations: {
      evidenceOrigin: "SYNTHETIC",
      qa: "SYNTHETIC",
      security: "SYNTHETIC",
      platformWorkflow: "MISSING",
      independentReview: "SYNTHETIC",
      ownerApproval: "MISSING",
    },
    ownerAuthorization: "PENDING",
    publicationStatus: "NOT_RUN",
    ...overrides,
  };
}

const codes = (result) => result.errors.map((issue) => issue.code);
function expectInvalid(input, code) {
  const result = validateEvidence(input);
  expect(result.ok).toBe(false);
  expect(codes(result)).toContain(code);
  return result;
}

describe("evidence attestation contract (Workstream D1)", () => {
  it("distinguishes all required attestation classes and explicit MISSING", () => {
    expect(ATTESTATION_VALUES).toEqual(
      expect.arrayContaining([
        "SELF_REPORTED",
        "PLATFORM_REPORTED",
        "INDEPENDENTLY_VERIFIED",
        "REVIEWER_REPORTED",
        "SYNTHETIC",
        "OWNER_AUTHORIZED",
        "MISSING",
      ])
    );
  });

  it("validates synthetic pilot attestations and renders visible warning labels and attestation table", () => {
    const evidence = pilotEvidence();
    const result = validateEvidence(evidence);
    expect(result.ok, JSON.stringify(result.errors)).toBe(true);
    const rendered = generateArtifact(evidence);
    expect(rendered.artifactName).toBe("jm-pilot-a01-engineering-summary");
    expect(rendered.markdown).toContain("**SYNTHETIC PILOT**");
    expect(rendered.markdown).toContain("**NOT PRODUCT ACCEPTANCE**");
    expect(rendered.markdown).toContain("**NOT RELEASE AUTHORIZATION**");
    expect(rendered.markdown).toContain("## Evidence Attestations");
    expect(rendered.markdown).toContain("| Evidence origin | SYNTHETIC |");
    expect(rendered.markdown).toContain("| Platform workflow | MISSING |");
    expect(rendered.markdown).toContain("| Owner approval | MISSING |");
    expect(rendered.markdown).toContain("| 1 | FAIL | H1 | HIGH | YES | FIXED |");
    expect(rendered.markdown).toContain("### Synthetic Review State (not product acceptance)");
    expect(rendered.markdown).not.toContain("### Current Acceptance");
    expect(rendered.markdown).toContain("| Verification status | NOT_APPLICABLE |");
    expect(rendered.markdown).not.toContain("| 2 | PASS_WITH_NOTES |");
    const manifest = createPackageManifest(evidence, { sourceAdapters: ["vitest"] });
    expect(manifest.artifactName).toBe("jm-pilot-a01-engineering-summary");
    expect(validatePackageManifest(manifest, evidence).ok).toBe(true);
  });

  it("rejects self-reported evidence claiming independent verification", () => {
    const evidence = pilotEvidence({
      attestations: {
        evidenceOrigin: "SELF_REPORTED",
        qa: "INDEPENDENTLY_VERIFIED",
        security: "SELF_REPORTED",
        platformWorkflow: "SELF_REPORTED",
        independentReview: "MISSING",
        ownerApproval: "MISSING",
      },
    });
    expectInvalid(evidence, "SELF_REPORTED_CANNOT_SELF_VERIFY");
  });

  it("rejects platform attestation without GitHub Actions workflow provenance", () => {
    const evidence = pilotEvidence({
      attestations: { ...pilotEvidence().attestations, platformWorkflow: "PLATFORM_REPORTED" },
    });
    expectInvalid(evidence, "PLATFORM_ATTESTATION_WITHOUT_PROVENANCE");
  });

  it("does not infer owner approval from successful workflow and enforces owner decision conflict", () => {
    const result = validateEvidence({
      ...pilotEvidence(),
      ownerAuthorization: "PENDING",
      attestations: {
        evidenceOrigin: "PLATFORM_REPORTED",
        qa: "PLATFORM_REPORTED",
        security: "PLATFORM_REPORTED",
        platformWorkflow: "MISSING",
        independentReview: "MISSING",
        ownerApproval: "OWNER_AUTHORIZED",
      },
    });
    expect(result.ok).toBe(false);
    expect(codes(result)).toContain("OWNER_AUTHORIZATION_CONFLICT");
  });

  it("rejects synthetic evidence claiming real product/security/platform/owner outcomes", () => {
    const evidence = pilotEvidence({
      attestations: { ...pilotEvidence().attestations, qa: "PLATFORM_REPORTED" },
    });
    expectInvalid(evidence, "SYNTHETIC_ATTESTATION_CONFLICT");
    const owner = pilotEvidence({
      attestations: { ...pilotEvidence().attestations, ownerApproval: "OWNER_AUTHORIZED" },
    });
    expectInvalid(owner, "SYNTHETIC_ATTESTATION_CONFLICT");
  });

  it("requires review lifecycle for reviewer attestations and identifies missing attestation fields", () => {
    const noLifecycle = pilotEvidence({ evidenceReferences: pilotEvidence().evidenceReferences });
    delete noLifecycle.reviewLifecycle;
    noLifecycle.attestations = {
      evidenceOrigin: "PLATFORM_REPORTED",
      qa: "PLATFORM_REPORTED",
      security: "PLATFORM_REPORTED",
      platformWorkflow: "MISSING",
      independentReview: "REVIEWER_REPORTED",
      ownerApproval: "MISSING",
    };
    expectInvalid(noLifecycle, "REVIEWER_ATTESTATION_WITHOUT_LIFECYCLE");

    const missingField = pilotEvidence();
    delete missingField.attestations.security;
    expectInvalid(missingField, "MISSING_FIELD");
  });

  it("rejects synthetic owner approval and synthetic PASS/review acceptance claims", () => {
    const approved = pilotEvidence({ ownerAuthorization: "APPROVED" });
    expectInvalid(approved, "SYNTHETIC_OWNER_AUTHORIZATION_CONFLICT");

    const passStatus = pilotEvidence({ verificationStatus: "PASS" });
    expectInvalid(passStatus, "SYNTHETIC_STATUS_CONFLICT");

    const passCheck = pilotEvidence();
    passCheck.checks[0] = { ...passCheck.checks[0], status: "PASS" };
    expectInvalid(passCheck, "SYNTHETIC_STATUS_CONFLICT");

    const passedReview = pilotEvidence();
    passedReview.reviewLifecycle = {
      ...passedReview.reviewLifecycle,
      rounds: [
        passedReview.reviewLifecycle.rounds[0],
        { round: 2, verdict: "PASS_WITH_NOTES", findings: [] },
      ],
      finalResult: "PASS_WITH_NOTES",
    };
    expectInvalid(passedReview, "SYNTHETIC_ACCEPTANCE_CONFLICT");
  });

  it("rejects dedicated pilot artifactName for non-synthetic evidence or invalid names", () => {
    const selfReported = publisherEvidence({
      artifactName: "jm-pilot-a01-engineering-summary",
      attestations: {
        evidenceOrigin: "SELF_REPORTED",
        qa: "SELF_REPORTED",
        security: "SELF_REPORTED",
        platformWorkflow: "PLATFORM_REPORTED",
        independentReview: "MISSING",
        ownerApproval: "OWNER_AUTHORIZED",
      },
      ownerAuthorization: "APPROVED",
    });
    expectInvalid(selfReported, "PILOT_ARTIFACT_NAME_REQUIRES_SYNTHETIC");
    const badName = pilotEvidence({ artifactName: "jm-a01-engineering-summary" });
    expectInvalid(badName, "INVALID_ARTIFACT_NAME");
    const unauthorizedName = pilotEvidence({ artifactName: "jm-pilot-zzz-unauthorized" });
    expectInvalid(unauthorizedName, "INVALID_ARTIFACT_NAME");
    const wrongProfileName = pilotEvidence({ artifactName: "jm-pilot-a02-quality-acceptance" });
    expectInvalid(wrongProfileName, "PILOT_ARTIFACT_PROFILE_MISMATCH");
  });
});

describe("gated owner-pilot publisher mode (Workstream D1 preparation only)", () => {
  it("denies without explicit owner-pilot authorization and before any client call", async () => {
    const evidence = pilotEvidence();
    let calls = 0;
    const client = {
      async getPullRequest() { calls += 1; throw new Error("must not call"); },
    };
    const result = await publishArtifact({
      evidence,
      packageManifest: createPackageManifest(evidence, { sourceAdapters: ["vitest"] }),
      client,
      mode: "owner-pilot",
    });
    expect(result.state).toBe("NOT_PUBLISHED");
    expect(result.reason).toBe("OWNER_PILOT_AUTHORIZATION_REQUIRED");
    expect(calls).toBe(0);
  });

  it("rejects non-pilot scope even when flag is set", async () => {
    const standard = publisherEvidence();
    const mock = createMockClient(pilotEvidence());
    const result = await publishArtifact({
      evidence: standard,
      packageManifest: createPackageManifest(standard, { sourceAdapters: ["vitest"] }),
      client: mock.client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber: standard.pullRequestNumber,
      authorizedHeadSha: standard.headSha,
    });
    expect(result.state).toBe("FAILED");
    expect(result.reason).toBe("OWNER_PILOT_AUTHORIZATION_SCOPE_MISMATCH");
    expect(result.published).toBe(false);
  });

  it("publishes synthetic pilot evidence through mock owner-pilot create/unchanged/update/read-back/stale", async () => {
    const evidence = pilotEvidence();
    const packageManifest = createPackageManifest(evidence, { sourceAdapters: ["vitest"] });
    const mock = createMockClient(evidence);
    const created = await publishArtifact({
      evidence,
      packageManifest,
      client: mock.client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber: evidence.pullRequestNumber,
      authorizedHeadSha: evidence.headSha,
      sleepImpl: async () => {},
    });
    expect(created.state).toBe("PUBLISHED");
    expect(created.reason).toBe("CREATED");
    expect(created.publicationMechanism).toBe("OWNER_AUTHENTICATED_LOCAL_PILOT");
    expect(mock.state.artifacts[0].name).toBe("jm-pilot-a01-engineering-summary");
    expect(mock.state.artifacts[0].body).toContain("**SYNTHETIC PILOT**");
    expect(mock.state.artifacts[0].body).toContain("## Evidence Attestations");
    expect(mock.state.artifacts[0].commitOid).toBe(HEAD_SHA);

    const timestampChanged = { ...evidence, evidenceTimestamp: "2026-12-17T18:00:00Z" };
    const unchanged = await publishArtifact({
      evidence: timestampChanged,
      packageManifest: createPackageManifest(timestampChanged, { sourceAdapters: ["vitest"] }),
      client: mock.client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber: evidence.pullRequestNumber,
      authorizedHeadSha: evidence.headSha,
      sleepImpl: async () => {},
    });
    expect(unchanged.state).toBe("UNCHANGED");
    expect(mock.state.artifacts[0].versions).toHaveLength(1);

    const changed = pilotEvidence();
    changed.checks[0].details = "Changed synthetic pilot fixture detail.";
    const updated = await publishArtifact({
      evidence: changed,
      packageManifest: createPackageManifest(changed, { sourceAdapters: ["vitest"] }),
      client: mock.client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber: evidence.pullRequestNumber,
      authorizedHeadSha: evidence.headSha,
      sleepImpl: async () => {},
    });
    expect(updated.state).toBe("PUBLISHED");
    expect(updated.reason).toBe("UPDATED");
    expect(mock.state.artifacts[0].versions).toHaveLength(2);

    const staleMock = createMockClient(evidence);
    staleMock.state.pullRequest.head.sha = "3".repeat(40);
    const stale = await publishArtifact({
      evidence,
      packageManifest,
      client: staleMock.client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber: evidence.pullRequestNumber,
      authorizedHeadSha: evidence.headSha,
      sleepImpl: async () => {},
    });
    expect(stale.state).toBe("STALE");
    expect(stale.published).toBe(false);
    expect(staleMock.state.artifacts).toHaveLength(0);
  });

  it("enforces exact authorized PR/head, draft PR and profile-bound artifact names before publication", async () => {
    const evidence = pilotEvidence();
    const packageManifest = createPackageManifest(evidence, { sourceAdapters: ["vitest"] });

    const missingAuth = await publishArtifact({
      evidence,
      packageManifest,
      client: createMockClient(evidence).client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      sleepImpl: async () => {},
    });
    expect(missingAuth.state).toBe("FAILED");
    expect(missingAuth.reason).toBe("OWNER_PILOT_AUTHORIZATION_SCOPE_MISMATCH");

    const wrongPr = await publishArtifact({
      evidence,
      packageManifest,
      client: createMockClient(evidence).client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber: 99,
      authorizedHeadSha: evidence.headSha,
      sleepImpl: async () => {},
    });
    expect(wrongPr.state).toBe("FAILED");

    const wrongHead = await publishArtifact({
      evidence,
      packageManifest,
      client: createMockClient(evidence).client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber: evidence.pullRequestNumber,
      authorizedHeadSha: "4".repeat(40),
      sleepImpl: async () => {},
    });
    expect(wrongHead.state).toBe("FAILED");

    const notDraftMock = createMockClient(evidence);
    notDraftMock.state.pullRequest.draft = false;
    const notDraft = await publishArtifact({
      evidence,
      packageManifest,
      client: notDraftMock.client,
      mode: "owner-pilot",
      ownerPilotAuthorized: true,
      authorizedPullRequestNumber: evidence.pullRequestNumber,
      authorizedHeadSha: evidence.headSha,
      sleepImpl: async () => {},
    });
    expect(notDraft.state).toBe("FAILED");
    expect(notDraft.reason).toBe("OWNER_PILOT_PR_NOT_DRAFT");
    expect(notDraftMock.state.artifacts).toHaveLength(0);

    const wrongProfileName = pilotEvidence({
      artifactProfile: "A01",
      artifactName: "jm-pilot-a02-quality-acceptance",
    });
    const wrongProfileResult = validateEvidence(wrongProfileName);
    expect(wrongProfileResult.ok).toBe(false);
    expect(codes(wrongProfileResult)).toContain("PILOT_ARTIFACT_PROFILE_MISMATCH");
  });

  it("denies owner-pilot CLI without the explicit authorization flag before network use", () => {
    const dir = mkdtempSync(join(tmpdir(), "pr-artifact-d1-cli-"));
    try {
      const evidence = pilotEvidence();
      const evidencePath = join(dir, "evidence.json");
      const manifestPath = join(dir, "manifest.json");
      writeFileSync(evidencePath, JSON.stringify(evidence));
      writeFileSync(manifestPath, JSON.stringify(createPackageManifest(evidence, { sourceAdapters: ["vitest"] })));
      const denied = spawnSync(
        process.execPath,
        [PUBLISH_CLI, "--evidence", evidencePath, "--package-manifest", manifestPath, "--mode", "owner-pilot"],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(denied.status).toBe(1);
      expect(JSON.parse(denied.stdout).state).toBe("NOT_PUBLISHED");
      expect(JSON.parse(denied.stdout).reason).toBe("OWNER_PILOT_AUTHORIZATION_REQUIRED");

      const missingBinding = spawnSync(
        process.execPath,
        [PUBLISH_CLI, "--evidence", evidencePath, "--package-manifest", manifestPath, "--mode", "owner-pilot", "--owner-authorized-pilot"],
        {
          cwd: REPO_ROOT,
          encoding: "utf8",
          env: { ...process.env, GH_TOKEN: "", GITHUB_TOKEN: "" },
        }
      );
      expect(missingBinding.status).toBe(2);
      expect(missingBinding.stderr).toContain("--authorized-pr-number");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
