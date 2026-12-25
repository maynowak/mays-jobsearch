import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const port = 5187;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port)], {
  stdio: 'ignore',
});
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      await delay(250);
    }
  }
  assert.equal(ready, true, 'Vite development server should become ready');
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const apiRequests = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url());
  });
  await page.addInitScript(() => localStorage.setItem('mj-demo-mode-open', 'true'));
  await page.goto(`${baseUrl}/profil`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: /Personalwesen \(HR\)/ }).check();
  await page.getByRole('heading', { name: 'Personalwesen (HR)' }).waitFor();
  const requestsAtHrEntry = [...apiRequests];

  const widths = [320, 390, 430, 768, 1440];
  const screenshotDir = '/tmp/opencode/jm-hr-workspace-isolation-acceptance-01';
  await mkdir(screenshotDir, { recursive: true });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      careerHidden: document.querySelector('[data-workspace-mode="HR"] > div:first-child')?.hidden,
      careerInert: document.querySelector('[data-workspace-mode="HR"] > div:first-child')?.inert,
      hrVisible: Boolean(document.querySelector('[data-workspace-mode="HR"] > div:last-child')?.getClientRects().length),
    }));
    assert.equal(layout.overflow, false, `no horizontal overflow at ${width}px`);
    assert.equal(layout.careerHidden, true, `Career hidden at ${width}px`);
    assert.equal(layout.careerInert, true, `Career inert at ${width}px`);
    assert.equal(layout.hrVisible, true, `HR visible at ${width}px`);
    await page.screenshot({ path: join(screenshotDir, `hr-${width}.png`), fullPage: true });
  }

  await page.getByRole('button', { name: 'Recruiting' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Recruiting' }).waitFor();
  await page.getByRole('button', { name: 'Zurück zu Karriere' }).focus();
  await page.getByRole('button', { name: 'Zurück zu Karriere' }).click();
  await page.getByRole('radio', { name: /Karriere|Career/ }).waitFor();
  await page.getByRole('radio', { name: /HR/ }).check();
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.getByRole('combobox').selectOption('hrIntelligence');
  await page.getByRole('heading', { name: 'HR-Intelligenz' }).waitFor();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.getByRole('heading', { name: 'HR Intelligence' }).waitFor();
  await page.getByRole('button', { name: 'Return to Career' }).waitFor();
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.getByRole('combobox').selectOption('back-to-career');
  await page.getByRole('radio', { name: /Career/ }).waitFor();
  assert.deepEqual(apiRequests, requestsAtHrEntry, 'workspace switching and language changes make no additional API requests');
  console.log(`PASS HR workspace isolation/browser matrix: ${widths.join(', ')}px; keyboard; DE/EN; no additional API requests`);
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
