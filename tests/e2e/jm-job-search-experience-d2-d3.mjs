// WG-D D2/D3 — responsive results layout + floating back-to-top acceptance.
// Runs against a deterministic local Vite server with all /api/** mocked.
// No provider calls, no backend, no deploy. Isolated port fails closed if occupied.
//
// Run: node tests/e2e/jm-job-search-experience-d2-d3.mjs

import { spawn } from "node:child_process";
import net from "node:net";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const PORT = 5293;
const BASE = `http://127.0.0.1:${PORT}`;
const GRID_MIN_WIDTH = 760;
const SCROLL_THRESHOLD = 480;

const MODELS = {
  models: [{ id: "mock-model", name: "Mock Model" }],
  defaultModel: "mock-model",
  recommendedModel: "mock-model",
  fallbackModel: null,
};

function makeJob(index) {
  return {
    slug: `d2-d3-job-${index}`,
    title: `Fullstack Developer ${index}`,
    company_name: `Beispiel GmbH ${index}`,
    location: ["Berlin"],
    remote: index % 2 === 0,
    tags: ["React", "TypeScript", "AWS"],
    url: `https://example.invalid/jobs/${index}`,
    source: ["arbeitnow"],
    description: "<p>Rolle für den deterministischen Browser-Test.</p>",
    descriptionPlain: "Rolle für den deterministischen Browser-Test.",
  };
}

const JOBS = Array.from({ length: 30 }, (_, index) => makeJob(index + 1));

async function assertPortFree() {
  await new Promise((resolvePromise, rejectPromise) => {
    const server = net.createServer();
    server.once("error", (error) => {
      rejectPromise(new Error(`Port ${PORT} is occupied; refusing to start (${error.code}).`));
    });
    server.once("listening", () => {
      server.close(() => resolvePromise());
    });
    server.listen(PORT, "127.0.0.1");
  });
}

function startVite() {
  const child = spawn(
    process.execPath,
    [resolve(repoRoot, "node_modules/vite/bin/vite.js"), "--port", String(PORT), "--strictPort", "--host", "127.0.0.1"],
    { cwd: repoRoot, stdio: ["ignore", "pipe", "pipe"], detached: true, env: { ...process.env, BROWSER: "none" } }
  );
  let stderr = "";
  child.stderr.on("data", (chunk) => { stderr += String(chunk); });
  return { child, stderr: () => stderr };
}

