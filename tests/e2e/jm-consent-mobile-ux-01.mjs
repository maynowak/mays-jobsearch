// JM-CONSENT-MOBILE-UX-01 — Desktop-/Smartphone-E2E des Einwilligungsdialogs.
//
// Deckt die QA-Matrix ab: Status lädt sichtbar, Zustimmung erforderlich mit
// Handlungsaufforderung, gesperrte Checkbox mit verständlichem Grund,
// sichtbare Verarbeitung ohne Doppel-Schreibvorgang, bestätigter Erfolg,
// technischer Fehler und unbekannter Status (nie als fehlend dargestellt).
// Screenshots: docs/reports/assets/JM-CONSENT-MOBILE-UX-01/.
//
// Run: npm run test:e2e:consent-mobile-ux-01

import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(repoRoot, "docs/reports/assets/JM-CONSENT-MOBILE-UX-01");
const port = 5247;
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
      // Nur Client-Flags; keine Server- oder Consent-Verträge geändert.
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

async function consentConstants() {
  const source = await readFile(resolve(repoRoot, "src/lib/applicationStorageConsent.ts"), "utf8");
  const version = source.match(
    /APPLICATION_STORAGE_CONSENT_TEXT_VERSION =\s*"([^"]+)"/
  )?.[1];
  const hash = source.match(/APPLICATION_STORAGE_CONSENT_TEXT_SHA256 =\s*"([^"]+)"/)?.[1];
  if (!version || !hash) throw new Error("consent text constants not found");
  return { version, hash };
}

function consentState({ constants, grantAllowed = true, status = "NOT_GRANTED", noticeReason = null }) {
  const granted = status === "GRANTED";
  return {
    consent: {
      purpose: "application-storage",
      status,
      noticeVersion: "1.0",
      grantedAt: granted ? "2026-11-30T09:00:00Z" : null,
      withdrawnAt: null,
      version: 1,
      specialCategoriesConsent: granted,
      specialCategories: granted ? ["health"] : [],
      externalTextVersion: granted ? constants.version : null,
      externalTextSha256: granted ? constants.hash : null,
    },
    noticeVersion: "1.0",
    noticeState: "ACTIVE",
    noticeApproved: true,
    acceptedForNewGrant: true,
    grantAllowed,
    noticeReason,
    textVersion: constants.version,
    textHash: constants.hash,
    textState: "APPROVED",
    textMapped: true,
    textApproved: true,
    textReason: null,
    specialCategoriesConsent: false,
    specialCategories: [],
    externalTextVersion: null,
    externalTextSha256: null,
  };
}

const sleep = (ms) => new Promise((resolveWait) => setTimeout(resolveWait, ms));

async function routeApi(route, scenario, counters) {
  const url = new URL(route.request().url());
  const path = url.pathname;
  if (path.startsWith("/api/_lib/")) return route.continue();
  const json = (status, body) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  if (path === "/api/models") return json(200, models);
  if (path === "/api/ris/cvs") return json(200, { items: [] });
  if (path === "/api/ris/cv-consents") return json(200, { consent: null });
  if (path === "/api/ris/search-profile-consents") return json(200, { consent: null });
  if (path === "/api/ris/search-profiles") return json(200, []);

  if (path === "/api/ris/consents") {
    const isWrite =
      route.request().method() === "POST" && !url.searchParams.has("action");
    if (isWrite) {
      counters.writes += 1;
      if (scenario.post === "delay-grant") {
        await sleep(4000);
        const granted = consentState({ constants: scenario.constants, status: "GRANTED" });
        return json(200, { consent: granted.consent });
      }
      if (scenario.post === "error500") {
        return json(500, { error: "internal_error" });
      }
      return json(200, {
        consent: consentState({ constants: scenario.constants, status: "GRANTED" }).consent,
      });
    }
    // Statusabfragen (GET)
    if (scenario.get === "delay") {
      await sleep(1500);
      return json(200, consentState({ constants: scenario.constants }));
    }
    if (scenario.get === "error500") return json(500, { error: "consent_unavailable" });
    if (scenario.get === "blocked") {
      return json(
        200,
        consentState({
          constants: scenario.constants,
          grantAllowed: false,
          noticeReason: "notice_not_active",
        })
      );
    }
    if (scenario.get === "granted") {
      return json(200, consentState({ constants: scenario.constants, status: "GRANTED" }));
    }
    return json(200, consentState({ constants: scenario.constants }));
  }

  return json(404, { error: "not mocked", code: "not_mocked" });
}

async function openSettings(browser, { width, height, scenario }) {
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
            sub: "e2e-consent-ux-sub",
            email: "consent@example.invalid",
            name: "Consent UX E2E",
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
  const counters = { writes: 0 };
  await page.route("**/api/**", (route) => routeApi(route, scenario, counters));
  await page.goto(`${base}/profil?tab=settings`, { waitUntil: "domcontentloaded" });
  await page.locator('section[aria-labelledby="storage-consent-live-title"]').waitFor({
    timeout: 20000,
  });
  return { context, page, consoleErrors, counters };
}

