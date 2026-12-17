#!/usr/bin/env node
// Bounded safe extraction for untrusted Actions evidence-package archives.
// No shell unzip, no symlinks, no traversal, strict archive/entry/total limits.

import { closeSync, constants as fsConstants, mkdtempSync, openSync, realpathSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { HARD_PACKAGE_LIMITS, PACKAGE_LIMITS, extractZipSafely } from "./evidence-package.mjs";
import { SafeReadError, cleanupPrivateDirectory, readBoundedRegularFile } from "./safe-io.mjs";

const USAGE = `Usage: node scripts/pr-artifacts/extract-package.mjs --zip <package.zip> --out <dir> [--max-files n] [--max-entry-bytes n] [--max-total-bytes n] [--max-archive-bytes n]

Safely extract a bounded untrusted evidence package archive.
`;

function parse(argv) {
  const opts = { zip: null, out: null, maxFiles: PACKAGE_LIMITS.maxFiles, maxEntryBytes: PACKAGE_LIMITS.maxFileBytes, maxTotalBytes: PACKAGE_LIMITS.maxTotalBytes, maxArchiveBytes: PACKAGE_LIMITS.maxArchiveBytes, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--zip") opts.zip = argv[++i];
    else if (arg === "--out") opts.out = argv[++i];
    else if (arg === "--max-files") opts.maxFiles = Number(argv[++i]);
    else if (arg === "--max-entry-bytes") opts.maxEntryBytes = Number(argv[++i]);
    else if (arg === "--max-total-bytes") opts.maxTotalBytes = Number(argv[++i]);
    else if (arg === "--max-archive-bytes") opts.maxArchiveBytes = Number(argv[++i]);
    else throw new Error(`unknown argument: ${arg}`);
  }
  if (opts.help) return opts;
  if (!opts.zip || !opts.out) throw new Error("--zip and --out are required");
  for (const key of ["maxFiles", "maxEntryBytes", "maxTotalBytes", "maxArchiveBytes"]) {
    if (!Number.isInteger(opts[key]) || opts[key] < 1) throw new Error(`--${key} must be a positive integer`);
  }
  if (opts.maxFiles > HARD_PACKAGE_LIMITS.maxFiles) throw new Error("--max-files exceeds hard ceiling");
  if (opts.maxEntryBytes > HARD_PACKAGE_LIMITS.maxFileBytes) throw new Error("--max-entry-bytes exceeds hard ceiling");
  if (opts.maxTotalBytes > HARD_PACKAGE_LIMITS.maxTotalBytes) throw new Error("--max-total-bytes exceeds hard ceiling");
  if (opts.maxArchiveBytes > HARD_PACKAGE_LIMITS.maxArchiveBytes) throw new Error("--max-archive-bytes exceeds hard ceiling");
  return opts;
}

function main() {
  let opts;
  try {
    opts = parse(process.argv.slice(2));
  } catch (error) {
    console.error(`malformed: ${error.message}`);
    return 2;
  }
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  try {
    const zipPath = resolve(opts.zip);
    let buffer;
    try {
      buffer = readBoundedRegularFile(zipPath, { maxBytes: opts.maxArchiveBytes });
    } catch (error) {
      if (error instanceof SafeReadError) {
        const makeError = (code, message) => {
          const err = new Error(message);
          err.code = code;
          return err;
        };
        if (error.kind === "too_large") throw makeError("ARCHIVE_TOO_LARGE", "archive exceeds max-archive-bytes");
        if (error.kind === "symlink") throw makeError("ARCHIVE_SYMLINK", "archive must not be a symbolic link");
        if (error.kind === "not_file") throw makeError("ARCHIVE_NOT_REGULAR", "archive must be a regular file");
        throw makeError("ARCHIVE_READ_FAILED", "cannot read archive");
      }
      throw error;
    }
    const out = resolve(opts.out);
    const parentReal = realpathSync(dirname(out));
    let existingOutFd;
    try {
      existingOutFd = openSync(out, fsConstants.O_RDONLY | fsConstants.O_NOFOLLOW | fsConstants.O_NONBLOCK);
      closeSync(existingOutFd);
      existingOutFd = undefined;
      const err = new Error("extraction output path already exists");
      err.code = "OUTPUT_EXISTS";
      throw err;
    } catch (error) {
      if (existingOutFd !== undefined) closeSync(existingOutFd);
      if (error && error.code === "ENOENT") {
        // expected: atomic rename will create the output path once
      } else if (error && (error.code === "OUTPUT_EXISTS" || error.code === "ELOOP")) {
        const err = new Error("extraction output path already exists");
        err.code = "OUTPUT_EXISTS";
        throw err;
      } else {
        throw error;
      }
    }
    let tempDir = null;
    let result;
    try {
      tempDir = mkdtempSync(join(parentReal, ".pr-artifact-extract-"));
      result = extractZipSafely(buffer, tempDir, {
        maxFiles: opts.maxFiles,
        maxFileBytes: opts.maxEntryBytes,
        maxTotalBytes: opts.maxTotalBytes,
        maxArchiveBytes: opts.maxArchiveBytes,
      });
      renameSync(tempDir, out);
      tempDir = null;
    } catch (error) {
      if (tempDir) {
        try {
          cleanupPrivateDirectory(tempDir);
        } catch (cleanupError) {
          console.error(`extract cleanup failed: ${cleanupError.code || cleanupError.name}: ${cleanupError.message}`);
        }
      }
      throw error;
    }
    console.log(JSON.stringify({ status: "OK", root: out, files: result.files }, null, 2));
    return 0;
  } catch (error) {
    console.error(`extract failed: ${error.code || error.name}`);
    return 1;
  }
}

process.exit(main());
