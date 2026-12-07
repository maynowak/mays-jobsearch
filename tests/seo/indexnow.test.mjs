// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  INDEXNOW_ENDPOINT,
  PUBLIC_INDEXABLE_ROUTES,
  SITE_ORIGIN,
  buildPayload,
  canonicalUrl,
  isPublicIndexableUrl,
  loadIndexNowKey,
  mapChangedFilesToUrls,
  runIndexNow,
} from "../../scripts/seo/indexnow.mjs";

describe("IndexNow URL policy", () => {
  it("accepts only canonical public indexable URLs", () => {
    for (const route of PUBLIC_INDEXABLE_ROUTES) {
      expect(isPublicIndexableUrl(canonicalUrl(route))).toBe(true);
    }
    expect(isPublicIndexableUrl(`${SITE_ORIGIN}/datenschutz/`)).toBe(false);
    expect(isPublicIndexableUrl(`${SITE_ORIGIN}/profil`)).toBe(false);
    expect(isPublicIndexableUrl(`${SITE_ORIGIN}/search`)).toBe(false);
    expect(isPublicIndexableUrl(`http://${SITE_ORIGIN.replace("https://", "")}/`)).toBe(false);
    expect(isPublicIndexableUrl("https://mays-job-matcher.vercel.app/")).toBe(false);
    expect(isPublicIndexableUrl("https://mays-jobsearch.vercel.app/")).toBe(false);
    expect(isPublicIndexableUrl("https://preview-abc.vercel.app/")).toBe(false);
    expect(isPublicIndexableUrl(`${SITE_ORIGIN}/?utm_source=x`)).toBe(false);
  });
});

describe("changed-file mapping", () => {
  it("maps only files that can affect public indexable pages", () => {
    const urls = mapChangedFilesToUrls([
      "index.html",
      "src/App.tsx",
      "public/datenschutz/index.html",
      "public/impressum/index.html",
      "public/datenschutzprinzipien/index.html",
      "public/sitemap.xml",
      "public/robots.txt",
      "src/components/ProfileStatusOverview.tsx",
      "docs/reports/whatever.md",
    ]);
    expect(urls).toEqual(
      [
        canonicalUrl("/"),
        canonicalUrl("/datenschutz"),
        canonicalUrl("/impressum"),
        canonicalUrl("/datenschutzprinzipien"),
      ].sort()
    );
  });

  it("returns no URLs for private or technical-only changes", () => {
    expect(
      mapChangedFilesToUrls([
        "src/components/ProfileStatusOverview.tsx",
        "src/lib/risConsentApi.ts",
        "public/sitemap.xml",
        "public/robots.txt",
        "docs/AI_AUDITLOG.md",
      ])
    ).toEqual([]);
  });
});

describe("IndexNow key and payload", () => {
  it("loads the committed public key and builds the canonical payload", () => {
    const keyInfo = loadIndexNowKey(process.cwd());
    expect(keyInfo.key).toMatch(/^[a-f0-9]{32}$/i);
    expect(keyInfo.keyFile).toBe(`public/${keyInfo.key}.txt`);
    const payload = buildPayload(keyInfo, [canonicalUrl("/")]);
    expect(payload.host).toBe("www.mays-job-matcher.app");
    expect(payload.key).toBe(keyInfo.key);
    expect(payload.keyLocation).toBe(`${SITE_ORIGIN}/${keyInfo.key}.txt`);
    expect(payload.urlList).toEqual([canonicalUrl("/")]);
  });
});

describe("runIndexNow", () => {
  it("is a dry run by default and never calls the network", async () => {
    const fetchImpl = vi.fn();
    const log = vi.fn();
    const result = await runIndexNow({
      changedFiles: ["index.html"],
      fetchImpl,
      log,
      root: process.cwd(),
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(result.submitted).toBe(false);
    expect(result.urls).toEqual([canonicalUrl("/")]);
  });

  it("submits only after --submit and reports acceptance separately from indexing", async () => {
    const fetchImpl = vi.fn(async () => ({ status: 202 }));
    const log = vi.fn();
    const result = await runIndexNow({
      urls: [canonicalUrl("/")],
      submit: true,
      fetchImpl,
      log,
      root: process.cwd(),
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      INDEXNOW_ENDPOINT,
      expect.objectContaining({ method: "POST" })
    );
    expect(result.submitted).toBe(true);
    expect(result.accepted).toBe(true);
    expect(log.mock.calls.join(" ")).toContain("Indexing status: not verified");
  });

  it("rejects alternative hosts before any network call", async () => {
    const fetchImpl = vi.fn();
    await expect(
      runIndexNow({
        urls: ["https://mays-job-matcher.vercel.app/"],
        submit: true,
        fetchImpl,
        log: vi.fn(),
        root: process.cwd(),
      })
    ).rejects.toThrow(/non-canonical or non-public/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
