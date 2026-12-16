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

// Multi-result search fixture used by the UX watchlist acceptance scenarios
// (several bookmarks). Existing scenarios keep the single-result default.
const MULTI_JOBS = [
  JOBS.react,
  {
    slug: 'acc-job-platform',
    title: 'Platform Engineer',
    company_name: 'Platform Acceptance GmbH',
    location: ['Potsdam'],
    remote: true,
    tags: ['TypeScript', 'Node.js'],
    url: 'https://example.invalid/jobs/acc-job-platform',
    source: ['arbeitnow'],
    jobTypes: ['Vollzeit'],
    contractType: 'Unbefristet',
    salary: '70.000 – 88.000 €',
    description: '<p>Platform Engineer role with TypeScript and Node.js.</p>',
    descriptionPlain: 'Platform Engineer role with TypeScript and Node.js.',
    created_at: Date.now() - 3 * 86_400_000,
  },
  {
    slug: 'acc-job-ux',
    title: 'UX Designer',
    company_name: 'Studio Acceptance GmbH',
    location: ['Hamburg'],
    remote: true,
    tags: ['UX', 'Figma'],
    url: 'https://example.invalid/jobs/acc-job-ux',
    source: ['arbeitnow'],
    jobTypes: ['Teilzeit'],
    contractType: 'Befristet',
    salary: '55.000 – 68.000 €',
    description: '<p>UX Designer role with Figma and accessibility research.</p>',
    descriptionPlain: 'UX Designer role with Figma and accessibility research.',
    created_at: Date.now() - 4 * 86_400_000,
  },
];

const DASHBOARD_LABELS = {
  overview: 'Übersicht',
  profile: 'Mein Profil',
  cv: 'Lebenslauf',
  applications: 'Bewerbungen',
  preferences: 'Job-Präferenzen',
  settings: 'Einstellungen',
};

const WIDE_AND_MOBILE = [1440, 390];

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

