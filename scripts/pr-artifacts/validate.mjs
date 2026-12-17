// Strict, fail-closed validation for the versioned PR Artifact evidence schema.
// Unknown schemas, unknown fields, malformed SHAs, unsafe content and missing
// evidence for PASS all fail closed.

import {
  ALLOWED_ATTESTATION_FIELDS,
  ALLOWED_CHECK_FIELDS,
  ALLOWED_METRIC_FIELDS,
  ALLOWED_REFERENCE_FIELDS,
  ALLOWED_REVIEW_FINDING_FIELDS,
  ALLOWED_REVIEW_LIFECYCLE_FIELDS,
  ALLOWED_REVIEW_ROUND_FIELDS,
  ALLOWED_TOP_LEVEL_FIELDS,
  ATTESTATION_SET,
  CATEGORY_SET,
  EVIDENCE_SCHEMA_VERSION,
  EVIDENCE_SOURCE_SET,
  FINDING_SEVERITIES,
  FINDING_SEVERITY_SET,
  FINDING_STATUSES,
  FINDING_STATUS_SET,
  MAX_CHECKS,
  MAX_LIST_ITEMS,
  MAX_METRICS,
  MAX_REFERENCE_TEXT_LENGTH,
  MAX_REFERENCES,
  MAX_SHORT_TEXT_LENGTH,
  MAX_TEXT_LENGTH,
  OWNER_AUTHORIZATION_SET,
  PROFILE_CONTRACTS,
  PILOT_ARTIFACT_NAMES,
  REVIEW_VERDICT_SET,
  REVIEW_VERDICT_VALUES,
  STATE_SET,
} from "./constants.mjs";
import { checkSafeString, isPlainObject } from "./sanitize.mjs";
import { validateTrustedLink } from "./trusted.mjs";

const SHA_RE = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const TASK_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{2,64}$/;
const REPOSITORY_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;
const REFERENCE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,31}$/;
const CHECK_ID_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const TIMESTAMP_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/;

const REQUIRED_TOP_LEVEL = [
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
  "evidenceReferences",
  "verificationStatus",
  "engineeringStatus",
  "qaResult",
  "securityStatus",
  "publicationStatus",
  "ownerAuthorization",
];

const ALLOWED_TOP_SET = new Set(ALLOWED_TOP_LEVEL_FIELDS);
const ALLOWED_REFERENCE_SET = new Set(ALLOWED_REFERENCE_FIELDS);
const ALLOWED_CHECK_SET = new Set(ALLOWED_CHECK_FIELDS);
const ALLOWED_METRIC_SET = new Set(ALLOWED_METRIC_FIELDS);

export class EvidenceValidationError extends Error {
  constructor(errors) {
    const first = errors[0] ?? { code: "EVIDENCE_VALIDATION_FAILED", message: "Evidence validation failed" };
    super(`${first.code}: ${first.message}`);
    this.name = "EvidenceValidationError";
    this.code = first.code;
    this.errors = errors;
  }
}

function addError(errors, code, field, message) {
  errors.push({ code, field, message });
}

function checkUnknownKeys(errors, value, allowedSet, field) {
  for (const key of Object.keys(value)) {
    if (!allowedSet.has(key)) {
      addError(errors, "UNKNOWN_FIELD", field, "Unknown evidence field is not allowed by the schema allowlist");
    }
  }
}

function validateSha(errors, value, field) {
  if (typeof value !== "string" || !SHA_RE.test(value)) {
    addError(errors, "INVALID_SHA", field, "Must be a full 40- or 64-character lowercase hexadecimal SHA");
    return null;
  }
  return value;
}

function validateSafeText(
  errors,
  value,
  field,
  { maxLength = MAX_TEXT_LENGTH, allowEmpty = false, checkSensitive = true } = {}
) {
  const result = checkSafeString(value, { maxLength, allowEmpty, checkSensitive });
  if (!result.ok) {
    addError(errors, result.code, field, result.message);
    return null;
  }
  return result.value;
}

function validateTimestamp(errors, value, field) {
  if (typeof value !== "string" || !checkSafeString(value, { maxLength: 64, checkSensitive: false }).ok) {
    addError(errors, "INVALID_TIMESTAMP", field, "Must be a valid UTC ISO-8601 timestamp ending in Z");
    return null;
  }
  const match = TIMESTAMP_RE.exec(value);
  if (!match) {
    addError(errors, "INVALID_TIMESTAMP", field, "Must be a valid UTC ISO-8601 timestamp ending in Z");
    return null;
  }
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  const millisecond = Number((match[7] ?? "0").padEnd(3, "0"));
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second, millisecond));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    date.getUTCHours() !== hour ||
    date.getUTCMinutes() !== minute ||
    date.getUTCSeconds() !== second
  ) {
    addError(errors, "INVALID_TIMESTAMP", field, "Must be a valid UTC ISO-8601 timestamp ending in Z");
    return null;
  }
  return value;
}

function validateState(errors, value, field) {
  if (typeof value !== "string" || !STATE_SET.has(value)) {
    addError(errors, "INVALID_STATE", field, "Unsupported evidence state");
    return null;
  }
  return value;
}

function validateStringList(errors, value, field) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    addError(errors, "INVALID_TYPE", field, "Expected an array of strings");
    return [];
  }
  if (value.length > MAX_LIST_ITEMS) {
    addError(errors, "FIELD_TOO_LONG", field, `Must contain at most ${MAX_LIST_ITEMS} items`);
    return [];
  }
  return value
    .map((item, index) => validateSafeText(errors, item, `${field}[${index}]`, { maxLength: MAX_TEXT_LENGTH }))
    .filter((item) => item !== null);
}

