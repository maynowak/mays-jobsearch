/** FA05 combined synthetic session workflow: import → preview → sequential apply → dashboard → context roundtrip → reload. */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';
const ROOT = process.cwd(); const PORT = 5187; const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'docs/evidence/JM-MOCEF-FA05');
const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, BROWSER: 'none' } });
const waitForServer = async () => { for (let i = 0; i < 240; i += 1) { try { if ((await fetch(`${BASE}/tests/e2e/mocef-product-harness.html`)).ok) return; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 250)); } throw new Error('vite timeout'); };
const failures = []; let browser;
try {
  await waitForServer(); browser = await chromium.launch();
  for (const lang of ['de', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1200 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 100)));
    await page.goto(`${BASE}/tests/e2e/mocef-product-harness.html?lang=${lang}`, { waitUntil: 'load' });
    await page.locator('button[aria-controls="mocef-workspace-panel"]').click();
    await page.locator('#mocef-tab-import').click();
    const sample = await page.evaluate(() => window.__mocefSample || '');
    await page.locator('#mocef-panel-import textarea').fill(sample);
    await page.getByRole('button', { name: /Prüfen und Vorschau|Validate and preview/i }).click();
    await page.locator('.mocef-preview').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('button[aria-controls="mocef-workflow-panel"]').click();
    await page.locator('#mocef-workflow-panel').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#mocef-workflow-panel input[type=radio]').nth(1).check();
    const confirmAll = page.locator('#mocef-workflow-panel input[type=checkbox]').first();
    if (await confirmAll.count()) await confirmAll.check();
    await page.locator('#mocef-workflow-panel').getByRole('button', { name: /Workflow starten|Start workflow/i }).click();
    await page.locator('#mocef-workflow-panel').getByRole('button', { name: /Sequenziell ausführen|Run sequentially/i }).click();
    await page.waitForFunction(() => /2\s*\/\s*2/.test(document.querySelector('#mocef-workflow-panel')?.textContent ?? ''), null, { timeout: 20000 });
    const total = await page.locator('.career-dashboard__card .career-dashboard__value').first().innerText();
    if (total.trim() !== '2') failures.push(`${lang}: dashboard total ${JSON.stringify(total)} != 2`);
    if (!(await page.locator('.career-planning').isVisible())) failures.push(`${lang}: planning panel not visible`);
    const exportName = lang === 'de' ? 'Aktuellen Kontext exportieren' : 'Export current context';
    const previewName = lang === 'de' ? 'Vorschau erstellen' : 'Create preview';
    const applyName = lang === 'de' ? 'Import übernehmen' : 'Apply import';
    await page.getByRole('button', { name: exportName }).click();
    const exported = await page.getByLabel(/Markdown-Import|Markdown import/).inputValue();
    if (!exported.includes('fact-1')) failures.push(`${lang}: context export missing fact-1`);
    await page.getByRole('button', { name: previewName }).click();
    await page.getByRole('heading', { name: lang === 'de' ? 'Vorschau' : 'Preview' }).waitFor({ state: 'visible', timeout: 15000 });
    await page.getByRole('checkbox').last().check();
    await page.getByRole('button', { name: applyName }).click();
    await page.waitForTimeout(200);
    await page.reload({ waitUntil: 'load' });
    await page.getByRole('button', { name: exportName }).click();
    const restored = await page.getByLabel(/Markdown-Import|Markdown import/).inputValue();
    if (!restored.includes('fact-1')) failures.push(`${lang}: context reload restore failed`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow !== 0) failures.push(`${lang}: overflow ${overflow}`);
    if (errors.length) failures.push(`${lang}: page errors ${errors.join(' | ')}`);
    await page.screenshot({ path: path.join(OUT, `combined-${lang}-1440.png`), fullPage: false });
    console.log(`  ${lang}: workflow=2/2 dashboard=${total} planning=visible context/reload=${restored.includes('fact-1')} overflow=${overflow}`);
    await ctx.close();
  }
} finally { if (browser) await browser.close(); server.kill('SIGTERM'); }
if (failures.length) { console.error('FA05 COMBINED: FAIL'); failures.forEach((f) => console.error(`  - ${f}`)); process.exit(1); }
console.log('FA05 COMBINED: PASS — import→preview→sequential apply→dashboard→planning→context→export/reload');
