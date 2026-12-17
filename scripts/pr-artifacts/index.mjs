// Public library entry for Workstream B and future local publisher integration.
export {
  EVIDENCE_SCHEMA_VERSION,
  MAX_BODY_BYTES_DEFAULT,
  PROFILE_CONTRACTS,
  PROFILE_IDS,
  STATES,
  STATE_VALUES,
  OWNER_AUTHORIZATION_VALUES,
  EVIDENCE_SOURCE_VALUES,
  CATEGORY_VALUES,
  VOLATILE_SEMANTIC_FIELDS,
  PUBLISHER_STATES,
  ATTESTATION_VALUES,
  REVIEW_VERDICT_VALUES,
  FINDING_SEVERITIES,
  FINDING_STATUSES,
  TRUSTED_LINK_KINDS,
  COLLECTOR_ADAPTER_IDS,
  DEFAULT_ALLOWED_EVIDENCE_WORKFLOWS,
} from "./constants.mjs";
export { validateEvidence, assertValidEvidence, EvidenceValidationError } from "./validate.mjs";
export {
  generateArtifact,
  renderMarkdown,
  computeSemanticHash,
  computeContentHash,
  validateAndSummarize,
} from "./render.mjs";
export { validateTrustedLink, buildTrustedLink, isSafeReportPath } from "./trusted.mjs";
export { validateProvenance } from "./provenance.mjs";
export { validatePackageManifest, createPackageManifest, computeEvidenceDigest, canonicalEvidenceJson } from "./manifest.mjs";
export {
  PACKAGE_LIMITS,
  validatePackageDirectory,
  readPackageFile,
  readPackageJson,
  readZipEntries,
  extractZipSafely,
  assertSafeRelativePath,
} from "./evidence-package.mjs";
export { collectEvidenceFromManifest, collectEvidenceFromManifestFile, deriveStatus } from "./collect-evidence.mjs";
export { listAdapterMetadata } from "./adapters/index.mjs";
export {
  GitHubArtifactClient,
  GitHubApiError,
} from "./github-client.mjs";
export {
  preparePublication,
  publishArtifact,
  buildFallbackJobSummary,
} from "./publish.mjs";
