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
    }
    if (!ready) await delay(250);
  }
  assert.equal(ready, true, 'Vite development server should become ready');
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const apiRequests = [];
  const externalRequests = [];
  const consoleErrors = [];
  const pageErrors = [];
  page.on('request', (request) => {
    const requestUrl = new URL(request.url());
    if (requestUrl.pathname.startsWith('/api/')) apiRequests.push(request.url());
    if (['http:', 'https:'].includes(requestUrl.protocol) && requestUrl.origin !== baseUrl) externalRequests.push(request.url());
  });
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => pageErrors.push(error.message));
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

  const widths = [320, 390, 430, 768, 1024, 1440];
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

  const chooseHrQuickTarget = async (id, parentId, targetId) => {
    const button = page.locator(`[data-hr-quick-target="${id}"]`);
    const group = button.locator('xpath=ancestor::details[1]');
    if (!(await group.evaluate((details) => details.open))) await group.locator('summary').click();
    await button.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction((expectedId) => document.activeElement?.id === expectedId, targetId);
    assert.equal(await page.locator(`[data-hr-module="${parentId}"]`).isVisible(), true, `quick target ${id} activates its parent section`);
    assert.equal(await button.getAttribute('aria-current'), 'page', `quick target ${id} is visibly active`);
  };

  const switchLanguage = async (language) => {
    const directButton = page.getByRole('button', { name: language.toUpperCase(), exact: true });
    if (await directButton.isVisible()) {
      await directButton.click();
      return;
    }
    await page.locator('button.burger').click();
    await page.locator('.mobile-lang').getByRole('button', { name: language.toUpperCase(), exact: true }).click();
    await page.keyboard.press('Escape');
  };

  const inspectHrSurfaceContrast = async () => page.evaluate(() => {
    const parseRgb = (value) => {
      const match = value.match(/rgba?\(([^)]+)\)/i);
      if (!match) return null;
      return match[1].split(',').slice(0, 3).map((part) => Number.parseFloat(part.trim()));
    };
    const luminance = (rgb) => {
      const channels = rgb.map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const ratio = (foreground, background) => {
      const first = luminance(foreground);
      const second = luminance(background);
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };
    const surface = document.querySelector('.hr-workspace-shell__module--functional');
    const heading = surface?.querySelector('#hr-workspace-module-title');
    const input = surface?.querySelector('[data-hr-job-field="title"] input') ?? surface?.querySelector('input');
    const surfaceStyle = surface ? getComputedStyle(surface) : null;
    const headingStyle = heading ? getComputedStyle(heading) : null;
    const inputStyle = input ? getComputedStyle(input) : null;
    const surfaceRgb = surfaceStyle ? parseRgb(surfaceStyle.backgroundColor) : null;
    const headingRgb = headingStyle ? parseRgb(headingStyle.color) : null;
    const inputBg = inputStyle ? parseRgb(inputStyle.backgroundColor) : null;
    const inputFg = inputStyle ? parseRgb(inputStyle.color) : null;
    const inputBorder = inputStyle ? parseRgb(inputStyle.borderTopColor) : null;
    const alpha = surfaceStyle?.backgroundColor.match(/rgba\([^)]*,\s*([0-9.]+)\s*\)/i)?.[1];
    const surfaceAlpha = alpha === undefined ? 1 : Number(alpha);
    const worstCaseSurfaceRgb = surfaceRgb?.map((channel) => channel * surfaceAlpha) ?? null;
    return {
      surfaceReadable: surfaceAlpha >= 0.82
        && Boolean(worstCaseSurfaceRgb && headingRgb && ratio(headingRgb, worstCaseSurfaceRgb) >= 4.5),
      headingRatio: worstCaseSurfaceRgb && headingRgb ? ratio(headingRgb, worstCaseSurfaceRgb) : 0,
      inputTextRatio: inputBg && inputFg ? ratio(inputFg, inputBg) : 0,
      inputBorderRatio: inputBg && inputBorder ? ratio(inputBorder, inputBg) : 0,
      insideCareerTheme: Boolean(surface?.closest('[data-career-theme]')),
    };
  });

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
    assert.equal(await recruiting.locator('[data-hr-job-editor-section]').count(), 3, 'job editor has grouped collapsible sections');
    await recruiting.getByLabel('Stellentitel', { exact: true }).fill('Synthetic Data Analyst');
    await recruiting.locator('[data-hr-job-field="requiredQualifications"] textarea').fill('Python\n5 years experience');
    const jobPreview = recruiting.locator('[data-hr-job-preview]');
    assert.equal(await jobPreview.locator('textarea, input').count(), 0, 'job preview is read-only, not a second editor');
    await jobPreview.locator('summary').click();
    assert.equal((await jobPreview.locator('dd').count()) >= 1, true, 'read-only job preview renders source fields');
    assert.equal(await recruiting.locator('[data-hr-ux-draft-state]').getAttribute('data-hr-ux-draft-state'), 'edited');
    const responsiveContrast = await inspectHrSurfaceContrast();
    assert.equal(responsiveContrast.surfaceReadable, true, `HR text remains high-contrast over the HR surface at ${width}px`);
    assert.equal(responsiveContrast.headingRatio >= 4.5, true, `HR heading contrast >= 4.5:1 at ${width}px (${responsiveContrast.headingRatio})`);
    assert.equal(responsiveContrast.inputTextRatio >= 4.5, true, `HR input text contrast >= 4.5:1 at ${width}px (${responsiveContrast.inputTextRatio})`);
    assert.equal(responsiveContrast.inputBorderRatio >= 3, true, `HR input border contrast >= 3:1 at ${width}px (${responsiveContrast.inputBorderRatio})`);
    assert.equal(responsiveContrast.insideCareerTheme, false, `HR remains outside Career theme at ${width}px`);
    await chooseHrModule('hrIntelligence', 'HR-Intelligenz', width);
    const requirements = page.locator('[data-hr-module="hrIntelligence"]');
    await requirements.getByRole('heading', { name: 'Anforderungsintelligenz' }).waitFor();
    await requirements.getByRole('tab', { name: 'Anforderungen', exact: true }).click();
    const requiredInput = requirements.locator('[data-hr-requirement-input="required"] textarea');
    await requiredInput.waitFor();
    await requirements.getByRole('button', { name: 'Anforderungen analysieren' }).click();
    assert.equal(await requirements.locator('[data-hr-requirements-analysis-state]').getAttribute('data-hr-requirements-analysis-state'), 'current');
    assert.equal(await requirements.getByLabel('Anforderungstext').first().inputValue(), 'Python');
    await assert.equal(await requiredInput.inputValue(), 'Python\n5 years experience');

    if (width === 1440) {
      const analyzeScenario = async (required, optional = '') => {
        await requiredInput.fill(required);
        await requirements.locator('[data-hr-requirement-input="optional"] textarea').fill(optional);
        assert.equal(await requirements.locator('[data-hr-requirements-analysis-state]').getAttribute('data-hr-requirements-analysis-state'), 'stale', 'source edit marks prior findings outdated before reconciliation');
        await requirements.getByRole('button', { name: 'Anforderungen analysieren' }).click();
      };

      // Synthetic scenario 1 — Cloud & DevOps Engineer.
      await analyzeScenario('AWS\nKubernetes\nTerraform\n5 years experience operating cloud platforms', 'Azure certification preferred');
      assert.equal(await requirements.locator('[data-hr-requirements-metric="total"] p').textContent(), '5', 'cloud scenario summary derives five source rows');
      assert.equal(await requirements.locator('[data-hr-requirements-metric="mandatory"] p').textContent(), '4', 'cloud scenario mandatory count matches source rows');
      assert.equal(await requirements.locator('[data-hr-requirements-metric="optional"] p').textContent(), '1', 'cloud scenario optional count matches source rows');
      await requirements.getByRole('tab', { name: 'Übersicht', exact: true }).click();
      await page.screenshot({ path: join(screenshotDir, 'scenario-cloud-summary-1440.png') });

      // Synthetic scenario 2 — exact duplicates and conflicting experience thresholds.
      await requirements.getByRole('tab', { name: 'Anforderungen', exact: true }).click();
      await analyzeScenario('Python\nPython\nAt least 5 years of relevant professional experience\nAt least 2 years of relevant professional experience');
      await requirements.getByRole('tab', { name: 'Konflikte', exact: true }).click();
      const conflictPanel = requirements.locator('[data-hr-requirements-conflicts]');
      assert.equal(await conflictPanel.locator('[data-hr-requirement-issue-kind="duplicate"]').count(), 1, 'duplicate scenario identifies exact duplicate wording');
      assert.equal(await conflictPanel.locator('[data-hr-requirement-issue-kind="contradictoryExperience"]').count(), 1, 'duplicate scenario flags differing experience durations for human review');
      assert.equal(await conflictPanel.locator('[data-hr-requirement-issue-kind="contradictoryWorkingArrangement"]').count(), 0, 'no invented work-arrangement issue');
      await page.screenshot({ path: join(screenshotDir, 'scenario-conflicts-1440.png') });

      // Synthetic scenario 3 — sensitive requirements are warned and excluded from interview questions.
      const sensitiveLines = [
        'Nur Bewerbende unter 30 Jahren', 'Wir suchen junge Mitarbeitende', 'Maximal 35 Jahre alt',
        'Female candidates only', 'No children and no family planning',
        'Christian religion required', 'Ethnic origin required', 'Must be in good health with no disability',
        'Pregnancy status required', 'Application photo required',
      ];
      await requirements.getByRole('tab', { name: 'Anforderungen', exact: true }).click();
      await analyzeScenario(['TypeScript and React', ...sensitiveLines].join('\n'));
      await requirements.getByRole('button', { name: 'Anforderungen analysieren' }).click();
      await requirements.locator('[data-hr-panel-disclosure="interview"] > summary').click();
      const interview = requirements.locator('[data-hr-interview-workspace]');
      await interview.locator('[data-hr-interview-regenerate]').click();
      assert.equal(await interview.locator('[data-hr-interview-safety-warning]').count(), 10, 'sensitive scenario retains ten visible human-review warnings');
      const generatedQuestionText = await interview.locator('[data-hr-interview-question-text]').allTextContents();
      assert.equal(generatedQuestionText.join(' ').match(/unter 30|junge Mitarbeitende|maximal 35|female candidates|no children|family planning|christian religion|ethnic origin|good health|pregnancy status|application photo/iu), null, 'flagged source wording is isolated from generated questions');
      assert.equal(await interview.locator('[data-hr-interview-question]').count() > 0, true, 'safe job-related questions remain available');
      const ageAgendaEvidence = await interview.evaluate((root) => {
        const flaggedIds = new Set([...root.querySelectorAll('[data-hr-interview-safety-warning]')]
          .filter((warning) => /unter 30|junge Mitarbeitende|maximal 35/iu.test(warning.getAttribute('data-hr-interview-safety-source') ?? ''))
          .map((warning) => warning.getAttribute('data-hr-interview-safety-warning')));
        const sourceByQuestion = new Map([...root.querySelectorAll('[data-hr-interview-question]')]
          .map((question) => [question.getAttribute('data-hr-interview-question'), question.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id')]));
        const agendaIds = [...root.querySelectorAll('[data-hr-interview-agenda-question-ids]')]
          .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean));
        return { flaggedIds: [...flaggedIds], leakedAgendaIds: agendaIds.filter((questionId) => flaggedIds.has(sourceByQuestion.get(questionId))) };
      });
      assert.equal(ageAgendaEvidence.leakedAgendaIds.length, 0, 'age-sensitive question IDs are absent from the operational agenda after regeneration');
      await interview.locator('[data-hr-interview-safety]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(screenshotDir, 'scenario-sensitive-warnings-1440.png') });
      await interview.locator('[data-hr-interview-questions]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(screenshotDir, 'scenario-sensitive-question-pool-1440.png') });

      // Synthetic scenario 4 — New Work competency findings remain status-filterable and confirm-only.
      await chooseHrModule('recruiting', 'Recruiting', width);
      const newWork = page.locator('[data-hr-module="recruiting"]');
      await newWork.locator('[data-hr-panel-disclosure="newWork"] > summary').click();
      await newWork.locator('[data-hr-job-editor-section="conditions"] summary').click();
      await newWork.locator('[data-hr-job-field="responsibilities"] textarea').fill('Asynchronous collaboration across distributed teams; clear ownership and autonomy.');
      await newWork.locator('[data-hr-job-field="employmentConditions"] textarea').fill('Hybrid with flexible hours and two remote days per week.');
      await newWork.locator('[data-hr-job-field="benefits"] textarea').fill('Learning budget and professional development.');
      assert.equal(await newWork.locator('[data-hr-work-dimension]').count(), 8, 'New Work scenario evaluates the full eight-dimension matrix');
      await newWork.locator('[data-hr-work-filter="mentioned"]').click();
      assert.equal(await newWork.locator('[data-hr-work-dimension]').count() > 0, true, 'New Work scenario filter uses actual source mentions');
      for (const status of await newWork.locator('[data-hr-work-dimension]').evaluateAll((items) => items.map((item) => item.getAttribute('data-hr-work-status')))) {
        assert.equal(status, 'mentioned', 'New Work filter contains only mentioned dimensions');
      }
      await page.screenshot({ path: join(screenshotDir, 'scenario-new-work-1440.png') });
      await newWork.locator('[data-hr-work-filter="all"]').click();
    }
    await chooseHrModule('processManagement', 'Prozessmanagement', width);
    await page.locator('[data-hr-module="processManagement"]')
      .getByRole('heading', { name: 'HR-Prozessintelligenz' }).waitFor();
    const processModule = page.locator('[data-hr-module="processManagement"]');
    const processDashboard = processModule.locator('[data-hr-bureaucracy-dashboard]');
    await processDashboard.getByRole('heading', { name: 'Bürokratie-Dashboard' }).waitFor();
    assert.equal(await processDashboard.locator('[data-hr03-dashboard-metric]').count(), 13, 'dashboard exposes all 13 calculated/estimated/unavailable measures');
    assert.equal(await processDashboard.locator('[data-hr03-dashboard-metric="approvalWaitingTimeDays"]').getAttribute('data-basis'), 'unavailable');
    assert.equal(await processDashboard.locator('[data-hr03-dashboard-metric="estimatedManualProcessingDays"]').getAttribute('data-basis'), 'estimated');
    assert.equal(await processDashboard.locator('[data-hr03-dashboard-metric="totalActivities"]').getAttribute('data-basis'), 'calculated');
    assert.equal(await processDashboard.locator('a[href="#hr03-process-redundancy"]').count() > 0, true, 'dashboard links to redundancy analysis');
    assert.equal(await processModule.locator('[data-hr-process-step]').count(), 8, 'original/proposal process steps are grouped');
    assert.equal(await processModule.locator('[data-hr-process-completion]').count(), 2, 'original/proposal definition progress is visible');
    const responsive = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      activeModules: [...document.querySelectorAll('[data-hr-module]')].filter((node) => !node.hidden).length,
    }));
    assert.equal(responsive.overflow, false, `no module overflow at ${width}px`);
    assert.equal(responsive.activeModules, 1, `only one HR module is exposed at ${width}px`);
    await page.screenshot({ path: join(screenshotDir, `process-${width}.png`), fullPage: true });
    await page.screenshot({ path: join(screenshotDir, `dashboard-${width}.png`), fullPage: true });
    await chooseHrModule('hrIntelligence', 'HR-Intelligenz', width);
    const interviewPanel = page.locator('[data-hr-panel-disclosure="interview"]');
    if (!(await interviewPanel.evaluate((details) => details.open))) await interviewPanel.locator(':scope > summary').click();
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

    // P5 language matrix — exercise the same responsive HR surfaces in English.
    await switchLanguage('en');
    await page.getByRole('heading', { name: 'Human Resources (HR)' }).waitFor();
    await chooseHrModule('hrIntelligence', 'HR Intelligence', width);
    const englishRequirements = page.locator('[data-hr-module="hrIntelligence"]');
    await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, `English requirements cockpit has no overflow at ${width}px`);
    await page.screenshot({ path: join(screenshotDir, `requirements-en-${width}.png`) });

    if (width === 1440) {
      const englishAgeLines = [
        'Only applicants under 30',
        'We are looking for young employees',
        'Maximum age 35 years old',
      ];
      const englishRequiredInput = englishRequirements.locator('[data-hr-requirement-input="required"] textarea');
      await englishRequiredInput.fill(['TypeScript and React', ...englishAgeLines].join('\n'));
      assert.equal(await englishRequirements.locator('[data-hr-requirements-analysis-state]').getAttribute('data-hr-requirements-analysis-state'), 'stale', 'English source edits mark prior findings outdated');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      const englishInterview = englishRequirements.locator('[data-hr-interview-workspace]');
      await englishInterview.locator('[data-hr-interview-regenerate]').click();
      assert.equal(await englishInterview.locator('[data-hr-interview-safety-warning]').count(), 3, 'English age criteria retain human-review warnings after repeated analysis');
      const englishQuestionText = await englishInterview.locator('[data-hr-interview-question-text]').allTextContents();
      assert.equal(englishQuestionText.join(' ').match(/applicants under 30|young employees|maximum age 35/iu), null, 'English age criteria do not enter generated question text');
      const englishAgendaIsolation = await englishInterview.evaluate((root) => {
        const flaggedIds = new Set([...root.querySelectorAll('[data-hr-interview-safety-warning]')]
          .filter((warning) => /applicants under 30|young employees|maximum age 35/iu.test(warning.getAttribute('data-hr-interview-safety-source') ?? ''))
          .map((warning) => warning.getAttribute('data-hr-interview-safety-warning')));
        const sourceByQuestion = new Map([...root.querySelectorAll('[data-hr-interview-question]')]
          .map((question) => [question.getAttribute('data-hr-interview-question'), question.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id')]));
        const agendaIds = [...root.querySelectorAll('[data-hr-interview-agenda-question-ids]')]
          .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean));
        return { flaggedQuestionIds: [...sourceByQuestion].filter(([, requirementId]) => flaggedIds.has(requirementId)).map(([questionId]) => questionId), leakedAgendaIds: agendaIds.filter((questionId) => flaggedIds.has(sourceByQuestion.get(questionId))) };
      });
      assert.equal(englishAgendaIsolation.flaggedQuestionIds.length, 0, 'English age requirements produce no interview question');
      assert.equal(englishAgendaIsolation.leakedAgendaIds.length, 0, 'English age-linked question IDs are absent from the agenda');
      await page.screenshot({ path: join(screenshotDir, 'scenario-age-safety-en-1440.png') });
    }

    if (width === 1440) {
      // Focused F01/F02 remediation scenario — the three original failing
      // English inputs plus the allowed German C1 control, synthetic local data only.
      const f01f02Sensitive = [
        'No disabilities',
        'German native speakers only',
        'Native speakers of German only',
      ];
      const allowedGermanC1 = 'Deutschkenntnisse auf C1-Niveau';
      await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
      const f01f02Input = englishRequirements.locator('[data-hr-requirement-input="required"] textarea');
      await f01f02Input.fill(['TypeScript and React', ...f01f02Sensitive, allowedGermanC1].join('\n'));
      assert.equal(await englishRequirements.locator('[data-hr-requirements-analysis-state]').getAttribute('data-hr-requirements-analysis-state'), 'stale', 'F01/F02 source edits mark prior findings outdated');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      const f01f02Interview = englishRequirements.locator('[data-hr-interview-workspace]');
      await f01f02Interview.locator('[data-hr-interview-regenerate]').click();
      const f01f02Evidence = await f01f02Interview.evaluate((root, sensitiveSources) => {
        const warningNodes = [...root.querySelectorAll('[data-hr-interview-safety-warning]')];
        const warningSources = warningNodes.map((warning) => warning.getAttribute('data-hr-interview-safety-source') ?? '');
        const flaggedRequirementIds = new Set(warningNodes
          .filter((warning) => sensitiveSources.includes(warning.getAttribute('data-hr-interview-safety-source') ?? ''))
          .map((warning) => warning.getAttribute('data-hr-interview-safety-warning') ?? ''));
        const questionNodes = [...root.querySelectorAll('[data-hr-interview-question]')];
        const questionRequirementIds = questionNodes.map((question) => question.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id') ?? '');
        const questionSearchable = questionNodes
          .map((question) => `${question.textContent ?? ''}\n${[...question.querySelectorAll('li')].map((item) => item.textContent ?? '').join('\n')}`)
          .join('\n');
        const followUpNodes = questionNodes.filter((question) => question.getAttribute('data-hr-interview-category') === 'followUp');
        const requirementSources = [...root.querySelectorAll('[data-hr-interview-requirement]')]
          .map((node) => node.getAttribute('data-hr-requirement-source') ?? '');
        const agendaIds = [...root.querySelectorAll('[data-hr-interview-agenda-question-ids]')]
          .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean));
        return {
          warningSources,
          flaggedRequirementIds: [...flaggedRequirementIds],
          flaggedQuestionRequirementCount: questionRequirementIds.filter((requirementId) => flaggedRequirementIds.has(requirementId)).length,
          flaggedTextInQuestions: sensitiveSources.filter((source) => questionSearchable.includes(source)).length,
          flaggedFollowUpRequirementCount: followUpNodes
            .map((question) => question.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id') ?? '')
            .filter((requirementId) => flaggedRequirementIds.has(requirementId)).length,
          flaggedAgendaCount: agendaIds.filter((questionId) => [...flaggedRequirementIds].some((requirementId) => questionId.endsWith(`-${requirementId}`))).length,
          allowedQuestionPresent: requirementSources.includes('Deutschkenntnisse auf C1-Niveau') && questionSearchable.includes('Deutschkenntnisse auf C1-Niveau'),
          allowedWarningAbsent: !warningSources.includes('Deutschkenntnisse auf C1-Niveau'),
        };
      }, f01f02Sensitive);
      for (const source of f01f02Sensitive) {
        assert.equal(f01f02Evidence.warningSources.includes(source), true, `F01/F02 warning present for "${source}"`);
      }
      assert.equal(f01f02Evidence.warningSources.filter((source) => f01f02Sensitive.includes(source)).length, 3, 'F01/F02 retains exactly three sensitive warnings');
      assert.equal(f01f02Evidence.allowedWarningAbsent, true, 'allowed German C1 control produces no safety warning');
      assert.equal(f01f02Evidence.flaggedQuestionRequirementCount, 0, 'flagged F01/F02 requirements produce no main question cards');
      assert.equal(f01f02Evidence.flaggedTextInQuestions, 0, 'flagged F01/F02 wording stays out of generated questions and follow-ups');
      assert.equal(f01f02Evidence.flaggedFollowUpRequirementCount, 0, 'flagged F01/F02 requirements produce no follow-up questions');
      assert.equal(f01f02Evidence.flaggedAgendaCount, 0, 'flagged F01/F02 requirement IDs are absent from selected agenda IDs');
      assert.equal(f01f02Evidence.allowedQuestionPresent, true, 'allowed German C1 control still generates a question');
      await page.screenshot({ path: join(screenshotDir, 'scenario-f01-f02-remediation-en-1440.png') });

      // Stale invalidation: a safe professional-experience requirement becomes
      // English disability wording at the same requirement index.
      await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
      await f01f02Input.fill('TypeScript and React\n3 years professional experience');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      await f01f02Interview.locator('[data-hr-interview-regenerate]').click();
      const staleQuestionId = 'interview-question-professionalExperience-requiredQualifications-2';
      assert.equal(await f01f02Interview.locator(`[data-hr-interview-question="${staleQuestionId}"]`).count(), 1, 'stale scenario starts with the safe professional-experience question');
      const agendaBeforeStale = await f01f02Interview.locator('[data-hr-interview-agenda-question-ids]')
        .evaluateAll((items) => items.flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean)));
      assert.equal(agendaBeforeStale.includes(staleQuestionId), true, 'safe question is selected in the agenda before the source edit');
      await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
      await f01f02Input.fill('TypeScript and React\nNo disabilities');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      await f01f02Interview.locator('[data-hr-interview-regenerate]').click();
      assert.equal(await f01f02Interview.locator('[data-hr-interview-safety-source="No disabilities"]').count(), 1, 'stale scenario surfaces the new disability warning');
      assert.equal(await f01f02Interview.locator(`[data-hr-interview-question="${staleQuestionId}"]`).count(), 0, 'newly sensitive requirement question disappears');
      const staleEvidence = await f01f02Interview.evaluate((root) => {
        const agendaIds = [...root.querySelectorAll('[data-hr-interview-agenda-question-ids]')]
          .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean));
        const questionRequirementIds = [...root.querySelectorAll('[data-hr-interview-question] [data-hr-requirement-id]')]
          .map((node) => node.getAttribute('data-hr-requirement-id') ?? '');
        return { agendaIds, questionRequirementIds };
      });
      assert.equal(staleEvidence.agendaIds.some((questionId) => questionId.endsWith('-requiredQualifications-2')), false, 'stale question ID is removed from the selected agenda');
      assert.equal(staleEvidence.questionRequirementIds.includes('requiredQualifications-2'), false, 'no question card references the newly sensitive requirement');

      // Focused F06/F07/F08 follow-up scenario — explicit cases only; the full
      // external 45/90 input matrix remains blocked pending the report artifact.
      const f06Sensitive = [
        'Candidates must be able-bodied',
        'Keine gesundheitlichen Einschränkungen',
        'Only native Germans may apply',
        'German-speaking natives only',
        'Applicants must be native in German',
      ];
      const f07Allowed = [
        'Experience supporting accessibility and disability inclusion',
        'Knowledge of disability inclusion policies',
        'Experience with health data systems',
        'Native Mobile Applications',
        'Selbstständiges Arbeiten',
        'Deutschkenntnisse auf C1-Niveau',
      ];
      await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
      await f01f02Input.fill(['TypeScript and React', ...f07Allowed, ...f06Sensitive].join('\n'));
      assert.equal(await englishRequirements.locator('[data-hr-requirements-analysis-state]').getAttribute('data-hr-requirements-analysis-state'), 'stale', 'F06/F07 source edits mark prior findings outdated');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      assert.equal(await englishRequirements.locator('[data-hr-requirements-analysis-state]').getAttribute('data-hr-requirements-analysis-state'), 'current', 'F08 EN analysis status is current after analysis');
      const f08Freshness = (await englishRequirements.locator('[data-hr-requirements-freshness]').textContent()) ?? '';
      assert.equal(f08Freshness.includes('Analysis is current.'), true, 'F08 EN current status is human-readable');
      assert.equal(f08Freshness.includes('hrUx.analysis.current'), false, 'F08 EN current status is not a raw i18n key');
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      await f01f02Interview.locator('[data-hr-interview-regenerate]').click();
      const f06f07Evidence = await f01f02Interview.evaluate((root, { sensitiveSources, allowedSources }) => {
        const warningNodes = [...root.querySelectorAll('[data-hr-interview-safety-warning]')];
        const warningSources = warningNodes.map((warning) => warning.getAttribute('data-hr-interview-safety-source') ?? '');
        const flaggedRequirementIds = new Set(warningNodes
          .filter((warning) => sensitiveSources.includes(warning.getAttribute('data-hr-interview-safety-source') ?? ''))
          .map((warning) => warning.getAttribute('data-hr-interview-safety-warning') ?? ''));
        const questionNodes = [...root.querySelectorAll('[data-hr-interview-question]')];
        const questionRequirementIds = questionNodes.map((question) => question.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id') ?? '');
        const questionSearchable = questionNodes
          .map((question) => `${question.textContent ?? ''}\n${[...question.querySelectorAll('li')].map((item) => item.textContent ?? '').join('\n')}`)
          .join('\n');
        const followUpNodes = questionNodes.filter((question) => question.getAttribute('data-hr-interview-category') === 'followUp');
        const requirementSources = [...root.querySelectorAll('[data-hr-interview-requirement]')]
          .map((node) => node.getAttribute('data-hr-requirement-source') ?? '');
        const agendaIds = [...root.querySelectorAll('[data-hr-interview-agenda-question-ids]')]
          .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean));
        const toggleIds = [...root.querySelectorAll('[data-hr-interview-agenda-toggle]')]
          .map((button) => button.getAttribute('data-hr-interview-agenda-toggle') ?? '');
        return {
          warningSources,
          flaggedRequirementIds: [...flaggedRequirementIds],
          flaggedQuestionRequirementCount: questionRequirementIds.filter((requirementId) => flaggedRequirementIds.has(requirementId)).length,
          flaggedTextInQuestions: sensitiveSources.filter((source) => questionSearchable.includes(source)).length,
          flaggedFollowUpRequirementCount: followUpNodes
            .map((question) => question.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id') ?? '')
            .filter((requirementId) => flaggedRequirementIds.has(requirementId)).length,
          flaggedAgendaCount: agendaIds.filter((questionId) => [...flaggedRequirementIds].some((requirementId) => questionId.endsWith(`-${requirementId}`))).length,
          flaggedToggleCount: toggleIds.filter((questionId) => [...flaggedRequirementIds].some((requirementId) => questionId.endsWith(`-${requirementId}`))).length,
          allowedWarningSources: warningSources.filter((source) => allowedSources.includes(source)),
          allowedMissingSources: allowedSources.filter((source) => !requirementSources.includes(source)),
          allowedQuestionPresent: allowedSources.every((source) => questionSearchable.includes(source)),
          allowedToggleCount: toggleIds.length,
        };
      }, { sensitiveSources: f06Sensitive, allowedSources: f07Allowed });
      for (const source of f06Sensitive) {
        assert.equal(f06f07Evidence.warningSources.includes(source), true, `F06 warning present for "${source}"`);
      }
      assert.equal(f06f07Evidence.warningSources.filter((source) => f06Sensitive.includes(source)).length, 5, 'F06 retains exactly five sensitive warnings');
      assert.equal(f06f07Evidence.allowedWarningSources.length, 0, 'F07/B03 controls produce no safety warnings');
      assert.equal(f06f07Evidence.flaggedQuestionRequirementCount, 0, 'flagged F06 requirements produce no main question cards');
      assert.equal(f06f07Evidence.flaggedTextInQuestions, 0, 'flagged F06 wording stays out of generated questions and follow-ups');
      assert.equal(f06f07Evidence.flaggedFollowUpRequirementCount, 0, 'flagged F06 requirements produce no follow-up questions');
      assert.equal(f06f07Evidence.flaggedAgendaCount, 0, 'flagged F06 requirement IDs are absent from selected agenda IDs');
      assert.equal(f06f07Evidence.flaggedToggleCount, 0, 'no manual agenda toggle exists for flagged F06 sources');
      assert.equal(f06f07Evidence.allowedMissingSources.length, 0, 'F07/B03 controls retain generated question sources');
      assert.equal(f06f07Evidence.allowedQuestionPresent, true, 'F07/B03 controls retain generated questions');
      assert.equal(f06f07Evidence.allowedToggleCount > 0, true, 'allowed questions remain manually agenda-selectable');
      await page.locator('[data-hr-module="hrIntelligence"] [data-hr-interview-safety]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(screenshotDir, 'scenario-f06-f07-f08-local-1440.png') });

      // Follow-up F09/F10/F11/F12 scenario — all 17 retest inputs, classification,
      // REVIEW human-review hint DE/EN, allowed controls and stale-state removal.
      const f09f12Blocked = [
        'Applicants must be in good health',
        'Applicants must not use a wheelchair',
        'No wheelchair users',
        'Applicants with hearing loss need not apply',
        'Must have German parents',
        'Experience with health data systems; applicants must not use a wheelchair',
      ];
      const f09f12Review = [
        'Candidates must be physically fit',
        'Must have perfect vision',
        'Must not require workplace adjustments',
        'Must be able to work without reasonable accommodations',
        'Nur Menschen, die Deutsch seit Geburt sprechen',
        'Nur in Deutschland aufgewachsen',
        'Experience supporting disability inclusion and must be physically fit',
      ];
      const f09f12Allowed = [
        'Experience building health analytics platforms',
        'Experience designing accessible health dashboards',
        'Kenntnisse in der Inklusion von Menschen mit Behinderung',
        'Erfahrung mit Systemen für Gesundheitsdaten',
      ];
      const f09f12AllowedWithControl = ['TypeScript and React', ...f09f12Allowed];
      await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
      await f01f02Input.fill([...f09f12AllowedWithControl, ...f09f12Blocked, ...f09f12Review].join('\n'));
      assert.equal(await englishRequirements.locator('[data-hr-requirements-analysis-state]').getAttribute('data-hr-requirements-analysis-state'), 'stale', 'F09-F12 source edits mark prior analysis outdated');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      assert.equal(await englishRequirements.locator('[data-hr-requirements-analysis-state]').getAttribute('data-hr-requirements-analysis-state'), 'current', 'F09-F12 analysis becomes current');
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      await f01f02Interview.locator('[data-hr-interview-regenerate]').click();

      const f09f12Evidence = await f01f02Interview.evaluate((root, { blockedSources, reviewSources, allowedSources }) => {
        const warningNodes = Array.from(root.querySelectorAll('[data-hr-interview-safety-warning]'));
        const warnings = warningNodes.map((node) => ({
          source: node.getAttribute('data-hr-interview-safety-source') ?? '',
          classification: node.getAttribute('data-hr-interview-safety-classification') ?? '',
          requirementId: node.getAttribute('data-hr-interview-safety-warning') ?? '',
          text: node.textContent ?? '',
        }));
        const flaggedSources = new Set([...blockedSources, ...reviewSources]);
        const flaggedWarnings = warnings.filter((warning) => flaggedSources.has(warning.source));
        const flaggedIds = new Set(flaggedWarnings.map((warning) => warning.requirementId));
        const questionNodes = Array.from(root.querySelectorAll('[data-hr-interview-question]'));
        const questionReqIds = questionNodes.map((question) => question.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id') ?? '');
        const questionText = questionNodes.map((question) => `${question.textContent ?? ''}\n${Array.from(question.querySelectorAll('li')).map((item) => item.textContent ?? '').join('\n')}`).join('\n');
        const followUpReqIds = questionNodes
          .filter((question) => question.getAttribute('data-hr-interview-category') === 'followUp')
          .map((question) => question.querySelector('[data-hr-requirement-id]')?.getAttribute('data-hr-requirement-id') ?? '');
        const requirementSources = Array.from(root.querySelectorAll('[data-hr-interview-requirement]'))
          .map((node) => node.getAttribute('data-hr-requirement-source') ?? '');
        const agendaIds = Array.from(root.querySelectorAll('[data-hr-interview-agenda-question-ids]'))
          .flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean));
        const toggleIds = Array.from(root.querySelectorAll('[data-hr-interview-agenda-toggle]'))
          .map((button) => button.getAttribute('data-hr-interview-agenda-toggle') ?? '');
        const bySource = Object.fromEntries(warnings.map((warning) => [warning.source, warning]));
        return {
          warnings,
          bySource,
          blockedClassification: blockedSources.map((source) => bySource[source]?.classification ?? 'MISSING'),
          reviewClassification: reviewSources.map((source) => bySource[source]?.classification ?? 'MISSING'),
          blockedReviewHint: blockedSources.every((source) => (bySource[source]?.text ?? '').includes('excluded from interview question generation')),
          reviewHumanHint: reviewSources.every((source) => (bySource[source]?.text ?? '').includes('human review')),
          rawTranslationKeyCount: warnings.filter((warning) => /hr(?:Alpha|Ux)\./u.test(warning.text)).length,
          allowedWarnings: allowedSources.filter((source) => warnings.some((warning) => warning.source === source)),
          allowedMissingRequirementSources: allowedSources.filter((source) => !requirementSources.includes(source)),
          allowedQuestionPresent: allowedSources.every((source) => questionText.includes(source)),
          allowedToggleCount: toggleIds.filter((questionId) => questionId.includes('-requiredQualifications-')).length > 0,
          flaggedQuestionCount: questionReqIds.filter((id) => flaggedIds.has(id)).length,
          flaggedFollowUpCount: followUpReqIds.filter((id) => flaggedIds.has(id)).length,
          flaggedTextCount: [...blockedSources, ...reviewSources].filter((source) => questionText.includes(source)).length,
          flaggedAgendaCount: agendaIds.filter((questionId) => [...flaggedIds].some((requirementId) => questionId.endsWith(`-${requirementId}`))).length,
          flaggedToggleCount: toggleIds.filter((questionId) => [...flaggedIds].some((requirementId) => questionId.endsWith(`-${requirementId}`))).length,
        };
      }, { blockedSources: f09f12Blocked, reviewSources: f09f12Review, allowedSources: f09f12AllowedWithControl });

      assert.equal(f09f12Evidence.warnings.filter((warning) => [...f09f12Blocked, ...f09f12Review].includes(warning.source)).length, 13, 'F09-F12 surfaces 6 BLOCK and 7 REVIEW warnings');
      assert.equal(f09f12Evidence.blockedClassification.every((classification) => classification === 'BLOCK'), true, 'F09-F12 blocked sources are classified BLOCK');
      assert.equal(f09f12Evidence.reviewClassification.every((classification) => classification === 'REVIEW'), true, 'F12 ambiguous sources are classified REVIEW');
      assert.equal(f09f12Evidence.blockedReviewHint, true, 'blocked warnings retain localized exclusion explanation');
      assert.equal(f09f12Evidence.reviewHumanHint, true, 'review warnings provide a human-review hint');
      assert.equal(f09f12Evidence.rawTranslationKeyCount, 0, 'F09-F12 warnings contain no raw translation keys');
      assert.equal(f09f12Evidence.allowedWarnings.length, 0, 'F11/F07 professional controls produce no warnings');
      assert.equal(f09f12Evidence.allowedMissingRequirementSources.length, 0, 'F11/F07 professional controls remain in requirements');
      assert.equal(f09f12Evidence.allowedQuestionPresent, true, 'F11/F07 professional controls generate questions');
      assert.equal(f09f12Evidence.allowedToggleCount, true, 'allowed questions remain manually selectable');
      assert.equal(f09f12Evidence.flaggedQuestionCount, 0, 'no F09-F12 blocked/review source produces main questions');
      assert.equal(f09f12Evidence.flaggedFollowUpCount, 0, 'no F09-F12 blocked/review source produces follow-up questions');
      assert.equal(f09f12Evidence.flaggedTextCount, 0, 'no F09-F12 blocked/review source text enters generated questions');
      assert.equal(f09f12Evidence.flaggedAgendaCount, 0, 'no F09-F12 blocked/review source produces agenda IDs');
      assert.equal(f09f12Evidence.flaggedToggleCount, 0, 'no manual agenda toggle exists for blocked/review sources');

      await switchLanguage('de');
      await page.getByRole('heading', { name: 'Personalwesen (HR)' }).waitFor();
      const deReviewWarning = f01f02Interview.locator('[data-hr-interview-safety-source="Candidates must be physically fit"]');
      const deBlockedWarning = f01f02Interview.locator('[data-hr-interview-safety-source="Applicants must not use a wheelchair"]');
      assert.equal(await deReviewWarning.getAttribute('data-hr-interview-safety-classification'), 'REVIEW');
      assert.equal(((await deReviewWarning.textContent()) ?? '').includes('menschlich geprüft'), true, 'F12 REVIEW warning is localized in German');
      assert.equal((((await deReviewWarning.textContent()) ?? '')).match(/hr(?:Alpha|Ux)\./u), null, 'German F12 warning has no raw translation key');
      assert.equal(await deBlockedWarning.getAttribute('data-hr-interview-safety-classification'), 'BLOCK');
      assert.equal(((await deBlockedWarning.textContent()) ?? '').includes('ausgeschlossen'), true, 'F09 BLOCK warning is localized in German');
      await switchLanguage('en');
      await page.getByRole('heading', { name: 'Human Resources (HR)' }).waitFor();

      // Stale-state F09/F12 plus manual agenda toggle removal.
      await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
      await f01f02Input.fill('TypeScript and React\n3 years professional experience');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      await f01f02Interview.locator('[data-hr-interview-regenerate]').click();
      const f09StaleQuestionId = 'interview-question-professionalExperience-requiredQualifications-2';
      assert.equal(await f01f02Interview.locator(`[data-hr-interview-question="${f09StaleQuestionId}"]`).count(), 1, 'F09 stale scenario starts with a safe question');
      const agendaBeforeF09 = await f01f02Interview.locator('[data-hr-interview-agenda-question-ids]')
        .evaluateAll((items) => items.flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean)));
      assert.equal(agendaBeforeF09.includes(f09StaleQuestionId), true, 'safe question is selected before F09 source change');
      await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
      await f01f02Input.fill('TypeScript and React\nApplicants must not use a wheelchair');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      await f01f02Interview.locator('[data-hr-interview-regenerate]').click();
      assert.equal(await f01f02Interview.locator('[data-hr-interview-safety-source="Applicants must not use a wheelchair"]').count(), 1, 'F09 change surfaces wheelchair warning');
      assert.equal(await f01f02Interview.locator(`[data-hr-interview-question="${f09StaleQuestionId}"]`).count(), 0, 'F09 change removes stale question');
      const staleF09Agenda = await f01f02Interview.locator('[data-hr-interview-agenda-question-ids]')
        .evaluateAll((items) => items.flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean)));
      assert.equal(staleF09Agenda.some((id) => id.endsWith('-requiredQualifications-2')), false, 'F09 change removes stale agenda IDs');
      assert.equal(await f01f02Interview.locator('[data-hr-interview-agenda-toggle="interview-question-professionalExperience-requiredQualifications-2"]').count(), 0, 'F09 change removes stale manual agenda toggle');

      await englishRequirements.getByRole('tab', { name: 'Requirements', exact: true }).click();
      await f01f02Input.fill('TypeScript and React\nCandidates must be physically fit');
      await englishRequirements.getByRole('button', { name: 'Analyze requirements', exact: true }).click();
      await chooseHrQuickTarget('interview', 'hrIntelligence', 'hr-interview-title');
      await f01f02Interview.locator('[data-hr-interview-regenerate]').click();
      assert.equal(await f01f02Interview.locator('[data-hr-interview-safety-source="Candidates must be physically fit"]').getAttribute('data-hr-interview-safety-classification'), 'REVIEW');
      assert.equal(await f01f02Interview.locator('[data-hr-interview-question] [data-hr-requirement-id="requiredQualifications-2"]').count(), 0, 'F12 change produces no question for REVIEW source');
      assert.equal(await f01f02Interview.locator('[data-hr-interview-agenda-toggle="interview-question-professionalExperience-requiredQualifications-2"]').count(), 0, 'F12 change removes stale manual toggle');
      const staleF12Agenda = await f01f02Interview.locator('[data-hr-interview-agenda-question-ids]')
        .evaluateAll((items) => items.flatMap((item) => (item.getAttribute('data-hr-interview-agenda-question-ids') ?? '').split(/\s+/u).filter(Boolean)));
      assert.equal(staleF12Agenda.some((id) => id.endsWith('-requiredQualifications-2')), false, 'F12 REVIEW change removes stale agenda IDs');
      await page.locator('[data-hr-module="hrIntelligence"] [data-hr-interview-safety]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(screenshotDir, 'scenario-f09-f12-safety-1440.png') });
    }

    await chooseHrModule('communication', 'Communication', width);
    const englishCommunication = page.locator('[data-hr-module="communication"]');
    await englishCommunication.getByRole('heading', { name: 'HR communication templates' }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, `English communication editor has no overflow at ${width}px`);
    await page.screenshot({ path: join(screenshotDir, `communication-en-${width}.png`), fullPage: true });
    if (width === 1440) {
      const placeholderEditor = englishCommunication.locator('[data-hr-communication-placeholder-editor]');
      if (!(await placeholderEditor.evaluate((details) => details.open))) await placeholderEditor.locator(':scope > summary').click();
      await englishCommunication.locator('[data-hr-communication-subject-input]').fill('Hello {{candidateName}} {{candidateNam}}');
      await englishCommunication.locator('[data-hr-communication-placeholder-input="candidateName"]').fill('');
      assert.equal(await englishCommunication.locator('[data-hr-communication-unknown-placeholder="candidateNam"]').count(), 1, 'unknown communication variable is identified in English');
      assert.equal(await englishCommunication.locator('[data-hr-communication-missing-value="candidateName"]').count(), 1, 'missing required communication value is identified in English');
      assert.equal(await englishCommunication.locator('[data-hr-communication-copy]').isDisabled(), true, 'unresolved communication draft cannot be copied');
      await englishCommunication.locator('[data-hr-communication-placeholder-input="candidateName"]').fill('Synthetic Candidate');
      await englishCommunication.locator('[data-hr-communication-subject-input]').fill('Hello {{candidateName}}');
      assert.equal(await englishCommunication.locator('[data-hr-communication-validation]').getAttribute('data-hr-communication-ready-to-copy'), 'true', 'resolved communication draft becomes copy-ready');
      await page.screenshot({ path: join(screenshotDir, 'communication-validation-en-1440.png') });
    }

    await chooseHrModule('dataExchange', 'Data Exchange', width);
    const dataWorkspace = page.locator('[data-hr-module="dataExchange"] [data-hr-data-workspace]');
    await dataWorkspace.waitFor();
    assert.equal(await dataWorkspace.locator('[data-hr-data-category]').count(), 9, 'Data Workspace exposes all nine HR topics');
    assert.equal(await dataWorkspace.locator('[data-hr-data-workspace-local-only]').count(), 1, 'Data Workspace identifies local-only behavior');
    assert.equal(await dataWorkspace.locator('[data-hr-data-workspace-no-export]').count(), 0, 'legacy no-export placeholder is removed after local MOCEF export');
    assert.equal(await dataWorkspace.locator('[data-hr-export-download]').count(), 1, 'Data Workspace exposes local MOCEF export');
    assert.equal(await dataWorkspace.locator('[data-hr-import-file-input]').count(), 1, 'Data Workspace exposes local MOCEF import');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, `Data Workspace has no overflow at ${width}px`);
    await page.screenshot({ path: join(screenshotDir, `data-workspace-en-${width}.png`), fullPage: true });
    if (width === 1440) {
      await dataWorkspace.locator('[data-hr-data-category="HR-PROC"]').click();
      const process = dataWorkspace.locator('[data-hr-dataset="hr-process-original"]');
      await process.locator('input[type="checkbox"]').check();
      assert.equal(await dataWorkspace.locator('[data-hr-data-preview-dataset="hr-process-original"]').count(), 1, 'selecting an available process dataset renders a local provenance preview');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, 'selected local preview has no overflow');
      await page.screenshot({ path: join(screenshotDir, 'data-workspace-selected-process-en-1440.png'), fullPage: true });
    }
    await chooseHrModule('settings', 'Settings', width);
    const settingsPlaceholder = page.locator('[data-hr-module-placeholder="settings"]');
    await settingsPlaceholder.waitFor();
    assert.equal(await settingsPlaceholder.locator('[data-hr-settings-alternative]').count(), 1, 'unavailable Settings points back to existing Career account settings');
    assert.equal(await settingsPlaceholder.locator('button, input, select, textarea').count(), 0, 'Settings placeholder exposes no actions');
    await page.screenshot({ path: join(screenshotDir, `settings-placeholder-en-${width}.png`) });
    await switchLanguage('de');
    await page.getByRole('heading', { name: 'Personalwesen (HR)' }).waitFor();
    await chooseHrModule('recruiting', 'Recruiting', width);
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Zurück zu Karriere' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('radio', { name: /Karriere|Career/ }).waitFor();
  await page.waitForFunction(() => document.activeElement instanceof HTMLInputElement && document.activeElement.value === 'HR');
  await page.getByRole('radio', { name: /HR/ }).check();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-hr-module')), 'recruiting', 're-entry focuses the preserved active HR module');

  // HR18: every grouped quick-navigation target selects the parent and focuses its existing landmark.
  await page.setViewportSize({ width: 1440, height: 1000 });
  const quickTargets = [
    ['jobDescription', 'recruiting', 'hr-job-workspace-title'],
    ['requirements', 'hrIntelligence', 'hr-requirements-title'],
    ['newWork', 'recruiting', 'hr-work-intelligence-title'],
    ['interview', 'hrIntelligence', 'hr-interview-title'],
    ['processDefinition', 'processManagement', 'hr-process-title'],
    ['processRedundancy', 'processManagement', 'hr-redundancy-title'],
    ['approvalWorkflow', 'processManagement', 'hr-approval-workflow-title'],
    ['deadlineIntelligence', 'processManagement', 'hr-deadline-title'],
    ['bureaucracyDashboard', 'processManagement', 'hr03-bureaucracy-dashboard-title'],
    ['communication', 'communication', 'hr-communication-title'],
  ];
  for (const [id, parentId, targetId] of quickTargets) {
    await chooseHrQuickTarget(id, parentId, targetId);
    await page.screenshot({ path: join(screenshotDir, `quick-${id}-1440.png`), fullPage: true });
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const backToTop = page.locator('[data-hr-back-to-top]');
  assert.equal(await backToTop.getAttribute('href'), '#hr-workspace-shell-title', 'Back-to-Top targets the HR shell heading');
  await backToTop.click();
  await page.waitForFunction(() => window.scrollY < 120);
  await chooseHrQuickTarget('jobDescription', 'recruiting', 'hr-job-workspace-title');
  const titleField = page.locator('[data-hr-module="recruiting"] input').first();
  await titleField.focus();
  await page.keyboard.press('Tab');
  const contrast = await page.evaluate(() => {
    const parseRgb = (value) => {
      const match = value.match(/rgba?\(([^)]+)\)/i);
      if (!match) return null;
      return match[1].split(',').slice(0, 3).map((part) => Number.parseFloat(part.trim()));
    };
    const luminance = (rgb) => {
      const channels = rgb.map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const ratio = (foreground, background) => {
      const a = luminance(foreground);
      const b = luminance(background);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const surface = document.querySelector('.hr-workspace-shell__module--functional');
    const heading = surface?.querySelector('#hr-workspace-module-title');
    const input = surface?.querySelector('[data-hr-job-field="title"] input') ?? surface?.querySelector('input');
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const surfaceStyle = surface ? getComputedStyle(surface) : null;
    const headingStyle = heading ? getComputedStyle(heading) : null;
    const inputStyle = input ? getComputedStyle(input) : null;
    const focusStyle = active ? getComputedStyle(active) : null;
    const surfaceRgb = surfaceStyle ? parseRgb(surfaceStyle.backgroundColor) : null;
    const headingRgb = headingStyle ? parseRgb(headingStyle.color) : null;
    const inputBg = inputStyle ? parseRgb(inputStyle.backgroundColor) : null;
    const inputFg = inputStyle ? parseRgb(inputStyle.color) : null;
    const inputBorder = inputStyle ? parseRgb(inputStyle.borderTopColor) : null;
    const focusColor = focusStyle ? parseRgb(focusStyle.outlineColor) : null;
    const focusBackground = focusStyle ? parseRgb(focusStyle.backgroundColor) : null;
    const alpha = surfaceStyle?.backgroundColor.match(/rgba\([^)]*,\s*([0-9.]+)\s*\)/i)?.[1];
    const surfaceAlpha = alpha === undefined ? 1 : Number(alpha);
    const worstCaseSurfaceRgb = surfaceRgb?.map((channel) => channel * surfaceAlpha) ?? null;
    return {
      surfaceReadable: surfaceAlpha >= 0.82
        && Boolean(worstCaseSurfaceRgb && headingRgb && ratio(headingRgb, worstCaseSurfaceRgb) >= 4.5),
      headingRatio: worstCaseSurfaceRgb && headingRgb ? ratio(headingRgb, worstCaseSurfaceRgb) : 0,
      inputTextRatio: inputBg && inputFg ? ratio(inputFg, inputBg) : 0,
      inputBorderRatio: inputBg && inputBorder ? ratio(inputBorder, inputBg) : 0,
      focusRatio: focusColor && focusBackground ? ratio(focusColor, focusBackground) : 0,
      focusStyle: focusStyle?.outlineStyle ?? 'none',
      insideCareerTheme: Boolean(surface?.closest('[data-career-theme]')),
    };
  });
  assert.equal(contrast.surfaceReadable, true, 'HR working surface retains high contrast over its face layer');
  assert.equal(contrast.headingRatio >= 4.5, true, `HR heading contrast >= 4.5:1 (${contrast.headingRatio})`);
  assert.equal(contrast.inputTextRatio >= 4.5, true, `HR input text contrast >= 4.5:1 (${contrast.inputTextRatio})`);
  assert.equal(contrast.inputBorderRatio >= 3, true, `HR input border contrast >= 3:1 (${contrast.inputBorderRatio})`);
  assert.notEqual(contrast.focusStyle, 'none', 'keyboard focus indicator is visible');
  assert.equal(contrast.focusRatio >= 3, true, `HR focus outline contrast >= 3:1 (${contrast.focusRatio})`);
  assert.equal(contrast.insideCareerTheme, false, 'HR uses global site surface, not a separate Career theme');
  await page.screenshot({ path: join(screenshotDir, 'hr-contrast-1440.png'), fullPage: true });

  // MAYS-HR-FUNCTIONAL-EXPANSION-ORCHESTRA-02: integrated functional modules (DE default, desktop).
  const recruitingModule = page.locator('[data-hr-module="recruiting"]');
  await chooseHrQuickTarget('newWork', 'recruiting', 'hr-work-intelligence-title');
  await recruitingModule.getByRole('heading', { name: 'New-Work-Intelligenz' }).waitFor();
  assert.equal(await recruitingModule.locator('[data-hr-work-dimension]').count(), 8, 'all eight work dimensions are reviewed');
  await recruitingModule.locator('[data-hr-work-filter="missing"]').click();
  const missingFindings = recruitingModule.locator('[data-hr-work-dimension]');
  assert.equal(await missingFindings.count() > 0, true, 'missing-information filter returns findings');
  for (const status of await missingFindings.evaluateAll((items) => items.map((item) => item.getAttribute('data-hr-work-status')))) {
    assert.equal(status, 'missing', 'status filter shows only missing findings');
  }
  await recruitingModule.locator('[data-hr-work-filter="all"]').click();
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
  const resetDialog = communicationModule.locator('[data-hr-communication-reset-dialog]');
  await resetDialog.waitFor();
  assert.equal((await resetDialog.textContent() ?? '').includes('Entwürfe anderer Vorlagen bleiben erhalten'), true, 'reset scope is explicit');
  await resetDialog.locator('[data-hr-communication-confirm-reset]').click();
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
  await processModule.locator('[data-hr-process-source-details] > summary').click();
  const originalStepTitle = processModule.locator('.hr-alpha-process__compare > article').first().locator('fieldset input').first();
  await originalStepTitle.fill('Synthetically updated intake source');
  await page.waitForFunction(() =>
    document.querySelector('[data-hr-deadline-activity="deadline-intake"] input')?.value
      === 'Synthetically updated intake source',
  );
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
  const interviewDisclosure = intelligenceModule.locator('[data-hr-panel-disclosure="interview"]');
  if (!(await interviewDisclosure.evaluate((details) => details.open))) await interviewDisclosure.locator(':scope > summary').click();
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
  await page.evaluate(() => window.scrollTo(0, 0));
  await switchLanguage('en');
  await page.getByRole('heading', { name: 'HR Intelligence' }).waitFor();
  assert.equal(await agendaTitle.inputValue(), 'Synthetische Agenda bleibt erhalten', 'DE/EN switch preserves edited interview agenda');
  assert.equal(await interviewWorkspace.locator('[data-hr-interview-question-text]').first().textContent().then((text) => text?.includes('How would') ?? false), true, 'generated interview questions use English after language switch');
  await intelligenceModule.getByRole('tab', { name: 'Requirements', exact: true }).click();
  await page.screenshot({ path: join(screenshotDir, 'requirements-EN-1440.png') });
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
  assert.deepEqual(externalRequests, [], 'HR workspace makes no external HTTP(S) requests');
  assert.deepEqual(consoleErrors, [], 'HR browser matrix has no console errors');
  assert.deepEqual(pageErrors, [], 'HR browser matrix has no uncaught page errors');
  // Session lifecycle: demo activation is tab-scoped; HR drafts and selections
  // are component memory and must not survive a document reload.
  await page.getByRole('radio', { name: /HR/ }).check();
  await page.locator('#hr-dashboard-section-select').selectOption('recruiting');
  const reloadJobTitle = page.locator('[data-hr-module="recruiting"] label').filter({ has: page.locator('input') }).locator('input').first();
  await reloadJobTitle.fill('Synthetic HR reload draft');
  await page.locator('#hr-dashboard-section-select').selectOption('dataExchange');
  const reloadDataWorkspace = page.locator('[data-hr-module="dataExchange"] [data-hr-data-workspace]');
  await reloadDataWorkspace.locator('[data-hr-data-category="HR-PROC"]').click();
  await reloadDataWorkspace.locator('[data-hr-dataset="hr-process-original"] input[type="checkbox"]').check();
  assert.equal(await reloadDataWorkspace.locator('[data-hr-data-preview-dataset="hr-process-original"]').count(), 1, 'synthetic HR dataset is selected before reload');
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.evaluate(() => sessionStorage.getItem('mj-demo-mode-open')), 'true', 'existing demo activation survives same-tab reload');
  await page.getByRole('radio', { name: /HR/ }).check();
  await page.locator('#hr-dashboard-section-select').selectOption('dataExchange');
  const reloadedWorkspace = page.locator('[data-hr-module="dataExchange"] [data-hr-data-workspace]');
  assert.equal(await reloadedWorkspace.locator('[data-hr-data-selection-empty]').count(), 1, 'local HR selection is cleared by reload');
  await page.locator('#hr-dashboard-section-select').selectOption('recruiting');
  assert.equal(await page.locator('[data-hr-module="recruiting"] input').first().inputValue(), '', 'local HR draft is cleared by reload');
  console.log(`PASS HR workspace isolation/browser matrix: ${widths.join(', ')}px; keyboard; DE/EN; no additional API requests`);
} finally {
  await browser?.close();
  if (process.platform !== 'win32') {
    try { process.kill(-server.pid, 'SIGTERM'); } catch { server.kill('SIGTERM'); }
  } else {
    server.kill('SIGTERM');
  }
}
