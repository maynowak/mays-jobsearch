/**
 * JM-ATS-COCKPIT-UX-01 browser check (Playwright, mocked API, isolated port).
 *
 * Checks:
 *  - consent UI is inside the dialog, visible and hit-testable above the backdrop
 *  - close X is >=44px, named via modal.close, focusable with focus-visible outline
 *  - optional sections collapse/expand with aria-expanded
 *  - E03-B: model list has an evaluation start button after consent
 *  - mobile 390 viewport has no horizontal overflow (viewport emulation)
 *  - no /api/profile request is triggered (no CV reprocessing)
 *
 * Fail closed if the isolated port is occupied.
 * Run: node tests/e2e/jm-ats-cockpit-ux-01.mjs
 */
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const PORT = 5261;
const BASE = `http://127.0.0.1:${PORT}`;
const HARNESS = `${BASE}/tests/e2e/ats-cockpit-harness.html?lang=de`;

function assertPortFree(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', (error) => {
      reject(new Error(`Port ${port} is occupied (fail closed): ${error.code ?? error.message}`));
    });
    server.once('listening', () => {
      server.close(() => resolve());
    });
    server.listen(port, '127.0.0.1');
  });
}

const analysisBase = {
  score: 68,
  keywordCoverage: { overall: 68 },
  requirementCoverage: 68,
  analysisStatus: 'complete',
  criticalGaps: [],
  metadata: {
    title: 'Frontend Developer',
    titleTokens: ['frontend', 'developer'],
    language: 'de',
    workMode: 'remote',
    jobTypes: ['full_time'],
    contractType: null,
    contractTypeNoData: true,
  },
  requirements: [
    { id: 'req-1', text: 'React', category: 'skill', importance: 'high' },
    { id: 'req-2', text: 'Kubernetes', category: 'skill', importance: 'medium' },
    { id: 'req-3', text: '5+ years', category: 'experience', importance: 'high' },
    { id: 'req-4', text: 'Bachelor', category: 'education', importance: 'medium' },
  ],
  matches: [
    { requirementId: 'req-1', status: 'MATCHED', confidence: 'HIGH' },
    { requirementId: 'req-2', status: 'UNKNOWN', confidence: 'LOW' },
    { requirementId: 'req-3', status: 'UNKNOWN', confidence: 'LOW' },
    { requirementId: 'req-4', status: 'GAP', confidence: 'LOW' },
  ],
};

function atsResponse(enabled) {
  return {
    analysis: analysisBase,
    recommendations: [
      {
        requirementId: 'req-2',
        changeType: 'UNKNOWN_REVIEW',
        priority: 'medium',
        proposedChange: 'CV-Evidenz prüfen für Kubernetes',
        rationale: 'Kein Nachweis im Profil gefunden',
        relatedCVEvidence: null,
      },
      {
        requirementId: 'req-3',
        changeType: 'UNKNOWN_REVIEW',
        priority: 'high',
        proposedChange: 'CV-Evidenz prüfen für 5+ years',
        rationale: 'Kein Nachweis im Profil gefunden',
        relatedCVEvidence: null,
      },
    ],
    ai: {
      requested: true,
      executed: enabled,
      consentRequired: true,
      consentGiven: enabled,
      provider: 'OpenRouter',
      model: enabled ? 'model-a' : undefined,
      language: 'de',
      externalProcessing: enabled,
      dataMinimized: enabled,
      privacyStatus: 'VERIFIED',
      privacyPolicy: 'https://openrouter.ai/privacy',
      dataCategories: ['job requirement', 'matched keyword'],
      formulations: enabled
        ? [{ changeType: 'EVIDENCE_CLARIFICATION', proposedText: 'Kubernetes im CV prüfen', rationale: 'Kein Nachweis' }]
        : [],
    },
  };
}

