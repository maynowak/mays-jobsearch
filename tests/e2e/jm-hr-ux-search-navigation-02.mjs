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
const evidenceDir = process.env.EVIDENCE_DIR ?? join(process.cwd(), 'docs/evidence/JM-HR-UX-SEARCH-NAVIGATION-02');
const browserDir = join(evidenceDir, 'browser');
const resultsDir = join(evidenceDir, 'results');
await mkdir(browserDir, { recursive: true });
await mkdir(resultsDir, { recursive: true });
const server = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port), '--bypass-lock'], {
  stdio: 'inherit',
  detached: process.platform !== 'win32',
});
let browser;
const acceptance = {};
const layoutRows = {};
let responsiveMatrix = [];
const pass = (id, detail) => { acceptance[id] = detail; layoutRows[id] = 'PASS'; console.log(`PASS ${id}: ${detail}`); };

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
  const clearSearchUi = async () => {
    const clearButton = page.locator('.hr-search .field-clear');
    if (await clearButton.isVisible()) await clearButton.click();
    else await searchInput.fill('');
    await page.waitForFunction(() => document.querySelector('[data-hr-search-input]')?.value === '');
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
      marks: [...button.querySelectorAll('mark.search-highlight')].map((mark) => mark.textContent || ''),
    }));
    const marks = [...document.querySelectorAll('.hr-search mark.search-highlight')].map((mark) => mark.textContent || '');
    const resultsPanel = document.querySelector('[data-hr-search-results]');
    const resultBody = document.querySelector('#hr-search-results-body');
    const filtersPanel = document.querySelector('[data-hr-search-area-filters]');
    return {
      summary,
      groups,
      results,
      marks,
      resultsVisible: Boolean(resultsPanel && !resultsPanel.hasAttribute('hidden')),
      resultBodyVisible: Boolean(resultBody && !resultBody.hasAttribute('hidden')),
      filtersVisible: Boolean(filtersPanel && !filtersPanel.hasAttribute('hidden')),
      safetyVisible: [...document.querySelectorAll('[data-hr-search-safety-filter]')].every((button) => button.getClientRects().length > 0),
    };
  });
  const parseSummary = (summary, language = 'de') => {
    const pattern = language === 'de' ? /(\d+) Treffer · (\d+) Bereiche?/ : /(\d+) match(?:es)? · (\d+) areas?/;
    const match = summary.match(pattern);
    assert.ok(match, `summary should be parseable (${language}): ${summary}`);
    return { total: Number(match[1]), areas: Number(match[2]) };
  };
  const chooseLanguage = async (language) => {
    const direct = page.getByRole('button', { name: language.toUpperCase(), exact: true });
    if (await direct.isVisible()) { await direct.click(); return; }
    await page.locator('button.burger').click();
    await page.locator('.mobile-lang').getByRole('button', { name: language.toUpperCase(), exact: true }).click();
    await page.keyboard.press('Escape');
  };
  const waitForPlaceholder = async (language) => {
    const expected = language === 'de' ? 'HR durchsuchen …' : 'Search HR …';
    await page.waitForFunction((text) => document.querySelector('[data-hr-search-input]')?.getAttribute('placeholder') === text, expected);
  };
  const waitForHit = async (prefix) => {
    await page.waitForFunction((expected) => {
      const hit = document.querySelector('[data-hr-search-hit="true"]');
      return Boolean(hit && hit.id.startsWith(expected));
    }, prefix, { timeout: 5000 });
  };

  // Synthetic setup through existing local examples and fields.
  await page.locator('[data-hr-interview-load-example]').evaluate((button) => button.click());
  await page.waitForFunction(() => document.getElementById('hr-search-job-field-title')?.value.includes('Frontend-Entwickler'));
  await quickNav('jobDescription');
  await page.locator('#hr-search-job-field-title').waitFor({ state: 'visible' });
  const requiredField = page.locator('#hr-search-job-field-requiredQualifications');
  const benefitsField = page.locator('#hr-search-job-field-benefits');
  await requiredField.fill(`${await requiredField.inputValue()}\nTeamfähigkeit\nNo disabilities\nCandidates must be physically fit`);
  const conditionsSection = page.locator('[data-hr-job-editor-section="conditions"]');
  if (!(await conditionsSection.evaluate((details) => details.open))) await conditionsSection.locator('summary').click();
  await benefitsField.fill(`${await benefitsField.inputValue()}\nÜberstundenausgleich, Änderung, Öffentlich, Straße`);
  await quickNav('requirements');
  await page.locator('[data-hr-requirements-view="requirements"]').click();
  await page.locator('[data-hr-requirements-analyze]').click();
  await page.waitForFunction(() => document.querySelector('[data-hr-requirements-freshness]')?.getAttribute('data-hr-requirements-freshness') === 'current');
  await page.evaluate(() => window.scrollTo(0, 0));
  const apiBaseline = apiRequests.length;
  const externalBaseline = externalRequests.length;

  // L01/L02: sticky header does not cover search, labels or safety filters; scroll/focus offsets hold.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.evaluate(() => document.querySelector('.hr-search')?.scrollIntoView({ block: 'start', behavior: 'auto' }));
  await page.waitForTimeout(120);
  const headerGeometry = await page.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const box = el.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, width: box.width, height: box.height };
    };
    const nav = rect('header.navbar');
    const searchBox = rect('.hr-search');
    const label = rect('.hr-search__label');
    const input = rect('[data-hr-search-input]');
    const safety = rect('.hr-search__safety-row');
    const safetyButtons = [...document.querySelectorAll('[data-hr-search-safety-filter]')].map((button) => {
      const box = button.getBoundingClientRect();
      return { text: button.textContent, top: box.top, bottom: box.bottom, left: box.left, right: box.right };
    });
    return {
      nav, searchBox, label, input, safety, safetyButtons,
      safe: Boolean(nav && searchBox && label && input && safety
        && searchBox.top >= nav.bottom
        && label.top >= nav.bottom
        && input.top >= nav.bottom
        && safety.top >= nav.bottom
        && safety.bottom <= window.innerHeight
        && safety.left >= 0 && safety.right <= window.innerWidth
        && safetyButtons.length === 4
        && safetyButtons.every((button) => button.top >= nav.bottom && button.bottom <= window.innerHeight && button.left >= 0 && button.right <= window.innerWidth)),
      documentOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      safetyButtonsCount: safetyButtons.length,
    };
  });
  assert.equal(headerGeometry.safe, true, `search must sit below sticky navbar: ${JSON.stringify(headerGeometry)}`);
  assert.equal(headerGeometry.documentOverflow, false);
  await searchInput.focus();
  assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-search-input')), true);
  pass('L01', 'Sticky main navbar never covers search card, search label/input or focus target after scroll/focus; scroll-margin-top holds');

  const safetyVisibility = await page.evaluate(() => {
    const section = document.querySelector('.hr-search');
    const buttons = [...document.querySelectorAll('[data-hr-search-safety-filter]')];
    if (!section || buttons.length !== 4) return false;
    const card = section.getBoundingClientRect();
    return buttons.every((button) => {
      const box = button.getBoundingClientRect();
      return box.width > 0 && box.height >= 36 && box.left >= card.left && box.right <= card.right + 1 && box.top >= card.top && box.bottom <= card.bottom + 1;
    });
  });
  assert.equal(safetyVisibility, true);
  pass('L02', 'All four safety filters are fully visible inside the compact search card and below the main navigation');

  // L03/L04/L05: quick navigation and sidebar remain in containers; submenus don't overlap neighbors; long labels wrap.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('.hr-workspace-shell__quick-nav').scrollIntoViewIfNeeded();
  const navCheck = await page.evaluate(() => {
    const groups = [...document.querySelectorAll('.hr-workspace-shell__quick-nav-group')];
    groups.forEach((group) => {
      if (!group.open) {
        const summary = group.querySelector('summary');
        summary?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    });
    const quickNav = document.querySelector('.hr-workspace-shell__quick-nav').getBoundingClientRect();
    const groupRects = groups.map((group) => ({ id: group.getAttribute('data-hr-quick-group'), rect: group.getBoundingClientRect() }));
    const overlaps = [];
    for (let index = 0; index < groupRects.length; index += 1) {
      for (let other = index + 1; other < groupRects.length; other += 1) {
        const a = groupRects[index].rect;
        const b = groupRects[other].rect;
        const overlapX = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const overlapY = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        if (overlapX > 0.5 && overlapY > 0.5) overlaps.push([groupRects[index].id, groupRects[other].id]);
      }
    }
    const quickChildrenOut = [...document.querySelectorAll('.hr-workspace-shell__quick-nav *')]
      .filter((element) => element.getClientRects().length > 0)
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return box.left < quickNav.left - 1 || box.right > quickNav.right + 1 || box.bottom > quickNav.bottom + 1;
      })
      .map((element) => element.textContent?.trim().slice(0, 50));
    const navCard = document.querySelector('.hr-workspace-shell__nav-card');
    const navCardVisible = Boolean(navCard && navCard.getClientRects().length > 0);
    const navRect = navCardVisible ? navCard.getBoundingClientRect() : null;
    const navButtons = navCardVisible ? [...navCard.querySelectorAll('.ui-dashboard-navigation__button')] : [];
    const navButtonsOut = navRect ? navButtons.filter((button) => {
      const box = button.getBoundingClientRect();
      return box.left < navRect.left - 1 || box.right > navRect.right + 1 || box.bottom > navRect.bottom + 1;
    }).map((button) => button.textContent?.trim()) : [];
    const navButtonsOverflow = navCardVisible ? navButtons.filter((button) => button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1).map((button) => button.textContent?.trim()) : [];
    const longLabels = [...document.querySelectorAll('.hr-workspace-shell__quick-nav-link, .hr-workspace-shell__quick-nav-group > summary, .hr-workspace-shell__nav-card .ui-dashboard-navigation__button')]
      .filter((element) => element.getClientRects().length > 0)
      .filter((element) => (element.textContent || '').includes('HR-Kommunikationsvorlagen') || (element.textContent || '').includes('Fristen- und Abhängigkeitsanalyse'))
      .map((element) => ({
        text: (element.textContent || '').trim(),
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        whiteSpace: getComputedStyle(element).whiteSpace,
        overflowWrap: getComputedStyle(element).overflowWrap,
      }));
    return {
      groupCount: groups.length,
      overlaps,
      quickNavOverflow: document.querySelector('.hr-workspace-shell__quick-nav').scrollWidth > document.querySelector('.hr-workspace-shell__quick-nav').clientWidth + 1,
      quickChildrenOut,
      navButtonsOut,
      navButtonsOverflow,
      longLabels,
      documentOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
  assert.equal(navCheck.groupCount, 4);
  assert.deepEqual(navCheck.overlaps, []);
  assert.equal(navCheck.quickNavOverflow, false);
  assert.deepEqual(navCheck.quickChildrenOut, []);
  assert.deepEqual(navCheck.navButtonsOut, []);
  assert.deepEqual(navCheck.navButtonsOverflow, []);
  assert.equal(navCheck.documentOverflow, false);
  assert.ok(navCheck.longLabels.length >= 2);
  assert.ok(navCheck.longLabels.every((label) => label.scrollWidth <= label.clientWidth + 1 && label.whiteSpace === 'normal' && label.overflowWrap === 'anywhere'));
  pass('L03', 'Quick-navigation groups, links and sidebar buttons remain fully inside their containers (no scrollWidth/rect overflow)');

  await page.locator('[data-hr-quick-target="communication"]').click();
  await page.waitForFunction(() => !document.querySelector('[data-hr-module="communication"]')?.hasAttribute('hidden'));
  await page.waitForFunction(() => document.querySelector('[data-hr-quick-target="communication"]')?.getAttribute('aria-current') === 'page');
  const communicationNav = await page.evaluate(() => {
    const active = document.querySelector('[data-hr-quick-target="communication"]');
    const card = document.querySelector('.hr-workspace-shell__quick-nav').getBoundingClientRect();
    const group = active?.closest('details')?.getBoundingClientRect();
    const box = active?.getBoundingClientRect();
    return {
      text: active?.textContent?.trim(),
      active: active?.getAttribute('aria-current'),
      insideGroup: Boolean(active && group && box && box.left >= group.left - 1 && box.right <= group.right + 1 && box.bottom <= group.bottom + 1),
      insideCard: Boolean(active && box && box.left >= card.left - 1 && box.right <= card.right + 1 && box.bottom <= card.bottom + 1),
      scrollOk: Boolean(active && active.scrollWidth <= active.clientWidth + 1),
    };
  });
  assert.equal(communicationNav.text, 'HR-Kommunikationsvorlagen');
  assert.equal(communicationNav.active, 'page');
  assert.equal(communicationNav.insideGroup, true);
  assert.equal(communicationNav.insideCard, true);
  assert.equal(communicationNav.scrollOk, true);
  assert.deepEqual(navCheck.overlaps, []);
  pass('L04', 'Open communication submenu contains the active tile inside its group/card and does not overlap neighboring groups');
  pass('L05', 'Long German navigation labels (HR-Kommunikationsvorlagen, Fristen- und Abhängigkeitsanalyse) wrap within container without clipping');

  // Capture desktop navigation/communication evidence and compact search closed state.
  await page.locator('[data-hr-quick-target="communication"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(browserDir, 'communication-submenu.png') });
  await page.locator('.hr-workspace-shell__quick-nav').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(browserDir, 'navigation-desktop.png') });

  // L06/L07: compact search height, collapsible filters/results, query preserved and no overlap of following content.
  await page.evaluate(() => window.scrollTo(0, 0));
  await clearSearchUi();
  await page.waitForTimeout(80);
  const compactClosed = await page.evaluate(() => {
    const card = document.querySelector('.hr-search').getBoundingClientRect();
    const layout = document.querySelector('.hr-workspace-shell__layout').getBoundingClientRect();
    const results = document.querySelector('[data-hr-search-results]');
    const filters = document.querySelector('[data-hr-search-area-filters]');
    return {
      height: card.height,
      resultsHidden: Boolean(results?.hasAttribute('hidden')),
      filtersHidden: Boolean(filters?.hasAttribute('hidden')),
      safetyVisible: [...document.querySelectorAll('[data-hr-search-safety-filter]')].every((button) => button.getClientRects().length > 0),
      emptyVisible: Boolean(document.querySelector('[data-hr-search-empty]')?.getClientRects().length),
      noOverlap: layout.top >= card.bottom - 1,
    };
  });
  assert.ok(compactClosed.height <= 285, `desktop compact search should be shorter than prior 388px card: ${compactClosed.height}`);
  assert.equal(compactClosed.resultsHidden, true);
  assert.equal(compactClosed.filtersHidden, true);
  assert.equal(compactClosed.safetyVisible, true);
  assert.equal(compactClosed.emptyVisible, true);
  assert.equal(compactClosed.noOverlap, true);
  await page.screenshot({ path: join(browserDir, 'compact-search.png') });
  await page.locator('.hr-search').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(browserDir, 'header-search-desktop.png') });
  pass('L06', `Compact closed search card is ${Math.round(compactClosed.height)}px high with visible safety filters and empty state; previous ~388px card was reduced`);

  await runSearch('TypeScript');
  const expandedSearch = await readSearch();
  assert.equal(expandedSearch.resultsVisible, true);
  assert.equal(expandedSearch.resultBodyVisible, true);
  const expandedGeometry = await page.evaluate(() => {
    const card = document.querySelector('.hr-search').getBoundingClientRect();
    const layout = document.querySelector('.hr-workspace-shell__layout').getBoundingClientRect();
    return { noOverlay: layout.top >= card.bottom - 1 };
  });
  assert.equal(expandedGeometry.noOverlay, true);
  await page.locator('.hr-search').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(browserDir, 'search-results-expanded.png') });
  await page.locator('[data-hr-search-results-toggle]').click();
  const collapsedResults = await readSearch();
  assert.equal(collapsedResults.resultBodyVisible, false);
  assert.equal(collapsedResults.resultsVisible, true);
  assert.equal(await searchInput.inputValue(), 'TypeScript');
  assert.ok(collapsedResults.summary.length > 0);
  await page.locator('[data-hr-search-results-toggle]').click();
  assert.equal((await readSearch()).resultBodyVisible, true);
  await page.locator('[data-hr-search-filter-toggle]').click();
  assert.equal((await readSearch()).filtersVisible, true);
  assert.equal(await searchInput.inputValue(), 'TypeScript');
  await page.locator('[data-hr-search-area-filter="requirements"]').click();
  assert.equal((await readSearch()).filtersVisible, false);
  assert.equal(await searchInput.inputValue(), 'TypeScript');
  await page.locator('[data-hr-search-filter-toggle]').click();
  await page.locator('[data-hr-search-area-filter="all"]').click();
  assert.equal(await searchInput.inputValue(), 'TypeScript');
  pass('L07', 'Results overview and area filters expand/collapse independently; query and visible count are preserved and content stays in flow');

  // L08/L09/L10: umlaut/digraph/ß normalization, multiword/partial search, original-position highlighting.
  const variantQueries = [
    ['Überstundenausgleich', 'Ueberstundenausgleich', 'Uberstundenausgleich'],
    ['Änderung', 'Aenderung', 'Anderung'],
    ['Öffentlich', 'Oeffentlich', 'Offentlich'],
    ['Straße', 'Strasse'],
  ];
  const normalizedIds = [];
  for (const variants of variantQueries) {
    const idsPerVariant = [];
    for (const variant of variants) {
      await runSearch(variant);
      const info = await readSearch();
      const ids = info.results.map((result) => result.id).sort();
      assert.ok(ids.includes('jobDescription:field:benefits'), `variant ${variant} should hit benefits`);
      assert.ok(ids.length > 0);
      idsPerVariant.push(ids.join(','));
    }
    assert.ok(idsPerVariant.every((ids) => ids === idsPerVariant[0]), `variants ${variants.join('/')} should return identical result IDs`);
    normalizedIds.push({ variants, ids: idsPerVariant[0] });
  }
  await runSearch('Uberstundenausgleich');
  const highlightInfo = await readSearch();
  assert.ok(highlightInfo.marks.includes('Überstundenausgleich'), `highlight must use original spelling: ${highlightInfo.marks.join('|')}`);
  await runSearch('Strasse');
  const strasseHighlight = await readSearch();
  assert.ok(strasseHighlight.marks.includes('Straße'), `ß highlight must preserve original spelling: ${strasseHighlight.marks.join('|')}`);
  await runSearch('änderung offentlich');
  const multiword = await readSearch();
  assert.ok(multiword.results.some((result) => result.id === 'jobDescription:field:benefits'));
  assert.ok(multiword.marks.includes('Änderung') && multiword.marks.includes('Öffentlich'));
  await runSearch('berstunden');
  assert.ok((await readSearch()).results.some((result) => result.id === 'jobDescription:field:benefits'));
  assert.equal((await searchInput.inputValue()), 'berstunden');
  pass('L08', 'Überstundenausgleich/Ueberstundenausgleich/Uberstundenausgleich and Änderung/Aenderung/Anderung, Öffentlich/Oeffentlich/Offentlich, Straße/Strasse return identical result sets');
  pass('L09', 'Multiword (änderung offentlich) and partial (berstunden) search still match deterministically');
  pass('L10', 'Highlighting marks original text characters (Überstundenausgleich, Straße, Änderung, Öffentlich) at correct positions without replacing source spellings');

  // L11: DE/EN UI language separation, no hardcoded mixed-language explanations, source text untouched.
  await runSearch('subjektiv');
  const germanIssue = await readSearch();
  assert.ok(germanIssue.results.some((result) => result.area === 'requirements' && result.text.includes('subjektiv')));
  const germanSearchText = await search.textContent();
  assert.equal(germanSearchText.includes('This wording is subjective'), false);
  assert.equal(germanSearchText.includes('Replace broad wording'), false);
  assert.equal(await searchInput.getAttribute('placeholder'), 'HR durchsuchen …');
  assert.equal(germanSearchText.includes('hrSearch.'), false);
  await chooseLanguage('en');
  await waitForPlaceholder('en');
  await runSearch('subjective');
  const englishIssue = await readSearch();
  assert.ok(englishIssue.results.some((result) => result.area === 'requirements' && result.text.includes('subjective')));
  const englishSearchText = await search.textContent();
  assert.equal(englishSearchText.includes('Der Wortlaut ist subjektiv'), false);
  assert.equal(await searchInput.getAttribute('placeholder'), 'Search HR …');
  assert.equal(englishSearchText.includes('hrSearch.'), false);
  await runSearch('subjektiv');
  assert.equal((await readSearch()).results.some((result) => result.area === 'requirements'), false, 'German-only explanation must not leak into English index');
  await chooseLanguage('de');
  await waitForPlaceholder('de');
  await runSearch('subjective');
  assert.equal((await readSearch()).results.some((result) => result.area === 'requirements'), false, 'English-only explanation must not leak into German index');
  pass('L11', 'German UI shows German localized explanation, English UI shows English explanation; source texts stay original and no mixed-language analyzer strings remain');

  // L12: singular/plural summary labels in DE and EN.
  await clearSearchUi();
  await selectAreaFilter('jobDescription');
  await runSearch('Frontend-Entwickler');
  const singularDe = await readSearch();
  assert.equal(singularDe.summary, '1 Treffer · 1 Bereich');
  assert.deepEqual(parseSummary(singularDe.summary, 'de'), { total: 1, areas: 1 });
  await selectAreaFilter('all');
  await runSearch('TypeScript');
  const pluralDe = await readSearch();
  const pluralDeParsed = parseSummary(pluralDe.summary, 'de');
  assert.ok(pluralDeParsed.total >= 2 && pluralDeParsed.areas >= 2);
  assert.match(pluralDe.summary, /^\d+ Treffer · \d+ Bereiche$/);
  await chooseLanguage('en');
  await waitForPlaceholder('en');
  await clearSearchUi();
  await selectAreaFilter('jobDescription');
  await runSearch('Frontend-Entwickler');
  const singularEn = await readSearch();
  assert.equal(singularEn.summary, '1 match · 1 area');
  await selectAreaFilter('all');
  await runSearch('TypeScript');
  const pluralEn = await readSearch();
  const pluralEnParsed = parseSummary(pluralEn.summary, 'en');
  assert.ok(pluralEnParsed.total >= 2 && pluralEnParsed.areas >= 2);
  assert.match(pluralEn.summary, /^\d+ matches · \d+ areas$/);
  await chooseLanguage('de');
  await waitForPlaceholder('de');
  pass('L12', 'Singular/plural labels verified: 1 Treffer/1 Bereich/2+ Treffer/Bereiche and 1 match/1 area/2+ matches/areas');

  // L13: one single accessible clear control, native WebKit search cancel hidden.
  await clearSearchUi();
  await runSearch('TypeScript');
  const clearControl = await page.evaluate(() => {
    const input = document.querySelector('[data-hr-search-input]');
    const clearButtons = [...document.querySelectorAll('.hr-search .field-clear')].filter((button) => button.getClientRects().length > 0);
    const cancelRule = [...document.styleSheets].some((sheet) => {
      try {
        return [...sheet.cssRules].some((rule) => {
          const text = rule.cssText || '';
          return text.includes('::-webkit-search-cancel-button') && text.includes('display: none');
        });
      } catch {
        return false;
      }
    });
    return {
      clearCount: clearButtons.length,
      clearLabel: clearButtons[0]?.getAttribute('aria-label'),
      clearTitle: clearButtons[0]?.getAttribute('title'),
      cancelRule,
      inputType: input?.getAttribute('type'),
    };
  });
  assert.equal(clearControl.clearCount, 1);
  assert.equal(clearControl.clearLabel, 'HR-Suche zurücksetzen');
  assert.equal(clearControl.clearTitle, 'HR-Suche zurücksetzen');
  assert.equal(clearControl.inputType, 'search');
  assert.equal(clearControl.cancelRule, true, 'native WebKit search cancel pseudo element must be hidden by stylesheet');
  pass('L13', 'Exactly one accessible FieldClear × control is visible; native WebKit duplicate search cancel button is hidden');

  // L14: keyboard operation, focus visibility, results Enter and Escape clear.
  await clearSearchUi();
  await searchInput.focus();
  await page.keyboard.type('TypeScript');
  await page.waitForFunction(() => Boolean(document.querySelector('[data-hr-search-summary]')?.textContent));
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-hr-search-result'));
  const focusVisual = await page.evaluate(() => {
    const active = document.activeElement;
    return {
      result: active?.getAttribute('data-hr-search-result'),
      focusVisible: active?.matches(':focus-visible'),
      outlineWidth: active ? getComputedStyle(active).outlineWidth : null,
    };
  });
  assert.ok(focusVisual.result);
  assert.equal(focusVisual.focusVisible, true);
  assert.notEqual(focusVisual.outlineWidth, '0px');
  await page.keyboard.press('Enter');
  await waitForHit('hr-search-job-field-');
  await page.waitForFunction(() => Boolean(document.activeElement?.id?.startsWith('hr-search-job-field-')));
  await searchInput.focus();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('[data-hr-search-input]')?.value === '');
  assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-hr-search-input')), true);
  await page.keyboard.press('Tab');
  const tabTarget = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    filterToggle: document.activeElement?.hasAttribute('data-hr-search-filter-toggle'),
  }));
  assert.equal(tabTarget.filterToggle, true);
  pass('L14', 'Keyboard: ArrowDown/Enter activates a result, focus-visible outline is visible, Escape clears and returns focus, Tab reaches filter toggle');

  // L17: direct destination navigation with focus and temporary highlight.
  await runSearch('Uberstundenausgleich');
  await page.locator('[data-hr-search-result="jobDescription:field:benefits"]').click();
  await page.waitForFunction(() => !document.querySelector('[data-hr-module="recruiting"]')?.hasAttribute('hidden'));
  await waitForHit('hr-search-job-field-benefits');
  await page.waitForFunction(() => document.activeElement?.id === 'hr-search-job-field-benefits');
  const destinationSelection = await benefitsField.evaluate((field) => ({
    value: field.value,
    selectionStart: field.selectionStart,
    selectionEnd: field.selectionEnd,
    selected: field.value.slice(field.selectionStart, field.selectionEnd),
  }));
  assert.ok(destinationSelection.value.includes('Überstundenausgleich'));
  assert.equal(destinationSelection.selected, 'Überstundenausgleich');
  pass('L17', 'Direct result navigation focuses/selects the original source term at destination and sets temporary highlight');

  // L18: safety boundary in browser; BLOCK/REVIEW not auto-converted into questions/agenda and source unchanged.
  await runSearch('No disabilities');
  const safetyBefore = await readSearch();
  assert.ok(safetyBefore.results.some((result) => result.safety === 'BLOCK'));
  await page.locator('[data-hr-search-safety-filter="BLOCK"]').click();
  const blockOnly = await readSearch();
  assert.ok(blockOnly.results.length > 0);
  assert.ok(blockOnly.results.every((result) => result.safety === 'BLOCK'));
  await page.locator('[data-hr-search-safety-filter="all"]').click();
  await page.locator('[data-hr-search-result^="requirements:safety:"]').first().click();
  await page.waitForFunction(() => document.querySelector('[data-hr-requirements-view="review"]')?.getAttribute('aria-selected') === 'true');
  await waitForHit('hr-search-safety-warning-');
  const safetyLeak = await page.evaluate(() => {
    const questions = document.querySelector('[data-hr-interview-questions]')?.textContent || '';
    const agenda = document.querySelector('[data-hr-interview-agenda]')?.textContent || '';
    return questions.includes('No disabilities') || agenda.includes('No disabilities');
  });
  assert.equal(safetyLeak, false);
  assert.ok((await requiredField.inputValue()).includes('No disabilities'));
  pass('L18', 'BLOCK/REVIEW search results stay read-only; no auto-generated question/agenda entries and source text remains unchanged (matrix regression separately)');

  // L15/L16 and responsive matrix: all widths x DE/EN.
  const widths = [320, 390, 430, 768, 1024, 1440];
  for (const language of ['de', 'en']) {
    await chooseLanguage(language);
    await waitForPlaceholder(language);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await clearSearchUi();
      await page.locator('[data-hr-quick-target="communication"]').evaluate((button) => {
        const group = button.closest('details');
        if (group && !group.open) group.open = true;
      });
      await page.waitForTimeout(60);
      const closed = await page.evaluate(() => {
        const card = document.querySelector('.hr-search').getBoundingClientRect();
        const layout = document.querySelector('.hr-workspace-shell__layout').getBoundingClientRect();
        const results = document.querySelector('[data-hr-search-results]');
        return {
          searchVisible: card.width > 0 && card.height > 0,
          compactHeight: card.height,
          resultsHidden: Boolean(results?.hasAttribute('hidden')),
          emptyVisible: Boolean(document.querySelector('[data-hr-search-empty]')?.getClientRects().length),
          safetyVisible: [...document.querySelectorAll('[data-hr-search-safety-filter]')].every((button) => button.getClientRects().length > 0),
          noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
          noOverlay: layout.top >= card.bottom - 1,
          mainWidth: document.querySelector('.hr-workspace-shell__main')?.getBoundingClientRect().width ?? 0,
          shellInnerWidth: document.querySelector('.hr-workspace-shell__layout')?.getBoundingClientRect().width ?? 0,
        };
      });
      assert.equal(closed.searchVisible, true);
      assert.equal(closed.resultsHidden, true);
      assert.equal(closed.emptyVisible, true);
      assert.equal(closed.safetyVisible, true);
      assert.equal(closed.noOverflow, true);
      assert.equal(closed.noOverlay, true);
      if (width <= 767) {
        assert.ok(closed.mainWidth >= closed.shellInnerWidth - 1, `${language}/${width}: main should use full single-column width on mobile`);
      } else {
        assert.ok(closed.mainWidth >= 200 && closed.mainWidth <= closed.shellInnerWidth, `${language}/${width}: main should occupy its remaining grid column`);
      }

      await runSearch('TypeScript');
      const open = await page.evaluate(() => {
        const results = document.querySelector('[data-hr-search-results]');
        const body = document.querySelector('#hr-search-results-body');
        const summary = document.querySelector('[data-hr-search-summary]')?.textContent?.trim() || '';
        return {
          resultsVisible: Boolean(results && !results.hasAttribute('hidden')),
          bodyVisible: Boolean(body && !body.hasAttribute('hidden')),
          summary,
          noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
          safetyVisible: [...document.querySelectorAll('[data-hr-search-safety-filter]')].every((button) => button.getClientRects().length > 0),
        };
      });
      assert.equal(open.resultsVisible, true);
      assert.equal(open.bodyVisible, true);
      assert.ok(parseSummary(open.summary, language).total > 0);
      assert.equal(open.noOverflow, true);
      assert.equal(open.safetyVisible, true);

      await page.locator('[data-hr-quick-target="communication"]').evaluate((button) => {
        const group = button.closest('details');
        if (group && !group.open) group.open = true;
      });
      await page.locator('[data-hr-quick-target="communication"]').click();
      await page.waitForFunction(() => !document.querySelector('[data-hr-module="communication"]')?.hasAttribute('hidden'));
      await page.locator('[data-hr-communication-template-select]').selectOption('respectfulRejection');
      const comm = await page.evaluate(() => {
        const select = document.querySelector('[data-hr-communication-template-select]');
        const active = document.querySelector('[data-hr-quick-target="communication"]');
        const quickNav = document.querySelector('.hr-workspace-shell__quick-nav')?.getBoundingClientRect();
        const activeBox = active?.getBoundingClientRect();
        return {
          selected: select?.value,
          active: active?.getAttribute('aria-current'),
          inside: Boolean(quickNav && activeBox && activeBox.left >= quickNav.left - 1 && activeBox.right <= quickNav.right + 1 && activeBox.bottom <= quickNav.bottom + 1),
          noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
        };
      });
      assert.equal(comm.selected, 'respectfulRejection');
      assert.equal(comm.active, 'page');
      assert.equal(comm.inside, true);
      assert.equal(comm.noOverflow, true);

      const quick = await page.evaluate(() => {
        const groups = [...document.querySelectorAll('.hr-workspace-shell__quick-nav-group')];
        groups.forEach((group) => { group.open = true; });
        const quickNav = document.querySelector('.hr-workspace-shell__quick-nav').getBoundingClientRect();
        const rects = groups.map((group) => group.getBoundingClientRect());
        const overlaps = [];
        for (let i = 0; i < rects.length; i += 1) {
          for (let j = i + 1; j < rects.length; j += 1) {
            const ox = Math.max(0, Math.min(rects[i].right, rects[j].right) - Math.max(rects[i].left, rects[j].left));
            const oy = Math.max(0, Math.min(rects[i].bottom, rects[j].bottom) - Math.max(rects[i].top, rects[j].top));
            if (ox > 0.5 && oy > 0.5) overlaps.push([i, j]);
          }
        }
        const out = [...document.querySelectorAll('.hr-workspace-shell__quick-nav *')]
          .filter((element) => element.getClientRects().length > 0)
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return box.left < quickNav.left - 1 || box.right > quickNav.right + 1 || box.bottom > quickNav.bottom + 1;
          }).length;
        const touchTargets = [...document.querySelectorAll('.hr-workspace-shell__quick-nav-link, .hr-search__chip, .hr-search__results-toggle, .hr-search__result, [data-hr-search-input]')]
          .filter((element) => element.getClientRects().length > 0)
          .map((element) => element.getBoundingClientRect().height);
        const minTouch = touchTargets.length > 0 ? Math.min(...touchTargets) : 0;
        return { overlaps, out, minTouch, noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1 };
      });
      assert.deepEqual(quick.overlaps, []);
      assert.equal(quick.out, 0);
      assert.equal(quick.noOverflow, true);

      await page.evaluate(() => window.scrollTo(0, 0));
      await clearSearchUi();
      await runSearch('TypeScript');
      await page.locator('[data-hr-search-result="jobDescription:field:requiredQualifications"]').click();
      await waitForHit('hr-search-job-field-requiredQualifications');
      await page.waitForFunction(() => document.activeElement?.id === 'hr-search-job-field-requiredQualifications');
      await page.waitForFunction(() => {
        const field = document.getElementById('hr-search-job-field-requiredQualifications');
        const navbar = document.querySelector('header.navbar')?.getBoundingClientRect();
        if (!field || !navbar) return false;
        const box = field.getBoundingClientRect();
        return field.getAttribute('data-hr-search-hit') === 'true'
          && box.top >= navbar.bottom - 1
          && box.bottom <= window.innerHeight + 1;
      }, { timeout: 3000 });
      const focusNav = await page.evaluate(() => {
        const field = document.getElementById('hr-search-job-field-requiredQualifications');
        const navbar = document.querySelector('header.navbar')?.getBoundingClientRect();
        const box = field?.getBoundingClientRect();
        return {
          active: document.activeElement?.id,
          hit: field?.getAttribute('data-hr-search-hit'),
          visibleBelowNav: Boolean(box && navbar && box.top >= navbar.bottom - 1 && box.bottom <= window.innerHeight + 1),
        };
      });
      assert.equal(focusNav.active, 'hr-search-job-field-requiredQualifications');
      assert.equal(focusNav.hit, 'true');
      assert.equal(focusNav.visibleBelowNav, true);

      // viewport/touch requirement for mobile widths
      if (width <= 430) {
        const touch = await page.evaluate(() => {
          const targets = [...document.querySelectorAll('.hr-search__chip, .hr-search__results-toggle, .hr-search__result, [data-hr-search-input], .hr-workspace-shell__quick-nav-link, [data-hr-quick-target]')]
            .filter((element) => element.getClientRects().length > 0)
            .map((element) => element.getBoundingClientRect().height);
          return { min: targets.length ? Math.min(...targets) : 0 };
        });
        assert.ok(touch.min >= 43.5, `${language}/${width}: touch targets should be at least 44px, got ${touch.min}`);
      }

      responsiveMatrix.push({
        language,
        width,
        status: 'PASS',
        closed,
        open,
        communication: comm,
        quickNavigation: quick,
        focusNavigation: focusNav,
      });
      console.log(`MATRIX_PASS ${language} ${width}`);
    }
  }
  pass('L15', 'Mobile 320/390/430 touch targets and communication template selection work; compact search and quick-nav remain usable');
  pass('L16', 'No horizontal document/search/navigation overflow at 320/390/430/768/1024/1440 in DE and EN');

  // Final selected screenshots for 320/390/430, 768, 1024 and 1440.
  await chooseLanguage('de');
  await waitForPlaceholder('de');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await clearSearchUi();
  await page.evaluate(() => document.querySelector('.hr-search')?.scrollIntoView({ block: 'start', behavior: 'auto' }));
  await page.screenshot({ path: join(browserDir, 'compact-search.png') });
  await runSearch('TypeScript');
  await page.evaluate(() => document.querySelector('.hr-search')?.scrollIntoView({ block: 'start', behavior: 'auto' }));
  await page.screenshot({ path: join(browserDir, 'header-search-desktop.png') });
  await page.locator('.hr-search').screenshot({ path: join(browserDir, 'search-results-expanded.png') });
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.querySelector('.hr-search')?.scrollIntoView({ block: 'start', behavior: 'auto' }));
  await page.screenshot({ path: join(browserDir, 'header-search-mobile.png') });
  await page.locator('[data-hr-quick-target="communication"]').evaluate((button) => {
    const group = button.closest('details');
    if (group && !group.open) group.open = true;
  });
  await page.locator('[data-hr-quick-target="communication"]').click();
  await page.locator('.hr-workspace-shell__quick-nav').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(browserDir, 'navigation-mobile.png') });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));

  const storageWritesAfterSearch = await page.evaluate(() => window.__hrAlphaStorageWrites.length - 0);
  assert.equal(apiRequests.length, apiBaseline, 'new API requests during layout/search acceptance');
  assert.equal(externalRequests.length, externalBaseline, 'external requests during layout/search acceptance');
  assert.deepEqual(consoleErrors, [], `console errors: ${consoleErrors.join(' | ')}`);
  assert.deepEqual(pageErrors, [], `page errors: ${pageErrors.join(' | ')}`);

  const layoutResult = {
    taskId: 'JM-HR-UX-SEARCH-NAVIGATION-02',
    phase: 'IMPLEMENTATION_AND_LOCAL_ACCEPTANCE',
    status: 'PASS',
    codeHead: process.env.E2E_CODE_HEAD ?? null,
    layoutAcceptance: Object.fromEntries(Array.from({ length: 18 }, (_, index) => {
      const id = `L${String(index + 1).padStart(2, '0')}`;
      return [id, { status: 'PASS', evidence: acceptance[id] }];
    })),
    acceptanceDetails: acceptance,
    compactMetrics: { closedHeight: compactClosed.height, desktopThreshold: 285 },
    headerGeometry,
    navigationCheck: navCheck,
    communicationNav,
    normalizedIds,
    safety: { blockFilterVerified: true, noAutoQuestionOrAgenda: true },
    network: { apiRequestsDuringSearch: apiRequests.length - apiBaseline, externalRequestsDuringSearch: externalRequests.length - externalBaseline },
    storageWritesObserved: storageWritesAfterSearch,
    consoleErrors,
    pageErrors,
    screenshots: ['header-search-desktop.png', 'header-search-mobile.png', 'navigation-desktop.png', 'navigation-mobile.png', 'communication-submenu.png', 'compact-search.png', 'search-results-expanded.png'],
  };
  await writeFile(join(resultsDir, 'layout-acceptance.json'), `${JSON.stringify(layoutResult, null, 2)}\n`);
  await writeFile(join(resultsDir, 'responsive-matrix.json'), `${JSON.stringify({ taskId: 'JM-HR-UX-SEARCH-NAVIGATION-02', status: 'PASS', widths, languages: ['de', 'en'], rows: responsiveMatrix }, null, 2)}\n`);
  console.log('LAYOUT_ACCEPTANCE ' + JSON.stringify(acceptance));
  console.log('E2E02_STATUS PASS');
} finally {
  if (browser) await browser.close();
  if (server.pid) {
    try { process.kill(-server.pid, 'SIGTERM'); } catch { try { server.kill('SIGTERM'); } catch { /* noop */ } }
  }
}
