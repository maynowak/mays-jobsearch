#!/usr/bin/env node
/**
 * C00-C — SEO gate on the actual build artifacts.
 *
 * Reads the files Vite emits into `dist/` and validates every public sitemap
 * route: one non-empty H1, title, exactly one description, self canonical,
 * decoded OpenGraph values, indexable robots and valid UTF-8. It also refuses
 * a stale build: the referenced bundle must contain the current package version.
 *
 * Exit codes: 0 = all routes pass, 1 = findings, 2 = malformed input.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isCampaignRoutePath, validateCampaignPage } from '../campaign/lib/validate-page.mjs';
import { loadCampaignRegistries } from '../campaign/lib/registry.mjs';
import { evaluateRoute } from '../campaign/lib/gates.mjs';
import { getApprovedHreflangLinks } from './public-routes.mjs';

export const DEFAULT_ORIGIN = 'https://www.mays-job-matcher.app';

// Baseline routes kept for unit fixtures. The runtime gate discovers the
// actual public routes from the built sitemap, so PR #142's ten additional
// pages are validated automatically after merge without hardcoding them here.
export const PUBLIC_ROUTES = [
  '/',
  '/ki-jobsuche',
  '/job-matching',
  '/bewerbungsverwaltung',
  '/lebenslauf-analyse',
  '/ats-analyse',
  '/datenschutz',
  '/impressum',
  '/datenschutzprinzipien',
];

/**
 * Reads all public routes from the built sitemap. This makes the gate
 * forward-compatible with new public pages (for example the ten Orchestra C
 * role/regional pages in PR #142) while still failing closed on a missing or
 * malformed sitemap.
 * @returns {{routes: string[], findings: string[]}}
 */
export function readSitemapRoutes({ dist, origin = DEFAULT_ORIGIN } = {}) {
  const findings = [];
  if (!dist) return { routes: [], findings: ['dist directory is missing'] };
  const sitemapPath = join(dist, 'sitemap.xml');
  if (!existsSync(sitemapPath)) return { routes: [], findings: ['sitemap.xml is missing from the build'] };
  const xml = readFileSync(sitemapPath, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((match) => match[1].trim());
  if (!locs.length) return { routes: [], findings: ['sitemap.xml contains no <loc> entries'] };
  const routes = [];
  const seen = new Set();
  for (const loc of locs) {
    let parsed;
    try {
      parsed = new URL(loc);
    } catch {
      findings.push(`sitemap contains invalid URL: ${loc}`);
      continue;
    }
    if (parsed.origin !== origin) {
      findings.push(`sitemap URL has unexpected origin: ${loc}`);
      continue;
    }
    if (parsed.search || parsed.hash) {
      findings.push(`sitemap URL must not contain query or hash: ${loc}`);
      continue;
    }
    const route = parsed.pathname;
    if (seen.has(route)) {
      findings.push(`sitemap contains duplicate route: ${route}`);
      continue;
    }
    seen.add(route);
    routes.push(route);
  }
  return { routes, findings };
}

/** Legal pages are public and indexable but intentionally have no OpenGraph. */
const LEGAL_ROUTES = new Set(['/datenschutz', '/impressum', '/datenschutzprinzipien']);

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const ENTITY_PATTERN = /&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi;
const ENTITY_TEST = /&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/i;
const decodeOnce = (value) => value.replace(ENTITY_PATTERN, (entity) => {
  const body = entity.slice(1, -1).toLowerCase();
  if (body.startsWith('#x')) return String.fromCodePoint(parseInt(body.slice(2), 16));
  if (body.startsWith('#')) return String.fromCodePoint(parseInt(body.slice(1), 10));
  return NAMED_ENTITIES[body] ?? entity;
});

const attr = (html, selector) => {
  // selector: {tag, name, value}
  const { tag = 'meta', name, value } = selector;
  const re = new RegExp(`<${tag}[^>]*${name}="${value}"[^>]*>`, 'i');
  const found = html.match(re);
  if (!found) return null;
  const content = found[0].match(/content="([^"]*)"/i);
  return content ? content[1] : null;
};

/**
 * Validates one rendered page.
 * @returns {{findings: string[], info: Record<string, unknown>}}
 */
