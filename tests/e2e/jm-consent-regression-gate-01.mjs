// JM-CONSENT-REGRESSION-PROTECTION-01 — deterministisches Consent-Regressionsgate.
//
// Abgedeckte Verträge:
// - Desktop (1440x900) und Mobile (390x844): NOT_GRANTED -> manueller Grant ->
//   Reload (persistiert) -> Widerruf -> Reload (persistiert) -> erneuter
//   ausdrücklicher Art.-9-Haken + Regrant -> Reload (persistiert).
// - Genau drei Schreibvorgänge pro Flow (Grant, Withdraw, Regrant); kein
//   Schreibvorgang vor dem ersten bewussten Klick und keiner beim Reload.
// - Grant-Body: purpose=application-storage, specialCategoriesConsent=true;
//   clientseitige noticeVersion/textVersion/textHash/specialCategories werden
//   abgelehnt und niemals gesendet (nur sichere Feld-/Boolean-Prüfungen).
// - Fehler-/Gate-Szenarien in frischen Kontexten: GET 401, 403 und 503 zeigen
//   die passende Meldung, aber keine falsche Textfassungs-/Mapping-Aussage,
//   keine aktivierten Controls und keine Schreibvorgänge.
// - R20: Demo- und Gast-Kontext erzeugen keine RIS-/BFF-Schreibrequests.
//
// Es werden ausschließlich synthetische Daten verwendet (IDs, E-Mails mit
// .invalid). Alle /api/**-Requests werden lokal beantwortet; nur die statischen
// Vite-Module unter /api/_lib/ werden vom lokalen Dev-Server geladen (kein
// externer Netzwerkzugriff). Es werden keine Screenshots im Repo abgelegt.
//
// Run: npm run test:e2e:consent-regression-gate

import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");
const port = 5267;
const base = `http://localhost:${port}`;
const AUTHORITY = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O";
const CLIENT_ID = "5hb3f6dj5ialg77jf4blur9g6g";
const USER_KEY = `oidc.user:${AUTHORITY}:${CLIENT_ID}`;
const future = Math.floor(Date.now() / 1000) + 3600;
const DEMO_SKILLS = "Java, Python, AWS, Terraform, Docker, React, TypeScript";
const GRANTED_AT = "2026-12-20T09:00:00Z";
const WITHDRAWN_AT = "2026-12-20T09:05:00Z";

const models = {
  models: [{ id: "mock-model", name: "Mock" }],
  defaultModel: "mock-model",
  recommendedModel: null,
  fallbackModel: null,
};

const sleep = (ms) => new Promise((resolveWait) => setTimeout(resolveWait, ms));

function startVite() {
  const child = spawn("npm", ["run", "dev", "--", "--port", String(port), "--strictPort"], {
    cwd: repoRoot,
    env: {
      ...process.env,
      // Nur Client-Flag; keine Server- oder Consent-Verträge geändert.
      VITE_RIS_CONSENT_UI_ENABLED: "true",
    },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  // Ausgabe konsumieren, damit der Pipe-Puffer den Dev-Server nicht blockiert.
  child.stdout.on("data", () => undefined);
  child.stderr.on("data", () => undefined);
  return child;
}

async function waitForServer(timeoutMs = 60000) {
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
  const source = await readFile(resolve(repoRoot, "src/lib/applicationStorageConsent.ts"), "utf8");
  const version = source.match(/APPLICATION_STORAGE_CONSENT_TEXT_VERSION =\s*"([^"]+)"/)?.[1];
  const hash = source.match(/APPLICATION_STORAGE_CONSENT_TEXT_SHA256 =\s*"([^"]+)"/)?.[1];
  const noticeVersion = source.match(
    /APPLICATION_STORAGE_CONSENT_RIS_NOTICE_VERSION =\s*"([^"]+)"/
  )?.[1];
  if (!version || !hash || !noticeVersion) {
    throw new Error("consent text constants not found in src/lib/applicationStorageConsent.ts");
  }
  return { version, hash, noticeVersion };
}

const constants = await consentConstants();

