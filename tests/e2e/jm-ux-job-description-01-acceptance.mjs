/**
 * JM-UX-JOB-DETAIL-RECOVERY-03 — acceptance for the COMPACT result cards.
 * JM-UX-JOB-DETAIL-POLISH-04 adds the browser interaction block D01–D10
 * (indicator tooltip: mouse/keyboard/touch, dialog focus management).
 *
 * Requirement A changed the contract on purpose (supersedes the "details open"
 * expectation of JM-UX-JOB-DESCRIPTION-01):
 *  1. every card with a description renders one `<details>` element that is
 *     CLOSED on load (summary visible, body not rendered);
 *  2. the summary shows a non-empty plain-text preview (no HTML/markup), within
 *     the 200 character budget and with an ellipsis when it was cut;
 *  3. clicking the summary opens the FULL description (start, middle and end
 *     text present after expansion, longer than the preview, no clamp);
 *  4. exactly ONE `role="note"` hint per incomplete card (shortened source copy
 *     or empty description) — never two;
 *  5. no horizontal overflow (document.scrollingElement.scrollWidth <=
 *     clientWidth + 2) at 1440/768/390 px in grid AND list view, closed and
 *     expanded;
 *  6. the detail dialog opens only via its explicit button and auto-loads the
 *     full description only for enrichable sources (arbeitsagentur) — never for
 *     adzuna, and never for a sufficient description.
 *
 * Deterministic fixtures only: local Vite dev server, all API routes mocked, no
 * network, no AI call. Both DE and EN are executed; screenshots and measured
 * values are written to docs/reports/assets/JM-UX-JOB-DETAIL-RECOVERY-03/.
 *
 * Usage: node tests/e2e/jm-ux-job-description-01-acceptance.mjs --phase after|before [--base <sha>]
 */
import { spawn, execFileSync } from 'node:child_process';
import net from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const PORT = 5189;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const phaseIdx = process.argv.indexOf('--phase');
const PHASE = phaseIdx > -1 ? process.argv[phaseIdx + 1] : 'after';
const baseIdx = process.argv.indexOf('--base');
const BASE_SHA = baseIdx > -1 ? process.argv[baseIdx + 1] : null;
const EVIDENCE_ROOT = path.join(ROOT, 'docs/reports/assets/JM-UX-JOB-DETAIL-RECOVERY-03');
const OUT = PHASE === 'after' ? EVIDENCE_ROOT : path.join(EVIDENCE_ROOT, PHASE);

// ---- contract constants ---------------------------------------------------
const ANFANG = 'ANFANG-MARKER';
const ENDE = 'ENDE-MARKER';
const MITTE = 'Mittlerer Abschnitt der Stellenbeschreibung';
// Mirror of DESCRIPTION_PREVIEW_MAX in MatchCard.tsx / RemainingCard.tsx plus
// the ` …` ellipsis suffix (200 + 2 characters + the separating space).
const PREVIEW_BUDGET = 203;
const OVERFLOW_TOLERANCE = 2;

const LABEL = { de: 'Stellenbeschreibung', en: 'Job description' };
const VIEW_LABEL = {
  de: { grid: 'Raster', list: 'Liste' },
  en: { grid: 'Grid', list: 'List' },
};
const HINT_TEXT = {
  de: {
    empty: 'Von dieser Quelle ist keine vollständige Beschreibung verfügbar. Öffne die Originalanzeige für den vollständigen Text.',
    loadUnavailable: 'Diese Quelle liefert keine weitere Beschreibung. Nutze den Link zur Originalanzeige.',
  },
  en: {
    empty: 'No full description is available from this source. Open the original posting for the complete text.',
    loadUnavailable: 'This source provides no additional description. Use the original posting link.',
  },
};

// ---- deterministic fixtures ----------------------------------------------
const MIDDLE = [
  `${MITTE}: Du gestaltest die Suche und die Ergebnislisten gemeinsam mit dem Produktteam.`,
  'Die Zusammenarbeit mit Design, Backend und Qualitätssicherung ist Teil des täglichen Ablaufs.',
  'Wir messen die Wirkung jeder Änderung und verbessern die Trefferqualität kontinuierlich.',
  'Für die Anforderungen bringst du mehrjährige Erfahrung mit TypeScript, React und Vite mit.',
  'Kenntnisse in Playwright, Storybook und barrierefreien Komponenten setzen wir voraus.',
  'Du dokumentierst Entscheidungen nachvollziehbar und teilst dein Wissen im Team.',
  'Reviews, Pairing und kurze Feedbackschleifen halten die Qualität stabil.',
  'Die Stellenbeschreibung beschreibt Aufgaben, Anforderungen und den Einsatzort im Detail.',
  'Wir arbeiten hybrid mit zwei Bürotagen pro Woche in Berlin und flexiblen Kernzeiten.',
  'Die Einarbeitung erfolgt strukturiert mit einer Mentorin aus dem Kernteam.',
  'Ein eigener Budgetrahmen für Weiterbildung steht jedem Teammitglied zur Verfügung.',
  'Die technische Landschaft umfasst React, TypeScript, Vite, Node.js und GraphQL.',
  'Barrierefreiheit ist Anforderung und Qualitätsmerkmal zugleich, nicht ein Nachgedanke.',
  'Die Abstimmung mit Stakeholdern erfolgt schriftlich und in kurzen Reviews.',
  'Du priorisierst Aufgaben transparent und lieferst in kleinen, prüfbaren Schritten.',
  'Die Beschreibung nennt bewusst alle Abschnitte, damit der vollständige Text prüfbar ist.',
].join(' ');

const TAIL = [
  'Arbeitgeberinformationen: Die Nordlicht Systems GmbH entwickelt Software für die öffentliche Verwaltung.',
  'Der Standort liegt zentral in Berlin und ist mit öffentlichen Verkehrsmitteln gut erreichbar.',
  'Neben flexiblen Arbeitszeiten bietet das Unternehmen eine betriebliche Altersvorsorge.',
  'Die Probezeit beträgt sechs Monate mit regelmäßigen Feedbackgesprächen.',
].join(' ');

const LONG_HTML = [
  '<h4>Aufgaben</h4>',
  `<p>${ANFANG} Du verantwortest die komponentenbasierte Oberfläche, die Barrierefreiheit und die Zusammenarbeit mit Design und Backend.</p>`,
  '<ul><li>Entwicklung und Pflege des Design-Systems</li>',
  '<li>Qualitätssicherung, Tests und Reviews</li>',
  '<li>Abstimmung mit Product und Stakeholdern</li></ul>',
  `<h4>Beschreibung</h4><p>${MIDDLE}</p>`,
  '<h4>Anforderungen</h4><p>Mehrjährige Erfahrung mit TypeScript, React und automatisierten Tests.</p>',
  `<h4>Arbeitgeber</h4><p>${TAIL} ${ENDE}.</p>`,
].join('');
const LONG_PLAIN = LONG_HTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// Shortened source copy: ends in "..." so the completeness review classifies it
// as limited -> exactly one "shortened description" hint, never a second one.
const PARTIAL_TEXT = `${ANFANG} Kurze Zusammenfassung aus der Quelle: Du entwickelst React-Komponenten, betreust die Tests und stimmst dich mit dem Team ab ...`;
const PARTIAL_HTML = `<p>${PARTIAL_TEXT}</p>`;

const FIXED_NOW = Date.UTC(2026, 11, 13);

function makeJob(i, overrides = {}) {
  return {
    slug: `job-${i}`,
    title: `Senior Frontend Engineer ${i}`,
    company_name: 'Nordlicht Systems GmbH',
    location: ['Berlin'],
    remote: true,
    tags: ['TypeScript', 'React', 'Barrierefreiheit', 'Design-System', 'Testing', 'GraphQL', 'Node.js', 'CI/CD', 'A11y', 'Storybook', 'Vite', 'Playwright'],
    url: `https://example.invalid/jobs/${i}`,
    created_at: FIXED_NOW - i * 86_400_000,
    source: ['arbeitnow'],
    description: LONG_HTML,
    descriptionPlain: LONG_PLAIN,
    ...overrides,
  };
}

const JOBS = Array.from({ length: 20 }, (_, i) => makeJob(i));
// 0 = scored + sufficient, 1 = scored + shortened copy
JOBS[1] = makeJob(1, { description: PARTIAL_HTML, descriptionPlain: PARTIAL_TEXT });
// 10 = unscored + sufficient, 11 = unscored + shortened copy, 12 = unscored + empty
JOBS[11] = makeJob(11, { description: PARTIAL_HTML, descriptionPlain: PARTIAL_TEXT });
JOBS[12] = makeJob(12, { description: '', descriptionPlain: '' });
// 13 = Arbeitsagentur teaser with an EMPTY description (enrichable -> auto-load)
JOBS[13] = makeJob(13, { title: 'Bäckerei-Fachkraft 13', description: '', descriptionPlain: '', source: ['arbeitsagentur'] });
// 14 = Adzuna shortened copy (NOT enrichable -> must never auto-load)
JOBS[14] = makeJob(14, { description: PARTIAL_HTML, descriptionPlain: PARTIAL_TEXT, source: ['adzuna'] });

