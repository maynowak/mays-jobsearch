// JM-PRIVACY-CONSENT-CENTER-01 — synthetic desktop/mobile acceptance.
//
// Verifies:
// - the four consent sections are reachable and directly addressable,
// - the overview and settings show the same granted status,
// - the overview's applications row no longer asks for consent when granted,
// - deep links focus the requested section,
// - no horizontal overflow at 320/390/768/1440.
//
// Run: node tests/e2e/jm-privacy-consent-center-01.mjs

import { spawn, execSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(
  repoRoot,
  "docs/reports/assets/JM-PRIVACY-CONSENT-CENTER-01"
);
const port = 5251;
const base = `http://localhost:${port}`;
const AUTHORITY =
  "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const CLIENT_ID = "5hb3f6dj5ialg77jf4blur9g6g";
const USER_KEY = `oidc.user:${AUTHORITY}:${CLIENT_ID}`;
const future = Math.floor(Date.now() / 1000) + 3600;

const sleep = (ms) => new Promise((resolveWait) => setTimeout(resolveWait, ms));

function killPort(p) {
  try {
    const pids = execSync(`lsof -t -iTCP:${p} -sTCP:LISTEN`, {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    if (pids) execSync(`kill ${pids.split(/\s+/).join(" ")}`, { stdio: "ignore" });
  } catch {
    /* no listener */
  }
}

function startVite() {
  const child = spawn(
    "npm",
    ["run", "dev", "--", "--port", String(port), "--strictPort"],
    {
      cwd: repoRoot,
      env: {
        ...process.env,
        VITE_RIS_CONSENT_UI_ENABLED: "true",
        VITE_RIS_APPLICATION_STORAGE_ENABLED: "true",
        VITE_RIS_CV_STORAGE_ENABLED: "true",
        VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED: "true",
      },
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
    }
  );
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
    await sleep(300);
  }
  throw new Error("Vite did not become ready");
}

async function consentConstants() {
  const source = await readFile(
    resolve(repoRoot, "src/lib/applicationStorageConsent.ts"),
    "utf8"
  );
  const version = source.match(
    /APPLICATION_STORAGE_CONSENT_TEXT_VERSION =\s*"([^"]+)"/
  )?.[1];
  const hash = source.match(
    /APPLICATION_STORAGE_CONSENT_TEXT_SHA256 =\s*"([^"]+)"/
  )?.[1];
  if (!version || !hash) throw new Error("consent constants not found");
  return { version, hash };
}

function consentBody({ purpose, status, externalVersion, externalHash, art9 = false }) {
  const granted = status === "GRANTED";
  return {
    consent: {
      purpose,
      status,
      noticeVersion: "1.0",
      grantedAt: granted ? "2026-12-07T08:49:03Z" : null,
      withdrawnAt: null,
      version: 1,
      specialCategoriesConsent: granted && art9,
      specialCategories: granted && art9 ? ["health"] : [],
      externalTextVersion: granted ? externalVersion : null,
      externalTextSha256: granted ? externalHash : null,
    },
    noticeVersion: "1.0",
    noticeState: "ACTIVE",
    noticeApproved: true,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
    textVersion: externalVersion,
    textHash: externalHash,
    textState: "APPROVED",
    textMapped: true,
    textApproved: true,
    textReason: null,
    specialCategoriesConsent: granted && art9,
    specialCategories: granted && art9 ? ["health"] : [],
    externalTextVersion: granted ? externalVersion : null,
    externalTextSha256: granted ? externalHash : null,
  };
}

async function routeApi(route, constants) {
  const url = new URL(route.request().url());
  const path = url.pathname;
  const json = (status, body) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    });

  // Vite/dev and the app load real modules from /api/_lib during development.
  if (path.startsWith("/api/_lib/")) return route.continue();

  if (path === "/api/models")
    return json(200, {
      models: [{ id: "mock-model", name: "Mock" }],
      defaultModel: "mock-model",
      recommendedModel: null,
      fallbackModel: null,
    });
  if (path === "/api/ris/consents")
    return json(
      200,
      consentBody({
        purpose: "application-storage",
        status: "GRANTED",
        externalVersion: constants.version,
        externalHash: constants.hash,
        art9: true,
      })
    );
  if (path === "/api/ris/cv-consents")
    return json(
      200,
      consentBody({
        purpose: "cv-storage",
        status: "GRANTED",
        externalVersion: "cv-storage-consent-2026-11-08-v1",
        externalHash:
          "2fe65fd158a3a2953cf3869ff864aae626971012d68cfb8849db84e04579d036",
        art9: true,
      })
    );
  if (path === "/api/ris/search-profile-consents")
    return json(
      200,
      consentBody({
        purpose: "search-profile-storage",
        status: "GRANTED",
        externalVersion: "search-profile-storage-consent-2026-11-08-v2",
        externalHash:
          "75919c8bc219c938bdd2452a8bf02955997d1336ba2ca716bc691dd54eaa7ef6",
      })
    );
  if (path === "/api/ris/cvs") return json(200, { items: [] });
  if (path === "/api/ris/search-profiles") return json(200, []);
  if (path === "/api/ris/manual-search-profiles") return json(200, []);
  if (path.startsWith("/api/ris/")) return json(200, { items: [] });
  return json(404, { error: "not mocked", code: "not_mocked" });
}

