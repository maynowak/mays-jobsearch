/** One-off layout diagnostics for the results header/toolbar. Read-only. */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5198;
const BASE = `http://127.0.0.1:${PORT}`;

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
  const info = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      sel,
      rect: [Math.round(r.x), Math.round(r.width), Math.round(r.right)],
      display: cs.display,
      gridTemplateColumns: cs.gridTemplateColumns,
      gridColumn: cs.gridColumn,
      flex: cs.flex,
      alignSelf: cs.alignSelf,
      alignItems: cs.alignItems,
      justifyItems: cs.justifyItems,
      margin: cs.margin,
      width: cs.width,
      maxWidth: cs.maxWidth,
      padding: cs.padding,
    };
  };
  const childrenOfResults = [...(document.querySelector('.results')?.children ?? [])].map((el) => ({
    tag: el.tagName.toLowerCase(),
    cls: el.className,
    rect: [Math.round(el.getBoundingClientRect().x), Math.round(el.getBoundingClientRect().width)],
  }));
  return {
    results: info('.results'),
    header: info('.results-header'),
    headerMain: info('.results-header__main'),
    toolbar: info('.results-toolbar'),
    keyword: info('.results-keyword'),
    keywordInput: info('.results-keyword input'),
    radar: info('.match-radar'),
    childrenOfResults,
  };
};

async function main() {
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let browser;
  try {
    await waitForServer(`${BASE}/tests/e2e/results-harness.html`);
    browser = await chromium.launch();
    for (const width of [1920, 1440, 1280, 1000]) {
      const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/tests/e2e/results-harness.html?mode=mixed&view=grid`);
      await page.waitForSelector('#matches');
      await page.waitForTimeout(300);
      const d = await page.evaluate(probe);
      console.log(`\n===== ${width} =====`);
      for (const key of ['results', 'header', 'headerMain', 'toolbar', 'keyword', 'keywordInput', 'radar']) {
        const v = d[key];
        console.log(`${key.padEnd(13)} ${v ? `rect=${JSON.stringify(v.rect)} display=${v.display} cols=${v.gridTemplateColumns} gridCol=${v.gridColumn} flex=${v.flex} alignSelf=${v.alignSelf} width=${v.width} maxW=${v.maxWidth} margin=${v.margin}` : 'none'}`);
      }
      console.log('results children:', JSON.stringify(d.childrenOfResults));
      await ctx.close();
    }
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
