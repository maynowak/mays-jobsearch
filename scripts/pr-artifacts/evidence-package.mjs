// Bounded local evidence package validation and safe ZIP extraction.
// Downloads are untrusted data: no execution, no symlinks, no traversal,
// no archive auto-discovery, strict file/size/extraction limits.

import {
  closeSync,
  constants as fsConstants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  realpathSync,
  writeSync,
} from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { inflateRawSync } from "node:zlib";
import { PackageError } from "./errors.mjs";
import { SafeReadError, readBoundedRegularFile, verifyOpenedPath } from "./safe-io.mjs";

export const PACKAGE_LIMITS = Object.freeze({
  maxFiles: 32,
  maxFileBytes: 1024 * 1024,
  maxTotalBytes: 4 * 1024 * 1024,
  maxArchiveBytes: 8 * 1024 * 1024,
});

export const HARD_PACKAGE_LIMITS = Object.freeze({
  maxFiles: 100,
  maxFileBytes: 10 * 1024 * 1024,
  maxTotalBytes: 20 * 1024 * 1024,
  maxArchiveBytes: 20 * 1024 * 1024,
});

function normalizeLimits(limits = {}) {
  const merged = { ...PACKAGE_LIMITS, ...limits };
  for (const key of Object.keys(HARD_PACKAGE_LIMITS)) {
    if (!Number.isInteger(merged[key]) || merged[key] < 1) {
      throw new PackageError("INVALID_LIMIT", `${key} must be a positive integer`);
    }
    if (merged[key] > HARD_PACKAGE_LIMITS[key]) {
      throw new PackageError("LIMIT_EXCEEDED", `${key} exceeds hard safety ceiling ${HARD_PACKAGE_LIMITS[key]}`);
    }
  }
  return merged;
}

const SAFE_SEGMENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const ALLOWED_EXTENSIONS = new Set([".json", ".md"]);
const FORBIDDEN_ARCHIVE_EXTENSIONS = /\.(?:zip|tar|tgz|gz|7z|rar)$/i;

export function assertSafeRelativePath(relativePath, field = "path") {
  if (typeof relativePath !== "string" || relativePath.length === 0 || relativePath.length > 240) {
    throw new PackageError("UNSAFE_PACKAGE_PATH", `${field} is empty or too long`);
  }
  if (
    relativePath.includes("\\") ||
    relativePath.includes("%") ||
    relativePath.includes("\u0000") ||
    relativePath.startsWith("/") ||
    isAbsolute(relativePath)
  ) {
    throw new PackageError("UNSAFE_PACKAGE_PATH", `${field} contains forbidden path characters`);
  }
  const segments = relativePath.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === ".." || !SAFE_SEGMENT_RE.test(segment))) {
    throw new PackageError("UNSAFE_PACKAGE_PATH", `${field} contains traversal or unsupported segments`);
  }
  if (FORBIDDEN_ARCHIVE_EXTENSIONS.test(relativePath)) {
    throw new PackageError("ARCHIVE_NOT_ALLOWED", `${field} must not be an archive`);
  }
  return relativePath;
}

export function validatePackageDirectory(root, limits = PACKAGE_LIMITS) {
  const limitsWithDefaults = normalizeLimits(limits);
  const resolved = resolve(root);
  let rootStat;
  try {
    rootStat = lstatSync(resolved);
  } catch (error) {
    throw new PackageError("PACKAGE_NOT_FOUND", `Package directory is missing (${error.code || "error"})`);
  }
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new PackageError("UNSAFE_PACKAGE_PATH", "Package root must be a real directory, not a symlink");
  }
  const realRoot = realpathSync(resolved);
  const files = [];
  let totalBytes = 0;

  const walk = (dir, prefix) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      const absolute = join(dir, entry.name);
      const stat = lstatSync(absolute);
      if (entry.isSymbolicLink() || stat.isSymbolicLink()) {
        throw new PackageError("PACKAGE_SYMLINK", `Symlink is not allowed in evidence package: ${rel}`);
      }
      if (entry.isDirectory()) {
        assertSafeRelativePath(rel, "package directory");
        walk(absolute, rel);
        continue;
      }
      if (!entry.isFile()) {
        throw new PackageError("UNSAFE_PACKAGE_PATH", `Special files are not allowed in evidence package: ${rel}`);
      }
      assertSafeRelativePath(rel, "package file");
      const extension = rel.slice(rel.lastIndexOf(".")).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(extension)) {
        throw new PackageError("UNSUPPORTED_PACKAGE_FILE", `Only .json and .md package files are allowed: ${rel}`);
      }
      if (files.length + 1 > limitsWithDefaults.maxFiles) {
        throw new PackageError("PACKAGE_TOO_MANY_FILES", `Package exceeds ${limitsWithDefaults.maxFiles} file limit`);
      }
      if (stat.size > limitsWithDefaults.maxFileBytes) {
        throw new PackageError("PACKAGE_FILE_TOO_LARGE", `Package file exceeds ${limitsWithDefaults.maxFileBytes} bytes: ${rel}`);
      }
      totalBytes += stat.size;
      if (totalBytes > limitsWithDefaults.maxTotalBytes) {
        throw new PackageError("PACKAGE_TOO_LARGE", `Package exceeds ${limitsWithDefaults.maxTotalBytes} bytes total`);
      }
      files.push({ path: rel, size: stat.size });
    }
  };
  walk(realRoot, "");
  return { root: realRoot, files, totalBytes };
}

