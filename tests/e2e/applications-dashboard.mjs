import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { isAppModuleRequest } from "./_helpers/api-module-mock.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const evidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-MANAGEMENT-02");
const editEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-MANAGEMENT-UX-04A");
const ux04bEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-MANAGEMENT-UX-04B");
const ux04cEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-MANAGEMENT-UX-04C");
const ux04dEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-MANAGEMENT-UX-04D");
const ux05aEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-MANAGEMENT-UX-05A");
const ux05bEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-MANAGEMENT-UX-05B");
const ux05cEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-MANAGEMENT-UX-05C");
const letterRevisionEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-LETTER-REVISION-01A");
const letterImprovementEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-LETTER-REVISION-01B");
const letterOptionsEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-LETTER-OPTIONS-01");
const letterNavEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-LETTER-NAV-02");
const letterDiffEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-LETTER-REVISION-01C");
const letterAdoptionEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-APPLICATION-LETTER-REVISION-01D");
const profileHandoffEvidenceDir = resolve(repoRoot, "docs/reports/assets/JM-COVER-LETTER-PROFILE-HANDOFF-01");
const improvedLetter = `AI IMPROVED PROPOSAL\n\n${"Ich bringe relevante Erfahrung und klare Kommunikation mit. ".repeat(12)}\nAI END`;
const longLetter = [
  "Sehr geehrte Damen und Herren,",
  "vielen Dank für Ihre Einladung. " + "Ich freue mich sehr über die Möglichkeit, das Team kennenzulernen. ".repeat(18),
  "Mit freundlichen Grüßen",
  "MIT-FREUNDLICHEN-GRUESSEN",
].join("\n\n");
const followUpDate = (() => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
})();
const port = 5203;
const base = `http://localhost:${port}`;
const AUTHORITY = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const CLIENT_ID = "5hb3f6dj5ialg77jf4blur9g6g";
const USER_KEY = `oidc.user:${AUTHORITY}:${CLIENT_ID}`;
const future = Math.floor(Date.now() / 1000) + 3600;

const job = {
  slug: "aa-10001-1002716922-S",
  title: "Senior Fullstack Developer (w/m/d)",
  company_name: "Siemens AG",
  location: ["Frankfurt am Main"],
  remote: false,
  tags: ["Python", "Angular", "AWS"],
  url: "https://www.arbeitsagentur.de/jobsuche/suche?id=10001-1002716922-S",
  source: ["arbeitsagentur"],
};
const jobs = { jobs: [job], meta: { totalFiltered: 1, sources: { arbeitsagentur: 1 } } };
const matches = {
  matches: [{ score: 91, why: "Strong fullstack and cloud fit.", prepare: "Ask about the team.", job }],
  meta: { evaluated: 1 },
};
const models = {
  models: [{ id: "mock-model", name: "Mock Model" }],
  defaultModel: "mock-model",
  recommendedModel: "mock-model",
  fallbackModel: null,
};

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

async function preparePage(browser, viewport) {
  const context = await browser.newContext({ viewport, locale: "de-DE" });
  await context.addInitScript(
    ({ key, future, userKey }) => {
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
          profile: { sub: "e2e-user", email: "e2e@example.invalid", name: "E2E User" },
          expires_at: future,
        })
      );
      void key;
    },
    { key: USER_KEY, future, userKey: USER_KEY }
  );
  const page = await context.newPage();
  const consoleErrors = [];
  const coverLetterBodies = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  await page.route("**/api/**", async (route) => {
      // JM-41/JM-MAINTENANCE-01: App-Modul unter /api/_lib/ nicht abfangen
      if (isAppModuleRequest(route.request().url())) return route.continue();
    const url = new URL(route.request().url());
    if (url.pathname === "/api/models") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(models) });
    if (url.pathname === "/api/jobs") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(jobs) });
    if (url.pathname === "/api/job-details") return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not needed", code: "not_mocked" }) });
    if (url.pathname === "/api/profile") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ skills: ["AWS"], experienceLevel: "Senior", targetRoles: ["Fullstack Developer"], location: "Frankfurt" }) });
    if (url.pathname === "/api/match") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(matches) });
    if (url.pathname === "/api/cover-letter") {
      const body = route.request().postDataJSON();
      coverLetterBodies.push(body);
      const letter = body?.operation === "revise" ? improvedLetter : longLetter;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ letter }) });
    }
    return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not mocked" }) });
  });
  return { context, page, consoleErrors, coverLetterBodies };
}

