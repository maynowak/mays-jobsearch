/**
 * JM-UX-RESULTS-RESTORE-01 — edge checks.
 *
 * Covers what the main acceptance pass does not: the 1101-1200px radar label
 * range, the English interface, very long job titles and keyboard operation of
 * the results toolbar. Runs against the real Vite app with synthetic data.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5191;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'docs/evidence/JM-UX-RESULTS-RESTORE-01/edge');

const LONG_TITLE = 'Senior Principal Staff Frontend Platform Engineer für Design-Systeme, Barrierefreiheit und Internationalisierung (m/w/d) — Vollzeit, hybrid, Berlin/Potsdam';
const LONG_COMPANY = 'Nordlicht Systems Engineering & Consulting Partnerschaftsgesellschaft mbH';

function makeJob(i) {
  const long = i < 6;
  return {
    slug: `job-${i}`,
    title: long ? `${LONG_TITLE} #${i}` : `Frontend Engineer ${i}`,
    company_name: long ? LONG_COMPANY : `Firma ${i}`,
    location: long ? ['Berlin', 'Potsdam', 'Brandenburg an der Havel'] : ['Berlin'],
    remote: i % 2 === 0,
    tags: ['TypeScript', 'React', 'Barrierefreiheit', 'Design-System', 'Internationalisierung'],
    url: `https://example.invalid/jobs/${i}`,
    created_at: Date.now() - i * 86_400_000,
    source: ['arbeitnow'],
    descriptionPlain: 'Text',
    description: '<p>Text</p>',
  };
}
const JOBS = Array.from({ length: 30 }, (_, i) => makeJob(i));
const MATCHES = JOBS.slice(0, 10).map((job, rank) => ({
  score: 96 - rank * 5,
  why: 'Die Rolle deckt deine Schwerpunkte ab: komponentenbasierte Frontend-Entwicklung, TypeScript und enge Zusammenarbeit mit Design.',
  prepare: 'Bereite zwei Beispiele vor, in denen du eine komplexe Oberfläche strukturiert hast.',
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
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: Math.round(r.x), w: Math.round(r.width), right: Math.round(r.right), y: Math.round(r.y), h: Math.round(r.height), bottom: Math.round(r.bottom) };
  };
  const hits = (a, b) => Boolean(a && b && a.right > b.x && a.x < b.right && a.bottom > b.y && a.y < b.bottom);
  const cards = [...document.querySelectorAll('.match-card, .remaining-card')].map(box).filter(Boolean);
  const labels = [...document.querySelectorAll('.match-radar__label')].map(box).filter(Boolean);
  const controls = [...document.querySelectorAll('.results-toolbar button, .results-toolbar input, .results-toolbar select, .results-pagination button, .results-pagination select')].map(box).filter(Boolean);
  const cardRightMax = cards.length ? Math.max(...cards.map((c) => c.right)) : 0;
  const h3 = document.querySelector('.match-card h3');
  const card = document.querySelector('.match-card');
  return {
    toolbar: box(document.querySelector('.results-toolbar')),
    labels: labels.length,
    labelLeft: labels.length ? Math.min(...labels.map((l) => l.x)) : null,
    labelWidth: labels.length ? Math.max(...labels.map((l) => l.w)) : null,
    clearance: labels.length ? Math.round(Math.min(...labels.map((l) => l.x)) - cardRightMax) : null,
    overlapCard: labels.some((l) => cards.some((c) => hits(l, c))),
    overlapControl: labels.some((l) => controls.some((c) => hits(l, c))),
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    titleClipped: h3 ? h3.scrollHeight - h3.clientHeight > 1 : null,
    titleLines: h3 ? Math.round(h3.getBoundingClientRect().height / parseFloat(getComputedStyle(h3).lineHeight)) : null,
    titleText: h3 ? h3.textContent.trim().slice(0, 60) : null,
    cardOverflowX: card ? card.scrollWidth - card.clientWidth : null,
    lang: document.documentElement.lang || localStorage.getItem('mj-lang'),
    sampleSort: document.querySelector('.results-sort span')?.textContent?.trim() ?? null,
    samplePageSize: document.querySelector('.results-pagination__size option')?.textContent?.trim() ?? null,
    sampleView: document.querySelector('.results-view-toggle button')?.textContent?.trim() ?? null,
    sampleKeywordLabel: document.querySelector('.results-keyword span.visually-hidden')?.textContent?.trim() ?? null,
  };
};

const keyboardProbe = () => {
  const describe = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    return {
      tag: el.tagName.toLowerCase(),
      label: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 40),
      cls: (el.className || '').toString().split(' ')[0],
      outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0,
      shadow: cs.boxShadow !== 'none',
    };
  };
  const input = document.querySelector('.results-keyword input');
  if (!input) return { steps: [] };
  input.focus();
  const steps = [describe(document.activeElement)];
  const order = [];
  for (let i = 0; i < 9; i += 1) {
    const ev = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true });
    document.activeElement.dispatchEvent(ev);
    break; // real Tab is sent by the driver, not synthesised
  }
  return { steps, order };
};

async function main() {
  await mkdir(OUT, { recursive: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, BROWSER: 'none' },
  });
  let browser;
  const rows = [];
  try {
    await waitForServer(`${BASE}/`);
    browser = await chromium.launch();

    for (const lang of ['de', 'en']) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
      await ctx.addInitScript((l) => { localStorage.setItem('mj-lang', l); }, lang);
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log(`[pageerror ${lang}]`, e.message.slice(0, 120)));
      await page.route('**/api/jobs*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ jobs: JOBS, meta: {} }) }));
      await page.route('**/api/match', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ matches: MATCHES, meta: {} }) }));
      await page.route('**/api/job-details*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ jobs: {} }) }));
      await page.route('**/api/models*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [], current: null }) }));
      await page.route('**/api/model*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: null }) }));

      await page.goto(`${BASE}/`, { waitUntil: 'load' });
      for (let i = 0; i < 40 && (await page.locator('#search-form').count()) === 0; i += 1) {
        await page.getByRole('link', { name: lang === 'en' ? /^Search$/ : /^Suche$/ }).first().click().catch(() => {});
        await page.waitForTimeout(250);
      }
      await page.waitForSelector('#search-form', { state: 'attached', timeout: 20_000 });
      await page.fill('#skills', 'React, TypeScript');
      await page.click('#find-btn');
      await page.waitForSelector('#matches', { timeout: 25_000 });
      await page.waitForTimeout(1200);
      if ((await page.locator('.match-card').count()) === 0) {
        await page.locator('button:visible', { hasText: /KI|AI|bewerten|score/i }).first().click({ timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(3000);
      }

      for (const width of [1101, 1150, 1200, 1256, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.waitForTimeout(400);
        const radar = await page.locator('.match-radar').boundingBox();
        if (radar) {
          await page.mouse.move(radar.x + radar.width / 2, radar.y + radar.height / 2);
          await page.waitForTimeout(350);
        }
        const m = await page.evaluate(measure);
        rows.push({ lang, width, ...m });
        await page.screenshot({ path: path.join(OUT, `edge-${lang}-${width}.png`) });
        await page.mouse.move(3, 3);
      }

      // keyboard: real Tab presses from the keyword field
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.locator('.results-keyword input').focus();
      const kb = [];
      for (let i = 0; i < 8; i += 1) {
        kb.push(await page.evaluate(() => {
          const el = document.activeElement;
          const cs = getComputedStyle(el);
          return {
            tag: el.tagName.toLowerCase(),
            label: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 34),
            outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0,
            shadow: cs.boxShadow !== 'none',
          };
        }));
        await page.keyboard.press('Tab');
        await page.waitForTimeout(120);
      }
      rows.push({ lang, width: 'keyboard', keyboard: kb, ...(await page.evaluate(measure)) });
      await ctx.close();
    }

    await writeFile(path.join(OUT, 'edge.json'), JSON.stringify(rows, null, 2));
    const lines = [
      '# JM-UX-RESULTS-RESTORE-01 — edge checks',
      '',
      '| lang | width | toolbar | labels | labelW | clearance | card/ctrl overlap | overflowX | titleClipped | lang tag |',
      '|---|---:|---:|---:|---:|---:|---|---:|---|---|',
    ];
    for (const r of rows.filter((x) => x.width !== 'keyboard')) {
      lines.push(`| ${r.lang} | ${r.width} | ${r.toolbar?.w ?? '-'} | ${r.labels} | ${r.labelWidth ?? '-'} | ${r.clearance ?? '-'} | ${r.overlapCard}/${r.overlapControl} | ${r.overflowX} | ${r.titleClipped} | ${r.lang} |`);
    }
    await writeFile(path.join(OUT, 'edge.txt'), `${lines.join('\n')}\n`);
    console.log(lines.join('\n'));
    const kb = rows.filter((r) => r.width === 'keyboard');
    for (const r of kb) console.log(`\nkeyboard (${r.lang}):`, JSON.stringify(r.keyboard));
    const s = rows.find((r) => r.width === 1440 && r.lang === 'en');
    console.log('\nEN samples:', JSON.stringify({ sort: s?.sampleSort, pageSize: s?.samplePageSize, view: s?.sampleView }));
    const d = rows.find((r) => r.width === 1440 && r.lang === 'de');
    console.log('DE samples:', JSON.stringify({ sort: d?.sampleSort, pageSize: d?.samplePageSize, view: d?.sampleView }));
    console.log('title:', JSON.stringify({ clipped: d?.titleClipped, lines: d?.titleLines, text: d?.titleText }));
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
