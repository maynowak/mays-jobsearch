/**
 * JM-VISUAL-DOCUMENTATION-01 — gallery captures for areas 08 and 14 of the
 * 2.15.0 visual product gallery.
 *
 * LOCAL_FIRST: local Vite server, all /api/** mocked with synthetic data, no
 * external network, no live provider/RIS/Cognito calls, no deployment.
 * The isolated port fails closed before start and the serving worktree is
 * verified by unique markers from this worktree (no stale server reuse).
 *
 * Captures (real app, mocked APIs):
 *  - 08 cv-downloads: /search -> letter dialog -> generated letter ->
 *    "Ihre gespeicherten Lebensläufe" with per-CV download buttons
 *  - 14 workflow-help: /search -> results help entry ->
 *    "Von der Stelle zur Bewerbung" workflow help dialog
 *  - watchlist (Merkliste): /search with two synthetic jobs -> bookmark
 *    toggle ("Merken") on both cards -> embedded JobWatchlist section
 *    (#watchlist, "Merkliste", "2 gemerkt", two .watchlist-card entries)
 *  - application handoff (Bewerbungsuebernahme): authenticated /search ->
 *    "Als beworben eintragen" on a result card -> ApplicationHandoffDialog with
 *    the existing NewApplicationForm prefilled from the job.
 *  - ATS cockpit: /search -> "Mit ATS bewerten" -> AtsOverlay with mocked
 *    synthetic /api/ats-analysis (score, requirements) and /api/models.
 *  - general user help (allgemeine Benutzerhilfe): /search -> main-nav
 *    Hilfe/Help entry -> UserHelpDialog variant="general" in DE and EN.
 *
 * Run: node tests/e2e/gallery-capture-2-15-0.mjs
 * Optional: add --only=existing|handoff|ats|help (comma separated) to capture
 * a subset without touching the other gallery images.
 */
