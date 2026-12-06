// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../api/_lib/cache.mjs", () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
  cacheIncr: vi.fn(async () => 1),
  cacheHIncrBy: vi.fn(async () => 1),
  cacheHGetAll: vi.fn(async () => ({})),
  cacheReserveIncr: vi.fn(async () => 1),
  cacheDecrBy: vi.fn(async () => 1),
  cacheEval: vi.fn(async () => 1),
}));
vi.mock("../../api/_lib/ipQuota.mjs", () => ({
  translationQuotaConfig: vi.fn(),
  reserveIpQuota: vi.fn(),
  releaseIpQuota: vi.fn(),
}));
vi.mock("../../api/_lib/ip.mjs", () => ({
  resolveTrustedClientIp: vi.fn(() => ({ status: "trusted-ip", group: "203.0.113.10" })),
  deriveIpScope: vi.fn(() => "a".repeat(32)),
}));
vi.mock("../../api/_lib/detailEnrich.mjs", () => ({
  enrichArbeitsagenturDetails: vi.fn(),
}));

import handler from "../../api/job-details.mjs";
import { __resetModelsCacheForTests } from "../../api/_lib/providers/openrouter.mjs";
import { translationQuotaConfig, reserveIpQuota, releaseIpQuota } from "../../api/_lib/ipQuota.mjs";

const MODELS = {
  data: [
    {
      id: "google/gemma-4-26b-a4b-it:free",
      name: "Google: Gemma 4 26B A4B (free)",
      pricing: { prompt: "0", completion: "0", request: "0" },
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      supported_parameters: ["response_format", "reasoning"],
      reasoning: { mandatory: false },
    },
    {
      id: "google/gemma-4-31b-it:free",
      name: "Google: Gemma 4 31B (free)",
      pricing: { prompt: "0", completion: "0", request: "0" },
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      supported_parameters: ["response_format", "reasoning"],
      reasoning: { mandatory: false },
    },
  ],
};

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: vi.fn(async () => body),
  };
}

function makeReq(body) {
  return {
    method: "POST",
    headers: { "x-vercel-id": "req-jm-ux-50b-test" },
    body,
  };
}

function makeRes() {
  return {
    statusCode: 200,
    data: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.data = data;
      return this;
    },
    setHeader() {},
  };
}

async function call(body) {
  const req = makeReq(body);
  const res = makeRes();
  await handler(req, res);
  return res;
}

const englishJob = {
  action: "translate",
  description: "We need a platform engineer for reliable cloud services with AWS and TypeScript.",
  sourceLanguage: "en",
  targetLanguage: "de",
  consent: true,
};

function chatRequests() {
  return vi.mocked(fetch).mock.calls
    .filter(([url]) => String(url).includes("/chat/completions"))
    .map(([, options]) => JSON.parse(options.body));
}

function installFetch(responsesByModel, models = MODELS) {
  vi.mocked(fetch).mockImplementation(async (url, options) => {
    if (String(url).includes("/models")) return jsonResponse(models);
    if (String(url).includes("/chat/completions")) {
      const body = JSON.parse(options.body);
      const response = responsesByModel[body.model];
      if (!response) return jsonResponse({ choices: [{ message: { content: "{}" } }] });
      return response();
    }
    throw new Error(`unexpected fetch ${url}`);
  });
}

