/**
 * Local Vite/Playwright browser acceptance harness for
 * JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01.
 *
 * Synthetic data only, no real network, no real writes. All non-GET /api
 * requests are blocked and counted; external requests are aborted and counted;
 * the session repository is wrapped to count mutating calls.
 *
 * Evidence is written to a private mkdtemp directory (CodeQL
 * js/insecure-temporary-file safe) and a copy of the summary is written to
 * /tmp/opencode/jm-mocef-ia-browser-results.json when writable.
 *
 * Run: node tests/e2e/jm-mocef-import-information-and-usability-01.mjs
 */
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import playwright from 'playwright';

const ROOT = process.cwd();
const PORT = 5281;
const BASE = `http://127.0.0.1:${PORT}`;
const HARNESS = `${BASE}/tests/e2e/jm-mocef-import-information-and-usability-01.html`;
const WIDTHS = [1440, 768, 390, 320];
const LANGS = ['de', 'en'];
const TASK = 'JM-MOCEF-IMPORT-INFORMATION-AND-USABILITY-01';

const COPY = {
  de: {
    overview: 'Importvorschau',
    conflictRegion: 'Konflikte',
    policyRegion: 'RIS-Richtlinienblockade',
    portfolioRegion: 'Portfolio-Vergleich (schreibgeschützt)',
    templateError: /Autorenvorlage/,
    invalidError: /v1-Schema|MOCEF-Maschinenblock|ungültig/,
    error101: /v1-Schema/,
    conflictDownloadDone: 'Konfliktbericht heruntergeladen.',
    helpTitle: /Hey, guck mal!/,
    helpClose: 'Hilfe schließen',
    editedLabel: /Manuell bearbeitet; Originaldatei:/,
    selectedLabel: /Ausgewählte Datei:/,
    originalLabel: /Originaldatei:/,
    currentLabel: /aktueller Inhalt:/,
    manualLabel: /Manuelle Eingabe/,
    emptyTitle: 'Keine Bewerbung in dieser Ansicht',
    emptyReset: 'Filter und Suche zurücksetzen',
    emptySearchList: 'Keine Bewerbung passt zu deiner Suche.',
    listAria: 'Bewerbungsliste',
    detailAria: 'Bewerbungsdetails',
    mobileDotsAria: 'Mobile Bewerbungsansicht wechseln',
    mobileList: 'Liste',
    mobileDetail: 'Details',
    backToList: 'Zurück zur Liste',
    prevPager: 'Vorherige Bewerbung',
    nextPager: 'Nächste Bewerbung',
    stock: (before, after) => `Bestand: ${before} → ${after}`,
    counts: {
      recognized2: '2 erkannte Operationen',
      effective0: '0 wirksame Operationen',
      policy2: '2 durch Richtlinie blockierte Operationen',
      conflict0: '0 widersprüchliche oder ungültige Operationen',
      applied0: '0 angewendete Operationen',
    },
    unchangedCounts: {
      recognized: '1 erkannte Operation',
      effective: '0 wirksame Operation',
      policy: '0 durch Richtlinie blockierte Operation',
      conflict: '0 widersprüchliche oder ungültige Operation',
      applied: '0 angewendete Operation',
    },
  },
  en: {
    overview: 'Import preview',
    conflictRegion: 'Conflicts',
    policyRegion: 'RIS policy block',
    portfolioRegion: 'Portfolio comparison (read-only)',
    templateError: /authoring template/,
    invalidError: /v1 schema|MOCEF machine block|invalid/i,
    error101: /v1 schema/i,
    conflictDownloadDone: 'Conflict report downloaded.',
    helpTitle: /Hey, take a look!/,
    helpClose: 'Close help',
    editedLabel: /Manually edited; original file:/,
    selectedLabel: /Selected file:/,
    originalLabel: /original file:/,
    currentLabel: /current content:/,
    manualLabel: /Manual input/,
    emptyTitle: 'No application in this view',
    emptyReset: 'Reset filter and search',
    emptySearchList: 'No application matches your search.',
    listAria: 'Application list',
    detailAria: 'Application details',
    mobileDotsAria: 'Switch mobile application view',
    mobileList: 'List',
    mobileDetail: 'Details',
    backToList: 'Back to list',
    prevPager: 'Previous application',
    nextPager: 'Next application',
    stock: (before, after) => `Stock: ${before} → ${after}`,
    counts: {
      recognized2: '2 recognized operations',
      effective0: '0 effective operations',
      policy2: '2 policy-blocked operations',
      conflict0: '0 conflicting or invalid operations',
      applied0: '0 applied operations',
    },
    unchangedCounts: {
      recognized: '1 recognized operation',
      effective: '0 effective operation',
      policy: '0 policy-blocked operation',
      conflict: '0 conflicting or invalid operation',
      applied: '0 applied operation',
    },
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
  throw new Error('Vite did not become ready on strict port 5281');
}

async function createBrowserCase(browser, meta) {
  const context = await browser.newContext({
    viewport: { width: meta.width, height: meta.height },
    locale: meta.lang === 'de' ? 'de-DE' : 'en-US',
    reducedMotion: 'reduce',
  });
  await context.addInitScript(() => {
    const blobs = new Map();
    let next = 0;
    window.__blobs = blobs;
    window.__downloads = [];
    URL.createObjectURL = (blob) => {
      const id = `blob:harness-${(next += 1)}`;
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

    // A08 phase observer: records phase/count transitions of the compact card.
    window.__summaryPhases = [];
    const recordPhase = () => {
      const card = document.querySelector('.career-summary-card');
      if (!card) return;
      const phase = card.getAttribute('data-phase');
      const counts = Array.from(card.querySelectorAll('.career-summary-card__count'));
      const entry = {
        phase,
        busy: card.getAttribute('aria-busy'),
        hasCounts: counts.length > 0,
        hasZero: counts.some((cell) => cell.textContent === '0'),
      };
      const last = window.__summaryPhases[window.__summaryPhases.length - 1];
      if (!last || last.phase !== entry.phase || last.hasCounts !== entry.hasCounts || last.hasZero !== entry.hasZero || last.busy !== entry.busy) {
        window.__summaryPhases.push(entry);
      }
    };
    const startObserver = () => {
      if (!document.documentElement) return;
      new MutationObserver(recordPhase).observe(document.documentElement, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-phase', 'data-state', 'aria-busy'],
      });
      recordPhase();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObserver, { once: true });
    else startObserver();
  });

  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const state = { pageErrors: [], consoleErrors: [], api: [], nonGetApi: 0, external: 0, dialogs: [] };
  page.on('pageerror', (error) => state.pageErrors.push(String(error?.message ?? error).slice(0, 300)));
  page.on('console', (message) => {
    if (message.type() === 'error') state.consoleErrors.push(message.text().slice(0, 300));
  });
  page.on('dialog', async (dialog) => {
    state.dialogs.push({ type: dialog.type(), message: dialog.message().slice(0, 120) });
    await dialog.accept().catch(() => undefined);
  });

  await context.route('**/*', async (route) => {
    const request = route.request();
    const rawUrl = request.url();
    if (!/^https?:/i.test(rawUrl)) return route.continue();
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      state.external += 1;
      return route.abort();
    }
    const local = (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') && parsed.port === String(PORT);
    if (!local) {
      state.external += 1;
      return route.abort();
    }
    if (parsed.pathname.startsWith('/api/')) {
      // Vite serves real ES module imports under /api/_lib/ (e.g. htmlText.mjs);
      // they are module graph requests, not API calls. Allow GET imports only.
      if (parsed.pathname.startsWith('/api/_lib/') && request.method() === 'GET') {
        return route.continue();
      }
      state.api.push({ method: request.method(), path: parsed.pathname });
      if (request.method() !== 'GET') {
        state.nonGetApi += 1;
        return route.fulfill({
          status: 405,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'blocked in browser acceptance' }),
        });
      }
      return route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'not mocked in browser acceptance' }),
      });
    }
    return route.continue();
  });

  return { context, page, state };
}

function changesDoc(id, operations) {
  return {
    format: 'mays.application-exchange',
    schemaVersion: 1,
    kind: 'changes',
    documentId: id,
    generatedAt: '2026-12-08T11:00:00Z',
    language: 'de',
    producer: { kind: 'human' },
    exportScope: 'changes_only',
    snapshot: [],
    operations,
    extensions: {},
  };
}

function createOp(operationId, jobId, title) {
  return {
    operationId,
    op: 'create',
    input: {
      job: {
        jobId,
        title,
        companyName: 'Synthetic Acceptance GmbH',
        location: ['Berlin'],
        source: ['manual'],
        jobOrigin: 'manual',
      },
    },
  };
}

function unknownUpdateOp(operationId, targetId, marker = 'A04 unknown target') {
  return {
    operationId,
    op: 'update',
    target: { storage: 'session', id: targetId },
    expectedVersion: 1,
    changes: { notes: marker },
  };
}

async function settle(page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
}