const MATCHES = JOBS.slice(0, 10).map((job, r) => ({
  score: 95 - r * 4,
  why: 'Die Rolle deckt deine Schwerpunkte ab.',
  prepare: 'Bereite zwei Beispiele vor.',
  job,
}));

const BA_SLUG = 'job-13';
const ADZUNA_SLUG = 'job-14';
const SUFFICIENT_SLUG = 'job-0';
const BA_ENRICHED_TEXT = `${ANFANG.replace('ANFANG-MARKER', 'BA-NACHLADEN-MARKER')} Die Agentur übermittelt die vollständige Beschreibung mit allen Aufgaben und Anforderungen. Du entwickelst React-Anwendungen, betreust die Komponentenbibliothek und bringst mehrjährige Erfahrung mit TypeScript mit. Die Zusammenarbeit mit Design und Backend ist Teil des Alltags, Reviews und automatisierte Tests sichern die Qualität. Die Stelle ist unbefristet und der Einsatzort liegt in Berlin.`;

// Card targets by stable slug; the selector for the enclosing card element.
// POLISH-04 contract: shortened source copies carry the compact yellow quality
// indicator inline in the summary instead of a permanent warning note; full
// descriptions stay unlabelled; empty cards keep exactly one no-description note.
const CARD_TARGETS = {
  scoredFull: { selector: '.match-card[data-radar-job-id="job-0"]', card: 'match', expectDetails: true, note: 'none', preview: 'long', indicator: 'none' },
  scoredPartial: { selector: '.match-card[data-radar-job-id="job-1"]', card: 'match', expectDetails: true, note: 'none', preview: 'short', indicator: 'suspected' },
  unscoredFull: { selector: '.remaining-card[data-radar-job-id="job-10"]', card: 'remaining', expectDetails: true, note: 'none', preview: 'long', indicator: 'none' },
  unscoredPartial: { selector: '.remaining-card[data-radar-job-id="job-11"]', card: 'remaining', expectDetails: true, note: 'none', preview: 'short', indicator: 'suspected' },
  unscoredEmpty: { selector: '.remaining-card[data-radar-job-id="job-12"]', card: 'remaining', expectDetails: false, note: 'empty', preview: 'none', indicator: 'none' },
  unscoredBaEmpty: { selector: '.remaining-card[data-radar-job-id="job-13"]', card: 'remaining', expectDetails: false, note: 'none', preview: 'none', indicator: 'none' },
  unscoredAdzunaPartial: { selector: '.remaining-card[data-radar-job-id="job-14"]', card: 'remaining', expectDetails: true, note: 'none', preview: 'short', indicator: 'suspected' },
};
const SELECTORS = Object.fromEntries(Object.entries(CARD_TARGETS).map(([name, target]) => [name, target.selector]));

/**
 * TEST-SERVER ISOLATION (JM-UX-JOB-DETAIL-POLISH-04 final correction round).
 *
 * Port 5189 is hard-coded, so a stale dev server from another worktree would
 * silently answer the harness and corrupt every measurement. The harness now
 * fails closed when the port is occupied before start; it never kills a foreign
 * process and only terminates the child it spawned itself.
 */
function assertPortFree(port) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (error) reject(error);
      else resolve();
    };
    socket.setTimeout(1_500);
    socket.once('connect', () => finish(new Error(`TEST_SERVER_PORT_IN_USE: 127.0.0.1:${port} is already occupied before start; refusing to reuse or kill a foreign process`)));
    socket.once('timeout', () => finish(new Error(`TEST_SERVER_PORT_CHECK_TIMEOUT: 127.0.0.1:${port} did not answer the preflight probe`)));
    socket.once('error', (error) => {
      if (error && error.code === 'ECONNREFUSED') finish();
      else finish(error ?? new Error('port preflight failed'));
    });
  });
}

function waitForServer(url, child, timeoutMs = 90_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (error) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve();
    };
    child.once('exit', (code, signal) => {
      done(new Error(`vite exited before becoming ready (code=${code}, signal=${signal})`));
    });
    const tick = async () => {
      if (settled) return;
      if (child.exitCode !== null || child.signalCode !== null) {
        return done(new Error(`vite is not running (code=${child.exitCode}, signal=${child.signalCode})`));
      }
      try {
        const response = await fetch(url);
        if (response.ok && child.exitCode === null && child.signalCode === null) return done();
      } catch { /* not ready yet */ }
      if (Date.now() - started > timeoutMs) return done(new Error('vite timeout'));
      setTimeout(tick, 300);
    };
    void tick();
  });
}

// Executed inside the page. Returns only measured facts.
const measure = ({ targets, expected }) => {
  const norm = (value) => (value ?? '').replace(/\s+/g, ' ').trim();
  const cardInfo = (card) => {
    if (!card) return null;
    const details = card.querySelector('details.match-description, details.remaining-description-wrap');
    const summary = details ? details.querySelector('summary') : null;
    const body = details ? details.querySelector('.match-description__body, .remaining-description__body') : null;
    const summaryText = norm(summary?.textContent);
    // The preview + label live in the first text node; the quality indicator
    // (when present) is a sibling element inside the summary row.
    const summaryPreviewText = norm(summary?.childNodes?.[0]?.textContent);
    const summaryChildElements = summary ? summary.childElementCount : 0;
    const unexpectedSummaryChildren = summary
      ? [...summary.children].filter((el) => !el.classList.contains('desc-quality')).length
      : 0;
    const indicators = [...card.querySelectorAll('.desc-quality')];
    const indicator = indicators[0] ?? null;
    const indicatorTrigger = indicator?.querySelector('.desc-quality__trigger') ?? null;
    const indicatorGlyph = indicator?.querySelector('.desc-quality__glyph') ?? null;
    const glyphStyle = indicatorGlyph ? getComputedStyle(indicatorGlyph) : null;
    const bodyText = norm(body?.innerText);
    const hints = [...card.querySelectorAll('[role="note"]')];
    const style = body ? getComputedStyle(body) : null;
    return {
      hasDetails: Boolean(details),
      open: details ? details.hasAttribute('open') : null,
      summaryText,
      summaryPreviewText,
      summaryLength: summaryText.length,
      summaryHasMarkup: /<\/?[a-z][^>]*>|&lt;|&gt;/i.test(summaryText),
      summaryChildElements,
      unexpectedSummaryChildren,
      indicatorCount: indicators.length,
      indicatorIntegrity: indicator?.getAttribute('data-description-integrity') ?? null,
      indicatorLabel: indicatorTrigger?.getAttribute('aria-label') ?? null,
      indicatorGlyphHidden: indicatorGlyph?.getAttribute('aria-hidden') ?? null,
      indicatorInSummary: Boolean(indicator && summary && summary.contains(indicator)),
      indicatorGlyphBackground: glyphStyle ? glyphStyle.backgroundColor : null,
      bodyTextLength: bodyText.length,
      bodyOffsetHeight: body ? Math.round(body.getBoundingClientRect().height) : 0,
      bodyVisible: body ? (typeof body.checkVisibility === 'function' ? body.checkVisibility() : body.getClientRects().length > 0) : false,
      hasStart: bodyText.includes(expected.anfang),
      hasMiddle: bodyText.includes(expected.mitte),
      hasEnd: bodyText.includes(expected.ende),
      clamp: style ? (style.webkitLineClamp || style.lineClamp || 'none') : null,
      hintCount: hints.length,
      hintTexts: hints.map((hint) => norm(hint.textContent)),
      tagCount: card.querySelectorAll('.tags .tag').length,
    };
  };
  const root = document.scrollingElement || document.documentElement;
  const cards = {};
  for (const [name, selector] of Object.entries(targets)) cards[name] = cardInfo(document.querySelector(selector));
  const resultsSection = document.querySelector('#matches');
  return {
    cards,
    overflowX: root.scrollWidth - root.clientWidth,
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
    viewClass: document.querySelector('.match-list')?.className ?? null,
    effectiveView: resultsSection?.getAttribute('data-effective-view') ?? null,
    gridAvailable: resultsSection?.getAttribute('data-grid-available') ?? null,
    containerWidth: resultsSection ? Math.round(resultsSection.getBoundingClientRect().width) : null,
    dialogCount: document.querySelectorAll('[role="dialog"]').length,
  };
};

