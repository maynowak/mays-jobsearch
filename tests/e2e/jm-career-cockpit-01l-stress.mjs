#!/usr/bin/env node
/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01L — 1000-application browser stress benchmark.
 *
 * Local-only Playwright Chromium run against the already-running Vite dev
 * server (default http://127.0.0.1:5210, worktree root). Uses the synthetic
 * 01L harness (in-memory repository, no backend/RIS/AI/network).
 *
 * Run from the worktree root:
 *   node tests/e2e/jm-career-cockpit-01l-stress.mjs
 *
 * Optional env:
 *   BASE_URL=http://127.0.0.1:5210  (the pre-started local Vite server)
 *   COUNT=1000                      (synthetic applications; default 1000)
 *   LANG=de|en                      (default de)
 *   SKIP_MOBILE=1                   (skip the optional 390px pane check)
 *
 * Exit code 0 when all checks pass, 1 otherwise. The script never edits
 * product code and aborts any /api/** request while recording it.
 */
import { chromium } from 'playwright';

const BASE_URL = (process.env.BASE_URL ?? 'http://127.0.0.1:5210').replace(/\/$/, '');
const BASE_ORIGIN = new URL(BASE_URL).origin;
const COUNT = (() => {
  const parsed = Number.parseInt(process.env.COUNT ?? '1000', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1000;
})();
const LANG = process.env.STRESS_LANG === 'en' ? 'en' : 'de';
const SKIP_MOBILE = process.env.SKIP_MOBILE === '1';
const HARNESS_URL = `${BASE_URL}/tests/e2e/jm-career-cockpit-01l-harness.html?count=${COUNT}&lang=${LANG}&tab=applications`;
const TARGET_INDEX = Math.min(499, COUNT - 1);
const DESKTOP_VIEWPORT = { width: 1440, height: 1000 };
const MOBILE_VIEWPORT = { width: 390, height: 844 };

const checks = [];
const evidence = {
  task: 'JM-CAREER-DASHBOARD-ANALYTICS-01L',
  harnessUrl: HARNESS_URL,
  count: COUNT,
  lang: LANG,
  targetDomIndex: TARGET_INDEX,
  timings: {},
  counts: {},
  scroll: {},
  editMask: {},
  filter: {},
  mobile: {},
  errors: {},
  api: {},
};

function recordCheck(name, pass, details) {
  const entry = { name, pass: Boolean(pass), ...(details === undefined ? {} : { details }) };
  checks.push(entry);
  const suffix = details === undefined
    ? ''
    : ` — ${typeof details === 'string' ? details : JSON.stringify(details)}`;
  console.log(`${entry.pass ? 'PASS' : 'FAIL'} ${name}${suffix}`);
}

function isBackendApiPath(pathname) {
  if (pathname !== '/api' && !pathname.startsWith('/api/')) return false;
  // `/api/_lib/*` contains shared pure helpers imported by the Vite frontend;
  // those are static module assets, not backend API calls.
  if (pathname.startsWith('/api/_lib/')) return false;
  return true;
}

function attachObservers(page, bucket) {
  const state = {
    apiRequests: [],
    apiWrites: [],
    externalRequests: [],
    nonGetRequests: [],
    pageErrors: [],
    consoleErrors: [],
    failedRequests: [],
  };
  page.on('request', (request) => {
    const url = request.url();
    if (!/^https?:/i.test(url)) return;
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return;
    }
    const method = request.method().toUpperCase();
    const isGetLike = method === 'GET' || method === 'HEAD' || method === 'OPTIONS';
    if (isBackendApiPath(parsed.pathname)) {
      state.apiRequests.push({ url, method });
      if (!isGetLike) state.apiWrites.push({ url, method });
    }
    if (parsed.origin !== BASE_ORIGIN) {
      state.externalRequests.push({ url, method });
    }
    if (!isGetLike) {
      state.nonGetRequests.push({ url, method });
    }
  });
  page.on('requestfailed', (request) => {
    const failure = request.failure();
    state.failedRequests.push({
      url: request.url(),
      method: request.method(),
      error: failure ? failure.errorText : 'unknown',
    });
  });
  page.on('pageerror', (error) => {
    state.pageErrors.push(error?.stack || error?.message || String(error));
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      state.consoleErrors.push({
        text: message.text(),
        location: message.location(),
      });
    }
  });
  bucket.push(state);
  return state;
}

