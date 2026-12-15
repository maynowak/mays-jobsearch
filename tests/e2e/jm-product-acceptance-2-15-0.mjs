/**
 * W11 — consolidated final browser acceptance for JM-PRODUCT-DEVELOPMENT-ORCHESTRA-01.
 *
 * LOCAL_FIRST: local Vite server, all /api/** mocked, no external network,
 * no live provider/RIS/Cognito calls, no deployment. The isolated port fails
 * closed before start and the serving worktree is verified by a unique marker
 * from the copy fix (no stale Vite from another worktree).
 *
 * Run: node tests/e2e/jm-product-acceptance-2-15-0.mjs
 */
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const PORT = 5337;
const BASE = `http://127.0.0.1:${PORT}`;
const EVIDENCE_DIR = path.join(ROOT, 'docs/reports/assets/JM-PRODUCT-ACCEPTANCE-2-15-0');
const WORKTREE_MARKER = 'mocef.help.releasedDashboard';
// Consolidated functional coverage matrix: every functional scenario runs at
// all five acceptance widths (lowest to highest, serialized).
const WIDTHS = [320, 390, 430, 768, 1440];

const AUTHORITY = 'https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O';
const CLIENT_ID = '5hb3f6dj5ialg77jf4blur9g6g';
const USER_KEY = `user:${AUTHORITY}:${CLIENT_ID}`;
const FUTURE = Math.floor(Date.now() / 1000) + 3600;
const EXPIRY = 'unused';

const CV_BYTES = Buffer.from([
  0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a,
  ...Buffer.from('Synthetic acceptance CV original bytes — equality check 42\n'),
  0x25, 0x25, 0x45, 0x4f, 0x46,
]);

const SAVED_CV = {
  cvId: 'cv-1',
  filename: 'Lebenslauf-Original.pdf',
  contentType: 'application/pdf',
  processingStatus: 'ready',
  sizeBytes: CV_BYTES.length,
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-15T10:00:00Z',
  version: 1,
};

function userFor(sub, token, name) {
  return {
    id_token: `id-${token}`,
    session_state: null,
    access_token: token,
    refresh_token: null,
    token_type: 'Bearer',
    scope: 'openid email profile',
    profile: { iss: AUTHORITY, sub, email: `${sub}@example.invalid`, name },
    expires_at: FUTURE,
  };
}

const LONG_DESCRIPTION = [
  'Du entwickelst React-Anwendungen und betreust unsere Frontend-Plattform.',
  'Du hast mindestens 3 Jahre Erfahrung mit TypeScript und React.',
  'Kenntnisse in CSS und barrierefreiem Webdesign sind erforderlich.',
  'Gemeinsam mit Product und Design verbesserst du die Nutzererfahrung und schreibst Tests.',
  'Die Rolle ist in Berlin mit flexiblem hybridem Arbeiten angesiedelt.',
].join(' ');

const JOBS = {
  react: {
    slug: 'acc-job-frontend',
    title: 'Frontend Engineer',
    company_name: 'Acceptance GmbH',
    location: ['Berlin'],
    remote: true,
    tags: ['React', 'TypeScript'],
    url: 'https://example.invalid/jobs/acc-job-frontend',
    source: ['arbeitnow'],
    jobTypes: ['Vollzeit'],
    contractType: 'Unbefristet',
    salary: '65.000 – 80.000 €',
    description: `<p>${LONG_DESCRIPTION}</p>`,
    descriptionPlain: LONG_DESCRIPTION,
    created_at: Date.now() - 86_400_000,
  },
  java: {
    slug: 'acc-job-backend',
    title: 'Backend Engineer',
    company_name: 'Other Acceptance GmbH',
    location: ['Hamburg'],
    remote: false,
    tags: ['Java', 'Spring'],
    url: 'https://example.invalid/jobs/acc-job-backend',
    source: ['arbeitnow'],
    jobTypes: ['Vollzeit'],
    contractType: 'Unbefristet',
    description: '<p>Java Backend role with Spring and SQL.</p>',
    descriptionPlain: 'Java Backend role with Spring and SQL.',
    created_at: Date.now() - 2 * 86_400_000,
  },
};

function consentBody(purpose, status) {
  const granted = status === 'GRANTED';
  return {
    consent: {
      purpose,
      status,
      noticeVersion: '1.0',
      grantedAt: granted ? '2026-12-15T08:00:00Z' : null,
      withdrawnAt: status === 'WITHDRAWN' ? '2026-12-15T09:00:00Z' : null,
      version: 1,
      specialCategoriesConsent: false,
      specialCategories: [],
      externalTextVersion: null,
      externalTextSha256: null,
    },
    noticeVersion: '1.0',
    noticeState: 'APPROVED',
    noticeApproved: true,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
    textVersion: 'acc-v1',
    textHash: 'acc-hash',
    textState: 'APPROVED',
    textMapped: true,
    textApproved: true,
    textReason: null,
    specialCategoriesConsent: false,
    specialCategories: [],
    externalTextVersion: null,
    externalTextSha256: null,
  };
}

function assertPortFree(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', (error) => {
      reject(new Error(`TEST_SERVER_PORT_IN_USE: 127.0.0.1:${port} is already occupied before start (${error.code ?? error.message}); refusing to reuse or kill a foreign process`));
    });
    server.once('listening', () => server.close(() => resolve()));
    server.listen(port, '127.0.0.1');
  });
}

function startVite() {
  return spawn(
    process.execPath,
    [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
    {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        BROWSER: 'none',
        VITE_RIS_CV_STORAGE_ENABLED: 'true',
        VITE_RIS_SEARCH_PROFILE_STORAGE_ENABLED: 'true',
        VITE_RIS_CONSENT_UI_ENABLED: 'true',
      },
    }
  );
}

