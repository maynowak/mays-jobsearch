// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  SITE_ORIGIN,
  buildResultFile,
  canonicalUrl,
  runIndexNow,
  writeResultFile,
} from "../../scripts/seo/indexnow.mjs";

const root = process.cwd();

function fetchWith(status) {
  return vi.fn(async () => ({ status }));
}

describe("IndexNow HTTP status boundary", () => {
  it.each([200, 202])("accepts and classifies status %s", async (status) => {
    const result = await runIndexNow({
      urls: [canonicalUrl("/")], submit: true, fetchImpl: fetchWith(status), log: vi.fn(), root,
    });
    expect(result.status).toBe(status);
    expect(result.accepted).toBe(true);
    expect(result.statusClass).toBe(status === 200 ? "accepted" : "processing");
  });

  it.each([99, 600, Number.NaN, "not-a-number"])("rejects invalid status %s", async (status) => {
    await expect(runIndexNow({
      urls: [canonicalUrl("/")], submit: true, fetchImpl: fetchWith(status), log: vi.fn(), root,
    })).rejects.toThrow(/invalid HTTP status/);
  });

  it("persists only fixed status classes, never arbitrary network status", () => {
    expect(buildResultFile({ submitted: true, accepted: true, statusClass: "processing", urls: [canonicalUrl("/")] }).status).toBe(202);
    expect(buildResultFile({ submitted: true, accepted: true, statusClass: "accepted", urls: [canonicalUrl("/")] }).status).toBe(200);
    expect(buildResultFile({ submitted: true, accepted: false, statusClass: "not_accepted", urls: [canonicalUrl("/")] }).status).toBe(0);
    expect(buildResultFile({ submitted: false, accepted: false, statusClass: null, urls: [] })).toEqual({
      submitted: false, accepted: false, status: 0, urls: [], indexingStatus: "not verified",
    });
  });

  it("rejects non-public URLs in the persisted schema", () => {
    expect(() => buildResultFile({ submitted: false, accepted: false, statusClass: null, urls: ["https://mays-job-matcher.vercel.app/"] })).toThrow(/non-public/);
  });
});

describe("IndexNow result-file path safety", () => {
  it("writes a sanitized root-level result file", () => {
    const dir = mkdtempSync(join(tmpdir(), "indexnow-safe-"));
    writeResultFile(dir, "indexnow-result.json", { submitted: true, accepted: true, statusClass: "accepted", urls: [canonicalUrl("/")] });
    const parsed = JSON.parse(readFileSync(join(dir, "indexnow-result.json"), "utf8"));
    expect(parsed).toEqual({ submitted: true, accepted: true, status: 200, urls: [canonicalUrl("/")], indexingStatus: "not verified" });
    rmSync(dir, { recursive: true, force: true });
  });

  it.each(["../escape.json", "nested/result.json", "/tmp/escape.json"])("rejects unsafe result path %s", (path) => {
    const dir = mkdtempSync(join(tmpdir(), "indexnow-path-"));
    expect(() => writeResultFile(dir, path, { submitted: false, accepted: false, statusClass: null, urls: [] })).toThrow(/result-file/);
    rmSync(dir, { recursive: true, force: true });
  });

  it("rejects a symlink result file", () => {
    const dir = mkdtempSync(join(tmpdir(), "indexnow-link-"));
    const outsideDir = mkdtempSync(join(tmpdir(), "indexnow-outside-"));
    const outside = join(outsideDir, "outside.json");
    writeFileSync(outside, "outside", "utf8");
    symlinkSync(outside, join(dir, "indexnow-result.json"));
    expect(() => writeResultFile(dir, "indexnow-result.json", { submitted: false, accepted: false, statusClass: null, urls: [] })).toThrow(/symbolic link/);
    rmSync(dir, { recursive: true, force: true });
    rmSync(outsideDir, { recursive: true, force: true });
  });
});

describe("IndexNow submit-source allowlist", () => {
  it("rejects a traversal-derived mapped URL before any network call", async () => {
    const fetchImpl = vi.fn();
    await expect(runIndexNow({
      changedFiles: ["public/berufsfelder/../../secret/index.html"],
      submit: true, fetchImpl, log: vi.fn(), root,
    })).rejects.toThrow(/unsafe changed-file path/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects non-canonical textual forms even when URL parsing normalizes them", async () => {
    const fetchImpl = vi.fn();
    for (const value of [
      "https://WWW.mays-job-matcher.app/",
      "https://www.mays-job-matcher.app:443/",
      "https://www.mays-job-matcher.app/%2e%2e/",
    ]) {
      await expect(runIndexNow({ urls: [value], submit: true, fetchImpl, log: vi.fn(), root })).rejects.toThrow(/non-canonical or non-public/);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("keeps valid canonical mapped URLs", async () => {
    const result = await runIndexNow({ changedFiles: ["index.html"], submit: false, log: vi.fn(), root });
    expect(result.urls).toEqual([`${SITE_ORIGIN}/`]);
  });
});
