/**
 * JM-UX-JOB-DESCRIPTION-COMPLETENESS-01 — acceptance.
 *
 * Serves a ~6000 character job description with sentinel markers and checks
 * that the first, middle and last sections are visible in scored and unscored
 * cards, in grid and list view, at 1440/768/390 px.
 *
 * Usage: node tests/e2e/jm-ux-job-description-01-acceptance.mjs --phase after|before [--base <sha>]
 */
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5189;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const phaseIdx = process.argv.indexOf('--phase');
const PHASE = phaseIdx > -1 ? process.argv[phaseIdx + 1] : 'after';
const baseIdx = process.argv.indexOf('--base');
const BASE_SHA = baseIdx > -1 ? process.argv[baseIdx + 1] : null;
const OUT = path.join(ROOT, 'docs/evidence/JM-UX-JOB-DESCRIPTION-01', PHASE);

const MIDDLE = `${'Mittlerer Abschnitt der Stellenbeschreibung. '.repeat(120)}`;
const TAIL = `${'Abschließender Abschnitt mit Arbeitgeberinformationen. '.repeat(80)}`;
const LONG_HTML = [
  '<h4>Aufgaben</h4>',
  '<p>ANFANG-MARKER Du verantwortest die komponentenbasierte Oberfläche, ',
  'die Barrierefreiheit und die Zusammenarbeit mit Design und Backend.</p>',
  '<ul><li>Entwicklung und Pflege des Design-Systems</li>',
  '<li>Qualitätssicherung, Tests und Reviews</li>',
  '<li>Abstimmung mit Product und Stakeholdern</li></ul>',
  `<h4>Beschreibung</h4><p>${MIDDLE}</p>`,
  '<h4>Anforderungen</h4><p>Mehrjährige Erfahrung mit TypeScript, React und Tests.</p>',
  `<h4>Arbeitgeber</h4><p>${TAIL} ENDE-MARKER</p>`,
].join('');