const routedPages = new WeakSet();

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
  if (!routedPages.has(page)) {
    routedPages.add(page);
    page.on('console', (msg) => {
      if (msg.type() === 'error') globalStats.consoleErrors.push(`${page.url()}: ${msg.text()}`);
    });
    page.on('pageerror', (error) => {
      globalStats.pageErrors.push(`${page.url()}: ${error?.message ?? error}`);
    });
    page.on('request', (request) => {
      try {
        const target = new URL(request.url());
        if (target.protocol !== 'http:' && target.protocol !== 'https:') return;
        // s3.example is the harness-local synthetic CV download mock, not an external call.
        if (target.hostname === 's3.example') return;
        if (target.origin !== BASE) {
          globalStats.externalRequests.push(`${request.method()} ${request.url()}`);
        }
      } catch {
        /* ignore malformed request URLs */
      }
    });
  }
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === BASE) {
      if (!url.pathname.startsWith('/api/')) return route.continue();
      if (url.pathname.startsWith('/api/_lib/')) return route.continue();
      const entry = `${request.method()} ${url.pathname}`;
      state.api.push(entry);
      globalStats.apiCalls.push(entry);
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
        const query = url.searchParams.get('skills') ?? url.searchParams.get('query') ?? '';
        const jobs = options.multiJobs ? MULTI_JOBS : [jobForSkills(query)];
        return json(200, { jobs, meta: { totalFiltered: jobs.length, totalScanned: jobs.length, city: ['Berlin'] } });
      }
      if (url.pathname === '/api/job-details') {
        const map = Object.fromEntries([...MULTI_JOBS, JOBS.java].map((job) => [job.slug, job]));
        return json(200, { jobs: map, meta: { enrichedCount: Object.keys(map).length } });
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
      if (url.pathname === '/api/ris/applications') {
        return json(200, { items: [], nextCursor: null, writeAllowed: false });
      }
      if (url.pathname === '/api/ris/router') {
        return json(200, { writeAllowed: false, capabilities: {} });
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

const globalStats = {
  apiCalls: [],
  externalRequests: [],
  consoleErrors: [],
  pageErrors: [],
};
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
      // UX-01: the watchlist defaults to collapsed; expand it before checking cards/actions.
      const watchSection = page.locator('#watchlist');
      const watchToggle = page.locator('.job-watchlist__toggle');
      if ((await watchSection.getAttribute('data-watchlist-expanded')) !== 'false') throw new Error('watchlist not collapsed by default');
      await watchToggle.click();
      await page.waitForFunction(() => document.querySelector('.job-watchlist__toggle')?.getAttribute('aria-expanded') === 'true');
      const watchCard = page.locator('.watchlist-card').filter({ hasText: JOBS.react.title }).first();
      await watchCard.waitFor({ state: 'visible', timeout: 5000 });
      const stored = await page.evaluate(() => sessionStorage.getItem('mays.session-recovery.v1:guest') ?? '');
      if (!stored.includes(JOBS.react.title) || !stored.includes(JOBS.react.slug)) throw new Error('watchlist not persisted in recovery payload');
      const apiBeforeNewSearch = state.api.length;

      await page.fill('#skills', 'Java');
      await page.locator('#find-btn').click();
      await page.locator('.remaining-card, .match-card').filter({ hasText: JOBS.java.title }).first().waitFor({ state: 'visible', timeout: 15000 });
      await page.getByText('1 gemerkt').waitFor({ state: 'visible', timeout: 5000 });
      await page.waitForTimeout(150);
      // UX-02: a genuinely new search collapses the watchlist again.
      if ((await watchToggle.getAttribute('aria-expanded')) !== 'false') throw new Error('watchlist did not collapse on new search');
      await watchToggle.click();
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
      // UX-14: while the restored workspace is open, the single unified return
      // action ("Zurück zu den Bewerbungen") replaces the open button; the
      // overview phase must prove the workspace panel and return action are restored.
      await page.locator('#mocef-workspace-panel').waitFor({ state: 'visible', timeout: 10000 });
      await page.getByRole('button', { name: 'Zurück zu den Bewerbungen' }).waitFor({ state: 'visible', timeout: 10000 });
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
      await pageB.getByText('1 gemerkt').waitFor({ state: 'visible', timeout: 15000 });
      const ownToggle = pageB.locator('.job-watchlist__toggle');
      if ((await ownToggle.getAttribute('aria-expanded')) !== 'true') await ownToggle.click();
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

// ---------------------------------------------------------------------------
// JM-PRODUCT-UX-FINETUNING-01 acceptance helpers (UXA01–UXA18)
// ---------------------------------------------------------------------------
async function selectProfileSection(page, id) {
  const select = page.locator('#dashboard-section-select');
  const selectVisible = await select.isVisible().catch(() => false);
  if (selectVisible) {
    await select.selectOption(id);
  } else {
    const label = DASHBOARD_LABELS[id];
    const button = page.locator('.ui-dashboard-navigation__button').filter({ hasText: label }).first();
    await button.waitFor({ state: 'visible', timeout: 10000 });
    await button.click();
  }
  await page.waitForFunction((tab) => {
    const current = new URLSearchParams(window.location.search).get('tab') || 'overview';
    return window.location.pathname === '/profil' && current === tab;
  }, id, { timeout: 10000 });
  if (selectVisible) {
    await page.waitForFunction((tab) => {
      const el = document.querySelector('#dashboard-section-select');
      return Boolean(el) && el.value === tab;
    }, id, { timeout: 5000 });
  } else {
    await page.waitForFunction((label) => {
      const active = document.querySelector('.ui-dashboard-navigation__button[aria-current="page"]');
      return Boolean(active && (active.textContent ?? '').includes(label));
    }, DASHBOARD_LABELS[id], { timeout: 5000 });
  }
  return selectVisible;
}

async function assertProfileSectionContent(page, id) {
  if (id === 'settings') {
    await page.getByRole('heading', { name: 'Mein Konto' }).first().waitFor({ state: 'visible', timeout: 15000 });
    return '#account-section-heading';
  }
  const selector = id === 'cv'
    ? '#dashboard-v2-cv-title'
    : id === 'applications'
      ? '#applications-title'
      : id === 'preferences'
        ? '#dashboard-v2-manual-profiles-title'
        : '.dashboard-v2__profile-card';
  await page.locator(selector).first().waitFor({ state: 'visible', timeout: 15000 });
  return selector;
}

async function createDraftAndOpenApplications(page) {
  await search(page, 'React');
  const card = resultCardFor(page, JOBS.react.title);
  await card.getByRole('button', { name: 'Als beworben eintragen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Als beworben eintragen' });
  await dialog.waitFor({ state: 'visible', timeout: 10000 });
  await dialog.getByRole('button', { name: 'Als Entwurf anlegen' }).click();
  await dialog.waitFor({ state: 'hidden', timeout: 10000 });
  const statusButton = resultCardFor(page, JOBS.react.title).getByRole('button', { name: /Bewerbung öffnen:/ });
  await statusButton.waitFor({ state: 'visible', timeout: 10000 });
  await statusButton.click();
  await page.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
  await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('.applications-cockpit').waitFor({ state: 'visible', timeout: 15000 });
}

function parseMocefDocument(markdown) {
  const match = /```json\s*([\s\S]*?)```/.exec(markdown);
  if (!match) throw new Error('MOCEF export has no JSON machine block');
  const document = JSON.parse(match[1]);
  if (document?.format !== 'mays.application-exchange') {
    throw new Error(`unexpected MOCEF format: ${document?.format}`);
  }
  return document;
}

function snapshotIds(document) {
  return (document.snapshot ?? []).map((entry) => entry.applicationId).sort();
}

async function bookmarkAllMultiJobs(page) {
  for (const job of MULTI_JOBS) {
    const card = resultCardFor(page, job.title);
    await card.waitFor({ state: 'visible', timeout: 15000 });
    const toggle = card.getByRole('button', { name: `Stelle merken: ${job.title}` });
    await toggle.waitFor({ state: 'visible', timeout: 10000 });
    await toggle.click();
  }
  await page.getByText(`${MULTI_JOBS.length} gemerkt`).waitFor({ state: 'visible', timeout: 10000 });
}

// ---------------------------------------------------------------------------
// UXA01 watchlist collapsed/expanded
// ---------------------------------------------------------------------------
async function scenarioUXA01(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page, { multiJobs: true });
      await search(page, 'React');
      await bookmarkAllMultiJobs(page);
      const section = page.locator('#watchlist');
      await section.waitFor({ state: 'visible', timeout: 10000 });
      if ((await section.getAttribute('data-watchlist-expanded')) !== 'false') throw new Error('watchlist must default to collapsed');
      if ((await section.getAttribute('data-watchlist-count')) !== String(MULTI_JOBS.length)) throw new Error('watchlist count mismatch');
      const toggle = section.locator('.job-watchlist__toggle');
      if ((await toggle.getAttribute('aria-expanded')) !== 'false') throw new Error('default toggle aria-expanded not false');
      if (!(await toggle.innerText()).includes('Anzeigen')) throw new Error('collapsed toggle label missing Anzeigen');
      const panel = page.locator('#watchlist-panel');
      if (await panel.isVisible().catch(() => false)) throw new Error('watchlist panel visible while collapsed');
      if ((await page.locator('.watchlist-card:visible').count()) !== 0) throw new Error('watchlist cards visible while collapsed');

      const apiBefore = state.api.length;
      await toggle.click();
      await page.waitForFunction(() => document.querySelector('.job-watchlist__toggle')?.getAttribute('aria-expanded') === 'true');
      if ((await section.getAttribute('data-watchlist-expanded')) !== 'true') throw new Error('watchlist did not expand');
      if (!(await toggle.innerText()).includes('Einklappen')) throw new Error('expanded toggle label missing Einklappen');
      await panel.waitFor({ state: 'visible', timeout: 5000 });
      const visibleCards = await page.locator('.watchlist-card:visible').count();
      if (visibleCards !== MULTI_JOBS.length) throw new Error(`expected ${MULTI_JOBS.length} visible cards, got ${visibleCards}`);
      for (const job of MULTI_JOBS) {
        const card = page.locator('.watchlist-card').filter({ hasText: job.title }).first();
        await card.waitFor({ state: 'visible', timeout: 5000 });
        if (!(await card.innerText()).includes(job.company_name)) throw new Error(`watchlist card ${job.title} lost company`);
      }
      if (state.api.length !== apiBefore) throw new Error(`watchlist toggle triggered API calls: ${state.api.slice(apiBefore).join(',')}`);

      await toggle.click();
      await page.waitForFunction(() => document.querySelector('.job-watchlist__toggle')?.getAttribute('aria-expanded') === 'false');
      if (await panel.isVisible().catch(() => false)) throw new Error('watchlist did not collapse again');
      await checkOverflowAndTouch(page, `UXA01@${width}`, ['.job-watchlist__toggle', '#find-btn']);
      record('UXA01_WATCHLIST_COLLAPSE', width, 'PASS', `entries=${visibleCards} default=collapsed expanded=ok re-collapsed=ok api=0`);
    } catch (error) {
      record('UXA01_WATCHLIST_COLLAPSE', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA02 watchlist survives new search, collapses only on new search
// ---------------------------------------------------------------------------
async function scenarioUXA02(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page);
      await search(page, 'React');
      const card = resultCardFor(page, JOBS.react.title);
      await card.getByRole('button', { name: `Stelle merken: ${JOBS.react.title}` }).click();
      await page.getByText('1 gemerkt').waitFor({ state: 'visible', timeout: 5000 });
      const section = page.locator('#watchlist');
      const toggle = section.locator('.job-watchlist__toggle');
      await toggle.click();
      await page.waitForFunction(() => document.querySelector('.job-watchlist__toggle')?.getAttribute('aria-expanded') === 'true');

      // Ordinary re-render (typing in the form) must not collapse the watchlist.
      await page.fill('#skills', 'React ');
      await page.waitForTimeout(250);
      if ((await toggle.getAttribute('aria-expanded')) !== 'true') throw new Error('watchlist collapsed on ordinary re-render');
      if (!(await page.locator('.watchlist-card').filter({ hasText: JOBS.react.title }).first().isVisible())) {
        throw new Error('watchlist card hidden after ordinary re-render');
      }

      const apiCursor = state.api.length;
      await page.fill('#skills', 'Java');
      await page.locator('#find-btn').click();
      await page.locator('.remaining-card, .match-card').filter({ hasText: JOBS.java.title }).first().waitFor({ state: 'visible', timeout: 15000 });
      await page.getByText('1 gemerkt').waitFor({ state: 'visible', timeout: 5000 });
      await page.waitForTimeout(200);
      if ((await section.getAttribute('data-watchlist-count')) !== '1') throw new Error('watchlist lost entry on new search');
      if ((await toggle.getAttribute('aria-expanded')) !== 'false') throw new Error('watchlist did not collapse on genuinely new search');
      const newSearchCalls = state.api.slice(apiCursor);
      if (newSearchCalls.some((entry) => entry.includes('/api/profile') || entry.includes('/api/match'))) {
        throw new Error(`new search triggered unexpected AI call: ${newSearchCalls.join(',')}`);
      }
      await toggle.click();
      const survived = page.locator('.watchlist-card').filter({ hasText: JOBS.react.title }).first();
      await survived.waitFor({ state: 'visible', timeout: 5000 });
      if (!(await survived.innerText()).includes('Acceptance GmbH')) throw new Error('watchlist card lost job info after new search');
      await checkOverflowAndTouch(page, `UXA02@${width}`, ['.job-watchlist__toggle', '#find-btn']);
      record('UXA02_WATCHLIST_NEW_SEARCH', width, 'PASS', `reRender=expanded newSearch=collapsed survived=ok calls=${newSearchCalls.join(',') || 'none'}`);
    } catch (error) {
      record('UXA02_WATCHLIST_NEW_SEARCH', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA03 compact watchlist, measured contrast, actions
// ---------------------------------------------------------------------------
async function scenarioUXA03(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      await installRoutes(page, { multiJobs: true });
      await search(page, 'React');
      await bookmarkAllMultiJobs(page);
      const section = page.locator('#watchlist');
      await section.waitFor({ state: 'visible', timeout: 10000 });
      const collapsedBox = await section.boundingBox();
      if (!collapsedBox) throw new Error('watchlist section has no bounding box');
      if (collapsedBox.height > 180) throw new Error(`collapsed watchlist too tall: ${Math.round(collapsedBox.height)}px at ${width}`);
      const toggle = section.locator('.job-watchlist__toggle');
      await toggle.click();
      await page.waitForFunction(() => document.querySelector('.job-watchlist__toggle')?.getAttribute('aria-expanded') === 'true');
      await page.waitForTimeout(150);

      const metrics = await page.evaluate(() => {
        const parseColor = (value) => {
          if (!value) return null;
          const v = value.trim();
          const rgb = /^rgba?\(([^)]+)\)$/.exec(v);
          if (rgb) {
            const parts = rgb[1].split(/[\s,/]+/).filter(Boolean).map(Number);
            if (parts.length >= 3) return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
          }
          const srgb = /^color\(srgb\s+([^)]+)\)$/.exec(v);
          if (srgb) {
            const parts = srgb[1].split(/[\s/]+/).filter(Boolean).map(Number);
            if (parts.length >= 3) {
              return { r: parts[0] * 255, g: parts[1] * 255, b: parts[2] * 255, a: parts.length > 3 ? parts[3] : 1 };
            }
          }
          const hex = /^#([0-9a-f]{6})$/i.exec(v);
          if (hex) {
            return {
              r: parseInt(hex[1].slice(0, 2), 16),
              g: parseInt(hex[1].slice(2, 4), 16),
              b: parseInt(hex[1].slice(4, 6), 16),
              a: 1,
            };
          }
          return null;
        };
        const channel = (value) => {
          const normalized = value / 255;
          return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
        };
        const luminance = (c) => 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
        const contrast = (fg, bg) => {
          const a = luminance(fg);
          const b = luminance(bg);
          const lighter = Math.max(a, b);
          const darker = Math.min(a, b);
          return (lighter + 0.05) / (darker + 0.05);
        };
        const effectiveBackground = (el) => {
          const chain = [];
          let node = el;
          while (node && node.nodeType === 1) {
            chain.unshift(node);
            node = node.parentElement;
          }
          let acc = { r: 255, g: 255, b: 255 };
          for (const current of chain) {
            const bg = parseColor(getComputedStyle(current).backgroundColor);
            if (!bg) continue;
            const alpha = bg.a ?? 1;
            if (alpha <= 0) continue;
            acc = {
              r: bg.r * alpha + acc.r * (1 - alpha),
              g: bg.g * alpha + acc.g * (1 - alpha),
              b: bg.b * alpha + acc.b * (1 - alpha),
            };
          }
          return acc;
        };
        const measure = (selector) => {
          const el = document.querySelector(selector);
          if (!el) return { selector, error: 'missing' };
          const style = getComputedStyle(el);
          const fg = parseColor(style.color);
          if (!fg) return { selector, error: `unparsed color ${style.color}` };
          const bg = effectiveBackground(el);
          return {
            selector,
            color: style.color,
            background: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
            ratio: Math.round(contrast(fg, bg) * 100) / 100,
          };
        };
        const visibleCards = [...document.querySelectorAll('.watchlist-card')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        const first = visibleCards[0];
        const list = document.querySelector('.job-watchlist__list');
        const panel = document.querySelector('#watchlist-panel');
        const sectionEl = document.querySelector('.job-watchlist');
        const sectionStyle = getComputedStyle(sectionEl);
        const cardStyle = getComputedStyle(first);
        const listStyle = getComputedStyle(list);
        const panelStyle = getComputedStyle(panel);
        const cardText = visibleCards.map((el) => el.innerText).join('\n');
        return {
          cardCount: visibleCards.length,
          sectionPaddingTop: parseFloat(sectionStyle.paddingTop),
          sectionPaddingLeft: parseFloat(sectionStyle.paddingLeft),
          cardPaddingTop: parseFloat(cardStyle.paddingTop),
          cardPaddingBottom: parseFloat(cardStyle.paddingBottom),
          listOverflowY: listStyle.overflowY,
          panelOverflowY: panelStyle.overflowY,
          nestedScrollDelta: Math.max(0, list.scrollHeight - list.clientHeight, panel.scrollHeight - panel.clientHeight),
          metaFontSize: parseFloat(getComputedStyle(first.querySelector('.meta')).fontSize),
          titleFontSize: parseFloat(getComputedStyle(first.querySelector('h3')).fontSize),
          hasDescription: Boolean(first.querySelector('.watchlist-card__description')) || cardText.includes('Du entwickelst React-Anwendungen'),
          ratios: [
            '.job-watchlist__header h2',
            '.watchlist-count',
            '.job-watchlist__toggle',
            '.watchlist-card__head h3',
            '.watchlist-card__head .company',
            '.watchlist-card .meta',
            '.watchlist-remove',
          ].map(measure),
        };
      });

      if (metrics.cardCount !== MULTI_JOBS.length) throw new Error(`expected ${MULTI_JOBS.length} cards, got ${metrics.cardCount}`);
      if (metrics.sectionPaddingTop > 16 || metrics.sectionPaddingLeft > 20) throw new Error(`watchlist padding not compact: ${metrics.sectionPaddingTop}/${metrics.sectionPaddingLeft}`);
      if (metrics.cardPaddingTop > 14 || metrics.cardPaddingBottom > 14) throw new Error(`card padding not compact: ${metrics.cardPaddingTop}/${metrics.cardPaddingBottom}`);
      if (/auto|scroll/.test(metrics.listOverflowY) || /auto|scroll/.test(metrics.panelOverflowY)) throw new Error('watchlist uses nested scroll container');
      if (metrics.nestedScrollDelta > 1) throw new Error(`watchlist has nested scroll overflow ${metrics.nestedScrollDelta}px`);
      if (metrics.metaFontSize < 12 || metrics.titleFontSize < 14) throw new Error(`watchlist text too small meta=${metrics.metaFontSize} title=${metrics.titleFontSize}`);
      if (metrics.hasDescription) throw new Error('watchlist renders long job description');
      const lowContrast = metrics.ratios.filter((entry) => entry.error || entry.ratio < 4.5);
      if (lowContrast.length > 0) throw new Error(`watchlist contrast below 4.5:1: ${JSON.stringify(lowContrast.slice(0, 4))}`);

      for (const job of MULTI_JOBS) {
        const card = page.locator('.watchlist-card').filter({ hasText: job.title }).first();
        await card.waitFor({ state: 'visible', timeout: 5000 });
        const link = card.getByRole('link', { name: /Original-Anzeige ansehen/ });
        if ((await link.count()) === 0) throw new Error(`posting link missing for ${job.title}`);
        if ((await link.getAttribute('href')) !== job.url) throw new Error(`posting url mismatch for ${job.title}`);
        for (const name of [
          `Details: ${job.title}`,
          'Anschreiben erstellen',
          'Mit ATS bewerten',
          `Stelle von der Merkliste entfernen: ${job.title}`,
        ]) {
          const button = card.getByRole('button', { name });
          if ((await button.count()) === 0 || !(await button.isVisible())) throw new Error(`watchlist action missing: ${name}`);
          const box = await button.boundingBox();
          if (!box || box.height < 44) throw new Error(`watchlist action below 44px: ${name} h=${box?.height}`);
        }
      }
      await checkOverflowAndTouch(page, `UXA03@${width}`, ['.job-watchlist__toggle', '.watchlist-remove', '#find-btn']);
      const minRatio = Math.min(...metrics.ratios.map((entry) => entry.ratio));
      record('UXA03_WATCHLIST_COMPACT', width, 'PASS', `collapsedH=${Math.round(collapsedBox.height)}px contrastMin=${minRatio} noNestedScroll=true actions=ok`);
    } catch (error) {
      record('UXA03_WATCHLIST_COMPACT', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA04 mobile profile navigation: all sections via switcher (and drawer)
// ---------------------------------------------------------------------------
async function scenarioUXA04(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA04@${width}` });
      await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
      await page.locator('#dashboard-v2-title').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('.dashboard-v2__profile-card').waitFor({ state: 'visible', timeout: 15000 });

      const selectVisible = await page.locator('#dashboard-section-select').isVisible().catch(() => false);
      const sections = ['profile', 'cv', 'applications', 'preferences', 'settings', 'overview'];
      const visited = [];
      for (const id of sections) {
        await selectProfileSection(page, id);
        await assertProfileSectionContent(page, id);
        if (selectVisible) {
          const currentText = await page.locator('#dashboard-section-current').innerText();
          if (!currentText.includes(DASHBOARD_LABELS[id])) {
            throw new Error(`mobile current-area text did not update for ${id}: ${JSON.stringify(currentText)}`);
          }
        } else {
          const active = page.locator('.ui-dashboard-navigation__button[aria-current="page"]');
          if ((await active.count()) !== 1) throw new Error(`expected one active desktop nav item for ${id}, got ${await active.count()}`);
          if (!(await active.first().innerText()).includes(DASHBOARD_LABELS[id])) {
            throw new Error(`desktop active nav label mismatch for ${id}`);
          }
        }
        visited.push(id);
      }

      if (width <= 900) {
        const burger = page.getByRole('button', { name: 'Menü öffnen' });
        await burger.waitFor({ state: 'visible', timeout: 10000 });
        await burger.click();
        const drawer = page.locator('#mobile-navigation');
        await drawer.waitFor({ state: 'visible', timeout: 10000 });
        const profileLink = drawer.locator('a[href="/profil"]').first();
        await profileLink.waitFor({ state: 'visible', timeout: 5000 });
        if ((await profileLink.getAttribute('aria-current')) !== 'page') throw new Error('mobile drawer profile link not aria-current');
        if (!((await profileLink.getAttribute('class')) ?? '').includes('nav-link-active')) throw new Error('mobile drawer profile link not active');
        const marker = profileLink.locator('.mobile-link__active-marker');
        if (!(await marker.isVisible().catch(() => false)) || !(await marker.innerText()).includes('✓')) {
          throw new Error('mobile drawer profile active marker missing');
        }
        const searchLink = drawer.locator('a[href="/search"]').first();
        if (!(await searchLink.isVisible().catch(() => false))) throw new Error('mobile drawer search link missing');
        await page.keyboard.press('Escape');
        await drawer.waitFor({ state: 'hidden', timeout: 5000 });
      } else {
        const profileLink = page.locator('header a[href="/profil"]:visible').first();
        if ((await profileLink.getAttribute('aria-current')) !== 'page') throw new Error('desktop header profile link not aria-current');
        if (!((await profileLink.getAttribute('class')) ?? '').includes('nav-link-active')) throw new Error('desktop header profile link not active');
      }
      await checkOverflowAndTouch(page, `UXA04@${width}`, selectVisible ? ['#dashboard-section-select'] : []);
      record('UXA04_PROFILE_NAV', width, 'PASS', `switcher=${selectVisible ? 'select' : 'sidebar'} sections=${visited.join('>')} drawerCurrent=${width <= 900 ? 'ok' : 'desktop-link'}`);
    } catch (error) {
      record('UXA04_PROFILE_NAV', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA05 active profile section unambiguously marked (text/aria, not colour)
// ---------------------------------------------------------------------------
async function scenarioUXA05(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA05@${width}` });
      await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
      await page.locator('#dashboard-v2-title').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('.dashboard-v2__profile-card').waitFor({ state: 'visible', timeout: 15000 });
      const selectVisible = await page.locator('#dashboard-section-select').isVisible().catch(() => false);
      if (selectVisible) {
        const current = page.locator('#dashboard-section-current');
        if (!(await current.isVisible())) throw new Error('mobile current-area marker not visible');
        const initial = await current.innerText();
        if (!initial.includes('Aktueller Bereich:') || !initial.includes('Übersicht')) throw new Error(`mobile current text incomplete: ${JSON.stringify(initial)}`);
        const marker = page.locator('.dashboard-section-switcher__current-marker');
        if (!(await marker.isVisible()) || !(await marker.innerText()).includes('✓')) throw new Error('mobile current marker glyph missing');
        if ((await marker.getAttribute('aria-hidden')) !== 'true') throw new Error('decorative current marker not aria-hidden');
        const activeInitial = await page.locator('#dashboard-section-select option').filter({ hasText: 'Aktuell' }).allTextContents();
        if (activeInitial.length !== 1 || !activeInitial[0].includes('Übersicht')) throw new Error(`mobile active option marker mismatch: ${JSON.stringify(activeInitial)}`);
        await selectProfileSection(page, 'applications');
        await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 15000 });
        const updated = await current.innerText();
        if (!updated.includes('Bewerbungen')) throw new Error(`mobile current text did not update: ${JSON.stringify(updated)}`);
        const activeUpdated = await page.locator('#dashboard-section-select option').filter({ hasText: 'Aktuell' }).allTextContents();
        if (activeUpdated.length !== 1 || !activeUpdated[0].includes('Bewerbungen')) throw new Error(`mobile active option marker did not move: ${JSON.stringify(activeUpdated)}`);
        if ((await page.locator('.dashboard-section-switcher').getAttribute('data-active-section')) !== 'applications') throw new Error('mobile active section data attribute mismatch');
      } else {
        const active = page.locator('.ui-dashboard-navigation__button[aria-current="page"]');
        if ((await active.count()) !== 1) throw new Error(`expected 1 aria-current active nav, got ${await active.count()}`);
        if (!(await active.first().innerText()).includes('Übersicht')) throw new Error('overview not active initially');
        const marker = active.first().locator('.ui-dashboard-navigation__active-marker');
        if (!(await marker.isVisible()) || !(await marker.innerText()).includes('✓')) throw new Error('desktop active marker glyph not visible');
        if ((await marker.getAttribute('aria-hidden')) !== 'true') throw new Error('desktop active marker not aria-hidden');
        if ((await active.first().getAttribute('class'))?.includes('aurora-sidebar-active')) {
          const item = page.locator('.aurora-sidebar-item').filter({ has: active.first() });
          if (!((await item.first().getAttribute('class')) ?? '').includes('aurora-sidebar-active')) throw new Error('active list item missing');
        }
        await selectProfileSection(page, 'applications');
        await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 15000 });
        const nextActive = page.locator('.ui-dashboard-navigation__button[aria-current="page"]');
        if ((await nextActive.count()) !== 1) throw new Error(`expected 1 active nav after switch, got ${await nextActive.count()}`);
        if (!(await nextActive.first().innerText()).includes('Bewerbungen')) throw new Error('active nav did not move to applications');
        const nextMarker = nextActive.first().locator('.ui-dashboard-navigation__active-marker');
        if (!(await nextMarker.isVisible()) || !(await nextMarker.innerText()).includes('✓')) throw new Error('desktop active marker did not move');
      }
      record('UXA05_ACTIVE_MARKER', width, 'PASS', `mode=${selectVisible ? 'mobile-select' : 'desktop-sidebar'} marker=text+aria`);
    } catch (error) {
      record('UXA05_ACTIVE_MARKER', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA06 MOCEF workspace + application management reachable via area nav
// ---------------------------------------------------------------------------
async function scenarioUXA06(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA06@${width}` });
      await createDraftAndOpenApplications(page);
      const areaNav = page.locator('.applications-areas');
      await areaNav.waitFor({ state: 'visible', timeout: 10000 });
      const appsArea = areaNav.getByRole('button', { name: 'Meine Bewerbungen', exact: true });
      const careerArea = areaNav.getByRole('button', { name: 'Career Dashboard', exact: true });
      const mocefArea = areaNav.getByRole('button', { name: 'MOCEF-Austausch', exact: true });
      for (const button of [appsArea, careerArea, mocefArea]) {
        await button.waitFor({ state: 'visible', timeout: 5000 });
      }
      if ((await appsArea.getAttribute('aria-current')) !== 'page') throw new Error('applications area not active initially');
      await page.locator('.applications-layout').waitFor({ state: 'visible', timeout: 10000 });
      if (!(await page.locator('.dashboard-v2__mocef-nav a[href*="#mocef-workspace"]').count())) {
        throw new Error('MOCEF workspace entry link missing from dashboard navigation');
      }

      await mocefArea.click();
      const panel = page.locator('#mocef-workspace-panel');
      await panel.waitFor({ state: 'visible', timeout: 10000 });
      await page.getByRole('tab', { name: 'Export' }).waitFor({ state: 'visible', timeout: 5000 });
      if ((await mocefArea.getAttribute('aria-current')) !== 'page') throw new Error('MOCEF area not active after click');
      const workspace = page.locator('#mocef-workspace');
      const workspaceText = await workspace.innerText();
      if (!workspaceText.includes('MOCEF-Anwendungsaustausch')) throw new Error('MOCEF workspace heading missing');
      if (/\bProfil\b/.test(workspaceText)) throw new Error('MOCEF workspace still labelled Profil');
      const domOrder = await page.evaluate(() => {
        const workspaceEl = document.getElementById('mocef-workspace');
        const layout = document.querySelector('.applications-layout');
        const career = document.querySelector('.applications-career');
        const follows = (a, b) => Boolean(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
        return {
          layoutBefore: follows(layout, workspaceEl),
          careerBefore: follows(career, workspaceEl),
          layoutPresent: Boolean(layout),
          careerPresent: Boolean(career),
        };
      });
      if (!domOrder.layoutPresent || !domOrder.careerPresent) throw new Error('applications management/career block missing while workspace open');
      if (!domOrder.layoutBefore || !domOrder.careerBefore) throw new Error(`DOM displacement: workspace moved before existing blocks (${JSON.stringify(domOrder)})`);

      await appsArea.click();
      await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 10000 });
      await page.waitForFunction(() => !document.getElementById('mocef-workspace-panel'));
      if ((await appsArea.getAttribute('aria-current')) !== 'page') throw new Error('applications area not reactivated');
      if (!(await page.locator('.applications-layout').isVisible())) throw new Error('applications management not reachable after workspace close');

      await careerArea.click();
      await page.locator('#applications-career-title').waitFor({ state: 'visible', timeout: 10000 });
      if ((await careerArea.getAttribute('aria-current')) !== 'page') throw new Error('Career Dashboard area not active');
      await mocefArea.click();
      await panel.waitFor({ state: 'visible', timeout: 10000 });
      await checkOverflowAndTouch(page, `UXA06@${width}`, ['.applications-area-button']);
      record('UXA06_MOCEF_REACHABLE', width, 'PASS', `areas=3 domOrder=layout+careerBeforeWorkspace direct=ok`);
    } catch (error) {
      record('UXA06_MOCEF_REACHABLE', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA07 export surface layout desktop side-by-side / mobile stacked
// ---------------------------------------------------------------------------
async function scenarioUXA07(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA07@${width}` });
      await page.goto(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html?scenario=mocef&lang=de`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).click();
      await page.locator('#mocef-workspace-panel').waitFor({ state: 'visible', timeout: 10000 });
      if ((await page.locator('#mocef-tab-export').getAttribute('aria-selected')) !== 'true') {
        await page.locator('#mocef-tab-export').click();
      }
      await page.locator('#mocef-panel-export').waitFor({ state: 'visible', timeout: 5000 });
      const panelText = await page.locator('#mocef-panel-export').innerText();
      for (const label of ['Ausgewählte Bewerbungen', 'Optionale Daten (standardmäßig ausgeschlossen)', 'Exportumfang und Datenkategorien']) {
        if (!panelText.includes(label)) throw new Error(`export surface missing label: ${label}`);
      }
      await page.locator('.mocef-export__grid').scrollIntoViewIfNeeded();
      const geometry = await page.evaluate(() => {
        const grid = document.querySelector('.mocef-export__grid');
        const selection = document.querySelector('.mocef-export__column--selection');
        const scope = document.querySelector('.mocef-export__column--scope');
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return {
            x: Math.round(r.x),
            y: Math.round(r.y),
            w: Math.round(r.width),
            h: Math.round(r.height),
            right: Math.round(r.right),
            bottom: Math.round(r.bottom),
          };
        };
        return {
          display: getComputedStyle(grid).display,
          columns: getComputedStyle(grid).gridTemplateColumns,
          selection: rect(selection),
          scope: rect(scope),
          innerWidth: window.innerWidth,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      if (geometry.display !== 'grid') throw new Error(`export grid display ${geometry.display}`);
      if (geometry.selection.w < 100 || geometry.scope.w < 100) throw new Error('export columns collapsed');
      if (geometry.selection.x < -1 || geometry.selection.right > geometry.innerWidth + 1) throw new Error('selection column outside viewport');
      if (geometry.scope.x < -1 || geometry.scope.right > geometry.innerWidth + 1) throw new Error('scope column outside viewport');
      const sideBySide = geometry.selection.right <= geometry.scope.x + 1 && Math.abs(geometry.selection.y - geometry.scope.y) <= 4;
      const stacked = geometry.scope.y >= geometry.selection.bottom - 1 && Math.abs(geometry.scope.x - geometry.selection.x) <= 2;
      if (width > 860) {
        if (!sideBySide) throw new Error(`desktop export columns not side-by-side: ${JSON.stringify(geometry)}`);
      } else if (!stacked) {
        throw new Error(`mobile export columns not stacked: ${JSON.stringify(geometry)}`);
      }
      if (geometry.overflow > 1) throw new Error(`export surface horizontal overflow ${geometry.overflow}px`);
      await checkOverflowAndTouch(page, `UXA07@${width}`, [
        '#mocef-tab-export',
        '#mocef-tab-import',
        '.mocef-export__actions .letter-btn',
        '.mocef-export__actions .btn-ghost',
        '.mocef-privacy-details > summary',
        '.mocef-workspace__return',
      ]);
      record('UXA07_EXPORT_LAYOUT', width, 'PASS', `layout=${sideBySide ? 'side-by-side' : 'stacked'} overflow=0 columns=${geometry.columns}`);
    } catch (error) {
      record('UXA07_EXPORT_LAYOUT', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA08 selected vs full authorized export (distinct labels + parsed files)
// ---------------------------------------------------------------------------
async function scenarioUXA08(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA08@${width}` });
      await page.goto(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html?scenario=mocef&apps=multi&lang=de`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).click();
      const panel = page.locator('#mocef-workspace-panel');
      await panel.waitFor({ state: 'visible', timeout: 10000 });
      if ((await page.locator('#mocef-tab-export').getAttribute('aria-selected')) !== 'true') {
        await page.locator('#mocef-tab-export').click();
      }
      const primaryGroup = page.getByRole('group', { name: 'Bewerbungen exportieren' });
      const allGroup = page.getByRole('group', { name: 'Gesamter berechtigter Bestand' });
      const selectedButton = primaryGroup.getByRole('button', { name: 'Auswahl exportieren', exact: true });
      const allButton = allGroup.getByRole('button', { name: 'Vollständigen berechtigten Bestand exportieren', exact: true });
      await selectedButton.waitFor({ state: 'visible', timeout: 5000 });
      await allButton.waitFor({ state: 'visible', timeout: 5000 });
      if ((await selectedButton.innerText()).trim() === (await allButton.innerText()).trim()) throw new Error('selected and full export labels are identical');
      const essentialText = await page.locator('.mocef-export__scope-essential').innerText();
      if (!essentialText.includes('Auswahlexport') || !essentialText.includes('Gesamtexport')) throw new Error('scope explanation does not distinguish selection vs full export');

      await panel.getByRole('checkbox', { name: 'Second Synthetic Role', exact: true }).check();
      await page.getByText('Ausgewählt: 1 von 3').waitFor({ state: 'visible', timeout: 5000 });
      const selectedMarkdown = await downloadTextFromClick(page, () => selectedButton.click());
      const selectedDoc = parseMocefDocument(selectedMarkdown);
      if (selectedDoc.exportScope !== 'selected_fields') throw new Error(`selected export scope=${selectedDoc.exportScope}`);
      const selectedIds = snapshotIds(selectedDoc);
      if (selectedIds.length !== 1 || selectedIds[0] !== 'acc-mocef-local-2') {
        throw new Error(`selected export snapshot ids mismatch: ${JSON.stringify(selectedIds)}`);
      }
      if (selectedMarkdown.includes('acc-mocef-local-1') || selectedMarkdown.includes('acc-mocef-local-3')) {
        throw new Error('selected export leaked unselected application ids');
      }

      const allMarkdown = await downloadTextFromClick(page, () => allButton.click());
      const allDoc = parseMocefDocument(allMarkdown);
      if (allDoc.exportScope !== 'full_authorized') throw new Error(`full export scope=${allDoc.exportScope}`);
      const allIds = snapshotIds(allDoc);
      const expectedAll = ['acc-mocef-local-1', 'acc-mocef-local-2', 'acc-mocef-local-3'];
      if (JSON.stringify(allIds) !== JSON.stringify(expectedAll)) {
        throw new Error(`full authorized export snapshot ids mismatch: ${JSON.stringify(allIds)}`);
      }
      await page.getByText('Ausgewählt: 1 von 3').waitFor({ state: 'visible', timeout: 5000 });
      await checkOverflowAndTouch(page, `UXA08@${width}`, ['#mocef-tab-export']);
      record('UXA08_EXPORT_SCOPES', width, 'PASS', `labelsDistinct=true selected=[${selectedIds.join(',')}] full=[${allIds.join(',')}]`);
    } catch (error) {
      record('UXA08_EXPORT_SCOPES', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA09 optional data + salary opt-in defaults/exclusion
// ---------------------------------------------------------------------------
async function scenarioUXA09(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA09@${width}` });
      await page.goto(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html?scenario=mocef&apps=multi&lang=de`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).click();
      const panel = page.locator('#mocef-workspace-panel');
      await panel.waitFor({ state: 'visible', timeout: 10000 });
      if ((await page.locator('#mocef-tab-export').getAttribute('aria-selected')) !== 'true') {
        await page.locator('#mocef-tab-export').click();
      }
      const optionalLabels = [
        'Kontaktdaten',
        'Freitextnotizen',
        'Anschreiben',
        'Verlauf und Statusverlauf',
        'CV-Referenz (keine PDF- oder CV-Rohdaten)',
        'Gehaltsvorstellung und -angebot',
      ];
      const contactBox = panel.getByLabel('Kontaktdaten', { exact: true });
      const notesBox = panel.getByLabel('Freitextnotizen', { exact: true });
      const salaryBox = panel.getByLabel('Gehaltsvorstellung und -angebot', { exact: true });
      for (const label of optionalLabels) {
        const box = panel.getByLabel(label, { exact: true });
        if (!(await box.isVisible())) throw new Error(`optional checkbox missing: ${label}`);
        if (await box.isChecked()) throw new Error(`optional checkbox not excluded by default: ${label}`);
      }
      const activeCategories = panel.locator('.mocef-export__active-categories');
      const defaultCategoriesText = await activeCategories.innerText();
      if (!defaultCategoriesText.includes('keine (nur immer enthaltene Felder)')) {
        throw new Error(`default active categories text mismatch: ${defaultCategoriesText}`);
      }
      await panel.getByRole('checkbox', { name: 'Synthetic Role', exact: true }).check();
      await page.getByText('Ausgewählt: 1 von 3').waitFor({ state: 'visible', timeout: 5000 });
      const selectedButton = page.getByRole('group', { name: 'Bewerbungen exportieren' }).getByRole('button', { name: 'Auswahl exportieren', exact: true });

      const exportSnapshot = async (label) => {
        const markdown = await downloadTextFromClick(page, () => selectedButton.click());
        const document = parseMocefDocument(markdown);
        const snapshot = document.snapshot?.[0];
        if (!snapshot) throw new Error(`${label}: export snapshot missing`);
        return snapshot;
      };
      const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined;

      const defaultSnapshot = await exportSnapshot('default');
      if (has(defaultSnapshot, 'contact') || has(defaultSnapshot, 'notes') || has(defaultSnapshot, 'salary')) {
        throw new Error(`default export leaked optional data: ${Object.keys(defaultSnapshot).join(',')}`);
      }
      if (defaultSnapshot.followUp && has(defaultSnapshot.followUp, 'note')) {
        throw new Error('default export leaked follow-up note');
      }

      await contactBox.check();
      if (!(await activeCategories.innerText()).includes('Kontaktdaten')) throw new Error('active categories did not reflect contact opt-in');
      const contactSnapshot = await exportSnapshot('contact');
      if (!has(contactSnapshot, 'contact') || contactSnapshot.contact?.name !== 'Synthetic Contact') {
        throw new Error('contact opt-in did not export contact category');
      }
      if (has(contactSnapshot, 'notes') || has(contactSnapshot, 'salary')) {
        throw new Error('contact opt-in exported unselected categories');
      }
      await contactBox.uncheck();
      const afterContactUncheck = await exportSnapshot('contact-unchecked');
      if (has(afterContactUncheck, 'contact')) throw new Error('contact still exported after uncheck');
      if (!(await activeCategories.innerText()).includes('keine (nur immer enthaltene Felder)')) {
        throw new Error('active categories not reset after uncheck');
      }

      await salaryBox.check();
      if (!(await activeCategories.innerText()).includes('Gehaltsvorstellung und -angebot')) throw new Error('active categories did not reflect salary opt-in');
      const salarySnapshot = await exportSnapshot('salary');
      if (!has(salarySnapshot, 'salary') || salarySnapshot.salary?.expectation?.amount !== 65000) {
        throw new Error(`salary opt-in missing/mismatch: ${JSON.stringify(salarySnapshot.salary)}`);
      }
      if (has(salarySnapshot, 'contact') || has(salarySnapshot, 'notes')) {
        throw new Error('salary opt-in exported unselected categories');
      }
      await salaryBox.uncheck();
      const afterSalaryUncheck = await exportSnapshot('salary-unchecked');
      if (has(afterSalaryUncheck, 'salary')) throw new Error('salary still exported after uncheck');
      await notesBox.waitFor({ state: 'visible', timeout: 2000 });
      await checkOverflowAndTouch(page, `UXA09@${width}`, ['#mocef-tab-export']);
      record('UXA09_OPTIONAL_DATA', width, 'PASS', 'defaults=excluded contact=only+off salary=only+off');
    } catch (error) {
      record('UXA09_OPTIONAL_DATA', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA10 comfortable Markdown editor (size, resize, buttons, mobile)
// ---------------------------------------------------------------------------
async function scenarioUXA10(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA10@${width}` });
      await createDraftAndOpenApplications(page);
      const editor = page.locator('#career-context-markdown');
      await editor.waitFor({ state: 'attached', timeout: 15000 });
      await editor.scrollIntoViewIfNeeded();
      const metrics = await page.evaluate(() => {
        const ta = document.querySelector('#career-context-markdown');
        const style = getComputedStyle(ta);
        const rect = ta.getBoundingClientRect();
        const actions = [...document.querySelectorAll('.career-context-exchange__actions button, .career-context-exchange__actions a')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          })
          .map((el) => {
            const r = el.getBoundingClientRect();
            return { text: (el.textContent ?? '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) };
          });
        return {
          minHeight: parseFloat(style.minHeight),
          resize: style.resize,
          fontSize: parseFloat(style.fontSize),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          innerWidth: window.innerWidth,
          actions,
          visible: rect.width > 0 && rect.height > 0,
        };
      });
      const requiredMin = width < 768 ? 250 : 300;
      if (!metrics.visible) throw new Error('markdown editor not visible');
      if (metrics.minHeight < requiredMin) throw new Error(`markdown editor min-height too small: ${metrics.minHeight}px`);
      if (metrics.height < metrics.minHeight - 2) throw new Error(`markdown editor rendered height ${metrics.height} < min-height ${metrics.minHeight}`);
      if (metrics.resize !== 'vertical') throw new Error(`markdown editor resize not vertical: ${metrics.resize}`);
      if (metrics.fontSize < 12.5) throw new Error(`markdown editor font too small: ${metrics.fontSize}px`);
      if (metrics.width < 200) throw new Error(`markdown editor too narrow: ${metrics.width}px`);
      if (metrics.left < -1 || metrics.right > metrics.innerWidth + 1) throw new Error('markdown editor outside viewport');
      if (metrics.overflow > 1) throw new Error(`markdown editor section horizontal overflow ${metrics.overflow}px`);
      if (metrics.actions.length < 3) throw new Error(`expected >=3 markdown actions, got ${metrics.actions.length}`);
      const small = metrics.actions.filter((action) => action.w < 44 || action.h < 44);
      if (small.length > 0) throw new Error(`markdown action below 44px: ${JSON.stringify(small.slice(0, 3))}`);
      await editor.fill('Synthetic career context input');
      if ((await editor.inputValue()) !== 'Synthetic career context input') throw new Error('markdown editor not editable');
      await checkOverflowAndTouch(page, `UXA10@${width}`, ['.career-context-exchange__actions button']);
      record('UXA10_MARKDOWN_EDITOR', width, 'PASS', `minH=${metrics.minHeight}px h=${metrics.height}px resize=${metrics.resize} actions=${metrics.actions.length} >=44px`);
    } catch (error) {
      record('UXA10_MARKDOWN_EDITOR', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA11 Career Dashboard KPI groups + cockpit metrics + infographic zoom/pan
// ---------------------------------------------------------------------------
async function scenarioUXA11(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA11@${width}` });
      await createDraftAndOpenApplications(page);
      await page.locator('.career-dashboard').waitFor({ state: 'visible', timeout: 15000 });
      const kpiInfo = await page.evaluate(() => {
        const cockpit = document.querySelector('.applications-cockpit');
        const career = document.querySelector('.career-dashboard');
        const text = cockpit?.innerText ?? '';
        return {
          hasCockpit: Boolean(cockpit),
          hasCareer: Boolean(career),
          text,
          careerGroups: [...document.querySelectorAll('.career-dashboard [data-kpi-group]')].map((el) => el.getAttribute('data-kpi-group')),
          careerGroupTitles: [...document.querySelectorAll('.career-dashboard .jm-cockpit-group-title')].map((el) => (el.textContent ?? '').trim()),
          cockpitGroups: [...document.querySelectorAll('.applications-cockpit [data-kpi-group]')].map((el) => el.getAttribute('data-kpi-group')),
          statusGroup: document.querySelector('.applications-cockpit [data-kpi-group="status"]')?.innerText ?? '',
          followGroup: document.querySelector('.applications-cockpit [data-kpi-group="follow-ups"]')?.innerText ?? '',
          careerCards: document.querySelectorAll('.career-dashboard__card').length,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      if (!kpiInfo.hasCockpit || !kpiInfo.hasCareer) throw new Error('career dashboard not mounted in applications cockpit');
      const expectedGroups = ['stock', 'results', 'due'];
      for (const group of expectedGroups) {
        if (!kpiInfo.careerGroups.includes(group)) throw new Error(`career KPI group missing: ${group}`);
      }
      if (kpiInfo.careerGroups.length !== 3) throw new Error(`career KPI group count=${kpiInfo.careerGroups.length}`);
      if (kpiInfo.careerCards < 8) throw new Error(`career KPI cards missing: ${kpiInfo.careerCards}`);
      for (const group of ['stock', 'results', 'due', 'status', 'follow-ups']) {
        if (!kpiInfo.cockpitGroups.includes(group)) throw new Error(`cockpit KPI group missing: ${group}`);
      }
      for (const label of [
        'Bestand',
        'Ergebnisse',
        'Fristen',
        'Status & Bestand',
        'Wiedervorlagen',
        'Bewerbungen gesamt',
        'Entwürfe',
        'Versendet',
        'Gespräche',
        'Offene Wiedervorlagen',
        'Aktiv',
        'Rückmeldungsquote',
        'Interviews (Status/Termine)',
        'Angebote',
        'Überfällige Wiedervorlagen',
        'Wiedervorlagen 7 Tage',
        'Interviews 7 Tage',
        'Veraltete Entwürfe',
      ]) {
        if (!kpiInfo.text.includes(label)) throw new Error(`KPI label missing from applications cockpit: ${label}`);
      }
      for (const label of ['Bewerbungen gesamt', 'Entwürfe', 'Versendet', 'Gespräche']) {
        if (!kpiInfo.statusGroup.includes(label)) throw new Error(`status group missing ${label}`);
      }
      if (!kpiInfo.followGroup.includes('Offene Wiedervorlagen')) throw new Error('follow-up group missing Offene Wiedervorlagen');
      if (kpiInfo.overflow > 1) throw new Error(`career dashboard horizontal overflow ${kpiInfo.overflow}px`);

      // UX-12/ZOOM: MOCEF infographic zoom/pan controls preserved.
      const helpButton = page.getByRole('button', { name: 'Hey, guck mal!', exact: true });
      await helpButton.waitFor({ state: 'visible', timeout: 10000 });
      await helpButton.click();
      const dialog = page.locator('.mocef-help-dialog');
      await dialog.waitFor({ state: 'visible', timeout: 10000 });
      const status = dialog.getByRole('status');
      if (!(await status.innerText()).includes('Zoom 100%')) throw new Error(`initial infographic zoom status: ${await status.innerText()}`);
      const stage = dialog.locator('.mocef-help-dialog__stage');
      if (!(await stage.locator('img').count())) throw new Error('infographic image missing');
      await dialog.getByRole('button', { name: 'Vergrößern' }).click();
      if (!(await status.innerText()).includes('Zoom 125%')) throw new Error(`zoom in status: ${await status.innerText()}`);
      await dialog.getByRole('button', { name: 'Verkleinern' }).click();
      if (!(await status.innerText()).includes('Zoom 100%')) throw new Error(`zoom out status: ${await status.innerText()}`);
      await stage.focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => (document.querySelector('.mocef-help-dialog__stage img')?.getAttribute('style') ?? '').includes('translate(24px'));
      await page.keyboard.press('0');
      await page.waitForFunction(() => {
        const style = document.querySelector('.mocef-help-dialog__stage img')?.getAttribute('style') ?? '';
        return style.includes('translate(0px, 0px)') && style.includes('scale(1)');
      });
      if (!(await status.innerText()).includes('Zoom 100%')) throw new Error('zoom reset status mismatch');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden', timeout: 5000 });
      record('UXA11_CAREER_KPIS', width, 'PASS', `groups=${kpiInfo.careerGroups.join('+')}+cockpit status/follow-ups cards=${kpiInfo.careerCards} allLabels=present infographicZoomPan=preserved`);
    } catch (error) {
      record('UXA11_CAREER_KPIS', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA12 general + workflow help (intro once, diagram, FAQ, close/Escape/focus)
// ---------------------------------------------------------------------------
const HELP_COPY = {
  de: {
    general: {
      title: 'Ihr Weg zur Bewerbung',
      intro: 'Passende Stellen finden, Ihre Unterlagen vorbereiten und den Überblick über Ihre Bewerbungen behalten.',
      stepsHeading: 'In sechs Schritten zur Bewerbung',
      faqHeading: 'Häufige Fragen',
      close: 'Hilfe schließen',
    },
    workflow: {
      title: 'Von der Stelle zur Bewerbung',
      intro: 'Merken Sie interessante Angebote, bereiten Sie Ihre Unterlagen vor oder erfassen Sie eine bereits abgeschickte Bewerbung – direkt aus Ihrer Stellensuche.',
      faqHeading: 'Häufige Fragen',
      close: 'Hilfe schließen',
    },
  },
  en: {
    general: {
      title: 'Your path to applying',
      intro: 'Find suitable jobs, prepare your documents and keep track of your applications.',
      stepsHeading: 'Six steps to your application',
      faqHeading: 'Frequently asked questions',
      close: 'Close help',
    },
    workflow: {
      title: 'From job posting to application',
      intro: 'Bookmark interesting offers, prepare your documents or record an application you have already sent – directly from your job search.',
      faqHeading: 'Frequently asked questions',
      close: 'Close help',
    },
  },
};

async function verifyHelpFlow(browser, width, lang) {
  const copy = HELP_COPY[lang];
  const context = await newContext(browser, { width });
  try {
    const page = await context.newPage();
    await installRoutes(page, { label: `UXA12-${lang}@${width}` });
    await page.goto(`${BASE}/tests/e2e/jm-product-acceptance-2-15-0-harness.html?scenario=help&lang=${lang}&open=general`, { waitUntil: 'domcontentloaded' });
    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ state: 'visible', timeout: 15000 });
    const assertDialogInViewport = async (label) => {
      const ok = await page.evaluate(() => {
        const el = document.querySelector('.help-dialog');
        if (!el) return { ok: false, reason: 'missing' };
        const r = el.getBoundingClientRect();
        return {
          ok: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
          rect: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) },
          viewport: { w: innerWidth, h: innerHeight },
        };
      });
      if (!ok.ok) throw new Error(`${label}: dialog outside viewport ${JSON.stringify(ok)}`);
    };
    const assertCloseSize = async (visibleClose, label) => {
      const box = await visibleClose.boundingBox();
      if (!box || box.width < 44 || box.height < 44) throw new Error(`${label}: close target below 44px ${JSON.stringify(box)}`);
      await visibleClose.waitFor({ state: 'visible', timeout: 3000 });
    };
    const assertIntroOnce = async (intro, variant, label) => {
      const introCount = (await dialog.innerText()).split(intro).length - 1;
      if (introCount !== 1) throw new Error(`${label}: intro appears ${introCount} times`);
      const introNodes = dialog.locator('.help-dialog__intro');
      if ((await introNodes.count()) !== 1) throw new Error(`${label}: expected one intro node, got ${await introNodes.count()}`);
      if ((await introNodes.first().innerText()).trim() !== intro) throw new Error(`${label}: intro text mismatch`);
      if ((await dialog.getAttribute('aria-describedby')) !== `user-help-${variant}-intro`) throw new Error(`${label}: aria-describedby mismatch`);
      if (await dialog.locator('.user-help-lede').count()) throw new Error(`${label}: duplicate lede still present`);
    };
    const assertFocusOnClose = async (label) => {
      try {
        await page.waitForFunction(() => Boolean(document.activeElement?.classList?.contains('help-dialog__close')), null, { timeout: 2500 });
      } catch {
        const activeInfo = await page.evaluate(() => `${document.activeElement?.tagName ?? 'none'}.${document.activeElement?.getAttribute('class') ?? ''}`);
        throw new Error(`${label}: focus not on close control on open (${activeInfo})`);
      }
    };

    // General help (initially open from query param).
    const general = copy.general;
    const generalHeading = await dialog.getByRole('heading').first().innerText();
    if (!generalHeading.includes(general.title)) throw new Error(`${lang}: general title mismatch ${JSON.stringify(generalHeading)}`);
    await assertIntroOnce(general.intro, 'general', `${lang}:general`);
    if ((await dialog.locator('.user-help-step').count()) !== 6) throw new Error(`${lang}: general steps count`);
    if (!(await dialog.innerText()).includes(general.stepsHeading)) throw new Error(`${lang}: general steps heading missing`);
    const generalFaqCount = await dialog.locator('.user-help-faq details').count();
    if (generalFaqCount < 5) throw new Error(`${lang}: general FAQ details ${generalFaqCount}`);
    if (!(await dialog.innerText()).includes(general.faqHeading)) throw new Error(`${lang}: general FAQ heading missing`);
    await assertDialogInViewport(`${lang}:general`);
    await assertCloseSize(dialog.getByRole('button', { name: general.close }), `${lang}:general`);
    await assertFocusOnClose(`${lang}:general`);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });

    // Reopen via trigger -> close via button -> focus returns to trigger.
    await page.locator('#open-general').click();
    await dialog.waitFor({ state: 'visible', timeout: 10000 });
    await assertFocusOnClose(`${lang}:general-reopen`);
    await dialog.getByRole('button', { name: general.close }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });
    const generalFocusReturn = await page.evaluate(() => document.activeElement?.id ?? '');
    if (generalFocusReturn !== 'open-general') throw new Error(`${lang}: focus did not return to general trigger (${generalFocusReturn})`);

    // Workflow help.
    const workflow = copy.workflow;
    await page.locator('#open-workflow').click();
    await dialog.waitFor({ state: 'visible', timeout: 10000 });
    const workflowHeading = await dialog.getByRole('heading').first().innerText();
    if (!workflowHeading.includes(workflow.title)) throw new Error(`${lang}: workflow title mismatch ${JSON.stringify(workflowHeading)}`);
    await assertIntroOnce(workflow.intro, 'workflow', `${lang}:workflow`);
    if ((await dialog.locator('.user-help-flow').count()) !== 1) throw new Error(`${lang}: workflow diagram missing`);
    if ((await dialog.locator('.user-help-flow__lane').count()) !== 3) throw new Error(`${lang}: workflow lanes count != 3`);
    const workflowFaqCount = await dialog.locator('.user-help-faq details').count();
    if (workflowFaqCount < 5) throw new Error(`${lang}: workflow FAQ details ${workflowFaqCount}`);
    if (!(await dialog.innerText()).includes(workflow.faqHeading)) throw new Error(`${lang}: workflow FAQ heading missing`);
    await assertDialogInViewport(`${lang}:workflow`);
    await assertCloseSize(dialog.getByRole('button', { name: workflow.close }), `${lang}:workflow`);
    await assertFocusOnClose(`${lang}:workflow`);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });
    const workflowFocusReturn = await page.evaluate(() => document.activeElement?.id ?? '');
    if (workflowFocusReturn !== 'open-workflow') throw new Error(`${lang}: focus did not return to workflow trigger (${workflowFocusReturn})`);
    return generalFaqCount + workflowFaqCount;
  } finally {
    await context.close();
  }
}

async function scenarioUXA12(browser) {
  for (const width of WIDTHS) {
    try {
      const faqDe = await verifyHelpFlow(browser, width, 'de');
      let detail = `de faq=${faqDe} introOnce=true flow=3lanes close44=true escape=true focusReturn=true`;
      if (width === 1440) {
        const faqEn = await verifyHelpFlow(browser, width, 'en');
        detail += ` en faq=${faqEn}`;
      }
      record('UXA12_HELP', width, 'PASS', detail);
    } catch (error) {
      record('UXA12_HELP', width, 'FAIL', String(error?.message ?? error));
    }
  }
}

// ---------------------------------------------------------------------------
// UXA13 sticky navigation and scroll behavior
// ---------------------------------------------------------------------------
async function measureStickyOverlaps(page, scopeSelector = null) {
  return page.evaluate((scope) => {
    const isVisible = (el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.01;
    };
    const pathOf = (el) => {
      const parts = [];
      let node = el;
      let depth = 0;
      while (node && node.nodeType === 1 && depth < 7) {
        let part = node.tagName.toLowerCase();
        if (node.id) {
          part += `#${node.id}`;
          parts.unshift(part);
          break;
        }
        const cls = (node.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
        if (cls.length) part += `.${cls.join('.')}`;
        const parent = node.parentElement;
        if (parent) {
          const siblings = [...parent.children].filter((s) => s.tagName === node.tagName);
          if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`;
        }
        parts.unshift(part);
        node = node.parentElement;
        depth += 1;
      }
      return parts.join(' > ');
    };
    const overlayRoot = (el) => {
      let node = el;
      while (node && node.nodeType === 1) {
        const cs = getComputedStyle(node);
        if (cs.position === 'fixed' || cs.position === 'sticky') return node;
        node = node.parentElement;
      }
      return null;
    };
    const root = scope ? document.querySelector(scope) : document;
    if (!root) return { error: `scope missing: ${scope}` };
    const targets = [];
    for (const el of root.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"],button,a[href],select,input:not([type="hidden"]),textarea,summary,[role="tab"],[role="button"]')) {
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
      targets.push({
        el,
        kind: /^H[1-6]$/.test(el.tagName) || el.getAttribute('role') === 'heading' ? 'heading' : 'action',
        label: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60),
      });
    }
    const overlaps = [];
    for (const { el, kind, label } of targets) {
      const r = el.getBoundingClientRect();
      const vx1 = Math.max(r.left, 0);
      const vx2 = Math.min(r.right, innerWidth);
      const vy1 = Math.max(r.top, 0);
      const vy2 = Math.min(r.bottom, innerHeight);
      if (vx2 - vx1 < 2 || vy2 - vy1 < 2) continue;
      const points = [
        { name: 'center', x: (vx1 + vx2) / 2, y: (vy1 + vy2) / 2 },
        { name: 'top-left', x: vx1 + 2, y: vy1 + 2 },
        { name: 'top-right', x: vx2 - 2, y: vy1 + 2 },
        { name: 'bottom-left', x: vx1 + 2, y: vy2 - 2 },
        { name: 'bottom-right', x: vx2 - 2, y: vy2 - 2 },
      ];
      for (const pt of points) {
        if (pt.x < 0 || pt.y < 0 || pt.x >= innerWidth || pt.y >= innerHeight) continue;
        const stack = document.elementsFromPoint(pt.x, pt.y);
        if (!stack.length) continue;
        const targetIndex = stack.findIndex((s) => s === el || el.contains(s) || s.contains(el));
        const above = targetIndex === -1 ? stack : stack.slice(0, targetIndex);
        for (const s of above) {
          const overlay = overlayRoot(s);
          if (!overlay) continue;
          if (overlay === el || overlay.contains(el) || el.contains(overlay)) continue;
          overlaps.push({
            kind,
            point: pt.name,
            target: label,
            targetSelector: pathOf(el),
            blocker: pathOf(overlay),
            blockerClass: overlay.getAttribute('class') || '',
            blockerPosition: getComputedStyle(overlay).position,
            blockerText: (overlay.getAttribute('aria-label') || overlay.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40),
          });
          break;
        }
      }
    }
    const seen = new Set();
    const deduped = overlaps.filter((entry) => {
      const key = `${entry.kind}|${entry.targetSelector}|${entry.blocker}|${entry.point}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const backToTop = [...document.querySelectorAll('.back-to-top')].filter(isVisible).map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        selector: pathOf(el),
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        display: cs.display,
        visibility: cs.visibility,
        zIndex: cs.zIndex,
      };
    });
    return {
      scrollY: Math.round(window.scrollY),
      innerWidth,
      innerHeight,
      docHeight: Math.round(document.documentElement.scrollHeight),
      targetCount: targets.length,
      overlaps: deduped,
      backToTop,
    };
  }, scopeSelector);
}

