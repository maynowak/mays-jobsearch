// Deterministic evidence package manifest and digest validation.
import { createHash } from "node:crypto";
import { COLLECTOR_ADAPTER_SET, PROFILE_CONTRACTS } from "./constants.mjs";
import { PackageError } from "./errors.mjs";
import { isPlainObject } from "./sanitize.mjs";

export const PACKAGE_SCHEMA_VERSION = 1;
export const PACKAGE_TYPE = "jm-pr-artifact-evidence";
export const PACKAGE_GENERATOR = "scripts/pr-artifacts/collect-evidence.mjs";

const ALLOWED_FIELDS = new Set([
  "schemaVersion",
  "packageType",
  "taskId",
  "repository",
  "pullRequestNumber",
  "baseSha",
  "headSha",
  "testedSha",
  "artifactProfile",
  "artifactName",
  "evidenceSha256",
  "evidenceBytes",
  "sourceAdapters",
  "generatedBy",
]);

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (isPlainObject(value)) {
    const output = {};
    for (const key of Object.keys(value).sort()) output[key] = canonicalize(value[key]);
    return output;
  }
  return value;
}

export function canonicalEvidenceJson(evidence) {
  return JSON.stringify(canonicalize(evidence));
}

export function computeEvidenceDigest(evidence) {
  const canonical = canonicalEvidenceJson(evidence);
  return {
    canonical,
    sha256: createHash("sha256").update(canonical, "utf8").digest("hex"),
    bytes: Buffer.byteLength(canonical, "utf8"),
  };
}

export function createPackageManifest(evidence, { sourceAdapters = [] } = {}) {
  if (!isPlainObject(evidence)) throw new PackageError("INVALID_EVIDENCE", "Evidence must be an object");
  const profile = PROFILE_CONTRACTS[evidence.artifactProfile];
  if (!profile) throw new PackageError("INVALID_EVIDENCE", "Unknown artifact profile");
  const digest = computeEvidenceDigest(evidence);
  const adapters = [...new Set(sourceAdapters)].sort();
  return {
    schemaVersion: PACKAGE_SCHEMA_VERSION,
    packageType: PACKAGE_TYPE,
    taskId: evidence.taskId,
    repository: evidence.repository,
    pullRequestNumber: evidence.pullRequestNumber,
    baseSha: evidence.baseSha,
    headSha: evidence.headSha,
    testedSha: evidence.testedSha,
    artifactProfile: evidence.artifactProfile,
    artifactName: evidence.artifactName ?? profile.artifactName,
    evidenceSha256: digest.sha256,
    evidenceBytes: digest.bytes,
    sourceAdapters: adapters,
    generatedBy: PACKAGE_GENERATOR,
  };
}

export function validatePackageManifest(manifest, evidence) {
  const errors = [];
  const add = (code, field, message) => errors.push({ code, field, message });
  if (!isPlainObject(manifest)) {
    add("INVALID_PACKAGE_MANIFEST", "manifest", "Package manifest must be an object");
    return { ok: false, errors };
  }
  for (const key of Object.keys(manifest)) {
    if (!ALLOWED_FIELDS.has(key)) add("UNKNOWN_FIELD", "manifest", "Unknown package manifest field");
  }
  for (const field of ALLOWED_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(manifest, field)) {
      add("MISSING_FIELD", `manifest.${field}`, "Required package manifest field is missing");
    }
  }
  if (manifest.schemaVersion !== PACKAGE_SCHEMA_VERSION) {
    add("UNSUPPORTED_PACKAGE_SCHEMA", "manifest.schemaVersion", "Only package manifest schemaVersion 1 is supported");
  }
  if (manifest.packageType !== PACKAGE_TYPE) {
    add("INVALID_PACKAGE_TYPE", "manifest.packageType", "Unexpected package type");
  }
  const profile = PROFILE_CONTRACTS[evidence?.artifactProfile];
  const expectedName = evidence?.artifactName ?? profile?.artifactName;
  for (const field of ["taskId", "repository", "pullRequestNumber", "baseSha", "headSha", "testedSha", "artifactProfile"]) {
    if (manifest[field] !== evidence?.[field]) {
      add("PACKAGE_IDENTITY_MISMATCH", `manifest.${field}`, "Package manifest identity does not match evidence");
    }
  }
  if (manifest.artifactName !== expectedName) {
    add("PACKAGE_IDENTITY_MISMATCH", "manifest.artifactName", "Artifact name does not match profile contract");
  }
  const digest = computeEvidenceDigest(evidence);
  if (typeof manifest.evidenceSha256 !== "string" || !/^[0-9a-f]{64}$/.test(manifest.evidenceSha256)) {
    add("INVALID_EVIDENCE_DIGEST", "manifest.evidenceSha256", "Evidence digest must be 64 lowercase hex characters");
  } else if (manifest.evidenceSha256 !== digest.sha256) {
    add("EVIDENCE_DIGEST_MISMATCH", "manifest.evidenceSha256", "Evidence digest does not match evidence content");
  }
  if (!Number.isInteger(manifest.evidenceBytes) || manifest.evidenceBytes !== digest.bytes) {
    add("EVIDENCE_SIZE_MISMATCH", "manifest.evidenceBytes", "Evidence byte size does not match evidence content");
  }
  if (!Array.isArray(manifest.sourceAdapters) || manifest.sourceAdapters.length > 9) {
    add("INVALID_SOURCE_ADAPTERS", "manifest.sourceAdapters", "sourceAdapters must be an array of at most 9 adapters");
  } else {
    const seen = new Set();
    for (const adapter of manifest.sourceAdapters) {
      if (typeof adapter !== "string" || !COLLECTOR_ADAPTER_SET.has(adapter)) {
        add("INVALID_SOURCE_ADAPTERS", "manifest.sourceAdapters", "Unknown source adapter id");
      } else if (seen.has(adapter)) {
        add("INVALID_SOURCE_ADAPTERS", "manifest.sourceAdapters", "Duplicate source adapter id");
      }
      if (typeof adapter === "string") seen.add(adapter);
    }
    const sorted = [...manifest.sourceAdapters].sort();
    if (JSON.stringify(sorted) !== JSON.stringify(manifest.sourceAdapters)) {
      add("SOURCE_ADAPTER_ORDER", "manifest.sourceAdapters", "sourceAdapters must be sorted deterministically");
    }
  }
  if (manifest.generatedBy !== PACKAGE_GENERATOR) {
    add("INVALID_PACKAGE_GENERATOR", "manifest.generatedBy", "Unexpected package generator");
  }
  return errors.length === 0 ? { ok: true, errors: [] } : { ok: false, errors };
}

export function assertValidPackageManifest(manifest, evidence) {
  const result = validatePackageManifest(manifest, evidence);
  if (!result.ok) {
    const first = result.errors[0];
    throw new PackageError(first.code, `${first.field}: ${first.message}`);
  }
  return result;
}
