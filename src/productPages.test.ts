import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const routes = ["/ki-jobsuche", "/job-matching"] as const;
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
const content = (doc: Document, selector: string) =>
  doc.querySelector(selector)?.getAttribute("content") ?? null;

describe("B01 public product pages", () => {
  it.each([...routes])("serves %s as static HTML with indexable metadata", (route) => {
    const path = resolve(root, "public", route.slice(1), "index.html");
    const html = readFileSync(path, "utf8");
    const doc = parse(html);

    expect(doc.documentElement.getAttribute("lang")).toBe("de");
    expect(doc.title.length).toBeGreaterThan(20);
    expect(content(doc, 'meta[name="description"]')).toBeTruthy();
    expect(content(doc, 'meta[name="robots"]')).toBe("index,follow,max-image-preview:large");
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `https://www.mays-job-matcher.app${route}`
    );
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(doc.querySelector("h1")?.textContent?.trim().length).toBeGreaterThan(20);
    expect(doc.querySelector('link[rel="stylesheet"][href="/product-pages.css"]')).toBeTruthy();
  });

  it.each([...routes])("links %s to the intended CTA and the other product page", (route) => {
    const doc = parse(readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8"));
    expect(doc.querySelector('a[href="/search"]')).toBeTruthy();

    const other = route === "/ki-jobsuche" ? "/job-matching" : "/ki-jobsuche";
    expect(doc.querySelector(`a[href="${other}"]`)).toBeTruthy();
    expect(doc.querySelector('a[href="/"]')).toBeTruthy();
    expect(doc.querySelector('a[href="/datenschutz"]')).toBeTruthy();
  });

  it("does not link to unimplemented B02–B04 product pages", () => {
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      for (const future of ["/lebenslauf-analyse", "/ats-analyse", "/bewerbungsverwaltung"]) {
        expect(html).not.toContain(`href="${future}"`);
      }
    }
  });

  it("keeps private app routes out of the static product page templates", () => {
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      expect(html).not.toContain('href="/profil"');
      expect(html).not.toContain('href="/cv-builder/workspace"');
      expect(html).not.toContain("noindex");
    }
  });

  it("contains no placeholder or testimonial claims", () => {
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      expect(html).not.toMatch(/lorem ipsum|TODO|FIXME|garantiert|100\s*%|anonyme Bewerbung|vollständig anonym|DSGVO-konform|DSGVO-Siegel|kostenlos|alle Jobs (finden|verfügbar|enthalten)|ChatGPT-Integration/i);
      expect(html).toContain("keine Erfolgsgarantie");
      expect(html).toMatch(/maximal zehn|bis zu zehn/i);
      expect(html).toMatch(/fünf besten (zusätzlich|erhalten zusätzlich)/i);
      expect(html).not.toMatch(/Top 5|Top-5|lokal einblenden/i);
    }
  });

  it("includes both product URLs in the sitemap exactly once", () => {
    const sitemap = readFileSync(resolve(root, "public/sitemap.xml"), "utf8");
    for (const route of routes) {
      const loc = `<loc>https://www.mays-job-matcher.app${route}</loc>`;
      expect(sitemap.split(loc)).toHaveLength(2);
    }
  });

  it("provides crawlable product links from the static landing shell", () => {
    const html = readFileSync(resolve(root, "index.html"), "utf8");
    expect(html).toContain('aria-label="Produktseiten"');
    expect(html).toContain('href="/ki-jobsuche"');
    expect(html).toContain('href="/job-matching"');
  });

  it("uses only the approved public link allowlist", () => {
    const allowed = new Set([
      "#main",
      "/",
      "/ki-jobsuche",
      "/job-matching",
      "/search",
      "/datenschutz",
      "/impressum",
      "/datenschutzprinzipien",
    ]);
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      const hrefs = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((match) => match[1]);
      for (const href of hrefs) {
        expect(allowed.has(href), `unexpected link ${href} on ${route}`).toBe(true);
      }
    }
  });

  it("keeps the core content JavaScript-free and accessible", () => {
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      expect(html).not.toMatch(/<script\b/i);
      expect(html).toContain('class="skip-link" href="#main"');
      expect(html).toContain('id="main"');
      expect(html).toContain('aria-label="Hauptnavigation"');
      expect(html).toContain('aria-label="Footer-Navigation"');
      expect(html).toContain('property="og:image"');
      expect(html).toContain('name="twitter:image"');
      const doc = parse(html);
      for (const section of [...doc.querySelectorAll("section[aria-labelledby]")]) {
        const id = section.getAttribute("aria-labelledby");
        expect(id && doc.getElementById(id), `missing heading ${id} on ${route}`).toBeTruthy();
      }
    }
  });

  it("serves product pages as static files without app rewrites or noindex headers", () => {
    const vercel = JSON.parse(readFileSync(resolve(root, "vercel.json"), "utf8")) as {
      headers?: Array<{ source: string }>;
      rewrites?: Array<{ source: string }>;
    };
    for (const route of routes) {
      expect(vercel.headers?.some((rule) => rule.source === route)).not.toBe(true);
      expect(vercel.rewrites?.some((rule) => rule.source === route)).not.toBe(true);
    }
  });
});
