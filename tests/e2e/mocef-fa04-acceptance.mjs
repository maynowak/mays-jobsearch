/**
 * FA04 acceptance: localized career-context exchange, export/import roundtrip,
 * session reload, owner reset and responsive visual checks.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5186;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'docs/evidence/JM-MOCEF-FA04');
const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
  cwd: ROOT, stdio: 'ignore', env: { ...process.env, BROWSER: 'none' },
});
const waitForServer = async () => {
  for (let i = 0; i < 240; i += 1) {
    try { if ((await fetch(`${BASE}/tests/e2e/career-knowledge-harness.html`)).ok) return; } catch { /* not ready */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('vite timeout');
};

const failures = [];
let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  for (const lang of ['de', 'en']) {
    for (const width of [1440, 768, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 1100 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message.slice(0, 100)));
      await page.goto(`${BASE}/tests/e2e/career-knowledge-harness.html?lang=${lang}`, { waitUntil: 'load' });
      const heading = lang === 'de' ? 'Karriere-Kontext austauschen' : 'Exchange career context';
      const exportName = lang === 'de' ? 'Aktuellen Kontext exportieren' : 'Export current context';
      const previewName = lang === 'de' ? 'Vorschau erstellen' : 'Create preview';
      const applyName = lang === 'de' ? 'Import übernehmen' : 'Apply import';
      await page.getByRole('heading', { name: heading }).waitFor({ state: 'visible', timeout: 20000 });

      await page.getByRole('button', { name: exportName }).click();
      const textarea = page.getByLabel(/Markdown-Import|Markdown import/);
      const exported = await textarea.inputValue();
      if (!exported.includes('mays.career-context') || !exported.includes('fact-1')) {
        failures.push(`${lang}@${width}: export missing context/fact-1`);
      }
      await page.getByRole('button', { name: previewName }).click();
      const previewTitle = lang === 'de' ? 'Vorschau' : 'Preview';
      await page.getByRole('heading', { name: previewTitle }).waitFor({ state: 'visible', timeout: 15000 });
      if (!(await page.getByRole('button', { name: applyName }).isDisabled())) failures.push(`${lang}@${width}: apply enabled before confirmation`);
      await page.getByRole('checkbox').check();
      if (await page.getByRole('button', { name: applyName }).isDisabled()) failures.push(`${lang}@${width}: apply disabled after confirmation`);
      await page.getByRole('button', { name: applyName }).click();
      const status = page.getByRole('status').filter({ hasText: /pending_user_review/ });
      await status.waitFor({ state: 'visible', timeout: 15000 });
      if (!/pending_user_review/.test(await status.innerText())) {
        failures.push(`${lang}@${width}: applied status missing pending_user_review`);
      }
      await page.waitForTimeout(150);
      await page.reload({ waitUntil: 'load' });
      await page.getByRole('heading', { name: heading }).waitFor({ state: 'visible', timeout: 20000 });
      await page.getByRole('button', { name: exportName }).click();
      const restored = await page.getByLabel(/Markdown-Import|Markdown import/).inputValue();
      if (!restored.includes('fact-1')) failures.push(`${lang}@${width}: session reload did not restore context`);
      await page.getByRole('button', { name: lang === 'de' ? 'Sitzungskontext löschen' : 'Clear session context' }).click();
      const cleared = await page.evaluate(() => {
        const raw = sessionStorage.getItem('mays.career-context.session.v1');
        return !raw || !raw.includes('fact-1');
      });
      if (!cleared) failures.push(`${lang}@${width}: reset kept the applied context`);
      const metrics = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        buttons: [...document.querySelectorAll('button')].map((b) => b.textContent?.trim()).filter(Boolean).length,
      }));
      if (metrics.overflow !== 0) failures.push(`${lang}@${width}: horizontal overflow ${metrics.overflow}`);
      if (errors.length) failures.push(`${lang}@${width}: page errors ${errors.join(' | ')}`);
      await page.screenshot({ path: path.join(OUT, `${lang}-${width}.png`) });
      console.log(`  ${lang}@${width}: export=${exported.length}B restored=${restored.includes('fact-1')} overflow=${metrics.overflow} buttons=${metrics.buttons}`);
      await ctx.close();
    }
  }
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
if (failures.length) {
  console.error('FA04 ACCEPTANCE: FAIL');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log('FA04 ACCEPTANCE: PASS — DE/EN, 1440/768/390, export/import/reload/reset');
