// Workstream C — collector, source adapters and package-safety tests.
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  COLLECTOR_ADAPTER_IDS,
  DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS,
  createPackageManifest,
  deriveStatus,
  listAdapterMetadata,
  validatePackageManifest,
} from "../../scripts/pr-artifacts/index.mjs";
import { ADAPTERS } from "../../scripts/pr-artifacts/adapters/index.mjs";
import { CollectorError } from "../../scripts/pr-artifacts/errors.mjs";
import { collectEvidenceFromManifest, collectEvidenceFromManifestFile } from "../../scripts/pr-artifacts/collect-evidence.mjs";
import {
  BASE_SHA,
  HEAD_SHA,
  OTHER_SHA,
  PR_NUMBER,
  REPORT_PATH,
  REPO,
  RUN_ATTEMPT,
  RUN_ID,
  publisherEvidence,
  sourcePayloads,
  writeCollectorManifest,
  writeSourceFiles,
} from "./c-fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..");
const CLI = join(REPO_ROOT, "scripts", "pr-artifacts", "collect-evidence.mjs");

function tempDir(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

function context() {
  return {
    repoRoot: REPO_ROOT,
    repository: REPO,
    pullRequestNumber: PR_NUMBER,
    baseSha: BASE_SHA,
    headSha: HEAD_SHA,
    testedSha: HEAD_SHA,
    workflowRunId: RUN_ID,
    workflowRunAttempt: RUN_ATTEMPT,
    allowedWorkflows: DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS,
    sourcePath: join(REPO_ROOT, "docs/reports/JM-PR-ARTIFACT-MARKDOWN-01B-EXECUTION-REPORT.md"),
  };
}

function expectCollectorError(fn, code) {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(CollectorError);
    expect(error.code).toBe(code);
    return;
  }
  throw new Error(`Expected CollectorError ${code}`);
}

describe("adapter metadata contracts", () => {
  it("defines all nine adapters with required provenance/format/freshness/status contracts", () => {
    const metadata = listAdapterMetadata();
    expect(metadata.map((entry) => entry.adapterId).sort()).toEqual([...COLLECTOR_ADAPTER_IDS].sort());
    for (const entry of metadata) {
      for (const field of [
        "supportedSourceFormat",
        "requiredProvenance",
        "actuallyTestedSha",
        "freshness",
        "trustClassification",
        "statusMapping",
        "unsupportedCategories",
        "missingDataBehavior",
      ]) {
        expect(entry[field], `${entry.adapterId}.${field}`).toBeTruthy();
      }
    }
  });

  it("derives aggregate states without ever turning missing/empty evidence into PASS", () => {
    expect(deriveStatus([])).toBe("NO_DATA");
    expect(deriveStatus([{ status: "NOT_RUN" }])).toBe("NOT_RUN");
    expect(deriveStatus([{ status: "NO_DATA" }])).toBe("NO_DATA");
    expect(deriveStatus([{ status: "PASS" }, { status: "SKIPPED" }])).toBe("PARTIAL");
    expect(deriveStatus([{ status: "PASS" }, { status: "NOT_APPLICABLE" }])).toBe("PASS");
    expect(deriveStatus([{ status: "PASS" }, { status: "FAIL" }])).toBe("FAIL");
  });
});

