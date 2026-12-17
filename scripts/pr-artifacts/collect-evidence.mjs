#!/usr/bin/env node
// Deterministic evidence collector (Workstream C). Reads only explicit
// allowlisted structured sources, never follows symlinks, never publishes.

import { realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ADAPTERS, listAdapterMetadata } from "./adapters/index.mjs";
import { COLLECTOR_ADAPTER_IDS, DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS } from "./constants.mjs";
import { CollectorError, PackageError } from "./errors.mjs";
import { assertSafeRelativePath, readPackageFile } from "./evidence-package.mjs";
import { createPackageManifest } from "./manifest.mjs";
import { SafeReadError, readBoundedRegularFile, writeOutputFileSafely } from "./safe-io.mjs";
import { assertValidEvidence } from "./validate.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..", "..");
const REPO_ROOT_REAL = realpathSync(REPO_ROOT);
const MAX_MANIFEST_BYTES = 64 * 1024;
const MAX_SOURCES = 20;
const MAX_SOURCE_FILE_BYTES = 1024 * 1024;
const MAX_SOURCE_TOTAL_BYTES = 4 * 1024 * 1024;

const REQUIRED_MANIFEST_FIELDS = [
  "schemaVersion",
  "taskId",
  "repository",
  "pullRequestNumber",
  "baseSha",
  "headSha",
  "testedSha",
  "evidenceSource",
  "evidenceTimestamp",
  "artifactProfile",
  "ownerAuthorization",
  "sources",
];
const ALLOWED_MANIFEST_FIELDS = new Set([
  ...REQUIRED_MANIFEST_FIELDS,
  "workflowRunId",
  "workflowRunAttempt",
  "did",
  "done",
  "open",
  "blocked",
  "artifactName",
  "attestations",
]);

const USAGE = `Usage:
  node scripts/pr-artifacts/collect-evidence.mjs --manifest <sources.json> --out <evidence.json> [--package-manifest-out <manifest.json>]
  node scripts/pr-artifacts/collect-evidence.mjs --list-adapters
  node scripts/pr-artifacts/collect-evidence.mjs --help

Collect deterministic evidence from explicitly allowlisted local source files.
Outputs must resolve outside the repository-indexed tree. No network/API calls.

Exit codes:
  0  collected
  1  collection/validation/security failure
  2  malformed arguments or manifest JSON
`;

function fail(message, code = 2) {
  console.error(`malformed: ${message}`);
  process.exit(code);
}

function parseArgs(argv) {
  const opts = { manifest: null, out: null, packageManifestOut: null, listAdapters: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--list-adapters") opts.listAdapters = true;
    else if (arg === "--manifest") opts.manifest = argv[++i];
    else if (arg === "--out") opts.out = argv[++i];
    else if (arg === "--package-manifest-out") opts.packageManifestOut = argv[++i];
    else fail(`unknown argument: ${arg}`);
  }
  if (opts.help || opts.listAdapters) return opts;
  if (!opts.manifest) fail("--manifest is required");
  if (!opts.out) fail("--out is required");
  return opts;
}

