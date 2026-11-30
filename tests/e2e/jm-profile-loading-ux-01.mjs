// JM-PROFILE-LOADING-UX-01 — Desktop- und Smartphone-E2E der Profil-Statusübersicht.
//
// Zeigt und prüft: Ladeinformationen sofort, tatsächliche Statuswerte,
// fehlende Einwilligung mit Einstellungs-Navigation, unbekannten
// Consent-Status (nie als fehlend), technischen Fehler mit gezieltem
// "Erneut laden", Responsive-Darstellung ohne horizontales Scrollen.
// Screenshots landen unter docs/reports/assets/JM-PROFILE-LOADING-UX-01/.
//
// Run: npm run test:e2e:profile-loading-ux-01

import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(repoRoot, "docs/reports/assets/JM-PROFILE-LOADING-UX-01");
const port = 5246;
const base = `http://localhost:${port}`;
const AUTHORITY = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const CLIENT_ID = "5hb3f6dj5ialg77jf4blur9g6g";
const USER_KEY = `oidc.user:${AUTHORITY}:${CLIENT_ID}`;
const future = Math.floor(Date.now() / 1000) + 3600;

const models = {
  models: [{ id: "mock-model", name: "Mock" }],
  defaultModel: "mock-model",
  recommendedModel: null,
  fallbackModel: null,
};

