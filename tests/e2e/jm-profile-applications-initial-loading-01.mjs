// MAYS-JOBSEARCH PATCH 2.17.3 — Compact Career Summary initial loading E2E.
// Local synthetic browser acceptance across 1440/768/390/320 and DE/EN.
// All /api/** responses are mocked; no real RIS/Cognito/provider/network calls.
//
// Run: node tests/e2e/jm-profile-applications-initial-loading-01.mjs

import { spawn } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import playwright from "playwright";

const port = 5279;
const base = `http://localhost:${port}`;
const AUTHORITY = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const CLIENT_ID = "5hb3f6dj5ialg77jf4blur9g6g";
const USER_KEY = `oidc.user:${AUTHORITY}:${CLIENT_ID}`;
const future = Math.floor(Date.now() / 1000) + 3600;
const widths = [1440, 768, 390, 320];
const langs = ["de", "en"];
const modes = ["empty", "data"];

const models = {
  models: [{ id: "mock-model", name: "Mock Model" }],
  defaultModel: "mock-model",
  recommendedModel: null,
  fallbackModel: null,
};

function appFixture(id, status) {
  const now = "2026-12-01T10:00:00.000Z";
  return {
    schemaVersion: 1,
    applicationId: id,
    ownerId: "synthetic-initial-loading-user",
    job: {
      jobId: `manual:${id}`,
      title: `Synthetic Role ${id}`,
      companyName: "Synthetic QA Company",
      location: ["Berlin"],
      source: ["manual"],
      originalUrl: "",
      jobOrigin: "manual",
    },
    documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
    status,
    statusHistory: [{ at: now, from: null, to: status }],
    history: [],
    version: 1,
    createdAt: now,
    updatedAt: now,
    applicationChannel: "manual",
    applicationDate: "2026-12-01T00:00:00.000Z",
    notes: "",
    salary: { expectation: null, offer: null },
  };
}

function startVite() {
  return spawn("npm", ["run", "dev", "--", "--port", String(port), "--strictPort"], {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
    env: {
      ...process.env,
      VITE_RIS_APPLICATION_STORAGE_ENABLED: "true",
      VITE_RIS_CV_STORAGE_ENABLED: "false",
      VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED: "false",
      VITE_RIS_CONSENT_UI_ENABLED: "false",
    },
  });
}

async function waitForServer(timeoutMs = 40000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      if ((await fetch(`${base}/profil`)).ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  throw new Error("Vite did not become ready");
}

async function installRoutes(page, mode, lang) {
  const consentBody = {
    consent: {
      purpose: "application-storage",
      status: "GRANTED",
      noticeVersion: "1.0",
      grantedAt: "2026-12-01T09:00:00.000Z",
      withdrawnAt: null,
      version: 1,
      specialCategoriesConsent: false,
      specialCategories: [],
      externalTextVersion: null,
      externalTextSha256: null,
    },
    noticeVersion: "1.0",
    noticeState: "ACTIVE",
    noticeApproved: true,
    acceptedForNewGrant: true,
    grantAllowed: true,
  };
  const items = mode === "data"
    ? [appFixture("synthetic-1", "draft"), appFixture("synthetic-2", "submitted"), appFixture("synthetic-3", "interview")]
    : [];
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith("/api/_lib/")) return route.continue();
    const json = (status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/api/models") return json(200, models);
    if (path === "/api/ris/cvs") return json(200, { items: [] });
    if (path === "/api/ris/cv-consents") return json(200, { consent: { status: "NOT_GRANTED" } });
    if (path === "/api/ris/search-profile-consents") return json(200, { consent: { status: "GRANTED" } });
    if (path === "/api/ris/search-profiles") return json(200, []);
    if (path === "/api/ris/consents") {
      await new Promise((resolveWait) => setTimeout(resolveWait, 650));
      return json(200, consentBody);
    }
    if (path === "/api/ris/applications") {
      await new Promise((resolveWait) => setTimeout(resolveWait, 650));
      if (route.request().method() === "GET") return json(200, { items, nextCursor: null });
      return json(405, { error: "read-only browser acceptance" });
    }
    return json(404, { error: "not mocked", code: "not_mocked" });
  });
  return { mode, lang };
}