import { spawn, execSync } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const PORT = 5347;
const BASE = `http://127.0.0.1:${PORT}`;
const ASSET_DIR = path.join(ROOT, 'docs/reports/assets/JM-VISUAL-RELEASE-GALLERY-2-15-0');
const WEBP_DIR = path.join(ROOT, 'docs/wiki/images');
const WORKTREE_MARKER = 'mocef.help.releasedDashboard';
const WORKTREE_MARKER_2 = 'Ihre gespeicherten Lebensläufe';
let GIT_BRANCH = 'UNKNOWN';
let GIT_SHA = 'UNKNOWN';
try {
  GIT_BRANCH = execSync('git rev-parse --abbrev-ref HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
  GIT_SHA = execSync('git rev-parse --short=7 HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
} catch {
  /* git metadata unavailable: profile assertions will report the mismatch */
}

const AUTHORITY = 'https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O';
const CLIENT_ID = '5hb3f6dj5ialg77jf4blur9g6g';
const USER_KEY = `user:${AUTHORITY}:${CLIENT_ID}`;
const FUTURE = Math.floor(Date.now() / 1000) + 3600;

const CV_BYTES = Buffer.from([
  0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a,
  ...Buffer.from('Synthetic gallery CV bytes - no personal data\n'),
  0x25, 0x25, 0x45, 0x4f, 0x46,
]);

const SAVED_CVS = [
  {
    cvId: 'cv-frontend',
    filename: 'Lebenslauf-Frontend.pdf',
    contentType: 'application/pdf',
    processingStatus: 'ready',
    sizeBytes: 84210,
    createdAt: '2026-12-15T10:00:00Z',
    updatedAt: '2026-12-15T10:00:00Z',
    version: 1,
  },
  {
    cvId: 'cv-fullstack',
    filename: 'Lebenslauf-Fullstack.pdf',
    contentType: 'application/pdf',
    processingStatus: 'ready',
    sizeBytes: 91344,
    createdAt: '2026-12-14T09:30:00Z',
    updatedAt: '2026-12-14T09:30:00Z',
    version: 2,
  },
];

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

const JOB = {
  slug: 'gallery-job-frontend',
  title: 'Frontend Engineer',
  company_name: 'Beispiel GmbH',
  location: ['Berlin'],
  remote: true,
  tags: ['React', 'TypeScript'],
  url: 'https://example.invalid/jobs/gallery-job-frontend',
  source: ['arbeitnow'],
  jobTypes: ['Vollzeit'],
  contractType: 'Unbefristet',
  salary: '65.000 – 80.000 €',
  description: `<p>${LONG_DESCRIPTION}</p>`,
  descriptionPlain: LONG_DESCRIPTION,
  created_at: Date.now() - 86_400_000,
};

const JOB_2 = {
  slug: 'gallery-job-fullstack',
  title: 'Fullstack Developer',
  company_name: 'Nordlicht Tech GmbH',
  location: ['Hamburg'],
  remote: false,
  tags: ['React', 'Node.js'],
  url: 'https://example.invalid/jobs/gallery-job-fullstack',
  source: ['arbeitnow'],
  jobTypes: ['Vollzeit'],
  contractType: 'Unbefristet',
  salary: '70.000 – 85.000 €',
  description: '<p>Du entwickelst Fullstack-Anwendungen mit React und Node.js und begleitest sie bis in den Betrieb.</p>',
  descriptionPlain: 'Du entwickelst Fullstack-Anwendungen mit React und Node.js und begleitest sie bis in den Betrieb.',
  created_at: Date.now() - 2 * 86_400_000,
};

const LETTER_TEXT = [
  'Sehr geehrte Damen und Herren,',
  '',
  'mit großem Interesse habe ich Ihre Ausschreibung als Frontend Engineer gelesen. ' +
    'Meine Erfahrung mit React, TypeScript und barrierefreiem Webdesign passt gut zu den ' +
    'Anforderungen Ihrer Frontend-Plattform.',
  '',
  'Gerne erläutere ich Ihnen in einem persönlichen Gespräch, wie ich das Team in Berlin unterstützen kann.',
  '',
  'Mit freundlichen Grüßen',
  'Bewerber/in (synthetisches Beispiel)',
].join('\n');

const ATS_ANALYSIS = {
  analysis: {
    score: 78,
    keywordCoverage: { overall: 78 },
    requirementCoverage: 78,
    profileEvidenceCoverage: 74,
    roleMatch: 82,
    analysisStatus: 'complete',
    basis: {
      requirementCount: 4,
      titleRequirementCount: 1,
      hasDescription: true,
      roleMatchAvailable: true,
    },
    metadata: {
      title: JOB.title,
      titleTokens: ['frontend', 'engineer'],
      language: 'de',
      workMode: 'remote',
      jobTypes: ['Vollzeit'],
      contractType: 'Unbefristet',
      contractTypeNoData: false,
    },
    criticalGaps: [],
    requirements: [
      { id: 'req-react', text: 'React', category: 'skill', importance: 'high' },
      { id: 'req-ts', text: 'TypeScript', category: 'skill', importance: 'high' },
      { id: 'req-k8s', text: 'Kubernetes', category: 'skill', importance: 'medium' },
      { id: 'req-exp', text: '3+ Jahre Berufserfahrung', category: 'experience', importance: 'high' },
    ],
    matches: [
      { requirementId: 'req-react', status: 'MATCHED', confidence: 'HIGH' },
      { requirementId: 'req-ts', status: 'MATCHED', confidence: 'HIGH' },
      { requirementId: 'req-k8s', status: 'GAP', confidence: 'LOW' },
      { requirementId: 'req-exp', status: 'PARTIAL', confidence: 'MEDIUM' },
    ],
  },
  recommendations: [
    {
      requirementId: 'req-k8s',
      changeType: 'SKILL_RECOMMENDATION',
      priority: 'medium',
      proposedChange: 'Kubernetes-Erfahrung im Profil ergänzen, falls vorhanden.',
      rationale: 'Kein Nachweis im Profil gefunden.',
      relatedCVEvidence: null,
    },
  ],
  ai: {
    requested: false,
    executed: false,
    consentRequired: true,
    consentGiven: false,
    externalProcessing: false,
    dataMinimized: false,
    dataCategories: [],
    formulations: [],
  },
};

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
        VITE_RIS_APPLICATION_STORAGE_ENABLED: 'true',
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
      const i18n = await fetch(`${BASE}/src/i18n.tsx`);
      const modal = await fetch(`${BASE}/src/components/LetterModal.tsx`);
      const watchlist = await fetch(`${BASE}/src/components/JobWatchlist.tsx`);
      const dashboard = await fetch(`${BASE}/src/components/DashboardV2.tsx`);
      if (i18n.ok && modal.ok && watchlist.ok && dashboard.ok) {
        const i18nSource = await i18n.text();
        const modalSource = await modal.text();
        const watchlistSource = await watchlist.text();
        const dashboardSource = await dashboard.text();
        if (!i18nSource.includes(WORKTREE_MARKER) || !i18nSource.includes(WORKTREE_MARKER_2)) {
          throw new Error(`WRONG_WORKTREE_SERVER: /src/i18n.tsx on ${BASE} lacks worktree markers`);
        }
        if (!modalSource.includes('letter-saved-cvs')) {
          throw new Error(`WRONG_WORKTREE_SERVER: /src/components/LetterModal.tsx on ${BASE} lacks saved-CV section`);
        }
        if (!watchlistSource.includes('job-watchlist') || !watchlistSource.includes('data-watchlist-count')) {
          throw new Error(`WRONG_WORKTREE_SERVER: /src/components/JobWatchlist.tsx on ${BASE} lacks watchlist markers`);
        }
        if (!dashboardSource.includes('dashboard-v2__profile-card') || !dashboardSource.includes('dashboard-v2__main')) {
          throw new Error(`WRONG_WORKTREE_SERVER: /src/components/DashboardV2.tsx on ${BASE} lacks profile markers`);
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
    textVersion: 'gallery-v1',
    textHash: 'gallery-hash',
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

async function installRoutes(page, { jobs = [JOB] } = {}) {
  const state = {
    coverLetterCalls: 0,
    jobsCalls: 0,
    atsCalls: 0,
    modelsCalls: 0,
    api: [],
    unmocked: [],
    external: [],
    savedCvs: SAVED_CVS,
  };
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === BASE) {
      if (!url.pathname.startsWith('/api/')) return route.continue();
      if (url.pathname.startsWith('/api/_lib/')) return route.continue();
      state.api.push(`${request.method()} ${url.pathname}`);
      const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
      if (url.pathname === '/api/models') {
        state.modelsCalls += 1;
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
        return json(200, {
          jobs,
          meta: { totalFiltered: jobs.length, totalScanned: jobs.length, city: ['Berlin'] },
        });
      }
      if (url.pathname === '/api/match') {
        return json(200, { matches: [], meta: { evaluated: 0, totalFound: 0 } });
      }
      if (url.pathname === '/api/profile') {
        return json(200, {
          skills: ['React', 'TypeScript'],
          experienceLevel: 'Senior',
          targetRoles: ['Frontend'],
          location: 'Berlin',
        });
      }
      if (url.pathname === '/api/cover-letter') {
        state.coverLetterCalls += 1;
        return json(200, { letter: LETTER_TEXT });
      }
      if (url.pathname === '/api/ats-analysis' || url.pathname === '/api/ats') {
        state.atsCalls += 1;
        return json(200, ATS_ANALYSIS);
      }
      if (url.pathname === '/api/ris/cv-consents') {
        return json(200, consentBody('cv-storage', 'GRANTED'));
      }
      if (url.pathname === '/api/ris/search-profile-consents') {
        return json(200, consentBody('search-profile-storage', 'GRANTED'));
      }
      if (url.pathname === '/api/ris/consents') {
        return json(200, consentBody('application-storage', 'GRANTED'));
      }
      if (url.pathname === '/api/ris/cvs') {
        if (url.searchParams.get('action') === 'document') {
          return json(200, { downloadUrl: `https://s3.example/get/${url.searchParams.get('id')}` });
        }
        return json(200, { items: state.savedCvs, nextCursor: null });
      }
      if (url.pathname === '/api/ris/search-profiles') {
        return json(200, { items: [], nextCursor: null });
      }
      if (url.pathname === '/api/ris/applications') {
        if (url.searchParams.get('action') === 'metrics') {
          return json(200, { metrics: { total: 0 } });
        }
        if (url.searchParams.get('id')) {
          return json(404, { error: 'not found', code: 'not_found' });
        }
        return json(200, { items: [], nextCursor: null });
      }
      state.unmocked.push(`${request.method()} ${url.pathname}${url.search}`);
      return json(404, { error: 'not mocked in gallery capture', code: 'not_mocked' });
    }
    if (url.hostname === 's3.example') {
      return route.fulfill({ status: 200, contentType: 'application/pdf', body: CV_BYTES });
    }
    state.external.push(url.hostname);
    return route.abort();
  });
  return state;
}

async function newContext(browser, { width, height, auth = null, lang = 'de' }) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: lang === 'en' ? 'en-US' : 'de-DE',
  });
  await context.addInitScript(({ authUser, language }) => {
    localStorage.setItem('mj-lang', language);
    if (authUser) {
      sessionStorage.setItem(authUser.key, JSON.stringify(authUser.user));
    }
  }, { authUser: auth ? { key: USER_KEY, user: auth } : null, language: lang });
  return context;
}

