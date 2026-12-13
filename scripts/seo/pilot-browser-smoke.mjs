#!/usr/bin/env node
// Reproducible browser smoke for the Orchestra C static pilot pages.
// Serves dist/ with filesystem precedence (like Vercel), then checks the ten
// pilot pages at 320/768/1440 for metadata, landmarks, overflow and console
// errors. Writes the raw result to the report asset path.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";

const root = process.cwd();
const dist = resolve(root, "dist");
const output = resolve(root, "docs/reports/assets/JM-SEO-MARKETING-ORCHESTRA-C/browser-smoke.txt");
const routes = [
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
];
const widths = [320, 768, 1440];

if (!existsSync(join(dist, "index.html"))) {
  console.error("dist/index.html is missing; run npm run build first");
  process.exit(2);
}

function fileFor(pathname) {
  if (pathname === "/" || pathname === "/index.html") return join(dist, "index.html");
  const clean = decodeURIComponent(pathname);
  const direct = join(dist, clean);
  if (existsSync(direct) && statSync(direct).isFile()) return direct;
  const nested = join(dist, clean, "index.html");
  return existsSync(nested) ? nested : null;
}

const server = createServer((request, response) => {
  const pathname = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
  const file = fileFor(pathname);
  if (!file) {
    response.statusCode = 404;
    response.end("not found");
    return;
  }
  response.statusCode = 200;
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.end(readFileSync(file));
});

await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const base = `http://127.0.0.1:${server.address().port}`;
const lines = [
  "Orchestra C static-page browser smoke",
  "Server: local static filesystem server over dist/ (filesystem precedence like Vercel)",
  `Viewports: ${widths.join(", ")}`,
  `Routes: ${routes.length} pilot pages`,
  "Checks per route: HTTP 200, one h1, self-canonical, lang=de, skip link, main#main[tabindex=-1], nav aria-label, pilot footer nav, no horizontal overflow, no console errors",
  "",
];
const failures = [];
const browser = await chromium.launch({ headless: true });

for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  for (const route of routes) {
    const page = await context.newPage();
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    const response = await page.goto(base + route, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts?.ready);
    await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
    const data = await page.evaluate(() => ({
      h1: document.querySelectorAll("h1").length,
      h1text: document.querySelector("h1")?.textContent?.trim() ?? "",
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
      skip: Boolean(document.querySelector('a.skip-link[href="#main"]')),
      main: Boolean(document.querySelector('main#main[tabindex="-1"]')),
      lang: document.documentElement.lang,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      nav: Boolean(document.querySelector('nav[aria-label="Hauptnavigation"]')),
      footer: Boolean(document.querySelector('nav[aria-label="Berufsfelder"]')),
    }));
    const problems = [];
    if (!response || response.status() !== 200) problems.push(`status=${response?.status()}`);
    if (data.h1 !== 1 || !data.h1text) problems.push("h1");
    if (data.canonical !== `https://www.mays-job-matcher.app${route}`) problems.push("canonical");
    if (!data.skip || !data.main || data.lang !== "de" || !data.nav || !data.footer) problems.push("a11y-structure");
    if (data.overflow) problems.push("overflow");
    if (errors.length) problems.push(`console=${errors[0]}`);
    lines.push(`${problems.length ? "FAIL" : "PASS"} ${width}px ${route}${problems.length ? ` ${problems.join(",")}` : ""}`);
    if (problems.length) failures.push({ width, route, problems });
    await page.close();
  }
  await context.close();
}

await browser.close();
server.close();
lines.push("");
lines.push(`Result: ${routes.length * widths.length - failures.length}/${routes.length * widths.length} PASS`);
writeFileSync(output, `${lines.join("\n")}\n`);
if (failures.length) {
  console.error(`browser smoke failed: ${failures.length} check(s); see ${output}`);
  process.exit(1);
}
console.log(`browser smoke PASS: ${routes.length * widths.length} checks; ${output}`);
