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
const configuredEvidenceDir = process.env.MOCEF_W5_EVIDENCE_DIR
  ? path.resolve(process.env.MOCEF_W5_EVIDENCE_DIR)
  : '';
const evidenceDir = configuredEvidenceDir || await mkdtemp(path.join(tmpdir(), 'mocef-w5-integrated-evidence-'));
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
  integratedViewportLanguageCells: [],
  scenarios: [],
  screenshots: [],
  generatedSourceFiles: [],
  errors: [],
};

const labelsByLanguage = {
  de: {
    settings: 'Einstellungen',
    hrWorkspace: 'Personalwesen (HR)',
    dataExchange: 'Datenaustausch',
    importTitle: 'Importvorschau',
    appliedNotice: 'Die ausgewählten Daten wurden nur im Arbeitsspeicher übernommen. Nichts wurde gespeichert oder gesendet.',
    otherLanguage: 'en',
  },
  en: {
    settings: 'Settings',
    hrWorkspace: 'Human Resources (HR)',
    dataExchange: 'Data Exchange',
    importTitle: 'Import preview',
    appliedNotice: 'The selected data was applied in memory only. Nothing was saved or sent.',
    otherLanguage: 'de',
  },
};
const importTitleByLanguage = { de: 'Importvorschau', en: 'Import preview' };

async function generateSourceExport(browser, language) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.addInitScript((lang) => {
    localStorage.setItem('mj-lang', lang);
  }, language);
  await page.goto(`${baseUrl}/tests/e2e/hr-mocef-w2-export-harness.html?lang=${language}`, { waitUntil: 'load' });
  const workspace = page.locator('[data-hr-data-workspace]');
  await workspace.waitFor({ state: 'visible' });
  await workspace.locator('[data-hr-data-select-all-categories]').click();
  await workspace.locator('[data-hr-data-select-all-datasets]').click();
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
  await page.locator('.hr-workspace-shell__nav-card').getByRole('button', { name: labels.dataExchange, exact: true }).click();
  await page.locator('[data-hr-module="dataExchange"]:not([hidden])').waitFor({ state: 'visible' });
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