async function waitForServer(child, timeoutMs = 60000) {
  const started = Date.now();
  let log = '';
  child.stdout?.on('data', (chunk) => { log += String(chunk); });
  child.stderr?.on('data', (chunk) => { log += String(chunk); });
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) throw new Error(`vite exited early (${child.exitCode}): ${log.slice(-500)}`);
    try {
      const harness = await fetch(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html`);
      const i18n = await fetch(`${BASE}/src/i18n.tsx`);
      if (harness.ok && i18n.ok) {
        const source = await i18n.text();
        if (!source.includes(WORKTREE_MARKER)) {
          throw new Error(`WRONG_WORKTREE_SERVER: /src/i18n.tsx on ${BASE} does not contain ${WORKTREE_MARKER}`);
        }
        return;
      }
    } catch (error) {
      if (String(error?.message ?? '').startsWith('WRONG_WORKTREE_SERVER')) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`vite timeout: ${log.slice(-500)}`);
}

function jobForSkills(skills) {
  const value = String(skills ?? '').toLowerCase();
  if (value.includes('java')) return JOBS.java;
  return JOBS.react;
}

async function installRoutes(page, options = {}) {
  const state = {
    profileCalls: 0,
    coverLetterCalls: 0,
    jobsCalls: 0,
    api: [],
    apiEvents: [],
    cvConsent: options.cvConsent ?? 'GRANTED',
    searchConsent: options.searchConsent ?? 'GRANTED',
    savedCvs: options.savedCvs ?? [SAVED_CV],
    s3Downloads: 0,
  };
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === BASE) {
      if (!url.pathname.startsWith('/api/')) return route.continue();
      if (url.pathname.startsWith('/api/_lib/')) return route.continue();
      state.api.push(`${request.method()} ${url.pathname}`);
      const apiEvent = {
        method: request.method(),
        pathname: url.pathname,
        search: url.search,
        at: Date.now(),
        pageUrl: page.url(),
        dom: null,
      };
      state.apiEvents.push(apiEvent);
      if (url.pathname === '/api/ris/consents') {
        // Trigger evidence: snapshot the mounted DOM at request time so the
        // acceptance can prove the consent read belongs to the overview
        // widget mount and not to a history/popstate handler.
        try {
          apiEvent.dom = await page.evaluate(() => ({
            pathname: window.location.pathname,
            search: window.location.search,
            storageNotice: Boolean(document.querySelector('.dashboard-v2__storage-notice')),
            applicationsActive: Boolean(document.querySelector('.dashboard-v2--applications')),
            overviewCard: Boolean(document.querySelector('.dashboard-v2__profile-card')),
          }));
        } catch {
          apiEvent.dom = null;
        }
      }
      const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
      if (url.pathname === '/api/models') {
        return json(200, {
          models: [
            { id: 'model-a', name: 'Model A' },
            { id: 'model-b', name: 'Model B' },
          ],
          defaultModel: 'model-a',
          recommendedModel: 'model-a',
          fallbackModel: null,
        });
      }
      if (url.pathname === '/api/jobs') {
        state.jobsCalls += 1;
        const job = jobForSkills(url.searchParams.get('skills') ?? url.searchParams.get('query') ?? '');
        return json(200, { jobs: [job], meta: { totalFiltered: 1, totalScanned: 1, city: ['Berlin'] } });
      }
      if (url.pathname === '/api/match') {
        return json(200, { matches: [], meta: { evaluated: 0, totalFound: 0 } });
      }
      if (url.pathname === '/api/profile') {
        state.profileCalls += 1;
        return json(200, {
          skills: ['React', 'TypeScript'],
          experienceLevel: 'Senior',
          targetRoles: ['Frontend'],
          location: 'Berlin',
        });
      }
      if (url.pathname === '/api/cover-letter') {
        state.coverLetterCalls += 1;
        return json(200, { letter: 'Synthetic cover letter text for acceptance.' });
      }
      if (url.pathname === '/api/ats-analysis' || url.pathname === '/api/ats') {
        return json(200, atsResponse());
      }
      if (url.pathname === '/api/ris/cv-consents') {
        return json(200, consentBody('cv-storage', state.cvConsent));
      }
      if (url.pathname === '/api/ris/search-profile-consents') {
        return json(200, consentBody('search-profile-storage', state.searchConsent));
      }
      if (url.pathname === '/api/ris/consents') {
        return json(200, consentBody('application-storage', 'GRANTED'));
      }
      if (url.pathname === '/api/ris/cvs') {
        if (url.searchParams.get('action') === 'document') {
          return json(200, { downloadUrl: 'https://s3.example/get/cv-1' });
        }
        return json(200, { items: state.savedCvs, nextCursor: null });
      }
      if (url.pathname === '/api/ris/search-profiles') {
        return json(200, { items: [], nextCursor: null });
      }
      return json(404, { error: 'not mocked in acceptance harness', code: 'not_mocked' });
    }
    if (url.hostname === 's3.example') {
      state.s3Downloads += 1;
      return route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        body: CV_BYTES,
      });
    }
    // No external calls (Cognito metadata, providers, RIS) are permitted.
    return route.abort();
  });
  return state;
}

function atsResponse() {
  return {
    analysis: {
      score: 68,
      keywordCoverage: { overall: 68 },
      requirementCoverage: 68,
      analysisStatus: 'complete',
      criticalGaps: [],
      metadata: {
        title: 'Frontend Developer',
        titleTokens: ['frontend', 'developer'],
        language: 'de',
        workMode: 'remote',
        jobTypes: ['full_time'],
        contractType: null,
        contractTypeNoData: true,
      },
      requirements: [
        { id: 'req-1', text: 'React', category: 'skill', importance: 'high' },
        { id: 'req-2', text: 'Kubernetes', category: 'skill', importance: 'medium' },
        { id: 'req-3', text: '5+ years', category: 'experience', importance: 'high' },
        { id: 'req-4', text: 'Bachelor', category: 'education', importance: 'medium' },
      ],
      matches: [
        { requirementId: 'req-1', status: 'MATCHED', confidence: 'HIGH' },
        { requirementId: 'req-2', status: 'UNKNOWN', confidence: 'LOW' },
        { requirementId: 'req-3', status: 'UNKNOWN', confidence: 'LOW' },
        { requirementId: 'req-4', status: 'GAP', confidence: 'LOW' },
      ],
    },
    recommendations: [],
    ai: {
      requested: true,
      executed: true,
      consentRequired: true,
      consentGiven: true,
      provider: 'OpenRouter',
      model: 'model-b',
      language: 'de',
      externalProcessing: true,
      dataMinimized: true,
      privacyStatus: 'VERIFIED',
      privacyPolicy: 'https://openrouter.ai/privacy',
      dataCategories: ['job requirement', 'matched keyword'],
      formulations: [
        { changeType: 'EVIDENCE_CLARIFICATION', proposedText: 'Kubernetes im CV prüfen', rationale: 'Kein Nachweis' },
      ],
    },
  };
}

const results = [];
const failures = [];
function record(scenario, width, status, detail = '') {
  results.push({ scenario, width, status, detail });
  const line = `${status === 'PASS' ? 'PASS' : status === 'NOT_RUN' ? 'NOT_RUN' : 'FAIL'} ${scenario}@${width}${detail ? ` — ${detail}` : ''}`;
  if (status === 'FAIL') { failures.push(line); console.error(`  ${line}`); }
  else console.log(`  ${line}`);
}

async function runScenario(browser, name, fn) {
  try {
    await fn(browser);
  } catch (error) {
    failures.push(`${name}: ${error?.stack ?? error}`);
    console.error(`  FAIL ${name}: ${error?.message ?? error}`);
  }
}

async function newContext(browser, { width, height = 1000, auth = null, init = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'de-DE' });
  await context.addInitScript(({ authUser, initData }) => {
    localStorage.setItem('mj-lang', 'de');
    if (authUser) {
      sessionStorage.setItem(authUser.key, JSON.stringify(authUser.user));
    }
    if (initData) {
      for (const [storage, entries] of Object.entries(initData)) {
        for (const [key, value] of Object.entries(entries)) {
          window[storage].setItem(key, value);
        }
      }
    }
  }, {
    authUser: auth ? { key: USER_KEY, user: auth } : null,
    initData: init,
  });
  return context;
}

async function search(page, skills = 'React') {
  await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
  await page.locator('#search-form').waitFor({ state: 'attached', timeout: 30000 });
  await page.fill('#skills', skills);
  await page.locator('#find-btn').click();
  await page.locator('.remaining-card, .match-card').first().waitFor({ state: 'visible', timeout: 20000 });
}

function resultCardFor(page, title) {
  return page.locator('.match-card, .remaining-card').filter({ hasText: title }).first();
}

async function openProfileApplications(page, width) {
  if (width < 768) {
    const select = page.locator('#dashboard-section-select');
    if (await select.isVisible().catch(() => false)) {
      await select.selectOption('applications');
      return;
    }
  }
  const navButton = page.locator('.ui-dashboard-navigation__button').filter({ hasText: 'Bewerbungen' }).first();
  if (await navButton.isVisible().catch(() => false)) {
    await navButton.click();
    return;
  }
  await page.locator('#dashboard-section-select').selectOption('applications');
}

async function clickNavProfile(page, width) {
  const desktopLink = page.locator('header a[href="/profil"]').filter({ visible: true }).first();
  if (await page.locator('header a[href="/profil"]').first().isVisible().catch(() => false)) {
    await page.locator('header a[href="/profil"]').first().click();
  } else {
    await page.getByRole('button', { name: 'Menü öffnen' }).click();
    await page.locator('#mobile-navigation a[href="/profil"]').click();
  }
  void desktopLink;
}

async function clickNavSearch(page, width) {
  if (await page.locator('header a[href="/search"]').first().isVisible().catch(() => false)) {
    await page.locator('header a[href="/search"]').first().click();
  } else {
    await page.getByRole('button', { name: 'Menü öffnen' }).click();
    await page.locator('#mobile-navigation a[href="/search"]').click();
  }
  void width;
}

async function checkOverflowAndTouch(page, label, selectors = []) {
  const metrics = await page.evaluate((sels) => {
    const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const touch = [];
    for (const selector of sels) {
      for (const el of document.querySelectorAll(selector)) {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) continue;
        touch.push({ selector, w: Math.round(rect.width), h: Math.round(rect.height), text: (el.textContent ?? '').trim().slice(0, 40) });
      }
    }
    return { overflow, touch };
  }, selectors);
  if (metrics.overflow > 1) throw new Error(`${label}: horizontal overflow ${metrics.overflow}px`);
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  const small = metrics.touch.filter((item) => item.w < 44 || item.h < 44);
  if (viewportWidth < 768 && small.length > 0) throw new Error(`${label}: touch target below 44px ${JSON.stringify(small.slice(0, 4))}`);
}

// ---------------------------------------------------------------------------
// D9 help smoke + copy fix check (DE + EN)
// ---------------------------------------------------------------------------
async function scenarioHelp(browser) {
  for (const width of WIDTHS) {
    let ok = false;
    try {
      for (const lang of ['de', 'en']) {
        const context = await newContext(browser, { width });
        const page = await context.newPage();
        await installRoutes(page);
        await page.goto(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html?scenario=help&lang=${lang}&open=general`, { waitUntil: 'domcontentloaded' });
        const dialog = page.getByRole('dialog');
        await dialog.waitFor({ state: 'visible', timeout: 15000 });
        const expectedGeneral = lang === 'de' ? 'Ihr Weg zur Bewerbung' : 'Your path to applying';
        const heading = await dialog.getByRole('heading').first().innerText();
        if (!heading.includes(expectedGeneral)) throw new Error(`${lang}: general help heading ${JSON.stringify(heading)}`);
        const generalText = await dialog.innerText();
        if (/help\.(general|workflow)\./.test(generalText)) throw new Error(`${lang}: raw i18n key in general help`);
        const closeBtn = dialog.getByRole('button', { name: lang === 'de' ? 'Hilfe schließen' : 'Close help' });
        const box = await closeBtn.boundingBox();
        if (!box || box.width < 44 || box.height < 44) throw new Error(`${lang}: help close target below 44px ${JSON.stringify(box)}`);
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden', timeout: 5000 });

        await page.locator('#open-workflow').click();
        const workflow = page.getByRole('dialog');
        await workflow.waitFor({ state: 'visible', timeout: 10000 });
        const expectedWorkflow = lang === 'de' ? 'Von der Stelle zur Bewerbung' : 'From job posting to application';
        if (!(await workflow.getByRole('heading').first().innerText()).includes(expectedWorkflow)) {
          throw new Error(`${lang}: workflow help heading mismatch`);
        }
        const laneCount = await workflow.locator('.user-help-flow__lane').count();
        if (laneCount !== 3) throw new Error(`${lang}: workflow lanes ${laneCount}`);
        const workflowText = await workflow.innerText();
        if (/help\.(general|workflow)\./.test(workflowText)) throw new Error(`${lang}: raw i18n key in workflow help`);
        if (workflowText.includes('Konzept für eine integrierte Hilfe') || workflowText.includes('Concept for an integrated help')) {
          throw new Error(`${lang}: draft note leaked into workflow help`);
        }
        await page.keyboard.press('Escape');
        await workflow.waitFor({ state: 'hidden', timeout: 5000 });

        await page.locator('#open-mocef').click();
        const mocef = page.getByRole('dialog');
        await mocef.waitFor({ state: 'visible', timeout: 10000 });
        const mocefText = await mocef.innerText();
        const expectedDashboard = lang === 'de'
          ? 'Career Intelligence: Kennzahlen, Fortschritt und Wiedervorlagen-Überblick'
          : 'Career Intelligence: application metrics, progress and follow-up overview';
        if (!mocefText.includes(expectedDashboard)) throw new Error(`${lang}: released dashboard copy missing`);
        if (/2\.15\.0\s*[—-]\s*Career Dashboard Intelligence/.test(mocefText)) {
          throw new Error(`${lang}: stale 2.15.0 planning marker still present`);
        }
        if (mocefText.includes('mocef.help.')) throw new Error(`${lang}: raw mocef help key`);
        await checkOverflowAndTouch(page, `help ${lang}@${width}`, ['.user-help-dialog__close', '.mocef-help-dialog__close']);
        await context.close();
      }
      ok = true;
    } catch (error) {
      record('D9_HELP_COPY', width, 'FAIL', String(error?.message ?? error));
      throw error;
    }
    if (ok) record('D9_HELP_COPY', width, 'PASS', 'DE+EN general/workflow/MOCEF copy');
  }
}

