import type {
  Job,
  JobsResponse,
  MatchResponse,
  ModelsResponse,
  Profile,
  SuggestedProfile,
} from "./types";
import type {
  CoverLetterGenerationRequest,
  CoverLetterGenerationResponse,
} from "./lib/coverLetterRequest";
import { parseSkills } from "./lib/skills";

export class ApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

const TRANSIENT_STATUSES = new Set([429, 502, 503, 504]);

const NON_TRANSIENT_CODES = new Set([
  "bad_request",
  "method",
  "unauthorized",
  "model_invalid",
  "model_not_free",
  "key_invalid",
  "insufficient_credits",
  "missing_key",
  "missing_config",
  "text_too_long",
  "missing_text",
  "models_unavailable",
  "free_quota_exceeded",
  "quota_exhausted",
  "authentication_failed",
  "internal",
  "error",
]);

export function isModelUnavailable(err: unknown): boolean {
  if (err instanceof ApiError) {
    if (err.code === "model_unavailable") return true;
    if (
      err.status &&
      TRANSIENT_STATUSES.has(err.status) &&
      !(err.code && NON_TRANSIENT_CODES.has(err.code))
    ) {
      return true;
    }
    return false;
  }
  return (
    err instanceof Error &&
    (err.name === "TypeError" || err.name === "TimeoutError" || err.name === "AbortError")
  );
}

export function isFreeQuotaExceeded(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    (err.code === "free_quota_exceeded" || err.code === "quota_exhausted")
  );
}

export interface FallbackAttempt {
  model: string | null;
  ok: boolean;
}

export interface FallbackResult<T> {
  data: T;
  usedFallback: boolean;
  attempts: FallbackAttempt[];
}

function describeError(err: unknown): string {
  if (err instanceof ApiError) {
    return `status=${err.status ?? "-"} code=${err.code ?? "-"}`;
  }
  if (err instanceof Error) return err.name;
  return String(err);
}

let fallbackMaxAttempts = 3;

export function setFallbackMaxAttempts(limit: number) {
  if (Number.isFinite(limit) && limit > 0) {
    fallbackMaxAttempts = Math.floor(limit);
  }
}

function fallbackOrder(
  initial: string | null,
  available: string[],
  recommended: string | null,
  maxAttempts = fallbackMaxAttempts
): (string | null)[] {
  const seen = new Set<string>();
  const order: (string | null)[] = [];

  if (initial) {
    order.push(initial);
    seen.add(initial);
  }
  if (recommended && !seen.has(recommended)) {
    order.push(recommended);
    seen.add(recommended);
  }
  for (const id of available) {
    if (id && !seen.has(id)) {
      order.push(id);
      seen.add(id);
    }
  }
  if (order.length === 0) order.push(null);

  return order.slice(0, Math.max(1, maxAttempts));
}

export async function withModelFallback<T>({
  initialModel,
  availableModels,
  recommendedModel,
  request,
}: {
  initialModel: string | null;
  availableModels: string[];
  recommendedModel: string | null;
  request: (model: string | null, attempt: number) => Promise<T>;
}): Promise<FallbackResult<T>> {
  const order = fallbackOrder(initialModel, availableModels, recommendedModel);
  let lastError: unknown = null;
  let attempt = 0;
  const attempts: FallbackAttempt[] = [];

  for (const model of order) {
    attempt += 1;
    try {
      const data = await request(model, attempt);
      attempts.push({ model, ok: true });
      if (attempt > 1) {
        console.warn(
          `[model] attempt=${attempt} model=${model ?? "(none)"} succeeded (fallback used)`
        );
      }
      return { data, usedFallback: attempt > 1, attempts };
    } catch (err) {
      if (!isModelUnavailable(err)) throw err;
      lastError = err;
      attempts.push({ model, ok: false });
      console.warn(
        `[model] attempt=${attempt} model=${model ?? "(none)"} unavailable (${describeError(err)}); ` +
          `${attempt < order.length ? `trying fallback attempt=${attempt + 1}` : "no more fallbacks left"}`
      );
    }
  }

  throw lastError;
}

export async function apiFetch<T = unknown>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  let data: { error?: string; code?: string } = {};
  try {
    data = await res.json();
  } catch {
    /* noop */
  }
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === "string" ? data.error : `Something went wrong (HTTP ${res.status}).`,
      res.status,
      typeof data.code === "string" ? data.code : undefined
    );
  }
  return data as T;
}

function ensureArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function normalizeSkillsParam(skills: string | string[] | undefined): string {
  // Always send a JSON array so multi-word tokens (e.g. quoted phrases)
  // survive the transport as single tokens. /api/jobs parses JSON first.
  const toTokens = (list: unknown[]): string[] =>
    (Array.isArray(list) ? list : [])
      .map((s) => String(s ?? "").trim())
      .filter(Boolean);
  if (!skills) return "";
  if (Array.isArray(skills)) {
    const tokens = toTokens(skills);
    return tokens.length ? JSON.stringify(tokens) : "";
  }
  const s = String(skills).trim();
  if (!s) return "";
  // Already a JSON array string (e.g. from CV workflow) — pass through cleaned
  if (s.startsWith("[") && s.endsWith("]")) {
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) {
        const tokens = toTokens(parsed);
        return tokens.length ? JSON.stringify(tokens) : "";
      }
    } catch {
      // Not valid JSON, fall through to quoted-phrase parsing
    }
  }
  const tokens = parseSkills(s);
  return tokens.length ? JSON.stringify(tokens) : "";
}

export async function fetchJobs(profile: Profile): Promise<JobsResponse> {
  const params = new URLSearchParams();
  if (profile.skills) params.set("skills", normalizeSkillsParam(profile.skills));
  const targetRoles = ensureArray(profile.targetRoles);
  if (targetRoles.length) {
    targetRoles.forEach((role) => params.append("targetRole", role));
  }
  if (profile.city) params.set("city", profile.city);
  if (profile.radiusKm) params.set("radiusKm", String(profile.radiusKm));
  if (ensureArray(profile.workModes).length) params.set("workMode", ensureArray(profile.workModes).join(","));
  if (ensureArray(profile.employmentTypes).length)
    params.set("employmentType", ensureArray(profile.employmentTypes).join(","));
  return apiFetch<JobsResponse>(`/api/jobs?${params.toString()}`);
}

export async function fetchMatches(
  profile: Profile,
  jobs: Job[],
  model?: string | null,
  attempt?: number,
  language?: string
): Promise<MatchResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (attempt && attempt > 1) headers["x-mj-attempt"] = String(attempt);
  return apiFetch<MatchResponse>("/api/match", {
    method: "POST",
    headers,
    body: JSON.stringify({ ...profile, jobs, ...(model ? { model } : {}), ...(language ? { language } : {}) }),
  });
}

export async function fetchJobDetails(
  slugs: string[]
): Promise<{ jobs: Record<string, Job>; meta?: { enrichedCount?: number } }> {
  return apiFetch<{ jobs: Record<string, Job>; meta?: { enrichedCount?: number } }>(
    "/api/job-details",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobs: slugs }),
    }
  );
}

export interface TranslationDiagnostics {
  requestId: string;
  requestedModel: string | null;
  selectedModel: string;
  fallbackModel: string | null;
  attemptedModels: string[];
  usedModel: string | null;
  modelConfirmed: boolean;
  provider: string | null;
  providerAttempts: number;
  fallbackAttempted: boolean;
  fallbackSucceeded: boolean;
  errorCode: string | null;
  quotaStatus: string;
}

export interface JobTranslationResponse {
  translation: string;
  sourceLanguage: "de" | "en";
  targetLanguage: "de" | "en";
  translated: boolean;
  diagnostics?: TranslationDiagnostics;
}

export async function translateJobDescription(
  description: string,
  sourceLanguage?: string,
  model?: string | null,
  targetLanguage: "de" | "en" = "de"
): Promise<JobTranslationResponse> {
  return apiFetch<JobTranslationResponse>("/api/job-details", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "translate",
      description,
      sourceLanguage: sourceLanguage || "auto",
      targetLanguage,
      consent: true,
      ...(model ? { model } : {}),
    }),
  });
}

export async function fetchModels(): Promise<ModelsResponse> {
  return apiFetch<ModelsResponse>("/api/models");
}

export async function fetchModel(): Promise<string> {
  // `/api/model` was removed to stay within the Vercel Hobby limit of 12
  // serverless functions. `/api/models` already exposes the same resolved
  // default as `recommendedModel`.
  const data = await apiFetch<ModelsResponse>("/api/models");
  const model = data.recommendedModel ?? data.defaultModel;
  if (!model) {
    throw new ApiError("Couldn't resolve a default model.", 502, "models_unavailable");
  }
  return model;
}

export async function createProfile(
  text: string,
  model?: string | null,
  attempt?: number
): Promise<SuggestedProfile> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (attempt && attempt > 1) headers["x-mj-attempt"] = String(attempt);
  // JM-SEARCH-PARAMETERS-PRIORITY-03: no server-side CV profile cache and no
  // CV hash in the request. The hash remains a browser-only session key.
  return apiFetch<SuggestedProfile>("/api/profile", {
    method: "POST",
    headers,
    body: JSON.stringify({ text, ...(model ? { model } : {}) }),
  });
}

