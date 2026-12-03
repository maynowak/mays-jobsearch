// JM-CV-MOBILE-UPLOAD-02 — Android-Chrome-Diagnose (echter Filechooser + Touch)
// Reproduziert den echten Smartphone-Ablauf statt setInputFiles:
//   A) Tap auf Dropzone -> Filechooser -> PDF -> Consent
//   B) Consent -> Extraktion (PDF.js Worker) -> Profil-Result
//   C) Consent abbrechen -> gleiche Datei erneut waehlen
//   D) Filechooser abbrechen (leere Auswahl) -> stabiler UI-Zustand
//   E) Lebenslauf-Werkstatt: PDF vom Geraet importieren -> Preview
//   F) Android-Content-Provider-Lesefehler (NotReadableError) im Workflow
//      -> konkreter, handlungsfaehiger Fehlerhinweis (kein Generic)
//   G) Android-Content-Provider-Lesefehler im Werkstatt-Import
//      -> konkreter Fehlerhinweis
//   H) Erneute Auswahl derselben Datei -> kein zweites Dokument in der Liste
//
// Run: node tests/e2e/jm-cv-mobile-upload-02-diag.mjs
//      BASE=http://localhost:5241 node tests/e2e/jm-cv-mobile-upload-02-diag.mjs

import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const fixturePdf = resolve(repoRoot, "tests/fixtures/cv/synthetic-cv.pdf");
const port = Number(process.env.PORT ?? 5240);
const base = process.env.BASE ?? `http://localhost:${port}`;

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

