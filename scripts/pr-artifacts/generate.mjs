#!/usr/bin/env node
// CLI for deterministic local PR Artifact Markdown generation.
// Workstream B only: validates JSON evidence and writes Markdown outside the
// repository-indexed tree. It never publishes to GitHub and never performs
// network requests.

import { realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MAX_BODY_BYTES_DEFAULT } from "./constants.mjs";
import { EvidenceValidationError } from "./validate.mjs";
import { generateArtifact } from "./render.mjs";
import { SafeReadError, readBoundedRegularFile, writeOutputFileSafely } from "./safe-io.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..");
const REPO_ROOT_REAL = realpathSync(REPO_ROOT);
const MAX_INPUT_BYTES = 1024 * 1024;

const USAGE = `Usage: node scripts/pr-artifacts/generate.mjs --input <evidence.json> --out <report.md> [--max-bytes <n>]

Generate deterministic PR Artifact Markdown from validated local evidence.

Options:
  --input <file>     Evidence JSON input (explicit local file, never auto-included files)
  --out <file>       Markdown output path; must be outside the repository-indexed tree
  --max-bytes <n>    Conservative rendered body-size limit (default ${MAX_BODY_BYTES_DEFAULT})
  --help             Show this help

Exit codes:
  0  generated
  1  validation, security or size failure (fail-closed)
  2  malformed arguments or unreadable/invalid JSON input
`;

function fail(message, code = 2) {
  console.error(`malformed: ${message}`);
  process.exit(code);
}

function parseArgs(argv) {
  const opts = { input: null, out: null, maxBytes: MAX_BODY_BYTES_DEFAULT, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--input") opts.input = argv[++index];
    else if (arg === "--out") opts.out = argv[++index];
    else if (arg === "--max-bytes") {
      const raw = argv[++index];
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 1) fail("--max-bytes must be a positive integer");
      opts.maxBytes = value;
    } else fail(`unknown argument: ${arg}`);
  }
  if (opts.help) return opts;
  if (!opts.input) fail("--input is required");
  if (!opts.out) fail("--out is required");
  return opts;
}

function isInsideRepository(outputPath, root = REPO_ROOT) {
  const rel = relative(root, resolve(outputPath));
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function assertSafeOutputPath(outputPath) {
  const out = resolve(outputPath);
  if (isInsideRepository(out, REPO_ROOT_REAL)) {
    fail("--out must be outside the repository-indexed tree (temporary/local output only)");
  }
  let realParent;
  try {
    realParent = realpathSync(dirname(out));
  } catch {
    fail("output directory does not exist");
  }
  const candidate = join(realParent, basename(out));
  if (isInsideRepository(candidate, REPO_ROOT_REAL)) {
    fail("--out must resolve outside the repository-indexed tree (realpath blocked)");
  }
  return candidate;
}

function writeOutput(out, markdown) {
  try {
    writeOutputFileSafely(out, markdown);
  } catch (error) {
    if (error instanceof SafeReadError) {
      if (error.kind === "symlink") fail("--out must not be a symbolic link");
      if (error.kind === "hardlink") fail("--out must not be a hardlinked file");
      if (error.kind === "not_file") fail("--out must be a regular file");
      if (error.kind === "unsupported_platform" || error.kind === "unsupported_platform_primitive") {
        fail("filesystem security primitives are unsupported on this platform");
      }
      fail(`cannot write output file (${error.errno || error.kind || "write error"})`);
    }
    throw error;
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  const out = assertSafeOutputPath(opts.out);
  const inputPath = resolve(opts.input);
  let buffer;
  try {
    buffer = readBoundedRegularFile(inputPath, { maxBytes: MAX_INPUT_BYTES });
  } catch (error) {
    if (error instanceof SafeReadError) {
      if (error.kind === "too_large") fail("input evidence exceeds 1048576-byte limit");
      if (error.kind === "symlink") fail("input evidence must not be a symbolic link");
      if (error.kind === "not_file") fail("input evidence must be a regular file");
      fail(`cannot read input evidence file (${error.errno || "read error"})`);
    }
    throw error;
  }
  const text = buffer.toString("utf8");
  if (Buffer.byteLength(text, "utf8") > MAX_INPUT_BYTES) {
    fail("input evidence exceeds 1048576-byte limit");
  }
  let evidence;
  try {
    evidence = JSON.parse(text);
  } catch {
    fail("input evidence is not valid JSON");
  }
  try {
    const result = generateArtifact(evidence, { maxBytes: opts.maxBytes });
    writeOutput(out, result.markdown);
    console.log(
      JSON.stringify(
        {
          status: result.status,
          artifactProfile: result.artifactProfile,
          artifactName: result.artifactName,
          bytes: result.bytes,
          contentHash: result.contentHash,
          semanticHash: result.semanticHash,
          out,
        },
        null,
        2
      )
    );
    return 0;
  } catch (error) {
    if (error instanceof EvidenceValidationError) {
      console.error(`validation failed: ${error.code}`);
      for (const issue of error.errors) {
        console.error(`  - ${issue.field}: ${issue.code}: ${issue.message}`);
      }
      return 1;
    }
    fail(error instanceof Error ? error.message : "generation failed");
  }
}

process.exit(main());