async function runLang(browser, lang, problems, rows, checks) {
  const label = LABEL[lang];
  const prefix = `${label}: `;
  const expectedHint = HINT_TEXT[lang];

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await ctx.addInitScript((value) => localStorage.setItem('mj-lang', value), lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 120)));

  const detailRequests = [];
  const fail = (message) => problems.push(`[${lang}] ${message}`);

  await page.route('**/api/jobs*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ jobs: JOBS, meta: {} }) }));
  await page.route('**/api/match', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ matches: MATCHES, meta: {} }) }));
  await page.route('**/api/job-details*', async (r) => {
    let slugs = [];
    try { slugs = JSON.parse(r.request().postData() || '{}').jobs ?? []; } catch { /* non-JSON body */ }
    for (const slug of slugs) detailRequests.push(slug);
    const jobs = {};
    if (slugs.includes(BA_SLUG)) {
      jobs[BA_SLUG] = { ...JOBS[13], description: `<p>${BA_ENRICHED_TEXT}</p>`, descriptionPlain: BA_ENRICHED_TEXT };
    }
    await r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ jobs, meta: { enrichedCount: Object.keys(jobs).length } }),
    });
  });
  await page.route('**/api/models*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [], current: null }) }));
  await page.route('**/api/model*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: null }) }));

  try {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    await page.getByRole('link', { name: lang === 'de' ? /^Suche$/ : /^Search$/ }).first().click().catch(() => {});
    await page.waitForSelector('#search-form', { state: 'attached', timeout: 25_000 });
    await page.fill('#skills', 'React, TypeScript');
    await page.click('#find-btn');
    await page.waitForSelector('#matches', { timeout: 25_000 });
    await page.waitForTimeout(1200);
    if ((await page.locator('.match-card').count()) === 0) {
      // Scoring is an explicit action in this app; the summary button is the
      // stable trigger (the form submit button would re-run the search instead).
      const matchBtn = page.locator('#match-btn');
      await matchBtn.first().click({ timeout: 15_000 });
      await page.waitForTimeout(2000);
    }
    await page.waitForSelector('.match-card', { timeout: 15_000 }).catch(async (err) => {
      const state = await page.evaluate(() => ({
        matchCards: document.querySelectorAll('.match-card').length,
        remainingCards: document.querySelectorAll('.remaining-card').length,
        orderedLists: document.querySelectorAll('ol.match-list').length,
        resultsText: (document.querySelector('#matches')?.innerText ?? '').slice(0, 300),
        status: (document.querySelector('[role="status"]')?.innerText ?? '').slice(0, 200),
      }));
      await page.screenshot({ path: path.join(OUT, `_failure-${lang}.png`), fullPage: true });
      console.error(`[debug ${lang}]`, JSON.stringify(state));
      throw err;
    });
    await page.waitForSelector('.remaining-card', { timeout: 15_000 });

    // No eager enrichment: the detail endpoint is only used on explicit demand.
    if (detailRequests.length !== 0) fail(`/api/job-details called before any dialog open (${detailRequests.join(', ')})`);

    for (const view of ['grid', 'list']) {
      // Start every preference run at the wide viewport so the desktop view
      // toggle (and the grid option) is available for the stored preference.
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: VIEW_LABEL[lang][view], exact: true }).first().click().catch(() => {});
      await page.waitForTimeout(600);
      for (const width of [1440, 768, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.waitForTimeout(500);
        const where = `${view}@${width}`;

        // 6. overflow while the cards are compact (closed)
        const closed = await page.evaluate(measure, {
          targets: SELECTORS,
          expected: { anfang: ANFANG, mitte: MITTE, ende: ENDE },
        });
        // WG-D D2 contract: the effective layout follows the measured results
        // container width, not the window width. A container below 760 px
        // forces the list and hides/disables the grid option; a wide container
        // keeps the stored desktop preference.
        const containerWidth = closed.containerWidth;
        const containerWide = typeof containerWidth === 'number' && containerWidth >= 760;
        if (width === 1440 && !containerWide) {
          fail(`${where}: expected a wide results container (>=760px), measured ${containerWidth}px`);
        }
        if ((width === 768 || width === 390) && containerWide) {
          fail(`${where}: expected a narrow results container (<760px), measured ${containerWidth}px`);
        }
        const expectedView = view === 'grid' && containerWide ? 'grid' : 'list';
        const viewClass = closed.viewClass ?? '';
        const viewOk = expectedView === 'grid'
          ? viewClass.includes('match-list--grid')
          : !viewClass.includes('match-list--grid');
        if (!viewOk) {
          fail(`${where}: view toggle did not apply (preference=${view}, expected=${expectedView}, container=${containerWidth}px, class="${viewClass}")`);
        }
        if (closed.effectiveView !== expectedView) {
          fail(`${where}: effective view attribute "${closed.effectiveView}", expected "${expectedView}"`);
        }
        if (closed.gridAvailable !== (containerWide ? 'true' : 'false')) {
          fail(`${where}: grid availability "${closed.gridAvailable}", expected "${containerWide}" for container ${containerWidth}px`);
        }
        const gridToggle = page.getByRole('button', { name: VIEW_LABEL[lang].grid, exact: true });
        const gridToggleCount = await gridToggle.count();
        const gridToggleVisible = gridToggleCount > 0 && await gridToggle.first().isVisible();
        const gridToggleDisabled = gridToggleCount > 0 ? await gridToggle.first().isDisabled() : false;
        if (containerWide) {
          if (!gridToggleVisible || gridToggleDisabled) {
            fail(`${where}: grid option missing or disabled at wide container (${containerWidth}px)`);
          }
        } else {
          if (gridToggleVisible && !gridToggleDisabled) {
            fail(`${where}: grid option still operable at narrow container (${containerWidth}px)`);
          }
          const layoutHintCount = await page.locator('#results-layout-hint').count();
          if (layoutHintCount !== 1) {
            fail(`${where}: grid-unavailable hint count ${layoutHintCount}, expected 1`);
          }
        }
        const activePressed = await page.getByRole('button', { name: VIEW_LABEL[lang][expectedView], exact: true })
          .first()
          .getAttribute('aria-pressed')
          .catch(() => null);
        if (activePressed !== 'true') {
          fail(`${where}: active view toggle "${expectedView}" aria-pressed=${activePressed}`);
        }
        if (closed.overflowX < 0 || closed.overflowX > OVERFLOW_TOLERANCE) {
          fail(`${where}: horizontal overflow ${closed.overflowX}px (scrollWidth ${closed.scrollWidth} > clientWidth ${closed.clientWidth})`);
        }
        if (closed.dialogCount !== 0) fail(`${where}: dialog present before any button click (${closed.dialogCount})`);

        const row = { lang, view, width, containerWidth, gridAvailable: closed.gridAvailable, expectedView, overflowX: closed.overflowX, clientWidth: closed.clientWidth, scrollWidth: closed.scrollWidth, cards: {} };

        for (const [name, target] of Object.entries(CARD_TARGETS)) {
          const c = closed.cards[name];
          if (!c) { fail(`${where} ${name}: card not found (${target.selector})`); continue; }
          row.cards[name] = c;

          // 1. details exist and are CLOSED on load
          if (c.hasDetails !== target.expectDetails) {
            fail(`${where} ${name}: hasDetails=${c.hasDetails}, expected ${target.expectDetails}`);
          }
          if (c.hasDetails && c.open !== false) fail(`${where} ${name}: details open on load (open=${c.open})`);
          if (c.hasDetails && c.bodyTextLength !== 0) fail(`${where} ${name}: description body rendered while closed (${c.bodyTextLength} chars)`);
          if (c.hasDetails && c.bodyVisible) fail(`${where} ${name}: description body visible while closed (checkVisibility=true)`);

          // 2. compact plain-text preview within budget
          if (c.hasDetails) {
            if (!c.summaryPreviewText.startsWith(prefix)) fail(`${where} ${name}: summary does not start with "${prefix}"`);
            const preview = c.summaryPreviewText.slice(prefix.length);
            c.previewLength = preview.length;
            if (preview.length === 0) fail(`${where} ${name}: summary preview empty`);
            if (preview.length > PREVIEW_BUDGET) fail(`${where} ${name}: preview length ${preview.length} > budget ${PREVIEW_BUDGET}`);
            if (c.summaryHasMarkup) fail(`${where} ${name}: HTML markup visible in summary ("${c.summaryText.slice(0, 80)}")`);
            // APPROVED CONTRACT: the summary row contains the preview text node
            // plus at most the compact quality indicator element — no other
            // child elements and no visible markup.
            if (c.unexpectedSummaryChildren !== 0) fail(`${where} ${name}: summary has ${c.unexpectedSummaryChildren} unexpected child element(s) (children=${c.summaryChildElements})`);
            if (target.preview === 'long') {
              if (!preview.endsWith('…')) fail(`${where} ${name}: long preview not ellipsised ("…${preview.slice(-24)}")`);
              if (!preview.includes(ANFANG)) fail(`${where} ${name}: preview does not contain the start marker`);
              if (preview.includes(ENDE)) fail(`${where} ${name}: preview already contains the end marker (not truncated)`);
              if (preview.length < 150) fail(`${where} ${name}: preview too short (${preview.length}) for the budget`);
            } else {
              if (preview !== PARTIAL_TEXT) fail(`${where} ${name}: shortened preview changed ("${preview.slice(0, 60)}…")`);
            }
            if (c.clamp !== 'none') fail(`${where} ${name}: description clamped (${c.clamp})`);
          }

          // Quality indicator (POLISH-04): compact yellow signal inline in the
          // summary; never colour-only and never a permanent warning block.
          if (target.indicator === 'none') {
            if (c.indicatorCount !== 0) fail(`${where} ${name}: unexpected quality indicator (${c.indicatorCount})`);
          } else {
            if (c.indicatorCount !== 1) {
              fail(`${where} ${name}: quality indicator count ${c.indicatorCount}, expected 1`);
            } else {
              if (c.indicatorIntegrity !== target.indicator) fail(`${where} ${name}: indicator integrity ${c.indicatorIntegrity}, expected ${target.indicator}`);
              if (!c.indicatorLabel) fail(`${where} ${name}: indicator has no accessible name`);
              if (c.indicatorGlyphHidden !== 'true') fail(`${where} ${name}: indicator glyph not aria-hidden (${c.indicatorGlyphHidden})`);
              if (c.indicatorInSummary !== true) fail(`${where} ${name}: indicator is not inline in the summary row`);
              if (!c.indicatorGlyphBackground || c.indicatorGlyphBackground === 'rgba(0, 0, 0, 0)' || c.indicatorGlyphBackground === 'transparent') {
                fail(`${where} ${name}: indicator glyph has no yellow background (${c.indicatorGlyphBackground})`);
              }
            }
          }

          // 4. permanent warning notes: only the genuinely empty card keeps one
          // no-description note; shortened copies use the compact indicator.
          if (target.note === 'none') {
            if (c.hintCount !== 0) fail(`${where} ${name}: unexpected hint(s) ${c.hintCount} → ${JSON.stringify(c.hintTexts)}`);
          } else {
            if (c.hintCount !== 1) fail(`${where} ${name}: hint count ${c.hintCount}, expected exactly 1 → ${JSON.stringify(c.hintTexts)}`);
            else if (c.hintTexts[0] !== expectedHint.empty) fail(`${where} ${name}: hint text mismatch ("${c.hintTexts[0]}")`);
          }

          // 3. expansion reveals the full description, then collapse restores compact
          if (!c.hasDetails) continue;
          const summary = page.locator(`${target.selector} summary`).first();
          await summary.click();
          await page.waitForTimeout(180);
          const expanded = await page.evaluate(measure, {
            targets: { [name]: target.selector },
            expected: { anfang: ANFANG, mitte: MITTE, ende: ENDE },
          });
          const e = expanded.cards[name];
          row.cards[`${name}Expanded`] = { ...e, summaryText: undefined };
          if (!e || e.open !== true) fail(`${where} ${name}: details did not open on summary click`);
          if (e) {
            if (!e.bodyVisible) fail(`${where} ${name}: expanded body is not visible`);
            if (e.bodyOffsetHeight <= 0) fail(`${where} ${name}: expanded body has no height (${e.bodyOffsetHeight}px)`);
            if (!e.hasStart) fail(`${where} ${name}: expanded body missing start marker`);
            if (target.preview === 'long') {
              if (!e.hasMiddle) fail(`${where} ${name}: expanded body missing middle section`);
              if (!e.hasEnd) fail(`${where} ${name}: expanded body missing end marker`);
              if (e.bodyTextLength <= PREVIEW_BUDGET) fail(`${where} ${name}: expanded body (${e.bodyTextLength} chars) not longer than preview`);
            } else if (e.bodyTextLength !== PARTIAL_TEXT.length) {
              fail(`${where} ${name}: expanded body length ${e.bodyTextLength} != source ${PARTIAL_TEXT.length}`);
            }
            if (e.hintCount !== c.hintCount) fail(`${where} ${name}: hint count changed on expand (${c.hintCount} → ${e.hintCount})`);
            if (e.indicatorCount !== c.indicatorCount) fail(`${where} ${name}: indicator count changed on expand (${c.indicatorCount} → ${e.indicatorCount})`);
            if (expanded.dialogCount !== 0) fail(`${where} ${name}: expanding opened a dialog`);
            if (expanded.overflowX < 0 || expanded.overflowX > OVERFLOW_TOLERANCE) {
              fail(`${where} ${name}: horizontal overflow while expanded ${expanded.overflowX}px`);
            }
            row[`${name}ExpandedOverflowX`] = expanded.overflowX;
          }
          await summary.click();
          await page.waitForTimeout(140);
          const recollapsed = await page.evaluate(measure, {
            targets: { [name]: target.selector },
            expected: { anfang: ANFANG, mitte: MITTE, ende: ENDE },
          });
          const r = recollapsed.cards[name];
          if (!r || r.open !== false) fail(`${where} ${name}: details did not collapse again`);
          checks.push(
            `[${lang}] ${where} ${name}: details=closed open=${c.open} previewLen=${c.previewLength ?? 0} ` +
            `ellipsis=${target.preview === 'long'} indicator=${c.indicatorIntegrity ?? 'none'} hints=${c.hintCount} bodyClosed=${c.bodyTextLength === 0} overflowX=${closed.overflowX}`,
          );
        }

        if (view === 'grid' && (width === 1440 || width === 390) && lang === 'de') {
          // Visual evidence: compact overview plus one explicit expanded card.
          await page.screenshot({ path: path.join(OUT, `${view}-${width}.png`), fullPage: true });
          await page.locator(CARD_TARGETS.scoredFull.selector + ' summary').first().click();
          await page.waitForTimeout(200);
          await page.screenshot({ path: path.join(OUT, `${view}-${width}-expanded.png`), fullPage: true });
          await page.locator(CARD_TARGETS.scoredFull.selector + ' summary').first().click();
          await page.waitForTimeout(140);
        } else {
          const file = lang === 'de' ? `${view}-${width}.png` : `en-${view}-${width}.png`;
          await page.screenshot({ path: path.join(OUT, file), fullPage: true });
        }

        rows.push(row);
      }
      if (view === 'grid') {
        // Narrow containers must not overwrite the stored desktop preference:
        // widening the container back to 1440 restores the grid.
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.waitForTimeout(400);
        const restored = await page.evaluate(() => {
          const section = document.querySelector('#matches');
          return {
            viewClass: document.querySelector('.match-list')?.className ?? '',
            effectiveView: section?.getAttribute('data-effective-view') ?? null,
            containerWidth: section ? Math.round(section.getBoundingClientRect().width) : null,
          };
        });
        if (!restored.viewClass.includes('match-list--grid') || restored.effectiveView !== 'grid') {
          fail(`[${lang}] stored grid preference was not restored when container widened to 1440 (container=${restored.containerWidth}px, class="${restored.viewClass}")`);
        }
        checks.push(`[${lang}] desktop grid preference restored after widening (container=${restored.containerWidth}px)`);
      }
    }

    // ---- 6. detail dialog: explicit button only, auto-load only if enrichable
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.getByRole('button', { name: VIEW_LABEL[lang].grid, exact: true }).first().click().catch(() => {});
    await page.waitForTimeout(400);

    const dialog = () => page.locator('[role="dialog"]');
    const openCardDialog = async (slug, cardClass) => {
      const card = page.locator(`${cardClass}[data-radar-job-id="${slug}"]`);
      await card.scrollIntoViewIfNeeded();
      await card.locator('button[aria-haspopup="dialog"]').click();
      await page.waitForSelector('.job-detail-overlay [role="dialog"]', { timeout: 5000 });
      return card;
    };
    const closeDialog = async () => {
      await page.keyboard.press('Escape');
      await page.waitForSelector('.job-detail-overlay', { state: 'detached', timeout: 5000 });
    };

    if ((await dialog().count()) !== 0) fail('dialog rendered without a click');

    // sufficient description + non-enrichable source: no request, no load offer
    const beforeSufficient = detailRequests.length;
    await openCardDialog(SUFFICIENT_SLUG, '.match-card');
    await page.waitForTimeout(500);
    if (detailRequests.length !== beforeSufficient) fail(`dialog for a sufficient description triggered /api/job-details (${detailRequests.slice(beforeSufficient).join(', ')})`);
    if ((await page.locator('.job-detail__load').count()) !== 0) fail('dialog for a sufficient description shows a load button');
    if ((await dialog().locator('[role="note"]').count()) !== 0) fail('dialog for a sufficient description shows a hint');
    await closeDialog();
    if ((await dialog().count()) !== 0) fail('dialog did not close (sufficient card)');

    // enrichable source with an empty description: exactly one automatic load
    await openCardDialog(BA_SLUG, '.remaining-card');
    await page.waitForSelector('.job-detail__description', { timeout: 6000 });
    await page.waitForTimeout(150);
    const baRequests = detailRequests.filter((slug) => slug === BA_SLUG).length;
    if (baRequests !== 1) fail(`enrichable dialog requests for ${BA_SLUG}: ${baRequests}, expected exactly 1`);
    const baText = (await page.locator('.job-detail__description').first().innerText()).replace(/\s+/g, ' ').trim();
    if (!baText.includes('BA-NACHLADEN-MARKER')) fail(`enrichable dialog did not show the loaded description ("${baText.slice(0, 80)}")`);
    if (baText.length <= PREVIEW_BUDGET) fail(`enrichable dialog description too short (${baText.length})`);
    if ((await page.locator('.job-detail__load').count()) !== 0) fail('enrichable dialog still offers a load button after the automatic load');
    await closeDialog();

    // non-enrichable source (adzuna): no automatic load, transparent note only
    const beforeAdzuna = detailRequests.length;
    await openCardDialog(ADZUNA_SLUG, '.remaining-card');
    await page.waitForTimeout(900);
    if (detailRequests.length !== beforeAdzuna) fail(`adzuna dialog triggered /api/job-details (${detailRequests.slice(beforeAdzuna).join(', ')})`);
    if ((await page.locator('.job-detail__load').count()) !== 0) fail('adzuna dialog offers a load button');
    const adzunaNotes = dialog().locator('.job-detail__detail-status [role="note"]');
    if ((await adzunaNotes.count()) !== 1) fail(`adzuna dialog hints: ${await adzunaNotes.count()}, expected exactly 1`);
    else {
      const text = (await adzunaNotes.first().innerText()).replace(/\s+/g, ' ').trim();
      if (text !== expectedHint.loadUnavailable) fail(`adzuna dialog hint text mismatch ("${text}")`);
    }
    if ((await dialog().locator('[role="status"]').count()) !== 0) fail('adzuna dialog shows a loading status (unexpected load)');
    await closeDialog();
    if ((await dialog().count()) !== 0) fail('dialog did not close (adzuna card)');

    checks.push(`[${lang}] dialog: sufficientRequests=0 baRequests=${baRequests} adzunaRequests=${detailRequests.length - beforeAdzuna}`);
  } finally {
    await ctx.close();
  }
}

