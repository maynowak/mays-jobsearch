/**
 * JM-PRODUCT-UX-FINETUNING-01 — BEFORE/AFTER browser evidence + UX-13 sticky/scroll probe.
 *
 * LOCAL_FIRST: local Vite dev server on an isolated, fail-closed port; every
 * /api/** route is mocked; all external requests are aborted and counted;
 * no live provider / RIS / Cognito / deployment network is touched.
 *
 * Usage:
 *   node tests/e2e/jm-product-ux-finetuning-captures.mjs --phase=before
 *   node tests/e2e/jm-product-ux-finetuning-captures.mjs --phase=after
 *
 * Viewports/states are parameterized so BEFORE and AFTER evidence is captured
 * with identical viewports, routing, mocked /api/** and synthetic data:
 * - Watchlist: 1440/390 (BEFORE always-open; AFTER collapsed + expanded).
 * - Mobile profile navigation: 320/390/430 switcher + drawer; 1440 desktop sidebar.
 * - MOCEF/Career: 1440/390 workspace, career dashboard, career context.
 * - Help dialogs: 1440 and 390 (mobile help opened through the drawer).
 */
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const PORT = 5341;
const BASE = `http://127.0.0.1:${PORT}`;
const WORKTREE_MARKER = 'mocef.help.releasedDashboard';

const phaseArg = process.argv.find((arg) => arg.startsWith('--phase='));
const PHASE = phaseArg ? phaseArg.slice('--phase='.length) : 'before';
if (PHASE !== 'before' && PHASE !== 'after') {
  console.error(`invalid --phase=${PHASE} (expected before|after)`);
  process.exit(2);
}
const OUT_DIR = path.join(ROOT, `docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/${PHASE}`);
fs.mkdirSync(OUT_DIR, { recursive: true });
const SHOT_PREFIX = PHASE === 'before' ? 'b' : 'a';

const AUTHORITY = 'https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O';
const CLIENT_ID = '5hb3f6dj5ialg77jf4blur9g6g';
const USER_KEY = `user:${AUTHORITY}:${CLIENT_ID}`;
const FUTURE = Math.floor(Date.now() / 1000) + 3600;

function userFor(sub = 'ux-finetuning-user', token = 'ux-token', name = 'UX Fintuning User') {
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

const JOBS = [
  {
    slug: 'uf-frontend-react',
    title: 'Frontend Engineer (React)',
    company_name: 'Nordlicht Systems GmbH',
    location: ['Berlin'],
    remote: true,
    tags: ['React', 'TypeScript', 'CSS'],
    url: 'https://example.invalid/jobs/uf-frontend-react',
    source: ['arbeitsnow'],
    jobTypes: ['Vollzeit'],
    contractType: 'Unbefristet',
    salary: '65.000 – 80.000 €',
    description: `<p>${LONG_DESCRIPTION}</p>`,
    descriptionPlain: LONG_DESCRIPTION,
    created_at: Date.now() - 86_400_000,
  },
  {
    slug: 'uf-platform-engineer',
    title: 'Platform Engineer',
    company_name: 'Havelwerk Digital AG',
    location: ['Potsdam'],
    remote: false,
    tags: ['TypeScript', 'Node.js', 'Cloud'],
    url: 'https://example.invalid/jobs/uf-platform-engineer',
    source: ['arbeitsnow'],
    jobTypes: ['Vollzeit'],
    contractType: 'Unbefristet',
    salary: '70.000 – 88.000 €',
    description: `<p>${LONG_DESCRIPTION}</p>`,
    descriptionPlain: LONG_DESCRIPTION,
    created_at: Date.now() - 2 * 86_400_000,
  },
  {
    slug: 'uf-ux-designer',
    title: 'UX Designer:in (Remote)',
    company_name: 'Synthese Studio GmbH',
    location: ['Hamburg'],
    remote: true,
    tags: ['UX', 'Figma', 'Accessibility'],
    url: 'https://example.invalid/jobs/uf-ux-designer',
    source: ['arbeitsnow'],
    jobTypes: ['Teilzeit'],
    contractType: 'Befristet',
    salary: '55.000 – 68.000 €',
    description: `<p>${LONG_DESCRIPTION}</p>`,
    descriptionPlain: LONG_DESCRIPTION,
    created_at: Date.now() - 3 * 86_400_000,
  },
];

function consentBody(purpose, status = 'GRANTED') {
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
    textVersion: 'ux-v1',
    textHash: 'ux-hash',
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
      reject(new Error(
        `TEST_SERVER_PORT_IN_USE: 127.0.0.1:${port} is already occupied before start (${error.code ?? error.message}); refusing to reuse or kill a foreign process`
      ));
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
      const page = await fetch(`${BASE}/search`);
      const i18n = await fetch(`${BASE}/src/i18n.tsx`);
      if (page.ok && i18n.ok) {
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

const globalStats = {
  externalRequests: [],
  consoleErrors: [],
  pageErrors: [],
  unknownApi: [],
  apiCalls: [],
  consoleWarnings: [],
};

async function installRoutes(page, label) {
  const state = { api: [], unknownApi: [], external: [] };
  page.on('console', (msg) => {
    if (msg.type() === 'error') globalStats.consoleErrors.push(`${label}: ${msg.text()}`);
    if (msg.type() === 'warning') globalStats.consoleWarnings.push(`${label}: ${msg.text()}`);
  });
  page.on('pageerror', (error) => {
    globalStats.pageErrors.push(`${label}: ${error?.message ?? error}`);
  });
  page.on('request', (request) => {
    try {
      const url = new URL(request.url());
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
      if (url.origin !== BASE) state.external.push(`${request.method()} ${request.url()}`);
    } catch { /* ignore */ }
  });
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    if (url.origin === BASE) {
      if (!url.pathname.startsWith('/api/')) return route.continue();
      if (url.pathname.startsWith('/api/_lib/')) return route.continue();
      const entry = `${request.method()} ${url.pathname}`;
      state.api.push(entry);
      globalStats.apiCalls.push(`${label}: ${entry}`);
      const json = (status, body) => route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });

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
      if (url.pathname === '/api/model') {
        return json(200, { defaultModel: 'model-a' });
      }
      if (url.pathname === '/api/jobs') {
        return json(200, {
          jobs: JOBS,
          meta: { totalFiltered: JOBS.length, totalScanned: JOBS.length, city: ['Berlin'] },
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
      if (url.pathname === '/api/job-details') {
        const map = Object.fromEntries(JOBS.map((job) => [job.slug, job]));
        return json(200, { jobs: map, meta: { enrichedCount: JOBS.length } });
      }
      if (url.pathname === '/api/cover-letter') {
        return json(200, { letter: 'Synthetic cover letter text for UX finetuning evidence.' });
      }
      if (url.pathname === '/api/ats-analysis' || url.pathname === '/api/ats') {
        return json(404, { error: 'not used in this discovery capture', code: 'not_mocked' });
      }
      if (url.pathname === '/api/ris/consents') {
        return json(200, consentBody('application-storage', 'GRANTED'));
      }
      if (url.pathname === '/api/ris/cv-consents') {
        return json(200, consentBody('cv-storage', 'GRANTED'));
      }
      if (url.pathname === '/api/ris/search-profile-consents') {
        return json(200, consentBody('search-profile-storage', 'GRANTED'));
      }
      if (url.pathname === '/api/ris/cvs') {
        if (url.searchParams.get('action') === 'document') {
          return json(200, { downloadUrl: 'https://s3.example/get/cv-1' });
        }
        return json(200, { items: [], nextCursor: null });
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
      state.unknownApi.push(entry);
      globalStats.unknownApi.push(`${label}: ${entry}`);
      return json(500, { error: 'unmocked api endpoint in capture harness', code: 'unmocked' });
    }
    globalStats.externalRequests.push(`${label}: ${request.method()} ${request.url()}`);
    return route.abort();
  });
  return state;
}

async function newContext(browser, { width, height, auth = null }) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: 'de-DE',
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
  });
  await context.addInitScript(({ authUser }) => {
    localStorage.setItem('mj-lang', 'de');
    if (authUser) {
      sessionStorage.setItem(authUser.key, JSON.stringify(authUser.user));
    }
  }, { authUser: auth ? { key: USER_KEY, user: auth } : null });
  return context;
}

