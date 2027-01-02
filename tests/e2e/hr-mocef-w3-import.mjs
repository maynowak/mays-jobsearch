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
const configuredEvidenceDir = process.env.MOCEF_W3_EVIDENCE_DIR
  ? path.resolve(process.env.MOCEF_W3_EVIDENCE_DIR)
  : '';
const evidenceDir = configuredEvidenceDir || await mkdtemp(path.join(tmpdir(), 'mocef-w3-import-evidence-'));
await mkdir(evidenceDir, { recursive: true, mode: 0o700 });
const evidencePath = (fileName) => path.resolve(evidenceDir, fileName);
const server = spawn(process.execPath, [path.join(WT, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: WT,
  stdio: 'ignore',
  env: { ...process.env, BROWSER: 'none' },
});

const widths = [320, 390, 430, 768, 1024, 1440];
const languages = ['de', 'en'];
const results = { viewportLanguageCells: [], generatedW2Files: [], importScenarios: [], errors: [], unexpectedRequests: [] };
let browser;

const roleName = {
  de: {
    settings: 'Einstellungen',
    hrWorkspace: 'Personalwesen (HR)',
    dataExchange: 'Datenaustausch',
    selectAllCategories: 'Alle 9 Kategorien auswählen',
    selectAllDatasets: 'Alle verfügbaren Datasets auswählen',
    categoriesLabel: 'Kategorien',
    datasetsLabel: 'Datasets',
    fieldsLabel: 'Felder',
    downloadJson: 'JSON herunterladen',
    downloadMarkdown: 'MOCEF-Markdown herunterladen',
    importJson: 'HR-MOCEF-Datei auswählen (.json oder .md)',
    importMarkdown: 'HR-MOCEF-Markdown',
    importReadOnly: 'Nur schreibgeschützte Analyse. HR-Entwürfe wurden nicht geändert und es wurden keine Daten übernommen.',
    importMismatch: 'Die Dateiendung stimmt nicht mit dem erkannten Inhaltsformat überein.',
    invalidFormat: 'Die Datei ist kein unterstütztes HR-MOCEF-JSON- oder Markdown-Dokument.',
    invalidContract: 'Das Dokument erfüllt den unterstützten HR-MOCEF-Vertrag nicht.',
    invalidUtf8: 'Die Datei ist kein gültiges UTF-8 und kann nicht sicher gelesen werden.',
    tooLarge: 'Die Datei überschreitet das 1-MiB-Limit. Es wurden keine Dateiinhalte verarbeitet.',
    semanticNotVerified: 'Nicht vollständig geprüft',
    semanticWarning: 'Warnung',
  },
  en: {
    settings: 'Settings',
    hrWorkspace: 'Human Resources (HR)',
    dataExchange: 'Data Exchange',
    selectAllCategories: 'Select all 9 categories',
    selectAllDatasets: 'Select all available datasets',
    categoriesLabel: 'Categories',
    datasetsLabel: 'Datasets',
    fieldsLabel: 'Fields',
    downloadJson: 'Download JSON',
    downloadMarkdown: 'Download MOCEF Markdown',
    importJson: 'Choose HR-MOCEF file (.json or .md)',
    importMarkdown: 'HR-MOCEF Markdown',
    importReadOnly: 'Read-only analysis only. No HR draft was changed or data applied.',
    importMismatch: 'The file extension does not match the detected content format.',
    invalidFormat: 'The file is not a supported HR-MOCEF JSON or Markdown document.',
    invalidContract: 'The document does not satisfy the supported HR-MOCEF contract.',
    invalidUtf8: 'The file is not valid UTF-8 and cannot be safely read.',
    tooLarge: 'The file exceeds the 1 MiB limit. No file content was processed.',
    semanticNotVerified: 'Not fully verified',
    semanticWarning: 'Warning',
  },
};

async function waitForExportReady(page) {
  await page.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
}

async function clearExportSelection(page) {
  const clear = page.locator('[data-hr-data-clear-selection]');
  if (await clear.isEnabled()) await clear.click();
}

async function downloadBuffer(page, buttonName) {
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: buttonName, exact: true }).click();
  const download = await downloadPromise;
  const filePath = await download.path();
  assert.ok(filePath, 'local synthetic export download path exists');
  return { name: download.suggestedFilename(), buffer: await readFile(filePath) };
}

