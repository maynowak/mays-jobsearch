import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const routes = ["/ki-jobsuche", "/job-matching", "/bewerbungsverwaltung", "/lebenslauf-analyse", "/ats-analyse"] as const;
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
const content = (doc: Document, selector: string) =>
  doc.querySelector(selector)?.getAttribute("content") ?? null;

describe("B04 public product pages", () => {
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

  it.each([...routes])("sets the active navigation state and intended primary CTA for %s", (route) => {
    const doc = parse(readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8"));
    const current = doc.querySelectorAll('.site-nav a[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.getAttribute("href")).toBe(route);

    const expectedCta = route === "/bewerbungsverwaltung"
      ? "/profil"
      : route === "/lebenslauf-analyse"
        ? "/cv-builder/workspace"
        : "/search";
    expect(doc.querySelector(`.hero__actions a[href="${expectedCta}"]`)).toBeTruthy();
  });

  it("uses unique titles, descriptions and social metadata on all five pages", () => {
    const seen = new Map<string, Set<string>>();
    for (const field of ["title", "description", "og:title", "og:description", "twitter:title", "twitter:description"]) {
      seen.set(field, new Set());
    }
    for (const route of routes) {
      const doc = parse(readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8"));
      const values: Record<string, string | null> = {
        title: doc.title,
        description: content(doc, 'meta[name="description"]'),
        "og:title": content(doc, 'meta[property="og:title"]'),
        "og:description": content(doc, 'meta[property="og:description"]'),
        "twitter:title": content(doc, 'meta[name="twitter:title"]'),
        "twitter:description": content(doc, 'meta[name="twitter:description"]'),
      };
      for (const [field, value] of Object.entries(values)) {
        expect(value, `${field} missing on ${route}`).toBeTruthy();
        const bucket = seen.get(field)!;
        expect(bucket.has(value!), `${field} duplicated on ${route}`).toBe(false);
        bucket.add(value!);
      }
      expect(content(doc, 'meta[property="og:url"]')).toBe(`https://www.mays-job-matcher.app${route}`);
      expect(content(doc, 'meta[property="og:image"]')).toBeTruthy();
      expect(content(doc, 'meta[name="twitter:image"]')).toBeTruthy();
      expect(doc.querySelector('main#main[tabindex="-1"]')).toBeTruthy();
    }
  });

  it.each([...routes])("links %s to the intended CTA and the other product page", (route) => {
    const doc = parse(readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8"));
    expect(doc.querySelector('a[href="/search"]')).toBeTruthy();

    const other = route === "/ki-jobsuche" ? "/job-matching" : "/ki-jobsuche";
    expect(doc.querySelector(`a[href="${other}"]`)).toBeTruthy();
    expect(doc.querySelector('a[href="/"]')).toBeTruthy();
    expect(doc.querySelector('a[href="/datenschutz"]')).toBeTruthy();
  });

  it("limits private app links to the intended product CTAs", () => {
    const disallowed = ["/auth/", "/anmelden", "/registrieren", "/email-bestaetigen", "/dev/", "/app.html", "/landingspage2"];
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      for (const privateRoute of disallowed) expect(html).not.toContain(`href="${privateRoute}`);
      expect(html).not.toContain("noindex");
    }
  });

  it("contains no placeholder or testimonial claims", () => {
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      expect(html).not.toMatch(/lorem ipsum|TODO|FIXME|garantiert|100\s*%|anonyme Bewerbung|vollständig anonym|DSGVO-konform|DSGVO-Siegel|kostenlos|alle Jobs (finden|verfügbar|enthalten)|ChatGPT-Integration/i);
      expect(html).toMatch(/keine Erfolgsgarantie/i);
      expect(html).not.toMatch(/Top 5|Top-5|lokal einblenden|Kandidaten/i);
    }
    for (const route of ["/ki-jobsuche", "/job-matching"]) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      expect(html).toMatch(/maximal zehn|bis zu zehn/i);
      expect(html).toMatch(/fünf besten (zusätzlich|erhalten zusätzlich)/i);
    }
  });

  it("shows a clearly fictional, static matching example in the real output format", () => {
    const html = readFileSync(resolve(root, "public/job-matching/index.html"), "utf8");
    const doc = parse(html);
    const example = doc.querySelector(".matching-example");
    expect(example).toBeTruthy();
    expect(example?.querySelector(".example-label")?.textContent).toContain("FIKTIVES BEISPIEL");
    expect(example?.textContent).toContain("Junior Data Analyst (fiktiv)");
    expect(example?.textContent).toContain("Beispielunternehmen");
    expect(example?.textContent).toContain("78 / 100");
    expect(example?.textContent).toContain("Vorbereitungsfrage");
    expect(html).toContain("keine echte Stelle");
    expect(example?.textContent).toContain("aus der Begründung abgeleitet");
    expect(example?.querySelector(".example-reason")?.textContent).toContain("SQL, Python, Excel, Datenvisualisierung und analytischem Denken");
    expect(example?.querySelector(".example-reason")?.textContent).toContain("dbt");
    expect(example?.querySelector(".example-reason")?.textContent).toContain("Cloud-Datenplattform");
    const matches = [...(example?.querySelectorAll(".example-matches li") ?? [])].map((item) => item.textContent ?? "");
    const gaps = [...(example?.querySelectorAll(".example-gaps li") ?? [])].map((item) => item.textContent ?? "");
    const reason = example?.querySelector(".example-reason")?.textContent ?? "";
    expect(matches).toHaveLength(4);
    expect(gaps).toHaveLength(2);
    for (const match of matches) {
      for (const term of match.split(/\s+und\s+/)) {
        const expected = term.trim() === "Analytisches Denken" ? "analytischem Denken" : term.trim();
        expect(reason.toLowerCase()).toContain(expected.toLowerCase());
      }
    }
    expect(reason).toContain("dbt");
    expect(reason).toContain("Cloud-Datenplattform");
    expect(example?.querySelectorAll("a")).toHaveLength(0);
    expect(example?.querySelectorAll("script")).toHaveLength(0);
    expect(html).not.toMatch(/on(click|submit|load)=/i);
  });

  it("uses consolidated user terminology and grammar on all five pages", () => {
    const banned = /\bConsent\b|\bTemplates?\b|\bWorkspace\b|\bSession\b|\bScore\b|\bSkills\b|paginier|\bReload\b|Speicherpfad|Anwendungs-Einwilligung|einen Passungsbewertung|Er (ordnet|kann|hängt|ersetzt)|Ein hoher Passungsbewertung|Ein niedriger Passungsbewertung|ein niedrige Passungsbewertung|Kein Parser-Bewertung|ein ATS-Bewertung|keinen allgemeinen (ATS-)?Parser-Bewertung|nachvollziehbarer Passungsbewertung/i;
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      const doc = parse(html);
      expect(doc.body?.textContent ?? "").not.toMatch(banned);
      expect(doc.head.textContent ?? "").not.toMatch(banned);
    }
    expect(readFileSync(resolve(root, "public/job-matching/index.html"), "utf8")).toContain("Passungsbewertung");
    expect(readFileSync(resolve(root, "public/lebenslauf-analyse/index.html"), "utf8")).toContain("Vorlagen");
  });

  it("keeps the public positioning document aligned with the five-page terminology", () => {
    const text = readFileSync(resolve(root, "docs/marketing/PRODUCT-POSITIONING.md"), "utf8");
    expect(text).not.toMatch(/\bScore\b|\bConsent\b|\bTemplates?\b|\bWorkspace\b|\bSession\b|\bKandidaten\b|\bSkills\b|Limited Pilot|Löschmarker|paginier/i);
    expect(text).toContain("Arbeitsbereich");
    expect(text).toContain("Sitzung");
    expect(text).toContain("Einwilligung");
  });

  it("provides a compact, scrollable mobile navigation and safe anchor offset", () => {
    const css = readFileSync(resolve(root, "public/product-pages.css"), "utf8");
    expect(css).toContain("@media (max-width: 1023px)");
    expect(css).toMatch(/\.site-nav\s*{[^}]*flex-wrap:\s*nowrap/s);
    expect(css).toMatch(/\.site-nav\s*{[^}]*overflow-x:\s*auto/s);
    expect(css).toContain("scroll-padding-top: 132px");
    expect(css).toContain("scrollbar-width: thin");
    expect(css).toContain("scroll-snap-type: x proximity");
    expect(css).toMatch(/@media \(max-width: 500px\)[\s\S]*?\.site-nav a\[aria-current="page"\]\s*{[^}]*order:\s*-1/s);
    expect(css).toMatch(/\.site-nav a\[href="\/"\][\s\S]{0,80}display:\s*none/);
  });

  it("includes all five product URLs in the sitemap exactly once", () => {
    const sitemap = readFileSync(resolve(root, "public/sitemap.xml"), "utf8");
    for (const route of routes) {
      const loc = `<loc>https://www.mays-job-matcher.app${route}</loc>`;
      expect(sitemap.split(loc)).toHaveLength(2);
    }
  });

  it("provides crawlable product links from the static landing shell", () => {
    const html = readFileSync(resolve(root, "index.html"), "utf8");
    expect(html).toContain('aria-label="Produktübersicht"');
    for (const route of routes) expect(html).toContain(`href="${route}"`);
  });

  it("links every product page to all five product routes and one current page", () => {
    for (const route of routes) {
      const html = readFileSync(resolve(root, "public", route.slice(1), "index.html"), "utf8");
      expect((html.match(/aria-current="page"/g) ?? []).length).toBe(1);
      for (const target of routes) expect(html).toContain(`href="${target}"`);
    }
  });

  it("keeps 44px touch targets and the focus ring in the shared CSS", () => {
    const css = readFileSync(resolve(root, "public/product-pages.css"), "utf8");
    for (const selector of ["summary {", ".brand {", ".button {", ".related a {", ".footer-nav a {"]) {
      const start = css.indexOf(selector);
      expect(start, `missing ${selector}`).toBeGreaterThanOrEqual(0);
      const block = css.slice(start, start + 240);
      expect(block).toMatch(/min-height:\s*44px|min-height:\s*46px/);
    }
    expect(css).toContain("outline: 3px solid var(--pp-brand-dark)");
  });

  it("asserts the factual product limits", () => {
    const ki = readFileSync(resolve(root, "public/ki-jobsuche/index.html"), "utf8");
    expect(ki).toMatch(/ohne Anmeldung/);
    expect(ki).toMatch(/maximal zehn|bis zu zehn/i);
    expect(ki).toContain("keine gesonderte Einwilligung vorgesehen");
    expect(ki).toContain("besondere Kategorien personenbezogener Daten");
    expect(readFileSync(resolve(root, "public/job-matching/index.html"), "utf8")).toContain("keine gesonderte Einwilligung vorgesehen");
    const ats = readFileSync(resolve(root, "public/ats-analyse/index.html"), "utf8");
    expect(ats).toMatch(/maximal fünf|bis zu fünf/i);
    const cv = readFileSync(resolve(root, "public/lebenslauf-analyse/index.html"), "utf8");
    expect(cv).toMatch(/acht Abschnitte/i);
    expect(cv).toMatch(/drei (Vorlagen|Templates)/i);
  });

  it("uses only the approved public link allowlist", () => {
    const allowed = new Set([
      "#main",
      "/",
      "/ki-jobsuche",
      "/job-matching",
      "/bewerbungsverwaltung",
      "/lebenslauf-analyse",
      "/ats-analyse",
      "/search",
      "/profil",
      "/cv-builder/workspace",
      "/datenschutz",
      "/impressum",
      "/datenschutzprinzipien",
      "/berufsfelder/softwareentwicklung",
      "/berufsfelder/cloud-engineering",
      "/berufsfelder/it-administration",
      "/berufsfelder/devops",
      "/berufsfelder/it-security",
      "/berufsfelder/it-oeffentlicher-dienst",
      "/regionen/frankfurt-am-main",
      "/regionen/darmstadt",
      "/regionen/rhein-main",
      "/regionen/mainz",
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