async function capture(page, name, locator) {
  // Relevanten Bereich in den Viewport holen, damit der Screenshot den
  // Zustand tatsächlich zeigt (nicht nur den Seitenkopf).
  await locator.first().scrollIntoViewIfNeeded();
  // Kurze Pause, damit der gescrollte Zustand auch im Screenshot sichtbar ist.
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve(evidenceDir, name), fullPage: false });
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
const failures = [];

async function scenario(label, viewport, scenarioConfig, body) {
  const { context, page, consoleErrors, counters } = await openSettings(browser, {
    ...viewport,
    scenario: { constants, ...scenarioConfig },
  });
  try {
    await body({ page, consoleErrors, counters });
    results.push({ scenario: label, ok: true });
  } catch (error) {
    failures.push(`${label}: ${String(error)}`);
    results.push({ scenario: label, ok: false, error: String(error) });
  } finally {
    await context.close();
  }
}

const constants = await consentConstants();
await mkdir(evidenceDir, { recursive: true });
const vite = startVite();
let browser;
try {
  await waitForServer();
  browser = await playwright.chromium.launch({ headless: true });

  const mobile = { width: 390, height: 844 };
  const desktop = { width: 1440, height: 900 };

  // 1) Datenschutzstatus wird geladen
  await scenario("01-status-loading", mobile, { get: "delay" }, async ({ page, consoleErrors }) => {
    const line = page.locator('.consent-status-line[data-status="checking"]');
    await line.waitFor({ timeout: 15000 });
    if (!(await page.locator(".consent-status-line__spinner").count())) {
      throw new Error("no spinner while the status request is running");
    }
    await capture(page, "01-status-loading-mobile.png", line);
    await assertNoOverflow(page, "01-status-loading");
    // Der abgebrochene Status-Request beim Kontextschließen darf nicht zählen.
    assertClean(consoleErrors, "01-status-loading", true);
  });

  // 2) Zustimmung erforderlich + Checkbox per Touch + Dialog ohne Zustandsverlust
  await scenario("02-consent-required", mobile, {}, async ({ page, consoleErrors }) => {
    const line = page.locator('.consent-status-line[data-status="required"]');
    await line.waitFor({ timeout: 15000 });
    if (!(await line.textContent())?.includes("Für diese Funktion benötigen wir deine Zustimmung.")) {
      throw new Error("missing call to action on the status line");
    }
    await capture(page, "02-consent-required-mobile.png", line);

    // Touch-Fläche der Checkbox >= 44 px (Label trägt die Fläche).
    const label = page.locator("label.storage-consent__special-categories");
    const box = await label.boundingBox();
    if (!box || box.height < 44) {
      throw new Error(`checkbox touch target too small: ${box ? box.height : "none"}px`);
    }

    // Zustand bleibt über den Dialog hinweg erhalten (kein Seitenwechsel).
    const checkbox = page.locator('.storage-consent__special-categories input[type="checkbox"]');
    await checkbox.check();
    const pathBefore = new URL(page.url()).pathname;
    await page
      .getByRole("button", { name: "Datenschutzhinweise zur Bewerbungsspeicherung" })
      .click();
    await page.getByRole("dialog", { name: "Datenschutzerklärung" }).waitFor({ timeout: 15000 });
    await page.getByRole("button", { name: "Schließen" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    if (!(await checkbox.isChecked())) throw new Error("checkbox state lost after policy dialog");
    if (new URL(page.url()).pathname !== pathBefore) throw new Error("page navigated away");

    await assertNoOverflow(page, "02-consent-required");
    assertClean(consoleErrors, "02-consent-required");
  });

  // 3) Deaktivierte Checkbox mit verständlichem Grund (Grund VOR der Checkbox)
  await scenario("03-disabled-reason", desktop, { get: "blocked" }, async ({ page, consoleErrors }) => {
    await page
      .locator('.consent-status-line[data-status="required"]')
      .waitFor({ timeout: 15000 });
    const reason = page.getByText(/Die Einwilligungs-Textfassung ist noch nicht freigegeben/);
    await reason.waitFor();
    const checkbox = page.locator('.storage-consent__special-categories input[type="checkbox"]');
    if (!(await checkbox.isDisabled())) throw new Error("checkbox should be disabled");
    const order = await reason.evaluate((node, checkboxNode) => {
      return Boolean(node.compareDocumentPosition(checkboxNode) & Node.DOCUMENT_POSITION_FOLLOWING);
    }, await checkbox.elementHandle());
    if (!order) throw new Error("explanation must appear before the checkbox");
    const grantButton = page.getByRole("button", { name: "Speicherung zustimmen" });
    if (!(await grantButton.isDisabled())) throw new Error("grant button should be disabled");
    await capture(page, "03-disabled-checkbox-desktop.png", reason);
    await assertNoOverflow(page, "03-disabled-reason");
    assertClean(consoleErrors, "03-disabled-reason");
  });

  // 4) Zustimmung wird verarbeitet (sichtbar, kein Doppel-Schreibvorgang)
  await scenario(
    "04-processing",
    desktop,
    { post: "delay-grant" },
    async ({ page, consoleErrors, counters }) => {
      await page
        .locator('.consent-status-line[data-status="required"]')
        .waitFor({ timeout: 15000 });
      await page.locator('.storage-consent__special-categories input[type="checkbox"]').check();
      const grantButton = page.getByRole("button", { name: "Speicherung zustimmen" });
      await grantButton.click();
      const processing = page.locator(".consent-processing");
      await processing.waitFor({ timeout: 10000 });
      // Screenshot zuerst, solange die Verarbeitung läuft.
      await capture(page, "04-processing-desktop.png", processing);
      if (!(await processing.textContent())?.includes("Deine Zustimmung wird überprüft und gespeichert")) {
        throw new Error("missing processing message");
      }
      if (!(await grantButton.isDisabled())) throw new Error("grant button must be disabled while processing");
      // Zweiter Klick während der Verarbeitung darf keine zweite Schreibung auslösen.
      await grantButton.click({ force: true }).catch(() => undefined);
      await page.locator(".consent-success").waitFor({ timeout: 15000 });
      if (counters.writes !== 1) throw new Error(`expected 1 write, got ${counters.writes}`);
      assertClean(consoleErrors, "04-processing");
    }
  );

  // 5) Erfolgreiche Zustimmung unter Testbedingungen
  await scenario("05-success", desktop, { post: "grant" }, async ({ page, consoleErrors }) => {
    await page.locator('.consent-status-line[data-status="required"]').waitFor({ timeout: 15000 });
    await page.locator('.storage-consent__special-categories input[type="checkbox"]').check();
    await page.getByRole("button", { name: "Speicherung zustimmen" }).click();
    await page.locator(".consent-success").waitFor({ timeout: 15000 });
    if (!(await page.locator(".consent-success").textContent())?.includes("erfolgreich gespeichert")) {
      throw new Error("success message missing");
    }
    await page
      .locator('.consent-status-line[data-status="granted"]')
      .waitFor({ timeout: 10000 });
    await capture(page, "05-success-desktop.png", page.locator(".consent-success"));
    await assertNoOverflow(page, "05-success");
    assertClean(consoleErrors, "05-success");
  });

  // 6) Technischer Fehler (500) ohne falschen Erfolg
  await scenario(
    "06-technical-error",
    mobile,
    { post: "error500" },
    async ({ page, consoleErrors }) => {
      await page.locator('.consent-status-line[data-status="required"]').waitFor({ timeout: 15000 });
      await page.locator('.storage-consent__special-categories input[type="checkbox"]').check();
      await page.getByRole("button", { name: "Speicherung zustimmen" }).click();
      const alert = page.getByRole("alert");
      await alert.waitFor({ timeout: 15000 });
      if (!(await alert.textContent())?.includes("konnte nicht bestätigt werden")) {
        throw new Error(`unexpected error text: ${await alert.textContent()}`);
      }
      if (await page.locator(".consent-success").count()) {
        throw new Error("no success message after a technical error");
      }
      await capture(page, "06-technical-error-mobile.png", alert);
      await assertNoOverflow(page, "06-technical-error");
      assertClean(consoleErrors, "06-technical-error", true);
    }
  );

  // 7) Consent-Status unbekannt — nie als fehlende Zustimmung
  await scenario("07-status-unknown", mobile, { get: "error500" }, async ({ page, consoleErrors }) => {
    const line = page.locator('.consent-status-line[data-status="unknown"]');
    await line.waitFor({ timeout: 15000 });
    const text = (await line.textContent()) ?? "";
    if (!text.includes("konnte derzeit nicht ermittelt werden")) {
      throw new Error(`missing unknown-status hint: ${text}`);
    }
    if (text.includes("benötigen wir deine Zustimmung")) {
      throw new Error("unknown status must not read as missing consent");
    }
    const alert = page.getByRole("alert");
    await alert.waitFor({ timeout: 10000 });
    if (!(await alert.textContent())?.includes("konnten nicht geladen werden")) {
      throw new Error(`unexpected load error text: ${await alert.textContent()}`);
    }
    await capture(page, "07-status-unknown-mobile.png", line);
    await assertNoOverflow(page, "07-status-unknown");
    assertClean(consoleErrors, "07-status-unknown", true);
  });
} catch (error) {
  failures.push(`harness: ${String(error)}`);
} finally {
  if (browser) await browser.close();
  try {
    process.kill(-vite.pid, "SIGTERM");
  } catch {
    /* server already stopped */
  }
}

console.log(
  JSON.stringify({ status: failures.length ? "FAIL" : "PASS", results, failures }, null, 2)
);
process.exitCode = failures.length ? 1 : 0;