async function probeStickyArrival(page, mode) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(250);
  await page.evaluate((arrivalMode) => {
    const heading = document.querySelector('.dashboard-v2__storage-notice h2')
      || document.querySelector('.dashboard-v2__profile-card h2')
      || document.querySelector('main h2');
    if (!heading) return;
    if (arrivalMode === 'anchor') {
      heading.scrollIntoView({ block: 'start' });
    } else {
      heading.setAttribute('tabindex', '-1');
      heading.focus();
    }
  }, mode);
  await page.waitForTimeout(400);
  return page.evaluate((arrivalMode) => {
    const heading = document.querySelector('.dashboard-v2__storage-notice h2')
      || document.querySelector('.dashboard-v2__profile-card h2')
      || document.querySelector('main h2');
    const navbar = document.querySelector('header.navbar');
    if (!heading || !navbar) return { error: 'heading or navbar missing' };
    const r = heading.getBoundingClientRect();
    const nb = navbar.getBoundingClientRect();
    const cx = Math.min(innerWidth - 2, Math.max(2, r.left + r.width / 2));
    const cy = Math.min(innerHeight - 2, Math.max(2, r.top + r.height / 2));
    const stack = document.elementsFromPoint(cx, cy);
    const coveredByNavbar = stack.some((s) => s && (s === navbar || (s.closest && s.closest('header.navbar'))));
    return {
      top: Math.round(r.top),
      navbarBottom: Math.round(nb.bottom),
      navbarScrolled: navbar.classList.contains('scrolled'),
      coveredByNavbar,
      focused: arrivalMode === 'focus' ? document.activeElement === heading : undefined,
      text: (heading.textContent || '').trim().slice(0, 40),
    };
  }, mode);
}