async function waitForServer(timeoutMs = 45000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${BASE}/search`);
      if (response.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  throw new Error("Vite did not become ready");
}

async function openPage(browser, { width, height, reducedMotion = "no-preference", preference = "grid" }) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: "de-DE",
    reducedMotion: reducedMotion === "reduce" ? "reduce" : "no-preference",
  });
  await context.addInitScript(({ view }) => {
    localStorage.setItem("mj-lang", "de");
    localStorage.setItem("mj-results-view", view);
  }, { view: preference });
  const page = await context.newPage();
  const consoleErrors = [];
  const apiRequests = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith("/api/_lib/")) return route.continue();
    apiRequests.push(`${route.request().method()} ${url.pathname}`);
    const json = (status, body) => route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
    if (url.pathname === "/api/models") return json(200, MODELS);
    if (url.pathname === "/api/jobs") {
      return json(200, { jobs: JOBS, meta: { totalFiltered: JOBS.length } });
    }
    if (url.pathname === "/api/match") return json(200, { matches: [], meta: { evaluated: 0 } });
    return json(404, { error: "not mocked", code: "not_mocked" });
  });
  return { context, page, consoleErrors, apiRequests };
}

async function loadResults(page) {
  await page.goto(`${BASE}/search`, { waitUntil: "networkidle" });
  await page.fill("#skills", "AWS Fullstack");
  await page.getByRole("button", { name: "Meine Treffer finden" }).click();
  await page.getByText("30 Stellen gefunden").waitFor({ timeout: 15000 });
  await page.locator(".results").waitFor();
  await page.waitForTimeout(300);
}

async function measureLayout(page) {
  return page.evaluate((gridMin) => {
    const results = document.querySelector(".results");
    const list = document.querySelector(".match-list");
    const gridButton = Array.from(document.querySelectorAll(".results-view-toggle button"))
      .find((button) => button.textContent?.trim() === "Raster") || null;
    const listButton = Array.from(document.querySelectorAll(".results-view-toggle button"))
      .find((button) => button.textContent?.trim() === "Liste") || null;
    const resultsWidth = results ? results.getBoundingClientRect().width : 0;
    return {
      resultsWidth: Math.round(resultsWidth),
      suitable: resultsWidth >= gridMin,
      effectiveView: results?.getAttribute("data-effective-view") ?? null,
      gridAvailableAttr: results?.getAttribute("data-grid-available") ?? null,
      listHasGridClass: Boolean(list?.classList.contains("match-list--grid")),
      gridButtonVisible: Boolean(gridButton),
      gridPressed: gridButton?.getAttribute("aria-pressed") ?? null,
      listPressed: listButton?.getAttribute("aria-pressed") ?? null,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      bodyOverflowX: document.body.scrollWidth - window.innerWidth,
    };
  }, GRID_MIN_WIDTH);
}

async function measureBackToTop(page) {
  return page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll(".back-to-top"));
    const visible = buttons.filter((button) => {
      const style = getComputedStyle(button);
      const rect = button.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
    });
    const button = visible[0] || null;
    if (!button) return { visibleCount: visible.length, present: false };
    const rect = button.getBoundingClientRect();
    const style = getComputedStyle(button);
    return {
      visibleCount: visible.length,
      present: true,
      resultsScoped: button.classList.contains("back-to-top--results"),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      right: Math.round(rect.right),
      bottom: Math.round(rect.bottom),
      position: style.position,
      ariaLabel: button.getAttribute("aria-label"),
      inViewport: rect.left >= 0 && rect.top >= 0 && rect.right <= window.innerWidth && rect.bottom <= window.innerHeight,
      scrollY: Math.round(window.scrollY),
      overlaps: Array.from(document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]'))
        .filter((element) => element !== button && !button.contains(element))
        .filter((element) => {
          const elementRect = element.getBoundingClientRect();
          if (elementRect.width === 0 || elementRect.height === 0) return false;
          return !(elementRect.right <= rect.left || elementRect.left >= rect.right || elementRect.bottom <= rect.top || elementRect.top >= rect.bottom);
        })
        .map((element) => (element.getAttribute("aria-label") || element.textContent || "").trim().slice(0, 50)),
    };
  });
}

async function checkBackToTop(page, width, record) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  const atTop = await measureBackToTop(page);
  if (atTop.present) throw new Error(`${width}px: back-to-top visible at top ${JSON.stringify(atTop)}`);

  await page.evaluate(() => window.scrollTo(0, 1200));
  await page.waitForTimeout(350);
  const visible = await measureBackToTop(page);
  if (!visible.present) throw new Error(`${width}px: back-to-top missing after scrolling to 1200`);
  if (visible.visibleCount !== 1) throw new Error(`${width}px: expected exactly one visible back-to-top, got ${visible.visibleCount}`);
  if (!visible.resultsScoped) throw new Error(`${width}px: visible back-to-top is not the results-scoped control`);
  if (visible.width < 44 || visible.height < 44) throw new Error(`${width}px: touch target below 44px (${visible.width}x${visible.height})`);
  if (visible.position !== "fixed") throw new Error(`${width}px: back-to-top is not fixed (${visible.position})`);
  if (!visible.inViewport) throw new Error(`${width}px: back-to-top outside viewport ${JSON.stringify(visible)}`);
  if (visible.ariaLabel !== "Nach oben") throw new Error(`${width}px: unexpected aria-label ${visible.ariaLabel}`);
  if (visible.overlaps.length > 0) {
    throw new Error(`${width}px: back-to-top overlaps actions: ${visible.overlaps.join(" | ")}`);
  }

  await page.evaluate(() => {
    const original = window.scrollTo.bind(window);
    window.__backToTopScrollCalls = [];
    window.scrollTo = (...args) => {
      window.__backToTopScrollCalls.push(args);
      return original(...args);
    };
  });
  await page.locator(".back-to-top--results").click();
  await page.waitForFunction(() => window.scrollY <= 1, null, { timeout: 4000 });
  await page.waitForTimeout(250);
  const afterClick = await measureBackToTop(page);
  if (afterClick.present) throw new Error(`${width}px: back-to-top still visible at top after click`);
  if (new URL(page.url()).pathname !== "/search") throw new Error(`${width}px: back-to-top changed route`);
  const scrollCalls = await page.evaluate(() => window.__backToTopScrollCalls);
  record.backToTop = { ...visible, scrollCalls: JSON.stringify(scrollCalls), returnedToTop: true };
}

async function scenarioWidth(browser, width, height) {
  const { context, page, consoleErrors, apiRequests } = await openPage(browser, { width, height });
  try {
    await loadResults(page);
    const layout = await measureLayout(page);
    if (layout.overflowX > 1 || layout.bodyOverflowX > 1) {
      throw new Error(`${width}px: horizontal overflow x=${layout.overflowX} body=${layout.bodyOverflowX}`);
    }
    if (layout.suitable) {
      if (!layout.gridButtonVisible) throw new Error(`${width}px: grid option missing although container ${layout.resultsWidth}px is suitable`);
      if (layout.gridPressed !== "true" || layout.effectiveView !== "grid" || !layout.listHasGridClass) {
        throw new Error(`${width}px: stored grid preference not restored ${JSON.stringify(layout)}`);
      }
    } else {
      if (layout.gridButtonVisible) throw new Error(`${width}px: grid option still shown for unsuitable container ${layout.resultsWidth}px`);
      if (layout.effectiveView !== "list" || layout.listHasGridClass) {
        throw new Error(`${width}px: list layout not used for unsuitable container ${JSON.stringify(layout)}`);
      }
      if (layout.listPressed !== "true") throw new Error(`${width}px: list button not active`);
    }

    const apiBefore = apiRequests.length;
    const record = { width, height, layout };
    await checkBackToTop(page, width, record);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    const atBottom = await measureBackToTop(page);
    if (atBottom.overlaps.length > 0) {
      throw new Error(`${width}px: back-to-top overlaps actions at bottom: ${atBottom.overlaps.join(" | ")}`);
    }
    record.backToTop.bottomOverlaps = atBottom.overlaps;
    if (apiRequests.length !== apiBefore) {
      throw new Error(`${width}px: back-to-top triggered API calls ${apiRequests.slice(apiBefore).join(", ")}`);
    }
    if (consoleErrors.length) throw new Error(`${width}px: console errors ${consoleErrors.join(" | ")}`);
    return record;
  } finally {
    await context.close();
  }
}

async function scenarioPreferenceRestore(browser) {
  const { context, page, consoleErrors, apiRequests } = await openPage(browser, { width: 390, height: 844, preference: "grid" });
  try {
    await loadResults(page);
    const narrow = await measureLayout(page);
    if (narrow.effectiveView !== "list" || narrow.gridButtonVisible) {
      throw new Error(`390px preference setup failed: ${JSON.stringify(narrow)}`);
    }
    const apiBefore = apiRequests.length;
    const storedBefore = await page.evaluate(() => localStorage.getItem("mj-results-view"));
    if (storedBefore !== "grid") throw new Error(`preference overwritten on narrow fallback: ${storedBefore}`);

    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.waitForFunction(() => document.querySelector(".results")?.getAttribute("data-effective-view") === "grid", null, { timeout: 4000 });
    await page.waitForTimeout(250);
    const wide = await measureLayout(page);
    if (wide.overflowX > 1 || wide.bodyOverflowX > 1) throw new Error(`1440px resize overflow ${JSON.stringify(wide)}`);
    if (!wide.suitable || !wide.gridButtonVisible || wide.gridPressed !== "true" || !wide.listHasGridClass) {
      throw new Error(`1440px preference not restored: ${JSON.stringify(wide)}`);
    }
    const storedAfter = await page.evaluate(() => localStorage.getItem("mj-results-view"));
    if (storedAfter !== "grid") throw new Error(`preference mutated on widen: ${storedAfter}`);
    if (apiRequests.length !== apiBefore) {
      throw new Error(`resize triggered API calls: ${apiRequests.slice(apiBefore).join(", ")}`);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.querySelector(".results")?.getAttribute("data-effective-view") === "list", null, { timeout: 4000 });
    await page.waitForTimeout(200);
    const narrowAgain = await measureLayout(page);
    if (narrowAgain.gridButtonVisible || narrowAgain.effectiveView !== "list") {
      throw new Error(`390px fallback after resize failed: ${JSON.stringify(narrowAgain)}`);
    }
    if (consoleErrors.length) throw new Error(`preference test console errors: ${consoleErrors.join(" | ")}`);
    return { narrow, wide, narrowAgain, storedBefore, storedAfter, apiRequests: apiRequests.length };
  } finally {
    await context.close();
  }
}

async function scenarioDialogAndReducedMotion(browser) {
  const { context, page, consoleErrors } = await openPage(browser, { width: 390, height: 844, reducedMotion: "reduce" });
  try {
    await loadResults(page);
    const detailButtons = page.locator('.remaining-card button[aria-haspopup="dialog"], .match-card button[aria-haspopup="dialog"]');
    const detailCount = await detailButtons.count();
    if (detailCount === 0) throw new Error("dialog scenario: no card detail buttons");
    const detailButton = detailButtons.nth(detailCount - 1);
    await detailButton.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const scrollBeforeDialog = await page.evaluate(() => Math.round(window.scrollY));
    if (scrollBeforeDialog <= SCROLL_THRESHOLD) {
      throw new Error(`dialog scenario: scroll position ${scrollBeforeDialog} below threshold ${SCROLL_THRESHOLD}`);
    }
    const beforeDialog = await measureBackToTop(page);
    if (!beforeDialog.present) throw new Error("dialog scenario: back-to-top missing before opening dialog");

    await detailButton.click();
    await page.getByRole("dialog", { name: /Fullstack Developer/ }).waitFor({ timeout: 4000 });
    await page.waitForTimeout(200);
    const duringDialog = await measureBackToTop(page);
    if (duringDialog.present) throw new Error(`back-to-top visible while dialog open: ${JSON.stringify(duringDialog)}`);

    await page.getByRole("button", { name: "Stellendetails schließen" }).click();
    await page.getByRole("dialog").first().waitFor({ state: "detached", timeout: 4000 });
    await page.waitForTimeout(250);
    const afterDialog = await measureBackToTop(page);
    if (!afterDialog.present) throw new Error("back-to-top did not return after dialog closed");

    await page.evaluate(() => {
      const original = window.scrollTo.bind(window);
      window.__reducedScrollCalls = [];
      window.scrollTo = (...args) => {
        window.__reducedScrollCalls.push(args);
        return original(...args);
      };
    });
    await page.locator(".back-to-top--results").click();
    await page.waitForFunction(() => window.scrollY <= 1, null, { timeout: 4000 });
    const calls = await page.evaluate(() => window.__reducedScrollCalls);
    const behavior = calls.length ? calls[calls.length - 1]?.[0]?.behavior : null;
    if (behavior !== "auto") throw new Error(`reduced-motion scroll behavior expected auto, got ${behavior}`);
    if (consoleErrors.length) throw new Error(`dialog/reduced-motion console errors: ${consoleErrors.join(" | ")}`);
    return { beforeDialog, duringDialog, afterDialog, reducedMotionBehavior: behavior };
  } finally {
    await context.close();
  }
}

let vite = null;
let browser;
try {
  await assertPortFree();
  vite = startVite();
  await waitForServer();
  browser = await playwright.chromium.launch();
  const results = [];
  for (const [width, height] of [[320, 720], [390, 844], [430, 900], [768, 1024], [1440, 1000]]) {
    results.push(await scenarioWidth(browser, width, height));
  }
  const preference = await scenarioPreferenceRestore(browser);
  const dialog = await scenarioDialogAndReducedMotion(browser);
  const summary = {
    status: "PASS",
    serverPort: PORT,
    touchEmulation: false,
    widths: results,
    preference,
    dialog,
  };
  console.log(JSON.stringify(summary, null, 2));
} finally {
  if (browser) await browser.close();
  if (vite) {
    try {
      process.kill(-vite.child.pid, "SIGTERM");
    } catch {
      /* ignore */
    }
  }
}
