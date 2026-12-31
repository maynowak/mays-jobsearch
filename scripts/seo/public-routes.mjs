// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — shared registry-driven SEO route truth.
// Preserves the 19 baseline public routes exactly and appends only campaign
// routes that pass PG01–PG07 with explicit release approval. In Wave B the
// approved campaign count is zero, so every consumer still sees 19 routes.

import { loadCampaignRegistries } from '../campaign/lib/registry.mjs';
import { evaluateRegistry } from '../campaign/lib/gates.mjs';

export const SITE_HOST = 'www.mays-job-matcher.app';
export const SITE_ORIGIN = `https://${SITE_HOST}`;

// Order is preserved from the existing indexnow contract (legal routes last).
export const BASELINE_PUBLIC_ROUTES = [
  '/',
  '/ki-jobsuche',
  '/job-matching',
  '/bewerbungsverwaltung',
  '/lebenslauf-analyse',
  '/ats-analyse',
  '/berufsfelder/softwareentwicklung',
  '/berufsfelder/cloud-engineering',
  '/berufsfelder/it-administration',
  '/berufsfelder/devops',
  '/berufsfelder/it-security',
  '/berufsfelder/it-oeffentlicher-dienst',
  '/regionen/frankfurt-am-main',
  '/regionen/darmstadt',
  '/regionen/rhein-main',
  '/regionen/mainz',
  '/datenschutz',
  '/impressum',
  '/datenschutzprinzipien',
];

