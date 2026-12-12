/**
 * JM-UX-RESULTS-RESTORE-01 — deterministic layout measurement.
 *
 * Boots the Vite dev server, renders the isolated Results harness with
 * synthetic data at the six acceptance widths and records geometry plus
 * screenshots. Read-only towards the product code.
 *
 * Usage: node tests/e2e/jm-ux-results-restore-01-measure.mjs --phase before|after
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5199;
const BASE = `http://127.0.0.1:${PORT}`;
const phaseArg = process.argv.indexOf('--phase');
const PHASE = phaseArg > -1 ? process.argv[phaseArg + 1] : 'before';
const OUT = path.join(ROOT, 'docs/evidence/JM-UX-RESULTS-RESTORE-01', PHASE);

const WIDTHS = [1920, 1440, 1280, 1000, 768, 390];
const SCENARIOS = [
  { id: 'grid-mixed', mode: 'mixed', view: 'grid', shot: true },
  { id: 'grid-found-only', mode: 'found-only', view: 'grid', shot: true },
  { id: 'list-mixed', mode: 'mixed', view: 'list', shot: true },
  { id: 'grid-scored-only', mode: 'scored-only', view: 'grid', shot: false },
  { id: 'grid-empty', mode: 'empty', view: 'grid', shot: false },
];

function waitForServer(url, timeoutMs = 60_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch {
        /* not ready yet */
      }
      if (Date.now() - started > timeoutMs) return reject(new Error('vite did not start'));
      setTimeout(tick, 250);
    };
    void tick();
  });
}

const measure = () => {
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.width),
      h: Math.round(r.height),
      right: Math.round(r.right),
    };
  };
  const text = (sel) => document.querySelector(sel)?.textContent?.trim() ?? null;
  const section = document.querySelector('#matches');
  const header = document.querySelector('.results-header');
  const toolbar = document.querySelector('.results-toolbar');
  const keywordInput = document.querySelector('.results-keyword input');
  const list = document.querySelector('.match-list');
  const cards = [...document.querySelectorAll('.match-card, .remaining-card')];
  const firstCard = cards[0] ?? null;
  const body = firstCard?.querySelector('.match-body');
  const scorebar = document.querySelector('.match-card__scorebar');
  const rank = document.querySelector('.match-card__scorebar .rank, .match-card .rank');
  const score = document.querySelector('.match-card__scorebar .score, .match-card .score');
  const radar = document.querySelector('.match-radar');
  const radarLabels = document.querySelector('.match-radar__labels');
  const prepare = document.querySelector('.match-card .prepare');
  const pagination = document.querySelector('.results-pagination');
  const container = document.querySelector('.container.layout-search');

  const rows = new Map();
  for (const card of cards) {
    const top = Math.round(card.getBoundingClientRect().top);
    rows.set(top, (rows.get(top) ?? 0) + 1);
  }
  const perRow = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, n]) => n);
  const heights = cards.map((c) => Math.round(c.getBoundingClientRect().height));

  const labelsRect = radarLabels ? radarLabels.getBoundingClientRect() : null;
  const visibleLabels = labelsRect && labelsRect.width > 0 && labelsRect.height > 0
    && getComputedStyle(radarLabels).display !== 'none';
  const cardRightMax = cards.length
    ? Math.max(...cards.map((c) => c.getBoundingClientRect().right))
    : 0;
  const labelOverlap = visibleLabels
    ? cards.some((c) => {
        const r = c.getBoundingClientRect();
        return r.right > labelsRect.left && r.left < labelsRect.right
          && r.bottom > labelsRect.top && r.top < labelsRect.bottom;
      })
    : false;

  const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  const cardOverflow = cards.filter((c) => c.scrollWidth - c.clientWidth > 1).length;

  return {
    viewport: { w: window.innerWidth, h: window.innerHeight },
    container: rect(container),
    section: rect(section),
    header: rect(header),
    toolbar: rect(toolbar),
    keywordInput: rect(keywordInput),
    list: rect(list),
    pagination: rect(pagination),
    cardCount: cards.length,
    firstCard: rect(firstCard),
    firstCardBody: rect(body),
    scorebar: rect(scorebar),
    rank: rect(rank),
    score: rect(score),
    cardsPerRow: perRow,
    cardHeights: { min: Math.min(...heights), max: Math.max(...heights) },
    radar: rect(radar),
    radarLabels: visibleLabels ? rect(radarLabels) : null,
    radarLabelOverlap: labelOverlap,
    cardGutter: visibleLabels ? Math.round(labelsRect.left - cardRightMax) : null,
    pageOverflowX: overflowX,
    cardsWithHorizontalOverflow: cardOverflow,
    prepareIsDetails: prepare ? prepare.tagName.toLowerCase() === 'details' : null,
    prepareOpen: prepare && prepare.tagName.toLowerCase() === 'details'
      ? prepare.hasAttribute('open')
      : null,
    prepareTextLength: prepare ? (prepare.textContent ?? '').trim().length : 0,
    toolbarText: (toolbar?.textContent ?? '').trim().slice(0, 80),
    resultsCountText: text('.results-count'),
    viewMode: list?.className ?? null,
  };
};