export function readPackageFile(root, relativePath, limits = PACKAGE_LIMITS) {
  const limitsWithDefaults = normalizeLimits(limits);
  const realRoot = realpathSync(resolve(root));
  assertSafeRelativePath(relativePath, "package file");
  const absolute = resolve(realRoot, relativePath);
  const rel = relative(realRoot, absolute);
  if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) {
    throw new PackageError("UNSAFE_PACKAGE_PATH", "Package file escapes package root");
  }
  try {
    return readBoundedRegularFile(absolute, {
      maxBytes: limitsWithDefaults.maxFileBytes,
      rootReal: realRoot,
    });
  } catch (error) {
    if (!(error instanceof SafeReadError)) throw error;
    if (error.kind === "too_large") {
      throw new PackageError("PACKAGE_FILE_TOO_LARGE", `Package file exceeds ${limitsWithDefaults.maxFileBytes} bytes: ${relativePath}`);
    }
    if (error.kind === "symlink") {
      throw new PackageError("PACKAGE_SYMLINK", "Package file must resolve directly within the package root without symlinks");
    }
    if (error.kind === "not_file") {
      throw new PackageError("PACKAGE_SYMLINK", `Package file must be a regular non-symlink file: ${relativePath}`);
    }
    throw new PackageError("PACKAGE_FILE_MISSING", `Package file is missing or unreadable (${error.errno || "error"}): ${relativePath}`);
  }
}

export function readPackageJson(root, relativePath, limits = PACKAGE_LIMITS) {
  const buffer = readPackageFile(root, relativePath, limits);
  try {
    return JSON.parse(buffer.toString("utf8"));
  } catch {
    throw new PackageError("PACKAGE_MALFORMED_JSON", `Package JSON file is malformed: ${relativePath}`);
  }
}

// Minimal, strict ZIP reader/extractor for GitHub Actions artifacts.
// Supports store/deflate, rejects encryption, zip64, symlinks, traversal,
// unsafe names and declared/actual limit violations; CRC32 is verified.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function assertZipEntryName(name) {
  if (typeof name !== "string" || name.length === 0 || name.length > 240) {
    throw new PackageError("UNSAFE_ARCHIVE_PATH", "Archive entry name is empty or too long");
  }
  if (
    name.includes("\\") ||
    name.includes("%") ||
    name.includes("\u0000") ||
    name.startsWith("/") ||
    /^[A-Za-z]:/.test(name) ||
    name.split("/").some((segment) => segment === "" || segment === "." || segment === ".." || segment === "..." || /[\u0000-\u001f\u007f]/.test(segment) || !SAFE_SEGMENT_RE.test(segment))
  ) {
    throw new PackageError("UNSAFE_ARCHIVE_PATH", "Archive entry contains traversal or unsafe path characters");
  }
  if (FORBIDDEN_ARCHIVE_EXTENSIONS.test(name)) {
    throw new PackageError("ARCHIVE_NOT_ALLOWED", "Nested archives are not allowed in evidence packages");
  }
  return name;
}

