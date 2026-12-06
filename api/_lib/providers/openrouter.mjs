import { getOpenRouterModel } from "../model.mjs";
import { getConfig } from "../config.mjs";
import {
  aiError,
  ERROR_CODES,
} from "./errors.mjs";
import {
  aiLimitReached,
  countAiAttempt,
  countAiFailure,
  countAiRequest,
} from "../usage.mjs";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODELS_URL = "https://openrouter.ai/api/v1/models";
const TIMEOUT_MS = 25_000;
const CACHE_TTL_MS = 10 * 60 * 1000;

let cache = null;

// Safety observation (optional, enabled when observer is set)
let safetyObserver = null;

export const PROVIDER_ID = "openrouter";
export const PROVIDER_NAME = "OpenRouter";

export function setSafetyObserver(observer) {
  safetyObserver = observer;
}

export function getSafetyObserver() {
  return safetyObserver;
}

export function isConfigured() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

export function enabled() {
  return getConfig().openRouterEnabled && isConfigured();
}

export function requireApiKey() {
  if (!isConfigured()) {
    throw aiError(
      500,
      "The server is missing the OPENROUTER_API_KEY environment variable, so AI features aren't available yet. Ask your developer to add it on Vercel.",
      ERROR_CODES.missingKey
    );
  }
  return process.env.OPENROUTER_API_KEY;
}

export function isFreeDailyQuotaError(providerError) {
  return typeof providerError === "string" && /free-models-per-day/i.test(providerError);
}

function logModelError(stage, {
  model,
  attempt,
  status,
  providerError,
  retryAfter,
  finishReason,
  completionTokens,
  reasoningTokens,
}) {
  const parts = [`[ai] provider=openrouter model=${model ?? "(none)"}`];
  parts.push(`stage=${stage}`);
  if (attempt) parts.push(`attempt=${attempt}`);
  if (status) parts.push(`status=${status}`);
  if (retryAfter) parts.push(`retryAfter=${retryAfter}`);
  if (finishReason) parts.push(`finish=${finishReason}`);
  if (Number.isFinite(completionTokens)) parts.push(`completion_tokens=${completionTokens}`);
  if (Number.isFinite(reasoningTokens)) parts.push(`reasoning_tokens=${reasoningTokens}`);
  if (providerError) parts.push(`provider=${providerError}`);
  console.error(parts.join(" "));
}

function pricingIsFree(m) {
  const p = (m && m.pricing) || {};
  if (!Object.prototype.hasOwnProperty.call(p, "prompt") || !Object.prototype.hasOwnProperty.call(p, "completion")) {
    return false;
  }
  if (String(p.prompt) !== "0" || String(p.completion) !== "0") return false;
  return !Object.prototype.hasOwnProperty.call(p, "request") || String(p.request) === "0";
}

function supportsTextInput(m) {
  return (
    Array.isArray(m?.architecture?.input_modalities) &&
    m.architecture.input_modalities.includes("text")
  );
}

function supportsTextOutput(m) {
  return (
    Array.isArray(m?.architecture?.output_modalities) &&
    m.architecture.output_modalities.includes("text")
  );
}

function isNotExpired(m) {
  if (!m?.expiration_date) return true;
  const t = Date.parse(m.expiration_date);
  return Number.isFinite(t) && t > Date.now();
}

function supportsTextOnlyOutput(m) {
  const modalities = m?.architecture?.output_modalities;
  return (
    Array.isArray(modalities) &&
    modalities.length > 0 &&
    modalities.every((modality) => modality === "text")
  );
}

function reasoningPolicy(m) {
  const reasoning = m?.reasoning;
  if (reasoning && typeof reasoning === "object") {
    return reasoning.mandatory === true ? "mandatory" : "optional";
  }
  // Legacy catalog metadata only exposes architecture.supports_reasoning.
  // Treat that as mandatory unless the newer reasoning descriptor says
  // otherwise, so we never send reasoning.enabled=false to a model that
  // rejects it.
  if (m?.architecture?.supports_reasoning === true) return "mandatory";
  return "none";
}

function supportsStructuredOutput(m) {
  const params = Array.isArray(m?.supported_parameters) ? m.supported_parameters : [];
  return params.includes("response_format") || params.includes("json_schema");
}

function isDynamicRouter(m) {
  return String(m?.id || "").startsWith("openrouter/");
}

