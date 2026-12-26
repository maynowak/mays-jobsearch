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
  await page.addInitScript(() => {
    Object.defineProperty(window, '__hrAlphaStorageWrites', { value: [] });
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === window.localStorage) window.__hrAlphaStorageWrites.push(key);
      return originalSetItem.call(this, key, value);
    };
  });
  await page.addInitScript(() => localStorage.setItem('mj-demo-mode-open', 'true'));
  await page.goto(`${baseUrl}/profil`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: /Personalwesen \(HR\)/ }).check();
  await page.getByRole('heading', { name: 'Personalwesen (HR)' }).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-hr-module')), 'overview', 'focus enters the active HR module');
  const requestsAtHrEntry = [...apiRequests];
  const routeAtHrEntry = page.url();
  const storageWritesAtHrEntry = await page.evaluate(() => window.__hrAlphaStorageWrites.length);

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

  const chooseHrModule = async (id, label, width) => {
    if (width < 768) {
      await page.locator('#hr-dashboard-section-select').selectOption(id);
    } else {
      const button = page.getByRole('button', { name: label, exact: true });
      await button.focus();
      await page.keyboard.press('Enter');
    }
  };

  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    if (width < 768) {
      await page.locator('#hr-dashboard-section-select').selectOption('overview');
    } else {
      await page.getByRole('button', { name: 'HR-Übersicht', exact: true }).click();
    }
    const overview = page.locator('[data-hr-module="overview"]');
    await overview.getByRole('heading', { name: 'HR-Übersicht' }).waitFor();
    await overview.getByRole('button', { name: 'Prozessanalyse öffnen' }).click();
    await page.getByRole('heading', { name: 'HR-Prozessintelligenz' }).waitFor();
    await chooseHrModule('recruiting', 'Recruiting', width);
    const recruiting = page.locator('[data-hr-module="recruiting"]');
    await recruiting.getByRole('heading', { name: 'Stellenbeschreibungs-Editor' }).waitFor();
    await recruiting.getByLabel('Stellentitel', { exact: true }).fill('Synthetic Data Analyst');
    await recruiting.locator('[data-hr-job-field="requiredQualifications"] textarea').fill('Python\n5 years experience');
    await chooseHrModule('hrIntelligence', 'HR-Intelligenz', width);
    const requirements = page.locator('[data-hr-module="hrIntelligence"]');
    await requirements.getByRole('heading', { name: 'Anforderungsintelligenz' }).waitFor();
    const requiredInput = requirements.locator('[data-hr-requirement-input="required"] textarea');
    await requiredInput.waitFor();
    await requirements.getByRole('button', { name: 'Anforderungen analysieren' }).click();
    assert.equal(await requirements.getByLabel('Anforderungstext').first().inputValue(), 'Python');
    await assert.equal(await requiredInput.inputValue(), 'Python\n5 years experience');
    await chooseHrModule('processManagement', 'Prozessmanagement', width);
    await page.locator('[data-hr-module="processManagement"]')
      .getByRole('heading', { name: 'HR-Prozessintelligenz' }).waitFor();
    const responsive = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      activeModules: [...document.querySelectorAll('[data-hr-module]')].filter((node) => !node.hidden).length,
    }));
    assert.equal(responsive.overflow, false, `no module overflow at ${width}px`);
    assert.equal(responsive.activeModules, 1, `only one HR module is exposed at ${width}px`);
    await page.screenshot({ path: join(screenshotDir, `process-${width}.png`), fullPage: true });
    await chooseHrModule('recruiting', 'Recruiting', width);
    assert.equal(await page.locator('[data-hr-module="recruiting"]').getByLabel('Stellentitel', { exact: true }).inputValue(), 'Synthetic Data Analyst');
    assert.equal(page.url(), routeAtHrEntry, `HR module navigation leaves Career URL untouched at ${width}px`);
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Zurück zu Karriere' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('radio', { name: /Karriere|Career/ }).waitFor();
  await page.waitForFunction(() => document.activeElement instanceof HTMLInputElement && document.activeElement.value === 'HR');
  await page.getByRole('radio', { name: /HR/ }).check();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-hr-module')), 'recruiting', 're-entry focuses the preserved active HR module');
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.locator('#hr-dashboard-section-select').selectOption('hrIntelligence');
  await page.getByRole('heading', { name: 'Anforderungsintelligenz' }).waitFor();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.getByRole('heading', { name: 'HR Intelligence' }).waitFor();
  await page.getByRole('button', { name: 'Return to Career' }).waitFor();
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.locator('#hr-dashboard-section-select').selectOption('back-to-career');
  await page.getByRole('radio', { name: /Career/ }).waitFor();
  assert.deepEqual(apiRequests, requestsAtHrEntry, 'workspace switching and language changes make no additional API requests');
  const extraStorageWrites = await page.evaluate((start) => window.__hrAlphaStorageWrites.slice(start), storageWritesAtHrEntry);
  assert.equal(extraStorageWrites.every((key) => key === 'mj-lang'), true, 'HR modules introduce no storage keys (existing language preference may update)');
  console.log(`PASS HR workspace isolation/browser matrix: ${widths.join(', ')}px; keyboard; DE/EN; no additional API requests`);
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