async function gotoHarness(page, { mode, lang, apps }) {
  const query = new URLSearchParams({ mode, lang });
  if (apps !== undefined) query.set('apps', String(apps));
  await page.goto(`${HARNESS}?${query.toString()}`, { waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(window.__jmHarness && window.__jmHarness.ready === true), null, {
    timeout: 20000,
  });
}

async function serializeDoc(page, doc) {
  return page.evaluate((d) => window.__jmHarness.serialize(d), doc);
}

async function openWorkspaceImport(page) {
  const panel = page.locator('#mocef-workspace-panel');
  if (!(await panel.isVisible().catch(() => false))) {
    await page.locator('button[aria-controls="mocef-workspace-panel"][aria-expanded="false"]').click();
    await panel.waitFor({ state: 'visible' });
  }
  await page.locator('#mocef-tab-import').click();
  await page.locator('#mocef-panel-import').waitFor({ state: 'visible' });
}

async function openWorkspaceExport(page) {
  const panel = page.locator('#mocef-workspace-panel');
  if (!(await panel.isVisible().catch(() => false))) {
    await page.locator('button[aria-controls="mocef-workspace-panel"][aria-expanded="false"]').click();
    await panel.waitFor({ state: 'visible' });
  }
  await page.locator('#mocef-tab-export').click();
  await page.locator('#mocef-panel-export').waitFor({ state: 'visible' });
}

async function ensureRawOpen(page) {
  const details = page.locator('#mocef-panel-import details.mocef-import__raw');
  const isOpen = await details.evaluate((el) => el.open);
  if (!isOpen) await details.locator(':scope > summary').click();
  await page.locator('#mocef-panel-import .mocef-import__raw-body textarea').waitFor({ state: 'visible' });
}

async function clickPreview(page) {
  await page.locator('#mocef-panel-import > button.letter-btn').click();
}

async function pasteAndPreview(page, markdown) {
  await ensureRawOpen(page);
  await page.locator('#mocef-panel-import .mocef-import__raw-body textarea').fill(markdown);
  await clickPreview(page);
}

async function waitOutcome(page, kind) {
  if (kind === 'preview') await page.locator('.mocef-preview').waitFor({ state: 'visible' });
  else if (kind === 'error') await page.locator('#mocef-panel-import .mocef-error').waitFor({ state: 'visible' });
  else if (kind === 'portfolio') await page.locator('.mocef-portfolio').waitFor({ state: 'visible' });
  else if (kind === 'report') await page.locator('.mocef-conflict-report').waitFor({ state: 'visible' });
  else {
    await page
      .locator('.mocef-preview, .mocef-portfolio, .mocef-conflict-report, #mocef-panel-import .mocef-error')
      .first()
      .waitFor({ state: 'visible' });
  }
}

async function measureOverflow(page) {
  return page.evaluate(() => ({
    docOverflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    bodyOverflow: Math.max(0, document.body.scrollWidth - document.body.clientWidth),
    innerWidth: window.innerWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
}

async function assertNoOverflow(page, check, label) {
  const overflow = await measureOverflow(page);
  check(`${label}: no horizontal overflow`, overflow.docOverflow <= 0 && overflow.bodyOverflow <= 0, overflow);
  return overflow;
}

async function measureStickyLayout(page) {
  return page.evaluate(() => {
    const list = document.querySelector('.mocef-preview__list');
    const conflicts = document.querySelector('.mocef-conflicts__list');
    const listStyle = list ? getComputedStyle(list) : null;
    const conflictStyle = conflicts ? getComputedStyle(conflicts) : null;
    const item = document.querySelector('.mocef-preview__list > li');
    const bar = document.querySelector('.mocef-preview__actions');
    const actionsStyle = bar ? getComputedStyle(bar) : null;
    const barRect = bar ? bar.getBoundingClientRect() : null;
    const snapshot = (el, style) => {
      if (!el || !style) return null;
      return {
        overflowY: style.overflowY,
        maxHeight: style.maxHeight,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        scrollPaddingBottom: style.scrollPaddingBottom,
        scrollPaddingBottomPx: Number.parseFloat(style.scrollPaddingBottom),
        scrollPaddingTop: style.scrollPaddingTop,
        paddingBottom: style.paddingBottom,
        scrollbarWidth: style.scrollbarWidth,
        maskImage: style.maskImage,
        webkitMaskImage: style.webkitMaskImage,
      };
    };
    return {
      list: snapshot(list, listStyle),
      conflicts: snapshot(conflicts, conflictStyle),
      itemScrollMarginBottom: item ? getComputedStyle(item).scrollMarginBottom : null,
      itemScrollMarginBottomPx: item ? Number.parseFloat(getComputedStyle(item).scrollMarginBottom) : null,
      actionsPosition: actionsStyle?.position ?? null,
      actionsBottom: actionsStyle?.bottom ?? null,
      actionsZIndex: actionsStyle?.zIndex ?? null,
      stickyBarHeight: barRect ? barRect.height : null,
      stickyBarTop: barRect ? barRect.top : null,
      stickyBarBottom: barRect ? barRect.bottom : null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    };
  });
}

async function measureBlockedHint(page) {
  return page.evaluate(() => {
    const hintEl = document.querySelector('.mocef-preview__blocked-hint');
    const barEl = document.querySelector('.mocef-preview__actions');
    if (!hintEl || !barEl) {
      return { present: Boolean(hintEl), bar: Boolean(barEl), visible: false };
    }
    const rectOf = (r) => ({ top: r.top, left: r.left, bottom: r.bottom, right: r.right, width: r.width, height: r.height });
    const hintRect = hintEl.getBoundingClientRect();
    const barRect = barEl.getBoundingClientRect();
    const hintStyle = getComputedStyle(hintEl);
    const barStyle = getComputedStyle(barEl);
    const tolerance = 1;
    const visible =
      hintStyle.display !== 'none' &&
      hintStyle.visibility !== 'hidden' &&
      hintRect.width > 0 &&
      hintRect.height > 0;
    const barVisible =
      barStyle.display !== 'none' &&
      barStyle.visibility !== 'hidden' &&
      barRect.width > 0 &&
      barRect.height > 0 &&
      barRect.bottom > 0 &&
      barRect.top < window.innerHeight &&
      barRect.right > 0 &&
      barRect.left < window.innerWidth;
    const insideBar =
      hintRect.top >= barRect.top - tolerance &&
      hintRect.left >= barRect.left - tolerance &&
      hintRect.bottom <= barRect.bottom + tolerance &&
      hintRect.right <= barRect.right + tolerance;
    const inViewport =
      hintRect.top >= -tolerance &&
      hintRect.left >= -tolerance &&
      hintRect.bottom <= window.innerHeight + tolerance &&
      hintRect.right <= window.innerWidth + tolerance;
    return {
      present: true,
      visible,
      text: (hintEl.textContent ?? '').trim().slice(0, 140),
      hint: rectOf(hintRect),
      bar: rectOf(barRect),
      barVisible,
      insideBar,
      inViewport,
      tolerance,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    };
  });
}

async function assertBlockedHintContained(page, check, label, { requirePresent = false, checkViewport = true } = {}) {
  const metrics = await measureBlockedHint(page);
  if (requirePresent) {
    check(`${label}: blocked hint visible`, metrics.present === true && metrics.visible === true, metrics);
  }
  if (metrics.present && metrics.visible) {
    check(`${label}: blocked hint fully inside actions bar (tolerance 1px)`, metrics.insideBar === true, metrics);
    if (checkViewport && metrics.barVisible) {
      check(`${label}: blocked hint within viewport while bar visible`, metrics.inViewport === true, metrics);
    }
  }
  return metrics;
}

async function hitTest(page, selector, index = 0) {
  return page.evaluate(
    async ({ selector, index }) => {
      const list = Array.from(document.querySelectorAll(selector));
      const el = list[index];
      if (!el) return { found: false, selector, index, count: list.length };
      const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      await frame();
      const rect = el.getBoundingClientRect();
      const cx = Math.min(Math.max(rect.left + rect.width / 2, 1), window.innerWidth - 1);
      const cy = Math.min(Math.max(rect.top + rect.height / 2, 1), window.innerHeight - 1);
      const hit = document.elementFromPoint(cx, cy);
      const hitInTarget =
        hit === el || (hit && el.contains(hit)) || (hit && hit.closest && hit.closest('button') === el);
      const bar = document.querySelector('.mocef-preview__actions');
      const actionsPosition = bar ? getComputedStyle(bar).position : null;
      const actionsZIndex = bar ? getComputedStyle(bar).zIndex : null;
      const wsBar = document.querySelector('.mocef-workspace__bar');
      const rectOf = (r) => ({ top: r.top, left: r.left, bottom: r.bottom, right: r.right });
      const overlap = (r1, r2) =>
        Math.max(0, Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left)) *
        Math.max(0, Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top));
      const insideRect = (inner, outer, tolerance = 1) =>
        inner.top >= outer.top - tolerance &&
        inner.left >= outer.left - tolerance &&
        inner.bottom <= outer.bottom + tolerance &&
        inner.right <= outer.right + tolerance;
      const barRect = bar ? bar.getBoundingClientRect() : null;
      const wsRect = wsBar ? wsBar.getBoundingClientRect() : null;
      const scrollContainer = el.closest('.mocef-preview__list, .mocef-conflicts__list, .mocef-policy__list');
      const containerRect = scrollContainer ? scrollContainer.getBoundingClientRect() : null;
      const insideStickyBar = Boolean(bar && bar.contains(el));
      const barOverlap = barRect ? overlap(rect, barRect) : 0;
      const wsOverlap = wsRect ? overlap(rect, wsRect) : 0;
      const coversByBar = Boolean(bar && hit && bar.contains(hit) && !insideStickyBar);
      const coversByNav = Boolean(hit && hit.closest && hit.closest('nav') && !el.closest('nav'));
      const inViewport =
        rect.top >= -1 &&
        rect.left >= -1 &&
        rect.bottom <= window.innerHeight + 1 &&
        rect.right <= window.innerWidth + 1;
      const hitTag = hit
        ? `${hit.tagName.toLowerCase()}${typeof hit.className === 'string' && hit.className.trim() ? `.${hit.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''}`
        : null;

      el.focus({ preventScroll: false });
      await frame();
      const focusContainerRect = scrollContainer ? scrollContainer.getBoundingClientRect() : null;
      const rect2 = el.getBoundingClientRect();
      const cx2 = Math.min(Math.max(rect2.left + rect2.width / 2, 1), window.innerWidth - 1);
      const cy2 = Math.min(Math.max(rect2.top + rect2.height / 2, 1), window.innerHeight - 1);
      const hit2 = document.elementFromPoint(cx2, cy2);
      const hit2InTarget =
        hit2 === el || (hit2 && el.contains(hit2)) || (hit2 && hit2.closest && hit2.closest('button') === el);
      const focusBarOverlap = barRect ? overlap(rect2, barRect) : 0;
      const focusInViewport =
        rect2.top >= -1 &&
        rect2.left >= -1 &&
        rect2.bottom <= window.innerHeight + 1 &&
        rect2.right <= window.innerWidth + 1;
      const focusInListScrollport = focusContainerRect ? insideRect(rect2, focusContainerRect) : null;
      const focusClippedByList = focusContainerRect ? !focusInListScrollport : false;
      const focusCx = rect2.left + rect2.width / 2;
      const focusCy = rect2.top + rect2.height / 2;
      const focusCenterInListScrollport = focusContainerRect
        ? focusCx >= focusContainerRect.left - 1 &&
          focusCx <= focusContainerRect.right + 1 &&
          focusCy >= focusContainerRect.top - 1 &&
          focusCy <= focusContainerRect.bottom + 1
        : null;
      const focusVisibleOverlapArea = focusContainerRect ? overlap(rect2, focusContainerRect) : null;
      const focusable = Boolean(
        (el.matches && el.matches('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')) ||
          (el.closest && el.closest('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')),
      );
      const targetKind = insideStickyBar ? 'sticky-bar-control' : 'content';
      return {
        found: true,
        selector,
        index,
        count: list.length,
        targetKind,
        insideStickyBar,
        barContainsTarget: insideStickyBar,
        actionsPosition,
        actionsZIndex,
        rect: rectOf(rect),
        viewport: { width: window.innerWidth, height: window.innerHeight },
        hitTag,
        hitInTarget,
        coversByBar,
        coversByNav,
        inViewport,
        barOverlap,
        wsOverlap,
        barRect: barRect ? rectOf(barRect) : null,
        barHeight: barRect ? barRect.height : null,
        scrollContainer: scrollContainer ? scrollContainer.className : null,
        containerRect: containerRect ? rectOf(containerRect) : null,
        focus: {
          rect: rectOf(rect2),
          hitTag: hit2 ? hit2.tagName.toLowerCase() : null,
          hitInTarget: hit2InTarget,
          barOverlap: focusBarOverlap,
          inViewport: focusInViewport,
          inListScrollport: focusInListScrollport,
          clippedByList: focusClippedByList,
          centerInListScrollport: focusCenterInListScrollport,
          visibleOverlapArea: focusVisibleOverlapArea,
          containerRect: focusContainerRect ? rectOf(focusContainerRect) : null,
          containerScrollTop: scrollContainer ? scrollContainer.scrollTop : null,
          focusable,
        },
      };
    },
    { selector, index },
  );
}

function assertHit(metrics, check, label) {
  check(`${label}: target exists`, metrics.found, { count: metrics.count, selector: metrics.selector });
  if (!metrics.found) return;
  const insideBar = metrics.insideStickyBar === true;
  const viewportWidth = metrics.viewport?.width ?? 0;
  const isMobile = viewportWidth <= 700;
  check(`${label}: target kind recorded`, metrics.targetKind === (insideBar ? 'sticky-bar-control' : 'content'), {
    targetKind: metrics.targetKind,
    insideStickyBar: metrics.insideStickyBar,
  });
  check(`${label}: target inside viewport after scroll`, Boolean(metrics.inViewport), metrics.rect);
  check(`${label}: not covered by workspace bar/nav`, metrics.wsOverlap === 0 && !metrics.coversByNav, {
    wsOverlap: metrics.wsOverlap,
    coversByNav: metrics.coversByNav,
  });
  if (metrics.actionsPosition !== null && metrics.actionsPosition !== undefined) {
    check(
      `${label}: ${isMobile ? 'mobile action bar is static (non-overlaying)' : 'desktop action bar is sticky'}`,
      metrics.actionsPosition === (isMobile ? 'static' : 'sticky'),
      { actionsPosition: metrics.actionsPosition, actionsZIndex: metrics.actionsZIndex, viewportWidth },
    );
  }
  if (insideBar) {
    // Targets that live inside the action bar are expected to overlap the bar;
    // assert they are hit-testable, focusable and inside the bar instead of
    // making a misleading "clear of action bar" overlap claim.
    check(`${label}: bar control hitInTarget=true`, metrics.hitInTarget === true, metrics.hitTag);
    check(`${label}: bar control lives inside preview actions bar`, metrics.barContainsTarget === true && metrics.insideStickyBar === true, {
      barContainsTarget: metrics.barContainsTarget,
      insideStickyBar: metrics.insideStickyBar,
    });
    check(`${label}: bar control focused hitInTarget=true`, metrics.focus.hitInTarget === true, metrics.focus);
    check(`${label}: bar control focused inside viewport`, metrics.focus.inViewport !== false, metrics.focus);
    return;
  }
  check(`${label}: non-bar target coversByBar=false`, metrics.coversByBar === false, {
    coversByBar: metrics.coversByBar,
    hitTag: metrics.hitTag,
  });
  check(`${label}: non-bar target hitInTarget=true`, metrics.hitInTarget === true, metrics.hitTag);
  check(`${label}: non-bar target clear of action bar (barOverlap=0)`, metrics.barOverlap === 0, {
    barOverlap: metrics.barOverlap,
    insideStickyBar: metrics.insideStickyBar,
    targetKind: metrics.targetKind,
  });
  check(`${label}: non-bar focused target hitInTarget=true and clear of action bar`, metrics.focus.hitInTarget === true && metrics.focus.barOverlap === 0, metrics.focus);
  if (metrics.focus.inViewport !== undefined) {
    check(`${label}: non-bar focused target inside viewport`, metrics.focus.inViewport === true, metrics.focus);
  }
  if (metrics.scrollContainer) {
    const focusable = metrics.focus.focusable === true;
    const focusBoundsOk = focusable
      ? metrics.focus.inListScrollport === true && metrics.focus.clippedByList === false
      : metrics.focus.centerInListScrollport === true && (metrics.focus.visibleOverlapArea ?? 0) > 0;
    check(
      `${label}: ${focusable ? 'focused control' : 'card target'} remains inside list scrollport (hit-testable, no clipping)`,
      focusBoundsOk,
      { scrollContainer: metrics.scrollContainer, containerRect: metrics.containerRect, focus: metrics.focus },
    );
  }
}

async function readLastDownload(page) {
  const dl = await page.evaluate(() => window.__downloads[window.__downloads.length - 1] ?? null);
  if (!dl) return null;
  const markdown = await page.evaluate(async (href) => {
    const blob = window.__blobs.get(href);
    return blob ? await blob.text() : null;
  }, dl.href);
  return { ...dl, markdown };
}

async function waitForDownloadCount(page, minimum) {
  await page.waitForFunction((min) => (window.__downloads ?? []).length >= min, minimum, { timeout: 15000 });
}

async function focusVisibleProbe(page, targetSelector) {
  await page.locator('#mocef-panel-import > button.letter-btn').focus();
  for (let index = 0; index < 50; index += 1) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate((selector) => {
      const active = document.activeElement;
      if (!active) return null;
      const style = getComputedStyle(active);
      const matches = Boolean(active.matches && active.matches(selector));
      const base = {
        matches,
        tag: active.tagName.toLowerCase(),
        cls: typeof active.className === 'string' ? active.className : '',
        text: (active.textContent ?? '').trim().slice(0, 48),
        focusVisible: Boolean(active.matches && active.matches(':focus-visible')),
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineColor: style.outlineColor,
      };
      if (!matches) return base;
      const rect = active.getBoundingClientRect();
      const cx = Math.min(Math.max(rect.left + rect.width / 2, 1), window.innerWidth - 1);
      const cy = Math.min(Math.max(rect.top + rect.height / 2, 1), window.innerHeight - 1);
      const hit = document.elementFromPoint(cx, cy);
      const hitInTarget =
        hit === active ||
        (hit && active.contains(hit)) ||
        (hit && hit.closest && hit.closest('button') === active);
      const bar = document.querySelector('.mocef-preview__actions');
      const actionsPosition = bar ? getComputedStyle(bar).position : null;
      const insideBar = Boolean(bar && bar.contains(active));
      const barRect = bar ? bar.getBoundingClientRect() : null;
      const overlap = (r1, r2) =>
        r2
          ? Math.max(0, Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left)) *
            Math.max(0, Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top))
          : 0;
      const container = active.closest('.mocef-preview__list, .mocef-conflicts__list, .mocef-policy__list');
      const containerRect = container ? container.getBoundingClientRect() : null;
      const inListScrollport = containerRect
        ? rect.top >= containerRect.top - 1 &&
          rect.left >= containerRect.left - 1 &&
          rect.bottom <= containerRect.bottom + 1 &&
          rect.right <= containerRect.right + 1
        : null;
      const focusStyle = getComputedStyle(active);
      return {
        ...base,
        rect: { top: rect.top, left: rect.left, bottom: rect.bottom, right: rect.right },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        hitTag: hit ? hit.tagName.toLowerCase() : null,
        hitInTarget,
        actionsPosition,
        insideBar,
        barOverlap: insideBar ? 0 : overlap(rect, barRect),
        scrollContainer: container ? container.className : null,
        containerRect: containerRect
          ? { top: containerRect.top, left: containerRect.left, bottom: containerRect.bottom, right: containerRect.right }
          : null,
        containerScrollTop: container ? container.scrollTop : null,
        scrollPaddingBottom: container ? getComputedStyle(container).scrollPaddingBottom : null,
        scrollMarginBottom: focusStyle.scrollMarginBottom,
        inListScrollport,
        inViewport:
          rect.top >= -1 &&
          rect.left >= -1 &&
          rect.bottom <= window.innerHeight + 1 &&
          rect.right <= window.innerWidth + 1,
      };
    }, targetSelector);
    if (info?.matches) return info;
  }
  return null;
}

async function readingOrder(page) {
  return page.evaluate(() => {
    const selectors = [
      '.mocef-preview__overview',
      '.mocef-policy, .mocef-conflicts',
      '.mocef-preview__list',
      '.mocef-preview__actions',
    ];
    const nodes = selectors.map((selector) => document.querySelector(selector)).filter(Boolean);
    let ordered = true;
    for (let index = 1; index < nodes.length; index += 1) {
      if (!(nodes[index - 1].compareDocumentPosition(nodes[index]) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        ordered = false;
      }
    }
    return { ordered, count: nodes.length, classes: nodes.map((node) => node.className) };
  });
}

/* ------------------------------------------------------------------ */
/* A01 — remote valid changes: policy blocks, not conflicts            */
/* ------------------------------------------------------------------ */
async function runA01({ page, check, extra, lang, width, height }) {
  const copy = COPY[lang];
  await gotoHarness(page, { mode: 'remote', lang });
  const apps = await page.evaluate(() => window.__jmHarness.apps);
  check('A01 remote harness exposes synthetic app', apps.length === 1, apps.length);
  await openWorkspaceImport(page);
  await settle(page);
  const md = await serializeDoc(
    page,
    changesDoc('a01-remote-2-creates', [
      createOp('a01-create-1', 'a01-job-1', 'Synthetic Remote Create One'),
      createOp('a01-create-2', 'a01-job-2', 'Synthetic Remote Create Two'),
    ]),
  );
  await pasteAndPreview(page, md);
  await waitOutcome(page, 'preview');
  await settle(page);

  const hintMetrics = await assertBlockedHintContained(page, check, `A01 ${width}x${height}-${lang}`, { requirePresent: true });
  extra.notes.push(`A01 blocked-hint containment=${JSON.stringify(hintMetrics)}`);

  const countsText = await page.locator('.mocef-preview__counts').innerText();
  for (const [name, expected] of [
    ['2 recognized operations', copy.counts.recognized2],
    ['0 effective operations', copy.counts.effective0],
    ['2 policy-blocked operations', copy.counts.policy2],
    ['0 conflicting/invalid operations', copy.counts.conflict0],
    ['0 applied operations', copy.counts.applied0],
  ]) {
    check(`A01 counts: ${name}`, countsText.includes(expected), countsText);
  }
  const validLine = page.locator('.mocef-preview__remote-valid');
  const validText = await validLine.innerText().catch(() => '');
  check('A01 valid-file statement present as status', (await validLine.getAttribute('role')) === 'status' && /gültig|valid/i.test(validText), validText);
  check('A01 overview labels import blocked', /Import blockiert|Import blocked/.test(await page.locator('.mocef-preview__overview').innerText()));

  const policy = page.getByRole('region', { name: copy.policyRegion });
  check('A01 policy region visible', await policy.isVisible());
  const policyRows = policy.locator('.mocef-policy__list > li');
  check('A01 2 policy rows', (await policyRows.count()) === 2, await policyRows.count());
  for (let index = 0; index < 2; index += 1) {
    const row = policyRows.nth(index);
    const rowText = await row.innerText();
    check(`A01 policy row ${index}: cause`, /Ursache:|Cause:/.test(rowText), rowText.slice(0, 120));
    check(`A01 policy row ${index}: next action`, /Nächster Schritt:|Next step:/.test(rowText), rowText.slice(0, 120));
    check(`A01 policy row ${index}: planned action`, /Geplante Aktion:|Planned action:/.test(rowText));
    check(`A01 policy row ${index}: not compared`, /Nicht verglichen|Not compared/.test(rowText));
    check(`A01 policy row ${index}: report button present`, (await row.locator('.mocef-conflicts__download').count()) === 1);
  }
  check('A01 no real conflict section rendered', (await page.locator('.mocef-conflicts').count()) === 0);
  check('A01 no conflicts region', (await page.getByRole('region', { name: copy.conflictRegion }).count()) === 0);
  check('A01 only-policy hint present', /RIS-Richtlinie|RIS policy/.test(await page.locator('.mocef-preview').innerText()));

  const apply = page.locator('.mocef-preview__actions .letter-btn');
  check('A01 apply disabled before confirmation', !(await apply.isEnabled()));
  // Evidence screenshots: policy blocks, valid-file status, counts and
  // disabled Apply in the same viewport state (at least 1440/390/320 DE; EN
  // included at the same widths).
  if ([1440, 390, 320].includes(width)) {
    await page.locator('.mocef-preview').evaluate((el) => el.scrollIntoView({ block: 'start', inline: 'nearest' }));
    await settle(page);
    const shotVisibility = await page.evaluate(() => {
      const rect = (selector) => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          visible: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth,
          top: Math.round(r.top),
          bottom: Math.round(r.bottom),
          height: Math.round(r.height),
        };
      };
      const applyEl = document.querySelector('.mocef-preview__actions .letter-btn');
      const barEl = document.querySelector('.mocef-preview__actions');
      const actionsStyle = barEl ? getComputedStyle(barEl) : null;
      return {
        viewport: { width: window.innerWidth, height: window.innerHeight },
        counts: rect('.mocef-preview__counts'),
        valid: rect('.mocef-preview__remote-valid'),
        policy: rect('.mocef-policy'),
        policyFirstRow: rect('.mocef-policy__list > li'),
        apply: rect('.mocef-preview__actions .letter-btn'),
        applyDisabled: Boolean(applyEl && applyEl.disabled),
        stickyBar: rect('.mocef-preview__actions'),
        actionsPosition: actionsStyle?.position ?? null,
        actionsBottom: actionsStyle?.bottom ?? null,
        actionsZIndex: actionsStyle?.zIndex ?? null,
      };
    });
    extra.notes.push(`A01 screenshot ${width}x${height}-${lang} visibility=${JSON.stringify(shotVisibility)}`);
    const isMobileShot = width <= 700;
    if (isMobileShot) {
      // Mobile <=700: the action bar is static and in normal flow after the
      // policy section, so disabled Apply may sit below the fold while counts,
      // valid status and policy blocks are visible. Assert the static
      // non-overlaying layout and in-flow order instead of sticky visibility.
      check(
        `A01 screenshot state: Apply disabled in static non-overlaying in-flow bar (${width})`,
        shotVisibility.applyDisabled === true &&
          shotVisibility.actionsPosition === 'static' &&
          shotVisibility.actionsBottom === 'auto' &&
          shotVisibility.actionsZIndex === 'auto' &&
          Boolean(shotVisibility.apply) &&
          shotVisibility.apply.height > 0 &&
          Boolean(shotVisibility.policy) &&
          shotVisibility.apply.top >= shotVisibility.policy.bottom - 1,
        shotVisibility,
      );
    } else {
      check(
        `A01 screenshot state: Apply disabled and visible (${width})`,
        shotVisibility.applyDisabled === true && shotVisibility.apply?.visible === true && shotVisibility.actionsPosition === 'sticky',
        shotVisibility,
      );
    }
    check(`A01 screenshot state: counts + valid status + policy visible (${width})`, Boolean(shotVisibility.counts?.visible && shotVisibility.valid?.visible && shotVisibility.policy?.visible), shotVisibility);
    const name = `A01-remote-policy-${width}-${lang}.png`;
    const file = join(extra.evidenceDir, name);
    await page.screenshot({ path: file, fullPage: false });
    extra.screenshots.push({
      name,
      path: file,
      width,
      height,
      lang,
      pathId: 'A01',
      state: 'remote valid file: policy blocks, counts, disabled Apply',
    });
  }
  const confirm = page.locator('.mocef-confirm input[type=checkbox]');
  if (await confirm.count()) await confirm.check();
  check('A01 apply disabled after confirmation', !(await apply.isEnabled()));
  check('A01 workflow button not offered in remote mode', (await page.getByRole('button', { name: /Workflow öffnen|Open controlled workflow/i }).count()) === 0);

  const hit = await hitTest(page, '.mocef-policy__list .mocef-conflicts__download', 0);
  extra.hitMetrics.push({ label: 'A01-policy-first-download', ...hit });
  assertHit(hit, check, 'A01 policy first download button');

  extra.overflow = await assertNoOverflow(page, check, 'A01');

  // Remote unchanged no-op: nothing to write, so it must stay "unchanged"
  // (not policy-blocked, not a conflict, no policy count/region).
  const unchangedMd = await serializeDoc(
    page,
    changesDoc('a01-remote-unchanged', [
      {
        operationId: 'a01-unchanged-op',
        op: 'update',
        target: { storage: 'ris', id: 'synthetic-app-01' },
        expectedVersion: 1,
        changes: {},
      },
    ]),
  );
  await pasteAndPreview(page, unchangedMd);
  await waitOutcome(page, 'preview');
  await settle(page);
  const unchangedReadiness = await page.locator('.mocef-preview__readiness').innerText();
  check('A01 remote unchanged: readiness stays unchanged', /Unverändert|Unchanged/.test(unchangedReadiness) && !/Blockiert|Blocked/.test(unchangedReadiness), unchangedReadiness);
  const unchangedCountText = await page.locator('.mocef-preview__counts').innerText();
  for (const [name, expected] of [
    ['recognized', copy.unchangedCounts.recognized],
    ['effective', copy.unchangedCounts.effective],
    ['policy-blocked', copy.unchangedCounts.policy],
    ['conflict/invalid', copy.unchangedCounts.conflict],
    ['applied', copy.unchangedCounts.applied],
  ]) {
    check(`A01 remote unchanged counts: ${name}`, unchangedCountText.includes(expected), unchangedCountText);
  }
  check('A01 remote unchanged: no policy section/region', (await page.locator('.mocef-policy').count()) === 0 && (await page.getByRole('region', { name: copy.policyRegion }).count()) === 0);
  check('A01 remote unchanged: not real conflict', (await page.locator('.mocef-conflicts').count()) === 0);
  check('A01 remote unchanged: no only-policy hint or valid-blocked hint', (await page.locator('.mocef-preview__only-policy').count()) === 0 && (await page.locator('.mocef-preview__remote-valid').count()) === 0);
  check('A01 remote unchanged: Apply stays disabled', !(await apply.isEnabled()));
  extra.overflow = await assertNoOverflow(page, check, 'A01-unchanged');
}

/* ------------------------------------------------------------------ */
/* A03 — template, portfolio read-only, conflict report, invalid       */
/* ------------------------------------------------------------------ */
async function runA03({ page, check, extra, lang }) {
  const copy = COPY[lang];
  await gotoHarness(page, { mode: 'workspace', lang });
  await openWorkspaceImport(page);
  await settle(page);

  // Help information (no roadmap claims; RIS note visible)
  const helpButton = page.getByRole('button', { name: lang === 'de' ? 'Hey, guck mal!' : 'Hey, take a look!' });
  await helpButton.click();
  const helpDialog = page.locator('.mocef-help-dialog');
  await helpDialog.waitFor({ state: 'visible' });
  const helpText = await helpDialog.innerText();
  check('A03 help dialog opens with current-product copy', copy.helpTitle.test(helpText));
  check('A03 help mentions no automatic AI call', /keine KI automatisch|no automatic AI call/i.test(helpText), helpText.slice(0, 200));
  check('A03 help includes RIS policy note', /RIS-Massenimport bleibt blockiert|RIS mass import stays blocked/i.test(helpText));
  check('A03 help has no stale roadmap versions', !/2\.13\.0|2\.14\.0|2\.16\.0/.test(helpText));
  await page.getByRole('button', { name: copy.helpClose }).click();
  await helpDialog.waitFor({ state: 'hidden' });

  // Template export -> import shows template hint, no preview/apply
  await openWorkspaceExport(page);
  const downloadsBeforeTemplate = await page.evaluate(() => window.__downloads.length);
  await page.getByRole('button', { name: lang === 'de' ? 'KI-Vorlage herunterladen' : 'Download AI template' }).click();
  await waitForDownloadCount(page, downloadsBeforeTemplate + 1);
  const templateDownload = await readLastDownload(page);
  check('A03 template download captured', Boolean(templateDownload?.markdown?.includes('mays.application-exchange')), templateDownload?.name);
  await openWorkspaceImport(page);
  await pasteAndPreview(page, templateDownload.markdown);
  await waitOutcome(page, 'error');
  await page.waitForFunction(
    (pattern) => {
      const el = document.querySelector('#mocef-panel-import .mocef-error');
      return Boolean(el && new RegExp(pattern).test(el.textContent ?? ''));
    },
    copy.templateError.source,
  );
  const templateError = await page.locator('#mocef-panel-import .mocef-error').innerText();
  check('A03 template hint alert shown', copy.templateError.test(templateError), templateError.slice(0, 160));
  check('A03 template import has no preview/apply', (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0);
  await assertNoOverflow(page, check, 'A03-template');

  // Portfolio export -> reimport read-only comparison, no apply
  await openWorkspaceExport(page);
  const downloadsBeforePortfolio = await page.evaluate(() => window.__downloads.length);
  await page
    .getByRole('button', { name: lang === 'de' ? 'Vollständigen berechtigten Bestand exportieren' : 'Export complete authorized portfolio' })
    .click();
  await waitForDownloadCount(page, downloadsBeforePortfolio + 1);
  await page.locator('.mocef-export-status__reimport').first().click();
  await waitOutcome(page, 'portfolio');
  await settle(page);
  const portfolio = page.getByRole('region', { name: copy.portfolioRegion });
  check('A03 portfolio comparison read-only region', await portfolio.isVisible());
  const portfolioText = await portfolio.innerText();
  check('A03 portfolio unchanged status', /Unveränderter MOCEF-Export|Unchanged MOCEF export/i.test(portfolioText), portfolioText.slice(0, 200));
  check('A03 portfolio read-only note', /schreibgeschützt|read-only/i.test(portfolioText));
  check('A03 portfolio has no changes preview/apply', (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0);
  await assertNoOverflow(page, check, 'A03-portfolio');

  // Conflict preview: explanations, report download (no PII), no apply
  await openWorkspaceImport(page);
  const conflictDoc = changesDoc('a03-session-conflicts', [
    {
      operationId: 'a03-version-op',
      op: 'update',
      target: { storage: 'session', id: 'synthetic-app-01' },
      expectedVersion: 999,
      changes: { notes: 'A03_MUST_NOT_OVERWRITE' },
    },
    createOp('a03-duplicate-op', 'synthetic-job-01', 'A03 Duplicate Job'),
    unknownUpdateOp('a03-unknown-op', 'a03-missing-target', 'A03 unknown'),
  ]);
  await pasteAndPreview(page, await serializeDoc(page, conflictDoc));
  await waitOutcome(page, 'preview');
  await page.locator('.mocef-conflicts').waitFor({ state: 'visible' });
  await settle(page);
  const conflicts = page.getByRole('region', { name: copy.conflictRegion });
  check('A03 conflict region visible', await conflicts.isVisible());
  const conflictRows = conflicts.locator('.mocef-conflicts__item');
  check('A03 3 conflict rows', (await conflictRows.count()) === 3, await conflictRows.count());
  const conflictsText = await conflicts.innerText();
  check('A03 conflict explanation guidance', /Aktualisiere|re-export|exportiere|compare/i.test(conflictsText));
  check('A03 conflict cause/next explanation present', /Öffne|Prüfe|Check|Open/i.test(conflictsText));
  check('A03 version conflict expected/current meta', /Erwartete Version|Expected version/i.test(conflictsText) && /Aktuelle Version|Current version/i.test(conflictsText));
  check('A03 no policy section mixed into conflict', (await page.locator('.mocef-policy').count()) === 0);
  check('A03 normal item list absent when only conflicts', (await page.locator('.mocef-preview__list').count()) === 0);
  const apply = page.locator('.mocef-preview__actions .letter-btn');
  check('A03 apply disabled on conflicts', !(await apply.isEnabled()));
  const confirm = page.locator('.mocef-confirm input[type=checkbox]');
  if (await confirm.count()) await confirm.check();
  check('A03 apply stays disabled after confirm on conflicts', !(await apply.isEnabled()));
  await assertNoOverflow(page, check, 'A03-conflicts');

  const hit = await hitTest(page, '.mocef-conflicts__download', 0);
  extra.hitMetrics.push({ label: 'A03-first-conflict-download', ...hit });
  assertHit(hit, check, 'A03 first conflict download button');

  const downloadsBeforeReport = await page.evaluate(() => window.__downloads.length);
  await page.locator('.mocef-conflicts__download').first().click();
  await waitForDownloadCount(page, downloadsBeforeReport + 1);
  const report = await readLastDownload(page);
  check('A03 conflict report downloaded', Boolean(report?.markdown));
  const reportMd = report?.markdown ?? '';
  check('A03 report is MOCEF conflict kind', /"kind":\s*"conflict"/.test(reportMd) && /"exportScope":\s*"conflict_report"/.test(reportMd));
  check('A03 report contains no notes/PII', !reportMd.includes('SYNTHETIC_SECRET_NOTE') && !reportMd.includes('sentinel-01@example.invalid') && !reportMd.includes('A03_MUST_NOT_OVERWRITE'));
  await page.waitForFunction(
    (expected) => (document.querySelector('.mocef-ok')?.textContent ?? '').includes(expected),
    copy.conflictDownloadDone,
  );
  check('A03 conflict download message shown', true);

  // Read-only conflict report import -> diagnosis, no apply
  await pasteAndPreview(page, reportMd);
  await waitOutcome(page, 'report');
  await settle(page);
  const readOnly = page.locator('.mocef-conflict-report');
  check('A03 conflict report read-only section', await readOnly.isVisible());
  const readOnlyText = await readOnly.innerText();
  check('A03 conflict report read-only hint', /schreibgeschützter Konfliktbericht|read-only conflict report/i.test(readOnlyText), readOnlyText.slice(0, 160));
  check('A03 conflict report diagnosis', /Diagnose:|Diagnosis:/.test(readOnlyText));
  check('A03 conflict report no-apply note', /nur informativ|informational only/i.test(readOnlyText));
  check('A03 conflict report import has no preview/apply', (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0);
  await assertNoOverflow(page, check, 'A03-conflict-report');

  // Crafted conflict report with an unknown free-text safeReason: fail closed
  // to the generic unknown diagnosis and never echo the raw reason into the UI.
  const craftedSentinel = 'SYNTHETIC_SECRET_SENTINEL_FREE_TEXT';
  const craftedReport = {
    format: 'mays.application-exchange',
    schemaVersion: 1,
    kind: 'conflict',
    documentId: 'a03-crafted-unknown-report',
    generatedAt: '2026-12-08T11:00:00Z',
    language: 'de',
    producer: { kind: 'human' },
    exportScope: 'conflict_report',
    snapshot: [],
    operations: [],
    conflict: {
      target: { storage: 'session', id: 'synthetic-app-01' },
      expectedVersion: 1,
      actualVersion: 1,
      operationId: 'a03-crafted-unknown-op',
      safeReason: `Import blocked (${craftedSentinel} crafted free text)`,
    },
    extensions: {},
  };
  await pasteAndPreview(page, await serializeDoc(page, craftedReport));
  await waitOutcome(page, 'report');
  await page.waitForFunction(() => (document.querySelector('.mocef-conflict-report')?.textContent ?? '').includes('a03-crafted-unknown-op'));
  await settle(page);
  const craftedRegion = page.locator('.mocef-conflict-report');
  const craftedText = await craftedRegion.innerText();
  const craftedDiagnosis = await craftedRegion.locator('.mocef-conflict-report__diagnosis').innerText();
  const craftedRendered = await page.evaluate(() => {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('textarea').forEach((node) => node.remove());
    return clone.textContent ?? '';
  });
  check('A03 crafted unknown safeReason not echoed in report region', !craftedText.includes(craftedSentinel) && !craftedText.includes('SYNTHETIC_SECRET_SENTINEL'), craftedText.slice(0, 240));
  check('A03 crafted unknown safeReason not echoed outside raw input', !craftedRendered.includes(craftedSentinel) && !craftedRendered.includes('SYNTHETIC_SECRET_SENTINEL'));
  check('A03 crafted unknown safeReason fails closed to unknown diagnosis', /Unbekannter Konfliktgrund|Unknown conflict reason/i.test(craftedDiagnosis), craftedDiagnosis.slice(0, 200));
  check('A03 crafted unknown safeReason hides raw Reason line', (await craftedRegion.locator('p').filter({ hasText: /^(Grund|Reason):/ }).count()) === 0);
  check('A03 crafted report stays read-only without preview/apply', (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0);
  check('A03 crafted report sentinel retained only in raw textarea', (await page.locator('#mocef-panel-import .mocef-import__raw-body textarea').inputValue()).includes(craftedSentinel));
  await assertNoOverflow(page, check, 'A03-crafted-report');

  // Invalid document alert, no preview/apply
  await pasteAndPreview(page, '# Keine MOCEF-Datei\n\nNur synthetischer Freitext ohne Maschinenblock.\n');
  await waitOutcome(page, 'error');
  await page.waitForFunction(
    (pattern) => {
      const el = document.querySelector('#mocef-panel-import .mocef-error');
      return Boolean(el && new RegExp(pattern).test(el.textContent ?? ''));
    },
    copy.invalidError.source,
  );
  const invalidError = page.locator('#mocef-panel-import .mocef-error');
  check('A03 invalid alert role=alert', (await invalidError.getAttribute('role')) === 'alert');
  const invalidText = await invalidError.innerText();
  check('A03 invalid alert message', invalidText.trim().length > 5 && copy.invalidError.test(invalidText), invalidText.slice(0, 160));
  check('A03 invalid import has no preview/apply/report', (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0 && (await page.locator('.mocef-conflict-report').count()) === 0);
  await assertNoOverflow(page, check, 'A03-invalid');
  void extra;
}

/* ------------------------------------------------------------------ */
/* A04 — volume/sticky/hit/focus/overflow + 101 rejected               */
/* ------------------------------------------------------------------ */
function buildA04Ops(count) {
  if (count === 1) return [createOp('a04-op-001', 'a04-job-001', 'A04 Synthetic Created 001')];
  if (count === 2) {
    return [
      createOp('a04-op-001', 'a04-job-001', 'A04 Synthetic Created 001'),
      createOp('a04-op-002', 'a04-job-002', 'A04 Synthetic Created 002'),
    ];
  }
  const conflictCount = count === 31 ? 3 : 5;
  const createCount = count - conflictCount;
  const ops = [];
  for (let index = 1; index <= createCount; index += 1) {
    ops.push(createOp(`a04-op-${String(index).padStart(3, '0')}`, `a04-job-${String(index).padStart(3, '0')}`, `A04 Synthetic Created ${String(index).padStart(3, '0')}`));
  }
  for (let index = 1; index <= conflictCount; index += 1) {
    ops.push(unknownUpdateOp(`a04-conflict-${index}`, `a04-missing-${index}`, `A04 unknown target ${index}`));
  }
  return ops;
}

async function runA04Main({ page, check, extra, lang, width }) {
  await gotoHarness(page, { mode: 'workspace', lang });
  await openWorkspaceImport(page);
  await settle(page);
  const subResults = [];
  for (const count of [1, 2, 31, 100]) {
    const doc = changesDoc(`a04-ops-${count}`, buildA04Ops(count));
    const md = await serializeDoc(page, doc);
    await pasteAndPreview(page, md);
    await waitOutcome(page, 'preview');
    await page.waitForFunction(
      (expected) => {
        const normal = document.querySelectorAll('.mocef-preview__list > li').length;
        const conflicts = document.querySelectorAll('.mocef-conflicts__item').length;
        return normal + conflicts === expected;
      },
      count,
      { timeout: 15000 },
    );
    await settle(page);

    const hintMetrics = await assertBlockedHintContained(page, check, `A04 ops=${count}`, { checkViewport: false });
    extra.notes.push(`A04 ops=${count} blocked-hint containment=${JSON.stringify(hintMetrics)}`);

    const expectedConflicts = count === 31 ? 3 : count === 100 ? 5 : 0;
    const expectedNormal = count - expectedConflicts;
    const normalCount = await page.locator('.mocef-preview__list > li').count();
    const conflictCount = await page.locator('.mocef-conflicts__item').count();
    check(`A04 ops=${count}: normal items count`, normalCount === expectedNormal, { normalCount, expectedNormal });
    check(`A04 ops=${count}: conflict items count`, conflictCount === expectedConflicts, { conflictCount, expectedConflicts });
    const overflow = await assertNoOverflow(page, check, `A04 ops=${count}`);
    subResults.push({ ops: count, overflow });

    const targetSelector = expectedConflicts > 0 ? '.mocef-conflicts__download' : '.mocef-preview__actions .letter-btn';
    const firstHit = await hitTest(page, targetSelector, 0);
    extra.hitMetrics.push({ label: `A04-ops-${count}-first-target`, ...firstHit });
    assertHit(firstHit, check, `A04 ops=${count} first ${expectedConflicts > 0 ? 'conflict report' : 'action'} button`);

    const confirm = page.locator('.mocef-confirm input[type=checkbox]');
    if (expectedConflicts === 0) {
      await confirm.check();
      const apply = page.locator('.mocef-preview__actions .letter-btn');
      check(`A04 ops=${count}: apply enabled after confirm`, await apply.isEnabled());
      const applyHit = await hitTest(page, '.mocef-preview__actions .letter-btn', 0);
      extra.hitMetrics.push({ label: `A04-ops-${count}-apply`, ...applyHit });
      assertHit(applyHit, check, `A04 ops=${count} apply button`);
    } else {
      const apply = page.locator('.mocef-preview__actions .letter-btn');
      check(`A04 ops=${count}: apply disabled with conflicts`, !(await apply.isEnabled()));
    }

    const order = await readingOrder(page);
    check(`A04 ops=${count}: DOM reading order overview->conflicts->list->actions`, order.ordered && order.count >= 3, order);

    const focusInfo = await focusVisibleProbe(page, targetSelector);
    check(`A04 ops=${count}: keyboard focus-visible on first target`, Boolean(focusInfo && focusInfo.focusVisible && focusInfo.outlineStyle !== 'none' && parseFloat(focusInfo.outlineWidth) >= 2), focusInfo);
    const focusUncovered = Boolean(
      focusInfo &&
        focusInfo.focusVisible &&
        focusInfo.hitInTarget === true &&
        focusInfo.inViewport === true &&
        (width <= 700 ? focusInfo.actionsPosition === 'static' : focusInfo.actionsPosition === 'sticky') &&
        (focusInfo.insideBar === true ||
          (focusInfo.barOverlap === 0 &&
            (focusInfo.scrollContainer === null || focusInfo.inListScrollport === true))),
    );
    check(`A04 ops=${count}: keyboard-focused target is hit-testable, uncovered and not clipped`, focusUncovered, focusInfo);
    if (expectedConflicts === 0) await confirm.uncheck().catch(() => undefined);

    const cardSelector = count === 1 ? '.mocef-preview__item' : count === 31 ? '.mocef-conflicts__item' : null;
    if (cardSelector) {
      const cardHit = await hitTest(page, cardSelector, 0);
      extra.hitMetrics.push({ label: `A04-ops-${count}-first-card`, ...cardHit });
      assertHit(cardHit, check, `A04 ops=${count} first card`);
    }

    const scroll = await measureStickyLayout(page);
    subResults[subResults.length - 1].scroll = scroll;
    const isMobile = width <= 700;
    const expectedPadding = isMobile ? 12 : 160;
    const expectedMargin = isMobile ? 16 : 16;
    const numericClose = (actual, expected, tolerance = 1) =>
      typeof actual === 'number' && Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
    const clearance = {
      label: `A04-ops-${count}`,
      mobile: isMobile,
      viewport: scroll.viewport,
      actionsPosition: scroll.actionsPosition,
      actionsBottom: scroll.actionsBottom,
      actionsZIndex: scroll.actionsZIndex,
      stickyBarHeight: scroll.stickyBarHeight,
      scrollPaddingBottomPx: scroll.list?.scrollPaddingBottomPx ?? null,
      itemScrollMarginBottomPx: scroll.itemScrollMarginBottomPx,
      expectedPadding,
      expectedMargin,
      tolerance: 1,
      paddingCoversBar: scroll.list ? scroll.list.scrollPaddingBottomPx >= scroll.stickyBarHeight : false,
      marginCoversBar: scroll.itemScrollMarginBottomPx >= scroll.stickyBarHeight,
    };
    extra.clearance.push(clearance);
    subResults[subResults.length - 1].clearance = clearance;
    if (isMobile) {
      check(
        `A04 ops=${count}: mobile action bar static non-overlaying contract`,
        scroll.actionsPosition === 'static' && scroll.actionsBottom === 'auto' && scroll.actionsZIndex === 'auto',
        scroll,
      );
    } else {
      check(
        `A04 ops=${count}: desktop sticky action bar contract`,
        scroll.actionsPosition === 'sticky' && scroll.actionsZIndex === '2',
        scroll,
      );
    }
    check(`A04 ops=${count}: preview list bounded/scrollable`, Boolean(scroll.list && scroll.list.overflowY === 'auto' && scroll.list.maxHeight !== 'none'), scroll.list);
    if (count >= 31) {
      check(`A04 ops=${count}: list scrolls when long`, Boolean(scroll.list && scroll.list.scrollHeight > scroll.list.clientHeight + 1), scroll.list);
    }
    check(
      `A04 ops=${count}: responsive scroll padding/margin (${isMobile ? 'mobile 12/16' : 'desktop 160/16'}, tolerance 1px)`,
      numericClose(scroll.list?.scrollPaddingBottomPx, expectedPadding) &&
        numericClose(scroll.itemScrollMarginBottomPx, expectedMargin) &&
        scroll.list?.scrollPaddingBottom === `${expectedPadding}px` &&
        scroll.itemScrollMarginBottom === `${expectedMargin}px`,
      { expectedPadding, expectedMargin, tolerance: 1, scrollPaddingBottom: scroll.list?.scrollPaddingBottom, itemScrollMarginBottom: scroll.itemScrollMarginBottom },
    );
    if (!isMobile) {
      check(
        `A04 ops=${count}: desktop scroll padding covers sticky bar (marginCoversBar informational; combined clearance + focus containment asserted)`,
        clearance.paddingCoversBar === true,
        {
          paddingCoversBar: clearance.paddingCoversBar,
          marginCoversBar: clearance.marginCoversBar,
          stickyBarHeight: scroll.stickyBarHeight,
          scrollPaddingBottomPx: clearance.scrollPaddingBottomPx,
          itemScrollMarginBottomPx: clearance.itemScrollMarginBottomPx,
        },
      );
    }
    if (isMobile) {
      const firstUncovered = Boolean(
        firstHit.found &&
          firstHit.hitInTarget === true &&
          firstHit.actionsPosition === 'static' &&
          (firstHit.insideStickyBar
            ? firstHit.focus.hitInTarget === true
            : firstHit.barOverlap === 0 && firstHit.coversByBar === false && firstHit.focus.barOverlap === 0),
      );
      check(
        `A04 ops=${count}: mobile first target hit-testable and uncovered by static action bar`,
        firstUncovered,
        { targetKind: firstHit.targetKind, hitTag: firstHit.hitTag, barOverlap: firstHit.barOverlap, focus: firstHit.focus },
      );
    }
    const listMask = `${scroll.list?.maskImage ?? ''} ${scroll.list?.webkitMaskImage ?? ''}`;
    check(
      `A04 ops=${count}: list scroll cue thin scrollbar + bottom fade`,
      scroll.list?.scrollbarWidth === 'thin' && /linear-gradient/.test(listMask) && scroll.list?.paddingBottom === '14px',
      { scrollbarWidth: scroll.list?.scrollbarWidth, maskImage: listMask.slice(0, 160), paddingBottom: scroll.list?.paddingBottom },
    );
    if (scroll.conflicts) {
      const conflictMask = `${scroll.conflicts.maskImage ?? ''} ${scroll.conflicts.webkitMaskImage ?? ''}`;
      check(
        `A04 ops=${count}: conflicts list scroll cue thin scrollbar + bottom fade`,
        scroll.conflicts.scrollbarWidth === 'thin' && /linear-gradient/.test(conflictMask) && scroll.conflicts.paddingBottom === '14px',
        { scrollbarWidth: scroll.conflicts.scrollbarWidth, maskImage: conflictMask.slice(0, 160), paddingBottom: scroll.conflicts.paddingBottom },
      );
    }

    if (count === 100) {
      const shouldScreenshot = lang === 'de' || width === 1440 || width === 390;
      if (shouldScreenshot) {
        const name = `A04-100ops-${width}-${lang}.png`;
        const file = join(extra.evidenceDir, name);
        await page.screenshot({ path: file, fullPage: false });
        extra.screenshots.push({ name, path: file, width, lang, pathId: 'A04', state: '100 operations preview' });
      }
    }
  }

  // 101 operations rejected
  const ops101 = Array.from({ length: 101 }, (_, index) =>
    createOp(`a04-101-op-${String(index + 1).padStart(3, '0')}`, `a04-101-job-${String(index + 1).padStart(3, '0')}`, `A04 101 Job ${index + 1}`),
  );
  await ensureRawOpen(page);
  const md101 = await serializeDoc(page, changesDoc('a04-ops-101', ops101));
  await pasteAndPreview(page, md101);
  await page.waitForFunction(() => {
    const el = document.querySelector('#mocef-panel-import .mocef-error');
    return Boolean(el && el.textContent && el.textContent.trim().length > 0);
  });
  const error101 = await page.locator('#mocef-panel-import .mocef-error').innerText();
  check('A04 101 operations rejected with schema alert', COPY[lang].error101.test(error101), error101.slice(0, 160));
  check('A04 101 operations: no preview/apply', (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0);
  await assertNoOverflow(page, check, 'A04-101');
  extra.notes.push(`ops subresults=${JSON.stringify(subResults.map((entry) => ({ ops: entry.ops, overflow: entry.overflow.docOverflow, listScroll: entry.scroll?.list ? `${entry.scroll.list.scrollHeight}/${entry.scroll.list.clientHeight}` : null, conflictScroll: entry.scroll?.conflicts ? `${entry.scroll.conflicts.scrollHeight}/${entry.scroll.conflicts.clientHeight}` : null })))}`);
}

/* ------------------------------------------------------------------ */
/* A04 short-mobile edge: 320x568 first action/report reachable        */
/* ------------------------------------------------------------------ */
async function runA04ShortMobile({ page, check, extra, lang, width, height }) {
  await gotoHarness(page, { mode: 'workspace', lang });
  await openWorkspaceImport(page);
  await settle(page);
  const scenarios = [
    { count: 1, targetSelector: '.mocef-preview__actions .letter-btn', cardSelector: '.mocef-preview__item', kind: 'action' },
    { count: 31, targetSelector: '.mocef-conflicts__download', cardSelector: '.mocef-conflicts__item', kind: 'report' },
  ];
  for (const scenario of scenarios) {
    const { count, targetSelector, cardSelector, kind } = scenario;
    const md = await serializeDoc(page, changesDoc(`a04-short-${count}`, buildA04Ops(count)));
    await pasteAndPreview(page, md);
    await waitOutcome(page, 'preview');
    await page.waitForFunction(
      (expected) => {
        const normal = document.querySelectorAll('.mocef-preview__list > li').length;
        const conflicts = document.querySelectorAll('.mocef-conflicts__item').length;
        return normal + conflicts === expected;
      },
      count,
      { timeout: 15000 },
    );
    await settle(page);
    await assertNoOverflow(page, check, `A04-short-${width}x${height}-ops-${count}`);

    const confirm = page.locator('.mocef-confirm input[type=checkbox]');
    const apply = page.locator('.mocef-preview__actions .letter-btn');
    if (kind === 'action') {
      await confirm.check();
      check(`A04 short-mobile ops=${count}: apply enabled after confirm`, await apply.isEnabled());
    } else {
      check(`A04 short-mobile ops=${count}: apply disabled with conflicts`, !(await apply.isEnabled()));
    }

    const targetHit = await hitTest(page, targetSelector, 0);
    extra.hitMetrics.push({ label: `A04-short-${width}x${height}-ops-${count}-first-${kind}`, ...targetHit });
    assertHit(targetHit, check, `A04 short-mobile ${width}x${height} ops=${count} first ${kind} target`);
    check(
      `A04 short-mobile ops=${count}: first ${kind} target reachable inside viewport and uncovered`,
      targetHit.found === true &&
        targetHit.hitInTarget === true &&
        targetHit.inViewport === true &&
        targetHit.actionsPosition === 'static' &&
        (targetHit.insideStickyBar
          ? targetHit.focus?.hitInTarget === true
          : targetHit.barOverlap === 0 && targetHit.coversByBar === false && targetHit.focus?.barOverlap === 0),
      { targetKind: targetHit.targetKind, rect: targetHit.rect, viewport: targetHit.viewport, barOverlap: targetHit.barOverlap },
    );
    const listContainmentOk = (hit) => {
      if (hit.scrollContainer === null) return true;
      if (hit.focus?.focusable) return hit.focus.inListScrollport === true && hit.focus.clippedByList === false;
      return hit.focus?.centerInListScrollport === true && (hit.focus?.visibleOverlapArea ?? 0) > 0;
    };
    check(
      `A04 short-mobile ops=${count}: first ${kind} focused target inside list scrollport, hit-testable, no clipping`,
      targetHit.found === true &&
        targetHit.focus?.hitInTarget === true &&
        targetHit.focus?.inViewport === true &&
        listContainmentOk(targetHit),
      { scrollContainer: targetHit.scrollContainer, containerRect: targetHit.containerRect, focus: targetHit.focus },
    );

    const cardHit = await hitTest(page, cardSelector, 0);
    extra.hitMetrics.push({ label: `A04-short-${width}x${height}-ops-${count}-first-card`, ...cardHit });
    assertHit(cardHit, check, `A04 short-mobile ${width}x${height} ops=${count} first card`);
    check(
      `A04 short-mobile ops=${count}: first card focused target inside list scrollport, hit-testable, no clipping`,
      cardHit.found === true &&
        cardHit.hitInTarget === true &&
        cardHit.focus?.hitInTarget === true &&
        cardHit.focus?.inViewport === true &&
        listContainmentOk(cardHit),
      { scrollContainer: cardHit.scrollContainer, containerRect: cardHit.containerRect, focus: cardHit.focus },
    );

    const layout = await measureStickyLayout(page);
    const close = (actual, expected, tolerance = 1) =>
      typeof actual === 'number' && Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance;
    const clearance = {
      label: `A04-short-${width}x${height}-ops-${count}`,
      mobile: true,
      viewport: layout.viewport,
      actionsPosition: layout.actionsPosition,
      actionsBottom: layout.actionsBottom,
      actionsZIndex: layout.actionsZIndex,
      stickyBarHeight: layout.stickyBarHeight,
      scrollPaddingBottomPx: layout.list?.scrollPaddingBottomPx ?? null,
      itemScrollMarginBottomPx: layout.itemScrollMarginBottomPx,
      expectedPadding: 12,
      expectedMargin: 16,
      tolerance: 1,
      paddingCoversBar: layout.list ? layout.list.scrollPaddingBottomPx >= layout.stickyBarHeight : false,
      marginCoversBar: layout.itemScrollMarginBottomPx >= layout.stickyBarHeight,
    };
    extra.clearance.push(clearance);
    check(
      `A04 short-mobile ops=${count}: mobile action bar static non-overlaying contract`,
      layout.actionsPosition === 'static' && layout.actionsBottom === 'auto' && layout.actionsZIndex === 'auto',
      clearance,
    );
    check(
      `A04 short-mobile ops=${count}: mobile scroll padding/margin 12/16px (tolerance 1px)`,
      layout.stickyBarHeight > 0 &&
        close(layout.list?.scrollPaddingBottomPx, 12) &&
        close(layout.itemScrollMarginBottomPx, 16) &&
        layout.list?.scrollPaddingBottom === '12px' &&
        layout.itemScrollMarginBottom === '16px',
      clearance,
    );

    if (count === 31) {
      const name = `A04-short-mobile-${width}x${height}-${lang}.png`;
      const file = join(extra.evidenceDir, name);
      await page.screenshot({ path: file, fullPage: false });
      extra.screenshots.push({
        name,
        path: file,
        width,
        height,
        lang,
        pathId: 'A04',
        state: 'short mobile 31 ops conflicts preview after CSS clearance',
      });
    }
  }
}

async function runA04Stock({ page, check, extra, lang, appCount, openExport }) {
  await gotoHarness(page, { mode: 'workspace', lang, apps: appCount });
  await openWorkspaceImport(page);
  await settle(page);
  const md = await serializeDoc(
    page,
    changesDoc(`a04-stock-${appCount}`, [
      createOp(`a04-stock-${appCount}-op-1`, `a04-stock-${appCount}-job-1`, 'A04 Stock Created One'),
      createOp(`a04-stock-${appCount}-op-2`, `a04-stock-${appCount}-job-2`, 'A04 Stock Created Two'),
    ]),
  );
  await pasteAndPreview(page, md);
  await waitOutcome(page, 'preview');
  await page.waitForFunction(
    (expected) => {
      const el = document.querySelector('.mocef-preview__stock');
      return Boolean(el && el.textContent && el.textContent.includes(expected));
    },
    COPY[lang].stock(String(appCount), String(appCount + 2)),
  );
  await settle(page);
  const overviewText = await page.locator('.mocef-preview').innerText();
  check(`A04 stock=${appCount}: stock projection shown`, overviewText.includes(COPY[lang].stock(String(appCount), String(appCount + 2))));
  check(`A04 stock=${appCount}: synthetic repository size`, (await page.evaluate(() => window.__jmHarness.apps.length)) === appCount);
  await assertNoOverflow(page, check, `A04-stock-${appCount}-preview`);
  if (openExport) {
    const hit = await hitTest(page, '.mocef-preview__actions .letter-btn', 0);
    extra.hitMetrics.push({ label: `A04-stock-${appCount}-apply`, ...hit });
    assertHit(hit, check, `A04 stock=${appCount} apply button`);
    await openWorkspaceExport(page);
    await page.locator('.mocef-export').waitFor({ state: 'visible' });
    await settle(page);
    const exportOverflow = await assertNoOverflow(page, check, `A04-stock-${appCount}-export`);
    extra.notes.push(`export selection overflow=${exportOverflow.docOverflow}`);
  } else {
    extra.notes.push(`1000-stock: import preview only (export selection list not rendered in this run)`);
  }
}

/* ------------------------------------------------------------------ */
/* A06 — file selection, raw edit provenance, preserve, reload         */
/* ------------------------------------------------------------------ */
async function runA06({ page, check, extra, lang }) {
  const copy = COPY[lang];
  await gotoHarness(page, { mode: 'workspace', lang });
  await openWorkspaceImport(page);
  await settle(page);

  const originalNotes = 'A06_SENTINEL_ORIGINAL';
  const editedNotes = 'A06_SENTINEL_EDITED_WITH_MORE_BYTES_1234567890';
  const originalDoc = changesDoc('a06-file-original', [
    {
      operationId: 'a06-update-op',
      op: 'update',
      target: { storage: 'session', id: 'synthetic-app-01' },
      expectedVersion: 1,
      changes: { notes: originalNotes },
    },
  ]);
  const editedDoc = changesDoc('a06-file-original', [
    {
      operationId: 'a06-update-op',
      op: 'update',
      target: { storage: 'session', id: 'synthetic-app-01' },
      expectedVersion: 1,
      changes: { notes: editedNotes },
    },
  ]);
  const originalMd = await serializeDoc(page, originalDoc);
  const editedMd = await serializeDoc(page, editedDoc);
  const originalBytes = Buffer.byteLength(originalMd, 'utf8');
  const editedBytes = Buffer.byteLength(editedMd, 'utf8');
  check('A06 original/edited markdown sizes differ', originalBytes !== editedBytes, { originalBytes, editedBytes });

  // File selection via setInputFiles -> review dialog -> explicit target action
  await page.locator('#mocef-import-markdown-file').setInputFiles({
    name: 'synthetic-a06-changes.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from(originalMd, 'utf8'),
  });
  const dialog = page.locator('#exchange-import-dialog');
  await dialog.waitFor({ state: 'visible' });
  const dialogText = await dialog.innerText();
  check('A06 import dialog shows file name', dialogText.includes('synthetic-a06-changes.md'));
  check('A06 import dialog detects changes kind', /MOCEF-Änderungsdokument|MOCEF changes document/.test(await dialog.locator('[data-import-kind-label]').innerText()));
  const downloadsBefore = await page.evaluate(() => window.__downloads.length);
  await page.locator('[data-import-action]').click();
  await dialog.waitFor({ state: 'hidden' });
  await waitOutcome(page, 'preview');
  await settle(page);
  check('A06 file import produced preview', (await page.locator('.mocef-preview').count()) === 1);
  const selectedText = await page.locator('#mocef-panel-import .mocef-import__selected-file').innerText();
  const expectedOriginalSize = await page.evaluate(
    ({ bytes, l }) => window.__jmHarness.formatSize(bytes, l),
    { bytes: originalBytes, l: lang },
  );
  check('A06 selected-file provenance shows name+size', copy.selectedLabel.test(selectedText) && selectedText.includes('synthetic-a06-changes.md') && selectedText.includes(expectedOriginalSize), selectedText);

  const apply = page.locator('.mocef-preview__actions .letter-btn');
  const confirm = page.locator('.mocef-confirm input[type=checkbox]');
  check('A06 apply initially disabled', !(await apply.isEnabled()));
  await confirm.check();
  check('A06 apply enabled after confirmation', await apply.isEnabled());
  await assertNoOverflow(page, check, 'A06-file-preview');

  // Manual raw edit: provenance changes to edited + original/current size, preview/confirm invalidated
  await ensureRawOpen(page);
  await page.locator('#mocef-panel-import .mocef-import__raw-body textarea').fill(editedMd);
  await page.waitForFunction(() => document.querySelectorAll('.mocef-preview').length === 0);
  await settle(page);
  const editedProvenance = await page.locator('#mocef-panel-import .mocef-import__provenance').innerText();
  const expectedEditedSize = await page.evaluate(
    ({ bytes, l }) => window.__jmHarness.formatSize(bytes, l),
    { bytes: editedBytes, l: lang },
  );
  check('A06 raw edit provenance label edited', copy.editedLabel.test(editedProvenance), editedProvenance);
  check('A06 raw edit provenance original file+size', editedProvenance.includes('synthetic-a06-changes.md') && editedProvenance.includes(expectedOriginalSize), editedProvenance);
  check('A06 raw edit provenance current size', copy.currentLabel.test(editedProvenance) && editedProvenance.includes(expectedEditedSize), editedProvenance);
  check('A06 raw edit invalidates preview', (await page.locator('.mocef-preview').count()) === 0);
  check('A06 raw edit invalidates apply/confirm', (await page.locator('.mocef-preview__actions').count()) === 0 && (await page.locator('.mocef-confirm').count()) === 0);
  await assertNoOverflow(page, check, 'A06-edited-invalidated');

  // Re-preview edited markdown; confirmation starts unchecked again
  await clickPreview(page);
  await waitOutcome(page, 'preview');
  await settle(page);
  check('A06 edited preview rebuilt', (await page.locator('.mocef-preview').count()) === 1);
  const confirmAgain = page.locator('.mocef-confirm input[type=checkbox]');
  check('A06 confirmation reset after new preview', !(await confirmAgain.isChecked()));
  const applyAgain = page.locator('.mocef-preview__actions .letter-btn');
  check('A06 apply disabled after re-preview', !(await applyAgain.isEnabled()));
  await confirmAgain.check();
  check('A06 apply enabled after re-confirmation', await applyAgain.isEnabled());
  const editedProvenanceAfter = await page.locator('#mocef-panel-import .mocef-import__provenance').innerText();
  check('A06 provenance stays edited after re-preview', copy.editedLabel.test(editedProvenanceAfter), editedProvenanceAfter);

  // Tab switch preserves input/preview/confirmation
  await page.locator('#mocef-tab-export').click();
  await page.locator('#mocef-panel-export').waitFor({ state: 'visible' });
  await page.locator('#mocef-tab-import').click();
  await page.locator('#mocef-panel-import').waitFor({ state: 'visible' });
  await page.locator('.mocef-preview').waitFor({ state: 'visible' });
  const textareaAfterTab = await page.locator('#mocef-panel-import .mocef-import__raw-body textarea').inputValue();
  check('A06 tab switch preserves raw markdown', textareaAfterTab === editedMd);
  check('A06 tab switch preserves preview+confirm', (await page.locator('.mocef-preview').count()) === 1 && (await page.locator('.mocef-confirm input[type=checkbox]').isChecked()));

  // Collapse/reopen preserves state
  await page.locator('button[aria-controls="mocef-workspace-panel"][aria-expanded="true"]').click();
  await page.locator('#mocef-workspace-panel').waitFor({ state: 'hidden' });
  await page.locator('button[aria-controls="mocef-workspace-panel"][aria-expanded="false"]').click();
  await page.locator('#mocef-workspace-panel').waitFor({ state: 'visible' });
  await page.locator('.mocef-preview').waitFor({ state: 'visible' });
  const textareaAfterCollapse = await page.locator('#mocef-panel-import .mocef-import__raw-body textarea').inputValue();
  check('A06 collapse preserves raw markdown', textareaAfterCollapse === editedMd);
  check('A06 collapse preserves preview+confirm', (await page.locator('.mocef-preview').count()) === 1 && (await page.locator('.mocef-confirm input[type=checkbox]').isChecked()));
  await assertNoOverflow(page, check, 'A06-after-collapse');

  // Language toggle preserves state and re-localizes provenance
  await page.locator('#harness-lang-toggle').click();
  const otherLang = lang === 'de' ? 'en' : 'de';
  await page.waitForFunction((expected) => document.documentElement.lang === expected, otherLang);
  await settle(page);
  const provenanceOther = await page.locator('#mocef-panel-import .mocef-import__provenance').innerText();
  check('A06 language toggle re-localizes provenance', COPY[otherLang].editedLabel.test(provenanceOther), provenanceOther);
  check('A06 language toggle preserves edited markdown', (await page.locator('#mocef-panel-import .mocef-import__raw-body textarea').inputValue()) === editedMd);
  check('A06 language toggle preserves preview+confirm', (await page.locator('.mocef-preview').count()) === 1 && (await page.locator('.mocef-confirm input[type=checkbox]').isChecked()));
  await assertNoOverflow(page, check, 'A06-after-lang-toggle');

  // PII/storage/URL check before reload
  const storageBeforeReload = await page.evaluate(() => ({
    url: window.location.href,
    local: JSON.stringify(localStorage),
    session: JSON.stringify(sessionStorage),
  }));
  for (const [name, value] of Object.entries(storageBeforeReload)) {
    check(`A06 storage/URL (${name}) has no synthetic PII sentinels`, !/A06_SENTINEL|SYNTHETIC_SECRET_NOTE|sentinel-01@example\.invalid|synthetic-a06-changes\.md/.test(value), value.slice(0, 200));
  }
  check('A06 no unexpected downloads', (await page.evaluate(() => window.__downloads.length)) === downloadsBefore);

  // Reload clears fail-closed: no stale preview/apply/input
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(window.__jmHarness && window.__jmHarness.ready === true));
  await settle(page);
  check('A06 reload clears preview/apply', (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0);
  check('A06 reload keeps workspace closed', !(await page.locator('#mocef-workspace-panel').isVisible().catch(() => false)));
  await openWorkspaceImport(page);
  await ensureRawOpen(page);
  const textareaAfterReload = await page.locator('#mocef-panel-import .mocef-import__raw-body textarea').inputValue();
  const provenanceAfterReload = await page.locator('#mocef-panel-import .mocef-import__provenance').count();
  const selectedAfterReload = await page.locator('#mocef-panel-import .mocef-import__selected-file').count();
  check('A06 reload clears input/provenance fail-closed', textareaAfterReload === '' && provenanceAfterReload === 0 && selectedAfterReload === 0, { textareaAfterReload: textareaAfterReload.slice(0, 40), provenanceAfterReload, selectedAfterReload });
  check('A06 reload has no stale preview/apply', (await page.locator('.mocef-preview').count()) === 0 && (await page.locator('.mocef-preview__actions').count()) === 0);
  check('A06 reload preview button disabled for empty input', !(await page.locator('#mocef-panel-import > button.letter-btn').isEnabled()));
  await assertNoOverflow(page, check, 'A06-after-reload');
  void extra;
}

/* ------------------------------------------------------------------ */
/* A07 — 32 synthetic applications: U08 selection/filter/search/sort   */
/* ------------------------------------------------------------------ */
async function runA07({ page, check, extra, lang, width }) {
  const copy = COPY[lang];
  await gotoHarness(page, { mode: 'applications', lang });
  const apps = await page.evaluate(() => window.__jmHarness.apps);
  check('A07 harness has 32 synthetic apps', apps.length === 32, apps.length);
  const byId = new Map(apps.map((app) => [app.localId, app]));
  const sortedNewest = [...apps].sort((a, b) => b.applicationDate.localeCompare(a.applicationDate));
  const newest = sortedNewest[0];
  const oldest = sortedNewest[sortedNewest.length - 1];
  const uniqueApp = apps.find((app) => app.title === 'Unique Quantum Analyst');
  check('A07 synthetic dataset includes unique search target', Boolean(uniqueApp));

  await page.locator('.applications-list__item').first().waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelectorAll('.applications-list > li[data-application-id]').length === 32);
  await settle(page);

  const cardIds = () =>
    page.evaluate(() => Array.from(document.querySelectorAll('.applications-list > li[data-application-id]')).map((node) => node.getAttribute('data-application-id')));
  const detailSnapshot = () =>
    page.evaluate(() => {
      const detail = document.querySelector('.applications-detail');
      const empty = document.querySelector('.applications-detail--empty');
      const heading = document.querySelector('.applications-detail h5');
      const pager = document.querySelector('.applications-detail__pager-position');
      const pagerButtons = Array.from(document.querySelectorAll('.applications-detail__pager-button'));
      return {
        detailId: detail?.getAttribute('data-application-id') ?? null,
        detailTitle: heading?.textContent ?? null,
        emptyText: empty?.textContent ?? null,
        emptyHasId: Boolean(empty?.hasAttribute('data-application-id')),
        hasEmptyReset: Boolean(empty?.querySelector('.applications-detail__empty-reset')),
        pagerText: pager?.textContent ?? '',
        pagerDisabled: pagerButtons.map((button) => button.disabled),
        pagerCount: pagerButtons.length,
        hasPager: Boolean(document.querySelector('.applications-detail__pager')),
        searchValue: document.querySelector('.applications-search input[type=search]')?.value ?? null,
        listEmptyText: document.querySelector('.applications-list .applications-empty')?.textContent ?? null,
      };
    });
  const setSearch = async (value) => {
    const input = page.locator('.applications-search input[type=search]');
    await input.fill(value);
    await settle(page);
  };
  const waitCards = (count) =>
    page.waitForFunction((expected) => document.querySelectorAll('.applications-list > li[data-application-id]').length === expected, count);

  // Initial state: 32 cards, detail matches newest, pagers
  check('A07 initial 32 cards', (await cardIds()).length === 32, (await cardIds()).length);
  const initialDetail = await detailSnapshot();
  check('A07 initial detail matches newest app', initialDetail.detailId === newest.localId && initialDetail.detailTitle === newest.title, { detailId: initialDetail.detailId, expected: newest.localId, title: initialDetail.detailTitle });
  check('A07 initial pager position 1/32', /1\s*\/\s*32/.test(initialDetail.pagerText), initialDetail.pagerText);
  check('A07 initial pager prev disabled, next enabled', initialDetail.pagerDisabled[0] === true && initialDetail.pagerDisabled[1] === false, initialDetail.pagerDisabled);
  await assertNoOverflow(page, check, 'A07-initial');

  // Before screenshot (representative)
  if ((width === 1440 || width === 390) && lang === 'de') {
    const name = `A07-before-${width}-${lang}.png`;
    const file = join(extra.evidenceDir, name);
    await page.screenshot({ path: file, fullPage: false });
    extra.screenshots.push({ name, path: file, width, lang, pathId: 'A07', state: 'initial 32 applications' });
  }

  // Search > 1 (company) and 1 (unique) and 0 (no match)
  await setSearch('Nordlicht');
  const expectedNordlicht = apps.filter((app) => /nordlicht/i.test(app.company)).length;
  await waitCards(expectedNordlicht);
  const nordlichtIds = await cardIds();
  const nordlichtDetail = await detailSnapshot();
  check('A07 company search >1 matches', expectedNordlicht > 1 && nordlichtIds.length === expectedNordlicht, { expectedNordlicht, got: nordlichtIds.length });
  check('A07 company search detail is a visible match', nordlichtIds.includes(nordlichtDetail.detailId) && byId.get(nordlichtDetail.detailId)?.title === nordlichtDetail.detailTitle, { detailId: nordlichtDetail.detailId, ids: nordlichtIds.slice(0, 3) });
  check('A07 search status count shown', await page.locator('.applications-search__status').isVisible().catch(() => false));
  await page.locator('.applications-search__clear').click();
  await waitCards(32);
  check('A07 search clear restores 32 cards', (await cardIds()).length === 32);

  await setSearch('quantum');
  await waitCards(1);
  const uniqueIds = await cardIds();
  const uniqueDetail = await detailSnapshot();
  check('A07 unique search yields 1 match', uniqueIds.length === 1 && uniqueIds[0] === uniqueApp.localId, uniqueIds);
  check('A07 unique search detail matches visible match (no stale detail)', uniqueDetail.detailId === uniqueApp.localId && uniqueDetail.detailTitle === 'Unique Quantum Analyst', uniqueDetail);
  check('A07 single-result pagers both disabled', uniqueDetail.pagerCount === 2 && uniqueDetail.pagerDisabled.every(Boolean), uniqueDetail.pagerDisabled);
  await assertNoOverflow(page, check, 'A07-search-1');

  // After screenshot (search match; switch mobile pane to detail so the detail is visible)
  const isMobile = width <= 980;
  if (isMobile) {
    const dots = page.locator('.applications-mobile-dots');
    check('A07 mobile dots visible at narrow width', await dots.isVisible());
    await dots.getByRole('button', { name: copy.mobileDetail }).click();
    await settle(page);
  }
  if ((width === 1440 || width === 390) && lang === 'de') {
    const name = `A07-after-${width}-${lang}.png`;
    const file = join(extra.evidenceDir, name);
    await page.screenshot({ path: file, fullPage: false });
    extra.screenshots.push({ name, path: file, width, lang, pathId: 'A07', state: 'search 1 visible match' });
  }

  // Search 0: explicit empty detail, no stale detail/pager, reset restores
  await setSearch('zzz-no-match-zzz');
  await waitCards(0);
  const emptyDetail = await detailSnapshot();
  check('A07 zero search removes cards', (await cardIds()).length === 0);
  check('A07 zero search list empty message', emptyDetail.listEmptyText === copy.emptySearchList, emptyDetail.listEmptyText);
  check('A07 zero search explicit empty detail (no stale selection)', emptyDetail.detailId === null && !emptyDetail.emptyHasId && (emptyDetail.emptyText ?? '').includes(copy.emptyTitle) && emptyDetail.hasEmptyReset, emptyDetail);
  check('A07 zero search pager absent', emptyDetail.hasPager === false && emptyDetail.pagerCount === 0, emptyDetail);
  await assertNoOverflow(page, check, 'A07-search-0');
  const emptyResetLocator = page.locator('.applications-detail--empty .applications-detail__empty-reset');
  const emptyResetVisible = await emptyResetLocator.isVisible().catch(() => false);
  extra.notes.push(`emptyDetailResetVisible=${emptyResetVisible} width=${width}`);
  if (emptyResetVisible) {
    await emptyResetLocator.click();
  } else {
    // Mobile list pane shows the explicit empty list message with the search
    // clear/reset control; the empty detail pane is intentionally not shown
    // while the selection is empty (never a blank detail pane).
    const clear = page.locator('.applications-search__clear');
    check('A07 empty state offers visible reset control', await clear.isVisible());
    await clear.click();
  }
  await waitCards(32);
  const afterReset = await detailSnapshot();
  check('A07 empty reset restores all 32 applications', (await cardIds()).length === 32 && afterReset.searchValue === '', { cards: (await cardIds()).length, searchValue: afterReset.searchValue });
  check('A07 reset selects visible detail deterministically', afterReset.detailId === newest.localId && afterReset.detailTitle === newest.title, { detailId: afterReset.detailId, expected: newest.localId });
  await assertNoOverflow(page, check, 'A07-reset');

  // Status filter >0 with visible detail match
  await page.locator('.applications-controls select').nth(0).selectOption('draft');
  const expectedDraft = apps.filter((app) => app.status === 'draft').length;
  await waitCards(expectedDraft);
  const draftIds = await cardIds();
  const draftDetail = await detailSnapshot();
  check('A07 status filter draft >0', expectedDraft > 0 && draftIds.length === expectedDraft, { expectedDraft, got: draftIds.length });
  check('A07 status filter only draft apps', draftIds.every((id) => byId.get(id)?.status === 'draft'));
  check('A07 status filter detail matches visible draft', draftIds.includes(draftDetail.detailId) && byId.get(draftDetail.detailId)?.title === draftDetail.detailTitle, { detailId: draftDetail.detailId, ids: draftIds.slice(0, 3) });
  await page.locator('.applications-controls select').nth(0).selectOption('all');
  await waitCards(32);

  // Sort oldest/newest flips list order without losing visible selection
  await page.locator('.applications-controls select').nth(1).selectOption('oldest');
  await page.waitForFunction((expected) => document.querySelector('.applications-list > li[data-application-id]')?.getAttribute('data-application-id') === expected, oldest.localId);
  const oldestDetail = await detailSnapshot();
  check('A07 sort oldest flips first card', (await cardIds())[0] === oldest.localId);
  check('A07 sort oldest keeps visible selection', Boolean(oldestDetail.detailId) && byId.get(oldestDetail.detailId)?.title === oldestDetail.detailTitle);
  await page.locator('.applications-controls select').nth(1).selectOption('newest');
  await page.waitForFunction((expected) => document.querySelector('.applications-list > li[data-application-id]')?.getAttribute('data-application-id') === expected, newest.localId);
  check('A07 sort newest flips first card back', (await cardIds())[0] === newest.localId);

  // Pager next/prev: deterministically select the first (newest) visible card first
  if (isMobile) {
    const dots = page.locator('.applications-mobile-dots');
    if (!(await dots.getByRole('button', { name: copy.mobileList }).getAttribute('aria-current'))) {
      await dots.getByRole('button', { name: copy.mobileList }).click();
      await settle(page);
    }
  }
  await page.locator('.applications-list__item').first().click();
  await page.waitForFunction((expected) => document.querySelector('.applications-detail')?.getAttribute('data-application-id') === expected, newest.localId);
  if (isMobile) {
    const dots = page.locator('.applications-mobile-dots');
    if (!(await dots.getByRole('button', { name: copy.mobileDetail }).getAttribute('aria-current'))) {
      await dots.getByRole('button', { name: copy.mobileDetail }).click();
      await settle(page);
    }
  }
  const nextButton = page.locator(`.applications-detail__pager-button[aria-label="${copy.nextPager}"]`);
  const prevButton = page.locator(`.applications-detail__pager-button[aria-label="${copy.prevPager}"]`);
  await nextButton.click();
  await page.waitForFunction((expected) => document.querySelector('.applications-detail')?.getAttribute('data-application-id') === expected, sortedNewest[1].localId);
  const afterNext = await detailSnapshot();
  check('A07 pager next selects second visible app', afterNext.detailId === sortedNewest[1].localId && /2\s*\/\s*32/.test(afterNext.pagerText), { detailId: afterNext.detailId, pager: afterNext.pagerText });
  check('A07 pager prev enabled after next', afterNext.pagerDisabled[0] === false && afterNext.pagerDisabled[1] === false, afterNext.pagerDisabled);
  await prevButton.click();
  await page.waitForFunction((expected) => document.querySelector('.applications-detail')?.getAttribute('data-application-id') === expected, newest.localId);
  check('A07 pager prev returns to first app', (await detailSnapshot()).detailId === newest.localId);

  // Mobile list/detail/back vs desktop dots
  if (isMobile) {
    const dots = page.locator('.applications-mobile-dots');
    check('A07 mobile dots have list/detail controls', (await dots.getByRole('button', { name: copy.mobileList }).count()) === 1 && (await dots.getByRole('button', { name: copy.mobileDetail }).count()) === 1);
    await dots.getByRole('button', { name: copy.mobileList }).click();
    await settle(page);
    const layout = page.locator('.applications-layout');
    check('A07 mobile list pane shows list, hides detail', (await layout.getAttribute('data-mobile-pane')) === 'list' && (await page.locator('.applications-list').isVisible()) && !(await page.locator('.applications-detail').isVisible().catch(() => false)), await layout.getAttribute('data-mobile-pane'));
    const firstCard = page.locator('.applications-list__item').first();
    await firstCard.click();
    await page.waitForFunction(() => document.querySelector('.applications-layout')?.getAttribute('data-mobile-pane') === 'detail');
    check('A07 mobile card selection opens detail pane', (await layout.getAttribute('data-mobile-pane')) === 'detail' && (await page.locator('.applications-detail').isVisible()));
    const back = page.locator('.applications-detail__back');
    check('A07 mobile back button visible', await back.isVisible());
    await back.click();
    await page.waitForFunction(() => document.querySelector('.applications-layout')?.getAttribute('data-mobile-pane') === 'list');
    check('A07 mobile back returns to list pane', (await layout.getAttribute('data-mobile-pane')) === 'list' && (await page.locator('.applications-list').isVisible()));
    await assertNoOverflow(page, check, 'A07-mobile');
  } else {
    const desktopDots = page.locator('.application-list-dots');
    check('A07 desktop list dots visible', await desktopDots.isVisible());
    const dotCount = await page.locator('.application-list-dots__dot-button').count();
    check('A07 desktop list dots have accessible buttons', dotCount > 0 && (await page.locator('.application-list-dots__dot-button').first().getAttribute('aria-label'))?.length > 0, dotCount);
    check('A07 mobile dots hidden on desktop', !(await page.locator('.applications-mobile-dots').isVisible().catch(() => false)));
  }
  extra.notes.push(`custom repo calls=${JSON.stringify(await page.evaluate(() => window.__jmHarness.counters.repoCalls))}`);
}

/* ------------------------------------------------------------------ */
/* A08 — CompactCareerSummary uninitialized/loading -> loaded          */
/* ------------------------------------------------------------------ */
async function runA08({ page, check, extra, mode, lang }) {
  const withData = mode === 'summary-data';
  await page.goto(`${HARNESS}?mode=${mode}&lang=${lang}`, { waitUntil: 'load' });
  await page.waitForFunction(
    () =>
      Boolean(
        window.__jmHarness &&
          window.__jmHarness.ready === true &&
          typeof window.__jmHarness.startSummary === 'function' &&
          typeof window.__jmHarness.releaseSummary === 'function',
      ),
    null,
    { timeout: 20000 },
  );
  await page.locator('.career-summary-card').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.career-summary-card')?.getAttribute('data-phase') === 'uninitialized');
  await settle(page);

  const snapshot = () =>
    page.evaluate(() => {
      const card = document.querySelector('.career-summary-card');
      const counts = Array.from(card?.querySelectorAll('.career-summary-card__count') ?? []).map((node) => node.textContent);
      const donut = card?.querySelector('.career-summary-card__donut');
      return {
        phase: card?.getAttribute('data-phase') ?? null,
        state: card?.getAttribute('data-state') ?? null,
        busy: card?.getAttribute('aria-busy') ?? null,
        counts,
        countNodes: counts.length,
        text: card?.textContent ?? '',
        hasHeader: Boolean(card?.querySelector('.career-summary-card__head')),
        hasDonut: Boolean(donut),
        donutAria: donut?.getAttribute('aria-label') ?? null,
        emptyText: card?.querySelector('.career-summary-card__empty')?.textContent ?? null,
        overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
      };
    });

  const emptyCopy = lang === 'de' ? 'Noch keine Bewerbungen vorhanden.' : 'No applications yet.';
  const loadingCopy = lang === 'de' ? 'Bewerbungen werden geladen…' : 'Loading applications…';

  const initial = await snapshot();
  check('A08 uninitialized phase', initial.phase === 'uninitialized', initial.phase);
  check('A08 uninitialized aria-busy true', initial.busy === 'true', initial.busy);
  check('A08 uninitialized loading message, no counts/empty/false 0', initial.text.includes(loadingCopy) && initial.countNodes === 0 && !initial.hasDonut && !initial.text.includes(emptyCopy), { countNodes: initial.countNodes, hasDonut: initial.hasDonut });
  check('A08 uninitialized stable header present', initial.hasHeader);
  check('A08 uninitialized no overflow', initial.overflow <= 0, initial.overflow);

  await page.evaluate(() => window.__jmHarness.startSummary());
  await page.waitForFunction(() => document.querySelector('.career-summary-card')?.getAttribute('data-phase') === 'initial-loading');
  await settle(page);
  const loading = await snapshot();
  check('A08 initial-loading phase', loading.phase === 'initial-loading', loading.phase);
  check('A08 initial-loading aria-busy true', loading.busy === 'true', loading.busy);
  check('A08 initial-loading no counts/empty/false 0', loading.countNodes === 0 && !loading.hasDonut && !loading.text.includes(emptyCopy) && loading.text.includes(loadingCopy), { countNodes: loading.countNodes, hasDonut: loading.hasDonut });
  check('A08 initial-loading no overflow', loading.overflow <= 0, loading.overflow);
  check('A08 repository list called while delayed', (await page.evaluate(() => window.__jmHarness.summaryListCalls)) >= 1);

  await page.evaluate(() => window.__jmHarness.releaseSummary());
  const finalPhase = withData ? 'loaded-with-data' : 'loaded-empty';
  await page.waitForFunction((expected) => document.querySelector('.career-summary-card')?.getAttribute('data-phase') === expected, finalPhase);
  await settle(page);
  const final = await snapshot();
  check('A08 final phase loaded', final.phase === finalPhase, final.phase);
  check('A08 final aria-busy false', final.busy === 'false', final.busy);
  check('A08 final 7 status rows', final.countNodes === 7, final.countNodes);
  check('A08 final no overflow', final.overflow <= 0, final.overflow);
  if (withData) {
    const total = final.counts.reduce((sum, value) => sum + Number(value), 0);
    check('A08 loaded-with-data total 3', total === 3, final.counts);
    check('A08 loaded-with-data donut aria total 3', /3/.test(final.donutAria ?? ''), final.donutAria);
    check('A08 loaded-with-data no empty copy', !final.text.includes(emptyCopy));
  } else {
    check('A08 loaded-empty all 7 counts 0', final.counts.length === 7 && final.counts.every((value) => value === '0'), final.counts);
    check('A08 loaded-empty empty copy', final.text.includes(emptyCopy) || final.emptyText === emptyCopy, final.emptyText);
  }

  const phases = await page.evaluate(() => window.__summaryPhases);
  check('A08 phase sequence uninitialized->initial-loading->final', phases.length >= 3 && phases[0].phase === 'uninitialized' && phases.some((p) => p.phase === 'initial-loading') && phases.some((p) => p.phase === finalPhase), phases);
  const beforeFinal = phases.slice(0, phases.findIndex((p) => p.phase === finalPhase));
  check('A08 no counts or false 0 before final load', beforeFinal.every((p) => p.hasCounts === false && p.hasZero === false), beforeFinal);
  if (withData) check('A08 data mode never flashes loaded-empty', !phases.some((p) => p.phase === 'loaded-empty'), phases);
  else check('A08 empty mode never flashes loaded-with-data', !phases.some((p) => p.phase === 'loaded-with-data'), phases);
  extra.notes.push(`phases=${JSON.stringify(phases)}`);
}

/* ------------------------------------------------------------------ */
/* Case/result harness                                                 */
/* ------------------------------------------------------------------ */
async function runCase(browser, evidenceDir, meta, fn) {
  const { context, page, state } = await createBrowserCase(browser, meta);
  const assertions = [];
  const extra = { evidenceDir, screenshots: [], hitMetrics: [], clearance: [], notes: [], overflow: null };
  const check = (name, ok, detail = '') => {
    const text = typeof detail === 'string' ? detail : JSON.stringify(detail);
    assertions.push({ name, ok: Boolean(ok), detail: text.slice(0, 700) });
    return Boolean(ok);
  };
  let exception = null;
  try {
    await fn({ page, state, check, extra, lang: meta.lang, width: meta.width, height: meta.height });
  } catch (error) {
    exception = error;
    assertions.push({ name: 'unexpected-exception', ok: false, detail: String(error?.stack ?? error).slice(0, 700) });
  }

  let pageCounters = null;
  try {
    pageCounters = await page.evaluate(() => ({
      repoWrites: window.__jmHarness?.counters?.repoWrites ?? null,
      repoCalls: window.__jmHarness?.counters?.repoCalls ?? null,
      applied: window.__jmHarness?.counters?.applied ?? null,
    }));
  } catch {
    pageCounters = null;
  }

  // Universal assertions: no page/console errors, no writes, no API non-GET, no external requests
  check('no page errors', state.pageErrors.length === 0, state.pageErrors);
  check('no console errors', state.consoleErrors.length === 0, state.consoleErrors);
  check('only confirm dialogs (no alert/beforeunload)', state.dialogs.every((dialog) => dialog.type === 'confirm'), state.dialogs);
  check('no non-GET API requests', state.nonGetApi === 0, { api: state.api, nonGetApi: state.nonGetApi });
  check('no API requests at all in local harness', state.api.length === 0, state.api);
  check('no external network requests', state.external === 0, state.external);
  if (pageCounters && pageCounters.repoWrites !== null) {
    check('no repository writes', pageCounters.repoWrites === 0, pageCounters);
    check('no onChanged apply count', pageCounters.applied === 0, pageCounters);
  }
  if (meta.mode === 'summary-empty' || meta.mode === 'summary-data') {
    // only list-style read allowed; no writes recorded in repoCalls
    const calls = pageCounters?.repoCalls ?? {};
    check('A08 summary repository only read', Object.keys(calls).filter((key) => key !== 'list').length === 0, calls);
  }

  await context.close().catch(() => undefined);
  const pass = assertions.every((entry) => entry.ok);
  return {
    caseId: `${meta.path}-${meta.width}x${meta.height}-${meta.lang}${meta.scenario ? `-${meta.scenario}` : ''}`,
    path: meta.path,
    width: meta.width,
    height: meta.height,
    lang: meta.lang,
    mode: meta.mode,
    scenario: meta.scenario ?? null,
    pass,
    assertions,
    failedAssertions: assertions.filter((entry) => !entry.ok),
    overflow: extra.overflow,
    hitMetrics: extra.hitMetrics,
    clearance: extra.clearance,
    screenshots: extra.screenshots,
    errors: { page: state.pageErrors, console: state.consoleErrors },
    dialogs: state.dialogs,
    api: { requests: state.api, nonGetApi: state.nonGetApi },
    externalBlocked: state.external,
    writes: pageCounters,
    notes: extra.notes,
    exception: exception ? String(exception.message ?? exception) : null,
  };
}

async function main() {
  // CodeQL js/insecure-temporary-file: unique private temp evidence directory.
  const evidenceDir = await mkdtemp(join(tmpdir(), 'jm-mocef-ia-'));
  const server = startVite();
  let browser;
  const results = [];
  const startedAt = Date.now();
  const gaps = [
    'A04 stock=1000 runs on representative widths 1440/390 (both languages); 768/320 at stock=1000 not executed to bound runtime.',
    'A04 stock=1000 exercises import preview rendering only (not the export selection list) to bound runtime.',
    'A04 101-operation rejection is checked once per matrix combination in the main A04 case.',
    'Short-mobile 320x568 (DE) exercises the mobile static action bar contract and list scrollport containment for A04 first action/report/card targets; 390x640 is not separately run.',
    'Breakpoint boundary at exactly 700px is not in the matrix; 768px covers desktop sticky and 390/320px cover mobile static.',
    'A01 screenshots cover 1440/390/320 in DE and EN; 768 A01 screenshot is not captured to bound evidence size.',
  ];
  try {
    await waitForServer();
    browser = await playwright.chromium.launch({ headless: true });
    for (const width of WIDTHS) {
      for (const lang of LANGS) {
        const height = width >= 1000 ? 900 : width >= 700 ? 1024 : 844;
        const base = { width, height, lang };

        const cases = [
          [{ ...base, path: 'A01', mode: 'remote' }, runA01],
          [{ ...base, path: 'A03', mode: 'workspace' }, runA03],
          [{ ...base, path: 'A04', mode: 'workspace', scenario: 'ops-1-2-31-100-101' }, runA04Main],
          [{ ...base, path: 'A04', mode: 'workspace', scenario: 'stock-31', apps: 31 }, (args) => runA04Stock({ ...args, appCount: 31, openExport: true })],
          [{ ...base, path: 'A04', mode: 'workspace', scenario: 'stock-100', apps: 100 }, (args) => runA04Stock({ ...args, appCount: 100, openExport: true })],
          [{ ...base, path: 'A06', mode: 'workspace' }, runA06],
          [{ ...base, path: 'A07', mode: 'applications' }, runA07],
          [{ ...base, path: 'A08', mode: 'summary-empty' }, (args) => runA08({ ...args, mode: 'summary-empty' })],
          [{ ...base, path: 'A08', mode: 'summary-data' }, (args) => runA08({ ...args, mode: 'summary-data' })],
        ];
        if (width === 1440 || width === 390) {
          cases.splice(5, 0, [
            { ...base, path: 'A04', mode: 'workspace', scenario: 'stock-1000', apps: 1000 },
            (args) => runA04Stock({ ...args, appCount: 1000, openExport: false }),
          ]);
        }
        if (width === 320 && lang === 'de') {
          cases.push([
            { width, height: 568, lang, path: 'A04', mode: 'workspace', scenario: 'short-mobile-320x568' },
            runA04ShortMobile,
          ]);
        }
        for (const [meta, fn] of cases) {
          const filter = process.env.JM_IA_FILTER;
          if (filter && !`${meta.path}-${meta.width}-${meta.lang}-${meta.scenario ?? ''}`.includes(filter)) continue;
          const result = await runCase(browser, evidenceDir, meta, fn);
          results.push(result);
          const label = `${result.caseId}`;
          if (result.pass) {
            console.log(`PASS ${label} assertions=${result.assertions.length}`);
          } else {
            console.log(`FAIL ${label} failed=${result.failedAssertions.length}`);
            for (const failure of result.failedAssertions) {
              console.log(`  - ${failure.name}: ${failure.detail}`);
            }
          }
        }
      }
    }
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      server.kill('SIGTERM');
    }
  }

  const passed = results.filter((entry) => entry.pass).length;
  const failed = results.length - passed;
  const byPath = {};
  for (const result of results) {
    byPath[result.path] ??= { total: 0, passed: 0, failed: 0 };
    byPath[result.path].total += 1;
    byPath[result.path][result.pass ? 'passed' : 'failed'] += 1;
  }
  const totalAssertions = results.reduce((sum, entry) => sum + entry.assertions.length, 0);
  const failedAssertions = results.reduce((sum, entry) => sum + entry.failedAssertions.length, 0);
  const writesTotal = results.reduce((sum, entry) => sum + (entry.writes?.repoWrites ?? 0), 0);
  const pageErrorsTotal = results.reduce((sum, entry) => sum + entry.errors.page.length, 0);
  const consoleErrorsTotal = results.reduce((sum, entry) => sum + entry.errors.console.length, 0);
  const nonGetApiTotal = results.reduce((sum, entry) => sum + entry.api.nonGetApi, 0);
  const externalBlockedTotal = results.reduce((sum, entry) => sum + entry.externalBlocked, 0);
  const clearanceAll = results.flatMap((entry) => entry.clearance.map((item) => ({ caseId: entry.caseId, ...item })));
  const summary = {
    task: TASK,
    generatedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    base: BASE,
    matrix: { widths: WIDTHS, langs: LANGS, paths: ['A01', 'A03', 'A04', 'A06', 'A07', 'A08'] },
    evidenceDir,
    totals: {
      cases: results.length,
      passed,
      failed,
      assertions: totalAssertions,
      assertionsPassed: totalAssertions - failedAssertions,
      assertionsFailed: failedAssertions,
      repoWrites: writesTotal,
      pageErrors: pageErrorsTotal,
      consoleErrors: consoleErrorsTotal,
      nonGetApi: nonGetApiTotal,
      externalBlocked: externalBlockedTotal,
    },
    byPath,
    gaps,
    clearance: clearanceAll,
    screenshots: results.flatMap((entry) => entry.screenshots.map((shot) => ({ caseId: entry.caseId, ...shot }))),
    results,
  };
  const resultsFile = join(evidenceDir, 'results.json');
  await writeFile(resultsFile, JSON.stringify(summary, null, 2));
  console.log(`evidenceDir=${evidenceDir}`);
  console.log(`resultsFile=${resultsFile}`);
  try {
    await mkdir('/tmp/opencode', { recursive: true });
    const copyPath = '/tmp/opencode/jm-mocef-ia-browser-results-final.json';
    await writeFile(copyPath, JSON.stringify(summary, null, 2));
    console.log(`summaryCopy=${copyPath}`);
  } catch (error) {
    console.log(`summaryCopy=FAILED (${String(error?.message ?? error)})`);
  }
  console.log(`SUMMARY total=${results.length} passed=${passed} failed=${failed}`);
  for (const [path, entry] of Object.entries(byPath)) {
    console.log(`  ${path}: passed=${entry.passed}/${entry.total} failed=${entry.failed}`);
  }
  console.log(`assertions=${totalAssertions} passed=${totalAssertions - failedAssertions} failed=${failedAssertions}`);
  console.log(`writes=${writesTotal} pageErrors=${pageErrorsTotal} consoleErrors=${consoleErrorsTotal} nonGetApi=${nonGetApiTotal} externalBlocked=${externalBlockedTotal} durationMs=${summary.durationMs}`);
  console.log(`screenshots=${summary.screenshots.length}`);
  for (const shot of summary.screenshots) {
    console.log(`  screenshot ${shot.path}`);
  }
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error?.stack ?? error);
  process.exitCode = 1;
});
