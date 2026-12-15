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
 *
 * Run: node tests/e2e/gallery-capture-2-15-0.mjs
 */
import { spawn } from 'node:child_process';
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
      if (i18n.ok && modal.ok) {
        const i18nSource = await i18n.text();
        const modalSource = await modal.text();
        if (!i18nSource.includes(WORKTREE_MARKER) || !i18nSource.includes(WORKTREE_MARKER_2)) {
          throw new Error(`WRONG_WORKTREE_SERVER: /src/i18n.tsx on ${BASE} lacks worktree markers`);
        }
        if (!modalSource.includes('letter-saved-cvs')) {
          throw new Error(`WRONG_WORKTREE_SERVER: /src/components/LetterModal.tsx on ${BASE} lacks saved-CV section`);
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

async function installRoutes(page) {
  const state = {
    coverLetterCalls: 0,
    jobsCalls: 0,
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
        return json(200, { jobs: [JOB], meta: { totalFiltered: 1, totalScanned: 1, city: ['Berlin'] } });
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
        return json(200, { analysis: null });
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

async function newContext(browser, { width, height, auth = null }) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'de-DE' });
  await context.addInitScript(({ authUser }) => {
    localStorage.setItem('mj-lang', 'de');
    if (authUser) {
      sessionStorage.setItem(authUser.key, JSON.stringify(authUser.user));
    }
  }, { authUser: auth ? { key: USER_KEY, user: auth } : null });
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

async function toWebp(srcPng, outWebp, maxWidth) {
  await sharp(srcPng)
    .resize({ width: maxWidth, height: 15000, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78, effort: 6 })
    .toFile(outWebp);
}

async function main() {
  fs.mkdirSync(ASSET_DIR, { recursive: true });
  fs.mkdirSync(WEBP_DIR, { recursive: true });
  await assertPortFree(PORT);
  const vite = startVite();
  let browser;
  try {
    await waitForServer(vite);
    console.log(`Vite ready on ${BASE} (port ${PORT} verified free, worktree marker verified)`);
    browser = await chromium.launch({ headless: true });
    await captureSavedCvs(browser, { width: 1440, height: 1000, name: 'cv-downloads-desktop-1440.png' });
    await captureSavedCvs(browser, { width: 390, height: 844, name: 'cv-downloads-mobile-390.png' });
    await captureWorkflowHelp(browser, { width: 1440, height: 1000, name: 'workflow-help-desktop-1440.png' });
    // Mobile flow diagram stacks the three entry-path lanes vertically (~1756px
    // tall). A taller 390-wide mobile viewport captures the complete three-lane
    // diagram without altering product CSS.
    await captureWorkflowHelp(browser, { width: 390, height: 2400, name: 'workflow-help-mobile-390.png' });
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