describe("collector integration — complete A01/A02 profiles", () => {
  it("collects A01 complete evidence package from structured sources and valid manifest", () => {
    const dir = tempDir("pr-artifacts-collect-a01-");
    try {
      const adapters = ["pr-classification", "workflow-run", "vitest", "task-reports", "review-lifecycle"];
      const { manifestPath } = writeCollectorManifest(dir, { adapters });
      const collected = collectEvidenceFromManifestFile(manifestPath);
      expect(collected.evidence.verificationStatus).toBe("PASS");
      expect(collected.evidence.engineeringStatus).toBe("PASS");
      expect(collected.evidence.qaResult).toBe("PASS");
      expect(collected.evidence.securityStatus).toBe("NOT_APPLICABLE");
      expect(collected.evidence.publicationStatus).toBe("NOT_RUN");
      expect(collected.evidence.ownerAuthorization).toBe("PENDING");
      expect(collected.evidence.checks.map((check) => check.id).sort()).toEqual(
        ["pr-classification", "review-lifecycle", "task-reports", "vitest", "workflow-run"].sort()
      );
      expect(collected.evidence.reviewLifecycle.rounds[0].verdict).toBe("FAIL");
      expect(collected.evidence.reviewLifecycle.finalResult).toBe("PASS_WITH_NOTES");
      expect(collected.evidence.evidenceReferences.some((ref) => ref.link?.kind === "report-path")).toBe(true);
      expect(collected.evidence.evidenceReferences.some((ref) => ref.link?.kind === "workflow-run")).toBe(true);
      const packageManifest = createPackageManifest(collected.evidence, { sourceAdapters: collected.sourceAdapters });
      expect(validatePackageManifest(packageManifest, collected.evidence).ok).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("collects A02 complete evidence package across all nine adapters", () => {
    const dir = tempDir("pr-artifacts-collect-a02-");
    try {
      const { manifestPath } = writeCollectorManifest(dir, {
        adapters: [...COLLECTOR_ADAPTER_IDS],
        evidence: publisherEvidence({ artifactProfile: "A02", taskId: "JM-PR-ARTIFACT-MARKDOWN-01C" }),
      });
      const collected = collectEvidenceFromManifestFile(manifestPath);
      expect(collected.evidence.artifactProfile).toBe("A02");
      expect(collected.evidence.verificationStatus).toBe("PASS");
      expect(collected.evidence.engineeringStatus).toBe("PASS");
      expect(collected.evidence.qaResult).toBe("PASS");
      expect(collected.evidence.securityStatus).toBe("PASS");
      expect(collected.evidence.checks).toHaveLength(9);
      expect(collected.sourceAdapters).toHaveLength(9);
      expect(collected.evidence.reviewLifecycle.correctionRounds).toBe(1);
      const packageManifest = createPackageManifest(collected.evidence, { sourceAdapters: collected.sourceAdapters });
      expect(validatePackageManifest(packageManifest, collected.evidence).ok).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("maps missing evidence to NO_DATA and never creates a PASS", () => {
    const dir = tempDir("pr-artifacts-collect-missing-");
    try {
      const { manifestPath } = writeCollectorManifest(dir, { adapters: [] });
      const collected = collectEvidenceFromManifestFile(manifestPath);
      expect(collected.evidence.verificationStatus).toBe("NO_DATA");
      expect(collected.evidence.checks).toEqual([]);
      expect(collected.evidence.evidenceReferences).toEqual([]);
      expect(collected.evidence.publicationStatus).toBe("NOT_RUN");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("source adapters — status mapping and fail-closed provenance", () => {
  it("maps Vitest failed/pending/zero results and rejects malformed counts", () => {
    const ctx = context();
    const adapter = ADAPTERS.vitest;
    expect(
      adapter.collect({ numTotalTests: 5, numPassedTests: 3, numFailedTests: 2, testResults: [] }, ctx).checks[0].status
    ).toBe("FAIL");
    expect(
      adapter.collect({ numTotalTests: 5, numPassedTests: 4, numFailedTests: 0, numPendingTests: 1, testResults: [] }, ctx).checks[0].status
    ).toBe("PARTIAL");
    expect(
      adapter.collect({ numTotalTests: 0, numPassedTests: 0, numFailedTests: 0, testResults: [] }, ctx).checks[0].status
    ).toBe("NO_DATA");
    expectCollectorError(
      () => adapter.collect({ numTotalTests: 2, numPassedTests: 5, numFailedTests: 0, testResults: [] }, ctx),
      "VITEST_MALFORMED"
    );
    expectCollectorError(
      () => adapter.collect({ numTotalTests: 10, numPassedTests: 5, numFailedTests: 0, numPendingTests: 0, numTodoTests: 0, testResults: [] }, ctx),
      "VITEST_MALFORMED"
    );
    expectCollectorError(() => adapter.collect({ numTotalTests: "5" }, ctx), "VITEST_MALFORMED");
  });

  it("maps Playwright failed/partial/zero results and rejects malformed stats", () => {
    const ctx = context();
    const adapter = ADAPTERS.playwright;
    expect(
      adapter.collect({ stats: { expected: 2, unexpected: 1, skipped: 0, flaky: 0 }, errors: [] }, ctx).checks[0].status
    ).toBe("FAIL");
    expect(
      adapter.collect({ stats: { expected: 2, unexpected: 0, skipped: 1, flaky: 0 }, errors: [] }, ctx).checks[0].status
    ).toBe("PARTIAL");
    expect(
      adapter.collect({ stats: { expected: 0, unexpected: 0, skipped: 0, flaky: 0 }, errors: [] }, ctx).checks[0].status
    ).toBe("NO_DATA");
    expectCollectorError(() => adapter.collect({ stats: { expected: -1, unexpected: 0, skipped: 0, flaky: 0 } }, ctx), "PLAYWRIGHT_MALFORMED");
  });

  it("maps CodeQL status/alerts and rejects repository/SHA mismatches", () => {
    const ctx = context();
    const adapter = ADAPTERS.codeql;
    expect(adapter.collect({ repository: REPO, commitSha: HEAD_SHA, analysisStatus: "success", alerts: { open: 0 } }, ctx).checks[0].status).toBe("PASS");
    expect(adapter.collect({ repository: REPO, commitSha: HEAD_SHA, analysisStatus: "success", alerts: { open: 2 } }, ctx).checks[0].status).toBe("FAIL");
    expect(adapter.collect({ repository: REPO, commitSha: HEAD_SHA, analysisStatus: "pending", alerts: { open: 0 } }, ctx).checks[0].status).toBe("NOT_RUN");
    expect(adapter.collect({ repository: REPO, commitSha: HEAD_SHA, analysisStatus: "success" }, ctx).checks[0].status).toBe("NO_DATA");
    expectCollectorError(
      () => adapter.collect({ repository: "other/repo", commitSha: HEAD_SHA, analysisStatus: "success", alerts: { open: 0 } }, ctx),
      "PROVENANCE_REPOSITORY_MISMATCH"
    );
    expectCollectorError(
      () => adapter.collect({ repository: REPO, commitSha: OTHER_SHA, analysisStatus: "success", alerts: { open: 0 } }, ctx),
      "PROVENANCE_SHA_MISMATCH"
    );
  });

  it("rejects forged workflow metadata, forks, wrong events/run ids/attempts/SHAs and maps conclusions", () => {
    const ctx = context();
    const adapter = ADAPTERS["workflow-run"];
    const base = sourcePayloads(publisherEvidence())["workflow-run"];
    expect(adapter.collect(base, ctx).checks[0].status).toBe("PASS");
    expect(
      adapter.collect({ ...base, conclusion: "cancelled" }, ctx).checks[0].status
    ).toBe("SKIPPED");
    expect(
      adapter.collect({ ...base, conclusion: "failure" }, ctx).checks[0].status
    ).toBe("FAIL");
    expect(
      adapter.collect({ ...base, status: "in_progress", conclusion: null }, ctx).checks[0].status
    ).toBe("NOT_RUN");
    expectCollectorError(() => adapter.collect({ ...base, head_repository: { full_name: "fork/repo" } }, ctx), "PROVENANCE_REPOSITORY_MISMATCH");
    expectCollectorError(() => adapter.collect({ ...base, event: "push" }, ctx), "PROVENANCE_EVENT_MISMATCH");
    expectCollectorError(() => adapter.collect({ ...base, name: "Untrusted" }, ctx), "PROVENANCE_WORKFLOW_NOT_ALLOWLISTED");
    expectCollectorError(() => adapter.collect({ ...base, id: 999 }, ctx), "PROVENANCE_RUN_ID_MISMATCH");
    expectCollectorError(() => adapter.collect({ ...base, run_attempt: 2 }, ctx), "PROVENANCE_RUN_ATTEMPT_MISMATCH");
    expectCollectorError(
      () => adapter.collect({ ...base, pull_requests: [{ number: 99, head: { sha: HEAD_SHA }, base: { sha: BASE_SHA } }] }, ctx),
      "PROVENANCE_PR_MISMATCH"
    );
    expectCollectorError(
      () => adapter.collect({ ...base, pull_requests: [{ number: 42, head: { sha: OTHER_SHA }, base: { sha: BASE_SHA } }] }, ctx),
      "PROVENANCE_PR_MISMATCH"
    );
    expectCollectorError(() => adapter.collect({ ...base, head_sha: OTHER_SHA }, ctx), "PROVENANCE_SHA_MISMATCH");
  });

  it("rejects unsafe or cross-commit task report references", () => {
    const ctx = context();
    const adapter = ADAPTERS["task-reports"];
    expect(adapter.collect({ reports: [] }, ctx).checks[0].status).toBe("NO_DATA");
    for (const badPath of ["../x.md", "docs/reports/../x.md", "docs/reports/%2e%2e/x.md", "/abs.md", "package.json"]) {
      expectCollectorError(
        () => adapter.collect({ reports: [{ path: badPath, commitSha: HEAD_SHA }] }, ctx),
        badPath === "package.json" ? "UNSAFE_REPORT_PATH" : "UNSAFE_REPORT_PATH"
      );
    }
    expectCollectorError(
      () => adapter.collect({ reports: [{ path: REPORT_PATH, commitSha: OTHER_SHA }] }, ctx),
      "PROVENANCE_SHA_MISMATCH"
    );
  });

  it("maps release ledger/verification, SEO validator and review lifecycle outcomes", () => {
    const ctx = context();
    const release = ADAPTERS["release-readiness"];
    const releasePayload = sourcePayloads(publisherEvidence())["release-readiness"];
    expect(release.collect(releasePayload, ctx).checks[0].status).toBe("PASS");
    expect(
      release.collect(
        { ...releasePayload, latestRelease: { ...releasePayload.latestRelease, status: "prepared" } },
        ctx
      ).checks[0].status
    ).toBe("PARTIAL");
    expect(
      release.collect({ ...releasePayload, verification: { exitCode: 1 } }, ctx).checks[0].status
    ).toBe("FAIL");
    expect(
      release.collect({ ...releasePayload, verification: null }, ctx).checks[0].status
    ).toBe("NO_DATA");
    expectCollectorError(
      () =>
        release.collect(
          { ...releasePayload, latestRelease: { ...releasePayload.latestRelease, version: "9.9.9" } },
          ctx
        ),
      "RELEASE_LEDGER_INVALID"
    );

    const seo = ADAPTERS["seo-validator"];
    const seoPayload = sourcePayloads(publisherEvidence())["seo-validator"];
    expect(seo.collect(seoPayload, ctx).checks[0].status).toBe("PASS");
    expect(seo.collect({ ...seoPayload, ok: false }, ctx).checks[0].status).toBe("FAIL");
    expect(seo.collect({ ...seoPayload, sitemapUrls: 0 }, ctx).checks[0].status).toBe("NO_DATA");
    expectCollectorError(() => seo.collect({ ...seoPayload, sha: OTHER_SHA }, ctx), "PROVENANCE_SHA_MISMATCH");
    expectCollectorError(
      () => seo.collect({ ...seoPayload, url: "https://evil.example/" }, ctx),
      "SEO_VALIDATOR_UNTRUSTED_HOST"
    );

    const review = ADAPTERS["review-lifecycle"];
    const reviewPayload = sourcePayloads(publisherEvidence())["review-lifecycle"];
    const reviewResult = review.collect(reviewPayload, ctx);
    expect(reviewResult.checks[0].status).toBe("PASS");
    expect(reviewResult.reviewLifecycle.rounds[0].verdict).toBe("FAIL");
    expect(reviewResult.reviewLifecycle.finalResult).toBe("PASS_WITH_NOTES");
    expectCollectorError(
      () => review.collect({ ...reviewPayload, finalResult: "UNKNOWN" }, ctx),
      "REVIEW_LIFECYCLE_MALFORMED"
    );
  });

  it("rejects malformed source files and unsigned/forged manifest fields fail-closed", () => {
    const dir = tempDir("pr-artifacts-collect-invalid-");
    try {
      const manifest = {
        schemaVersion: 1,
        taskId: "JM-PR-ARTIFACT-MARKDOWN-01C",
        repository: REPO,
        pullRequestNumber: PR_NUMBER,
        baseSha: BASE_SHA,
        headSha: HEAD_SHA,
        testedSha: HEAD_SHA,
        evidenceSource: "local-synthetic",
        workflowRunId: RUN_ID,
        workflowRunAttempt: RUN_ATTEMPT,
        evidenceTimestamp: "2026-12-17T15:00:00Z",
        artifactProfile: "A01",
        ownerAuthorization: "PENDING",
        sources: [{ adapter: "unknown", path: "inputs/x.json" }],
      };
      expectCollectorError(
        () => collectEvidenceFromManifest(manifest, { manifestDir: dir, repoRoot: REPO_ROOT }),
        "UNKNOWN_ADAPTER"
      );
      const duplicate = { ...manifest, sources: [{ adapter: "vitest", path: "a.json" }, { adapter: "vitest", path: "b.json" }] };
      expectCollectorError(
        () => collectEvidenceFromManifest(duplicate, { manifestDir: dir, repoRoot: REPO_ROOT }),
        "DUPLICATE_ADAPTER"
      );
      const extra = { ...manifest, extra: true, sources: [] };
      expectCollectorError(
        () => collectEvidenceFromManifest(extra, { manifestDir: dir, repoRoot: REPO_ROOT }),
        "MANIFEST_MALFORMED"
      );
      const traversal = { ...manifest, sources: [{ adapter: "vitest", path: "../escape.json" }] };
      let threw = false;
      try {
        collectEvidenceFromManifest(traversal, { manifestDir: dir, repoRoot: REPO_ROOT });
      } catch (error) {
        threw = true;
        expect(["UNSAFE_PACKAGE_PATH", "UNSAFE_REPORT_PATH"].includes(error.code)).toBe(true);
      }
      expect(threw).toBe(true);

      const symlinkDir = tempDir("pr-artifacts-collect-symlink-");
      try {
        const realFile = join(symlinkDir, "real.json");
        writeFileSync(realFile, JSON.stringify(sourcePayloads(publisherEvidence()).vitest));
        mkdirSync(join(symlinkDir, "inputs"));
        symlinkSync(realFile, join(symlinkDir, "inputs", "vitest.json"));
        const symlinkManifest = { ...manifest, sources: [{ adapter: "vitest", path: "inputs/vitest.json" }] };
        let symlinkThrew = false;
        try {
          collectEvidenceFromManifest(symlinkManifest, { manifestDir: symlinkDir, repoRoot: REPO_ROOT });
        } catch (error) {
          symlinkThrew = true;
          expect(error.code).toBe("PACKAGE_SYMLINK");
        }
        expect(symlinkThrew).toBe(true);
      } finally {
        rmSync(symlinkDir, { recursive: true, force: true });
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("collector CLI — local deterministic output", () => {
  it("lists adapter metadata and collects a package outside the repository", () => {
    const dir = tempDir("pr-artifacts-collect-cli-");
    try {
      const list = spawnSync(process.execPath, [CLI, "--list-adapters"], { cwd: REPO_ROOT, encoding: "utf8" });
      expect(list.status).toBe(0);
      const metadata = JSON.parse(list.stdout);
      expect(metadata).toHaveLength(9);

      const sourceDir = join(dir, "sources");
      mkdirSync(sourceDir);
      const { manifestPath } = writeCollectorManifest(sourceDir, {
        adapters: ["pr-classification", "workflow-run", "vitest", "task-reports", "review-lifecycle"],
      });
      const out = join(dir, "evidence.json");
      const packageManifestOut = join(dir, "package-manifest.json");
      const result = spawnSync(
        process.execPath,
        [CLI, "--manifest", manifestPath, "--out", out, "--package-manifest-out", packageManifestOut],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(result.status, result.stderr).toBe(0);
      const summary = JSON.parse(result.stdout);
      expect(summary.status).toBe("OK");
      expect(summary.verificationStatus).toBe("PASS");
      const evidence = JSON.parse(readFileSync(out, "utf8"));
      const packageManifest = JSON.parse(readFileSync(packageManifestOut, "utf8"));
      expect(validatePackageManifest(packageManifest, evidence).ok).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses output inside repository and malformed manifest input", () => {
    const dir = tempDir("pr-artifacts-collect-cli-safety-");
    try {
      const sourceDir = join(dir, "sources");
      mkdirSync(sourceDir);
      const { manifestPath } = writeCollectorManifest(sourceDir, { adapters: [] });
      const inside = spawnSync(
        process.execPath,
        [CLI, "--manifest", manifestPath, "--out", join(REPO_ROOT, "tmp-evidence.json")],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(inside.status).toBe(2);
      expect(inside.stderr).toContain("outside the repository-indexed tree");

      const badManifest = join(dir, "bad-manifest.json");
      writeFileSync(badManifest, "{ broken", "utf8");
      const malformed = spawnSync(
        process.execPath,
        [CLI, "--manifest", badManifest, "--out", join(dir, "out.json")],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(malformed.status).toBe(1);
      expect(malformed.stderr).toContain("MANIFEST_MALFORMED_JSON");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