async function assertNoNavOverlap(page) {
  const overlaps = await page.evaluate(() => {
    const nav = document.querySelector(".navbar");
    if (!nav) return [];
    const navRect = nav.getBoundingClientRect();
    if (navRect.bottom <= 0 || navRect.top >= window.innerHeight) return [];
    // JM-41-Nachlauf/JM-MAINTENANCE-01: positionsbewusste Prüfung.
    // Auf der Startseite (scrollY=0) gilt das Fluss-Invariant: Inhalt beginnt
    // unter der Navbar — jede Überlagerung ist ein echter Layoutfehler.
    // Oberhalb der Startseite ist die Navbar ein Richtungs-Sticky: nach einem
    // Aufwärtsscrollen darf sie sichtbar über Inhalt liegen; die Erreichbarkeit
    // der Controls ist über den Richtungs-Vertrag geprüft (nach Abwärtsscrollen
    // ist die Nav weg und nichts überlagert — s. WhileScrolling unten).
    if (window.scrollY > 0) return [];
    return Array.from(
      document.querySelectorAll(
        ".applications-section input, .applications-section select, .applications-section textarea, .applications-section button, .applications-section a"
      )
    )
      .map((element) => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ rect }) =>
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > navRect.top &&
        rect.top < navRect.bottom
      )
      .map(({ element }) => element.getAttribute("aria-label") || element.textContent?.trim().slice(0, 60));
  });
  if (overlaps.length) throw new Error(`Navigation overlaps application controls: ${overlaps.join(" | ")}`);
}

async function waitForNavRectState(page, hidden) {
  // Warte bis die Hide/Reveal-Transition (top 0.22s) durchgelaufen ist —
  // feste Warten unter 220ms erfassten die Nav mitten in der Bewegung und
  // erzeugten falsche Überlagerungs-Fundstellen.
  await page
    .waitForFunction(
      (wantHidden) => {
        const nav = document.querySelector(".navbar");
        if (!nav) return true;
        const rect = nav.getBoundingClientRect();
        return wantHidden ? rect.bottom <= 0 : rect.top >= 0 && rect.bottom > 0;
      },
      hidden,
      { timeout: 1000 }
    )
    .catch(() => undefined);
}

