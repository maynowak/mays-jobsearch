// JM-UX-58: visual and geometric radar-label acceptance.
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { isAppModuleRequest } from "./_helpers/api-module-mock.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(repoRoot, "docs/reports/assets/JM-UX-58");
const port = 5218;
const base = `http://localhost:${port}`;

const models = {
  models: [{ id: "mock-model", name: "Mock Model", provider: { id: "openrouter", name: "OpenRouter" } }],
  defaultModel: "mock-model",
  recommendedModel: "mock-model",
  fallbackModel: null,
  fallbackMaxAttempts: 3,
};

const titles = [
  "Senior Platform Reliability Engineer for Cloud Infrastructure and Developer Experience",
  "Data Engineer",
  "Staff Frontend Engineer for Design Systems, Accessibility and Internationalization",
  "Product Manager",
  "Principal Security Engineer for Identity, Privacy and Cloud Platform Operations",
];

function makeJobs() {
  return titles.map((title, index) => ({
    slug: `job-${index}`,
    title,
    company_name: `Beispiel GmbH ${index}`,
    location: ["Berlin"],
    remote: index % 2 === 0,
    tags: ["React", "TypeScript", "AWS"],
    url: `https://example.invalid/jobs/${index}`,
    source: ["arbeitnow"],
  }));
}

