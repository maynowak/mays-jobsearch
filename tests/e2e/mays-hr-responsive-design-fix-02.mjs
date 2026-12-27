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
const screenshotDir = '/tmp/opencode/mays-hr-face-layer-correction-03';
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
    Object.defineProperty(window, '__hrResponsiveStorageWrites', { value: [] });
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === window.localStorage) window.__hrResponsiveStorageWrites.push(key);
      return originalSetItem.call(this, key, value);
    };
  });
  await page.addInitScript(() => localStorage.setItem('mj-demo-mode-open', 'true'));
  await page.goto(`${baseUrl}/profil`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: /Personalwesen \(HR\)/ }).waitFor();

  // Capture the existing workspace/consent selection surface before entering
  // HR; no consent control or preference is changed by this visual check.
  for (const width of evidenceWidths) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(screenshotDir, `workspace-selection-${width}.png`) });
  }

  await page.getByRole('radio', { name: /Personalwesen \(HR\)/ }).check();
  await page.getByRole('heading', { name: 'Personalwesen (HR)' }).waitFor();
  await page.evaluate(() => { window.__hrResponsiveStorageWrites.length = 0; });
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

  let previous1649 = null;
  let previous1650 = null;
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined))));
    await selectModule('overview', 'HR-Übersicht', width);
    await page.evaluate(() => window.scrollTo(0, 0));

    const layout = await page.evaluate(() => {
      const rect = (selector) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        return { x: box.x, y: box.y, width: box.width, height: box.height };
      };
      const root = document.querySelector('.layout-profile-command');
      const before = root ? getComputedStyle(root, '::before') : null;
      const after = root ? getComputedStyle(root, '::after') : null;
      const navLabels = [...document.querySelectorAll('.hr-workspace-shell__nav-card .ui-dashboard-navigation__button > span:first-child')];
      const module = document.querySelector('.hr-workspace-shell__module--functional');
      const moduleStyle = module ? getComputedStyle(module) : null;
      const readAlpha = (color) => {
        const match = color.match(/rgba\([^)]*,\s*([0-9.]+)\s*\)/i);
        return match ? Number(match[1]) : 1;
      };
      const intersects = (first, second) => Boolean(first && second
        && first.x < second.x + second.width
        && first.x + first.width > second.x
        && first.y < second.y + second.height
        && first.y + first.height > second.y);
      const workspace = rect('.hr-workspace-shell');
      const navbar = rect('header.navbar');
      const demoBanner = rect('.demo-banner');
      return {
        viewport: window.innerWidth,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        workspace,
        nav: rect('.hr-workspace-shell__nav-card'),
        main: rect('.hr-workspace-shell__module--functional'),
        navbar,
        demoBanner,
        headerOverlap: intersects(navbar, workspace) || intersects(demoBanner, workspace),
        faceLeft: before ? { image: before.backgroundImage, position: before.position, z: before.zIndex, pointerEvents: before.pointerEvents } : null,
        faceRight: after ? { image: after.backgroundImage, position: after.position, z: after.zIndex, pointerEvents: after.pointerEvents } : null,
        workspaceStacking: (() => {
          const shell = document.querySelector('.hr-workspace-shell');
          if (!shell) return null;
          const style = getComputedStyle(shell);
          return { z: style.zIndex, isolation: style.isolation };
        })(),
        labelsFit: navLabels.every((label) => label.scrollWidth <= label.clientWidth + 1),
        labelMetrics: navLabels.map((label) => ({ text: label.textContent?.trim(), client: label.clientWidth, scroll: label.scrollWidth })),
        moduleBackground: moduleStyle?.backgroundColor ?? '',
        moduleBackgroundAlpha: moduleStyle ? readAlpha(moduleStyle.backgroundColor) : 0,
      };
    });

    assert.equal(layout.overflow, false, `no horizontal overflow at ${width}px`);
    assert.ok(layout.workspace && layout.main, `HR workspace and main exist at ${width}px`);
    assert.equal(layout.headerOverlap, false, `navbar/demo banner do not cover the HR title or controls at ${width}px`);
    if (!layout.labelsFit) console.log(`LABEL OVERFLOW ${width}px ${JSON.stringify(layout.labelMetrics)}`);
    assert.equal(layout.labelsFit, true, `all HR navigation labels fit at ${width}px`);
    assert.match(layout.faceLeft?.image ?? '', /jm-profile-dual-left\.webp/, `left digital face remains present at ${width}px`);
    assert.match(layout.faceRight?.image ?? '', /jm-profile-dual-right\.webp/, `right digital face remains present at ${width}px`);
    assert.equal(layout.faceLeft?.pointerEvents, 'none', `left face stays noninteractive at ${width}px`);
    assert.equal(layout.faceRight?.pointerEvents, 'none', `right face stays noninteractive at ${width}px`);
    assert.equal(layout.moduleBackgroundAlpha, 1, `HR working panel stays opaque at ${width}px`);
    if (width < 1650) {
      assert.equal(layout.faceLeft?.z, '4', `below-breakpoint face plane is in front of the HR mask at ${width}px`);
      assert.equal(layout.faceRight?.z, '4', `below-breakpoint right face is in front of the HR mask at ${width}px`);
      assert.equal(layout.workspaceStacking?.z, 'auto', `below-breakpoint HR mask does not trap the foreground face plane at ${width}px`);
    } else {
      assert.equal(layout.faceLeft?.z, '1', `1650px+ face plane sits below the workspace mask at ${width}px`);
      assert.equal(layout.faceRight?.z, '1', `1650px+ right face plane sits below the workspace mask at ${width}px`);
      assert.equal(layout.workspaceStacking?.z, '3', `1650px+ HR mask remains above both faces at ${width}px`);
    }

    await selectModule('recruiting', 'Recruiting', width);
    const titleInput = page.getByLabel('Stellentitel', { exact: true });
    await titleInput.fill(`Synthetic HR visual check ${width}`);
    assert.equal(await titleInput.inputValue(), `Synthetic HR visual check ${width}`, `HR form input remains usable at ${width}px`);
    await selectModule('overview', 'HR-Übersicht', width);

    if (width >= 768) {
      assert.ok((layout.nav?.width ?? 0) >= 240, `desktop HR sidebar is readable at ${width}px`);
      assert.ok((layout.main?.width ?? 0) >= 360, `main HR content gets useful width at ${width}px`);
      await page.getByRole('button', { name: 'Prozessmanagement', exact: true }).click();
      const processLabelLines = await page.getByRole('button', { name: 'Prozessmanagement', exact: true }).evaluate((button) => {
        const label = button.querySelector('span');
        const text = label?.firstChild;
        if (!text) return 0;
        const range = document.createRange();
        range.selectNode(text);
        return range.getClientRects().length;
      });
      assert.equal(processLabelLines, 1, `Prozessmanagement stays on one readable line at ${width}px`);
      await selectModule('overview', 'HR-Übersicht', width);
    }
    if (evidenceWidths.has(width)) {
      console.log(`LAYOUT ${width}px ${JSON.stringify(layout)}`);
      await page.screenshot({ path: join(screenshotDir, `overview-${width}.png`) });
    }
    if (width === 1649) previous1649 = layout;
    if (width === 1650) {
      previous1650 = layout;
      assert.ok(previous1649, '1649px metrics were recorded');
      assert.ok(Math.abs((layout.workspace?.width ?? 0) - (previous1649.workspace?.width ?? 0)) < 2, 'workspace width has no 1649/1650px jump');
      assert.ok(Math.abs((layout.nav?.width ?? 0) - (previous1649.nav?.width ?? 0)) < 2, 'sidebar width has no 1649/1650px jump');
      assert.ok(Math.abs((layout.main?.width ?? 0) - (previous1649.main?.width ?? 0)) < 2, 'content width has no 1649/1650px jump');
    }
    if (width === 1651) {
      assert.ok(previous1650, '1650px metrics were recorded');
      assert.ok(Math.abs((layout.workspace?.width ?? 0) - (previous1650.workspace?.width ?? 0)) < 2, 'workspace width has no 1650/1651px jump');
      assert.ok(Math.abs((layout.nav?.width ?? 0) - (previous1650.nav?.width ?? 0)) < 2, 'sidebar width has no 1650/1651px jump');
      assert.ok(Math.abs((layout.main?.width ?? 0) - (previous1650.main?.width ?? 0)) < 2, 'content width has no 1650/1651px jump');
    }

    if (evidenceWidths.has(width)) {
      const viewStates = [
        ['processManagement', 'Prozessmanagement', 'process'],
        ['dataExchange', 'Datenaustausch', 'data-exchange'],
        ['hrIntelligence', 'HR-Intelligenz', 'requirements'],
      ];
      for (const [id, label, fileName] of viewStates) {
        await selectModule(id, label, width);
        const target = page.locator('#hr-workspace-module-title');
        await target.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
        const titleClearance = await target.evaluate((element) => ({
          top: element.getBoundingClientRect().top,
          navbarBottom: document.querySelector('header.navbar')?.getBoundingClientRect().bottom ?? 0,
        }));
        assert.ok(titleClearance.top >= titleClearance.navbarBottom + 8, `${label} heading clears the sticky header at ${width}px`);
        await page.screenshot({ path: join(screenshotDir, `${fileName}-${width}.png`) });
      }
    }
    await selectModule('overview', 'HR-Übersicht', width);
  }

  const navigationButton = page.getByRole('button', { name: 'Prozessmanagement', exact: true });
  await page.keyboard.press('Tab');
  await navigationButton.focus();
  const focus = await navigationButton.evaluate((element) => ({
    outlineStyle: getComputedStyle(element).outlineStyle,
    outlineWidth: getComputedStyle(element).outlineWidth,
  }));
  assert.notEqual(focus.outlineStyle, 'none', 'keyboard focus remains visible on the HR sidebar');
  assert.notEqual(focus.outlineWidth, '0px', 'keyboard focus indicator has visible width');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'HR-Prozessintelligenz' }).waitFor();

  assert.equal(page.url(), routeAtHrEntry, 'HR navigation preserves the Career route');
  assert.deepEqual(requests, requestsAtHrEntry, 'HR visual/navigation work makes no extra API requests');
  assert.deepEqual(externalRequests, [], 'HR visual/navigation work makes no external requests');
  assert.deepEqual(await page.evaluate(() => window.__hrResponsiveStorageWrites), [], 'HR navigation makes no storage writes');
  assert.deepEqual(consoleErrors, [], 'no browser console errors');
  assert.deepEqual(pageErrors, [], 'no uncaught page errors');
  console.log(`PASS MAYS-HR-FACE-LAYER-CORRECTION-03: ${widths.join(', ')}px; face foreground below 1650px and behind mask from 1650px; form/nav interaction; screenshots: ${screenshotDir}`);
} finally {
  if (browser) await browser.close();
  if (process.platform === 'win32') server.kill();
  else server.kill('SIGTERM');
}