async function settle(page, ms = 250) {
  await page.evaluate(() => (document.fonts?.ready ?? Promise.resolve()).then(() => undefined)).catch(() => {});
  await page.waitForTimeout(ms);
}

async function takeShot(page, name) {
  await settle(page, 180);
  const file = path.join(OUT_DIR, name);
  await page.screenshot({ path: file, fullPage: false });
  const dims = page.viewportSize();
  console.log(`SHOT ${name} ${dims?.width}x${dims?.height}`);
}

async function gotoSearchAndRun(page) {
  await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
  await page.locator('#search-form').waitFor({ state: 'attached', timeout: 30000 });
  await page.fill('#skills', 'React');
  await page.locator('#find-btn').click();
  await page.locator('.remaining-card, .match-card').first().waitFor({ state: 'visible', timeout: 20000 });
}

async function bookmarkAllResults(page, expected = JOBS.length) {
  const toggles = page.locator('.remaining-card .watchlist-toggle, .match-card .watchlist-toggle');
  await toggles.first().waitFor({ state: 'visible', timeout: 10000 });
  const count = await toggles.count();
  if (count < expected) throw new Error(`expected ${expected} bookmark toggles, got ${count}`);
  for (let i = 0; i < expected; i += 1) {
    const toggle = toggles.nth(i);
    if ((await toggle.getAttribute('aria-pressed')) !== 'true') {
      await toggle.click();
    }
  }
  await page.getByText(`${expected} gemerkt`, { exact: false }).first().waitFor({ state: 'visible', timeout: 10000 });
  // WG-A: AFTER defaults to the collapsed watchlist, so cards exist in the
  // controlled panel but are hidden until the user expands it.
  await page.locator('.watchlist-card').nth(expected - 1).waitFor({
    state: PHASE === 'before' ? 'visible' : 'attached',
    timeout: 10000,
  });
}

async function createDraftAndOpenApplications(page) {
  await gotoSearchAndRun(page);
  const firstCard = page.locator('.remaining-card, .match-card').first();
  await firstCard.getByRole('button', { name: 'Als beworben eintragen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Als beworben eintragen' });
  await dialog.waitFor({ state: 'visible', timeout: 10000 });
  await dialog.getByRole('button', { name: 'Als Entwurf anlegen' }).click();
  await dialog.waitFor({ state: 'hidden', timeout: 10000 });
  const statusButton = firstCard.getByRole('button', { name: /Bewerbung öffnen:/ });
  await statusButton.waitFor({ state: 'visible', timeout: 10000 });
  await statusButton.click();
  await page.waitForURL(/\/profil\?tab=applications/, { timeout: 10000 });
  await page.locator('#mocef-workspace-title').waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('.applications-cockpit').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
}

async function openMocefWorkspace(page) {
  const openBtn = page.getByRole('button', { name: 'MOCEF-Arbeitsbereich öffnen' });
  await openBtn.waitFor({ state: 'visible', timeout: 10000 });
  await openBtn.click();
  await page.locator('#mocef-workspace-panel').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('#mocef-tab-export').waitFor({ state: 'visible', timeout: 10000 });
  if ((await page.locator('#mocef-tab-export').getAttribute('aria-selected')) !== 'true') {
    await page.locator('#mocef-tab-export').click();
  }
}

