#!/usr/bin/env node
// MAYS-MARKETING-CAMPAIGN-01-WAVE-B1 — browser acceptance harness.
// Runs all 14 DE preview pages x 5 viewports = 70 combinations locally.
// Preview only: no production request, no public writes, no deployment.

import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { DEFAULT_REPO_ROOT, loadCampaignRegistries } from '../../scripts/campaign/lib/registry.mjs';
import { generatePreview } from '../../scripts/campaign/generate.mjs';

const WIDTHS = [
  { width: 320, label: 'small-smartphone' },
  { width: 390, label: 'smartphone' },
  { width: 430, label: 'large-smartphone' },
  { width: 768, label: 'tablet' },
  { width: 1440, label: 'desktop' },
];
const BRAND_LINK = 'https://www.mays-job-matcher.app/';
const BRAND_NAME = 'Mays-Jobsearch';
const BRAND_DOMAIN = 'www.mays-job-matcher.app';
const SELECTED_EVIDENCE = {
  hub: { desktop: true, mobile: true, responsive: [320, 768] },
  p01: { desktop: true, mobile: true, responsive: [320, 768] },
  p02: { desktop: true, mobile: true },
  p04: { desktop: true, mobile: true },
  p08: { desktop: true, mobile: true },
  p11: { desktop: true, mobile: true },
  p13: { desktop: true, mobile: true },
};