function makeJob(i) {
  return {
    slug: `job-${i}`,
    title: `Senior Frontend Engineer ${i}`,
    company_name: 'Nordlicht Systems GmbH',
    location: ['Berlin'],
    remote: true,
    tags: ['TypeScript', 'React', 'Barrierefreiheit', 'Design-System', 'Testing', 'GraphQL', 'Node.js', 'CI/CD', 'A11y', 'Storybook', 'Vite', 'Playwright'],
    url: `https://example.invalid/jobs/${i}`,
    created_at: Date.now() - i * 86_400_000,
    source: ['arbeitnow'],
    description: LONG_HTML,
    descriptionPlain: LONG_HTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  };
}
const JOBS = Array.from({ length: 20 }, (_, i) => makeJob(i));
const MATCHES = JOBS.slice(0, 10).map((job, r) => ({
  score: 95 - r * 4,
  why: 'Die Rolle deckt deine Schwerpunkte ab.',
  prepare: 'Bereite zwei Beispiele vor.',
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

const measure = () => {
  const desc = (root) => root?.querySelector('.match-description__body, .remaining-description__body') ?? null;
  const scored = document.querySelector('.match-card');
  const unscored = document.querySelector('.remaining-card');
  const info = (card) => {
    if (!card) return null;
    const d = desc(card);
    const text = (d?.innerText ?? '').replace(/\s+/g, ' ');
    const cs = d ? getComputedStyle(d) : null;
    const details = card.querySelector('details');
    return {
      hasDescription: Boolean(d),
      open: details ? details.hasAttribute('open') : null,
      textLength: text.length,
      hasStart: text.includes('ANFANG-MARKER'),
      hasMiddle: text.includes('Mittlerer Abschnitt'),
      hasEnd: text.includes('ENDE-MARKER'),
      hasRequirements: text.includes('Anforderungen'),
      hasEmployer: text.includes('Arbeitgeber'),
      clamp: cs ? (cs.webkitLineClamp || cs.lineClamp || 'none') : null,
      overflowY: cs ? cs.overflowY : null,
      height: d ? Math.round(d.getBoundingClientRect().height) : 0,
      tags: card.querySelectorAll('.tags .tag').length,
    };
  };
  return {
    scored: info(scored),
    unscored: info(unscored),
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    view: document.querySelector('.match-list')?.className ?? null,
  };
};

async function main() {
  const head = (() => { try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'UNKNOWN'; } })();
  if (PHASE === 'before' && BASE_SHA && !head.startsWith(BASE_SHA)) {
    console.error(`refusing BEFORE from ${head.slice(0, 7)} — expected ${BASE_SHA}`); process.exit(1);
  }
  await mkdir(OUT, { recursive: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, BROWSER: 'none' },
  });
  let browser;
  const rows = [];
  try {
    await waitForServer(`${BASE_URL}/`);
    browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => localStorage.setItem('mj-lang', 'de'));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 100)));
    await page.route('**/api/jobs*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ jobs: JOBS, meta: {} }) }));
    await page.route('**/api/match', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ matches: MATCHES, meta: {} }) }));
    await page.route('**/api/job-details*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ jobs: {} }) }));
    await page.route('**/api/models*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [], current: null }) }));
    await page.route('**/api/model*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: null }) }));

    await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await page.getByRole('link', { name: /^Suche$/ }).first().click().catch(() => {});
    await page.waitForSelector('#search-form', { state: 'attached', timeout: 25_000 });
    await page.fill('#skills', 'React, TypeScript');
    await page.click('#find-btn');
    await page.waitForSelector('#matches', { timeout: 25_000 });
    await page.waitForTimeout(1200);
    if ((await page.locator('.match-card').count()) === 0) {
      await page.locator('button:visible', { hasText: /Mit KI bewerten/ }).first().click({ timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(3500);
    }

    for (const view of ['grid', 'list']) {
      const label = view === 'list' ? 'Liste' : 'Raster';
      await page.getByRole('button', { name: label, exact: true }).first().click().catch(() => {});
      await page.waitForTimeout(600);
      for (const width of [1440, 768, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.waitForTimeout(500);
        const m = await page.evaluate(measure);
        rows.push({ view, width, ...m });
        await page.screenshot({ path: path.join(OUT, `${view}-${width}.png`), fullPage: true });
      }
    }
    if (PHASE === 'after') {
      const problems = [];
      for (const r of rows) {
        for (const kind of ['scored', 'unscored']) {
          const c = r[kind];
          if (!c) { problems.push(`${r.view}@${r.width}: ${kind} card missing`); continue; }
          if (!c.hasDescription) problems.push(`${r.view}@${r.width}: ${kind} has no description`);
          if (c.open !== true) problems.push(`${r.view}@${r.width}: ${kind} details not open`);
          if (c.clamp !== 'none') problems.push(`${r.view}@${r.width}: ${kind} clamped (${c.clamp})`);
          if (!c.hasStart || !c.hasMiddle || !c.hasEnd) problems.push(`${r.view}@${r.width}: ${kind} sections missing`);
          if (r.overflowX !== 0) problems.push(`${r.view}@${r.width}: horizontal overflow ${r.overflowX}`);
        }
      }
      if (problems.length) { console.error('FAIL:'); problems.forEach((p) => console.error('  - ' + p)); process.exit(1); }
    }
    await writeFile(path.join(OUT, 'description.json'), JSON.stringify(rows, null, 2));
    const lines = [
      `# JM-UX-JOB-DESCRIPTION-01 — ${PHASE}`,
      '',
      '| view | width | card | open | textLen | start | middle | end | req | employer | clamp | tags | overflowX |',
      '|---|---:|---|---:|---:|---|---|---|---|---|---:|---:|',
    ];
    for (const r of rows) {
      for (const kind of ['scored', 'unscored']) {
        const c = r[kind];
        if (!c) { lines.push(`| ${r.view} | ${r.width} | ${kind} | – | – | – | – | – | – | – | – | – | ${r.overflowX} |`); continue; }
        lines.push(`| ${r.view} | ${r.width} | ${kind} | ${c.open} | ${c.textLength} | ${c.hasStart} | ${c.hasMiddle} | ${c.hasEnd} | ${c.hasRequirements} | ${c.hasEmployer} | ${c.clamp} | ${c.tags} | ${r.overflowX} |`);
      }
    }
    await writeFile(path.join(OUT, 'description.txt'), `${lines.join('\n')}\n`);
    console.log(lines.join('\n'));
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
