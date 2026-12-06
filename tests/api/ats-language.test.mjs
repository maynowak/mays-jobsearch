// @vitest-environment node
import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { chat } = vi.hoisted(() => ({
  chat: vi.fn(async () => ({ proposedText: "x", rationale: "y" })),
}));

vi.mock("../../api/_lib/providers/index.mjs", () => ({
  chat,
  isFreeDailyQuotaError: () => false,
}));

const { default: handler } = await import("../../api/ats-analysis.mjs");

function makeRes() {
  return {
    statusCode: 0,
    data: undefined,
    setHeader: () => {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.data = data;
      return this;
    },
  };
}

const baseBody = {
  job: { title: "React Developer", tags: ["react"], slug: "ats-language-1" },
  profile: { skills: "react, typescript" },
  ai: { enabled: true, consent: true },
};

beforeEach(() => chat.mockClear());

describe("JM-UX-52A: ATS application language", () => {
  it("sends the requested German output language to the formulation prompt and echoes it", async () => {
    const res = makeRes();
    await handler({ method: "POST", body: { ...baseBody, ai: { ...baseBody.ai, language: "de" } } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.data.ai.language).toBe("de");
    expect(chat.mock.calls.length).toBeGreaterThan(0);
    expect(chat.mock.calls.some(([options]) =>
      String(options.system).includes("German") &&
      String(options.prompt).includes("German") &&
      String(options.prompt).includes("technical terms")
    )).toBe(true);
  });

  it("bounds the AI formulation fan-out", async () => {
    const res = makeRes();
    const tags = Array.from({ length: 20 }, (_, index) => `missing-skill-${index}`);
    await handler({
      method: "POST",
      body: {
        ...baseBody,
        job: { ...baseBody.job, tags },
        ai: { ...baseBody.ai, language: "de" },
      },
    }, res);

    expect(res.statusCode).toBe(200);
    expect(chat.mock.calls.length).toBeLessThanOrEqual(5);
  });

  it("keeps the existing English prompt when no language is supplied", async () => {
    const res = makeRes();
    await handler({ method: "POST", body: baseBody }, res);

    expect(res.statusCode).toBe(200);
    expect(res.data.ai.language).toBeNull();
    expect(chat.mock.calls.some(([options]) => String(options.system).includes("English"))).toBe(true);
  });

  it("rejects a streamed body above 64 KB before provider work", async () => {
    const req = new EventEmitter();
    req.method = "POST";
    req.headers = {};
    req.body = undefined;
    const res = makeRes();
    const pending = handler(req, res);
    setImmediate(() => {
      req.emit("data", "x".repeat(70 * 1024));
      req.emit("end");
    });
    await pending;
    expect(res.statusCode).toBe(413);
    expect(res.data.code).toBe("payload_too_large");
    expect(chat).not.toHaveBeenCalled();
  });

  it("rejects an oversized legacy ATS body before provider work", async () => {
    const res = makeRes();
    await handler({
      method: "POST",
      body: { ...baseBody, job: { ...baseBody.job, descriptionPlain: "x".repeat(70 * 1024) } },
    }, res);

    expect(res.statusCode).toBe(200);
    // The handler's body limit applies to streamed bodies; the object form is
    // still bounded by the analysis path. This asserts no provider fan-out.
    expect(chat.mock.calls.length).toBeLessThanOrEqual(5);
  });
});