function validateReferences(errors, value, context) {
  const { testedSha, repository, pullRequestNumber, workflowRunId, workflowRunAttempt } = context;
  if (value === undefined) {
    addError(errors, "MISSING_FIELD", "evidenceReferences", "Required field is missing");
    return [];
  }
  if (!Array.isArray(value)) {
    addError(errors, "INVALID_TYPE", "evidenceReferences", "Expected an array");
    return [];
  }
  if (value.length > MAX_REFERENCES) {
    addError(errors, "FIELD_TOO_LONG", "evidenceReferences", `Must contain at most ${MAX_REFERENCES} references`);
    return [];
  }
  const ids = new Set();
  const normalized = [];
  value.forEach((entry, index) => {
    const field = `evidenceReferences[${index}]`;
    if (!isPlainObject(entry)) {
      addError(errors, "INVALID_TYPE", field, "Expected an object");
      return;
    }
    checkUnknownKeys(errors, entry, ALLOWED_REFERENCE_SET, field);
    for (const required of ["id", "label", "reference", "commitSha"]) {
      if (!Object.prototype.hasOwnProperty.call(entry, required)) {
        addError(errors, "MISSING_FIELD", `${field}.${required}`, "Required field is missing");
      }
    }
    let id = null;
    if (typeof entry.id !== "string" || !REFERENCE_ID_RE.test(entry.id)) {
      addError(errors, "INVALID_REFERENCE_ID", `${field}.id`, "Reference id must match the safe identifier contract");
    } else {
      id = entry.id;
      if (ids.has(id)) addError(errors, "DUPLICATE_EVIDENCE_REFERENCE", `${field}.id`, "Reference id must be unique");
      ids.add(id);
    }
    const label = validateSafeText(errors, entry.label, `${field}.label`, { maxLength: MAX_SHORT_TEXT_LENGTH });
    const reference = validateSafeText(errors, entry.reference, `${field}.reference`, {
      maxLength: MAX_REFERENCE_TEXT_LENGTH,
    });
    const commitSha = validateSha(errors, entry.commitSha, `${field}.commitSha`);
    if (commitSha && testedSha && commitSha !== testedSha) {
      addError(errors, "REFERENCE_SHA_MISMATCH", `${field}.commitSha`, "Evidence reference commitSha must equal testedSha");
    }
    let link;
    let linkValid = true;
    if (entry.link !== undefined) {
      const linkResult = validateTrustedLink(entry.link, {
        repository,
        pullRequestNumber,
        testedSha,
        workflowRunId,
        workflowRunAttempt,
      });
      if (!linkResult.ok) {
        linkValid = false;
        for (const issue of linkResult.errors) {
          addError(errors, issue.code, `${field}.link`, issue.message);
        }
      } else {
        link = entry.link.kind === "report-path" ? { kind: "report-path", path: entry.link.path } : { kind: entry.link.kind };
      }
    }
    if (
      !Object.keys(entry).some((key) => !ALLOWED_REFERENCE_SET.has(key)) &&
      id &&
      label !== null &&
      reference !== null &&
      commitSha !== null &&
      linkValid &&
      (!testedSha || commitSha === testedSha)
    ) {
      normalized.push({ id, label, reference, commitSha, ...(link !== undefined ? { link } : {}) });
    }
  });
  return normalized;
}

