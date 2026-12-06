// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listSubscriptions, saveSubscription, deleteSubscription } from "../../api/_lib/alerts.mjs";
import handler from "../../api/alerts.mjs";

vi.mock("../../api/_lib/alerts.mjs", () => ({
  listSubscriptions: vi.fn(),
  saveSubscription: vi.fn(),
  deleteSubscription: vi.fn(),
}));

function res() {
  return {
    statusCode: 200,
    body: undefined,
    headers: {},
    setHeader(k, v) { this.headers[k] = v; return this; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
    end() { return this; },
  };
}

function req(method, body = {}) {
  return { method, body, headers: {} };
}

beforeEach(() => {
  delete process.env.ALERTS_MUTATIONS_ENABLED;
  listSubscriptions.mockResolvedValue([]);
});
afterEach(() => vi.resetAllMocks());

describe("JM-SEC-ALERTS-CONTAINMENT-01", () => {
  it.each(["POST", "DELETE", "GET"])("fails closed for %s while mutations are disabled", async (method) => {
    const r = res();
    await handler(req(method, { email: "other@example.test" }), r);
    expect(r.statusCode).toBe(503);
    expect(r.body).toEqual({
      error: "Job alerts are temporarily unavailable. Please try again later.",
      code: "alerts_unavailable",
    });
    expect(saveSubscription).not.toHaveBeenCalled();
    expect(deleteSubscription).not.toHaveBeenCalled();
    expect(listSubscriptions).not.toHaveBeenCalled();
  });

  it("stays fail-closed even when ALERTS_MUTATIONS_ENABLED=true", async () => {
    process.env.ALERTS_MUTATIONS_ENABLED = "true";
    const r = res();
    await handler(req("POST", { email: "person@example.test", skills: "Java" }), r);
    expect(r.statusCode).toBe(503);
    expect(saveSubscription).not.toHaveBeenCalled();
    expect(deleteSubscription).not.toHaveBeenCalled();
  });

  it("permits no destructive action even with an unverified/invalid email", async () => {
    const r = res();
    await handler(req("DELETE", { email: "victim@example.test" }), r);
    expect(r.statusCode).toBe(503);
    expect(deleteSubscription).not.toHaveBeenCalled();
  });
});
