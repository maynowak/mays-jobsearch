// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listSubscriptions } from "../../api/_lib/alerts.mjs";
import { fetchFilteredJobs } from "../../api/_lib/sources/arbeitnow.mjs";
import handler from "../../api/cron/digest.mjs";
import { acquireSingleFlight, releaseSingleFlight } from "../../api/_lib/lock.mjs";
import { cacheSetNx } from "../../api/_lib/cache.mjs";

vi.mock("../../api/_lib/alerts.mjs", () => ({ listSubscriptions: vi.fn() }));
vi.mock("../../api/_lib/sources/arbeitnow.mjs", () => ({ fetchFilteredJobs: vi.fn() }));
vi.mock("../../api/_lib/cache.mjs", () => ({ cacheSetNx: vi.fn() }));
vi.mock("../../api/_lib/lock.mjs", () => ({
  singleFlightKey: () => "test-digest-lock",
  acquireSingleFlight: vi.fn(),
  releaseSingleFlight: vi.fn(),
}));

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(key, value) { this.headers[key] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; },
  };
}

function req(method = "GET", headers = {}) {
  return { method, headers };
}

const subscription = { email: "person@example.test", city: "Berlin", targetRole: "Engineer", skills: "Java", verified: true };
const job = {
  title: "Engineer",
  company_name: "Example",
  location: ["Berlin"],
  remote: false,
  tags: ["Java"],
  url: "https://example.test/job",
};

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "test-cron-secret");
  vi.stubEnv("ALERTS_DIGEST_ENABLED", "true");
  vi.stubEnv("RESEND_API_KEY", "test-resend-key");
  vi.stubEnv("DIGEST_FROM", "digest@example.test");
  acquireSingleFlight.mockResolvedValue({ status: "acquired", token: "test-token" });
  releaseSingleFlight.mockResolvedValue(true);
  cacheSetNx.mockResolvedValue("OK");
  listSubscriptions.mockResolvedValue([subscription]);
  fetchFilteredJobs.mockResolvedValue({ jobs: [job] });
  global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: "email-1" }) });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  delete global.fetch;
});

describe("JM-SEC-CRON-DIGEST-01 fail-closed authentication", () => {
  it("returns 503 and does no data work when CRON_SECRET is missing", async () => {
    delete process.env.CRON_SECRET;
    const res = response();
    await handler(req("GET", { authorization: "Bearer anything" }), res);
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ error: "Cron is not configured.", code: "missing_config" });
    expect(listSubscriptions).not.toHaveBeenCalled();
    expect(fetchFilteredJobs).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it.each(["GET", "POST"])("rejects a header-only x-vercel-cron request on %s", async (method) => {
    const res = response();
    await handler(req(method, { "x-vercel-cron": "1" }), res);
    expect(res.statusCode).toBe(401);
    expect(listSubscriptions).not.toHaveBeenCalled();
    expect(fetchFilteredJobs).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rejects a wrong bearer token and does not read subscribers", async () => {
    const res = response();
    await handler(req("GET", { authorization: "Bearer wrong" }), res);
    expect(res.statusCode).toBe(401);
    expect(listSubscriptions).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it.each(["GET", "POST"])("accepts an authenticated %s run and omits subscriber PII from the response", async (method) => {
    const res = response();
    await handler(req(method, { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ ok: true, checked: 1, sent: 1, skipped: 0, errors: 0 });
    expect(JSON.stringify(res.body)).not.toContain(subscription.email);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects unsupported methods without touching subscriptions", async () => {
    const res = response();
    await handler(req("PUT", { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(405);
    expect(listSubscriptions).not.toHaveBeenCalled();
  });

  it("pauses without data work unless the secure digest flag is explicitly enabled", async () => {
    delete process.env.ALERTS_DIGEST_ENABLED;
    const res = response();
    await handler(req("GET", { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ ok: true, paused: true, checked: 0, sent: 0 });
    expect(cacheSetNx).not.toHaveBeenCalled();
    expect(listSubscriptions).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("returns busy without data work when another digest owns the lock", async () => {
    acquireSingleFlight.mockResolvedValue({ status: "busy" });
    const res = response();
    await handler(req("GET", { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(409);
    expect(listSubscriptions).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("fails closed when the digest lock store is unavailable", async () => {
    acquireSingleFlight.mockResolvedValue({ status: "unavailable" });
    const res = response();
    await handler(req("GET", { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(503);
    expect(listSubscriptions).not.toHaveBeenCalled();
  });
});

describe("JM-SEC-CRON-DIGEST-01 data minimization and output safety", () => {
  it("escapes digest HTML and refuses javascript URLs", async () => {
    fetchFilteredJobs.mockResolvedValue({
      jobs: [{ ...job, title: "<img src=x onerror=alert(1)>", company_name: "<b>Example</b>", url: "javascript:alert(1)" }],
    });
    const res = response();
    await handler(req("GET", { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(body.html).toContain("&lt;b&gt;Example&lt;/b&gt;");
    expect(body.html).not.toContain("<img");
    expect(body.html).not.toContain("javascript:");
  });

  it("does not return or log provider error details or subscriber PII", async () => {
    global.fetch.mockResolvedValue({ ok: false, json: async () => ({ message: "provider-person@example.test leaked" }) });
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = response();
    await handler(req("GET", { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ ok: true, checked: 1, sent: 0, errors: 1 });
    expect(JSON.stringify(res.body)).not.toContain("provider-person@example.test");
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("does not resend to a recipient already claimed today and keeps the email out of the key", async () => {
    cacheSetNx.mockResolvedValue(null);
    const res = response();
    await handler(req("GET", { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ checked: 1, sent: 0, skipped: 1, errors: 0 });
    expect(global.fetch).not.toHaveBeenCalled();
    const key = cacheSetNx.mock.calls[0][0];
    expect(key).not.toContain(subscription.email);
    expect(key).toMatch(/^mj-cron-digest:sent:/);
  });

  it("keeps failed job/subscriber processing out of HTTP responses", async () => {
    fetchFilteredJobs.mockRejectedValue(new Error(`failure for ${subscription.email}`));
    const res = response();
    await handler(req("GET", { authorization: "Bearer test-cron-secret" }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.errors).toBe(1);
    expect(JSON.stringify(res.body)).not.toContain(subscription.email);
  });
});