async function search(page) {
  await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
  await page.locator('#search-form').waitFor({ state: 'attached', timeout: 30000 });
  await page.fill('#skills', 'React');
  await page.locator('#find-btn').click();
  await page.locator('.remaining-card, .match-card').first().waitFor({ state: 'visible', timeout: 20000 });
}

const shots = [];

async function captureSavedCvs(browser, { width, height, name }) {
  const context = await newContext(browser, { width, height, auth: userFor('gallery-user-a', 'token-a', 'Gallery A') });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page);
    const consoleErrors = [];
    page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
    await search(page);
    await page.locator('.match-card, .remaining-card').filter({ hasText: JOB.title }).first()
      .getByRole('button', { name: 'Anschreiben erstellen' }).click();
    const letterDialog = page.getByRole('dialog', { name: 'Bewerbungsschreiben' });
    await letterDialog.waitFor({ state: 'visible', timeout: 10000 });
    await letterDialog.getByRole('button', { name: 'Anschreiben generieren' }).click();
    const editor = letterDialog.getByRole('textbox', { name: 'Bearbeitbares Anschreiben' });
    await editor.waitFor({ state: 'visible', timeout: 15000 });
    const savedHeading = letterDialog.getByRole('heading', { name: 'Ihre gespeicherten Lebensläufe' });
    await savedHeading.waitFor({ state: 'visible', timeout: 15000 });
    const section = letterDialog.locator('.letter-saved-cvs');
    const sectionText = await section.innerText();
    for (const cv of SAVED_CVS) {
      if (!sectionText.includes(cv.filename)) throw new Error(`${name}: saved CV ${cv.filename} missing`);
    }
    const downloadCount = await section.getByRole('button', { name: 'Herunterladen' }).count();
    if (downloadCount !== SAVED_CVS.length) throw new Error(`${name}: expected ${SAVED_CVS.length} CV download buttons, got ${downloadCount}`);
    if (state.coverLetterCalls !== 1) throw new Error(`${name}: cover-letter calls ${state.coverLetterCalls}`);
    if (!(await letterDialog.isVisible())) throw new Error(`${name}: letter dialog not visible`);
    // The modal box scrolls internally; bring the action row and the saved
    // CV section into the viewport at every width.
    await page.evaluate(() => {
      const modal = document.querySelector('.letter-modal');
      if (modal) modal.scrollTop = modal.scrollHeight;
    });
    await page.waitForTimeout(250);
    const layout = await page.evaluate(() => {
      const modal = document.querySelector('.letter-modal');
      const section = document.querySelector('.letter-saved-cvs');
      const action = [...document.querySelectorAll('.modal-actions .btn-ghost')].find((b) => (b.textContent ?? '').includes('Download'));
      const r = (el) => (el ? { top: Math.round(el.getBoundingClientRect().top), bottom: Math.round(el.getBoundingClientRect().bottom), height: Math.round(el.getBoundingClientRect().height) } : null);
      return {
        modal: r(modal),
        action: r(action),
        section: r(section),
        actionText: action ? action.textContent.trim() : null,
        scrollTop: modal ? Math.round(modal.scrollTop) : null,
        scrollHeight: modal ? modal.scrollHeight : null,
        clientHeight: modal ? modal.clientHeight : null,
        viewportH: window.innerHeight,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    if (!layout.action || layout.action.top < 0 || layout.action.bottom > layout.viewportH) {
      throw new Error(`${name}: cover-letter download action not fully visible: ${JSON.stringify(layout.action)}`);
    }
    if (!layout.section || layout.section.top < 0 || layout.section.bottom > layout.viewportH) {
      throw new Error(`${name}: saved CV section not fully visible: ${JSON.stringify(layout.section)}`);
    }
    const file = path.join(ASSET_DIR, name);
    await page.screenshot({ path: file, type: 'png' });
    shots.push({ name, kind: 'saved-cvs', width, height, file, state, consoleErrors, layout });
    console.log(`CAPTURE ${name} ${width}x${height} layout=${JSON.stringify(layout)} api=${state.api.join(',')}`);
  } finally {
    await context.close();
  }
}

async function captureWorkflowHelp(browser, { width, height, name, scrollToFlow = false }) {
  const context = await newContext(browser, { width, height });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page);
    const consoleErrors = [];
    page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
    await search(page);
    await page.getByRole('button', { name: 'Ablaufhilfe: Von der Stelle zur Bewerbung' }).click();
    const dialog = page.getByRole('dialog', { name: 'Von der Stelle zur Bewerbung' });
    await dialog.waitFor({ state: 'visible', timeout: 15000 });
    const lanes = await dialog.locator('.user-help-flow__lane').count();
    if (lanes !== 3) throw new Error(`${name}: workflow lanes ${lanes}`);
    const dialogText = await dialog.innerText();
    if (dialogText.includes('Entwurf – interner Vorschlag')) throw new Error(`${name}: draft note leaked into workflow help`);
    if (/help\.workflow\./.test(dialogText)) throw new Error(`${name}: raw i18n key in workflow help`);
    if (scrollToFlow) {
      await page.evaluate(() => {
        const flow = document.querySelector('.user-help-flow');
        if (flow) flow.scrollIntoView({ block: 'start' });
      });
      await page.waitForTimeout(250);
    }
    const layout = await page.evaluate(() => {
      const dialog = document.querySelector('.user-help-dialog');
      const flow = document.querySelector('.user-help-flow');
      const r = (el) => (el ? { top: Math.round(el.getBoundingClientRect().top), bottom: Math.round(el.getBoundingClientRect().bottom), height: Math.round(el.getBoundingClientRect().height) } : null);
      return {
        dialog: r(dialog),
        flow: r(flow),
        scrollTop: dialog ? Math.round(dialog.scrollTop) : null,
        scrollHeight: dialog ? dialog.scrollHeight : null,
        clientHeight: dialog ? dialog.clientHeight : null,
        viewportH: window.innerHeight,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    const file = path.join(ASSET_DIR, name);
    await page.screenshot({ path: file, type: 'png' });
    shots.push({ name, kind: 'workflow-help', width, height, file, state, consoleErrors, layout });
    console.log(`CAPTURE ${name} ${width}x${height} layout=${JSON.stringify(layout)} api=${state.api.join(',')}`);
  } finally {
    await context.close();
  }
}

async function captureWatchlist(browser, { width, height, name }) {
  const context = await newContext(browser, { width, height });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page, { jobs: [JOB, JOB_2] });
    const consoleErrors = [];
    page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(`console.error: ${message.text()}`);
    });
    await search(page);
    const toggles = page.locator('.remaining-card .watchlist-toggle');
    await toggles.nth(1).waitFor({ state: 'visible', timeout: 15000 });
    if ((await toggles.count()) !== 2) throw new Error(`${name}: expected 2 bookmark toggles, got ${await toggles.count()}`);
    // Before bookmarking, the real watchlist section shows its empty state.
    const watchlist = page.locator('#watchlist');
    await watchlist.waitFor({ state: 'visible', timeout: 10000 });
    if ((await watchlist.getAttribute('data-watchlist-count')) !== '0') {
      throw new Error(`${name}: watchlist should start empty`);
    }
    if (!(await watchlist.locator('.job-watchlist__empty').isVisible())) {
      throw new Error(`${name}: watchlist empty state missing before bookmarking`);
    }
    // Bookmark both synthetic jobs via the real card toggle.
    for (let i = 0; i < 2; i += 1) {
      const toggle = toggles.nth(i);
      await toggle.click();
      await page.waitForFunction(
        (index) => document.querySelectorAll('.remaining-card .watchlist-toggle')[index]?.getAttribute('aria-pressed') === 'true',
        i
      );
      const pressed = await toggle.getAttribute('aria-pressed');
      const label = (await toggle.innerText()).trim();
      if (pressed !== 'true' || label !== 'Gemerkt') {
        throw new Error(`${name}: toggle ${i} not in bookmarked state (aria-pressed=${pressed}, label=${label})`);
      }
    }
    // Assert the real watchlist UI: heading "Merkliste", live count "2 gemerkt",
    // two bookmark entries with the bookmarked job titles and remove buttons.
    await page.waitForFunction(() => document.querySelector('#watchlist')?.getAttribute('data-watchlist-count') === '2');
    const heading = watchlist.getByRole('heading', { name: 'Merkliste' });
    await heading.waitFor({ state: 'visible', timeout: 10000 });
    const countText = (await watchlist.locator('.watchlist-count').innerText()).trim();
    if (countText !== '2 gemerkt') throw new Error(`${name}: watchlist count text "${countText}" != "2 gemerkt"`);
    const cards = watchlist.locator('.watchlist-card');
    if ((await cards.count()) !== 2) throw new Error(`${name}: expected 2 watchlist cards, got ${await cards.count()}`);
    const sectionText = await watchlist.innerText();
    for (const job of [JOB, JOB_2]) {
      if (!sectionText.includes(job.title)) throw new Error(`${name}: watchlist missing title ${job.title}`);
      if (!sectionText.includes(job.company_name)) throw new Error(`${name}: watchlist missing company ${job.company_name}`);
    }
    if (await watchlist.locator('.job-watchlist__empty').isVisible().catch(() => false)) {
      throw new Error(`${name}: watchlist still shows empty state`);
    }
    const removeButtons = await watchlist.getByRole('button', { name: /entfernen/ }).count();
    if (removeButtons !== 2) throw new Error(`${name}: expected 2 watchlist remove buttons, got ${removeButtons}`);
    // Bring the watchlist section into the viewport and verify it is really visible.
    await page.evaluate(() => {
      const section = document.querySelector('#watchlist');
      if (!section) return;
      const rect = section.getBoundingClientRect();
      if (rect.height <= window.innerHeight - 160) {
        section.scrollIntoView({ block: 'center' });
      } else {
        // Taller than the viewport: align the header just below the sticky top bar.
        section.scrollIntoView({ block: 'start' });
        const top = section.getBoundingClientRect().top;
        window.scrollBy(0, top - 84);
      }
    });
    await page.waitForTimeout(250);
    const layout = await page.evaluate(() => {
      const section = document.querySelector('#watchlist');
      const header = document.querySelector('.job-watchlist__header');
      const firstCard = document.querySelector('.watchlist-card');
      const r = (el) => (el ? { top: Math.round(el.getBoundingClientRect().top), bottom: Math.round(el.getBoundingClientRect().bottom), height: Math.round(el.getBoundingClientRect().height) } : null);
      return {
        section: r(section),
        header: r(header),
        firstCard: r(firstCard),
        viewportH: window.innerHeight,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    if (!layout.header || layout.header.top < 0 || layout.header.bottom > layout.viewportH) {
      throw new Error(`${name}: watchlist header not fully visible: ${JSON.stringify(layout.header)}`);
    }
    if (!layout.firstCard || layout.firstCard.top < 0 || layout.firstCard.bottom > layout.viewportH) {
      throw new Error(`${name}: first watchlist card not fully visible: ${JSON.stringify(layout.firstCard)}`);
    }
    if (layout.overflowX > 1) throw new Error(`${name}: horizontal overflow ${layout.overflowX}px`);
    if (state.unmocked.length) throw new Error(`${name}: unmocked API calls: ${state.unmocked.join(',')}`);
    if (state.external.length) throw new Error(`${name}: external requests: ${[...new Set(state.external)].join(',')}`);
    if (consoleErrors.length) throw new Error(`${name}: console errors: ${consoleErrors.join(' | ')}`);
    const file = path.join(ASSET_DIR, name);
    await page.screenshot({ path: file, type: 'png' });
    shots.push({ name, kind: 'watchlist', width, height, file, state, consoleErrors, layout });
    console.log(`CAPTURE ${name} ${width}x${height} layout=${JSON.stringify(layout)} api=${state.api.join(',')}`);
  } finally {
    await context.close();
  }
}

function assertClean(name, state, consoleErrors) {
  if (state.unmocked.length) throw new Error(`${name}: unmocked API calls: ${state.unmocked.join(',')}`);
  if (state.external.length) throw new Error(`${name}: external requests: ${[...new Set(state.external)].join(',')}`);
  if (consoleErrors.length) throw new Error(`${name}: console errors: ${consoleErrors.join(' | ')}`);
}

async function captureApplyHandoff(browser, { width, height, name }) {
  const context = await newContext(browser, {
    width,
    height,
    auth: userFor('gallery-user-a', 'token-a', 'Gallery A'),
  });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page);
    const consoleErrors = [];
    page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(`console.error: ${message.text()}`);
    });
    await search(page);
    const card = page.locator('.remaining-card, .match-card').filter({ hasText: JOB.title }).first();
    const applyButton = card.getByRole('button', { name: 'Als beworben eintragen' });
    await applyButton.waitFor({ state: 'visible', timeout: 10000 });
    await applyButton.click();
    const dialog = page.getByRole('dialog', { name: 'Als beworben eintragen' });
    await dialog.waitFor({ state: 'visible', timeout: 15000 });
    const form = dialog.locator('form.applications-new');
    await form.waitFor({ state: 'visible', timeout: 15000 });
    const formHeading = form.locator('h3');
    const formHeadingText = (await formHeading.innerText()).trim();
    if (formHeadingText !== 'Neue Bewerbung aus einer Stellenanzeige') {
      throw new Error(`${name}: unexpected form heading "${formHeadingText}"`);
    }
    const titleInput = form.getByLabel(/Stellenbezeichnung/);
    const companyInput = form.getByLabel(/Unternehmen/);
    const locationInput = form.getByLabel(/Standort/);
    const urlInput = form.getByLabel(/Original-URL/);
    const values = {
      title: await titleInput.inputValue(),
      company: await companyInput.inputValue(),
      location: await locationInput.inputValue(),
      url: await urlInput.inputValue(),
      description: (await form.locator('textarea').first().inputValue()).slice(0, 200),
    };
    if (values.title !== JOB.title) throw new Error(`${name}: prefilled title "${values.title}" != "${JOB.title}"`);
    if (values.company !== JOB.company_name) throw new Error(`${name}: prefilled company "${values.company}" != "${JOB.company_name}"`);
    if (values.location !== JOB.location.join(', ')) throw new Error(`${name}: prefilled location "${values.location}"`);
    if (values.url !== JOB.url) throw new Error(`${name}: prefilled url "${values.url}" != "${JOB.url}"`);
    if (!values.description.includes('Du entwickelst React-Anwendungen')) {
      throw new Error(`${name}: prefilled description missing job text`);
    }
    const dialogText = await dialog.innerText();
    if (!dialogText.includes('Prüfe die vorbelegten Stellendaten')) {
      throw new Error(`${name}: handoff apply note missing`);
    }
    if (await dialog.getByRole('button', { name: 'Als Entwurf anlegen' }).isVisible() === false) {
      throw new Error(`${name}: save draft action missing`);
    }
    // Bring the prefilled job fields into the viewport at every width.
    const readLayout = () => page.evaluate(() => {
      const box = document.querySelector('.application-handoff-dialog');
      const head = document.querySelector('.application-handoff-dialog__head h2');
      const grid = document.querySelector('.applications-new__grid');
      const inputs = [...document.querySelectorAll('.applications-new__grid input')];
      const r = (el) => (el ? { top: Math.round(el.getBoundingClientRect().top), bottom: Math.round(el.getBoundingClientRect().bottom), left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right), height: Math.round(el.getBoundingClientRect().height) } : null);
      return {
        dialog: r(box),
        heading: r(head),
        grid: r(grid),
        titleInput: r(inputs[0]),
        companyInput: r(inputs[1]),
        viewportH: window.innerHeight,
        viewportW: window.innerWidth,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    let layout = await readLayout();
    const visible = (rect) => rect && rect.top >= 0 && rect.bottom <= layout.viewportH && rect.left >= 0 && rect.right <= layout.viewportW;
    if (!visible(layout.titleInput) || !visible(layout.companyInput)) {
      await page.evaluate(() => {
        const grid = document.querySelector('.applications-new__grid');
        if (grid) grid.scrollIntoView({ block: 'center' });
      });
      await page.waitForTimeout(250);
      layout = await readLayout();
    }
    if (!visible(layout.titleInput) || !visible(layout.companyInput)) {
      throw new Error(`${name}: prefilled title/company fields not visible: ${JSON.stringify(layout)}`);
    }
    if (!layout.heading || layout.heading.top < 0 || layout.heading.bottom > layout.viewportH) {
      throw new Error(`${name}: handoff dialog heading not visible: ${JSON.stringify(layout.heading)}`);
    }
    if (layout.overflowX > 1) throw new Error(`${name}: horizontal overflow ${layout.overflowX}px`);
    assertClean(name, state, consoleErrors);
    const file = path.join(ASSET_DIR, name);
    await page.screenshot({ path: file, type: 'png' });
    shots.push({ name, kind: 'apply-handoff', width, height, file, state, consoleErrors, layout, values });
    console.log(`CAPTURE ${name} ${width}x${height} values=${JSON.stringify(values)} layout=${JSON.stringify(layout)} api=${state.api.join(',')}`);
  } finally {
    await context.close();
  }
}