const failures = [];
let browser;
let server;
let serverLog = '';
try {
  await assertPortFree(PORT);
  server = spawn(
    process.execPath,
    [path.join(repoRoot, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
    { cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, BROWSER: 'none' } }
  );
  server.stdout.on('data', (chunk) => { serverLog += chunk.toString(); });
  server.stderr.on('data', (chunk) => { serverLog += chunk.toString(); });

  let ready = false;
  for (let i = 0; i < 200; i += 1) {
    try {
      const response = await fetch(HARNESS);
      if (response.ok) { ready = true; break; }
    } catch { /* retry */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error(`Vite did not become ready on ${PORT}. Log: ${serverLog.slice(-400)}`);

  browser = await chromium.launch({ headless: true });

  async function newPage(viewport) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const apiRequests = [];
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('request', (request) => {
      try {
        const pathname = new URL(request.url()).pathname;
        if (pathname.startsWith('/api/') && !pathname.startsWith('/api/_lib/')) {
          apiRequests.push(pathname);
        }
      } catch { /* ignore */ }
    });
    await page.route('**/api/models', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          models: [
            { id: 'model-a', name: 'Model A' },
            { id: 'model-b', name: 'Model B' },
          ],
          defaultModel: 'model-a',
          recommendedModel: 'model-a',
          fallbackModel: null,
        }),
      });
    });
    await page.route('**/api/ats-analysis', async (route) => {
      const post = route.request().postDataJSON();
      const enabled = Boolean(post?.ai?.enabled ?? post?.options?.enabled ?? false);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(atsResponse(enabled)),
      });
    });
    await page.route('**/api/profile', async (route) => {
      await route.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"unexpected"}' });
    });
    await page.goto(HARNESS, { waitUntil: 'load' });
    try {
      await page.getByRole('heading', { name: 'ATS-Bewertung', exact: true }).waitFor({ state: 'visible', timeout: 20000 });
    } catch (error) {
      const text = await page.locator('body').innerText().catch(() => '');
      const html = await page.locator('#harness-root').innerHTML().catch(() => '');
      throw new Error(
        `harness did not load ATS view: ${error.message}\npageErrors=${pageErrors.join(' | ')}\napi=${apiRequests.join(',')}\ntext=${text.slice(0, 400)}\nhtml=${html.slice(0, 800)}`
      );
    }
    return { context, page, apiRequests, pageErrors };
  }

  // Desktop flow
  {
    const { context, page, apiRequests, pageErrors } = await newPage({ width: 1280, height: 900 });

    // Close X: geometry >=44px, accessible name, focus-visible outline.
    const closeButton = page.locator('.ats-modal-close').first();
    const closeBox = await closeButton.boundingBox();
    if (!closeBox || closeBox.width < 44 || closeBox.height < 44) {
      failures.push(`close X smaller than 44px: ${JSON.stringify(closeBox)}`);
    }
    if ((await closeButton.getAttribute('aria-label')) !== 'Schließen') {
      failures.push('close X missing modal.close accessible name');
    }
    await page.keyboard.press('Tab');
    await closeButton.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await closeButton.focus();
    const closeFocus = await closeButton.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return {
        focused: document.activeElement === el,
        focusVisible: el.matches(':focus-visible'),
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    });
    if (!closeFocus.focused) failures.push('close X could not receive focus');
    if (!closeFocus.focusVisible || closeFocus.outlineStyle === 'none' || parseFloat(closeFocus.outlineWidth) < 2) {
      failures.push(`close X missing focus-visible outline: ${JSON.stringify(closeFocus)}`);
    }

    // Sections: optional sections are collapsed by default, expand/collapse via aria-expanded.
    const tipsToggle = page.getByRole('button', { name: 'Ein-/ausblenden: Bewerbungshinweise' });
    if ((await tipsToggle.getAttribute('aria-expanded')) !== 'false') {
      failures.push('tips section not collapsed by default');
    }
    const tipsContentId = await tipsToggle.getAttribute('aria-controls');
    const tipsContent = page.locator(`[id="${tipsContentId}"]`);
    if (await tipsContent.isVisible()) {
      failures.push('tips content visible by default');
    }
    await tipsToggle.click();
    if ((await tipsToggle.getAttribute('aria-expanded')) !== 'true') {
      failures.push('tips aria-expanded did not switch to true');
    }
    if (!(await tipsContent.isVisible())) {
      failures.push('tips content not visible after expand');
    }
    await tipsToggle.click();
    if ((await tipsToggle.getAttribute('aria-expanded')) !== 'false') {
      failures.push('tips aria-expanded did not return to false');
    }
    if (await tipsContent.isVisible()) {
      failures.push('tips content still visible after collapse');
    }

    // AI section is collapsed by default; expand it before starting the flow.
    const aiToggle = page.getByRole('button', { name: 'Ein-/ausblenden: KI-formulierte Erläuterung' });
    if ((await aiToggle.getAttribute('aria-expanded')) !== 'false') {
      failures.push('AI section not collapsed by default');
    }
    await aiToggle.click();
    if ((await aiToggle.getAttribute('aria-expanded')) !== 'true') {
      failures.push('AI section did not expand');
    }

    // Consent flow inside dialog, above backdrop, hit-testable.
    await page.getByRole('button', { name: 'Mit KI bewerten' }).click();
    await page.waitForFunction(() => {
      const dialog = document.querySelector('[role="dialog"]');
      return Boolean(dialog && dialog.contains(document.activeElement));
    });
    await page.waitForTimeout(50);
    const consentCount = await page.locator('.consent-gate').count();
    if (consentCount !== 1) failures.push(`expected exactly 1 consent gate, got ${consentCount}`);
    const insideDialog = await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]');
      const gate = document.querySelector('.consent-gate');
      return Boolean(dialog && gate && dialog.contains(gate));
    });
    if (!insideDialog) failures.push('consent gate is not inside the dialog');

    const consentBox = await page.locator('.consent-gate').boundingBox();
    const checkbox = page.locator('.consent-gate input[type="checkbox"]');
    const checkboxBox = await checkbox.boundingBox();
    const hitTest = await page.evaluate(() => {
      const checkboxEl = document.querySelector('.consent-gate input[type="checkbox"]');
      if (!checkboxEl) return { ok: false, reason: 'missing checkbox' };
      const rect = checkboxEl.getBoundingClientRect();
      const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return {
        ok: Boolean(top && (top === checkboxEl || checkboxEl.contains(top))),
        topTag: top ? top.tagName + '.' + top.className : null,
      };
    });
    if (!consentBox || consentBox.width <= 0 || consentBox.height <= 0) {
      failures.push(`consent gate not visible: ${JSON.stringify(consentBox)}`);
    }
    if (!checkboxBox || checkboxBox.width <= 0 || checkboxBox.height <= 0) {
      failures.push(`consent checkbox not visible: ${JSON.stringify(checkboxBox)}`);
    }
    if (!hitTest.ok) failures.push(`consent checkbox obscured by backdrop: ${JSON.stringify(hitTest)}`);

    await checkbox.click();
    const continueButton = page.getByRole('button', { name: 'Weiter' });
    if (await continueButton.isDisabled()) failures.push('Continue still disabled after checking consent');
    await continueButton.click();

    // E03-B: after consent, model radios plus start button for selected model.
    await page.getByRole('radio', { name: 'Model B' }).waitFor({ state: 'visible', timeout: 10000 });
    await page.getByRole('radio', { name: 'Model B' }).click();
    const evaluateButton = page.getByRole('button', { name: 'Mit ausgewähltem Modell bewerten' });
    if (!(await evaluateButton.isVisible())) failures.push('E03-B start button missing after consent');
    if (!(await evaluateButton.isEnabled())) failures.push('E03-B start button disabled after consent');
    await evaluateButton.click();
    await page.getByText('EVIDENCE_CLARIFICATION').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {
      failures.push('AI formulation not rendered after model evaluation');
    });

    if (apiRequests.some((p) => p === '/api/profile')) {
      failures.push('unexpected /api/profile request (CV reprocessing)');
    }
    if (pageErrors.length) failures.push(`page errors: ${pageErrors.join(' | ')}`);

    console.log(`desktop: closeX=${Math.round(closeBox?.width ?? 0)}x${Math.round(closeBox?.height ?? 0)} consentHit=${hitTest.ok} models=2 modelsStart=visible api=${apiRequests.join(',')}`);
    await context.close();
  }

  // Mobile viewport checks (emulation, not a physical touch device)
  for (const width of [320, 390, 430, 768]) {
    const { context, page, pageErrors } = await newPage({ width, height: 844 });
    const metrics = await page.evaluate(() => ({
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      bodyOverflow: document.body.scrollWidth - document.body.clientWidth,
    }));
    const closeBox = await page.locator('.ats-modal-close').first().boundingBox();
    if (metrics.docOverflow > 0 || metrics.bodyOverflow > 0) {
      failures.push(`width ${width}: horizontal overflow doc=${metrics.docOverflow} body=${metrics.bodyOverflow}`);
    }
    if (!closeBox || closeBox.x < 0 || closeBox.x + closeBox.width > width + 1) {
      failures.push(`width ${width}: close X not reachable inside viewport: ${JSON.stringify(closeBox)}`);
    }
    // Open consent on mobile and verify no overflow there either.
    await page.getByRole('button', { name: 'Ein-/ausblenden: KI-formulierte Erläuterung' }).click();
    await page.getByRole('button', { name: 'Mit KI bewerten' }).click();
    const consentMetrics = await page.evaluate(() => ({
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      bodyOverflow: document.body.scrollWidth - document.body.clientWidth,
      gateVisible: Boolean(document.querySelector('.consent-gate')),
    }));
    if (consentMetrics.docOverflow > 0 || consentMetrics.bodyOverflow > 0) {
      failures.push(`width ${width} consent: horizontal overflow doc=${consentMetrics.docOverflow} body=${consentMetrics.bodyOverflow}`);
    }
    if (!consentMetrics.gateVisible) failures.push(`width ${width}: consent gate missing`);
    if (pageErrors.length) failures.push(`width ${width}: page errors ${pageErrors.join(' | ')}`);
    console.log(`width=${width}: overflow=${metrics.docOverflow} closeX=${Math.round(closeBox?.width ?? 0)}x${Math.round(closeBox?.height ?? 0)} consent=${consentMetrics.gateVisible}`);
    await context.close();
  }

  // 1440 desktop sanity
  {
    const { context, page, pageErrors } = await newPage({ width: 1440, height: 1000 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    if (overflow > 0) failures.push(`width 1440: horizontal overflow ${overflow}`);
    if (pageErrors.length) failures.push(`width 1440: page errors ${pageErrors.join(' | ')}`);
    console.log(`width=1440: overflow=${overflow}`);
    await context.close();
  }
} finally {
  if (browser) await browser.close();
  if (server) server.kill('SIGTERM');
}

if (failures.length) {
  console.error('JM-ATS-COCKPIT-UX-01 BROWSER CHECK: FAIL');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log('JM-ATS-COCKPIT-UX-01 BROWSER CHECK: PASS');
