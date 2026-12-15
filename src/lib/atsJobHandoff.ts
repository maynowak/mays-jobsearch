import { fetchJobDetails } from "../api";
import type { Job } from "../types";
import { evaluateDescription } from "./jobDescriptionReview";

export function hasSufficientJobDescription(job: Job): boolean {
  return (
    evaluateDescription(job.descriptionPlain || job.description || "").completeness ===
    "sufficient"
  );
}

/**
 * Reuse the existing job-details endpoint for sources that can enrich detail
 * data. Other sources have no additional detail path; the ATS dialog offers
 * the manual-description fallback in that case.
 */
/**
 * Only providers with a working detail endpoint can supply more text. Offering
 * a load action for any other source would be a no-op, so the dialog checks
 * this before rendering the button.
 */
export function canLoadMoreDescription(job: Job): boolean {
  if (hasSufficientJobDescription(job)) return false;
  return (job.source ?? []).includes("arbeitsagentur");
}

/**
 * JM-UX-JOB-DETAIL-RECOVERY-03: the detail endpoint already returns a `code`
 * for every failure (quota, missing config, source errors, generic 502). The
 * dialog needs that distinction, so the load result is a discriminated union.
 * Classification lives here; no extra request and no duplicated fetch path.
 */
export type JobDescriptionLoadFailure = "quota" | "unavailable" | "error";

export type JobDescriptionLoadOutcome =
  | { status: "loaded"; job: Job }
  | { status: "skipped" }
  | { status: "failed"; kind: JobDescriptionLoadFailure; code?: string };

const QUOTA_CODES = new Set(["quota_exceeded", "apify_limit_reached", "quota_unavailable"]);
const UNAVAILABLE_CODES = new Set(["source_not_found", "missing_config"]);

function errorCode(err: unknown): string | undefined {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: unknown }).code;
    if (typeof code === "string" && code) return code;
  }
  return undefined;
}

export async function loadJobDescriptionOutcome(
  job: Job
): Promise<JobDescriptionLoadOutcome> {
  if (hasSufficientJobDescription(job)) return { status: "loaded", job };
  if (!(job.source ?? []).includes("arbeitsagentur")) return { status: "skipped" };

  try {
    const result = await fetchJobDetails([job.slug]);
    const enriched = result?.jobs?.[job.slug];
    if (enriched && enriched.description) return { status: "loaded", job: enriched };
    return { status: "failed", kind: "unavailable" };
  } catch (err) {
    const code = errorCode(err);
    if (code && QUOTA_CODES.has(code)) return { status: "failed", kind: "quota", code };
    if (code && UNAVAILABLE_CODES.has(code)) {
      return { status: "failed", kind: "unavailable", code };
    }
    // Unknown coded failures (`busy`, `internal`, …) stay generic. Transport
    // failures without a code keep the historic "no further description"
    // behaviour instead of claiming a quota or configuration problem.
    if (code) return { status: "failed", kind: "error", code };
    return { status: "failed", kind: "unavailable" };
  }
}

export async function loadJobDescriptionForAts(job: Job): Promise<Job | null> {
  const outcome = await loadJobDescriptionOutcome(job);
  return outcome.status === "loaded" ? outcome.job : null;
}
