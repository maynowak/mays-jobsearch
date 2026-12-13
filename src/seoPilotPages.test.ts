import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const SITE = "https://www.mays-job-matcher.app";

const roleRoutes = [
  "/berufsfelder/softwareentwicklung",
  "/berufsfelder/cloud-engineering",
  "/berufsfelder/it-administration",
  "/berufsfelder/devops",
  "/berufsfelder/it-security",
  "/berufsfelder/it-oeffentlicher-dienst",
] as const;

const regionRoutes = [
  "/regionen/frankfurt-am-main",
  "/regionen/darmstadt",
  "/regionen/rhein-main",
  "/regionen/mainz",
] as const;

const routes = [...roleRoutes, ...regionRoutes] as const;
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
const content = (doc: Document, selector: string) =>
  doc.querySelector(selector)?.getAttribute("content") ?? null;
const pagePath = (route: string) => resolve(root, "public", route.slice(1), "index.html");
const read = (route: string) => readFileSync(pagePath(route), "utf8");

describe("Orchestra C pilot pages — roles and regions", () => {
  it.each(routes)("serves %s with indexable, unique metadata", (route) => {
    const doc = parse(read(route));

    expect(doc.documentElement.getAttribute("lang")).toBe("de");
    expect(doc.title.length).toBeGreaterThan(20);
    const description = content(doc, 'meta[name="description"]') ?? "";
    expect(description.length).toBeGreaterThanOrEqual(30);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(content(doc, 'meta[name="robots"]')).toBe("index,follow,max-image-preview:large");
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`${SITE}${route}`);
    expect(content(doc, 'meta[property="og:url"]')).toBe(`${SITE}${route}`);
    expect(content(doc, 'meta[property="og:title"]')).toBe(doc.title);
    expect(content(doc, 'meta[property="og:description"]')).toBe(description);
    expect(content(doc, 'meta[name="twitter:title"]')).toBe(doc.title);
    expect(content(doc, 'meta[name="twitter:description"]')).toBe(description);
    expect(content(doc, 'meta[property="og:image"]')).toContain("job-matcher-next-step.webp");
    expect(content(doc, 'meta[name="twitter:image"]')).toContain("job-matcher-next-step.webp");
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(doc.querySelector("h1")?.textContent?.trim().length).toBeGreaterThan(20);
    expect(doc.querySelector('link[rel="stylesheet"][href="/product-pages.css"]')).toBeTruthy();
    expect(doc.querySelector('a[href="#main"]')).toBeTruthy();
    expect(doc.querySelector('main#main[tabindex="-1"]')).toBeTruthy();
  });

  it("uses unique titles, descriptions and H1s across all pilot pages", () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const h1s = new Set<string>();
    for (const route of routes) {
      const doc = parse(read(route));
      const description = content(doc, 'meta[name="description"]') ?? "";
      expect(titles.has(doc.title), `duplicate title on ${route}`).toBe(false);
      expect(descriptions.has(description), `duplicate description on ${route}`).toBe(false);
      const h1 = doc.querySelector("h1")?.textContent?.trim() ?? "";
      expect(h1s.has(h1), `duplicate h1 on ${route}`).toBe(false);
      titles.add(doc.title);
      descriptions.add(description);
      h1s.add(h1);
    }
  });

  it.each(routes)("provides substantive, non-template content on %s", (route) => {
    const html = read(route);
    const doc = parse(html);
    expect(doc.body.textContent?.trim().length ?? 0).toBeGreaterThan(3500);
    expect(doc.querySelectorAll("article .section").length).toBeGreaterThanOrEqual(4);
    expect(doc.querySelectorAll("article h2").length).toBeGreaterThanOrEqual(4);
    expect(doc.querySelector('a[href="/search"]')).toBeTruthy();
    expect(doc.querySelector('a[href="/job-matching"]')).toBeTruthy();
    expect(doc.querySelector('a[href="/datenschutz"]')).toBeTruthy();
    expect(html).not.toMatch(/lorem ipsum|TODO|FIXME|platzhalter|beispieltext/i);
  });

  it.each(roleRoutes)("links role page %s to related roles without role-by-region combinations", (route) => {
    const doc = parse(read(route));
    const related = [...doc.querySelectorAll(".related a")].map((a) => a.getAttribute("href"));
    expect(related.filter((href) => href?.startsWith("/berufsfelder/")).length).toBeGreaterThanOrEqual(2);
    expect(doc.querySelectorAll('a[href^="/regionen/"][aria-current]')).toHaveLength(0);
  });

  it("keeps regional pages genuinely distinct and avoids shared long copy", () => {
    const sentencesByRoute = new Map<string, Set<string>>();
    const localMarkers: Record<string, RegExp> = {
      "/regionen/frankfurt-am-main": /Hauptbahnhof|Flughafen|Offenbach|Bankenviertel|S-Bahn/,
      "/regionen/darmstadt": /Hauptbahnhof|Bergstraße|Odenwald|Weiterstadt|S-Bahn/,
      "/regionen/rhein-main": /RMV|Wiesbaden|Offenbach|S-Bahn|polyzentrisch/,
      "/regionen/mainz": /Rheinland-Pfalz|Wiesbaden|Ingelheim|Hauptbahnhof|Rheinbrücke/,
    };
    for (const route of regionRoutes) {
      const doc = parse(read(route));
      const text = [...doc.querySelectorAll("article .section")]
        .filter((section) => {
          if (section.querySelector(".cta-band")) return false;
          const heading = section.querySelector("h2")?.textContent?.trim() ?? "";
          // The standard "Grenzen dieser Seite" disclaimer is intentionally shared.
          return heading !== "Grenzen dieser Seite";
        })
        .map((section) => section.textContent ?? "")
        .join(" ");
      expect(text).toMatch(localMarkers[route]);
      const sentences = new Set(
        text
          .split(/(?<=[.!?])\s+/)
          .map((sentence) => sentence.replace(/\s+/g, " ").trim())
          .filter((sentence) => sentence.length > 60)
      );
      sentencesByRoute.set(route, sentences);
    }
    for (let i = 0; i < regionRoutes.length; i++) {
      for (let j = i + 1; j < regionRoutes.length; j++) {
        const a = sentencesByRoute.get(regionRoutes[i])!;
        const b = sentencesByRoute.get(regionRoutes[j])!;
        const shared = [...a].filter((sentence) => b.has(sentence));
        expect(shared, `shared long sentences ${regionRoutes[i]} / ${regionRoutes[j]}`).toEqual([]);
      }
    }
  });

  it.each(regionRoutes)("links region page %s to other regions and products", (route) => {
    const doc = parse(read(route));
    const related = [...doc.querySelectorAll(".related a")].map((a) => a.getAttribute("href"));
    expect(related.filter((href) => href?.startsWith("/regionen/")).length).toBeGreaterThanOrEqual(2);
    expect(doc.querySelector('a[href="/ki-jobsuche"]')).toBeTruthy();
    expect(doc.querySelector('a[href="/ats-analyse"]')).toBeTruthy();
  });

  it("does not create job postings, fake salaries, statistics or guarantees", () => {
    for (const route of routes) {
      const html = read(route);
      const doc = parse(html);
      const text = doc.body.textContent ?? "";
      expect(html).not.toContain("JobPosting");
      expect(html).not.toMatch(/<script\b/i);
      expect(html).not.toContain("noindex");
      expect(text).not.toMatch(/garantiert|Erfolgsgarantie\s+für|100\s*%|alle Jobs|Top\s*\d/i);
      expect(text).not.toMatch(/\b\d{1,3}(\.\d{3})?\s*€/);
      expect(text).not.toMatch(/\b\d+(?:[.,]\d+)?\s*%\s*(?:der|mehr|weniger)?/i);
      expect(text).not.toMatch(/\b(?:durchschnittlich|Median|Gehalt|Arbeitslosigkeit|Bewerberzahl)\b/i);
    }
  });

  it.each(routes)("contains no private app links on %s", (route) => {
    const html = read(route);
    for (const privateRoute of ["/auth/", "/anmelden", "/registrieren", "/email-bestaetigen", "/dev/", "/app.html", "/landingspage2"]) {
      expect(html).not.toContain(`href="${privateRoute}`);
    }
  });

  it("includes exactly the nineteen public pages in the sitemap", () => {
    const sitemap = readFileSync(resolve(root, "public/sitemap.xml"), "utf8");
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toHaveLength(19);
    for (const route of ["/", "/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung", "/lebenslauf-analyse", "/ats-analyse", ...routes, "/datenschutz", "/impressum", "/datenschutzprinzipien"]) {
      expect(locs).toContain(`${SITE}${route}`);
    }
  });

  it("links the existing product pages and all pilot pages from the shared footer", () => {
    for (const route of routes) {
      const doc = parse(read(route));
      const labels = [...doc.querySelectorAll(".footer-nav a")].map((a) => a.getAttribute("href"));
      for (const target of ["/berufsfelder/softwareentwicklung", "/regionen/frankfurt-am-main"]) {
        expect(labels).toContain(target);
      }
    }
  });
});