async function main() {
  await mkdir(OUT, { recursive: true });
  const viteBin = path.join(ROOT, 'node_modules/vite/bin/vite.js');
  if (!existsSync(viteBin)) throw new Error(`vite not found at ${viteBin}`);

  const server = spawn(process.execPath, [viteBin, '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, BROWSER: 'none' },
  });
  const serverLog = [];
  server.stdout.on('data', (d) => serverLog.push(d.toString()));
  server.stderr.on('data', (d) => serverLog.push(d.toString()));

  let browser;
  try {
    await waitForServer(`${BASE}/tests/e2e/results-harness.html`);
    browser = await chromium.launch();
    const results = [];
    for (const width of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height: width < 900 ? 900 : 1100 },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      for (const scenario of SCENARIOS) {
        const url = `${BASE}/tests/e2e/results-harness.html?mode=${scenario.mode}&view=${scenario.view}`;
        await page.goto(url, { waitUntil: 'load' });
        await page.waitForSelector('#matches', { state: 'attached', timeout: 15_000 });
        await page.waitForTimeout(450);
        const metrics = await page.evaluate(measure);
        results.push({ width, scenario: scenario.id, ...metrics });
        if (scenario.shot) {
          await page.screenshot({
            path: path.join(OUT, `${scenario.id}-${width}.png`),
            fullPage: true,
          });
        }
      }
      await context.close();
    }
    await writeFile(path.join(OUT, 'metrics.json'), JSON.stringify(results, null, 2));

    const lines = [
      `# JM-UX-RESULTS-RESTORE-01 — ${PHASE} metrics`,
      '',
      '| width | scenario | section | toolbar | keyword | card | body | cards/row | gutter | overflowX | radarOverlap |',
      '|---:|---|---:|---:|---:|---:|---:|---|---:|---:|---|',
    ];
    for (const r of results) {
      lines.push(
        `| ${r.width} | ${r.scenario} | ${r.section?.w ?? '-'} | ${r.toolbar?.w ?? '-'} | `
        + `${r.keywordInput?.w ?? '-'} | ${r.firstCard?.w ?? '-'} | ${r.firstCardBody?.w ?? '-'} | `
        + `${r.cardsPerRow.slice(0, 4).join('/')} | ${r.cardGutter ?? '-'} | `
        + `${r.pageOverflowX} | ${r.radarLabelOverlap} |`,
      );
    }
    await writeFile(path.join(OUT, 'metrics.txt'), `${lines.join('\n')}\n`);
    console.log(lines.join('\n'));
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
    if (serverLog.join('').includes('Error')) {
      console.error('--- vite log (tail) ---');
      console.error(serverLog.join('').slice(-1500));
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