export function readZipEntries(zipBuffer, limits = PACKAGE_LIMITS) {
  const l = normalizeLimits(limits);
  if (!Buffer.isBuffer(zipBuffer)) throw new PackageError("MALFORMED_ARCHIVE", "Archive input must be a Buffer");
  if (zipBuffer.length > l.maxArchiveBytes) {
    throw new PackageError("ARCHIVE_TOO_LARGE", `Archive exceeds ${l.maxArchiveBytes} bytes`);
  }
  if (zipBuffer.length < 22) throw new PackageError("MALFORMED_ARCHIVE", "Archive is too small to be a ZIP");
  let eocd = -1;
  const minPos = Math.max(0, zipBuffer.length - 22 - 0xffff);
  for (let pos = zipBuffer.length - 22; pos >= minPos; pos -= 1) {
    if (zipBuffer.readUInt32LE(pos) === 0x06054b50) {
      eocd = pos;
      break;
    }
  }
  if (eocd < 0) throw new PackageError("MALFORMED_ARCHIVE", "ZIP end-of-central-directory record not found");
  const disk = zipBuffer.readUInt16LE(eocd + 4);
  const cdDisk = zipBuffer.readUInt16LE(eocd + 6);
  const entriesDisk = zipBuffer.readUInt16LE(eocd + 8);
  const entriesTotal = zipBuffer.readUInt16LE(eocd + 10);
  const cdSize = zipBuffer.readUInt32LE(eocd + 12);
  const cdOffset = zipBuffer.readUInt32LE(eocd + 16);
  if (disk !== 0 || cdDisk !== 0 || entriesDisk !== entriesTotal) {
    throw new PackageError("MALFORMED_ARCHIVE", "Multi-disk ZIP archives are not supported");
  }
  if (entriesTotal === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new PackageError("MALFORMED_ARCHIVE", "ZIP64 archives are not supported");
  }
  if (entriesTotal > l.maxFiles) {
    throw new PackageError("ARCHIVE_TOO_MANY_FILES", `Archive exceeds ${l.maxFiles} entry limit`);
  }
  if (cdOffset + cdSize > zipBuffer.length) throw new PackageError("MALFORMED_ARCHIVE", "Central directory is out of bounds");
  let cursor = cdOffset;
  const files = [];
  const seen = new Set();
  let totalUncompressed = 0;
  for (let index = 0; index < entriesTotal; index += 1) {
    if (cursor + 46 > cdOffset + cdSize) throw new PackageError("MALFORMED_ARCHIVE", "Truncated central directory");
    if (zipBuffer.readUInt32LE(cursor) !== 0x02014b50) throw new PackageError("MALFORMED_ARCHIVE", "Invalid central directory entry");
    const flags = zipBuffer.readUInt16LE(cursor + 8);
    const method = zipBuffer.readUInt16LE(cursor + 10);
    const crc = zipBuffer.readUInt32LE(cursor + 16);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(cursor + 24);
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const diskStart = zipBuffer.readUInt16LE(cursor + 34);
    const externalAttrs = zipBuffer.readUInt32LE(cursor + 38);
    const localOffset = zipBuffer.readUInt32LE(cursor + 42);
    const next = cursor + 46 + nameLen + extraLen + commentLen;
    if (next > cdOffset + cdSize) throw new PackageError("MALFORMED_ARCHIVE", "Central directory entry is out of bounds");
    if (flags & 0x1) throw new PackageError("MALFORMED_ARCHIVE", "Encrypted ZIP entries are not allowed");
    if (diskStart !== 0) throw new PackageError("MALFORMED_ARCHIVE", "Multi-disk ZIP entries are not supported");
    const rawName = zipBuffer.subarray(cursor + 46, cursor + 46 + nameLen);
    const name = rawName.toString("utf8");
    if (Buffer.from(name, "utf8").length !== rawName.length) throw new PackageError("UNSAFE_ARCHIVE_PATH", "Archive entry name is not valid UTF-8");
    if (name.endsWith("/")) {
      if (uncompressedSize !== 0 || compressedSize !== 0) throw new PackageError("MALFORMED_ARCHIVE", "Directory entry contains data");
      assertZipEntryName(name.slice(0, -1));
      cursor = next;
      continue;
    }
    assertZipEntryName(name);
    if (seen.has(name)) throw new PackageError("MALFORMED_ARCHIVE", "Duplicate archive entry path");
    seen.add(name);
    const unixMode = (externalAttrs >>> 16) & 0o170000;
    if (unixMode === 0o120000) throw new PackageError("ARCHIVE_SYMLINK", "Symlink entries are not allowed in archives");
    if (unixMode !== 0 && unixMode !== 0o100000) throw new PackageError("ARCHIVE_UNSAFE_TYPE", "Only regular file entries are allowed in archives");
    if (method !== 0 && method !== 8) throw new PackageError("MALFORMED_ARCHIVE", "Unsupported ZIP compression method");
    if (uncompressedSize > l.maxFileBytes) throw new PackageError("ARCHIVE_ENTRY_TOO_LARGE", `Archive entry exceeds ${l.maxFileBytes} bytes`);
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > l.maxTotalBytes) throw new PackageError("ARCHIVE_TOO_LARGE", `Archive uncompressed total exceeds ${l.maxTotalBytes} bytes`);
    if (files.length + 1 > l.maxFiles) throw new PackageError("ARCHIVE_TOO_MANY_FILES", `Archive exceeds ${l.maxFiles} file limit`);
    if (localOffset + 30 > zipBuffer.length || zipBuffer.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new PackageError("MALFORMED_ARCHIVE", "Invalid or missing local file header");
    }
    const localNameLen = zipBuffer.readUInt16LE(localOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > zipBuffer.length) throw new PackageError("MALFORMED_ARCHIVE", "Compressed entry data is out of bounds");
    const compressed = zipBuffer.subarray(dataStart, dataEnd);
    let data;
    if (method === 0) {
      if (compressedSize !== uncompressedSize) throw new PackageError("MALFORMED_ARCHIVE", "Stored entry size mismatch");
      data = Buffer.from(compressed);
    } else {
      try {
        const maxOutputLength = Math.min(l.maxFileBytes, l.maxTotalBytes - (totalUncompressed - uncompressedSize)) + 1;
        data = inflateRawSync(compressed, { maxOutputLength });
      } catch {
        throw new PackageError("MALFORMED_ARCHIVE", "Archive entry could not be decompressed within limits");
      }
      if (data.length !== uncompressedSize) throw new PackageError("MALFORMED_ARCHIVE", "Decompressed entry size mismatch");
    }
    if (crc32(data) !== crc) throw new PackageError("MALFORMED_ARCHIVE", "Archive entry CRC32 mismatch");
    const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) throw new PackageError("UNSUPPORTED_PACKAGE_FILE", `Archive contains unsupported file: ${name}`);
    files.push({ path: name, data });
    cursor = next;
  }
  return files;
}