async function importBuffer(page, name, mimeType, buffer) {
  await page.locator('[data-hr-import-file-input]').setInputFiles({ name, mimeType, buffer });
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/tests/e2e/hr-mocef-w2-export-harness.html?lang=en`);
      if (response.ok) { ready = true; break; }
    } catch { /* local Vite is starting */ }
    await delay(250);
  }
  assert.equal(ready, true, 'local Vite W2 export harness becomes ready');
  browser = await chromium.launch({ headless: true });

  for (const language of languages) {
    const labels = roleName[language];
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const apiRequests = [];
    const externalRequests = [];
    const consoleErrors = [];
    const pageErrors = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname.startsWith('/api/')) apiRequests.push(request.url());
      if (['http:', 'https:'].includes(url.protocol) && url.origin !== baseUrl) externalRequests.push(request.url());
    });
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.addInitScript((lang) => {
      window.__hrMocefW3Audit = { storageWrites: [], createdUrls: [] };
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function patchedSetItem(key, value) {
        if (this === window.localStorage || this === window.sessionStorage) window.__hrMocefW3Audit.storageWrites.push(key);
        return setItem.call(this, key, value);
      };
      const createObjectURL = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => {
        const url = createObjectURL(blob);
        window.__hrMocefW3Audit.createdUrls.push({ url, size: blob.size, type: blob.type });
        return url;
      };
      localStorage.setItem('mj-lang', lang);
      localStorage.setItem('mj-demo-mode-open', 'true');
    }, language);

    await page.goto(`${baseUrl}/tests/e2e/hr-mocef-w2-export-harness.html?lang=${language}`, { waitUntil: 'load' });
    const workspace = page.locator('[data-hr-data-workspace]');
    await workspace.waitFor({ state: 'visible' });
    const requestBaseline = { api: apiRequests.length, external: externalRequests.length };
    const storageBaseline = await page.evaluate(() => window.__hrMocefW3Audit.storageWrites.length);

    // Generate actual W2 UI exports (all 9 categories and all fixture datasets/fields).
    await workspace.getByRole('button', { name: labels.selectAllCategories, exact: true }).click();
    await workspace.getByRole('button', { name: labels.selectAllDatasets, exact: true }).click();
    for (const field of await workspace.locator('[data-hr-dataset] .hr-data-workspace__fields input[type="checkbox"]').all()) {
      if (!(await field.isChecked())) await field.check();
    }
    await waitForExportReady(page);
    await workspace.locator('[data-hr-export-format="json"]').check();
    const jsonFile = await downloadBuffer(page, labels.downloadJson);
    const generatedJson = JSON.parse(jsonFile.buffer.toString('utf8'));
    assert.equal(generatedJson.schemaVersion, 1);
    assert.equal(new Set(generatedJson.datasets.map((dataset) => dataset.category)).size, 9);
    results.generatedW2Files.push({ language, format: 'json', fileName: jsonFile.name, bytes: jsonFile.buffer.byteLength, categories: 9, datasets: generatedJson.datasets.length });

    await workspace.locator('[data-hr-export-format="markdown"]').check();
    const markdownFile = await downloadBuffer(page, labels.downloadMarkdown);
    const generatedMarkdown = markdownFile.buffer.toString('utf8');
    assert.equal((generatedMarkdown.match(/^## Maschinendaten$/gim) || []).length, 1);
    assert.ok(generatedMarkdown.includes('mays.hr-workspace-exchange'));
    results.generatedW2Files.push({ language, format: 'markdown', fileName: markdownFile.name, bytes: markdownFile.buffer.byteLength, categories: 9 });

    // Actual W2-generated JSON, across all requested viewports and languages.
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      await workspace.locator('[data-hr-import-clear]').click().catch(() => undefined);
      await importBuffer(page, jsonFile.name, 'application/json', jsonFile.buffer);
      await page.locator('[data-hr-import-contract-status="VALID"]').waitFor({ state: 'visible' });
      assert.equal(await page.locator('[data-hr-import-format-status="VALID"]').count(), 1, `${language}/${width}: format valid`);
      assert.equal(await page.locator('[data-hr-import-category]').count(), 9, `${language}/${width}: all nine categories visible`);
      assert.equal(await page.locator('[data-hr-import-dataset]').count(), generatedJson.datasets.length, `${language}/${width}: all imported datasets visible`);
      assert.equal(await page.locator('[data-hr-import-semantic-status="NOT_FULLY_VERIFIED"]').count(), 1, `${language}/${width}: uncovered reference classes are explicit`);
      const displayedCounts = await workspace.locator('[data-hr-import-file-info] > div').evaluateAll((items) => Object.fromEntries(items.map((item) => [
        item.querySelector('dt')?.textContent?.trim() ?? '',
        item.querySelector('dd')?.textContent?.trim() ?? '',
      ])));
      assert.equal(displayedCounts[labels.categoriesLabel], String(new Set(generatedJson.datasets.map((dataset) => dataset.category)).size));
      assert.equal(displayedCounts[labels.datasetsLabel], String(generatedJson.datasets.length));
      assert.equal(displayedCounts[labels.fieldsLabel], String(generatedJson.datasets.reduce((total, dataset) => total + dataset.includedFields.length, 0)));
      assert.ok((await workspace.locator('[data-hr-export-dataset-count]').textContent())?.trim(), `${language}/${width}: W2 export selection remains present`);
      assert.equal(await workspace.getByRole('button', { name: /apply|replace|merge/i }).count(), 0, `${language}/${width}: no W3 Apply action`);
      assert.equal((await workspace.locator('[data-hr-import-file-info]').textContent())?.includes(jsonFile.name), true, `${language}/${width}: generated W2 file metadata shown`);
      assert.equal((await workspace.locator('[data-hr-import-read-only-result]').textContent())?.includes(labels.importReadOnly), true, `${language}/${width}: explicit read-only result`);
      const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
      assert.ok(overflow <= 1, `${language}/${width}: no horizontal overflow (got ${overflow})`);
      results.viewportLanguageCells.push({ language, width, overflow, semantic: 'NOT_FULLY_VERIFIED', categories: 9, file: jsonFile.name });
      if (width === 320 || width === 1440) {
        await page.screenshot({ path: evidencePath(`w3-${language}-${width}-actual-w2-json-preview.png`), fullPage: true });
      }
    }

    // Actual W2-generated Markdown is independently re-read in the UI.
    await workspace.locator('[data-hr-import-clear]').click();
    await importBuffer(page, markdownFile.name, 'text/markdown', markdownFile.buffer);
    await page.locator('[data-hr-import-contract-status="VALID"]').waitFor({ state: 'visible' });
    assert.equal(await workspace.locator('[data-hr-import-format-status="VALID"]').count(), 1);
    assert.equal(await workspace.locator('[data-hr-import-category]').count(), 9);
    results.importScenarios.push({ language, scenario: 'actual-w2-markdown', result: 'PASS', file: markdownFile.name });

    await workspace.locator('[data-hr-import-clear]').click();
    await importBuffer(page, jsonFile.name.replace(/\.json$/i, '.md'), 'application/json', jsonFile.buffer);
    await page.locator('[data-hr-import-error="INVALID_FORMAT"]').waitFor({ state: 'visible' });
    assert.ok((await workspace.locator('[data-hr-import-error]').textContent())?.includes(labels.importMismatch));
    assert.equal(await workspace.locator('[data-hr-import-content]').count(), 0);
    results.importScenarios.push({ language, scenario: 'extension-content-mismatch', result: 'REJECTED' });

    await workspace.locator('[data-hr-import-clear]').click();
    const wrongVersion = { ...generatedJson, schemaVersion: 999 };
    await importBuffer(page, 'unsupported-version.json', 'application/json', Buffer.from(JSON.stringify(wrongVersion)));
    await page.locator('[data-hr-import-error="INVALID_FORMAT"]').waitFor({ state: 'visible' });
    assert.ok((await workspace.locator('[data-hr-import-error]').textContent())?.includes(labels.invalidFormat));
    results.importScenarios.push({ language, scenario: 'unsupported-contract-version', result: 'REJECTED' });

    await workspace.locator('[data-hr-import-clear]').click();
    await importBuffer(page, 'invalid-utf8.json', 'application/json', Buffer.from([0xc3, 0x28]));
    await page.locator('[data-hr-import-error="INVALID_FILE"]').waitFor({ state: 'visible' });
    assert.ok((await workspace.locator('[data-hr-import-error]').textContent())?.includes(labels.invalidUtf8));
    results.importScenarios.push({ language, scenario: 'invalid-utf8', result: 'REJECTED' });

    await workspace.locator('[data-hr-import-clear]').click();
    await importBuffer(page, 'oversize.json', 'application/json', Buffer.alloc(1024 * 1024 + 1, 0x20));
    await page.locator('[data-hr-import-error="INVALID_FILE"]').waitFor({ state: 'visible' });
    assert.ok((await workspace.locator('[data-hr-import-error]').textContent())?.includes(labels.tooLarge));
    assert.equal(await workspace.locator('[data-hr-import-content]').count(), 0);
    results.importScenarios.push({ language, scenario: 'oversize-raw-file', result: 'REJECTED' });

    // Reset generation clears the preview; import itself caused no storage/API/external requests.
    await workspace.locator('[data-hr-import-clear]').click();
    await importBuffer(page, jsonFile.name, 'application/json', jsonFile.buffer);
    await page.locator('[data-hr-import-content]').waitFor({ state: 'visible' });
    await page.locator('[data-harness-reset]').click();
    await page.locator('[data-hr-import-content]').waitFor({ state: 'detached' });
    const after = await page.evaluate(() => ({
      storageWrites: window.__hrMocefW3Audit.storageWrites.slice(),
      createdUrls: window.__hrMocefW3Audit.createdUrls.length,
    }));
    const storageWritesDuringImport = after.storageWrites.slice(storageBaseline);
    assert.equal(apiRequests.length, requestBaseline.api, `${language}: import added no API requests`);
    assert.equal(externalRequests.length, requestBaseline.external, `${language}: import added no external requests`);
    assert.deepEqual(storageWritesDuringImport, [], `${language}: import added no local/session storage writes`);
    assert.ok(after.createdUrls >= 2, `${language}: only W2 export downloads created object URLs`);
    assert.deepEqual(consoleErrors, [], `${language}: no console errors`);
    assert.deepEqual(pageErrors, [], `${language}: no page errors`);
    results.importScenarios.push({
      language,
      scenario: 'reset-generation-and-no-storage-or-network',
      result: 'PASS',
      apiRequests: apiRequests.length - requestBaseline.api,
      externalRequests: externalRequests.length - requestBaseline.external,
      storageWritesDuringImport,
      preImportStorageWrites: storageBaseline,
    });

    // Export an actual W2 HR-REP-only partial package. Its metric sourceDatasetIds
    // points to the omitted process package; W3 must disclose the known warning and
    // the broader not-fully-verified state without disabling read-only preview.
    await clearExportSelection(page);
    await workspace.locator('[data-hr-data-category="HR-REP"]').click();
    const reportDataset = workspace.locator('[data-hr-dataset="dataset-report-01"]');
    await reportDataset.locator('> label input[type="checkbox"]').check();
    await reportDataset.locator('.hr-data-workspace__fields input[type="checkbox"]').first().check();
    await waitForExportReady(page);
    await workspace.locator('[data-hr-export-format="json"]').check();
    const partialReport = await downloadBuffer(page, labels.downloadJson);
    const partialDocument = JSON.parse(partialReport.buffer.toString('utf8'));
    assert.deepEqual(partialDocument.supportedCategories, ['HR-REP']);
    results.generatedW2Files.push({ language, format: 'json-partial-hr-rep', fileName: partialReport.name, bytes: partialReport.buffer.byteLength, categories: 1 });
    await importBuffer(page, partialReport.name, 'application/json', partialReport.buffer);
    await page.locator('[data-hr-import-semantic-status="NOT_FULLY_VERIFIED"]').waitFor({ state: 'visible' });
    const hrRepWarning = page.locator('[data-hr-import-finding="WARNING"]');
    await hrRepWarning.waitFor({ state: 'visible' });
    const hrRepWarningText = await hrRepWarning.textContent();
    assert.ok(hrRepWarningText?.includes(labels.semanticWarning));
    assert.ok(hrRepWarningText?.includes('metrics[].sourceDatasetIds'));
    assert.ok(hrRepWarningText?.includes('dataset-process-01'));
    assert.equal(await page.locator('[data-hr-import-content]').count(), 1, `${language}: contract-valid HR-REP partial remains available read-only`);
    results.importScenarios.push({ language, scenario: 'actual-w2-hr-rep-partial-reference-warning', result: 'PASS_READ_ONLY_WARNING', warning: 'metrics[].sourceDatasetIds' });

    const harnessAfterImport = await page.evaluate(() => ({
      storageWrites: window.__hrMocefW3Audit.storageWrites.length,
      createdUrls: window.__hrMocefW3Audit.createdUrls.length,
    }));
    assert.equal(apiRequests.length, requestBaseline.api, `${language}: W2-generated import scenarios added no API requests`);
    assert.equal(externalRequests.length, requestBaseline.external, `${language}: W2-generated import scenarios added no external requests`);
    assert.equal(harnessAfterImport.storageWrites, storageBaseline, `${language}: W2-generated import scenarios added no persistent storage writes`);

    // The regular local HR shell: prove file preview never changes a native HR draft,
    // leaves no import preview when Data Exchange/HR workspace is exited, and makes no
    // new requests/storage writes while the file is analyzed.
    await page.goto(`${baseUrl}/profil`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: labels.settings, exact: true }).click();
    const workspaceLabel = labels.hrWorkspace.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await page.getByRole('radio', { name: new RegExp(workspaceLabel) }).check();
    await page.getByRole('heading', { name: labels.hrWorkspace }).waitFor();
    const navCard = page.locator('.hr-workspace-shell__nav-card');
    const chooseHrModule = async (id, label) => {
      await navCard.getByRole('button', { name: label, exact: true }).click();
      await page.locator(`[data-hr-module="${id}"]:not([hidden])`).waitFor({ state: 'visible' });
    };
    await chooseHrModule('recruiting', language === 'de' ? 'Recruiting' : 'Recruiting');
    const jobTitle = page.locator('[data-hr-module="recruiting"] #hr-search-job-field-title');
    await jobTitle.fill(`Synthetic W3 isolation ${language}`);
    const draftBefore = await jobTitle.inputValue();
    await chooseHrModule('dataExchange', labels.dataExchange);
    const shellWorkspace = page.locator('[data-hr-module="dataExchange"] [data-hr-data-workspace]');
    const shellImportInput = shellWorkspace.locator('[data-hr-import-file-input]');
    await shellImportInput.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    assert.equal(await shellImportInput.evaluate((input) => document.activeElement === input), true, `${language}: native file input is keyboard-reachable`);
    const shellBaseline = {
      api: apiRequests.length,
      external: externalRequests.length,
      storage: await page.evaluate(() => window.__hrMocefW3Audit.storageWrites.length),
    };
    await importBuffer(page, jsonFile.name, 'application/json', jsonFile.buffer);
    await page.locator('[data-hr-import-contract-status="VALID"]').waitFor({ state: 'visible' });
    assert.ok(await shellWorkspace.getByRole('status').count() > 0, `${language}: preview result is announced as status`);
    assert.equal(await jobTitle.inputValue(), draftBefore, `${language}: import preview does not mutate native HR job draft`);
    // W4 adds an explicit preview/apply gate to the real HR shell. This conflicting
    // preview remains blocked and never changes any local draft before confirmation.
    await shellWorkspace.locator('[data-hr-import-apply-plan]').waitFor({ state: 'visible' });
    assert.equal(await shellWorkspace.locator('[data-hr-import-apply-entry="KONFLIKT"]').count() > 0, true, `${language}: shell W4 preview exposes conflict`);
    assert.equal(await shellWorkspace.locator('[data-hr-import-apply-button]').isDisabled(), true, `${language}: conflicting shell preview keeps Apply disabled`);
    assert.equal(await jobTitle.inputValue(), draftBefore, `${language}: W4 shell preview still does not mutate native HR job draft`);
    const shellAfterImport = {
      api: apiRequests.length,
      external: externalRequests.length,
      storage: await page.evaluate(() => window.__hrMocefW3Audit.storageWrites.length),
    };
    assert.equal(shellAfterImport.api, shellBaseline.api, `${language}: regular-shell import added no API requests`);
    assert.equal(shellAfterImport.external, shellBaseline.external, `${language}: regular-shell import added no external requests`);
    assert.equal(shellAfterImport.storage, shellBaseline.storage, `${language}: regular-shell import added no persistent storage write`);
    await chooseHrModule('communication', language === 'de' ? 'Kommunikation' : 'Communication');
    await page.locator('[data-hr-module="dataExchange"] [data-hr-import-content]').waitFor({ state: 'detached' });
    await chooseHrModule('dataExchange', labels.dataExchange);
    assert.equal(await page.locator('[data-hr-module="dataExchange"] [data-hr-import-content]').count(), 0, `${language}: no preview restored after module switch`);
    await navCard.getByRole('button', { name: language === 'de' ? 'Zurück zu Karriere' : 'Return to Career', exact: true }).click();
    await page.getByRole('radio', { name: new RegExp(workspaceLabel) }).check();
    await page.getByRole('heading', { name: labels.hrWorkspace }).waitFor();
    await chooseHrModule('dataExchange', labels.dataExchange);
    assert.equal(await page.locator('[data-hr-module="dataExchange"] [data-hr-import-content]').count(), 0, `${language}: Career/HR switch does not restore sensitive preview`);
    results.importScenarios.push({
      language,
      scenario: 'regular-hr-shell-w4-preview-conflict-no-draft-write-module-and-workspace-reset',
      result: 'PASS',
      apiRequestsDuringImport: shellAfterImport.api - shellBaseline.api,
      externalRequestsDuringImport: shellAfterImport.external - shellBaseline.external,
      storageWritesDuringImport: shellAfterImport.storage - shellBaseline.storage,
      nativeDraftUnchanged: true,
      conflictApplyDisabled: true,
      previewNotRestored: true,
    });
    await context.close();
  }

  const report = {
    taskId: 'M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01',
    sourceHead: '1ff250da65955e36356b20ee01fe07950bc672fd',
    phase: 'W3_IMPORT',
    data: 'synthetic-only, generated by existing W2 export UI',
    results,
  };
  await writeFile(evidencePath('w3-import-result.json'), `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
  console.log(`W3 IMPORT BROWSER: PASS — ${results.viewportLanguageCells.length} viewport/language cells, ${results.generatedW2Files.length} actual W2-generated files, ${results.importScenarios.length} scenarios, no API/external/storage writes`);
  console.log(`W3 IMPORT EVIDENCE: ${evidencePath('w3-import-result.json')}`);
} catch (error) {
  results.errors.push(error instanceof Error ? error.message : String(error));
  await writeFile(evidencePath('w3-import-failure.json'), `${JSON.stringify(results, null, 2)}\n`, { mode: 0o600 }).catch(() => undefined);
  throw error;
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