function validateChecks(errors, value, { testedSha, referenceIds }) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    addError(errors, "INVALID_TYPE", "checks", "Expected an array");
    return [];
  }
  if (value.length > MAX_CHECKS) {
    addError(errors, "FIELD_TOO_LONG", "checks", `Must contain at most ${MAX_CHECKS} checks`);
    return [];
  }
  const seen = new Map();
  const normalized = [];
  value.forEach((entry, index) => {
    const field = `checks[${index}]`;
    if (!isPlainObject(entry)) {
      addError(errors, "INVALID_TYPE", field, "Expected an object");
      return;
    }
    const unknownKeys = Object.keys(entry).some((key) => !ALLOWED_CHECK_SET.has(key));
    checkUnknownKeys(errors, entry, ALLOWED_CHECK_SET, field);
    for (const required of ["id", "name", "category", "status"]) {
      if (!Object.prototype.hasOwnProperty.call(entry, required)) {
        addError(errors, "MISSING_FIELD", `${field}.${required}`, "Required field is missing");
      }
    }
    let id = null;
    let idValid = true;
    if (typeof entry.id !== "string" || !CHECK_ID_RE.test(entry.id)) {
      addError(errors, "INVALID_CHECK_ID", `${field}.id`, "Check id must match the safe lowercase identifier contract");
      idValid = false;
    } else {
      id = entry.id;
    }
    const name = validateSafeText(errors, entry.name, `${field}.name`, { maxLength: MAX_SHORT_TEXT_LENGTH });
    let category = null;
    if (typeof entry.category !== "string" || !CATEGORY_SET.has(entry.category)) {
      addError(errors, "INVALID_CATEGORY", `${field}.category`, "Unsupported check category");
    } else {
      category = entry.category;
    }
    const status = validateState(errors, entry.status, `${field}.status`);
    let details;
    let detailsValid = true;
    if (entry.details !== undefined) {
      details = validateSafeText(errors, entry.details, `${field}.details`, { maxLength: MAX_TEXT_LENGTH });
      detailsValid = details !== null;
    }
    let checkTestedSha;
    let testedShaValid = true;
    if (entry.testedSha !== undefined) {
      checkTestedSha = validateSha(errors, entry.testedSha, `${field}.testedSha`);
      testedShaValid = checkTestedSha !== null;
      if (checkTestedSha && testedSha && checkTestedSha !== testedSha) {
        addError(errors, "TESTED_SHA_MISMATCH", `${field}.testedSha`, "Check testedSha must equal the documented testedSha");
        testedShaValid = false;
      }
    }
    let evidenceRef;
    let evidenceRefValid = true;
    if (entry.evidenceRef !== undefined) {
      if (typeof entry.evidenceRef !== "string" || !REFERENCE_ID_RE.test(entry.evidenceRef)) {
        addError(errors, "INVALID_REFERENCE_ID", `${field}.evidenceRef`, "Evidence reference id is invalid");
        evidenceRefValid = false;
      } else if (!referenceIds.has(entry.evidenceRef)) {
        addError(errors, "UNKNOWN_EVIDENCE_REFERENCE", `${field}.evidenceRef`, "Evidence reference id is not declared");
        evidenceRefValid = false;
      } else {
        evidenceRef = entry.evidenceRef;
      }
    }
    const valid = !unknownKeys && idValid && name !== null && category !== null && status !== null && detailsValid && testedShaValid && evidenceRefValid;
    if (valid) {
      const check = {
        id,
        name,
        category,
        status,
        ...(details !== undefined ? { details } : {}),
        ...(checkTestedSha !== undefined ? { testedSha: checkTestedSha } : {}),
        ...(evidenceRef !== undefined ? { evidenceRef } : {}),
      };
      if (seen.has(id)) {
        if (seen.get(id) !== JSON.stringify(check)) {
          addError(errors, "CONFLICTING_EVIDENCE", `${field}.id`, "Duplicate check id contains conflicting evidence");
        } else {
          addError(errors, "DUPLICATE_CHECK_ID", `${field}.id`, "Check id must be unique");
        }
      } else {
        seen.set(id, JSON.stringify(check));
      }
      normalized.push(check);
    }
  });
  return normalized;
}

function validateMetrics(errors, value) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    addError(errors, "INVALID_TYPE", "metrics", "Expected an array");
    return [];
  }
  if (value.length > MAX_METRICS) {
    addError(errors, "FIELD_TOO_LONG", "metrics", `Must contain at most ${MAX_METRICS} metrics`);
    return [];
  }
  const normalized = [];
  value.forEach((entry, index) => {
    const field = `metrics[${index}]`;
    if (!isPlainObject(entry)) {
      addError(errors, "INVALID_TYPE", field, "Expected an object");
      return;
    }
    checkUnknownKeys(errors, entry, ALLOWED_METRIC_SET, field);
    for (const required of ["label", "value"]) {
      if (!Object.prototype.hasOwnProperty.call(entry, required)) {
        addError(errors, "MISSING_FIELD", `${field}.${required}`, "Required field is missing");
      }
    }
    const label = validateSafeText(errors, entry.label, `${field}.label`, { maxLength: MAX_SHORT_TEXT_LENGTH });
    let metricValue = null;
    if (typeof entry.value === "number") {
      if (!Number.isFinite(entry.value)) {
        addError(errors, "INVALID_TYPE", `${field}.value`, "Metric value must be finite");
      } else {
        metricValue = entry.value;
      }
    } else if (typeof entry.value === "string") {
      metricValue = validateSafeText(errors, entry.value, `${field}.value`, { maxLength: MAX_SHORT_TEXT_LENGTH });
    } else {
      addError(errors, "INVALID_TYPE", `${field}.value`, "Metric value must be a string or number");
    }
    if (!Object.keys(entry).some((key) => !ALLOWED_METRIC_SET.has(key)) && label !== null && metricValue !== null) {
      normalized.push({ label, value: metricValue });
    }
  });
  return normalized;
}

