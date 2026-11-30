// JM-ACCOUNT-MANAGEMENT-01 — E2E für den Bereich „Mein Konto“ (Desktop + Mobil).
//
// Prüft: Kontodaten aus den OIDC-Claims, Einwilligungs-Zusammenfassung mit
// echten Statuswerten, Selbstverwaltungs-Buttons mit funktionierendem
// Ein-/Ausblenden, ehrlichen Datenexport-Hinweis, Kontolöschungs-Vorbereitung,
// keine rohen i18n-Schlüssel, keine horizontale Überbreite, große
// Touch-Flächen. Es wird NICHT gelöscht und keine echte Authentifizierung
// verwendet (synthetische Sitzung, API-Mocks).
//
// Run: npm run test:e2e:account-management-01

import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(repoRoot, "docs/reports/assets/JM-ACCOUNT-MANAGEMENT-01");
const port = 5251;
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
      VITE_RIS_CONSENT_UI_ENABLED: "true",
      VITE_RIS_ACCOUNT_ERASURE_ENABLED: "true",
      VITE_RIS_CV_STORAGE_ENABLED: "true",
      VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED: "true",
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

async function openSettings(browser, { width, height }) {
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
            sub: "e2e-account-sub",
            email: "konto@example.invalid",
            name: "Konto E2E",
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

  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    // Vite liefert unter /api/_lib/ echte JS-Module (SEC-01) — nicht mocken.
    if (path.startsWith("/api/_lib/")) return route.continue();
    const json = (status, body) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/api/models") return json(200, models);
    if (path === "/api/ris/cvs") return json(200, { items: [] });
    if (path === "/api/ris/cv-consents") {
      return json(200, { consent: { status: "GRANTED" } });
    }
    if (path === "/api/ris/search-profile-consents") {
      return json(200, { consent: { status: "NOT_GRANTED" } });
    }
    if (path === "/api/ris/search-profiles") return json(200, []);
    if (path === "/api/ris/consents") {
      return json(200, { consent: { status: "GRANTED" } });
    }
    // Niemals echte Löschung auslösen.
    return json(404, { error: "not mocked", code: "not_mocked" });
  });

  await page.goto(`${base}/profil?tab=settings`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Mein Konto" }).waitFor({ timeout: 20000 });
  return { context, page, consoleErrors };
}

async function assertNoOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  if (overflow > 0) throw new Error(`${label}: horizontal overflow ${overflow}px`);
}

function assertNoRawKeys(page, label) {
  return page.locator(".dashboard-v2").first().innerText().then((text) => {
    const match = text.match(/\b(?:account|profileStatus|privacyStorage|auth)\.[a-zA-Z][\w.]*/);
    if (match) throw new Error(`${label}: raw i18n key visible: ${match[0]}`);
  });
}

const results = [];
const failures = [];

async function scenario(label, viewport, body) {
  const { context, page, consoleErrors } = await openSettings(browser, viewport);
  try {
    await body({ page, consoleErrors });
    results.push({ scenario: label, ok: true });
  } catch (error) {
    failures.push(`${label}: ${String(error)}`);
    results.push({ scenario: label, ok: false, error: String(error) });
  } finally {
    await context.close();
  }
}

