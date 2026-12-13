import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const routes = [
  "/", "/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung", "/lebenslauf-analyse", "/ats-analyse",
  "/berufsfelder/softwareentwicklung", "/berufsfelder/cloud-engineering", "/berufsfelder/it-administration",
  "/berufsfelder/devops", "/berufsfelder/it-security", "/berufsfelder/it-oeffentlicher-dienst",
  "/regionen/frankfurt-am-main", "/regionen/darmstadt", "/regionen/rhein-main", "/regionen/mainz",
  "/datenschutz", "/impressum", "/datenschutzprinzipien",
];
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
const content = (doc: Document, selector: string) => doc.querySelector(selector)?.getAttribute("content") ?? null;
const pagePath = (route: string) => route === "/" ? resolve(root, "index.html") : resolve(root, "public", route.slice(1), "index.html");

describe("public metadata quality baseline", () => {
  it.each(routes)("keeps one indexable description and a self-canonical on %s", (route) => {
    const doc = parse(readFileSync(pagePath(route), "utf8"));
    const descriptions = [...doc.querySelectorAll('meta[name="description"]')];
    expect(descriptions).toHaveLength(1);
    expect(descriptions[0].getAttribute("content")?.trim().length).toBeGreaterThan(30);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`https://www.mays-job-matcher.app${route}`);
    expect(content(doc, 'meta[name="robots"]')).toMatch(route === "/datenschutz" || route === "/impressum" || route === "/datenschutzprinzipien" ? /^index,follow$/ : /^index,follow/);
  });

  it("keeps the landing description within the editorial range and synchronized across social tags", () => {
    const doc = parse(readFileSync(pagePath("/"), "utf8"));
    const description = content(doc, 'meta[name="description"]') ?? "";
    expect(description.length).toBeGreaterThanOrEqual(140);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(content(doc, 'meta[property="og:description"]')).toBe(description);
    expect(content(doc, 'meta[name="twitter:description"]')).toBe(description);
    expect(content(doc, 'meta[property="og:title"]')).toBe("KI-gestützte Jobsuche & Job Matching | May's Job Matcher");
    expect(content(doc, 'meta[name="twitter:title"]')).toBe("KI-gestützte Jobsuche & Job Matching | May's Job Matcher");
  });

  it("does not contain double-escaped or visibly broken HTML entities", () => {
    for (const route of routes) {
      const html = readFileSync(pagePath(route), "utf8");
      expect(html).not.toContain("&amp;amp;");
      expect(html).not.toContain("&amp;#");
    }
  });

  it("keeps public metadata free of the old marketing terms", () => {
    for (const route of routes) {
      const doc = parse(readFileSync(pagePath(route), "utf8"));
      const meta = [...doc.querySelectorAll("title, meta[name='description'], meta[property^='og:'], meta[name^='twitter:']")].map((node) => node.textContent ?? node.getAttribute("content") ?? "").join(" ");
      expect(meta).not.toMatch(/\bConsent\b|\bScore\b|\bWorkspace\b|\bSession\b|\bTemplates?\b/i);
    }
  });
});