// ---------------------------------------------------------------------------
// Zustandsbehafteter In-Memory-Mock für /api/ris/consents
// ---------------------------------------------------------------------------

function createConsentState() {
  return {
    status: "NOT_GRANTED",
    // Nur Consent-Schreibvorgänge (POST /api/ris/consents).
    writes: 0,
    // Sichere, wertfreie Aufzeichnung jedes Request-Bodies.
    bodies: [],
    // Jede Mutation inklusive Schreibstand VOR dem Request.
    mutations: [],
    gets: 0,
  };
}

function consentObject(state) {
  const granted = state.status === "GRANTED";
  const withdrawn = state.status === "WITHDRAWN";
  return {
    purpose: "application-storage",
    status: state.status,
    noticeVersion: state.status === "NOT_GRANTED" ? null : constants.noticeVersion,
    grantedAt: granted || withdrawn ? GRANTED_AT : null,
    withdrawnAt: withdrawn ? WITHDRAWN_AT : null,
    version: state.status === "NOT_GRANTED" ? 0 : withdrawn ? 3 : 1,
    specialCategoriesConsent: granted,
    specialCategories: granted ? ["health"] : [],
    externalTextVersion: granted ? constants.version : null,
    externalTextSha256: granted ? constants.hash : null,
  };
}

function stateResponse(state) {
  return {
    consent: consentObject(state),
    noticeVersion: constants.noticeVersion,
    noticeState: "APPROVED",
    noticeApproved: true,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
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

function hasOwn(value, key) {
  return Boolean(value) && typeof value === "object" && Object.hasOwn(value, key);
}

function safeBodyRecord(body, kind) {
  return {
    kind,
    // Nur Booleans/Feldnamen — keine Rohwerte, keine personenbezogenen Daten.
    purposeOk: body?.purpose === "application-storage",
    art9Ok: body?.specialCategoriesConsent === true,
    hasNoticeVersion: hasOwn(body, "noticeVersion"),
    hasTextVersion: hasOwn(body, "textVersion"),
    hasTextHash: hasOwn(body, "textHash"),
    hasSpecialCategories: hasOwn(body, "specialCategories"),
    hasExternalTextVersion: hasOwn(body, "externalTextVersion"),
    hasExternalTextSha256: hasOwn(body, "externalTextSha256"),
    keys: body && typeof body === "object" ? Object.keys(body).sort() : [],
  };
}

function hasForbiddenProofFields(record) {
  return (
    record.hasNoticeVersion ||
    record.hasTextVersion ||
    record.hasTextHash ||
    record.hasSpecialCategories ||
    record.hasExternalTextVersion ||
    record.hasExternalTextSha256
  );
}

async function routeApi(route, state, options = {}) {
  const request = route.request();
  const method = request.method();
  const url = new URL(request.url());
  const path = url.pathname;
  const json = (status, body) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  // Vite liefert echte ES-Module unter /api/_lib/ (lokaler Dev-Server, kein
  // externer API-Aufruf). Ohne diesen Bypass mountet die App nicht.
  if (path.startsWith("/api/_lib/")) return route.continue();

  if (path === "/api/models") return json(200, models);
  if (path === "/api/ris/cvs") return json(200, { items: [] });
  if (path === "/api/ris/cv-consents") return json(200, { consent: null });
  if (path === "/api/ris/search-profile-consents") return json(200, { consent: null });
  if (path === "/api/ris/search-profiles") return json(200, []);

  if (path === "/api/ris/consents") {
    if (method === "GET") {
      state.gets += 1;
      if (options.getError) {
        return json(options.getError.status, options.getError.body);
      }
      return json(200, stateResponse(state));
    }

    if (method === "POST") {
      let body = null;
      try {
        body = JSON.parse(request.postData() ?? "{}");
      } catch {
        body = null;
      }
      const isWithdraw = url.searchParams.get("action") === "withdraw";
      const isHistory = url.searchParams.get("action") === "history";
      if (isHistory) {
        // Der History-Button wird in diesem Gate nicht benutzt; eine leere
        // Liste hält den Vertrag trotzdem fail-safe.
        return json(200, { items: [] });
      }

      const record = safeBodyRecord(body, isWithdraw ? "withdraw" : "grant");
      state.bodies.push(record);

      // Serverseitig besessene Nachweisfelder dürfen niemals vom Client
      // kommen. Ungültige Requests verändern den Zustand nicht.
      if (!body || !record.purposeOk || hasForbiddenProofFields(record)) {
        return json(422, {
          error: "invalid_consent_request",
          code: "invalid_consent_request",
        });
      }

      if (isWithdraw) {
        state.mutations.push({ kind: "withdraw", before: state.writes });
        state.writes += 1;
        state.status = "WITHDRAWN";
        return json(200, { consent: consentObject(state) });
      }

      if (!record.art9Ok) {
        return json(422, {
          error: "special_categories_consent_required",
          code: "special_categories_consent_required",
        });
      }

      state.mutations.push({ kind: "grant", before: state.writes });
      state.writes += 1;
      state.status = "GRANTED";
      return json(200, { consent: consentObject(state) });
    }

    return json(405, { error: "method_not_allowed" });
  }

  return json(404, { error: "not mocked", code: "not_mocked" });
}

// ---------------------------------------------------------------------------
// Browser-Kontexte
// ---------------------------------------------------------------------------

async function createAuthedContext(browser, viewport, getError) {
  const context = await browser.newContext({ viewport, locale: "de-DE" });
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
            sub: "e2e-consent-regression-sub",
            email: "consent-regression@example.invalid",
            name: "Consent Regression E2E",
          },
          expires_at: expiresAt,
        })
      );
    },
    { userKey: USER_KEY, expiresAt: future }
  );

  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

  const state = createConsentState();
  const apiWrites = [];
  page.on("request", (request) => {
    const method = request.method();
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return;
    let pathname = "";
    try {
      pathname = new URL(request.url()).pathname;
    } catch {
      return;
    }
    if (pathname.startsWith("/api/")) apiWrites.push(`${method} ${pathname}`);
  });

  await page.route("**/api/**", (route) => routeApi(route, state, { getError }));

  return { context, page, state, consoleErrors, apiWrites };
}

