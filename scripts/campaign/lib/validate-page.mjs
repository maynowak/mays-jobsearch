// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — campaign metadata / template validator.
// Pure synchronous checks, reused by preview validation, public emission tests
// and future release gates. Fail-closed: malformed input is reported, not fixed.

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BRAND_DOMAIN,
  BRAND_LINK,
  BRAND_NAME,
  CAMPAIGN_EN_ROUTE_PREFIX,
  CAMPAIGN_ROUTE_PREFIX,
  EXPECTED_MOTIF_IDS,
  PREVIEW_META_ROBOTS,
  PUBLIC_META_ROBOTS,
  SITE_ORIGIN,
} from './constants.mjs';
import { decodeHtmlEntities, stripTags } from './html.mjs';
import {
  DEFAULT_REPO_ROOT,
  getMotifAsset,
  getRouteEntityId,
  loadCampaignRegistries,
} from './registry.mjs';

export function isCampaignRoutePath(path) {
  return path === CAMPAIGN_ROUTE_PREFIX || path === CAMPAIGN_EN_ROUTE_PREFIX
    || path.startsWith(`${CAMPAIGN_ROUTE_PREFIX}/`) || path.startsWith(`${CAMPAIGN_EN_ROUTE_PREFIX}/`);
}

const BASELINE_ROUTE_PATHS = new Set([
  '/', '/ki-jobsuche', '/job-matching', '/bewerbungsverwaltung', '/lebenslauf-analyse', '/ats-analyse',
  '/berufsfelder/softwareentwicklung', '/berufsfelder/cloud-engineering', '/berufsfelder/it-administration',
  '/berufsfelder/devops', '/berufsfelder/it-security', '/berufsfelder/it-oeffentlicher-dienst',
  '/regionen/frankfurt-am-main', '/regionen/darmstadt', '/regionen/rhein-main', '/regionen/mainz',
  '/datenschutz', '/impressum', '/datenschutzprinzipien',
]);

function parseAttrs(tag) {
  const attrs = {};
  const body = tag.replace(/^<[a-zA-Z0-9-]+/, '').replace(/\/?>$/, '');
  const regex = /([a-zA-Z0-9:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = regex.exec(body))) {
    attrs[match[1].toLowerCase()] = decodeHtmlEntities(match[3] !== undefined ? match[3] : match[4]);
  }
  return attrs;
}

function parseTags(html, tagName) {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'gi'))].map((match) => parseAttrs(match[0]));
}

function getMeta(html, key, value) {
  return parseTags(html, 'meta').filter((attrs) => attrs[key] === value);
}

function getLinks(html) {
  return parseTags(html, 'link');
}

function getAnchors(html) {
  return [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].map((match) => ({
    attrs: parseAttrs(match[0]),
    text: stripTags(match[1]),
  }));
}

function decodeAttr(value) {
  return decodeHtmlEntities(value);
}

