// Workstream C — bounded package/archive safety and secure workflow static checks.
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";
import { PackageError } from "../../scripts/pr-artifacts/errors.mjs";
import {
  extractZipSafely,
  readPackageJson,
  readZipEntries,
  validatePackageDirectory,
} from "../../scripts/pr-artifacts/evidence-package.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..");
const WORKFLOWS = join(REPO_ROOT, ".github", "workflows");

function tempDir(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeZip(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(String(entry.data), "utf8");
    const method = entry.method ?? 8;
    const compressed = method === 8 ? deflateRawSync(data) : data;
    const crc = crc32(data);
    const mode = entry.unixMode ?? 0o100644;
    const externalAttrs = ((mode << 16) >>> 0) + (entry.externalAttrs ?? 0);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(entry.flags ?? 0, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(entry.crcOverride ?? crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(entry.uncompressedOverride ?? data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, name, compressed);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(0x031e, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(entry.flags ?? 0, 8);
    cd.writeUInt16LE(method, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0, 14);
    cd.writeUInt32LE(entry.crcOverride ?? crc, 16);
    cd.writeUInt32LE(compressed.length, 20);
    cd.writeUInt32LE(entry.uncompressedOverride ?? data.length, 24);
    cd.writeUInt16LE(name.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(externalAttrs, 38);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, name);
    offset += 30 + name.length + compressed.length;
  }
  const centralBuffer = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, centralBuffer, eocd]);
}

function expectPackageError(fn, code) {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(PackageError);
    expect(error.code).toBe(code);
    return;
  }
  throw new Error(`Expected PackageError ${code}`);
}