export function validateHtml({ route, html, origin = DEFAULT_ORIGIN }) {
  const findings = [];
  const info = { route };

  // 1. UTF-8 must be valid and declared.
  if (!/<meta[^>]+charset=["']?utf-8/i.test(html)) findings.push('missing utf-8 charset declaration');
  if (/[\u00c3\u00e2][\u0080-\u00bf]/.test(html)) findings.push('mojibake sequence detected in source');

  // 2. Exactly one non-empty H1 (the crawler-visible main heading).
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  info.h1Count = h1s.length;
  if (h1s.length === 0) findings.push('missing h1');
  else if (h1s.length > 1) findings.push(`duplicate h1 (${h1s.length})`);
  else {
    const text = decodeOnce(h1s[0][1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    info.h1 = text;
    if (text.length < 5) findings.push('h1 is empty or too short');
  }

  // 3. Title and description.
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '';
  info.title = title;
  if (!title) findings.push('missing title');
  const descs = [...html.matchAll(/<meta[^>]+name="description"[^>]*>/gi)];
  if (descs.length !== 1) findings.push(`expected exactly one description, found ${descs.length}`);
  else if ((attr(html, { name: 'name', value: 'description' }) ?? '').trim().length < 30) findings.push('description too short');

  // 4. Self canonical.
  const canonical = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i)?.[1] ?? null;
  info.canonical = canonical;
  if (!canonical) findings.push('missing canonical');
  else if (canonical !== `${origin}${route}`) findings.push(`canonical mismatch: ${canonical} !== ${origin}${route}`);

  // 5. OpenGraph values must exist and be decoded exactly once. Legal pages
  //    are deliberately without OpenGraph (they are not share targets).
  for (const prop of LEGAL_ROUTES.has(route) ? [] : ['og:title', 'og:description', 'og:site_name']) {
    const raw = attr(html, { name: 'property', value: prop });
    if (raw === null) { findings.push(`missing ${prop}`); continue; }
    if (raw.trim().length === 0) { findings.push(`${prop} is empty`); continue; }
    if (/&amp;(amp|lt|gt|quot|apos|#[0-9]+|#x[0-9a-f]+);/i.test(raw)) findings.push(`${prop} is double-encoded`);
    if (/[\u00c3\u00a2][\u0080-\u00bf]/.test(raw)) findings.push(`${prop} contains mojibake`);
    const decoded = decodeOnce(raw);
    if (ENTITY_TEST.test(decoded)) findings.push(`${prop} is double-encoded`);
  }

  // 6. Robots.
  const robots = attr(html, { name: 'name', value: 'robots' }) ?? '';
  info.robots = robots;
  // \bindex\b must not match inside "noindex".
  if (!/\bindex\b/i.test(robots)) findings.push(`robots does not allow indexing: "${robots}"`);
  if (/\bnoindex\b/i.test(robots)) findings.push(`robots does not allow indexing: "${robots}"`);

  return { findings, info };
}

/** Maps a public route to its emitted file inside dist/. */
export function routeToFile(distDir, route) {
  return route === '/' ? join(distDir, 'index.html') : join(distDir, route.slice(1), 'index.html');
}

function parseArgs(argv) {
  const opts = { root: process.cwd(), dist: null, origin: DEFAULT_ORIGIN };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--root') opts.root = resolve(argv[++i] ?? '.');
    else if (arg === '--dist') opts.dist = resolve(argv[++i] ?? '');
    else if (arg === '--origin') opts.origin = argv[++i] ?? DEFAULT_ORIGIN;
    else if (arg === '--help') { console.log('usage: validate-build-artifacts.mjs [--root dir] [--dist dir] [--origin url]'); return null; }
    else { console.error(`malformed: unknown argument ${arg}`); process.exit(2); }
  }
  opts.dist = opts.dist ?? join(opts.root, 'dist');
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts) return 0;
  if (!existsSync(opts.dist)) {
    console.error(`SEO build gate: FAIL — ${opts.dist} is missing; run npm run build first`);
    return 1;
  }

  const findings = [];
  const discovery = readSitemapRoutes({ dist: opts.dist, origin: opts.origin });
  findings.push(...discovery.findings);
  let campaignBundle = null;
  for (const route of discovery.routes) {
    const file = routeToFile(opts.dist, route);
    if (!existsSync(file)) { findings.push(`${route}: build artifact missing (${file})`); continue; }
    let html;
    try { html = readFileSync(file).toString('utf8'); }
    catch { findings.push(`${route}: not readable as UTF-8`); continue; }
    const result = validateHtml({ route, html, origin: opts.origin });
    for (const finding of result.findings) findings.push(`${route}: ${finding}`);
    if (isCampaignRoutePath(route)) {
      campaignBundle = campaignBundle || loadCampaignRegistries({ root: opts.root });
      const routeRecord = campaignBundle.routes.routes.find((candidate) => candidate.path === route);
      if (!routeRecord) findings.push(`${route}: campaign route is not registered`);
      else {
        const eligibility = evaluateRoute(routeRecord, campaignBundle.routes.releaseApproval);
        if (!eligibility.eligibleForPublication) {
          findings.push(`${route}: campaign route is not publication-eligible (${eligibility.excludedReasons.join(' | ')})`);
        }
        const check = validateCampaignPage({
          html,
          route: routeRecord,
          content: campaignBundle.content,
          assets: campaignBundle.assets,
          routes: campaignBundle.routes,
          mode: 'public',
          expectedIndexable: true,
          hreflangLinks: getApprovedHreflangLinks(routeRecord, campaignBundle.routes),
          candidateHrefs: {},
        });
        for (const finding of check.findings) findings.push(`${route}: ${finding}`);
      }
    }
  }

  // Stale build: the bundle named by dist/index.html must carry this version.
  const version = JSON.parse(readFileSync(join(opts.root, 'package.json'), 'utf8')).version;
  const indexHtml = existsSync(join(opts.dist, 'index.html')) ? readFileSync(join(opts.dist, 'index.html'), 'utf8') : '';
  const bundle = indexHtml.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
  if (!bundle) findings.push('/: no JavaScript bundle referenced by the build');
  else {
    const bundlePath = join(opts.dist, bundle.replace(/^\//, ''));
    if (!existsSync(bundlePath)) findings.push(`/: referenced bundle ${bundle} is missing`);
    else if (!readFileSync(bundlePath, 'utf8').includes(version)) findings.push(`/: build is stale — bundle does not contain version ${version}`);
  }

  if (findings.length) {
    console.error(`SEO build gate: FAIL — ${findings.length} finding(s)`);
    for (const finding of findings) console.error(`  - ${finding}`);
    return 1;
  }
  console.log(`SEO build gate: PASS — ${discovery.routes.length} sitemap routes, version ${version}`);
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exit(main());
}
