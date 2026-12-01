// JM-MOBILE-RESPONSIVE-01 (G04) — Reproduktion + Regression für JM-24/25/29/30/40.
//
// Misst auf echten Routen und Viewports:
//   JM-24  Ankersprünge landen unter dem fixen/sticky mobilen Header
//   JM-25  „Nach oben"-Button überdeckt Bedienelemente; Menü-/Dialog-Schutz
//   JM-29  Horizontaler Overflow 320/360/390/430/768/1024/1440/1920
//   JM-30  Demo-Banner (Überdeckung des Headers, Touch-Fläche, Sichtbarkeit
//          für angemeldete Konten, Exit/Reload, keine Schreibrequests)
//   JM-40  Rohe i18n-Schlüssel und zu kleine Buttons auf Mobil
// Screenshots: docs/reports/assets/JM-MOBILE-RESPONSIVE-01/
//
// Simulierte Browser-Prüfung — KEINE echte Geräteabnahme.
//
// Run: npm run test:e2e:mobile-responsive-01

import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(repoRoot, "docs/reports/assets/JM-MOBILE-RESPONSIVE-01");
const port = 5270;
const base = `http://localhost:${port}`;
const DEMO_KEY = "mj-demo-mode-open";
const AUTHORITY = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const CLIENT_ID = "5hb3f6dj5ialg77jf4blur9g6g";
const USER_KEY = `oidc.user:${AUTHORITY}:${CLIENT_ID}`;
const future = Math.floor(Date.now() / 1000) + 3600;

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