/* =========================================================================
 * JM-UX-JOB-DETAIL-POLISH-04 — browser interaction checks D01–D10.
 *
 * Deterministic and local: same fixtures, same mocked routes, no network, no
 * AI call. Only real user interaction paths are exercised (hover, Tab, Escape,
 * tap, dialog open/close) — never synthetic component calls.
 *
 * TOUCH: D03/D04(touch arm)/D09/D10 run in a Playwright context with
 * `hasTouch` + `isMobile`. This is TOUCH EMULATION, NOT PHYSICAL HARDWARE.
 * ========================================================================= */
/**
 * The interaction block must run against a card that really renders a quality
 * indicator. The indicator only appears for `truncated`/`suspected`, so the
 * card is resolved from the live DOM instead of being hard-coded to a card that
 * happens to have a complete description.
 */
async function resolveIndicatorCard(page) {
  const found = await page.evaluate(() => {
    const trigger = document.querySelector(".desc-quality__trigger");
    if (!trigger) return null;
    const card = trigger.closest(".match-card, .remaining-card");
    if (!card) return null;
    const slug = card.getAttribute("data-radar-job-id");
    const cls = ["match-card", "remaining-card"].find((name) => card.classList.contains(name));
    return slug && cls ? `.${cls}[data-radar-job-id="${slug}"]` : null;
  });
  if (!found) throw new Error("no card renders a .desc-quality__trigger (fixture lacks an incomplete description)");
  return found;
}

