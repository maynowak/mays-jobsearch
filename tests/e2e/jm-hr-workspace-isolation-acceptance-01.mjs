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
    await chooseHrModule('hrIntelligence', 'HR-Intelligenz', width);
    await page.locator('[data-hr-module="hrIntelligence"]').getByRole('heading', { name: 'Interviewvorbereitung' }).waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      false,
      `no HR intelligence/interview overflow at ${width}px`,
    );
    await chooseHrModule('communication', 'Kommunikation', width);
    await page.locator('[data-hr-module="communication"]').getByRole('heading', { name: 'HR-Kommunikationsvorlagen' }).waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      false,
      `no communication overflow at ${width}px`,
    );
    await page.screenshot({ path: join(screenshotDir, `communication-${width}.png`), fullPage: true });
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

  // MAYS-HR-FUNCTIONAL-EXPANSION-ORCHESTRA-02: integrated functional modules (DE default, desktop).
  const recruitingModule = page.locator('[data-hr-module="recruiting"]');
  await recruitingModule.getByRole('heading', { name: 'New-Work-Intelligenz' }).waitFor();
  assert.equal(await recruitingModule.locator('[data-hr-work-dimension]').count(), 8, 'all eight work dimensions are reviewed');
  const originalBeforeWork = await recruitingModule.locator('[data-hr-job-field="originalDescription"] textarea').inputValue();
  await recruitingModule.locator('[data-hr-work-review="workingTime"]').click();
  const workDialog = recruitingModule.getByRole('dialog');
  await workDialog.waitFor();
  assert.equal(await workDialog.locator('[data-hr-work-apply]').isDisabled(), true, 'confirmed text requires a non-default verified proposal');
  await workDialog.locator('[data-hr-work-use-suggestion]').click();
  assert.equal(await workDialog.locator('[data-hr-work-apply]').isDisabled(), false, 'suggested wording is only staged, not applied');
  await workDialog.locator('[data-hr-work-proposed]').fill('Synthetische, bestätigte Arbeitszeit: 32 bis 40 Stunden pro Woche.');
  await workDialog.locator('[data-hr-work-apply]').click();
  assert.equal(
    (await recruitingModule.locator('[data-hr-job-field="employmentConditions"] textarea').inputValue()).includes('Synthetische, bestätigte Arbeitszeit'),
    true,
    'explicitly confirmed text is appended to the selected field',
  );
  assert.equal(
    await recruitingModule.locator('[data-hr-job-field="originalDescription"] textarea').inputValue(),
    originalBeforeWork,
    'original description stays unchanged after confirmed addition',
  );

  await chooseHrModule('communication', 'Kommunikation', 1440);
  const communicationModule = page.locator('[data-hr-module="communication"]');
  await communicationModule.getByRole('heading', { name: 'HR-Kommunikationsvorlagen' }).waitFor();
  await communicationModule.locator('[data-hr-communication-template-select]').selectOption('respectfulRejection');
  const previewSubject = communicationModule.locator('[data-hr-communication-preview-subject]');
  const previewBody = communicationModule.locator('[data-hr-communication-preview-body]');
  await previewBody.waitFor();
  assert.equal((await previewSubject.textContent() ?? '').includes('{{'), false, 'synthetic demo values resolve subject placeholders');
  assert.equal((await previewBody.textContent() ?? '').includes('{{'), false, 'synthetic demo values resolve body placeholders');
  await communicationModule.locator('[data-hr-communication-subject-input]').fill('Synthetischer Betreff zur Prüfung');
  assert.equal(await previewSubject.textContent(), 'Synthetischer Betreff zur Prüfung', 'preview follows the edited subject');
  await communicationModule.locator('[data-hr-communication-template-select]').selectOption('applicationAcknowledgement');
  await communicationModule.locator('[data-hr-communication-body-input]').fill('Synthetischer Eingangsbestätigungsentwurf');
  await communicationModule.locator('[data-hr-communication-template-select]').selectOption('respectfulRejection');
  assert.equal(await communicationModule.locator('[data-hr-communication-subject-input]').inputValue(), 'Synthetischer Betreff zur Prüfung', 'per-template subject draft is preserved');
  await communicationModule.locator('[data-hr-communication-template-select]').selectOption('applicationAcknowledgement');
  assert.equal(await communicationModule.locator('[data-hr-communication-body-input]').inputValue(), 'Synthetischer Eingangsbestätigungsentwurf', 'per-template body draft is preserved');
  await communicationModule.locator('[data-hr-communication-template-select]').selectOption('respectfulRejection');
  await communicationModule.locator('[data-hr-communication-reset]').click();
  assert.notEqual(await previewSubject.textContent(), 'Synthetischer Betreff zur Prüfung', 'reset restores the template subject');
  await communicationModule.locator('[data-hr-communication-copy]').click();
  const copyStatus = communicationModule.locator('[data-hr-communication-copy-status]');
  await copyStatus.waitFor();
  assert.equal(
    ['copied', 'unavailable'].includes(await copyStatus.getAttribute('data-hr-communication-copy-status') ?? ''),
    true,
    'local copy reports copied or unavailable gracefully without sending',
  );

  await chooseHrModule('processManagement', 'Prozessmanagement', 1440);
  const processModule = page.locator('[data-hr-module="processManagement"]');
  await processModule.getByRole('heading', { name: 'HR-Prozessintelligenz' }).waitFor();
  const dashboard = processModule.locator('[data-hr-bureaucracy-dashboard]');
  await dashboard.getByRole('heading', { name: 'Bürokratie-Dashboard' }).waitFor();
  assert.equal(await dashboard.locator('[data-hr03-dashboard-metric]').count(), 13, 'dashboard reports all requested calculated/estimated/unavailable measures');
  assert.equal(await dashboard.locator('[data-hr03-dashboard-metric="totalActivities"]').getAttribute('data-basis'), 'calculated');
  assert.equal(await dashboard.locator('[data-hr03-dashboard-metric="estimatedManualProcessingDays"]').getAttribute('data-basis'), 'estimated');
  assert.equal(await dashboard.locator('[data-hr03-dashboard-metric="approvalWaitingTimeDays"]').getAttribute('data-basis'), 'unavailable');
  assert.equal((await dashboard.locator('[data-hr03-dashboard-metric="approvalWaitingTimeDays"] [data-hr03-dashboard-value]').textContent() ?? '').trim(), '—');
  assert.equal((await processModule.textContent() ?? '').includes('stage:'), false, 'dashboard/process analysis does not show internal stage identifiers');
  const redundancyPanel = processModule.locator('[data-testid="hr-redundancy-panel"]');
  await redundancyPanel.getByRole('heading', { name: 'Prozess-Redundanzprüfung' }).waitFor();
  assert.equal(
    await redundancyPanel.locator('[data-testid="hr-redundancy-original"], [data-testid="hr-redundancy-proposal"]').count(),
    0,
    'embedded redundancy panel reuses the parent comparison editors',
  );
  assert.equal(await processModule.locator('.hr-alpha-process__compare').count(), 1, 'process comparison stays single-instance');
  const approvalPanel = processModule.locator('[data-testid="hr-approval-workflow-panel"]');
  assert.equal(await approvalPanel.locator('[data-testid="hr-approval-stage"]').count(), 1, 'approval stages derive from approval-required steps');
  await approvalPanel.locator('[data-testid="hr-approval-mode-parallel-approval"]').click();
  assert.equal(await approvalPanel.locator('[data-testid="hr-approval-stage"]').first().getAttribute('data-mode'), 'parallel', 'sequential/parallel toggle is local and explainable');
  const deadlineModule = processModule.locator('[data-hr-deadline-workspace]');
  await deadlineModule.getByRole('heading', { name: 'Fristen- und Abhängigkeitsanalyse' }).waitFor();
  assert.equal(await deadlineModule.locator('[data-hr-deadline-badge-kind="confirmed"]').count() >= 1, true, 'confirmed deadlines are explicitly labelled');
  assert.equal(await deadlineModule.locator('[data-hr-deadline-badge-kind="estimate"]').count() >= 1, true, 'estimated deadlines are explicitly distinguished');
  const dueInput = deadlineModule.locator('[data-hr-deadline-due-input="deadline-intake"]');
  await dueInput.fill('2027-01-08');
  const originalStepTitle = processModule.locator('.hr-alpha-process__compare > article').first().locator('fieldset input').first();
  await originalStepTitle.fill('Synthetically updated intake source');
  assert.equal(await deadlineModule.locator('[data-hr-deadline-activity="deadline-intake"] input').first().inputValue(), 'Synthetically updated intake source', 'deadline source-derived title synchronizes');
  assert.equal(await dueInput.inputValue(), '2027-01-08', 'user-edited due date survives source process updates');

  const notificationDependencies = deadlineModule.locator('[data-hr-deadline-dependencies-input="deadline-notify"]');
  await notificationDependencies.fill('synthetic-unknown-dependency');
  const resolveUnknown = deadlineModule.locator('[data-hr-deadline-resolve-dependency="deadline-notify:synthetic-unknown-dependency"]');
  await resolveUnknown.click();
  await deadlineModule.getByRole('alertdialog').waitFor();
  await deadlineModule.locator('[data-hr-deadline-cancel-resolution]').click();
  assert.equal(await notificationDependencies.inputValue(), 'synthetic-unknown-dependency', 'cancel leaves invalid reference untouched');
  await resolveUnknown.click();
  await deadlineModule.locator('[data-hr-deadline-confirm-resolution]').click();
  assert.equal(await notificationDependencies.inputValue(), '', 'reference changes only after explicit confirmation');

  await processModule.locator('[data-hr-process-reset]').click();
  assert.equal(await deadlineModule.locator('[data-hr-deadline-due-input="deadline-intake"]').inputValue(), '2026-11-24', 'demo reset restores the deterministic deadline draft');
  assert.equal(await approvalPanel.locator('[data-testid="hr-approval-stage"]').first().getAttribute('data-mode'), 'sequential', 'demo reset restores local approval mode');

  await deadlineModule.locator('[data-hr-deadline-due-input="deadline-intake"]').fill('2000-01-01');
  assert.equal(
    await deadlineModule.locator('[data-hr-deadline-section="overdue"] [data-hr-deadline-issue]').count() >= 1,
    true,
    'overdue activity is detected from explicit ISO dates',
  );

  await chooseHrModule('hrIntelligence', 'HR-Intelligenz', 1440);
  const intelligenceModule = page.locator('[data-hr-module="hrIntelligence"]');
  const interviewWorkspace = intelligenceModule.locator('[data-hr-interview-workspace]');
  await interviewWorkspace.getByRole('heading', { name: 'Interviewvorbereitung' }).waitFor();
  await interviewWorkspace.locator('[data-hr-interview-load-example]').click();
  await interviewWorkspace.locator('[data-hr-interview-question-group="technical"]').waitFor();
  assert.equal(await interviewWorkspace.locator('[data-hr-interview-question]').count() >= 1, true, 'deterministic interview questions are generated from requirements');
  assert.equal(await interviewWorkspace.locator('[data-hr-interview-requirement]').count() >= 1, true, 'questions reference their job requirement source');
  assert.equal(await interviewWorkspace.locator('[data-hr-interview-agenda-item]').count() >= 1, true, 'editable agenda items are offered');
  const durationMinutes = Number(await interviewWorkspace.locator('[data-hr-interview-suggested-duration]').getAttribute('data-hr-interview-minutes'));
  assert.equal(durationMinutes > 0, true, 'suggested duration derives from the editable agenda');
  const agendaTitle = interviewWorkspace.locator('[data-hr-interview-agenda-title-input="interview-agenda-introduction"]');
  await agendaTitle.fill('Synthetische Agenda bleibt erhalten');
  assert.equal(
    (await recruitingModule.locator('[data-hr-job-field="originalDescription"] textarea').inputValue()).includes('Synthetische Demo-Stelle für barrierearme Webanwendungen'),
    true,
    'interview example stays synthetic and populates the shared draft',
  );

  await page.setViewportSize({ width: 320, height: 1000 });
  await page.locator('#hr-dashboard-section-select').selectOption('hrIntelligence');
  await page.getByRole('heading', { name: 'Anforderungsintelligenz' }).waitFor();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.getByRole('heading', { name: 'HR Intelligence' }).waitFor();
  assert.equal(await agendaTitle.inputValue(), 'Synthetische Agenda bleibt erhalten', 'DE/EN switch preserves edited interview agenda');
  assert.equal(await interviewWorkspace.locator('[data-hr-interview-question-text]').first().textContent().then((text) => text?.includes('How would') ?? false), true, 'generated interview questions use English after language switch');
  await chooseHrModule('communication', 'Communication', 1440);
  await communicationModule.locator('[data-hr-communication-subject-input]').fill('Draft survives Career and HR switches');
  await page.getByRole('button', { name: 'Return to Career' }).waitFor();
  await page.setViewportSize({ width: 320, height: 1000 });
  await page.locator('#hr-dashboard-section-select').selectOption('back-to-career');
  await page.getByRole('radio', { name: /Career/ }).waitFor();
  await page.getByRole('radio', { name: /HR/ }).check();
  await page.locator('#hr-dashboard-section-select').selectOption('communication');
  assert.equal(
    await communicationModule.locator('[data-hr-communication-subject-input]').inputValue(),
    'Draft survives Career and HR switches',
    'communication draft survives the mounted Career/HR roundtrip',
  );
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
