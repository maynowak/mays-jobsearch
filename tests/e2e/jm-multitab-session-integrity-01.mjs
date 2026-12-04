// JM-MULTITAB-SESSION-INTEGRITY-01
// Multi-tab E2E for shared identity + isolated workspaces.
//
// Synthetic OIDC users and mocked BFF/search responses only. No real
// Cognito/RIS/AWS call, no real user data, no production AI request.
//
// Run: node tests/e2e/jm-multitab-session-integrity-01.mjs

import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(repoRoot, "docs/reports/assets/JM-MULTITAB-SESSION-INTEGRITY-01");
const port = 5242;
const base = `http://localhost:${port}`;
const AUTHORITY = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const CLIENT_ID = "5hb3f6dj5ialg77jf4blur9g6g";
const USER_KEY = `user:${AUTHORITY}:${CLIENT_ID}`;
const future = Math.floor(Date.now() / 1000) + 3600;

const userA = {
  id_token: "synthetic-id-a",
  session_state: null,
  access_token: "synthetic-access-a",
  refresh_token: null,
  token_type: "Bearer",
  scope: "openid email profile",
  profile: { iss: AUTHORITY, sub: "e2e-tab-a", email: "tab-a@example.invalid", name: "Tab A" },
  expires_at: future,
};

const models = {
  models: [{ id: "mock-model", name: "Mock Model", provider: { id: "mock", name: "Mock" } }],
  providers: [{ id: "mock", name: "Mock" }],
  defaultModel: "mock-model",
  recommendedModel: "mock-model",
  fallbackModel: null,
};

function jobFor(skills) {
  const title = skills.includes("Java") ? "Java Job" : skills.includes("React") ? "React Job" : "AI Job";
  return {
    slug: title.toLowerCase().replace(/\s+/g, "-"),
    title,
    company_name: "Synthetic GmbH",
    location: ["Berlin"],
    remote: false,
    tags: [skills],
    url: "https://example.invalid/job",
    source: ["arbeitnow"],
    descriptionPlain: `${title} description`,
    description: `<p>${title} description</p>`,
    language: "de",
  };
}

function startVite() {
  const child = spawn("npm", ["run", "dev", "--", "--port", String(port), "--strictPort"], {
    cwd: repoRoot,
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  child.stdout.on("data", () => undefined);
  child.stderr.on("data", () => undefined);
  return child;
}

async function waitForServer() {
  for (let index = 0; index < 150; index += 1) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 200));
  }
  throw new Error("Vite did not start");
}

