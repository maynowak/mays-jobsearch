import type { CareerResearchFindingV1, CareerResearchReferenceV1 } from "./knowledge";

export const RESEARCH_FORMAT = "mays.research" as const;
export const RESEARCH_SCHEMA_VERSION = 1 as const;
export const RESEARCH_MAX_BYTES = 256 * 1024;
export const RESEARCH_MAX_ITEMS = 500;
export const RESEARCH_MAX_DEPTH = 8;

export type ResearchPublicationType = "journal" | "preprint" | "report" | "standard" | "other";
export type ResearchSourceStatus = "verified" | "unverified" | "synthetic" | "unknown";
export type ResearchEvidenceStatus = "strong" | "moderate" | "weak" | "unknown";
export type ResearchReviewStatus = "pending_user_review" | "accepted" | "rejected" | "superseded";
export type ResearchRecommendationStatus = "proposed" | "accepted" | "rejected";

export interface ResearchReferenceV1 {
  id: string;
  title: string;
  authors: string[];
  year?: number;
  publicationType: ResearchPublicationType;
  doi?: string;
  url?: string;
  retrievedAt?: string;
  sourceStatus: ResearchSourceStatus;
  evidenceStatus: ResearchEvidenceStatus;
  limitations: string;
  synthetic: boolean;
  provenanceSourceId: string;
}

export interface ResearchStudyResultV1 {
  id: string;
  statement: string;
  referenceIds: string[];
  evidenceStatus: ResearchEvidenceStatus;
  uncertainty: string;
  limitations: string;
  synthetic: boolean;
}

export interface ResearchInterpretationV1 {
  id: string;
  statement: string;
  referenceIds: string[];
  uncertainty: string;
  limitations: string;
  synthetic: boolean;
}

export interface ResearchRecommendationV1 {
  id: string;
  statement: string;
  referenceIds: string[];
  status: ResearchRecommendationStatus;
  synthetic: boolean;
}

export interface ResearchContractV1 {
  format: typeof RESEARCH_FORMAT;
  schemaVersion: typeof RESEARCH_SCHEMA_VERSION;
  kind: "research-draft" | "research";
  title: string;
  asOf: string;
  references: ResearchReferenceV1[];
  studyResults: ResearchStudyResultV1[];
  interpretations: ResearchInterpretationV1[];
  recommendations: ResearchRecommendationV1[];
  reviewStatus: ResearchReviewStatus;
  extensions?: Record<string, unknown>;
}

export interface ResearchIssue {
  code: string;
  message: string;
}

export class ResearchImportError extends Error {
  readonly issues: ResearchIssue[];
  constructor(message: string, issues: ResearchIssue[] = []) {
    super(message);
    this.name = "ResearchImportError";
    this.issues = issues;
  }
}

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{1,120}$/;
const DOI_RE = /^10\.\d{4,9}\/\S+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PUBLICATION_TYPES = ["journal", "preprint", "report", "standard", "other"];
const SOURCE_STATUSES = ["verified", "unverified", "synthetic", "unknown"];
const EVIDENCE_STATUSES = ["strong", "moderate", "weak", "unknown"];
const REVIEW_STATUSES = ["pending_user_review", "accepted", "rejected", "superseded"];

function text(value: unknown, max = 4000): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error("invalid text");
  return value;
}

function id(value: unknown, label: string): string {
  if (typeof value !== "string" || !ID_RE.test(value)) throw new Error(`invalid ${label} id`);
  return value;
}

function references(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error(`${label} requires at least one reference`);
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== "string" || !ID_RE.test(entry)) throw new Error(`${label} has invalid reference id`);
    if (seen.has(entry)) throw new Error(`${label} has duplicate reference id`);
    seen.add(entry);
  }
  return [...seen];
}

function validUrl(value: unknown): boolean {
  if (typeof value !== "string" || value.length > 2048 || /[\s\x00-\x1f\x7f]/.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0 && !url.username && !url.password;
  } catch {
    return false;
  }
}

const SENSITIVE_URL_PARAMS = new Set([
  "token", "access_token", "access-token", "auth_token", "auth-token", "private_token", "id_token", "refresh_token",
  "api_key", "api-key", "apikey", "key", "secret", "client_secret", "password", "auth", "sig", "signature",
  "expires", "exp", "x-amz-signature", "x-amz-credential", "x-amz-security-token", "x-amz-date", "x-amz-expires",
  "x-goog-signature", "x-goog-credential", "awssaccesskeyid", "awsaccesskeyid", "code", "session", "sessionid", "jwt",
]);

export function sanitizeResearchUrl(value: string): string | null {
  if (!validUrl(value)) return null;
  const url = new URL(value);
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (SENSITIVE_URL_PARAMS.has(key.toLowerCase())) url.searchParams.delete(key);
  }
  return url.toString();
}

