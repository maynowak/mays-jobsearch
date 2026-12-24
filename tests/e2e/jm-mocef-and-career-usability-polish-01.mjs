/**
 * Local Chromium acceptance harness for JM-MOCEF-AND-CAREER-USABILITY-POLISH-01.
 * Synthetic data only. No real network, no writes, no external requests.
 * Evidence is written to a private mkdtemp directory; summary copy to
 * /tmp/opencode/jm-mocef-career-usability-polish-browser-results.json.
 *
 * Run: node tests/e2e/jm-mocef-and-career-usability-polish-01.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import playwright from 'playwright';

const ROOT = process.cwd();
const PORT = 5282;
const BASE = `http://127.0.0.1:${PORT}`;
const HARNESS = `${BASE}/tests/e2e/jm-mocef-and-career-usability-polish-01.html`;
const WIDTHS = [1440, 768, 390, 320];
const LANGS = ['de', 'en'];
const TASK = 'JM-MOCEF-AND-CAREER-USABILITY-POLISH-01';

const COPY = {
  de: {
    helpOpen: 'Hey, guck mal!',
    helpClose: 'Hilfe schließen',
    alt: /KI-generierte MOCEF-Infografik \(Stand 2\.17\.4/i,
    caption: /als statische Illustration mit Stand 2\.17\.4/,
    statusA: 'Beworben / Antwort ausstehend',
    statusB: 'Entwurf',
    dateA: 'Bewerbungsdatum:',
    dateB: 'Erstellt am:',
    search: 'Bewerbungen durchsuchen',
    continueEdit: 'Weiter bearbeiten',
    discard: 'Änderungen verwerfen',
    unsaved: 'Ungespeicherte MOCEF-Eingabe',
    sourceRows: [
      'Manuell erfasst: 11 · 34,4 %',
      'Bundesagentur für Arbeit: 10 · 31,3 %',
      'Arbeitnow: 8 · 25,0 %',
      'Ohne Quellenangabe: 3 · 9,4 %',
    ],
    sourceNote: 'alle Anteile von 32 gefilterten Bewerbungen',
    sourceRounding: 'geringfügig von 100 % abweichen',
    legacyFooter: 'Quellenverteilung (gesamter bestätigter Bestand, ohne Zeitraum-/Statusfilter)',
    tooltip: '34,4 % von 32 Bewerbungen',
  },
  en: {
    helpOpen: 'Hey, take a look!',
    helpClose: 'Close help',
    alt: /AI-generated MOCEF infographic \(version 2\.17\.4, German-language labels\)/i,
    caption: /no English-language graphic is available/,
    statusA: 'Submitted / awaiting response',
    statusB: 'Draft',
    dateA: 'Application date:',
    dateB: 'Created on:',
    search: 'Search applications',
    continueEdit: 'Continue editing',
    discard: 'Discard changes',
    unsaved: 'Unsaved MOCEF input',
    sourceRows: [
      'Manual entry: 11 · 34.4%',
      'Federal Employment Agency: 10 · 31.3%',
      'Arbeitnow: 8 · 25.0%',
      'No source given: 3 · 9.4%',
    ],
    sourceNote: 'all shares based on 32 filtered applications',
    sourceRounding: 'deviate slightly from 100%',
    legacyFooter: 'Source distribution (all confirmed applications, no timeframe/status filter)',
    tooltip: '34.4% of 32 applications',
  },
};

function startVite() {
  return spawn(
    process.execPath,
    [join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'],
    { cwd: ROOT, stdio: 'ignore', detached: true, env: { ...process.env, BROWSER: 'none' } },
  );
}

async function waitForServer(timeoutMs = 45000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      if ((await fetch(HARNESS)).ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Vite did not become ready on strict port ${PORT}`);
}

function check(list, label, condition, detail = '') {
  list.push({ label, pass: Boolean(condition), detail: String(detail ?? '') });
  if (!condition) console.error(`FAIL: ${label}${detail ? ` — ${detail}` : ''}`);
}

async function installGuards(context, state) {
  await context.addInitScript(() => {
    window.__nativeDialogs = [];
    Element.prototype.requestFullscreen = function requestFullscreen() {
      window.__fullscreenCalls = (window.__fullscreenCalls ?? 0) + 1;
      return Promise.resolve();
    };
    const blobs = new Map();
    let nextBlob = 0;
    window.__downloads = [];
    URL.createObjectURL = (blob) => {
      const id = `blob:harness-${(nextBlob += 1)}`;
      blobs.set(id, blob);
      return id;
    };
    URL.revokeObjectURL = () => undefined;
    const originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function patchedClick() {
      if (this.download) {
        window.__downloads.push({ name: this.download, href: this.href });
        return undefined;
      }
      return originalClick.apply(this, arguments);
    };
    window.__readLastDownload = async () => {
      const last = window.__downloads[window.__downloads.length - 1];
      if (!last) return null;
      const blob = blobs.get(last.href);
      return blob ? { name: last.name, markdown: await blob.text() } : null;
    };
  });
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
      state.externalRequests += 1;
      await route.abort();
      return;
    }
    if (url.pathname.startsWith('/api/') && request.method() !== 'GET' && request.method() !== 'HEAD' && request.method() !== 'OPTIONS') {
      state.nonGetApiRequests += 1;
      await route.abort();
      return;
    }
    await route.continue();
  });
}

async function newPage(browser, width, lang, state) {
  const context = await browser.newContext({
    viewport: { width, height: 1000 },
    locale: lang === 'de' ? 'de-DE' : 'en-US',
    reducedMotion: 'reduce',
  });
  await installGuards(context, state);
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') state.consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => state.pageErrors.push(String(error)));
  page.on('dialog', async (dialog) => {
    state.nativeDialogs.push(dialog.message());
    await dialog.dismiss().catch(() => undefined);
  });
  return { context, page };
}

async function waitHarness(page) {
  await page.waitForFunction(() => window.__jmHarness?.ready === true, null, { timeout: 30000 });
}

async function noOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function openMocef(page) {
  await page.locator('.applications-area-button[data-area="mocef"], [data-area="mocef"]').first().click();
  await page.locator('#mocef-panel-export, #mocef-panel-import').first().waitFor({ state: 'visible' });
}

async function pastePortfolioAndPreview(page, markdown) {
  await page.locator('#mocef-tab-import').click();
  await page.locator('#mocef-panel-import').waitFor({ state: 'visible' });
  const textarea = page.locator('#mocef-panel-import .mocef-import__raw-body textarea');
  if (!(await textarea.isVisible().catch(() => false))) {
    await page.locator('#mocef-panel-import details.mocef-import__raw > summary').click();
  }
  await textarea.waitFor({ state: 'visible' });
  await textarea.fill(markdown);
  await page.locator('#mocef-panel-import > button.letter-btn').click();
  await page.locator('.mocef-portfolio').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.mocef-portfolio')?.textContent?.match(/Unveränderter MOCEF-Export|Unchanged MOCEF export/));
}

async function runHelpCase(browser, width, lang, state, evidenceDir) {
  const copy = COPY[lang];
  const { context, page } = await newPage(browser, width, lang, state);
  let releaseAsset;
  const assetGate = new Promise((resolve) => { releaseAsset = resolve; });
  await page.route('**/images/mocef/mocef-career-intelligence-overview.webp', async (route) => {
    await assetGate;
    await route.continue();
  });
  await page.goto(`${HARNESS}?mode=profile&lang=${lang}`, { waitUntil: 'domcontentloaded' });
  await waitHarness(page);
  await openMocef(page);
  await page.getByRole('button', { name: copy.helpOpen }).click();
  const dialog = page.locator('.mocef-help-dialog');
  await dialog.waitFor({ state: 'visible' });
  const stage = dialog.locator('.mocef-help-dialog__stage');
  await page.waitForFunction(() => document.querySelector('.mocef-help-dialog__stage')?.getAttribute('data-image-state') === 'loading');
  const loading = await page.evaluate(() => {
    const stage = document.querySelector('.mocef-help-dialog__stage');
    const box = stage.getBoundingClientRect();
    const img = stage.querySelector('img');
    return {
      state: stage.getAttribute('data-image-state'),
      busy: stage.getAttribute('aria-busy'),
      width: box.width,
      height: box.height,
      placeholder: document.querySelector('.mocef-help-dialog__placeholder')?.textContent ?? '',
      src: img.getAttribute('src'),
      widthAttr: img.getAttribute('width'),
      heightAttr: img.getAttribute('height'),
      alt: img.getAttribute('alt'),
      caption: document.querySelector('.mocef-help-dialog figcaption')?.textContent ?? '',
    };
  });
  check(state.checks, `${TASK} P1 ${width}/${lang}: loading placeholder reserves stage`, loading.state === 'loading' && loading.busy === 'true' && loading.placeholder.length > 0 && loading.width > 0 && loading.height > 0, JSON.stringify(loading));
  check(state.checks, `${TASK} P1 ${width}/${lang}: new webp asset and dimensions`, loading.src === '/images/mocef/mocef-career-intelligence-overview.webp' && loading.widthAttr === '1672' && loading.heightAttr === '941', loading.src);
  check(state.checks, `${TASK} P1 ${width}/${lang}: language-aware alt/caption`, copy.alt.test(loading.alt) && copy.caption.test(loading.caption), `${loading.alt} || ${loading.caption}`);
  if (lang === 'en') {
    check(state.checks, `${TASK} P1 ${width}/en: German-only graphic disclosed`, /German-language/i.test(loading.alt) && /no English-language graphic/i.test(loading.caption), `${loading.alt} || ${loading.caption}`);
  }
  releaseAsset();
  await page.waitForFunction(() => document.querySelector('.mocef-help-dialog__stage')?.getAttribute('data-image-state') === 'loaded');
  const loaded = await page.evaluate(() => {
    const stage = document.querySelector('.mocef-help-dialog__stage');
    const box = stage.getBoundingClientRect();
    const img = stage.querySelector('img');
    return {
      busy: stage.getAttribute('aria-busy'),
      width: box.width,
      height: box.height,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      placeholderPresent: Boolean(document.querySelector('.mocef-help-dialog__placeholder')),
      contained: (() => {
        const stageBox = stage.getBoundingClientRect();
        const imgBox = img.getBoundingClientRect();
        return imgBox.left >= stageBox.left - 1 && imgBox.right <= stageBox.right + 1 && imgBox.top >= stageBox.top - 1 && imgBox.bottom <= stageBox.bottom + 1;
      })(),
    };
  });
  check(state.checks, `${TASK} P1/A03 ${width}/${lang}: image loaded without layout jump`, loaded.busy === 'false' && !loaded.placeholderPresent && loaded.naturalWidth === 1672 && loaded.naturalHeight === 941 && Math.abs(loaded.width - loading.width) <= 1 && Math.abs(loaded.height - loading.height) <= 1, JSON.stringify({ loading, loaded }));
  check(state.checks, `${TASK} P1/A01/A10 ${width}/${lang}: infographic stays contained (no horizontal/vertical clipping)`, loaded.contained, JSON.stringify(loaded));
  const overflow = await noOverflow(page);
  check(state.checks, `${TASK} P1/A10 ${width}/${lang}: dialog no horizontal overflow`, overflow <= 0, `overflow=${overflow}`);

  // A02: keyboard zoom/reset and fullscreen button wiring.
  const stageLoc = dialog.locator('.mocef-help-dialog__stage');
  await stageLoc.focus();
  await page.keyboard.press('+');
  const zoomInText = await dialog.locator('.mocef-help-dialog__zoom-status').innerText();
  await page.keyboard.press('0');
  const zoomResetText = await dialog.locator('.mocef-help-dialog__zoom-status').innerText();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: lang === 'de' ? 'Bild im Vollbild öffnen' : 'Open image fullscreen' }).click();
  const fullscreenCalls = await page.evaluate(() => window.__fullscreenCalls ?? 0);
  check(state.checks, `${TASK} P1/A02 ${width}/${lang}: keyboard zoom/reset and fullscreen`, /125\s?%/.test(zoomInText) && /100\s?%/.test(zoomResetText) && fullscreenCalls === 1, `${zoomInText} -> ${zoomResetText}, fullscreen=${fullscreenCalls}`);

  // Reset the intentional ArrowRight pan before capturing evidence so the
  // screenshot shows the full, unshifted infographic.
  await stageLoc.focus();
  await page.keyboard.press('0');
  await page.waitForFunction(() => {
    const img = document.querySelector('.mocef-help-dialog__stage img');
    return img?.style.transform === 'translate(0px, 0px) scale(1)';
  });
  const resetContained = await page.evaluate(() => {
    const stage = document.querySelector('.mocef-help-dialog__stage');
    const img = stage?.querySelector('img');
    if (!stage || !img) return false;
    const stageBox = stage.getBoundingClientRect();
    const imgBox = img.getBoundingClientRect();
    return imgBox.left >= stageBox.left - 1 && imgBox.right <= stageBox.right + 1 && imgBox.top >= stageBox.top - 1 && imgBox.bottom <= stageBox.bottom + 1;
  });
  check(state.checks, `${TASK} P1/A01/A10 ${width}/${lang}: reset view stays contained before screenshot`, resetContained, '');

  if (width === 1440 || width === 390) {
    await dialog.screenshot({ path: join(evidenceDir, `help-${lang}-${width}.png`) });
  }
  await page.getByRole('button', { name: copy.helpClose }).click();
  await dialog.waitFor({ state: 'hidden' });
  await context.close();
}