describe("package directory and safe archive extraction", () => {
  it("validates a bounded package directory and JSON reading", () => {
    const dir = tempDir("pr-artifacts-pkg-");
    try {
      mkdirSync(join(dir, "inputs"), { recursive: true });
      writeFileSync(join(dir, "manifest.json"), JSON.stringify({ ok: true }));
      writeFileSync(join(dir, "inputs", "a.json"), JSON.stringify({ value: 1 }));
      const result = validatePackageDirectory(dir);
      expect(result.files.map((entry) => entry.path).sort()).toEqual(["inputs/a.json", "manifest.json"]);
      expect(readPackageJson(dir, "inputs/a.json")).toEqual({ value: 1 });
      writeFileSync(join(dir, "bad.json"), "{ broken");
      expectPackageError(() => readPackageJson(dir, "bad.json"), "PACKAGE_MALFORMED_JSON");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects symlinks, archives, unsupported extensions and limits in package directories", () => {
    const dir = tempDir("pr-artifacts-pkg-bad-");
    try {
      writeFileSync(join(dir, "ok.json"), "{}");
      symlinkSync(join(dir, "ok.json"), join(dir, "link.json"));
      expectPackageError(() => validatePackageDirectory(dir), "PACKAGE_SYMLINK");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    const dir2 = tempDir("pr-artifacts-pkg-archive-");
    try {
      writeFileSync(join(dir2, "bundle.zip"), "not-a-zip");
      expectPackageError(() => validatePackageDirectory(dir2), "ARCHIVE_NOT_ALLOWED");
    } finally {
      rmSync(dir2, { recursive: true, force: true });
    }
    const dir3 = tempDir("pr-artifacts-pkg-ext-");
    try {
      writeFileSync(join(dir3, "notes.txt"), "text");
      expectPackageError(() => validatePackageDirectory(dir3), "UNSUPPORTED_PACKAGE_FILE");
    } finally {
      rmSync(dir3, { recursive: true, force: true });
    }
    const dir4 = tempDir("pr-artifacts-pkg-limit-");
    try {
      writeFileSync(join(dir4, "a.json"), "x".repeat(20));
      expectPackageError(() => validatePackageDirectory(dir4, { maxFileBytes: 10 }), "PACKAGE_FILE_TOO_LARGE");
    } finally {
      rmSync(dir4, { recursive: true, force: true });
    }
  });

  it("extracts a valid bounded ZIP with regular files only", () => {
    const dir = tempDir("pr-artifacts-zip-ok-");
    try {
      const zip = makeZip([
        { name: "evidence.json", data: JSON.stringify({ ok: true }) },
        { name: "inputs/source.json", data: JSON.stringify({ value: 2 }), method: 0 },
      ]);
      const entries = readZipEntries(zip);
      expect(entries.map((entry) => entry.path).sort()).toEqual(["evidence.json", "inputs/source.json"]);
      const out = join(dir, "out");
      const result = extractZipSafely(zip, out);
      expect(result.files.map((entry) => entry.path).sort()).toEqual(["evidence.json", "inputs/source.json"]);
      expect(readFileSync(join(out, "inputs", "source.json"), "utf8")).toContain("\"value\":2");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects pre-existing symlink targets and symlink intermediate directories during extraction", () => {
    const dir = tempDir("pr-artifacts-extract-target-symlink-");
    try {
      const outsideFile = join(dir, "outside.json");
      writeFileSync(outsideFile, "OUTSIDE_ORIGINAL", "utf8");
      const out1 = join(dir, "out1");
      mkdirSync(out1, { mode: 0o700 });
      symlinkSync(outsideFile, join(out1, "evidence.json"));
      const zip1 = makeZip([{ name: "evidence.json", data: "{}" }]);
      expectPackageError(() => extractZipSafely(zip1, out1), "UNSAFE_ARCHIVE_PATH");
      expect(readFileSync(outsideFile, "utf8")).toBe("OUTSIDE_ORIGINAL");

      const outsideDir = join(dir, "outside-dir");
      mkdirSync(outsideDir);
      const out2 = join(dir, "out2");
      mkdirSync(out2, { mode: 0o700 });
      symlinkSync(outsideDir, join(out2, "inputs"));
      const zip2 = makeZip([{ name: "inputs/source.json", data: "{}" }]);
      expectPackageError(() => extractZipSafely(zip2, out2), "UNSAFE_PACKAGE_PATH");
      expect(existsSync(join(outsideDir, "source.json"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects group/world-writable extraction roots and existing target overwrite", () => {
    const dir = tempDir("pr-artifacts-extract-root-mode-");
    try {
      const zip = makeZip([{ name: "evidence.json", data: "{}" }]);
      const writable = join(dir, "writable");
      mkdirSync(writable, { mode: 0o700 });
      chmodSync(writable, 0o777);
      expectPackageError(() => extractZipSafely(zip, writable), "UNSAFE_PACKAGE_PATH");

      const out = join(dir, "out");
      mkdirSync(out, { mode: 0o700 });
      writeFileSync(join(out, "evidence.json"), "EXISTING_UNCHANGED", "utf8");
      expectPackageError(() => extractZipSafely(zip, out), "UNSAFE_ARCHIVE_PATH");
      expect(readFileSync(join(out, "evidence.json"), "utf8")).toBe("EXISTING_UNCHANGED");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects existing hardlinked extraction targets without modifying the outside inode", () => {
    const dir = tempDir("pr-artifacts-extract-hardlink-");
    try {
      const outsideFile = join(dir, "outside-hardlink.json");
      writeFileSync(outsideFile, "HARDLINK_ORIGINAL", "utf8");
      const out = join(dir, "out");
      mkdirSync(out, { mode: 0o700 });
      linkSync(outsideFile, join(out, "evidence.json"));
      const zip = makeZip([{ name: "evidence.json", data: "REPLACED" }]);
      expectPackageError(() => extractZipSafely(zip, out), "UNSAFE_ARCHIVE_PATH");
      expect(readFileSync(outsideFile, "utf8")).toBe("HARDLINK_ORIGINAL");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("extracts via the bounded CLI and rejects unsafe archives with exit code", () => {
    const dir = tempDir("pr-artifacts-extract-cli-");
    try {
      const zipPath = join(dir, "ok.zip");
      const out = join(dir, "out");
      writeFileSync(zipPath, makeZip([{ name: "evidence.json", data: "{\"ok\":true}" }]));
      const cli = join(REPO_ROOT, "scripts", "pr-artifacts", "extract-package.mjs");
      const ok = spawnSync(process.execPath, [cli, "--zip", zipPath, "--out", out], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(ok.status, ok.stderr).toBe(0);
      expect(JSON.parse(ok.stdout).files[0].path).toBe("evidence.json");
      expect(statSync(out).mode & 0o777).toBe(0o700);
      expect(readdirSync(dir).filter((name) => name.startsWith(".pr-artifact-extract-"))).toEqual([]);

      const badZip = join(dir, "bad.zip");
      writeFileSync(badZip, makeZip([{ name: "../evil.json", data: "{}" }]));
      const bad = spawnSync(process.execPath, [cli, "--zip", badZip, "--out", join(dir, "bad-out")], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(bad.status).toBe(1);
      expect(bad.stderr).toContain("UNSAFE_ARCHIVE_PATH");

      const overLimit = spawnSync(
        process.execPath,
        [cli, "--zip", zipPath, "--out", join(dir, "over-out"), "--max-files", "101"],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(overLimit.status).toBe(2);
      expect(overLimit.stderr).toContain("hard ceiling");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it.each([
    "../evil.json",
    "/abs.json",
    "a/../../evil.json",
    "a\\b.json",
    "%2e%2e/evil.json",
    "C:/evil.json",
    "a/%2e/evil.json",
  ])("rejects unsafe archive path %s", (name) => {
    const zip = makeZip([{ name, data: "{}" }]);
    expectPackageError(() => readZipEntries(zip), "UNSAFE_ARCHIVE_PATH");
  });

  it("cleans its private extraction temp directory when the final output target cannot be replaced", () => {
    const dir = tempDir("pr-artifacts-extract-cleanup-");
    try {
      const zipPath = join(dir, "ok.zip");
      writeFileSync(zipPath, makeZip([{ name: "evidence.json", data: "{}" }]));
      const existingOut = join(dir, "existing-out");
      mkdirSync(existingOut, { mode: 0o700 });
      writeFileSync(join(existingOut, "keep.txt"), "KEEP", "utf8");
      const cli = join(REPO_ROOT, "scripts", "pr-artifacts", "extract-package.mjs");
      const failed = spawnSync(process.execPath, [cli, "--zip", zipPath, "--out", existingOut], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(failed.status).toBe(1);
      expect(readFileSync(join(existingOut, "keep.txt"), "utf8")).toBe("KEEP");
      expect(readdirSync(dir).filter((name) => name.startsWith(".pr-artifact-extract-"))).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects an existing empty extraction output directory and cleans temp paths", () => {
    const dir = tempDir("pr-artifacts-extract-out-exists-");
    try {
      const zipPath = join(dir, "ok.zip");
      writeFileSync(zipPath, makeZip([{ name: "evidence.json", data: "{}" }]));
      const emptyOut = join(dir, "empty-out");
      mkdirSync(emptyOut, { mode: 0o700 });
      const cli = join(REPO_ROOT, "scripts", "pr-artifacts", "extract-package.mjs");
      const failed = spawnSync(process.execPath, [cli, "--zip", zipPath, "--out", emptyOut], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(failed.status).toBe(1);
      expect(failed.stderr).toContain("OUTPUT_EXISTS");
      expect(existsSync(join(emptyOut, "evidence.json"))).toBe(false);
      expect(readdirSync(dir).filter((name) => name.startsWith(".pr-artifact-extract-"))).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects symlink entries, nested archives, duplicate and malformed entries", () => {
    const symlinkZip = makeZip([{ name: "link.json", data: "{}", unixMode: 0o120777 }]);
    expectPackageError(() => readZipEntries(symlinkZip), "ARCHIVE_SYMLINK");

    const nested = makeZip([{ name: "inner.zip", data: "not zip", method: 0 }]);
    expectPackageError(() => readZipEntries(nested), "ARCHIVE_NOT_ALLOWED");

    const duplicate = makeZip([
      { name: "a.json", data: "{}", method: 0 },
      { name: "a.json", data: "{}", method: 0 },
    ]);
    expectPackageError(() => readZipEntries(duplicate), "MALFORMED_ARCHIVE");

    expectPackageError(() => readZipEntries(Buffer.from("not a zip")), "MALFORMED_ARCHIVE");

    const badCrc = makeZip([{ name: "a.json", data: "{}", crcOverride: 1234 }]);
    expectPackageError(() => readZipEntries(badCrc), "MALFORMED_ARCHIVE");

    const encrypted = makeZip([{ name: "a.json", data: "{}", flags: 1 }]);
    expectPackageError(() => readZipEntries(encrypted), "MALFORMED_ARCHIVE");
  });

  it("enforces archive entry count and size limits (including declared/decompression limits)", () => {
    const many = makeZip([
      { name: "a.json", data: "{}", method: 0 },
      { name: "b.json", data: "{}", method: 0 },
    ]);
    expectPackageError(() => readZipEntries(many, { maxFiles: 1 }), "ARCHIVE_TOO_MANY_FILES");

    const big = makeZip([{ name: "big.json", data: "x".repeat(200), method: 0 }]);
    expectPackageError(() => readZipEntries(big, { maxFileBytes: 50 }), "ARCHIVE_ENTRY_TOO_LARGE");

    const total = makeZip([
      { name: "a.json", data: "x".repeat(60), method: 0 },
      { name: "b.json", data: "y".repeat(60), method: 0 },
    ]);
    expectPackageError(
      () => readZipEntries(total, { maxFileBytes: 100, maxTotalBytes: 100 }),
      "ARCHIVE_TOO_LARGE"
    );

    const bomb = makeZip([
      { name: "bomb.json", data: "A".repeat(100_000), uncompressedOverride: 50 },
    ]);
    expectPackageError(() => readZipEntries(bomb, { maxFileBytes: 1000 }), "MALFORMED_ARCHIVE");
  });
});

describe("workflow static security contract", () => {
  const publisher = readFileSync(join(WORKFLOWS, "pr-artifacts-publish.yml"), "utf8");
  const evidence = readFileSync(join(WORKFLOWS, "pr-artifacts-evidence.yml"), "utf8");

  it("keeps live publication disabled fail-closed and trusted-default-branch only", () => {
    expect(publisher).toContain("workflow_run:");
    expect(publisher).toContain('workflows: ["PR Artifacts Evidence"]');
    expect(publisher).toContain("vars.PR_ARTIFACTS_LIVE_PUBLICATION_ENABLED == 'true'");
    expect(publisher).toContain("github.repository == 'maynowak/mays-jobsearch'");
    expect(publisher).toContain("github.event.workflow_run.event == 'pull_request'");
    expect(publisher).toContain("github.event.workflow_run.status == 'completed'");
    expect(publisher).toContain("github.event.workflow_run.conclusion == 'success'");
    expect(publisher).toContain("github.event.workflow_run.head_repository.full_name == github.repository");
    expect(publisher).toContain("ref: refs/heads/main");
    expect(publisher).toContain("persist-credentials: false");
    expect(publisher).toContain("LIVE PUBLICATION DISABLED IN WORKSTREAM C");
    expect(publisher).toContain("extract-package.mjs");
    expect(publisher).toContain("pr-artifacts-publish-${{ github.repository }}-${{ github.event.workflow_run.pull_requests[0].number }}");
    expect(publisher).toContain("cancel-in-progress: false");
  });

  it("uses least permissions without contents:write, PAT, App or secrets", () => {
    expect(publisher).toContain("pull-requests: write");
    expect(publisher).toContain("actions: read");
    expect(publisher).not.toContain("contents: write");
    expect(publisher).not.toContain("pull_request_target");
    expect(publisher).not.toContain("secrets.");
    expect(publisher).not.toContain("create-github-app-token");
    expect(publisher).not.toContain("XREPO");
    expect(publisher).not.toContain("refs/pull");
    expect(publisher).toContain("GH_TOKEN: ${{ github.token }}");
    expect(publisher).toContain('select(.name == \\"${EXPECTED_NAME}\\" and .expired == false)');
  });

  it("keeps evidence workflow read-only and disabled by default", () => {
    expect(evidence).toContain("vars.PR_ARTIFACTS_EVIDENCE_ENABLED == 'true'");
    expect(evidence).toContain("contents: read");
    expect(evidence).not.toContain("pull-requests: write");
    expect(evidence).not.toContain("contents: write");
    expect(evidence).not.toContain("pull_request_target");
    expect(evidence).not.toContain("secrets.");
    expect(evidence).toContain("upload-artifact");
    expect(evidence).toContain("if-no-files-found: error");
    expect(evidence).toContain("retention-days: 1");
    expect(evidence).toContain("persist-credentials: false");
  });

  it("does not modify existing QA workflow permissions with artifact publishing", () => {
    const releaseClassification = readFileSync(join(WORKFLOWS, "release-classification.yml"), "utf8");
    expect(releaseClassification).toContain("contents: read");
    expect(releaseClassification).toContain("pull-requests: read");
    expect(releaseClassification).not.toContain("pull-requests: write");
    expect(releaseClassification).not.toContain("pr-artifact");
    const indexnow = readFileSync(join(WORKFLOWS, "indexnow-submit.yml"), "utf8");
    expect(indexnow).not.toContain("pull-requests: write");
    expect(indexnow).not.toContain("contents: write");
    const codeql = readFileSync(join(WORKFLOWS, "codeql.yml"), "utf8");
    expect(codeql).not.toContain("pull-requests: write");
    expect(codeql).not.toContain("contents: write");
  });
});
