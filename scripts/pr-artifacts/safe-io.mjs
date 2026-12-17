// Race-safe filesystem primitives for PR Artifact tooling.
// Linux-only fail-closed platform requirements; fd-based bounded reads,
// exclusive output creation with atomic replace, and safe private cleanup.

import { randomBytes } from "node:crypto";
import {
  closeSync,
  constants as fsConstants,
  fstatSync,
  lstatSync,
  openSync,
  readdirSync,
  readlinkSync,
  readSync,
  realpathSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";

export class SafeReadError extends Error {
  constructor(kind, { errno = null, size = null } = {}) {
    super(`Safe filesystem operation failed: ${kind}`);
    this.name = "SafeReadError";
    this.kind = kind;
    this.errno = errno;
    this.size = size;
  }
}

export function assertSupportedFilesystemSecurity({ platform = process.platform, constants = fsConstants } = {}) {
  if (platform !== "linux") {
    throw new SafeReadError("unsupported_platform", { errno: platform });
  }
  if (
    typeof constants.O_NOFOLLOW !== "number" ||
    constants.O_NOFOLLOW <= 0 ||
    typeof constants.O_NONBLOCK !== "number" ||
    constants.O_NONBLOCK <= 0
  ) {
    throw new SafeReadError("unsupported_platform_primitive", { errno: "O_NOFOLLOW/O_NONBLOCK" });
  }
}

function classifyOpenError(error) {
  const code = error && typeof error === "object" ? error.code : null;
  if (code === "ENOENT") return new SafeReadError("missing", { errno: code });
  if (code === "ELOOP") return new SafeReadError("symlink", { errno: code });
  if (code === "EISDIR") return new SafeReadError("not_file", { errno: code });
  return new SafeReadError("open_failed", { errno: code });
}

export function verifyOpenedPath(fd, filePath, rootReal) {
  assertSupportedFilesystemSecurity();
  if (!rootReal) return;
  const expected = resolve(filePath);
  let actual;
  try {
    actual = readlinkSync(`/proc/self/fd/${fd}`);
  } catch (error) {
    throw new SafeReadError("verification_failed", { errno: error?.code || null });
  }
  if (typeof actual !== "string" || actual.endsWith(" (deleted)")) {
    throw new SafeReadError("symlink");
  }
  const resolvedActual = resolve(actual);
  if (resolvedActual !== expected) {
    throw new SafeReadError("symlink");
  }
  const rel = relative(rootReal, resolvedActual);
  if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) {
    throw new SafeReadError("symlink");
  }
}

export function readBoundedRegularFile(filePath, { maxBytes, rootReal = null } = {}) {
  assertSupportedFilesystemSecurity();
  if (!Number.isInteger(maxBytes) || maxBytes < 0) {
    throw new TypeError("maxBytes must be a non-negative integer");
  }
  let fd;
  try {
    fd = openSync(filePath, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW | fsConstants.O_NONBLOCK);
  } catch (error) {
    throw classifyOpenError(error);
  }
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile()) throw new SafeReadError("not_file");
    if (stat.size > maxBytes) throw new SafeReadError("too_large", { size: stat.size });
    verifyOpenedPath(fd, filePath, rootReal);
    const chunks = [];
    let total = 0;
    for (;;) {
      const capacity = Math.min(64 * 1024, maxBytes - total + 1);
      if (capacity <= 0) throw new SafeReadError("too_large", { size: total });
      const chunk = Buffer.allocUnsafe(capacity);
      let bytes;
      try {
        bytes = readSync(fd, chunk, 0, capacity, null);
      } catch (error) {
        throw new SafeReadError("read_failed", { errno: error?.code || null });
      }
      if (bytes === 0) break;
      total += bytes;
      if (total > maxBytes) throw new SafeReadError("too_large", { size: total });
      chunks.push(bytes === capacity ? chunk : chunk.subarray(0, bytes));
    }
    return Buffer.concat(chunks, total);
  } finally {
    closeSync(fd);
  }
}