async function waitForServer(timeoutMs = 40000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${base}/search`);
      if (response.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("server did not become ready");
}

const models = {
  models: [{ id: "mock-model", name: "Mock Model" }],
  defaultModel: "mock-model",
  fallbackModel: null,
  recommendedModel: null,
};

const suggestedProfile = {
  skills: ["Java", "AWS", "Terraform", "Docker"],
  experienceLevel: "Mid",
  targetRoles: ["Cloud Engineer"],
  location: "Frankfurt",
};

// Simuliert Android Chrome + Cloud-Content-Provider (Chromium 40123366):
// file.arrayBuffer() wirft NotReadableError, typischerweise nur auf echten
// Geraeten mit Drive-/Provider-Dateien, nie in der Desktop-Emulation.
const failCloudReads = `(() => {
  const original = File.prototype.arrayBuffer;
  File.prototype.arrayBuffer = function patchedArrayBuffer() {
    if (String(this.name).startsWith("cloud")) {
      return Promise.reject(new DOMException(
        "The requested file could not be read, typically due to permission problems that have occurred after a reference to a file was acquired.",
        "NotReadableError"
      ));
    }
    return original.call(this);
  };
})();`;

const browserName = (process.env.BROWSER ?? "chromium").trim();
const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const IOS_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

async function newAndroidContext(browser, { failReads = false } = {}) {
  const context = await browser.newContext({
    viewport: { width: 393, height: 851 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    locale: "de-DE",
    userAgent: browserName === "webkit" ? IOS_UA : ANDROID_UA,
  });
  if (failReads) await context.addInitScript(failCloudReads);
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith("/api/_lib/")) return route.continue();
    if (path === "/api/models") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(models),
      });
    }
    if (path === "/api/profile") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(suggestedProfile),
      });
    }
    return route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ error: "not mocked", code: "not_mocked" }),
    });
  });
  await page.goto(`${base}/search`, { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Lebenslauf hochladen" }).click();
  return { context, page, errors };
}

async function chooseViaTap(page, file, locator = ".cv-dropzone") {
  const chooserPromise = page.waitForEvent("filechooser", { timeout: 15000 });
  // Verhindert einen unhandled rejection, wenn der Tap selbst fehlschlaegt.
  chooserPromise.catch(() => undefined);
  await page.locator(locator).tap();
  const chooser = await chooserPromise;
  await chooser.setFiles(file);
}

async function acceptConsent(page) {
  await page
    .getByRole("checkbox", { name: /Ich stimme der Verarbeitung meiner CV-Daten/ })
    .check();
  await page.getByRole("button", { name: "Verarbeitung erlauben" }).click();
}

async function runWorkflowToResult(page) {
  await acceptConsent(page);
  await page.locator(".cv-anonymization-choice").waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Weiter", exact: true }).click();
  await page.locator("#cv-model-selection-title").waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: "Verarbeiten", exact: true }).click();
}

const results = [];
const failures = [];

function record(label, ok, detail) {
  results.push({ label, ok, detail });
  if (!ok) failures.push(`${label}: ${detail}`);
}

const vite = process.env.BASE ? null : startVite();
let browser;
try {
  if (vite) await waitForServer();
  browser = await playwright[browserName].launch({ headless: true });

  // A) Echter Tap + Filechooser + Consent
  {
    const { context, page, errors } = await newAndroidContext(browser);
    try {
      await chooseViaTap(page, fixturePdf);
      await page.locator(".cv-workflow-overlay").waitFor({ state: "visible", timeout: 10000 });
      record("A tap-chooser-consent", true, "overlay visible");
    } catch (e) {
      record("A tap-chooser-consent", false, String(e));
    }
    // B) Consent -> Extraktion -> Result
    try {
      await runWorkflowToResult(page);
      await page.locator(".cv-result").waitFor({ timeout: 20000 });
      record("B consent-extract-result", true, "profile result visible");
    } catch (e) {
      record("B consent-extract-result", false, String(e));
    }
    if (errors.length) record("B console", false, errors.join(" | "));
    else record("B console", true, "clean");
    await context.close();
  }

  // C) Consent abbrechen -> gleiche Datei erneut -> kein zweites Dokument
  {
    const { context, page, errors } = await newAndroidContext(browser);
    try {
      await chooseViaTap(page, fixturePdf);
      await page.locator(".cv-workflow-overlay").waitFor({ state: "visible", timeout: 10000 });
      await page.getByRole("button", { name: "Abbrechen" }).first().click();
      await page.locator(".cv-workflow-overlay").waitFor({ state: "hidden", timeout: 10000 });
      await chooseViaTap(page, fixturePdf);
      await page.locator(".cv-workflow-overlay").waitFor({ state: "visible", timeout: 10000 });
      record("C cancel-reselect", true, "overlay reopened with same file");
      const docs = await page.locator(".cv-document-list__item").count();
      if (docs !== 1) {
        record("H no-duplicate-document", false, `${docs} documents after reselecting the same file (expected 1)`);
      } else {
        record("H no-duplicate-document", true, "1 document");
      }
    } catch (e) {
      record("C cancel-reselect / H no-duplicate-document", false, String(e));
    }
    if (errors.length) record("C console", false, errors.join(" | "));
    else record("C console", true, "clean");
    await context.close();
  }

  // D) Filechooser abbrechen (leere Auswahl) -> stabiler Zustand
  {
    const { context, page, errors } = await newAndroidContext(browser);
    try {
      const chooserPromise = page.waitForEvent("filechooser", { timeout: 15000 });
      chooserPromise.catch(() => undefined);
      await page.locator(".cv-dropzone").tap();
      const chooser = await chooserPromise;
      await chooser.setFiles([]);
      await page.waitForTimeout(500);
      const overlayCount = await page.locator(".cv-workflow-overlay").count();
      const errorCount = await page.locator(".cv-error").count();
      if (overlayCount || errorCount) {
        record("D abort-picker", false, `overlay=${overlayCount} error=${errorCount}`);
      } else {
        record("D abort-picker", true, "stable");
      }
      await chooseViaTap(page, fixturePdf);
      await page.locator(".cv-workflow-overlay").waitFor({ state: "visible", timeout: 10000 });
      record("D reselect-after-abort", true, "overlay visible");
    } catch (e) {
      record("D abort-picker / reselect", false, String(e));
    }
    if (errors.length) record("D console", false, errors.join(" | "));
    else record("D console", true, "clean");
    await context.close();
  }

  // E) Lebenslauf-Werkstatt: PDF vom Geraet importieren
  {
    const { context, page, errors } = await newAndroidContext(browser);
    try {
      await page.getByRole("button", { name: "Lebenslauf erstellen" }).click();
      await page.locator(".cv-import-modal").waitFor({ state: "visible", timeout: 10000 });
      const chooserPromise = page.waitForEvent("filechooser", { timeout: 15000 });
      chooserPromise.catch(() => undefined);
      await page.getByRole("button", { name: "PDF auswählen" }).tap();
      const chooser = await chooserPromise;
      await chooser.setFiles(fixturePdf);
      await page.locator(".cv-import-preview").waitFor({ timeout: 20000 });
      record("E builder-import-preview", true, "preview visible");
    } catch (e) {
      record("E builder-import-preview", false, String(e));
    }
    if (errors.length) record("E console", false, errors.join(" | "));
    else record("E console", true, "clean");
    await context.close();
  }

  // F) Android-Content-Provider-Lesefehler im CV-Workflow
  {
    const { context, page, errors } = await newAndroidContext(browser, { failReads: true });
    try {
      await chooseViaTap(page, {
        name: "cloud-Lebenslauf.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4 cloud fixture\n%%EOF", "utf8"),
      });
      await page.locator(".cv-workflow-overlay").waitFor({ state: "visible", timeout: 10000 });
      await runWorkflowToResult(page);
      const alert = page.locator(".cv-error-state[role=alert]");
      await alert.waitFor({ timeout: 25000 });
      const text = ((await alert.textContent()) ?? "").trim();
      if (!/nicht gelesen werden/i.test(text)) {
        record(
          "F workflow-read-error-hint",
          false,
          `expected a specific read-failure hint, got: ${text.slice(0, 160)}`
        );
      } else {
        record("F workflow-read-error-hint", true, text.slice(0, 120));
      }
      if (!/erneut|lokal/i.test(text)) {
        record("F workflow-read-error-action", false, `no retry guidance: ${text.slice(0, 160)}`);
      } else {
        record("F workflow-read-error-action", true, "retry guidance present");
      }
    } catch (e) {
      record("F workflow-read-error", false, String(e));
    }
    if (errors.length) record("F console", false, errors.join(" | "));
    else record("F console", true, "clean");
    await context.close();
  }

  // G) Android-Content-Provider-Lesefehler im Werkstatt-Import
  {
    const { context, page, errors } = await newAndroidContext(browser, { failReads: true });
    try {
      await page.getByRole("button", { name: "Lebenslauf erstellen" }).click();
      await page.locator(".cv-import-modal").waitFor({ state: "visible", timeout: 10000 });
      const chooserPromise = page.waitForEvent("filechooser", { timeout: 15000 });
      chooserPromise.catch(() => undefined);
      await page.getByRole("button", { name: "PDF auswählen" }).tap();
      const chooser = await chooserPromise;
      await chooser.setFiles({
        name: "cloud-cv.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4 cloud fixture\n%%EOF", "utf8"),
      });
      const alert = page.locator(".cv-import-modal .alert[role=alert]");
      await alert.waitFor({ timeout: 25000 });
      const text = ((await alert.textContent()) ?? "").trim();
      if (!/nicht gelesen werden/i.test(text)) {
        record(
          "G builder-read-error-hint",
          false,
          `expected a specific read-failure hint, got: ${text.slice(0, 160)}`
        );
      } else {
        record("G builder-read-error-hint", true, text.slice(0, 120));
      }
    } catch (e) {
      record("G builder-read-error", false, String(e));
    }
    if (errors.length) record("G console", false, errors.join(" | "));
    else record("G console", true, "clean");
    await context.close();
  }
} finally {
  if (browser) await browser.close();
  if (vite) {
    try {
      process.kill(-vite.pid, "SIGTERM");
    } catch {
      /* already stopped */
    }
  }
}

console.log(JSON.stringify({ status: failures.length ? "FAIL" : "PASS", browser: browserName, results, failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