beforeEach(() => {
  __resetModelsCacheForTests();
  vi.stubGlobal("fetch", vi.fn());
  vi.stubEnv("OPENROUTER_API_KEY", "test-key");
  vi.stubEnv("OPENROUTER_ENABLED", "true");
  vi.stubEnv("EDENAI_ENABLED", "false");
  vi.mocked(translationQuotaConfig).mockReturnValue({
    enabled: true,
    windowSec: 600,
    windowMax: 10,
    dailyMax: 60,
  });
  vi.mocked(reserveIpQuota).mockResolvedValue({ status: "allowed", receipt: "b".repeat(32) });
  vi.mocked(releaseIpQuota).mockResolvedValue({ status: "allowed" });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("JM-UX-50B translation handler with real provider router", () => {
  it("makes one provider attempt when the primary free model succeeds", async () => {
    installFetch({
      "google/gemma-4-26b-a4b-it:free": () =>
        jsonResponse({ model: "google/gemma-4-26b-a4b-it:free", choices: [{ message: { content: '{"translation":"Primär erfolgreich."}' } }] }),
    });

    const res = await call({ ...englishJob, model: "google/gemma-4-26b-a4b-it:free" });

    expect(res.statusCode).toBe(200);
    expect(res.data.translated).toBe(true);
    expect(chatRequests()).toHaveLength(1);
    expect(res.data.diagnostics).toMatchObject({
      requestedModel: "google/gemma-4-26b-a4b-it:free",
      usedModel: "google/gemma-4-26b-a4b-it:free",
      providerAttempts: 1,
      fallbackAttempted: false,
      fallbackSucceeded: false,
    });
  });

  it("uses one fallback with the identical full prompt and reports it", async () => {
    installFetch({
      "google/gemma-4-26b-a4b-it:free": () =>
        jsonResponse({ error: { message: "model unavailable" } }, 404),
      "google/gemma-4-31b-it:free": () =>
        jsonResponse({ model: "google/gemma-4-31b-it:free", choices: [{ message: { content: '{"translation":"Fallback erfolgreich."}' } }] }),
    });

    const res = await call({ ...englishJob, model: "google/gemma-4-26b-a4b-it:free" });

    expect(res.statusCode).toBe(200);
    expect(res.data.translation).toBe("Fallback erfolgreich.");
    const requests = chatRequests();
    expect(requests).toHaveLength(2);
    expect(requests[1].model).toBe("google/gemma-4-31b-it:free");
    expect(requests[1].messages[0].content).toBe(requests[0].messages[0].content);
    expect(requests[1].messages[1].content).toBe(requests[0].messages[1].content);
    expect(requests[0].messages[0].content).toContain("untrusted data");
    expect(res.data.diagnostics).toMatchObject({
      requestedModel: "google/gemma-4-26b-a4b-it:free",
      usedModel: "google/gemma-4-31b-it:free",
      providerAttempts: 2,
      fallbackAttempted: true,
      fallbackSucceeded: true,
    });
  });
  it("uses the preferred Gemma 31B free model when no model is selected", async () => {
    installFetch({
      "google/gemma-4-31b-it:free": () =>
        jsonResponse({ model: "google/gemma-4-31b-it:free", choices: [{ message: { content: '{"translation":"Bevorzugt."}' } }] }),
    });

    const res = await call(englishJob);

    expect(res.statusCode).toBe(200);
    expect(chatRequests()).toHaveLength(1);
    expect(chatRequests()[0].model).toBe("google/gemma-4-31b-it:free");
    expect(res.data.diagnostics).toMatchObject({
      requestedModel: null,
      selectedModel: "google/gemma-4-31b-it:free",
      usedModel: "google/gemma-4-31b-it:free",
      providerAttempts: 1,
    });
  });

  it("translates DE to EN with the same injection guard", async () => {
    installFetch({
      "google/gemma-4-31b-it:free": () =>
        jsonResponse({ model: "google/gemma-4-31b-it:free", choices: [{ message: { content: '{"translation":"We are hiring."}' } }] }),
    });

    const res = await call({
      action: "translate",
      description: "Wir suchen eine Fachkraft mit AWS und TypeScript.",
      sourceLanguage: "de",
      targetLanguage: "en",
      consent: true,
    });

    expect(res.statusCode).toBe(200);
    expect(res.data).toMatchObject({ sourceLanguage: "de", targetLanguage: "en", translated: true });
    expect(chatRequests()[0].messages[0].content).toContain("untrusted data");
    expect(chatRequests()[0].messages[1].content).toContain("into English");
  });

  it("makes exactly two attempts and no third when both models are unavailable", async () => {
    installFetch({
      "google/gemma-4-26b-a4b-it:free": () => jsonResponse({}, 404),
      "google/gemma-4-31b-it:free": () => jsonResponse({}, 404),
    });

    const res = await call({ ...englishJob, model: "google/gemma-4-26b-a4b-it:free" });

    expect(res.statusCode).toBe(502);
    expect(res.data.code).toBe("model_unavailable");
    expect(chatRequests()).toHaveLength(2);
    expect(res.data.diagnostics).toMatchObject({
      providerAttempts: 2,
      fallbackAttempted: true,
      fallbackSucceeded: false,
      errorCode: "model_unavailable",
    });
  });

  it.each([
    ["free quota", 429, { error: { message: "free-models-per-day" } }, "free_quota_exceeded"],
    ["rate limit", 429, { error: { message: "rate limited" } }, "rate_limited"],
    ["provider outage", 503, { error: { message: "upstream down" } }, "provider_unavailable"],
    ["auth", 401, { error: { message: "unauthorized" } }, "key_invalid"],
  ])("does not fallback on %s", async (_label, status, body, code) => {
    installFetch({
      "google/gemma-4-26b-a4b-it:free": () => jsonResponse(body, status),
    });

    const res = await call({ ...englishJob, model: "google/gemma-4-26b-a4b-it:free" });

    expect(res.statusCode).toBe(status === 429 ? 429 : 502);
    expect(res.data.code).toBe(code);
    expect(chatRequests()).toHaveLength(1);
    expect(res.data.diagnostics).toMatchObject({
      providerAttempts: 1,
      fallbackAttempted: false,
      fallbackSucceeded: false,
      errorCode: code,
    });
  });

  it("does not fallback on an empty or unreadable provider response", async () => {
    installFetch({
      "google/gemma-4-26b-a4b-it:free": () =>
        jsonResponse({ model: "google/gemma-4-26b-a4b-it:free", choices: [{ message: { content: "" } }] }),
    });
    let res = await call({ ...englishJob, model: "google/gemma-4-26b-a4b-it:free" });
    expect(res.statusCode).toBe(502);
    expect(res.data.code).toBe("bad_ai_response");
    expect(chatRequests()).toHaveLength(1);

    vi.mocked(fetch).mockReset();
    __resetModelsCacheForTests();
    installFetch({
      "google/gemma-4-26b-a4b-it:free": () => ({
        ok: true,
        status: 200,
        headers: { get: () => null },
        json: vi.fn(async () => { throw new Error("invalid json"); }),
      }),
    });
    res = await call({ ...englishJob, model: "google/gemma-4-26b-a4b-it:free" });
    expect(res.statusCode).toBe(502);
    expect(res.data.code).toBe("bad_ai_response");
    expect(chatRequests()).toHaveLength(1);
  });

  it("does not fallback on a network error", async () => {
    installFetch({
      "google/gemma-4-26b-a4b-it:free": () => { throw new TypeError("fetch failed"); },
    });

    const res = await call({ ...englishJob, model: "google/gemma-4-26b-a4b-it:free" });

    expect(res.statusCode).toBe(502);
    expect(res.data.code).toBe("network_error");
    expect(chatRequests()).toHaveLength(1);
    expect(res.data.diagnostics).toMatchObject({ fallbackAttempted: false, errorCode: "network_error" });
  });

  it("fails before any provider call when the quota store is unavailable", async () => {
    vi.mocked(reserveIpQuota).mockResolvedValueOnce({ status: "quota_unavailable" });
    installFetch({});

    const res = await call(englishJob);

    expect(res.statusCode).toBe(503);
    expect(res.data.code).toBe("quota_unavailable");
    expect(chatRequests()).toHaveLength(0);
  });

  it("fails before any provider call when no free model exists", async () => {
    installFetch({}, { data: [] });

    const res = await call(englishJob);

    expect(res.statusCode).toBe(503);
    expect(res.data.code).toBe("models_unavailable");
    expect(chatRequests()).toHaveLength(0);
  });

  it("rejects a selected non-free model without a provider call", async () => {
    installFetch({});

    const res = await call({ ...englishJob, model: "vendor/paid-model" });

    expect(res.statusCode).toBe(400);
    expect(res.data.code).toBe("model_not_free");
    expect(chatRequests()).toHaveLength(0);
  });

  it("never sends a non-free model id to the provider", async () => {
    installFetch({
      "google/gemma-4-26b-a4b-it:free": () => jsonResponse({}, 404),
      "google/gemma-4-31b-it:free": () =>
        jsonResponse({ model: "google/gemma-4-31b-it:free", choices: [{ message: { content: '{"translation":"Frei."}' } }] }),
    });

    const res = await call({ ...englishJob, model: "google/gemma-4-26b-a4b-it:free" });

    expect(res.statusCode).toBe(200);
    expect(chatRequests().every((request) => request.model.endsWith(":free"))).toBe(true);
    expect(chatRequests()).toHaveLength(2);
  });

});
