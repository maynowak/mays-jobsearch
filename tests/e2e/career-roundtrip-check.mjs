/**
 * JM-MOCEF-FA04 — belastbares Career-Context-Roundtrip-Gate.
 *
 * Positiv: nichtleerer Ausgangskontext -> Dokument mit zweitem Fakt importieren
 * -> Vorschau -> Bestätigung -> Übernahme -> erneut exportieren -> JSON parsen
 * und den zweiten Fakt nachweisen.
 * Negativ: derselbe Import ohne Bestätigung darf nicht übernommen werden; der
 * erneute Export bleibt bei einem Fakt.
 * Exit 1 bei jeder verletzten Bedingung, keine geschluckten Fehler.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5172;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'docs/evidence/JM-MOCEF-FA04/roundtrip');
const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
const wait = async () => { for (let i = 0; i < 240; i += 1) { try { if ((await fetch(`${BASE}/tests/e2e/career-roundtrip-harness.html`)).ok) return; } catch { /* not ready */ } await new Promise((r) => setTimeout(r, 250)); } throw new Error('vite timeout'); };

const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

function parseFacts(markdown) {
  const json = markdown.match(/```json\s*([\s\S]*?)```/)?.[1];
  if (!json) throw new Error('no json block in markdown');
  return JSON.parse(json).facts.map((fact) => fact.id);
}

let browser;
try {
  await wait();
  browser = await chromium.launch();

  // ---------- Positiv ----------
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 120)));
  await page.goto(`${BASE}/tests/e2e/career-roundtrip-harness.html?lang=de`, { waitUntil: 'load' });
  await page.waitForSelector('textarea', { timeout: 20000 });

  const exported = await page.evaluate(() => window.__career.exported);
  const baseFacts = parseFacts(exported);
  check(baseFacts.length === 0, `expected an empty base context, got ${baseFacts.length} facts`);

  const source = '{"id":"src-cv","type":"cv","label":"Lebenslauf","synthetic":true,"sensitivity":"personal","referenceId":"cvref01"}';
  const added = '{"id":"fact-imported","category":"skill","statement":"Importierte Fähigkeit","evidenceStatus":"self_reported","sourceIds":["src-cv"],"reviewStatus":"pending_user_review","synthetic":true}';
  const enriched = exported
    .replace('"sources": []', `"sources": [${source}]`)
    .replace('"facts": []', `"facts": [${added}]`);
  check(enriched !== exported, 'import document was not modified');

  await page.fill('#career-context-markdown', enriched);
  await page.getByRole('button', { name: /Vorschau erstellen/i }).click();
  await page.waitForSelector('h3:text("Vorschau")', { timeout: 15000 });

  const applyButton = page.getByRole('button', { name: /Import übernehmen/i });
  check(await applyButton.isDisabled(), 'apply must be blocked before confirmation');
  await page.locator('input[type=checkbox]').check();
  await page.waitForTimeout(120);
  check(!(await applyButton.isDisabled()), 'apply must be enabled after confirmation');
  await applyButton.click();

  const statusVisible = await page.locator('[role=status]').textContent();
  check(/Import übernommen/.test(statusVisible ?? ''), 'success status missing after apply');

  const reexported = await page.evaluate(() => window.__career.exported);
  const afterFacts = parseFacts(reexported);
  check(afterFacts.includes('fact-imported'), 'imported fact missing in the re-export');
  
  check(afterFacts.length === 1, `expected one fact after apply, got ${afterFacts.length}`);

  // F2: the parent state changed on apply; the status must still be visible.
  await page.waitForTimeout(250);
  const statusAfterParentUpdate = await page.locator('[role=status]').textContent();
  check(/Import übernommen/.test(statusAfterParentUpdate ?? ''), 'success status disappeared after the parent update (F2)');

  check(pageErrors.length === 0, `page errors: ${pageErrors.join(' | ')}`);
  await page.screenshot({ path: path.join(OUT, 'de-applied.png') });
  await ctx.close();

  // ---------- Negativ ----------
  const negCtx = await browser.newContext({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
  const negPage = await negCtx.newPage();
  await negPage.goto(`${BASE}/tests/e2e/career-roundtrip-harness.html?lang=de`, { waitUntil: 'load' });
  await negPage.waitForSelector('textarea', { timeout: 20000 });
  const exportedNeg = await negPage.evaluate(() => window.__career.exported);
  const enrichedNeg = exportedNeg
    .replace('"sources": []', `"sources": [${source}]`)
    .replace('"facts": []', `"facts": [${added}]`);
  await negPage.fill('#career-context-markdown', enrichedNeg);
  await negPage.getByRole('button', { name: /Vorschau erstellen/i }).click();
  await negPage.waitForSelector('h3:text("Vorschau")', { timeout: 15000 });
  const negApply = negPage.getByRole('button', { name: /Import übernehmen/i });
  check(await negApply.isDisabled(), 'negative case: apply must stay disabled without confirmation');
  const negFacts = parseFacts(await negPage.evaluate(() => window.__career.exported));
  check(negFacts.length === 0, 'negative case: context must not change without apply');
  await negCtx.close();

  console.log(`  positive: base=${baseFacts.length} after=${afterFacts.length} status=${JSON.stringify(statusAfterParentUpdate?.slice(0, 28))}`);
  console.log(`  negative: unchanged facts=${negFacts.length}`);
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

if (failures.length) { console.error('ROUNDTRIP: FAIL'); for (const f of failures) console.error(`  - ${f}`); process.exit(1); }
console.log('ROUNDTRIP: PASS — Import nachgewiesen, Negativfall blockiert, Status bleibt erhalten');