function parseArgs(argv) {
  const args = {
    matrix: join(DEFAULT_REPO_ROOT, 'docs/marketing/campaign-01/wave-b1/BROWSER-ACCEPTANCE-MATRIX.json'),
    evidenceDir: join(DEFAULT_REPO_ROOT, 'docs/marketing/campaign-01/wave-b1/evidence'),
    previewDir: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--matrix') args.matrix = resolve(argv[++i]);
    else if (argv[i] === '--evidence-dir') args.evidenceDir = resolve(argv[++i]);
    else if (argv[i] === '--preview-dir') args.previewDir = resolve(argv[++i]);
    else if (argv[i] === '--help' || argv[i] === '-h') args.help = true;
    else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return args;
}

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16));
}
function luminance([r, g, b]) {
  const channels = [r, g, b].map((value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
function contrastRatio(foreground, background) {
  const l1 = luminance(hexToRgb(foreground));
  const l2 = luminance(hexToRgb(background));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

const contrastChecks = {
  creamOnInk: contrastRatio('#f6edda', '#061b23'),
  mutedOnInk: contrastRatio('#adc4c8', '#061b23'),
  brassSoftOnInk: contrastRatio('#e6cf9a', '#061b23'),
  turquoiseSoftOnInk: contrastRatio('#a5f3fc', '#061b23'),
  inkOnTurquoise: contrastRatio('#061b23', '#22d3ee'),
};
const contrastPass = Object.values(contrastChecks).every((ratio) => ratio >= 4.5);

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function startStaticServer(root) {
  const server = createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    } catch {
      res.writeHead(400);
      res.end('bad request');
      return;
    }
    let file = resolve(root, `.${pathname}`);
    if (!file.startsWith(resolve(root))) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((resolvePromise) => {
    server.listen(0, '127.0.0.1', () => resolvePromise({ server, port: server.address().port }));
  });
}

function routeEvidenceKey(route) {
  if (route.kind === 'hub') return 'hub';
  return route.motifId.toLowerCase();
}

function selectedScreenshotKind(route, width) {
  const key = routeEvidenceKey(route);
  const selection = SELECTED_EVIDENCE[key];
  if (!selection) return null;
  if (width === 1440 && selection.desktop) return 'desktop';
  if (width === 390 && selection.mobile) return 'mobile';
  if (selection.responsive?.includes(width)) return 'responsive';
  return null;
}

async function inspectCombination(page, route, expected) {
  return page.evaluate(({ routePath, expectedCta, expectedHub, isHub, isP13, brandLink, brandName, brandDomain }) => {
    const visible = (el) => {
      if (!el) return false;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0;
    };
    const rectInfo = (el) => {
      const rect = el.getBoundingClientRect();
      return { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) };
    };
    const findings = [];
    const main = document.querySelector('main#main');
    const mainAnchors = main ? [...main.querySelectorAll('a[href]')] : [];
    const allAnchors = [...document.querySelectorAll('a[href]')];
    const visibleAnchors = allAnchors.filter(visible);
    const brandAnchors = visibleAnchors.filter((a) => a.getAttribute('href') === brandLink);
    const brandTextOk = brandAnchors.some((a) => (a.textContent || '').includes(brandName));
    const domainVisible = (document.body.innerText || '').includes(brandDomain);
    const brandVisible = brandAnchors.length > 0 && brandTextOk && domainVisible;
    const brandPointer = brandAnchors.length > 0 ? (() => {
      const a = brandAnchors[0];
      const r = a.getBoundingClientRect();
      const hit = document.elementFromPoint(Math.min(window.innerWidth - 1, r.left + r.width / 2), Math.min(window.innerHeight - 1, r.top + r.height / 2));
      return Boolean(hit && (hit === a || a.contains(hit)));
    })() : false;
    const ctaAnchor = mainAnchors.find((a) => visible(a) && a.getAttribute('href') === expectedCta.target && (a.textContent || '').includes(expectedCta.label));
    const hubAnchors = allAnchors.filter((a) => a.getAttribute('href') === expectedHub && visible(a));
    const hubLinkVisible = hubAnchors.length > 0;
    const motifLinks = isHub
      ? [...new Set(mainAnchors.map((a) => a.getAttribute('href')).filter((href) => /^\/wehe-du-benutzt-es\/[a-z-]+$/.test(href || '')))]
      : [];
    const p13LabelVisible = isP13 ? (document.body.innerText || '').includes('In Entwicklung') : true;
    const previewBanner = Boolean(document.querySelector('.preview-banner'));
    const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') || null;
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || null;
    const h1s = [...document.querySelectorAll('h1')].map((el) => (el.textContent || '').trim()).filter(Boolean);
    const images = [...document.images];
    const brokenImages = images.filter((img) => !img.complete || img.naturalWidth === 0).length;
    const imagesWithoutAlt = images.filter((img) => !(img.getAttribute('alt') || '').trim()).length;
    const roleImgWithoutLabel = [...document.querySelectorAll('[role="img"]')].filter((el) => !(el.getAttribute('aria-label') || '').trim()).length;
    const placeholderCount = document.querySelectorAll('.projection-placeholder[role="img"]').length;
    const candidateImageCount = images.filter((img) => (img.getAttribute('src') || '').includes('/campaign-assets/preview/')).length;
    const touchTargetViolations = [];
    for (const el of [...document.querySelectorAll('a[href], button')]) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.height < 43.5 || r.width < 43.5) {
        touchTargetViolations.push({ tag: el.tagName, text: (el.textContent || '').trim().slice(0, 40), href: el.getAttribute('href'), ...rectInfo(el) });
      }
    }
    const clippedText = [];
    for (const el of [...document.querySelectorAll('h1, h2, h3, p')]) {
      if (!visible(el)) continue;
      if (el.scrollWidth > el.clientWidth + 2) clippedText.push({ tag: el.tagName, text: (el.textContent || '').trim().slice(0, 50), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
    }
    const overlapPairs = [];
    const overlapEls = [...document.querySelectorAll('h1, h2, h3, p, .actions, .hero__visual')].filter(visible);
    for (let i = 0; i < overlapEls.length; i += 1) {
      for (let j = i + 1; j < overlapEls.length; j += 1) {
        const a = overlapEls[i];
        const b = overlapEls[j];
        if (a.contains(b) || b.contains(a)) continue;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const ix = Math.max(0, Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left));
        const iy = Math.max(0, Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top));
        if (ix * iy > 8) overlapPairs.push({ a: a.tagName + ':' + (a.textContent || '').trim().slice(0, 24), b: b.tagName + ':' + (b.textContent || '').trim().slice(0, 24), area: Math.round(ix * iy) });
      }
    }
    const checks = {
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      h1Count: h1s.length,
      h1: h1s[0] || '',
      titleOk: Boolean(document.title && document.title.includes(brandName)),
      robotsNoindex: robots === 'noindex,nofollow',
      canonicalOk: canonical === `https://www.mays-job-matcher.app${routePath}`,
      previewBanner,
      brandVisible,
      brandTextOk,
      domainVisible,
      brandPointerTarget: brandPointer,
      brandLinkCount: brandAnchors.length,
      ctaVisible: Boolean(ctaAnchor),
      hubLinkVisible,
      motifLinksCount: isHub ? motifLinks.length : null,
      p13LabelVisible,
      imageCount: images.length,
      brokenImages,
      imagesWithoutAlt,
      roleImgWithoutLabel,
      placeholderCount,
      candidateImageCount,
      touchTargetViolationCount: touchTargetViolations.length,
      touchTargetViolations: touchTargetViolations.slice(0, 10),
      clippedTextCount: clippedText.length,
      clippedText: clippedText.slice(0, 10),
      overlapCount: overlapPairs.length,
      overlaps: overlapPairs.slice(0, 10),
    };
    if (checks.horizontalOverflow) findings.push(`horizontal overflow ${checks.scrollWidth}>${checks.clientWidth}`);
    if (checks.h1Count !== 1) findings.push(`h1 count ${checks.h1Count}`);
    if (!checks.titleOk) findings.push('title missing brand');
    if (!checks.robotsNoindex) findings.push(`robots not noindex: ${robots}`);
    if (!checks.canonicalOk) findings.push(`canonical mismatch: ${canonical}`);
    if (!checks.previewBanner) findings.push('preview banner missing');
    if (!brandVisible) findings.push('visible brand/domain missing');
    if (!brandPointer) findings.push('brand link not pointer-targetable');
    if (!checks.ctaVisible) findings.push('thematic CTA not visible in main');
    if (!hubLinkVisible) findings.push('hub backlink not visible');
    if (isHub && checks.motifLinksCount !== 13) findings.push(`hub motif links ${checks.motifLinksCount}`);
    if (!p13LabelVisible) findings.push('P13 In Entwicklung label missing');
    if (brokenImages) findings.push(`broken images ${brokenImages}`);
    if (imagesWithoutAlt) findings.push(`images without alt ${imagesWithoutAlt}`);
    if (roleImgWithoutLabel) findings.push(`role=img without aria-label ${roleImgWithoutLabel}`);
    if (touchTargetViolations.length) findings.push(`touch target violations ${touchTargetViolations.length}`);
    if (clippedText.length) findings.push(`clipped text ${clippedText.length}`);
    if (overlapPairs.length) findings.push(`overlap pairs ${overlapPairs.length}`);
    return { checks, findings };
  }, {
    routePath: route.path,
    expectedCta: expected.cta,
    expectedHub: route.parentHub,
    isHub: route.kind === 'hub',
    isP13: route.motifId === 'P13',
    brandLink: BRAND_LINK,
    brandName: BRAND_NAME,
    brandDomain: BRAND_DOMAIN,
  });
}