// ---------------------------------------------------------------------------
// J01 session recovery
// ---------------------------------------------------------------------------
async function scenarioJ01(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await page.locator('#search-form').waitFor({ timeout: 20000 });
      await page.getByRole('tab', { name: 'Lebenslauf hochladen' }).click();
      const fileInput = page.locator('input[type="file"]').first();
      await fileInput.setInputFiles(path.join(ROOT, 'tests/fixtures/cv/synthetic-cv.pdf'));
      await page.getByText('CV-Verarbeitung erlauben?').waitFor({ state: 'visible', timeout: 20000 });
      await page.getByRole('checkbox', { name: 'Ich stimme der Verarbeitung meiner CV-Daten wie beschrieben zu.' }).check();
      await page.getByRole('button', { name: 'Verarbeitung erlauben' }).click();
      await page.getByRole('button', { name: 'Weiter' }).click();
      await page.locator('#cv-model-selection-title').waitFor({ state: 'visible', timeout: 20000 });
      await page.getByRole('button', { name: 'Verarbeiten' }).click();
      await page.locator('.cv-processing-card .cv-result, .cv-result').first().waitFor({ state: 'visible', timeout: 30000 });
      await page.waitForTimeout(500);
      const callsAfterProcess = state.profileCalls;
      if (callsAfterProcess < 1) throw new Error('CV processing did not call /api/profile');
      const stored = await page.evaluate(() => sessionStorage.getItem('mays.session-recovery.v1:guest'));
      if (!stored) throw new Error('session recovery payload was not stored');
      if (!stored.includes('React')) throw new Error('derived profile missing from recovery payload');
      if (/%PDF|letterText|access_token|EXPERIENCE SECTION/i.test(stored)) throw new Error('forbidden raw data in recovery payload');

      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('.cv-processing-card, .cv-result').first().waitFor({ state: 'visible', timeout: 30000 });
      await page.waitForTimeout(700);
      if (state.profileCalls !== callsAfterProcess) {
        throw new Error(`reload triggered /api/profile again (${callsAfterProcess} -> ${state.profileCalls})`);
      }
      const after = await page.evaluate(() => sessionStorage.getItem('mays.session-recovery.v1:guest') ?? '');
      if (!after.includes('React')) throw new Error('restored recovery profile missing after reload');
      await checkOverflowAndTouch(page, `J01@${width}`, ['#find-btn']);
      record('J01_SESSION_RECOVERY', width, 'PASS', `profileCalls=${callsAfterProcess} afterReload=${state.profileCalls}`);
    } catch (error) {
      record('J01_SESSION_RECOVERY', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J02 watchlist
// ---------------------------------------------------------------------------
async function scenarioJ02(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await search(page, 'React');
      const card = resultCardFor(page, JOBS.react.title);
      await card.getByRole('button', { name: `Stelle merken: ${JOBS.react.title}` }).click();
      await page.getByText('1 gemerkt').waitFor({ state: 'visible', timeout: 5000 });
      const watchCard = page.locator('.watchlist-card').filter({ hasText: JOBS.react.title }).first();
      await watchCard.waitFor({ state: 'visible', timeout: 5000 });
      const stored = await page.evaluate(() => sessionStorage.getItem('mays.session-recovery.v1:guest') ?? '');
      if (!stored.includes(JOBS.react.title) || !stored.includes(JOBS.react.slug)) throw new Error('watchlist not persisted in recovery payload');
      const apiBeforeNewSearch = state.api.length;

      await page.fill('#skills', 'Java');
      await page.locator('#find-btn').click();
      await page.locator('.remaining-card, .match-card').filter({ hasText: JOBS.java.title }).first().waitFor({ state: 'visible', timeout: 15000 });
      await page.getByText('1 gemerkt').waitFor({ state: 'visible', timeout: 5000 });
      const survived = page.locator('.watchlist-card').filter({ hasText: JOBS.react.title }).first();
      await survived.waitFor({ state: 'visible', timeout: 5000 });
      if (!(await survived.innerText()).includes('Acceptance GmbH')) throw new Error('watchlist card lost job info');
      if (state.api.slice(apiBeforeNewSearch).some((entry) => entry.includes('/api/match') || entry.includes('/api/profile'))) {
        throw new Error('watchlist/search triggered unexpected AI call');
      }
      await survived.getByRole('button', { name: `Details: ${JOBS.react.title}` }).click();
      await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 5000 });
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden', timeout: 5000 });
      await survived.getByRole('button', { name: `Stelle von der Merkliste entfernen: ${JOBS.react.title}` }).click();
      await page.getByText('0 gemerkt').waitFor({ state: 'visible', timeout: 5000 });
      if (await page.locator('.watchlist-card').count()) throw new Error('watchlist card remained after removal');
      await checkOverflowAndTouch(page, `J02@${width}`, ['#find-btn']);
      record('J02_WATCHLIST', width, 'PASS', `jobsCalls=${state.jobsCalls} noAI=true`);
    } catch (error) {
      record('J02_WATCHLIST', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J03 ATS cockpit
// ---------------------------------------------------------------------------
async function scenarioJ03(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, height: 1000 });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await page.goto(`${BASE}/tests/e2e/ats-cockpit-harness.html?lang=de`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('heading', { name: 'ATS-Bewertung', exact: true }).waitFor({ state: 'visible', timeout: 20000 });

      for (const label of ['Pflichtbereich', 'Optional']) {
        if (!(await page.getByText(label).count())) throw new Error(`section badge missing: ${label}`);
      }
      const tipsToggle = page.getByRole('button', { name: 'Ein-/ausblenden: Bewerbungshinweise' });
      if ((await tipsToggle.getAttribute('aria-expanded')) !== 'false') throw new Error('optional section not collapsed');
      await tipsToggle.click();
      if ((await tipsToggle.getAttribute('aria-expanded')) !== 'true') throw new Error('optional section did not expand');
      if (!(await page.locator(`[id="${await tipsToggle.getAttribute('aria-controls')}"]`).isVisible())) throw new Error('optional section content not visible');
      await tipsToggle.click();

      const aiToggle = page.getByRole('button', { name: 'Ein-/ausblenden: KI-formulierte Erläuterung' });
      await aiToggle.click();
      await page.getByRole('button', { name: 'Mit KI bewerten' }).click();
      const consent = page.locator('.consent-gate');
      await consent.waitFor({ state: 'visible', timeout: 10000 });
      const inside = await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        const gate = document.querySelector('.consent-gate');
        return Boolean(dialog && gate && dialog.contains(gate));
      });
      if (!inside) throw new Error('consent gate not inside dialog');
      await page.locator('.consent-gate input[type="checkbox"]').check();
      await page.getByRole('button', { name: 'Weiter' }).click();
      await page.getByRole('radio', { name: 'Model B' }).waitFor({ state: 'visible', timeout: 10000 });
      await page.getByRole('radio', { name: 'Model B' }).click();
      const startBtn = page.getByRole('button', { name: 'Mit ausgewähltem Modell bewerten' });
      if (!(await startBtn.isVisible()) || !(await startBtn.isEnabled())) throw new Error('model start button missing/disabled');
      await startBtn.click();
      await page.getByText('EVIDENCE_CLARIFICATION').waitFor({ state: 'visible', timeout: 10000 });

      const beforeReeval = state.api.filter((entry) => entry.includes('/api/ats-analysis')).length;
      const addSkill = page.getByRole('button', { name: 'Zum ATS-Profil hinzufügen' }).first();
      await addSkill.waitFor({ state: 'visible', timeout: 10000 });
      await addSkill.click();
      await page.getByText('Skill hinzugefügt').waitFor({ state: 'visible', timeout: 15000 });
      await page.getByText('Im ATS-Profil vorhanden').first().waitFor({ state: 'visible', timeout: 10000 });
      const afterReeval = state.api.filter((entry) => entry.includes('/api/ats-analysis')).length;
      if (afterReeval <= beforeReeval) throw new Error('skill confirm did not re-evaluate');
      if (state.api.some((entry) => entry.includes('/api/profile'))) throw new Error('unexpected /api/profile call');
      await checkOverflowAndTouch(page, `J03@${width}`, ['.ats-modal-close']);
      record('J03_ATS_COCKPIT', width, 'PASS', `sections=ok consent=ok modelStart=ok skillConfirm=${beforeReeval}->${afterReeval}`);
    } catch (error) {
      record('J03_ATS_COCKPIT', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J04 application handoff
// ---------------------------------------------------------------------------
async function createDraftFromSearch(page) {
  const card = resultCardFor(page, JOBS.react.title);
  await card.getByRole('button', { name: 'Als beworben eintragen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Als beworben eintragen' });
  await dialog.waitFor({ state: 'visible', timeout: 10000 });
  const titleInput = dialog.getByLabel('Stellenbezeichnung (optional)');
  const prefilledTitle = await titleInput.inputValue();
  const prefilledCompany = await dialog.getByLabel('Unternehmen (optional)').inputValue();
  const descriptionValue = await dialog.getByLabel('Stellenbeschreibung').inputValue();
  if (prefilledTitle !== JOBS.react.title || prefilledCompany !== JOBS.react.company_name) {
    throw new Error(`prefill mismatch title=${prefilledTitle} company=${prefilledCompany}`);
  }
  if (!descriptionValue.includes('React-Anwendungen')) throw new Error('full long description not prefilled');
  await titleInput.fill(`${JOBS.react.title} (edited)`);
  await dialog.getByRole('button', { name: 'Als Entwurf anlegen' }).click();
  await dialog.waitFor({ state: 'hidden', timeout: 10000 });
  await page.getByText('Bewerbung in der Bewerbungsverwaltung als Entwurf gespeichert.').waitFor({ state: 'visible', timeout: 10000 });
  const statusButton = resultCardFor(page, JOBS.react.title).getByRole('button', { name: /Bewerbung öffnen:/ });
  await statusButton.waitFor({ state: 'visible', timeout: 10000 });
  const statusName = await statusButton.getAttribute('aria-label');
  if (!statusName?.includes('Entwurf')) throw new Error(`draft status badge mismatch: ${statusName}`);
}

async function scenarioJ04(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, auth: userFor('acc-user-a', 'token-a', 'Acceptance A') });
    try {
      const page = await context.newPage();
      await installRoutes(page);
      await search(page, 'React');
      await createDraftFromSearch(page);
      const statusButton = resultCardFor(page, JOBS.react.title).getByRole('button', { name: /Bewerbung öffnen:/ });
      await statusButton.click();
      await page.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
      await page.getByRole('heading', { name: `${JOBS.react.title} (edited)` }).first().waitFor({ state: 'visible', timeout: 15000 });
      const statusSection = page.locator('.applications-status-actions');
      await statusSection.getByRole('button', { name: 'Beworben / Antwort ausstehend' }).click();
      await page.getByRole('button', { name: 'Ja, als versendet markieren' }).click();
      await page.locator('.applications-status-pill--submitted').first().waitFor({ state: 'visible', timeout: 10000 });
      await clickNavSearch(page, width);
      await page.waitForURL(/\/search$/, { timeout: 10000 });
      await resultCardFor(page, JOBS.react.title).getByRole('button', { name: /Bewerbung öffnen:.*Beworben/ }).waitFor({ state: 'visible', timeout: 10000 });
      await checkOverflowAndTouch(page, `J04@${width}`, ['#find-btn']);
      record('J04_APPLICATION_HANDOFF', width, 'PASS', 'prefill→edit→draft→submitted→status in results');
    } catch (error) {
      record('J04_APPLICATION_HANDOFF', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J05 letter integration into existing application
// ---------------------------------------------------------------------------
async function scenarioJ05(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, auth: userFor('acc-user-a', 'token-a', 'Acceptance A') });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await search(page, 'React');
      await createDraftFromSearch(page);
      const card = resultCardFor(page, JOBS.react.title);
      await card.getByRole('button', { name: 'Anschreiben erstellen' }).click();
      const letterDialog = page.getByRole('dialog', { name: 'Bewerbungsschreiben' });
      await letterDialog.waitFor({ state: 'visible', timeout: 10000 });
      await letterDialog.getByRole('button', { name: 'Anschreiben generieren' }).click();
      const editor = letterDialog.getByRole('textbox', { name: 'Bearbeitbares Anschreiben' });
      await editor.waitFor({ state: 'visible', timeout: 15000 });
      if ((await editor.inputValue()).length === 0) throw new Error('generated letter empty');
      await letterDialog.getByRole('button', { name: 'Anschreiben in Bewerbungsverwaltung übernehmen' }).click();
      const handoff = page.getByRole('dialog', { name: 'In Bewerbungsverwaltung übernehmen' });
      await handoff.waitFor({ state: 'visible', timeout: 10000 });
      const notes = handoff.getByLabel('Persönliche Notizen');
      await notes.fill('Letter integration note');
      await handoff.getByRole('button', { name: 'Änderungen speichern' }).click();
      await handoff.waitFor({ state: 'hidden', timeout: 10000 });
      await page.getByText('Bewerbung in der Bewerbungsverwaltung aktualisiert.').waitFor({ state: 'visible', timeout: 10000 });
      await resultCardFor(page, JOBS.react.title).getByRole('button', { name: /Bewerbung öffnen:/ }).click();
      await page.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
      await page.getByRole('tab', { name: 'Dokumente' }).click();
      const versionLine = page.locator('p').filter({ hasText: /Anschreiben-Versionen:/ }).last();
      await versionLine.waitFor({ state: 'visible', timeout: 10000 });
      const versionLineText = (await versionLine.innerText()).replace(/\u00a0/g, ' ').trim();
      if (!/^Anschreiben-Versionen:\s*1$/.test(versionLineText)) throw new Error(`expected exactly one cover-letter version, got ${JSON.stringify(versionLineText)}`);
      // The adopted letter lives in the cover-letter version <details> (closed
      // by default), so innerText of the cockpit does not include it. Open the
      // actual version entry and verify the adopted content is rendered.
      const letterSection = page.locator('section').filter({
        has: page.locator('p', { hasText: 'Anschreiben-Versionen:' }),
      }).last();
      const versionDetails = letterSection.locator('details');
      if ((await versionDetails.count()) !== 1) {
        throw new Error(`expected one cover-letter version entry, got ${await versionDetails.count()}`);
      }
      await versionDetails.locator('summary').click();
      const versionLetter = versionDetails.locator('pre.applications-cover-letter');
      await versionLetter.waitFor({ state: 'visible', timeout: 5000 });
      const versionLetterText = (await versionLetter.innerText()).trim();
      if (!versionLetterText.includes('Synthetic cover letter text for acceptance.')) {
        throw new Error(`adopted letter content missing: ${JSON.stringify(versionLetterText.slice(0, 120))}`);
      }
      const statusSection = page.locator('.applications-status-pill').first();
      if (!(await statusSection.innerText()).includes('Entwurf')) throw new Error('status changed unexpectedly after letter adoption');
      if (state.coverLetterCalls !== 1) throw new Error(`unexpected cover-letter calls ${state.coverLetterCalls}`);
      record('J05_LETTER_INTEGRATION', width, 'PASS', 'existing app adopt + 1 version + status draft');
    } catch (error) {
      record('J05_LETTER_INTEGRATION', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J06 saved CV download in LetterModal
// ---------------------------------------------------------------------------
async function scenarioJ06(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, auth: userFor('acc-user-a', 'token-a', 'Acceptance A') });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await search(page, 'React');
      await resultCardFor(page, JOBS.react.title).getByRole('button', { name: 'Anschreiben erstellen' }).click();
      const letterDialog = page.getByRole('dialog', { name: 'Bewerbungsschreiben' });
      await letterDialog.waitFor({ state: 'visible', timeout: 10000 });
      await letterDialog.getByRole('button', { name: 'Anschreiben generieren' }).click();
      const editor = letterDialog.getByRole('textbox', { name: 'Bearbeitbares Anschreiben' });
      await editor.waitFor({ state: 'visible', timeout: 15000 });
      const savedHeading = letterDialog.getByRole('heading', { name: 'Ihre gespeicherten Lebensläufe' });
      await savedHeading.waitFor({ state: 'visible', timeout: 15000 });
      const section = letterDialog.locator('.letter-saved-cvs');
      if (!(await section.innerText()).includes(SAVED_CV.filename)) throw new Error('saved CV filename not shown');
      const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
      await section.getByRole('button', { name: 'Herunterladen' }).click();
      const download = await downloadPromise;
      const downloadPath = await download.path();
      const bytes = fs.readFileSync(downloadPath);
      if (!bytes.equals(CV_BYTES)) throw new Error(`downloaded bytes differ (${bytes.length} vs ${CV_BYTES.length})`);
      if (!(await letterDialog.isVisible())) throw new Error('letter modal closed after CV download');
      if ((await editor.inputValue()).length === 0) throw new Error('letter editor lost content after CV download');
      if (state.s3Downloads !== 1) throw new Error(`expected one presigned download, got ${state.s3Downloads}`);
      if (state.coverLetterCalls !== 1) throw new Error(`letter regenerated unexpectedly (${state.coverLetterCalls})`);
      record('J06_CV_DOWNLOAD', width, 'PASS', `bytesEqual=true modalOpen=true size=${bytes.length}`);
    } catch (error) {
      record('J06_CV_DOWNLOAD', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J07 MOCEF exchange
// ---------------------------------------------------------------------------
async function downloadTextFromClick(page, click) {
  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await click();
  const download = await downloadPromise;
  const filePath = await download.path();
  return fs.readFileSync(filePath, 'utf8');
}

async function scenarioJ07(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, height: 1100 });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await page.goto(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html?scenario=mocef&lang=de`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).click();
      const panel = page.locator('#mocef-workspace-panel');
      await panel.waitFor({ state: 'visible', timeout: 15000 });
      await panel.getByRole('checkbox', { name: 'Synthetic Role' }).check();
      const salary = panel.getByLabel('Gehaltsvorstellung und -angebot');
      if (await salary.isChecked()) throw new Error('salary opt-in must default off');

      const defaultExport = await downloadTextFromClick(page, () => panel.getByRole('button', { name: 'Auswahl exportieren' }).click());
      if (!defaultExport.includes('acc-mocef-local-1')) throw new Error('default export missing selected app');
      if (defaultExport.includes('65000') || /"salary"\s*:/.test(defaultExport)) throw new Error('salary exported without opt-in');

      await salary.check();
      const salaryExport = await downloadTextFromClick(page, () => panel.getByRole('button', { name: 'Auswahl exportieren' }).click());
      if (!salaryExport.includes('65000')) throw new Error('salary missing after opt-in');
      await salary.uncheck();

      const fixture = await page.evaluate(() => window.__accMocef);
      await panel.getByRole('tab', { name: 'Import-Vorschau' }).click();
      const textarea = panel.getByLabel('MOCEF-Markdown einfügen');
      await textarea.fill(fixture.changes);
      await panel.getByRole('button', { name: 'Prüfen und Vorschau anzeigen' }).click();
      await panel.locator('.mocef-preview').waitFor({ state: 'visible', timeout: 15000 });
      const previewText = await panel.locator('.mocef-preview').innerText();
      if (!/(Neu|Update|Aktualisieren)/.test(previewText)) throw new Error(`preview statuses missing: ${previewText.slice(0, 200)}`);
      const beforeApply = await page.getByTestId('mocef-state').innerText();
      if (!beforeApply.includes('"count":1') || !beforeApply.includes('SECRET NOTE 42')) throw new Error(`preview mutated state: ${beforeApply}`);
      await panel.getByRole('checkbox', { name: 'Ich habe die Vorschau geprüft und bestätige die ausgewählten Änderungen.' }).check();
      await panel.getByRole('button', { name: 'Bestätigten Import anwenden' }).click();
      await page.getByText('Der Import wurde atomar im Session-Repository angewendet.').waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForFunction(() => {
        const text = document.querySelector('[data-testid="mocef-state"]')?.textContent ?? '';
        return text.includes('"count":2') && text.includes('APPLIED FROM PREVIEW');
      }, null, { timeout: 10000 });

      await textarea.fill(fixture.conflict);
      await panel.getByRole('button', { name: 'Prüfen und Vorschau anzeigen' }).click();
      const conflicts = panel.getByRole('region', { name: 'Konflikte' });
      await conflicts.waitFor({ state: 'visible', timeout: 15000 });
      if (!(await panel.getByRole('button', { name: 'Bestätigten Import anwenden' }).isDisabled())) throw new Error('conflict import apply not disabled');
      const conflictReport = await downloadTextFromClick(page, () => conflicts.getByRole('button', { name: 'Konfliktbericht herunterladen' }).click());
      if (!conflictReport.includes('conflict_report') && !conflictReport.includes('"kind": "conflict"') && !conflictReport.includes('"kind":"conflict"')) {
        throw new Error('downloaded conflict report lacks conflict envelope');
      }
      if (conflictReport.includes('SHOULD NOT OVERWRITE') || conflictReport.includes('SECRET NOTE 42')) {
        throw new Error('conflict report leaked private content');
      }
      const afterConflict = await page.getByTestId('mocef-state').innerText();
      if (!afterConflict.includes('APPLIED FROM PREVIEW')) throw new Error('conflict overwrote state');
      if (state.api.length > 0) throw new Error(`MOCEF triggered API calls: ${state.api.join(',')}`);
      await checkOverflowAndTouch(page, `J07@${width}`, ['#mocef-tab-export']);
      record('J07_MOCEF_EXCHANGE', width, 'PASS', 'export salary opt-in preview conflict report roundtrip');
    } catch (error) {
      record('J07_MOCEF_EXCHANGE', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J08/J16 browser history
// ---------------------------------------------------------------------------
async function scenarioJ08(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, auth: userFor('acc-user-a', 'token-a', 'Acceptance A') });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      const stepLog = [];
      const navLog = [];
      const navSteps = [];
      const historySteps = [];
      let apiCursor = 0;
      page.on('framenavigated', (frame) => {
        if (frame === page.mainFrame()) navLog.push(frame.url());
      });
      const mark = (label) => {
        const added = state.api.slice(apiCursor);
        const events = state.apiEvents.slice(apiCursor);
        apiCursor = state.api.length;
        const url = page.url();
        const current = new URL(url);
        stepLog.push(`${label}:${added.length ? added.join('+') : 'none'}@${current.pathname}${current.search}${current.hash}`);
        navSteps.push({ label, events, url, endedAt: Date.now() });
      };
      const captureHistoryStep = async (label, action, options = {}) => {
        const startedAt = Date.now();
        await action();
        if (options.waitForSelector) {
          await page.locator(options.waitForSelector).first().waitFor({ state: 'visible', timeout: 15000 });
        }
        await page.waitForTimeout(options.settle ?? 350);
        const added = state.api.slice(apiCursor);
        const events = state.apiEvents.slice(apiCursor);
        apiCursor = state.api.length;
        const url = page.url();
        const parsed = new URL(url);
        stepLog.push(`${label}:${added.length ? added.join('+') : 'none'}@${parsed.pathname}${parsed.search}${parsed.hash}`);
        historySteps.push({ label, startedAt, endedAt: Date.now(), added, events, url });
      };
      await search(page, 'React');
      // Wait for the OIDC auth state + its initial profile consent probe to settle before
      // measuring navigation-triggered API traffic.
      const authDeadline = Date.now() + 5000;
      while (Date.now() < authDeadline && !state.api.some((entry) => entry.includes('/api/ris/consents'))) {
        await page.waitForTimeout(100);
      }
      await page.waitForTimeout(400);
      mark('after-initial-settle');
      await clickNavProfile(page, width);
      await page.waitForURL(/\/profil/, { timeout: 10000 });
      await page.getByRole('heading', { name: 'Profil' }).first().waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(250);
      mark('after-nav-profile');
      const profileQuietCursor = apiCursor;
      await page.waitForTimeout(350);
      const profileQuietCalls = state.api.slice(profileQuietCursor);
      if (profileQuietCalls.length > 0) {
        throw new Error(`render loop / repeated API call after profile overview open: ${profileQuietCalls.join(',')} | steps=${stepLog.join(' ; ')}`);
      }
      await openProfileApplications(page, width);
      await page.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
      await page.waitForTimeout(200);
      mark('after-open-applications');
      const mocefLink = page.getByRole('link', { name: 'MOCEF-Bewerbungsaustausch' });
      await mocefLink.click();
      await page.waitForURL(/\/profil\?tab=applications#mocef-workspace/, { timeout: 10000 });
      await page.waitForTimeout(200);
      mark('after-mocef-link');
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).click();
      await page.getByRole('tab', { name: 'Import-Vorschau' }).click();
      await page.waitForURL(/mocef=import|tab=applications/, { timeout: 5000 });
      await page.waitForTimeout(600);
      mark('baseline-before-history');
      const apiCountBeforeNav = state.api.length;

      await captureHistoryStep('after-goBack-1', () => page.goBack(), { settle: 400 });
      // Browser back returns to the profile overview: this is the one allowed
      // trigger for the documented consent-status read of the overview widget.
      await captureHistoryStep('after-goBack-2', () => page.goBack(), {
        waitForSelector: '.dashboard-v2__profile-card',
        settle: 650,
      });
      // Render-loop guard: after the overview has settled, no repeated consent
      // read (or any other API call) may follow for the same overview open.
      const quietCursor = apiCursor;
      await page.waitForTimeout(700);
      const quietCalls = state.api.slice(quietCursor);
      if (quietCalls.length > 0) {
        throw new Error(`render loop / repeated API call after overview open: ${quietCalls.join(',')} | steps=${stepLog.join(' ; ')}`);
      }
      await captureHistoryStep('after-goForward-1', () => page.goForward(), { settle: 400 });
      await captureHistoryStep('after-goForward-2', () => page.goForward(), { settle: 550 });
      const afterForward = page.url();
      if (new URL(afterForward).pathname !== '/profil') throw new Error(`history left profile route: ${afterForward}`);
      if (await page.locator('.landing-hero, .lp2-hero-content').count()) throw new Error('landing page rendered during history navigation');
      await page.getByRole('button', { name: /MOCEF-Arbeitsbereich/ }).first().waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForTimeout(400);

      // CONTRACT (owner decision):
      // A single GET /api/ris/consents is allowed ONLY when the profile
      // overview opens (mounted StorageConsentOverview widget). There is no
      // blanket API exception: every other /api/** call in the history steps
      // fails, a consent read on any non-overview step fails, more than one
      // consent read for one overview open fails, and the read must be proven
      // to happen while the overview widget is mounted (trigger + timing).
      const isOverviewUrl = (rawUrl) => {
        const parsed = new URL(rawUrl);
        return parsed.pathname === '/profil' && (parsed.search === '' || parsed.search === '?tab=overview');
      };
      const historyEvents = state.apiEvents.slice(apiCountBeforeNav);
      const consentEvents = historyEvents.filter((event) => event.method === 'GET' && event.pathname === '/api/ris/consents');
      const forbiddenHistoryEvents = historyEvents.filter((event) => !(event.method === 'GET' && event.pathname === '/api/ris/consents'));
      if (forbiddenHistoryEvents.length > 0) {
        throw new Error(`history triggered forbidden API calls: ${forbiddenHistoryEvents.map((e) => `${e.method} ${e.pathname}`).join(',')} | steps=${stepLog.join(' ; ')} | documentNavigations=${navLog.join(' ; ')}`);
      }
      if (state.api.length !== apiCursor) {
        throw new Error(`unexpected late API traffic after history steps: ${state.api.slice(apiCursor).join(',')} | steps=${stepLog.join(' ; ')}`);
      }
      const overviewSteps = historySteps.filter((step) => isOverviewUrl(step.url));
      if (overviewSteps.length !== 1) {
        throw new Error(`history sequence expected exactly one profile overview open, got ${overviewSteps.length} (${overviewSteps.map((step) => step.url).join(', ')}) | steps=${stepLog.join(' ; ')}`);
      }
      const overviewStep = overviewSteps[0];
      if (overviewStep.events.length !== 1
        || overviewStep.events[0].method !== 'GET'
        || overviewStep.events[0].pathname !== '/api/ris/consents') {
        throw new Error(`profile overview open must trigger exactly 1 GET /api/ris/consents, got [${overviewStep.events.map((e) => `${e.method} ${e.pathname}`).join(', ')}] | steps=${stepLog.join(' ; ')}`);
      }
      if (consentEvents.length !== 1) {
        throw new Error(`expected exactly one consent status read across history, got ${consentEvents.length} | steps=${stepLog.join(' ; ')}`);
      }
      const consent = consentEvents[0];
      if (consent.at < overviewStep.startedAt || consent.at > overviewStep.endedAt) {
        throw new Error(`consent read timing outside the overview-open step window (delta=${consent.at - overviewStep.startedAt}ms) | steps=${stepLog.join(' ; ')}`);
      }
      if (!consent.pageUrl) throw new Error('consent read missing recorded page URL');
      const requestUrl = new URL(consent.pageUrl);
      if (requestUrl.pathname !== '/profil' || !(requestUrl.search === '' || requestUrl.search === '?tab=overview')) {
        throw new Error(`consent read occurred while page URL was ${consent.pageUrl}, not the profile overview`);
      }
      const dom = consent.dom;
      if (!dom
        || dom.pathname !== '/profil'
        || !(dom.search === '' || dom.search === '?tab=overview')
        || dom.storageNotice !== true
        || dom.applicationsActive !== false
        || dom.overviewCard !== true) {
        throw new Error(`consent read not proven to be triggered by the overview mount (dom=${JSON.stringify(dom)})`);
      }
      for (const step of historySteps) {
        if (step === overviewStep) continue;
        if (step.events.length !== 0) {
          throw new Error(`history step ${step.label} (${step.url}) triggered API calls: ${step.events.map((e) => `${e.method} ${e.pathname}`).join(',')}`);
        }
      }
      // Apply the same contract to the earlier navigation steps after the
      // startup settle: only opening the profile overview may read consent.
      for (const step of navSteps) {
        if (step.label === 'after-initial-settle') continue;
        const stepConsent = step.events.filter((event) => event.method === 'GET' && event.pathname === '/api/ris/consents');
        const stepOther = step.events.filter((event) => !(event.method === 'GET' && event.pathname === '/api/ris/consents'));
        if (stepOther.length > 0) {
          throw new Error(`navigation step ${step.label} triggered forbidden API calls: ${stepOther.map((e) => `${e.method} ${e.pathname}`).join(',')} | steps=${stepLog.join(' ; ')}`);
        }
        if (isOverviewUrl(step.url)) {
          if (stepConsent.length !== 1) {
            throw new Error(`overview open ${step.label} triggered ${stepConsent.length} consent reads, expected exactly 1 | steps=${stepLog.join(' ; ')}`);
          }
          const event = stepConsent[0];
          const stepDom = event.dom;
          if (event.at > step.endedAt
            || !event.pageUrl
            || !stepDom
            || stepDom.pathname !== '/profil'
            || !(stepDom.search === '' || stepDom.search === '?tab=overview')
            || stepDom.storageNotice !== true
            || stepDom.applicationsActive !== false
            || stepDom.overviewCard !== true) {
            throw new Error(`overview step ${step.label} consent read not proven to be triggered by the overview mount (dom=${JSON.stringify(stepDom)})`);
          }
        } else if (stepConsent.length > 0) {
          throw new Error(`navigation step ${step.label} (${step.url}) triggered consent read outside the overview`);
        }
      }
      if (!page.url().includes('/profil')) throw new Error(`unexpected route after history: ${page.url()}`);
      record(
        'J08_J16_HISTORY',
        width,
        'PASS',
        `search→applications→MOCEF goBack/goForward, no landing, no forbidden API; overview-mount consent reads=${consentEvents.length}/1 (step=${overviewStep.label}, delta=${consent.at - overviewStep.startedAt}ms, storageNotice=true, applicationsActive=false, quietLoop=ok) | steps=${stepLog.join(' ; ')}`,
      );
    } catch (error) {
      record('J08_J16_HISTORY', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J09 privacy
// ---------------------------------------------------------------------------
function recoveryRecord(identityKey, dataOverrides, now = Date.now()) {
  return JSON.stringify({
    schemaVersion: 1,
    createdAt: now,
    expiresAt: now + 12 * 60 * 60 * 1000,
    identityKey,
    data: {
      documents: [],
      selectedDocumentIds: [],
      consentGiven: false,
      anonymizationMode: 'anonymized',
      processingGoal: 'ats',
      selectedSkills: [],
      suggestedProfile: null,
      cvProfile: null,
      selectedProfile: null,
      selectedSavedSearchId: null,
      activeAtsEntryId: null,
      cvBuckets: {},
      manualProfiles: [],
      ...dataOverrides,
    },
  });
}

function watchlistEntry(slug, title) {
  return JSON.stringify({
    slug,
    title,
    company_name: 'Privacy GmbH',
    location: ['Berlin'],
    url: 'https://example.invalid/jobs/' + slug,
    source: ['arbeitnow'],
  });
}

function careerContextRecord(factStatement) {
  return JSON.stringify({
    format: 'mays.career-context',
    schemaVersion: 1,
    documentId: 'privacy-fixture',
    language: 'de',
    asOf: '2026-12-15',
    reviewStatus: 'pending_user_review',
    sources: [{ id: 'src-user', type: 'user_statement', label: 'Synthetic', synthetic: true, sensitivity: 'personal' }],
    facts: [{
      id: 'fact-foreign', category: 'skill', statement: factStatement,
      evidenceStatus: 'self_reported', sourceIds: ['src-user'],
      reviewStatus: 'pending_user_review', synthetic: true,
    }],
    derivedMetrics: [], researchReferences: [], researchFindings: [], recommendations: [], openQuestions: [],
  });
}

async function scenarioJ09(browser) {
  for (const width of WIDTHS) {
    // 1) expired TTL is discarded fail-safe
    let context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      await installRoutes(page);
      await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await page.locator('#search-form').waitFor({ timeout: 15000 });
      await page.evaluate((record) => {
        sessionStorage.setItem('mays.session-recovery.v1:guest', record);
      }, recoveryRecord('guest', {
        watchlist: [watchlistEntry('ttl-job', 'TTL FOREIGN JOB')],
      }, Date.now() - 13 * 60 * 60 * 1000));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('#search-form').waitFor({ timeout: 15000 });
      await page.waitForTimeout(500);
      const left = await page.evaluate(() => sessionStorage.getItem('mays.session-recovery.v1:guest'));
      if (left !== null) throw new Error('expired recovery record not discarded');
      if (await page.getByText('TTL FOREIGN JOB').count()) throw new Error('expired TTL data shown');
      await context.close();
      context = null;

      // 2) identity switch purges foreign profile/watchlist and does not restore foreign data
      const userB = userFor('acc-user-b', 'token-b', 'Acceptance B');
      const keyA = JSON.stringify([AUTHORITY, 'acc-user-a']);
      const keyB = JSON.stringify([AUTHORITY, 'acc-user-b']);
      context = await newContext(browser, { width, auth: userB });
      const pageB = await context.newPage();
      let state = await installRoutes(pageB);
      await pageB.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await pageB.locator('#search-form').waitFor({ timeout: 15000 });
      await pageB.waitForTimeout(500);
      await pageB.evaluate(({ keyA, keyB, recA, recB, careerA, careerB }) => {
        sessionStorage.setItem(`mays.session-recovery.v1:${keyA}`, recA);
        sessionStorage.setItem(`mays.session-recovery.v1:${keyB}`, recB);
        sessionStorage.setItem(`mays.career-context.session.v1:${keyA}`, careerA);
        sessionStorage.setItem(`mays.career-context.session.v1:${keyB}`, careerB);
      }, {
        keyA, keyB,
        recA: recoveryRecord(keyA, { watchlist: [watchlistEntry('foreign-job', 'FOREIGN WATCHLIST TITLE')] }),
        recB: recoveryRecord(keyB, { watchlist: [watchlistEntry('own-b-job', 'OWN B WATCHLIST TITLE')] }),
        careerA: careerContextRecord('FOREIGN CAREER FACT'),
        careerB: careerContextRecord('OWN B CAREER FACT'),
      });
      await pageB.reload({ waitUntil: 'domcontentloaded' });
      await pageB.locator('#search-form').waitFor({ timeout: 15000 });
      await pageB.getByText('OWN B WATCHLIST TITLE').waitFor({ state: 'visible', timeout: 15000 });
      if (await pageB.getByText('FOREIGN WATCHLIST TITLE').count()) throw new Error('foreign watchlist restored for user B');
      const foreignRecoveryExists = await pageB.evaluate(({ keyA }) => sessionStorage.getItem(`mays.session-recovery.v1:${keyA}`) !== null, { keyA });
      if (foreignRecoveryExists) throw new Error('foreign user A recovery key not purged');
      if ((await pageB.evaluate(() => sessionStorage.getItem('mays.session-recovery.v1:guest'))) !== null) {
        throw new Error('guest recovery survived identity switch');
      }

      // 3) foreign career context purged in applications view and not exported
      await clickNavProfile(pageB, width);
      await pageB.waitForURL(/\/profil/, { timeout: 10000 });
      await openProfileApplications(pageB, width);
      await pageB.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
      await pageB.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).waitFor({ state: 'visible', timeout: 15000 });
      const careerAExists = await pageB.evaluate(({ keyA }) => sessionStorage.getItem(`mays.career-context.session.v1:${keyA}`) !== null, { keyA });
      if (careerAExists) throw new Error('foreign career context key not purged');
      const careerExport = pageB.getByRole('button', { name: 'Aktuellen Kontext exportieren' });
      if (await careerExport.count()) {
        await careerExport.click();
        const exported = await pageB.getByLabel('Markdown-Import').inputValue();
        if (exported.includes('FOREIGN CAREER FACT')) throw new Error('foreign career context exported');
      }

      // 4) consent withdrawal purges matching CV slice while keeping watchlist
      const records = await pageB.evaluate(({ keyB }) => {
        const raw = sessionStorage.getItem(`mays.session-recovery.v1:${keyB}`);
        return raw ? JSON.parse(raw) : null;
      }, { keyB });
      if (!records) throw new Error('own B recovery record lost before consent test');
      const cvRecord = recoveryRecord(keyB, {
        documents: [{ id: 'cv-1', name: 'cv.pdf', size: 1234, selected: true, hash: 'hash-1', processedAt: 1000 }],
        selectedDocumentIds: ['cv-1'],
        consentGiven: true,
        cvBuckets: { 'hash-1': { expiresAt: Date.now() + 12 * 60 * 60 * 1000, searchProfiles: [], atsProfiles: [] } },
        watchlist: [watchlistEntry('own-b-job', 'OWN B WATCHLIST TITLE')],
      });
      await pageB.evaluate(({ keyB, cvRecord }) => {
        sessionStorage.setItem(`mays.session-recovery.v1:${keyB}`, cvRecord);
      }, { keyB, cvRecord });
      state.cvConsent = 'WITHDRAWN';
      const page2 = await context.newPage();
      await installRoutes(page2);
      await page2.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await page2.locator('#search-form').waitFor({ timeout: 15000 });
      await page2.evaluate(() => {
        const ch = new BroadcastChannel('mj-tab-session-integrity-v1');
        ch.postMessage({ kind: 'control', control: 'consent-changed', source: 'acceptance-other-tab' });
        setTimeout(() => ch.close(), 100);
      });
      await pageB.waitForTimeout(1000);
      const pruned = await pageB.evaluate(({ keyB }) => {
        const raw = sessionStorage.getItem(`mays.session-recovery.v1:${keyB}`);
        return raw ? JSON.parse(raw) : null;
      }, { keyB });
      if (pruned) {
        if (pruned.data.documents.length !== 0 || Object.keys(pruned.data.cvBuckets).length !== 0) {
          throw new Error('CV slice not purged after consent withdrawal');
        }
        if (!(pruned.data.watchlist ?? []).some((entry) => entry.includes('own-b-job'))) {
          throw new Error('watchlist wrongly purged on cv consent withdrawal');
        }
      }
      await page2.close();

      // 5) cross-tab logout clears identity + recovery + foreign UI state
      const page3 = await context.newPage();
      await installRoutes(page3);
      await page3.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await page3.locator('#search-form').waitFor({ timeout: 15000 });
      await page3.evaluate(({ userKey }) => {
        const ch = new BroadcastChannel('mj-tab-session-integrity-v1');
        ch.postMessage({ kind: 'remove', key: userKey, source: 'acceptance-other-tab' });
        setTimeout(() => ch.close(), 100);
      }, { userKey: USER_KEY });
      await pageB.waitForTimeout(1500);
      const afterLogout = await pageB.evaluate(() => ({
        user: sessionStorage.getItem('user:https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O:5hb3f6dj5ialg77jf4blur9g6g'),
        recovery: Object.keys(sessionStorage).filter((key) => key.startsWith('mays.session-recovery.v1')),
        career: Object.keys(sessionStorage).filter((key) => key.startsWith('mays.career-context.session')),
      }));
      const careerValues = await pageB.evaluate(() => Object.keys(sessionStorage)
        .filter((key) => key.startsWith('mays.career-context.session'))
        .map((key) => sessionStorage.getItem(key) ?? ''));
      if (afterLogout.user !== null) throw new Error('identity not cleared on logout');
      if (afterLogout.recovery.length > 0) throw new Error(`recovery survived logout: ${afterLogout.recovery.join(',')}`);
      if (careerValues.some((value) => value.includes('FOREIGN CAREER FACT') || value.includes('OWN B CAREER FACT'))) {
        throw new Error('career context data survived logout');
      }
      if (await pageB.getByText('OWN B WATCHLIST TITLE').count()) throw new Error('watchlist still visible after logout');
      await checkOverflowAndTouch(pageB, `J09@${width}`, ['#find-btn']);
      record('J09_PRIVACY', width, 'PASS', 'TTL/identity/consent-withdraw/logout no foreign data');
    } catch (error) {
      record('J09_PRIVACY', width, 'FAIL', String(error?.message ?? error));
    } finally {
      if (context) await context.close().catch(() => undefined);
    }
  }
}

// ---------------------------------------------------------------------------
// J13 letter cancel
// ---------------------------------------------------------------------------
async function scenarioJ13(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, auth: userFor('acc-user-a', 'token-a', 'Acceptance A') });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await search(page, 'React');
      await resultCardFor(page, JOBS.react.title).getByRole('button', { name: 'Anschreiben erstellen' }).click();
      const letterDialog = page.getByRole('dialog', { name: 'Bewerbungsschreiben' });
      await letterDialog.waitFor({ state: 'visible', timeout: 10000 });
      await letterDialog.getByRole('button', { name: 'Anschreiben generieren' }).click();
      const editor = letterDialog.getByRole('textbox', { name: 'Bearbeitbares Anschreiben' });
      await editor.waitFor({ state: 'visible', timeout: 15000 });
      await editor.fill('Individuell bearbeiteter Brieftext');
      await letterDialog.getByRole('button', { name: 'In Bewerbungsverwaltung übernehmen' }).click();
      const handoff = page.getByRole('dialog', { name: 'In Bewerbungsverwaltung übernehmen' });
      await handoff.waitFor({ state: 'visible', timeout: 10000 });
      await handoff.getByRole('button', { name: 'Abbrechen' }).last().click();
      await handoff.waitFor({ state: 'hidden', timeout: 10000 });
      const restoredEditor = page.getByRole('textbox', { name: 'Bearbeitbares Anschreiben' });
      await restoredEditor.waitFor({ state: 'visible', timeout: 10000 });
      if ((await restoredEditor.inputValue()) !== 'Individuell bearbeiteter Brieftext') throw new Error('letter text lost after cancel');
      if (state.coverLetterCalls !== 1) throw new Error(`AI regenerated after cancel (${state.coverLetterCalls})`);
      if (!(await page.getByRole('button', { name: 'Download .txt' }).isVisible())) throw new Error('letter download unavailable after cancel');
      await letterDialog.getByRole('button', { name: 'Schließen' }).click().catch(async () => {
        await page.keyboard.press('Escape');
      });
      await page.waitForTimeout(300);
      if (await resultCardFor(page, JOBS.react.title).getByRole('button', { name: /Bewerbung öffnen:/ }).count()) {
        throw new Error('cancelled handoff persisted an application');
      }
      record('J13_LETTER_CANCEL', width, 'PASS', 'letter preserved, no regeneration, no persistence');
    } catch (error) {
      record('J13_LETTER_CANCEL', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// J14 retry (partial success + conflict, no extra cover-letter version)
// ---------------------------------------------------------------------------
async function scenarioJ14(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await page.goto(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html?scenario=retry&mode=version_conflict&lang=de`, { waitUntil: 'domcontentloaded' });
      const dialog = page.getByRole('dialog', { name: 'In Bewerbungsverwaltung übernehmen' });
      await dialog.waitFor({ state: 'visible', timeout: 15000 });
      const save = dialog.getByRole('button', { name: 'Änderungen speichern' });
      await save.waitFor({ state: 'visible', timeout: 10000 });
      await save.click();
      await dialog.getByText(/Anschreiben wurde übernommen/).waitFor({ state: 'visible', timeout: 10000 });
      await dialog.getByText('Die Bewerbung wurde zwischenzeitlich geändert. Bitte öffne sie erneut.').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForFunction(() => {
        const stateText = document.querySelector('[data-testid="retry-state"]')?.textContent ?? '';
        return stateText.includes('"versions":1') && stateText.includes('"adoptCount":1') && stateText.includes('"updateCount":1') && stateText.includes('"saved":false');
      }, null, { timeout: 10000 });
      await save.click();
      await page.waitForFunction(() => {
        const stateText = document.querySelector('[data-testid="retry-state"]')?.textContent ?? '';
        return stateText.includes('"versions":1') && stateText.includes('"adoptCount":1') && stateText.includes('"updateCount":2') && stateText.includes('"saved":true') && stateText.includes('"status":"draft"');
      }, null, { timeout: 10000 });
      if (state.api.length > 0) throw new Error(`retry flow triggered API calls: ${state.api.join(',')}`);
      await checkOverflowAndTouch(page, `J14@${width}`, ['button']);
      record('J14_RETRY', width, 'PASS', 'conflict partial success retry, version count stays 1');

      if (width === 1440) {
        const page2 = await context.newPage();
        await installRoutes(page2);
        await page2.goto(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html?scenario=retry&mode=unavailable&lang=de`, { waitUntil: 'domcontentloaded' });
        const dialog2 = page2.getByRole('dialog', { name: 'In Bewerbungsverwaltung übernehmen' });
        await dialog2.waitFor({ state: 'visible', timeout: 15000 });
        await dialog2.getByRole('button', { name: 'Änderungen speichern' }).click();
        await dialog2.getByText(/Anschreiben wurde übernommen/).waitFor({ state: 'visible', timeout: 10000 });
        await page2.waitForFunction(() => {
          const stateText = document.querySelector('[data-testid="retry-state"]')?.textContent ?? '';
          return stateText.includes('"versions":1') && stateText.includes('"adoptCount":1') && stateText.includes('"saved":false');
        }, null, { timeout: 10000 });
        await dialog2.getByRole('button', { name: 'Änderungen speichern' }).click();
        await page2.waitForFunction(() => {
          const stateText = document.querySelector('[data-testid="retry-state"]')?.textContent ?? '';
          return stateText.includes('"versions":1') && stateText.includes('"adoptCount":1') && stateText.includes('"updateCount":2') && stateText.includes('"saved":true');
        }, null, { timeout: 10000 });
        record('J14_RETRY_UNAVAILABLE', 1440, 'PASS', 'partial success retry, version count stays 1');
        await page2.close();
      }
    } catch (error) {
      record('J14_RETRY', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// Responsive matrix 320/390/430/768/1440 (no overflow, touch targets)
// ---------------------------------------------------------------------------
async function scenarioResponsive(browser) {
  for (const width of WIDTHS) {
    let context;
    try {
      context = await newContext(browser, { width, height: 1000, auth: userFor('acc-user-a', 'token-a', 'Acceptance A') });
      const page = await context.newPage();
      await installRoutes(page);
      await search(page, 'React');
      const card = resultCardFor(page, JOBS.react.title);
      const bookmark = card.getByRole('button', { name: `Stelle merken: ${JOBS.react.title}` });
      await bookmark.waitFor({ state: 'visible', timeout: 15000 });
      await checkOverflowAndTouch(page, `responsive search@${width}`, ['.watchlist-toggle, .job-actions button, #find-btn']);
      await clickNavProfile(page, width);
      await page.waitForURL(/\/profil/, { timeout: 10000 });
      await openProfileApplications(page, width);
      await page.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).waitFor({ state: 'visible', timeout: 15000 });
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).click();
      await page.getByRole('tab', { name: 'Export' }).waitFor({ state: 'visible', timeout: 10000 });
      await checkOverflowAndTouch(page, `responsive MOCEF@${width}`, ['#mocef-tab-export', '#mocef-tab-import']);
      record('RESPONSIVE_MATRIX', width, 'PASS', 'search+applications+MOCEF no overflow, touch>=44');
    } catch (error) {
      record('RESPONSIVE_MATRIX', width, 'FAIL', String(error?.message ?? error));
    } finally {
      if (context) await context.close().catch(() => undefined);
    }
  }
}

async function main() {
  await assertPortFree(PORT);
  const server = startVite();
  let browser;
  try {
    await waitForServer(server);
    await mkdir(EVIDENCE_DIR, { recursive: true });
    console.log(`worktree verified on ${BASE}: ${WORKTREE_MARKER} served from ${ROOT}`);
    browser = await chromium.launch({ headless: true });

    await runScenario(browser, 'D9_HELP_COPY', scenarioHelp);
    await runScenario(browser, 'J01_SESSION_RECOVERY', scenarioJ01);
    await runScenario(browser, 'J02_WATCHLIST', scenarioJ02);
    await runScenario(browser, 'J03_ATS_COCKPIT', scenarioJ03);
    await runScenario(browser, 'J04_APPLICATION_HANDOFF', scenarioJ04);
    await runScenario(browser, 'J05_LETTER_INTEGRATION', scenarioJ05);
    await runScenario(browser, 'J06_CV_DOWNLOAD', scenarioJ06);
    await runScenario(browser, 'J07_MOCEF_EXCHANGE', scenarioJ07);
    await runScenario(browser, 'J08_J16_HISTORY', scenarioJ08);
    await runScenario(browser, 'J09_PRIVACY', scenarioJ09);
    await runScenario(browser, 'J13_LETTER_CANCEL', scenarioJ13);
    await runScenario(browser, 'J14_RETRY', scenarioJ14);
    await runScenario(browser, 'RESPONSIVE_MATRIX', scenarioResponsive);

    // Explicit coverage matrix: scenarios not exercised at a width are NOT_RUN.
    const knownScenarios = [
      'D9_HELP_COPY', 'J01_SESSION_RECOVERY', 'J02_WATCHLIST', 'J03_ATS_COCKPIT',
      'J04_APPLICATION_HANDOFF', 'J05_LETTER_INTEGRATION', 'J06_CV_DOWNLOAD',
      'J07_MOCEF_EXCHANGE', 'J08_J16_HISTORY', 'J09_PRIVACY', 'J13_LETTER_CANCEL',
      'J14_RETRY', 'RESPONSIVE_MATRIX',
    ];
    const widths = WIDTHS;
    const matrix = {};
    for (const scenario of knownScenarios) {
      matrix[scenario] = {};
      for (const width of widths) {
        const found = results.find((entry) => entry.scenario === scenario && entry.width === width && entry.status !== 'NOT_RUN');
        matrix[scenario][width] = found ? found.status : 'NOT_RUN';
      }
    }
    console.log('\nCOVERAGE MATRIX (scenario x width)');
    console.log(JSON.stringify(matrix, null, 2));
    await writeFile(path.join(EVIDENCE_DIR, 'coverage.json'), JSON.stringify({ results, matrix }, null, 2));
    if (failures.length) {
      console.error(`\nACCEPTANCE FAILED (${failures.length}):`);
      for (const failure of failures) console.error(` - ${failure}`);
      process.exitCode = 1;
    } else {
      console.log('\nACCEPTANCE PASS');
    }
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    server.kill('SIGTERM');
  }
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exit(1);
});