async function scenarioUXA13(browser) {
  for (const width of WIDTHS) {
    const context = await newContext(browser, { width, height: 800, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      await installRoutes(page, { label: `UXA13@${width}` });
      await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
      await page.locator('#dashboard-v2-title').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('.dashboard-v2__profile-card').waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(350);
      const headerInfo = await page.evaluate(() => {
        const header = document.querySelector('header.navbar');
        if (!header) return { error: 'navbar missing' };
        const cs = getComputedStyle(header);
        return { position: cs.position, height: Math.round(header.getBoundingClientRect().height) };
      });
      if (headerInfo.error || headerInfo.position !== 'sticky') throw new Error(`navbar not sticky: ${JSON.stringify(headerInfo)}`);

      const samples = [];
      const failuresOfProbe = [];
      const recordSample = (label, raw) => {
        const center = raw.overlaps.filter((o) => o.point === 'center');
        const fixedCenter = center.filter((o) => /back-to-top|navbar-mini-menu|mobile-menu/.test(o.blockerClass || o.blocker));
        const stickyNavCenter = center.filter((o) => /navbar/.test(o.blockerClass || o.blocker) && !fixedCenter.includes(o));
        const otherCenter = center.filter((o) => !fixedCenter.includes(o) && !stickyNavCenter.includes(o));
        samples.push({
          label,
          y: raw.scrollY,
          overlaps: raw.overlaps.length,
          center: center.length,
          fixedCenter: fixedCenter.length,
          stickyNavCenter: stickyNavCenter.length,
          otherCenter: otherCenter.length,
          sample: raw.overlaps.slice(0, 2),
        });
        if (fixedCenter.length || otherCenter.length) {
          failuresOfProbe.push({ label, fixedCenter: fixedCenter.slice(0, 2), otherCenter: otherCenter.slice(0, 2) });
        }
      };

      const topRaw = await measureStickyOverlaps(page);
      recordSample('top-0', topRaw);
      if (topRaw.backToTop.length) throw new Error('back-to-top visible at top');
      if (topRaw.overlaps.length > 0) throw new Error(`targets overlapped at top-0: ${JSON.stringify(topRaw.overlaps.slice(0, 3))}`);

      for (const fraction of [0.25, 0.5, 0.75, 1.0]) {
        await page.evaluate((f) => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - window.innerHeight) * f)), fraction);
        await page.waitForTimeout(230);
        const raw = await measureStickyOverlaps(page);
        recordSample(`down-${Math.round(fraction * 100)}`, raw);
      }

      const bottom = await page.evaluate(() => ({
        scrollY: Math.round(window.scrollY),
        maxScroll: Math.round(document.documentElement.scrollHeight - window.innerHeight),
        backToTop: [...document.querySelectorAll('.back-to-top')].filter((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        }).map((el) => {
          const r = el.getBoundingClientRect();
          return {
            x: Math.round(r.x),
            y: Math.round(r.y),
            w: Math.round(r.width),
            h: Math.round(r.height),
            cx: Math.round(r.x + r.width / 2),
            cy: Math.round(r.y + r.height / 2),
          };
        }),
      }));
      if (bottom.maxScroll <= 0) throw new Error('profile page not scrollable');
      if (Math.abs(bottom.scrollY - bottom.maxScroll) > 2) throw new Error(`did not reach bottom: ${bottom.scrollY}/${bottom.maxScroll}`);
      if (bottom.backToTop.length < 1) throw new Error('back-to-top not shown at bottom');
      for (const btt of bottom.backToTop) {
        if (btt.w < 44 || btt.h < 44 || btt.w > 64 || btt.h > 64) throw new Error(`back-to-top size not compact 44px: ${JSON.stringify(btt)}`);
        const centerTop = await page.evaluate(({ x, y }) => {
          const stack = document.elementsFromPoint(x, y);
          const top = stack[0];
          return top ? { tag: top.tagName.toLowerCase(), cls: top.getAttribute('class') || '', insideBackToTop: Boolean(top.closest('.back-to-top')) } : null;
        }, { x: btt.cx, y: btt.cy });
        if (!centerTop || !centerTop.insideBackToTop) throw new Error(`back-to-top center obstructed: ${JSON.stringify(centerTop)}`);
      }
      const bottomOverlap = await page.evaluate(() => {
        const btts = [...document.querySelectorAll('.back-to-top')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        if (!btts.length) return [];
        const targets = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,button,a[href],select,input:not([type="hidden"]),textarea,summary,[role="tab"],[role="button"]')]
          .filter((el) => !el.closest('.back-to-top'))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'
              && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
          });
        const hits = [];
        for (const b of btts) {
          const br = b.getBoundingClientRect();
          for (const t of targets) {
            const r = t.getBoundingClientRect();
            if (r.left < br.right && r.right > br.left && r.top < br.bottom && r.bottom > br.top) {
              hits.push({
                target: (t.getAttribute('aria-label') || t.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40),
                blocker: b.getAttribute('class') || 'back-to-top',
              });
            }
          }
        }
        return hits;
      });
      if (bottomOverlap.length > 0) throw new Error(`back-to-top overlaps interactive controls at bottom: ${JSON.stringify(bottomOverlap.slice(0, 3))}`);

      // Scroll up slightly: sticky navbar must reveal again and remain sticky.
      const beforeUp = await page.evaluate(() => Math.round(window.scrollY));
      await page.evaluate(() => window.scrollBy(0, -24));
      await page.waitForTimeout(280);
      const navUp = await page.evaluate(() => {
        const header = document.querySelector('header.navbar');
        return {
          scrolled: header?.classList.contains('scrolled') ?? null,
          position: header ? getComputedStyle(header).position : null,
          y: Math.round(window.scrollY),
        };
      });
      if (navUp.scrolled !== false) throw new Error('sticky navbar did not reveal on scroll up');
      if (navUp.position !== 'sticky') throw new Error(`navbar position after scroll up: ${navUp.position}`);
      if (navUp.y >= beforeUp) throw new Error(`scroll up did not move page (${beforeUp} -> ${navUp.y})`);

      // Click the floating back-to-top control: smooth scroll to top, hide control.
      await page.locator('.back-to-top:visible').first().click();
      await page.waitForFunction(() => window.scrollY <= 2, null, { timeout: 3500 });
      const topAfter = await page.evaluate(() => ({
        scrollY: Math.round(window.scrollY),
        visibleBackToTop: [...document.querySelectorAll('.back-to-top')].filter((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        }).length,
      }));
      if (topAfter.scrollY > 2) throw new Error(`back-to-top did not reach top: ${topAfter.scrollY}`);
      if (topAfter.visibleBackToTop !== 0) throw new Error('back-to-top still visible at top');

      if (failuresOfProbe.length) throw new Error(`fixed overlay covers target center: ${JSON.stringify(failuresOfProbe.slice(0, 2))}`);

      // Arrive via anchor (scrollIntoView) and focus from below: heading must land below sticky navbar.
      const anchor = await probeStickyArrival(page, 'anchor');
      if (anchor.error) throw new Error(`anchor probe failed: ${anchor.error}`);
      if (anchor.navbarScrolled) throw new Error('expected sticky navbar to reveal on upward anchor jump');
      if (anchor.top < anchor.navbarBottom - 2) throw new Error(`anchor heading covered by sticky navbar: ${JSON.stringify(anchor)}`);
      if (anchor.coveredByNavbar) throw new Error(`anchor heading center hit navbar: ${JSON.stringify(anchor)}`);
      const focusProbe = await probeStickyArrival(page, 'focus');
      if (focusProbe.error) throw new Error(`focus probe failed: ${focusProbe.error}`);
      if (!focusProbe.focused) throw new Error('focus probe heading did not receive focus');
      if (focusProbe.top < focusProbe.navbarBottom - 2) throw new Error(`focused heading covered by sticky navbar: ${JSON.stringify(focusProbe)}`);
      if (focusProbe.coveredByNavbar) throw new Error(`focused heading center hit navbar: ${JSON.stringify(focusProbe)}`);

      const residualEdge = samples.reduce((sum, sample) => sum + Math.max(0, sample.overlaps - sample.center), 0);
      const stickyNavCenters = samples.reduce((sum, sample) => sum + sample.stickyNavCenter, 0);
      record(
        'UXA13_STICKY_SCROLL',
        width,
        'PASS',
        `samples=${samples.map((s) => `${s.label}:${s.overlaps}`).join(',')} residualEdge=${residualEdge} stickyNavScrollUpCenter=${stickyNavCenters} fixedCenter=0 anchorClear=true focusClear=true backToTop44=true bottomControlsClear=true`,
      );
    } catch (error) {
      record('UXA13_STICKY_SCROLL', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA14 real browser Back/Forward across profile sections/workspace
// ---------------------------------------------------------------------------
async function scenarioUXA14(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page, { label: `UXA14@${width}` });
      await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
      await page.locator('#dashboard-v2-title').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('.dashboard-v2__profile-card').waitFor({ state: 'visible', timeout: 15000 });

      await selectProfileSection(page, 'cv');
      await page.locator('#dashboard-v2-cv-title').waitFor({ state: 'visible', timeout: 15000 });
      await selectProfileSection(page, 'applications');
      await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 15000 });
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).click();
      await page.locator('#mocef-workspace-panel').waitFor({ state: 'visible', timeout: 10000 });
      await page.getByRole('tab', { name: 'Import-Vorschau' }).click();
      await page.waitForURL(/mocef=import/, { timeout: 5000 });
      await selectProfileSection(page, 'cv');
      await page.locator('#dashboard-v2-cv-title').waitFor({ state: 'visible', timeout: 15000 });
      const apiCursor = state.api.length;

      // Back -> applications workspace restored with Import tab open.
      await page.goBack();
      await page.waitForFunction(() => {
        const params = new URLSearchParams(window.location.search);
        return window.location.pathname === '/profil' && params.get('tab') === 'applications' && params.get('mocef') === 'import';
      }, null, { timeout: 10000 });
      await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 15000 });
      await page.locator('#mocef-workspace-panel').waitFor({ state: 'visible', timeout: 10000 });
      if ((await page.locator('#mocef-tab-import').getAttribute('aria-selected')) !== 'true') {
        throw new Error('back navigation did not restore MOCEF Import tab');
      }

      // Back -> cv section.
      await page.goBack();
      await page.waitForFunction(() => {
        const params = new URLSearchParams(window.location.search);
        return window.location.pathname === '/profil' && params.get('tab') === 'cv';
      }, null, { timeout: 10000 });
      await page.locator('#dashboard-v2-cv-title').waitFor({ state: 'visible', timeout: 15000 });

      // Forward -> applications workspace restored again.
      await page.goForward();
      await page.waitForFunction(() => {
        const params = new URLSearchParams(window.location.search);
        return window.location.pathname === '/profil' && params.get('tab') === 'applications' && params.get('mocef') === 'import';
      }, null, { timeout: 10000 });
      await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 15000 });
      await page.locator('#mocef-workspace-panel').waitFor({ state: 'visible', timeout: 10000 });
      if ((await page.locator('#mocef-tab-import').getAttribute('aria-selected')) !== 'true') {
        throw new Error('forward navigation did not restore MOCEF Import tab');
      }

      // Forward -> cv section.
      await page.goForward();
      await page.waitForFunction(() => {
        const params = new URLSearchParams(window.location.search);
        return window.location.pathname === '/profil' && params.get('tab') === 'cv';
      }, null, { timeout: 10000 });
      await page.locator('#dashboard-v2-cv-title').waitFor({ state: 'visible', timeout: 15000 });
      const historyCalls = state.api.slice(apiCursor);
      if (historyCalls.some((entry) => /\/api\/(profile|match|cover-letter|ats-analysis)/.test(entry))) {
        throw new Error(`history navigation triggered AI call: ${historyCalls.join(',')}`);
      }
      record('UXA14_BACK_FORWARD', width, 'PASS', 'back=cv<applications+mocefImport forward=cv>applications+mocefImport noAI=true');
    } catch (error) {
      record('UXA14_BACK_FORWARD', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA15 consent, identity, logout, TTL (session recovery)
// ---------------------------------------------------------------------------
async function waitForQuiet(page, state, quietMs = 450, maxMs = 8000) {
  const started = Date.now();
  let lastCount = state.api.length;
  let quietSince = Date.now();
  while (Date.now() - started < maxMs) {
    await page.waitForTimeout(100);
    if (state.api.length !== lastCount) {
      lastCount = state.api.length;
      quietSince = Date.now();
    } else if (Date.now() - quietSince >= quietMs) {
      return;
    }
  }
}

async function scenarioUXA15(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page, { label: `UXA15@${width}` });
      await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await page.locator('#search-form').waitFor({ state: 'attached', timeout: 30000 });
      await waitForQuiet(page, state, 450, 8000);
      const cursor = state.api.length;
      const startedAt = Date.now();
      await clickNavProfile(page, width);
      await page.waitForURL(/\/profil/, { timeout: 10000 });
      await page.locator('.dashboard-v2__profile-card').waitFor({ state: 'visible', timeout: 15000 });
      await page.locator('.dashboard-v2__storage-notice').waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(650);
      const endedAt = Date.now();
      const events = state.apiEvents.slice(cursor);
      const consentEvents = events.filter((event) => event.method === 'GET' && event.pathname === '/api/ris/consents');
      const forbiddenEvents = events.filter((event) => !(event.method === 'GET' && event.pathname === '/api/ris/consents'));
      if (forbiddenEvents.length > 0) throw new Error(`profile overview navigation triggered forbidden API calls: ${forbiddenEvents.map((e) => `${e.method} ${e.pathname}`).join(',')}`);
      if (consentEvents.length !== 1) throw new Error(`expected exactly 1 consent status read on overview open, got ${consentEvents.length}`);
      const consent = consentEvents[0];
      if (consent.at < startedAt || consent.at > endedAt) throw new Error('consent read outside overview-open window');
      const dom = consent.dom;
      if (!dom
        || dom.pathname !== '/profil'
        || !(dom.search === '' || dom.search === '?tab=overview')
        || dom.storageNotice !== true
        || dom.applicationsActive !== false
        || dom.overviewCard !== true) {
        throw new Error(`consent read not proven to be triggered by overview mount: ${JSON.stringify(dom)}`);
      }
      const requestUrl = consent.pageUrl ? new URL(consent.pageUrl) : null;
      if (!requestUrl || requestUrl.pathname !== '/profil' || !(requestUrl.search === '' || requestUrl.search === '?tab=overview')) {
        throw new Error(`consent read page URL mismatch: ${consent.pageUrl}`);
      }

      // Section navigation to applications must not add API calls.
      const navCursor = state.api.length;
      await openProfileApplications(page, width);
      await page.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
      await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(350);
      const extraNavCalls = state.api.slice(navCursor);
      if (extraNavCalls.length > 0) throw new Error(`section navigation triggered API calls: ${extraNavCalls.join(',')}`);

      // Identity/logout: cross-tab removal clears identity + recovery data.
      const identityKey = JSON.stringify([AUTHORITY, 'uxa-user-a']);
      await page.evaluate(({ key, record }) => {
        sessionStorage.setItem(`mays.session-recovery.v1:${key}`, record);
      }, {
        key: identityKey,
        record: recoveryRecord(identityKey, { watchlist: [watchlistEntry('uxa-job', 'UXA WATCHLIST TITLE')] }),
      });
      const page2 = await context.newPage();
      await installRoutes(page2, { label: `UXA15-logout@${width}` });
      await page2.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await page2.locator('#search-form').waitFor({ timeout: 15000 });
      await page2.evaluate(({ userKey }) => {
        const ch = new BroadcastChannel('mj-tab-session-integrity-v1');
        ch.postMessage({ kind: 'remove', key: userKey, source: 'acceptance-other-tab' });
        setTimeout(() => ch.close(), 100);
      }, { userKey: USER_KEY });
      await page.waitForTimeout(1400);
      const afterLogout = await page.evaluate(({ key }) => ({
        user: sessionStorage.getItem('user:https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O:5hb3f6dj5ialg77jf4blur9g6g'),
        recovery: sessionStorage.getItem(`mays.session-recovery.v1:${key}`),
        recoveryKeys: Object.keys(sessionStorage).filter((name) => name.startsWith('mays.session-recovery.v1')),
      }), { key: identityKey });
      if (afterLogout.user !== null) throw new Error('identity not cleared on logout');
      if (afterLogout.recovery !== null || afterLogout.recoveryKeys.length > 0) throw new Error(`recovery survived logout: ${JSON.stringify(afterLogout.recoveryKeys)}`);
      await page2.close();
    } catch (error) {
      record('UXA15_CONSENT_IDENTITY_TTL', width, 'FAIL', `consent/identity: ${error?.message ?? error}`);
      await context.close();
      continue;
    }
    await context.close();

    // TTL: expired guest recovery record is discarded fail-safe.
    const ttlContext = await newContext(browser, { width });
    try {
      const page = await ttlContext.newPage();
      await installRoutes(page, { label: `UXA15-ttl@${width}` });
      await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await page.locator('#search-form').waitFor({ timeout: 15000 });
      await page.evaluate((record) => {
        sessionStorage.setItem('mays.session-recovery.v1:guest', record);
      }, recoveryRecord('guest', { watchlist: [watchlistEntry('ttl-job', 'TTL FOREIGN JOB')] }, Date.now() - 13 * 60 * 60 * 1000));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('#search-form').waitFor({ timeout: 15000 });
      await page.waitForTimeout(500);
      const left = await page.evaluate(() => sessionStorage.getItem('mays.session-recovery.v1:guest'));
      if (left !== null) throw new Error('expired recovery record not discarded');
      if (await page.getByText('TTL FOREIGN JOB').count()) throw new Error('expired TTL data shown');
      record('UXA15_CONSENT_IDENTITY_TTL', width, 'PASS', 'overviewConsent=1 navExtra=0 logoutClearsIdentity+Recovery expiredTTL=discarded');
    } catch (error) {
      record('UXA15_CONSENT_IDENTITY_TTL', width, 'FAIL', `ttl: ${error?.message ?? error}`);
    } finally {
      await ttlContext.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA16 application handover, cover letter, CV download paths
// ---------------------------------------------------------------------------
async function scenarioUXA16(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page, { label: `UXA16@${width}` });
      await search(page, 'React');
      await createDraftFromSearch(page);
      const card = resultCardFor(page, JOBS.react.title);
      await card.getByRole('button', { name: 'Anschreiben erstellen' }).click();
      const letterDialog = page.getByRole('dialog', { name: 'Bewerbungsschreiben' });
      await letterDialog.waitFor({ state: 'visible', timeout: 10000 });
      await letterDialog.getByRole('button', { name: 'Anschreiben generieren' }).click();
      const editor = letterDialog.getByRole('textbox', { name: 'Bearbeitbares Anschreiben' });
      await editor.waitFor({ state: 'visible', timeout: 15000 });
      const letterText = await editor.inputValue();
      if (!letterText.includes('Synthetic cover letter text for acceptance.')) throw new Error('generated cover letter content missing');
      const txtDownloadPromise = page.waitForEvent('download', { timeout: 15000 });
      await letterDialog.getByRole('button', { name: 'Download .txt' }).click();
      const txtDownload = await txtDownloadPromise;
      const downloadedLetter = fs.readFileSync(await txtDownload.path(), 'utf8');
      if (!downloadedLetter.includes('Synthetic cover letter text for acceptance.')) throw new Error('downloaded cover letter content mismatch');

      const savedHeading = letterDialog.getByRole('heading', { name: 'Ihre gespeicherten Lebensläufe' });
      await savedHeading.waitFor({ state: 'visible', timeout: 15000 });
      const section = letterDialog.locator('.letter-saved-cvs');
      if (!(await section.innerText()).includes(SAVED_CV.filename)) throw new Error('saved CV filename not shown');
      const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
      await section.getByRole('button', { name: 'Herunterladen' }).click();
      const download = await downloadPromise;
      const bytes = fs.readFileSync(await download.path());
      if (!bytes.equals(CV_BYTES)) throw new Error(`downloaded CV bytes differ (${bytes.length} vs ${CV_BYTES.length})`);
      if (state.s3Downloads !== 1) throw new Error(`expected one presigned CV download, got ${state.s3Downloads}`);
      if (!(await letterDialog.isVisible())) throw new Error('letter modal closed after CV download');
      if ((await editor.inputValue()) !== letterText) throw new Error('letter editor lost content after CV download');

      await letterDialog.getByRole('button', { name: 'Anschreiben in Bewerbungsverwaltung übernehmen' }).click();
      const handoff = page.getByRole('dialog', { name: 'In Bewerbungsverwaltung übernehmen' });
      await handoff.waitFor({ state: 'visible', timeout: 10000 });
      await handoff.getByRole('button', { name: 'Änderungen speichern' }).click();
      await handoff.waitFor({ state: 'hidden', timeout: 10000 });
      await page.getByText('Bewerbung in der Bewerbungsverwaltung aktualisiert.').waitFor({ state: 'visible', timeout: 10000 });
      if (state.coverLetterCalls !== 1) throw new Error(`unexpected cover-letter calls ${state.coverLetterCalls}`);
      await checkOverflowAndTouch(page, `UXA16@${width}`, ['#find-btn']);
      record('UXA16_EXISTING_FLOWS', width, 'PASS', `draftHandover=ok letter=generated+txt cvBytes=${bytes.length} adopt=ok coverLetterCalls=1`);
    } catch (error) {
      record('UXA16_EXISTING_FLOWS', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA17 existing ATS cockpit + job detail contracts
// ---------------------------------------------------------------------------
async function scenarioUXA17(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width });
    try {
      const page = await context.newPage();
      const state = await installRoutes(page, { label: `UXA17-detail@${width}` });
      await search(page, 'React');
      const trigger = resultCardFor(page, JOBS.react.title).getByRole('button', { name: `Details: ${JOBS.react.title}` });
      await trigger.waitFor({ state: 'visible', timeout: 10000 });
      await trigger.click();
      await page.locator('.job-detail').waitFor({ state: 'visible', timeout: 10000 });
      const detailDialog = page.getByRole('dialog');
      await detailDialog.waitFor({ state: 'visible', timeout: 5000 });
      const detailTitle = await page.locator('#job-detail-title').innerText();
      if (!detailTitle.includes(JOBS.react.title)) throw new Error(`job detail title mismatch: ${detailTitle}`);
      const detailText = await detailDialog.innerText();
      if (!detailText.includes('React-Anwendungen')) throw new Error('job detail full description missing');
      const close = detailDialog.getByRole('button', { name: 'Stellendetails schließen' });
      const closeBox = await close.boundingBox();
      // Allow subpixel layout rounding (e.g. 43.999996 for a CSS 44px box).
      if (!closeBox || closeBox.width < 43.99 || closeBox.height < 43.99) throw new Error(`job detail close below 44px ${JSON.stringify(closeBox)}`);
      const focusInside = await page.evaluate(() => {
        const dialog = document.querySelector('.job-detail');
        return Boolean(dialog && dialog.contains(document.activeElement));
      });
      if (!focusInside) throw new Error('job detail focus not inside dialog');
      await page.keyboard.press('Escape');
      await page.locator('.job-detail-overlay').waitFor({ state: 'hidden', timeout: 5000 });
      const focusReturned = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
      if (!focusReturned.includes(`Details: ${JOBS.react.title}`)) throw new Error(`job detail focus not restored to trigger (${focusReturned})`);
      if (state.api.some((entry) => /\/api\/(profile|match|cover-letter|ats-analysis)/.test(entry))) {
        throw new Error(`job detail triggered unexpected AI calls: ${state.api.join(',')}`);
      }

      const atsPage = await context.newPage();
      const atsState = await installRoutes(atsPage, { label: `UXA17-ats@${width}` });
      await atsPage.goto(`${BASE}/tests/e2e/ats-cockpit-harness.html?lang=de`, { waitUntil: 'domcontentloaded' });
      await atsPage.getByRole('heading', { name: 'ATS-Bewertung', exact: true }).waitFor({ state: 'visible', timeout: 20000 });
      for (const label of ['Pflichtbereich', 'Optional']) {
        if (!(await atsPage.getByText(label).count())) throw new Error(`ATS section badge missing: ${label}`);
      }
      const tipsToggle = atsPage.getByRole('button', { name: 'Ein-/ausblenden: Bewerbungshinweise' });
      if ((await tipsToggle.getAttribute('aria-expanded')) !== 'false') throw new Error('ATS optional section not collapsed');
      await tipsToggle.click();
      if ((await tipsToggle.getAttribute('aria-expanded')) !== 'true') throw new Error('ATS optional section did not expand');
      if (!(await atsPage.locator(`[id="${await tipsToggle.getAttribute('aria-controls')}"]`).isVisible())) throw new Error('ATS optional content not visible');
      await tipsToggle.click();
      await atsPage.getByRole('button', { name: 'Ein-/ausblenden: KI-formulierte Erläuterung' }).click();
      await atsPage.getByRole('button', { name: 'Mit KI bewerten' }).click();
      const consent = atsPage.locator('.consent-gate');
      await consent.waitFor({ state: 'visible', timeout: 10000 });
      const inside = await atsPage.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        const gate = document.querySelector('.consent-gate');
        return Boolean(dialog && gate && dialog.contains(gate));
      });
      if (!inside) throw new Error('ATS consent gate not inside dialog');
      await atsPage.locator('.consent-gate input[type="checkbox"]').check();
      await atsPage.getByRole('button', { name: 'Weiter' }).click();
      await atsPage.getByRole('radio', { name: 'Model B' }).waitFor({ state: 'visible', timeout: 10000 });
      await atsPage.getByRole('radio', { name: 'Model B' }).click();
      const startBtn = atsPage.getByRole('button', { name: 'Mit ausgewähltem Modell bewerten' });
      if (!(await startBtn.isVisible()) || !(await startBtn.isEnabled())) throw new Error('ATS model start button missing/disabled');
      await startBtn.click();
      await atsPage.getByText('EVIDENCE_CLARIFICATION').waitFor({ state: 'visible', timeout: 10000 });
      if (atsState.api.some((entry) => entry.includes('/api/profile'))) throw new Error('ATS triggered unexpected /api/profile call');
      record('UXA17_ATS_JOB_DETAIL', width, 'PASS', 'jobDetail=title+description+escape+focusReturn ats=sections+consentInDialog+modelStart+proposals');
    } catch (error) {
      record('UXA17_ATS_JOB_DETAIL', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
    }
  }
}