export function validateCampaignCss(css) {
  const findings = [];
  if (typeof css !== 'string' || css.trim().length === 0) {
    findings.push('campaign CSS is empty');
    return { ok: false, findings };
  }
  if (/@import\b/i.test(css)) findings.push('campaign CSS must not use @import');
  if (/url\(\s*["']?https?:\/\//i.test(css)) findings.push('campaign CSS must not load external URLs');
  if (/text-transform\s*:\s*uppercase/i.test(css)) findings.push('campaign CSS must keep natural capitalization (no uppercase transform)');
  if (!/min-height:\s*44px/.test(css)) findings.push('campaign CSS must define 44px minimum target size');
  if (!/:focus-visible/.test(css)) findings.push('campaign CSS must define :focus-visible styles');
  if (!/prefers-reduced-motion/.test(css)) findings.push('campaign CSS must respect prefers-reduced-motion');
  if (!/@media\s*\(max-width/.test(css)) findings.push('campaign CSS must include responsive breakpoints');
  return { ok: findings.length === 0, findings };
}

/**
 * Validates one rendered campaign document against route/content/assets context.
 */
export function validateCampaignPage({
  html,
  route,
  content,
  assets,
  routes,
  mode = 'preview',
  expectedIndexable = mode === 'public',
  hreflangLinks = [],
  candidateHrefs = {},
} = {}) {
  const findings = [];
  const add = (message) => findings.push(message);
  if (typeof html !== 'string' || !html.trim()) {
    return { ok: false, findings: ['HTML is empty'] };
  }
  if (!route || !content || !assets || !routes) {
    return { ok: false, findings: ['route/content/assets/routes context is required'] };
  }
  if (!html.startsWith('<!DOCTYPE html>')) add('missing HTML5 doctype');
  if (!/<meta[^>]+charset=["']?utf-8/i.test(html)) add('missing utf-8 charset');
  if (/[\u00c3\u00a2][\u0080-\u00bf]/.test(html)) add('mojibake byte sequence detected');
  if (!/<meta[^>]+name="viewport"[^>]+content="width=device-width, initial-scale=1"/i.test(html)) add('viewport meta missing');
  if (!/<html\b[^>]*\blang="(de|en)"/i.test(html)) add('html lang attribute missing');
  if (!new RegExp(`<html\\b[^>]*\\blang="${route.language}"`, 'i').test(html)) add('html lang does not match route language');

  const headMatch = html.match(/<head>([\s\S]*?)<\/head>/i);
  if (!headMatch) add('head element missing');
  const head = headMatch ? headMatch[1] : '';
  const body = html.replace(/<head>[\s\S]*?<\/head>/i, '');
  const decodedBodyText = stripTags(body);

  const titleMatch = head.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeAttr(stripTags(titleMatch[1])) : '';
  if (!title.trim()) add('title missing');
  if (!title.includes(BRAND_NAME)) add(`title must include ${BRAND_NAME}`);

  const descriptions = getMeta(head, 'name', 'description');
  if (descriptions.length !== 1) add(`expected exactly one meta description, got ${descriptions.length}`);
  if (descriptions[0] && descriptions[0].content.trim().length < 50) add('meta description is too short');
  const expectedTitleForEntity = content.hub?.id === getRouteEntityId(route)
    ? content.hub.metadata[route.language].title
    : content.motifs.find((motif) => motif.id === route.motifId)?.metadata[route.language].title;
  const expectedDescriptionForEntity = content.hub?.id === getRouteEntityId(route)
    ? content.hub.metadata[route.language].description
    : content.motifs.find((motif) => motif.id === route.motifId)?.metadata[route.language].description;
  if (expectedTitleForEntity && title !== expectedTitleForEntity) add('title does not match registry metadata');
  if (descriptions[0] && expectedDescriptionForEntity && descriptions[0].content !== expectedDescriptionForEntity) add('meta description does not match registry metadata');

  const robots = getMeta(head, 'name', 'robots');
  if (robots.length !== 1) add(`expected exactly one robots meta, got ${robots.length}`);
  const expectedRobots = expectedIndexable ? PUBLIC_META_ROBOTS : PREVIEW_META_ROBOTS;
  if (robots[0] && robots[0].content !== expectedRobots) add(`robots meta mismatch: got ${robots[0].content}, expected ${expectedRobots}`);
  if (expectedIndexable && /noindex/i.test(robots[0]?.content || '')) add('public page must not be noindex');
  if (!expectedIndexable && !/noindex/i.test(robots[0]?.content || '')) add('preview page must be noindex');

  const canonicals = getLinks(head).filter((link) => link.rel === 'canonical');
  if (canonicals.length !== 1) add(`expected exactly one canonical link, got ${canonicals.length}`);
  const canonicalExpected = `${SITE_ORIGIN}${route.path}`;
  if (canonicals[0] && canonicals[0].href !== canonicalExpected) add(`canonical mismatch: ${canonicals[0].href} != ${canonicalExpected}`);
  if (canonicals[0] && /[?#]/.test(canonicals[0].href)) add('canonical must not contain query/hash');
  if (/utm_/i.test(canonicals[0]?.href || '')) add('canonical must not contain UTM');

  const h1s = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  if (h1s.length !== 1) add(`expected exactly one h1, got ${h1s.length}`);
  if (h1s[0] && !stripTags(h1s[0][1])) add('h1 must not be empty');

  // OpenGraph / Twitter / versioned image contract.
  const og = (property) => getMeta(head, 'property', property)[0]?.content ?? null;
  const tw = (name) => getMeta(head, 'name', name)[0]?.content ?? null;
  const expectedTitle = expectedTitleForEntity;
  if (og('og:type') !== 'website') add('og:type must be website');
  if (og('og:site_name') !== BRAND_NAME) add('og:site_name mismatch');
  if (og('og:title') !== expectedTitle) add('og:title mismatch with registry metadata');
  if (og('og:description') !== expectedDescriptionForEntity) add('og:description mismatch with registry metadata');
  if (og('og:url') !== canonicalExpected) add('og:url must equal canonical');
  if (!['de_DE', 'en_US'].includes(og('og:locale'))) add('og:locale missing/invalid');
  const ogImage = og('og:image');
  if (!ogImage || !ogImage.startsWith(`${SITE_ORIGIN}/campaign-assets/`)) add('og:image must be an absolute versioned campaign-assets URL');
  if (ogImage && !/-v\d{2}\.(png|jpe?g|webp|svg)$/i.test(ogImage)) add('og:image must contain an immutable -vNN version segment');
  if (og('og:image:width') !== '1200' || og('og:image:height') !== '630') add('og:image dimensions must be 1200x630');
  if (!og('og:image:alt') || !og('og:image:alt').trim()) add('og:image:alt missing');
  if (tw('twitter:card') !== 'summary_large_image') add('twitter:card mismatch');
  if (tw('twitter:title') !== expectedTitle) add('twitter:title mismatch with registry metadata');
  if (tw('twitter:description') !== expectedDescriptionForEntity) add('twitter:description mismatch with registry metadata');
  if (tw('twitter:image') !== ogImage) add('twitter:image must equal og:image');
  if (!tw('twitter:image:alt') || tw('twitter:image:alt') !== og('og:image:alt')) add('twitter:image:alt must equal og:image:alt');

  // Hreflang: preview must never advertise unapproved alternates; public must match provided approved pairs.
  const hreflangs = getLinks(head).filter((link) => link.rel === 'alternate' && link.hreflang);
  if (mode === 'preview' && hreflangs.length > 0) add('preview must not emit hreflang alternates');
  if (mode === 'public') {
    for (const expected of hreflangLinks) {
      const found = hreflangs.find((link) => link.hreflang === expected.hreflang);
      if (!found || found.href !== expected.href) add(`missing/incorrect hreflang ${expected.hreflang}`);
    }
    if (hreflangs.length !== hreflangLinks.length) add(`hreflang count mismatch: ${hreflangs.length} != ${hreflangLinks.length}`);
  }

  // Visible brand link + domain + CTA + hub backlink.
  const anchors = getAnchors(body);
  const brandAnchors = anchors.filter((anchor) => anchor.attrs.href === BRAND_LINK);
  if (brandAnchors.length === 0) add('visible brand link to https://www.mays-job-matcher.app/ missing');
  if (!brandAnchors.some((anchor) => anchor.text.includes(BRAND_NAME))) add('brand link must visibly show Mays-Jobsearch');
  if (!decodedBodyText.includes(BRAND_NAME)) add('visible brand name missing from page text');
  if (!decodedBodyText.includes(BRAND_DOMAIN)) add('visible domain www.mays-job-matcher.app missing');

  const entity = route.kind === 'hub' ? content.hub : content.motifs.find((motif) => motif.id === route.motifId);
  const cta = entity.cta[route.language];
  const mainHtml = body.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || '';
  const mainAnchors = getAnchors(mainHtml);
  const ctaAnchors = mainAnchors.filter((anchor) => anchor.attrs.href === cta.target && anchor.text.includes(cta.label));
  if (ctaAnchors.length === 0) add(`thematic CTA missing in main content (${cta.label} -> ${cta.target})`);
  const hubLinks = anchors.filter((anchor) => anchor.attrs.href === route.parentHub);
  if (hubLinks.length === 0) add(`hub backlink missing (${route.parentHub})`);

  // Internal links must be known baseline/campaign routes or in-page anchors; no external links except brand/canonical.
  const knownCampaignPaths = new Set(routes.routes.map((r) => r.path));
  for (const anchor of anchors) {
    const href = anchor.attrs.href;
    if (!href) {
      add('anchor without href');
      continue;
    }
    if (!stripTags(anchor.text) && !anchor.attrs['aria-label']) add('anchor has empty accessible name');
    if (href === BRAND_LINK) continue;
    if (/^https?:\/\//i.test(href)) add(`unexpected external link: ${href}`);
    else if (href.startsWith('javascript:')) add('javascript: link forbidden');
    else if (href.startsWith('#')) {
      const id = href.slice(1);
      if (id && !new RegExp(`id="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(html)) add(`in-page anchor target missing: ${href}`);
    } else {
      const [basePath] = href.split('#');
      if (basePath.startsWith('/campaign-assets/')) add('unexpected direct asset anchor');
      else if (!BASELINE_ROUTE_PATHS.has(basePath) && !knownCampaignPaths.has(basePath)) add(`unknown internal link target: ${href}`);
      if (basePath.startsWith('/campaign')) add(`campaign route link should use registered path: ${href}`);
    }
  }

  // Hub-specific: all 13 motifs separately linked + all hub anchors present.
  if (route.kind === 'hub') {
    for (const motifId of EXPECTED_MOTIF_IDS) {
      const motifRoute = routes.routes.find((candidate) => candidate.kind === 'motif'
        && candidate.motifId === motifId && candidate.language === route.language);
      if (!motifRoute) {
        add(`hub missing motif route ${motifId}/${route.language}`);
        continue;
      }
      if (!anchors.some((anchor) => anchor.attrs.href === motifRoute.path)) add(`hub must link separately to motif ${motifId}`);
      const motif = content.motifs.find((candidate) => candidate.id === motifId);
      const anchorId = motif.hubAnchor.replace(/^#/, '');
      if (!new RegExp(`id="${anchorId}"`).test(html)) add(`hub anchor id missing: #${anchorId}`);
    }
    if (mode === 'preview' && !/Arbeitsstand|nicht owner-freigegeben/i.test(decodedBodyText)) {
      add('hub preview must visibly mark the placeholder/working state');
    }
    if (mode === 'public' && entity.copyDe) {
      const normalizedCopy = entity.copyDe.replace(/\s+/g, ' ').trim();
      if (!decodedBodyText.includes(normalizedCopy)) add('hub public copy is not rendered');
    }
  } else {
    // Motif page: visible/copy checks.
    const motif = entity;
    const copy = route.language === 'de' ? motif.copyDe : motif.copyEn;
    if (route.language === 'de') {
      const copyMatch = body.match(/<p class="motif-copy"[^>]*>([\s\S]*?)<\/p>/i);
      if (!copyMatch) add('motif copy paragraph missing');
      else if (decodeHtmlEntities(copyMatch[1]) !== copy) add('motif copy is not rendered verbatim');
    } else if (!copy) {
      add('EN motif copy missing (no invented EN)');
    }
    if (!decodedBodyText.includes(motif.title)) add('motif title missing from visible text');
    if (!decodedBodyText.includes(motif.subtitle)) add('motif subtitle missing from visible text');
    const candidate = assets.candidateAssets?.find((item) => item.motifId === motif.id);
    if (mode === 'preview' && candidate && candidateHrefs[motif.id]) {
      if (!html.includes(`src="${candidateHrefs[motif.id]}"`)) add(`preview candidate image missing for ${motif.id}`);
      if (!/<img\b[^>]*\balt="[^"]+"/i.test(html)) add('candidate image requires non-empty alt');
    }
    if (motif.id === 'P13') {
      if (!decodedBodyText.includes('In Entwicklung')) add('P13 must visibly show In Entwicklung');
      if (!/data-hr-status="in-development"/.test(html)) add('P13 must carry data-hr-status=in-development');
      if (/\bHR\b[^\n]{0,20}verfügbar/i.test(decodedBodyText)) {
        add('P13 must not claim HR availability');
      }
    }
  }

  // Preview/public shell markers.
  const bodyMode = body.match(/<body\b[^>]*data-campaign-mode="([^"]+)"/)?.[1];
  if (bodyMode !== mode) add(`body data-campaign-mode mismatch: ${bodyMode} != ${mode}`);
  if (mode === 'preview') {
    if (!html.includes('data-campaign-route-id="')) add('preview route id data attribute missing');
    if (!/<div class="preview-banner"/.test(html)) add('preview banner missing');
    if (!/Vorschau-Arbeitsstand/.test(decodedBodyText)) add('preview working-state notice missing');
    if (!/nicht indexierbar/i.test(decodedBodyText)) add('preview must state non-indexable status');
  } else {
    if (/class="preview-banner"/.test(html)) add('public page must not contain preview banner');
    if (/class="preview-note"/.test(html)) add('public page must not contain preview note');
  }

  // Accessibility / structural basics.
  if (!/<a class="skip-link" href="#main">/.test(html)) add('skip link to #main missing');
  if (!/<main id="main"/.test(html)) add('main landmark with id=main missing');
  if (!/<header class="site-header">/.test(html)) add('header landmark missing');
  if (!/<footer class="site-footer">/.test(html)) add('footer landmark missing');
  if (!/<nav\b[^>]*aria-label="/.test(html)) add('labelled navigation missing');
  for (const img of html.match(/<img\b[^>]*>/gi) || []) {
    if (!/\balt="[^"]+"/.test(img)) add('image without non-empty alt attribute');
  }

  // Security / forbidden integrations.
  if (/<script\b/i.test(html)) add('script tags are forbidden in campaign pages');
  if (/<iframe\b/i.test(html)) add('iframes are forbidden');
  if (/<form\b/i.test(html)) add('forms are forbidden');
  if (/<(object|embed|base)\b/i.test(html)) add('embedded/object/base tags are forbidden');
  if (/\son[a-z]+\s*=\s*["']/i.test(html)) add('inline event handlers are forbidden');
  if (/javascript:/i.test(html)) add('javascript: URLs are forbidden');
  if (/http-equiv=["']?refresh/i.test(html)) add('meta refresh is forbidden');
  for (const link of getLinks(head)) {
    if (link.rel === 'stylesheet' && /^https?:\/\//i.test(link.href || '')) add('external stylesheet is forbidden');
    if (link.rel === 'preload' || link.rel === 'preconnect' || link.rel === 'dns-prefetch') add(`unexpected resource hint: ${link.rel}`);
  }
  if (/@import\b|url\(\s*["']?https?:\/\//i.test(html)) add('external CSS import/url is forbidden');

  return { ok: findings.length === 0, findings };
}

export function validatePreviewDirectory({ dir, root = DEFAULT_REPO_ROOT } = {}) {
  const base = resolve(root, dir);
  const manifestPath = resolve(base, 'campaign-preview-manifest.json');
  if (!existsSync(manifestPath)) {
    return { ok: false, findings: [`preview manifest missing: ${manifestPath}`] };
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const findings = [];
  if (manifest.mode !== 'preview') findings.push('manifest mode must be preview');
  if (manifest.publicationAuthorized !== false) findings.push('preview manifest publicationAuthorized must be false');
  if (manifest.publicWrites !== 0) findings.push('preview manifest publicWrites must be 0');
  if (manifest.gates?.publicationEligible !== 0 || manifest.gates?.sitemapEligible !== 0 || manifest.gates?.indexNowEligible !== 0) {
    findings.push('preview manifest must show zero eligible routes');
  }
  const bundle = loadCampaignRegistries();
  const routesByPath = new Map(bundle.routes.routes.map((route) => [route.path, route]));
  const candidateHrefs = Object.fromEntries((manifest.assetPlan?.visualCandidates || []).map((candidate) => [candidate.motifId, `/${candidate.previewPath}`]));
  for (const relPath of manifest.structuralRoutes?.renderedPaths || []) {
    const route = routesByPath.get(relPath);
    if (!route) {
      findings.push(`manifest route not in registry: ${relPath}`);
      continue;
    }
    const htmlPath = resolve(base, relPath.replace(/^\//, ''), 'index.html');
    if (!existsSync(htmlPath)) {
      findings.push(`preview HTML missing: ${relPath}`);
      continue;
    }
    const html = readFileSync(htmlPath, 'utf8');
    const result = validateCampaignPage({
      html,
      route,
      content: bundle.content,
      assets: bundle.assets,
      routes: bundle.routes,
      mode: 'preview',
      expectedIndexable: false,
      hreflangLinks: [],
      candidateHrefs,
    });
    findings.push(...result.findings.map((finding) => `${route.routeId}: ${finding}`));
  }
  const cssPath = resolve(base, 'campaign/campaign.css');
  if (!existsSync(cssPath)) findings.push('preview campaign.css missing');
  else findings.push(...validateCampaignCss(readFileSync(cssPath, 'utf8')).findings.map((finding) => `CSS: ${finding}`));
  const rendered = manifest.structuralRoutes?.renderedRouteIds || [];
  if (rendered.length !== 14) findings.push(`expected 14 rendered DE routes, got ${rendered.length}`);
  if (manifest.structuralRoutes?.blockedEn !== 14) findings.push('expected 14 blocked EN route records');
  return { ok: findings.length === 0, findings, manifest };
}
