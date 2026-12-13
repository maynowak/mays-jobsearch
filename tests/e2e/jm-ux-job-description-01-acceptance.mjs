/**
 * JM-UX-JOB-DETAIL-RECOVERY-03 — acceptance for the COMPACT result cards.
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
    partial: 'Diese Quelle liefert nur eine gekürzte Beschreibung. Öffne die Originalanzeige für den vollständigen Text.',
    empty: 'Von dieser Quelle ist keine vollständige Beschreibung verfügbar. Öffne die Originalanzeige für den vollständigen Text.',
    loadUnavailable: 'Diese Quelle liefert keine weitere Beschreibung. Nutze den Link zur Originalanzeige.',
  },
  en: {
    partial: 'This source provides only a shortened description. Open the original posting for the complete text.',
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
const CARD_TARGETS = {
  scoredFull: { selector: '.match-card[data-radar-job-id="job-0"]', card: 'match', expectDetails: true, hint: 'none' },
  scoredPartial: { selector: '.match-card[data-radar-job-id="job-1"]', card: 'match', expectDetails: true, hint: 'partial' },
  unscoredFull: { selector: '.remaining-card[data-radar-job-id="job-10"]', card: 'remaining', expectDetails: true, hint: 'none' },
  unscoredPartial: { selector: '.remaining-card[data-radar-job-id="job-11"]', card: 'remaining', expectDetails: true, hint: 'partial' },
  unscoredEmpty: { selector: '.remaining-card[data-radar-job-id="job-12"]', card: 'remaining', expectDetails: false, hint: 'empty' },
  unscoredBaEmpty: { selector: '.remaining-card[data-radar-job-id="job-13"]', card: 'remaining', expectDetails: false, hint: 'none' },
  unscoredAdzunaPartial: { selector: '.remaining-card[data-radar-job-id="job-14"]', card: 'remaining', expectDetails: true, hint: 'partial' },
};
const SELECTORS = Object.fromEntries(Object.entries(CARD_TARGETS).map(([name, target]) => [name, target.selector]));

function waitForServer(url, timeoutMs = 90_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try { if ((await fetch(url)).ok) return resolve(); } catch { /* not ready */ }
      if (Date.now() - started > timeoutMs) return reject(new Error('vite timeout'));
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
    const bodyText = norm(body?.innerText);
    const hints = [...card.querySelectorAll('[role="note"]')];
    const style = body ? getComputedStyle(body) : null;
    return {
      hasDetails: Boolean(details),
      open: details ? details.hasAttribute('open') : null,
      summaryText,
      summaryLength: summaryText.length,
      summaryHasMarkup: /<\/?[a-z][^>]*>|&lt;|&gt;/i.test(summaryText),
      summaryChildElements: summary ? summary.childElementCount : 0,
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
  return {
    cards,
    overflowX: root.scrollWidth - root.clientWidth,
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
    viewClass: document.querySelector('.match-list')?.className ?? null,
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
        const viewClass = closed.viewClass ?? '';
        const viewOk = view === 'grid' ? viewClass.includes('match-list--grid') : !viewClass.includes('match-list--grid');
        if (!viewOk) fail(`${where}: view toggle did not apply (class="${viewClass}")`);
        if (closed.overflowX < 0 || closed.overflowX > OVERFLOW_TOLERANCE) {
          fail(`${where}: horizontal overflow ${closed.overflowX}px (scrollWidth ${closed.scrollWidth} > clientWidth ${closed.clientWidth})`);
        }
        if (closed.dialogCount !== 0) fail(`${where}: dialog present before any button click (${closed.dialogCount})`);

        const row = { lang, view, width, overflowX: closed.overflowX, clientWidth: closed.clientWidth, scrollWidth: closed.scrollWidth, cards: {} };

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

          // 2. plain-text preview within budget
          if (c.hasDetails) {
            if (!c.summaryText.startsWith(prefix)) fail(`${where} ${name}: summary does not start with "${prefix}"`);
            const preview = c.summaryText.slice(prefix.length);
            if (preview.length === 0) fail(`${where} ${name}: summary preview empty`);
            if (preview.length > PREVIEW_BUDGET) fail(`${where} ${name}: preview length ${preview.length} > budget ${PREVIEW_BUDGET}`);
            if (c.summaryHasMarkup) fail(`${where} ${name}: HTML markup visible in summary ("${c.summaryText.slice(0, 80)}")`);
            if (c.summaryChildElements !== 0) fail(`${where} ${name}: summary has ${c.summaryChildElements} child elements, expected plain text`);
            if (target.hint === 'none') {
              if (!preview.endsWith('…')) fail(`${where} ${name}: long preview not ellipsised ("…${preview.slice(-24)}")`);
              if (!preview.includes(ANFANG)) fail(`${where} ${name}: preview does not contain the start marker`);
              if (preview.includes(ENDE)) fail(`${where} ${name}: preview already contains the end marker (not truncated)`);
              if (preview.length < 150) fail(`${where} ${name}: preview too short (${preview.length}) for the budget`);
            } else {
              if (preview !== PARTIAL_TEXT) fail(`${where} ${name}: shortened preview changed ("${preview.slice(0, 60)}…")`);
            }
            if (c.clamp !== 'none') fail(`${where} ${name}: description clamped (${c.clamp})`);
          }

          // 4. exactly one hint per incomplete card, correct kind, never two
          if (target.hint === 'none') {
            if (c.hintCount !== 0) fail(`${where} ${name}: unexpected hint(s) ${c.hintCount} → ${JSON.stringify(c.hintTexts)}`);
          } else {
            const expected = target.hint === 'empty' ? expectedHint.empty : expectedHint.partial;
            if (c.hintCount !== 1) fail(`${where} ${name}: hint count ${c.hintCount}, expected exactly 1 → ${JSON.stringify(c.hintTexts)}`);
            else if (c.hintTexts[0] !== expected) fail(`${where} ${name}: hint text mismatch ("${c.hintTexts[0]}")`);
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
            if (target.hint === 'none') {
              if (!e.hasMiddle) fail(`${where} ${name}: expanded body missing middle section`);
              if (!e.hasEnd) fail(`${where} ${name}: expanded body missing end marker`);
              if (e.bodyTextLength <= PREVIEW_BUDGET) fail(`${where} ${name}: expanded body (${e.bodyTextLength} chars) not longer than preview`);
            } else if (e.bodyTextLength !== PARTIAL_TEXT.length) {
              fail(`${where} ${name}: expanded body length ${e.bodyTextLength} != source ${PARTIAL_TEXT.length}`);
            }
            if (e.hintCount !== c.hintCount) fail(`${where} ${name}: hint count changed on expand (${c.hintCount} → ${e.hintCount})`);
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
            `[${lang}] ${where} ${name}: details=closed open=${c.open} previewLen=${c.summaryLength - prefix.length} ` +
            `ellipsis=${target.hint === 'none'} hints=${c.hintCount} bodyClosed=${c.bodyTextLength === 0} overflowX=${closed.overflowX}`,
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

async function main() {
  const head = (() => { try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'UNKNOWN'; } })();
  if (PHASE === 'before' && BASE_SHA && !head.startsWith(BASE_SHA)) {
    console.error(`refusing BEFORE from ${head.slice(0, 7)} — expected ${BASE_SHA}`); process.exit(1);
  }
  await mkdir(OUT, { recursive: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, BROWSER: 'none' },
  });
  let browser;
  const rows = [];
  const checks = [];
  const problems = [];
  try {
    await waitForServer(`${BASE_URL}/`);
    browser = await chromium.launch();
    for (const lang of ['de', 'en']) {
      await runLang(browser, lang, problems, rows, checks);
    }

    // Evidence is written for a red run too — never paper over a defect.
    await writeFile(path.join(OUT, 'description.json'), JSON.stringify({ phase: PHASE, head, rows }, null, 2));
    const lines = [
      `# JM-UX-JOB-DETAIL-RECOVERY-03 — compact cards (${PHASE})`,
      '',
      '| lang | view | width | card | details | open | previewLen | markup | hint# | bodyLen | clamp | overflowX |',
      '|---|---|---:|---|---:|---:|---:|---|---:|---:|---|---:|',
    ];
    for (const r of rows) {
      for (const [name, c] of Object.entries(r.cards)) {
        if (!c) { lines.push(`| ${r.lang} | ${r.view} | ${r.width} | ${name} | – | – | – | – | – | – | – | ${r.overflowX} |`); continue; }
        lines.push(`| ${r.lang} | ${r.view} | ${r.width} | ${name} | ${c.hasDetails} | ${c.open} | ${c.summaryLength} | ${c.summaryHasMarkup} | ${c.hintCount} | ${c.bodyTextLength} | ${c.clamp} | ${r.overflowX} |`);
      }
    }
    lines.push('', '## Measured horizontal overflow (scrollWidth - clientWidth, tolerance +2)', '');
    lines.push('| lang | view | width | closed | expanded cards |');
    lines.push('|---|---|---:|---:|---|');
    for (const r of rows) {
      const expanded = Object.keys(r.cards).filter((key) => key.endsWith('Expanded')).map((key) => `${key.replace('Expanded', '')}=${r[`${key}OverflowX`]}`);
      lines.push(`| ${r.lang} | ${r.view} | ${r.width} | ${r.overflowX} | ${expanded.join(', ') || '–'} |`);
    }
    await writeFile(path.join(OUT, 'description.txt'), `${lines.join('\n')}\n`);
    await writeFile(path.join(OUT, 'checks.txt'), `${checks.join('\n')}\n`);

    if (PHASE === 'after' && problems.length) {
      console.error(`FAIL (${problems.length}):`);
      problems.forEach((p) => console.error('  - ' + p));
      process.exit(1);
    }
    console.log(lines.join('\n'));
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