// ---------------------------------------------------------------------------
// UXA18 no unnecessary API/AI/provider calls, 0 external, 0 console errors
// ---------------------------------------------------------------------------
async function scenarioUXA18(browser) {
  for (const width of WIDE_AND_MOBILE) {
    const context = await newContext(browser, { width, auth: userFor('uxa-user-a', 'uxa-token-a', 'UXA User A') });
    try {
      const page = await context.newPage();
      const external = [];
      const consoleErrors = [];
      const pageErrors = [];
      page.on('request', (request) => {
        try {
          const target = new URL(request.url());
          if ((target.protocol === 'http:' || target.protocol === 'https:') && target.origin !== BASE) {
            external.push(`${request.method()} ${request.url()}`);
          }
        } catch { /* ignore */ }
      });
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (error) => pageErrors.push(error?.message ?? String(error)));
      const state = await installRoutes(page, { label: `UXA18@${width}` });
      await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
      await page.locator('#search-form').waitFor({ state: 'attached', timeout: 30000 });
      await waitForQuiet(page, state, 500, 9000);

      // Search phase: only /api/jobs (and models if requested) — no AI/provider calls.
      let cursor = state.api.length;
      await page.fill('#skills', 'React');
      await page.locator('#find-btn').click();
      await page.locator('.remaining-card, .match-card').first().waitFor({ state: 'visible', timeout: 20000 });
      await page.waitForTimeout(250);
      const searchCalls = state.api.slice(cursor);
      const forbiddenSearch = searchCalls.filter((entry) => !entry.includes('/api/jobs') && !entry.includes('/api/models'));
      if (forbiddenSearch.length) throw new Error(`search triggered unexpected API calls: ${forbiddenSearch.join(',')}`);

      // Toggle phase: watchlist bookmark/collapse and both help dialogs -> 0 API calls.
      cursor = state.api.length;
      await page.locator('.watchlist-toggle').first().click();
      await page.locator('.job-watchlist__toggle').waitFor({ state: 'visible', timeout: 5000 });
      await page.locator('.job-watchlist__toggle').click();
      await page.locator('.job-watchlist__toggle').click();
      const desktopHelp = page.locator('.nav-help').first();
      if (await desktopHelp.isVisible().catch(() => false)) {
        await desktopHelp.click();
      } else {
        await page.getByRole('button', { name: 'Menü öffnen' }).click();
        await page.locator('#mobile-navigation').waitFor({ state: 'visible', timeout: 10000 });
        await page.locator('.mobile-link--help').click();
      }
      await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 10000 });
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden', timeout: 5000 });
      await page.locator('.results-help-entry__button').click();
      await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 10000 });
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden', timeout: 5000 });
      await page.waitForTimeout(200);
      const toggleCalls = state.api.slice(cursor);
      if (toggleCalls.length > 0) throw new Error(`watchlist/help toggles triggered API calls: ${toggleCalls.join(',')}`);

      // Profile overview phase: exactly one consent status read, tied to overview mount.
      cursor = state.api.length;
      const navStartedAt = Date.now();
      await clickNavProfile(page, width);
      await page.waitForURL(/\/profil/, { timeout: 10000 });
      await page.locator('.dashboard-v2__profile-card').waitFor({ state: 'visible', timeout: 15000 });
      await page.locator('.dashboard-v2__storage-notice').waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(650);
      const navEvents = state.apiEvents.slice(cursor);
      const consentEvents = navEvents.filter((event) => event.method === 'GET' && event.pathname === '/api/ris/consents');
      const forbiddenNav = navEvents.filter((event) => !(event.method === 'GET' && event.pathname === '/api/ris/consents'));
      if (forbiddenNav.length > 0) throw new Error(`profile navigation triggered forbidden API calls: ${forbiddenNav.map((e) => `${e.method} ${e.pathname}`).join(',')}`);
      if (consentEvents.length !== 1) throw new Error(`expected exactly 1 overview consent status read, got ${consentEvents.length}`);
      const consent = consentEvents[0];
      if (consent.at < navStartedAt) throw new Error('consent read timing before navigation');
      const dom = consent.dom;
      if (!dom
        || dom.pathname !== '/profil'
        || !(dom.search === '' || dom.search === '?tab=overview')
        || dom.storageNotice !== true
        || dom.applicationsActive !== false
        || dom.overviewCard !== true) {
        throw new Error(`consent read not tied to overview mount: ${JSON.stringify(dom)}`);
      }

      // Applications/MOCEF toggles + MOCEF help -> 0 API calls.
      cursor = state.api.length;
      await openProfileApplications(page, width);
      await page.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
      await page.locator('#applications-title').waitFor({ state: 'visible', timeout: 15000 });
      await page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' }).click();
      await page.locator('#mocef-workspace-panel').waitFor({ state: 'visible', timeout: 10000 });
      const notesBox = page.getByLabel('Freitextnotizen', { exact: true });
      await notesBox.check();
      await notesBox.uncheck();
      await page.locator('#mocef-tab-import').click();
      await page.locator('#mocef-tab-export').click();
      const mocefHelpButton = page.getByRole('button', { name: 'Hey, guck mal!', exact: true });
      await mocefHelpButton.waitFor({ state: 'visible', timeout: 5000 });
      await mocefHelpButton.click();
      await page.locator('.mocef-help-dialog').waitFor({ state: 'visible', timeout: 10000 });
      await page.keyboard.press('Escape');
      await page.locator('.mocef-help-dialog').waitFor({ state: 'hidden', timeout: 5000 });
      await page.waitForTimeout(250);
      const appCalls = state.api.slice(cursor);
      if (appCalls.length > 0) throw new Error(`applications/MOCEF toggles triggered API calls: ${appCalls.join(',')}`);

      if (external.length > 0) throw new Error(`external requests attempted: ${JSON.stringify(external.slice(0, 5))}`);
      if (consoleErrors.length > 0) throw new Error(`console errors: ${JSON.stringify(consoleErrors.slice(0, 5))}`);
      if (pageErrors.length > 0) throw new Error(`page errors: ${JSON.stringify(pageErrors.slice(0, 5))}`);
      record(
        'UXA18_NO_EXTRA_CALLS',
        width,
        'PASS',
        `totalApi=${state.api.length} search=[${searchCalls.join(',')}] toggles=0 overviewConsent=1 appsMOCEF=0 external=0 consoleErrors=0`,
      );
    } catch (error) {
      record('UXA18_NO_EXTRA_CALLS', width, 'FAIL', String(error?.message ?? error));
    } finally {
      await context.close();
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

    // JM-PRODUCT-UX-FINETUNING-01 Wave 7 prep scenarios UXA01–UXA18.
    await runScenario(browser, 'UXA01_WATCHLIST_COLLAPSE', scenarioUXA01);
    await runScenario(browser, 'UXA02_WATCHLIST_NEW_SEARCH', scenarioUXA02);
    await runScenario(browser, 'UXA03_WATCHLIST_COMPACT', scenarioUXA03);
    await runScenario(browser, 'UXA04_PROFILE_NAV', scenarioUXA04);
    await runScenario(browser, 'UXA05_ACTIVE_MARKER', scenarioUXA05);
    await runScenario(browser, 'UXA06_MOCEF_REACHABLE', scenarioUXA06);
    await runScenario(browser, 'UXA07_EXPORT_LAYOUT', scenarioUXA07);
    await runScenario(browser, 'UXA08_EXPORT_SCOPES', scenarioUXA08);
    await runScenario(browser, 'UXA09_OPTIONAL_DATA', scenarioUXA09);
    await runScenario(browser, 'UXA10_MARKDOWN_EDITOR', scenarioUXA10);
    await runScenario(browser, 'UXA11_CAREER_KPIS', scenarioUXA11);
    await runScenario(browser, 'UXA12_HELP', scenarioUXA12);
    await runScenario(browser, 'UXA13_STICKY_SCROLL', scenarioUXA13);
    await runScenario(browser, 'UXA14_BACK_FORWARD', scenarioUXA14);
    await runScenario(browser, 'UXA15_CONSENT_IDENTITY_TTL', scenarioUXA15);
    await runScenario(browser, 'UXA16_EXISTING_FLOWS', scenarioUXA16);
    await runScenario(browser, 'UXA17_ATS_JOB_DETAIL', scenarioUXA17);
    await runScenario(browser, 'UXA18_NO_EXTRA_CALLS', scenarioUXA18);

    // Explicit coverage matrix: scenarios not exercised at a width are NOT_RUN.
    const knownScenarios = [
      'D9_HELP_COPY', 'J01_SESSION_RECOVERY', 'J02_WATCHLIST', 'J03_ATS_COCKPIT',
      'J04_APPLICATION_HANDOFF', 'J05_LETTER_INTEGRATION', 'J06_CV_DOWNLOAD',
      'J07_MOCEF_EXCHANGE', 'J08_J16_HISTORY', 'J09_PRIVACY', 'J13_LETTER_CANCEL',
      'J14_RETRY', 'RESPONSIVE_MATRIX',
      'UXA01_WATCHLIST_COLLAPSE', 'UXA02_WATCHLIST_NEW_SEARCH', 'UXA03_WATCHLIST_COMPACT',
      'UXA04_PROFILE_NAV', 'UXA05_ACTIVE_MARKER', 'UXA06_MOCEF_REACHABLE',
      'UXA07_EXPORT_LAYOUT', 'UXA08_EXPORT_SCOPES', 'UXA09_OPTIONAL_DATA',
      'UXA10_MARKDOWN_EDITOR', 'UXA11_CAREER_KPIS', 'UXA12_HELP', 'UXA13_STICKY_SCROLL',
      'UXA14_BACK_FORWARD', 'UXA15_CONSENT_IDENTITY_TTL', 'UXA16_EXISTING_FLOWS',
      'UXA17_ATS_JOB_DETAIL', 'UXA18_NO_EXTRA_CALLS',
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
    const globalSummary = {
      apiCalls: globalStats.apiCalls.length,
      externalRequests: globalStats.externalRequests.length,
      consoleErrors: globalStats.consoleErrors.length,
      pageErrors: globalStats.pageErrors.length,
    };
    console.log(`\nGLOBAL_STATS apiCalls=${globalSummary.apiCalls} external=${globalSummary.externalRequests} consoleErrors=${globalSummary.consoleErrors} pageErrors=${globalSummary.pageErrors}`);
    await writeFile(
      path.join(EVIDENCE_DIR, 'coverage.json'),
      JSON.stringify({ results, matrix, globalStats: globalSummary }, null, 2),
    );
    if (globalStats.externalRequests.length) {
      failures.push(`external requests attempted: ${JSON.stringify(globalStats.externalRequests.slice(0, 10))}`);
    }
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