function isInsideRepository(outputPath, root = REPO_ROOT_REAL) {
  const rel = relative(root, resolve(outputPath));
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function assertSafeOutputPath(outputPath, flag) {
  const out = resolve(outputPath);
  if (isInsideRepository(out, REPO_ROOT_REAL)) fail(`${flag} must be outside the repository-indexed tree`);
  let realParent;
  try {
    realParent = realpathSync(dirname(out));
  } catch {
    fail(`${flag} directory does not exist`);
  }
  const candidate = join(realParent, basename(out));
  if (isInsideRepository(candidate, REPO_ROOT_REAL)) fail(`${flag} must resolve outside the repository-indexed tree`);
  return candidate;
}

function writeLocalFile(out, text) {
  try {
    writeOutputFileSafely(out, text);
  } catch (error) {
    if (error instanceof SafeReadError) {
      if (error.kind === "symlink") throw new CollectorError("OUTPUT_SYMLINK", "output path must not be a symbolic link");
      if (error.kind === "hardlink") throw new CollectorError("OUTPUT_HARDLINK", "output path must not be a hardlinked file");
      if (error.kind === "not_file") throw new CollectorError("OUTPUT_OPEN_FAILED", "output path must be a regular file");
      if (error.kind === "unsupported_platform" || error.kind === "unsupported_platform_primitive") {
        throw new CollectorError("UNSUPPORTED_PLATFORM_SECURITY", "filesystem security primitives are unsupported on this platform");
      }
      throw new CollectorError("OUTPUT_OPEN_FAILED", `cannot write output file (${error.errno || error.kind || "write error"})`);
    }
    throw error;
  }
}

function validateCollectorManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new CollectorError("MANIFEST_MALFORMED", "Collector manifest must be a JSON object");
  }
  for (const key of Object.keys(manifest)) {
    if (!ALLOWED_MANIFEST_FIELDS.has(key)) {
      throw new CollectorError("MANIFEST_MALFORMED", `Unknown collector manifest field is not allowed`);
    }
  }
  for (const field of REQUIRED_MANIFEST_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(manifest, field)) {
      throw new CollectorError("MANIFEST_MALFORMED", `Missing collector manifest field ${field}`);
    }
  }
  if (manifest.schemaVersion !== 1) throw new CollectorError("MANIFEST_MALFORMED", "Manifest schemaVersion must be 1");
  if (!Array.isArray(manifest.sources) || manifest.sources.length > MAX_SOURCES) {
    throw new CollectorError("MANIFEST_MALFORMED", `sources must be an array of at most ${MAX_SOURCES} entries`);
  }
  const seenAdapters = new Set();
  for (const source of manifest.sources) {
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      throw new CollectorError("MANIFEST_MALFORMED", "Each source must be an object");
    }
    for (const key of Object.keys(source)) {
      if (!["adapter", "path"].includes(key)) {
        throw new CollectorError("MANIFEST_MALFORMED", "Unknown source field is not allowed");
      }
    }
    if (typeof source.adapter !== "string" || !COLLECTOR_ADAPTER_IDS.includes(source.adapter)) {
      throw new CollectorError("UNKNOWN_ADAPTER", "Unsupported evidence adapter id");
    }
    if (seenAdapters.has(source.adapter)) {
      throw new CollectorError("DUPLICATE_ADAPTER", "Each adapter may appear at most once in the manifest");
    }
    seenAdapters.add(source.adapter);
    if (typeof source.path !== "string") throw new CollectorError("MANIFEST_MALFORMED", "Source path is required");
  }
  return manifest;
}

export function deriveStatus(checks) {
  if (!Array.isArray(checks) || checks.length === 0) return "NO_DATA";
  const statuses = new Set(checks.map((check) => check.status));
  if (statuses.has("FAIL")) return "FAIL";
  if (statuses.has("BLOCKED")) return "BLOCKED";
  if (statuses.has("ACCESS_BLOCKED")) return "ACCESS_BLOCKED";
  if (statuses.has("STALE")) return "STALE";
  if (statuses.has("PARTIAL")) return "PARTIAL";
  const decisive = checks.filter((check) => check.status !== "NOT_APPLICABLE");
  if (decisive.length === 0) return "NOT_APPLICABLE";
  if (decisive.some((check) => check.status === "PASS")) {
    if (decisive.every((check) => check.status === "PASS")) return "PASS";
    return "PARTIAL";
  }
  if (decisive.every((check) => check.status === "SKIPPED")) return "SKIPPED";
  if (decisive.every((check) => check.status === "NOT_RUN")) return "NOT_RUN";
  return "NO_DATA";
}

function deriveDimension(checks, category) {
  const selected = checks.filter((check) => check.category === category);
  if (selected.length === 0) return "NOT_APPLICABLE";
  return deriveStatus(selected);
}