async function installInteractionRoutes(page, detailRequests) {
  // Deliberately duplicated from runLang(): keeping the green acceptance path
  // byte-identical is worth 16 lines of test duplication.
  await page.route('**/api/jobs*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ jobs: JOBS, meta: {} }) }));
  await page.route('**/api/match', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ matches: MATCHES, meta: {} }) }));
  await page.route('**/api/job-details*', async (r) => {
    let slugs = [];
    try { slugs = JSON.parse(r.request().postData() || '{}').jobs ?? []; } catch { /* non-JSON body */ }
    for (const slug of slugs) detailRequests.push(slug);
    const jobs = {};
    if (slugs.includes(BA_SLUG)) {
      jobs[BA_SLUG] = { ...JOBS[13], description: `<p>${BA_ENRICHED_TEXT}</p>`, descriptionPlain: BA_ENRICHED_TEXT };
    }
    await r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ jobs, meta: { enrichedCount: Object.keys(jobs).length } }),
    });
  });
  await page.route('**/api/models*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [], current: null }) }));
  await page.route('**/api/model*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ model: null }) }));
}

/** Navigates to a populated result page (DE labels) without any assertion. */
async function openResults(page) {
  await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
  await page.getByRole('link', { name: /^Suche$/ }).first().click().catch(() => {});
  await page.waitForSelector('#search-form', { state: 'attached', timeout: 25_000 });
  await page.fill('#skills', 'React, TypeScript');
  await page.click('#find-btn');
  await page.waitForSelector('#matches', { timeout: 25_000 });
  await page.waitForTimeout(1200);
  if ((await page.locator('.match-card').count()) === 0) {
    await page.locator('#match-btn').first().click({ timeout: 15_000 });
    await page.waitForTimeout(2000);
  }
  await page.waitForSelector('.match-card', { timeout: 15_000 });
  await page.waitForSelector('.remaining-card', { timeout: 15_000 });
}

async function runInteractionChecks(browser, problems, checks, dialogRows) {
  const results = [];
  const msg = (err) => String(err && err.message ? err.message : err).slice(0, 220);
  const record = (id, ok, detail) => {
    results.push({ id, ok, detail });
    if (!ok) problems.push(`[interaction] ${id}: ${detail}`);
    checks.push(`[interaction] ${id} ${ok ? 'PASS' : 'FAIL'} — ${detail}`);
  };
  const run = async (id, fn) => { try { await fn(); } catch (err) { record(id, false, msg(err)); } };

  // ---------- desktop pointer + keyboard ----------
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => localStorage.setItem('mj-lang', 'de'));
  const page = await ctx.newPage();
  const detailRequests = [];
  try {
    await installInteractionRoutes(page, detailRequests);
    await openResults(page);

    const cardSel = await resolveIndicatorCard(page);
    const card = page.locator(cardSel);
    const trigger = page.locator(`${cardSel} .desc-quality__trigger`);
    const tip = page.locator(`${cardSel} .desc-quality__tip`);
    await card.scrollIntoViewIfNeeded();
    await trigger.waitFor({ state: 'visible', timeout: 10_000 });

    // D01 — a mouse hover opens the tooltip and links it to the trigger.
    await run('D01', async () => {
      await page.mouse.move(2, 2);
      await trigger.hover();
      await tip.waitFor({ state: 'visible', timeout: 3_000 });
      const described = await trigger.getAttribute('aria-describedby');
      const tipId = await tip.getAttribute('id');
      if (!described || !tipId || described !== tipId) {
        throw new Error(`aria-describedby=${described} does not match tooltip id=${tipId}`);
      }
      const text = (await tip.innerText()).replace(/\s+/g, ' ').trim();
      if (!/unvollständig/i.test(text)) throw new Error(`tooltip text unexpected: "${text}"`);
      record('D01', true, `hover(mouse) opens tooltip, aria-describedby linked, text="${text}"`);
    });

    // D02 — keyboard focus reaches the trigger and opens the tooltip.
    await run('D02', async () => {
      await page.mouse.move(2, 2);
      await tip.waitFor({ state: 'detached', timeout: 3_000 }).catch(() => {});
      await page.keyboard.press('Escape');
      await page.locator(`${cardSel} summary`).first().focus();
      let reached = false;
      for (let i = 0; i < 3 && !reached; i += 1) {
        await page.keyboard.press('Tab');
        reached = await page.evaluate(() => Boolean(document.activeElement?.classList?.contains('desc-quality__trigger')));
      }
      if (!reached) throw new Error('trigger is not reachable with Tab from the card summary');
      await tip.waitFor({ state: 'visible', timeout: 3_000 });
      // A focused trigger that just opened must not toggle itself closed on
      // Enter or Space; both keys behave consistently.
      await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
      if ((await tip.count()) === 0) throw new Error('Enter on the focused trigger closed the tooltip');
      if (await page.locator(`${cardSel} details`).first().evaluate((el) => el.open)) {
        throw new Error('Enter on the indicator toggled the description disclosure');
      }
      await page.keyboard.press('Space');
      await page.waitForTimeout(150);
      if ((await tip.count()) === 0) throw new Error('Space on the focused trigger closed the tooltip');
      if (await page.locator(`${cardSel} details`).first().evaluate((el) => el.open)) {
        throw new Error('Space on the indicator toggled the description disclosure');
      }
      record('D02', true, 'Tab from summary reaches the trigger; focus opens the tooltip; Enter/Space keep it open');
    });

    // D05 — Escape dismisses the tooltip without moving focus or opening a dialog.
    await run('D05', async () => {
      await page.keyboard.press('Escape');
      await tip.waitFor({ state: 'detached', timeout: 3_000 });
      const state = await page.evaluate(() => ({
        focused: Boolean(document.activeElement?.classList?.contains('desc-quality__trigger')),
        dialogs: document.querySelectorAll('[role="dialog"]').length,
      }));
      if (!state.focused) throw new Error('Escape moved focus away from the trigger');
      if (state.dialogs !== 0) throw new Error(`Escape opened a dialog (${state.dialogs})`);
      record('D05', true, 'Escape closes the tooltip, focus stays on the trigger, no dialog');
    });

    // D04 (desktop arm) — a hover-open survives the click that follows it.
    await run('D04', async () => {
      await trigger.hover();
      await tip.waitFor({ state: 'visible', timeout: 3_000 });
      await trigger.click();
      await page.waitForTimeout(320);
      if ((await tip.count()) === 0) throw new Error('hover-open tooltip closed on the following click');
      const detailsOpen = await page.locator(`${cardSel} details`).first().evaluate((el) => el.open);
      if (detailsOpen) throw new Error('click on the indicator toggled the description disclosure');
      record('D04', true, 'hover+click keeps the tooltip open (no self-close), disclosure untouched');
      await page.mouse.move(2, 2);
      await tip.waitFor({ state: 'detached', timeout: 3_000 }).catch(() => {});
    });

    // D06 — the trigger has a real accessible name; the glyph is decoration only.
    await run('D06', async () => {
      const name = ((await trigger.getAttribute('aria-label')) ?? '').trim();
      if (!name) throw new Error('trigger has no accessible name');
      if (!/unvollständig/i.test(name)) throw new Error(`unexpected accessible name "${name}"`);
      const byRole = await card.getByRole('button', { name }).count();
      if (byRole !== 1) throw new Error(`accessible name matches ${byRole} buttons in the card, expected 1`);
      const glyphHidden = await page.locator(`${cardSel} .desc-quality__glyph`).getAttribute('aria-hidden');
      if (glyphHidden !== 'true') throw new Error(`glyph aria-hidden=${glyphHidden}, expected true (no colour-only signal)`);
      record('D06', true, `accessible name "${name}", glyph aria-hidden=true`);
    });

    // D07 — opening the dialog moves focus into it and keeps Tab inside.
    const detailButton = card.locator('button[aria-haspopup="dialog"]');
    await run('D07', async () => {
      await detailButton.scrollIntoViewIfNeeded();
      await detailButton.focus();
      await detailButton.click();
      await page.waitForSelector('.job-detail-overlay [role="dialog"]', { state: 'visible', timeout: 5_000 });
      const focusId = await page.evaluate(() => document.activeElement?.id ?? '');
      if (focusId !== 'job-detail-title') throw new Error(`initial dialog focus is "${focusId}", expected "job-detail-title"`);
      for (let i = 0; i < 12; i += 1) {
        await page.keyboard.press('Tab');
        const inside = await page.evaluate(() => Boolean(document.querySelector('.job-detail')?.contains(document.activeElement)));
        if (!inside) throw new Error(`Tab ${i + 1} escaped the dialog`);
      }
      record('D07', true, 'focus moves to the dialog heading and stays inside for 12 Tab presses');
    });

    // D08 — closing the dialog returns focus to the button that opened it.
    await run('D08', async () => {
      await page.keyboard.press('Escape');
      await page.waitForSelector('.job-detail-overlay', { state: 'detached', timeout: 5_000 });
      const returned = await page.evaluate((selector) => {
        const opener = document.querySelector(`${selector} button[aria-haspopup="dialog"]`);
        return Boolean(opener && document.activeElement === opener);
      }, cardSel);
      if (!returned) throw new Error('focus did not return to the card button that opened the dialog');
      record('D08', true, 'Escape closes the dialog and restores focus to its trigger');
    });

    if (detailRequests.length !== 0) {
      problems.push(`[interaction] unexpected /api/job-details call(s): ${detailRequests.join(', ')}`);
    }
  } finally {
    await ctx.close();
  }

  // ---------- touch emulation (Playwright context, NOT physical hardware) ----------
  const touchCtx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  });
  await touchCtx.addInitScript(() => localStorage.setItem('mj-lang', 'de'));
  const touchPage = await touchCtx.newPage();
  const touchDetailRequests = [];
  try {
    await installInteractionRoutes(touchPage, touchDetailRequests);
    // Navigate at a wide viewport (stable nav), then switch to the mobile size.
    await openResults(touchPage);
    await touchPage.setViewportSize({ width: 390, height: 844 });
    await touchPage.waitForTimeout(600);

    const touchCardSel = await resolveIndicatorCard(touchPage);
    const touchCard = touchPage.locator(touchCardSel);
    const touchTrigger = touchPage.locator(`${touchCardSel} .desc-quality__trigger`);
    const touchTip = touchPage.locator(`${touchCardSel} .desc-quality__tip`);
    await touchCard.scrollIntoViewIfNeeded();
    await touchTrigger.waitFor({ state: 'visible', timeout: 10_000 });

    // D03/D04 (touch arm) — a tap opens the tooltip and it does not self-close
    // from the compatibility mouse events of the same gesture.
    await run('D03', async () => {
      await touchTrigger.tap();
      await touchTip.waitFor({ state: 'visible', timeout: 5_000 });
      await touchPage.waitForTimeout(400);
      if ((await touchTip.count()) === 0) throw new Error('tooltip closed immediately after the tap (compatibility mouse events)');
      const detailsOpen = await touchPage.locator(`${touchCardSel} details`).first().evaluate((el) => el.open);
      if (detailsOpen) throw new Error('tap on the indicator toggled the description disclosure');
      record('D03', true, 'tap opens the tooltip; still open after 400 ms; disclosure untouched [touch emulation (Playwright), not physical hardware]');
    });

    await run('D04-touch', async () => {
      await touchTrigger.tap();
      await touchTip.waitFor({ state: 'detached', timeout: 5_000 });
      record('D04-touch', true, 'second tap dismisses the tooltip [touch emulation (Playwright), not physical hardware]');
    });

    // D09/D10 — mobile dialog: action bar reachable, content not clipped.
    const longCard = touchPage.locator('.remaining-card[data-radar-job-id="job-10"]');
    const openLongDialog = async () => {
      await longCard.scrollIntoViewIfNeeded();
      await longCard.locator('button[aria-haspopup="dialog"]').tap();
      await touchPage.waitForSelector('.job-detail-overlay [role="dialog"]', { state: 'visible', timeout: 5_000 });
      await touchPage.waitForTimeout(250);
    };
    const closeLetterModalIfOpen = async () => {
      const letterModal = touchPage.locator('.letter-modal[role="dialog"]');
      if (await letterModal.count()) {
        await touchPage.keyboard.press('Escape');
        await letterModal.waitFor({ state: 'detached', timeout: 3_000 }).catch(() => {});
      }
    };

    await run('D09', async () => {
      await openLongDialog();
      const box = await touchPage.evaluate(() => {
        const actions = document.querySelector('.job-detail__actions');
        const panel = document.querySelector('.job-detail');
        const head = document.querySelector('.job-detail__head');
        const body = document.querySelector('.job-detail__body');
        if (!actions || !panel || !head || !body) return null;
        const vh = window.innerHeight;
        const vw = window.innerWidth;
        const a = actions.getBoundingClientRect();
        const p = panel.getBoundingClientRect();
        const h = head.getBoundingClientRect();
        const b = body.getBoundingClientRect();
        const buttons = [...actions.querySelectorAll('button, a')].map((el) => {
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return {
            label: (el.textContent || '').trim().slice(0, 40),
            height: Math.round(r.height),
            inViewport: r.top >= -1 && r.bottom <= vh + 1 && r.left >= -1 && r.right <= vw + 1,
            hitTest: Boolean(hit && (hit === el || el.contains(hit))),
          };
        });
        return {
          vh, vw,
          panel: { top: Math.round(p.top), bottom: Math.round(p.bottom), left: Math.round(p.left), right: Math.round(p.right) },
          head: { top: Math.round(h.top), bottom: Math.round(h.bottom) },
          body: { top: Math.round(b.top), bottom: Math.round(b.bottom) },
          actions: { top: Math.round(a.top), bottom: Math.round(a.bottom) },
          headerReachable: h.top >= p.top - 1 && h.bottom <= b.top + 1 && h.top >= -1 && h.bottom <= vh + 1,
          footerReachable: a.bottom <= p.bottom + 1 && a.top >= b.bottom - 1 && a.top >= -1 && a.bottom <= vh + 1,
          buttons,
        };
      });
      if (!box) throw new Error('dialog action bar or panel missing');
      if (box.panel.top < -1 || box.panel.bottom > box.vh + 1 || box.panel.left < -1 || box.panel.right > box.vw + 1) {
        throw new Error(`dialog panel outside the viewport: ${JSON.stringify(box.panel)} (viewport ${box.vw}x${box.vh})`);
      }
      if (!box.headerReachable) throw new Error(`dialog header not reachable/overlapping: ${JSON.stringify(box.header)} body=${JSON.stringify(box.body)}`);
      if (!box.footerReachable) throw new Error(`action bar not reachable/overlapping: ${JSON.stringify(box.actions)} body=${JSON.stringify(box.body)}`);
      if (box.actions.bottom > box.vh + 1) throw new Error(`action bar below the viewport: bottom=${box.actions.bottom} vh=${box.vh}`);
      if (box.buttons.length === 0) throw new Error('action bar has no buttons');
      for (const button of box.buttons) {
        if (!button.inViewport) throw new Error(`action "${button.label}" is outside the viewport`);
        if (!button.hitTest) throw new Error(`action "${button.label}" is covered by another element`);
        if (button.height < 40) throw new Error(`action "${button.label}" is only ${button.height}px high (touch target)`);
      }
      // JDP-06: the mobile action bar is actually clickable — tap the primary
      // button and verify it runs its action (closes the detail dialog).
      const actionButton = touchPage.locator('.job-detail__actions button').first();
      if ((await actionButton.count()) === 0) throw new Error('action bar has no clickable button');
      await actionButton.tap();
      await touchPage.waitForSelector('.job-detail-overlay', { state: 'detached', timeout: 5_000 });
      await closeLetterModalIfOpen();
      record('D09', true, `mobile action bar reachable and clickable (dialog closed on action): ${box.buttons.length} actions, min height ${Math.min(...box.buttons.map((b) => b.height))}px, all hit-testable [touch emulation (Playwright), not physical hardware]`);
      // D10 verifies scrolling inside the still-open dialog.
      await openLongDialog();
    });

    await run('D10', async () => {
      if ((await touchPage.locator('.job-detail-overlay').count()) === 0) await openLongDialog();
      const state = await touchPage.evaluate(() => {
        const body = document.querySelector('.job-detail__body');
        const dialog = document.querySelector('.job-detail');
        const root = document.scrollingElement || document.documentElement;
        if (!body || !dialog) return null;
        body.scrollTop = body.scrollHeight;
        const bodyRect = body.getBoundingClientRect();
        const last = dialog.querySelector('.job-detail__body .job-detail__section:last-of-type') ||
          dialog.querySelector('.job-detail__body .job-detail__section');
        const lastRect = last ? last.getBoundingClientRect() : null;
        return {
          pageOverflowX: root.scrollWidth - root.clientWidth,
          bodyOverflowX: body.scrollWidth - body.clientWidth,
          scrolled: body.scrollTop > 0,
          lastSectionBottom: lastRect ? Math.round(lastRect.bottom) : null,
          bodyBottom: Math.round(bodyRect.bottom),
          bodyScrollHeight: body.scrollHeight,
          bodyClientHeight: body.clientHeight,
        };
      });
      if (!state) throw new Error('dialog body missing');
      if (state.pageOverflowX > 2) throw new Error(`page horizontal overflow ${state.pageOverflowX}px`);
      if (state.bodyOverflowX > 2) throw new Error(`dialog body horizontal overflow ${state.bodyOverflowX}px`);
      if (!state.scrolled) throw new Error('dialog body did not scroll (content not reachable)');
      if (state.lastSectionBottom === null) throw new Error('no dialog section found');
      if (state.lastSectionBottom > state.bodyBottom + 2) {
        throw new Error(`last section clipped: bottom=${state.lastSectionBottom} > body bottom=${state.bodyBottom}`);
      }
      record('D10', true, `no clipping: page overflowX=${state.pageOverflowX}, body overflowX=${state.bodyOverflowX}, last section reachable after scrolling [touch emulation (Playwright), not physical hardware]`);
      await touchPage.keyboard.press('Escape');
      await touchPage.waitForSelector('.job-detail-overlay', { state: 'detached', timeout: 5_000 }).catch(() => {});
    });

    // D09 responsive matrix (JM-UX-JOB-DETAIL-POLISH-04 C): the dialog panel
    // must fit the actual available container width at every breakpoint —
    // 320 / 390 / 430 / 768 / 1440 px — with header/footer reachable, action
    // buttons visible, long description scrollable and no overlap.
    // Touch emulation (Playwright hasTouch + isMobile), NOT physical hardware.
    await run('D09-responsive', async () => {
      const matrix = [
        [320, 568],
        [390, 844],
        [430, 932],
        [768, 1024],
        [1440, 900],
      ];
      for (const [width, height] of matrix) {
        await touchPage.setViewportSize({ width, height });
        await touchPage.waitForTimeout(350);
        await openLongDialog();
        const row = await touchPage.evaluate(() => {
          const panel = document.querySelector('.job-detail');
          const head = panel?.querySelector('.job-detail__head');
          const body = panel?.querySelector('.job-detail__body');
          const actions = panel?.querySelector('.job-detail__actions');
          const close = panel?.querySelector('.job-detail__close');
          if (!panel || !head || !body || !actions || !close) return null;
          const root = document.scrollingElement || document.documentElement;
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const p = panel.getBoundingClientRect();
          const h = head.getBoundingClientRect();
          const b = body.getBoundingClientRect();
          const a = actions.getBoundingClientRect();
          const c = close.getBoundingClientRect();
          const closeHit = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2);
          const buttons = [...actions.querySelectorAll('button, a')].map((el) => {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return {
              label: (el.textContent || '').trim().slice(0, 30),
              height: Math.round(r.height),
              inside: r.top >= -1 && r.bottom <= vh + 1 && r.left >= -1 && r.right <= vw + 1,
              hitTest: Boolean(hit && (hit === el || el.contains(hit))),
            };
          });
          const pageOverflowX = root.scrollWidth - root.clientWidth;
          const bodyOverflowX = body.scrollWidth - body.clientWidth;
          const scrollable = body.scrollHeight > body.clientHeight + 1;
          body.scrollTop = body.scrollHeight;
          const scrolled = body.scrollTop > 0;
          const last = body.querySelector('.job-detail__section:last-of-type') || body.querySelector('.job-detail__section');
          const lastRect = last ? last.getBoundingClientRect() : null;
          const bodyRect = body.getBoundingClientRect();
          return {
            vw, vh,
            overflowX: pageOverflowX,
            bodyOverflowX,
            panel: { top: Math.round(p.top), bottom: Math.round(p.bottom), left: Math.round(p.left), right: Math.round(p.right), width: Math.round(p.width), height: Math.round(p.height) },
            panelInsideViewport: p.top >= -1 && p.bottom <= vh + 1 && p.left >= -1 && p.right <= vw + 1,
            panelInsidePadded: p.top >= 11 && p.bottom <= vh - 11 + 1 && p.left >= 11 && p.right <= vw - 11 + 1,
            headerReachable: h.top >= p.top - 1 && h.bottom <= b.top + 1 && c.top >= 0 && c.bottom <= vh && Boolean(closeHit && (closeHit === close || close.contains(closeHit))),
            footerReachable: a.top >= b.bottom - 1 && a.bottom <= p.bottom + 1 && a.bottom <= vh + 1,
            noOverlap: h.bottom <= b.top + 1 && b.bottom <= a.top + 1 && a.top >= p.top && a.bottom <= p.bottom + 1,
            buttons,
            scrollable,
            scrolled,
            lastSectionBottom: lastRect ? Math.round(lastRect.bottom) : null,
            bodyBottom: Math.round(bodyRect.bottom),
          };
        });
        if (!row) throw new Error(`responsive@${width}: dialog layout missing`);
        const failures = [];
        if (row.overflowX > OVERFLOW_TOLERANCE) failures.push(`page overflowX=${row.overflowX}`);
        if (row.bodyOverflowX > OVERFLOW_TOLERANCE) failures.push(`body overflowX=${row.bodyOverflowX}`);
        if (!row.panelInsideViewport) failures.push(`panel outside viewport ${JSON.stringify(row.panel)} (${row.vw}x${row.vh})`);
        if (!row.panelInsidePadded) failures.push(`panel leaves padded container (12px) ${JSON.stringify(row.panel)} (${row.vw}x${row.vh})`);
        if (!row.headerReachable) failures.push('header/close not reachable');
        if (!row.footerReachable) failures.push('footer/action bar not reachable');
        if (!row.noOverlap) failures.push('header/body/footer overlap');
        if (row.buttons.length === 0) failures.push('no action buttons');
        for (const button of row.buttons) {
          if (!button.inside) failures.push(`action "${button.label}" outside viewport`);
          if (!button.hitTest) failures.push(`action "${button.label}" not hit-testable`);
          if (button.height < 40) failures.push(`action "${button.label}" only ${button.height}px high`);
        }
        if (!row.scrollable) failures.push('long description not scrollable');
        if (!row.scrolled) failures.push('long description did not scroll');
        if (row.lastSectionBottom === null) failures.push('no last section');
        else if (row.lastSectionBottom > row.bodyBottom + 2) failures.push(`last section clipped: ${row.lastSectionBottom} > ${row.bodyBottom}`);
        const ok = failures.length === 0;
        dialogRows.push({
          width,
          height,
          overflowX: row.overflowX,
          bodyOverflowX: row.bodyOverflowX,
          panelWidth: row.panel.width,
          panelLeft: row.panel.left,
          panelRight: row.panel.right,
          panelTop: row.panel.top,
          panelBottom: row.panel.bottom,
          headerReachable: row.headerReachable,
          footerReachable: row.footerReachable,
          noOverlap: row.noOverlap,
          actions: row.buttons.length,
          minActionHeight: row.buttons.length ? Math.min(...row.buttons.map((b) => b.height)) : 0,
          scrollable: row.scrollable,
          lastSectionReachable: row.lastSectionBottom !== null && row.lastSectionBottom <= row.bodyBottom + 2,
          result: ok ? 'PASS' : 'FAIL',
          detail: ok ? 'panel inside padded viewport; header/footer reachable; actions visible; long description scrolls' : failures.join('; '),
        });
        if (!ok) problems.push(`[interaction] responsive@${width}: ${failures.join('; ')}`);
        await touchPage.keyboard.press('Escape');
        await touchPage.waitForSelector('.job-detail-overlay', { state: 'detached', timeout: 5_000 }).catch(() => {});
      }
      const failed = dialogRows.filter((r) => r.result !== 'PASS');
      if (failed.length) throw new Error(`${failed.length} responsive width(s) failed: ${failed.map((r) => `${r.width}px ${r.detail}`).join(' | ')}`);
      record('D09-responsive', true, `dialog fits 320/390/430/768/1440: no overflow, panel inside padded viewport, header/footer reachable, actions visible, long description scrollable, no overlap [touch emulation (Playwright), not physical hardware]`);
    });

    if (touchDetailRequests.length !== 0) {
      problems.push(`[interaction] unexpected /api/job-details call(s) in touch context: ${touchDetailRequests.join(', ')}`);
    }
  } finally {
    await touchCtx.close();
  }

  return results;
}

