#!/usr/bin/env node
// Bounded safe extraction for untrusted Actions evidence-package archives.
// No shell unzip, no symlinks, no traversal, strict archive/entry/total limits.

import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { HARD_PACKAGE_LIMITS, PACKAGE_LIMITS, extractZipSafely } from "./evidence-package.mjs";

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
    const stat = statSync(zipPath);
    if (!stat.isFile()) throw new Error("archive must be a regular file");
    if (stat.size > opts.maxArchiveBytes) throw new Error("archive exceeds max-archive-bytes");
    const buffer = readFileSync(zipPath);
    const result = extractZipSafely(buffer, resolve(opts.out), {
      maxFiles: opts.maxFiles,
      maxFileBytes: opts.maxEntryBytes,
      maxTotalBytes: opts.maxTotalBytes,
      maxArchiveBytes: opts.maxArchiveBytes,
    });
    console.log(JSON.stringify({ status: "OK", root: result.root, files: result.files }, null, 2));
    return 0;
  } catch (error) {
    console.error(`extract failed: ${error.code || error.name}: ${error.message}`);
    return 1;
  }
}

process.exit(main());
