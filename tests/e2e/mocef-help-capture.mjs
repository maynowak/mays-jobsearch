/**
 * JM-MOCEF-ROADMAP-UPDATE-01 — reproduzierbare visuelle Evidenz.
 * Rendert den MOCEF-Hilfedialog über das Harness in DE/EN bei 1440/768/390.
 * Usage: node tests/e2e/mocef-help-capture.mjs
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5187;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'docs/evidence/JM-MOCEF-ROADMAP-UPDATE-01');

const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
  cwd: ROOT, stdio: 'ignore', env: { ...process.env, BROWSER: 'none' },
});
const wait = async () => {
  for (let i = 0; i < 240; i += 1) {
    try { if ((await fetch(`${BASE}/tests/e2e/mocef-help-harness.html`)).ok) return; } catch { /* not ready */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('vite timeout');
};

let browser;
try {
  await wait();
  browser = await chromium.launch();
  for (const lang of ['de', 'en']) {
    for (const width of [1440, 768, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/tests/e2e/mocef-help-harness.html?lang=${lang}`, { waitUntil: 'load' });
      await page.waitForSelector('.mocef-help-dialog', { timeout: 20_000 });
      await page.waitForTimeout(400);
      const result = await page.evaluate(() => {
        const img = document.querySelector('.mocef-help-dialog__figure img');
        return {
          labels: [...document.querySelectorAll('.mocef-help-dialog__note-label')].map((e) => e.textContent.trim()),
          items: document.querySelectorAll('.mocef-help-dialog__roadmap li').length,
          groups: document.querySelectorAll('.mocef-help-dialog__roadmap[role="group"][aria-labelledby]').length,
          image: img ? img.complete && img.naturalWidth > 0 : false,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      await page.screenshot({ path: path.join(OUT, `${lang}-${width}.png`) });
      console.log(`${lang}@${width}: labels=${result.labels.join('|')} items=${result.items} groups=${result.groups} image=${result.image} overflow=${result.overflow}`);
      await ctx.close();
    }
  }
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
