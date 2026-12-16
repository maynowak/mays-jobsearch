/**
 * JM-PRODUCT-UX-FINETUNING-01 — numeric WCAG 2.x contrast evidence.
 *
 * LOCAL_ONLY: local Vite dev server on isolated fail-closed port 5341
 * (`--strictPort`, port pre-check, worktree marker check), all /api/** mocked,
 * external requests aborted and counted, synthetic data only.
 *
 * Reads getComputedStyle() in real Chromium and composites alpha over the
 * effective background (including gradient stops when a background-image is
 * present). Thresholds per owner quality targets:
 * - normal text >= 4.5:1
 * - large text (>=24px, or >=18.66px bold) >= 3:1
 * - UI boundaries / state / focus indicators >= 3:1
 *
 * Writes docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/contrast-results.json
 * and prints a table. Ratio misses are reported as FAIL findings (the script
 * itself exits 0 when the measurement run completed cleanly).
 */
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const PORT = 5341;
const BASE = `http://127.0.0.1:${PORT}`;
const WORKTREE_MARKER = 'mocef.help.releasedDashboard';
const OUT_JSON = path.join(ROOT, 'docs/reports/assets/JM-PRODUCT-UX-FINETUNING-01/contrast-results.json');

const AUTHORITY = 'https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O';
const CLIENT_ID = '5hb3f6dj5ialg77jf4blur9g6g';
const USER_KEY = `user:${AUTHORITY}:${CLIENT_ID}`;
const FUTURE = Math.floor(Date.now() / 1000) + 3600;

function userFor(sub = 'ux-finetuning-contrast', token = 'ux-token', name = 'UX Fintuning Contrast') {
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
};

async function installRoutes(page, label) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') globalStats.consoleErrors.push(`${label}: ${msg.text()}`);
  });
  page.on('pageerror', (error) => {
    globalStats.pageErrors.push(`${label}: ${error?.message ?? error}`);
  });
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    if (url.origin === BASE) {
      if (!url.pathname.startsWith('/api/')) return route.continue();
      if (url.pathname.startsWith('/api/_lib/')) return route.continue();
      const entry = `${request.method()} ${url.pathname}`;
      globalStats.apiCalls.push(`${label}: ${entry}`);
      const json = (status, body) => route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });
      if (url.pathname === '/api/models') {
        return json(200, {
          models: [{ id: 'model-a', name: 'Model A' }, { id: 'model-b', name: 'Model B' }],
          defaultModel: 'model-a',
          recommendedModel: 'model-a',
          fallbackModel: null,
        });
      }
      if (url.pathname === '/api/model') return json(200, { defaultModel: 'model-a' });
      if (url.pathname === '/api/jobs') {
        return json(200, {
          jobs: JOBS,
          meta: { totalFiltered: JOBS.length, totalScanned: JOBS.length, city: ['Berlin'] },
        });
      }
      if (url.pathname === '/api/match') return json(200, { matches: [], meta: { evaluated: 0, totalFound: 0 } });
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
        return json(404, { error: 'not used in this contrast capture', code: 'not_mocked' });
      }
      if (url.pathname === '/api/ris/consents') return json(200, consentBody('application-storage', 'GRANTED'));
      if (url.pathname === '/api/ris/cv-consents') return json(200, consentBody('cv-storage', 'GRANTED'));
      if (url.pathname === '/api/ris/search-profile-consents') return json(200, consentBody('search-profile-storage', 'GRANTED'));
      if (url.pathname === '/api/ris/cvs') {
        if (url.searchParams.get('action') === 'document') {
          return json(200, { downloadUrl: 'https://s3.example/get/cv-1' });
        }
        return json(200, { items: [], nextCursor: null });
      }
      if (url.pathname === '/api/ris/search-profiles') return json(200, { items: [], nextCursor: null });
      if (url.pathname === '/api/ris/applications') {
        return json(200, { items: [], nextCursor: null, writeAllowed: false });
      }
      if (url.pathname === '/api/ris/router') return json(200, { writeAllowed: false, capabilities: {} });
      globalStats.unknownApi.push(`${label}: ${entry}`);
      return json(500, { error: 'unmocked api endpoint in contrast harness', code: 'unmocked' });
    }
    globalStats.externalRequests.push(`${label}: ${request.method()} ${request.url()}`);
    return route.abort();
  });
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
    if (authUser) sessionStorage.setItem(authUser.key, JSON.stringify(authUser.user));
  }, { authUser: auth ? { key: USER_KEY, user: auth } : null });
  return context;
}

async function settle(page, ms = 250) {
  await page.evaluate(() => (document.fonts?.ready ?? Promise.resolve()).then(() => undefined)).catch(() => {});
  await page.waitForTimeout(ms);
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
    if ((await toggle.getAttribute('aria-pressed')) !== 'true') await toggle.click();
  }
  await page.getByText(`${expected} gemerkt`, { exact: false }).first().waitFor({ state: 'visible', timeout: 10000 });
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