export function collectEvidenceFromManifest(manifest, { manifestDir, repoRoot = REPO_ROOT, allowedWorkflows = DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS } = {}) {
  validateCollectorManifest(manifest);
  const realManifestDir = realpathSync(resolve(manifestDir));
  const contextBase = {
    repoRoot,
    repository: manifest.repository,
    pullRequestNumber: manifest.pullRequestNumber,
    baseSha: manifest.baseSha,
    headSha: manifest.headSha,
    testedSha: manifest.testedSha,
    evidenceTimestamp: manifest.evidenceTimestamp,
    artifactProfile: manifest.artifactProfile,
    workflowRunId: manifest.workflowRunId,
    workflowRunAttempt: manifest.workflowRunAttempt,
    allowedWorkflows,
  };
  const checks = [];
  const references = [];
  const metrics = [];
  const seenCheckIds = new Set();
  const seenReferenceIds = new Set();
  let reviewLifecycle;
  let totalBytes = 0;
  const usedAdapters = [];

  for (const source of manifest.sources) {
    assertSafeRelativePath(source.path, "source.path");
    const adapter = ADAPTERS[source.adapter];
    if (!adapter) throw new CollectorError("UNKNOWN_ADAPTER", "Unsupported evidence adapter id");
    const expectedExtension = adapter.metadata.format === "markdown" ? ".md" : ".json";
    if (!source.path.toLowerCase().endsWith(expectedExtension)) {
      throw new CollectorError("SOURCE_FORMAT_MISMATCH", `Adapter ${source.adapter} requires ${expectedExtension} input`);
    }
    const buffer = readPackageFile(realManifestDir, source.path, {
      maxFiles: MAX_SOURCES,
      maxFileBytes: MAX_SOURCE_FILE_BYTES,
      maxTotalBytes: MAX_SOURCE_TOTAL_BYTES,
    });
    totalBytes += buffer.length;
    if (totalBytes > MAX_SOURCE_TOTAL_BYTES) {
      throw new CollectorError("SOURCES_TOO_LARGE", "Total source evidence exceeds 4 MiB limit");
    }
    let payload;
    if (adapter.metadata.format === "markdown") {
      payload = buffer.toString("utf8");
      if (payload.trim() === "") throw new CollectorError("SOURCE_MALFORMED", "Markdown source is empty");
    } else {
      try {
        payload = JSON.parse(buffer.toString("utf8"));
      } catch {
        throw new CollectorError("SOURCE_MALFORMED", `JSON source is malformed for adapter ${source.adapter}`);
      }
    }
    const sourcePath = resolve(realManifestDir, source.path);
    const result = adapter.collect(payload, { ...contextBase, sourcePath, adapterId: source.adapter });
    if (!result || typeof result !== "object") {
      throw new CollectorError("ADAPTER_MALFORMED_OUTPUT", "Adapter returned invalid output");
    }
    for (const check of result.checks ?? []) {
      if (seenCheckIds.has(check.id)) throw new CollectorError("DUPLICATE_CHECK_ID", "Adapters produced duplicate check id");
      seenCheckIds.add(check.id);
      checks.push(check);
    }
    for (const reference of result.references ?? []) {
      if (seenReferenceIds.has(reference.id)) {
        throw new CollectorError("DUPLICATE_EVIDENCE_REFERENCE", "Adapters produced duplicate evidence reference id");
      }
      seenReferenceIds.add(reference.id);
      references.push(reference);
    }
    for (const metric of result.metrics ?? []) metrics.push(metric);
    if (result.reviewLifecycle !== undefined) {
      if (reviewLifecycle !== undefined) throw new CollectorError("DUPLICATE_REVIEW_LIFECYCLE", "Only one review lifecycle adapter is allowed");
      reviewLifecycle = result.reviewLifecycle;
    }
    usedAdapters.push(source.adapter);
  }

  const verificationStatus = deriveStatus(checks);
  const evidence = {
    schemaVersion: 1,
    taskId: manifest.taskId,
    repository: manifest.repository,
    pullRequestNumber: manifest.pullRequestNumber,
    baseSha: manifest.baseSha,
    headSha: manifest.headSha,
    testedSha: manifest.testedSha,
    evidenceSource: manifest.evidenceSource,
    ...(manifest.workflowRunId !== undefined ? { workflowRunId: manifest.workflowRunId } : {}),
    ...(manifest.workflowRunAttempt !== undefined ? { workflowRunAttempt: manifest.workflowRunAttempt } : {}),
    evidenceTimestamp: manifest.evidenceTimestamp,
    artifactProfile: manifest.artifactProfile,
    evidenceReferences: references,
    verificationStatus,
    engineeringStatus: deriveDimension(checks, "engineering"),
    qaResult: deriveDimension(checks, "quality"),
    securityStatus: deriveDimension(checks, "security"),
    publicationStatus: "NOT_RUN",
    ownerAuthorization: manifest.ownerAuthorization,
    did: manifest.did ?? [],
    done: manifest.done ?? [],
    open: manifest.open ?? [],
    blocked: manifest.blocked ?? [],
    checks,
    metrics,
    ...(reviewLifecycle !== undefined ? { reviewLifecycle } : {}),
    ...(manifest.attestations !== undefined ? { attestations: manifest.attestations } : {}),
    ...(manifest.artifactName !== undefined ? { artifactName: manifest.artifactName } : {}),
  };
  const validation = assertValidEvidence(evidence);
  return { evidence: validation, sourceAdapters: usedAdapters.sort(), totalBytes };
}

