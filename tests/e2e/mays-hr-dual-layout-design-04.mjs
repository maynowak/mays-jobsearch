import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';
import { chromium } from 'playwright';

const port = await new Promise((resolve, reject) => {
  const probe = createServer();
  probe.once('error', reject);
  probe.listen(0, '127.0.0.1', () => {
    const address = probe.address();
    if (!address || typeof address === 'string') {
      probe.close();
      reject(new Error('Could not allocate a local Vite port'));
      return;
    }
    probe.close((error) => error ? reject(error) : resolve(address.port));
  });
});

const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port), '--bypass-lock'], {
  stdio: 'inherit',
  detached: process.platform !== 'win32',
});
const screenshotDir = '/tmp/opencode/mays-hr-dual-layout-design-04/compact';
const widths = [320, 390, 430, 768, 1024, 1280, 1440, 1649, 1650, 1651, 1920];
const evidenceWidths = new Set([1440, 1649, 1650, 1651, 1920]);
const requests = [];
const externalRequests = [];
const consoleErrors = [];
const pageErrors = [];
let browser;

try {
  await mkdir(screenshotDir, { recursive: true });
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      if ((await fetch(baseUrl)).ok) {
        ready = true;
        break;
      }
    } catch {
    }
    await delay(250);
  }
  assert.equal(ready, true, 'Vite development server should become ready');

  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('request', (request) => {
    const requestUrl = new URL(request.url());
    if (requestUrl.pathname.startsWith('/api/')) requests.push(request.url());
    if (['http:', 'https:'].includes(requestUrl.protocol) && requestUrl.origin !== baseUrl) externalRequests.push(request.url());
  });
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, '__hrDualLayoutStorageWrites', { value: [] });
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === window.localStorage) window.__hrDualLayoutStorageWrites.push(key);
      return originalSetItem.call(this, key, value);
    };
  });
  await page.addInitScript(() => localStorage.setItem('mj-demo-mode-open', 'true'));
  await page.goto(`${baseUrl}/profil`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: /Personalwesen \(HR\)/ }).check();
  await page.getByRole('heading', { name: 'Personalwesen (HR)' }).waitFor();
  await page.evaluate(() => { window.__hrDualLayoutStorageWrites.length = 0; });
  const requestsAtHrEntry = [...requests];
  const routeAtHrEntry = page.url();

  const selectModule = async (id, label, width) => {
    if (width <= 767) {
      await page.locator('#hr-dashboard-section-select').selectOption(id);
    } else {
      await page.getByRole('button', { name: label, exact: true }).click();
    }
    await page.waitForFunction((sectionId) => {
      const active = document.querySelector(`[data-hr-module="${sectionId}"]`);
      const placeholder = document.querySelector(`[data-hr-module-placeholder="${sectionId}"]`);
      return Boolean((active && !active.hasAttribute('hidden')) || placeholder);
    }, id);
  };

  const compactRadio = page.getByRole('radio', { name: 'Kompakt', exact: true });
  const wideRadio = page.getByRole('radio', { name: 'Breit', exact: true });
  assert.equal(await page.locator('.hr-workspace-shell').getAttribute('data-hr-layout'), 'compact', 'compact is the local default');
  await compactRadio.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await wideRadio.isChecked(), true, 'layout radios are keyboard operable');
  assert.equal(await page.locator('.hr-workspace-shell').getAttribute('data-hr-layout'), 'wide');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await compactRadio.isChecked(), true, 'keyboard can return to compact layout');

  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    await compactRadio.check();
    await selectModule('overview', 'HR-Übersicht', width);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined))));

    const metrics = await page.evaluate(() => {
      const rect = (selector) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        return { x: box.x, width: box.width };
      };
      const root = document.querySelector('.layout-profile-command');
      const shell = document.querySelector('.hr-workspace-shell');
      const content = document.querySelector('.hr-workspace-shell__module--functional');
      const left = root ? getComputedStyle(root, '::before') : null;
      const right = root ? getComputedStyle(root, '::after') : null;
      const shellStyle = shell ? getComputedStyle(shell) : null;
      const contentStyle = content ? getComputedStyle(content) : null;
      const alpha = contentStyle?.backgroundColor.match(/rgba\([^)]*,\s*([0-9.]+)\s*\)/i)?.[1];
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        shell: rect('.hr-workspace-shell'),
        nav: rect('.hr-workspace-shell__nav-card'),
        main: rect('.hr-workspace-shell__module--functional'),
        variant: shell?.getAttribute('data-hr-layout'),
        faceLeft: left ? { src: left.backgroundImage, z: left.zIndex, pointer: left.pointerEvents } : null,
        faceRight: right ? { src: right.backgroundImage, z: right.zIndex, pointer: right.pointerEvents } : null,
        shellZ: shellStyle?.zIndex,
        moduleAlpha: alpha === undefined ? 1 : Number(alpha),
        moduleBackdrop: contentStyle?.backdropFilter ?? '',
      };
    });

    assert.equal(metrics.overflow, false, `compact layout has no horizontal overflow at ${width}px`);
    assert.equal(metrics.variant, 'compact', `compact variant remains active at ${width}px`);
    assert.equal(metrics.faceLeft?.z, '4', `compact left face stays above mask at ${width}px`);
    assert.equal(metrics.faceRight?.z, '4', `compact right face stays above mask at ${width}px`);
    assert.equal(metrics.faceLeft?.pointer, 'none');
    assert.equal(metrics.faceRight?.pointer, 'none');
    assert.equal(metrics.shellZ, 'auto', `compact mask allows face layers above its white surface at ${width}px`);
    if (width >= 1280) {
      assert.ok(metrics.moduleAlpha > 0.8 && metrics.moduleAlpha < 0.84, `compact content surface is softly translucent at ${width}px`);
      assert.match(metrics.moduleBackdrop, /blur\(14px\)/, `compact right-face overlap is softened at ${width}px`);
    } else {
      assert.equal(metrics.moduleAlpha, 1, `narrow compact forms keep a fully opaque reading surface at ${width}px`);
    }
    if (width >= 768) {
      assert.ok((metrics.nav?.width ?? 0) >= 210, `Career-proportioned compact sidebar at ${width}px`);
      assert.ok((metrics.main?.width ?? 0) >= 360, `compact HR content remains usable at ${width}px`);
    }
    if (evidenceWidths.has(width)) {
      await page.screenshot({ path: join(screenshotDir, `overview-${width}.png`) });
    }

    await selectModule('recruiting', 'Recruiting', width);
    const title = page.getByLabel('Stellentitel', { exact: true });
    await title.fill(`Synthetic compact layout ${width}`);
    assert.equal(await title.inputValue(), `Synthetic compact layout ${width}`, `compact form remains usable at ${width}px`);
    await selectModule('overview', 'HR-Übersicht', width);

    if (evidenceWidths.has(width)) {
      for (const [id, label, name] of [
        ['processManagement', 'Prozessmanagement', 'process'],
        ['dataExchange', 'Datenaustausch', 'data-exchange'],
        ['hrIntelligence', 'HR-Intelligenz', 'requirements'],
      ]) {
        await selectModule(id, label, width);
        const heading = page.locator('#hr-workspace-module-title');
        await heading.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await page.screenshot({ path: join(screenshotDir, `${name}-${width}.png`) });
      }
    }
  }

  await selectModule('processManagement', 'Prozessmanagement', 1920);
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement instanceof HTMLElement
    ? getComputedStyle(document.activeElement).outlineStyle
    : 'none');
  assert.notEqual(focused, 'none', 'visible keyboard focus remains available in compact mode');
  assert.equal(page.url(), routeAtHrEntry, 'compact layout switching preserves the route');
  assert.deepEqual(requests, requestsAtHrEntry, 'layout switching makes no additional API requests');
  assert.deepEqual(externalRequests, [], 'layout switching makes no external requests');
  assert.deepEqual(await page.evaluate(() => window.__hrDualLayoutStorageWrites), [], 'layout choice is in-memory and not persisted');
  assert.deepEqual(consoleErrors, [], 'no browser console errors');
  assert.deepEqual(pageErrors, [], 'no uncaught page errors');
  console.log(`PASS MAYS-HR-DUAL-LAYOUT-DESIGN-04 compact: ${widths.join(', ')}px; Career-proportioned dimensions; soft face overlap; form/keyboard/nav/isolation; screenshots: ${screenshotDir}`);
} finally {
  if (browser) await browser.close();
  if (process.platform === 'win32') server.kill();
  else server.kill('SIGTERM');
}
