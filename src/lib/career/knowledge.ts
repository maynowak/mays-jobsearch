export const CAREER_CONTEXT_FORMAT = "mays.career-context" as const;
export const CAREER_CONTEXT_SCHEMA_VERSION = 1 as const;

export type CareerSourceType =
  | "cv"
  | "application_snapshot"
  | "user_statement"
  | "job_posting"
  | "research"
  | "external_document";

export type CareerEvidenceStatus =
  | "source_supported"
  | "self_reported"
  | "derived"
  | "research_supported"
  | "unknown";

export type CareerReviewStatus = "pending_user_review" | "accepted" | "rejected" | "superseded";

export interface CareerSourceV1 {
  id: string;
  type: CareerSourceType;
  label: string;
  synthetic: boolean;
  sensitivity: "public" | "personal" | "sensitive" | "secret";
  /** Opaque CV/application/document id; never PDF bytes or raw CV text. */
  referenceId?: string;
  locator?: string;
  coverage?: string;
}

export interface CareerFactV1 {
  id: string;
  category: "qualification" | "experience" | "skill" | "project" | "goal" | "other";
  statement: string;
  evidenceStatus: CareerEvidenceStatus;
  sourceIds: string[];
  reviewStatus: CareerReviewStatus;
  synthetic: boolean;
}

export interface CareerDerivedMetricV1 {
  id: string;
  name: string;
  value: number | string;
  method: string;
  scope: string;
  asOf: string;
  sourceIds: string[];
}

export interface CareerResearchReferenceV1 {
  id: string;
  citation: string;
  sourceType: "journal" | "preprint" | "report" | "standard" | "other";
  synthetic: boolean;
  provenanceSourceId: string;
  doi?: string;
  url?: string;
  year?: number;
  authors?: string[];
}

export interface CareerResearchFindingV1 {
  id: string;
  statement: string;
  referenceIds: string[];
  strength: "weak" | "moderate" | "strong" | "unknown";
  limitations: string;
  synthetic: boolean;
}

export interface CareerRecommendationV1 {
  id: string;
  statement: string;
  sourceIds: string[];
  status: "proposed" | "accepted" | "rejected";
  synthetic: boolean;
}

export interface CareerContextV1 {
  format: typeof CAREER_CONTEXT_FORMAT;
  schemaVersion: typeof CAREER_CONTEXT_SCHEMA_VERSION;
  kind: "context-draft" | "context";
  documentId: string;
  language: "de" | "en";
  asOf: string;
  sources: CareerSourceV1[];
  facts: CareerFactV1[];
  derivedMetrics: CareerDerivedMetricV1[];
  researchReferences: CareerResearchReferenceV1[];
  researchFindings: CareerResearchFindingV1[];
  recommendations: CareerRecommendationV1[];
  openQuestions: string[];
  reviewStatus: CareerReviewStatus;
  extensions?: Record<string, unknown>;
}

export interface CareerContextMergeConflict {
  entity: "source" | "fact" | "derivedMetric" | "researchReference" | "researchFinding" | "recommendation";
  id: string;
  reason: string;
}

export interface CareerContextMergeResult {
  context: CareerContextV1;
  conflicts: CareerContextMergeConflict[];
}

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{1,120}$/;

function text(value: unknown, max = 2000): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error("invalid text");
  return value;
}

function id(value: unknown, label: string): string {
  if (typeof value !== "string" || !ID_RE.test(value)) throw new Error(`invalid ${label} id`);
  return value;
}

function uniqueIds(values: string[], label: string): string[] {
  if (!Array.isArray(values) || values.length === 0) throw new Error(`${label} requires at least one source`);
  const seen = new Set<string>();
  for (const value of values) {
    if (!ID_RE.test(value) || seen.has(value)) throw new Error(`${label} contains an invalid or duplicate id`);
    seen.add(value);
  }
  return [...seen];
}

export function createCareerContext(input: {
  documentId: string;
  language?: "de" | "en";
  asOf?: string;
}): CareerContextV1 {
  return {
    format: CAREER_CONTEXT_FORMAT,
    schemaVersion: CAREER_CONTEXT_SCHEMA_VERSION,
    kind: "context-draft",
    documentId: id(input.documentId, "document"),
    language: input.language ?? "de",
    asOf: input.asOf ?? new Date().toISOString().slice(0, 10),
    sources: [],
    facts: [],
    derivedMetrics: [],
    researchReferences: [],
    researchFindings: [],
    recommendations: [],
    openQuestions: [],
    reviewStatus: "pending_user_review",
    extensions: {},
  };
}