function validateReviewLifecycle(errors, value, { referenceIds }) {
  if (value === undefined) return undefined;
  if (!isPlainObject(value)) {
    addError(errors, "INVALID_TYPE", "reviewLifecycle", "Expected an object");
    return null;
  }
  const allowed = new Set(ALLOWED_REVIEW_LIFECYCLE_FIELDS);
  const unknown = Object.keys(value).some((key) => !allowed.has(key));
  checkUnknownKeys(errors, value, allowed, "reviewLifecycle");
  for (const field of ALLOWED_REVIEW_LIFECYCLE_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      addError(errors, "MISSING_FIELD", `reviewLifecycle.${field}`, "Required field is missing");
    }
  }
  const reviewerIdentity = validateSafeText(errors, value.reviewerIdentity, "reviewLifecycle.reviewerIdentity", {
    maxLength: MAX_SHORT_TEXT_LENGTH,
  });
  const reviewerModel = validateSafeText(errors, value.reviewerModel, "reviewLifecycle.reviewerModel", {
    maxLength: MAX_SHORT_TEXT_LENGTH,
  });
  let sourceReferenceId = null;
  if (typeof value.sourceReferenceId !== "string" || !REFERENCE_ID_RE.test(value.sourceReferenceId)) {
    addError(errors, "INVALID_REFERENCE_ID", "reviewLifecycle.sourceReferenceId", "Source report reference id is invalid");
  } else if (!referenceIds.has(value.sourceReferenceId)) {
    addError(errors, "UNKNOWN_EVIDENCE_REFERENCE", "reviewLifecycle.sourceReferenceId", "Source report reference id is not declared");
  } else {
    sourceReferenceId = value.sourceReferenceId;
  }

  let roundsValid = true;
  let normalizedRounds = [];
  if (!Array.isArray(value.rounds) || value.rounds.length === 0 || value.rounds.length > 20) {
    addError(errors, "INVALID_TYPE", "reviewLifecycle.rounds", "Rounds must be a non-empty array of at most 20 entries");
    roundsValid = false;
  } else {
    value.rounds.forEach((round, index) => {
      const field = `reviewLifecycle.rounds[${index}]`;
      if (!isPlainObject(round)) {
        addError(errors, "INVALID_TYPE", field, "Expected an object");
        roundsValid = false;
        return;
      }
      const roundAllowed = new Set(ALLOWED_REVIEW_ROUND_FIELDS);
      if (Object.keys(round).some((key) => !roundAllowed.has(key))) {
        addError(errors, "UNKNOWN_FIELD", field, "Unknown review round field is not allowed");
        roundsValid = false;
      }
      if (!Number.isInteger(round.round) || round.round !== index + 1) {
        addError(errors, "INVALID_REVIEW_ROUND", `${field}.round`, "Review rounds must be consecutively numbered from 1");
        roundsValid = false;
      }
      if (!REVIEW_VERDICT_SET.has(round.verdict)) {
        addError(errors, "INVALID_REVIEW_VERDICT", `${field}.verdict`, "Unsupported review verdict");
        roundsValid = false;
      }
      const findings = [];
      if (!Array.isArray(round.findings) || round.findings.length > 100) {
        addError(errors, "INVALID_TYPE", `${field}.findings`, "Findings must be an array of at most 100 entries");
        roundsValid = false;
      } else {
        round.findings.forEach((finding, findingIndex) => {
          const ffield = `${field}.findings[${findingIndex}]`;
          if (!isPlainObject(finding)) {
            addError(errors, "INVALID_TYPE", ffield, "Expected an object");
            roundsValid = false;
            return;
          }
          const findingAllowed = new Set(ALLOWED_REVIEW_FINDING_FIELDS);
          if (Object.keys(finding).some((key) => !findingAllowed.has(key))) {
            addError(errors, "UNKNOWN_FIELD", ffield, "Unknown review finding field is not allowed");
            roundsValid = false;
          }
          let id;
          if (finding.id !== undefined) {
            if (typeof finding.id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/.test(finding.id)) {
              addError(errors, "INVALID_FINDING_ID", `${ffield}.id`, "Finding id is invalid");
              roundsValid = false;
            } else {
              id = finding.id;
            }
          }
          if (!FINDING_SEVERITY_SET.has(finding.severity)) {
            addError(errors, "INVALID_FINDING_SEVERITY", `${ffield}.severity`, "Unsupported finding severity");
            roundsValid = false;
          }
          if (typeof finding.blocking !== "boolean") {
            addError(errors, "INVALID_TYPE", `${ffield}.blocking`, "Blocking must be a boolean");
            roundsValid = false;
          }
          if (!FINDING_STATUS_SET.has(finding.status)) {
            addError(errors, "INVALID_FINDING_STATUS", `${ffield}.status`, "Unsupported finding status");
            roundsValid = false;
          }
          const summary = validateSafeText(errors, finding.summary, `${ffield}.summary`, { maxLength: 2000 });
          if (summary === null) roundsValid = false;
          if (FINDING_SEVERITY_SET.has(finding.severity) && typeof finding.blocking === "boolean" && FINDING_STATUS_SET.has(finding.status) && summary !== null) {
            findings.push({
              ...(id !== undefined ? { id } : {}),
              severity: finding.severity,
              blocking: finding.blocking,
              summary,
              status: finding.status,
            });
          }
        });
      }
      if (Number.isInteger(round.round) && REVIEW_VERDICT_SET.has(round.verdict)) {
        normalizedRounds.push({ round: round.round, verdict: round.verdict, findings });
      }
    });
  }

  let correctionRounds = null;
  if (!Number.isInteger(value.correctionRounds) || value.correctionRounds < 0 || value.correctionRounds > 20) {
    addError(errors, "INVALID_CORRECTION_ROUNDS", "reviewLifecycle.correctionRounds", "Correction rounds must be an integer from 0 to 20");
    roundsValid = false;
  } else if (Array.isArray(value.rounds) && value.correctionRounds > value.rounds.length - 1) {
    addError(errors, "INVALID_CORRECTION_ROUNDS", "reviewLifecycle.correctionRounds", "Correction rounds cannot exceed review rounds minus one");
    roundsValid = false;
  } else {
    correctionRounds = value.correctionRounds;
  }

  if (!REVIEW_VERDICT_SET.has(value.finalResult)) {
    addError(errors, "INVALID_REVIEW_VERDICT", "reviewLifecycle.finalResult", "Unsupported final review result");
    roundsValid = false;
  } else if (Array.isArray(value.rounds) && value.rounds.length > 0) {
    const last = value.rounds[value.rounds.length - 1];
    if (isPlainObject(last) && REVIEW_VERDICT_SET.has(last.verdict) && value.finalResult !== last.verdict) {
      addError(errors, "FINAL_REVIEW_RESULT_CONFLICT", "reviewLifecycle.finalResult", "Final result must match the latest review round; historical rounds remain preserved");
      roundsValid = false;
    }
  }

  const residualRisks = validateStringList(errors, value.residualRisks, "reviewLifecycle.residualRisks");
  if (value.residualRisks === undefined) {
    addError(errors, "MISSING_FIELD", "reviewLifecycle.residualRisks", "Required field is missing");
  }
  let ownerDecision = null;
  if (!OWNER_AUTHORIZATION_SET.has(value.ownerDecision)) {
    addError(errors, "INVALID_OWNER_AUTHORIZATION", "reviewLifecycle.ownerDecision", "Unsupported owner decision");
  } else {
    ownerDecision = value.ownerDecision;
  }

  if (
    unknown ||
    reviewerIdentity === null ||
    reviewerModel === null ||
    sourceReferenceId === null ||
    !roundsValid ||
    correctionRounds === null ||
    !REVIEW_VERDICT_SET.has(value.finalResult) ||
    ownerDecision === null
  ) {
    return null;
  }
  return {
    reviewerIdentity,
    reviewerModel,
    sourceReferenceId,
    rounds: normalizedRounds,
    correctionRounds,
    finalResult: value.finalResult,
    residualRisks,
    ownerDecision,
  };
}