async function switchLanguage(page, targetLanguage) {
  const targetLabel = targetLanguage.toUpperCase();
  const directButton = page.getByRole('button', { name: targetLabel, exact: true });
  if (await directButton.isVisible()) {
    await directButton.click();
  } else {
    await page.locator('button.burger').click();
    await page.locator('.mobile-lang').getByRole('button', { name: targetLabel, exact: true }).click();
    await page.keyboard.press('Escape');
  }
  await page.waitForFunction((expected) => {
    const title = document.querySelector('#hr-data-workspace-import-title');
    return localStorage.getItem('mj-lang') === expected.language && title?.textContent?.trim() === expected.title;
  }, { language: targetLanguage, title: importTitleByLanguage[targetLanguage] });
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
      const labels = labelsByLanguage[language];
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
      const expectedState = {
        jobTitle: sourceJob.content.title,
        subject: sourceCommunication.content.templates[0].subject,
        body: sourceCommunication.content.templates[0].body,
        dueDate: sourceDeadline.content.activities.find((activity) => activity.id === 'deadline-intake')?.dueDate
          ?? sourceDeadline.content.activities[0].dueDate,
        stepTitle: sourceProc.content.steps[0].title,
      };

      for (const width of widths) {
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
          window.__hrMocefW5Audit = { storageWrites: [], createdUrls: [] };
          const setItem = Storage.prototype.setItem;
          Storage.prototype.setItem = function patchedSetItem(key, value) {
            if (this === window.localStorage || this === window.sessionStorage) window.__hrMocefW5Audit.storageWrites.push(key);
            return setItem.call(this, key, value);
          };
          const createObjectURL = URL.createObjectURL.bind(URL);
          URL.createObjectURL = (blob) => {
            const url = createObjectURL(blob);
            window.__hrMocefW5Audit.createdUrls.push({ url, size: blob.size, type: blob.type });
            return url;
          };
          localStorage.setItem('mj-lang', lang);
          localStorage.setItem('mj-demo-mode-open', 'true');
        }, language);

        await openHrDataExchange(page, labels);
        const workspace = page.locator('[data-hr-module="dataExchange"]');
        await page.setViewportSize({ width, height: 1000 });
        const isolation = await page.evaluate(() => ({
          overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
          careerHidden: document.querySelector('[data-workspace-mode="HR"] > div:first-child')?.hidden,
          careerInert: document.querySelector('[data-workspace-mode="HR"] > div:first-child')?.inert,
          hrVisible: Boolean(document.querySelector('[data-workspace-mode="HR"] > div:last-child')?.getClientRects().length),
        }));
        assert.ok(isolation.overflow <= 1, `${language}/${width}: no horizontal overflow in HR mode (got ${isolation.overflow})`);
        assert.equal(isolation.careerHidden, true, `${language}/${width}: Career is hidden while HR is active`);
        assert.equal(isolation.careerInert, true, `${language}/${width}: Career is inert while HR is active`);
        assert.equal(isolation.hrVisible, true, `${language}/${width}: HR workspace is visible`);
        const baseline = {
          api: apiRequests.length,
          external: externalRequests.length,
          storage: await page.evaluate(() => window.__hrMocefW5Audit.storageWrites.length),
        };

        await uploadBuffer(page, sourceFile.fileName, sourceFile.buffer);
        const preview = await page.evaluate(() => ({
          newEntries: document.querySelectorAll('[data-hr-import-apply-entry="NEU"]').length,
          conflicts: document.querySelectorAll('[data-hr-import-apply-entry="KONFLIKT"]').length,
          notApplicable: document.querySelectorAll('[data-hr-import-apply-entry="NICHT_UEBERNEHMBAR"]').length,
          statusLabels: [...document.querySelectorAll('[data-hr-import-apply-status]')].map((node) => node.textContent),
          applyDisabled: document.querySelector('[data-hr-import-apply-button]')?.disabled ?? null,
          overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
        }));
        assert.ok(preview.newEntries > 0, `${language}/${width}: integrated preview has new entries`);
        assert.equal(preview.conflicts, 0, `${language}/${width}: pristine integrated preview has no conflicts`);
        assert.equal(preview.notApplicable, 5, `${language}/${width}: all five derived categories remain NICHT ÜBERNEHMBAR`);
        assert.ok(preview.statusLabels.includes('NEU'), `${language}/${width}: canonical NEU status shown`);
        assert.ok(preview.statusLabels.includes('NICHT ÜBERNEHMBAR'), `${language}/${width}: canonical NICHT ÜBERNEHMBAR status shown`);
        assert.equal(preview.applyDisabled, false, `${language}/${width}: Apply enabled after valid preview`);
        assert.ok(preview.overflow <= 1, `${language}/${width}: no overflow in integrated preview (got ${preview.overflow})`);

        // Keyboard-only gate: Enter opens dialog, focus starts on Cancel, Escape cancels safely.
        const applyButton = workspace.locator('[data-hr-import-apply-button]');
        await applyButton.focus();
        await page.keyboard.press('Enter');
        const dialog = workspace.locator('[data-hr-import-apply-dialog]');
        await dialog.waitFor({ state: 'visible' });
        assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-import-apply-cancel')), true, `${language}/${width}: dialog focus enters on Cancel`);
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'detached' });
        const stateAfterEscape = await readModuleDraftState(page);
        assert.equal(stateAfterEscape.jobTitle, '', `${language}/${width}: Escape leaves job draft unchanged`);
        assert.equal(stateAfterEscape.originalInputs.includes(expectedState.stepTitle), false, `${language}/${width}: Escape leaves process draft unchanged`);
        assert.equal(await applyButton.isVisible(), true, `${language}/${width}: Escape keeps preview visible`);

        // Keyboard-only confirmation: Enter on Apply, Tab to Confirm, Enter applies all categories atomically.
        await applyButton.focus();
        await page.keyboard.press('Enter');
        await dialog.waitFor({ state: 'visible' });
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-import-apply-confirm')), true, `${language}/${width}: Tab moves focus to Confirm`);
        await page.keyboard.press('Enter');
        await workspace.locator('[data-hr-import-status="applied"]').waitFor({ state: 'visible' });
        assert.ok((await workspace.locator('[data-hr-import-status="applied"]').textContent())?.includes(labels.appliedNotice), `${language}/${width}: applied notice shown`);
        await workspace.locator('[data-hr-import-apply-plan]').waitFor({ state: 'detached' });
        await waitForAppliedState(page, expectedState);

        if (width === 320 || width === 1440) {
          const screenshotPath = evidencePath(`w5-${language}-${width}-integrated-applied.png`);
          await workspace.locator('[data-hr-import-status="applied"]').scrollIntoViewIfNeeded();
          await page.screenshot({ path: screenshotPath, fullPage: false });
          results.screenshots.push(path.relative(evidenceDir, screenshotPath));
        }

        // Export updated local workspace and re-import it unchanged in the same integrated matrix cell.
        await workspace.locator('[data-hr-data-select-all-categories]').click();
        await workspace.locator('[data-hr-data-select-all-datasets]').click();
        for (const field of await workspace.locator('[data-hr-dataset] .hr-data-workspace__fields input[type="checkbox"]').all()) {
          if (!(await field.isChecked())) await field.check();
        }
        await page.locator('[data-hr-export-validation="valid"]').waitFor({ state: 'visible' });
        await workspace.locator('[data-hr-export-format="json"]').check();
        const downloadPromise = page.waitForEvent('download');
        await workspace.locator('[data-hr-export-download]').click();
        const download = await downloadPromise;
        const downloadPath = await download.path();
        assert.ok(downloadPath, `${language}/${width}: integrated export download path exists`);
        const exportBuffer = await readFile(downloadPath);
        const exported = JSON.parse(exportBuffer.toString('utf8'));
        assert.equal(exported.datasets.find((dataset) => dataset.category === 'HR-JOB')?.content.title, expectedState.jobTitle, `${language}/${width}: exported job title matches applied value`);
        assert.equal(
          exported.datasets.find((dataset) => dataset.category === 'HR-PROC' && dataset.content.source === 'original')?.content.steps?.[0]?.title,
          expectedState.stepTitle,
          `${language}/${width}: exported original process matches imported step`,
        );
        assert.equal(exported.datasets.find((dataset) => dataset.category === 'HR-DEAD')?.content.asOfDate, sourceDeadline.content.asOfDate, `${language}/${width}: exported deadline matches imported asOfDate`);
        const exportedTemplate = exported.datasets
          .flatMap((dataset) => dataset.content.templates ?? [])
          .find((template) => template.templateId === sourceCommunication.content.templates[0].templateId);
        assert.equal(exportedTemplate?.subject, expectedState.subject, `${language}/${width}: exported communication subject matches imported value`);

        await uploadBuffer(page, 'w5-roundtrip.json', exportBuffer);
        assert.equal(await workspace.locator('[data-hr-import-apply-blocked="NO_CHANGES"]').count(), 1, `${language}/${width}: roundtrip import is unchanged`);
        assert.equal(await workspace.locator('[data-hr-import-apply-entry="NEU"]').count(), 0, `${language}/${width}: roundtrip has zero NEU`);
        assert.equal(await workspace.locator('[data-hr-import-apply-entry="KONFLIKT"]').count(), 0, `${language}/${width}: roundtrip has zero conflicts`);
        assert.equal(await workspace.locator('[data-hr-import-apply-button]').isDisabled(), true, `${language}/${width}: roundtrip Apply remains disabled`);
        await clearImport(page);

        // Live UI language switch preserves every imported value and adds no mutation.
        await switchLanguage(page, labels.otherLanguage);
        const afterLanguageSwitch = await readModuleDraftState(page);
        assert.equal(afterLanguageSwitch.jobTitle, expectedState.jobTitle, `${language}->${labels.otherLanguage}/${width}: imported job title survives language switch`);
        assert.equal(afterLanguageSwitch.jobRequired, sourceJob.content.requiredQualifications, `${language}->${labels.otherLanguage}/${width}: imported job requirements survive language switch`);
        assert.ok(afterLanguageSwitch.originalInputs.includes(expectedState.stepTitle), `${language}->${labels.otherLanguage}/${width}: imported process step survives language switch`);
        assert.equal(afterLanguageSwitch.deadlineDue, expectedState.dueDate, `${language}->${labels.otherLanguage}/${width}: imported deadline survives language switch`);
        assert.equal(afterLanguageSwitch.communicationSubject, expectedState.subject, `${language}->${labels.otherLanguage}/${width}: imported communication subject survives language switch`);
        assert.equal(afterLanguageSwitch.communicationBody, expectedState.body, `${language}->${labels.otherLanguage}/${width}: imported communication body survives language switch`);
        const afterLayout = await page.evaluate(() => ({
          overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
          activeModule: document.querySelector('[data-hr-module="dataExchange"]')?.hasAttribute('hidden') ? 'not-dataExchange' : 'dataExchange',
        }));
        assert.ok(afterLayout.overflow <= 1, `${language}->${labels.otherLanguage}/${width}: no overflow after language switch (got ${afterLayout.overflow})`);
        assert.equal(afterLayout.activeModule, 'dataExchange', `${language}->${labels.otherLanguage}/${width}: stays in HR Data Exchange after language switch`);

        const after = await page.evaluate(() => ({
          storageWrites: window.__hrMocefW5Audit.storageWrites.slice(),
          createdUrls: window.__hrMocefW5Audit.createdUrls.length,
        }));
        const storageDuring = after.storageWrites.slice(baseline.storage);
        assert.ok(storageDuring.every((key) => key === 'mj-lang'), `${language}/${width}: only language-switch writes existing mj-lang key`);
        assert.equal(apiRequests.length, baseline.api, `${language}/${width}: integrated W5 flow added no API requests`);
        assert.equal(externalRequests.length, baseline.external, `${language}/${width}: integrated W5 flow added no external requests`);
        assert.ok(after.createdUrls >= 1, `${language}/${width}: only the export download used object URLs`);
        assert.deepEqual(consoleErrors, [], `${language}/${width}: no console errors`);
        assert.deepEqual(pageErrors, [], `${language}/${width}: no page errors`);

        results.integratedViewportLanguageCells.push({
          language,
          width,
          overflow: preview.overflow,
          newEntries: preview.newEntries,
          notApplicable: preview.notApplicable,
          keyboardEscapeNoMutation: true,
          keyboardConfirmApply: true,
          roundtripNoChanges: true,
          languageSwitchPreserved: true,
          apiRequestsDuringFlow: apiRequests.length - baseline.api,
          externalRequestsDuringFlow: externalRequests.length - baseline.external,
          storageWritesDuringFlow: storageDuring,
          overflowAfterLanguageSwitch: afterLayout.overflow,
          consoleErrors: consoleErrors.length,
          pageErrors: pageErrors.length,
        });
        await context.close();
      }
      results.scenarios.push({ language, scenario: 'integrated-import-keyboard-apply-export-reimport-language-preservation', result: 'PASS' });
    }
  } finally {
    await browser.close();
  }

  const report = {
    taskId: 'M-HR-MOCEF-IMPORT-EXPORT-COMPLETION-01',
    phase: 'W5_INTEGRATED',
    data: 'synthetic-only; W2 UI-generated source and local roundtrip export in real HR shell',
    results,
  };
  await writeFile(evidencePath('w5-integrated-result.json'), `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
  console.log(`W5 INTEGRATED BROWSER: PASS — ${results.integratedViewportLanguageCells.length} DE/EN×viewport cells, keyboard apply/cancel, roundtrip and language preservation`);
  console.log(`W5 INTEGRATED EVIDENCE: ${evidencePath('w5-integrated-result.json')}`);
} catch (error) {
  results.errors.push(error instanceof Error ? error.message : String(error));
  await writeFile(evidencePath('w5-integrated-failure.json'), `${JSON.stringify(results, null, 2)}\n`, { mode: 0o600 }).catch(() => undefined);
  throw error;
} finally {
  server.kill('SIGTERM');
}
