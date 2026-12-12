/**
 * JM-UX-RESULTS-RESTORE-01 / JM-UX-40 — radar label clearance in the real layout.
 *
 * The label rail only renders while the pointer is inside the radar, so this
 * check hovers the rail and measures label geometry against cards, toolbar
 * controls and pagination at the acceptance widths.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5197;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'docs/evidence/JM-UX-RESULTS-RESTORE-01/after');

const WIDTHS = [1920, 1440, 1280, 1100, 1000, 768, 390];

function waitForServer(url, timeoutMs = 60_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch { /* not ready */ }
      if (Date.now() - started > timeoutMs) return reject(new Error('vite timeout'));
      setTimeout(tick, 250);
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
  const labels = [...document.querySelectorAll('.match-radar__label')].map(box).filter(Boolean);
  const cards = [...document.querySelectorAll('.match-card, .remaining-card')].map(box).filter(Boolean);
  const controls = [
    ...document.querySelectorAll('.results-toolbar button, .results-toolbar input, .results-toolbar select, .results-sort select, .results-view-toggle button, .results-pagination button, .results-pagination select'),
  ].map(box).filter(Boolean);
  const header = box(document.querySelector('.results-header'));
  const labelsBox = box(document.querySelector('.match-radar__labels'));
  const cardRightMax = cards.length ? Math.max(...cards.map((c) => c.right)) : 0;

  return {
    labelCount: labels.length,
    labelsBox,
    labelMinLeft: labels.length ? Math.min(...labels.map((l) => l.x)) : null,
    labelMaxRight: labels.length ? Math.max(...labels.map((l) => l.right)) : null,
    cardCount: cards.length,
    cardRightMax,
    header,
    clearance: labels.length ? Math.round(Math.min(...labels.map((l) => l.x)) - cardRightMax) : null,
    overlapsCard: labels.some((l) => cards.some((c) => hits(l, c))),
    overlapsControl: labels.some((l) => controls.some((c) => hits(l, c))),
    overlapsHeader: labels.some((l) => hits(l, header)),
    pageOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
};

async function main() {
  await mkdir(OUT, { recursive: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, BROWSER: 'none' },
  });
  let browser;
  try {
    await waitForServer(`${BASE}/tests/e2e/results-harness.html`);
    browser = await chromium.launch();
    const rows = [];
    for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/tests/e2e/results-harness.html?mode=mixed&view=grid`);
      await page.waitForSelector('#matches');
      await page.waitForTimeout(400);
      const radar = await page.locator('.match-radar').boundingBox();
      if (radar) {
        await page.mouse.move(radar.x + radar.width / 2, radar.y + radar.height / 2);
        await page.waitForTimeout(350);
      }
      const m = await page.evaluate(probe);
      rows.push({ width, radarBox: radar ? { x: Math.round(radar.x), y: Math.round(radar.y), w: Math.round(radar.width), h: Math.round(radar.height) } : null, ...m });
      await page.screenshot({ path: path.join(OUT, `radar-labels-${width}.png`), fullPage: false });
      await ctx.close();
    }
    await writeFile(path.join(OUT, 'radar-labels.json'), JSON.stringify(rows, null, 2));
    const lines = [
      '# JM-UX-RESULTS-RESTORE-01 — radar label clearance (hover)',
      '',
      '| width | labels | labelLeft | cardRight | clearance | card | control | header | overflowX |',
      '|---:|---:|---:|---:|---:|---|---|---|---:|',
    ];
    for (const r of rows) {
      lines.push(`| ${r.width} | ${r.labelCount} | ${r.labelMinLeft ?? '-'} | ${r.cardRightMax} | ${r.clearance ?? '-'} | ${r.overlapsCard} | ${r.overlapsControl} | ${r.overlapsHeader} | ${r.pageOverflowX} |`);
    }
    await writeFile(path.join(OUT, 'radar-labels.txt'), `${lines.join('\n')}\n`);
    console.log(lines.join('\n'));
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