export async function generateCoverLetter(
  request: CoverLetterGenerationRequest,
  attempt?: number
): Promise<CoverLetterGenerationResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (attempt && attempt > 1) headers["x-mj-attempt"] = String(attempt);
  return apiFetch<CoverLetterGenerationResponse>("/api/cover-letter", {
    method: "POST",
    headers,
    body: JSON.stringify(request),
  });
}

export async function subscribeAlert(email: string, profile: Profile): Promise<string> {
  const data = await apiFetch<{ message: string }>("/api/alerts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, ...profile }),
  });
  return data.message;
}

export async function unsubscribeAlert(email: string): Promise<string> {
  const data = await apiFetch<{ message: string }>("/api/alerts", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return data.message;
}

// ATS Analysis API
export interface AtsAnalysisResponse {
  analysis: {
    score: number;
    keywordCoverage: { overall: number };
    requirementCoverage?: number;
    profileEvidenceCoverage?: number;
    roleMatch?: number | null;
    analysisStatus?: "complete" | "limited" | "insufficient";
    basis?: {
      requirementCount: number;
      titleRequirementCount: number;
      hasDescription: boolean;
      roleMatchAvailable: boolean;
    };
    metadata?: {
      title: string | null;
      titleTokens: string[];
      language: string | null;
      workMode: string | null;
      jobTypes: string[];
      contractType: string | null;
      contractTypeNoData: boolean;
    };
    criticalGaps: Array<{ id: string; text: string }>;
    requirements: Array<{
      id: string;
      text: string;
      category: string;
      importance: string;
      source?: string;
    }>;
    matches: Array<{
      requirementId: string;
      status: string;
      confidence: string;
    }>;
  };
  recommendations: Array<{
    requirementId: string;
    changeType: string;
    priority: string;
    proposedChange: string;
    rationale: string;
    relatedCVEvidence?: string | null;
  }>;
  ai: {
    requested: boolean;
    executed: boolean;
    consentRequired: boolean;
    consentGiven: boolean;
    provider?: string;
    model?: string;
    language?: "de" | "en" | null;
    externalProcessing: boolean;
    dataMinimized: boolean;
    privacyStatus?: string;
    privacyPolicy?: string;
    dataCategories?: string[];
    formulations?: Array<{
      recommendationId?: string;
      changeType: string;
      originalText?: string;
      proposedText?: string;
      rationale?: string;
      evidence?: string;
      safetyStatus?: string;
    }>;
  };
}

export async function analyzeATS(
  job: {
    title?: string;
    tags?: string[];
    slug?: string;
    description?: string;
    descriptionPlain?: string;
    location?: string[];
    remote?: boolean;
    jobTypes?: string[];
    contractType?: string;
    language?: string;
  },
  profile: {
    skills?: string;
    targetRoles?: string[];
    criteria?: {
      schemaVersion?: number;
      requiredSkills?: string[];
      preferredSkills?: string[];
      excludedTerms?: string[];
    };
    [key: string]: unknown;
  },
  ai?: { enabled?: boolean; consent?: boolean; model?: string; language?: "de" | "en" }
): Promise<AtsAnalysisResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  return apiFetch<AtsAnalysisResponse>("/api/ats-analysis", {
    method: "POST",
    headers,
    body: JSON.stringify({ job, profile, ai }),
  });
}

// CV Improvement Types
export interface CvImprovementRecommendation {
  requirementId: string;
  changeType: string;
  changeTypeLabel: string;
  priority: string;
  priorityLabel: string;
  currentEvidence: string;
  proposedChange: string;
  rationale: string;
  relatedCVEvidence: string | null;
  safetyStatus: string;
  safetyStatusLabel: string;
}

export interface CvImprovementPlan {
  recommendations: CvImprovementRecommendation[];
  summary: {
    total: number;
    byType: Record<string, number>;
    byPriority: Record<string, number>;
    bySafety: Record<string, number>;
  };
}

export interface CvImprovementSummary {
  total: number;
  byType: Record<string, number>;
  byPriority: Record<string, number>;
  bySafety: Record<string, number>;
  actionable: number;
  requiresReview: number;
}

export interface CvImprovementAnalysis {
  score: number;
  keywordCoverage: { overall: number };
  criticalGaps: Array<{ id: string; text: string }>;
  summary: {
    matched: number;
    partial: number;
    gap: number;
    unknown: number;
  };
}

