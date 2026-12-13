// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { canonicalUrl, mapChangedFilesToUrls, runIndexNow, SITE_ORIGIN, loadIndexNowKey } from "../../scripts/seo/indexnow.mjs";
import { findPreviousProductionSha, resolvePreviousProduction } from "../../scripts/seo/previous-production-sha.mjs";
import { validateProduction } from "../../scripts/seo/validate-production.mjs";

const apiBase = "https://api.github.com";
const repository = "maynowak/mays-jobsearch";
const currentSha = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const previousSha = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const matcherProduction = "Production – mays-job-matcher";
const currentAt = "2026-01-02T00:00:00Z";
const previousAt = "2026-01-01T00:00:00Z";

function deployment({ id, sha = previousSha, environment = matcherProduction, createdAt = previousAt }) {
  return { id, sha, environment, created_at: createdAt, ref: sha };
}

function apiMock({ pages = {}, statuses = {} } = {}) {
  return vi.fn(async (url) => {
    const parsed = new URL(String(url));
    if (parsed.pathname.endsWith("/deployments")) {
      const page = Number(parsed.searchParams.get("page") ?? "1");
      return { status: 200, json: async () => pages[page] ?? [] };
    }
    const match = parsed.pathname.match(/\/deployments\/(\d+)\/statuses$/);
    if (match) {
      const id = match[1];
      const page = Number(parsed.searchParams.get("page") ?? "1");
      const pagesForId = statuses[id] ?? [[{ state: "success", created_at: "2025-12-31T00:00:00Z" }]];
      return { status: 200, json: async () => pagesForId[page - 1] ?? [] };
    }
    return { status: 404, json: async () => ({}) };
  });
}

function options(overrides = {}) {
  return {
    token: "test-token",
    repository,
    currentSha,
    currentDeploymentId: "100",
    currentCreatedAt: currentAt,
    fetchImpl: apiMock({
      pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt }), deployment({ id: 90 })] },
    }),
    ...overrides,
  };
}

function deltaFiles() {
  return [
    "index.html",
    "public/ki-jobsuche/index.html",
    "public/job-matching/index.html",
    "public/bewerbungsverwaltung/index.html",
    "public/lebenslauf-analyse/index.html",
    "public/ats-analyse/index.html",
    "public/product-pages.css",
    "public/sitemap.xml",
    "docs/AI_AUDITLOG.md",
  ];
}