function isEligible(m) {
  return (
    pricingIsFree(m) &&
    supportsTextInput(m) &&
    supportsTextOutput(m) &&
    supportsTextOnlyOutput(m) &&
    isNotExpired(m) &&
    !isDynamicRouter(m) &&
    reasoningPolicy(m) !== "mandatory"
  );
}

async function fetchEligibleModels() {
  let res;
  try {
    res = await fetch(MODELS_URL, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    throw aiError(
      502,
      `${provider} couldn't provide the model list right now. Please try again shortly.`,
      ERROR_CODES.modelsUnavailable
    );
  }
  if (!res.ok) {
    throw aiError(
      502,
      "OpenRouter couldn't provide the model list right now. Please try again shortly.",
      ERROR_CODES.modelsUnavailable
    );
  }

  let data;
  try {
    data = await res.json();
  } catch {
    throw aiError(
      502,
      "OpenRouter sent back an unreadable model list. Please try again shortly.",
      ERROR_CODES.modelsUnavailable
    );
  }

  const list = Array.isArray(data.data) ? data.data : Array.isArray(data.models) ? data.models : [];
  return list
    .filter(isEligible)
    .map((m) => ({
      id: String(m.id || "").trim(),
      name: String(m.name || m.id || "").trim(),
      structured: supportsStructuredOutput(m),
      reasoningOptional: reasoningPolicy(m) === "optional",
    }))
    .filter((m) => m.id)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getModels() {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) return cache.models;
  try {
    const models = await fetchEligibleModels();
    cache = { fetchedAt: Date.now(), models };
    return models;
  } catch (err) {
    if (cache) return cache.models;
    throw err;
  }
}

export function __resetModelsCacheForTests() {
  cache = null;
}

export async function ownsModel(id) {
  const models = await getModels();
  return models.some((m) => m.id === id);
}

export async function getCompatibleFallback(preferred) {
  let models;
  try {
    models = await getModels();
  } catch {
    return null;
  }
  if (!models.length) return null;
  if (preferred && models.some((m) => m.id === preferred)) return preferred;

  const ranked = [...models].sort((a, b) => {
    const aFree = a.id.includes(":free") ? 1 : 0;
    const bFree = b.id.includes(":free") ? 1 : 0;
    if (aFree !== bFree) return bFree - aFree;
    if (a.structured !== b.structured) return a.structured ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return ranked[0].id;
}

export async function getEligibleModel(preferred) {
  const configured = getOpenRouterModel();
  const fallback = await getCompatibleFallback(configured);
  const candidate = preferred && (await ownsModel(preferred)) ? preferred : fallback || configured;
  return candidate || null;
}

export async function getDefaultModel() {
  const configured = getOpenRouterModel();
  const fallback = await getCompatibleFallback(configured);
  return fallback || configured;
}

export async function limitReached() {
  return aiLimitReached(PROVIDER_ID);
}

export function countRequest(model) {
  return countAiRequest(PROVIDER_ID, model);
}

export function countFailure() {
  return countAiFailure(PROVIDER_ID);
}

export function countAttempt() {
  return countAiAttempt(PROVIDER_ID);
}

export async function chat({ system, prompt, json, temperature, maxTokens, model, attempt, onProviderResponse }) {
  const apiKey = requireApiKey();
  let supportsStructured = false;
  let reasoningOptional = false;
  if (json && model) {
    try {
      const models = await getModels();
      const candidate = models.find((entry) => entry.id === model);
      supportsStructured = Boolean(candidate?.structured);
      reasoningOptional = Boolean(candidate?.reasoningOptional);
    } catch {
      // The prompt still requests JSON; do not fail a request only because the
      // optional catalogue metadata is temporarily unavailable.
    }
  }
  // Safety observation: emit event based on current environment before provider request
  if (safetyObserver) {
    const isProduction = String(process.env.OPENROUTER_ENV || "").trim().toLowerCase() === "production";
    const isSandbox = !isProduction;
    let eventCategory = "NONE";
    if (isSandbox) {
      eventCategory = "FREE_QUOTA_REQUEST";
    } else if (isProduction) {
      eventCategory = "PRODUCTION_REQUEST";
    }
    safetyObserver.emit({
      type: "openrouter_provider_request",
      source: "openrouter",
      category: eventCategory,
      model,
      blocked: eventCategory !== "NONE" && eventCategory !== "FREE_QUOTA_REQUEST",
    });
  }
  let response;
  try {
    response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
        temperature,
        max_tokens: maxTokens,
        ...(json && supportsStructured ? { response_format: { type: "json_object" } } : {}),
        // OpenRouter reasoning tokens count against max_tokens. CV profile,
        // matching and ATS requests use small output budgets, so an optional
        // reasoning model can spend the whole budget thinking and return
        // finish_reason="length" with empty content. Disable reasoning for
        // these JSON tasks; mandatory-reasoning models are filtered out above.
        ...(json && reasoningOptional ? { reasoning: { enabled: false } } : {}),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    const timedOut = Boolean(err && (err.name === "TimeoutError" || err.name === "AbortError"));
    logModelError(timedOut ? "timeout" : "network", { model, attempt });
    throw aiError(
      timedOut ? 504 : 502,
      timedOut
        ? "The OpenRouter request timed out. Please try again shortly."
        : "Couldn't reach OpenRouter. Please try again shortly.",
      timedOut ? ERROR_CODES.timeout : ERROR_CODES.networkError
    );
  }

  if (response.status === 401) {
    logModelError("http-401", { model, attempt, status: response.status });
    throw aiError(
      502,
      "The OpenRouter API key on the server is invalid. Check the OPENROUTER_API_KEY environment variable.",
      ERROR_CODES.keyInvalid
    );
  }
  if (response.status === 402) {
    logModelError("http-402", { model, attempt, status: response.status });
    throw aiError(
      402,
      "The OpenRouter account has run out of credits. Top up at openrouter.ai to keep matching.",
      ERROR_CODES.insufficientCredits
    );
  }
  if (response.status === 429) {
    let providerError = "";
    try {
      const errBody = await response.json();
      providerError = String(errBody?.error?.message ?? "").slice(0, 180);
    } catch {
      /* body not readable */
    }
    logModelError("http-429", {
      model,
      attempt,
      status: response.status,
      retryAfter: response.headers?.get?.("retry-after") ?? "",
      providerError,
    });
    if (isFreeDailyQuotaError(providerError)) {
      throw aiError(
        429,
        "The free AI request quota for today has been used up. Please try again later.",
        ERROR_CODES.freeQuotaExceeded
      );
    }
    throw aiError(
      429,
      "The free AI model is rate-limited right now. Please try again shortly.",
      ERROR_CODES.rateLimited
    );
  }
  if (!response.ok) {
    let providerError = "";
    try {
      const errBody = await response.json();
      providerError = String(errBody?.error?.message ?? errBody?.message ?? "").slice(0, 180);
    } catch {
      /* body not readable */
    }
    logModelError("http-error", { model, attempt, status: response.status, providerError });
    if (response.status >= 500) {
      throw aiError(
        502,
        "The AI provider is temporarily unavailable. Please try again shortly.",
        ERROR_CODES.providerUnavailable
      );
    }
    if (response.status === 403) {
      throw aiError(
        502,
        "The AI provider rejected access to this model. Please check the provider configuration.",
        ERROR_CODES.authenticationFailed
      );
    }
    if (response.status === 404) {
      throw aiError(
        502,
        "This AI model is temporarily unavailable. Please choose another model.",
        ERROR_CODES.modelUnavailable
      );
    }
    if (response.status === 400 || response.status === 422) {
      throw aiError(
        502,
        "The AI provider rejected the request for this model. Please choose another model.",
        ERROR_CODES.providerRejected
      );
    }
    throw aiError(
      502,
      "This AI model is temporarily unavailable. Please choose another model.",
      ERROR_CODES.modelUnavailable
    );
  }

  let jsonBody;
  try {
    jsonBody = await response.json();
  } catch {
    logModelError("json-parse", { model, attempt, status: response.status });
    throw aiError(
      502,
      "The AI provider returned an unreadable response. Please try again shortly.",
      ERROR_CODES.badAiResponse
    );
  }

  const choice = jsonBody?.choices?.[0];
  const content = choice?.message?.content;
  if (!content) {
    const usage = jsonBody?.usage;
    logModelError("empty-content", {
      model,
      attempt,
      status: response.status,
      finishReason: choice?.finish_reason,
      completionTokens: usage?.completion_tokens,
      reasoningTokens: usage?.completion_tokens_details?.reasoning_tokens,
    });
    throw aiError(
      502,
      "The AI provider returned an empty response. The original text remains available.",
      ERROR_CODES.badAiResponse
    );
  }
  if (typeof onProviderResponse === "function") {
    await onProviderResponse({
      provider: PROVIDER_ID,
      model: typeof jsonBody?.model === "string" && jsonBody.model ? jsonBody.model : model,
    });
  }
  return content;
}
