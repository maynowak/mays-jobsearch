// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../api/_lib/cache.mjs", () => ({
  cacheGet: vi.fn(async () => null),
  cacheSet: vi.fn(async () => undefined),
  cacheDel: vi.fn(async () => undefined),
  cacheIncr: vi.fn(async () => 1),
  cacheHIncrBy: vi.fn(async () => 1),
  cacheHGetAll: vi.fn(async () => ({})),
}));

import {
  __resetModelsCacheForTests,
  chat,
  getModels,
} from "../../api/_lib/providers/openrouter.mjs";

const OPENROUTER_MODELS = {
  data: [
    {
      id: "dots-studio/dots-3-note-preview:free",
      name: "Dots 3 Note",
      pricing: { prompt: "0", completion: "0", request: "0" },
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      supported_parameters: ["response_format", "reasoning"],
      reasoning: { mandatory: false },
    },
    {
      id: "nvidia/nemotron-3.5-super-vl:free",
      name: "Nemotron Super VL",
      pricing: { prompt: "0", completion: "0", request: "0" },
      architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
      supported_parameters: ["response_format", "reasoning"],
      reasoning: { mandatory: false },
    },
    {
      id: "cohere/north-mini-code:free",
      name: "North Mini",
      pricing: { prompt: "0", completion: "0", request: "0" },
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      supported_parameters: ["reasoning"],
      reasoning: { mandatory: false },
    },
    {
      id: "liquid/mandatory-reasoning:free",
      name: "Mandatory Reasoning",
      pricing: { prompt: "0", completion: "0", request: "0" },
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      supported_parameters: ["reasoning"],
      reasoning: { mandatory: true },
    },
    {
      id: "openrouter/free",
      name: "OpenRouter Free Router",
      pricing: { prompt: "0", completion: "0", request: "0" },
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      supported_parameters: ["response_format", "reasoning"],
    },
    {
      id: "google/lyria-music-preview",
      name: "Music Preview",
      pricing: { prompt: "0", completion: "0", request: "0" },
      architecture: { input_modalities: ["text"], output_modalities: ["text", "audio"] },
      supported_parameters: ["response_format"],
    },
    {
      id: "missing/pricing-model",
      name: "Missing Pricing",
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      supported_parameters: [],
    },
    {
      id: "anthropic/claude-3-haiku",
      name: "Claude Haiku",
      pricing: { prompt: "0.000005", completion: "0.000015", request: "0" },
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      supported_parameters: [],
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

beforeEach(() => {
  __resetModelsCacheForTests();
  vi.stubGlobal("fetch", vi.fn());
  vi.stubEnv("OPENROUTER_API_KEY", "prod-key");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("OpenRouter chat", () => {
  it("sendet OpenAI-kompatible Anfragen an /chat/completions", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ choices: [{ message: { content: "Hallo" } }] })
    );
    const result = await chat({
      system: "sys",
      prompt: "prompt",
      json: false,
      model: "dots-studio/dots-3-note-preview:free",
    });
    expect(result).toBe("Hallo");
    const [url, opts] = vi.mocked(fetch).mock.calls[0];
    expect(url).toContain("/chat/completions");
    const body = JSON.parse(opts.body);
    expect(body.model).toBe("dots-studio/dots-3-note-preview:free");
  });

  it("sendet response_format nur an Modelle mit Structured-Output-Unterstützung", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(OPENROUTER_MODELS))
      .mockResolvedValueOnce(jsonResponse({ choices: [{ message: { content: '{"skills":[]}' } }] }));

    await chat({
      system: "sys",
      prompt: "prompt",
      json: true,
      model: "cohere/north-mini-code:free",
    });

    const [, opts] = vi.mocked(fetch).mock.calls[1];
    const body = JSON.parse(opts.body);
    expect(body.response_format).toBeUndefined();
  });

  it("deaktiviert Reasoning-Tokens bei optionalen Reasoning-Modellen", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(OPENROUTER_MODELS))
      .mockResolvedValueOnce(jsonResponse({ choices: [{ message: { content: '{"skills":[]}' } }] }));

    await chat({
      system: "sys",
      prompt: "prompt",
      json: true,
      model: "dots-studio/dots-3-note-preview:free",
    });

    const [, opts] = vi.mocked(fetch).mock.calls[1];
    const body = JSON.parse(opts.body);
    expect(body.reasoning).toEqual({ enabled: false });
  });

  it("mappt leeren Reasoning-Inhalt auf bad_ai_response und loggt finish_reason", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(OPENROUTER_MODELS))
      .mockResolvedValueOnce(
        jsonResponse({
          choices: [{ message: { content: "" }, finish_reason: "length" }],
          usage: { completion_tokens: 900, completion_tokens_details: { reasoning_tokens: 900 } },
        })
      );

    await expect(
      chat({
        system: "sys",
        prompt: "prompt",
        json: true,
        maxTokens: 900,
        model: "nvidia/nemotron-3.5-super-vl:free",
      })
    ).rejects.toMatchObject({ code: "bad_ai_response", status: 502 });

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("stage=empty-content")
    );
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("finish=length"));
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("reasoning_tokens=900"));
  });

  it("sendet bei Nicht-JSON-Anfragen kein reasoning-Feld", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse({ choices: [{ message: { content: "Hallo" } }] })
    );

    await chat({
      system: "sys",
      prompt: "prompt",
      json: false,
      model: "dots-studio/dots-3-note-preview:free",
    });

    const [, opts] = vi.mocked(fetch).mock.calls[0];
    const body = JSON.parse(opts.body);
    expect(body.reasoning).toBeUndefined();
  });

  it("mappt einen 5xx-Fehler auf provider_unavailable statt model_unavailable", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ error: { message: "upstream down" } }, 503));
    await expect(chat({ system: "s", prompt: "p", model: "m" })).rejects.toMatchObject({
      code: "provider_unavailable",
      status: 502,
    });
  });

  it("mappt einen 404-Modellfehler auf model_unavailable", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ error: { message: "not found" } }, 404));
    await expect(chat({ system: "s", prompt: "p", model: "m" })).rejects.toMatchObject({
      code: "model_unavailable",
      status: 502,
    });
  });

  it("mappt einen Nicht-Tages-429 auf rate_limited", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ error: { message: "rate limited" } }, 429));
    await expect(chat({ system: "s", prompt: "p", model: "m" })).rejects.toMatchObject({
      code: "rate_limited",
      status: 429,
    });
  });

  it("liefert das vom Provider bestätigte Modell an den Response-Callback", async () => {
    const onProviderResponse = vi.fn();
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ model: "provider/confirmed:free", choices: [{ message: { content: "Hallo" } }] })
    );
    await chat({
      system: "s",
      prompt: "p",
      model: "requested/free",
      onProviderResponse,
    });
    expect(onProviderResponse).toHaveBeenCalledWith({
      provider: "openrouter",
      model: "provider/confirmed:free",
    });
  });

  it("mappt einen Timeout (AbortSignal) auf timeout statt model_unavailable", async () => {
    const timeoutErr = new Error("The operation was aborted");
    timeoutErr.name = "TimeoutError";
    vi.mocked(fetch).mockRejectedValue(timeoutErr);
    await expect(chat({ system: "s", prompt: "p", model: "m" })).rejects.toMatchObject({
      code: "timeout",
      status: 504,
    });
  });

  it("mappt einen Netzwerkfehler auf network_error statt model_unavailable", async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError("fetch failed"));
    await expect(chat({ system: "s", prompt: "p", model: "m" })).rejects.toMatchObject({
      code: "network_error",
      status: 502,
    });
  });

  it("mappt 402 auf insufficient_credits", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ error: { message: "Insufficient credits" } }, 402)
    );
    await expect(chat({ system: "s", prompt: "p", model: "m" })).rejects.toMatchObject({
      code: "insufficient_credits",
      status: 402,
    });
  });
});

describe("OpenRouter model catalog", () => {
  it("markiert ausschließlich Modelle mit 0-Kosten-Pricing als free", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(OPENROUTER_MODELS));
    const models = await getModels();
    const ids = models.map((m) => m.id);
    expect(ids).toContain("dots-studio/dots-3-note-preview:free");
    expect(ids).toContain("cohere/north-mini-code:free");
    expect(ids).not.toContain("anthropic/claude-3-haiku");
    expect(ids).not.toContain("missing/pricing-model");
    expect(ids).not.toContain("liquid/mandatory-reasoning:free");
    expect(ids).not.toContain("openrouter/free");
    expect(ids).not.toContain("google/lyria-music-preview");
    expect(models.find((m) => m.id === "dots-studio/dots-3-note-preview:free")?.reasoningOptional).toBe(true);
  });
});
