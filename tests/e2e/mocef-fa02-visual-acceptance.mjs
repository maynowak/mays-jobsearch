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
      // Warten, bis die Engine steht und der Startknopf gerendert ist.
      await page.getByRole('button', { name: /Workflow starten|Start workflow/i }).waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(200);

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
}

// --- Funktionaler Durchlauf beider Modi (DE und EN, 1440 px) ---
const functional = [];
const functionalBrowser = await chromium.launch();
try {
  for (const lang of ['de', 'en']) {
    for (const mode of ['stepwise', 'sequential']) {
      const ctx = await functionalBrowser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/tests/e2e/mocef-workspace-harness.html?lang=${lang}`, { waitUntil: 'load' });
      await page.locator('button[aria-controls="mocef-workspace-panel"]').click();
      await page.locator('#mocef-tab-import').click();
      const sample = await page.evaluate(() => window.__mocefSample || '');
      await page.locator('#mocef-panel-import textarea').fill(sample);
      await page.getByRole('button', { name: /Prüfen und Vorschau|Validate and preview/i }).click();
      await page.locator('.mocef-preview').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('button[aria-controls="mocef-workflow-panel"]').click();
      await page.locator('#mocef-workflow-panel').waitFor({ state: 'visible', timeout: 20000 });

      const radios = page.locator('#mocef-workflow-panel input[type=radio]');
      if (mode === 'sequential') await radios.nth(1).check();
      else await radios.nth(0).check();

      if (mode === 'sequential') {
        const confirmAll = page.locator('#mocef-workflow-panel input[type=checkbox]').first();
        if (await confirmAll.count()) await confirmAll.check();
      }

      await page.getByRole('button', { name: /Workflow starten|Start workflow/i }).click();
      await page.waitForTimeout(300);

      if (mode === 'stepwise') {
        for (let i = 0; i < 2; i += 1) {
          await page.getByRole('button', { name: /Bestehendes Formular öffnen|Open existing form/i }).click();
          const field = page.getByLabel(/Stellenbeschreibung|Job description/i);
          await field.fill(`Durchlauf ${i + 1}: vollständige Beschreibung für den Abnahmetest.`);
          const draftBtn = page.getByRole('button', { name: /Entwurf|Draft/i }).first();
          if (await draftBtn.count()) await draftBtn.click();
          else {
            const labels = await page.evaluate(() => [...document.querySelectorAll('.mocef-workflow__form button')].map((b) => b.textContent.trim()));
            failures.push(`${lang}/${mode}: no draft button, found ${JSON.stringify(labels)}`);
            break;
          }
          await page.waitForTimeout(400);
        }
      } else {
        await page.getByRole('button', { name: /Sequenziell ausführen|Run sequentially/i }).click();
        await page.waitForTimeout(800);
      }

      const counter = await page.evaluate(() => {
        const text = document.querySelector('#mocef-workflow-panel')?.innerText ?? '';
        return (text.match(/(\d+)\s*\/\s*(\d+)/) ?? []).slice(0, 3).join('/');
      });
      const done = /2\s*\/\s*2/.test(counter) || counter.includes('2/2');
      functional.push(`${lang}/${mode}: ${counter || 'kein Zähler'}${done ? ' OK' : ' UNVOLLSTÄNDIG'}`);
      if (!done) failures.push(`${lang}/${mode}: workflow did not complete (${counter})`);
      await page.screenshot({ path: path.join(OUT, `functional-${lang}-${mode}.png`) });
      await ctx.close();
    }
  }
} finally {
  await functionalBrowser.close();
}

server.kill('SIGTERM');

if (failures.length) {
  console.error('VISUAL ACCEPTANCE: FAIL');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('VISUAL ACCEPTANCE: PASS — 6 Layout-Kombinationen (DE/EN x 1440/768/390)');
for (const f of functional) console.log(`  funktional ${f}`);
