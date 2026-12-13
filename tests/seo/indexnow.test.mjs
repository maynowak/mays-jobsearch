// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  INDEXNOW_ENDPOINT,
  PUBLIC_INDEXABLE_ROUTES,
  SITE_ORIGIN,
  buildPayload,
  canonicalUrl,
  isCanonicalProductionHost,
  isPublicIndexableUrl,
  loadIndexNowKey,
  mapChangedFilesToUrls,
  runIndexNow,
} from "../../scripts/seo/indexnow.mjs";

describe("IndexNow URL policy", () => {
  it("contains exactly the nineteen public indexable routes", () => {
    expect(PUBLIC_INDEXABLE_ROUTES).toHaveLength(19);
    expect(PUBLIC_INDEXABLE_ROUTES).toEqual(expect.arrayContaining([
      "/", "/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung",
      "/lebenslauf-analyse", "/ats-analyse", "/datenschutz", "/impressum",
      "/datenschutzprinzipien",
      "/berufsfelder/softwareentwicklung", "/berufsfelder/cloud-engineering",
      "/berufsfelder/it-administration", "/berufsfelder/devops",
      "/berufsfelder/it-security", "/berufsfelder/it-oeffentlicher-dienst",
      "/regionen/frankfurt-am-main", "/regionen/darmstadt",
      "/regionen/rhein-main", "/regionen/mainz",
    ]));
  });

  it("validates the exact canonical production host", () => {
    expect(isCanonicalProductionHost("https://www.mays-job-matcher.app/")).toBe(true);
    expect(isCanonicalProductionHost("https://www.mays-job-matcher.app")).toBe(true);
    expect(isCanonicalProductionHost("https://www.mays-job-matcher.app/datenschutz")).toBe(false);
    expect(isCanonicalProductionHost("https://mays-job-matcher.vercel.app/")).toBe(false);
    expect(isCanonicalProductionHost("https://preview-abc.vercel.app/")).toBe(false);
    expect(isCanonicalProductionHost("http://www.mays-job-matcher.app/")).toBe(false);
    expect(isCanonicalProductionHost("https://www.mays-job-matcher.app:8443/")).toBe(false);
    expect(isCanonicalProductionHost("https://www.mays-job-matcher.app/?x=1")).toBe(false);
  });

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
      "public/ki-jobsuche/index.html",
      "public/job-matching/index.html",
      "public/bewerbungsverwaltung/index.html",
      "public/lebenslauf-analyse/index.html",
      "public/ats-analyse/index.html",
      "public/product-pages.css",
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
        canonicalUrl("/ki-jobsuche"),
        canonicalUrl("/job-matching"),
        canonicalUrl("/bewerbungsverwaltung"),
        canonicalUrl("/lebenslauf-analyse"),
        canonicalUrl("/ats-analyse"),
        canonicalUrl("/berufsfelder/softwareentwicklung"),
        canonicalUrl("/berufsfelder/cloud-engineering"),
        canonicalUrl("/berufsfelder/it-administration"),
        canonicalUrl("/berufsfelder/devops"),
        canonicalUrl("/berufsfelder/it-security"),
        canonicalUrl("/berufsfelder/it-oeffentlicher-dienst"),
        canonicalUrl("/regionen/frankfurt-am-main"),
        canonicalUrl("/regionen/darmstadt"),
        canonicalUrl("/regionen/rhein-main"),
        canonicalUrl("/regionen/mainz"),
        canonicalUrl("/datenschutz"),
        canonicalUrl("/impressum"),
        canonicalUrl("/datenschutzprinzipien"),
      ].sort()
    );
  });

  it("maps only the changed product page and fans shared CSS out to all five", () => {
    expect(mapChangedFilesToUrls([
      "public/job-matching/index.html",
      "public/sitemap.xml",
      "src/components/ProfileStatusOverview.tsx",
      "public/profil/index.html",
    ])).toEqual([canonicalUrl("/job-matching")]);
    expect(mapChangedFilesToUrls(["public/product-pages.css"]).sort()).toEqual(
      [
        "/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung", "/lebenslauf-analyse", "/ats-analyse",
        "/berufsfelder/softwareentwicklung", "/berufsfelder/cloud-engineering", "/berufsfelder/it-administration",
        "/berufsfelder/devops", "/berufsfelder/it-security", "/berufsfelder/it-oeffentlicher-dienst",
        "/regionen/frankfurt-am-main", "/regionen/darmstadt", "/regionen/rhein-main", "/regionen/mainz",
      ]
        .map(canonicalUrl)
        .sort()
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

  it("submits only after --submit and reports 202 separately from indexing", async () => {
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
    expect(log.mock.calls.join(" ")).toContain("HTTP 202: accepted for processing");
    expect(log.mock.calls.join(" ")).toContain("Indexing status: not verified");
  });

  it("reports HTTP 200 separately and supports the nineteen public URLs", async () => {
    const fetchImpl = vi.fn(async () => ({ status: 200 }));
    const log = vi.fn();
    const result = await runIndexNow({
      allPublic: true,
      submit: true,
      fetchImpl,
      log,
      root: process.cwd(),
    });
    expect(result.urls).toEqual(PUBLIC_INDEXABLE_ROUTES.map(canonicalUrl).sort());
    expect(log.mock.calls.join(" ")).toContain("HTTP 200: accepted");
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