async function keyboardCheck(page) {
  await page.evaluate(() => { document.body.focus(); });
  const result = { skipLinkFocusable: false, focusIndicatorVisible: false, brandReachable: false, activePath: [] };
  for (let i = 0; i < 30; i += 1) {
    await page.keyboard.press('Tab');
    const active = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const style = getComputedStyle(el);
      return {
        tag: el.tagName,
        href: el.getAttribute?.('href') || null,
        className: el.className || '',
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineColor: style.outlineColor,
      };
    });
    if (!active) break;
    result.activePath.push(`${active.tag}:${active.href || active.className}`);
    if ((active.className || '').includes('skip-link')) {
      result.skipLinkFocusable = true;
      result.focusIndicatorVisible = active.outlineStyle !== 'none' && Number.parseFloat(active.outlineWidth) >= 2;
    }
    if (active.href === BRAND_LINK) {
      result.brandReachable = true;
      result.brandFocusIndicatorVisible = active.outlineStyle !== 'none' && Number.parseFloat(active.outlineWidth) >= 2;
      break;
    }
  }
  return result;
}

export async function runBrowserAcceptance(args = parseArgs(process.argv.slice(2))) {
  if (args.help) {
    console.log('Usage: node tests/campaign/browser-acceptance.mjs [--matrix path] [--evidence-dir path]');
    return 0;
  }
  const bundle = loadCampaignRegistries();
  const deRoutes = bundle.routes.routes.filter((route) => route.language === 'de');
  if (deRoutes.length !== 14) throw new Error(`expected 14 DE routes, got ${deRoutes.length}`);
  const tempBase = mkdtempSync('/tmp/opencode/waveb1-browser-');
  const previewDir = args.previewDir || join(tempBase, 'preview');
  generatePreview({ outDir: previewDir, root: DEFAULT_REPO_ROOT });
  const { server, port } = await startStaticServer(previewDir);
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const combinations = [];
  const selectedEvidence = [];

  try {
    for (const viewport of WIDTHS) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.width >= 768 ? 1000 : 844 }, deviceScaleFactor: 1 });
      for (const route of deRoutes) {
        const page = await context.newPage();
        const consoleErrors = [];
        const pageErrors = [];
        const requests = [];
        page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
        page.on('pageerror', (error) => pageErrors.push(String(error)));
        page.on('request', (request) => requests.push(request.url()));
        const url = `${baseUrl}${route.path}/`;
        const response = await page.goto(url, { waitUntil: 'networkidle' });
        const entity = route.kind === 'hub' ? bundle.content.hub : bundle.content.motifs.find((m) => m.id === route.motifId);
        const expected = { cta: entity.cta.de };
        const inspected = await inspectCombination(page, route, expected);
        const keyboard = await keyboardCheck(page);
        const externalRequests = requests.filter((requestUrl) => !requestUrl.startsWith(baseUrl));
        const findings = [...inspected.findings];
        if (response?.status() !== 200) findings.push(`HTTP ${response?.status()}`);
        if (consoleErrors.length) findings.push(`console errors ${consoleErrors.length}`);
        if (pageErrors.length) findings.push(`page errors ${pageErrors.length}`);
        if (externalRequests.length) findings.push(`external requests ${externalRequests.length}`);
        if (!keyboard.brandReachable) findings.push('brand link not keyboard reachable');
        if (!keyboard.focusIndicatorVisible) findings.push('focus indicator missing on skip link');
        if (!keyboard.brandFocusIndicatorVisible) findings.push('focus indicator missing on brand link');
        const screenshotKind = selectedScreenshotKind(route, viewport.width);
        let screenshot = null;
        if (screenshotKind) {
          const key = routeEvidenceKey(route);
          const dir = join(args.evidenceDir, screenshotKind);
          mkdirSync(dir, { recursive: true });
          const filename = `${key}-${viewport.width}.png`;
          const file = join(dir, filename);
          await page.screenshot({ path: file, fullPage: true });
          const relativeFile = join(screenshotKind, filename).replaceAll('\\', '/');
          const sha256 = createHash('sha256').update(readFileSync(file)).digest('hex');
          screenshot = { relativePath: relativeFile, viewport: screenshotKind, width: viewport.width, bytes: statSync(file).size, sha256 };
          selectedEvidence.push({
            motif: key,
            routeId: route.routeId,
            path: route.path,
            viewport: screenshotKind,
            width: viewport.width,
            file: relativeFile,
            bytes: screenshot.bytes,
            sha256,
            purpose: 'technical acceptance preview evidence; not final visual approval',
          });
        }
        combinations.push({
          id: `${route.routeId}@${viewport.width}`,
          routeId: route.routeId,
          motif: routeEvidenceKey(route),
          path: route.path,
          viewport: viewport.label,
          width: viewport.width,
          status: response?.status() ?? null,
          passed: findings.length === 0,
          checks: {
            ...inspected.checks,
            consoleErrors,
            pageErrors,
            externalRequests,
            keyboard,
          },
          findings,
          screenshot,
        });
        await page.close();
      }
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolvePromise) => server.close(resolvePromise));
    rmSync(tempBase, { recursive: true, force: true });
  }

  const passed = combinations.filter((c) => c.passed).length;
  const failed = combinations.length - passed;
  const pages = [...new Set(combinations.map((c) => c.routeId))];
  const brandPassedPages = pages.filter((routeId) => combinations.filter((c) => c.routeId === routeId).every((c) => c.checks.brandVisible && c.checks.brandPointerTarget && c.checks.keyboard.brandReachable));
  const matrix = {
    schemaVersion: 1,
    taskId: 'MAYS-MARKETING-CAMPAIGN-01-WAVE-B1',
    mode: 'BROWSER_TECHNICAL_ACCEPTANCE_PREVIEW_ONLY',
    generatedAt: new Date().toISOString(),
    previewDirTemporary: true,
    publicWrites: 0,
    environment: {
      node: process.version,
      browser: 'Playwright Chromium (/usr/bin/google-chrome)',
      widths: WIDTHS,
    },
    contrastChecks,
    contrastPass,
    totals: {
      routes: deRoutes.length,
      viewports: WIDTHS.length,
      expectedCombinations: deRoutes.length * WIDTHS.length,
      executed: combinations.length,
      passed,
      failed,
    },
    brandLinkAcceptance: {
      pagesChecked: pages.length,
      pagesPassed: brandPassedPages.length,
      visibleBrand: BRAND_NAME,
      visibleDomain: BRAND_DOMAIN,
      brandLinkTarget: BRAND_LINK,
      keyboardReachableCombinations: combinations.filter((c) => c.checks.keyboard.brandReachable).length,
      pointerTargetCombinations: combinations.filter((c) => c.checks.brandPointerTarget).length,
      combinationsPassed: combinations.filter((c) => c.checks.brandVisible && c.checks.brandPointerTarget && c.checks.keyboard.brandReachable).length,
    },
    combinations,
    selectedEvidence,
  };
  mkdirSync(resolve(args.matrix, '..'), { recursive: true });
  writeFileSync(args.matrix, `${JSON.stringify(matrix, null, 2)}\n`, 'utf8');
  mkdirSync(args.evidenceDir, { recursive: true });
  writeFileSync(join(args.evidenceDir, 'EVIDENCE_INDEX.json'), `${JSON.stringify({
    schemaVersion: 1,
    taskId: 'MAYS-MARKETING-CAMPAIGN-01-WAVE-B1',
    status: 'PREPARED_FOR_SIGNED_CHECKPOINT_NOT_FINAL_VISUAL_APPROVAL',
    finalVisualApproval: 'NOT_GRANTED',
    selectedCount: selectedEvidence.length,
    selected: selectedEvidence,
  }, null, 2)}\n`, 'utf8');
  console.log(`Browser acceptance: ${passed}/${combinations.length} passed, ${failed} failed; brand link pages ${brandPassedPages.length}/${pages.length}; selected screenshots ${selectedEvidence.length}`);
  return failed === 0 && contrastPass ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(DEFAULT_REPO_ROOT, 'tests/campaign/browser-acceptance.mjs')) {
  runBrowserAcceptance().then((code) => process.exit(code)).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
