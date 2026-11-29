// JM-CV-MOBILE-UPLOAD-01
// Mobile filepicker regression: Android Chrome may report PDFs as
// application/octet-stream, iOS Safari as an empty MIME type. Verifies that
// both reach the consent step and that a real non-PDF gets a useful hint.
//
// Run: npm run test:e2e:cv-mobile-upload

import { spawn } from "node:child_process";
import { Buffer } from "node:buffer";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const port = 5239;
const base = `http://localhost:${port}`;

function startVite() {
  const child = spawn(
    "npm",
    ["run", "dev", "--", "--port", String(port), "--strictPort"],
    { cwd: repoRoot, stdio: ["ignore", "pipe", "pipe"], detached: true }
  );
  child.stdout.on("data", () => undefined);
  child.stderr.on("data", () => undefined);
  return child;
}

async function waitForServer(timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${base}/search`);
      if (response.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  }
  throw new Error("Vite did not become ready");
}

async function newMobilePage(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "de-DE",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    // Vite liefert unter /api/_lib/ echte JS-Module aus; das duerfen wir nicht mocken.
    if (path.startsWith("/api/_lib/")) return route.continue();
    if (path === "/api/models") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          models: [{ id: "mock", name: "Mock" }],
          defaultModel: "mock",
          recommendedModel: null,
          fallbackModel: null,
        }),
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

async function selectFile(page, file) {
  await page.locator('.cv-dropzone input[type="file"]').setInputFiles(file);
}

async function expectAccepted(page, filename, errors, label) {
  if (await page.locator(".cv-error").count()) {
    throw new Error(`${label}: unexpected validation error`);
  }
  await page.locator(".cv-workflow-overlay").waitFor({ state: "visible" });
  await page.locator(".cv-consent-gate__file-name", { hasText: filename }).waitFor();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  if (overflow > 0) throw new Error(`${label}: horizontal overflow ${overflow}px`);
  if (errors.length) throw new Error(`${label}: console errors ${errors.join(" | ")}`);
  return { label, filename, overflow };
}

async function run(browser) {
  const results = [];
  const pdfBuffer = Buffer.from("%PDF-1.4 mobile fixture\n%%EOF", "utf8");

  {
    const { context, page, errors } = await newMobilePage(browser);
    await selectFile(page, { name: "Lebenslauf.pdf", mimeType: "application/octet-stream", buffer: pdfBuffer });
    results.push(await expectAccepted(page, "Lebenslauf.pdf", errors, "android-octet-stream"));
    await context.close();
  }

  {
    const { context, page, errors } = await newMobilePage(browser);
    await selectFile(page, { name: "LEBENSLAUF.PDF", mimeType: "", buffer: pdfBuffer });
    results.push(await expectAccepted(page, "LEBENSLAUF.PDF", errors, "ios-empty-mime"));
    await context.close();
  }

  {
    const { context, page, errors } = await newMobilePage(browser);
    await selectFile(page, { name: "cv", mimeType: "application/pdf", buffer: pdfBuffer });
    results.push(await expectAccepted(page, "cv", errors, "provider-without-extension"));
    await context.close();
  }

  {
    const { context, page, errors } = await newMobilePage(browser);
    await selectFile(page, {
      name: "photo.pdf",
      mimeType: "image/png",
      buffer: Buffer.from("not a pdf", "utf8"),
    });
    const alert = page.locator(".cv-error");
    await alert.waitFor({ state: "visible" });
    const text = (await alert.textContent()) ?? "";
    if (!text.includes("Bitte wähle eine PDF-Datei aus.") || !text.includes("Dateien-App")) {
      throw new Error(`invalid-file hint is not mobile-specific: ${text}`);
    }
    if (await page.locator(".cv-workflow-overlay").count()) {
      throw new Error("invalid-file must not start the workflow");
    }
    if (errors.length) throw new Error(`invalid-file: console errors ${errors.join(" | ")}`);
    results.push({ label: "invalid-image-hint", message: text.trim() });
    await context.close();
  }

  return results;
}

const vite = startVite();
let browser;
try {
  await waitForServer();
  browser = await playwright.chromium.launch({ headless: true });
  const results = await run(browser);
  console.log(JSON.stringify({ status: "PASS", results }, null, 2));
} finally {
  if (browser) await browser.close();
  try {
    process.kill(-vite.pid, "SIGTERM");
  } catch {
    /* server already exited */
  }
}