async function captureAtsCockpit(browser, { width, height, name }) {
  const context = await newContext(browser, { width, height });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page);
    const consoleErrors = [];
    page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(`console.error: ${message.text()}`);
    });
    await search(page);
    const card = page.locator('.remaining-card, .match-card').filter({ hasText: JOB.title }).first();
    const atsButton = card.getByRole('button', { name: 'Mit ATS bewerten' });
    await atsButton.waitFor({ state: 'visible', timeout: 10000 });
    await atsButton.click();
    const dialog = page.getByRole('dialog', { name: 'ATS-Analyse' });
    await dialog.waitFor({ state: 'visible', timeout: 15000 });
    const scoreValue = dialog.locator('.ats-score-value').first();
    await scoreValue.waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForFunction(() =>
      document.querySelector('.ats-modal-box .ats-score-value')?.textContent?.includes('78/100') === true
    );
    const headerText = (await dialog.locator('.modal-head').innerText()).trim();
    if (!headerText.includes('ATS-Analyse') || !headerText.includes(JOB.title) || !headerText.includes(JOB.company_name)) {
      throw new Error(`${name}: ATS header missing expected title/company: "${headerText}"`);
    }
    const dialogText = await dialog.innerText();
    if (!dialogText.includes('ATS-Bewertung')) throw new Error(`${name}: ATS score section missing`);
    if (!dialogText.includes('Anforderungen der Stelle')) throw new Error(`${name}: ATS requirements section missing`);
    for (const requirement of ['React', 'TypeScript', 'Kubernetes', '3+ Jahre Berufserfahrung']) {
      if (!dialogText.includes(requirement)) throw new Error(`${name}: ATS requirement "${requirement}" missing`);
    }
    const dialogTextLower = dialogText.toLowerCase();
    if (!dialogTextLower.includes('passt') || !dialogTextLower.includes('nicht passend')) {
      throw new Error(`${name}: ATS requirement statuses missing`);
    }
    const requirementCount = await dialog.locator('.ats-requirement').count();
    if (requirementCount !== ATS_ANALYSIS.analysis.requirements.length) {
      throw new Error(`${name}: expected ${ATS_ANALYSIS.analysis.requirements.length} ATS requirements, got ${requirementCount}`);
    }
    if (state.atsCalls !== 1) throw new Error(`${name}: expected 1 /api/ats-analysis call, got ${state.atsCalls}`);
    if (state.modelsCalls < 1) throw new Error(`${name}: expected /api/models call, got ${state.modelsCalls}`);
    // Scroll the modal so the score and all requirement rows are on screen.
    await page.evaluate(() => {
      const box = document.querySelector('.ats-modal-box');
      if (!box) return;
      const rows = box.querySelectorAll('.ats-requirement');
      const last = rows[rows.length - 1];
      if (!last) return;
      const bar = box.querySelector('.ats-action-bar');
      const limitBottom = Math.min(window.innerHeight - 20, bar ? bar.getBoundingClientRect().top - 12 : window.innerHeight - 20);
      const overshoot = last.getBoundingClientRect().bottom - limitBottom;
      if (overshoot > 0) box.scrollTop = box.scrollTop + overshoot;
      // Never scroll the ATS score card underneath the sticky dialog header.
      const head = box.querySelector('.modal-head');
      const score = box.querySelector('.ats-score');
      if (head && score) {
        const minimumTop = head.getBoundingClientRect().bottom + 8;
        const scoreTop = score.getBoundingClientRect().top;
        if (scoreTop < minimumTop) {
          box.scrollTop = Math.max(0, box.scrollTop - (minimumTop - scoreTop));
        }
      }
    });
    await page.waitForTimeout(250);
    const layout = await page.evaluate(() => {
      const box = document.querySelector('.ats-modal-box');
      const score = document.querySelector('.ats-score');
      const reqs = [...document.querySelectorAll('.ats-requirement')];
      const r = (el) => (el ? { top: Math.round(el.getBoundingClientRect().top), bottom: Math.round(el.getBoundingClientRect().bottom), left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right), height: Math.round(el.getBoundingClientRect().height) } : null);
      return {
        dialog: r(box),
        score: r(score),
        firstRequirement: r(reqs[0]),
        lastRequirement: r(reqs[reqs.length - 1]),
        scrollTop: box ? Math.round(box.scrollTop) : null,
        viewportH: window.innerHeight,
        viewportW: window.innerWidth,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    const inViewport = (rect, horizontal = false) => rect && rect.top >= 0 && rect.bottom <= layout.viewportH && (!horizontal || (rect.left >= 0 && rect.right <= layout.viewportW));
    if (!inViewport(layout.dialog)) throw new Error(`${name}: ATS dialog not fully visible: ${JSON.stringify(layout.dialog)}`);
    if (!inViewport(layout.score, true)) throw new Error(`${name}: ATS score not visible: ${JSON.stringify(layout.score)}`);
    if (!inViewport(layout.firstRequirement, true)) throw new Error(`${name}: first ATS requirement not visible: ${JSON.stringify(layout.firstRequirement)}`);
    if (!layout.lastRequirement) throw new Error(`${name}: last ATS requirement element missing`);
    if (layout.overflowX > 1) throw new Error(`${name}: horizontal overflow ${layout.overflowX}px`);
    assertClean(name, state, consoleErrors);
    const file = path.join(ASSET_DIR, name);
    await page.screenshot({ path: file, type: 'png' });
    shots.push({ name, kind: 'ats-cockpit', width, height, file, state, consoleErrors, layout });
    console.log(`CAPTURE ${name} ${width}x${height} requirements=${requirementCount} layout=${JSON.stringify(layout)} api=${state.api.join(',')}`);
  } finally {
    await context.close();
  }
}