function assert(condition, message) {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`);
  console.log(`PASS ${message}`);
}

async function installRoutes(page, { failJobs = false, delayMatch = 0 } = {}) {
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/_lib/")) return route.continue();
    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

    if (url.pathname === "/api/jobs") {
      if (failJobs) {
        return json({ error: "synthetic source outage", code: "source_unavailable" }, 503);
      }
      const skills = url.searchParams.get("skills") ?? "";
      return json({ jobs: [jobFor(skills)], meta: { totalScanned: 1 } });
    }
    if (url.pathname === "/api/match") {
      if (delayMatch) await new Promise((resolveWait) => setTimeout(resolveWait, delayMatch));
      const body = JSON.parse(request.postData() ?? "{}");
      const job = body.jobs?.[0] ?? jobFor("AI");
      return json({
        matches: [{ score: 91, why: "Synthetic match", prepare: "Synthetic prep", job }],
        meta: { evaluated: 1, totalFound: 1 },
      });
    }
    if (url.pathname === "/api/models") return json(models);
    if (url.pathname === "/api/ris/search-profile-consents" || url.pathname === "/api/ris/cv-consents") {
      return json({ consent: null, grantAllowed: false });
    }
    return json({});
  });
}

async function preparePage(page, { auth = true, user = userA } = {}) {
  if (auth) {
    await page.addInitScript(
      ({ key, raw }) => {
        localStorage.setItem("mj-lang", "de");
        sessionStorage.setItem(key, raw);
      },
      { key: USER_KEY, raw: JSON.stringify(user) }
    );
  } else {
    await page.addInitScript(() => localStorage.setItem("mj-lang", "de"));
  }
  await installRoutes(page);
}

async function search(page, query) {
  await page.goto(`${base}/search`, { waitUntil: "networkidle" });
  await page.waitForSelector("#skills");
  await page.fill("#skills", query);
  await page.getByRole("button", { name: "Meine Treffer finden" }).click();
  await page.waitForSelector(".remaining-card, .match-card", { timeout: 15000 });
}

async function remainingTitle(page) {
  return (await page.locator(".remaining-card h4").first().innerText()).trim();
}

async function main() {
  const vite = startVite();
  let browser;
  try {
    await waitForServer();
    await mkdir(evidenceDir, { recursive: true });
    browser = await playwright.chromium.launch();

    // 1. Anonymous tabs retain independent search workspaces.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const first = await context.newPage();
      const second = await context.newPage();
      await preparePage(first, { auth: false });
      await preparePage(second, { auth: false });
      await search(first, "Java");
      await search(second, "React");
      assert((await remainingTitle(first)) === "Java Job", "anonymous tab 1 keeps its Java search");
      assert((await remainingTitle(second)) === "React Job", "anonymous tab 2 keeps its React search");
      await context.close();
    }

    // 2. Authenticated tabs retain independent search workspaces.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const first = await context.newPage();
      const second = await context.newPage();
      await preparePage(first);
      await preparePage(second);
      await search(first, "Java");
      await search(second, "React");
      assert((await remainingTitle(first)) === "Java Job", "authenticated tab 1 keeps its own results");
      assert((await remainingTitle(second)) === "React Job", "authenticated tab 2 keeps its own results");
      await context.close();
    }

    // 3. A new tab adopts the existing identity; logout control propagates.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const first = await context.newPage();
      await preparePage(first);
      await first.goto(`${base}/search`, { waitUntil: "networkidle" });
      await first.getByRole("button", { name: "Logout" }).first().waitFor();
      const second = await context.newPage();
      await preparePage(second, { auth: false });
      await second.goto(`${base}/search`, { waitUntil: "networkidle" });
      await second.getByRole("button", { name: "Logout" }).first().waitFor({ timeout: 15000 });
      assert(true, "new tab received shared identity without persistent token storage");
      await second.reload({ waitUntil: "networkidle" });
      await second.getByRole("button", { name: "Logout" }).first().waitFor({ timeout: 15000 });
      assert(true, "reload preserves the tab-local identity");
      assert(
        (await first.evaluate((key) => localStorage.getItem(key))) === null,
        "OIDC user is not written to localStorage"
      );
      await first.evaluate(({ key }) => {
        const channel = new BroadcastChannel("mj-tab-session-integrity-v1");
        channel.postMessage({ kind: "remove", key, source: "e2e-logout" });
        channel.close();
      }, { key: USER_KEY });
      await second.getByRole("button", { name: "Logout" }).first().waitFor({ state: "detached", timeout: 10000 });
      assert(true, "logout in one tab removes identity from the other tab");

      // A stale refresh/removal announcement must not resurrect the revoked identity.
      await first.evaluate(({ key, raw }) => {
        const channel = new BroadcastChannel("mj-tab-session-integrity-v1");
        channel.postMessage({ kind: "set", key, raw, source: "e2e-stale" });
        channel.close();
      }, { key: USER_KEY, raw: JSON.stringify(userA) });
      await first.waitForTimeout(300);
      assert((await first.getByText("Anmelden", { exact: true }).first().count()) === 1, "stale auth message cannot resurrect a logged-out tab");

      // Closing the originating tab must not affect the peer's tab-local identity.
      await first.evaluate(({ key, raw }) => {
        const channel = new BroadcastChannel("mj-tab-session-integrity-v1");
        channel.postMessage({ kind: "set", key, raw, loginIntent: true, source: "e2e-close-login" });
        channel.close();
      }, { key: USER_KEY, raw: JSON.stringify(userA) });
      await first.getByRole("button", { name: "Logout" }).first().waitFor({ timeout: 15000 });
      await first.close();
      await second.getByRole("button", { name: "Logout" }).first().waitFor({ timeout: 15000 });
      assert(true, "closing one tab leaves the peer session intact");
      await context.close();
    }

    // 4. Concurrent synthetic AI requests keep their own job/result association.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const first = await context.newPage();
      const second = await context.newPage();
      await preparePage(first);
      await preparePage(second);
      await installRoutes(first, { delayMatch: 350 });
      await installRoutes(second, { delayMatch: 700 });
      await search(first, "Java");
      await search(second, "React");
      await first.getByRole("button", { name: "Mit KI bewerten" }).first().click();
      await second.getByRole("button", { name: "Mit KI bewerten" }).first().click();
      await first.locator(".match-card h3").first().waitFor({ timeout: 15000 });
      await second.locator(".match-card h3").first().waitFor({ timeout: 15000 });
      assert((await first.locator(".match-card h3").first().innerText()).includes("Java Job"), "late AI result stays with tab 1 job");
      assert((await second.locator(".match-card h3").first().innerText()).includes("React Job"), "late AI result stays with tab 2 job");
      await context.close();
    }

    // 5. Reload after cross-tab logout stays guest; no identity resurrection.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const first = await context.newPage();
      await preparePage(first);
      await first.goto(`${base}/search`, { waitUntil: "networkidle" });
      await first.getByRole("button", { name: "Logout" }).first().waitFor();
      await first.evaluate(({ key }) => {
        const channel = new BroadcastChannel("mj-tab-session-integrity-v1");
        channel.postMessage({ kind: "remove", key, source: "e2e-logout-reload" });
        channel.close();
      }, { key: USER_KEY });
      await first.getByRole("button", { name: "Logout" }).first().waitFor({ state: "detached", timeout: 10000 });
      const guest = await context.newPage();
      await preparePage(guest, { auth: false });
      await guest.goto(`${base}/search`, { waitUntil: "networkidle" });
      await guest.getByText("Anmelden", { exact: true }).first().waitFor({ timeout: 15000 });
      assert(true, "reload after logout remains guest");
      await context.close();
    }

    // 5b. Explicit new login after logout may start a fresh identity.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      await preparePage(page);
      await page.goto(`${base}/search`, { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "Logout" }).first().waitFor();
      await page.evaluate(({ key }) => {
        const channel = new BroadcastChannel("mj-tab-session-integrity-v1");
        channel.postMessage({ kind: "remove", key, source: "e2e-switch-logout" });
        channel.close();
      }, { key: USER_KEY });
      await page.getByText("Anmelden", { exact: true }).first().waitFor({ timeout: 10000 });
      await page.evaluate(({ key, raw }) => {
        const channel = new BroadcastChannel("mj-tab-session-integrity-v1");
        channel.postMessage({ kind: "set", key, raw, loginIntent: true, source: "e2e-switch-login" });
        channel.close();
      }, { key: USER_KEY, raw: JSON.stringify({ ...userA, profile: { ...userA.profile, sub: "e2e-tab-b", name: "Tab B" }, access_token: "synthetic-access-b" }) });
      await page.getByRole("button", { name: "Logout" }).first().waitFor({ timeout: 15000 });
      const switched = await page.evaluate(({ key }) => JSON.parse(sessionStorage.getItem(key) ?? "{}").profile?.sub, { key: USER_KEY });
      assert(switched === "e2e-tab-b", "explicit parallel login/user switch adopts the new identity");
      await context.close();
    }

    // 6. Demo mode is per tab; legacy localStorage is migrated, not shared.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const first = await context.newPage();
      await preparePage(first, { auth: false });
      await first.addInitScript(() => localStorage.setItem("mj-demo-mode-open", "true"));
      await first.goto(`${base}/profil`, { waitUntil: "networkidle" });
      await first.getByText("Demo beenden").first().waitFor({ timeout: 15000 });
      const second = await context.newPage();
      await preparePage(second, { auth: false });
      await second.goto(`${base}/profil`, { waitUntil: "networkidle" });
      assert((await second.getByText("Demo beenden").count()) === 0, "demo mode does not leak into a second tab");
      assert((await first.evaluate(() => localStorage.getItem("mj-demo-mode-open"))) === null, "legacy demo key removed from localStorage");
      await context.close();
    }

    // 7. Source failure is contained to its own tab.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const failing = await context.newPage();
      const healthy = await context.newPage();
      await preparePage(failing, { auth: false });
      await preparePage(healthy, { auth: false });
      await installRoutes(failing, { failJobs: true });
      await failing.goto(`${base}/search`, { waitUntil: "networkidle" });
      await failing.fill("#skills", "Java");
      await failing.getByRole("button", { name: "Meine Treffer finden" }).click();
      await failing.waitForTimeout(400);
      await search(healthy, "React");
      assert((await remainingTitle(healthy)) === "React Job", "one tab's source failure does not affect another tab");
      await context.close();
    }

    // 8. A late search response after cross-tab logout must not repopulate the guest tab.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      await preparePage(page);
      await installRoutes(page, { delayMatch: 900 });
      await page.goto(`${base}/search`, { waitUntil: "networkidle" });
      await page.fill("#skills", "Java");
      await page.getByRole("button", { name: "Meine Treffer finden" }).click();
      await page.waitForTimeout(100);
      await page.evaluate(({ key }) => {
        const channel = new BroadcastChannel("mj-tab-session-integrity-v1");
        channel.postMessage({ kind: "remove", key, source: "e2e-late-logout" });
        channel.close();
      }, { key: USER_KEY });
      await page.getByText("Anmelden", { exact: true }).first().waitFor({ timeout: 10000 });
      await page.waitForTimeout(1200);
      assert((await page.locator(".remaining-card, .match-card").count()) === 0, "late response after logout is discarded");
      await context.close();
    }

    // 9. Local session-ended (erasure) also logs out the originating tab.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      await preparePage(page);
      await page.goto(`${base}/search`, { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "Logout" }).first().waitFor();
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("mj:session-ended")));
      await page.getByText("Anmelden", { exact: true }).first().waitFor({ timeout: 10000 });
      assert((await page.evaluate(() => Object.keys(sessionStorage).some((key) => key.startsWith("user:")))) === false, "local erasure/session-ended clears the originating tab identity");
      await context.close();
    }

    // 10. Non-user sessionStorage keys are not exposed through the auth channel.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      await preparePage(page, { auth: false });
      await page.goto(`${base}/search`, { waitUntil: "networkidle" });
      await page.evaluate(() => {
        const channel = new BroadcastChannel("mj-tab-session-integrity-v1");
        channel.postMessage({ kind: "set", key: "not-an-oidc-key", raw: "secret", source: "e2e" });
        channel.close();
      });
      await page.waitForTimeout(100);
      assert((await page.evaluate(() => sessionStorage.getItem("not-an-oidc-key"))) === null, "non-user keys are ignored by the tab session channel");
      await context.close();
    }

    // 11. Expired identity is not treated as authenticated.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      const expired = { ...userA, expires_at: Math.floor(Date.now() / 1000) - 60 };
      await preparePage(page, { user: expired });
      await page.goto(`${base}/search`, { waitUntil: "networkidle" });
      await page.getByText("Anmelden", { exact: true }).first().waitFor({ timeout: 15000 });
      assert((await page.getByRole("button", { name: "Logout" }).count()) === 0, "expired identity renders as guest");
      await context.close();
    }

    console.log("\nJM-MULTITAB-SESSION-INTEGRITY-01 E2E: PASS");
  } finally {
    if (browser) await browser.close();
    try {
      process.kill(-vite.pid, "SIGTERM");
    } catch {
      /* already stopped */
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
