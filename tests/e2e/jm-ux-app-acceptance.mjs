/**
 * JM-UX-RESULTS-RESTORE-01 — acceptance in the real application shell.
 *
 * Boots the actual Vite app (navbar, left search form, results workspace) and
 * serves synthetic API responses so no external service is contacted. Every
 * request is recorded, which also answers which /api call happens on load.
 *
 * Usage: node tests/e2e/jm-ux-app-acceptance.mjs --phase after|before
 */
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5195;
const BASE = `http://127.0.0.1:${PORT}`;
const phaseIdx = process.argv.indexOf('--phase');
const PHASE = phaseIdx > -1 ? process.argv[phaseIdx + 1] : 'after';
const baseIdx = process.argv.indexOf('--base');
const BASE_SHA = baseIdx > -1 ? process.argv[baseIdx + 1] : null;
const OUT = path.join(ROOT, 'docs/evidence/JM-UX-RESULTS-RESTORE-01/app', PHASE);
const API_LOG = path.join(ROOT, 'docs/evidence/JM-UX-RESULTS-RESTORE-01/app', `${PHASE}-api-requests.json`);

const WIDTHS = [1920, 1440, 1280, 1000, 768, 390];

const TITLES = ['Senior Frontend Engineer (React)', 'Fullstack Entwickler:in TypeScript', 'Platform Engineer Kubernetes', 'Data Engineer (Python / dbt)', 'Produktdesigner:in UX', 'QA Automation Engineer', 'Backend Entwickler:in Node.js', 'Cloud Security Engineer', 'Technical Writer', 'Scrum Master'];
const COMPANIES = ['Nordlicht Systems GmbH', 'Bergmann & Partner Consulting', 'Havelwerk Digital', 'Kranich Analytics AG', 'Spreefeld Robotics'];

function makeJob(i) {
  return {
    slug: `job-${i}`,
    title: `${TITLES[i % TITLES.length]} — Stelle ${i + 1}`,
    company_name: COMPANIES[i % COMPANIES.length],
    location: i % 3 === 0 ? ['Berlin', 'Potsdam'] : ['Berlin'],
    remote: i % 2 === 0,
    tags: ['TypeScript', 'React', 'Remote', `Team-${(i % 4) + 1}`],
    url: `https://example.invalid/jobs/${i}`,
    created_at: Date.now() - i * 86_400_000,
    source: i % 2 === 0 ? ['arbeitnow'] : ['arbeitsagentur'],
    jobTypes: ['Vollzeit'],
    contractType: i % 3 === 0 ? 'Unbefristet' : 'Befristet',
    salary: i % 4 === 0 ? '65.000 – 80.000 €' : undefined,
    description: '<p>Wir suchen Verstärkung für unser Produktteam. Du arbeitest an einer komponentenbasierten Oberfläche und verantwortest Qualität sowie Barrierefreiheit deiner Features.</p>',
    descriptionPlain: 'Wir suchen Verstärkung für unser Produktteam. Du arbeitest an einer komponentenbasierten Oberfläche und verantwortest Qualität sowie Barrierefreiheit deiner Features.',
  };
}

const JOBS = Array.from({ length: 50 }, (_, i) => makeJob(i));
const MATCHES = JOBS.slice(0, 10).map((job, rank) => ({
  score: 96 - rank * 5,
  why: 'Die Rolle deckt deine Schwerpunkte ab: komponentenbasierte Frontend-Entwicklung, TypeScript und enge Zusammenarbeit mit Design. Das Remote-Modell passt zu deinem Suchprofil.',
  prepare: 'Bereite zwei Beispiele vor, in denen du eine komplexe Oberfläche strukturiert hast: Ausgangslage, Entscheidung, Ergebnis. Nenne konkrete Metriken. Frage nach dem Verhältnis von Design-System-Pflege zu Feature-Arbeit und nach der Teststrategie im Team.',
  job,
}));

function waitForServer(url, timeoutMs = 90_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try { if ((await fetch(url)).ok) return resolve(); } catch { /* not ready */ }
      if (Date.now() - started > timeoutMs) return reject(new Error('vite timeout'));
      setTimeout(tick, 300);
    };
    void tick();
  });
}