async function assertNoNavOverlapWhileScrolling(page) {
  // JM-41-Nachlauf/JM-MAINTENANCE-01: die alte Form „keine Überlagerung bei
  // willkürlichen Fest-Sprüngen" setzte die vormals relative Navbar voraus.
  // Seit dem Richtungs-aware-Sticky-Scroll (JM-NAV-SCROLL-UX-02) erscheint
  // die Leiste beim Aufwärtsscrollen über dem Inhalt — das ist Verhalten,
  // kein Defekt. Funktional geprüft wird jetzt der echte Vertrag:
  //   1) abwärts scrollen  -> Nav ist ausgeblendet, Controls unverdeckt,
  //   2) aufwärts scrollen -> Nav wird wieder eingeblendet (Reveal),
  //   3) erneut abwärts    -> Nav verschwindet, Controls wieder erreichbar.
  const navHidden = () =>
    page.evaluate(() => document.querySelector(".navbar")?.classList.contains("scrolled") ?? false);
  const originalY = await page.evaluate(() => window.scrollY);
  const height = await page.evaluate(() => document.body.scrollHeight);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(80);
  const steps = [300, 700, 1200, Math.max(0, height - 900)]
    .filter((y, index, all) => y > 0 && all.indexOf(y) === index)
    .sort((a, b) => a - b);
  let previous = 0;
  for (const y of steps) {
    if (y <= previous) continue;
    await page.evaluate((nextY) => window.scrollTo(0, nextY), y);
    previous = y;
    await page.waitForTimeout(60);
    await waitForNavRectState(page, true);
    if (await navHidden()) {
      await assertNoNavOverlap(page); // Nav außerhalb des Viewports -> Early-Return, kein Fehlschlag
    } else {
      throw new Error(`navbar must hide while scrolling down (scrollY=${y})`);
    }
  }

  // Reveal bei Aufwärtssprung — Nav sichtbar, Inhalt darunter ist erlaubt.
  // Taktung: dem rAF-coalesceden Scroll-Update Zeit geben, JEDE Position zu
  // verarbeiten — sonst liest der Netto-Delta zweier Sprünge in ein Frame die
  // falsche Richtung (Reproduce: 700 -> 1156 -> 756 ergab +56 und blieb im
  // Hide-Zweig). Kein Maskieren: die Assertions danach bleiben unverändert.
  await page.evaluate(() => window.scrollBy(0, -400));
  await page.waitForTimeout(60);
  await waitForNavRectState(page, false);
  if (!(await page.evaluate(() => {
    const nav = document.querySelector(".navbar");
    return Boolean(nav) && !nav.classList.contains("scrolled");
  }))) {
    throw new Error("navbar must reveal on upward scroll");
  }

  // Nach dem Reveal wieder abwärts: Nav weg, Controls unverdeckt erreichbar.
  await page.evaluate(() => window.scrollBy(0, 400));
  await page.waitForTimeout(60);
  await waitForNavRectState(page, true);
  if (!(await navHidden())) throw new Error("navbar must hide again after scrolling down");
  await assertNoNavOverlap(page);

  await page.evaluate((nextY) => window.scrollTo(0, nextY), originalY);
  await page.waitForTimeout(80);
}

