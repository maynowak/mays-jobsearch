// Local HTTP delivery check for the SEO configuration.
//
// This emulates the deployed behaviour of the `rewrites` and `headers` blocks in
// vercel.json against the real HTML/robots/sitemap files. It is NOT a substitute
// for verifying an actual Vercel preview deployment (see JM-MARKETING-01B), but
// it proves that the shipped response for a route carries the intended metadata
// and X-Robots-Tag header instead of relying on client-side DOM changes.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { APP_ROUTES, HOME_URL, LEGAL_ROUTES } from "./lib/seoHead";

interface Rewrite {
  source: string;
  destination: string;
}
interface HeaderRule {
  source: string;
  headers: Array<{ key: string; value: string }>;
}
interface VercelConfig {
  rewrites?: Rewrite[];
  headers?: HeaderRule[];
}

const root = process.cwd();
const config = JSON.parse(readFileSync(resolve(root, "vercel.json"), "utf8")) as VercelConfig;

const matchesSource = (source: string, pathname: string) => {
  if (source.endsWith("/(.*)")) return pathname.startsWith(source.slice(0, -4));
  return source === pathname;
};

const resolveFile = (pathname: string) => {
  // Vercel gives the filesystem precedence over rewrites. A static
  // public/<route>/index.html therefore wins over the app.html rewrite.
  if (pathname !== "/" && existsSync(resolve(root, "public", pathname.slice(1), "index.html"))) {
    return { file: `public${pathname}/index.html`, type: "text/html; charset=utf-8" };
  }
  const rewrite = (config.rewrites ?? []).find((entry) => entry.source === pathname);
  const target = (rewrite?.destination ?? pathname).split("?")[0];
  if (target === "/") return { file: "index.html", type: "text/html; charset=utf-8" };
  if (target === "/index.html") return { file: "index.html", type: "text/html; charset=utf-8" };
  if (target === "/app.html") return { file: "app.html", type: "text/html; charset=utf-8" };
  if (target === "/robots.txt") return { file: "public/robots.txt", type: "text/plain; charset=utf-8" };
  if (target === "/sitemap.xml") return { file: "public/sitemap.xml", type: "application/xml; charset=utf-8" };
  return null;
};

let server: Server;
let baseUrl = "";

beforeAll(async () => {
  server = createServer((request, response) => {
    const pathname = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    const resolvedFile = resolveFile(pathname);
    if (!resolvedFile) {
      response.statusCode = 404;
      response.setHeader("content-type", "text/plain; charset=utf-8");
      response.end("not found");
      return;
    }
    for (const rule of config.headers ?? []) {
      if (!matchesSource(rule.source, pathname)) continue;
      for (const header of rule.headers) response.setHeader(header.key, header.value);
    }
    response.statusCode = 200;
    response.setHeader("content-type", resolvedFile.type);
    response.end(readFileSync(resolve(root, resolvedFile.file)));
  });
  await new Promise<void>((resolveListening) => {
    server.listen(0, "127.0.0.1", resolveListening);
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolveClose, rejectClose) => {
    server.close((error) => (error ? rejectClose(error) : resolveClose()));
  });
});

const get = (pathname: string) => fetch(`${baseUrl}${pathname}`);
const parseHtml = (body: string) => new DOMParser().parseFromString(body, "text/html");
const robotsContent = (body: string) =>
  parseHtml(body).querySelector('meta[name="robots"]')?.getAttribute("content") ?? "";

describe("served landing page", () => {
  it("returns indexable metadata with the canonical URL", async () => {
    const response = await get("/");
    const body = await response.text();
    const doc = parseHtml(body);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(response.headers.get("x-robots-tag")).toBeNull();
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(HOME_URL);
    expect(robotsContent(body)).toBe("index,follow,max-image-preview:large");
    expect(doc.querySelector('meta[property="og:url"]')?.getAttribute("content")).toBe(HOME_URL);
    expect(doc.title).toBe("KI-gestützte Jobsuche & Job Matching | May's Job Matcher");
  });
});

describe.each([...APP_ROUTES])("served private route %s", (route) => {
  it("returns no canonical and noindex at HTTP level", async () => {
    const response = await get(route);
    const body = await response.text();
    const doc = parseHtml(body);

    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(doc.querySelector('link[rel="canonical"]')).toBeNull();
    expect(doc.querySelector('meta[property="og:url"]')).toBeNull();
    expect(robotsContent(body)).toContain("noindex");
  });
});

describe.each([...LEGAL_ROUTES])("served public legal route %s", (route) => {
  it("is directly reachable and indexable with a self-canonical", async () => {
    const response = await get(route);
    const body = await response.text();
    const doc = parseHtml(body);

    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toBeNull();
    expect(robotsContent(body)).toBe("index,follow");
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `https://www.mays-job-matcher.app${route}`
    );
  });
});

describe("technical SEO files", () => {
  it("serves robots.txt with a sitemap reference and no API crawling", async () => {
    const response = await get("/robots.txt");
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(body).toContain(`Sitemap: ${HOME_URL}sitemap.xml`);
    expect(body).toContain("Disallow: /api/");
    // Google guidance: noindex pages must remain crawlable so the directive
    // can be seen. Private routes are protected by X-Robots-Tag, not robots.txt.
    for (const route of [
      "/profil",
      "/search",
      "/cv-builder/workspace",
      "/auth/",
      "/anmelden",
      "/registrieren",
      "/email-bestaetigen",
      "/landingspage2",
      "/app.html",
      "/dev/",
    ]) {
      expect(body).not.toContain(`Disallow: ${route}`);
    }
  });

  it("serves a sitemap with landing and public legal pages, without private routes", async () => {
    const response = await get("/sitemap.xml");
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("xml");
    expect(body).toContain(`<loc>${HOME_URL}</loc>`);
    for (const route of LEGAL_ROUTES) {
      expect(body).toContain(`<loc>https://www.mays-job-matcher.app${route}</loc>`);
    }
    for (const route of APP_ROUTES) {
      expect(body).not.toContain(`<loc>https://www.mays-job-matcher.app${route}</loc>`);
    }
  });
});
