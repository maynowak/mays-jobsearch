// JM-UX-57C: actual wheel/navbar synchronization check against the local app.
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { isAppModuleRequest } from "./_helpers/api-module-mock.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(repoRoot, "docs/reports/assets/JM-UX-57C");
const port = 5217;
const base = `http://localhost:${port}`;

const models = {
  models: [
    { id: "google/gemma-4-26b-a4b-it:free", name: "Gemma 26B", provider: { id: "openrouter", name: "OpenRouter" } },
    { id: "google/gemma-4-31b-it:free", name: "Gemma 31B", provider: { id: "openrouter", name: "OpenRouter" } },
  ],
  defaultModel: "google/gemma-4-31b-it:free",
  recommendedModel: "google/gemma-4-31b-it:free",
  fallbackModel: "google/gemma-4-26b-a4b-it:free",
  fallbackMaxAttempts: 3,
};

function makeJob(index) {
  return {
    slug: `job-${index}`,
    title: `Fullstack Developer ${index}`,
    company_name: `Beispiel GmbH ${index}`,
    location: ["Berlin"],
    remote: index % 2 === 0,
    tags: ["React", "TypeScript", "AWS"],
    url: `https://example.invalid/jobs/${index}`,
    source: ["arbeitnow"],
  };
}

function makeJobs(count) {
  return Array.from({ length: count }, (_, index) => makeJob(index + 1));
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

async function main() {
  const vite = startVite();
  try {
    await waitForServer();
    await mkdir(evidenceDir, { recursive: true });
    const jobs = makeJobs(12);
    const browser = await playwright.chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1440, height: 500 }, locale: "de-DE" });
    await context.addInitScript(() => localStorage.setItem("mj-lang", "de"));
    const page = await context.newPage();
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
            matches: jobs.map((job) => ({ score: 90, why: "Guter Fit.", prepare: "Frage nach dem Team.", job })),
            meta: { evaluated: jobs.length },
          }),
        });
      }
      return route.fulfill({ status: 404, contentType: "application/json", body: "{}" });
    });

    await page.goto(`${base}/search`, { waitUntil: "networkidle" });
    await page.fill("#skills", "AWS Fullstack");
    await page.getByRole("button", { name: "Meine Treffer finden" }).click();
    await page.locator(".search-results-summary").waitFor();
    const sidebar = page.locator(".search-sidebar--scrollable");
    await sidebar.waitFor();
    await page.waitForTimeout(500);

    const read = () => sidebar.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const navbar = document.querySelector("header.navbar");
      return {
        top: Math.round(rect.top * 10) / 10,
        cssTop: style.top,
        height: Math.round(rect.height * 10) / 10,
        transform: style.transform,
        transitionDuration: style.transitionDuration,
        position: style.position,
        maxHeight: style.maxHeight,
        overflowY: style.overflowY,
        navbarHiddenClass: Boolean(navbar?.classList.contains("scrolled")),
        navbarHiddenData: element.getAttribute("data-navbar-hidden"),
      };
    });

    const visible = await read();
    if (visible.maxHeight !== "none" || visible.overflowY !== "visible" || visible.position !== "sticky") {
      throw new Error(`sidebar contract changed: ${JSON.stringify(visible)}`);
    }
    if (visible.navbarHiddenData !== "false") throw new Error(`navbar state not initialized: ${JSON.stringify(visible)}`);

    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(500);
    const hidden = await read();
    if (!hidden.navbarHiddenClass || hidden.navbarHiddenData !== "true") {
      throw new Error(`navbar did not enter hidden state: ${JSON.stringify(hidden)}`);
    }
    if (hidden.cssTop !== "16px") throw new Error(`hidden sidebar top is not the design gap: ${JSON.stringify(hidden)}`);

    const beforeWheelScroll = await page.evaluate(() => window.scrollY);
    const box = await sidebar.boundingBox();
    if (!box) throw new Error("sidebar bounding box missing");
    await page.mouse.move(box.x + Math.min(120, box.width / 2), box.y + Math.min(120, box.height / 2));
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(120);
    const down = await read();
    if (down.transform === "none") throw new Error(`wheel did not move sidebar: ${JSON.stringify(down)}`);
    if (await page.evaluate(() => window.scrollY) !== beforeWheelScroll) {
      throw new Error("wheel over sidebar moved the page");
    }

    await page.mouse.wheel(0, -900);
    await page.waitForTimeout(120);
    const up = await read();
    if (up.transform !== "none" && up.transform !== "matrix(1, 0, 0, 1, 0, 0)") {
      throw new Error(`reverse wheel did not restore sidebar: ${JSON.stringify(up)}`);
    }

    // Scroll upward far enough that the navbar is visible again and the
    // sidebar is actually sticky; scrolling all the way to 0 would measure
    // the sidebar's document-flow position instead.
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForTimeout(500);
    const shownAgain = await read();
    if (shownAgain.navbarHiddenClass || shownAgain.navbarHiddenData !== "false") {
      throw new Error(`navbar did not reappear: ${JSON.stringify(shownAgain)}`);
    }
    const navbarHeight = await page.locator("header.navbar").evaluate((element) => element.getBoundingClientRect().height);
    if (Math.abs(parseFloat(shownAgain.cssTop) - (navbarHeight + 16)) > 2) {
      throw new Error(`visible sidebar top does not include navbar gap: ${JSON.stringify({ navbarHeight, shownAgain })}`);
    }

    await page.screenshot({ path: resolve(evidenceDir, "57c-navbar-visible-1440.png"), fullPage: false });

    // Move the sticky menu to its visible-navbar lower bound, then hide the
    // navbar again. The freed space changes the maximum; the existing offset
    // must be re-clamped without creating an internal scroll trap.
    const visibleBox = await sidebar.boundingBox();
    if (!visibleBox) throw new Error("visible sidebar bounding box missing");
    await page.mouse.move(visibleBox.x + Math.min(120, visibleBox.width / 2), visibleBox.y + Math.min(120, visibleBox.height / 2));
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(120);
    const visibleLower = await read();
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(600);
    const clampedAfterHide = await read();
    if (!clampedAfterHide.navbarHiddenClass || clampedAfterHide.navbarHiddenData !== "true") {
      throw new Error(`navbar did not hide during clamp check: ${JSON.stringify(clampedAfterHide)}`);
    }
    if (clampedAfterHide.cssTop !== "16px") throw new Error(`clamped sidebar top is not 16: ${JSON.stringify(clampedAfterHide)}`);
    await page.screenshot({ path: resolve(evidenceDir, "57c-navbar-hidden-1440.png"), fullPage: false });

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(50);
    const reducedMotion = await read();
    if (reducedMotion.transitionDuration !== "0s") {
      throw new Error(`reduced motion still animates sidebar: ${JSON.stringify(reducedMotion)}`);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    const mobile = await read();
    if (mobile.position !== "static" || mobile.transform !== "none") {
      throw new Error(`mobile sidebar is not in natural flow: ${JSON.stringify(mobile)}`);
    }
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (mobileOverflow) throw new Error("mobile horizontal overflow");

    const result = { status: "PASS", visible, hidden, down, up, shownAgain, visibleLower, clampedAfterHide, reducedMotion, mobile, mobileOverflow, navbarHeight: Math.round(navbarHeight * 10) / 10, beforeWheelScroll };
    await writeFile(resolve(evidenceDir, "57c-navbar-sidebar-sync.json"), `${JSON.stringify(result, null, 2)}\n`);
    console.log(JSON.stringify(result, null, 2));
    await context.close();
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