async function focusViaKeyboard(page, selector) {
  const loc = page.locator(selector).first();
  await loc.waitFor({ state: 'attached', timeout: 10000 });
  await loc.evaluate((el) => {
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'center' });
    el.focus();
  });
  await page.waitForTimeout(60);
  let status = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return { active: document.activeElement === el, focusVisible: Boolean(el?.matches?.(':focus-visible')) };
  }, selector);
  if (status.active && status.focusVisible) return status;
  // Move focus away with the keyboard and back to switch the browser into
  // keyboard modality so :focus-visible is evaluated like a real Tab user.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await page.waitForTimeout(60);
  status = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return { active: document.activeElement === el, focusVisible: Boolean(el?.matches?.(':focus-visible')) };
  }, selector);
  return status;
}

const MEASURE_ENGINE = function engine(spec) {
  function parseColor(input) {
    if (!input || input === 'transparent') return input === 'transparent' ? [0, 0, 0, 0] : null;
    const value = String(input).trim();
    let m = value.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i);
    if (m) {
      return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
    }
    m = value.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/i);
    if (m) {
      return [Number(m[1]) * 255, Number(m[2]) * 255, Number(m[3]) * 255, m[4] === undefined ? 1 : Number(m[4])];
    }
    m = value.match(/^#([0-9a-f]{6})$/i);
    if (m) {
      return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), 1];
    }
    return null;
  }
  function parseImageColors(image) {
    if (!image || image === 'none') return [];
    const out = [];
    const re = /rgba?\([^)]*\)|color\(srgb[^)]*\)|#[0-9a-f]{6}/gi;
    for (const match of image.match(re) || []) {
      const c = parseColor(match);
      if (c) out.push(c);
      if (out.length >= 80) break;
    }
    return out;
  }
  function splitTopLevelLayers(image) {
    const out = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < image.length; i += 1) {
      const ch = image[i];
      if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        out.push(image.slice(start, i).trim());
        start = i + 1;
      }
    }
    const last = image.slice(start).trim();
    if (last) out.push(last);
    return out;
  }
  function composite(fg, bg) {
    const a = Math.max(0, Math.min(1, fg[3] ?? 1));
    return [
      fg[0] * a + bg[0] * (1 - a),
      fg[1] * a + bg[1] * (1 - a),
      fg[2] * a + bg[2] * (1 - a),
      1,
    ];
  }
  function toRgb(c) {
    return `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;
  }
  function lum(c) {
    const lin = (v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  }
  function ratio(a, b) {
    const la = lum(a);
    const lb = lum(b);
    const hi = Math.max(la, lb);
    const lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }
  function uniqueLayers(layers) {
    const seen = new Set();
    const out = [];
    for (const layer of layers) {
      const key = layer.slice(0, 3).map((v) => Math.round(v)).join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(layer);
    }
    return out.slice(0, 96);
  }
  function backgroundLayers(el, includeSelf = true) {
    const chain = [];
    let node = el;
    while (node && node.nodeType === 1) {
      chain.unshift(node);
      node = node.parentElement;
    }
    let layers = [[255, 255, 255, 1]];
    for (let i = 0; i < chain.length; i += 1) {
      if (!includeSelf && chain[i] === el) continue;
      const cs = getComputedStyle(chain[i]);
      const bg = parseColor(cs.backgroundColor);
      if (bg && bg[3] > 0) layers = uniqueLayers(layers.map((l) => composite(bg, l)));
      const image = cs.backgroundImage;
      if (image && image !== 'none') {
        // CSS background layers are painted last-to-first: the first listed
        // gradient sits on top of later gradients and background-color.
        const gradientLayers = splitTopLevelLayers(image)
          .map((layer) => parseImageColors(layer))
          .filter((colors) => colors.length > 0);
        for (let gi = gradientLayers.length - 1; gi >= 0; gi -= 1) {
          const colors = gradientLayers[gi];
          const next = [];
          for (const layer of layers) {
            for (const color of colors) next.push(composite(color, layer));
          }
          layers = uniqueLayers(next);
        }
      }
    }
    return layers;
  }
  function opacityProduct(el) {
    let value = 1;
    let node = el;
    while (node && node.nodeType === 1) {
      const o = Number(getComputedStyle(node).opacity);
      if (Number.isFinite(o)) value *= o;
      node = node.parentElement;
    }
    return value;
  }
  const el = document.querySelector(spec.selector);
  if (!el) return { error: `selector not found: ${spec.selector}` };
  const cs = getComputedStyle(el);
  const fontPx = Number.parseFloat(cs.fontSize) || null;
  const fontWeight = Number.parseInt(cs.fontWeight, 10) || 400;

  if (spec.kind === 'text') {
    const color = parseColor(cs.color);
    if (!color) return { error: `unparseable color: ${cs.color}` };
    const layers = backgroundLayers(el, true);
    const opacity = opacityProduct(el);
    let worst = null;
    for (const layer of layers) {
      const fgColor = composite([color[0], color[1], color[2], color[3] * opacity], layer);
      const r = ratio(fgColor, layer);
      if (!worst || r < worst.ratio) worst = { ratio: r, fg: fgColor, bg: layer };
    }
    const large = fontPx >= 24 || (fontPx >= 18.66 && fontWeight >= 700);
    const threshold = spec.threshold ?? (large ? 3 : 4.5);
    return {
      property: 'text',
      fontPx,
      fontWeight,
      declaredColor: cs.color,
      declaredBackground: cs.backgroundColor,
      backgroundImage: cs.backgroundImage !== 'none',
      backgroundCandidates: layers.length,
      fg: toRgb(worst.fg),
      bg: toRgb(worst.bg),
      ratio: Number(worst.ratio.toFixed(2)),
      threshold,
      kind: large ? 'large-text' : 'normal-text',
      status: worst.ratio >= threshold - 1e-9 ? 'PASS' : 'FAIL',
    };
  }

  // UI boundary / state / focus indicator.
  let raw = null;
  let property = spec.property || 'border';
  if (['border', 'border-top', 'border-right', 'border-bottom', 'border-left'].includes(property)) {
    const rawSide = property === 'border' ? 'top' : property.split('-')[1];
    const side = rawSide[0].toUpperCase() + rawSide.slice(1);
    const style = cs[`border${side}Style`];
    const width = Number.parseFloat(cs[`border${side}Width`]) || 0;
    if (!style || style === 'none' || width <= 0) return { error: `no rendered ${property} on ${spec.selector}` };
    raw = parseColor(cs[`border${side}Color`]);
  } else if (property === 'outline') {
    const style = cs.outlineStyle;
    const width = Number.parseFloat(cs.outlineWidth) || 0;
    if (!style || style === 'none' || width <= 0) {
      return {
        property,
        fg: null,
        bg: null,
        ratio: 0,
        threshold: spec.threshold ?? 3,
        status: 'FAIL',
        note: `no rendered outline (style=${style}, width=${cs.outlineWidth})`,
      };
    }
    raw = parseColor(cs.outlineColor);
  } else if (property === 'background') {
    raw = parseColor(cs.backgroundColor);
  } else if (property === 'box-shadow') {
    const shadow = cs.boxShadow;
    if (!shadow || shadow === 'none') return { error: `no box-shadow on ${spec.selector}` };
    const colors = parseImageColors(shadow);
    raw = colors[0] || null;
  } else {
    return { error: `unsupported property ${property}` };
  }
  if (!raw) return { error: `unparseable ${property} color` };
  const adjacent = backgroundLayers(el.parentElement || el, true);
  let worst = null;
  for (const layer of adjacent) {
    const fgColor = composite(raw, layer);
    const r = ratio(fgColor, layer);
    if (!worst || r < worst.ratio) worst = { ratio: r, fg: fgColor, bg: layer };
  }
  const threshold = spec.threshold ?? 3;
  return {
    property,
    fontPx,
    fontWeight,
    declaredColor: cs.color,
    declaredBackground: cs.backgroundColor,
    declaredIndicator: raw ? toRgb(raw) : null,
    backgroundImage: cs.backgroundImage !== 'none',
    backgroundCandidates: adjacent.length,
    fg: toRgb(worst.fg),
    bg: toRgb(worst.bg),
    ratio: Number(worst.ratio.toFixed(2)),
    threshold,
    kind: spec.kind || 'ui',
    status: worst.ratio >= threshold - 1e-9 ? 'PASS' : 'FAIL',
    ...(spec.note ? { note: spec.note } : {}),
  };
};

const results = [];

async function measure(page, meta, specs) {
  for (const spec of specs) {
    let focusStatus = null;
    if (spec.focus) {
      focusStatus = await focusViaKeyboard(page, spec.selector);
      if (!focusStatus.focusVisible) {
        // Record the measurement honestly; the failure note carries the focus state.
      }
    }
    const measured = await page.evaluate(MEASURE_ENGINE, spec);
    const row = {
      group: meta.group,
      viewport: meta.viewport,
      state: meta.state,
      label: spec.label,
      selector: spec.selector,
      kind: spec.kind === 'text' ? 'text' : spec.kind || 'ui',
      ...measured,
      ...(spec.note ? { note: spec.note } : {}),
      ...(focusStatus ? { focusActive: focusStatus.active, focusVisible: focusStatus.focusVisible } : {}),
    };
    if (spec.optional && measured.error) {
      row.status = 'MISSING';
      row.ratio = null;
    }
    if (!measured.error && row.status !== 'PASS') {
      // expected values stay as measured
    }
    results.push(row);
    const marker = row.status || (row.error ? 'MISSING' : '?');
    console.log(`${marker.padEnd(7)} ${meta.group} ${meta.viewport} ${meta.state} | ${spec.label} | ${row.ratio ?? '-'} (>=${row.threshold ?? '-'}) fg=${row.fg ?? '-'} bg=${row.bg ?? '-'}${row.note ? ` | ${row.note}` : ''}${row.error ? ` | ${row.error}` : ''}`);
  }
}

// ---------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------

async function contrastWatchlist(browser, width, height) {
  const context = await newContext(browser, { width, height });
  const metaBase = { group: 'watchlist', viewport: `${width}x${height}` };
  try {
    const page = await context.newPage();
    await installRoutes(page, `contrast-watchlist@${width}`);
    await gotoSearchAndRun(page);
    await bookmarkAllResults(page, JOBS.length);
    await page.evaluate(() => {
      const el = document.querySelector('.job-watchlist');
      if (el) el.scrollIntoView({ block: 'start' });
    });
    await settle(page);
    const collapsed = [
      { label: 'Watchlist heading', selector: '.job-watchlist__header h2', kind: 'text' },
      { label: 'Watchlist count badge text', selector: '.watchlist-count', kind: 'text' },
      { label: 'Watchlist count badge border', selector: '.watchlist-count', kind: 'ui', property: 'border-top' },
      { label: 'Watchlist toggle text (collapsed)', selector: '.job-watchlist__toggle', kind: 'text' },
      { label: 'Watchlist toggle border (collapsed)', selector: '.job-watchlist__toggle', kind: 'ui', property: 'border-top' },
      { label: 'Watchlist toggle focus outline', selector: '.job-watchlist__toggle', kind: 'ui', property: 'outline', focus: true, note: 'focused via keyboard' },
    ];
    await measure(page, { ...metaBase, state: 'collapsed' }, collapsed);

    await page.locator('.job-watchlist__toggle').click();
    await page.waitForFunction(() => document.querySelector('.job-watchlist')?.getAttribute('data-watchlist-expanded') === 'true');
    await page.locator('.watchlist-card').first().waitFor({ state: 'visible', timeout: 10000 });
    await page.evaluate(() => {
      const el = document.querySelector('.job-watchlist');
      if (el) el.scrollIntoView({ block: 'start' });
    });
    await settle(page, 200);
    const expanded = [
      { label: 'Watchlist toggle text (expanded)', selector: '.job-watchlist__toggle', kind: 'text' },
      { label: 'Watchlist toggle border (expanded state)', selector: '.job-watchlist__toggle', kind: 'ui', property: 'border-top' },
      { label: 'Watchlist card title', selector: '.watchlist-card__head h3', kind: 'text' },
      { label: 'Watchlist card company (secondary)', selector: '.watchlist-card__head .company', kind: 'text' },
      { label: 'Watchlist card meta (secondary)', selector: '.watchlist-card .meta', kind: 'text' },
      { label: 'Watchlist card left accent bar', selector: '.watchlist-card', kind: 'ui', property: 'border-left' },
      { label: 'Watchlist card primary action text', selector: '.watchlist-card .job-action--primary', kind: 'text' },
      { label: 'Watchlist card secondary action text', selector: '.watchlist-card .job-action--secondary.letter-btn', kind: 'text' },
      { label: 'Watchlist card remove button text', selector: '.watchlist-card .watchlist-remove', kind: 'text' },
      { label: 'Watchlist card remove button border', selector: '.watchlist-card .watchlist-remove', kind: 'ui', property: 'border-top' },
      { label: 'Watchlist card remove focus outline', selector: '.watchlist-card .watchlist-remove', kind: 'ui', property: 'outline', focus: true, note: 'focused via keyboard' },
      { label: 'Result watchlist toggle (active) text', selector: '.watchlist-toggle.is-active', kind: 'text' },
      { label: 'Result watchlist toggle (active) accent border', selector: '.watchlist-toggle.is-active', kind: 'ui', property: 'border-top', note: 'turquoise accent state indicator' },
    ];
    await measure(page, { ...metaBase, state: 'expanded' }, expanded);
  } finally {
    await context.close();
  }
}

async function contrastProfileMobile(browser, width, height = 844) {
  const context = await newContext(browser, { width, height, auth: userFor() });
  const metaBase = { group: 'profile-mobile', viewport: `${width}x${height}` };
  try {
    const page = await context.newPage();
    await installRoutes(page, `contrast-profile-mobile@${width}`);
    await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
    await page.locator('#dashboard-v2-title').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#dashboard-section-select').waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await settle(page, 200);
    const switcher = [
      { label: 'Switch panel title', selector: '.dashboard-section-switcher__title', kind: 'text' },
      { label: 'Switch current-area line', selector: '.dashboard-section-switcher__current', kind: 'text' },
      { label: 'Switch current-area value', selector: '.dashboard-section-switcher__current-value', kind: 'text' },
      { label: 'Switch current marker glyph', selector: '.dashboard-section-switcher__current-marker', kind: 'text' },
      { label: 'Switch current marker background vs panel', selector: '.dashboard-section-switcher__current-marker', kind: 'ui', property: 'background' },
      { label: 'Switch label', selector: '.dashboard-section-switcher__label', kind: 'text' },
      { label: 'Switch select text', selector: '#dashboard-section-select', kind: 'text' },
      { label: 'Switch select border', selector: '#dashboard-section-select', kind: 'ui', property: 'border-top' },
      { label: 'Switch panel border', selector: '.dashboard-section-switcher', kind: 'ui', property: 'border-top' },
      { label: 'Switch select focus outline', selector: '#dashboard-section-select', kind: 'ui', property: 'outline', focus: true, note: 'focused via keyboard' },
    ];
    await measure(page, { ...metaBase, state: 'switcher' }, switcher);

    await page.getByRole('button', { name: 'Menü öffnen' }).click();
    await page.locator('#mobile-navigation').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 200);
    const drawer = [
      { label: 'Drawer inactive link text', selector: '.mobile-link:not(.nav-link-active):not(.mobile-link--help)', kind: 'text' },
      { label: 'Drawer active link text', selector: '.mobile-link[aria-current="page"]', kind: 'text' },
      { label: 'Drawer active marker glyph', selector: '.mobile-link__active-marker', kind: 'text' },
      { label: 'Drawer active marker background vs link', selector: '.mobile-link__active-marker', kind: 'ui', property: 'background' },
      { label: 'Drawer active link accent bar', selector: '.mobile-link[aria-current="page"]', kind: 'ui', property: 'border-left', note: 'active state indicator' },
      { label: 'Drawer help link text', selector: '.mobile-link--help', kind: 'text' },
    ];
    await measure(page, { ...metaBase, state: 'drawer' }, drawer);
  } finally {
    await context.close();
  }
}

async function contrastProfileDesktop(browser) {
  const context = await newContext(browser, { width: 1440, height: 1000, auth: userFor() });
  const meta = { group: 'profile-desktop', viewport: '1440x1000', state: 'sidebar' };
  try {
    const page = await context.newPage();
    await installRoutes(page, 'contrast-profile-desktop');
    await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' });
    await page.locator('#dashboard-v2-title').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('.dashboard-v2__navigation-card').waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('.aurora-sidebar-active').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    await page.evaluate(() => window.scrollTo(0, 0));
    await settle(page, 250);
    const specs = [
      { label: 'Sidebar heading', selector: '.dashboard-v2__navigation-card h2', kind: 'text' },
      { label: 'Active nav item text', selector: '.ui-dashboard-navigation__button[aria-current="page"]', kind: 'text' },
      { label: 'Active nav marker glyph', selector: '.ui-dashboard-navigation__active-marker', kind: 'text' },
      { label: 'Active nav marker background vs item', selector: '.ui-dashboard-navigation__active-marker', kind: 'ui', property: 'background' },
      { label: 'Active nav item border', selector: '.aurora-sidebar-item.aurora-sidebar-active', kind: 'ui', property: 'border-top' },
      { label: 'Active nav item accent bar (inset shadow)', selector: '.aurora-sidebar-item.aurora-sidebar-active', kind: 'ui', property: 'box-shadow', note: 'first shadow color' },
      { label: 'Active nav item focus outline', selector: '.ui-dashboard-navigation__button[aria-current="page"]', kind: 'ui', property: 'outline', focus: true, note: 'focused via keyboard' },
    ];
    await measure(page, meta, specs);
  } finally {
    await context.close();
  }
}

async function contrastMocefCareer(browser, width, height) {
  const context = await newContext(browser, { width, height, auth: userFor() });
  const metaBase = { group: 'mocef-career', viewport: `${width}x${height}` };
  try {
    const page = await context.newPage();
    await installRoutes(page, `contrast-mocef@${width}`);
    await createDraftAndOpenApplications(page);
    await openMocefWorkspace(page);
    // Select the draft so the primary export button is enabled (not disabled).
    const checkbox = page.locator('.mocef-selection__item input[type="checkbox"]').first();
    if ((await checkbox.count()) > 0 && !(await checkbox.isChecked())) await checkbox.check();
    await page.evaluate(() => {
      const el = document.querySelector('#mocef-workspace');
      if (el) el.scrollIntoView({ block: 'start' });
    });
    await settle(page, 250);

    const mocef = [
      { label: 'MOCEF eyebrow', selector: '.mocef-workspace__eyebrow', kind: 'text' },
      { label: 'MOCEF workspace title', selector: '#mocef-workspace-title', kind: 'text' },
      { label: 'MOCEF workspace subtitle', selector: '.mocef-workspace__heading > p:nth-of-type(2)', kind: 'text' },
      { label: 'MOCEF return button text', selector: '.mocef-workspace__return', kind: 'text' },
      { label: 'MOCEF return button border', selector: '.mocef-workspace__return', kind: 'ui', property: 'border-top' },
      { label: 'MOCEF active tab text', selector: '.mocef-tabs button[aria-selected="true"]', kind: 'text' },
      { label: 'MOCEF active tab indicator', selector: '.mocef-tabs button[aria-selected="true"]', kind: 'ui', property: 'border-bottom', note: 'turquoise accent underline vs panel' },
      { label: 'MOCEF inactive tab text', selector: '.mocef-tabs button:not([aria-selected="true"])', kind: 'text' },
      { label: 'MOCEF privacy hint (callout)', selector: '.mocef-callout', kind: 'text' },
      { label: 'MOCEF selection heading', selector: '.mocef-selection__head strong', kind: 'text' },
      { label: 'MOCEF selected-count text', selector: '.mocef-selection__count', kind: 'text' },
      { label: 'MOCEF selected-count border', selector: '.mocef-selection__count', kind: 'ui', property: 'border-top' },
      { label: 'MOCEF select-all label', selector: '.mocef-selection__all', kind: 'text' },
      { label: 'MOCEF selection item title', selector: '.mocef-selection__title', kind: 'text' },
      { label: 'MOCEF selection item meta', selector: '.mocef-selection__meta', kind: 'text' },
      { label: 'MOCEF scope hint', selector: '.mocef-export__scope-essential', kind: 'text' },
      { label: 'MOCEF default-excluded hint', selector: '.mocef-privacy__default', kind: 'text' },
      { label: 'MOCEF active categories hint', selector: '.mocef-export__active-categories', kind: 'text' },
      { label: 'MOCEF primary export button text', selector: '.mocef-export__action-group--primary .letter-btn', kind: 'text' },
      { label: 'MOCEF primary export button border', selector: '.mocef-export__action-group--primary .letter-btn', kind: 'ui', property: 'border-top' },
      { label: 'MOCEF secondary ghost button text', selector: '.mocef-export__action-group--primary .btn-ghost', kind: 'text' },
      { label: 'MOCEF secondary ghost button border', selector: '.mocef-export__action-group--primary .btn-ghost', kind: 'ui', property: 'border-top' },
      { label: 'MOCEF privacy details summary text', selector: '.mocef-privacy-details > summary', kind: 'text' },
      { label: 'MOCEF privacy details summary focus outline', selector: '.mocef-privacy-details > summary', kind: 'ui', property: 'outline', focus: true, note: 'focused via keyboard' },
    ];
    await measure(page, { ...metaBase, state: 'export' }, mocef);

    await page.locator('.mocef-privacy-details > summary').first().click();
    await page.locator('.mocef-privacy-details__body').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 150);
    const details = [
      { label: 'MOCEF privacy details body text', selector: '.mocef-privacy-details__body p', kind: 'text' },
      { label: 'MOCEF privacy details body hint', selector: '.mocef-privacy-details__body .mocef-hint', kind: 'text' },
    ];
    await measure(page, { ...metaBase, state: 'export-details' }, details);

    // Career dashboard (same authenticated applications screen).
    await page.evaluate(() => {
      const el = document.querySelector('.career-dashboard');
      if (el) el.scrollIntoView({ block: 'start' });
      const section = document.querySelector('.applications-career');
      if (section) section.scrollIntoView({ block: 'start' });
    });
    await settle(page, 250);
    const career = [
      { label: 'Career section position pill text', selector: '.jm-cockpit-section-position', kind: 'text' },
      { label: 'Career dashboard title', selector: '.career-dashboard__head h4', kind: 'text' },
      { label: 'Career dashboard subtitle', selector: '.career-dashboard__head p', kind: 'text' },
      { label: 'Career dashboard scope/time', selector: '.career-dashboard__scope', kind: 'text' },
      { label: 'Career KPI group title', selector: '.jm-cockpit-group-title', kind: 'text' },
      { label: 'Career KPI label', selector: '.career-dashboard__label', kind: 'text' },
      { label: 'Career KPI value', selector: '.career-dashboard__value', kind: 'text' },
      { label: 'Career KPI card scope', selector: '.career-dashboard__card .career-dashboard__scope', kind: 'text' },
      { label: 'Career source badge', selector: '.career-dashboard__source', kind: 'text' },
      { label: 'Career KPI card border', selector: '.career-dashboard__card', kind: 'ui', property: 'border-top', note: 'decorative container border; non-interactive KPI card identified by heading/label text' },
    ];
    await measure(page, { ...metaBase, state: 'career-dashboard' }, career);

    // Career context editor.
    await page.evaluate(() => {
      const el = document.querySelector('#career-context-exchange-title')?.closest('section');
      if (el) el.scrollIntoView({ block: 'start' });
    });
    await settle(page, 250);
    const ctx = [
      { label: 'Career context title', selector: '#career-context-exchange-title', kind: 'text' },
      { label: 'Career context intro', selector: '.career-context-exchange__intro', kind: 'text' },
      { label: 'Career context session note text', selector: '.career-context-exchange__session-note', kind: 'text' },
      { label: 'Career context session note accent bar', selector: '.career-context-exchange__session-note', kind: 'ui', property: 'border-left' },
      { label: 'Career context editor label', selector: '.career-context-exchange__label', kind: 'text' },
      { label: 'Career context textarea text', selector: '#career-context-markdown', kind: 'text' },
      { label: 'Career context textarea border', selector: '#career-context-markdown', kind: 'ui', property: 'border-top' },
      { label: 'Career context textarea focus outline', selector: '#career-context-markdown', kind: 'ui', property: 'outline', focus: true, note: 'focused via keyboard' },
      { label: 'Career context primary export button text', selector: '.career-context-exchange__actions .letter-btn', kind: 'text' },
      { label: 'Career context secondary reset button text', selector: '.career-context-exchange__actions button.btn-ghost:last-of-type', kind: 'text' },
      { label: 'Career context secondary reset border', selector: '.career-context-exchange__actions button.btn-ghost:last-of-type', kind: 'ui', property: 'border-top' },
    ];
    await measure(page, { ...metaBase, state: 'career-context' }, ctx);
  } finally {
    await context.close();
  }
}

async function contrastHelp(browser, width, height, mobile) {
  const context = await newContext(browser, { width, height });
  const metaBase = { group: mobile ? 'help-mobile' : 'help-desktop', viewport: `${width}x${height}` };
  try {
    const page = await context.newPage();
    await installRoutes(page, `contrast-help@${width}`);
    await page.goto(`${BASE}/search`, { waitUntil: 'domcontentloaded' });
    await page.locator('#search-form').waitFor({ state: 'attached', timeout: 30000 });
    if (mobile) {
      await page.getByRole('button', { name: 'Menü öffnen' }).click();
      await page.locator('#mobile-navigation').waitFor({ state: 'visible', timeout: 10000 });
      await page.locator('.mobile-link--help').click();
      await page.locator('#mobile-navigation').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    } else {
      const helpBtn = page.locator('.nav-help').first();
      await helpBtn.waitFor({ state: 'visible', timeout: 10000 });
      await helpBtn.click();
    }
    await page.locator('.help-dialog').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 250);
    const general = [
      { label: 'Help dialog title', selector: '.help-dialog__title', kind: 'text' },
      { label: 'Help dialog intro', selector: '.help-dialog__intro', kind: 'text' },
      { label: 'Help close button glyph', selector: '.help-dialog__close', kind: 'text' },
      { label: 'Help close button focus outline', selector: '.help-dialog__close', kind: 'ui', property: 'outline', focus: true, note: 'focused via keyboard' },
      { label: 'Help general brand line', selector: '.user-help-brand', kind: 'text' },
      { label: 'Help general section title', selector: '.user-help-section-title', kind: 'text' },
      { label: 'Help general step title', selector: '.user-help-step h4', kind: 'text' },
      { label: 'Help general step body', selector: '.user-help-step p', kind: 'text' },
      { label: 'Help general step tag', selector: '.user-help-tag', kind: 'text' },
      { label: 'Help general panel body', selector: '.user-help-panel > p', kind: 'text' },
      { label: 'Help general doc hint', selector: '.user-help-doc__hint', kind: 'text' },
      { label: 'Help general doc title', selector: '.user-help-doc__title', kind: 'text' },
      { label: 'Help general doc badge', selector: '.user-help-doc__badge', kind: 'text' },
      { label: 'Help general doc example note', selector: '.user-help-doc__example-note', kind: 'text' },
      { label: 'Help general important note', selector: '.user-help-important', kind: 'text' },
      { label: 'Help general FAQ summary', selector: '.user-help-faq summary', kind: 'text' },
      { label: 'Help general footer', selector: '.user-help-footer', kind: 'text' },
    ];
    await measure(page, { ...metaBase, state: 'general' }, general);
    await page.keyboard.press('Escape');
    await page.locator('.help-dialog').waitFor({ state: 'hidden', timeout: 5000 });

    await page.fill('#skills', 'React');
    await page.locator('#find-btn').click();
    await page.locator('.results-help-entry__button').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('.results-help-entry__button').click();
    await page.locator('.help-dialog').waitFor({ state: 'visible', timeout: 10000 });
    await settle(page, 250);
    const workflow = [
      { label: 'Workflow help dialog title', selector: '.help-dialog__title', kind: 'text' },
      { label: 'Workflow help dialog intro', selector: '.help-dialog__intro', kind: 'text' },
      { label: 'Workflow help close button glyph', selector: '.help-dialog__close', kind: 'text' },
      { label: 'Workflow help close focus outline', selector: '.help-dialog__close', kind: 'ui', property: 'outline', focus: true, note: 'focused via keyboard' },
      { label: 'Workflow help flow lane title', selector: '.user-help-flow__lane h4', kind: 'text' },
      { label: 'Workflow help flow lane body', selector: '.user-help-flow__lane p', kind: 'text' },
      { label: 'Workflow help flow node text', selector: '.user-help-flow__node', kind: 'text' },
      { label: 'Workflow help flow badge text', selector: '.user-help-flow__badge', kind: 'text' },
      { label: 'Workflow help flow arrow', selector: '.user-help-flow__arrow', kind: 'text' },
      { label: 'Workflow help important note', selector: '.user-help-important', kind: 'text' },
      { label: 'Workflow help section title', selector: '.user-help-section-title', kind: 'text' },
      { label: 'Workflow help footer', selector: '.user-help-footer', kind: 'text' },
    ];
    await measure(page, { ...metaBase, state: 'workflow' }, workflow);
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
    console.log(`worktree verified on ${BASE}: ${WORKTREE_MARKER} served from ${ROOT}`);
    browser = await chromium.launch();

    await contrastWatchlist(browser, 1440, 1000);
    await contrastWatchlist(browser, 390, 844);
    await contrastProfileMobile(browser, 320, 844);
    await contrastProfileMobile(browser, 390, 844);
    await contrastProfileMobile(browser, 430, 844);
    await contrastProfileDesktop(browser);
    await contrastMocefCareer(browser, 1440, 1000);
    await contrastMocefCareer(browser, 390, 844);
    await contrastHelp(browser, 1440, 1000, false);
    await contrastHelp(browser, 390, 844, true);

    if (globalStats.externalRequests.length) {
      throw new Error(`external requests were attempted: ${JSON.stringify(globalStats.externalRequests.slice(0, 10))}`);
    }
    if (globalStats.unknownApi.length) {
      throw new Error(`unhandled /api/** calls: ${JSON.stringify([...new Set(globalStats.unknownApi)])}`);
    }
    if (globalStats.consoleErrors.length || globalStats.pageErrors.length) {
      throw new Error(`console/page errors: console=${JSON.stringify(globalStats.consoleErrors.slice(0, 8))} page=${JSON.stringify(globalStats.pageErrors.slice(0, 8))}`);
    }

    const fails = results.filter((r) => r.status === 'FAIL');
    const missing = results.filter((r) => r.status === 'MISSING' || r.error);
    const passes = results.filter((r) => r.status === 'PASS');
    fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
    fs.writeFileSync(OUT_JSON, `${JSON.stringify({
      task: 'JM-PRODUCT-UX-FINETUNING-01',
      generatedAt: new Date().toISOString(),
      environment: {
        browser: 'Chromium via Playwright (headless)',
        emulation: true,
        safeAreaEnv: '0px in headless Chromium emulation',
        locale: 'de-DE',
        reducedMotion: 'reduce',
        deviceScaleFactor: 1,
        mocks: 'all /api/** mocked, synthetic data, external=0',
      },
      thresholds: { normalText: 4.5, largeText: 3, uiBoundaryIndicatorFocus: 3 },
      summary: {
        total: results.length,
        pass: passes.length,
        fail: fails.length,
        missing: missing.length,
      },
      globalStats: {
        apiCalls: globalStats.apiCalls.length,
        external: globalStats.externalRequests.length,
        consoleErrors: globalStats.consoleErrors.length,
        pageErrors: globalStats.pageErrors.length,
      },
      results,
    }, null, 2)}\n`);
    console.log(`GLOBAL_STATS apiCalls=${globalStats.apiCalls.length} external=${globalStats.externalRequests.length} consoleErrors=${globalStats.consoleErrors.length} pageErrors=${globalStats.pageErrors.length}`);
    console.log(`CONTRAST_SUMMARY total=${results.length} pass=${passes.length} fail=${fails.length} missing=${missing.length}`);
    for (const row of fails) {
      console.log(`FAIL_DETAIL ${row.group} ${row.viewport} ${row.state} | ${row.label} | ${row.ratio} < ${row.threshold} (fg=${row.fg} bg=${row.bg})`);
    }
    for (const row of missing) {
      console.log(`MISSING_DETAIL ${row.group} ${row.viewport} ${row.state} | ${row.label} | ${row.error || row.note || ''}`);
    }
    console.log(`CONTRAST_OK out=${path.relative(ROOT, OUT_JSON)}`);
  } finally {
    if (browser) await browser.close();
    vite.kill('SIGTERM');
  }
}

main().catch((error) => {
  console.error(`CONTRAST_FAILED: ${error?.stack ?? error}`);
  if (globalStats.consoleErrors.length) console.error(`consoleErrors=${JSON.stringify(globalStats.consoleErrors.slice(0, 10))}`);
  if (globalStats.pageErrors.length) console.error(`pageErrors=${JSON.stringify(globalStats.pageErrors.slice(0, 10))}`);
  process.exitCode = 1;
});
