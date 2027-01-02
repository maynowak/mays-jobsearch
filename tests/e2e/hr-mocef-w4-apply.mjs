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
const configuredEvidenceDir = process.env.MOCEF_W4_EVIDENCE_DIR
  ? path.resolve(process.env.MOCEF_W4_EVIDENCE_DIR)
  : '';
const evidenceDir = configuredEvidenceDir || await mkdtemp(path.join(tmpdir(), 'mocef-w4-apply-evidence-'));
await mkdir(evidenceDir, { recursive: true, mode: 0o700 });
const evidencePath = (fileName) => path.resolve(evidenceDir, fileName);
const server = spawn(process.execPath, [path.join(WT, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: WT,
  stdio: 'ignore',
  env: { ...process.env, BROWSER: 'none' },
});

const widths = [320, 390, 430, 768, 1024, 1440];
const languages = ['de', 'en'];
const results = {
  viewportLanguageCells: [],
  scenarios: [],
  screenshots: [],
  generatedSourceFiles: [],
  errors: [],
};

const roleName = {
  de: {
    settings: 'Einstellungen',
    hrWorkspace: 'Personalwesen (HR)',
    recruiting: 'Recruiting',
    processManagement: 'Prozessmanagement',
    communication: 'Kommunikation',
    dataExchange: 'Datenaustausch',
    selectAllCategories: 'Alle 9 Kategorien auswählen',
    selectAllDatasets: 'Alle verfügbaren Datasets auswählen',
    downloadJson: 'JSON herunterladen',
    appliedNotice: 'Die ausgewählten Daten wurden nur im Arbeitsspeicher übernommen. Nichts wurde gespeichert oder gesendet.',
  },
  en: {
    settings: 'Settings',
    hrWorkspace: 'Human Resources (HR)',
    recruiting: 'Recruiting',
    processManagement: 'Process Management',
    communication: 'Communication',
    dataExchange: 'Data Exchange',
    selectAllCategories: 'Select all 9 categories',
    selectAllDatasets: 'Select all available datasets',
    downloadJson: 'Download JSON',
    appliedNotice: 'The selected data was applied in memory only. Nothing was saved or sent.',
  },
};

async function generateSourceExport(browser, language) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.addInitScript((lang) => {
    localStorage.setItem('mj-lang', lang);
  }, language);
  await page.goto(`${baseUrl}/tests/e2e/hr-mocef-w2-export-harness.html?lang=${language}`, { waitUntil: 'load' });
  const workspace = page.locator('[data-hr-data-workspace]');
  await workspace.waitFor({ state: 'visible' });
  const labels = roleName[language];
  await workspace.getByRole('button', { name: labels.selectAllCategories, exact: true }).click();
  await workspace.getByRole('button', { name: labels.selectAllDatasets, exact: true }).click();
  for (const field of await workspace.locator('[data-hr-dataset] .hr-data-workspace__fields input[type="checkbox"]').all()) {
    if (!(await field.isChecked())) await field.check();
  }
  await page.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
  await workspace.locator('[data-hr-export-format="json"]').check();
  const downloadPromise = page.waitForEvent('download');
  await workspace.locator('[data-hr-export-download]').click();
  const download = await downloadPromise;
  const filePath = await download.path();
  assert.ok(filePath, 'synthetic W2 source export has a download path');
  const buffer = await readFile(filePath);
  const fileName = download.suggestedFilename();
  await context.close();
  return { fileName, buffer };
}

async function openHrDataExchange(page, labels) {
  await page.goto(`${baseUrl}/profil`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: labels.settings, exact: true }).click();
  const workspaceLabel = labels.hrWorkspace.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await page.getByRole('radio', { name: new RegExp(workspaceLabel) }).check();
  await page.getByRole('heading', { name: labels.hrWorkspace }).waitFor();
  const navCard = page.locator('.hr-workspace-shell__nav-card');
  const choose = async (id, label) => {
    await navCard.getByRole('button', { name: label, exact: true }).click();
    await page.locator(`[data-hr-module="${id}"]:not([hidden])`).waitFor({ state: 'visible' });
  };
  await choose('dataExchange', labels.dataExchange);
  return { navCard, choose };
}