async function waitForServer(timeoutMs = 45000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${base}/`);
      if (response.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  }
  throw new Error("Vite did not become ready");
}

async function openPage(browser, { width = 390, height = 844, demo = false, authed = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "de-DE" });
  await context.addInitScript(
    ({ userKey, expiresAt, demoFlag, demoEnabled, authedSession }) => {
      localStorage.setItem("mj-lang", "de");
      // Einmaliges Seeding pro Context: init scripts laufen bei JEDEM
      // Navigation — ohne Marker würde das Flag den Demo-Exit künstlich
      // überleben (der App-Exit entfernt es korrekt, danach setzt das
      // Init-Script es wieder).
      if (demoEnabled && !sessionStorage.getItem("mj-e2e-demo-seeded")) {
        localStorage.setItem(demoFlag, "true");
        sessionStorage.setItem("mj-e2e-demo-seeded", "1");
      }
      if (authedSession) {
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
              sub: "e2e-responsive-sub",
              email: "responsive@example.invalid",
              name: "Responsive E2E",
            },
            expires_at: expiresAt,
          })
        );
      }
    },
    {
      userKey: USER_KEY,
      expiresAt: future,
      demoFlag: DEMO_KEY,
      demoEnabled: demo,
      authedSession: authed,
    }
  );
  const page = await context.newPage();
  const consoleErrors = [];
  const writeRequests = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith("/api/_lib/")) return route.continue();
    const method = route.request().method().toUpperCase();
    if (method !== "GET" && method !== "HEAD") writeRequests.push(`${method} ${path}`);
    const json = (status, body) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/api/models") {
      return json(200, {
        models: [{ id: "mock-model", name: "Mock" }],
        defaultModel: "mock-model",
        recommendedModel: null,
        fallbackModel: null,
      });
    }
    if (path === "/api/jobs") {
      return json(200, { jobs: [], meta: { totalFiltered: 0, sources: {} } });
    }
    if (path === "/api/match") return json(200, { matches: [] });
    return json(404, { error: "not mocked", code: "not_mocked" });
  });
  return { context, page, consoleErrors, writeRequests };
}

const results = [];
const failures = [];

function record(label, ok, detail) {
  results.push({ scenario: label, ok, detail });
  if (!ok) failures.push(`${label}: ${detail}`);
}

async function capture(page, name, locator) {
  if (locator) {
    await locator.first().scrollIntoViewIfNeeded().catch(() => undefined);
    await page.waitForTimeout(250);
  }
  await page.screenshot({ path: resolve(evidenceDir, name), fullPage: false });
}

async function backToTopVisible(page) {
  return page.evaluate(() => {
    const b = document.querySelector(".back-to-top");
    if (!b) return false;
    const r = b.getBoundingClientRect();
    const cs = getComputedStyle(b);
    return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0;
  });
}

async function overflowOf(page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
}

const KEY_PATTERN =
  /\b(?:account|profileStatus|consentStatus|consent|privacyStorage|cvStorage|dashboard|nav|auth|tour|searchProfiles|manualProfiles|cvBuilder|applications|accountErasure|profile|footer|lang|letter|skills|search)\.[a-zA-Z][\w.]*\b/;

async function rawKeys(page) {
  const text = await page.locator("body").innerText();
  const match = text.match(KEY_PATTERN);
  return match ? match[0] : null;
}

// ---------------------------------------------------------------------------
// S1a — JM-24: Mini-Hamburger im Scrollzustand + globale Sprungmarken-Regel
// ---------------------------------------------------------------------------
async function scenarioHeaderReachability(browser) {
  const { context, page, consoleErrors } = await openPage(browser, { width: 390, height: 844 });
  try {
    await page.goto(`${base}/search`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 1000));
    await page.waitForTimeout(500);

    // (1) While the sticky header is hidden, a visible control to open the
    //     navigation must remain inside the viewport.
    const burger = await page.evaluate(() => {
      const el = document.querySelector(".burger");
      if (!el) return { missing: true };
      const r = el.getBoundingClientRect();
      return {
        missing: false,
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        inViewport: r.bottom > 0 && r.top < window.innerHeight && r.width >= 40 && r.height >= 40,
      };
    });
    if (burger.missing) {
      record("JM-24-mini-menu", false, "Burger-Button fehlt im Scrollzustand");
    } else if (!burger.inViewport) {
      await capture(page, "before-header-mini-menu.png");
      record(
        "JM-24-mini-menu",
        false,
        `kein sichtbares Menü-Element im Viewport (top=${burger.top}px, bottom=${burger.bottom}px)`
      );
    } else {
      // Funktionsnachweis: das Menü ist aus dem Scrollzustand heraus
      // direkt erreichbar (ohne vorheriges Aufwärtsscrollen).
      await page.getByRole("button", { name: "Menü öffnen" }).click();
      await page.getByRole("dialog", { name: "Hauptnavigation" }).waitFor({ timeout: 10000 });
      await page.getByRole("button", { name: "Menü schließen" }).click();
      await page.getByRole("dialog", { name: "Hauptnavigation" }).waitFor({ state: "detached" });
      await capture(page, "after-header-mini-menu.png");
      record("JM-24-mini-menu", true, `Menü im Viewport und bedienbar (top=${burger.top}px)`);
    }

    // (2) Globale Sprungmarken-Regel: ohne scroll-padding landen Sprünge unter
    //     dem sticky Header (die vorhandenen Einzel-Regeln decken nur einige
    //     Ziele ab; neue Ziele z. B. aus PR #92 haben keine).
    const padding = await page.evaluate(() =>
      getComputedStyle(document.documentElement).scrollPaddingTop
    );
    if (!padding || padding === "auto" || padding === "0px") {
      record(
        "JM-24-scroll-padding",
        false,
        `kein globales scroll-padding-top (computiert: ${padding || "auto"})`
      );
    } else {
      record("JM-24-scroll-padding", true, `scroll-padding-top=${padding}`);
    }
    assertConsole(consoleErrors, "JM-24-header");
  } catch (error) {
    record("JM-24-header", false, String(error));
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// S1 — JM-24: Ankersprung unter dem sticky mobilen Header
// ---------------------------------------------------------------------------
async function scenarioAnchorUnderHeader(browser) {
  const { context, page, consoleErrors } = await openPage(browser, { width: 390, height: 844 });
  try {
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    const link = page.locator('a[href="#lp2-how"]');
    await link.waitFor({ timeout: 15000 });
    await link.click();
    await page.waitForTimeout(900);
    // Kleiner Aufwärtsscroll: der Header blendet sich wieder ein und würde
    // ein zu hoch liegendes Sprungziel überdecken.
    await page.evaluate(() => window.scrollBy(0, -8));
    await page.waitForTimeout(450);

    const overlap = await page.evaluate(() => {
      const nav = document.querySelector(".navbar");
      const target = document.getElementById("lp2-how");
      if (!nav || !target) return { missing: true };
      const navRect = nav.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const hidden = nav.classList.contains("scrolled") || navRect.bottom <= 0;
      return {
        missing: false,
        hidden,
        navBottom: Math.round(navRect.bottom),
        targetTop: Math.round(targetRect.top),
        overlap: !hidden && targetRect.top < navRect.bottom - 4,
      };
    });

    if (overlap.missing) {
      record("JM-24-anchor", false, "Ankerziel oder Header nicht gefunden");
    } else if (overlap.overlap) {
      await capture(page, "before-anchor-under-header.png", page.locator("#lp2-how"));
      record(
        "JM-24-anchor",
        false,
        `Sprungziel liegt unter dem fixen Header (navBottom=${overlap.navBottom}px, targetTop=${overlap.targetTop}px)`
      );
    } else {
      record("JM-24-anchor", true, `keine Überdeckung (targetTop=${overlap.targetTop}px)`);
    }
    assertConsole(consoleErrors, "JM-24-anchor");
  } catch (error) {
    record("JM-24-anchor", false, String(error));
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// S2 — JM-25: „Nach oben"-Button überdeckt Bedienelemente
// ---------------------------------------------------------------------------
async function scenarioBackToTopOverlap(browser) {
  const { context, page, consoleErrors } = await openPage(browser, { width: 390, height: 844 });
  try {
    await page.goto(`${base}/datenschutz`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 640));
    await page.waitForTimeout(500);

    const report = await page.evaluate(() => {
      const btn = document.querySelector(".back-to-top");
      if (!btn) return { present: false };
      const r = btn.getBoundingClientRect();
      const candidates = Array.from(
        document.querySelectorAll("button, a[href], input, select, textarea, label, [role='button']")
      ).filter((el) => el !== btn && !btn.contains(el));
      const hits = candidates
        .map((el) => ({
          text: ((el.textContent || "") + " " + (el.getAttribute("aria-label") || ""))
            .trim()
            .slice(0, 60),
          rect: el.getBoundingClientRect(),
        }))
        .filter(
          (o) =>
            o.rect.width > 0 &&
            o.rect.height > 0 &&
            !(
              o.rect.right < r.left ||
              o.rect.left > r.right ||
              o.rect.bottom < r.top ||
              o.rect.top > r.bottom
            )
        )
        .map((o) => o.text);
      return {
        present: true,
        height: Math.round(r.height),
        width: Math.round(r.width),
        hits,
      };
    });

    if (!report.present) {
      record("JM-25-overlap", false, "back-to-top nicht sichtbar (Testvorbedingung nicht erfüllt)");
    } else if (report.hits.length > 0) {
      await capture(page, "before-back-to-top-overlap.png");
      record(
        "JM-25-overlap",
        false,
        `Nach-oben-Button überdeckt Bedienelement(e): ${report.hits.join(" | ")} (Breite ${report.width}px)`
      );
    } else {
      record("JM-25-overlap", true, `keine Überdeckung (Breite ${report.width}px, Höhe ${report.height}px)`);
    }
    assertConsole(consoleErrors, "JM-25-overlap");
  } catch (error) {
    record("JM-25-overlap", false, String(error));
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// S3 — JM-25: kein Nach-oben-Button bei geöffnetem Menü (Schutzregel)
// ---------------------------------------------------------------------------
async function scenarioBackToTopMenuGuard(browser) {
  const { context, page, consoleErrors } = await openPage(browser, {
    width: 390,
    height: 844,
    demo: true,
  });
  try {
    await page.goto(`${base}/profil`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.waitForTimeout(500);
    const before = await page.locator(".back-to-top").count();
    await page.getByRole("button", { name: "Menü öffnen" }).click();
    await page.getByRole("dialog", { name: "Hauptnavigation" }).waitFor({ timeout: 10000 });
    const during = await page.locator(".back-to-top").count();
    if (during !== 0) throw new Error(`back-to-top sichtbar bei geöffnetem Menü (${during})`);
    record("JM-25-menu-guard", true, `sichtbar vor dem Menü: ${before}, im Menü: 0`);
    assertConsole(consoleErrors, "JM-25-menu-guard");
  } catch (error) {
    record("JM-25-menu-guard", false, String(error));
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// S4 — JM-29: Overflow-Matrix über Breakpoints und Routen
// ---------------------------------------------------------------------------
async function scenarioResponsiveMatrix(browser) {
  const widths = [
    [320, 720],
    [360, 780],
    [390, 844],
    [430, 900],
    [768, 1024],
    [1024, 800],
    [1440, 900],
    [1920, 1080],
  ];
  const routes = ["/", "/search", "/profil?tab=settings", "/datenschutz", "/anmelden"];
  const overflowFailures = [];
  let checked = 0;

  for (const [width, height] of widths) {
    for (const route of routes) {
      const { context, page } = await openPage(browser, {
        width,
        height,
        demo: route.startsWith("/profil"),
      });
      try {
        await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
        await page.waitForTimeout(250);
        const overflow = await overflowOf(page);
        checked += 1;
        if (overflow > 1) {
          const name = `responsive-overflow-${width}-${route.replace(/[^a-z0-9]+/gi, "-")}.png`;
          await capture(page, name);
          overflowFailures.push(`${width}px ${route}: ${overflow}px`);
        }
      } finally {
        await context.close();
      }
    }
  }

  if (overflowFailures.length) {
    record("JM-29-responsive", false, overflowFailures.join(" | "));
  } else {
    record("JM-29-responsive", true, `${checked} Kombinationen ohne horizontalen Overflow`);
  }
}

// ---------------------------------------------------------------------------
// S4b — JM-25: kompakte Fläche ≤430px + Ausblendung bei offenem Dialog
// ---------------------------------------------------------------------------
async function scenarioBackToTopGuards(browser) {
  const { context, page, consoleErrors } = await openPage(browser, { width: 390, height: 844 });
  try {
    // (1) Kompakte Fläche auf Smartphones: Ziel ≤48px breit, ≥44px hoch
    //     (vorher Label-Pille mit ~116px Breite in der unteren Ecke).
    await page.goto(`${base}/search`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(500);
    const rect = await page.evaluate(() => {
      const b = document.querySelector(".back-to-top");
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), visible: r.width > 0 && r.height > 0 };
    });
    if (!rect || !rect.visible) {
      record("JM-25-compact", false, "back-to-top bei scrollY=1200 nicht sichtbar");
    } else if (rect.w > 48 || rect.h < 44) {
      await capture(page, "before-back-to-top-wide.png");
      record(
        "JM-25-compact",
        false,
        `Rückkehr-Button ${rect.w}×${rect.h}px (Ziel: ≤48 breit, ≥44 hoch)`
      );
    } else {
      await capture(page, "after-back-to-top-compact.png");
      record("JM-25-compact", true, `kompakte Fläche ${rect.w}×${rect.h}px`);
    }

    // (2) Offener Dialog (CV-Workflow über den Guest-Flow): der Button darf
    //     nicht hinter dem Overlay stehen. Reihenfolge: erst der Scroll zeigt
    //     ihn, dann öffnet der echte Dialog — ohne CSS-Guard bleibt er aus
    //     dem State sichtbar und steht dort im Weg.
    await page.goto(`${base}/search`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(500);
    const visibleBefore = await backToTopVisible(page);
    if (!visibleBefore) {
      record("JM-25-dialog-guard", false, "Vorbedingung: back-to-top bei scrollY=1200 nicht sichtbar");
    } else {
      await page.getByRole("tab", { name: "Lebenslauf hochladen" }).click();
      await page
        .locator('input[type="file"]')
        .setInputFiles(resolve(repoRoot, "tests/fixtures/cv/synthetic-cv.pdf"));
      const overlayOpen = await page
        .locator(".cv-workflow-overlay")
        .waitFor({ timeout: 20000 })
        .then(() => true)
        .catch(() => false);
      if (!overlayOpen) {
        record("JM-25-dialog-guard", false, "CV-Workflow-Overlay öffnete sich nach Dateiauswahl nicht");
      } else {
        await page.evaluate(() => window.scrollTo(0, 1200));
        await page.waitForTimeout(500);
        const visibleAfter = await backToTopVisible(page);
        if (visibleAfter) {
          await capture(page, "before-back-to-top-behind-dialog.png");
          record("JM-25-dialog-guard", false, "back-to-top sichtbar, während der CV-Dialog offen ist");
        } else {
          await capture(page, "after-back-to-top-dialog-guard.png");
          record("JM-25-dialog-guard", true, "back-to-top bei offenem Dialog ausgeblendet");
        }
      }
    }
    assertConsole(consoleErrors, "JM-25-guards");
  } catch (error) {
    record("JM-25-guards", false, String(error));
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// S5 — JM-30: Demo-Modus (Banner, Exit, Reload, Schreibschutz)
// ---------------------------------------------------------------------------
async function scenarioDemoBanner(browser) {
  const { context, page, consoleErrors, writeRequests } = await openPage(browser, {
    width: 390,
    height: 844,
    demo: true,
  });
  try {
    await page.goto(`${base}/profil`, { waitUntil: "networkidle" });
    const banner = page.locator(".demo-banner");
    await banner.waitFor({ timeout: 15000 });

    // (a) Überlappung mit den Header-Bedienelementen
    const headerHits = await page.evaluate(() => {
      const b = document.querySelector(".demo-banner");
      if (!b) return { present: false };
      const r = b.getBoundingClientRect();
      const targets = Array.from(
        document.querySelectorAll(
          ".navbar a, .navbar button, .navbar .lang-toggle, .navbar .burger"
        )
      );
      const hits = targets
        .map((el) => ({
          text: ((el.textContent || "") + " " + (el.getAttribute("aria-label") || ""))
            .trim()
            .slice(0, 40),
          rect: el.getBoundingClientRect(),
        }))
        .filter(
          (o) =>
            o.rect.width > 0 &&
            o.rect.height > 0 &&
            !(
              o.rect.right < r.left ||
              o.rect.left > r.right ||
              o.rect.bottom < r.top ||
              o.rect.top > r.bottom
            )
        )
        .map((o) => o.text);
      return { present: true, hits };
    });
    if (!headerHits.present) throw new Error("Demo-Banner nicht gefunden");
    if (headerHits.hits.length > 0) {
      await capture(page, "before-demo-banner-header-overlap.png");
      record(
        "JM-30-banner-header",
        false,
        `Demo-Banner überdeckt Header-Bedienelement(e): ${headerHits.hits.join(" | ")}`
      );
    } else {
      await capture(page, "after-demo-banner-no-header-overlap.png");
      record("JM-30-banner-header", true, "keine Überdeckung der Header-Bedienelemente");
    }

    // (b) Touch-Flächen der Banner-Buttons
    const buttonHeights = await page.evaluate(() => {
      const b = document.querySelector(".demo-banner");
      if (!b) return [];
      return Array.from(b.querySelectorAll("button")).map(
        (btn) => Math.round(btn.getBoundingClientRect().height)
      );
    });
    const small = buttonHeights.filter((h) => h < 44);
    if (small.length) {
      await capture(page, "before-demo-banner-touch.png");
      record(
        "JM-30-banner-touch",
        false,
        `Demo-Buttons unter 44px: ${buttonHeights.join("/")}px`
      );
    } else {
      await capture(page, "after-demo-banner-touch.png");
      record("JM-30-banner-touch", true, `Buttons ≥44px: ${buttonHeights.join("/")}px`);
    }

    // (d) Exit
    await page.getByRole("button", { name: "Demo-Hinweis schließen" }).click();
    await page.waitForURL(/\/$/, { timeout: 15000 });
    const flagAfterExit = await page.evaluate(
      (key) => localStorage.getItem(key) === "true",
      DEMO_KEY
    );
    record("JM-30-demo-exit", !flagAfterExit, flagAfterExit ? "Flag nach Exit noch gesetzt" : "Exit entfernt das Flag und landet auf /");

    // (f) keine Schreibrequests während des Demo-Besuchs
    record(
      "JM-30-no-writes",
      writeRequests.length === 0,
      writeRequests.length ? `Schreibrequests: ${writeRequests.join(", ")}` : "keine Schreibrequests"
    );
    assertConsole(consoleErrors, "JM-30-demo");
  } catch (error) {
    record("JM-30-demo", false, String(error));
  } finally {
    await context.close();
  }
}

async function scenarioDemoReloadPersists(browser) {
  const { context, page } = await openPage(browser, { width: 390, height: 844, demo: true });
  try {
    await page.goto(`${base}/profil`, { waitUntil: "networkidle" });
    await page.locator(".demo-banner").waitFor({ timeout: 15000 });
    await page.reload({ waitUntil: "networkidle" });
    const stillThere = await page.locator(".demo-banner").count();
    record(
      "JM-30-demo-reload",
      stillThere === 1,
      stillThere === 1 ? "Demo-Modus überlebt Reload" : "Banner nach Reload verschwunden"
    );
  } catch (error) {
    record("JM-30-demo-reload", false, String(error));
  } finally {
    await context.close();
  }
}

async function scenarioAuthedShowsDemoBanner(browser) {
  // Ein angemeldetes Konto darf keinen Demo-Banner sehen (auch wenn ein
  // verbliebenes Demo-Flag im Speicher liegt).
  const { context, page } = await openPage(browser, {
    width: 390,
    height: 844,
    demo: true,
    authed: true,
  });
  try {
    await page.goto(`${base}/profil`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    const count = await page.locator(".demo-banner").count();
    if (count > 0) {
      await capture(page, "before-authed-demo-banner.png");
      record(
        "JM-30-banner-authed",
        false,
        "Demo-Banner wird für ein angemeldetes Konto angezeigt"
      );
    } else {
      await capture(page, "after-authed-no-demo-banner.png");
      record("JM-30-banner-authed", true, "kein Demo-Banner für angemeldete Konten");
    }
  } catch (error) {
    record("JM-30-banner-authed", false, String(error));
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// S6 — JM-40: rohe i18n-Schlüssel und Touch-Größen auf Mobil
// ---------------------------------------------------------------------------
async function scenarioUxConsistency(browser) {
  const routes = ["/", "/search", "/profil?tab=settings", "/anmelden"];
  const problems = [];
  for (const route of routes) {
    const { context, page } = await openPage(browser, {
      width: 390,
      height: 844,
      demo: route.startsWith("/profil"),
    });
    try {
      await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
      await page.waitForTimeout(250);

      const key = await rawKeys(page);
      if (key) problems.push(`${route}: roher i18n-Schlüssel „${key}"`);

      const small = await page.evaluate(() => {
        const selectors = ".btn-ghost, .aurora-btn, .letter-btn, .burger, .back-to-top";
        return Array.from(document.querySelectorAll(selectors))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.height < 40;
          })
          .map(
            (el) =>
              `${el.className.split(" ")[0]}:${Math.round(el.getBoundingClientRect().height)}px:${
                String(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)
              }`
          );
      });
      if (small.length) problems.push(`${route}: Buttons <40px → ${small.join(", ")}`);
    } finally {
      await context.close();
    }
  }
  if (problems.length) record("JM-40-ux", false, problems.join(" | "));
  else record("JM-40-ux", true, "keine rohen Schlüssel, Buttons ≥40px auf Mobil");
}