async function newPage(browser, width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: "de-DE",
  });
  await context.addInitScript(
    ({ userKey, expiresAt }) => {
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
            sub: "e2e-privacy-center-sub",
            email: "privacy-center@example.invalid",
            name: "Privacy Center E2E",
          },
          expires_at: expiresAt,
        })
      );
    },
    { userKey: USER_KEY, expiresAt: future }
  );
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  await page.route("**/api/**", (route) => routeApi(route, constantsGlobal));
  return { context, page, errors };
}

let constantsGlobal;

async function noOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  if (overflow > 0) throw new Error(`${label}: horizontal overflow ${overflow}px`);
}

const results = [];
const failures = [];

async function check(browser, width, height) {
  const label = `${width}x${height}`;
  const { context, page, errors } = await newPage(browser, width, height);
  try {
    await page.goto(`${base}/profil?tab=settings#privacy-cv`, {
      waitUntil: "domcontentloaded",
    });
    for (const id of [
      "privacy-application",
      "privacy-cv",
      "privacy-search-profiles",
      "privacy-ai",
    ]) {
      await page.locator(`#${id}`).waitFor({ timeout: 20000 });
    }
    await page.waitForTimeout(1400);

    const cvBox = await page.locator("#privacy-cv").boundingBox();
    if (!cvBox || cvBox.y < 0 || cvBox.y > height) {
      throw new Error(`${label}: #privacy-cv not focused (y=${cvBox?.y})`);
    }
    const cvText = await page.locator("#privacy-cv").innerText();
    const searchText = await page.locator("#privacy-search-profiles").innerText();
    const appText = await page.locator("#privacy-application").innerText();
    if (!cvText.includes("Aktiv") || cvText.includes("Zustimmung erforderlich"))
      throw new Error(`${label}: CV status not granted: ${JSON.stringify(cvText.slice(0, 500))}`);
    if (!searchText.includes("Aktiv") || searchText.includes("Zustimmung erforderlich"))
      throw new Error(`${label}: search status not granted`);
    if (appText.includes("Zustimmung erforderlich"))
      throw new Error(`${label}: application still asks for consent`);
    if (!appText.includes("Aktiv"))
      throw new Error(`${label}: application badge not active`);

    await noOverflow(page, label);
    await page.screenshot({
      path: resolve(evidenceDir, `settings-privacy-center-${width}.png`),
      fullPage: false,
    });
    if (width === 1440) {
      await page.locator("#privacy-ai").scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await page.screenshot({
        path: resolve(evidenceDir, "settings-privacy-ai-1440.png"),
        fullPage: false,
      });
    }

    // Overview: the same granted truth, no contradictory prompt.
    await page.goto(`${base}/profil`, { waitUntil: "domcontentloaded" });
    await page
      .locator('[data-testid="profile-status-overview"]')
      .waitFor({ timeout: 20000 });
    await page.waitForTimeout(500);
    const applicationsRow = page.locator('[data-row="applications"]');
    const state = await applicationsRow.getAttribute("data-state");
    if (state !== "consent-granted") {
      throw new Error(`${label}: applications row is ${state}`);
    }
    if ((await page.locator("text=Zustimmung erforderlich").count()) > 0) {
      throw new Error(`${label}: contradictory consent prompt on overview`);
    }

    // Direct navigation from the overview card.
    await page
      .getByRole("button", { name: "Datenschutz & Speicherung ansehen" })
      .click();
    await page.waitForTimeout(1400);
    const appBox = await page.locator("#privacy-application").boundingBox();
    if (!appBox || appBox.y < 0 || appBox.y > height) {
      throw new Error(`${label}: application section not reached from overview`);
    }
    await noOverflow(page, `${label} overview`);
    await page.screenshot({
      path: resolve(evidenceDir, `overview-privacy-center-${width}.png`),
      fullPage: false,
    });

    const relevantErrors = errors.filter(
      (text) =>
        !text.includes("Failed to load resource") &&
        !text.includes("status of 404")
    );
    if (relevantErrors.length) {
      throw new Error(`${label}: console errors ${relevantErrors.join(" | ")}`);
    }
    results.push({ label, ok: true });
  } catch (error) {
    try {
      const body = await page.locator("body").innerText();
      console.error(
        "DEBUG",
        label,
        page.url(),
        body.slice(0, 600),
        errors.slice(0, 6)
      );
    } catch {
      /* ignore debug failure */
    }
    failures.push(`${label}: ${String(error)}`);
    results.push({ label, ok: false, error: String(error) });
  } finally {
    await context.close();
  }
}