async function captureGeneralHelp(browser, { width, height, name, lang = 'de' }) {
  const expected = lang === 'en'
    ? {
        navLabel: 'Help',
        title: 'Your path to applying',
        brand: 'Mays Job Matcher · Help',
        steps: 'Six steps to your application',
        intro: 'Find suitable jobs, prepare your documents and keep track of your applications.',
        documentLang: 'en',
        otherTitle: 'Ihr Weg zur Bewerbung',
      }
    : {
        navLabel: 'Hilfe',
        title: 'Ihr Weg zur Bewerbung',
        brand: 'Mays Job Matcher · Hilfe',
        steps: 'In sechs Schritten zur Bewerbung',
        intro: 'Passende Stellen finden, Ihre Unterlagen vorbereiten und den Überblick über Ihre Bewerbungen behalten.',
        documentLang: 'de',
        otherTitle: 'Your path to applying',
      };
  const context = await newContext(browser, { width, height, lang });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page);
    const consoleErrors = [];
    page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(`console.error: ${message.text()}`);
    });
    await search(page);
    if (width <= 900) {
      const burger = page.locator('button.burger').first();
      await burger.waitFor({ state: 'visible', timeout: 10000 });
      await burger.click();
      const helpLink = page.locator('#mobile-navigation .mobile-link--help');
      await helpLink.waitFor({ state: 'visible', timeout: 10000 });
      const helpLinkText = (await helpLink.innerText()).trim();
      if (helpLinkText !== expected.navLabel) {
        throw new Error(`${name}: mobile help entry "${helpLinkText}" != "${expected.navLabel}"`);
      }
      await helpLink.click();
    } else {
      const helpButton = page.locator('.nav-help');
      await helpButton.waitFor({ state: 'visible', timeout: 10000 });
      const helpButtonText = (await helpButton.innerText()).trim();
      if (helpButtonText !== expected.navLabel) {
        throw new Error(`${name}: nav help entry "${helpButtonText}" != "${expected.navLabel}"`);
      }
      await helpButton.click();
    }
    const dialog = page.getByRole('dialog', { name: expected.title });
    await dialog.waitFor({ state: 'visible', timeout: 15000 });
    const titleText = (await dialog.locator('.help-dialog__title').innerText()).trim();
    if (titleText !== expected.title) throw new Error(`${name}: title "${titleText}" != "${expected.title}"`);
    const brandText = (await dialog.locator('.user-help-brand').innerText()).trim();
    if (brandText.toLowerCase() !== expected.brand.toLowerCase()) throw new Error(`${name}: brand "${brandText}" != "${expected.brand}"`);
    const introText = (await dialog.locator('.user-help-lede').innerText()).trim();
    if (introText !== expected.intro) throw new Error(`${name}: intro "${introText}" != "${expected.intro}"`);
    const dialogText = await dialog.innerText();
    if (!dialogText.includes(expected.steps)) throw new Error(`${name}: steps heading missing`);
    if (dialogText.includes(expected.otherTitle)) throw new Error(`${name}: wrong-language title present`);
    const stepsCount = await dialog.locator('.user-help-steps .user-help-step').count();
    if (stepsCount !== 6) throw new Error(`${name}: expected 6 general steps, got ${stepsCount}`);
    if ((await dialog.locator('.user-help-flow').count()) !== 0) {
      throw new Error(`${name}: workflow help variant rendered instead of general help`);
    }
    const docLang = await page.evaluate(() => document.documentElement.lang);
    if (docLang !== expected.documentLang) throw new Error(`${name}: html lang "${docLang}" != "${expected.documentLang}"`);
    const rawKey = /help\.general\./.test(dialogText);
    if (rawKey) throw new Error(`${name}: raw i18n key leaked into general help`);
    await page.evaluate(() => {
      const box = document.querySelector('.user-help-dialog');
      if (box) box.scrollTop = 0;
    });
    await page.waitForTimeout(250);
    const layout = await page.evaluate(() => {
      const box = document.querySelector('.user-help-dialog');
      const title = document.querySelector('.user-help-dialog .help-dialog__title');
      const brand = document.querySelector('.user-help-dialog .user-help-brand');
      const r = (el) => (el ? { top: Math.round(el.getBoundingClientRect().top), bottom: Math.round(el.getBoundingClientRect().bottom), left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right), height: Math.round(el.getBoundingClientRect().height) } : null);
      return {
        dialog: r(box),
        title: r(title),
        brand: r(brand),
        scrollTop: box ? Math.round(box.scrollTop) : null,
        viewportH: window.innerHeight,
        viewportW: window.innerWidth,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    if (!layout.dialog || layout.dialog.top < 0 || layout.dialog.bottom > layout.viewportH || layout.dialog.left < 0 || layout.dialog.right > layout.viewportW) {
      throw new Error(`${name}: help dialog not fully visible: ${JSON.stringify(layout.dialog)}`);
    }
    if (!layout.title || layout.title.top < 0 || layout.title.bottom > layout.viewportH) {
      throw new Error(`${name}: help title not visible: ${JSON.stringify(layout.title)}`);
    }
    if (layout.overflowX > 1) throw new Error(`${name}: horizontal overflow ${layout.overflowX}px`);
    assertClean(name, state, consoleErrors);
    const file = path.join(ASSET_DIR, name);
    await page.screenshot({ path: file, type: 'png' });
    shots.push({ name, kind: 'general-help', width, height, file, state, consoleErrors, layout, lang });
    console.log(`CAPTURE ${name} ${width}x${height} lang=${lang} title="${titleText}" layout=${JSON.stringify(layout)} api=${state.api.join(',')}`);
  } finally {
    await context.close();
  }
}