function startVite() {
  const child = spawn("npm", ["run", "dev", "--", "--port", String(port), "--strictPort"], {
    cwd: repoRoot,
    env: {
      ...process.env,
      // Nur Client-Flags; es werden keine Server- oder Consent-Verträge geändert.
      VITE_RIS_CV_STORAGE_ENABLED: "true",
      VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED: "true",
      VITE_RIS_APPLICATION_STORAGE_ENABLED: "true",
      VITE_RIS_CONSENT_UI_ENABLED: "true",
    },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  child.stdout.on("data", () => undefined);
  child.stderr.on("data", () => undefined);
  return child;
}

async function waitForServer(timeoutMs = 40000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${base}/profil`);
      if (response.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  }
  throw new Error("Vite did not become ready");
}

/**
 * API-Mock mit konfigurierbaren Consent-Antworten.
 * Wichtig: /api/_lib/ wird durchgereicht (echte JS-Module), sonst mountet die
 * App nicht — derselbe Fehler wie im vorhandenen Guest-CV-E2E.
 */
async function routeApi(route, options) {
  const path = new URL(route.request().url()).pathname;
  if (path.startsWith("/api/_lib/")) return route.continue();
  if (options.delay) {
    await new Promise((resolveWait) => setTimeout(resolveWait, options.delay));
  }
  const json = (status, body) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  switch (path) {
    case "/api/models":
      return json(200, models);
    case "/api/ris/cvs":
      return json(200, { items: [] });
    case "/api/ris/cv-consents": {
      options.cvConsentCalls = (options.cvConsentCalls ?? 0) + 1;
      // "error-once"/"unknown" sind Modi, keine Consent-Statuswerte.
      const knownStatuses = ["GRANTED", "NOT_GRANTED", "WITHDRAWN"];
      const consentStatus = knownStatuses.includes(options.cvConsent)
        ? options.cvConsent
        : "NOT_GRANTED";
      let httpStatus = 200;
      let body = { consent: { status: consentStatus } };
      if (options.cvConsent === "error-once" && !options.cvConsentFailed) {
        options.cvConsentFailed = true;
        httpStatus = 500;
        body = { error: "consent_unavailable" };
      } else if (options.cvConsent === "unknown") {
        body = {};
      }
      options.cvConsentResponses = options.cvConsentResponses ?? [];
      options.cvConsentResponses.push(`${httpStatus}:${JSON.stringify(body)}`);
      return json(httpStatus, body);
    }
    case "/api/ris/search-profile-consents":
      return json(200, { consent: { status: "GRANTED" } });
    case "/api/ris/search-profiles":
      return json(200, []);
    case "/api/ris/consents":
      // Erfolg = serverseitige Fähigkeit UND Einwilligungsstatus.
      return json(200, { consent: { status: "GRANTED" } });
    default:
      return json(404, { error: "not mocked", code: "not_mocked" });
  }
}

async function openProfile(browser, { width, height, name }, api = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "de-DE" });
  await context.addInitScript(
    ({ userKey, future: expiresAt }) => {
      localStorage.setItem("mj-lang", "de");
      sessionStorage.setItem(
        userKey,
        JSON.stringify({
          id_token: "e2e-id-token",
          session_state: null,
          access_token: "e2e-access-token",
          refresh_token: null,
          token_type: "Bearer",
          scope: "openid email profile",
          profile: {
            iss: "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O",
            sub: "e2e-profile-status-sub",
            email: "status@example.invalid",
            name: "Status E2E",
          },
          expires_at: expiresAt,
        })
      );
    },
    { userKey: USER_KEY, future }
  );
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));
  await page.route("**/api/**", (route) => routeApi(route, api));
  return { context, page, consoleErrors, name };
}

async function assertNoOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  if (overflow > 0) throw new Error(`${label}: horizontal overflow ${overflow}px`);
}

function assertClean(consoleErrors, label, allowResourceErrors = false) {
  const relevant = allowResourceErrors
    ? consoleErrors.filter((text) => !text.includes("Failed to load resource"))
    : consoleErrors;
  if (relevant.length) throw new Error(`${label}: console errors ${relevant.join(" | ")}`);
}

const results = [];
let currentScenario = "init";

async function run(browser) {
  // Szenarien laufen der Reihe nach; `results` bleibt erhalten, damit ein
  // Fehlschlag eindeutig dem letzten abgeschlossenen Szenario zugeordnet ist.

  // 1) Desktop: Ladezustand sichtbar, bevor die API antwortet.
  currentScenario = "desktop-loading";
  {
    const { context, page, consoleErrors } = await openProfile(
      browser,
      { width: 1440, height: 900, name: "desktop-loading" },
      { delay: 1800 }
    );
    await page.goto(`${base}/profil`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="profile-status-overview"]').waitFor({ timeout: 15000 });
    const loadingRows = await page.locator('[data-testid="profile-status-overview"] li[data-state="loading"]').count();
    if (loadingRows < 1) throw new Error("desktop-loading: no loading row visible while API is slow");
    await page.screenshot({ path: resolve(evidenceDir, "desktop-loading.png"), fullPage: false });
    await assertNoOverflow(page, "desktop-loading");
    assertClean(consoleErrors, "desktop-loading");
    results.push({ scenario: "desktop-loading", loadingRows });
    await context.close();
  }

  // 2) Desktop: tatsächliche Statuswerte + Navigation in die Einstellungen.
  currentScenario = "desktop-status";
  {
    const { context, page, consoleErrors } = await openProfile(
      browser,
      { width: 1440, height: 900, name: "desktop-status" },
      {}
    );
    await page.goto(`${base}/profil`, { waitUntil: "networkidle" });
    const overview = page.locator('[data-testid="profile-status-overview"]');
    await overview.waitFor({ timeout: 15000 });
    await page.locator('li[data-row="cvs"][data-state="consent-required"]').waitFor({ timeout: 15000 });
    await page.locator('li[data-row="applications"][data-state="consent-granted"]').waitFor();
    await page.locator('li[data-row="privacy"][data-state="loaded"]').waitFor();
    await page.locator('li[data-row="account"][data-state="loaded"]').waitFor();
    await page.locator('li[data-row="profile"][data-state="loaded"]').waitFor();
    await page.screenshot({ path: resolve(evidenceDir, "desktop-status.png"), fullPage: false });
    await assertNoOverflow(page, "desktop-status");
    assertClean(consoleErrors, "desktop-status");

    // Direkte Navigation zu den betreffenden Einstellungen.
    await page.locator('li[data-row="cvs"] button', { hasText: "Einstellungen öffnen" }).click();
    await page.getByRole("heading", { name: "Datenschutz & Datenspeicherung" }).waitFor({ timeout: 10000 });
    results.push({ scenario: "desktop-status", settingsNavigation: true });
    await context.close();
  }

  // 3) Desktop: technischer Fehler mit gezieltem "Erneut laden".
  currentScenario = "desktop-retry";
  {
    const api = { cvConsent: "error-once" };
    const { context, page, consoleErrors } = await openProfile(
      browser,
      { width: 1440, height: 900, name: "desktop-retry" },
      api
    );
    await page.goto(`${base}/profil`, { waitUntil: "networkidle" });
    const errorRow = page.locator('li[data-row="cvs"][data-state="error"]');
    await errorRow.waitFor({ timeout: 15000 });
    await page.screenshot({ path: resolve(evidenceDir, "desktop-retry-error.png"), fullPage: false });
    await errorRow.getByRole("button", { name: "Erneut laden" }).click();
    try {
      await page.locator('li[data-row="cvs"][data-state="consent-required"]').waitFor({ timeout: 15000 });
    } catch (waitError) {
      const rows = await page.$$eval('[data-testid="profile-status-overview"] li', (items) =>
        items.map((item) => `${item.getAttribute("data-row")}:${item.getAttribute("data-state")}`)
      );
      throw new Error(
        `${waitError.message} | rows=${JSON.stringify(rows)} | cvConsentCalls=${api.cvConsentCalls}|responses=${JSON.stringify(api.cvConsentResponses)} | console=${consoleErrors.join(" ; ")}`
      );
    }
    await page.screenshot({ path: resolve(evidenceDir, "desktop-retry-after.png"), fullPage: false });
    await assertNoOverflow(page, "desktop-retry");
    assertClean(consoleErrors, "desktop-retry", true);
    results.push({ scenario: "desktop-retry", recovered: true });
    await context.close();
  }

  // 4) Smartphone: responsive Statusdarstellung ohne horizontales Scrollen.
  currentScenario = "mobile-status";
  {
    const { context, page, consoleErrors } = await openProfile(
      browser,
      { width: 390, height: 844, name: "mobile-status" },
      {}
    );
    await page.goto(`${base}/profil`, { waitUntil: "networkidle" });
    await page.locator('li[data-row="cvs"][data-state="consent-required"]').waitFor({ timeout: 15000 });
    await page.screenshot({ path: resolve(evidenceDir, "mobile-status.png"), fullPage: false });
    await assertNoOverflow(page, "mobile-status");
    assertClean(consoleErrors, "mobile-status");
    results.push({ scenario: "mobile-status", overflow: 0 });
    await context.close();
  }

  // 5) Smartphone: unbekannter Consent-Status darf nicht als fehlend erscheinen.
  currentScenario = "mobile-unknown";
  {
    const { context, page, consoleErrors } = await openProfile(
      browser,
      { width: 390, height: 844, name: "mobile-unknown" },
      { cvConsent: "unknown" }
    );
    await page.goto(`${base}/profil`, { waitUntil: "networkidle" });
    const cvsRow = page.locator('li[data-row="cvs"]');
    await cvsRow.waitFor({ timeout: 15000 });
    await page.locator('li[data-row="cvs"][data-state="unavailable"]').waitFor({ timeout: 15000 });
    const text = (await cvsRow.textContent()) ?? "";
    if (!text.includes("aktuell unbekannt")) {
      throw new Error(`mobile-unknown: missing unknown-status hint: ${text}`);
    }
    if (text.includes("Zustimmung erforderlich")) {
      throw new Error(`mobile-unknown: unknown consent must not read as missing consent: ${text}`);
    }
    await page.screenshot({ path: resolve(evidenceDir, "mobile-unknown-consent.png"), fullPage: false });
    await assertNoOverflow(page, "mobile-unknown");
    assertClean(consoleErrors, "mobile-unknown");
    results.push({ scenario: "mobile-unknown", treatedAsUnknown: true });
    await context.close();
  }

  return results;
}

await mkdir(evidenceDir, { recursive: true });
const vite = startVite();
let browser;
try {
  await waitForServer();
  browser = await playwright.chromium.launch({ headless: true });
  await run(browser);
  console.log(JSON.stringify({ status: "PASS", results }, null, 2));
} catch (error) {
  console.log(JSON.stringify({ status: "FAIL", scenario: currentScenario, error: String(error), results }, null, 2));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  try {
    process.kill(-vite.pid, "SIGTERM");
  } catch {
    /* server already stopped */
  }
}