async function runProfileCase(browser, width, lang, state, evidenceDir) {
  const copy = COPY[lang];
  const { context, page } = await newPage(browser, width, lang, state);
  await page.goto(`${HARNESS}?mode=profile&lang=${lang}`, { waitUntil: 'domcontentloaded' });
  await waitHarness(page);
  await page.waitForFunction(() => document.querySelectorAll('.applications-list__item').length === 2, null, { timeout: 30000 });
  await openMocef(page);

  // A08: export selection metadata for two same-company entries.
  const rows = await page.evaluate(() => Array.from(document.querySelectorAll('.mocef-selection__item')).map((row) => ({
    id: row.getAttribute('data-application-id'),
    status: row.getAttribute('data-application-status'),
    text: row.textContent ?? '',
  })));
  const rowA = rows.find((row) => row.id === 'polish-a');
  const rowB = rows.find((row) => row.id === 'polish-b');
  check(state.checks, `${TASK} P3/A08 ${width}/${lang}: same-company entries distinguish title/company/status/date`,
    Boolean(rowA && rowB) &&
    rowA.text.includes('Alpha Analyst') && rowA.text.includes('Nordlicht Systems') && rowA.text.includes(copy.statusA) && rowA.text.includes(copy.dateA) && rowA.status === 'submitted' &&
    rowB.text.includes('Beta Analyst') && rowB.text.includes('Nordlicht Systems') && rowB.text.includes(copy.statusB) && rowB.text.includes(copy.dateB) && rowB.status === 'draft',
    JSON.stringify(rows));

  // A05: unchanged own export comparison is read-only no-op and does not block filter change.
  const portfolioMarkdown = await page.evaluate(() => window.__jmHarness.portfolioMarkdown);
  await pastePortfolioAndPreview(page, portfolioMarkdown);
  const search = page.getByLabel(copy.search);
  await search.fill('Beta');
  await page.waitForFunction(() => document.querySelectorAll('.applications-list__item').length === 1, null, { timeout: 15000 });
  const alertAfterNoop = await page.locator('[role="alertdialog"]').count();
  const portfolioStillVisible = await page.locator('.mocef-portfolio').isVisible();
  check(state.checks, `${TASK} P2/A05 ${width}/${lang}: no-op comparison does not block filter and stays visible`, alertAfterNoop === 0 && portfolioStillVisible && (await search.inputValue()) === 'Beta', `alert=${alertAfterNoop}, portfolio=${portfolioStillVisible}`);
  if (width === 1440 || width === 390) {
    await page.screenshot({ path: join(evidenceDir, `noop-profile-${lang}-${width}.png`) });
  }

  // Normal area switch collapses and preserves the open preview.
  await page.locator('[data-area="applications"]').click();
  await page.waitForFunction(() => !document.querySelector('.mocef-workspace--open'));
  const preserved = await page.locator('.mocef-portfolio').count();
  await page.locator('[data-area="mocef"]').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.mocef-workspace--open')));
  const reopened = await page.locator('.mocef-portfolio').isVisible();
  check(state.checks, `${TASK} P2 ${width}/${lang}: area switch preserves open preview`, preserved === 1 && reopened, `count=${preserved}, visible=${reopened}`);

  // A06/A07: real dirty import input is guarded; custom discard applies view with no native dialog.
  const textarea = page.locator('#mocef-panel-import .mocef-import__raw-body textarea');
  await textarea.fill('Unsaved synthetic MOCEF draft');
  await search.fill('Alpha');
  const guard = page.locator('[role="alertdialog"]');
  await guard.waitFor({ state: 'visible' });
  const guardTitle = await guard.locator('h5').innerText();
  await guard.getByRole('button', { name: copy.continueEdit }).click();
  await guard.waitFor({ state: 'hidden' });
  const afterContinue = await page.evaluate(() => ({
    search: document.querySelector('input[aria-label]')?.value ?? '',
  }));
  const searchAfterContinue = await search.inputValue();
  const textareaAfterContinue = await textarea.inputValue();
  await search.fill('Alpha');
  await guard.waitFor({ state: 'visible' });
  await guard.getByRole('button', { name: copy.discard }).click();
  await guard.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.querySelectorAll('.applications-list__item').length === 1, null, { timeout: 15000 });
  const afterDiscard = await page.evaluate(() => ({
    open: Boolean(document.querySelector('.mocef-workspace--open')),
    nativeDialogs: window.__nativeDialogs?.length ?? 0,
  }));
  const searchAfterDiscard = await search.inputValue();
  check(state.checks, `${TASK} P2/A06 ${width}/${lang}: real dirty input guarded and continue preserves draft`, guardTitle === copy.unsaved && searchAfterContinue === 'Beta' && textareaAfterContinue === 'Unsaved synthetic MOCEF draft', `${guardTitle}; search=${searchAfterContinue}; textarea=${textareaAfterContinue}; ${JSON.stringify(afterContinue)}`);
  check(state.checks, `${TASK} P2/A07 ${width}/${lang}: single custom discard applies filter without native dialog`, searchAfterDiscard === 'Alpha' && !afterDiscard.open && afterDiscard.nativeDialogs === 0, `${JSON.stringify(afterDiscard)} search=${searchAfterDiscard}`);

  const overflow = await noOverflow(page);
  check(state.checks, `${TASK} A10 ${width}/${lang}: profile no horizontal overflow`, overflow <= 0, `overflow=${overflow}`);
  await context.close();
}