async function captureProfile(browser, { width, height, name }) {
  const context = await newContext(browser, {
    width,
    height,
    auth: userFor('gallery-profile', 'token-profile', 'Gallery Profil'),
  });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page);
    const consoleErrors = [];
    page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(`console.error: ${message.text()}`);
    });
    await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
    const heading = page.getByRole('heading', { level: 1, name: 'Profil' });
    await heading.waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('.dashboard-v2__profile-card').waitFor({ state: 'visible', timeout: 15000 });
    const statusOverview = page.locator('.profile-status-overview');
    await statusOverview.waitFor({ state: 'visible', timeout: 15000 });
    // Wait until the profile status overview has settled (no loading rows).
    await page.waitForFunction(() => {
      const rows = [...document.querySelectorAll('.profile-status-overview__row')];
      return rows.length === 5 && rows.every((row) => row.getAttribute('data-state') !== 'loading');
    }, null, { timeout: 20000 });
    const footer = page.locator('footer .footer-version');
    await footer.waitFor({ state: 'visible', timeout: 10000 });
    const footerText = (await footer.innerText()).replace(/\s+/g, ' ').trim();
    if (footerText.includes('2.2.0') || footerText.includes('feature/jm-profile-visual-09')) {
      throw new Error(`${name}: stale footer version text "${footerText}"`);
    }
    if (!footerText.includes('Version 2.15.0') || !footerText.includes(GIT_BRANCH) || !footerText.includes(GIT_SHA)) {
      throw new Error(`${name}: footer does not reflect current build (${footerText}) expected ${GIT_BRANCH}@${GIT_SHA} Version 2.15.0`);
    }
    const pageText = await page.locator('body').innerText();
    if (pageText.includes('dev@example.com') || pageText.includes('dev-demo-user-123')) {
      throw new Error(`${name}: dev/demo markers visible on profile page`);
    }
    const email = 'gallery-profile@example.invalid';
    if (!pageText.includes(email)) throw new Error(`${name}: synthetic email ${email} missing`);
    if (pageText.includes('DEV-MODUS')) throw new Error(`${name}: demo mode badge visible on profile page`);
    const statusText = await statusOverview.innerText();
    if (!statusText.includes('Statusübersicht') || !statusText.includes('Lebensläufe') || !statusText.includes('Bewerbungen')) {
      throw new Error(`${name}: profile/CV status overview incomplete: "${statusText.slice(0, 200)}"`);
    }
    const rowStates = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.profile-status-overview__row')];
      return Object.fromEntries(rows.map((row) => [row.getAttribute('data-row'), row.getAttribute('data-state')]));
    });
    for (const row of ['account', 'profile', 'privacy', 'cvs', 'applications']) {
      const value = rowStates[row];
      if (value !== 'loaded' && value !== 'consent-granted') {
        throw new Error(`${name}: status row ${row} not settled: ${value}`);
      }
    }
    const layout = await page.evaluate(() => {
      const h1 = document.querySelector('.dashboard-v2__header h1');
      const header = document.querySelector('.dashboard-v2__header');
      const overview = document.querySelector('.profile-status-overview');
      const card = document.querySelector('.dashboard-v2__profile-card');
      const footer = document.querySelector('footer.footer');
      const r = (el) => (el ? { top: Math.round(el.getBoundingClientRect().top), bottom: Math.round(el.getBoundingClientRect().bottom), left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right), height: Math.round(el.getBoundingClientRect().height) } : null);
      return {
        h1: r(h1),
        header: r(header),
        overview: r(overview),
        card: r(card),
        footer: r(footer),
        viewportH: window.innerHeight,
        viewportW: window.innerWidth,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    if (!layout.h1 || layout.h1.top < 0 || layout.h1.bottom > layout.viewportH) {
      throw new Error(`${name}: profile heading not in viewport: ${JSON.stringify(layout.h1)}`);
    }
    if (!layout.overview || layout.overview.top >= layout.viewportH || layout.overview.bottom <= 0) {
      throw new Error(`${name}: profile/CV status overview not visible in viewport: ${JSON.stringify(layout.overview)}`);
    }
    if (layout.overflowX > 1) throw new Error(`${name}: horizontal overflow ${layout.overflowX}px`);
    assertClean(name, state, consoleErrors);
    const file = path.join(ASSET_DIR, name);
    await page.screenshot({ path: file, type: 'png' });
    shots.push({ name, kind: 'profile', width, height, file, state, consoleErrors, layout, footerText, rowStates });
    console.log(`CAPTURE ${name} ${width}x${height} footer="${footerText}" rows=${JSON.stringify(rowStates)} layout=${JSON.stringify(layout)} api=${state.api.join(',')}`);
  } finally {
    await context.close();
  }
}

