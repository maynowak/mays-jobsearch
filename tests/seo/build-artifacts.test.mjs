import { describe, expect, it } from "vitest";
import { validateHtml, PUBLIC_ROUTES, routeToFile } from "../../scripts/seo/validate-build-artifacts.mjs";

const ORIGIN = "https://www.mays-job-matcher.app";

const page = ({ h1 = "<h1>Finde Jobs, die wirklich zu dir passen.</h1>", ogTitle = "KI-gestützte Jobsuche &amp; Job Matching | May's Job Matcher", route = "/", robots = "index,follow" } = {}) => `<!doctype html>
<html lang="de"><head>
<meta charset="UTF-8" />
<title>KI-gestützte Jobsuche &amp; Job Matching | May's Job Matcher</title>
<meta name="description" content="Finde Jobs, die wirklich zu dir passen – mit Suchprofilen und KI-gestütztem Job Matching." />
<meta name="robots" content="${robots}" />
<link rel="canonical" href="${ORIGIN}${route}" />
<meta property="og:site_name" content="May's Job Matcher" />
<meta property="og:title" content="${ogTitle}" />
<meta property="og:description" content="Finde Jobs, die wirklich zu dir passen – mit Suchprofilen." />
</head><body>${h1}</body></html>`;

describe("SEO build gate", () => {
  it("covers every public sitemap route", () => {
    expect(PUBLIC_ROUTES).toHaveLength(9);
    expect(PUBLIC_ROUTES).toContain("/");
    expect(routeToFile("/tmp/dist", "/")).toMatch(/index\.html$/);
    expect(routeToFile("/tmp/dist", "/ki-jobsuche")).toMatch(/ki-jobsuche\/index\.html$/);
  });

  it("passes a correct landing page", () => {
    expect(validateHtml({ route: "/", html: page(), origin: ORIGIN }).findings).toEqual([]);
  });

  it("fails when the H1 is missing (the observed production gap)", () => {
    const { findings } = validateHtml({ route: "/", html: page({ h1: "" }), origin: ORIGIN });
    expect(findings).toContain("missing h1");
  });

  it("fails on duplicate H1 headings", () => {
    const { findings } = validateHtml({ route: "/", html: page({ h1: "<h1>A</h1><h1>B</h1>" }), origin: ORIGIN });
    expect(findings.some((f) => f.startsWith("duplicate h1"))).toBe(true);
  });

  it("fails when an OpenGraph value is double-encoded", () => {
    const { findings } = validateHtml({
      route: "/",
      html: page({ ogTitle: "KI-gest&amp;amp;tzte Jobsuche" }),
      origin: ORIGIN,
    });
    expect(findings).toContain("og:title is double-encoded");
  });

  it("accepts a single correct &amp; entity", () => {
    const { findings } = validateHtml({ route: "/", html: page(), origin: ORIGIN });
    expect(findings).not.toContain("og:title is double-encoded");
  });

  it("fails when mojibake reaches the source", () => {
    const { findings } = validateHtml({
      route: "/",
      html: page({ ogTitle: "KI-gestÃ¼tzte Jobsuche" }),
      origin: ORIGIN,
    });
    expect(findings).toContain("og:title contains mojibake");
  });

  it("fails on a canonical mismatch", () => {
    const html = page().replace(`href="${ORIGIN}/"`, `href="${ORIGIN}/job-matching"`);
    expect(validateHtml({ route: "/", html, origin: ORIGIN }).findings.some((f) => f.startsWith("canonical mismatch"))).toBe(true);
  });

  it("fails when an indexable route is marked noindex", () => {
    const { findings } = validateHtml({ route: "/ki-jobsuche", html: page({ route: "/ki-jobsuche", robots: "noindex" }), origin: ORIGIN });
    expect(findings.some((f) => f.startsWith("robots does not allow indexing"))).toBe(true);
  });

  it("fails when the description is missing", () => {
    const html = page().replace(/<meta name="description"[^>]*>/, "");
    expect(validateHtml({ route: "/", html, origin: ORIGIN }).findings).toContain("expected exactly one description, found 0");
  });
});