function validDate(value: unknown): boolean {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function bytes(value: string): number {
  return new TextEncoder().encode(value).length;
}

function depth(value: unknown, level = 0): number {
  if (level > RESEARCH_MAX_DEPTH) return level;
  if (value === null || typeof value !== "object") return level;
  const values = Array.isArray(value) ? value : Object.values(value as Record<string, unknown>);
  return values.reduce((max, entry) => Math.max(max, depth(entry, level + 1)), level);
}

function count(contract: ResearchContractV1): number {
  return contract.references.length + contract.studyResults.length +
    contract.interpretations.length + contract.recommendations.length;
}

function allCollections(contract: ResearchContractV1): boolean {
  return Array.isArray(contract.references) && Array.isArray(contract.studyResults) &&
    Array.isArray(contract.interpretations) && Array.isArray(contract.recommendations);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function entryObject(value: unknown): boolean {
  return isRecord(value) && typeof value.id === "string";
}

function shapeIssues(contract: ResearchContractV1): ResearchIssue[] {
  if (typeof contract !== "object" || contract === null) {
    return [{ code: "envelope", message: "Research-Vertrag muss ein JSON-Objekt sein." }];
  }
  const issues: ResearchIssue[] = [];
  if (contract.format !== RESEARCH_FORMAT) issues.push({ code: "format", message: "Format muss mays.research sein." });
  if (contract.schemaVersion !== RESEARCH_SCHEMA_VERSION) issues.push({ code: "schemaVersion", message: "Unbekannte Schema-Version." });
  for (const [name, value] of [
    ["references", contract.references],
    ["studyResults", contract.studyResults],
    ["interpretations", contract.interpretations],
    ["recommendations", contract.recommendations],
  ] as Array<[string, unknown]>) {
    if (!Array.isArray(value)) issues.push({ code: "structure", message: `${name} muss ein Array sein.` });
    else if (value.some((entry) => !entryObject(entry))) {
      issues.push({ code: "structure", message: `${name} enthält null oder nicht-objektförmige Einträge.` });
    }
  }
  if (allCollections(contract) && count(contract) > RESEARCH_MAX_ITEMS) {
    issues.push({ code: "size", message: `Zu viele Einträge (> ${RESEARCH_MAX_ITEMS}).` });
  }
  if (depth(contract) > RESEARCH_MAX_DEPTH) issues.push({ code: "depth", message: `Verschachtelung zu tief (> ${RESEARCH_MAX_DEPTH}).` });
  return issues;
}

export function createResearchContract(input: { title: string; asOf?: string }): ResearchContractV1 {
  return {
    format: RESEARCH_FORMAT,
    schemaVersion: RESEARCH_SCHEMA_VERSION,
    kind: "research-draft",
    title: text(input.title, 500),
    asOf: input.asOf ?? new Date().toISOString().slice(0, 10),
    references: [],
    studyResults: [],
    interpretations: [],
    recommendations: [],
    reviewStatus: "pending_user_review",
    extensions: {},
  };
}

export function validateResearchContract(contract: ResearchContractV1): string[] {
  const errors: string[] = [];
  if (typeof contract !== "object" || contract === null) {
    return ["invalid envelope: contract must be an object"];
  }
  if (!allCollections(contract)) {
    return ["invalid collections: references, studyResults, interpretations and recommendations must be arrays"];
  }
  if (
    contract.references.some((entry) => !entryObject(entry)) ||
    contract.studyResults.some((entry) => !entryObject(entry)) ||
    contract.interpretations.some((entry) => !entryObject(entry)) ||
    contract.recommendations.some((entry) => !entryObject(entry))
  ) {
    return ["invalid entries: collections must contain non-null objects with an id"];
  }
  try {
    if (contract.format !== RESEARCH_FORMAT) errors.push("invalid format");
    if (contract.schemaVersion !== RESEARCH_SCHEMA_VERSION) errors.push("unsupported schemaVersion");
    if (!["research-draft", "research"].includes(contract.kind)) errors.push("invalid kind");
    text(contract.title, 500);
    if (!validDate(contract.asOf)) errors.push("invalid asOf");
    if (!REVIEW_STATUSES.includes(contract.reviewStatus)) errors.push("invalid reviewStatus");
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "invalid envelope");
  }

  const knownReferences = new Set<string>();
  for (const reference of contract.references) {
    try {
      id(reference.id, "reference");
      if (knownReferences.has(reference.id)) errors.push(`duplicate reference id: ${reference.id}`);
      knownReferences.add(reference.id);
      text(reference.title, 1000);
      if (!Array.isArray(reference.authors) || reference.authors.some((author) => typeof author !== "string")) {
        errors.push(`reference ${reference.id} authors must be strings`);
      } else if (reference.authors.length > 50 || reference.authors.some((author) => author.length > 200)) {
        errors.push(`reference ${reference.id} authors exceed limits`);
      }
      if (!PUBLICATION_TYPES.includes(reference.publicationType)) errors.push(`reference ${reference.id} invalid publicationType`);
      if (!SOURCE_STATUSES.includes(reference.sourceStatus)) errors.push(`reference ${reference.id} invalid sourceStatus`);
      if (!EVIDENCE_STATUSES.includes(reference.evidenceStatus)) errors.push(`reference ${reference.id} invalid evidenceStatus`);
      text(reference.limitations, 4000);
      id(reference.provenanceSourceId, "provenance source");
      if (typeof reference.synthetic !== "boolean") errors.push(`reference ${reference.id} synthetic flag required`);
      if ((reference.sourceStatus === "synthetic") !== reference.synthetic) {
        errors.push(`reference ${reference.id} synthetic flag and sourceStatus disagree`);
      }
      if (reference.doi !== undefined && (typeof reference.doi !== "string" || !DOI_RE.test(reference.doi))) {
        errors.push(`reference ${reference.id} invalid DOI`);
      }
      if (reference.url !== undefined && !validUrl(reference.url)) {
        errors.push(`reference ${reference.id} unsafe URL`);
      }
      if (reference.year !== undefined) {
        const max = new Date().getUTCFullYear() + 1;
        if (!Number.isInteger(reference.year) || reference.year < 1900 || reference.year > max) {
          errors.push(`reference ${reference.id} invalid year`);
        }
      }
      if (reference.retrievedAt !== undefined && !validDate(reference.retrievedAt)) {
        errors.push(`reference ${reference.id} invalid retrievedAt`);
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid reference");
    }
  }

  const checkReferences = (value: unknown, label: string): void => {
    try {
      for (const referenceId of references(value, label)) {
        if (!knownReferences.has(referenceId)) errors.push(`${label} references unknown reference ${referenceId}`);
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `invalid ${label}`);
    }
  };
  const syntheticReferences = new Set(
    contract.references.filter((reference) => reference.synthetic).map((reference) => reference.id),
  );
  const checkSyntheticProvenance = (referenceIds: string[], synthetic: boolean, label: string): void => {
    if (!synthetic && referenceIds.some((referenceId) => syntheticReferences.has(referenceId))) {
      errors.push(`${label} is non-synthetic but cites a synthetic reference`);
    }
  };

  const studyIds = new Set<string>();
  for (const result of contract.studyResults) {
    try {
      id(result.id, "study result");
      if (studyIds.has(result.id)) errors.push(`duplicate study result id: ${result.id}`);
      studyIds.add(result.id);
      text(result.statement, 5000);
      checkReferences(result.referenceIds, `study result ${result.id}`);
      checkSyntheticProvenance(result.referenceIds, result.synthetic, `study result ${result.id}`);
      if (!EVIDENCE_STATUSES.includes(result.evidenceStatus)) errors.push(`study result ${result.id} invalid evidenceStatus`);
      text(result.uncertainty, 2000);
      text(result.limitations, 4000);
      if (typeof result.synthetic !== "boolean") errors.push(`study result ${result.id} synthetic flag required`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid study result");
    }
  }

  const interpretationIds = new Set<string>();
  for (const interpretation of contract.interpretations) {
    try {
      id(interpretation.id, "interpretation");
      if (interpretationIds.has(interpretation.id)) errors.push(`duplicate interpretation id: ${interpretation.id}`);
      interpretationIds.add(interpretation.id);
      text(interpretation.statement, 5000);
      checkReferences(interpretation.referenceIds, `interpretation ${interpretation.id}`);
      checkSyntheticProvenance(interpretation.referenceIds, interpretation.synthetic, `interpretation ${interpretation.id}`);
      text(interpretation.uncertainty, 2000);
      text(interpretation.limitations, 4000);
      if (typeof interpretation.synthetic !== "boolean") errors.push(`interpretation ${interpretation.id} synthetic flag required`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid interpretation");
    }
  }

  const recommendationIds = new Set<string>();
  for (const recommendation of contract.recommendations) {
    try {
      id(recommendation.id, "recommendation");
      if (recommendationIds.has(recommendation.id)) errors.push(`duplicate recommendation id: ${recommendation.id}`);
      recommendationIds.add(recommendation.id);
      text(recommendation.statement, 5000);
      checkReferences(recommendation.referenceIds, `recommendation ${recommendation.id}`);
      checkSyntheticProvenance(recommendation.referenceIds, recommendation.synthetic, `recommendation ${recommendation.id}`);
      if (!["proposed", "accepted", "rejected"].includes(recommendation.status)) errors.push(`recommendation ${recommendation.id} invalid status`);
      if (typeof recommendation.synthetic !== "boolean") errors.push(`recommendation ${recommendation.id} synthetic flag required`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid recommendation");
    }
  }

  if (contract.kind === "research") {
    if (contract.reviewStatus !== "accepted") errors.push("final research requires accepted reviewStatus");
    if (contract.recommendations.some((recommendation) => recommendation.status === "proposed")) {
      errors.push("final research contains proposed recommendations");
    }
  }
  return errors;
}

function assertValid(contract: ResearchContractV1): void {
  const shape = shapeIssues(contract);
  if (shape.length > 0) throw new ResearchImportError("Research-Vertrag ungültig.", shape);
  const issues = validateResearchContract(contract).map((message) => ({ code: "validation", message }));
  if (issues.length > 0) throw new ResearchImportError("Research-Vertrag ungültig.", issues);
}

export function parseResearchContractJson(input: string): ResearchContractV1 {
  if (bytes(input) > RESEARCH_MAX_BYTES) {
    throw new ResearchImportError("Research-Import zu groß.", [{ code: "size", message: `Maximal ${RESEARCH_MAX_BYTES} Bytes.` }]);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch {
    throw new ResearchImportError("Ungültiges JSON im Research-Vertrag.", [{ code: "json", message: "JSON konnte nicht geparst werden." }]);
  }
  if (typeof parsed !== "object" || parsed === null) {
    throw new ResearchImportError("Ungültiger Research-Vertrag.", [{ code: "envelope", message: "Objekt erwartet." }]);
  }
  const candidate = parsed as ResearchContractV1;
  const issues = shapeIssues(candidate);
  if (issues.length > 0) throw new ResearchImportError("Research-Vertrag abgelehnt.", issues);
  // Untrusted import is always a draft pending explicit user review. A source
  // can declare its own evidence status, but it cannot self-approve the contract.
  candidate.kind = "research-draft";
  candidate.reviewStatus = "pending_user_review";
  candidate.references = candidate.references.map((reference) => ({
    ...reference,
    sourceStatus: reference.synthetic ? "synthetic" : "unverified",
    evidenceStatus: "unknown",
  }));
  candidate.references = candidate.references.map((reference) => {
    if (reference.url === undefined) return reference;
    const safe = sanitizeResearchUrl(reference.url);
    if (safe === null) throw new ResearchImportError("Unsafe or credential-bearing research URL.", [
      { code: "url", message: `reference ${reference.id} URL is not privacy-safe.` },
    ]);
    return { ...reference, url: safe };
  });
  candidate.studyResults = candidate.studyResults.map((result) => ({
    ...result,
    evidenceStatus: "unknown",
  }));
  candidate.recommendations = candidate.recommendations.map((recommendation) => ({
    ...recommendation,
    status: "proposed",
  }));
  delete candidate.extensions;
  assertValid(candidate);
  return candidate;
}

export function parseResearchContractMarkdown(markdown: string): ResearchContractV1 {
  if (bytes(markdown) > RESEARCH_MAX_BYTES) {
    throw new ResearchImportError("Research-Markdown zu groß.", [{ code: "size", message: `Maximal ${RESEARCH_MAX_BYTES} Bytes.` }]);
  }
  const blocks: string[] = [];
  const re = /```json[ \t]*\r?\n([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(markdown)) !== null) blocks.push(match[1]);
  if (blocks.length !== 1) {
    throw new ResearchImportError("Mehrdeutiger Research-Markdown.", [
      { code: "json-blocks", message: `Genau ein JSON-Block erwartet; gefunden: ${blocks.length}.` },
    ]);
  }
  return parseResearchContractJson(blocks[0]);
}

export function toCareerResearchFields(contract: ResearchContractV1): {
  researchReferences: CareerResearchReferenceV1[];
  researchFindings: CareerResearchFindingV1[];
} {
  assertValid(contract);
  return {
    researchReferences: contract.references.map((reference) => ({
      id: reference.id,
      citation: `${reference.title}${reference.year ? ` (${reference.year})` : ""}`,
      sourceType: reference.publicationType,
      synthetic: reference.synthetic,
      provenanceSourceId: reference.provenanceSourceId,
      doi: reference.doi,
      url: reference.url ? sanitizeResearchUrl(reference.url) ?? undefined : undefined,
      year: reference.year,
      authors: reference.authors.length > 0 ? reference.authors : undefined,
    })),
    researchFindings: contract.studyResults.map((result) => ({
      id: result.id,
      statement: result.statement,
      referenceIds: result.referenceIds,
      // No trusted scientific verification process exists in H0; declared
      // evidenceStrength is not a verification. Keep the effective D evidence
      // conservative until a separate review gate exists.
      strength: "unknown",
      limitations: result.limitations,
      synthetic: result.synthetic,
    })),
  };
}