function liveSection(page) {
  return page.locator('section[aria-labelledby="storage-consent-live-title"]');
}

async function openConsentSection(page) {
  await page.goto(`${base}/profil?tab=settings`, { waitUntil: "domcontentloaded" });
  await liveSection(page).waitFor({ timeout: 30000 });
}

async function horizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertNoFalseTextClaims(text, label) {
  for (const needle of [
    "Einwilligungs-Textfassung ist noch nicht freigegeben",
    "stimmt nicht mit der serverseitigen Zuordnung",
    "Version/Hash stimmen nicht überein",
    "Zustimmung ist gesperrt",
  ]) {
    assert(!text.includes(needle), `${label}: unexpected text "${needle}"`);
  }
}

// ---------------------------------------------------------------------------
// Szenarien
// ---------------------------------------------------------------------------

async function runFullFlow(browser, viewport, label) {
  const { context, page, state, consoleErrors, apiWrites } = await createAuthedContext(
    browser,
    viewport,
    null
  );
  const checks = [];
  const check = (name, condition, detail) => {
    if (!condition) throw new Error(`${label} ${name}${detail ? `: ${detail}` : ""}`);
    checks.push(name);
  };

  try {
    await openConsentSection(page);
    const live = liveSection(page);
    const statusLine = live.locator(".consent-status-line");
    const checkbox = live.locator('.storage-consent__special-categories input[type="checkbox"]');
    const grant = live.getByRole("button", { name: "Speicherung zustimmen" });
    const withdraw = live.getByRole("button", { name: "Einwilligung widerrufen" });

    await live.locator('.consent-status-line[data-status="required"]').waitFor({ timeout: 30000 });
    check("initial status required", true);

    // Kein automatischer Schreibvorgang — weder Consent noch sonst eine API.
    check("zero writes before manual click", state.writes === 0, `writes=${state.writes}`);
    check("zero API writes before manual click", apiWrites.length === 0, apiWrites.join(", "));
    check("no request bodies before manual click", state.bodies.length === 0);

    // Die Checkbox ist bewusst NICHT vorausgewählt; der Grant-Button bleibt
    // bis zum ausdrücklichen Art.-9-Haken gesperrt.
    check("checkbox enabled", await checkbox.isEnabled());
    check("checkbox unchecked", !(await checkbox.isChecked()));
    check("grant disabled until Art.9", await grant.isDisabled());
    check("withdraw disabled before grant", await withdraw.isDisabled());
    check("no proof before grant", (await live.locator(".storage-consent__proof").count()) === 0);

    const initialText = await live.innerText();
    assertNoFalseTextClaims(initialText, `${label} initial`);
    check(
      "Art.9 call to action visible",
      initialText.includes("Bitte bestätige die Art.-9-Einwilligung ausdrücklich"),
      initialText
    );
    // Der erste GET liefert APPROVED-Notice + APPROVED-v4-Textmapping: nur
    // dann sind Diagnose, Version/Hash-Übereinstimmung und Grant-Freigabe da.
    const diagnostics = await live.locator(".storage-consent__diagnostics").textContent();
    check(
      "GET exposes APPROVED notice and v4 text mapping",
      diagnostics.includes(`Textfassung: ${constants.version}`) &&
        diagnostics.includes("Textstatus: rechtlich freigegeben (APPROVED)") &&
        diagnostics.includes("Hinweis: rechtlich freigegeben (APPROVED)") &&
        diagnostics.includes("Version/Hash stimmen überein"),
      diagnostics
    );

    // 1) Grant — genau ein Schreibvorgang.
    await checkbox.check();
    check("grant enabled after Art.9", await grant.isEnabled());
    await grant.click();
    await live.locator(".consent-success").waitFor({ timeout: 30000 });
    await live.locator('.consent-status-line[data-status="granted"]').waitFor({ timeout: 30000 });

    check("exactly one grant write", state.writes === 1, `writes=${state.writes}`);
    check(
      "grant mutation recorded without pre-click write",
      state.mutations.length === 1 &&
        state.mutations[0].kind === "grant" &&
        state.mutations[0].before === 0,
      JSON.stringify(state.mutations)
    );

    const grantBody = state.bodies.at(-1);
    check("grant purpose", grantBody.purposeOk === true);
    check("grant Art.9", grantBody.art9Ok === true);
    check("grant has no client noticeVersion", grantBody.hasNoticeVersion === false);
    check("grant has no client textVersion", grantBody.hasTextVersion === false);
    check("grant has no client textHash", grantBody.hasTextHash === false);
    check("grant has no client specialCategories", grantBody.hasSpecialCategories === false);
    check("grant has no client external text proof", !grantBody.hasExternalTextVersion && !grantBody.hasExternalTextSha256);

    const successText = await live.locator(".consent-success").innerText();
    check("success message", successText.includes("erfolgreich gespeichert"), successText);

    const proof = live.locator(".storage-consent__proof");
    await proof.waitFor({ timeout: 20000 });
    const proofText = await proof.innerText();
    check("proof shows Art.9 granted", proofText.includes("Art.-9-Einwilligung: erteilt"), proofText);
    check("proof shows v4 text version", proofText.includes(constants.version), proofText);
    check("proof shows v4 text hash", proofText.includes(constants.hash.slice(0, 12)), proofText);

    // 2) Reload — GRANTED bleibt serverseitig bestehen, kein zusätzlicher Write.
    const getsBeforeGrantReload = state.gets;
    await page.reload({ waitUntil: "domcontentloaded" });
    await live.locator('.consent-status-line[data-status="granted"]').waitFor({ timeout: 30000 });
    await live.locator(".storage-consent__proof").waitFor({ timeout: 20000 });
    check("GET after grant reload", state.gets > getsBeforeGrantReload);
    check("no write on grant reload", state.writes === 1, `writes=${state.writes}`);
    const proofAfterReload = await live.locator(".storage-consent__proof").innerText();
    check(
      "granted proof persists after reload",
      proofAfterReload.includes("Art.-9-Einwilligung: erteilt") &&
        proofAfterReload.includes(constants.version),
      proofAfterReload
    );
    check("withdraw enabled after reload", await withdraw.isEnabled());
    check("grant disabled when already granted", await grant.isDisabled());

    // 3) Widerruf — genau ein weiterer Schreibvorgang.
    await withdraw.click();
    await live.locator(".consent-success").waitFor({ timeout: 30000 });
    const withdrawSuccess = await live.locator(".consent-success").innerText();
    check("withdraw success message", withdrawSuccess.includes("wurde widerrufen"), withdrawSuccess);
    await live.locator('.consent-status-line[data-status="required"]').waitFor({ timeout: 30000 });

    check("exactly two writes after withdraw", state.writes === 2, `writes=${state.writes}`);
    check(
      "withdraw mutation recorded without pre-click write",
      state.mutations.length === 2 &&
        state.mutations[1].kind === "withdraw" &&
        state.mutations[1].before === 1,
      JSON.stringify(state.mutations)
    );
    const withdrawBody = state.bodies.at(-1);
    check("withdraw purpose", withdrawBody.purposeOk === true);
    check("withdraw has no client proof fields", !hasForbiddenProofFields(withdrawBody));

    // 4) Reload — WITHDRAWN bleibt bestehen, kein zusätzlicher Write.
    const getsBeforeWithdrawReload = state.gets;
    await page.reload({ waitUntil: "domcontentloaded" });
    await live.locator('.consent-status-line[data-status="required"]').waitFor({ timeout: 30000 });
    check("GET after withdraw reload", state.gets > getsBeforeWithdrawReload);
    check("no write on withdraw reload", state.writes === 2, `writes=${state.writes}`);
    const legacy = await live.locator(".consent-status-line__legacy").innerText();
    check("withdrawn status persists", legacy.includes("widerrufen"), legacy);
    check("no proof after withdrawal", (await live.locator(".storage-consent__proof").count()) === 0);
    check("checkbox reset after withdrawal", !(await checkbox.isChecked()));
    check("grant disabled after withdrawal", await grant.isDisabled());

    // 5) Erneuter ausdrücklicher Art.-9-Haken + Regrant — genau ein weiterer Write.
    await checkbox.check();
    check("grant enabled for regrant", await grant.isEnabled());
    await grant.click();
    await live.locator(".consent-success").waitFor({ timeout: 30000 });
    await live.locator('.consent-status-line[data-status="granted"]').waitFor({ timeout: 30000 });

    check("exactly three writes after regrant", state.writes === 3, `writes=${state.writes}`);
    check(
      "regrant mutation recorded without pre-click write",
      state.mutations.length === 3 &&
        state.mutations[2].kind === "grant" &&
        state.mutations[2].before === 2,
      JSON.stringify(state.mutations)
    );
    for (const body of state.bodies.filter((entry) => entry.kind === "grant")) {
      check("all grant bodies purpose", body.purposeOk === true);
      check("all grant bodies Art.9", body.art9Ok === true);
      check("all grant bodies free of client proof fields", !hasForbiddenProofFields(body));
    }

    // 6) Finaler Reload — GRANTED bleibt bestehen, insgesamt exakt 3 Writes.
    const getsBeforeFinalReload = state.gets;
    await page.reload({ waitUntil: "domcontentloaded" });
    await live.locator('.consent-status-line[data-status="granted"]').waitFor({ timeout: 30000 });
    await live.locator(".storage-consent__proof").waitFor({ timeout: 20000 });
    check("GET after final reload", state.gets > getsBeforeFinalReload);
    check("total writes per flow exactly 3", state.writes === 3, `writes=${state.writes}`);
    check(
      "all API writes are consent writes",
      apiWrites.length === 3 &&
        apiWrites.every((entry) => entry === "POST /api/ris/consents"),
      apiWrites.join(", ")
    );
    const finalProof = await live.locator(".storage-consent__proof").innerText();
    check(
      "regranted proof persists after reload",
      finalProof.includes("Art.-9-Einwilligung: erteilt") &&
        finalProof.includes(constants.version),
      finalProof
    );

    if (viewport.width < 768) {
      const overflow = await horizontalOverflow(page);
      check("no horizontal overflow", overflow <= 0, `${overflow}px`);
    }

    check("no console/page errors", consoleErrors.length === 0, consoleErrors.join(" | "));

    return { checks: checks.length, writes: state.writes, gets: state.gets, viewport };
  } finally {
    await context.close().catch(() => undefined);
  }
}

