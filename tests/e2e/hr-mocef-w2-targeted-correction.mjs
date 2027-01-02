import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';
import { chromium } from 'playwright';

const WT = process.cwd();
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
const configuredEvidenceDir = process.env.W2_TC_EVIDENCE_DIR
  ? path.resolve(process.env.W2_TC_EVIDENCE_DIR)
  : '';
const evidenceDir = configuredEvidenceDir || await mkdtemp(path.join(tmpdir(), 'mocef-w2-targeted-correction-evidence-'));
await mkdir(evidenceDir, { recursive: true, mode: 0o700 });
const evidencePath = (fileName) => path.resolve(evidenceDir, fileName);
const server = spawn(process.execPath, [path.join(WT, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: WT,
  stdio: 'ignore',
  env: { ...process.env, BROWSER: 'none' },
});

const labelsByLang = {
  de: {
    settings: 'Einstellungen',
    workspaceHeading: 'Personalwesen (HR)',
    modules: { overview: 'HR-Übersicht', recruiting: 'Recruiting', dataExchange: 'Datenaustausch', communication: 'Kommunikation' },
    backToCareer: 'Zurück zu Karriere',
    dialogTitle: 'Sensible Platzhalterwerte exportieren?',
    dialogCancel: 'Abbrechen',
    dialogConfirm: 'Ja, Platzhalterwerte exportieren',
    warningCategory: 'Kategorie',
    warningDataset: 'Dataset',
    warningField: 'Referenzfeld',
    warningMissing: 'Fehlende Referenzen',
    formatJson: 'JSON (.json)',
    formatMarkdown: 'MOCEF-Markdown (.md)',
    selectionUpdated: 'Auswahl aktualisiert.',
  },
  en: {
    settings: 'Settings',
    workspaceHeading: 'Human Resources (HR)',
    modules: { overview: 'HR Overview', recruiting: 'Recruiting', dataExchange: 'Data Exchange', communication: 'Communication' },
    backToCareer: 'Return to Career',
    dialogTitle: 'Export sensitive placeholder values?',
    dialogCancel: 'Cancel',
    dialogConfirm: 'Yes, export placeholder values',
    warningCategory: 'Category',
    warningDataset: 'Dataset',
    warningField: 'Reference field',
    warningMissing: 'Missing references',
    formatJson: 'JSON (.json)',
    formatMarkdown: 'MOCEF Markdown (.md)',
    selectionUpdated: 'Selection updated.',
  },
};
const widths = [320, 390, 430, 768, 1024, 1440];
const results = { matrix: [], scenarios: [], downloads: [] };
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) { ready = true; break; }
    } catch { /* starting */ }
    await delay(250);
  }
  assert.equal(ready, true, 'Vite development server should be ready');
  browser = await chromium.launch({ headless: true });

  for (const lang of ['de', 'en']) {
    const labels = labelsByLang[lang];
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const apiRequests = [];
    const externalRequests = [];
    const consoleErrors = [];
    const pageErrors = [];
    let downloadEvents = 0;
    page.on('download', () => { downloadEvents += 1; });
    page.on('request', (request) => {
      const requestUrl = new URL(request.url());
      if (requestUrl.pathname.startsWith('/api/')) apiRequests.push(request.url());
      if (['http:', 'https:'].includes(requestUrl.protocol) && requestUrl.origin !== baseUrl) externalRequests.push(request.url());
    });
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.addInitScript((language) => {
      window.__w2TcReview = { created: [], revoked: [], storageWrites: [] };
      const originalCreate = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => {
        const url = originalCreate(blob);
        window.__w2TcReview.created.push({ url, type: blob.type, size: blob.size });
        return url;
      };
      const originalRevoke = URL.revokeObjectURL.bind(URL);
      URL.revokeObjectURL = (url) => {
        window.__w2TcReview.revoked.push(url);
        return originalRevoke(url);
      };
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function setItem(key, value) {
        if (this === window.localStorage || this === window.sessionStorage) window.__w2TcReview.storageWrites.push(key);
        return originalSetItem.call(this, key, value);
      };
      localStorage.setItem('mj-demo-mode-open', 'true');
      localStorage.setItem('mj-lang', language);
    }, lang);

    await page.goto(`${baseUrl}/profil`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: labels.settings }).click();
    await page.getByRole('radio', { name: new RegExp(labels.workspaceHeading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).check();
    await page.getByRole('heading', { name: labels.workspaceHeading }).waitFor();
    const apiBaseline = apiRequests.length;
    const externalBaseline = externalRequests.length;
    const storageBaseline = await page.evaluate(() => window.__w2TcReview.storageWrites.length);
    const navCard = page.locator('.hr-workspace-shell__nav-card');
    const moduleIdByKey = { overview: 'overview', recruiting: 'recruiting', dataExchange: 'dataExchange', communication: 'communication' };

    const chooseModule = async (key) => {
      const viewport = page.viewportSize();
      if (viewport && viewport.width < 768) {
        await page.locator('#hr-dashboard-section-select').selectOption(moduleIdByKey[key]);
      } else {
        await navCard.getByRole('button', { name: labels.modules[key], exact: true }).click();
      }
      await page.locator(`[data-hr-module="${moduleIdByKey[key]}"]:not([hidden])`).waitFor({ state: 'visible' });
    };
    const workspace = () => page.locator('[data-hr-module="dataExchange"] [data-hr-data-workspace]');
    const clearSelection = async () => {
      const clear = page.locator('[data-hr-data-clear-selection]');
      if (await clear.isEnabled()) await clear.click();
    };
    const waitForHrCom = async () => {
      await page.waitForFunction(() => Number(document.querySelector('[data-hr-data-category="HR-COM"]')?.getAttribute('data-hr-data-available-count') ?? '0') > 0);
    };
    const selectHrCom = async () => {
      await waitForHrCom();
      const ws = workspace();
      await ws.locator('[data-hr-data-category="HR-COM"]').click();
      const group = ws.locator('[data-hr-data-category-group="HR-COM"]');
      const dataset = group.locator('[data-hr-dataset]').first();
      await dataset.waitFor({ state: 'visible' });
      await dataset.locator('> label input[type="checkbox"]').check();
      await dataset.locator('.hr-data-workspace__fields input[type="checkbox"]').first().check();
      await ws.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
      return dataset.getAttribute('data-hr-dataset');
    };
    const readDownload = async (trigger) => {
      const downloadPromise = page.waitForEvent('download');
      await trigger();
      const download = await downloadPromise;
      const filePath = await download.path();
      assert.ok(filePath, 'download path should exist');
      const name = download.suggestedFilename();
      const text = await readFile(filePath, 'utf8');
      results.downloads.push(name);
      return { name, text };
    };

    // Viewport × language matrix in the regular HR shell.
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      await chooseModule('dataExchange');
      const ws = workspace();
      await ws.waitFor({ state: 'visible' });
      await clearSelection();
      await selectHrCom();
      assert.equal((await ws.locator('[data-hr-export-format-value]').textContent())?.trim(), labels.formatJson, `${lang} ${width}: JSON extension visible in preview`);
      const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
      assert.ok(overflow <= 1, `${lang} ${width}: no horizontal overflow (${overflow})`);
      assert.equal(await ws.locator('[data-hr-export-download]').isVisible(), true, `${lang} ${width}: download visible`);
      await ws.locator('[data-hr-export-format="markdown"]').check();
      assert.equal((await ws.locator('[data-hr-export-format-value]').textContent())?.trim(), labels.formatMarkdown, `${lang} ${width}: Markdown extension visible in preview`);
      results.matrix.push({ lang, width, overflow, formatJson: labels.formatJson, formatMarkdown: labels.formatMarkdown });
      if (width === 320 && lang === 'de') {
        await page.screenshot({ path: evidencePath('tc-de-320-format-preview.png'), fullPage: true });
      }
      await ws.locator('[data-hr-export-format="json"]').check();
    }

    const detailWidth = lang === 'de' ? 1440 : 390;
    await page.setViewportSize({ width: detailWidth, height: 1000 });
    await chooseModule('dataExchange');
    const ws = workspace();
    await ws.waitFor({ state: 'visible' });

    // TC-01 module switch: opt-in resets, selection preserved.
    await clearSelection();
    const hrComId = await selectHrCom();
    const sensitiveCheckbox = ws.locator('[data-hr-export-include-sensitive]');
    assert.equal(await sensitiveCheckbox.isChecked(), false, `${lang}: opt-in default false`);
    await sensitiveCheckbox.check();
    assert.equal(await sensitiveCheckbox.isChecked(), true, `${lang}: opt-in selectable`);
    const dialog = page.locator('[data-hr-export-privacy-dialog]');
    const beforeEscapeDownloads = downloadEvents;
    await ws.locator('[data-hr-export-download]').click();
    await dialog.waitFor({ state: 'visible' });
    assert.ok((await dialog.textContent())?.includes(labels.dialogTitle), `${lang}: dialog title exact`);
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-export-dialog-cancel')), true, `${lang}: dialog initial focus cancel`);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await delay(100);
    assert.equal(downloadEvents, beforeEscapeDownloads, `${lang}: Escape produces no download`);
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-export-download')), true, `${lang}: focus returns after Escape`);
    await chooseModule('communication');
    await chooseModule('dataExchange');
    await ws.waitFor({ state: 'visible' });
    assert.equal(await ws.locator('[data-hr-export-include-sensitive]').isChecked(), false, `${lang}: module switch resets privacy opt-in`);
    assert.equal(await ws.locator(`[data-hr-data-preview-dataset="${hrComId}"]`).count(), 1, `${lang}: module switch preserves selected dataset`);
    await ws.locator('[data-hr-export-include-sensitive]').check();
    if (detailWidth < 768) {
      await page.locator('#hr-dashboard-section-select').selectOption('back-to-career');
    } else {
      await navCard.getByRole('button', { name: labels.backToCareer, exact: true }).click();
    }
    await page.getByRole('radio', { name: new RegExp(labels.workspaceHeading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).waitFor({ state: 'visible' });
    await page.getByRole('radio', { name: new RegExp(labels.workspaceHeading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).check();
    await page.getByRole('heading', { name: labels.workspaceHeading }).waitFor();
    await chooseModule('dataExchange');
    await ws.waitFor({ state: 'visible' });
    assert.equal(await ws.locator('[data-hr-export-include-sensitive]').isChecked(), false, `${lang}: Career-to-HR workspace switch resets privacy opt-in`);
    assert.equal(await ws.locator(`[data-hr-data-preview-dataset="${hrComId}"]`).count(), 1, `${lang}: workspace switch preserves selected dataset`);

    // Privacy cancel/Escape/renewed download with confirmation (and object URL cleanup).
    await ws.locator('[data-hr-export-include-sensitive]').check();
    await ws.locator('[data-hr-export-download]').click();
    await dialog.waitFor({ state: 'visible' });
    const beforeCancelDownloads = downloadEvents;
    await ws.locator('[data-hr-export-dialog-cancel]').click();
    await dialog.waitFor({ state: 'hidden' });
    await delay(100);
    assert.equal(downloadEvents, beforeCancelDownloads, `${lang}: cancel produces no download`);
    await ws.locator('[data-hr-export-download]').click();
    await dialog.waitFor({ state: 'visible' });
    const confirmed = await readDownload(() => page.locator('[data-hr-export-dialog-confirm]').click());
    assert.match(confirmed.name, /\.json$/);
    assert.ok(confirmed.text.includes('"placeholderValues"'), `${lang}: confirmed download includes synthetic placeholderValues`);
    assert.equal(await dialog.isVisible(), false, `${lang}: dialog closes after confirmation`);
    await delay(1150);
    const blobReview = await page.evaluate(() => ({
      created: window.__w2TcReview.created,
      revoked: window.__w2TcReview.revoked,
      anchors: document.querySelectorAll('a[download]').length,
    }));
    assert.equal(blobReview.created[blobReview.created.length - 1]?.type, 'application/json;charset=utf-8', `${lang}: JSON blob MIME`);
    assert.equal(blobReview.revoked.includes(blobReview.created[blobReview.created.length - 1]?.url), true, `${lang}: object URL revoked`);
    assert.equal(blobReview.anchors, 0, `${lang}: temporary anchor removed`);
    await ws.screenshot({ path: evidencePath(`tc-${lang}-${detailWidth}-privacy-preview.png`) });

    // TC-02 reference warning details in the regular HR shell.
    await clearSelection();
    const hrRep = ws.locator('[data-hr-data-category="HR-REP"]');
    await page.waitForFunction(() => Number(document.querySelector('[data-hr-data-category="HR-REP"]')?.getAttribute('data-hr-data-available-count') ?? '0') > 0);
    await hrRep.click();
    const reportDataset = ws.locator('[data-hr-data-category-group="HR-REP"] [data-hr-dataset]').first();
    await reportDataset.waitFor({ state: 'visible' });
    const reportId = await reportDataset.getAttribute('data-hr-dataset');
    await reportDataset.locator('> label input[type="checkbox"]').check();
    await reportDataset.locator('.hr-data-workspace__fields input[type="checkbox"]').first().check();
    await ws.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
    const warning = ws.locator('[data-hr-export-reference-warnings]');
    await warning.waitFor({ state: 'visible' });
    const warningText = await warning.textContent();
    for (const expected of [
      labels.warningCategory, 'HR-REP', labels.warningDataset, reportId ?? '', labels.warningField, 'metrics[].sourceDatasetIds', labels.warningMissing, 'hr-process-original',
    ]) {
      assert.ok(warningText?.includes(expected), `${lang}: warning includes ${expected}`);
    }
    assert.equal(warningText?.includes('placeholderValues'), false, `${lang}: warning contains no sensitive content`);
    assert.equal(await ws.locator('[data-hr-export-download]').isEnabled(), true, `${lang}: OPTION_A keeps download enabled with warning`);
    await page.screenshot({ path: evidencePath(`tc-${lang}-${detailWidth}-reference-warning.png`), fullPage: true });

    // TC-03 stale prune status in the regular HR shell.
    await clearSelection();
    await chooseModule('recruiting');
    const titleInput = page.locator('[data-hr-module="recruiting"] #hr-search-job-field-title');
    await titleInput.fill('Synthetic stale title');
    await chooseModule('dataExchange');
    await ws.waitFor({ state: 'visible' });
    await page.waitForFunction(() => Number(document.querySelector('[data-hr-data-category="HR-JOB"]')?.getAttribute('data-hr-data-available-count') ?? '0') > 0);
    await ws.locator('[data-hr-data-category="HR-JOB"]').click();
    const jobDataset = ws.locator('[data-hr-data-category-group="HR-JOB"] [data-hr-dataset]').first();
    await jobDataset.locator('> label input[type="checkbox"]').check();
    await jobDataset.locator('.hr-data-workspace__fields input[type="checkbox"]').first().check();
    await ws.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
    assert.equal(await ws.locator('[data-hr-export-selection-notice]').count(), 0, `${lang}: no stale notice before prune`);
    await chooseModule('recruiting');
    await titleInput.fill('');
    await chooseModule('dataExchange');
    await ws.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelectorAll('[data-hr-data-preview-dataset]').length === 0);
    assert.equal(await ws.locator('[data-hr-export-selection-notice]').textContent(), labels.selectionUpdated, `${lang}: exact stale status after prune`);
    assert.equal(await ws.locator('[data-hr-export-download]').isDisabled(), true, `${lang}: stale selection blocks download`);
    await page.screenshot({ path: evidencePath(`tc-${lang}-${detailWidth}-stale-status.png`), fullPage: true });

    // Relevant data change updates preview and resets opt-in without a prune notice.
    await clearSelection();
    await selectHrCom();
    await ws.locator('[data-hr-export-include-sensitive]').check();
    await chooseModule('communication');
    const subjectInput = page.locator('[data-hr-module="communication"] [data-hr-communication-subject-input]');
    await subjectInput.waitFor({ state: 'visible' });
    await subjectInput.fill('Synthetic targeted correction subject');
    await chooseModule('dataExchange');
    await ws.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('[data-hr-data-preview-dataset]')?.textContent?.includes('Synthetic targeted correction subject'));
    assert.equal(await ws.locator('[data-hr-export-include-sensitive]').isChecked(), false, `${lang}: data change resets privacy opt-in`);
    assert.equal(await ws.locator('[data-hr-export-selection-notice]').count(), 0, `${lang}: no prune notice for valid data change`);

    // TC-04 actual JSON/Markdown downloads and responsive format preview already checked in matrix.
    await clearSelection();
    await selectHrCom();
    assert.equal(await ws.locator('[data-hr-export-format-value]').textContent(), labels.formatJson);
    const jsonDownload = await readDownload(() => ws.locator('[data-hr-export-download]').click());
    assert.match(jsonDownload.name, /\.json$/);
    assert.equal(jsonDownload.text.includes('placeholderValues'), false);
    await ws.locator('[data-hr-export-format="markdown"]').check();
    assert.equal(await ws.locator('[data-hr-export-format-value]').textContent(), labels.formatMarkdown);
    const markdownDownload = await readDownload(() => ws.locator('[data-hr-export-download]').click());
    assert.match(markdownDownload.name, /\.md$/);
    assert.equal((markdownDownload.text.match(/## Maschinendaten/g) || []).length, 1);
    assert.equal(markdownDownload.text.includes('placeholderValues'), false);
    await delay(1150);
    const markdownBlob = await page.evaluate(() => ({
      last: window.__w2TcReview.created[window.__w2TcReview.created.length - 1],
      revoked: window.__w2TcReview.revoked,
      anchors: document.querySelectorAll('a[download]').length,
    }));
    assert.equal(markdownBlob.last?.type, 'text/markdown;charset=utf-8', `${lang}: Markdown blob MIME`);
    assert.equal(markdownBlob.revoked.includes(markdownBlob.last?.url), true, `${lang}: Markdown URL revoked`);
    assert.equal(markdownBlob.anchors, 0, `${lang}: Markdown anchor removed`);

    // Return to HR modules.
    await chooseModule('overview');
    await page.getByRole('heading', { name: labels.modules.overview }).first().waitFor({ state: 'visible' });
    const overflowAfter = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
    assert.ok(overflowAfter <= 1, `${lang}: no overflow after returning to HR modules`);

    const extraStorage = await page.evaluate((start) => window.__w2TcReview.storageWrites.slice(start), storageBaseline);
    assert.equal(extraStorage.every((key) => key === 'mj-lang'), true, `${lang}: no unauthorized HR storage writes`);
    assert.deepEqual(apiRequests.slice(apiBaseline), [], `${lang}: no unexpected API requests after HR entry`);
    assert.deepEqual(externalRequests.slice(externalBaseline), [], `${lang}: no unexpected external requests after HR entry`);
    assert.deepEqual(consoleErrors, [], `${lang}: no console errors`);
    assert.deepEqual(pageErrors, [], `${lang}: no page errors`);

    results.scenarios.push({ lang, detailWidth, hrComId, extraStorage, scenarios: 'TC-01..TC-04 + return-to-HR PASS' });
    await context.close();
  }

  await writeFile(evidencePath('browser-results.json'), JSON.stringify(results, null, 2), { mode: 0o600 });
  console.log(`W2 TARGETED CORRECTION BROWSER ACCEPTANCE: PASS — ${results.matrix.length} viewport/language cells, ${results.scenarios.length} real-shell scenario runs, ${results.downloads.length} downloads`);
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