function startVite() {
  return spawn("npm", ["run", "dev", "--", "--port", String(port), "--strictPort"], {
    cwd: repoRoot,
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
}

async function waitForServer(timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${base}/search`);
      if (response.ok) return;
    } catch {
      // retry
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  }
  throw new Error("Vite did not become ready");
}

async function prepare(page, jobs) {
  await page.route("**/api/**", async (route) => {
    if (isAppModuleRequest(route.request().url())) return route.continue();
    const url = new URL(route.request().url());
    if (url.pathname === "/api/models") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(models) });
    }
    if (url.pathname === "/api/jobs") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ jobs, meta: { totalFiltered: jobs.length } }),
      });
    }
    if (url.pathname === "/api/match") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          matches: jobs.map((job) => ({ score: 91, why: "Guter Fit.", prepare: "Frage nach dem Team.", job })),
          meta: { evaluated: jobs.length },
        }),
      });
    }
    return route.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });
}

async function runViewport(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "de-DE" });
  await context.addInitScript(() => localStorage.setItem("mj-lang", "de"));
  const page = await context.newPage();
  const jobs = makeJobs();
  await prepare(page, jobs);
  await page.goto(`${base}/search`, { waitUntil: "networkidle" });
  await page.fill("#skills", "AWS Fullstack");
  await page.getByRole("button", { name: "Meine Treffer finden" }).click();
  await page.locator(".search-results-summary").waitFor();
  await page.waitForTimeout(500);

  const radar = page.locator(".match-radar");
  const rail = page.locator(".match-radar__rail");
  await rail.hover();
  await page.waitForTimeout(150);
  const labels = page.locator(".match-radar__label");
  await labels.first().waitFor();
  const metrics = await page.evaluate(() => {
    const labelNodes = [...document.querySelectorAll(".match-radar__label")];
    const labels = labelNodes.map((node) => {
      const rect = node.getBoundingClientRect();
      const text = node.querySelector(".match-radar__label-text");
      const style = getComputedStyle(node);
      return {
        title: node.getAttribute("title"),
        text: text?.textContent ?? "",
        fontSize: style.fontSize,
        width: Math.round(rect.width * 10) / 10,
        height: Math.round(rect.height * 10) / 10,
        top: Math.round(rect.top * 10) / 10,
        left: Math.round(rect.left * 10) / 10,
        right: Math.round(rect.right * 10) / 10,
        bottom: Math.round(rect.bottom * 10) / 10,
        lines: text ? Math.round(text.getBoundingClientRect().height / parseFloat(style.lineHeight)) : 0,
      };
    });
    const cards = [...document.querySelectorAll(".match-card, .remaining-card")].map((node) => {
      const rect = node.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    });
    const actions = [...document.querySelectorAll(".match-card button, .match-card a, .remaining-card button, .remaining-card a, .job-actions button, .job-actions a, .results-header button, .results-header a, .results-header input, .results-header select")].map((node) => {
      const rect = node.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    });
    return { labels, cards, actions };
  });
  const firstMarker = page.locator("[data-radar-marker-id]").first();
  await firstMarker.focus();
  await page.waitForTimeout(100);
  const focused = await page.evaluate(() => {
    const marker = document.activeElement;
    const label = document.querySelector(".match-radar__label");
    return {
      markerTag: marker?.tagName ?? null,
      ariaLabel: marker?.getAttribute("aria-label") ?? null,
      markerTitle: marker?.getAttribute("title") ?? null,
      labelTitle: label?.getAttribute("title") ?? null,
    };
  });

  const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const labelOverlaps = [];
  for (let i = 0; i < metrics.labels.length; i += 1) {
    for (let j = i + 1; j < metrics.labels.length; j += 1) {
      if (overlap(metrics.labels[i], metrics.labels[j])) labelOverlaps.push([i, j]);
    }
  }
  const cardOverlaps = metrics.labels.flatMap((label, index) =>
    metrics.cards.map((card, cardIndex) => overlap(label, card) ? [index, cardIndex] : null).filter(Boolean)
  );
  const actionOverlaps = metrics.labels.flatMap((label, index) =>
    metrics.actions.map((action, actionIndex) => overlap(label, action) ? [index, actionIndex] : null).filter(Boolean)
  );
  const fontSizes = [...new Set(metrics.labels.map((label) => label.fontSize))];
  const fullTitles = metrics.labels.every((label) =>
    Boolean(label.title) && titles.some((title) => label.title === title || label.title.startsWith(`${title} ·`))
  );
  if (fontSizes.some((size) => size !== "12px" && size !== "13px")) {
    throw new Error(`${width}: unexpected label font sizes ${JSON.stringify(fontSizes)}`);
  }
  if (!metrics.labels.some((label) => label.lines >= 2)) {
    throw new Error(`${width}: long labels do not wrap`);
  }
  if (labelOverlaps.length || cardOverlaps.length || actionOverlaps.length) {
    throw new Error(`${width}: label overlap ${JSON.stringify({ labelOverlaps, cardOverlaps, actionOverlaps })}`);
  }
  if (!fullTitles || !focused.ariaLabel || !focused.markerTitle || !focused.labelTitle) {
    throw new Error(`${width}: full title is not accessible ${JSON.stringify({ fullTitles, focused })}`);
  }
  await page.screenshot({ path: resolve(evidenceDir, `radar-labels-${width}.png`), fullPage: false });
  await context.close();
  return { width, height, metrics, focused, labelOverlaps, cardOverlaps, actionOverlaps, fontSizes };
}

async function runMobile(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "de-DE" });
  await context.addInitScript(() => localStorage.setItem("mj-lang", "de"));
  const page = await context.newPage();
  const jobs = makeJobs();
  await prepare(page, jobs);
  await page.goto(`${base}/search`, { waitUntil: "networkidle" });
  await page.fill("#skills", "AWS Fullstack");
  await page.getByRole("button", { name: "Meine Treffer finden" }).click();
  await page.locator(".search-results-summary").waitFor();
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const labelsVisible = await page.locator(".match-radar__label").count();
  await page.screenshot({ path: resolve(evidenceDir, "radar-labels-mobile-390.png"), fullPage: false });
  await context.close();
  return { width: 390, overflow, labelsVisible };
}

async function main() {
  const vite = startVite();
  try {
    await waitForServer();
    await mkdir(evidenceDir, { recursive: true });
    const browser = await playwright.chromium.launch();
    const results = [];
    for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 900], [1024, 900]]) {
      results.push(await runViewport(browser, width, height));
    }
    const mobile = await runMobile(browser);
    const payload = { status: "PASS", results, mobile };
    await writeFile(resolve(evidenceDir, "radar-label-assertions.json"), `${JSON.stringify(payload, null, 2)}\n`);
    console.log(JSON.stringify(payload, null, 2));
    await browser.close();
  } finally {
    try {
      process.kill(-vite.pid, "SIGTERM");
    } catch {
      // ignore
    }
  }
}

await main();