async function blockApiRoutes(context, bucket) {
  await context.route(/\/api\/(?!_lib\/)/, async (route) => {
    const request = route.request();
    // Ensure any attempted API write is both observed and blocked.
    bucket.attemptedApiRequests = bucket.attemptedApiRequests || [];
    bucket.attemptedApiRequests.push({ url: request.url(), method: request.method() });
    await route.abort();
  });
}

async function waitForTwoFrames(page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)))),
  );
}

async function waitForCount(page, selector, expected, timeout = 30000) {
  await page.waitForFunction(
    ({ sel, count }) => document.querySelectorAll(sel).length === count,
    { sel: selector, count: expected },
    { timeout },
  );
}

async function horizontalOverflowSnapshot(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const layout = document.querySelector('.applications-layout');
    const layoutRect = layout ? layout.getBoundingClientRect() : null;
    return {
      innerWidth: window.innerWidth,
      clientWidth: doc.clientWidth,
      docScrollWidth: doc.scrollWidth,
      bodyScrollWidth: body.scrollWidth,
      bodyClientWidth: body.clientWidth,
      layoutScrollWidth: layout ? layout.scrollWidth : null,
      layoutClientWidth: layout ? layout.clientWidth : null,
      layoutRight: layoutRect ? layoutRect.right : null,
      layoutLeft: layoutRect ? layoutRect.left : null,
    };
  });
}

function hasHorizontalOverflow(snapshot) {
  const tolerance = 1;
  return (
    snapshot.docScrollWidth > snapshot.innerWidth + tolerance ||
    snapshot.bodyScrollWidth > snapshot.bodyClientWidth + tolerance ||
    (snapshot.layoutScrollWidth !== null &&
      snapshot.layoutClientWidth !== null &&
      snapshot.layoutScrollWidth > snapshot.layoutClientWidth + tolerance) ||
    (snapshot.layoutRight !== null && snapshot.layoutRight > snapshot.innerWidth + tolerance)
  );
}