async function uploadBuffer(page, name, buffer) {
  const input = page.locator('[data-hr-module="dataExchange"] [data-hr-import-file-input]');
  await input.setInputFiles({ name, mimeType: 'application/json', buffer });
  const workspace = page.locator('[data-hr-module="dataExchange"]');
  await workspace.locator('[data-hr-import-contract-status="VALID"]').waitFor({ state: 'visible' });
  await workspace.locator('[data-hr-import-apply-plan]').waitFor({ state: 'visible' });
}

async function clearImport(page) {
  const workspace = page.locator('[data-hr-module="dataExchange"]');
  if (await workspace.locator('[data-hr-import-apply-plan]').count() > 0) {
    await workspace.locator('[data-hr-import-clear]').click();
    await workspace.locator('[data-hr-import-apply-plan]').waitFor({ state: 'detached' });
  }
}

async function readModuleDraftState(page) {
  return page.evaluate(() => {
    const original = document.querySelector('[data-hr-module="processManagement"] [data-hr-process-source-state="original"]');
    return {
      jobTitle: document.querySelector('#hr-search-job-field-title')?.value ?? null,
      jobRequired: document.querySelector('#hr-search-job-field-requiredQualifications')?.value ?? null,
      originalInputs: original ? [...original.querySelectorAll('input, textarea')].map((input) => input.value) : [],
      deadlineDue: document.querySelector('[data-hr-deadline-due-input="deadline-intake"]')?.value ?? null,
      communicationSubject: document.querySelector('[data-hr-communication-subject-input]')?.value ?? null,
      communicationBody: document.querySelector('[data-hr-communication-body-input]')?.value ?? null,
    };
  });
}