await mkdir(evidenceDir, { recursive: true });
const vite = startVite();
let browser;
try {
  await waitForServer();
  browser = await playwright.chromium.launch({ headless: true });

  // Desktop
  await scenario("desktop-account", { width: 1440, height: 900 }, async ({ page, consoleErrors }) => {
    // Kontodaten aus den OIDC-Claims.
    expectText(await page.getByTestId("account-email").innerText(), "konto@example.invalid", "email");
    expectText(await page.locator("#account-section").innerText(), "Konto E2E", "name");
    expectText(await page.locator("#account-section").innerText(), "e2e-account-sub", "sub");

    // Einwilligungs-Zusammenfassung mit echten Statuswerten (keine zweite Abfrage).
    const privacy = page.getByRole("region", { name: "Deine Einwilligungen" });
    await privacy.waitFor();
    const privacyText = await privacy.innerText();
    expectText(privacyText, "CV-Speicherung", "cv purpose");
    expectText(privacyText, "Erteilt", "cv granted");
    expectText(privacyText, "Suchprofil-Speicherung", "search purpose");
    expectText(privacyText, "Zustimmung erforderlich", "search required");
    expectText(privacyText, "Bewerbungsspeicherung", "application purpose");

    // Selbstverwaltung: Formulare ein-/ausblenden.
    const changeButton = page.getByRole("button", { name: "Passwort ändern" });
    expectAttr(await changeButton.getAttribute("aria-expanded"), "false", "aria before");
    await changeButton.click();
    await page.getByLabel("Aktuelles Passwort").waitFor();
    expectAttr(await changeButton.getAttribute("aria-expanded"), "true", "aria after");
    await changeButton.click();
    await page.getByLabel("Aktuelles Passwort").waitFor({ state: "detached" });

    await page.getByRole("button", { name: "E-Mail-Adresse ändern" }).click();
    await page.getByLabel("Neue E-Mail-Adresse").waitFor();
    await page.getByRole("button", { name: "E-Mail-Adresse ändern" }).click();
    await page.getByLabel("Neue E-Mail-Adresse").waitFor({ state: "detached" });

    // Ehrliche Export-Aussage, kein verfügbarer Export-Button.
    expectText(
      await page.getByTestId("account-export-status").innerText(),
      "wird derzeit vorbereitet",
      "export status"
    );
    expectCount(
      await page.getByRole("button", { name: "Gespeicherte Daten exportieren" }).count(),
      0,
      "export button"
    );

    // Kontolöschung vorbereitet: Sprung zur bestehenden Fläche, kein Löschen hier.
    await page.getByRole("button", { name: "Zur Kontolöschung gehen" }).click();
    await page.waitForTimeout(700);
    const focusedId = await page.evaluate(() => document.activeElement?.id ?? "");
    expectText(focusedId, "account-erasure", "erasure focus");
    expectCount(
      await page.getByRole("button", { name: "Konto endgültig löschen" }).count(),
      1,
      "single erasure action"
    );

    await assertNoOverflow(page, "desktop-account");
    await assertNoRawKeys(page, "desktop-account");

    await page.locator("#account-section").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: resolve(evidenceDir, "desktop-account.png"), fullPage: true });
    if (consoleErrors.length) {
      throw new Error(`desktop-account: console errors ${consoleErrors.join(" | ")}`);
    }
  });

  // Smartphone
  await scenario("mobile-account", { width: 390, height: 844 }, async ({ page, consoleErrors }) => {
    expectText(await page.getByRole("heading", { name: "Mein Konto" }).innerText(), "Mein Konto", "title");
    expectText(await page.getByTestId("account-email").innerText(), "konto@example.invalid", "email");

    // Große Touch-Flächen für die Selbstverwaltungs-Buttons.
    for (const name of [
      "Passwort ändern",
      "Passwort vergessen",
      "E-Mail-Adresse ändern",
      "Datenschutz & Einwilligungen",
      "Zur Kontolöschung gehen",
    ]) {
      const box = await page.getByRole("button", { name }).boundingBox();
      if (!box || box.height < 44) {
        throw new Error(`mobile-account: touch target too small for ${name}: ${box ? box.height : "none"}`);
      }
    }

    // Formular öffnen und wieder schließen (kompakte Übersicht).
    await page.getByRole("button", { name: "Passwort vergessen" }).click();
    await page.getByRole("heading", { name: "Passwort zurücksetzen", level: 3 }).waitFor();
    await page.getByRole("button", { name: "Passwort vergessen" }).click();
    await page
      .getByRole("heading", { name: "Passwort zurücksetzen", level: 3 })
      .waitFor({ state: "detached" });

    await assertNoOverflow(page, "mobile-account");
    await assertNoRawKeys(page, "mobile-account");

    await page.locator("#account-section").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: resolve(evidenceDir, "mobile-account.png"), fullPage: true });
    if (consoleErrors.length) {
      throw new Error(`mobile-account: console errors ${consoleErrors.join(" | ")}`);
    }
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

function expectText(actual, expected, label) {
  if (!String(actual).includes(expected)) {
    throw new Error(`${label}: expected "${expected}" in "${String(actual).slice(0, 200)}"`);
  }
}

function expectAttr(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

function expectCount(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

console.log(
  JSON.stringify({ status: failures.length ? "FAIL" : "PASS", results, failures }, null, 2)
);
process.exitCode = failures.length ? 1 : 0;
