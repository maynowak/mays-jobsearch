// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { SITE_ORIGIN, canonicalUrl, loadIndexNowKey } from "../../scripts/seo/indexnow.mjs";
import { validateProduction } from "../../scripts/seo/validate-production.mjs";

const keyInfo = loadIndexNowKey(process.cwd());
const sha = "0123456789abcdef0123456789abcdef01234567";
const routes = [
  "/", "/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung", "/lebenslauf-analyse", "/ats-analyse",
  "/datenschutz", "/impressum", "/datenschutzprinzipien",
  "/berufsfelder/softwareentwicklung", "/berufsfelder/cloud-engineering", "/berufsfelder/it-administration",
  "/berufsfelder/devops", "/berufsfelder/it-security", "/berufsfelder/it-oeffentlicher-dienst",
  "/regionen/frankfurt-am-main", "/regionen/darmstadt", "/regionen/rhein-main", "/regionen/mainz",
];

const pageHtml = (url) => `<html><head><meta charset="utf-8" />
<meta property="og:title" content="Test Landing" />
<meta property="og:description" content="Test description for the production validator fixture." />
<meta property="og:site_name" content="May's Job Matcher" />
<link rel="canonical" href="${url}" />
<meta name="robots" content="index,follow" /></head><body><h1>Test Landing</h1></body></html>`;

function mockFetch() {
  return vi.fn(async (url) => {
    const value = String(url);
    if (value === `${SITE_ORIGIN}/`) {
      return { status: 200, text: async () => `<html><head><meta charset="utf-8" /><meta property="og:title" content="Test Landing" /><meta property="og:description" content="Test description for the production validator fixture." /><meta property="og:site_name" content="May's Job Matcher" /><link rel="canonical" href="${SITE_ORIGIN}/" /><meta name="robots" content="index,follow" /></head><body><script src="/assets/main-abc.js"></script><h1>Test Landing</h1></body></html>` };
    }
    if (value === `${SITE_ORIGIN}/assets/main-abc.js`) return { status: 200, text: async () => `commitSha:"${sha}"` };
    if (routes.map(canonicalUrl).includes(value)) return { status: 200, text: async () => pageHtml(value) };
    if (value === keyInfo.keyLocation) return { status: 200, text: async () => keyInfo.key };
    if (value === `${SITE_ORIGIN}/sitemap.xml`) {
      const locs = routes.map((route) => `<url><loc>${canonicalUrl(route)}</loc></url>`).join("");
      return { status: 200, text: async () => `<urlset>${locs}</urlset>` };
    }
    return { status: 404, text: async () => "" };
  });
}

describe("validateProduction 19-route compatibility", () => {
  it("accepts the complete PR #142 sitemap without adopting its source files", async () => {
    const result = await validateProduction({ sha, fetchImpl: mockFetch(), routes });
    expect(result.ok).toBe(true);
    expect(result.sitemapUrls).toBe(19);
  });
});