const ATTESTATION_FIELD_ALLOWED = Object.freeze({
  evidenceOrigin: new Set(["SELF_REPORTED", "PLATFORM_REPORTED", "SYNTHETIC", "MISSING"]),
  qa: new Set(["SELF_REPORTED", "PLATFORM_REPORTED", "INDEPENDENTLY_VERIFIED", "SYNTHETIC", "MISSING"]),
  security: new Set(["SELF_REPORTED", "PLATFORM_REPORTED", "INDEPENDENTLY_VERIFIED", "SYNTHETIC", "MISSING"]),
  platformWorkflow: new Set(["SELF_REPORTED", "PLATFORM_REPORTED", "SYNTHETIC", "MISSING"]),
  independentReview: new Set(["SELF_REPORTED", "REVIEWER_REPORTED", "INDEPENDENTLY_VERIFIED", "SYNTHETIC", "MISSING"]),
  ownerApproval: new Set(["SELF_REPORTED", "OWNER_AUTHORIZED", "SYNTHETIC", "MISSING"]),
});
const PILOT_ARTIFACT_NAME_RE = /^jm-pilot-[a-z0-9][a-z0-9-]{0,60}[a-z0-9]$/;

function validateAttestations(errors, value, context) {
  if (value === undefined) return undefined;
  if (!isPlainObject(value)) {
    addError(errors, "INVALID_TYPE", "attestations", "Expected an object");
    return null;
  }
  const allowed = new Set(ALLOWED_ATTESTATION_FIELDS);
  let unknown = false;
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      unknown = true;
      addError(errors, "UNKNOWN_FIELD", "attestations", "Unknown attestation field is not allowed");
    }
  }
  const normalized = {};
  let valid = !unknown;
  for (const field of ALLOWED_ATTESTATION_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(value, field)) {
      addError(errors, "MISSING_FIELD", `attestations.${field}`, "Required attestation field is missing");
      valid = false;
      continue;
    }
    const candidate = value[field];
    if (typeof candidate !== "string" || !ATTESTATION_SET.has(candidate) || !ATTESTATION_FIELD_ALLOWED[field].has(candidate)) {
      addError(errors, "INVALID_ATTESTATION", `attestations.${field}`, "Unsupported attestation class for this field");
      valid = false;
      continue;
    }
    normalized[field] = candidate;
  }
  if (!valid) return null;

  if (
    normalized.platformWorkflow === "PLATFORM_REPORTED" &&
    !(context.evidenceSource === "github-actions" && context.workflowRunId && context.workflowRunAttempt)
  ) {
    addError(
      errors,
      "PLATFORM_ATTESTATION_WITHOUT_PROVENANCE",
      "attestations.platformWorkflow",
      "PLATFORM_REPORTED requires github-actions evidence with workflow run id and attempt"
    );
    valid = false;
  }
  if (normalized.evidenceOrigin === "SELF_REPORTED") {
    for (const field of ["qa", "security", "independentReview"]) {
      if (normalized[field] === "INDEPENDENTLY_VERIFIED") {
        addError(
          errors,
          "SELF_REPORTED_CANNOT_SELF_VERIFY",
          `attestations.${field}`,
          "PR-authored or self-reported evidence cannot establish independent verification by itself"
        );
        valid = false;
      }
    }
  }
  if (normalized.evidenceOrigin === "SYNTHETIC") {
    for (const field of ALLOWED_ATTESTATION_FIELDS) {
      if (field === "evidenceOrigin") continue;
      if (!["SYNTHETIC", "MISSING"].includes(normalized[field])) {
        addError(
          errors,
          "SYNTHETIC_ATTESTATION_CONFLICT",
          `attestations.${field}`,
          "Synthetic evidence cannot claim real product acceptance, platform verification or owner release authorization"
        );
        valid = false;
      }
    }
  }
  if (normalized.ownerApproval === "OWNER_AUTHORIZED" && context.ownerAuthorization !== "APPROVED") {
    addError(
      errors,
      "OWNER_AUTHORIZATION_CONFLICT",
      "attestations.ownerApproval",
      "OWNER_AUTHORIZED requires top-level ownerAuthorization APPROVED; workflow success does not imply owner approval"
    );
    valid = false;
  }
  if (normalized.independentReview === "REVIEWER_REPORTED" && !context.reviewLifecycle) {
    addError(
      errors,
      "REVIEWER_ATTESTATION_WITHOUT_LIFECYCLE",
      "attestations.independentReview",
      "REVIEWER_REPORTED requires a review lifecycle source reference"
    );
    valid = false;
  }
  if (normalized.independentReview === "INDEPENDENTLY_VERIFIED") {
    if (
      !context.reviewLifecycle ||
      !["PASS", "PASS_WITH_NOTES"].includes(context.reviewLifecycle.finalResult) ||
      ["SELF_REPORTED", "SYNTHETIC"].includes(normalized.evidenceOrigin)
    ) {
      addError(
        errors,
        "REVIEWER_ATTESTATION_INVALID",
        "attestations.independentReview",
        "INDEPENDENTLY_VERIFIED requires an independent review lifecycle and non-self-reported/non-synthetic origin"
      );
      valid = false;
    }
  }
  return valid ? normalized : null;
}