async function waitForAppliedState(page, expected) {
  await page.waitForFunction((values) => {
    const job = document.querySelector('#hr-search-job-field-title');
    const subject = document.querySelector('[data-hr-communication-subject-input]');
    const body = document.querySelector('[data-hr-communication-body-input]');
    const deadline = document.querySelector('[data-hr-deadline-due-input="deadline-intake"]');
    const original = document.querySelector('[data-hr-module="processManagement"] [data-hr-process-source-state="original"]');
    const originalInputs = original ? [...original.querySelectorAll('input, textarea')].map((input) => input.value) : [];
    return job?.value === values.jobTitle
      && subject?.value === values.subject
      && body?.value === values.body
      && deadline?.value === values.dueDate
      && originalInputs.some((value) => value === values.stepTitle);
  }, expected);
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
  assert.equal(ready, true, 'local Vite harness becomes ready');

  const browser = await chromium.launch({ headless: true });
  try {
    for (const language of languages) {
      const labels = roleName[language];
      const sourceFile = await generateSourceExport(browser, language);
      const source = JSON.parse(sourceFile.buffer.toString('utf8'));
      results.generatedSourceFiles.push({
        language,
        fileName: sourceFile.fileName,
        bytes: sourceFile.buffer.byteLength,
        datasets: source.datasets.length,
      });

      const sourceJob = source.datasets.find((dataset) => dataset.category === 'HR-JOB');
      const sourceProc = source.datasets.find((dataset) => dataset.category === 'HR-PROC');
      const sourceDeadline = source.datasets.find((dataset) => dataset.category === 'HR-DEAD');
      const sourceCommunication = source.datasets.find((dataset) => dataset.category === 'HR-COM');
      assert.ok(sourceJob && sourceProc && sourceDeadline && sourceCommunication, 'source fixture contains all safe apply categories');
      const expectedJobTitle = sourceJob.content.title;
      const expectedStepTitle = sourceProc.content.steps[0].title;
      const expectedDueDate = sourceDeadline.content.activities.find((activity) => activity.id === 'deadline-intake')?.dueDate
        ?? sourceDeadline.content.activities[0].dueDate;
      const sourceTemplate = sourceCommunication.content.templates[0];
      const expectedSubject = sourceTemplate.subject;
      const expectedBody = sourceTemplate.body;
      const sourceDerivedIds = source.datasets
        .filter((dataset) => ['HR-REQ', 'HR-NW', 'HR-INT', 'HR-APP', 'HR-REP'].includes(dataset.category))
        .map((dataset) => dataset.datasetId);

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
        window.__hrMocefW4Audit = { storageWrites: [], createdUrls: [] };
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function patchedSetItem(key, value) {
          if (this === window.localStorage || this === window.sessionStorage) window.__hrMocefW4Audit.storageWrites.push(key);
          return setItem.call(this, key, value);
        };
        const createObjectURL = URL.createObjectURL.bind(URL);
        URL.createObjectURL = (blob) => {
          const url = createObjectURL(blob);
          window.__hrMocefW4Audit.createdUrls.push({ url, size: blob.size, type: blob.type });
          return url;
        };
        localStorage.setItem('mj-lang', lang);
        localStorage.setItem('mj-demo-mode-open', 'true');
      }, language);

      const { choose } = await openHrDataExchange(page, labels);
      const workspace = page.locator('[data-hr-module="dataExchange"]');
      await workspace.locator('[data-hr-data-workspace]').waitFor({ state: 'visible' });
      const baseline = {
        api: apiRequests.length,
        external: externalRequests.length,
        storage: await page.evaluate(() => window.__hrMocefW4Audit.storageWrites.length),
      };
      const initialDraft = await readModuleDraftState(page);
      assert.equal(initialDraft.jobTitle, '', `${language}: job draft starts empty`);

      // 1) Preview matrix across DE/EN and all six viewports; no confirmation, no mutation.
      for (const width of widths) {
        await page.setViewportSize({ width, height: 1000 });
        await uploadBuffer(page, sourceFile.fileName, sourceFile.buffer);
        const state = await page.evaluate(() => ({
          overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
          newEntries: document.querySelectorAll('[data-hr-import-apply-entry="NEU"]').length,
          conflicts: document.querySelectorAll('[data-hr-import-apply-entry="KONFLIKT"]').length,
          notApplicable: document.querySelectorAll('[data-hr-import-apply-entry="NICHT_UEBERNEHMBAR"]').length,
          statusLabels: [...document.querySelectorAll('[data-hr-import-apply-status]')].map((node) => node.textContent),
          applyDisabled: document.querySelector('[data-hr-import-apply-button]')?.disabled ?? null,
        }));
        assert.ok(state.overflow <= 1, `${language}/${width}: no horizontal overflow (got ${state.overflow})`);
        assert.ok(state.newEntries > 0, `${language}/${width}: preview has new entries`);
        assert.equal(state.conflicts, 0, `${language}/${width}: no conflicts in pristine shell`);
        assert.ok(state.notApplicable > 0, `${language}/${width}: derived categories are explicitly not applicable`);
        assert.ok(state.statusLabels.includes('NEU'), `${language}/${width}: shows canonical NEU status`);
        assert.ok(state.statusLabels.includes('NICHT ÜBERNEHMBAR'), `${language}/${width}: shows canonical NICHT ÜBERNEHMBAR status`);
        assert.equal(state.applyDisabled, false, `${language}/${width}: pristine preview enables Apply`);
        const unchangedDraft = await readModuleDraftState(page);
        assert.deepEqual(unchangedDraft, initialDraft, `${language}/${width}: preview alone leaves every local draft unchanged`);
        results.viewportLanguageCells.push({ language, width, overflow: state.overflow, newEntries: state.newEntries, notApplicable: state.notApplicable });
        if (width === 320 || width === 1440) {
          const screenshotPath = evidencePath(`w4-${language}-${width}-apply-preview.png`);
          await workspace.locator('[data-hr-import-apply-plan]').scrollIntoViewIfNeeded();
          await page.screenshot({ path: screenshotPath, fullPage: false });
          results.screenshots.push(path.relative(evidenceDir, screenshotPath));
        }
        await clearImport(page);
      }
      await page.setViewportSize({ width: 1440, height: 1000 });

      // 2) Invalid semantic reference in a safe category blocks the entire apply.
      const invalid = structuredClone(source);
      const invalidCommunication = invalid.datasets.find((dataset) => dataset.category === 'HR-COM');
      invalidCommunication.content.templates[0].templateId = 'notAllowedTemplate';
      await uploadBuffer(page, 'invalid-template-reference.json', Buffer.from(JSON.stringify(invalid)));
      assert.equal(await workspace.locator('[data-hr-import-apply-blocked="BLOCKED_ENTRY"]').count(), 1, `${language}: invalid reference blocks apply`);
      assert.equal(await workspace.locator('[data-hr-import-apply-reason="UNKNOWN_COMMUNICATION_TEMPLATE"]').count(), 1, `${language}: unknown template reason visible`);
      assert.equal(await workspace.locator('[data-hr-import-apply-button]').isDisabled(), true, `${language}: invalid reference disables Apply`);
      assert.deepEqual(await readModuleDraftState(page), initialDraft, `${language}: invalid reference leaves drafts unchanged`);
      await clearImport(page);
      results.scenarios.push({ language, scenario: 'invalid-template-reference-blocked', result: 'PASS' });

      // 3) Existing edited job value conflicts and blocks all categories atomically.
      await choose('recruiting', labels.recruiting);
      const jobTitle = page.locator('[data-hr-module="recruiting"] #hr-search-job-field-title');
      await jobTitle.fill(`Authored local title ${language}`);
      await choose('dataExchange', labels.dataExchange);
      await uploadBuffer(page, sourceFile.fileName, sourceFile.buffer);
      assert.equal(await workspace.locator('[data-hr-import-apply-blocked="CONFLICT"]').count(), 1, `${language}: conflict blocks apply`);
      assert.equal(await workspace.locator('[data-hr-import-apply-entry="KONFLIKT"]').count() > 0, true, `${language}: conflict entry visible`);
      assert.equal(await workspace.locator('[data-hr-import-apply-button]').isDisabled(), true, `${language}: conflict disables Apply`);
      const conflictDraft = await readModuleDraftState(page);
      assert.equal(conflictDraft.jobTitle, `Authored local title ${language}`, `${language}: authored title is kept`);
      assert.equal(conflictDraft.originalInputs.includes(expectedStepTitle), false, `${language}: conflicting plan imported no process data`);
      assert.equal(conflictDraft.deadlineDue, '2026-11-24', `${language}: conflicting plan imported no deadline data`);
      assert.notEqual(conflictDraft.communicationSubject, expectedSubject, `${language}: conflicting plan imported no communication data`);
      await clearImport(page);
      await choose('recruiting', labels.recruiting);
      await jobTitle.fill('');
      await choose('dataExchange', labels.dataExchange);
      results.scenarios.push({ language, scenario: 'conflict-blocks-all-categories', result: 'PASS' });

      // 4) Cancel is safe; explicit confirmation applies all four source categories atomically.
      await uploadBuffer(page, sourceFile.fileName, sourceFile.buffer);
      await workspace.locator('[data-hr-import-apply-button]').click();
      const dialog = workspace.locator('[data-hr-import-apply-dialog]');
      await dialog.waitFor({ state: 'visible' });
      assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-import-apply-cancel')), true, `${language}: dialog initial focus is Cancel`);
      assert.ok((await dialog.textContent())?.includes('in memory') || (await dialog.textContent())?.includes('Arbeitsspeicher'), `${language}: confirmation explains in-memory scope`);
      await dialog.locator('[data-hr-import-apply-cancel]').click();
      await dialog.waitFor({ state: 'detached' });
      assert.equal(await workspace.locator('[data-hr-import-apply-button]').isVisible(), true, `${language}: cancel keeps preview`);
      assert.deepEqual(await readModuleDraftState(page), initialDraft, `${language}: cancel leaves every draft unchanged`);
      await workspace.locator('[data-hr-import-apply-button]').click();
      await dialog.waitFor({ state: 'visible' });
      await dialog.locator('[data-hr-import-apply-confirm]').click();
      await workspace.locator('[data-hr-import-status="applied"]').waitFor({ state: 'visible' });
      assert.ok((await workspace.locator('[data-hr-import-status="applied"]').textContent())?.includes(labels.appliedNotice), `${language}: applied notice shown`);
      await workspace.locator('[data-hr-import-apply-plan]').waitFor({ state: 'detached' });
      await waitForAppliedState(page, {
        jobTitle: expectedJobTitle,
        subject: expectedSubject,
        body: expectedBody,
        dueDate: expectedDueDate,
        stepTitle: expectedStepTitle,
      });
      results.scenarios.push({ language, scenario: 'cancel-no-mutation-and-confirm-atomic-apply', result: 'PASS' });

      // 5) Roundtrip: export the updated local workspace and re-import it as unchanged.
      await workspace.locator('[data-hr-data-select-all-categories]').click();
      await workspace.locator('[data-hr-data-select-all-datasets]').click();
      for (const field of await workspace.locator('[data-hr-dataset] .hr-data-workspace__fields input[type="checkbox"]').all()) {
        if (!(await field.isChecked())) await field.check();
      }
      await page.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
      await workspace.locator('[data-hr-export-format="json"]').check();
      const downloadPromise = page.waitForEvent('download');
      await workspace.locator('[data-hr-export-download]').click();
      const roundtripDownload = await downloadPromise;
      const roundtripPath = await roundtripDownload.path();
      assert.ok(roundtripPath, 'roundtrip export path exists');
      const roundtripBuffer = await readFile(roundtripPath);
      const roundtrip = JSON.parse(roundtripBuffer.toString('utf8'));
      assert.equal(roundtrip.datasets.find((dataset) => dataset.category === 'HR-JOB')?.content.title, expectedJobTitle, `${language}: exported job title matches imported value`);
      assert.equal(
        roundtrip.datasets.find((dataset) => dataset.category === 'HR-PROC' && dataset.content.source === 'original')?.content.steps?.[0]?.title,
        expectedStepTitle,
        `${language}: exported original process matches imported steps`,
      );
      assert.equal(roundtrip.datasets.find((dataset) => dataset.category === 'HR-DEAD')?.content.asOfDate, sourceDeadline.content.asOfDate, `${language}: exported deadline asOfDate matches imported value`);
      const roundtripTemplate = roundtrip.datasets
        .flatMap((dataset) => dataset.content.templates ?? [])
        .find((template) => template.templateId === sourceTemplate.templateId);
      assert.equal(roundtripTemplate?.subject, expectedSubject, `${language}: exported communication subject matches imported value`);
      assert.equal(roundtripTemplate?.body, expectedBody, `${language}: exported communication body matches imported value`);
      for (const derivedId of sourceDerivedIds) {
        assert.equal(roundtrip.datasets.some((dataset) => dataset.datasetId === derivedId), false, `${language}: derived source dataset ${derivedId} was not imported authoritatively`);
      }

      await uploadBuffer(page, 'roundtrip-export.json', roundtripBuffer);
      assert.equal(await workspace.locator('[data-hr-import-apply-blocked="NO_CHANGES"]').count(), 1, `${language}: roundtrip import offers no changes`);
      assert.equal(await workspace.locator('[data-hr-import-apply-entry="NEU"]').count(), 0, `${language}: roundtrip import has zero NEU entries`);
      assert.equal(await workspace.locator('[data-hr-import-apply-entry="KONFLIKT"]').count(), 0, `${language}: roundtrip import has zero conflicts`);
      assert.equal(await workspace.locator('[data-hr-import-apply-button]').isDisabled(), true, `${language}: roundtrip import keeps Apply disabled`);
      results.scenarios.push({ language, scenario: 'export-reimport-roundtrip-unchanged', result: 'PASS' });
      await clearImport(page);

      const after = await page.evaluate(() => ({
        storageWrites: window.__hrMocefW4Audit.storageWrites.slice(),
        createdUrls: window.__hrMocefW4Audit.createdUrls.length,
      }));
      assert.equal(apiRequests.length, baseline.api, `${language}: W4 apply flow added no API requests`);
      assert.equal(externalRequests.length, baseline.external, `${language}: W4 apply flow added no external requests`);
      assert.deepEqual(after.storageWrites.slice(baseline.storage), [], `${language}: W4 apply flow added no storage writes`);
      assert.ok(after.createdUrls >= 1, `${language}: only the download used object URLs`);
      assert.deepEqual(consoleErrors, [], `${language}: no console errors`);
      assert.deepEqual(pageErrors, [], `${language}: no page errors`);
      results.scenarios.push({
        language,
        scenario: 'no-api-external-storage-writes-and-no-errors',
        result: 'PASS',
        apiRequestsDuringW4: apiRequests.length - baseline.api,
        externalRequestsDuringW4: externalRequests.length - baseline.external,
        storageWritesDuringW4: after.storageWrites.slice(baseline.storage),
        createdObjectUrls: after.createdUrls,
      });
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const report = {
    taskId: 'M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01',
    phase: 'W4_APPLY',
    data: 'synthetic-only; W2 UI-generated source file and local roundtrip export',
    results,
  };
  await writeFile(evidencePath('w4-apply-result.json'), `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
  console.log(`W4 APPLY BROWSER: PASS — ${results.viewportLanguageCells.length} viewport/language cells, ${results.scenarios.length} scenarios, no API/external/storage writes`);
  console.log(`W4 APPLY EVIDENCE: ${evidencePath('w4-apply-result.json')}`);
} catch (error) {
  results.errors.push(error instanceof Error ? error.message : String(error));
  await writeFile(evidencePath('w4-apply-failure.json'), `${JSON.stringify(results, null, 2)}\n`, { mode: 0o600 }).catch(() => undefined);
  throw error;
} finally {
  server.kill('SIGTERM');
}
