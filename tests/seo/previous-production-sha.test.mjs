// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { findPreviousProductionSha } from "../../scripts/seo/previous-production-sha.mjs";

const apiBase = "https://api.github.com";
const repository = "maynowak/mays-jobsearch";

function mockFetch(deployments, statusesById) {
  return vi.fn(async (url) => {
    const value = String(url);
    if (value.includes(`/repos/${repository}/deployments?`) && !value.includes("/statuses")) {
      return { status: 200, json: async () => deployments };
    }
    const match = value.match(/deployments\/(\d+)\/statuses/);
    if (match) {
      return { status: 200, json: async () => statusesById[match[1]] ?? [] };
    }
    return { status: 404, json: async () => ({}) };
  });
}

describe("findPreviousProductionSha", () => {
  it("returns the previous successful matcher production deployment, skipping previews and the current SHA", async () => {
    const fetchImpl = mockFetch(
      [
        { id: 1, sha: "current", environment: "Production – mays-job-matcher", created_at: "2026-01-02T00:00:00Z" },
        { id: 2, sha: "previous", environment: "Production – mays-job-matcher", created_at: "2026-01-01T00:00:00Z" },
        { id: 3, sha: "preview", environment: "Preview – mays-job-matcher", created_at: "2026-01-01T12:00:00Z" },
      ],
      { 1: [{ state: "success", created_at: "2026-01-02T00:00:00Z" }], 2: [{ state: "success", created_at: "2026-01-01T00:00:00Z" }], 3: [{ state: "success", created_at: "2026-01-01T12:00:00Z" }] }
    );
    const sha = await findPreviousProductionSha({
      token: "t",
      repository,
      currentSha: "current",
      fetchImpl,
    });
    expect(sha).toBe("previous");
  });

  it("returns null when there is no earlier successful production deployment", async () => {
    const fetchImpl = mockFetch(
      [{ id: 1, sha: "current", environment: "Production – mays-job-matcher", created_at: "2026-01-02T00:00:00Z" }],
      { 1: [{ state: "success", created_at: "2026-01-02T00:00:00Z" }] }
    );
    const sha = await findPreviousProductionSha({
      token: "t",
      repository,
      currentSha: "current",
      fetchImpl,
    });
    expect(sha).toBeNull();
  });

  it("fails closed when required inputs are missing", async () => {
    await expect(
      findPreviousProductionSha({ token: "", repository, currentSha: "x" })
    ).rejects.toThrow(/required/);
  });
});
