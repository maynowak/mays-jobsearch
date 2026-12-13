/**
 * JM-MOCEF-FA02 — Visual Acceptance im echten MOCEF-Workspace.
 *
 * Sequenz laut Owner-Vorgabe:
 *   1. button[aria-controls="mocef-workspace-panel"] öffnen
 *   2. #mocef-tab-import anklicken
 *   3. #mocef-panel-import textarea füllen
 *   4. Vorschau erstellen, .mocef-preview abwarten
 *   5. button[aria-controls="mocef-workflow-panel"] anklicken
 *   6. #mocef-workflow-panel abwarten
 *
 * DE/EN x 1440/768/390. Exit 1 bei jeder verletzten Assertion.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5185;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'docs/evidence/JM-MOCEF-FA02');

const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
  cwd: ROOT, stdio: 'ignore', env: { ...process.env, BROWSER: 'none' },
});

const waitForServer = async () => {
  for (let i = 0; i < 240; i += 1) {
    try { if ((await fetch(`${BASE}/tests/e2e/mocef-workspace-harness.html`)).ok) return; } catch { /* not ready */ }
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
      const ctx = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message.slice(0, 80)));

      await page.goto(`${BASE}/tests/e2e/mocef-workspace-harness.html?lang=${lang}`, { waitUntil: 'load' });

      // 1. Workspace öffnen
      await page.locator('button[aria-controls="mocef-workspace-panel"]').click();
      // 2. Import-Tab
      await page.locator('#mocef-tab-import').click();
      // 3. Textarea füllen
      const sample = await page.evaluate(() => window.__mocefSample || '');
      await page.locator('#mocef-panel-import textarea').fill(sample);
      // 4. Vorschau
      await page.getByRole('button', { name: /Prüfen und Vorschau|Validate and preview/i }).click();
      await page.locator('.mocef-preview').waitFor({ state: 'visible', timeout: 20000 });
      // 5. Workflow öffnen
      await page.locator('button[aria-controls="mocef-workflow-panel"]').click();
      // 6. Panel abwarten
      await page.locator('#mocef-workflow-panel').waitFor({ state: 'visible', timeout: 20000 });
      await page.getByRole('button', { name: /Workflow starten|Start workflow/i }).click({ timeout: 5000 }).catch(() => undefined);
      await page.waitForTimeout(400);

      const facts = await page.evaluate(() => {
        const panel = document.querySelector('#mocef-workflow-panel');
        const text = (panel?.innerText ?? '').replace(/\s+/g, ' ');
        return {
          sampleLength: (window.__mocefSample || '').length,
          items: document.querySelectorAll('.mocef-preview__item').length,
          panelText: text.slice(0, 90),
          hasStart: /Starten|Start/i.test(text),
          appCounter: (text.match(/\d+\s*\/\s*\d+/) ?? [''])[0],
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          lang: localStorage.getItem('mj-lang'),
        };
      });

      if (errors.length) failures.push(`${lang}@${width}: page errors ${errors.join(' | ')}`);
      if (facts.overflowX !== 0) failures.push(`${lang}@${width}: horizontal overflow ${facts.overflowX}`);
      if (facts.items < 2) failures.push(`${lang}@${width}: expected 2 preview items, got ${facts.items}`);
      if (!facts.panelText) failures.push(`${lang}@${width}: workflow panel empty`);

      await page.screenshot({ path: path.join(OUT, `${lang}-${width}.png`) });
      console.log(`  ${lang}@${width}: doc=${facts.sampleLength}B items=${facts.items} overflow=${facts.overflowX} counter=${facts.appCounter || '-'} panel=${JSON.stringify(facts.panelText.slice(0, 48))}`);
      await ctx.close();
    }
  }
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

if (failures.length) {
  console.error('VISUAL ACCEPTANCE: FAIL');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('VISUAL ACCEPTANCE: PASS — 6 Kombinationen (DE/EN x 1440/768/390)');