export function extractZipSafely(zipBuffer, outDir, limits = PACKAGE_LIMITS) {
  const files = readZipEntries(zipBuffer, limits);
  const resolvedOut = resolve(outDir);
  try {
    mkdirSync(resolvedOut, { recursive: true, mode: 0o700 });
  } catch (error) {
    throw new PackageError("PACKAGE_WRITE_FAILED", `Could not create extraction directory (${error?.code || "error"})`);
  }
  const rootStat = lstatSync(resolvedOut);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new PackageError("UNSAFE_PACKAGE_PATH", "Extraction target must be a real directory");
  }
  if ((rootStat.mode & 0o022) !== 0) {
    throw new PackageError("UNSAFE_PACKAGE_PATH", "Extraction directory must not be group/other writable");
  }
  const realOut = realpathSync(resolvedOut);
  for (const entry of files) {
    assertZipEntryName(entry.path);
    const segments = entry.path.split("/");
    let cursor = realOut;
    for (let i = 0; i < segments.length - 1; i += 1) {
      cursor = join(cursor, segments[i]);
      try {
        mkdirSync(cursor, { mode: 0o700 });
      } catch (error) {
        if (!error || error.code !== "EEXIST") {
          throw new PackageError("PACKAGE_WRITE_FAILED", `Could not create extraction directory (${error?.code || "error"})`);
        }
      }
      const stat = lstatSync(cursor);
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        throw new PackageError("UNSAFE_PACKAGE_PATH", "Extraction directory traverses a symlink or non-directory");
      }
      if ((stat.mode & 0o022) !== 0) {
        throw new PackageError("UNSAFE_PACKAGE_PATH", "Extraction subdirectory must not be group/other writable");
      }
    }
    const target = join(cursor, segments[segments.length - 1]);
    const rel = relative(realOut, target);
    if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) {
      throw new PackageError("UNSAFE_ARCHIVE_PATH", "Archive entry escapes extraction root");
    }
    const flags = fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_NOFOLLOW;
    let fd;
    try {
      try {
        fd = openSync(target, flags, 0o600);
      } catch (error) {
        if (error && (error.code === "EEXIST" || error.code === "ELOOP" || error.code === "EISDIR")) {
          throw new PackageError("UNSAFE_ARCHIVE_PATH", "Extraction target must be a new regular non-symlink file");
        }
        throw new PackageError("PACKAGE_WRITE_FAILED", `Could not create extraction target (${error?.code || "error"})`);
      }
      try {
        verifyOpenedPath(fd, target, realOut);
      } catch {
        throw new PackageError("UNSAFE_ARCHIVE_PATH", "Extraction target resolved outside extraction root or via a symlink");
      }
      const opened = fstatSync(fd);
      if (!opened.isFile() || opened.nlink !== 1) {
        throw new PackageError("UNSAFE_ARCHIVE_PATH", "Extraction target must be an exclusive regular file");
      }
      let offset = 0;
      while (offset < entry.data.length) {
        const written = writeSync(fd, entry.data, offset, entry.data.length - offset);
        if (!Number.isInteger(written) || written <= 0) {
          throw new PackageError("PACKAGE_WRITE_FAILED", "Could not complete archive entry write");
        }
        offset += written;
      }
    } finally {
      if (fd !== undefined) closeSync(fd);
    }
  }
  return { root: realOut, files: files.map((entry) => ({ path: entry.path, size: entry.data.length })) };
}
