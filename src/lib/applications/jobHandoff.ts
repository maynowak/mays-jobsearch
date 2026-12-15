import type { Job } from "../../types";
import type { ApplicationJobOrigin, ApplicationJobReferenceV1 } from "./contractTypes";
import { isManualJob } from "./manualJob";
import { normalizeDescriptionText } from "../jobDescriptionReview";

/**
 * Builds the existing ApplicationJobReferenceV1 contract from a found job.
 * The job identity (slug, source, jobOrigin) is never replaced by the manual
 * create form's synthetic `manual:<uuid>` identity.
 */
export function buildApplicationJobReference(job: Job): ApplicationJobReferenceV1 {
  const manual = isManualJob(job);
  const source = job.source?.length ? job.source : manual ? ["manual"] : [];
  return {
    jobId: job.slug,
    title: job.title,
    companyName: job.company_name,
    location: job.location ?? [],
    source,
    ...(job.url ? { originalUrl: job.url } : {}),
    ...(manual ? { jobOrigin: "manual" as const } : {}),
  };
}

/**
 * Mirrors the existing remote (RIS/BFF) mapping limits so unsupported jobs are
 * rejected before any repository write. No new remote contract is introduced.
 */
export function remoteReferenceCompatibilityProblem(
  reference: ApplicationJobReferenceV1
): string | null {
  if (reference.jobOrigin === "manual" || reference.source.includes("manual")) {
    return "manual_job_unsupported";
  }
  if (reference.source.length !== 1) return "source_not_single";
  if (reference.location.length === 0) return "location_empty";
  if (reference.location.length !== 1) return "location_not_single";
  if (!reference.originalUrl) return "missing_original_url";
  return null;
}

export function remoteJobReferenceCompatibilityProblem(job: Job): string | null {
  return remoteReferenceCompatibilityProblem(buildApplicationJobReference(job));
}

export function normalizeApplicationDateInput(value: string): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return null;
  return parsed.toISOString();
}

export interface JobFormIdentity {
  jobId: string;
  source: string[];
  jobOrigin?: ApplicationJobOrigin;
  fallbackTitle: string;
  fallbackCompany: string;
}

export function jobFormIdentity(job: Job): JobFormIdentity {
  const manual = isManualJob(job);
  const source = job.source?.length ? job.source : manual ? ["manual"] : [];
  return {
    jobId: job.slug,
    source,
    ...(manual ? { jobOrigin: "manual" as const } : {}),
    fallbackTitle: job.title,
    fallbackCompany: job.company_name,
  };
}

/**
 * Best available full job description for the existing create form. Uses the
 * stored long description (plain or normalized HTML), never the 200-char card
 * preview, and performs no provider/AI request.
 */
export function bestAvailableJobDescription(job: Job): string {
  const plain = normalizeDescriptionText(job.descriptionPlain ?? "");
  const fromHtml = normalizeDescriptionText(job.description ?? "");
  return fromHtml.length > plain.length ? fromHtml : plain;
}
