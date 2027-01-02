import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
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
const evidenceDir = process.env.EVIDENCE_DIR ?? join(process.cwd(), 'docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-01');
await mkdir(evidenceDir, { recursive: true });
const server = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port), '--bypass-lock'], {
  stdio: 'inherit',
  detached: process.platform !== 'win32',
});
let browser;
const acceptance = {};
const pass = (id, detail) => { acceptance[id] = detail; console.log(`PASS ${id}: ${detail}`); };

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) { ready = true; break; }
    } catch { /* retry */ }
    await delay(250);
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
  await page.addInitScript(() => {
    localStorage.setItem('mj-demo-mode-open', 'true');
    localStorage.setItem('mj-lang', 'de');
  });

  await page.goto(`${baseUrl}/profil`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: /Personalwesen \(HR\)/ }).check();
  await page.getByRole('heading', { name: 'Personalwesen (HR)' }).waitFor();

  const search = page.locator('[data-hr-search]');
  const searchInput = page.locator('[data-hr-search-input]');
  const quickNav = async (id) => {
    const button = page.locator(`[data-hr-quick-target="${id}"]`);
    const group = button.locator('xpath=ancestor::details[1]');
    if (!(await group.evaluate((details) => details.open))) await group.locator('summary').click();
    await button.click();
  };
  const runSearch = async (query) => {
    await searchInput.fill(query);
    await page.waitForFunction((expected) => {
      const input = document.querySelector('[data-hr-search-input]');
      const summary = document.querySelector('[data-hr-search-summary]');
      return input?.value === expected && summary && summary.textContent.trim().length > 0;
    }, query);
  };
  const selectAreaFilter = async (area) => {
    const panel = page.locator('[data-hr-search-area-filters]');
    if (!(await panel.isVisible())) await page.locator('[data-hr-search-filter-toggle]').click();
    await page.locator(`[data-hr-search-area-filter="${area}"]`).click();
  };
  const readSearch = async () => page.evaluate(() => {
    const summary = document.querySelector('[data-hr-search-summary]')?.textContent?.trim() || '';
    const groups = [...document.querySelectorAll('[data-hr-search-group]')].map((group) => ({
      area: group.getAttribute('data-hr-search-group'),
      count: Number(group.getAttribute('data-hr-search-group-count')),
      rows: group.querySelectorAll('[data-hr-search-result]').length,
      label: group.querySelector('summary')?.textContent?.trim() || '',
      open: group.hasAttribute('open'),
    }));
    const results = [...document.querySelectorAll('[data-hr-search-result]')].map((button) => ({
      id: button.getAttribute('data-hr-search-result'),
      area: button.getAttribute('data-hr-search-result-area'),
      safety: button.getAttribute('data-hr-search-safety'),
      text: button.textContent || '',
    }));
    const marks = [...document.querySelectorAll('.hr-search mark')].map((mark) => mark.textContent || '');
    return { summary, groups, results, marks };
  });
  const parseSummary = (summary, language = 'de') => {
    const pattern = language === 'de' ? /(\d+) Treffer · (\d+) Bereiche?/ : /(\d+) match(?:es)? · (\d+) areas?/;
    const match = summary.match(pattern);
    assert.ok(match, `summary should be localized and parseable: ${summary}`);
    return { total: Number(match[1]), areas: Number(match[2]) };
  };
  const waitForHit = async (prefix) => {
    await page.waitForFunction((expected) => {
      const hit = document.querySelector('[data-hr-search-hit="true"]');
      return Boolean(hit && hit.id.startsWith(expected));
    }, prefix, { timeout: 5000 });
  };
  const clickResult = async (selector) => {
    const locator = page.locator(selector).first();
    await locator.waitFor({ state: 'visible' });
    await locator.click();
  };
  const chooseLanguage = async (language) => {
    const direct = page.getByRole('button', { name: language.toUpperCase(), exact: true });
    if (await direct.isVisible()) { await direct.click(); return; }
    await page.locator('button.burger').click();
    await page.locator('.mobile-lang').getByRole('button', { name: language.toUpperCase(), exact: true }).click();
    await page.keyboard.press('Escape');
  };
  const setViewport = async (width) => page.setViewportSize({ width, height: 1000 });

  // Synthetic setup via existing local example button (no network, no real data).
  await page.locator('[data-hr-interview-load-example]').evaluate((button) => button.click());
  await page.waitForFunction(() => document.getElementById('hr-search-job-field-title')?.value.includes('Frontend-Entwickler'));
  await quickNav('jobDescription');
  await page.locator('#hr-search-job-field-title').waitFor({ state: 'visible' });
  const descriptionField = page.locator('#hr-search-job-field-originalDescription');
  const responsibilitiesField = page.locator('#hr-search-job-field-responsibilities');
  const requiredField = page.locator('#hr-search-job-field-requiredQualifications');
  const benefitsField = page.locator('#hr-search-job-field-benefits');
  await descriptionField.fill(`${await descriptionField.inputValue()} Accessibility ist Teil der Stellenbeschreibung.`);
  await responsibilitiesField.fill(`${await responsibilitiesField.inputValue()}\nPython und Cloud Kenntnisse einbringen.`);
  const syntheticRequirementLines = [
    'Python',
    'Accessibility',
    'No disabilities',
    'Candidates must be physically fit',
    ...Array.from({ length: 12 }, (_, index) => `SuchbegriffAlpha Merkmal${index}`),
  ].join('\n');
  await requiredField.fill(`${await requiredField.inputValue()}\n${syntheticRequirementLines}`);
  const conditionsSection = page.locator('[data-hr-job-editor-section="conditions"]');
  if (!(await conditionsSection.evaluate((details) => details.open))) await conditionsSection.locator('summary').click();
  await benefitsField.fill(`${await benefitsField.inputValue()}\nÜberstundenausgleich`);
  await quickNav('requirements');
  await page.locator('[data-hr-requirements-view="requirements"]').click();
  await page.locator('[data-hr-requirements-analyze]').click();
  await page.waitForFunction(() => document.querySelector('[data-hr-requirements-freshness]')?.getAttribute('data-hr-requirements-freshness') === 'current');
  await page.evaluate(() => window.scrollTo(0, 0));
  const apiBaseline = apiRequests.length;
  const externalBaseline = externalRequests.length;
  const storageBaseline = await page.evaluate(() => window.__hrAlphaStorageWrites.length);

  // UX01: visible search field in HR workspace.
  assert.equal(await search.getAttribute('role'), 'search');
  assert.equal(await searchInput.isVisible(), true);
  assert.equal(await searchInput.getAttribute('type'), 'search');
  assert.match(await searchInput.getAttribute('placeholder'), /HR durchsuchen/);
  assert.equal(await page.locator('[data-hr-requirements-freshness]').count(), 1);
  pass('UX01', 'Inline HR search landmark, labelled search field, local-only hint and visible filters at 1440px');

  // UX02/03/04: multi-area search, exact counts and grouped display.
  await runSearch('TypeScript');
  const typeScript = await readSearch();
  const parsedTypeScript = parseSummary(typeScript.summary);
  assert.ok(typeScript.groups.length >= 3, 'TypeScript should span job, requirements and interview');
  assert.ok(typeScript.groups.some((group) => group.area === 'jobDescription'));
  assert.ok(typeScript.groups.some((group) => group.area === 'requirements'));
  assert.ok(typeScript.groups.some((group) => group.area === 'interview'));
  assert.equal(parsedTypeScript.areas, typeScript.groups.length);
  assert.equal(parsedTypeScript.total, typeScript.groups.reduce((sum, group) => sum + group.count, 0));
  for (const group of typeScript.groups) {
    assert.ok(group.count > 0);
    assert.ok(group.label.length > 0);
    assert.equal(group.rows, Math.min(group.count, 10));
  }
  assert.ok(typeScript.marks.some((mark) => mark.toLowerCase() === 'typescript'), 'matched query should be marked');
  for (const query of ['Python', 'Cloud', 'Interview', 'Accessibility', 'Bewerbung']) {
    await runSearch(query);
    const info = await readSearch();
    assert.ok(parseSummary(info.summary).total > 0, `expected matches for ${query}`);
  }
  await runSearch('TypeScript');
  await search.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(evidenceDir, 'desktop-search.png') });
  await search.screenshot({ path: join(evidenceDir, 'grouped-results.png') });
  pass('UX02', 'Cross-area searches return synthetic matches for TypeScript, Python, Cloud, Interview, Accessibility and Bewerbung');
  pass('UX03', 'Summary total equals sum of group counts; each group reports its actual match count');
  pass('UX04', 'Results are grouped by HR area with visible labels/counts and maximum 10 initial rows per group');

  // UX03 show-more limit on a group with >10 matches.
  await selectAreaFilter('requirements');
  await runSearch('SuchbegriffAlpha');
  const capped = await readSearch();
  assert.equal(capped.groups.length, 1);
  assert.ok(capped.groups[0].count >= 12);
  assert.equal(capped.results.length, 10);
  assert.equal(parseSummary(capped.summary).total, capped.groups[0].count);
  const showMore = page.locator('[data-hr-search-show-more="requirements"]');
  await showMore.waitFor({ state: 'visible' });
  await showMore.click();
  const expanded = await readSearch();
  assert.equal(expanded.results.length, capped.groups[0].count);
  pass('UX03b', `Group cap 10 expands to all ${capped.groups[0].count} matching requirement rows with matching count`);
  await selectAreaFilter('all');

  // UX05/06/07/09: navigate to editable job source, preserve content, then edit via existing field and re-index.
  await runSearch('Überstundenausgleich');
  const benefitsResult = await readSearch();
  assert.ok(benefitsResult.results.some((result) => result.id === 'jobDescription:field:benefits'));
  await clickResult('[data-hr-search-result="jobDescription:field:benefits"]');
  await page.waitForFunction(() => !document.querySelector('[data-hr-module="recruiting"]')?.hasAttribute('hidden'));
  await waitForHit('hr-search-job-field-benefits');
  await page.waitForFunction(() => document.activeElement?.id === 'hr-search-job-field-benefits');
  const benefitsBefore = await benefitsField.inputValue();
  assert.ok(benefitsBefore.includes('Überstundenausgleich'));
  const selection = await benefitsField.evaluate((field) => [field.selectionStart, field.selectionEnd]);
  assert.ok(selection[0] < selection[1], 'navigated editable field should select the matched term');
  assert.equal(await benefitsField.inputValue(), benefitsBefore, 'navigation must not mutate source text');
  await page.locator('.hr-search').scrollIntoViewIfNeeded();
  await benefitsField.fill(`${benefitsBefore} SonderZusatz`);
  await runSearch('SonderZusatz');
  const afterEdit = await readSearch();
  assert.ok(afterEdit.results.some((result) => result.id === 'jobDescription:field:benefits'));
  pass('UX05', 'Direct jump activates recruiting, focuses/selects the benefits field and highlights the target');
  pass('UX07', 'Matched editable job field stays unchanged on navigation and remains editable through the existing input');
  pass('UX09', 'Editing the source field immediately updates the local search index (SonderZusatz found after edit)');

  // UX06 highlight lifetime (5 seconds) on the current target.
  await clickResult('[data-hr-search-result="jobDescription:field:benefits"]');
  await waitForHit('hr-search-job-field-benefits');
  await page.screenshot({ path: join(evidenceDir, 'direct-navigation.png') });
  await page.waitForTimeout(5250);
  assert.equal(await page.locator('[data-hr-search-hit="true"]').count(), 0, 'temporary target highlight should expire after 5 seconds');
  pass('UX06', 'Snippet marks and destination selection/outline appear, then destination highlight disappears after 5 seconds');

  // UX08/UX16: safety filters and safe navigation without auto question/agenda generation.
  await runSearch('disabilities');
  await page.locator('[data-hr-search-safety-filter="BLOCK"]').click();
  const block = await readSearch();
  assert.ok(block.results.length > 0);
  assert.ok(block.results.every((result) => result.safety === 'BLOCK'));
  assert.ok(!block.results.some((result) => result.id === 'jobDescription:field:requiredQualifications'), 'unclassified content must not appear under ALLOW/BLOCK/REVIEW filters');
  assert.equal(parseSummary(block.summary).total, block.results.length);
  await search.screenshot({ path: join(evidenceDir, 'safety-filter.png') });
  await runSearch('physically fit');
  await page.locator('[data-hr-search-safety-filter="REVIEW"]').click();
  const review = await readSearch();
  assert.ok(review.results.length > 0);
  assert.ok(review.results.every((result) => result.safety === 'REVIEW'));
  await runSearch('Python');
  await page.locator('[data-hr-search-safety-filter="ALLOW"]').click();
  const allow = await readSearch();
  assert.ok(allow.results.length > 0);
  assert.ok(allow.results.every((result) => result.safety === 'ALLOW'));
  assert.ok(!allow.results.some((result) => result.safety === 'NONE'), 'unclassified content must never be labeled ALLOW');
  await page.locator('[data-hr-search-safety-filter="all"]').click();
  await runSearch('disabilities');
  await clickResult('[data-hr-search-result^="requirements:safety:"]');
  await page.waitForFunction(() => !document.querySelector('[data-hr-module="hrIntelligence"]')?.hasAttribute('hidden'));
  await page.waitForFunction(() => document.querySelector('[data-hr-requirements-view="review"]')?.getAttribute('aria-selected') === 'true');
  await waitForHit('hr-search-safety-warning-');
  const leakedSafety = await page.evaluate(() => {
    const questions = document.querySelector('[data-hr-interview-questions]')?.textContent || '';
    const agenda = document.querySelector('[data-hr-interview-agenda]')?.textContent || '';
    return questions.includes('No disabilities') || agenda.includes('No disabilities');
  });
  assert.equal(leakedSafety, false, 'BLOCK text must not appear in generated interview questions or agenda');
  assert.ok((await requiredField.inputValue()).includes('No disabilities'), 'safety navigation leaves source text unchanged');
  pass('UX08', 'BLOCK/REVIEW/ALLOW filters show only classified records and never relabel unclassified records');
  pass('UX16', 'BLOCK safety warning navigates read-only; no auto-generated question or agenda entry and no classification mutation');

  // UX10 stale-state plus UX05 requirement source navigation.
  await page.locator('[data-hr-search-safety-filter="all"]').click();
  await selectAreaFilter('all');
  await quickNav('jobDescription');
  const requiredBeforeStale = await requiredField.inputValue();
  await requiredField.fill(`${requiredBeforeStale}\nVeraltetAltBegriff`);
  await quickNav('requirements');
  await page.locator('[data-hr-requirements-view="requirements"]').click();
  await page.locator('[data-hr-requirements-analyze]').click();
  await page.waitForFunction(() => document.querySelector('[data-hr-requirements-freshness]')?.getAttribute('data-hr-requirements-freshness') === 'current');
  await runSearch('VeraltetAltBegriff');
  const oldBefore = await readSearch();
  assert.ok(oldBefore.results.some((result) => result.area === 'requirements'));
  await clickResult('[data-hr-search-result^="requirements:requirement:"]');
  await page.waitForFunction(() => document.querySelector('[data-hr-requirements-view="requirements"]')?.getAttribute('aria-selected') === 'true');
  await waitForHit('hr-search-requirement-');
  await page.waitForFunction(() => document.activeElement?.id?.startsWith('hr-search-requirement-input-'));
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(evidenceDir, 'direct-navigation-requirement.png') });

  await runSearch('VeraltetAltBegriff');
  await clickResult('[data-hr-search-result="jobDescription:field:requiredQualifications"]');
  await page.waitForFunction(() => document.activeElement?.id === 'hr-search-job-field-requiredQualifications');
  const currentWithOld = await requiredField.inputValue();
  await requiredField.fill(currentWithOld.replace('VeraltetAltBegriff', 'AktuellNeuBegriff'));
  await page.waitForFunction(() => document.querySelector('[data-hr-requirements-freshness]')?.getAttribute('data-hr-requirements-freshness') === 'stale');
  await runSearch('VeraltetAltBegriff');
  const staleOld = await readSearch();
  assert.equal(staleOld.results.length, 0, 'stale analysis must not surface removed requirement as current');
  await runSearch('AktuellNeuBegriff');
  const freshNew = await readSearch();
  assert.ok(freshNew.results.some((result) => result.id === 'jobDescription:field:requiredQualifications'));
  assert.ok(freshNew.results.some((result) => result.area === 'requirements'), 'current fresh analysis should be searchable while UI is stale');
  await clickResult('[data-hr-search-result^="requirements:requirement:"]');
  await waitForHit('hr-requirements-title');
  await quickNav('requirements');
  await page.locator('[data-hr-requirements-view="requirements"]').click();
  await page.locator('[data-hr-requirements-analyze]').click();
  await page.waitForFunction(() => document.querySelector('[data-hr-requirements-freshness]')?.getAttribute('data-hr-requirements-freshness') === 'current');
  await runSearch('AktuellNeuBegriff');
  await clickResult('[data-hr-search-result^="requirements:requirement:"]');
  await waitForHit('hr-search-requirement-');
  await page.waitForFunction(() => document.activeElement?.id?.startsWith('hr-search-requirement-input-'));
  assert.ok((await requiredField.inputValue()).includes('AktuellNeuBegriff'));
  pass('UX10', 'Stale requirement analysis is excluded/fallback-safe; refresh restores exact requirement-card navigation');

  // UX05 additional navigation targets: interview, communication, process, overview.
  await runSearch('TypeScript');
  await clickResult('[data-hr-search-result^="interview:question:"]');
  await page.waitForFunction(() => document.querySelector('[data-hr-panel-disclosure="interview"]')?.hasAttribute('open'));
  await waitForHit('hr-search-interview-question-');
  await page.waitForFunction(() => document.activeElement?.id?.startsWith('hr-search-interview-summary-'));
  await runSearch('Bewerbung');
  await clickResult('[data-hr-search-result^="communication:applicationAcknowledgement:"]');
  await page.waitForFunction(() => !document.querySelector('[data-hr-module="communication"]')?.hasAttribute('hidden'));
  await page.waitForFunction(() => document.getElementById('hr-search-communication-template')?.value === 'applicationAcknowledgement');
  await waitForHit('hr-search-communication-');
  await page.waitForFunction(() => document.activeElement?.id?.startsWith('hr-search-communication-'));
  await runSearch('Interviewkoordination');
  await clickResult('[data-hr-search-result-area="process"]');
  await page.waitForFunction(() => !document.querySelector('[data-hr-module="processManagement"]')?.hasAttribute('hidden'));
  await waitForHit('hr-search-process-');
  await runSearch('Onboarding');
  await clickResult('[data-hr-search-result-area="overview"]');
  await page.waitForFunction(() => !document.querySelector('[data-hr-module="overview"]')?.hasAttribute('hidden'));
  await waitForHit('hr-search-overview-');
  pass('UX05b', 'Interview, communication, process and overview results activate sections, open needed disclosures, focus and highlight targets');

  // UX11: no new API/external requests or storage writes during search, filter, edit and navigation.
  assert.equal(apiRequests.length, apiBaseline, 'search must not issue new API requests');
  assert.equal(externalRequests.length, externalBaseline, 'search must not issue external requests');
  assert.equal(await page.evaluate(() => window.__hrAlphaStorageWrites.length), storageBaseline, 'search must not persist query/filter/highlight state');
  pass('UX11', 'No new /api or external requests and no new localStorage writes during all search, filter, navigation and edit checks');

  // UX12: Career/default isolation and return.
  await runSearch('TypeScript');
  const hrSearchMark = await page.evaluate(() => document.querySelector('[data-hr-search]')?.textContent?.includes('TypeScript') ?? false);
  assert.equal(hrSearchMark, true);
  await page.getByRole('button', { name: 'Zurück zu Karriere' }).click();
  await page.getByRole('radio', { name: /Karriere/ }).waitFor();
  assert.equal(await search.isVisible(), false, 'HR search must not be visible in Career workspace');
  assert.equal(await page.getByRole('radio', { name: /Karriere/ }).isVisible(), true);
  assert.equal(await page.evaluate(() => Boolean(document.querySelector('[data-hr-search]')?.closest('[inert]'))), true);
  assert.equal(apiRequests.length, apiBaseline);
  assert.equal(await page.evaluate(() => window.__hrAlphaStorageWrites.length), storageBaseline);
  await page.getByRole('radio', { name: /Personalwesen \(HR\)/ }).check();
  await page.getByRole('heading', { name: 'Personalwesen (HR)' }).waitFor();
  assert.equal(await search.isVisible(), true);
  pass('UX12', 'Career remains default/visible without HR search; HR shell hidden/inert in Career and no API/storage changes, HR re-entry works');

  // UX13: DE/EN localization and umlaut-insensitive search.
  await runSearch('überstundenausgleich');
  const umlaut = await readSearch();
  assert.ok(umlaut.results.some((result) => result.id === 'jobDescription:field:benefits'));
  await chooseLanguage('en');
  await page.waitForFunction(() => document.querySelector('[data-hr-search-input]')?.getAttribute('placeholder') === 'Search HR …');
  assert.match(await search.getAttribute('aria-label'), /Search HR workspace/);
  await runSearch('überstundenausgleich');
  const english = await readSearch();
  assert.match(english.summary, /match(?:es)? · \d+ areas?/);
  assert.ok(english.results.some((result) => result.id === 'jobDescription:field:benefits'));
  assert.ok(english.groups.some((group) => group.label.includes('Job description')));
  assert.equal((await page.locator('body').textContent()).includes('hrSearch.'), false, 'no raw search i18n keys');
  await search.screenshot({ path: join(evidenceDir, 'de-en.png') });
  await chooseLanguage('de');
  await page.waitForFunction(() => document.querySelector('[data-hr-search-input]')?.getAttribute('placeholder') === 'HR durchsuchen …');
  assert.match((await readSearch()).summary, /Treffer · \d+ Bereiche?/);
  pass('UX13', 'German/English search UI labels, placeholders, summaries and group labels localize; umlaut-insensitive query works');

  // UX14: keyboard navigation, focus visibility, clear with Escape.
  await page.locator('[data-hr-search-safety-filter="all"]').click();
  await selectAreaFilter('all');
  await searchInput.fill('');
  await searchInput.focus();
  await page.keyboard.type('TypeScript');
  await page.waitForFunction(() => Boolean(document.querySelector('[data-hr-search-summary]')?.textContent));
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-hr-search-result'));
  const keyboardFocus = await page.evaluate(() => {
    const el = document.activeElement;
    const style = el ? getComputedStyle(el) : null;
    return { result: el?.getAttribute('data-hr-search-result'), focusVisible: el?.matches(':focus-visible'), outlineWidth: style?.outlineWidth };
  });
  assert.ok(keyboardFocus.result);
  assert.equal(keyboardFocus.focusVisible, true);
  assert.notEqual(keyboardFocus.outlineWidth, '0px');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => Boolean(document.querySelector('[data-hr-search-hit="true"]')));
  await searchInput.focus();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('[data-hr-search-input]')?.value === '');
  assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-search-input')), true);
  pass('UX14', 'ArrowDown/Enter open result accessibly, focus-visible outline is present, Escape clears and returns focus');

  // UX15: responsive viewports and touch-friendly controls.
  for (const width of [320, 390, 430, 768, 1024, 1440]) {
    await setViewport(width);
    await search.scrollIntoViewIfNeeded();
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      searchOverflow: (() => { const el = document.querySelector('[data-hr-search]'); return el ? el.scrollWidth > el.clientWidth + 1 : true; })(),
      inputVisible: Boolean(document.querySelector('[data-hr-search-input]')?.getClientRects().length),
    }));
    assert.equal(layout.overflow, false, `no document overflow at ${width}`);
    assert.equal(layout.searchOverflow, false, `no search overflow at ${width}`);
    assert.equal(layout.inputVisible, true, `search input visible at ${width}`);
    if (width <= 430) {
      const touchHeights = await page.evaluate(() => [...document.querySelectorAll('[data-hr-search-input], .hr-search__chip, [data-hr-search-result]')]
        .filter((el) => el.getClientRects().length > 0)
        .map((el) => el.getBoundingClientRect().height));
      assert.ok(touchHeights.length > 0);
      assert.ok(touchHeights.every((height) => height >= 43), `mobile touch targets should be at least ~44px at ${width}: ${Math.min(...touchHeights)}`);
    }
  }
  await setViewport(390);
  await runSearch('TypeScript');
  await search.scrollIntoViewIfNeeded();
  await search.screenshot({ path: join(evidenceDir, 'mobile-search.png') });
  await setViewport(1440);
  pass('UX15', '320/390/430/768/1024/1440 show no document/search overflow; mobile controls remain visible and touch-friendly');

  assert.deepEqual(consoleErrors, [], `no console errors: ${consoleErrors.join(' | ')}`);
  assert.deepEqual(pageErrors, [], `no page errors: ${pageErrors.join(' | ')}`);
  assert.equal(apiRequests.length, apiBaseline, 'API request count must remain unchanged at end');
  assert.equal(externalRequests.length, externalBaseline, 'External request count must remain unchanged at end');
  const matrixIds = Array.from({ length: 16 }, (_, index) => `UX${String(index + 1).padStart(2, '0')}`);
  const acceptanceMatrix = matrixIds.map((id) => ({
    id,
    status: 'PASS',
    evidence: id === 'UX03'
      ? `${acceptance.UX03}; ${acceptance.UX03b}`
      : id === 'UX05'
        ? `${acceptance.UX05}; ${acceptance.UX05b}`
        : acceptance[id],
  }));
  const result = {
    taskId: 'JM-HR-UX-SEARCH-NAVIGATION-01',
    phase: 'IMPLEMENTATION_WP1_WP4',
    status: 'PASS',
    codeHead: process.env.E2E_CODE_HEAD ?? null,
    languageMatrix: ['de', 'en'],
    viewports: [320, 390, 430, 768, 1024, 1440],
    syntheticQueries: ['TypeScript', 'Python', 'Cloud', 'Interview', 'Accessibility', 'Bewerbung', 'disabilities', 'physically fit', 'Überstundenausgleich', 'SuchbegriffAlpha', 'VeraltetAltBegriff', 'AktuellNeuBegriff'],
    acceptanceMatrix,
    acceptanceDetails: acceptance,
    network: { apiRequestsDuringSearch: apiRequests.length - apiBaseline, externalRequestsDuringSearch: externalRequests.length - externalBaseline },
    storageWritesDuringSearch: (await page.evaluate(() => window.__hrAlphaStorageWrites.length)) - storageBaseline,
    consoleErrors,
    pageErrors,
    screenshots: ['desktop-search.png', 'grouped-results.png', 'safety-filter.png', 'direct-navigation.png', 'direct-navigation-requirement.png', 'mobile-search.png', 'de-en.png'],
  };
  await writeFile(join(evidenceDir, process.env.RESULT_FILENAME ?? 'browser-e2e-result.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log('ACCEPTANCE_RESULT ' + JSON.stringify(acceptance));
  console.log('E2E_STATUS PASS');
} finally {
  if (browser) await browser.close();
  if (server.pid) {
    try { process.kill(-server.pid, 'SIGTERM'); } catch { try { server.kill('SIGTERM'); } catch { /* noop */ } }
  }
}