function assertConsole(consoleErrors, label) {
  const relevant = consoleErrors.filter((text) => !text.includes("Failed to load resource"));
  if (relevant.length) record(`${label}-console`, false, relevant.join(" | "));
}

// ---------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------
await mkdir(evidenceDir, { recursive: true });
const vite = startVite();
let browser;
try {
  await waitForServer();
  // Browser-Matrix: PW_BROWSER=chromium|firefox|webkit (Standard chromium).
  const browserName = (process.env.PW_BROWSER || "chromium").toLowerCase();
  if (!["chromium", "firefox", "webkit"].includes(browserName)) {
    throw new Error(`Unbekannter PW_BROWSER: ${browserName}`);
  }
  browser = await playwright[browserName].launch({ headless: true });
  console.log(`[browser] ${browserName}`);
  await scenarioHeaderReachability(browser);
  await scenarioAnchorUnderHeader(browser);
  await scenarioBackToTopOverlap(browser);
  await scenarioBackToTopGuards(browser);
  await scenarioBackToTopMenuGuard(browser);
  await scenarioDemoBanner(browser);
  await scenarioDemoReloadPersists(browser);
  await scenarioAuthedShowsDemoBanner(browser);
  await scenarioUxConsistency(browser);
  await scenarioResponsiveMatrix(browser);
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
