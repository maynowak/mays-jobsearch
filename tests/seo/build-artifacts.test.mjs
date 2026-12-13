import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateHtml, PUBLIC_ROUTES, readSitemapRoutes, routeToFile } from "../../scripts/seo/validate-build-artifacts.mjs";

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

  it("rejects a nested double-encoded entity after one decode", () => {
    const { findings } = validateHtml({
      route: "/",
      html: page({ ogTitle: "KI-gest&amp;lt;tzte Jobsuche" }),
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

  it("discovers all 19 public routes from a PR #142-compatible sitemap", () => {
    const dist = mkdtempSync(join(tmpdir(), "seo-sitemap-"));
    const routes = [
      "/", "/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung", "/lebenslauf-analyse", "/ats-analyse",
      "/datenschutz", "/impressum", "/datenschutzprinzipien",
      "/berufsfelder/softwareentwicklung", "/berufsfelder/cloud-engineering", "/berufsfelder/it-administration",
      "/berufsfelder/devops", "/berufsfelder/it-security", "/berufsfelder/it-oeffentlicher-dienst",
      "/regionen/frankfurt-am-main", "/regionen/darmstadt", "/regionen/rhein-main", "/regionen/mainz",
    ];
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?><urlset>${routes.map((route) => `<url><loc>${ORIGIN}${route}</loc></url>`).join("")}</urlset>`;
    writeFileSync(join(dist, "sitemap.xml"), sitemap);
    const result = readSitemapRoutes({ dist, origin: ORIGIN });
    rmSync(dist, { recursive: true, force: true });
    expect(result.findings).toEqual([]);
    expect(result.routes).toHaveLength(19);
    expect(result.routes).toContain("/berufsfelder/softwareentwicklung");
    expect(result.routes).toContain("/regionen/mainz");
  });

  it("fails closed when the build sitemap is missing", () => {
    const dist = mkdtempSync(join(tmpdir(), "seo-sitemap-missing-"));
    const result = readSitemapRoutes({ dist, origin: ORIGIN });
    rmSync(dist, { recursive: true, force: true });
    expect(result.routes).toEqual([]);
    expect(result.findings).toContain("sitemap.xml is missing from the build");
  });

  it("requires OpenGraph and robots for non-legal pilot routes", () => {
    const html = page({ route: "/berufsfelder/softwareentwicklung" }).replace(/<meta property="og:[^>]*>/g, "");
    const { findings } = validateHtml({ route: "/berufsfelder/softwareentwicklung", html, origin: ORIGIN });
    expect(findings).toContain("missing og:title");
    expect(findings).toContain("missing og:description");
    expect(findings).toContain("missing og:site_name");
  });

  it("allows legal pages without OpenGraph but still checks robots", () => {
    const html = page({ route: "/impressum" }).replace(/<meta property="og:[^>]*>/g, "");
    const { findings } = validateHtml({ route: "/impressum", html, origin: ORIGIN });
    expect(findings.filter((finding) => finding.includes("og:"))).toEqual([]);
    expect(findings.some((finding) => finding.startsWith("robots does not allow indexing"))).toBe(false);
  });

  it("keeps the static landing H1 text exact after the prerender", () => {
    const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
    const { findings, info } = validateHtml({ route: "/", html, origin: ORIGIN });
    expect(findings).toEqual([]);
    expect(info.h1).toBe("Finde Jobs, die wirklich zu dir passen.");
  });
});