export function collectEvidenceFromManifestFile(manifestPath, options = {}) {
  const resolved = resolve(manifestPath);
  let buffer;
  try {
    buffer = readBoundedRegularFile(resolved, { maxBytes: MAX_MANIFEST_BYTES });
  } catch (error) {
    if (error instanceof SafeReadError) {
      if (error.kind === "too_large") throw new PackageError("MANIFEST_TOO_LARGE", "Collector manifest exceeds 64 KiB");
      if (error.kind === "symlink") throw new PackageError("PACKAGE_SYMLINK", "Collector manifest must not be a symbolic link");
      if (error.kind === "not_file") throw new PackageError("MANIFEST_NOT_FOUND", "Collector manifest must be a regular file");
      throw new PackageError("MANIFEST_NOT_FOUND", `Collector manifest is missing (${error.errno || "error"})`);
    }
    throw error;
  }
  let manifest;
  try {
    manifest = JSON.parse(buffer.toString("utf8"));
  } catch {
    throw new PackageError("MANIFEST_MALFORMED_JSON", "Collector manifest is not valid JSON");
  }
  return collectEvidenceFromManifest(manifest, { ...options, manifestDir: dirname(resolved) });
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  if (opts.listAdapters) {
    console.log(JSON.stringify(listAdapterMetadata(), null, 2));
    return 0;
  }
  const out = assertSafeOutputPath(opts.out, "--out");
  const packageManifestOut = opts.packageManifestOut
    ? assertSafeOutputPath(opts.packageManifestOut, "--package-manifest-out")
    : null;
  try {
    const collected = collectEvidenceFromManifestFile(opts.manifest);
    const evidence = collected.evidence;
    writeLocalFile(out, JSON.stringify(evidence, null, 2) + "\n");
    if (packageManifestOut) {
      const packageManifest = createPackageManifest(evidence, { sourceAdapters: collected.sourceAdapters });
      writeLocalFile(packageManifestOut, JSON.stringify(packageManifest, null, 2) + "\n");
    }
    console.log(
      JSON.stringify(
        {
          status: "OK",
          taskId: evidence.taskId,
          artifactProfile: evidence.artifactProfile,
          verificationStatus: evidence.verificationStatus,
          checks: evidence.checks.length,
          references: evidence.evidenceReferences.length,
          sourceAdapters: collected.sourceAdapters,
          out,
          ...(packageManifestOut ? { packageManifestOut } : {}),
        },
        null,
        2
      )
    );
    return 0;
  } catch (error) {
    if (error instanceof CollectorError || error instanceof PackageError) {
      console.error(`collection failed: ${error.code}`);
      return 1;
    }
    if (error && typeof error === "object" && error.name === "EvidenceValidationError") {
      console.error(`collection failed: ${error.code}`);
      for (const issue of error.errors ?? []) console.error(`  - ${issue.field}: ${issue.code}: ${issue.message}`);
      return 1;
    }
    console.error(`collection failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return 1;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exit(main());
}