async function main() {
  const head = (() => { try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'UNKNOWN'; } })();
  if (PHASE === 'before' && BASE_SHA && !head.startsWith(BASE_SHA)) {
    console.error(`refusing BEFORE from ${head.slice(0, 7)} — expected ${BASE_SHA}`); process.exit(1);
  }
  // Fail closed before spawning anything if the hard-coded port is occupied.
  // A stale Harness/Dev server from another worktree must never be reused.
  await assertPortFree(PORT);
  await mkdir(OUT, { recursive: true });
  let viteOutput = '';
  const server = spawn(
    process.execPath,
    [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, BROWSER: 'none' },
    },
  );
  server.stdout.on('data', (chunk) => { viteOutput += String(chunk); });
  server.stderr.on('data', (chunk) => { viteOutput += String(chunk); });
  const serverIdentity = {
    port: PORT,
    host: '127.0.0.1',
    pid: server.pid ?? null,
    portWasFreeBeforeStart: true,
    strictPort: true,
    childAliveAfterReady: false,
    viteReadyMarker: false,
  };
  let browser;
  const rows = [];
  const dialogRows = [];
  const checks = [];
  const problems = [];
  try {
    await waitForServer(`${BASE_URL}/`, server);
    if (server.exitCode !== null || server.signalCode !== null) {
      throw new Error(`spawned vite is not alive after ready (code=${server.exitCode}, signal=${server.signalCode})`);
    }
    serverIdentity.childAliveAfterReady = true;
    // Vite with --strictPort prints the bound Local URL once it listens. If it
    // is missing, we cannot prove that our own child bound the port.
    serverIdentity.viteReadyMarker = /Local:\s+http:\/\/127\.0\.0\.1:5189\//.test(viteOutput);
    if (!serverIdentity.viteReadyMarker) {
      throw new Error(`cannot verify spawned vite bind identity; output did not contain the strictPort Local marker: ${viteOutput.slice(0, 400)}`);
    }
    browser = await chromium.launch();
    for (const lang of ['de', 'en']) {
      await runLang(browser, lang, problems, rows, checks);
    }

    // JM-UX-JOB-DETAIL-POLISH-04: browser interaction matrix D01–D10.
    let interactions = [];
    try {
      interactions = await runInteractionChecks(browser, problems, checks, dialogRows);
    } catch (err) {
      const detail = `interaction block aborted: ${String(err && err.message ? err.message : err)}`;
      problems.push(`[interaction] ${detail}`);
      checks.push(`[interaction] ABORTED — ${detail}`);
      interactions = [{ id: 'D01-D10', ok: false, detail }];
    }

    // Evidence is written for a red run too — never paper over a defect.
    await writeFile(path.join(OUT, 'interactions.json'), JSON.stringify({ phase: PHASE, head, server: serverIdentity, interactions, dialogResponsive: dialogRows }, null, 2));
    await writeFile(path.join(OUT, 'description.json'), JSON.stringify({ phase: PHASE, head, server: serverIdentity, rows, interactions, dialogResponsive: dialogRows }, null, 2));
    const lines = [
      `# JM-UX-JOB-DETAIL-RECOVERY-03 — compact cards (${PHASE})`,
      '',
      '| lang | view | width | card | details | open | previewLen | markup | indicator | hint# | bodyLen | clamp | overflowX |',
      '|---|---|---:|---|---:|---:|---:|---|---|---:|---:|---|---:|',
    ];
    for (const r of rows) {
      for (const [name, c] of Object.entries(r.cards)) {
        if (!c) { lines.push(`| ${r.lang} | ${r.view} | ${r.width} | ${name} | – | – | – | – | – | – | – | – | ${r.overflowX} |`); continue; }
        lines.push(`| ${r.lang} | ${r.view} | ${r.width} | ${name} | ${c.hasDetails} | ${c.open} | ${c.previewLength ?? c.summaryLength} | ${c.summaryHasMarkup} | ${c.indicatorIntegrity ?? 'none'} | ${c.hintCount} | ${c.bodyTextLength} | ${c.clamp} | ${r.overflowX} |`);
      }
    }
    lines.push('', '## Measured horizontal overflow (scrollWidth - clientWidth, tolerance +2)', '');
    lines.push('| lang | view | width | closed | expanded cards |');
    lines.push('|---|---|---:|---:|---|');
    for (const r of rows) {
      const expanded = Object.keys(r.cards).filter((key) => key.endsWith('Expanded')).map((key) => `${key.replace('Expanded', '')}=${r[`${key}OverflowX`]}`);
      lines.push(`| ${r.lang} | ${r.view} | ${r.width} | ${r.overflowX} | ${expanded.join(', ') || '–'} |`);
    }
    lines.push('', '## Dialog responsive matrix 320/390/430/768/1440 (touch emulation, not physical hardware)', '');
    lines.push('| width | height | overflowX | bodyOverflowX | panelW | panelL | panelR | panelT | panelB | header | footer | noOverlap | actions | minActionH | scrollable | lastReachable | result |');
    lines.push('|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|---:|---:|---|---|---|');
    for (const r of dialogRows) {
      lines.push(`| ${r.width} | ${r.height} | ${r.overflowX} | ${r.bodyOverflowX} | ${r.panelWidth} | ${r.panelLeft} | ${r.panelRight} | ${r.panelTop} | ${r.panelBottom} | ${r.headerReachable} | ${r.footerReachable} | ${r.noOverlap} | ${r.actions} | ${r.minActionHeight} | ${r.scrollable} | ${r.lastSectionReachable} | ${r.result} |`);
    }
    await writeFile(path.join(OUT, 'description.txt'), `${lines.join('\n')}\n`);
    const interactionLines = ['## Browser interaction D01–D10 (JM-UX-JOB-DETAIL-POLISH-04)', ''];
    interactionLines.push('| ID | result | evidence |');
    interactionLines.push('|---|---|---|');
    for (const r of interactions) {
      interactionLines.push(`| ${r.id} | ${r.ok ? 'PASS' : 'FAIL'} | ${String(r.detail).replace(/\\/g, '\\\\').replace(/\|/g, '\\|')} |`);
    }
    interactionLines.push('', '## Dialog responsive matrix (320/390/430/768/1440)', '');
    interactionLines.push('| width | height | overflowX | panelW | header | footer | noOverlap | actions | minActionH | scrollable | lastReachable | result |');
    interactionLines.push('|---:|---:|---:|---:|---|---|---|---:|---:|---|---|---|');
    for (const r of dialogRows) {
      interactionLines.push(`| ${r.width} | ${r.height} | ${r.overflowX} | ${r.panelWidth} | ${r.headerReachable} | ${r.footerReachable} | ${r.noOverlap} | ${r.actions} | ${r.minActionHeight} | ${r.scrollable} | ${r.lastSectionReachable} | ${r.result} |`);
    }
    interactionLines.push('', 'Touch rows are Playwright touch emulation (hasTouch + isMobile), not physical hardware.');
    await writeFile(path.join(OUT, 'interactions.txt'), `${interactionLines.join('\n')}\n`);
    await writeFile(path.join(OUT, 'checks.txt'), `${checks.join('\n')}\n`);

    if (PHASE === 'after' && problems.length) {
      console.error(`FAIL (${problems.length}):`);
      problems.forEach((p) => console.error('  - ' + p));
      // Set the exit code instead of calling process.exit() so the finally
      // block always terminates our own spawned vite child (no port leak).
      process.exitCode = 1;
      return;
    }
    console.log(interactionLines.join('\n'));
    console.log(lines.join('\n'));
  } finally {
    if (browser) await browser.close();
    // Only ever terminate the child spawned by this harness.
    if (server.exitCode === null && server.signalCode === null) {
      const exited = new Promise((resolve) => server.once('exit', resolve));
      server.kill('SIGTERM');
      await Promise.race([
        exited,
        new Promise((resolve) => setTimeout(resolve, 3_000)),
      ]);
      if (server.exitCode === null && server.signalCode === null) {
        server.kill('SIGKILL');
      }
    }
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
