/**
 * T05 — kombinierter MOCEF-Roundtrip über ein gemeinsames Session-Repository.
 * Workspace (Import + Apply) -> Dashboard -> Career Context -> Reload.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5170;
const BASE = `http://127.0.0.1:${PORT}`;
const KEY = 'mays.career-context.session.v1:harness';
const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
const wait = async () => { for (let i = 0; i < 240; i += 1) { try { if ((await fetch(`${BASE}/tests/e2e/mocef-combined-harness.html`)).ok) return; } catch { /* */ } await new Promise((r) => setTimeout(r, 250)); } throw new Error('vite timeout'); };

const failures = [];
const check = (ok, msg) => { if (!ok) failures.push(msg); };
let browser;
try {
  await wait(); browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1200 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 100)));
  await page.goto(`${BASE}/tests/e2e/mocef-combined-harness.html?lang=de`, { waitUntil: 'load' });
  await page.waitForSelector('#combined-workspace', { timeout: 20000 });

  // 1) Workspace: Import + Vorschau + Apply
  await page.locator('button[aria-controls="mocef-workspace-panel"]').click();
  await page.locator('#mocef-tab-import').click();
  const sample = await page.evaluate(() => window.__fa05.sample);
  await page.locator('#mocef-panel-import textarea').fill(sample);
  await page.getByRole('button', { name: /Prüfen und Vorschau/i }).click();
  await page.locator('.mocef-preview').waitFor({ state: 'visible', timeout: 20000 });
  const confirmBox = page.locator('.mocef-confirm input[type=checkbox]');
  if (await confirmBox.count()) await confirmBox.check();
  const applyBtn = page.getByRole('button', { name: /Bestätigten Import anwenden|Geprüfte Änderungen übernehmen/i });
  check(await applyBtn.isEnabled().catch(() => false), 'apply button not enabled after confirmation');
  await applyBtn.click();
  await page.waitForTimeout(1200);

  // 2) Dashboard reflects the imported applications
  const metricValues = await page.locator('#combined-dashboard .career-dashboard__value').allTextContents();
  const labels = await page.locator('#combined-dashboard .career-dashboard__label').allTextContents();
  const totalIndex = labels.findIndex((label) => /Bewerbungen|Applications/i.test(label));
  check(totalIndex >= 0, 'dashboard has no applications metric');
  check(metricValues[totalIndex]?.trim() === '2', `dashboard applications metric is ${JSON.stringify(metricValues[totalIndex])}, expected "2" (values: ${metricValues.slice(0, 5).join(',')})`);
  const counts = metricValues.map((value) => Number(value.trim()));

  // 3) Career context session exists
  const stored = await page.evaluate((k) => sessionStorage.getItem(k), KEY);
  check(Boolean(stored), 'career context session was not written');

  // 4) Reload restores the context
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#combined-context', { timeout: 20000 });
  const storedAfter = await page.evaluate((k) => sessionStorage.getItem(k), KEY);
  check(Boolean(storedAfter), 'career context session missing after reload');

  // 5) Reset clears it
  await page.locator('#combined-reset-context').click();
  await page.waitForTimeout(200);
  const afterReset = await page.evaluate((k) => sessionStorage.getItem(k), KEY);
  const factsAfterReset = afterReset ? (JSON.parse(afterReset).facts ?? []).length : 0;
  check(factsAfterReset === 0, 'reset did not clear the context facts');

  check(errors.length === 0, `page errors: ${errors.join(' | ')}`);
  await page.screenshot({ path: path.join(ROOT, 'docs/evidence/JM-MOCEF-FA05/combined.png') });
  console.log(`  dashboard totals=${counts.slice(0, 6).join(',')} session=${Boolean(stored)} reload=${Boolean(storedAfter)} resetFacts=${factsAfterReset}`);
  await ctx.close();
} finally { if (browser) await browser.close(); server.kill('SIGTERM'); }

if (failures.length) { console.error('COMBINED: FAIL'); failures.forEach((f) => console.error(`  - ${f}`)); process.exit(1); }
console.log('COMBINED: PASS — Workspace -> Apply -> Dashboard -> Context -> Reload -> Reset');
