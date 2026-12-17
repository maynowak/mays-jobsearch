// Local security remediation regression tests for the CodeQL file-system race findings.
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { closeSync, linkSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PackageError } from "../../scripts/pr-artifacts/errors.mjs";
import { readPackageFile, readPackageJson } from "../../scripts/pr-artifacts/evidence-package.mjs";
import { collectEvidenceFromManifestFile } from "../../scripts/pr-artifacts/collect-evidence.mjs";
import { SafeReadError, assertSupportedFilesystemSecurity, cleanupPrivateDirectory, readBoundedRegularFile, writeOutputFileSafely } from "../../scripts/pr-artifacts/safe-io.mjs";
import { publisherEvidence, writeCollectorManifest } from "./c-fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..");
const GENERATE_CLI = join(REPO_ROOT, "scripts", "pr-artifacts", "generate.mjs");
const EXTRACT_CLI = join(REPO_ROOT, "scripts", "pr-artifacts", "extract-package.mjs");

function tempDir(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

function expectSafeError(fn, kind) {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(SafeReadError);
    expect(error.kind).toBe(kind);
    return;
  }
  throw new Error(`Expected SafeReadError ${kind}`);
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

describe("race-safe bounded regular-file reads", () => {
  it("reads regular files through a file descriptor and rejects missing, directory, symlink and oversized inputs", () => {
    const dir = tempDir("pr-artifacts-safe-io-");
    try {
      const file = join(dir, "data.json");
      writeFileSync(file, "{\"ok\":true}", "utf8");
      expect(readBoundedRegularFile(file, { maxBytes: 64 }).toString("utf8")).toBe("{\"ok\":true}");
      expectSafeError(() => readBoundedRegularFile(join(dir, "missing.json"), { maxBytes: 64 }), "missing");
      expectSafeError(() => readBoundedRegularFile(dir, { maxBytes: 64 }), "not_file");
      expectSafeError(() => readBoundedRegularFile(file, { maxBytes: 3 }), "too_large");
      const link = join(dir, "link.json");
      symlinkSync(file, link);
      expectSafeError(() => readBoundedRegularFile(link, { maxBytes: 64 }), "symlink");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("does not block on FIFO inputs and rejects them as non-regular", () => {
    const dir = tempDir("pr-artifacts-safe-io-fifo-");
    try {
      const fifo = join(dir, "pipe.json");
      const made = spawnSync("mkfifo", [fifo], { encoding: "utf8" });
      expect(made.status, made.stderr).toBe(0);
      const childCode = [
        "const mod = await import(process.env.SAFE_IO_URL);",
        "try {",
        "  mod.readBoundedRegularFile(process.env.FIFO_PATH, { maxBytes: 64 });",
        "  console.log('unexpected-ok');",
        "  process.exit(2);",
        "} catch (error) {",
        "  const kind = error instanceof mod.SafeReadError ? error.kind : 'unexpected';",
        "  console.log(kind);",
        "  process.exit(kind === 'not_file' ? 0 : 3);",
        "}",
      ].join("\n");
      const child = spawnSync(process.execPath, ["--input-type=module", "-e", childCode], {
        cwd: REPO_ROOT,
        encoding: "utf8",
        timeout: 1500,
        env: {
          ...process.env,
          FIFO_PATH: fifo,
          SAFE_IO_URL: pathToFileURL(join(REPO_ROOT, "scripts", "pr-artifacts", "safe-io.mjs")).href,
        },
      });
      expect(child.error, "FIFO probe must not hang or time out").toBeUndefined();
      expect(child.status, child.stderr).toBe(0);
      expect(child.stdout.trim()).toBe("not_file");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("enforces exact size boundary through the fd read loop", () => {
    const dir = tempDir("pr-artifacts-safe-io-boundary-");
    try {
      const file = join(dir, "exact.bin");
      writeFileSync(file, Buffer.alloc(100, 0x61));
      expect(readBoundedRegularFile(file, { maxBytes: 100 })).toHaveLength(100);
      expectSafeError(() => readBoundedRegularFile(file, { maxBytes: 99 }), "too_large");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("package file containment after open", () => {
  it("rejects symlink file and symlink parent paths while reading a valid package file", () => {
    const dir = tempDir("pr-artifacts-package-parent-");
    try {
      const root = join(dir, "root");
      const outside = join(dir, "outside");
      mkdirSync(root);
      mkdirSync(outside);
      writeFileSync(join(root, "ok.json"), "{\"inside\":true}", "utf8");
      writeFileSync(join(outside, "secret.json"), "{\"outside\":true}", "utf8");
      expect(readPackageJson(root, "ok.json")).toEqual({ inside: true });
      symlinkSync(join(outside, "secret.json"), join(root, "link-file.json"));
      expectPackageError(() => readPackageFile(root, "link-file.json"), "PACKAGE_SYMLINK");
      symlinkSync(outside, join(root, "link-dir"));
      expectPackageError(() => readPackageFile(root, "link-dir/secret.json"), "PACKAGE_SYMLINK");
      const insideDir = join(root, "real-dir");
      mkdirSync(insideDir);
      writeFileSync(join(insideDir, "a.json"), "{\"a\":1}", "utf8");
      symlinkSync(insideDir, join(root, "inside-link"));
      expectPackageError(() => readPackageFile(root, "inside-link/a.json"), "PACKAGE_SYMLINK");
      writeFileSync(join(root, "large.json"), "x".repeat(200), "utf8");
      expectPackageError(() => readPackageFile(root, "large.json", { maxFileBytes: 50 }), "PACKAGE_FILE_TOO_LARGE");
      expectPackageError(() => readPackageFile(root, "missing.json"), "PACKAGE_FILE_MISSING");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("CLI and manifest read race regressions", () => {
  it("rejects a symlink collector manifest and oversized manifest", () => {
    const dir = tempDir("pr-artifacts-manifest-race-");
    try {
      const realManifest = join(dir, "real-manifest.json");
      writeFileSync(realManifest, "{}", "utf8");
      const linkManifest = join(dir, "link-manifest.json");
      symlinkSync(realManifest, linkManifest);
      expectPackageError(() => collectEvidenceFromManifestFile(linkManifest), "PACKAGE_SYMLINK");
      const hugeManifest = join(dir, "huge-manifest.json");
      writeFileSync(hugeManifest, "x".repeat(70 * 1024), "utf8");
      expectPackageError(() => collectEvidenceFromManifestFile(hugeManifest), "MANIFEST_TOO_LARGE");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects a symlink collector output path without overwriting its target", () => {
    const dir = tempDir("pr-artifacts-collect-output-symlink-");
    try {
      const sourceDir = join(dir, "sources");
      mkdirSync(sourceDir);
      const { manifestPath } = writeCollectorManifest(sourceDir, { adapters: [] });
      const target = join(dir, "target-evidence.json");
      writeFileSync(target, "DO_NOT_OVERWRITE", "utf8");
      const link = join(dir, "link-evidence.json");
      symlinkSync(target, link);
      const result = spawnSync(
        process.execPath,
        [join(REPO_ROOT, "scripts", "pr-artifacts", "collect-evidence.mjs"), "--manifest", manifestPath, "--out", link],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("OUTPUT_SYMLINK");
      expect(readFileSync(target, "utf8")).toBe("DO_NOT_OVERWRITE");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects symlink input in generate CLI and symlink archive in extract CLI", () => {
    const dir = tempDir("pr-artifacts-cli-race-");
    try {
      const input = join(dir, "evidence.json");
      writeFileSync(input, JSON.stringify(publisherEvidence()), "utf8");
      const symlinkInput = join(dir, "evidence-link.json");
      symlinkSync(input, symlinkInput);
      const out = join(dir, "report.md");
      const generated = spawnSync(process.execPath, [GENERATE_CLI, "--input", symlinkInput, "--out", out], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(generated.status).toBe(2);
      expect(generated.stderr).toContain("symbolic link");

      const archive = join(dir, "package.zip");
      writeFileSync(archive, "not-a-zip", "utf8");
      const symlinkArchive = join(dir, "package-link.zip");
      symlinkSync(archive, symlinkArchive);
      const extracted = spawnSync(
        process.execPath,
        [EXTRACT_CLI, "--zip", symlinkArchive, "--out", join(dir, "extract-out")],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(extracted.status).toBe(1);
      expect(extracted.stderr).toContain("ARCHIVE_SYMLINK");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});


describe("final filesystem hardening", () => {
  it("fails closed on unsupported platform security primitives", () => {
    for (const platform of ["darwin", "win32", "freebsd"]) {
      try {
        assertSupportedFilesystemSecurity({ platform });
        throw new Error("expected platform rejection");
      } catch (error) {
        expect(error).toBeInstanceOf(SafeReadError);
        expect(error.kind).toBe("unsupported_platform");
      }
    }
    try {
      assertSupportedFilesystemSecurity({ platform: "linux", constants: {} });
      throw new Error("expected primitive rejection");
    } catch (error) {
      expect(error).toBeInstanceOf(SafeReadError);
      expect(error.kind).toBe("unsupported_platform_primitive");
    }
  });

  it("preserves old inode content after atomic output replacement", () => {
    const dir = tempDir("pr-artifacts-output-old-inode-");
    try {
      const out = join(dir, "report.md");
      writeFileSync(out, "OLD_CONTENT", "utf8");
      const oldFd = openSync(out, "r");
      try {
        writeOutputFileSafely(out, "NEW_CONTENT");
        expect(readFileSync(oldFd, "utf8")).toBe("OLD_CONTENT");
      } finally {
        closeSync(oldFd);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("writes replaced content to the destination path after atomic output replacement", () => {
    const dir = tempDir("pr-artifacts-output-new-path-");
    try {
      const out = join(dir, "report.md");
      writeFileSync(out, "OLD_CONTENT", "utf8");
      writeOutputFileSafely(out, "NEW_CONTENT");
      expect(readFileSync(out, "utf8")).toBe("NEW_CONTENT");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects hardlinked output paths without modifying either link", () => {
    const dir = tempDir("pr-artifacts-output-hardlink-");
    try {
      const target = join(dir, "hardlink-target.md");
      writeFileSync(target, "HARDLINK_ORIGINAL", "utf8");
      const hardlinkOut = join(dir, "hardlink-out.md");
      linkSync(target, hardlinkOut);
      try {
        writeOutputFileSafely(hardlinkOut, "SHOULD_NOT_REPLACE");
        throw new Error("expected hardlink rejection");
      } catch (error) {
        expect(error).toBeInstanceOf(SafeReadError);
        expect(error.kind).toBe("hardlink");
      }
      expect(readFileSync(target, "utf8")).toBe("HARDLINK_ORIGINAL");
      expect(readFileSync(hardlinkOut, "utf8")).toBe("HARDLINK_ORIGINAL");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("keeps an existing regular output file untouched when CLI validation fails", () => {
    const dir = tempDir("pr-artifacts-output-failure-");
    try {
      const input = join(dir, "invalid.json");
      writeFileSync(input, "{ broken", "utf8");
      const out = join(dir, "report.md");
      writeFileSync(out, "EXISTING_OUTPUT", "utf8");
      const result = spawnSync(process.execPath, [GENERATE_CLI, "--input", input, "--out", out], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(result.status).toBe(2);
      expect(readFileSync(out, "utf8")).toBe("EXISTING_OUTPUT");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("does not hang on FIFO output paths in generate or collect CLI", () => {
    const dir = tempDir("pr-artifacts-cli-fifo-output-");
    try {
      const input = join(dir, "evidence.json");
      writeFileSync(input, JSON.stringify(publisherEvidence()), "utf8");
      const generateFifo = join(dir, "generate-fifo.md");
      expect(spawnSync("mkfifo", [generateFifo], { encoding: "utf8" }).status).toBe(0);
      const generated = spawnSync(process.execPath, [GENERATE_CLI, "--input", input, "--out", generateFifo], {
        cwd: REPO_ROOT,
        encoding: "utf8",
        timeout: 1500,
      });
      expect(generated.error, "generate FIFO output must not hang").toBeUndefined();
      expect(generated.status).toBe(2);

      const sourceDir = join(dir, "sources");
      mkdirSync(sourceDir);
      const { manifestPath } = writeCollectorManifest(sourceDir, { adapters: [] });
      const collectFifo = join(dir, "collect-fifo.json");
      expect(spawnSync("mkfifo", [collectFifo], { encoding: "utf8" }).status).toBe(0);
      const collected = spawnSync(
        process.execPath,
        [join(REPO_ROOT, "scripts", "pr-artifacts", "collect-evidence.mjs"), "--manifest", manifestPath, "--out", collectFifo],
        { cwd: REPO_ROOT, encoding: "utf8", timeout: 1500 }
      );
      expect(collected.error, "collect FIFO output must not hang").toBeUndefined();
      expect(collected.status).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects generate and collect CLI hardlinked output paths without modifying the linked target", () => {
    const dir = tempDir("pr-artifacts-cli-hardlink-");
    try {
      const input = join(dir, "evidence.json");
      writeFileSync(input, JSON.stringify(publisherEvidence()), "utf8");
      const target = join(dir, "target.md");
      writeFileSync(target, "DO_NOT_TRUNCATE", "utf8");
      const hardlinkOut = join(dir, "hardlink.md");
      linkSync(target, hardlinkOut);
      const generated = spawnSync(process.execPath, [GENERATE_CLI, "--input", input, "--out", hardlinkOut], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });
      expect(generated.status).toBe(2);
      expect(generated.stderr).toContain("hardlinked");
      expect(readFileSync(target, "utf8")).toBe("DO_NOT_TRUNCATE");

      const sourceDir = join(dir, "sources");
      mkdirSync(sourceDir);
      const { manifestPath } = writeCollectorManifest(sourceDir, { adapters: [] });
      const collectTarget = join(dir, "collect-target.json");
      writeFileSync(collectTarget, "COLLECT_DO_NOT_TRUNCATE", "utf8");
      const collectHardlink = join(dir, "collect-hardlink.json");
      linkSync(collectTarget, collectHardlink);
      const collected = spawnSync(
        process.execPath,
        [join(REPO_ROOT, "scripts", "pr-artifacts", "collect-evidence.mjs"), "--manifest", manifestPath, "--out", collectHardlink],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      expect(collected.status).toBe(1);
      expect(collected.stderr).toContain("OUTPUT_HARDLINK");
      expect(readFileSync(collectTarget, "utf8")).toBe("COLLECT_DO_NOT_TRUNCATE");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("cleans private temporary trees without following symlinks and refuses symlink roots", () => {
    const dir = tempDir("pr-artifacts-cleanup-");
    try {
      const outside = join(dir, "outside");
      mkdirSync(outside);
      const outsideFile = join(outside, "keep.txt");
      writeFileSync(outsideFile, "KEEP", "utf8");
      const temp = join(dir, "private-temp");
      mkdirSync(temp, { mode: 0o700 });
      mkdirSync(join(temp, "nested"), { mode: 0o700 });
      writeFileSync(join(temp, "nested", "file.json"), "{}", "utf8");
      symlinkSync(outside, join(temp, "link-to-outside"));
      cleanupPrivateDirectory(temp);
      expect(readFileSync(outsideFile, "utf8")).toBe("KEEP");
      expect(() => statSync(temp)).toThrow(/ENOENT/);

      const linkRoot = join(dir, "link-root");
      symlinkSync(outside, linkRoot);
      try {
        cleanupPrivateDirectory(linkRoot);
        throw new Error("expected symlink root rejection");
      } catch (error) {
        expect(error).toBeInstanceOf(SafeReadError);
        expect(error.kind).toBe("cleanup_unsafe_path");
      }
      expect(readFileSync(outsideFile, "utf8")).toBe("KEEP");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