async function runErrorScenario(browser, label, getError, expectedAlertText) {
  const { context, page, state, consoleErrors, apiWrites } = await createAuthedContext(
    browser,
    { width: 1440, height: 900 },
    getError
  );
  const checks = [];
  const check = (name, condition, detail) => {
    if (!condition) throw new Error(`${label} ${name}${detail ? `: ${detail}` : ""}`);
    checks.push(name);
  };

  try {
    await openConsentSection(page);
    const live = liveSection(page);
    const alert = live.locator('p[role="alert"]');
    await alert.waitFor({ timeout: 30000 });
    const alertText = await alert.innerText();
    check("expected alert message", alertText.includes(expectedAlertText), alertText);

    const liveText = await live.innerText();
    assertNoFalseTextClaims(liveText, label);
    check("no diagnostics block", (await live.locator(".storage-consent__diagnostics").count()) === 0);
    check(
      "status unknown",
      (await live.locator(".consent-status-line").getAttribute("data-status")) === "unknown"
    );

    const checkbox = live.locator('.storage-consent__special-categories input[type="checkbox"]');
    const grant = live.getByRole("button", { name: "Speicherung zustimmen" });
    const withdraw = live.getByRole("button", { name: "Einwilligung widerrufen" });
    check("checkbox disabled", await checkbox.isDisabled());
    check("grant disabled", await grant.isDisabled());
    check("withdraw disabled", await withdraw.isDisabled());

    // Erzwungene Klicks auf deaktivierte Controls dürfen nichts auslösen.
    await checkbox.evaluate((element) => element.click());
    await grant.evaluate((element) => element.click());
    check("checkbox stays unchecked", !(await checkbox.isChecked()));
    check("zero consent writes", state.writes === 0, `writes=${state.writes}`);
    check("zero request bodies", state.bodies.length === 0);
    check("zero API writes", apiWrites.length === 0, apiWrites.join(", "));

    // Chromium protokolliert HTTP-Fehlerstatus als Ressourcenfehler; echte
    // Seiten-/Skriptfehler bleiben sichtbar.
    const relevant = consoleErrors.filter((text) => !text.includes("Failed to load resource"));
    check("no page/script errors", relevant.length === 0, relevant.join(" | "));

    return { checks: checks.length, writes: state.writes };
  } finally {
    await context.close().catch(() => undefined);
  }
}