// Sitemap order and lastmod values preserve the checked-in baseline XML.
export const BASELINE_SITEMAP_ENTRIES = [
  { path: '/', lastmod: '2026-12-09', changefreq: 'monthly', priority: 1.0 },
  { path: '/ki-jobsuche', lastmod: '2026-12-09', changefreq: 'monthly', priority: 0.9 },
  { path: '/job-matching', lastmod: '2026-12-09', changefreq: 'monthly', priority: 0.8 },
  { path: '/bewerbungsverwaltung', lastmod: '2026-12-09', changefreq: 'monthly', priority: 0.8 },
  { path: '/lebenslauf-analyse', lastmod: '2026-12-09', changefreq: 'monthly', priority: 0.8 },
  { path: '/ats-analyse', lastmod: '2026-12-09', changefreq: 'monthly', priority: 0.8 },
  { path: '/datenschutz', lastmod: '2026-11-27', changefreq: 'monthly', priority: 0.7 },
  { path: '/impressum', lastmod: '2026-11-27', changefreq: 'monthly', priority: 0.6 },
  { path: '/datenschutzprinzipien', lastmod: '2026-11-27', changefreq: 'monthly', priority: 0.5 },
  { path: '/berufsfelder/softwareentwicklung', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/berufsfelder/cloud-engineering', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/berufsfelder/it-administration', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/berufsfelder/devops', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/berufsfelder/it-security', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/berufsfelder/it-oeffentlicher-dienst', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/regionen/frankfurt-am-main', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/regionen/darmstadt', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/regionen/rhein-main', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
  { path: '/regionen/mainz', lastmod: '2026-12-12', changefreq: 'monthly', priority: 0.7 },
];

const CAMPAIGN_ASSET_VERSION_PATTERN = /^v\d{2}$/;

function loadDefaultRoutesRegistry() {
  return loadCampaignRegistries().routes;
}

/**
 * Returns eligible campaign routes (currently always []) from a routes registry
 * object (optionally a full { routes } bundle). Requires explicit releaseApproval
 * and all PG01–PG07 PASS with evidence; never promotes drafts.
 */
export function getApprovedCampaignRoutes(routesRegistry = loadDefaultRoutesRegistry()) {
  if (!routesRegistry || !Array.isArray(routesRegistry.routes)) {
    throw new Error('public-routes: invalid routes registry');
  }
  const evaluated = evaluateRegistry(routesRegistry);
  const eligible = evaluated.routes.filter((result) => result.eligibleForPublication);
  const out = [];
  for (const result of eligible) {
    const route = routesRegistry.routes.find((candidate) => candidate.routeId === result.routeId);
    if (!route) throw new Error(`public-routes: eligible route missing in registry: ${result.routeId}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(route.lastmod || ''))) {
      throw new Error(`public-routes: eligible campaign route ${route.routeId} requires an approved YYYY-MM-DD lastmod`);
    }
    routeAssetVersionCheck(route);
    out.push(route);
  }
  return out;
}

function routeAssetVersionCheck(route) {
  const match = String(route.linkPreviewAssetProposed || '').match(/\/MAYS-WEHE-P\d{2}-C2-(DE|EN)-LINK-(v\d{2})\.(png|jpe?g|webp)$/);
  if (!match) throw new Error(`public-routes: route ${route.routeId} has invalid versioned link preview asset reference`);
  if (!CAMPAIGN_ASSET_VERSION_PATTERN.test(match[2])) throw new Error(`public-routes: route ${route.routeId} asset version invalid`);
}

export function getCampaignSitemapEntries(routesRegistry = loadDefaultRoutesRegistry()) {
  return getApprovedCampaignRoutes(routesRegistry).map((route) => ({
    path: route.path,
    lastmod: route.lastmod,
    changefreq: 'monthly',
    priority: route.kind === 'hub' ? 0.7 : 0.6,
    routeId: route.routeId,
  }));
}

export function getPublicIndexableRoutes(routesRegistry = loadDefaultRoutesRegistry()) {
  const campaign = getApprovedCampaignRoutes(routesRegistry).map((route) => route.path);
  const combined = [...BASELINE_PUBLIC_ROUTES, ...campaign];
  if (new Set(combined).size !== combined.length) {
    throw new Error('public-routes: duplicate route between baseline and campaign registry');
  }
  return combined;
}

export function getSitemapEntries(routesRegistry = loadDefaultRoutesRegistry()) {
  return [
    ...BASELINE_SITEMAP_ENTRIES.map((entry) => ({ ...entry })),
    ...getCampaignSitemapEntries(routesRegistry),
  ];
}

export function getBaselinePublicRoutes() {
  return [...BASELINE_PUBLIC_ROUTES];
}

export function getBaselineSitemapEntries() {
  return BASELINE_SITEMAP_ENTRIES.map((entry) => ({ ...entry }));
}

export function getApprovedHreflangLinks(route, routesRegistry = loadDefaultRoutesRegistry()) {
  if (!route || !routesRegistry || !Array.isArray(routesRegistry.routes)) return [];
  const evaluated = evaluateRegistry(routesRegistry);
  if (!evaluated.byRouteId[route.routeId]?.eligibleForPublication) return [];
  const pair = routesRegistry.routes.find((candidate) => candidate.hreflangGroup === route.hreflangGroup && candidate.path !== route.path);
  if (!pair || !evaluated.byRouteId[pair.routeId]?.eligibleForPublication) return [];
  const de = route.language === 'de' ? route : pair;
  const en = route.language === 'en' ? route : pair;
  if (de.language !== 'de' || en.language !== 'en') return [];
  return [
    { hreflang: 'de', href: `${SITE_ORIGIN}${de.path}` },
    { hreflang: 'en', href: `${SITE_ORIGIN}${en.path}` },
    { hreflang: 'x-default', href: `${SITE_ORIGIN}${de.path}` },
  ];
}

export function getCampaignAssetRouteMap(routesRegistry = loadDefaultRoutesRegistry()) {
  const map = [];
  for (const route of getApprovedCampaignRoutes(routesRegistry)) {
    const motifId = route.kind === 'hub' ? 'P01' : route.motifId;
    const motifSlug = route.path.split('/').at(-1);
    map.push({
      routeId: route.routeId,
      path: route.path,
      language: route.language,
      motifId,
      motifSlug: route.path === route.parentHub ? 'hub' : motifSlug,
      assetFolder: route.kind === 'hub' ? null : `P${motifId.slice(1).toLowerCase()}-${motifSlug}`,
    });
  }
  return map;
}

// Snapshot at module load: on Wave B baseline this is exactly the 19 baseline routes.
export const PUBLIC_INDEXABLE_ROUTES = getPublicIndexableRoutes();