async function collectComputedStyles(page, selectors) {
  return page.evaluate((sels) => {
    const out = {};
    for (const selector of sels) {
      const el = document.querySelector(selector);
      if (!el) { out[selector] = null; continue; }
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      out[selector] = {
        className: el.getAttribute('class'),
        position: cs.position,
        color: cs.color,
        background: cs.backgroundColor,
        backgroundImage: cs.backgroundImage !== 'none' ? cs.backgroundImage.slice(0, 160) : 'none',
        border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
        borderRadius: cs.borderRadius,
        boxShadow: cs.boxShadow === 'none' ? 'none' : cs.boxShadow.slice(0, 120),
        zIndex: cs.zIndex,
        fontSize: cs.fontSize,
        minHeight: cs.minHeight,
        padding: cs.padding,
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      };
    }
    return out;
  }, selectors);
}

// ---------------------------------------------------------------------------
// UX-13 sticky/scroll probe
// ---------------------------------------------------------------------------
async function measureOverlaps(page, scopeSelector = null) {
  return page.evaluate((scope) => {
    function cssPath(el) {
      const parts = [];
      let node = el;
      let depth = 0;
      while (node && node.nodeType === 1 && depth < 7) {
        let part = node.tagName.toLowerCase();
        if (node.id) { part += `#${node.id}`; parts.unshift(part); break; }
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
    }
    function isVisible(el) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.01;
    }
    function overlayRoot(el) {
      let node = el;
      while (node && node.nodeType === 1) {
        const cs = getComputedStyle(node);
        if (cs.position === 'fixed' || cs.position === 'sticky') return node;
        node = node.parentElement;
      }
      return null;
    }
    const root = scope ? document.querySelector(scope) : document;
    if (!root) return { error: `scope not found: ${scope}` };
    const stickyEls = [];
    for (const el of document.querySelectorAll('*')) {
      if (!isVisible(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.position !== 'sticky' && cs.position !== 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) continue;
      if (cs.pointerEvents === 'none' && r.width >= innerWidth && r.height >= innerHeight) continue; // decorative full-screen layer
      stickyEls.push({
        selector: cssPath(el),
        position: cs.position,
        zIndex: cs.zIndex,
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        text: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50),
      });
    }
    const targetEls = [
      ...[...root.querySelectorAll('h1,h2,h3,h4,[role="heading"]')].map((el) => ({ el, kind: 'heading' })),
      ...[...root.querySelectorAll('button,a[href],select,input:not([type="hidden"]),textarea,summary,[role="tab"],[role="button"]')].map((el) => ({ el, kind: 'action' })),
    ].filter(({ el }) => isVisible(el));
    const overlaps = [];
    for (const { el, kind } of targetEls) {
      const r = el.getBoundingClientRect();
      const vx1 = Math.max(r.left, 0);
      const vx2 = Math.min(r.right, innerWidth);
      const vy1 = Math.max(r.top, 0);
      const vy2 = Math.min(r.bottom, innerHeight);
      if (vx2 - vx1 < 2 || vy2 - vy1 < 2) continue;
      const label = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60);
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
          // Decorative full-screen backdrop of a modal is expected to cover page content;
          // dialog-scoped probes pass scopeSelector so page targets are excluded.
          const cs = getComputedStyle(overlay);
          const rBlock = overlay.getBoundingClientRect();
          overlaps.push({
            kind,
            point: pt.name,
            pointXY: { x: Math.round(pt.x), y: Math.round(pt.y) },
            target: label,
            targetSelector: cssPath(el),
            targetRect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
            blocker: cssPath(overlay),
            blockerPosition: cs.position,
            blockerZ: cs.zIndex,
            blockerText: (overlay.getAttribute('aria-label') || overlay.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50),
            blockerRect: { x: Math.round(rBlock.x), y: Math.round(rBlock.y), w: Math.round(rBlock.width), h: Math.round(rBlock.height) },
          });
          break;
        }
      }
    }
    const seen = new Set();
    const deduped = overlaps.filter((o) => {
      const key = `${o.kind}|${o.targetSelector}|${o.blocker}|${o.point}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const backToTop = [...document.querySelectorAll('.back-to-top')].filter(isVisible).map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        selector: cssPath(el),
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        visible: true,
        display: cs.display,
        right: cs.right,
        bottom: cs.bottom,
        zIndex: cs.zIndex,
      };
    });
    return {
      scrollY: Math.round(window.scrollY),
      innerWidth,
      innerHeight,
      docHeight: document.documentElement.scrollHeight,
      scope: scope || 'document',
      stickyElements: stickyEls,
      targetCount: targetEls.length,
      overlaps: deduped,
      backToTop,
    };
  }, scopeSelector);
}

function summarizeOverlaps(sample) {
  const center = sample.overlaps.filter((o) => o.point === 'center');
  const blocking = sample.overlaps.filter((o) => /back-to-top|navbar-mini-menu|mobile-menu|help-dialog|job-detail|applications-detail|dashboard-v2__navigation-card|demo-banner|results-header/.test(o.blocker));
  return {
    scrollY: sample.scrollY,
    docHeight: sample.docHeight,
    targets: sample.targetCount,
    overlaps: sample.overlaps.length,
    centerOverlaps: center.length,
    byBlocker: [...new Set(sample.overlaps.map((o) => `${o.blockerPosition}:${o.blocker}`))],
    samples: sample.overlaps.slice(0, 6),
    backToTop: sample.backToTop,
    stickyCount: sample.stickyElements.length,
    sticky: sample.stickyElements.map((s) => `${s.position}:${s.selector} z=${s.zIndex} ${JSON.stringify(s.rect)}`),
  };
}

async function sampleScrollPositions(page, label) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  const fractions = [0.15, 0.3, 0.5, 0.7, 0.85, 1.0];
  const results = [];
  for (const fraction of fractions) {
    const y = Math.round(Math.max(0, height) * fraction);
    await page.evaluate((target) => window.scrollTo(0, target), y);
    await page.waitForTimeout(180);
    const raw = await measureOverlaps(page);
    results.push({ label: `down-${Math.round(fraction * 100)}`, ...summarizeOverlaps(raw) });
  }
  // Scroll up once to see the sticky header re-enter at the same mid position.
  await page.evaluate((target) => window.scrollTo(0, target), Math.round(Math.max(0, height) * 0.5));
  await page.waitForTimeout(250);
  const upRaw = await measureOverlaps(page);
  results.push({ label: 'up-50', ...summarizeOverlaps(upRaw) });
  await page.evaluate((target) => window.scrollTo(0, target), 0);
  await page.waitForTimeout(150);
  const topRaw = await measureOverlaps(page);
  results.push({ label: 'top-0', ...summarizeOverlaps(topRaw) });
  console.log(`UX13 ${label} docHeight=${(await page.evaluate(() => document.documentElement.scrollHeight))}`);
  for (const entry of results) {
    console.log(`  ${entry.label}: y=${entry.scrollY}/${entry.docHeight} targets=${entry.targets} overlaps=${entry.overlaps} center=${entry.centerOverlaps} blockers=${JSON.stringify(entry.byBlocker)} backToTop=${entry.backToTop.length}${entry.backToTop[0] ? ` ${JSON.stringify(entry.backToTop[0])}` : ''}`);
    if (entry.overlaps > 0) {
      console.log(`    first=${JSON.stringify(entry.samples.slice(0, 2))}`);
    }
  }
  return results;
}

async function checkDialog(page, dialogSelector, label) {
  const info = await page.evaluate((selector) => {
    const dialog = document.querySelector(selector);
    if (!dialog) return { error: `dialog not found ${selector}` };
    const r = dialog.getBoundingClientRect();
    const cs = getComputedStyle(dialog);
    const backdrop = dialog.closest('.help-dialog-backdrop, .mocef-help-backdrop, .job-detail-overlay');
    const br = backdrop?.getBoundingClientRect();
    const close = dialog.querySelector('.help-dialog__close, .job-detail__close, .mocef-help-dialog__close');
    const cr = close?.getBoundingClientRect();
    const active = document.activeElement;
    const scrollable = [...dialog.querySelectorAll('*')].filter((el) => {
      const s = getComputedStyle(el);
      return /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 4;
    }).map((el) => ({
      selector: el.className || el.tagName,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }));
    return {
      dialogRect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      inViewport: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
      viewport: { w: innerWidth, h: innerHeight },
      overflowY: cs.overflowY,
      maxHeight: cs.maxHeight,
      dialogScroll: { scrollHeight: dialog.scrollHeight, clientHeight: dialog.clientHeight },
      backdrop: backdrop ? {
        className: backdrop.getAttribute('class'),
        rect: { x: Math.round(br.x), y: Math.round(br.y), w: Math.round(br.width), h: Math.round(br.height) },
        coversViewport: br.left <= 0 && br.top <= 0 && br.right >= innerWidth && br.bottom >= innerHeight,
        zIndex: getComputedStyle(backdrop).zIndex,
      } : null,
      closeButton: close ? {
        rect: { x: Math.round(cr.x), y: Math.round(cr.y), w: Math.round(cr.width), h: Math.round(cr.height) },
        inViewport: cr.left >= 0 && cr.top >= 0 && cr.right <= innerWidth && cr.bottom <= innerHeight,
        min44: cr.width >= 44 && cr.height >= 44,
      } : null,
      activeElement: active ? `${active.tagName.toLowerCase()}${active.className ? `.${active.className}` : ''}` : null,
      focusInsideDialog: dialog.contains(active),
      scrollables: scrollable,
    };
  }, dialogSelector);
  // Scroll the dialog / its inner body to the bottom and check overlap within the dialog.
  await page.evaluate((selector) => {
    const dialog = document.querySelector(selector);
    if (!dialog) return;
    dialog.scrollTop = dialog.scrollHeight;
    for (const el of dialog.querySelectorAll('*')) {
      const s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 4) {
        el.scrollTop = el.scrollHeight;
      }
    }
  }, dialogSelector);
  await page.waitForTimeout(150);
  const bottomOverlap = summarizeOverlaps(await measureOverlaps(page, dialogSelector));
  const backToTop = await page.evaluate(() => [...document.querySelectorAll('.back-to-top')].map((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { display: cs.display, visibility: cs.visibility, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, z: cs.zIndex };
  }));
  // Reset dialog scroll for the next step / screenshot.
  await page.evaluate((selector) => {
    const dialog = document.querySelector(selector);
    if (dialog) dialog.scrollTop = 0;
  }, dialogSelector);
  console.log(`DIALOG ${label} inViewport=${info.inViewport} rect=${JSON.stringify(info.dialogRect)} overflowY=${info.overflowY} dialogScroll=${JSON.stringify(info.dialogScroll)} maxHeight=${info.maxHeight} close44=${info.closeButton?.min44} focusInside=${info.focusInsideDialog} scrollables=${JSON.stringify(info.scrollables)} bottomOverlaps=${bottomOverlap.overlaps} bottomCenter=${bottomOverlap.centerOverlaps} backToTop=${JSON.stringify(backToTop)}`);
  return { ...info, bottomOverlap, backToTop };
}

async function openWatchlistDialogProbe(page, label) {
  const detailsBtn = page.locator('.watchlist-card').first().getByRole('button', { name: /Details:/ });
  await detailsBtn.click();
  await page.locator('.job-detail-overlay').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('.job-detail').waitFor({ state: 'visible', timeout: 10000 });
  await settle(page, 200);
  await checkDialog(page, '.job-detail', label);
  await page.keyboard.press('Escape');
  await page.locator('.job-detail-overlay').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
}

async function scenarioWatchlist(browser, width, height) {
  const context = await newContext(browser, { width, height });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page, `watchlist@${width}`);
    await gotoSearchAndRun(page);
    await bookmarkAllResults(page, JOBS.length);
    await page.locator('.job-watchlist').scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const el = document.querySelector('.job-watchlist');
      if (el) el.scrollIntoView({ block: 'start' });
    });
    await settle(page);

    if (PHASE === 'before') {
      await takeShot(page, `b-watchlist-${width}.png`);
      const styles = await collectComputedStyles(page, [
        '.job-watchlist',
        '.watchlist-card',
        '.watchlist-card .meta',
        '.watchlist-toggle',
        '.watchlist-remove',
        '.watchlist-count',
        '.job-watchlist__header h2',
      ]);
      console.log(`STYLES watchlist@${width} ${JSON.stringify(styles)}`);
      await openWatchlistDialogProbe(page, `job-detail@${width}`);
    } else {
      const section = page.locator('.job-watchlist');
      const expandedState = await section.getAttribute('data-watchlist-expanded');
      if (expandedState !== 'false') {
        throw new Error(`watchlist expected default collapsed state, got data-watchlist-expanded=${expandedState}`);
      }
      await page.locator('.job-watchlist__toggle').waitFor({ state: 'visible', timeout: 10000 });
      await takeShot(page, `a-watchlist-collapsed-${width}.png`);
      const collapsedStyles = await collectComputedStyles(page, [
        '.job-watchlist',
        '.job-watchlist__header h2',
        '.watchlist-count',
        '.job-watchlist__toggle',
        '.job-watchlist__panel',
        '.watchlist-toggle.is-active',
      ]);
      console.log(`STYLES watchlist-collapsed@${width} ${JSON.stringify(collapsedStyles)}`);

      await page.locator('.job-watchlist__toggle').click();
      await page.locator('.job-watchlist').waitFor({ state: 'visible' });
      await page.waitForFunction(() => document.querySelector('.job-watchlist')?.getAttribute('data-watchlist-expanded') === 'true');
      await page.locator('.watchlist-card').first().waitFor({ state: 'visible', timeout: 10000 });
      await page.evaluate(() => {
        const el = document.querySelector('.job-watchlist');
        if (el) el.scrollIntoView({ block: 'start' });
      });
      await settle(page, 250);
      await takeShot(page, `a-watchlist-expanded-${width}.png`);
      const expandedStyles = await collectComputedStyles(page, [
        '.job-watchlist',
        '.watchlist-card',
        '.watchlist-card__head h3',
        '.watchlist-card__head .company',
        '.watchlist-card .meta',
        '.job-watchlist__toggle',
        '.watchlist-count',
        '.watchlist-remove',
      ]);
      console.log(`STYLES watchlist-expanded@${width} ${JSON.stringify(expandedStyles)}`);
      await openWatchlistDialogProbe(page, `job-detail@${width}`);
    }
    console.log(`OK watchlist@${width} api=${state.api.length}`);
  } finally {
    await context.close();
  }
}

async function scenarioProfileMobile(browser, width = 390, height = 844) {
  const context = await newContext(browser, { width, height, auth: userFor() });
  try {
    const page = await context.newPage();
    await installRoutes(page, `profile-mobile@${width}`);
    await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
    await page.locator('#dashboard-v2-title').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#dashboard-section-select').waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await settle(page, 250);
    await takeShot(page, `${SHOT_PREFIX}-profile-switcher-${width}.png`);
    const switcherStyles = await collectComputedStyles(page, [
      '.dashboard-section-switcher',
      '.dashboard-section-switcher__label',
      '#dashboard-section-select',
      '.dashboard-v2__header',
      '.dashboard-v2__header h1',
    ]);
    console.log(`STYLES profile-switcher@${width} ${JSON.stringify(switcherStyles)}`);

    await page.getByRole('button', { name: 'Menü öffnen' }).click();
    await page.locator('#mobile-navigation').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 250);
    await takeShot(page, `${SHOT_PREFIX}-mobile-drawer-${width}.png`);
    const drawerStyles = await collectComputedStyles(page, [
      '.mobile-menu',
      '.mobile-link',
      '.mobile-link.nav-link-active',
      '.mobile-link__active-marker',
      '.burger',
      '.navbar-mini-menu',
    ]);
    console.log(`STYLES mobile-drawer@${width} ${JSON.stringify(drawerStyles)}`);
    await page.keyboard.press('Escape');
    await page.locator('#mobile-navigation').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    await settle(page, 200);

    await sampleScrollPositions(page, `profile-mobile-${width}`);
  } finally {
    await context.close();
  }
}

async function scenarioProfileDesktop(browser) {
  const context = await newContext(browser, { width: 1440, height: 1000, auth: userFor() });
  try {
    const page = await context.newPage();
    await installRoutes(page, 'profile-desktop');
    await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
    await page.locator('#dashboard-v2-title').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('.dashboard-v2__navigation-card').waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('.aurora-sidebar-active').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    await page.evaluate(() => window.scrollTo(0, 0));
    await settle(page, 300);
    if (PHASE === 'after') {
      await takeShot(page, 'a-profile-desktop-1440.png');
    }
    const styles = await collectComputedStyles(page, [
      '.dashboard-v2__navigation-card',
      '.aurora-sidebar-item.aurora-sidebar-active',
      '.ui-dashboard-navigation__button',
      '.ui-dashboard-navigation__active-marker',
      '.dashboard-v2__navigation-card h2',
    ]);
    console.log(`STYLES profile-desktop ${JSON.stringify(styles)}`);
    await sampleScrollPositions(page, 'profile-desktop-1440');

    // Back-to-top vs open help dialog on the scrolled profile.
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(220);
    await page.evaluate(() => window.scrollTo(0, 650));
    await page.waitForTimeout(260);
    const bttBefore = await page.evaluate(() => [...document.querySelectorAll('.back-to-top')].map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { className: el.className, display: cs.display, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, z: cs.zIndex };
    }));
    await page.locator('.nav-help').first().click();
    await page.locator('.help-dialog').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 200);
    const bttDuringHelp = await page.evaluate(() => [...document.querySelectorAll('.back-to-top')].map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const cx = Math.round(r.x + r.width / 2);
      const cy = Math.round(r.y + r.height / 2);
      const top = document.elementsFromPoint(cx, cy)[0];
      return {
        className: el.className,
        display: cs.display,
        visibility: cs.visibility,
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        z: cs.zIndex,
        topElementAtCenter: top ? `${top.tagName.toLowerCase()}.${(top.getAttribute('class') || '')}` : null,
      };
    }));
    console.log(`BTT profile-help scrollY=${await page.evaluate(() => Math.round(window.scrollY))} before=${JSON.stringify(bttBefore)} duringHelp=${JSON.stringify(bttDuringHelp)}`);
    await checkDialog(page, '.help-dialog', 'help-on-profile@1440');
    await page.keyboard.press('Escape');
    await page.locator('.help-dialog').waitFor({ state: 'hidden', timeout: 5000 });
  } finally {
    await context.close();
  }
}

async function scenarioMocefCareer(browser, width, height, shotCareer = false, captureExportDetails = false) {
  const context = await newContext(browser, { width, height, auth: userFor() });
  try {
    const page = await context.newPage();
    const state = await installRoutes(page, `mocef@${width}`);
    await createDraftAndOpenApplications(page);
    await openMocefWorkspace(page);
    await page.evaluate(() => {
      const el = document.querySelector('#mocef-workspace');
      if (el) el.scrollIntoView({ block: 'start' });
    });
    await settle(page, 250);
    await takeShot(page, `${SHOT_PREFIX}-mocef-workspace-${width}.png`);
    const mocefStyles = await collectComputedStyles(page, [
      '.mocef-workspace',
      '.mocef-tabs button[aria-selected="true"]',
      '.mocef-tabs button',
      '.mocef-export__actions .letter-btn',
      '.mocef-export__actions .btn-ghost',
      '.mocef-selection__count',
      '.mocef-callout',
    ]);
    console.log(`STYLES mocef@${width} ${JSON.stringify(mocefStyles)}`);

    if (captureExportDetails) {
      const details = page.locator('.mocef-privacy-details').first();
      await details.scrollIntoViewIfNeeded();
      const summary = details.locator('summary').first();
      if ((await summary.getAttribute('aria-expanded')) !== 'true' && !(await details.evaluate((el) => el.open))) {
        await summary.click();
      }
      await details.evaluate((el) => { el.open = true; });
      await settle(page, 200);
      await page.evaluate(() => {
        const el = document.querySelector('#mocef-workspace');
        if (el) el.scrollIntoView({ block: 'start' });
      });
      await settle(page, 200);
      await takeShot(page, 'a-mocef-export-1440.png');
    }

    if (shotCareer) {
      const career = page.locator('.career-dashboard');
      await career.waitFor({ state: 'attached', timeout: 15000 });
      await page.evaluate(() => {
        const el = document.querySelector('.career-dashboard');
        if (el) el.scrollIntoView({ block: 'start' });
      });
      await settle(page, 250);
      await takeShot(page, `${SHOT_PREFIX}-career-dashboard-${width}.png`);
      const careerStyles = await collectComputedStyles(page, [
        '.applications-career',
        '.career-dashboard',
        '.career-dashboard__card',
        '.career-dashboard__value',
        '.career-dashboard__label',
        '.career-planning',
      ]);
      console.log(`STYLES career-dashboard@${width} ${JSON.stringify(careerStyles)}`);

      const contextSection = page.locator('section', { has: page.locator('#career-context-exchange-title') }).first();
      await contextSection.waitFor({ state: 'attached', timeout: 10000 });
      await page.evaluate(() => {
        const el = document.querySelector('#career-context-exchange-title')?.closest('section');
        if (el) el.scrollIntoView({ block: 'start' });
      });
      await settle(page, 250);
      await takeShot(page, `${SHOT_PREFIX}-career-context-${width}.png`);
      const contextStyles = await collectComputedStyles(page, [
        '#career-context-markdown',
        '.career-context-exchange__actions button',
        '.career-context-exchange__session-note',
        '.career-context-exchange__intro',
      ]);
      console.log(`STYLES career-context@${width} ${JSON.stringify(contextStyles)}`);
    }

    // UX-13 scroll probe with the MOCEF workspace open on the applications tab.
    if (!shotCareer) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await settle(page, 150);
      await sampleScrollPositions(page, `mocef-${width}`);
    } else {
      // Restore the workspace top and keep the scroll probe on the same state.
      await page.evaluate(() => window.scrollTo(0, 0));
      await settle(page, 150);
      await sampleScrollPositions(page, `mocef-${width}`);
    }
    console.log(`OK mocef@${width} api=${state.api.length}`);
  } finally {
    await context.close();
  }
}

async function scenarioHelpDesktop(browser) {
  const context = await newContext(browser, { width: 1440, height: 1000, auth: userFor() });
  try {
    const page = await context.newPage();
    await installRoutes(page, 'help-desktop');
    await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
    await page.locator('#search-form').waitFor({ state: 'attached', timeout: 30000 });
    const helpBtn = page.locator('.nav-help').first();
    await helpBtn.waitFor({ state: 'visible', timeout: 10000 });
    await helpBtn.click();
    await page.locator('.help-dialog').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 250);
    await takeShot(page, `${SHOT_PREFIX}-help-general-1440.png`);
    const generalText = await page.locator('.help-dialog').innerText();
    const generalHead = await page.locator('.help-dialog').locator('.help-dialog__head').innerText();
    const helpStyles = await collectComputedStyles(page, [
      '.help-dialog-backdrop',
      '.help-dialog',
      '.help-dialog__head',
      '.help-dialog__title',
      '.help-dialog__intro',
      '.help-dialog__close',
      '.user-help-section-title',
      '.user-help-footer',
    ]);
    console.log(`STYLES help-general ${JSON.stringify(helpStyles)}`);
    console.log(`HELP general head=${JSON.stringify(generalHead)} textSample=${JSON.stringify(generalText.slice(0, 220))}`);
    await checkDialog(page, '.help-dialog', 'help-general@1440');
    await page.keyboard.press('Escape');
    await page.locator('.help-dialog').waitFor({ state: 'hidden', timeout: 5000 });

    await page.fill('#skills', 'React');
    await page.locator('#find-btn').click();
    await page.locator('.results-help-entry__button').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('.results-help-entry__button').click();
    await page.locator('.help-dialog').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 250);
    await takeShot(page, `${SHOT_PREFIX}-help-workflow-1440.png`);
    const workflowHead = await page.locator('.help-dialog').locator('.help-dialog__head').innerText();
    const workflowText = await page.locator('.help-dialog').innerText();
    console.log(`HELP workflow head=${JSON.stringify(workflowHead)} textSample=${JSON.stringify(workflowText.slice(0, 220))}`);
    const workflowStyles = await collectComputedStyles(page, ['.help-dialog', '.user-help-flow__lane', '.user-help-flow__arrow']);
    console.log(`STYLES help-workflow ${JSON.stringify(workflowStyles)}`);
    await checkDialog(page, '.help-dialog', 'help-workflow@1440');
    await page.keyboard.press('Escape');
    await page.locator('.help-dialog').waitFor({ state: 'hidden', timeout: 5000 });

    // Back-to-top visibility vs open workflow help dialog on scrolled results.
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(300);
    const resultBttBefore = await page.evaluate(() => [...document.querySelectorAll('.back-to-top')].filter((el) => {
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && el.getBoundingClientRect().width > 0;
    }).map((el) => ({ className: el.className, display: getComputedStyle(el).display })));
    await page.locator('.results-help-entry__button').click();
    await page.locator('.help-dialog').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 200);
    const resultBttDuring = await page.evaluate(() => [...document.querySelectorAll('.back-to-top')].map((el) => {
      const cs = getComputedStyle(el);
      return { className: el.className, display: cs.display, visibility: cs.visibility, connectedToBody: el.parentElement === document.body };
    }));
    console.log(`BTT results-help scrollY=${await page.evaluate(() => Math.round(window.scrollY))} before=${JSON.stringify(resultBttBefore)} duringHelp=${JSON.stringify(resultBttDuring)}`);
    await page.keyboard.press('Escape');
    await page.locator('.help-dialog').waitFor({ state: 'hidden', timeout: 5000 });
  } finally {
    await context.close();
  }
}

async function scenarioHelpMobile(browser) {
  const context = await newContext(browser, { width: 390, height: 844, auth: userFor() });
  try {
    const page = await context.newPage();
    await installRoutes(page, 'help-mobile-390');
    await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
    await page.locator('#search-form').waitFor({ state: 'attached', timeout: 30000 });
    // Mobile navigation hides the desktop .nav-help button; open help through the drawer.
    const burger = page.getByRole('button', { name: 'Menü öffnen' });
    await burger.waitFor({ state: 'visible', timeout: 10000 });
    await burger.click();
    await page.locator('#mobile-navigation').waitFor({ state: 'visible', timeout: 10000 });
    await page.locator('.mobile-link--help').click();
    await page.locator('#mobile-navigation').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    await page.locator('.help-dialog').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 250);
    await takeShot(page, `${SHOT_PREFIX}-help-general-390.png`);
    console.log(`HELP general@390 head=${JSON.stringify(await page.locator('.help-dialog').locator('.help-dialog__head').innerText())}`);
    const mobileGeneralStyles = await collectComputedStyles(page, [
      '.help-dialog-backdrop',
      '.help-dialog',
      '.help-dialog__head',
      '.help-dialog__title',
      '.help-dialog__intro',
      '.help-dialog__close',
      '.user-help-section-title',
      '.user-help-footer',
    ]);
    console.log(`STYLES help-general@390 ${JSON.stringify(mobileGeneralStyles)}`);
    await checkDialog(page, '.help-dialog', 'help-general@390');
    await page.keyboard.press('Escape');
    await page.locator('.help-dialog').waitFor({ state: 'hidden', timeout: 5000 });

    await page.fill('#skills', 'React');
    await page.locator('#find-btn').click();
    await page.locator('.results-help-entry__button').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('.results-help-entry__button').click();
    await page.locator('.help-dialog').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 250);
    await takeShot(page, `${SHOT_PREFIX}-help-workflow-390.png`);
    console.log(`HELP workflow@390 head=${JSON.stringify(await page.locator('.help-dialog').locator('.help-dialog__head').innerText())}`);
    const mobileWorkflowStyles = await collectComputedStyles(page, ['.help-dialog', '.user-help-flow__lane', '.user-help-flow__arrow', '.user-help-flow__badge']);
    console.log(`STYLES help-workflow@390 ${JSON.stringify(mobileWorkflowStyles)}`);
    await checkDialog(page, '.help-dialog', 'help-workflow@390');
    await page.keyboard.press('Escape');
    await page.locator('.help-dialog').waitFor({ state: 'hidden', timeout: 5000 });
  } finally {
    await context.close();
  }
}


// ---------------------------------------------------------------------------
// Correction round 2 probe: mobile selection row metrics (390) + export scope
// hints position relative to the 1440x1000 viewport fold.
// ---------------------------------------------------------------------------
async function probeMobileSelection(browser) {
  const context = await newContext(browser, { width: 390, height: 844, auth: userFor() });
  try {
    const page = await context.newPage();
    await installRoutes(page, 'round2-mobile-390');
    await createDraftAndOpenApplications(page);
    await openMocefWorkspace(page);
    await page.evaluate(() => {
      const el = document.querySelector('#mocef-workspace');
      if (el) el.scrollIntoView({ block: 'start' });
    });
    await settle(page, 250);
    const metrics = await page.evaluate(() => {
      const item = document.querySelector('.mocef-selection__item');
      const title = item?.querySelector('.mocef-selection__title');
      const meta = item?.querySelector('.mocef-selection__meta');
      const label = item?.querySelector('label');
      const checkbox = item?.querySelector('input[type="checkbox"]');
      const rect = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1) };
      };
      const lineCount = (el) => {
        if (!el) return null;
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
        const tops = [];
        for (const r of rects) {
          if (!tops.some((t) => Math.abs(t - r.top) < 2)) tops.push(r.top);
        }
        return tops.length;
      };
      const lineHeight = title ? parseFloat(getComputedStyle(title).lineHeight) : null;
      return {
        viewport: { w: window.innerWidth, h: window.innerHeight },
        item: rect(item),
        label: rect(label),
        checkbox: rect(checkbox),
        title: rect(title),
        titleText: title?.textContent ?? null,
        titleLines: lineCount(title),
        titleLineHeight: lineHeight,
        meta: rect(meta),
        metaText: meta?.textContent ?? null,
        metaLines: lineCount(meta),
        metaBelowTitle: title && meta ? meta.getBoundingClientRect().top >= title.getBoundingClientRect().bottom - 1 : null,
        titleFullWidth: title && item ? title.getBoundingClientRect().width >= item.getBoundingClientRect().width * 0.6 : null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    console.log(`ROUND2_MOBILE_390 ${JSON.stringify(metrics)}`);
  } finally {
    await context.close();
  }
}

async function probeDesktopExportFold(browser) {
  const context = await newContext(browser, { width: 1440, height: 1000, auth: userFor() });
  try {
    const page = await context.newPage();
    await installRoutes(page, 'round2-desktop-1440');
    await createDraftAndOpenApplications(page);
    await openMocefWorkspace(page);

    const collect = async (openDetails) => {
      if (openDetails) {
        await page.evaluate(() => {
          const details = document.querySelector('details.mocef-privacy-details');
          if (details) details.open = true;
        });
        await settle(page, 150);
      }
      await page.evaluate(() => {
        const el = document.querySelector('#mocef-workspace');
        if (el) el.scrollIntoView({ block: 'start' });
      });
      await settle(page, 200);
      return page.evaluate(() => {
        const rect = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { y: +r.y.toFixed(1), bottom: +r.bottom.toFixed(1), h: +r.height.toFixed(1), w: +r.width.toFixed(1) };
        };
        const workspace = document.querySelector('#mocef-workspace');
        const essential = document.querySelector('.mocef-export__scope-essential');
        const details = document.querySelector('details.mocef-privacy-details');
        const summary = details?.querySelector('summary');
        const always = details ? [...details.querySelectorAll('strong')].find((el) => /Immer enthalten/.test(el.textContent || '')) : null;
        const alwaysP = always?.closest('p') ?? null;
        const alwaysBody = details?.querySelector('.mocef-privacy-details__body');
        const actions = document.querySelector('.mocef-export__actions');
        const callout = document.querySelector('.mocef-callout');
        const selection = document.querySelector('.mocef-selection');
        const scopeFieldset = document.querySelector('.mocef-privacy--options');
        return {
          viewport: { w: window.innerWidth, h: window.innerHeight },
          scrollY: Math.round(window.scrollY),
          workspace: rect(workspace),
          callout: rect(callout),
          selection: rect(selection),
          scopeFieldset: rect(scopeFieldset),
          essential: rect(essential),
          details: rect(details),
          summary: rect(summary),
          alwaysP: rect(alwaysP),
          alwaysBody: rect(alwaysBody),
          actions: rect(actions),
          detailsOpen: details?.open ?? null,
        };
      });
    };

    const closed = await collect(false);
    console.log(`ROUND2_DESKTOP_1440_CLOSED ${JSON.stringify(closed)}`);
    const open = await collect(true);
    console.log(`ROUND2_DESKTOP_1440_OPEN ${JSON.stringify(open)}`);
  } finally {
    await context.close();
  }
}

async function main() {
  await assertPortFree(PORT);
  const vite = startVite();
  let browser;
  try {
    await waitForServer(vite);
    browser = await chromium.launch();
    await probeMobileSelection(browser);
    await probeDesktopExportFold(browser);
    if (globalStats.externalRequests.length) throw new Error(`external requests: ${JSON.stringify(globalStats.externalRequests.slice(0, 5))}`);
    if (globalStats.unknownApi.length) throw new Error(`unknown api: ${JSON.stringify([...new Set(globalStats.unknownApi)])}`);
    if (globalStats.consoleErrors.length || globalStats.pageErrors.length) throw new Error(`console/page errors: ${JSON.stringify(globalStats.consoleErrors)} ${JSON.stringify(globalStats.pageErrors)}`);
    console.log(`PROBE_GLOBAL_STATS apiCalls=${globalStats.apiCalls.length} external=0 consoleErrors=0`);
  } finally {
    if (browser) await browser.close();
    vite.kill('SIGTERM');
  }
}

main().catch((error) => {
  console.error(`PROBE_FAILED: ${error?.stack ?? error}`);
  process.exitCode = 1;
});