async function runDemoAndGuest(browser) {
  const results = {};
  const checks = [];

  // R20a: Demo-Modus ohne Anmeldung — synthetischer Inhalt, keine Writes.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "de-DE" });
    try {
      await context.addInitScript(() => {
        localStorage.setItem("mj-lang", "de");
        localStorage.setItem("mj-demo-mode-open", "true");
      });
      const page = await context.newPage();
      const apiWrites = [];
      page.on("request", (request) => {
        const method = request.method();
        if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return;
        let pathname = "";
        try {
          pathname = new URL(request.url()).pathname;
        } catch {
          return;
        }
        if (pathname.startsWith("/api/")) apiWrites.push(`${method} ${pathname}`);
      });
      await page.route("**/api/**", (route) => routeApi(route, createConsentState()));

      await page.goto(`${base}/profil`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(
        () => document.body.innerText.includes("Demo-Modus"),
        undefined,
        { timeout: 30000 }
      );
      await page.waitForFunction(
        () => document.body.innerText.includes("Alle personenbezogenen Angaben sind fiktiv"),
        undefined,
        { timeout: 30000 }
      );
      await page.waitForFunction(
        (skills) => document.body.innerText.includes(skills),
        DEMO_SKILLS,
        { timeout: 30000 }
      );

      assert(apiWrites.length === 0, `demo: unexpected API writes ${apiWrites.join(", ")}`);
      checks.push("demo synthetic content", "demo zero RIS/BFF writes");
      results.demo = { writes: apiWrites.length };
    } finally {
      await context.close().catch(() => undefined);
    }
  }

  // R20b: Gast ohne Anmeldung — Not-logged-in-Ansicht, keine Writes.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "de-DE" });
    try {
      await context.addInitScript(() => {
        localStorage.setItem("mj-lang", "de");
      });
      const page = await context.newPage();
      const apiWrites = [];
      page.on("request", (request) => {
        const method = request.method();
        if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return;
        let pathname = "";
        try {
          pathname = new URL(request.url()).pathname;
        } catch {
          return;
        }
        if (pathname.startsWith("/api/")) apiWrites.push(`${method} ${pathname}`);
      });
      await page.route("**/api/**", (route) => routeApi(route, createConsentState()));

      await page.goto(`${base}/profil`, { waitUntil: "domcontentloaded" });
      await page.getByText("Du bist nicht angemeldet.").waitFor({ timeout: 30000 });
      assert(
        (await page.locator('section[aria-labelledby="storage-consent-live-title"]').count()) === 0,
        "guest: live consent section must not render"
      );
      assert(apiWrites.length === 0, `guest: unexpected API writes ${apiWrites.join(", ")}`);
      checks.push("guest not-logged-in view", "guest zero RIS/BFF writes");
      results.guest = { writes: apiWrites.length };
    } finally {
      await context.close().catch(() => undefined);
    }
  }

  return { ...results, checks };
}

