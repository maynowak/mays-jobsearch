// Workstream B — deterministic Markdown rendering, profile contracts and CLI tests.
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CATEGORY_VALUES,
  MAX_BODY_BYTES_DEFAULT,
  PROFILE_CONTRACTS,
  PROFILE_IDS,
  computeContentHash,
  generateArtifact,
  validateEvidence,
} from "../../scripts/pr-artifacts/index.mjs";
import { HEAD_SHA, OTHER_SHA, validEvidence } from "./evidence-fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..");
const CLI = join(REPO_ROOT, "scripts", "pr-artifacts", "generate.mjs");

function allCategoryChecks() {
  return CATEGORY_VALUES.map((category) => ({
    id: `check-${category}`,
    name: `Synthetic ${category} check`,
    category,
    status: "PASS",
    details: `Synthetic ${category} evidence.`,
    testedSha: HEAD_SHA,
    evidenceRef: "REF-1",
  }));
}

function tempDir(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

describe("profiles A01/A02 — complete deterministic rendering", () => {
  it.each([
    ["A01", "jm-a01-engineering-summary", "Engineering Summary"],
    ["A02", "jm-a02-quality-acceptance", "Quality Acceptance"],
  ])("%s renders all categories with stable artifact name and section order", (profile, artifactName, title) => {
    const result = generateArtifact(
      validEvidence({ artifactProfile: profile, checks: allCategoryChecks() })
    );
    expect(result.artifactName).toBe(artifactName);
    expect(result.profileTitle).toBe(title);
    expect(result.markdown).toContain(`# ${profile} — ${title} (PR Artifact Markdown)`);
    expect(result.markdown).toContain("Unsupported checks omitted by profile contract: 0");
    for (const category of CATEGORY_VALUES) {
      expect(result.markdown).toContain(`check-${category}`);
    }
    const headings = [
      "## Metadata",
      "## Status Overview",
      "## DID",
      "## DONE",
      "## OPEN",
      "## BLOCKED",
      "## Metrics",
      "## Evidence Checks",
      "## Check Status Counts",
      "## Evidence References",
      "## Provenance",
    ];
    const positions = headings.map((heading) => result.markdown.indexOf(heading));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("renders all mandatory metadata, provenance and commit-specific references", () => {
    const result = generateArtifact(validEvidence());
    expect(result.artifactName).toBe("jm-a01-engineering-summary");
    for (const expected of [
      "JM-PR-ARTIFACT-MARKDOWN-01B",
      "maynowak/mays-jobsearch",
      "| PR number | 0 |",
      "1".repeat(40),
      HEAD_SHA,
      "local-synthetic",
      "2026-12-17T12:00:00Z",
      "A01 — Engineering Summary",
      "jm-a01-engineering-summary",
      "| Verification status | PASS |",
      "| Engineering status | PASS |",
      "| QA result | PASS |",
      "| Security status | PASS |",
      "| Publication status | NOT_RUN |",
      "| Owner authorization | NOT_APPLICABLE |",
      result.semanticHash,
      "REF-1",
      "REF-2",
      "npm run release:verify",
      "No external assets or attachments are embedded.",
    ]) {
      expect(result.markdown).toContain(expected);
    }
    expect(result.bytes).toBe(Buffer.byteLength(result.markdown, "utf8"));
    expect(result.contentHash).toBe(computeContentHash(result.markdown));
    expect(result.maxBytes).toBe(MAX_BODY_BYTES_DEFAULT);
  });

  it("is deterministic and exposes stable semantic/content hashes", () => {
    const input = validEvidence({
      evidenceSource: "github-actions",
      pullRequestNumber: 1,
      workflowRunId: "123456789",
      workflowRunAttempt: 1,
    });
    const first = generateArtifact(input);
    const second = generateArtifact(JSON.parse(JSON.stringify(input)));
    expect(second).toEqual(first);

    const volatile = generateArtifact(
      validEvidence({
        evidenceSource: "github-actions",
        pullRequestNumber: 1,
        workflowRunId: "9876543210",
        workflowRunAttempt: 3,
        evidenceTimestamp: "2026-12-17T14:30:00Z",
      })
    );
    expect(volatile.semanticHash).toBe(first.semanticHash);
    expect(volatile.contentHash).not.toBe(first.contentHash);
    expect(volatile.markdown).not.toBe(first.markdown);
  });

  it("keeps QA result and owner authorization as separate rendered dimensions", () => {
    const reviewPending = generateArtifact(
      validEvidence({ qaResult: "PASS", ownerAuthorization: "PENDING" })
    ).markdown;
    expect(reviewPending).toContain("| QA result | PASS |");
    expect(reviewPending).toContain("| Owner authorization | PENDING |");
    expect(reviewPending).not.toContain("| Owner authorization | APPROVED |");

    const approvedDespiteFail = generateArtifact(
      validEvidence({
        verificationStatus: "FAIL",
        engineeringStatus: "FAIL",
        qaResult: "FAIL",
        securityStatus: "NOT_RUN",
        ownerAuthorization: "APPROVED",
        checks: [
          {
            id: "failed-test",
            name: "Failed test",
            category: "quality",
            status: "FAIL",
            details: "Failed assertion.",
          },
        ],
      })
    ).markdown;
    expect(approvedDespiteFail).toContain("| QA result | FAIL |");
    expect(approvedDespiteFail).toContain("| Owner authorization | APPROVED |");
  });
});

describe("profiles A03–A06 — reusable contracts render supported evidence only", () => {
  it.each([
    ["A03", "jm-a03-security-privacy", ["security", "privacy", "governance", "general"]],
    ["A04", "jm-a04-ux-visual-acceptance", ["ux", "engineering", "general"]],
    ["A05", "jm-a05-release-readiness", ["release", "governance", "quality", "security", "engineering", "general"]],
    ["A06", "jm-a06-seo-geo-acceptance", ["seo", "geo", "engineering", "general"]],
  ])("%s filters unsupported categories explicitly", (profile, artifactName, supported) => {
    const checks = allCategoryChecks();
    const result = generateArtifact(validEvidence({ artifactProfile: profile, checks }));
    expect(result.artifactName).toBe(artifactName);
    const omitted = CATEGORY_VALUES.filter((category) => !supported.includes(category));
    expect(omitted.length).toBeGreaterThan(0);
    expect(result.markdown).toContain(
      `Unsupported checks omitted by profile contract: ${omitted.length} (omitted PASS/NOT_APPLICABLE only; non-pass unsupported checks are rejected)`
    );
    for (const category of supported) expect(result.markdown).toContain(`check-${category}`);
    for (const category of omitted) expect(result.markdown).not.toContain(`check-${category}`);
  });

  it("exposes safe stable profile artifact names for all six profiles", () => {
    expect(PROFILE_IDS).toEqual(["A01", "A02", "A03", "A04", "A05", "A06"]);
    for (const id of PROFILE_IDS) {
      const contract = PROFILE_CONTRACTS[id];
      expect(contract.artifactName).toMatch(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/);
      expect(contract.artifactName.length).toBeLessThanOrEqual(231);
      expect(contract.artifactName).not.toMatch(/^[0-9]+$/);
    }
  });
});

describe("explicit missing-data, failure, skipped, stale and partial states", () => {
  it("renders NO_DATA indicators and never infers PASS from empty evidence", () => {
    const evidence = validEvidence({
      verificationStatus: "PARTIAL",
      engineeringStatus: "NOT_RUN",
      qaResult: "NOT_RUN",
      securityStatus: "NOT_RUN",
      publicationStatus: "NOT_RUN",
      ownerAuthorization: "NOT_APPLICABLE",
      evidenceReferences: [],
      checks: [],
      did: [],
      done: [],
      open: [],
      blocked: [],
      metrics: [],
    });
    expect(validateEvidence(evidence).ok).toBe(true);
    const result = generateArtifact(evidence);
    expect(result.markdown.match(/NO_DATA/g)?.length).toBeGreaterThanOrEqual(7);
    expect(result.markdown).toContain("| Verification status | PARTIAL |");
    expect(result.markdown).not.toContain("| Verification status | PASS |");
    expect(result.markdown).toContain("## DID");
    expect(result.markdown).toContain("- NO_DATA — no entries supplied.");
  });

  it("renders failed and skipped checks explicitly", () => {
    const failed = generateArtifact(
      validEvidence({
        verificationStatus: "FAIL",
        engineeringStatus: "FAIL",
        qaResult: "FAIL",
        securityStatus: "NOT_RUN",
        checks: [
          {
            id: "failed-test",
            name: "Failed test",
            category: "quality",
            status: "FAIL",
            details: "Assertion failed.",
          },
        ],
      })
    );
    expect(failed.markdown).toContain("| Verification status | FAIL |");
    expect(failed.markdown).toContain("| QA result | FAIL |");
    expect(failed.markdown).toContain("| failed-test | Failed test | quality | FAIL |");
    expect(failed.markdown).not.toContain("| Verification status | PASS |");

    const skipped = generateArtifact(
      validEvidence({
        verificationStatus: "SKIPPED",
        engineeringStatus: "SKIPPED",
        qaResult: "SKIPPED",
        securityStatus: "NOT_RUN",
        checks: [
          {
            id: "skipped-test",
            name: "Cancelled test",
            category: "quality",
            status: "SKIPPED",
            details: "Cancelled before execution.",
          },
        ],
      })
    );
    expect(skipped.markdown).toContain("| Verification status | SKIPPED |");
    expect(skipped.markdown).toContain("| QA result | SKIPPED |");
    expect(skipped.markdown).toContain("Cancelled before execution.");
    expect(skipped.markdown).toContain("| skipped-test | Cancelled test | quality | SKIPPED |");
  });

  it("renders partial acceptance and pending owner approval distinctly", () => {
    const result = generateArtifact(
      validEvidence({
        verificationStatus: "PARTIAL",
        engineeringStatus: "PARTIAL",
        qaResult: "PARTIAL",
        securityStatus: "NOT_RUN",
        ownerAuthorization: "PENDING",
        checks: [
          {
            id: "partial-test",
            name: "Partial test",
            category: "quality",
            status: "PARTIAL",
            details: "One viewport checked.",
          },
        ],
      })
    );
    expect(result.markdown).toContain("| Verification status | PARTIAL |");
    expect(result.markdown).toContain("| QA result | PARTIAL |");
    expect(result.markdown).toContain("| Owner authorization | PENDING |");
    expect(result.markdown).toContain("| partial-test | Partial test | quality | PARTIAL |");
  });

  it("renders stale evidence with explicit head/tested distinction", () => {
    const stale = validEvidence({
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
          details: "Tested an older commit.",
          testedSha: OTHER_SHA,
          evidenceRef: "REF-1",
        },
      ],
    });
    expect(validateEvidence(stale).ok).toBe(true);
    const result = generateArtifact(stale);
    expect(result.markdown).toContain("| Verification status | STALE |");
    expect(result.markdown).toContain("| Actually tested SHA | " + OTHER_SHA + " |");
    expect(result.markdown).toContain("| PR head SHA | " + HEAD_SHA + " |");
    expect(result.markdown).toContain("| stale-check | Stale check | quality | STALE |");
  });

  it("rejects a PASS when stale head/tested SHA values disagree", () => {
    const result = validateEvidence(validEvidence({ testedSha: OTHER_SHA, checks: [] }));
    expect(result.ok).toBe(false);
    expect(result.errors.map((issue) => issue.code)).toContain("STALE_EVIDENCE_REQUIRES_STALE_STATUS");
  });
});

describe("CLI — local only, outside repository, fail-closed", () => {
  it("writes deterministic Markdown outside the repository and prints a summary", () => {
    const dir = tempDir("pr-artifact-cli-ok-");
    try {
      const input = join(dir, "evidence.json");
      const out = join(dir, "report.md");
      const evidence = validEvidence();
      writeFileSync(input, JSON.stringify(evidence), "utf8");
      const result = spawnSync(process.execPath, [CLI, "--input", input, "--out", out], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(result.status, result.stderr).toBe(0);
      const summary = JSON.parse(result.stdout);
      const direct = generateArtifact(evidence);
      expect(summary.artifactName).toBe("jm-a01-engineering-summary");
      expect(summary.contentHash).toBe(direct.contentHash);
      expect(summary.semanticHash).toBe(direct.semanticHash);
      expect(readFileSync(out, "utf8")).toBe(direct.markdown);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses output inside the repository-indexed tree", () => {
    const dir = tempDir("pr-artifact-cli-inside-");
    try {
      const input = join(dir, "evidence.json");
      const out = join(REPO_ROOT, "tmp-pr-artifact-output.md");
      writeFileSync(input, JSON.stringify(validEvidence()), "utf8");
      const result = spawnSync(process.execPath, [CLI, "--input", input, "--out", out], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(result.status).toBe(2);
      expect(result.stderr).toContain("outside the repository-indexed tree");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses symlink output and oversized input files fail-closed", () => {
    const dir = tempDir("pr-artifact-cli-safety-");
    try {
      const input = join(dir, "evidence.json");
      writeFileSync(input, JSON.stringify(validEvidence()), "utf8");
      const target = join(dir, "target.md");
      writeFileSync(target, "do not overwrite\n", "utf8");
      const link = join(dir, "link.md");
      symlinkSync(target, link);
      const symlinkResult = spawnSync(process.execPath, [CLI, "--input", input, "--out", link], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(symlinkResult.status).toBe(2);
      expect(symlinkResult.stderr).toContain("symbolic link");
      expect(readFileSync(target, "utf8")).toBe("do not overwrite\n");

      const hugeInput = join(dir, "huge.json");
      writeFileSync(hugeInput, "{" + "x".repeat(1024 * 1024 + 10) + "}", "utf8");
      const hugeResult = spawnSync(
        process.execPath,
        [CLI, "--input", hugeInput, "--out", join(dir, "huge.md")],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(hugeResult.status).toBe(2);
      expect(hugeResult.stderr).toContain("1048576-byte limit");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("handles malformed JSON and validation failures with explicit exit codes", () => {
    const dir = tempDir("pr-artifact-cli-invalid-");
    try {
      const malformed = join(dir, "bad.json");
      writeFileSync(malformed, "{ broken", "utf8");
      const badJson = spawnSync(process.execPath, [CLI, "--input", malformed, "--out", join(dir, "bad.md")], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(badJson.status).toBe(2);
      expect(badJson.stderr).toContain("not valid JSON");

      const fakeSecret = "ghp_" + "A".repeat(24);
      const secretEvidence = validEvidence({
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
      const secretInput = join(dir, "secret.json");
      const secretOut = join(dir, "secret.md");
      writeFileSync(secretInput, JSON.stringify(secretEvidence), "utf8");
      const secretResult = spawnSync(process.execPath, [CLI, "--input", secretInput, "--out", secretOut], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(secretResult.status).toBe(1);
      expect(secretResult.stderr).toContain("SECRET_OR_PII_DETECTED");
      expect(secretResult.stderr).not.toContain(fakeSecret);
      expect(() => readFileSync(secretOut, "utf8")).toThrow();

      const validInput = join(dir, "valid.json");
      const tooBigOut = join(dir, "too-big.md");
      writeFileSync(validInput, JSON.stringify(validEvidence()), "utf8");
      const oversized = spawnSync(
        process.execPath,
        [CLI, "--input", validInput, "--out", tooBigOut, "--max-bytes", "100"],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(oversized.status).toBe(1);
      expect(oversized.stderr).toContain("REPORT_TOO_LARGE");
      expect(() => readFileSync(tooBigOut, "utf8")).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
