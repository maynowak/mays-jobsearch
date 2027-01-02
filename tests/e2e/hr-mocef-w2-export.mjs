import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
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
const configuredEvidenceDir = process.env.W2_EVIDENCE_DIR
  ? path.resolve(process.env.W2_EVIDENCE_DIR)
  : '';
const evidenceDir = configuredEvidenceDir || await mkdtemp(path.join(tmpdir(), 'mocef-w2-browser-evidence-'));
await mkdir(evidenceDir, { recursive: true, mode: 0o700 });
const evidencePath = (fileName) => path.resolve(evidenceDir, fileName);
const server = spawn(process.execPath, [path.join(process.cwd(), 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: process.cwd(),
  stdio: 'ignore',
  env: { ...process.env, BROWSER: 'none' },
});

const widths = [320, 390, 430, 768, 1024, 1440];
const langs = ['de', 'en'];
const results = { cells: [], checks: [], downloads: [], errors: [] };
let browser;

async function readDownloadText(download) {
  const filePath = await download.path();
  assert.ok(filePath, 'Playwright download path must exist');
  return readFile(filePath, 'utf8');
}

async function clickDownload(page, expectedFileRegex, trigger) {
  const downloadPromise = page.waitForEvent('download');
  await trigger();
  const download = await downloadPromise;
  const name = download.suggestedFilename();
  assert.match(name, expectedFileRegex);
  results.downloads.push(name);
  return { download, name, text: await readDownloadText(download) };
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/tests/e2e/hr-mocef-w2-export-harness.html?lang=en`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      // Vite is starting.
    }
    await delay(250);
  }
  assert.equal(ready, true, 'Vite development server should become ready');
  browser = await chromium.launch({ headless: true });

  for (const lang of langs) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    const apiRequests = [];
    const externalRequests = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('request', (request) => {
      const requestUrl = new URL(request.url());
      if (requestUrl.pathname.startsWith('/api/')) apiRequests.push(request.url());
      if (['http:', 'https:'].includes(requestUrl.protocol) && requestUrl.origin !== baseUrl) externalRequests.push(request.url());
    });

    await page.goto(`${baseUrl}/tests/e2e/hr-mocef-w2-export-harness.html?lang=${lang}`, { waitUntil: 'load' });
    const workspace = page.locator('[data-hr-data-workspace]');
    await workspace.waitFor({ state: 'visible' });

    const clearSelection = async () => {
      const clear = page.locator('[data-hr-data-clear-selection]');
      if (await clear.isEnabled()) await clear.click();
    };
    const selectSingleJobExport = async () => {
      await clearSelection();
      await page.locator('[data-hr-data-category="HR-JOB"]').click();
      await page.locator('[data-hr-dataset="dataset-job-01"] > label input[type="checkbox"]').check();
      await page.locator('[data-hr-dataset="dataset-job-01"] .hr-data-workspace__fields input[type="checkbox"]').first().check();
      await page.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
      assert.match(await page.locator('[data-hr-export-format-value]').textContent() ?? '', /JSON \(\.json\)/);
    };

    // Matrix: 6 viewports x DE/EN with synthetic single-category preview.
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      await selectSingleJobExport();
      const metrics = await page.evaluate(() => {
        const root = document.documentElement;
        const body = document.body;
        const exportSection = document.querySelector('[data-hr-export-preview]');
        const download = document.querySelector('[data-hr-export-download]');
        const exportRect = exportSection?.getBoundingClientRect();
        const downloadRect = download?.getBoundingClientRect();
        return {
          overflow: Math.max(root.scrollWidth, body.scrollWidth) - window.innerWidth,
          exportVisible: Boolean(exportRect && exportRect.width > 0 && exportRect.height > 0),
          downloadVisible: Boolean(downloadRect && downloadRect.width > 0 && downloadRect.height > 0),
          validation: document.querySelector('[data-hr-export-validation]')?.getAttribute('data-hr-export-validation'),
        };
      });
      assert.ok(metrics.overflow <= 1, `${lang} ${width}: no horizontal overflow (got ${metrics.overflow})`);
      assert.equal(metrics.exportVisible, true, `${lang} ${width}: export preview visible`);
      assert.equal(metrics.downloadVisible, true, `${lang} ${width}: download button visible`);
      assert.equal(metrics.validation, 'valid', `${lang} ${width}: validation valid`);
      results.cells.push({ lang, width, overflow: metrics.overflow, validation: metrics.validation });
      await page.screenshot({ path: evidencePath(`w2-${lang}-${width}-job-preview.png`), fullPage: true });
    }

    // Reset selection to a known state for interaction tests.
    await page.setViewportSize({ width: 1440, height: 1000 });
    await clearSelection();

    // All nine categories: explicit category and dataset actions, explicit field selection, Markdown download.
    await page.locator('[data-hr-data-select-all-categories]').click();
    assert.equal(await page.locator('[data-hr-data-category][aria-pressed="true"]').count(), 9, `${lang}: all 9 categories selected explicitly`);
    assert.equal(await page.locator('[data-hr-dataset] > label input[type="checkbox"]:checked').count(), 0, `${lang}: selecting categories does not auto-select datasets`);
    assert.equal(await page.locator('[data-hr-export-download]').isDisabled(), true, `${lang}: download disabled before dataset/field selection`);
    await page.locator('[data-hr-data-select-all-datasets]').click();
    assert.equal(await page.locator('[data-hr-dataset] > label input[type="checkbox"]:checked').count(), 9, `${lang}: all 9 available datasets selected explicitly`);
    assert.equal(await page.locator('[data-hr-dataset] .hr-data-workspace__fields input[type="checkbox"]:checked').count(), 0, `${lang}: selecting datasets does not auto-select fields`);
    assert.equal(await page.locator('[data-hr-export-error="hr_mocef_selection_fields_empty"]').count(), 1, `${lang}: missing fields is shown as blocking error`);
    for (const field of await page.locator('[data-hr-dataset] .hr-data-workspace__fields input[type="checkbox"]').all()) {
      if (!(await field.isChecked())) await field.check();
    }
    await page.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-hr-export-dataset-count]').textContent(), '9', `${lang}: all 9 datasets in preview`);
    await page.locator('[data-hr-export-format="markdown"]').check();
    assert.match(
      await page.locator('[data-hr-export-format-value]').textContent() ?? '',
      lang === 'de' ? /MOCEF-Markdown \(\.md\)/ : /MOCEF Markdown \(\.md\)/,
    );
    const markdown = await clickDownload(page, /^hr-mocef-export-[0-9A-Za-z-]+\.md$/, () => page.locator('[data-hr-export-download]').click());
    assert.ok(markdown.text.includes('## Maschinendaten'), `${lang}: Markdown contains Maschinendaten section`);
    assert.equal((markdown.text.match(/## Maschinendaten/g) || []).length, 1, `${lang}: one Markdown machine section`);
    results.checks.push(`${lang}: all-nine Markdown download ${markdown.name}`);

    // Reference warning under OPTION_A (HR-REP without HR-PROC).
    await clearSelection();
    await page.locator('[data-hr-data-category="HR-REP"]').click();
    await page.locator('[data-hr-dataset="dataset-report-01"] > label input[type="checkbox"]').check();
    await page.locator('[data-hr-dataset="dataset-report-01"] .hr-data-workspace__fields input[type="checkbox"]').first().check();
    await page.locator('[data-hr-export-reference-warnings]').waitFor({ state: 'visible' });
    const warningText = await page.locator('[data-hr-export-reference-warnings]').textContent();
    const warningLabels = lang === 'de'
      ? ['Kategorie', 'HR-REP', 'Dataset', 'dataset-report-01', 'Referenzfeld', 'metrics[].sourceDatasetIds', 'Fehlende Referenzen', 'dataset-process-01']
      : ['Category', 'HR-REP', 'Dataset', 'dataset-report-01', 'Reference field', 'metrics[].sourceDatasetIds', 'Missing references', 'dataset-process-01'];
    for (const expected of warningLabels) {
      assert.ok(warningText?.includes(expected), `${lang}: reference warning includes ${expected}`);
    }
    assert.equal(warningText?.includes('placeholderValues'), false, `${lang}: reference warning has no sensitive content`);
    assert.equal(await page.locator('[data-hr-export-validation="valid"]').count(), 1, `${lang}: OPTION_A keeps document valid with visible warning`);
    assert.equal(await page.locator('[data-hr-export-download]').isEnabled(), true, `${lang}: OPTION_A download remains enabled after warning`);
    if (lang === 'de') {
      await page.setViewportSize({ width: 768, height: 1000 });
      await page.screenshot({ path: evidencePath('w2-de-768-reference-warning.png'), fullPage: true });
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    results.checks.push(`${lang}: reference warning visible for HR-REP partial package`);

    // Privacy P1: default exclusion -> explicit checkbox + dialog -> Escape/cancel -> selection invalidation -> confirm inclusion.
    await clearSelection();
    await page.locator('[data-hr-export-format="json"]').check();
    await page.locator('[data-hr-data-category="HR-COM"]').click();
    await page.locator('[data-hr-dataset="dataset-communication-01"] > label input[type="checkbox"]').check();
    await page.locator('[data-hr-dataset="dataset-communication-01"] .hr-data-workspace__fields input[type="checkbox"]').first().check();
    const sensitiveCheckbox = page.locator('[data-hr-export-include-sensitive]');
    assert.equal(await sensitiveCheckbox.isChecked(), false, `${lang}: includeSensitiveValues default false`);
    assert.equal(await sensitiveCheckbox.isEnabled(), true, `${lang}: sensitive opt-in enabled for HR-COM templates`);
    const defaultJson = await clickDownload(page, /^hr-mocef-export-[0-9A-Za-z-]+\.json$/, () => page.locator('[data-hr-export-download]').click());
    const defaultParsed = JSON.parse(defaultJson.text);
    assert.equal(JSON.stringify(defaultParsed).includes('Synthetic Candidate'), false, `${lang}: placeholderValues excluded without opt-in`);
    assert.equal(defaultParsed.datasets[0].content.templates[0].placeholderValues, undefined, `${lang}: placeholderValues absent by default`);
    await sensitiveCheckbox.check();
    await page.locator('[data-hr-export-download]').click();
    const dialog = page.locator('[data-hr-export-privacy-dialog]');
    await dialog.waitFor({ state: 'visible' });
    const dialogText = await dialog.textContent();
    if (lang === 'de') {
      assert.ok(dialogText?.includes('Sensible Platzhalterwerte exportieren?'));
      assert.ok(dialogText?.includes('Der Export enthält ausgewählte Platzhalterwerte aus HR-COM. Bitte bestätigen Sie, dass Sie diese Werte einschließen dürfen.'));
      assert.ok(dialogText?.includes('Ja, Platzhalterwerte exportieren'));
      assert.ok(dialogText?.includes('Abbrechen'));
    } else {
      assert.ok(dialogText?.includes('Export sensitive placeholder values?'));
      assert.ok(dialogText?.includes('The export contains selected placeholder values from HR-COM. Confirm that you are allowed to include these values.'));
      assert.ok(dialogText?.includes('Yes, export placeholder values'));
      assert.ok(dialogText?.includes('Cancel'));
    }
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-export-dialog-cancel')), true, `${lang}: dialog initial focus is cancel`);
    if (lang === 'en') {
      await page.setViewportSize({ width: 390, height: 1000 });
      await page.screenshot({ path: evidencePath('w2-en-390-privacy-dialog.png'), fullPage: true });
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-export-download')), true, `${lang}: focus returns to download trigger after Escape`);
    assert.equal(await page.locator('[data-hr-export-download-status="success"]').count(), 0, `${lang}: Escape triggers no download`);

    // Selection change after checking invalidates the privacy opt-in/confirmation.
    const templatesField = page.locator('[data-hr-dataset="dataset-communication-01"] .hr-data-workspace__fields input[type="checkbox"]').first();
    await templatesField.uncheck();
    await templatesField.check();
    assert.equal(await sensitiveCheckbox.isChecked(), false, `${lang}: field change invalidates prior opt-in confirmation`);
    await sensitiveCheckbox.check();
    await page.locator('[data-hr-export-download]').click();
    await dialog.waitFor({ state: 'visible' });
    const explicitDownloadPromise = page.waitForEvent('download');
    await page.locator('[data-hr-export-dialog-confirm]').click();
    const explicitDownload = await explicitDownloadPromise;
    const explicitJson = { download: explicitDownload, text: await readDownloadText(explicitDownload) };
    const explicitParsed = JSON.parse(explicitJson.text);
    assert.equal(explicitParsed.datasets[0].content.templates[0].placeholderValues.candidateName, 'Synthetic Candidate', `${lang}: explicit confirmation includes placeholderValues`);
    results.downloads.push(explicitJson.download.suggestedFilename());
    results.checks.push(`${lang}: privacy P1 default exclusion, dialog caption/Escape/focus, invalidation, explicit inclusion`);

    // Stale reset handling.
    await clearSelection();
    await selectSingleJobExport();
    await page.locator('[data-harness-reset]').click();
    await page.locator('[data-hr-export-selection-notice]').waitFor({ state: 'visible' });
    assert.equal(
      (await page.locator('[data-hr-export-selection-notice]').textContent())?.trim(),
      lang === 'de' ? 'Auswahl aktualisiert.' : 'Selection updated.',
      `${lang}: stale selection status text is exact`,
    );
    assert.equal(await page.locator('[data-hr-data-preview-dataset="dataset-job-01"]').count(), 0, `${lang}: stale dataset removed after reset`);
    assert.equal(await page.locator('[data-hr-export-download]').isDisabled(), true, `${lang}: stale selection cannot be downloaded`);
    results.checks.push(`${lang}: stale selection reset and notice`);

    // Negative empty-fields error and keyboard operation.
    await clearSelection();
    await page.locator('[data-hr-data-category="HR-JOB"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('[data-hr-data-category="HR-JOB"]').getAttribute('aria-pressed'), 'true', `${lang}: category keyboard activation`);
    const datasetCheckbox = page.locator('[data-hr-dataset="dataset-job-01"] > label input[type="checkbox"]');
    await datasetCheckbox.focus();
    await page.keyboard.press('Space');
    assert.equal(await datasetCheckbox.isChecked(), true, `${lang}: dataset checkbox keyboard activation`);
    await page.locator('[data-hr-export-error="hr_mocef_selection_fields_empty"]').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-hr-export-download]').isDisabled(), true, `${lang}: empty field selection blocks download`);
    const firstField = page.locator('[data-hr-dataset="dataset-job-01"] .hr-data-workspace__fields input[type="checkbox"]').first();
    await firstField.focus();
    await page.keyboard.press('Space');
    await page.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
    const downloadButton = page.locator('[data-hr-export-download]');
    await downloadButton.focus();
    const keyboardDownloadPromise = page.waitForEvent('download');
    await page.keyboard.press('Enter');
    const keyboardDownload = await keyboardDownloadPromise;
    results.downloads.push(keyboardDownload.suggestedFilename());
    results.checks.push(`${lang}: keyboard category/dataset/field/download flow and empty-field error`);

    const storageKeys = await page.evaluate(() => Object.keys(localStorage));
    assert.deepEqual(storageKeys, ['mj-lang'], `${lang}: no HR persistence keys`);
    assert.deepEqual(apiRequests, [], `${lang}: no HR/API requests`);
    assert.deepEqual(externalRequests, [], `${lang}: no external requests`);
    assert.deepEqual(consoleErrors, [], `${lang}: no console errors`);
    assert.deepEqual(pageErrors, [], `${lang}: no page errors`);

    // Selected evidence screenshots for the language.
    await page.setViewportSize({ width: lang === 'de' ? 320 : 1440, height: 1000 });
    await page.screenshot({ path: evidencePath(`w2-${lang}-${lang === 'de' ? 320 : 1440}-selected-preview.png`), fullPage: true });
    await context.close();
  }

  await writeFile(evidencePath('browser-results.json'), JSON.stringify(results, null, 2), { mode: 0o600 });
  console.log(`W2 BROWSER ACCEPTANCE: PASS — ${results.cells.length} viewport/language cells, ${results.checks.length} interaction checks, ${results.downloads.length} downloads`);
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