describe("JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01 acceptance matrix", () => {
  it("SEO-P01 historical 2.12.0 release keeps its six URLs and maps shared CSS to current pages", () => {
    const asset = resolve(process.cwd(), "docs/reports/assets/JM-SEO-INDEXNOW-PREVIOUS-PRODUCTION-01/historical-changed.txt");
    const actual = mapChangedFilesToUrls(readFileSync(asset, "utf8").split("\n").filter(Boolean)).sort();
    const historical = ["/", "/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung", "/lebenslauf-analyse", "/ats-analyse"]
      .map(canonicalUrl)
      .sort();
    expect(actual).toEqual(expect.arrayContaining(historical));
    // The shared product-pages.css now also affects the ten Orchestra C pilot pages.
    expect(actual).toHaveLength(16);
    expect(mapChangedFilesToUrls(deltaFiles()).sort()).toEqual(actual);
  });

  it("SEO-P02 finds the predecessor beyond a full page of preview deployments", async () => {
    const previews = Array.from({ length: 99 }, (_, index) =>
      deployment({ id: 1000 - index, environment: "Preview – mays-job-matcher", createdAt: "2026-01-01T12:00:00Z" })
    );
    const pages = { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt }), ...previews], 2: [deployment({ id: 90 })] };
    const result = await resolvePreviousProduction(options({ fetchImpl: apiMock({ pages }) }));
    expect(result).toMatchObject({ status: "FOUND", sha: previousSha, previousDeploymentId: "90" });
  });

  it("SEO-P03 reads multi-page status history and finds success on a later page", async () => {
    const statuses = {
      90: [Array.from({ length: 100 }, () => ({ state: "failure", created_at: "2026-01-01T00:00:00Z" })), [{ state: "success", created_at: "2026-01-01T00:00:00Z" }]],
    };
    const result = await resolvePreviousProduction(options({ fetchImpl: apiMock({ pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt }), deployment({ id: 90 })] }, statuses }) }));
    expect(result.status).toBe("FOUND");
    expect(result.sha).toBe(previousSha);
  });

  it("SEO-P04 excludes the alternative Vercel project and preview environments", async () => {
    const result = await resolvePreviousProduction(options({
      fetchImpl: apiMock({ pages: { 1: [
        deployment({ id: 100, sha: currentSha, createdAt: currentAt }),
        deployment({ id: 101, sha: previousSha, environment: "Production – mays-jobsearch" }),
        deployment({ id: 102, sha: previousSha, environment: "Preview – mays-job-matcher" }),
      ] } }),
    }));
    expect(result.status).toBe("NONE");
  });

  it("SEO-P05 ignores failed production deployments", async () => {
    const result = await resolvePreviousProduction(options({
      fetchImpl: apiMock({
        pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt }), deployment({ id: 90 })] },
        statuses: { 90: [[{ state: "failure" }]] },
      }),
    }));
    expect(result.status).toBe("NONE");
  });

  it("SEO-P06 accepts a historically successful deployment even when it is later inactive", async () => {
    const result = await resolvePreviousProduction(options({
      fetchImpl: apiMock({
        pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt }), deployment({ id: 90 })] },
        statuses: { 90: [[{ state: "success", created_at: "2026-01-01T00:00:00Z" }, { state: "inactive", created_at: "2026-01-01T00:00:00Z" }]] },
      }),
    }));
    expect(result.status).toBe("FOUND");
  });

  it("SEO-P07 never selects a future deployment as predecessor", async () => {
    const result = await resolvePreviousProduction(options({
      fetchImpl: apiMock({ pages: { 1: [
        deployment({ id: 100, sha: currentSha, createdAt: currentAt }),
        deployment({ id: 101, sha: previousSha, createdAt: "2026-01-03T00:00:00Z" }),
      ] } }),
    }));
    expect(result.status).toBe("NONE");
  });

  it("SEO-P08 finds the same SHA on a technical redeployment without treating it as a future deployment", async () => {
    const result = await resolvePreviousProduction(options({
      fetchImpl: apiMock({ pages: { 1: [
        deployment({ id: 100, sha: currentSha, createdAt: currentAt }),
        deployment({ id: 90, sha: currentSha }),
      ] } }),
    }));
    expect(result).toMatchObject({ status: "FOUND", sha: currentSha });
  });

  it("SEO-P09 reports NONE without an automatic initial submission", async () => {
    const result = await resolvePreviousProduction(options({
      fetchImpl: apiMock({ pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt })] } }),
    }));
    await expect(findPreviousProductionSha(options({
      fetchImpl: apiMock({ pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt })] } }),
    }))).resolves.toBeNull();
    expect(result.status).toBe("NONE");
  });

  it("SEO-P10 fails closed on API errors or permission failures", async () => {
    const fetchImpl = vi.fn(async () => ({ status: 403, json: async () => ({}) }));
    await expect(resolvePreviousProduction(options({ fetchImpl }))).rejects.toMatchObject({
      code: "API_ERROR",
      status: 403,
    });
  });

  it("SEO-P11 workflow blocks when the predecessor commit is unavailable locally", () => {
    const workflow = readFileSync(resolve(process.cwd(), ".github/workflows/indexnow-submit.yml"), "utf8");
    expect(workflow).toContain('git cat-file -e "${PREVIOUS}^{commit}"');
    expect(workflow).toContain("BLOCKED: predecessor commit");
    expect(workflow).toContain("exit 1");
  });

  it("SEO-P12 private-only changes produce no public URL", () => {
    expect(mapChangedFilesToUrls([
      "src/components/ProfileStatusOverview.tsx",
      "src/lib/risConsentApi.ts",
      "public/profil/index.html",
      "public/search/index.html",
    ])).toEqual([]);
  });

  it("SEO-P13 documentation-only changes produce no public URL", () => {
    expect(mapChangedFilesToUrls(["docs/AI_AUDITLOG.md", "README.md"])).toEqual([]);
  });

  it("SEO-P14 one product page maps exactly to its URL", () => {
    expect(mapChangedFilesToUrls(["public/job-matching/index.html"])).toEqual([canonicalUrl("/job-matching")]);
  });

  it("SEO-P15 shared product CSS maps to all fifteen pages that use it", () => {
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

  it("SEO-P16 repeated deployment events retain the per-SHA cache/marker protection", () => {
    const workflow = readFileSync(resolve(process.cwd(), ".github/workflows/indexnow-submit.yml"), "utf8");
    expect(workflow).toContain("actions/cache@v4");
    expect(workflow).toContain("indexnow-submitted-${{ env.DEPLOY_SHA }}");
    expect(workflow).toContain("cache-hit != 'true'");
    expect(workflow).toContain(".indexnow-submitted/stamp");
  });

  it("SEO-P17 INDEXNOW_ENABLED=false keeps automatic submission inert", () => {
    const workflow = readFileSync(resolve(process.cwd(), ".github/workflows/indexnow-submit.yml"), "utf8");
    expect(workflow).toContain("vars.INDEXNOW_ENABLED == 'true'");
  });

  it("SEO-P18 rejects a mismatching live build SHA", async () => {
    const keyInfo = loadIndexNowKey(process.cwd());
    const fetchImpl = vi.fn(async (url) => {
      const value = String(url);
      if (value === `${SITE_ORIGIN}/`) {
        return { status: 200, text: async () => `<html><head><meta charset="utf-8" /><meta property="og:title" content="Test Landing" /><meta property="og:description" content="Test description for the production validator fixture." /><meta property="og:site_name" content="May's Job Matcher" /><link rel="canonical" href="${SITE_ORIGIN}/" /><meta name="robots" content="index,follow" /></head><body><script src="/assets/main-abc.js"></script></body><h1>Test Landing</h1></html>` };
      }
      if (value === `${SITE_ORIGIN}/assets/main-abc.js`) {
        return { status: 200, text: async () => 'commitSha:"not-the-release"' };
      }
      if (value === keyInfo.keyLocation) return { status: 200, text: async () => keyInfo.key };
      return { status: 404, text: async () => "" };
    });
    await expect(validateProduction({ sha: currentSha, fetchImpl })).rejects.toThrow(/build SHA/);
  });

  it("SEO-P19 rejects invalid key/sitemap evidence", async () => {
    const keyInfo = loadIndexNowKey(process.cwd());
    const fetchImpl = vi.fn(async (url) => {
      const value = String(url);
      if (value === `${SITE_ORIGIN}/`) {
        return { status: 200, text: async () => `<html><head><meta charset="utf-8" /><meta property="og:title" content="Test Landing" /><meta property="og:description" content="Test description for the production validator fixture." /><meta property="og:site_name" content="May's Job Matcher" /><link rel="canonical" href="${SITE_ORIGIN}/" /><meta name="robots" content="index,follow" /></head><body><script src="/assets/main-abc.js"></script></body><h1>Test Landing</h1></html>` };
      }
      if (value === `${SITE_ORIGIN}/assets/main-abc.js`) return { status: 200, text: async () => `commitSha:"${currentSha}"` };
      if (value === keyInfo.keyLocation) return { status: 200, text: async () => "wrong-key" };
      return { status: 404, text: async () => "" };
    });
    await expect(validateProduction({ sha: currentSha, fetchImpl })).rejects.toThrow(/key content/);
  });

  it("requires the predecessor success timestamp to precede the current deployment", async () => {
    const result = await resolvePreviousProduction(options({
      fetchImpl: apiMock({
        pages: { 1: [
          deployment({ id: 100, sha: currentSha, createdAt: currentAt }),
          deployment({ id: 90, sha: previousSha, createdAt: "2026-01-01T12:00:00Z" }),
          deployment({ id: 80, sha: "cccccccccccccccccccccccccccccccccccccccc", createdAt: "2026-01-01T00:00:00Z" }),
        ] },
        statuses: {
          90: [[{ state: "success", created_at: "2026-01-02T01:00:00Z" }]],
          80: [[{ state: "success", created_at: "2026-01-01T22:00:00Z" }]],
        },
      }),
    }));
    expect(result).toMatchObject({ status: "FOUND", sha: "cccccccccccccccccccccccccccccccccccccccc" });
  });

  it("blocks a candidate with mixed timed and untimed success statuses", async () => {
    await expect(resolvePreviousProduction(options({
      fetchImpl: apiMock({
        pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt }), deployment({ id: 90 })] },
        statuses: { 90: [[
          { state: "success", created_at: "2026-01-02T01:00:00Z" },
          { state: "success" },
        ]] },
      }),
    }))).rejects.toMatchObject({ code: "STATUS_TIME_MISSING" });
  });

  it("blocks ambiguous production deployments at the same timestamp with different SHAs", async () => {
    await expect(resolvePreviousProduction(options({
      fetchImpl: apiMock({ pages: { 1: [
        deployment({ id: 100, sha: currentSha, createdAt: currentAt }),
        deployment({ id: 90, sha: previousSha, createdAt: "2026-01-01T00:00:00Z" }),
        deployment({ id: 80, sha: "cccccccccccccccccccccccccccccccccccccccc", createdAt: "2026-01-01T00:00:00Z" }),
      ] } }),
    }))).rejects.toMatchObject({ code: "AMBIGUOUS_ORDER" });
  });

  it("blocks a predecessor whose success timestamp equals the current deployment time", async () => {
    await expect(resolvePreviousProduction(options({
      fetchImpl: apiMock({
        pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt }), deployment({ id: 90 })] },
        statuses: { 90: [[{ state: "success", created_at: currentAt }]] },
      }),
    }))).rejects.toMatchObject({ code: "AMBIGUOUS_ORDER" });
  });

  it("fails closed when a successful status has no timestamp", async () => {
    await expect(resolvePreviousProduction(options({
      fetchImpl: apiMock({
        pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt }), deployment({ id: 90 })] },
        statuses: { 90: [[{ state: "success" }]] },
      }),
    }))).rejects.toMatchObject({ code: "STATUS_TIME_MISSING" });
  });

  it("rejects a current deployment id that is not in canonical matcher history", async () => {
    await expect(resolvePreviousProduction(options({
      fetchImpl: apiMock({ pages: { 1: [deployment({ id: 101, sha: currentSha, createdAt: currentAt })] } }),
    }))).rejects.toMatchObject({ code: "CURRENT_NOT_FOUND" });
  });

  it("rejects a current deployment timestamp that does not match the event", async () => {
    await expect(resolvePreviousProduction(options({
      fetchImpl: apiMock({ pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt })] } }),
      currentCreatedAt: "2026-01-02T00:00:01Z",
    }))).rejects.toMatchObject({ code: "CURRENT_TIME_MISMATCH" });
  });

  it("rejects a current deployment without a successful status", async () => {
    await expect(resolvePreviousProduction(options({
      fetchImpl: apiMock({
        pages: { 1: [deployment({ id: 100, sha: currentSha, createdAt: currentAt })] },
        statuses: { 100: [[{ state: "failure", created_at: "2026-01-02T00:00:00Z" }]] },
      }),
    }))).rejects.toMatchObject({ code: "CURRENT_NOT_SUCCESSFUL" });
  });

  it("fails closed when the pagination limit is reached without a predecessor", async () => {
    const page = Array.from({ length: 100 }, (_, index) =>
      deployment({ id: 1000 - index, environment: "Preview – mays-job-matcher", createdAt: "2026-01-01T12:00:00Z" })
    );
    page[0] = deployment({ id: 100, sha: currentSha, createdAt: currentAt });
    await expect(resolvePreviousProduction(options({
      fetchImpl: apiMock({ pages: { 1: page, 2: page } }),
      maxPages: 2,
    }))).rejects.toMatchObject({ code: "PAGINATION_LIMIT" });
  });

  it("SEO-P20 handles HTTP 200, 202, 4xx and 5xx without claiming indexing", async () => {
    for (const [status, accepted] of [[200, true], [202, true], [400, false], [500, false]]) {
      const result = await runIndexNow({
        urls: [canonicalUrl("/")],
        submit: true,
        fetchImpl: vi.fn(async () => ({ status })),
        log: vi.fn(),
        root: process.cwd(),
      });
      expect(result.accepted).toBe(accepted);
      expect(result.status).toBe(status);
    }
  });
});