export function validateCareerContext(context: CareerContextV1): string[] {
  const errors: string[] = [];
  try {
    if (context.format !== CAREER_CONTEXT_FORMAT) errors.push("invalid format");
    if (context.schemaVersion !== CAREER_CONTEXT_SCHEMA_VERSION) errors.push("unsupported schemaVersion");
    if (!["context-draft", "context"].includes(context.kind)) errors.push("invalid kind");
    id(context.documentId, "document");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(context.asOf)) errors.push("invalid asOf");
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "invalid envelope");
  }
  const sourceIds = new Set<string>();
  for (const source of context.sources) {
    try {
      id(source.id, "source");
      text(source.label, 500);
      if (sourceIds.has(source.id)) errors.push(`duplicate source id: ${source.id}`);
      sourceIds.add(source.id);
      if (source.synthetic !== true && source.synthetic !== false) errors.push(`source ${source.id} synthetic flag required`);
      if (source.type === "cv" && !source.referenceId) errors.push(`cv source ${source.id} requires opaque referenceId`);
      if (source.referenceId && !ID_RE.test(source.referenceId)) errors.push(`source ${source.id} referenceId is not opaque`);
      if (source.sensitivity === "secret") errors.push(`secret source is not allowed: ${source.id}`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid source");
    }
  }
  const factIds = new Set<string>();
  for (const fact of context.facts) {
    try {
      id(fact.id, "fact");
      if (factIds.has(fact.id)) errors.push(`duplicate fact id: ${fact.id}`);
      factIds.add(fact.id);
      text(fact.statement);
      uniqueIds(fact.sourceIds, `fact ${fact.id}`);
      for (const sourceId of fact.sourceIds) {
        if (!sourceIds.has(sourceId)) errors.push(`fact ${fact.id} references unknown source ${sourceId}`);
      }
      if (fact.evidenceStatus === "research_supported" && !context.researchReferences.some((ref) => fact.sourceIds.includes(ref.provenanceSourceId))) {
        errors.push(`research fact ${fact.id} has no research reference`);
      }
      if (typeof fact.synthetic !== "boolean") errors.push(`fact ${fact.id} synthetic flag required`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid fact");
    }
  }
  for (const metric of context.derivedMetrics) {
    try {
      id(metric.id, "derived metric");
      text(metric.name, 500);
      text(metric.method, 1000);
      text(metric.scope, 1000);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(metric.asOf)) errors.push(`derived metric ${metric.id} has invalid asOf`);
      uniqueIds(metric.sourceIds, `derived metric ${metric.id}`);
      for (const sourceId of metric.sourceIds) {
        if (!sourceIds.has(sourceId)) errors.push(`derived metric ${metric.id} references unknown source ${sourceId}`);
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid derived metric");
    }
  }
  for (const ref of context.researchReferences) {
    try {
      id(ref.id, "reference");
      text(ref.citation, 4000);
      if (!sourceIds.has(ref.provenanceSourceId)) errors.push(`reference ${ref.id} has unknown provenance source`);
      if (ref.url && !/^https?:\/\//i.test(ref.url)) errors.push(`reference ${ref.id} has unsafe URL`);
      if (typeof ref.synthetic !== "boolean") errors.push(`reference ${ref.id} synthetic flag required`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid research reference");
    }
  }
  for (const finding of context.researchFindings) {
    try {
      id(finding.id, "finding");
      text(finding.statement, 5000);
      uniqueIds(finding.referenceIds, `finding ${finding.id}`);
      for (const refId of finding.referenceIds) {
        if (!context.researchReferences.some((ref) => ref.id === refId)) {
          errors.push(`finding ${finding.id} references unknown research reference ${refId}`);
        }
      }
      if (typeof finding.synthetic !== "boolean") errors.push(`finding ${finding.id} synthetic flag required`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid research finding");
    }
  }
  for (const recommendation of context.recommendations) {
    try {
      id(recommendation.id, "recommendation");
      text(recommendation.statement);
      uniqueIds(recommendation.sourceIds, `recommendation ${recommendation.id}`);
      for (const sourceId of recommendation.sourceIds) {
        if (!sourceIds.has(sourceId)) errors.push(`recommendation ${recommendation.id} references unknown source ${sourceId}`);
      }
      if (typeof recommendation.synthetic !== "boolean") errors.push(`recommendation ${recommendation.id} synthetic flag required`);
      if (recommendation.status !== "proposed" && recommendation.status !== "accepted" && recommendation.status !== "rejected") {
        errors.push(`recommendation ${recommendation.id} has invalid status`);
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "invalid recommendation");
    }
  }
  if (context.kind === "context") {
    if (context.reviewStatus !== "accepted") errors.push("final context requires accepted reviewStatus");
    if (context.facts.some((fact) => fact.reviewStatus === "pending_user_review")) errors.push("final context contains unreviewed facts");
    if (context.recommendations.some((recommendation) => recommendation.status === "proposed")) errors.push("final context contains proposed recommendations");
  }
  return errors;
}

export function reviewFact(context: CareerContextV1, factId: string, status: "accepted" | "rejected"): CareerContextV1 {
  const fact = context.facts.find((entry) => entry.id === factId);
  if (!fact) throw new Error("fact not found");
  return {
    ...context,
    facts: context.facts.map((entry) => entry.id === factId ? { ...entry, reviewStatus: status } : entry),
    reviewStatus: "pending_user_review",
  };
}

export function reviewRecommendation(
  context: CareerContextV1,
  recommendationId: string,
  status: "accepted" | "rejected",
): CareerContextV1 {
  const recommendation = context.recommendations.find((entry) => entry.id === recommendationId);
  if (!recommendation) throw new Error("recommendation not found");
  return {
    ...context,
    recommendations: context.recommendations.map((entry) =>
      entry.id === recommendationId ? { ...entry, status } : entry
    ),
  };
}

function mergeEntities<T extends { id: string; statement?: string; citation?: string; label?: string; name?: string }>(
  base: T[],
  incoming: T[],
  entity: CareerContextMergeConflict["entity"],
): { values: T[]; conflicts: CareerContextMergeConflict[] } {
  const values = [...base];
  const index = new Map(values.map((entry) => [entry.id, entry]));
  const conflicts: CareerContextMergeConflict[] = [];
  for (const next of incoming) {
    const current = index.get(next.id);
    if (!current) {
      values.push(next);
      index.set(next.id, next);
      continue;
    }
    if (JSON.stringify(current) !== JSON.stringify(next)) {
      conflicts.push({ entity, id: next.id, reason: "same id with different content" });
    }
  }
  return { values, conflicts };
}

export function mergeCareerContext(base: CareerContextV1, incoming: CareerContextV1): CareerContextMergeResult {
  const conflicts: CareerContextMergeConflict[] = [];
  const sources = mergeEntities(base.sources, incoming.sources, "source");
  const facts = mergeEntities(base.facts, incoming.facts, "fact");
  const refs = mergeEntities(base.researchReferences, incoming.researchReferences, "researchReference");
  const findings = mergeEntities(base.researchFindings, incoming.researchFindings, "researchFinding");
  const recommendations = mergeEntities(base.recommendations, incoming.recommendations, "recommendation");
  const derived = mergeEntities(base.derivedMetrics, incoming.derivedMetrics, "derivedMetric");
  conflicts.push(
    ...sources.conflicts,
    ...facts.conflicts,
    ...refs.conflicts,
    ...findings.conflicts,
    ...recommendations.conflicts,
    ...derived.conflicts,
  );
  const extensions = { ...(base.extensions ?? {}), ...(incoming.extensions ?? {}) };
  return {
    context: {
      ...base,
      sources: sources.values,
      facts: facts.values,
      researchReferences: refs.values,
      researchFindings: findings.values,
      recommendations: recommendations.values,
      derivedMetrics: derived.values,
      openQuestions: [...new Set([...base.openQuestions, ...incoming.openQuestions])],
      reviewStatus: "pending_user_review",
      extensions,
    },
    conflicts,
  };
}