// Write output without ever truncating a pre-existing inode.
// Existing symlinks/hardlinks are rejected (no O_TRUNC/O_CREAT following);
// the content is written to an exclusive random temp file in the resolved
// parent directory and atomically renamed over the destination path.
// Cleanup only unlinks the exact random temp file (never recurses/follows).
export function writeOutputFileSafely(outPath, data) {
  assertSupportedFilesystemSecurity();
  const out = resolve(outPath);
  let parentReal;
  try {
    parentReal = realpathSync(dirname(out));
  } catch (error) {
    throw new SafeReadError("parent_missing", { errno: error?.code || null });
  }
  const base = basename(out);

  // Preflight existing destination via fd without truncating or following symlinks.
  let existingFd;
  try {
    existingFd = openSync(out, fsConstants.O_WRONLY | fsConstants.O_NOFOLLOW | fsConstants.O_NONBLOCK);
    const stat = fstatSync(existingFd);
    if (!stat.isFile()) throw new SafeReadError("not_file");
    if (stat.nlink > 1) throw new SafeReadError("hardlink");
  } catch (error) {
    if (error instanceof SafeReadError) throw error;
    const code = error && typeof error === "object" ? error.code : null;
    if (code === "ENOENT") {
      // New output file: proceed with exclusive temp create + atomic rename.
    } else if (code === "ELOOP") {
      throw new SafeReadError("symlink", { errno: code });
    } else if (code === "EISDIR" || code === "ENXIO") {
      throw new SafeReadError("not_file", { errno: code });
    } else {
      throw new SafeReadError("open_failed", { errno: code });
    }
  } finally {
    if (existingFd !== undefined) closeSync(existingFd);
  }

  const tempPath = join(parentReal, `.${base}.${randomBytes(12).toString("hex")}.tmp`);
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(String(data), "utf8");
  let fd;
  let tempCreated = false;
  try {
    fd = openSync(
      tempPath,
      fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_NOFOLLOW,
      0o600
    );
    tempCreated = true;
    verifyOpenedPath(fd, tempPath, parentReal);
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1) {
      throw new SafeReadError("temp_unsafe");
    }
    let offset = 0;
    while (offset < buffer.length) {
      const written = writeSync(fd, buffer, offset, buffer.length - offset);
      if (!Number.isInteger(written) || written <= 0) throw new SafeReadError("write_failed");
      offset += written;
    }
    closeSync(fd);
    fd = undefined;
    renameSync(tempPath, out);
    tempCreated = false;
  } catch (error) {
    if (fd !== undefined) closeSync(fd);
    if (tempCreated) {
      try {
        unlinkSync(tempPath);
      } catch {
        // Best-effort cleanup of our own random temp path; unlink does not follow symlinks.
      }
    }
    if (error instanceof SafeReadError) throw error;
    const code = error && typeof error === "object" ? error.code : null;
    if (code === "ENOENT") throw new SafeReadError("parent_missing", { errno: code });
    throw new SafeReadError("write_failed", { errno: code });
  }
}

// Remove a private temporary directory without following symlinks.
// Symlink entries are unlinked themselves (never traversed); subdirectories
// are only recursed when lstat identifies a real directory.
export function cleanupPrivateDirectory(dirPath) {
  assertSupportedFilesystemSecurity();
  const resolved = resolve(dirPath);
  let rootStat;
  try {
    rootStat = lstatSync(resolved);
  } catch (error) {
    if (error && error.code === "ENOENT") return;
    throw new SafeReadError("cleanup_failed", { errno: error?.code || null });
  }
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new SafeReadError("cleanup_unsafe_path");
  }
  const walk = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = join(dir, entry.name);
      const stat = lstatSync(entryPath);
      if (stat.isSymbolicLink()) {
        unlinkSync(entryPath);
      } else if (stat.isDirectory()) {
        walk(entryPath);
        rmdirSync(entryPath);
      } else {
        unlinkSync(entryPath);
      }
    }
  };
  walk(resolved);
  rmdirSync(resolved);
}
