/**
 * JM-MOCEF-FA04 — funktionaler Career-Context-Roundtrip im Browser.
 * Export -> Import -> Validierung -> Vorschau -> Bestätigung -> Übernahme -> erneuter Export.
 * Exit 1 bei jeder verletzten Bedingung.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5174;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'docs/evidence/JM-MOCEF-FA04/roundtrip');
const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
const wait = async () => { for (let i = 0; i < 240; i += 1) { try { if ((await fetch(`${BASE}/tests/e2e/career-roundtrip-harness.html`)).ok) return; } catch { /* not ready */ } await new Promise((r) => setTimeout(r, 250)); } throw new Error('vite timeout'); };

let browser; const failures = [];
try {
  await wait(); browser = await chromium.launch();
  for (const lang of ['de', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 80)));
    await page.goto(`${BASE}/tests/e2e/career-roundtrip-harness.html?lang=${lang}`, { waitUntil: 'load' });
    await page.waitForSelector('textarea', { timeout: 20000 });
    const exported = await page.evaluate(() => window.__career.exported);
    if (!exported.includes('mays.career-context')) failures.push(`${lang}: export missing`);
    await page.fill('#career-context-markdown', exported);
    await page.getByRole('button', { name: /Vorschau erstellen|Create preview/i }).click();
    await page.waitForTimeout(400);
    const previewVisible = await page.locator('h3').filter({ hasText: /Vorschau|Preview/ }).count();
    const applyButton = page.getByRole('button', { name: /Import übernehmen|Apply import/i });
    const disabledBefore = await applyButton.isDisabled().catch(() => null);
    await page.locator('input[type=checkbox]').check().catch(() => undefined);
    await page.waitForTimeout(150);
    await applyButton.click({ timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(400);
    const applied = await page.evaluate(() => { const h = window.__career; return { applied: !!h.applied, reexport: h.exported.includes('mays.career-context') }; });
    if (previewVisible < 1) failures.push(`${lang}: preview not rendered`);
    if (disabledBefore !== true) failures.push(`${lang}: apply not blocked before confirmation`);
    if (!applied.applied) failures.push(`${lang}: import not applied`);
    if (!applied.reexport) failures.push(`${lang}: re-export missing`);
    if (errors.length) failures.push(`${lang}: page errors ${errors.join(' | ')}`);
    console.log(`  ${lang}: preview=${previewVisible} disabledBefore=${disabledBefore} applied=${applied.applied} reexport=${applied.reexport}`);
    await page.screenshot({ path: path.join(OUT, `${lang}.png`) });
    await ctx.close();
  }
} finally { if (browser) await browser.close(); server.kill('SIGTERM'); }

if (failures.length) { console.error('ROUNDTRIP: FAIL'); failures.forEach((f) => console.error(`  - ${f}`)); process.exit(1); }
console.log('ROUNDTRIP: PASS — Export, Import, Vorschau, Bestätigung, Übernahme, erneuter Export (DE/EN)');