const probe = () => {
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
  };
  const hits = (a, b) => Boolean(a && b && a.right > b.x && a.x < b.right && a.bottom > b.y && a.y < b.bottom);
  const cards = [...document.querySelectorAll('.match-card, .remaining-card')];
  const cardBoxes = cards.map(box).filter(Boolean);
  const labels = [...document.querySelectorAll('.match-radar__label')].map(box).filter(Boolean);
  const controls = [...document.querySelectorAll('.results-toolbar button, .results-toolbar input, .results-toolbar select, .results-pagination button, .results-pagination select')].map(box).filter(Boolean);
  const rows = new Map();
  for (const c of cardBoxes) rows.set(c.y, (rows.get(c.y) ?? 0) + 1);
  const header = box(document.querySelector('.results-header'));
  const cardRightMax = cardBoxes.length ? Math.max(...cardBoxes.map((c) => c.right)) : 0;
  const first = cards[0];
  return {
    viewport: window.innerWidth,
    section: box(document.querySelector('#matches')),
    toolbar: box(document.querySelector('.results-toolbar')),
    keyword: box(document.querySelector('.results-keyword input')),
    sidebar: box(document.querySelector('.search-sidebar')),
    header,
    cardCount: cards.length,
    scoredCount: document.querySelectorAll('.match-card').length,
    unscoredCount: document.querySelectorAll('.remaining-card').length,
    cardsPerRow: [...rows.values()],
    firstCard: box(cards[0]),
    firstCardBody: box(first?.querySelector('.match-body')),
    cardFields: first ? {
      kind: first.className,
      title: Boolean(first.querySelector('h3, h4')),
      company: Boolean(first.querySelector('.company')),
      meta: Boolean(first.querySelector('.meta')),
      source: Boolean(first.querySelector('.meta .badge, .meta [class*="source"]')),
      date: Boolean(first.querySelector('.match-date')),
      tags: Boolean(first.querySelector('.tags')),
      why: Boolean(first.querySelector('.match-card .why, .match-card [class*="why"]')) || (first.textContent ?? '').includes('Rolle deckt'),
      prepareOpen: (() => { const d = first.querySelector('details.prepare'); return d ? d.hasAttribute('open') : null; })(),
      scorebar: Boolean(first.querySelector('.match-card__scorebar')),
      rank: Boolean(first.querySelector('.match-card__scorebar .rank')),
      actions: first.querySelectorAll('.job-actions > *').length,
    } : null,
    scoredFields: (() => {
      const c = document.querySelector('.match-card');
      if (!c) return null;
      return {
        scorebarHorizontal: (() => { const s = c.querySelector('.match-card__scorebar'); if (!s) return null; const r = s.getBoundingClientRect(); return r.width > r.height * 3; })(),
        scorebarAboveBody: (() => { const s = c.querySelector('.match-card__scorebar'); const b = c.querySelector('.match-title, h3'); if (!s || !b) return null; return s.getBoundingClientRect().bottom <= b.getBoundingClientRect().top + 2; })(),
        prepareOpen: (() => { const d = c.querySelector('details.prepare'); return d ? d.hasAttribute('open') : null; })(),
        why: (c.textContent ?? '').includes('Rolle deckt'),
        title: Boolean(c.querySelector('h3')),
        company: Boolean(c.querySelector('.company')),
        location: Boolean(c.querySelector('.meta')),
        date: Boolean(c.querySelector('.match-date')),
        tags: Boolean(c.querySelector('.tags')),
        actions: c.querySelectorAll('.job-actions > *').length,
      };
    })(),
    labelsVisible: labels.length,
    labelClearance: labels.length ? Math.round(Math.min(...labels.map((l) => l.x)) - cardRightMax) : null,
    labelsOverlapCard: labels.some((l) => cardBoxes.some((c) => hits(l, c))),
    labelsOverlapControl: labels.some((l) => controls.some((c) => hits(l, c))),
    labelsOverlapHeader: labels.some((l) => hits(l, header)),
    pageOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    pageSizeValue: document.querySelector('.results-pagination__size select')?.value ?? null,
  };
};

