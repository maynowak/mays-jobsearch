const MODEL_CODES = new Set([
  "model_unavailable",
  "model_not_free",
  "model_invalid",
  "provider_rejected",
]);

const PROVIDER_CODES = new Set([
  "rate_limited",
  "provider_unavailable",
  "network_error",
  "timeout",
]);

export function translationErrorKey(code?: string): string {
  if (!code) return "results.translation.error";
  if (MODEL_CODES.has(code)) return "results.translation.modelUnavailable";
  if (code === "free_quota_exceeded") return "results.translation.freeQuotaExceeded";
  if (PROVIDER_CODES.has(code)) return "results.translation.providerUnavailable";
  if (code === "bad_ai_response") return "results.translation.badResponse";
  return "results.translation.error";
}