async function runSourcesCase(browser, width, lang, state, evidenceDir) {
  const copy = COPY[lang];
  const { context, page } = await newPage(browser, width, lang, state);
  await page.goto(`${HARNESS}?mode=sources&lang=${lang}`, { waitUntil: 'domcontentloaded' });
  await waitHarness(page);
  await page.waitForFunction(() => document.querySelectorAll('.career-dashboard__source-row').length === 4, null, { timeout: 30000 });
  const data = await page.evaluate(() => ({
    rows: Array.from(document.querySelectorAll('.career-dashboard__source-row')).map((row) => ({
      aria: row.getAttribute('aria-label'),
      width: row.querySelector('.career-dashboard__source-fill')?.getAttribute('style') ?? '',
    })),
    notes: Array.from(document.querySelectorAll('.career-dashboard__panel--sources .career-dashboard__donut-note')).map((el) => el.textContent ?? ''),
    footer: document.querySelector('.career-dashboard__sources')?.textContent ?? '',
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  const rowArias = data.rows.map((row) => row.aria);
  check(state.checks, `${TASK} P4/A09 ${width}/${lang}: unified source percentages and explicit no-source row`, JSON.stringify(rowArias) === JSON.stringify(copy.sourceRows), JSON.stringify(rowArias));
  check(state.checks, `${TASK} P4/A09 ${width}/${lang}: bar widths use same 32 denominator`, data.rows[0].width.includes('34.38%') && data.rows[1].width.includes('31.25%') && data.rows[2].width.includes('25.00%') && data.rows[3].width.includes('9.38%'), data.rows.map((row) => row.width).join(' | '));
  check(state.checks, `${TASK} P4/A09 ${width}/${lang}: note states denominator, rounding and legacy scope`, data.notes.some((text) => text.includes(copy.sourceNote)) && data.notes.some((text) => text.includes(copy.sourceRounding)) && data.footer.includes(copy.legacyFooter), `${data.notes.join(' | ')} || ${data.footer}`);

  const firstRow = page.locator('.career-dashboard__source-row').first();
  await firstRow.hover();
  const tooltip = page.locator('.career-dashboard__tools, .career-dashboard__tooltip:not([hidden])').first();
  await page.waitForFunction(() => !document.querySelector('.career-dashboard__tooltip')?.hasAttribute('hidden'));
  const tooltipText = await page.locator('.career-dashboard__tooltip').innerText();
  check(state.checks, `${TASK} P4/A09 ${width}/${lang}: tooltip uses identical share and denominator`, tooltipText.includes(copy.tooltip), tooltipText.replace(/\s+/g, ' ').slice(0, 200));
  check(state.checks, `${TASK} A10 ${width}/${lang}: sources no horizontal overflow`, data.overflow <= 0, `overflow=${data.overflow}`);
  if (width === 1440 || width === 390) {
    await page.screenshot({ path: join(evidenceDir, `sources-${lang}-${width}.png`) });
  }
  await context.close();
}

async function runDemo32Case(browser, width, lang, state, evidenceDir) {
  const { context, page } = await newPage(browser, width, lang, state);
  const copy = COPY[lang];
  await page.goto(`${HARNESS}?mode=demo32&lang=${lang}`, { waitUntil: 'domcontentloaded' });
  await waitHarness(page);
  await page.waitForFunction(() => Boolean(document.querySelector('[data-area="mocef"]')), null, { timeout: 30000 });
  await page.waitForFunction(() => window.__jmHarness.appCount === 32);
  await openMocef(page);
  const exportLabel = lang === 'de' ? 'Vollständigen berechtigten Bestand exportieren' : 'Export complete authorized portfolio';
  await page.getByRole('button', { name: exportLabel }).click();
  await page.waitForFunction(() => window.__downloads.length === 1, null, { timeout: 15000 });
  const download = await page.evaluate(() => window.__readLastDownload());
  const applicationCount = (download.markdown.match(/"applicationId":/g) ?? []).length;
  await pastePortfolioAndPreview(page, download.markdown);
  const portfolioText = await page.locator('.mocef-portfolio').innerText();
  check(state.checks, `${TASK} A04 ${width}/${lang}: export all 32 demo applications then unchanged read-only re-import`,
    Boolean(download.name.includes('mocef-session')) && applicationCount === 32 && /Unveränderter MOCEF-Export|Unchanged MOCEF export/.test(portfolioText),
    `name=${download.name}, snapshots=${applicationCount}, text=${portfolioText.slice(0, 120)}`);
  check(state.checks, `${TASK} A04 ${width}/${lang}: no apply/preview or writes on no-op import`,
    (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0 && state.nonGetApiRequests === 0,
    `preview=${await page.locator('.mocef-preview').count()}, edits=${state.nonGetApiRequests}`);
  const overflow = await noOverflow(page);
  check(state.checks, `${TASK} A04 ${width}/${lang}: no overflow`, overflow <= 0, `overflow=${overflow}`);
  if (width === 1440 || width === 390) {
    await page.screenshot({ path: join(evidenceDir, `demo32-reimport-${lang}-${width}.png`) });
  }
  await context.close();
}

let server;
let browser;
const evidenceDir = await mkdtemp(join(tmpdir(), 'jm-mocef-polish-browser-'));
const state = {
  checks: [],
  consoleErrors: [],
  pageErrors: [],
  nativeDialogs: [],
  externalRequests: 0,
  nonGetApiRequests: 0,
  evidenceDir,
};

try {
  server = startVite();
  await waitForServer();
  browser = await playwright.chromium.launch({ headless: true });
  await mkdir(evidenceDir, { recursive: true });

  // Delayed-asset placeholder/layout-jump proof first (one DE case), then matrix.
  await runHelpCase(browser, 1440, 'de', state, evidenceDir);
  await runHelpCase(browser, 390, 'de', state, evidenceDir);
  await runHelpCase(browser, 390, 'en', state, evidenceDir);
  for (const width of WIDTHS) {
    for (const lang of LANGS) {
      if (width === 1440 && lang === 'de') continue;
      if (width === 390 && (lang === 'de' || lang === 'en')) continue;
      await runHelpCase(browser, width, lang, state, evidenceDir);
    }
  }
  for (const width of WIDTHS) {
    for (const lang of LANGS) {
      await runProfileCase(browser, width, lang, state, evidenceDir);
      await runSourcesCase(browser, width, lang, state, evidenceDir);
      if (width === 1440 || width === 390) {
        await runDemo32Case(browser, width, lang, state, evidenceDir);
      }
    }
  }
} catch (error) {
  state.checks.push({ label: 'harness.execution', pass: false, detail: String(error?.stack ?? error) });
} finally {
  if (browser) await browser.close().catch(() => undefined);
  if (server) {
    server.kill('SIGTERM');
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

const failed = state.checks.filter((entry) => !entry.pass);
const summary = {
  task: TASK,
  generatedAt: new Date().toISOString(),
  evidenceDir,
  total: state.checks.length,
  passed: state.checks.length - failed.length,
  failed: failed.length,
  consoleErrors: state.consoleErrors,
  pageErrors: state.pageErrors,
  nativeDialogs: state.nativeDialogs,
  externalRequests: state.externalRequests,
  nonGetApiRequests: state.nonGetApiRequests,
  checks: state.checks,
};
await writeFile(join(evidenceDir, 'results.json'), JSON.stringify(summary, null, 2));
try {
  await writeFile('/tmp/opencode/jm-mocef-career-usability-polish-browser-results.json', JSON.stringify(summary, null, 2));
} catch {
  /* summary remains in private evidence dir */
}
console.log(`\n${TASK} browser harness: ${summary.passed}/${summary.total} PASS, ${failed.length} FAIL`);
console.log(`evidence: ${evidenceDir}`);
if (state.consoleErrors.length || state.pageErrors.length) console.log(`errors: console=${state.consoleErrors.length} page=${state.pageErrors.length}`);
if (state.nativeDialogs.length) console.log(`native dialogs: ${state.nativeDialogs.join(' | ')}`);
if (state.externalRequests || state.nonGetApiRequests) console.log(`blocked: external=${state.externalRequests} nonGetApi=${state.nonGetApiRequests}`);
process.exit(failed.length === 0 && state.consoleErrors.length === 0 && state.pageErrors.length === 0 && state.nativeDialogs.length === 0 && state.externalRequests === 0 && state.nonGetApiRequests === 0 ? 0 : 1);