export function validateEvidence(input) {
  const errors = [];
  if (!isPlainObject(input)) {
    addError(errors, "INVALID_INPUT", "$", "Evidence input must be a JSON object");
    return { ok: false, errors, value: null };
  }
  if (!Object.prototype.hasOwnProperty.call(input, "schemaVersion")) {
    addError(errors, "MISSING_FIELD", "schemaVersion", "Required field is missing");
    return { ok: false, errors, value: null };
  }
  if (input.schemaVersion !== EVIDENCE_SCHEMA_VERSION) {
    addError(errors, "UNSUPPORTED_SCHEMA_VERSION", "schemaVersion", "Only evidence schemaVersion 1 is supported");
    return { ok: false, errors, value: null };
  }

  checkUnknownKeys(errors, input, ALLOWED_TOP_SET, "$");
  for (const field of REQUIRED_TOP_LEVEL) {
    if (!Object.prototype.hasOwnProperty.call(input, field)) {
      addError(errors, "MISSING_FIELD", field, "Required field is missing");
    }
  }

  const taskId = validateSafeText(errors, input.taskId, "taskId", { maxLength: 64 });
  if (typeof input.taskId === "string" && input.taskId.length <= 64 && !TASK_ID_RE.test(input.taskId) && taskId !== null) {
    addError(errors, "INVALID_TASK_ID", "taskId", "Task id must match the safe identifier contract");
  }
  const repository = validateSafeText(errors, input.repository, "repository", {
    maxLength: 140,
    checkSensitive: false,
  });
  if (typeof input.repository === "string" && repository !== null && !REPOSITORY_RE.test(input.repository)) {
    addError(errors, "INVALID_REPOSITORY", "repository", "Repository must use OWNER/REPO form");
  }
  let pullRequestNumber = null;
  if (!Number.isInteger(input.pullRequestNumber) || input.pullRequestNumber < 0) {
    addError(errors, "INVALID_PR_NUMBER", "pullRequestNumber", "Pull request number must be a non-negative integer");
  } else {
    pullRequestNumber = input.pullRequestNumber;
  }
  const baseSha = validateSha(errors, input.baseSha, "baseSha");
  const headSha = validateSha(errors, input.headSha, "headSha");
  const testedSha = validateSha(errors, input.testedSha, "testedSha");

  let evidenceSource = null;
  if (typeof input.evidenceSource !== "string" || !EVIDENCE_SOURCE_SET.has(input.evidenceSource)) {
    addError(errors, "INVALID_EVIDENCE_SOURCE", "evidenceSource", "Unsupported evidence source");
  } else {
    evidenceSource = input.evidenceSource;
  }
  if (pullRequestNumber === 0 && evidenceSource !== "local-synthetic") {
    addError(errors, "INVALID_PR_NUMBER", "pullRequestNumber", "PR number 0 is reserved for local-synthetic evidence only");
  }

  let workflowRunId;
  if (input.workflowRunId !== undefined) {
    const candidate = typeof input.workflowRunId === "number" ? String(input.workflowRunId) : input.workflowRunId;
    if (typeof candidate !== "string" || !/^[1-9][0-9]{0,19}$/.test(candidate)) {
      addError(errors, "INVALID_WORKFLOW_RUN_ID", "workflowRunId", "Workflow run id must be a positive numeric identifier");
    } else {
      workflowRunId = candidate;
    }
  }
  let workflowRunAttempt;
  if (input.workflowRunAttempt !== undefined) {
    if (!Number.isInteger(input.workflowRunAttempt) || input.workflowRunAttempt < 1 || input.workflowRunAttempt > 100) {
      addError(errors, "INVALID_WORKFLOW_RUN_ATTEMPT", "workflowRunAttempt", "Workflow run attempt must be an integer from 1 to 100");
    } else {
      workflowRunAttempt = input.workflowRunAttempt;
    }
  }
  if (evidenceSource === "github-actions") {
    if (!Object.prototype.hasOwnProperty.call(input, "workflowRunId")) {
      addError(errors, "MISSING_FIELD", "workflowRunId", "Required when evidenceSource is github-actions");
    }
    if (!Object.prototype.hasOwnProperty.call(input, "workflowRunAttempt")) {
      addError(errors, "MISSING_FIELD", "workflowRunAttempt", "Required when evidenceSource is github-actions");
    }
  }

  const evidenceTimestamp = validateTimestamp(errors, input.evidenceTimestamp, "evidenceTimestamp");

  let artifactProfile = null;
  if (typeof input.artifactProfile !== "string" || !Object.prototype.hasOwnProperty.call(PROFILE_CONTRACTS, input.artifactProfile)) {
    addError(errors, "INVALID_ARTIFACT_PROFILE", "artifactProfile", "Unsupported artifact profile");
  } else {
    artifactProfile = input.artifactProfile;
  }

  const evidenceReferences = validateReferences(errors, input.evidenceReferences, {
    testedSha,
    repository: repository ?? input.repository,
    pullRequestNumber,
    workflowRunId,
    workflowRunAttempt,
  });
  const referenceIds = new Set(evidenceReferences.map((entry) => entry.id));

  const verificationStatus = validateState(errors, input.verificationStatus, "verificationStatus");
  const engineeringStatus = validateState(errors, input.engineeringStatus, "engineeringStatus");
  const qaResult = validateState(errors, input.qaResult, "qaResult");
  const securityStatus = validateState(errors, input.securityStatus, "securityStatus");
  const publicationStatus = validateState(errors, input.publicationStatus, "publicationStatus");
  let ownerAuthorization = null;
  if (typeof input.ownerAuthorization !== "string" || !OWNER_AUTHORIZATION_SET.has(input.ownerAuthorization)) {
    addError(errors, "INVALID_OWNER_AUTHORIZATION", "ownerAuthorization", "Unsupported owner authorization value");
  } else {
    ownerAuthorization = input.ownerAuthorization;
  }

  const did = validateStringList(errors, input.did, "did");
  const done = validateStringList(errors, input.done, "done");
  const open = validateStringList(errors, input.open, "open");
  const blocked = validateStringList(errors, input.blocked, "blocked");
  const checks = validateChecks(errors, input.checks, { testedSha, referenceIds });
  const metrics = validateMetrics(errors, input.metrics);
  const reviewLifecycle = validateReviewLifecycle(errors, input.reviewLifecycle, { referenceIds });
  const attestations = validateAttestations(errors, input.attestations, {
    evidenceSource,
    workflowRunId,
    workflowRunAttempt,
    ownerAuthorization,
    reviewLifecycle,
  });
  let artifactName;
  if (input.artifactName !== undefined) {
    const allowedPilotName = artifactProfile ? PILOT_ARTIFACT_NAMES[artifactProfile] : undefined;
    let nameValid = true;
    if (typeof input.artifactName !== "string" || !PILOT_ARTIFACT_NAME_RE.test(input.artifactName)) {
      addError(
        errors,
        "INVALID_ARTIFACT_NAME",
        "artifactName",
        "Custom artifact names are restricted to exact allowlisted jm-pilot-* names"
      );
      nameValid = false;
    } else if (!Object.values(PILOT_ARTIFACT_NAMES).includes(input.artifactName)) {
      addError(
        errors,
        "INVALID_ARTIFACT_NAME",
        "artifactName",
        "Artifact name is not one of the authorized pilot artifact names"
      );
      nameValid = false;
    } else if (!allowedPilotName || input.artifactName !== allowedPilotName) {
      addError(
        errors,
        "PILOT_ARTIFACT_PROFILE_MISMATCH",
        "artifactName",
        "Pilot artifact name must match the authorized profile mapping"
      );
      nameValid = false;
    }
    if (!attestations || attestations.evidenceOrigin !== "SYNTHETIC") {
      addError(
        errors,
        "PILOT_ARTIFACT_NAME_REQUIRES_SYNTHETIC",
        "artifactName",
        "Dedicated pilot artifact names require SYNTHETIC attestation origin"
      );
      nameValid = false;
    }
    if (nameValid) artifactName = input.artifactName;
  }
  if (attestations && attestations.evidenceOrigin === "SYNTHETIC") {
    for (const [field, value] of [
      ["verificationStatus", verificationStatus],
      ["engineeringStatus", engineeringStatus],
      ["qaResult", qaResult],
      ["securityStatus", securityStatus],
      ["publicationStatus", publicationStatus],
    ]) {
      if (value === "PASS") {
        addError(
          errors,
          "SYNTHETIC_STATUS_CONFLICT",
          field,
          "Synthetic evidence cannot claim PASS product acceptance or publication"
        );
      }
    }
    if (checks.some((check) => check.status === "PASS")) {
      addError(
        errors,
        "SYNTHETIC_STATUS_CONFLICT",
        "checks",
        "Synthetic evidence cannot include PASS product checks"
      );
    }
    if (!["PENDING", "NOT_APPLICABLE", "NOT_REQUIRED"].includes(ownerAuthorization)) {
      addError(
        errors,
        "SYNTHETIC_OWNER_AUTHORIZATION_CONFLICT",
        "ownerAuthorization",
        "Synthetic evidence cannot claim APPROVED/REJECTED/BLOCKED product or release authorization"
      );
    }
    if (reviewLifecycle) {
      if (["PASS", "PASS_WITH_NOTES"].includes(reviewLifecycle.finalResult)) {
        addError(
          errors,
          "SYNTHETIC_ACCEPTANCE_CONFLICT",
          "reviewLifecycle.finalResult",
          "Synthetic evidence cannot claim successful product review acceptance"
        );
      }
      if (reviewLifecycle.ownerDecision === "APPROVED") {
        addError(
          errors,
          "SYNTHETIC_OWNER_AUTHORIZATION_CONFLICT",
          "reviewLifecycle.ownerDecision",
          "Synthetic evidence cannot claim approved owner decision"
        );
      }
    }
  }

  if (artifactProfile && !PROFILE_CONTRACTS[artifactProfile].complete) {
    const supportedCategories = new Set(PROFILE_CONTRACTS[artifactProfile].categories);
    checks.forEach((check, index) => {
      if (!supportedCategories.has(check.category) && !["PASS", "NOT_APPLICABLE"].includes(check.status)) {
        addError(
          errors,
          "UNSUPPORTED_PROFILE_CHECK",
          `checks[${index}].category`,
          "Non-pass evidence in an unsupported category cannot be hidden by a profile contract"
        );
      }
    });
  }

  const isStale = Boolean(headSha && testedSha && testedSha !== headSha);
  if (isStale) {
    if (verificationStatus && verificationStatus !== "STALE") {
      addError(
        errors,
        "STALE_EVIDENCE_REQUIRES_STALE_STATUS",
        "verificationStatus",
        "When testedSha differs from headSha, verificationStatus must be STALE"
      );
    }
    for (const [field, value] of [
      ["engineeringStatus", engineeringStatus],
      ["qaResult", qaResult],
      ["securityStatus", securityStatus],
      ["publicationStatus", publicationStatus],
    ]) {
      if (value === "PASS") {
        addError(errors, "STALE_EVIDENCE_CANNOT_PASS", field, "PASS is not allowed when testedSha differs from headSha");
      }
    }
    if (checks.some((check) => check.status === "PASS")) {
      addError(errors, "STALE_EVIDENCE_CANNOT_PASS", "checks", "PASS checks are not allowed when testedSha differs from headSha");
    }
  }

  const passDimensions = [
    ["verificationStatus", verificationStatus],
    ["engineeringStatus", engineeringStatus],
    ["qaResult", qaResult],
    ["securityStatus", securityStatus],
  ].filter(([, value]) => value === "PASS");

  if (passDimensions.length > 0) {
    if (verificationStatus !== "PASS") {
      addError(
        errors,
        "PASS_DIMENSION_REQUIRES_PASS_VERIFICATION",
        "verificationStatus",
        "Any PASS dimension requires verificationStatus PASS"
      );
    }
    if (evidenceReferences.length === 0) {
      addError(errors, "MISSING_EVIDENCE_FOR_PASS", "evidenceReferences", "PASS requires at least one evidence reference");
    }
    if (!checks.some((check) => check.status === "PASS")) {
      addError(
        errors,
        "MISSING_EVIDENCE_FOR_PASS",
        "checks",
        "PASS requires at least one PASS evidence check; narrative text is not sufficient evidence"
      );
    }
    if (checks.some((check) => ["FAIL", "BLOCKED", "STALE", "PARTIAL"].includes(check.status))) {
      addError(errors, "CONFLICTING_EVIDENCE", "checks", "PASS conflicts with a failing, blocked, stale or partial check");
    }
    if (checks.some((check) => ["NOT_RUN", "NO_DATA", "ACCESS_BLOCKED", "SKIPPED"].includes(check.status))) {
      addError(
        errors,
        "MISSING_EVIDENCE_FOR_PASS",
        "checks",
        "PASS cannot be inferred from missing, skipped or blocked evidence"
      );
    }
    for (const [field, category] of [
      ["engineeringStatus", "engineering"],
      ["qaResult", "quality"],
      ["securityStatus", "security"],
    ]) {
      const value = { engineeringStatus, qaResult, securityStatus }[field];
      if (value === "PASS" && !checks.some((check) => check.category === category && check.status === "PASS")) {
        addError(
          errors,
          "MISSING_EVIDENCE_FOR_PASS",
          field,
          `PASS requires at least one PASS check in category ${category}`
        );
      }
    }
    if (verificationStatus === "PASS") {
      for (const [field, value] of [
        ["engineeringStatus", engineeringStatus],
        ["qaResult", qaResult],
        ["securityStatus", securityStatus],
      ]) {
        if (!["PASS", "NOT_APPLICABLE"].includes(value)) {
          addError(
            errors,
            "CONFLICTING_EVIDENCE",
            field,
            "Verification PASS requires each status dimension to be PASS or NOT_APPLICABLE"
          );
        }
      }
    }
  }

  if (errors.length > 0) return { ok: false, errors, value: null };

  const normalized = {
    schemaVersion: EVIDENCE_SCHEMA_VERSION,
    taskId,
    repository,
    pullRequestNumber,
    baseSha,
    headSha,
    testedSha,
    evidenceSource,
    ...(workflowRunId !== undefined ? { workflowRunId } : {}),
    ...(workflowRunAttempt !== undefined ? { workflowRunAttempt } : {}),
    evidenceTimestamp,
    artifactProfile,
    evidenceReferences,
    verificationStatus,
    engineeringStatus,
    qaResult,
    securityStatus,
    publicationStatus,
    ownerAuthorization,
    did,
    done,
    open,
    blocked,
    checks,
    metrics,
    ...(reviewLifecycle ? { reviewLifecycle } : {}),
    ...(attestations ? { attestations } : {}),
    ...(artifactName ? { artifactName } : {}),
  };
  return { ok: true, errors: [], value: normalized };
}

export function assertValidEvidence(input) {
  const result = validateEvidence(input);
  if (!result.ok) throw new EvidenceValidationError(result.errors);
  return result.value;
}