export interface CvImprovementMeta {
  version: string;
  generatedAt: string;
}

export interface CvImprovementResponse {
  improvement: {
    plan: CvImprovementRecommendation[];
    summary: CvImprovementSummary;
    totalRequirements: number;
    generatedAt: string;
  };
  analysis: CvImprovementAnalysis;
  meta: CvImprovementMeta;
}

export async function fetchCvImprovement(
  job: { title?: string; tags?: string[]; slug?: string },
  profile: { skills?: string; [key: string]: unknown }
): Promise<CvImprovementResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  return apiFetch<CvImprovementResponse>("/api/v1/cv-improvement", {
    method: "POST",
    headers,
    body: JSON.stringify({ job, profile }),
  });
}

export interface ApplyCvImprovementRequest {
  profile: Profile;
  selectedRecommendationIds: string[];
  allRecommendations: CvImprovementRecommendation[];
}

export interface ApplyCvImprovementResponse {
  data: {
    improvedProfile: Profile;
    appliedCount: number;
    appliedRecommendations: string[];
  };
  meta: {
    version: string;
    requestId: string;
    timestamp: string;
  };
}

export async function applyCvImprovement(
  request: ApplyCvImprovementRequest
): Promise<ApplyCvImprovementResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  return apiFetch<ApplyCvImprovementResponse>("/api/v1/cv-improvement/apply", {
    method: "POST",
    headers,
    body: JSON.stringify(request),
  });
}

export interface CvReanalysisRequest {
  job: { title?: string; tags?: string[]; slug?: string };
  originalProfile: { skills?: string; [key: string]: unknown };
  improvedProfile: { skills?: string; [key: string]: unknown };
}

export interface AtsAnalysisResult {
  scores: {
    overall: number;
    keywordMatch: number;
    semanticMatch: number;
    structure: number;
  };
  summary: {
    matched: number;
    partial: number;
    gap: number;
    unknown: number;
  };
  requirements: Array<{
    id: string;
    text: string;
    category: string;
    importance: string;
  }>;
  matches: Array<{
    requirementId: string;
    status: string;
    confidence: string;
  }>;
  criticalGaps: Array<{ id: string; text: string }>;
}

export interface ImprovementDelta {
  scoreDelta: number;
  coverageDelta: number;
  matchedDelta: number;
  partialDelta: number;
  gapDelta: number;
  unknownDelta: number;
  requirementsImproved: number;
  requirementsUnchanged: number;
  requirementsRegressed: number;
  requirementsImprovedDetails: string[];
  requirementsUnchangedDetails: string[];
  requirementsRegressedDetails: string[];
  requirementDeltas: Array<{
    requirementId: string;
    requirementText: string;
    beforeStatus: string;
    afterStatus: string;
    beforeConfidence: string;
    afterConfidence: string;
    category: string;
  }>;
}

export interface CvReanalysisResponse {
  data: {
    before: AtsAnalysisResult;
    after: AtsAnalysisResult;
    delta: ImprovementDelta;
  };
  meta: {
    version: string;
    requestId: string;
    timestamp: string;
  };
}

export async function reanalyzeCv(
  request: CvReanalysisRequest
): Promise<CvReanalysisResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  return apiFetch<CvReanalysisResponse>("/api/v1/cv-improvement/reanalyze", {
    method: "POST",
    headers,
    body: JSON.stringify(request),
  });
}

// Match Impact Analysis Types
export interface MatchImpactBefore {
  score: number;
  coverage: number;
}

export interface MatchImpactAfter {
  score: number;
  coverage: number;
}

export interface MatchImpactDelta {
  score: number;
  coverage: number;
}

export interface MatchImpactChanges {
  improved: string[];
  unchanged: string[];
  regressed: string[];
}

export interface MatchImpactResponseData {
  before: MatchImpactBefore;
  after: MatchImpactAfter;
  delta: MatchImpactDelta;
  changes: MatchImpactChanges;
}

export interface MatchImpactRequest {
  job: { title?: string; tags?: string[]; slug?: string };
  originalProfile: { skills?: string; [key: string]: unknown };
  improvedProfile: { skills?: string; [key: string]: unknown };
}

export interface MatchImpactResponse {
  data: MatchImpactResponseData;
  meta: {
    version: string;
    requestId: string;
    timestamp: string;
  };
}

export async function computeMatchImpact(
  request: MatchImpactRequest
): Promise<MatchImpactResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  return apiFetch<MatchImpactResponse>("/api/v1/cv-improvement/match-impact", {
    method: "POST",
    headers,
    body: JSON.stringify(request),
  });
}