async function checkImprovementResponsive(page, originalViewport) {
  for (const width of [1024, 768, 430, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator(".applications-letter-improvement").scrollIntoViewIfNeeded();
    await page.waitForTimeout(80);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    if (overflow) throw new Error(`AI improvement overflow at ${width}px`);
  }
  await page.setViewportSize(originalViewport);
  await page.waitForTimeout(80);
}

async function checkComparisonResponsive(page, originalViewport) {
  for (const width of [1024, 768, 430, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator(".applications-letter-comparison").scrollIntoViewIfNeeded();
    await page.waitForTimeout(80);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    if (overflow) throw new Error(`Letter comparison overflow at ${width}px`);
  }
  await page.setViewportSize(originalViewport);
  await page.waitForTimeout(80);
}

async function checkResponsiveLayouts(page, originalViewport) {
  for (const width of [1024, 768, 430, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(100);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    if (overflow) throw new Error(`Horizontal overflow at ${width}px`);
    await page.getByRole("tab", { name: "Kommunikation" }).click();
    await page.getByRole("tabpanel", { name: "Kommunikation" }).waitFor();
    await page.getByRole("tab", { name: "Übersicht" }).click();
    await page.getByRole("tabpanel", { name: "Übersicht" }).waitFor();
    await assertNoNavOverlap(page);
  }
  await page.setViewportSize(originalViewport);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
}

async function runViewport(browser, name, viewport) {
  const { context, page, consoleErrors, coverLetterBodies } = await preparePage(browser, viewport);
  await page.goto(`${base}/search`, { waitUntil: "networkidle" });
  await page.fill("#skills", "AWS Fullstack");
  await page.click("#find-btn");
  await page.waitForSelector("#match-btn");
  await page.click("#match-btn");
  await page.waitForSelector(".match-card");

  await page.locator(".match-card .letter-btn").first().click();
  await page.waitForSelector('[role="dialog"]');
  await page.getByLabel("Weitere Informationen zur Stellenanzeige einfügen").fill(
    "Position als Senior Fullstack Developer bei Siemens AG in Frankfurt. Python, Angular und AWS."
  );
  await page.getByRole("button", { name: "Beschreibung prüfen" }).click();
  await page.waitForSelector("text=Plausibel");
  await page.getByRole("button", { name: "Anschreiben generieren" }).click();
  await page.waitForFunction(() => {
    const editor = document.querySelector('textarea[aria-label="Bearbeitbares Anschreiben"]');
    return editor instanceof HTMLTextAreaElement && editor.value.length > 0;
  });
  await page.screenshot({ path: resolve(ux05cEvidenceDir, `${name}-letter-dialog.png`), fullPage: false });
  await page.getByRole("button", { name: "Als Bewerbungsentwurf übernehmen" }).click();
  await page.getByRole("heading", { name: "Dein Bewerbungsentwurf ist bereit." }).waitFor();
  await page.getByRole("heading", { name: "Dein Bewerbungsentwurf ist bereit." }).scrollIntoViewIfNeeded();
  await mkdir(profileHandoffEvidenceDir, { recursive: true });
  await page.screenshot({ path: resolve(profileHandoffEvidenceDir, `${name}-adoption-ready.png`), fullPage: false });
  await page.getByRole("button", { name: "Meine Bewerbungen öffnen" }).click();
  await page.waitForFunction(
    () =>
      window.location.pathname === "/profil" &&
      new URLSearchParams(window.location.search).get("tab") === "applications"
  );
  await page.waitForSelector(".applications-section");
  await page.getByText("Diese Bewerbungen sind derzeit nur in der aktuellen Sitzung verfügbar").waitFor();
  await page.getByText("Senior Fullstack Developer (w/m/d)").first().waitFor();
  await page.getByText("Siemens AG").first().waitFor();
  await page.locator(".applications-detail").getByText("Entwurf").first().waitFor();
  await page.getByRole("link", { name: "Originalanzeige öffnen" }).waitFor();
  await page.locator(".applications-section").scrollIntoViewIfNeeded();
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(ux04bEvidenceDir, { recursive: true });
  await mkdir(ux05cEvidenceDir, { recursive: true });
  await page.screenshot({ path: resolve(evidenceDir, `${name}-overview.png`), fullPage: false });
  await page.screenshot({ path: resolve(ux04bEvidenceDir, `${name}-overview.png`), fullPage: false });
  await mkdir(ux05aEvidenceDir, { recursive: true });
  await page.screenshot({ path: resolve(ux05aEvidenceDir, `${name}-cockpit.png`), fullPage: false });
  await page.screenshot({ path: resolve(ux05cEvidenceDir, `${name}-cockpit.png`), fullPage: false });
  await mkdir(ux05bEvidenceDir, { recursive: true });
  await page.locator(".applications-list").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(ux05bEvidenceDir, `${name}-cards.png`), fullPage: false });
  await page.screenshot({ path: resolve(ux05cEvidenceDir, `${name}-cards.png`), fullPage: false });
  await page.locator(".applications-detail").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(ux05bEvidenceDir, `${name}-selected.png`), fullPage: false });
  await page.screenshot({ path: resolve(ux05cEvidenceDir, `${name}-details.png`), fullPage: false });
  await page.getByRole("button", { name: "Entwürfe" }).click();
  await page.getByRole("button", { name: "Entwürfe" }).evaluate((element) => {
    if (element.getAttribute("aria-pressed") !== "true") throw new Error("Quick filter not active");
  });
  await page.screenshot({ path: resolve(ux05aEvidenceDir, `${name}-filter.png`), fullPage: false });
  await page.getByRole("button", { name: "Alle" }).click();
  await assertNoNavOverlap(page);
  await assertNoNavOverlapWhileScrolling(page);
  if (name === "desktop-1440") await checkResponsiveLayouts(page, viewport);

  // UX-04C: four ARIA tabs, real interaction and screenshots.
  await mkdir(ux04cEvidenceDir, { recursive: true });
  await page.screenshot({ path: resolve(ux04cEvidenceDir, `${name}-overview.png`), fullPage: false });
  for (const [tab, slug, heading] of [
    ["Kommunikation", "communication", "Rückmeldungen"],
    ["Dokumente", "documents", "Dokumente"],
    ["Verlauf", "history", "Bewerbungsverlauf"],
  ]) {
    await page.getByRole("tab", { name: tab }).click();
    await page.getByRole("tab", { name: tab }).evaluate((element) => {
      if (element.getAttribute("aria-selected") !== "true") throw new Error(`${tab} not selected`);
    });
    await page.getByRole("tabpanel", { name: tab }).waitFor();
    await page.getByRole("heading", { name: heading, exact: true }).waitFor();
    await page.getByRole("tabpanel", { name: tab }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
    await assertNoNavOverlap(page);
    await page.screenshot({ path: resolve(ux04cEvidenceDir, `${name}-${slug}.png`), fullPage: false });
    if (tab === "Dokumente") {
      await page.screenshot({ path: resolve(ux05cEvidenceDir, `${name}-documents.png`), fullPage: false });
    }
  }
  await page.getByRole("tab", { name: "Übersicht" }).click();
  await page.getByRole("tabpanel", { name: "Übersicht" }).waitFor();

  // UX-04A: edit and persist all previously read-only application details.
  await page.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }).click();
  await page.getByRole("form", { name: "Bewerbungsdaten bearbeiten" }).waitFor();
  await page.getByLabel("Bewerbungsweg").selectOption("email");
  await page.getByLabel("Bewerbungsdatum").fill("2026-10-20");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("E2E Kontakt");
  await page.getByRole("textbox", { name: "E-Mail", exact: true }).fill("e2e.kontakt@example.invalid");
  await page.getByRole("textbox", { name: "Telefon", exact: true }).fill("+49 30 123456");
  await page.getByLabel("Persönliche Notizen", { exact: true }).fill("E2E edit note");
  await page.getByRole("spinbutton", { name: "Gehaltsvorstellung Betrag", exact: true }).fill("80000");
  await page.getByRole("spinbutton", { name: "Angebotenes Gehalt Betrag", exact: true }).fill("75000");
  await page.locator(".applications-edit").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await mkdir(editEvidenceDir, { recursive: true });
  await page.screenshot({ path: resolve(editEvidenceDir, `${name}-edit.png`), fullPage: false });
  await page.screenshot({ path: resolve(ux04bEvidenceDir, `${name}-edit.png`), fullPage: false });
  await assertNoNavOverlap(page);
  await page.getByRole("button", { name: "Änderungen speichern" }).click();
  await page.getByText("E2E edit note").waitFor();
  await page.getByText("E2E Kontakt").waitFor();
  await page.locator(".applications-detail").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(editEvidenceDir, `${name}-updated.png`), fullPage: false });
  await page.screenshot({ path: resolve(ux04bEvidenceDir, `${name}-details.png`), fullPage: false });
  await assertNoNavOverlap(page);

  // UX-04D: create a synthetic follow-up and verify the summary/list badge.
  await mkdir(ux04dEvidenceDir, { recursive: true });
  await page.getByRole("tab", { name: "Kommunikation" }).click();
  await page.getByLabel("Wiedervorlagedatum").fill(followUpDate);
  await page.getByLabel("Grund / geplante Aktion").fill("E2E Nachfassen");
  await page.getByRole("button", { name: "Wiedervorlage speichern" }).click();
  await page.getByText(/überfällig/i).first().waitFor();
  await page.getByRole("tabpanel", { name: "Kommunikation" }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(ux04dEvidenceDir, `${name}-communication.png`), fullPage: false });
  await page.getByRole("tab", { name: "Übersicht" }).click();
  await page.getByText("Nächste Wiedervorlage:").waitFor();
  await page.getByText(/überfällig/i).first().waitFor();
  await page.locator(".applications-detail").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(ux04dEvidenceDir, `${name}-overview.png`), fullPage: false });
  await page.locator(".applications-action-needed").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(ux05aEvidenceDir, `${name}-action-needed.png`), fullPage: false });
  await page.getByRole("button", { name: "Überfällig", exact: true }).click();
  await page.locator(".applications-list").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(ux05bEvidenceDir, `${name}-overdue-filter.png`), fullPage: false });
  await page.getByRole("button", { name: "Alle" }).click();
  await assertNoNavOverlap(page);

  // LETTER-REVISION-01A: save two synthetic versions and compare them.
  await mkdir(letterRevisionEvidenceDir, { recursive: true });
  await page.getByRole("tab", { name: "Dokumente" }).click();
  const saveVersion = page.getByRole("button", { name: "Aktuellen Entwurf als Version speichern" });
  await saveVersion.click();
  await page.locator(".applications-letter-comparison").waitFor();
  await saveVersion.click();
  await page.waitForFunction(() => {
    const select = document.querySelector(".applications-letter-comparison select");
    return select instanceof HTMLSelectElement && select.options.length === 4;
  });
  const comparisonPanel = page.locator(".applications-letter-comparison");
  await comparisonPanel.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(letterRevisionEvidenceDir, `${name}-current-vs-version.png`), fullPage: false });
  const comparisonSelects = page.locator(".applications-letter-comparison select");
  await comparisonSelects.nth(0).selectOption({ index: 1 });
  await comparisonSelects.nth(1).selectOption({ index: 2 });
  await page.screenshot({ path: resolve(letterRevisionEvidenceDir, `${name}-two-versions.png`), fullPage: false });
  await page.screenshot({ path: resolve(letterRevisionEvidenceDir, `${name}-selectors.png`), fullPage: false });
  const comparisonText = comparisonPanel.locator(".applications-letter-comparison__text").first();
  const comparisonClipped = await comparisonText.evaluate((element) => element.scrollHeight > element.clientHeight + 2);
  if (comparisonClipped) throw new Error(`${name}: comparison text is clipped`);
  await checkComparisonResponsive(page, viewport);

  // LETTER-REVISION-01B: explicit, consent-gated AI improvement preview.
  await mkdir(letterImprovementEvidenceDir, { recursive: true });
  await mkdir(letterOptionsEvidenceDir, { recursive: true });
  await mkdir(letterNavEvidenceDir, { recursive: true });
  const improvement = page.locator(".applications-letter-improvement");
  await improvement.scrollIntoViewIfNeeded();
  await page.getByLabel("Sprache des Anschreibens").selectOption("English");
  await page.getByLabel("Art des Anschreibens").selectOption("formal");
  await page.getByLabel("Gewünschte Länge").selectOption("short");
  await page.getByRole("combobox", { name: "KI-Modell", exact: true }).selectOption("mock-model");
  await page.getByRole("textbox", { name: "Verbesserungswunsch", exact: true }).fill("Bitte den Einstieg persönlicher formulieren.");
  await page.getByRole("checkbox").check();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(letterImprovementEvidenceDir, `${name}-improvement.png`), fullPage: false });
  await page.screenshot({ path: resolve(letterOptionsEvidenceDir, `${name}-options.png`), fullPage: false });
  await page.getByRole("button", { name: "Verbesserung vorschlagen" }).click();
  await page.getByRole("textbox", { name: "KI-Vorschlag bearbeiten", exact: true }).waitFor();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(letterImprovementEvidenceDir, `${name}-proposal.png`), fullPage: false });
  await mkdir(letterDiffEvidenceDir, { recursive: true });
  const proposalEditor = page.getByRole("textbox", { name: "KI-Vorschlag bearbeiten", exact: true });
  await proposalEditor.waitFor();
  if ((await page.locator(".applications-letter-improvement__diff-text del").count()) === 0) {
    throw new Error(`${name}: removed-word diff is missing`);
  }
  if ((await page.locator(".applications-letter-improvement__diff-text ins").count()) === 0) {
    throw new Error(`${name}: added-word diff is missing`);
  }
  const proposalBox = await proposalEditor.evaluate((element) => ({ scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }));
  if (proposalBox.scrollHeight > proposalBox.clientHeight + 2) {
    throw new Error(`${name}: editable proposal is clipped`);
  }
  await page.locator(".applications-letter-improvement__diff").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(letterDiffEvidenceDir, `${name}-diff.png`), fullPage: false });
  await page.screenshot({ path: resolve(ux05cEvidenceDir, `${name}-ai-comparison.png`), fullPage: false });
  await proposalEditor.fill(`${await proposalEditor.inputValue()}\n\nMANUAL EDIT`);
  await page.waitForTimeout(100);
  await page.locator(".applications-letter-improvement__diff").scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await page.screenshot({ path: resolve(letterDiffEvidenceDir, `${name}-edited.png`), fullPage: false });
  const reviseRequest = coverLetterBodies.at(-1);
  if (reviseRequest?.operation !== "revise") throw new Error(`${name}: improvement did not use revise`);
  if (reviseRequest?.revision?.draft_anonymized !== true) throw new Error(`${name}: draft was not marked anonymised`);
  if (reviseRequest?.candidate?.mode !== "manual") throw new Error(`${name}: unexpected candidate mode`);
  if (reviseRequest?.options?.language !== "English") throw new Error(`${name}: selected language missing`);
  if (reviseRequest?.options?.style !== "formal") throw new Error(`${name}: selected style missing`);
  if (reviseRequest?.options?.length !== "short") throw new Error(`${name}: selected length missing`);
  await assertNoNavOverlap(page);

  // Unsaved AI proposal: normal tab navigation must not silently discard it.
  await page.getByRole("tab", { name: "Übersicht" }).click();
  await page.getByText(/Bitte speichere oder verwerfe den KI-Vorschlag/).waitFor();
  if ((await page.getByRole("tab", { name: "Dokumente" }).getAttribute("aria-selected")) !== "true") {
    throw new Error(`${name}: tab switch discarded the unsaved AI proposal`);
  }

  // LETTER-REVISION-01D: save the edited proposal and adopt it explicitly.
  await mkdir(letterAdoptionEvidenceDir, { recursive: true });
  await page.getByRole("button", { name: "Als neue Version speichern" }).click();
  await page.getByText("Version 4 gespeichert.", { exact: true }).waitFor();
  await page.getByText("Anschreiben-Version erfolgreich gespeichert.").waitFor();
  await page.getByText("Version 4 gespeichert.", { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(letterNavEvidenceDir, `${name}-saved-actions.png`), fullPage: false });
  await page.waitForFunction(() => {
    const select = document.querySelector(".applications-letter-comparison select");
    return select instanceof HTMLSelectElement && select.options.length === 5;
  });
  await page.screenshot({ path: resolve(letterAdoptionEvidenceDir, `${name}-saved.png`), fullPage: false });
  await page.getByRole("button", { name: "Version vergleichen" }).click();
  const comparisonValue = await page.getByLabel("Vergleichsversion").inputValue();
  if (comparisonValue === "current") throw new Error(`${name}: saved version was not selected for comparison`);
  await page.waitForFunction(() => document.activeElement?.tagName === "SELECT");
  await page.getByRole("button", { name: "Als aktuellen Entwurf übernehmen" }).click();
  await page.getByText(/Den aktuellen Anschreibenentwurf durch diese Version ersetzen/).waitFor();
  await page.getByText(/Den aktuellen Anschreibenentwurf durch diese Version ersetzen/).scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(letterAdoptionEvidenceDir, `${name}-adopt-confirm.png`), fullPage: false });
  await page.getByRole("button", { name: "Ja, Entwurf ersetzen" }).click();
  await page.getByText("Version als aktueller Entwurf übernommen.").waitFor();
  await page.getByText("Aktueller Anschreibenentwurf wurde aktualisiert.").waitFor();
  await page.getByText("Version als aktueller Entwurf übernommen.").scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(letterNavEvidenceDir, `${name}-adopted-actions.png`), fullPage: false });
  await page.screenshot({ path: resolve(letterAdoptionEvidenceDir, `${name}-adopted.png`), fullPage: false });
  await assertNoNavOverlap(page);
  await checkImprovementResponsive(page, viewport);
  await page.getByRole("button", { name: "Alle Bewerbungen anzeigen" }).click();
  await page.waitForFunction(() =>
    document.activeElement?.classList.contains("applications-list__item")
  );
  await page.getByRole("button", { name: "Entwurf öffnen" }).click();
  // JM-41-Nachlauf/JM-MAINTENANCE-01: der Entwurfs-Editor fokussiert den
  // Textbereich (#applications-own-letter-text), kein <summary> mehr — die
  // alte Erwartung stammt aus der details/summary-Ära des Editors.
  await page.waitForFunction(() => document.activeElement?.id === "applications-own-letter-text");
  await page.getByRole("button", { name: "Zur Bewerbungsübersicht" }).click();
  await page.getByRole("tab", { name: "Übersicht" }).waitFor();
  if ((await page.getByRole("tab", { name: "Übersicht" }).getAttribute("aria-selected")) !== "true") {
    throw new Error(`${name}: overview navigation did not activate the overview tab`);
  }
  await page.waitForFunction(() => document.activeElement?.tagName === "H3");

  await page.getByRole("button", { name: "Beworben / Antwort ausstehend" }).click();
  await page.getByText("Hast du diese Bewerbung tatsächlich abgeschickt?").waitFor();
  await page.getByRole("button", { name: "Ja, als versendet markieren" }).click();
  await page.locator(".applications-detail").getByText("Beworben / Antwort ausstehend").first().waitFor();

  await page.screenshot({ path: resolve(evidenceDir, `${name}-detail.png`), fullPage: false });

  // Session-only MVP: React state is intentionally not persisted. A reload
  // must show a fresh empty applications view, not a stale prior session.
  await page.reload({ waitUntil: "networkidle" });
  // JM-41-Nachlauf/JM-MAINTENANCE-01: die Sektion folgt bereits dem Query-
  // Parameter (?tab=applications). Die Sidebar-Navigation ist ab 390px
  // (aurora-card display:none) nicht mehr im DOM sichtbar — der Klick ist
  // daher nur dann nötig, wenn der Leerzustand noch nicht lädt. Funktional
  // geprüft wird der Zustand selbst (Sitzungs-MVP: nach Reload leer).
  if ((await page.getByText("Noch keine Bewerbungen").count()) === 0) {
    await page.getByRole("button", { name: "Bewerbungen" }).click();
  }
  await page.getByText("Noch keine Bewerbungen").waitFor();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) throw new Error(`${name}: horizontal overflow`);
  await context.close();
  return { name, consoleErrors };
}

async function main() {
  const vite = startVite();
  try {
    await waitForServer();
    const browser = await playwright.chromium.launch();
    try {
      const results = [];
      results.push(await runViewport(browser, "desktop-1440", { width: 1440, height: 1000 }));
      results.push(await runViewport(browser, "mobile-390", { width: 390, height: 844 }));
      console.log(JSON.stringify({ status: "PASS", results }, null, 2));
    } finally {
      await browser.close();
    }
  } finally {
    try {
      process.kill(-vite.pid, "SIGTERM");
    } catch {
      /* ignore */
    }
  }
}

await main();