async function runCase(browser, { width, height, lang, mode }) {
  const context = await browser.newContext({ viewport: { width, height }, locale: lang === "de" ? "de-DE" : "en-US" });
  await context.addInitScript(
    ({ userKey, expiresAt, language }) => {
      localStorage.setItem("mj-lang", language);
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
            sub: "e2e-initial-loading-sub",
            email: "initial-loading@example.invalid",
            name: "Initial Loading E2E",
          },
          expires_at: expiresAt,
        }),
      );
      window.__summaryPhases = [];
      const record = () => {
        const card = document.querySelector(".career-summary-card");
        if (!card) return;
        const phase = card.getAttribute("data-phase");
        const counts = Array.from(card.querySelectorAll(".career-summary-card__count"));
        const hasCounts = counts.length > 0;
        const hasZero = counts.some((cell) => cell.textContent === "0");
        const last = window.__summaryPhases[window.__summaryPhases.length - 1];
        if (!last || last.phase !== phase || last.hasCounts !== hasCounts || last.hasZero !== hasZero) {
          window.__summaryPhases.push({ phase, hasCounts, hasZero, at: Date.now() });
        }
      };
      const startObserver = () => {
        if (!document.documentElement) return;
        new MutationObserver(record).observe(document.documentElement, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ["data-phase", "data-state", "aria-busy"],
        });
        record();
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startObserver, { once: true });
      else startObserver();
    },
    { userKey: USER_KEY, expiresAt: future, language: lang },
  );
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  await installRoutes(page, mode, lang);

  await page.goto(`${base}/profil`, { waitUntil: "domcontentloaded" });
  await page.locator(".career-summary-card").waitFor({ state: "attached", timeout: 15000 });
  const initial = await page.evaluate(() => {
    const card = document.querySelector(".career-summary-card");
    return {
      phase: card?.getAttribute("data-phase"),
      state: card?.getAttribute("data-state"),
      busy: card?.getAttribute("aria-busy"),
      counts: card?.querySelectorAll(".career-summary-card__count").length ?? 0,
      emptyText: card?.textContent?.includes("Noch keine Bewerbungen vorhanden.") || false,
      hasHeader: Boolean(card?.querySelector(".career-summary-card__head")),
    };
  });
  if (!["uninitialized", "initial-loading"].includes(initial.phase)) {
    throw new Error(`expected initial loading phase, got ${JSON.stringify(initial)}`);
  }
  if (initial.counts !== 0 || initial.emptyText) throw new Error(`false 0/empty during initial loading: ${JSON.stringify(initial)}`);
  if (initial.busy !== "true") throw new Error(`aria-busy must be true during initialization: ${JSON.stringify(initial)}`);
  if (!initial.hasHeader) throw new Error("stable card header missing during initialization");

  const finalPhase = mode === "data" ? "loaded-with-data" : "loaded-empty";
  await page.locator(`.career-summary-card[data-phase="${finalPhase}"]`).waitFor({ state: "attached", timeout: 15000 });
  const final = await page.evaluate(({ finalPhase, lang }) => {
    const card = document.querySelector(".career-summary-card");
    const expectedHeading = lang === "de" ? "Meine Bewerbungen" : "My applications";
    const expectedEmpty = lang === "de" ? "Noch keine Bewerbungen vorhanden." : "No applications yet.";
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    return {
      phase: card?.getAttribute("data-phase"),
      state: card?.getAttribute("data-state"),
      busy: card?.getAttribute("aria-busy"),
      counts: Array.from(card?.querySelectorAll(".career-summary-card__count") ?? []).map((cell) => cell.textContent),
      heading: card?.querySelector("h2")?.textContent ?? "",
      text: card?.textContent ?? "",
      overflow,
      phases: window.__summaryPhases,
      expectedHeading,
      expectedEmpty,
      finalPhase,
    };
  }, { finalPhase, lang });

  if (final.phase !== finalPhase) throw new Error(`final phase mismatch: ${JSON.stringify(final)}`);
  if (final.busy !== "false") throw new Error(`aria-busy must be false after load: ${JSON.stringify(final)}`);
  if (final.heading !== final.expectedHeading) throw new Error(`heading mismatch: ${final.heading}`);
  if (final.overflow > 0) throw new Error(`horizontal overflow ${final.overflow}px`);
  if (mode === "data") {
    if (final.counts.length !== 7) throw new Error(`expected 7 status rows, got ${JSON.stringify(final.counts)}`);
    if (final.counts.reduce((sum, value) => sum + Number(value), 0) !== 3) throw new Error(`expected total 3: ${JSON.stringify(final.counts)}`);
    if (final.phases.some((entry) => entry.phase === "loaded-empty")) throw new Error(`data mode flashed loaded-empty: ${JSON.stringify(final.phases)}`);
  } else {
    if (final.counts.length !== 7 || !final.counts.every((value) => value === "0")) throw new Error(`empty mode counts invalid: ${JSON.stringify(final.counts)}`);
    if (!final.text.includes(final.expectedEmpty)) throw new Error(`empty copy missing: ${final.expectedEmpty}`);
  }
  const beforeLoaded = final.phases.slice(0, final.phases.findIndex((entry) => entry.phase === finalPhase));
  if (beforeLoaded.some((entry) => entry.hasCounts || entry.hasZero)) {
    throw new Error(`counts/0 appeared before final loaded phase: ${JSON.stringify(final.phases)}`);
  }
  const relevantErrors = errors.filter((text) => !text.includes("Failed to load resource"));
  if (relevantErrors.length) throw new Error(`console/page errors: ${relevantErrors.join(" | ")}`);
  await context.close();
  return {
    width,
    height,
    lang,
    mode,
    finalPhase,
    phases: final.phases.map((entry) => entry.phase),
    counts: final.counts,
  };
}

async function main() {
  // CodeQL js/insecure-temporary-file: always create a unique private temp dir.
  const evidenceDir = await mkdtemp(join(tmpdir(), "jm-2173-p1-browser-"));
  const server = startVite();
  let browser;
  const results = [];
  try {
    await waitForServer();
    browser = await playwright.chromium.launch({ headless: true });
    for (const width of widths) {
      for (const lang of langs) {
        for (const mode of modes) {
          const result = await runCase(browser, {
            width,
            height: width <= 430 ? 844 : 1000,
            lang,
            mode,
          });
          results.push(result);
          console.log(`PASS ${width}/${lang}/${mode}: ${result.phases.join(" → ")}`);
        }
      }
    }
    await writeFile(join(evidenceDir, "results.json"), JSON.stringify({ results }, null, 2));
    console.log(`evidenceDir=${evidenceDir}`);
    console.log(`PASS ${results.length}/${results.length} P1 browser acceptance cases`);
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      server.kill("SIGTERM");
    }
  }
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exitCode = 1;
});
