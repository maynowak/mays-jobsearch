// Workstream C — local publisher CLI dry-run/mock/live-denial tests.
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createPackageManifest } from "../../scripts/pr-artifacts/index.mjs";
import { publisherEvidence, trustedMetadata } from "./c-fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..");
const CLI = join(REPO_ROOT, "scripts", "pr-artifacts", "publish.mjs");

function writeInputs(dir) {
  const evidence = publisherEvidence();
  const packageManifest = createPackageManifest(evidence, { sourceAdapters: ["vitest"] });
  const trusted = trustedMetadata(evidence);
  const evidencePath = join(dir, "evidence.json");
  const manifestPath = join(dir, "package-manifest.json");
  const trustedPath = join(dir, "trusted.json");
  writeFileSync(evidencePath, JSON.stringify(evidence), "utf8");
  writeFileSync(manifestPath, JSON.stringify(packageManifest), "utf8");
  writeFileSync(trustedPath, JSON.stringify(trusted), "utf8");
  return { evidencePath, manifestPath, trustedPath };
}

describe("publish CLI", () => {
  it("defaults to dry-run and emits a prepared PUT request without network", () => {
    const dir = mkdtempSync(join(tmpdir(), "pr-artifact-publish-cli-dry-"));
    try {
      const { evidencePath, manifestPath, trustedPath } = writeInputs(dir);
      const result = spawnSync(
        process.execPath,
        [CLI, "--evidence", evidencePath, "--package-manifest", manifestPath, "--trusted", trustedPath],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(result.status, result.stderr).toBe(0);
      const json = JSON.parse(result.stdout);
      expect(json.state).toBe("DRY_RUN");
      expect(json.request.method).toBe("PUT");
      expect(json.request.body.type).toBe("generic");
      expect(json.jobSummary).toContain("DRY_RUN");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("denies live mode fail-closed and supports local mock mode", () => {
    const dir = mkdtempSync(join(tmpdir(), "pr-artifact-publish-cli-modes-"));
    try {
      const { evidencePath, manifestPath, trustedPath } = writeInputs(dir);
      const live = spawnSync(
        process.execPath,
        [CLI, "--evidence", evidencePath, "--package-manifest", manifestPath, "--trusted", trustedPath, "--mode", "live"],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(live.status).toBe(1);
      const liveJson = JSON.parse(live.stdout);
      expect(liveJson.state).toBe("NOT_PUBLISHED");
      expect(liveJson.reason).toBe("LIVE_PUBLICATION_DISABLED_IN_WORKSTREAM_C");

      const mock = spawnSync(
        process.execPath,
        [CLI, "--evidence", evidencePath, "--package-manifest", manifestPath, "--trusted", trustedPath, "--mode", "mock"],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(mock.status, mock.stderr).toBe(0);
      const mockJson = JSON.parse(mock.stdout);
      expect(mockJson.state).toBe("PUBLISHED");
      expect(mockJson.reason).toBe("CREATED");
      expect(mockJson.httpStatus).toBe(201);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects symlink JSON input paths for privileged CLI reads without following them", () => {
    const dir = mkdtempSync(join(tmpdir(), "pr-artifact-publish-cli-symlink-"));
    try {
      const { evidencePath, manifestPath } = writeInputs(dir);
      const link = join(dir, "evidence-link.json");
      symlinkSync(evidencePath, link);
      const result = spawnSync(
        process.execPath,
        [CLI, "--evidence", link, "--package-manifest", manifestPath],
        { cwd: REPO_ROOT, encoding: "utf8", timeout: 1500 }
      );
      expect(result.error).toBeUndefined();
      expect(result.status).toBe(2);
      expect(result.stderr).toContain("malformed: input files must be valid JSON");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects unknown arguments as malformed", () => {
    const result = spawnSync(process.execPath, [CLI, "--bogus"], { cwd: REPO_ROOT, encoding: "utf8" });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Unknown argument");
  });
});