async function grantFlow(browser) {
  const label = "grant-390x844";
  let granted = false;
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "de-DE",
  });
  await context.addInitScript(
    ({ userKey, expiresAt }) => {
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
            sub: "e2e-privacy-center-sub",
            email: "privacy-center@example.invalid",
            name: "Privacy Center E2E",
          },
          expires_at: expiresAt,
        })
      );
    },
    { userKey: USER_KEY, expiresAt: future }
  );
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const json = (status, body) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (path.startsWith("/api/_lib/")) return route.continue();
    if (path === "/api/ris/consents") {
      if (route.request().method() === "POST") {
        granted = true;
        return json(
          200,
          consentBody({
            purpose: "application-storage",
            status: "GRANTED",
            externalVersion: constantsGlobal.version,
            externalHash: constantsGlobal.hash,
            art9: true,
          })
        );
      }
      return json(
        200,
        consentBody({
          purpose: "application-storage",
          status: granted ? "GRANTED" : "NOT_GRANTED",
          externalVersion: constantsGlobal.version,
          externalHash: constantsGlobal.hash,
          art9: granted,
        })
      );
    }
    if (path === "/api/ris/cv-consents")
      return json(
        200,
        consentBody({
          purpose: "cv-storage",
          status: "GRANTED",
          externalVersion: "cv-storage-consent-2026-11-08-v1",
          externalHash:
            "2fe65fd158a3a2953cf3869ff864aae626971012d68cfb8849db84e04579d036",
          art9: true,
        })
      );
    if (path === "/api/ris/search-profile-consents")
      return json(
        200,
        consentBody({
          purpose: "search-profile-storage",
          status: "GRANTED",
          externalVersion: "search-profile-storage-consent-2026-11-08-v2",
          externalHash:
            "75919c8bc219c938bdd2452a8bf02955997d1336ba2ca716bc691dd54eaa7ef6",
        })
      );
    if (path === "/api/models")
      return json(200, {
        models: [{ id: "mock-model", name: "Mock" }],
        defaultModel: "mock-model",
        recommendedModel: null,
        fallbackModel: null,
      });
    return json(200, { items: [] });
  });

  try {
    await page.goto(`${base}/profil?tab=settings#privacy-application`, {
      waitUntil: "domcontentloaded",
    });
    const app = page.locator("#privacy-application");
    await app.waitFor({ timeout: 20000 });
    await page.waitForTimeout(1000);
    if (!(await app.innerText()).includes("Zustimmung erforderlich")) {
      throw new Error(`${label}: expected an open application consent`);
    }
    await app.locator('input[type="checkbox"]').check();
    await app.getByRole("button", { name: "Speicherung zustimmen" }).click();
    await page.waitForTimeout(1500);
    if (!(await app.innerText()).includes("Zustimmung vorhanden")) {
      throw new Error(`${label}: grant was not confirmed in the panel`);
    }

    // The fix: switch to the overview **in-app** (no reload) and assert that
    // the shared status has already been refreshed after the grant.
    await page.locator("#dashboard-section-select").selectOption("overview");
    await page
      .locator('[data-testid="profile-status-overview"]')
      .waitFor({ timeout: 20000 });
    const row = page.locator('[data-row="applications"]');
    let state = null;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      state = await row.getAttribute("data-state");
      if (state === "consent-granted") break;
      await page.waitForTimeout(250);
    }
    if (state !== "consent-granted") {
      throw new Error(`${label}: applications row is ${state} after grant`);
    }
    if ((await page.locator("text=Zustimmung erforderlich").count()) > 0) {
      throw new Error(`${label}: contradictory prompt after grant`);
    }
    const relevantErrors = errors.filter(
      (text) =>
        !text.includes("Failed to load resource") &&
        !text.includes("status of 404")
    );
    if (relevantErrors.length) {
      throw new Error(`${label}: console errors ${relevantErrors.join(" | ")}`);
    }
    results.push({ label, ok: true });
  } catch (error) {
    failures.push(`${label}: ${String(error)}`);
    results.push({ label, ok: false, error: String(error) });
  } finally {
    await context.close();
  }
}

constantsGlobal = await consentConstants();
await mkdir(evidenceDir, { recursive: true });
killPort(port);
const vite = startVite();
let browser;
try {
  await waitForServer();
  browser = await playwright.chromium.launch({ headless: true });
  for (const [width, height] of [
    [320, 800],
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    await check(browser, width, height);
  }
  await grantFlow(browser);
} finally {
  await browser?.close();
  try {
    process.kill(-vite.pid, "SIGTERM");
  } catch {
    /* already stopped */
  }
  killPort(port);
}

console.log(JSON.stringify({ results, failures }, null, 2));
if (failures.length) process.exit(1);