async function main() {
  const head = (() => {
    try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); }
    catch { return 'UNKNOWN'; }
  })();
  // Review finding M1: --phase only labelled the output folder. A BEFORE run
  // from the wrong commit would silently record AFTER geometry as "before".
  if (PHASE === 'before' && BASE_SHA && !head.startsWith(BASE_SHA)) {
    console.error(`refusing to write BEFORE evidence from ${head.slice(0, 7)} — expected base ${BASE_SHA}`);
    process.exit(1);
  }
  if (PHASE === 'before' && !BASE_SHA) {
    console.warn(`WARNING: --phase before on ${head.slice(0, 7)} without --base. Run it from a checkout of the base commit.`);
  }
  await mkdir(OUT, { recursive: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, BROWSER: 'none' },
  });
  let browser;
  try {
    await waitForServer(`${BASE}/`);
    browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();

    const requests = [];
    page.on('request', (r) => requests.push({ url: r.url(), method: r.method(), resource: r.resourceType() }));

    await page.route('**/api/jobs*', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ jobs: JOBS, meta: { totalScanned: 412, totalFiltered: JOBS.length, city: ['Berlin'], keywords: ['react'] } }),
    }));
    await page.route('**/api/match', (route) => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ matches: MATCHES, meta: { evaluated: MATCHES.length, totalFound: JOBS.length } }),
    }));
    await page.route('**/api/job-details*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ jobs: {} }) }));
    await page.route('**/api/models*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [], current: null }) }));
    await page.route('**/api/model*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: null }) }));

    await page.goto(`${BASE}/`, { waitUntil: 'load' });
    if ((await page.locator('#search-form').count()) === 0) {
      await page.getByRole('link', { name: /^Suche$/ }).first().click().catch(() => {});
    }
    await page.waitForSelector('#search-form', { state: 'attached', timeout: 30_000 });
    await page.waitForTimeout(800);

    const preSearchRequests = [...requests];

    await page.fill('#skills', 'React, TypeScript');
    await page.click('#find-btn');
    await page.waitForSelector('#matches', { timeout: 30_000 });
    await page.waitForTimeout(1500);

    // Scoring is a separate action in the real app: trigger it if offered.
    if ((await page.locator('.match-card').count()) === 0) {
      const scoreBtn = page.locator('button:visible', { hasText: /Mit KI bewerten/ }).first();
      if (await scoreBtn.count()) {
        await scoreBtn.click({ timeout: 10_000 }).catch(() => {});
        await page.waitForTimeout(3500);
      }
    }
    await page.waitForTimeout(800);

    const results = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: width < 900 ? 900 : 1050 });
      await page.waitForTimeout(500);
      // radar hover: the label rail only renders while the pointer is inside
      const radar = await page.locator('.match-radar').boundingBox();
      if (radar) {
        await page.mouse.move(radar.x + radar.width / 2, radar.y + radar.height / 2);
        await page.waitForTimeout(400);
      }
      const m = await page.evaluate(probe);
      results.push({ width, ...m });
      await page.screenshot({ path: path.join(OUT, `app-${width}.png`), fullPage: true });
      await page.mouse.move(5, 5);
      await page.waitForTimeout(200);
    }

    await writeFile(API_LOG, JSON.stringify({ phase: PHASE, preSearch: preSearchRequests, all: requests }, null, 2));
    await writeFile(path.join(OUT, 'app-metrics.json'), JSON.stringify(results, null, 2));

    const lines = [
      `# JM-UX-RESULTS-RESTORE-01 — app acceptance (${PHASE})`,
      '',
      '| width | section | toolbar | keyword | cards | scored | perRow | labelClear | card/ctrl/hdr overlap | overflowX |',
      '|---:|---:|---:|---:|---:|---:|---|---:|---|---|',
    ];
    for (const r of results) {
      lines.push(`| ${r.width} | ${r.section?.w ?? '-'} | ${r.toolbar?.w ?? '-'} | ${r.keyword?.w ?? '-'} | ${r.cardCount} | ${r.scoredCount} | ${(r.cardsPerRow || []).slice(0, 3).join('/')} | ${r.labelClearance ?? '-'} | ${r.labelsOverlapCard}/${r.labelsOverlapControl}/${r.labelsOverlapHeader} | ${r.pageOverflowX} |`);
    }
    await writeFile(path.join(OUT, 'app-metrics.txt'), `${lines.join('\n')}\n`);
    console.log(lines.join('\n'));
    const apiUrls = [...new Set(preSearchRequests.filter((r) => r.url.includes('/api/')).map((r) => `${r.method} ${r.url.replace(BASE, '')}`))];
    console.log('\n/api requests before search:', apiUrls.length ? apiUrls.join(' | ') : 'none');
    console.log("cardFields:", JSON.stringify(results[0]?.cardFields));
    console.log("scoredFields:", JSON.stringify(results[0]?.scoredFields));
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