async function toWebp(srcPng, outWebp, maxWidth) {
  await sharp(srcPng)
    .resize({ width: maxWidth, height: 15000, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78, effort: 6 })
    .toFile(outWebp);
}

function selectedGroups() {
  const arg = process.argv.find((value) => value.startsWith('--only='));
  if (!arg) return new Set(['existing', 'handoff', 'ats', 'help', 'profile']);
  const groups = new Set(arg.slice('--only='.length).split(',').map((value) => value.trim()).filter(Boolean));
  const valid = new Set(['existing', 'handoff', 'ats', 'help', 'profile']);
  for (const group of groups) {
    if (!valid.has(group)) throw new Error(`unknown --only group: ${group}`);
  }
  return groups;
}

async function main() {
  fs.mkdirSync(ASSET_DIR, { recursive: true });
  fs.mkdirSync(WEBP_DIR, { recursive: true });
  const groups = selectedGroups();
  await assertPortFree(PORT);
  const vite = startVite();
  let browser;
  try {
    await waitForServer(vite);
    console.log(`Vite ready on ${BASE} (port ${PORT} verified free, worktree marker verified)`);
    browser = await chromium.launch({ headless: true });
    if (groups.has('existing')) {
      await captureSavedCvs(browser, { width: 1440, height: 1000, name: 'cv-downloads-desktop-1440.png' });
      await captureSavedCvs(browser, { width: 390, height: 844, name: 'cv-downloads-mobile-390.png' });
      await captureWorkflowHelp(browser, { width: 1440, height: 1000, name: 'workflow-help-desktop-1440.png' });
      // Mobile flow diagram stacks the three entry-path lanes vertically (~1756px
      // tall). A taller 390-wide mobile viewport captures the complete three-lane
      // diagram without altering product CSS.
      await captureWorkflowHelp(browser, { width: 390, height: 2400, name: 'workflow-help-mobile-390.png' });
      await captureWatchlist(browser, { width: 1440, height: 1000, name: 'merkliste-desktop-1440.png' });
      await captureWatchlist(browser, { width: 390, height: 844, name: 'merkliste-mobile-390.png' });
    }
    if (groups.has('handoff')) {
      await captureApplyHandoff(browser, { width: 1440, height: 1000, name: 'bewerbungsuebernahme-desktop-1440.png' });
      await captureApplyHandoff(browser, { width: 390, height: 844, name: 'bewerbungsuebernahme-mobile-390.png' });
    }
    if (groups.has('ats')) {
      await captureAtsCockpit(browser, { width: 1440, height: 1000, name: 'ats-intelligenz-cockpit-desktop-1440.png' });
      await captureAtsCockpit(browser, { width: 390, height: 844, name: 'ats-intelligenz-cockpit-mobile-390.png' });
    }
    if (groups.has('help')) {
      await captureGeneralHelp(browser, { width: 1440, height: 1000, name: 'allgemeine-benutzerhilfe-desktop-1440.png', lang: 'de' });
      await captureGeneralHelp(browser, { width: 390, height: 844, name: 'allgemeine-benutzerhilfe-mobile-390.png', lang: 'de' });
      await captureGeneralHelp(browser, { width: 1440, height: 1000, name: 'allgemeine-benutzerhilfe-desktop-1440-en.png', lang: 'en' });
      await captureGeneralHelp(browser, { width: 390, height: 844, name: 'allgemeine-benutzerhilfe-mobile-390-en.png', lang: 'en' });
    }
    if (groups.has('profile')) {
      await captureProfile(browser, { width: 1440, height: 1000, name: 'profil-und-lebenslauf-desktop-1440.png' });
      await captureProfile(browser, { width: 390, height: 844, name: 'profil-und-lebenslauf-mobile-390.png' });
    }
  } finally {
    if (browser) await browser.close();
    if (vite.exitCode === null) {
      vite.kill('SIGTERM');
      await new Promise((resolve) => {
        const timer = setTimeout(() => { try { vite.kill('SIGKILL'); } catch { /* ignore */ } resolve(); }, 5000);
        vite.once('exit', () => { clearTimeout(timer); resolve(); });
      });
    }
  }

  const results = [];
  for (const shot of shots) {
    if (shot.state.unmocked.length) throw new Error(`${shot.name}: unmocked API calls: ${shot.state.unmocked.join(',')}`);
    const maxWidth = shot.width === 1440 ? 1440 : 780;
    const webpName = shot.name.replace(/\.png$/, '.webp');
    const webpPath = path.join(WEBP_DIR, webpName);
    await toWebp(shot.file, webpPath, maxWidth);
    const pngMeta = await sharp(shot.file).metadata();
    const webpMeta = await sharp(webpPath).metadata();
    const pngBytes = fs.statSync(shot.file).size;
    const webpBytes = fs.statSync(webpPath).size;
    results.push({
      name: shot.name,
      png: { width: pngMeta.width, height: pngMeta.height, bytes: pngBytes },
      webp: { name: webpName, width: webpMeta.width, height: webpMeta.height, bytes: webpBytes },
      externalRequests: [...new Set(shot.state.external)],
      consoleErrors: shot.consoleErrors,
      layout: shot.layout,
    });
  }
  console.log('\nRESULT ' + JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exit(1);
});
