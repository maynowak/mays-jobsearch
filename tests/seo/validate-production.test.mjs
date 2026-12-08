// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  SITE_ORIGIN,
  canonicalUrl,
  loadIndexNowKey,
} from "../../scripts/seo/indexnow.mjs";
import { validateProduction } from "../../scripts/seo/validate-production.mjs";

const keyInfo = loadIndexNowKey(process.cwd());
const sha = "0123456789abcdef0123456789abcdef01234567";

function mockFetch({ keyText = keyInfo.key, sitemapExtra = "" } = {}) {
  return vi.fn(async (url) => {
    const value = String(url);
    if (value === `${SITE_ORIGIN}/`) {
      return {
        status: 200,
        text: async () =>
          `<html><head><link rel="canonical" href="${SITE_ORIGIN}/" /></head><body><script src="/assets/main-abc.js"></script></body></html>`,
      };
    }
    if (value === `${SITE_ORIGIN}/assets/main-abc.js`) {
      return { status: 200, text: async () => `commitSha:"${sha}"` };
    }
    if (
      [
        "/ki-jobsuche",
        "/job-matching",
        "/datenschutz",
        "/impressum",
        "/datenschutzprinzipien",
      ].includes(value.slice(SITE_ORIGIN.length))
    ) {
      return {
        status: 200,
        text: async () => `<html><head><link rel="canonical" href="${value}" /></head></html>`,
      };
    }
    if (value === keyInfo.keyLocation) {
      return { status: 200, text: async () => keyText };
    }
    if (value === `${SITE_ORIGIN}/sitemap.xml`) {
      const locs = [
        "/",
        "/ki-jobsuche",
        "/job-matching",
        "/datenschutz",
        "/impressum",
        "/datenschutzprinzipien",
      ]
        .map((route) => `<url><loc>${canonicalUrl(route)}</loc></url>`)
        .join("");
      return { status: 200, text: async () => `<urlset>${locs}${sitemapExtra}</urlset>` };
    }
    return { status: 404, text: async () => "" };
  });
}

describe("validateProduction", () => {
  it("passes for the exact canonical host, build SHA, key file and sitemap", async () => {
    const result = await validateProduction({ sha, fetchImpl: mockFetch() });
    expect(result.ok).toBe(true);
    expect(result.sha).toBe(sha);
    expect(result.sitemapUrls).toBe(6);
  });

  it("rejects an alternative or non-canonical host before fetching", async () => {
    const fetchImpl = mockFetch();
    await expect(
      validateProduction({ url: "https://mays-job-matcher.vercel.app/", sha, fetchImpl })
    ).rejects.toThrow(/exact canonical production host/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects a build SHA that is not served by the canonical site", async () => {
    await expect(
      validateProduction({ sha: "ffffffffffffffffffffffffffffffffffffffff", fetchImpl: mockFetch() })
    ).rejects.toThrow(/build SHA/);
  });

  it("rejects a mismatching public key file", async () => {
    await expect(
      validateProduction({ sha, fetchImpl: mockFetch({ keyText: "wrong-key" }) })
    ).rejects.toThrow(/key content/);
  });

  it("rejects a sitemap that contains a private URL", async () => {
    await expect(
      validateProduction({
        sha,
        fetchImpl: mockFetch({
          sitemapExtra: `<url><loc>${SITE_ORIGIN}/profil</loc></url>`,
        }),
      })
    ).rejects.toThrow(/private path/);
  });

  it("rejects a missing public product page", async () => {
    const base = mockFetch();
    const fetchImpl = vi.fn(async (url) => {
      if (String(url) === `${SITE_ORIGIN}/ki-jobsuche`) {
        return { status: 404, text: async () => "" };
      }
      return base(url);
    });
    await expect(validateProduction({ sha, fetchImpl })).rejects.toThrow(
      /public page \/ki-jobsuche returned HTTP 404/
    );
  });

  it("rejects a public product page without its canonical URL", async () => {
    const base = mockFetch();
    const fetchImpl = vi.fn(async (url) => {
      if (String(url) === `${SITE_ORIGIN}/job-matching`) {
        return { status: 200, text: async () => "<html><head></head><body></body></html>" };
      }
      return base(url);
    });
    await expect(validateProduction({ sha, fetchImpl })).rejects.toThrow(
      /public page \/job-matching is missing its canonical URL/
    );
  });
});