async function runDesktop(browser, buckets) {
  const context = await browser.newContext({
    viewport: DESKTOP_VIEWPORT,
    deviceScaleFactor: 1,
  });
  await blockApiRoutes(context, buckets.desktop);
  const page = await context.newPage();
  const observer = attachObservers(page, buckets.list);

  const gotoStarted = performance.now();
  await page.goto(HARNESS_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.applications-layout', { timeout: 60000 });
  await waitForCount(page, '.applications-list__item', COUNT, 60000);
  const renderMs = Math.round((performance.now() - gotoStarted) * 10) / 10;
  evidence.timings.desktopRenderToCardsMs = renderMs;
  recordCheck('desktop renders expected application cards', true, `${COUNT} cards in ${renderMs}ms`);

  const initial = await page.evaluate((targetIndex) => {
    const statuses = ['draft', 'submitted', 'feedback', 'interview', 'offer', 'rejected', 'withdrawn'];
    const statusCounts = {};
    for (const status of statuses) {
      statusCounts[status] = document.querySelectorAll(`.applications-card__status--${status}`).length;
    }
    const list = document.querySelector('.applications-list');
    const detail = document.querySelector('.applications-detail');
    const layout = document.querySelector('.applications-layout');
    const targetCard = document.querySelectorAll('.applications-list__item')[targetIndex] ?? null;
    const targetRow = targetCard ? targetCard.closest('li') : null;
    const firstCard = document.querySelector('.applications-list__item');
    return {
      totalCards: document.querySelectorAll('.applications-list__item').length,
      statusCounts,
      followUpCards: document.querySelectorAll('.applications-card__followup').length,
      actionItems: document.querySelectorAll('.applications-action-item').length,
      title: document.title,
      htmlLang: document.documentElement.lang,
      storedLang: localStorage.getItem('mj-lang'),
      mobilePane: layout ? layout.getAttribute('data-mobile-pane') : null,
      listTabIndex: list ? list.getAttribute('tabindex') : null,
      listOverflowY: list ? getComputedStyle(list).overflowY : null,
      listScrollHeight: list ? list.scrollHeight : null,
      listClientHeight: list ? list.clientHeight : null,
      detailApplicationId: detail ? detail.getAttribute('data-application-id') : null,
      firstCardText: firstCard ? firstCard.textContent?.trim().slice(0, 120) : null,
      target: targetCard
        ? {
            localId: targetRow?.getAttribute('data-application-id') ?? null,
            title: targetCard.querySelector('strong')?.textContent?.trim() ?? null,
          }
        : null,
    };
  }, TARGET_INDEX);

  const initialStatusCounts = initial.statusCounts;
  evidence.counts.desktopInitial = {
    totalCards: initial.totalCards,
    statusCounts: initialStatusCounts,
    followUpCards: initial.followUpCards,
    actionItems: initial.actionItems,
    target: initial.target,
    htmlLang: initial.htmlLang,
    storedLang: initial.storedLang,
  };

  recordCheck(
    'desktop has exact requested card count',
    initial.totalCards === COUNT,
    `actual=${initial.totalCards} expected=${COUNT}`,
  );
  const statusesPresent = Object.entries(initialStatusCounts)
    .filter(([, count]) => count > 0)
    .map(([status]) => status);
  recordCheck(
    'all 7 application statuses are represented',
    statusesPresent.length === 7,
    `present=${statusesPresent.join(',')} counts=${JSON.stringify(initialStatusCounts)}`,
  );
  recordCheck(
    'follow-up cards include action-needed items',
    initial.followUpCards > 0 && initial.actionItems > 0,
    `followUpCards=${initial.followUpCards} actionItems=${initial.actionItems}`,
  );
  recordCheck(
    'harness opens the applications workspace',
    initial.totalCards > 0 && initial.listTabIndex === '0',
    `tabindex=${initial.listTabIndex} listOverflowY=${initial.listOverflowY}`,
  );
  recordCheck(
    'language query parameter applied',
    initial.storedLang === LANG && initial.htmlLang === LANG,
    `stored=${initial.storedLang} htmlLang=${initial.htmlLang} expected=${LANG}`,
  );

  const target = initial.target;
  recordCheck('target card around ~500th found', Boolean(target?.localId), target ?? null);

  const listScrollable =
    (initial.listOverflowY === 'auto' || initial.listOverflowY === 'scroll') &&
    initial.listScrollHeight > initial.listClientHeight;
  recordCheck(
    'application list has its own vertical overflow container',
    listScrollable,
    `overflowY=${initial.listOverflowY} scrollHeight=${initial.listScrollHeight} clientHeight=${initial.listClientHeight}`,
  );

  // Position the layout inside the viewport so the controlled detail reveal
  // does not need to scroll the window; only the list's own scroll may move.
  await page.evaluate(() => {
    const layout = document.querySelector('.applications-layout');
    if (!layout) return;
    const rect = layout.getBoundingClientRect();
    window.scrollTo(0, Math.max(0, window.scrollY + rect.top - 140));
  });
  await waitForTwoFrames(page);

  const beforeSelect = await page.evaluate((targetIndex) => {
    const list = document.querySelector('.applications-list');
    const detail = document.querySelector('.applications-detail');
    const rect = detail ? detail.getBoundingClientRect() : null;
    const targetRow = document.querySelectorAll('.applications-list__item')[targetIndex]?.closest('li');
    const targetRowRect = targetRow ? targetRow.getBoundingClientRect() : null;
    return {
      scrollY: window.scrollY,
      listScrollTop: list ? list.scrollTop : null,
      detailTop: rect ? rect.top : null,
      detailBottom: rect ? rect.bottom : null,
      viewportHeight: window.innerHeight,
      targetRowTop: targetRowRect ? targetRowRect.top : null,
      targetRowBottom: targetRowRect ? targetRowRect.bottom : null,
    };
  }, TARGET_INDEX);
  evidence.scroll.beforeSelect = beforeSelect;

  const selectStarted = performance.now();
  await page.evaluate((index) => {
    const card = document.querySelectorAll('.applications-list__item')[index];
    if (card) card.click();
  }, TARGET_INDEX);
  await page.waitForFunction(
    (id) => document.querySelector('.applications-detail')?.getAttribute('data-application-id') === id,
    target.localId,
    { timeout: 10000 },
  );
  const selectDetailMs = Math.round((performance.now() - selectStarted) * 10) / 10;
  // Let the reveal rAF(s) and any smooth scrolling settle before measuring.
  await waitForTwoFrames(page);
  await page.waitForTimeout(250);

  const afterSelect = await page.evaluate((targetId) => {
    const list = document.querySelector('.applications-list');
    const detail = document.querySelector('.applications-detail');
    const activeCards = Array.from(document.querySelectorAll('.applications-list__item--active'));
    const selectedCards = Array.from(document.querySelectorAll('.applications-card--selected'));
    const activeRowIds = activeCards.map(
      (card) => card.closest('li')?.getAttribute('data-application-id') ?? null,
    );
    const listRect = list ? list.getBoundingClientRect() : null;
    const targetRow = Array.from(document.querySelectorAll('[data-application-id]')).find(
      (element) =>
        element.tagName === 'LI' && element.getAttribute('data-application-id') === targetId,
    );
    const targetRowRect = targetRow ? targetRow.getBoundingClientRect() : null;
    return {
      scrollY: window.scrollY,
      listScrollTop: list ? list.scrollTop : null,
      listRectTop: listRect ? listRect.top : null,
      listRectBottom: listRect ? listRect.bottom : null,
      targetRowTop: targetRowRect ? targetRowRect.top : null,
      targetRowBottom: targetRowRect ? targetRowRect.bottom : null,
      detailApplicationId: detail ? detail.getAttribute('data-application-id') : null,
      detailHeading: detail?.querySelector('h5')?.textContent?.trim() ?? null,
      activeCardCount: activeCards.length,
      selectedCardCount: selectedCards.length,
      activeRowIds,
      mobilePane: document.querySelector('.applications-layout')?.getAttribute('data-mobile-pane') ?? null,
    };
  }, target.localId);
  evidence.timings.desktopSelectDetailMs = selectDetailMs;
  evidence.scroll.afterSelect = afterSelect;

  recordCheck(
    'selected detail carries the selected application id',
    afterSelect.detailApplicationId === target.localId,
    `detail=${afterSelect.detailApplicationId} expected=${target.localId}`,
  );
  recordCheck(
    'selected detail heading matches the card title',
    Boolean(target.title) && afterSelect.detailHeading === target.title,
    `detailHeading=${afterSelect.detailHeading} expected=${target.title}`,
  );
  recordCheck(
    'exactly one card is selected',
    afterSelect.activeCardCount === 1 &&
      afterSelect.selectedCardCount === 1 &&
      afterSelect.activeRowIds[0] === target.localId,
    `activeCardCount=${afterSelect.activeCardCount} selectedCardCount=${afterSelect.selectedCardCount} activeRowIds=${JSON.stringify(afterSelect.activeRowIds)}`,
  );
  recordCheck(
    'list internal scrollTop changed after selecting ~500th card',
    typeof afterSelect.listScrollTop === 'number' && afterSelect.listScrollTop > 0,
    `before=${beforeSelect.listScrollTop} after=${afterSelect.listScrollTop}`,
  );
  recordCheck(
    'window scrollY remained unchanged during internal list reveal',
    afterSelect.scrollY === beforeSelect.scrollY,
    `before=${beforeSelect.scrollY} after=${afterSelect.scrollY}`,
  );
  recordCheck(
    'selected target row was revealed within list viewport',
    afterSelect.targetRowTop !== null &&
      afterSelect.targetRowBottom !== null &&
      afterSelect.listRectTop !== null &&
      afterSelect.listRectBottom !== null &&
      afterSelect.targetRowTop >= afterSelect.listRectTop - 1 &&
      afterSelect.targetRowBottom <= afterSelect.listRectBottom + 1,
    `row=[${afterSelect.targetRowTop},${afterSelect.targetRowBottom}] list=[${afterSelect.listRectTop},${afterSelect.listRectBottom}]`,
  );

  // Open and close the independent edit mask (close button + Escape).
  const editTrigger = page.locator('.applications-detail__actions .letter-btn').first();
  const maskOpenStarted = performance.now();
  await editTrigger.click();
  await page.waitForSelector('[data-applications-edit-mask] [role="dialog"][aria-modal="true"]', {
    state: 'visible',
    timeout: 10000,
  });
  const maskOpenMs = Math.round((performance.now() - maskOpenStarted) * 10) / 10;
  const maskOpenState = await page.evaluate(() => {
    const mask = document.querySelector('[data-applications-edit-mask]');
    const layout = document.querySelector('.applications-layout');
    const dialog = mask?.querySelector('[role="dialog"]');
    const form = dialog?.querySelector('form.applications-edit');
    return {
      maskPresent: Boolean(mask),
      dialogAriaModal: dialog?.getAttribute('aria-modal') ?? null,
      dialogLabel: dialog?.getAttribute('aria-labelledby') ? true : false,
      formPresent: Boolean(form),
      outsideLayout: Boolean(mask && layout && !layout.contains(mask)),
      maskParentTag: mask?.parentElement?.tagName ?? null,
      activeElementInsideDialog: Boolean(dialog && document.activeElement && dialog.contains(document.activeElement)),
    };
  });
  evidence.editMask.open = { maskOpenMs, ...maskOpenState };
  recordCheck(
    'edit mask opens as a modal dialog outside the applications layout',
    maskOpenState.maskPresent &&
      maskOpenState.dialogAriaModal === 'true' &&
      maskOpenState.dialogLabel &&
      maskOpenState.formPresent &&
      maskOpenState.outsideLayout,
    maskOpenState,
  );

  const maskCloseStarted = performance.now();
  await page.locator('.applications-edit-mask__close').click();
  await page.waitForFunction(
    () => document.querySelector('[data-applications-edit-mask]') === null,
    null,
    { timeout: 10000 },
  );
  const maskCloseMs = Math.round((performance.now() - maskCloseStarted) * 10) / 10;
  await waitForTwoFrames(page);
  const focusAfterClose = await page.evaluate(() => {
    const active = document.activeElement;
    return {
      tag: active?.tagName ?? null,
      className: active?.className ?? null,
      text: active?.textContent?.trim().slice(0, 80) ?? null,
      isEditTrigger: Boolean(active && active.classList.contains('letter-btn') && active.closest('.applications-detail__actions')),
    };
  });
  evidence.editMask.close = { maskCloseMs, ...focusAfterClose };
  recordCheck(
    'edit mask closes via close button',
    true,
    `closed in ${maskCloseMs}ms`,
  );
  recordCheck(
    'focus returns to the edit trigger after closing the mask',
    focusAfterClose.isEditTrigger,
    focusAfterClose,
  );

  await editTrigger.click();
  await page.waitForSelector('[data-applications-edit-mask]', { state: 'visible', timeout: 10000 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => document.querySelector('[data-applications-edit-mask]') === null,
    null,
    { timeout: 10000 },
  );
  recordCheck('edit mask closes via Escape', true);

  // Filter to rejected and back to all.
  const filterSelect = page.locator('.applications-controls select').first();
  const expectedRejected = initialStatusCounts.rejected;
  const filterStarted = performance.now();
  await filterSelect.selectOption('rejected');
  await waitForCount(page, '.applications-list__item', expectedRejected, 15000);
  const filterMs = Math.round((performance.now() - filterStarted) * 10) / 10;
  const filteredState = await page.evaluate(() => ({
    visibleCards: document.querySelectorAll('.applications-list__item').length,
    rejectedStatusCards: document.querySelectorAll(
      '.applications-list__item .applications-card__status--rejected',
    ).length,
    activeCards: document.querySelectorAll('.applications-list__item--active').length,
    selectedCardRows: Array.from(
      document.querySelectorAll('.applications-card--selected'),
    ).map((card) => card.closest('li')?.getAttribute('data-application-id') ?? null),
    detailApplicationId: document.querySelector('.applications-detail')?.getAttribute('data-application-id') ?? null,
    filterValue: document.querySelector('.applications-controls select')?.value ?? null,
  }));
  evidence.filter.rejected = { filterMs, expectedRejected, ...filteredState };
  recordCheck(
    'filter rejected shows only rejected applications',
    filteredState.visibleCards === expectedRejected &&
      filteredState.rejectedStatusCards === expectedRejected &&
      filteredState.filterValue === 'rejected',
    `visible=${filteredState.visibleCards} rejected=${filteredState.rejectedStatusCards} expected=${expectedRejected}`,
  );

  const filterBackStarted = performance.now();
  await filterSelect.selectOption('all');
  await waitForCount(page, '.applications-list__item', COUNT, 15000);
  const filterBackMs = Math.round((performance.now() - filterBackStarted) * 10) / 10;
  const filteredBackState = await page.evaluate((targetId) => {
    const active = Array.from(document.querySelectorAll('.applications-list__item--active'));
    return {
      visibleCards: document.querySelectorAll('.applications-list__item').length,
      filterValue: document.querySelector('.applications-controls select')?.value ?? null,
      activeCardCount: active.length,
      activeRowId: active[0]?.closest('li')?.getAttribute('data-application-id') ?? null,
      detailApplicationId: document.querySelector('.applications-detail')?.getAttribute('data-application-id') ?? null,
      targetId,
    };
  }, target.localId);
  evidence.filter.backToAll = { filterBackMs, ...filteredBackState };
  recordCheck(
    'filter back to all restores every card and the selection',
    filteredBackState.visibleCards === COUNT &&
      filteredBackState.filterValue === 'all' &&
      filteredBackState.activeCardCount === 1 &&
      filteredBackState.activeRowId === target.localId &&
      filteredBackState.detailApplicationId === target.localId,
    `visible=${filteredBackState.visibleCards} active=${filteredBackState.activeCardCount} activeRow=${filteredBackState.activeRowId}`,
  );

  const overflowDesktop = await horizontalOverflowSnapshot(page);
  evidence.desktopOverflow = overflowDesktop;
  recordCheck(
    'no horizontal overflow on desktop 1440x1000',
    !hasHorizontalOverflow(overflowDesktop),
    overflowDesktop,
  );

  evidence.errors.desktop = {
    pageErrors: observer.pageErrors,
    consoleErrors: observer.consoleErrors,
    failedRequests: observer.failedRequests,
  };
  evidence.api.desktop = {
    apiRequests: observer.apiRequests,
    apiWrites: observer.apiWrites,
    externalRequests: observer.externalRequests,
    nonGetRequests: observer.nonGetRequests,
  };
  recordCheck(
    'no page errors on desktop',
    observer.pageErrors.length === 0,
    observer.pageErrors,
  );
  recordCheck(
    'no console errors on desktop',
    observer.consoleErrors.length === 0,
    observer.consoleErrors,
  );
  recordCheck(
    'no API requests or API writes on desktop',
    observer.apiRequests.length === 0 && observer.apiWrites.length === 0,
    { apiRequests: observer.apiRequests, apiWrites: observer.apiWrites },
  );
  recordCheck(
    'no external network requests on desktop',
    observer.externalRequests.length === 0,
    observer.externalRequests,
  );
  recordCheck(
    'no non-GET requests on desktop',
    observer.nonGetRequests.length === 0,
    observer.nonGetRequests,
  );

  await context.close();
  return { renderMs, selectDetailMs, maskOpenMs, maskCloseMs, filterMs, filterBackMs };
}

async function runMobile(browser, buckets) {
  const context = await browser.newContext({
    viewport: MOBILE_VIEWPORT,
    deviceScaleFactor: 1,
  });
  await blockApiRoutes(context, buckets.mobile);
  const page = await context.newPage();
  const observer = attachObservers(page, buckets.list);

  const gotoStarted = performance.now();
  await page.goto(HARNESS_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.applications-layout', { timeout: 60000 });
  await waitForCount(page, '.applications-list__item', COUNT, 60000);
  const renderMs = Math.round((performance.now() - gotoStarted) * 10) / 10;

  const initial = await page.evaluate(() => {
    const layout = document.querySelector('.applications-layout');
    const list = document.querySelector('.applications-list');
    const detail = document.querySelector('.applications-detail');
    const targetCard = document.querySelectorAll('.applications-list__item')[499] ?? document.querySelector('.applications-list__item');
    return {
      pane: layout?.getAttribute('data-mobile-pane') ?? null,
      listDisplay: list ? getComputedStyle(list).display : null,
      detailDisplay: detail ? getComputedStyle(detail).display : null,
      listVisible: Boolean(list && list.getBoundingClientRect().width > 0 && list.getBoundingClientRect().height > 0),
      detailVisible: Boolean(detail && detail.getBoundingClientRect().width > 0 && detail.getBoundingClientRect().height > 0),
      target: targetCard
        ? {
            localId: targetCard.closest('li')?.getAttribute('data-application-id') ?? null,
            title: targetCard.querySelector('strong')?.textContent?.trim() ?? null,
          }
        : null,
    };
  });
  evidence.mobile.initial = { renderMs, ...initial };
  evidence.timings.mobileRenderToCardsMs = renderMs;

  recordCheck(
    'mobile 390 starts on list pane with detail hidden',
    initial.pane === 'list' && initial.listVisible && !initial.detailVisible,
    initial,
  );
  recordCheck('mobile target card found', Boolean(initial.target?.localId), initial.target ?? null);

  const selectStarted = performance.now();
  await page.evaluate((index) => {
    const cards = document.querySelectorAll('.applications-list__item');
    const card = cards[index] ?? cards[0];
    if (card) card.click();
  }, TARGET_INDEX);
  await page.waitForFunction(
    (id) =>
      document.querySelector('.applications-layout')?.getAttribute('data-mobile-pane') === 'detail' &&
      document.querySelector('.applications-detail')?.getAttribute('data-application-id') === id,
    initial.target.localId,
    { timeout: 10000 },
  );
  const selectMs = Math.round((performance.now() - selectStarted) * 10) / 10;
  await waitForTwoFrames(page);
  const detailState = await page.evaluate((targetId) => {
    const layout = document.querySelector('.applications-layout');
    const list = document.querySelector('.applications-list');
    const detail = document.querySelector('.applications-detail');
    const active = Array.from(document.querySelectorAll('.applications-list__item--active'));
    const back = document.querySelector('.applications-detail__back');
    return {
      pane: layout?.getAttribute('data-mobile-pane') ?? null,
      listVisible: Boolean(list && list.getBoundingClientRect().width > 0 && list.getBoundingClientRect().height > 0),
      detailVisible: Boolean(detail && detail.getBoundingClientRect().width > 0 && detail.getBoundingClientRect().height > 0),
      detailApplicationId: detail?.getAttribute('data-application-id') ?? null,
      detailHeading: detail?.querySelector('h5')?.textContent?.trim() ?? null,
      activeCardCount: active.length,
      activeRowId: active[0]?.closest('li')?.getAttribute('data-application-id') ?? null,
      backVisible: Boolean(back && back.getBoundingClientRect().width > 0 && back.getBoundingClientRect().height > 0),
      targetId,
      listScrollTop: list ? list.scrollTop : null,
    };
  }, initial.target.localId);
  evidence.mobile.detail = { selectMs, ...detailState };
  evidence.timings.mobileSelectMs = selectMs;
  recordCheck(
    'mobile select switches to detail pane with matching detail id and single selected card',
    detailState.pane === 'detail' &&
      detailState.detailVisible &&
      !detailState.listVisible &&
      detailState.detailApplicationId === initial.target.localId &&
      detailState.activeCardCount === 1 &&
      detailState.activeRowId === initial.target.localId &&
      detailState.backVisible,
    detailState,
  );

  const backStarted = performance.now();
  await page.locator('.applications-detail__back').click();
  await page.waitForFunction(
    () => document.querySelector('.applications-layout')?.getAttribute('data-mobile-pane') === 'list',
    null,
    { timeout: 10000 },
  );
  const backMs = Math.round((performance.now() - backStarted) * 10) / 10;
  await waitForTwoFrames(page);
  const listState = await page.evaluate((targetId) => {
    const layout = document.querySelector('.applications-layout');
    const list = document.querySelector('.applications-list');
    const detail = document.querySelector('.applications-detail');
    const active = Array.from(document.querySelectorAll('.applications-list__item--active'));
    return {
      pane: layout?.getAttribute('data-mobile-pane') ?? null,
      listVisible: Boolean(list && list.getBoundingClientRect().width > 0 && list.getBoundingClientRect().height > 0),
      detailVisible: Boolean(detail && detail.getBoundingClientRect().width > 0 && detail.getBoundingClientRect().height > 0),
      activeCardCount: active.length,
      activeRowId: active[0]?.closest('li')?.getAttribute('data-application-id') ?? null,
      activeFocused: Boolean(document.activeElement === active[0]),
      listScrollTop: list ? list.scrollTop : null,
      detailApplicationId: detail?.getAttribute('data-application-id') ?? null,
      targetId,
    };
  }, initial.target.localId);
  evidence.mobile.back = { backMs, ...listState };
  evidence.timings.mobileBackMs = backMs;
  recordCheck(
    'mobile back returns to list pane preserving selection',
    listState.pane === 'list' &&
      listState.listVisible &&
      !listState.detailVisible &&
      listState.activeCardCount === 1 &&
      listState.activeRowId === initial.target.localId &&
      listState.detailApplicationId === initial.target.localId,
    listState,
  );

  const overflowMobile = await horizontalOverflowSnapshot(page);
  evidence.mobileOverflow = overflowMobile;
  recordCheck(
    'no horizontal overflow on mobile 390x844',
    !hasHorizontalOverflow(overflowMobile),
    overflowMobile,
  );

  evidence.errors.mobile = {
    pageErrors: observer.pageErrors,
    consoleErrors: observer.consoleErrors,
    failedRequests: observer.failedRequests,
  };
  evidence.api.mobile = {
    apiRequests: observer.apiRequests,
    apiWrites: observer.apiWrites,
    externalRequests: observer.externalRequests,
    nonGetRequests: observer.nonGetRequests,
  };
  recordCheck('no page errors on mobile', observer.pageErrors.length === 0, observer.pageErrors);
  recordCheck('no console errors on mobile', observer.consoleErrors.length === 0, observer.consoleErrors);
  recordCheck(
    'no API requests or API writes on mobile',
    observer.apiRequests.length === 0 && observer.apiWrites.length === 0,
    { apiRequests: observer.apiRequests, apiWrites: observer.apiWrites },
  );
  recordCheck(
    'no external network requests on mobile',
    observer.externalRequests.length === 0,
    observer.externalRequests,
  );

  await context.close();
  return { renderMs, selectMs, backMs };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const buckets = { list: [], desktop: {}, mobile: {} };
  let fatalError = null;
  const scriptStarted = performance.now();
  try {
    await runDesktop(browser, buckets);
    if (!SKIP_MOBILE) {
      await runMobile(browser, buckets);
    } else {
      recordCheck('mobile 390 pane test skipped by SKIP_MOBILE=1', true, 'skipped');
    }
  } catch (error) {
    fatalError = error?.stack || error?.message || String(error);
    recordCheck('benchmark completed without fatal error', false, fatalError);
  } finally {
    evidence.timings.totalMs = Math.round((performance.now() - scriptStarted) * 10) / 10;
    await browser.close().catch(() => {});
  }

  const allObserverStates = buckets.list;
  evidence.errors.all = allObserverStates.flatMap((state) => [
    ...state.pageErrors.map((text) => ({ type: 'pageerror', text })),
    ...state.consoleErrors.map((entry) => ({ type: 'console', ...entry })),
  ]);
  evidence.failedRequests = allObserverStates.flatMap((state) => state.failedRequests);
  evidence.api.all = {
    apiRequests: allObserverStates.flatMap((state) => state.apiRequests),
    apiWrites: allObserverStates.flatMap((state) => state.apiWrites),
    attemptedBlockedApiRequests: buckets.list.flatMap((state) => state.attemptedApiRequests ?? []),
    externalRequests: allObserverStates.flatMap((state) => state.externalRequests),
    nonGetRequests: allObserverStates.flatMap((state) => state.nonGetRequests),
  };

  const failedChecks = checks.filter((check) => !check.pass);
  const summary = {
    pass: failedChecks.length === 0 && !fatalError,
    totalChecks: checks.length,
    passedChecks: checks.length - failedChecks.length,
    failedChecks,
    timings: evidence.timings,
    counts: evidence.counts,
    scroll: evidence.scroll,
    editMask: evidence.editMask,
    filter: evidence.filter,
    mobile: evidence.mobile,
    api: evidence.api.all,
    errors: evidence.errors.all,
    failedRequests: evidence.failedRequests,
  };

  console.log('\n===== 01L STRESS SUMMARY =====');
  console.log(JSON.stringify(summary, null, 2));
  process.exitCode = summary.pass ? 0 : 1;
}

main().catch((error) => {
  console.error('Fatal 01L stress benchmark failure:', error);
  process.exitCode = 1;
});