// ---------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------

const results = [];
const failures = [];

async function scenario(label, fn) {
  const started = Date.now();
  try {
    const detail = await fn();
    results.push({ scenario: label, ok: true, durationMs: Date.now() - started, ...detail });
  } catch (error) {
    failures.push(`${label}: ${String(error)}`);
    results.push({ scenario: label, ok: false, error: String(error) });
  }
}

const vite = startVite();
let browser;

try {
  await waitForServer();
  browser = await playwright.chromium.launch({ headless: true });

  const desktop = { width: 1440, height: 900 };
  const mobile = { width: 390, height: 844 };

  await scenario("desktop-full-flow", () => runFullFlow(browser, desktop, "desktop"));
  await scenario("mobile-full-flow", () => runFullFlow(browser, mobile, "mobile"));

  await scenario("gate-get-401", () =>
    runErrorScenario(
      browser,
      "get-401",
      { status: 401, body: { error: "authentication required", code: "unauthenticated" } },
      "melde dich erneut an"
    )
  );
  await scenario("gate-get-403", () =>
    runErrorScenario(
      browser,
      "get-403",
      { status: 403, body: { error: "test user not allowed", code: "test_user_not_allowed" } },
      "steht deinem Konto derzeit nicht zur Verfügung"
    )
  );
  await scenario("gate-get-503", () =>
    runErrorScenario(
      browser,
      "get-503",
      { status: 503, body: { error: "consent service unavailable", code: "unavailable" } },
      "nicht erreichbar"
    )
  );

  await scenario("demo-and-guest-no-writes", () => runDemoAndGuest(browser));
} catch (error) {
  failures.push(`harness: ${String(error)}`);
} finally {
  if (browser) await browser.close().catch(() => undefined);
  try {
    // Vite wurde detached gestartet: die gesamte Prozessgruppe beenden.
    process.kill(-vite.pid, "SIGTERM");
  } catch {
    /* server already stopped */
  }
}

console.log(
  JSON.stringify(
    {
      status: failures.length ? "FAIL" : "PASS",
      scenarios: results,
      failures,
    },
    null,
    2
  )
);
process.exitCode = failures.length ? 1 : 0;
