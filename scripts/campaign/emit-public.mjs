#!/usr/bin/env node
// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — guarded public emission path.
// Fails closed before writing anything unless:
//   - explicit release approval (PG07) is recorded, and
//   - every emitted route has PG01-PG07 PASS with evidence, and
//   - content is owner-approved and non-placeholder, and
//   - required approved visual variants exist for that motif/language.
// This script never edits sitemap.xml, robots.txt, IndexNow or production.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { CAMPAIGN_PATH_PATTERN, SITE_ORIGIN } from './lib/constants.mjs';
import { assertReleaseApproved, evaluateRegistry } from './lib/gates.mjs';
import {
  DEFAULT_REPO_ROOT,
  assertSafeOutputTargets,
  getMotifAsset,
  getVariant,
  loadCampaignRegistries,
  sha256,
  validateAssetsRegistry,
} from './lib/registry.mjs';
import { validateCampaignCss, validateCampaignPage } from './lib/validate-page.mjs';
import { renderCampaignPage } from './templates/page.mjs';

const CSS_SOURCE = resolve(DEFAULT_REPO_ROOT, 'scripts/campaign/templates/campaign.css');

export class CampaignPublicationError extends Error {
  constructor(message, code = 'CAMPAIGN_PUBLICATION_ERROR') {
    super(message);
    this.name = 'CampaignPublicationError';
    this.code = code;
  }
}

function assertContentPublicReady(route, content) {
  const entity = route.kind === 'hub' ? content.hub : content.motifs.find((motif) => motif.id === route.motifId);
  if (!entity) throw new CampaignPublicationError(`content missing for ${route.routeId}`, 'CONTENT_MISSING');
  if (entity.ownerApproval?.approved !== true) {
    throw new CampaignPublicationError(`${route.routeId}: content is not owner-approved`, 'CONTENT_NOT_OWNER_APPROVED');
  }
  const copy = route.language === 'de' ? entity.copyDe : entity.copyEn;
  if (typeof copy !== 'string' || !copy.trim()) {
    throw new CampaignPublicationError(`${route.routeId}: public copy is missing/placeholder`, 'CONTENT_PLACEHOLDER_NOT_PUBLIC');
  }
  const approvedDigest = entity.ownerApproval?.copySha256ByLanguage?.[route.language];
  if (!approvedDigest || approvedDigest !== sha256(copy)) {
    throw new CampaignPublicationError(
      `${route.routeId}: stale or unbound content approval digest (approval must match current ${route.language} copy)`,
      'STALE_CONTENT_APPROVAL'
    );
  }
}

function assertAssetsPublicReady(route, assets) {
  const motifId = route.kind === 'hub' ? 'P01' : route.motifId;
  const assetMotif = getMotifAsset(assets, motifId);
  if (!assetMotif) throw new CampaignPublicationError(`${route.routeId}: asset motif missing`, 'ASSET_MISSING');
  for (const type of route.kind === 'hub' ? ['LINK'] : ['LINK', 'WEB']) {
    const variant = getVariant(assetMotif, route.language, type);
    if (!variant) throw new CampaignPublicationError(`${route.routeId}: ${type} variant missing`, 'ASSET_MISSING');
    if (variant.approvalStatus !== 'APPROVED' || variant.filePresent !== true || !/^[a-f0-9]{64}$/.test(String(variant.checksum))) {
      throw new CampaignPublicationError(
        `${route.routeId}: ${type} asset is not approved/present (status=${variant.status}, approval=${variant.approvalStatus}, filePresent=${variant.filePresent})`,
        'ASSET_NOT_APPROVED'
      );
    }
    if (variant.approvedChecksum !== variant.checksum || !/^[a-f0-9]{64}$/.test(String(variant.approvedChecksum))) {
      throw new CampaignPublicationError(
        `${route.routeId}: ${type} asset approval is stale/unbound (approvedChecksum must match current checksum)`,
        'STALE_ASSET_APPROVAL'
      );
    }
  }
}

function assertRouteLifecycleReady(route) {
  const required = ['ROUTE_DEFINED', 'TEMPLATE_READY', 'CONTENT_DRAFT', 'ASSET_PENDING', 'OWNER_APPROVED', 'PREVIEW_READY', 'PUBLICATION_READY'];
  const history = Array.isArray(route.lifecycle?.history) ? route.lifecycle.history : [];
  const state = route.lifecycle?.state;
  if (!['PUBLICATION_READY', 'PUBLISHED'].includes(state) || !required.every((step) => history.includes(step))) {
    throw new CampaignPublicationError(
      `${route.routeId}: inconsistent lifecycle approval (state=${String(state)}; history must include ${required.join(' -> ')})`,
      'INCONSISTENT_LIFECYCLE_APPROVAL'
    );
  }
}

function hreflangFor(route, eligibleRoutes) {
  const pair = eligibleRoutes.find((candidate) => candidate !== route && candidate.hreflangGroup === route.hreflangGroup);
  if (!pair || pair.language === route.language) return [];
  const de = route.language === 'de' ? route : pair;
  const en = route.language === 'en' ? route : pair;
  return [
    { hreflang: 'de', href: `${SITE_ORIGIN}${de.path}` },
    { hreflang: 'en', href: `${SITE_ORIGIN}${en.path}` },
    { hreflang: 'x-default', href: `${SITE_ORIGIN}${de.path}` },
  ];
}

export function buildPublicEmission({ root = DEFAULT_REPO_ROOT, registries = null, candidateHrefs = {} } = {}) {
  const bundle = registries || loadCampaignRegistries();
  const registry = bundle.routes;
  // 1) Registry-level release gate first — before any route/content/asset work.
  assertReleaseApproved(registry.releaseApproval);
  const evaluated = evaluateRegistry(registry);
  if (evaluated.summary.publicationEligible === 0) {
    throw new CampaignPublicationError(
      'no route is eligible: PG01–PG07 PASS and explicit release approval are required',
      'NO_ELIGIBLE_ROUTES'
    );
  }
  const eligibleRoutes = evaluated.routes
    .filter((result) => result.eligibleForPublication)
    .map((result) => registry.routes.find((route) => route.routeId === result.routeId));
  // Hub links all 13 motifs of its language; never publish a hub with broken
  // motif links. All motif routes must be eligible as well.
  for (const hubRoute of eligibleRoutes.filter((route) => route.kind === 'hub')) {
    const motifRoutes = registry.routes.filter((route) => route.kind === 'motif' && route.language === hubRoute.language);
    const missing = motifRoutes.filter((route) => !evaluated.byRouteId[route.routeId]?.eligibleForPublication);
    if (missing.length > 0) {
      throw new CampaignPublicationError(
        `HUB_DEPENDENCIES_NOT_ELIGIBLE: ${hubRoute.routeId} requires all 13 motif routes eligible; missing: ${missing.map((r) => r.routeId).join(', ')}`,
        'HUB_DEPENDENCIES_NOT_ELIGIBLE'
      );
    }
  }
  const excluded = evaluated.routes
    .filter((result) => !result.eligibleForPublication)
    .map((result) => ({ routeId: result.routeId, path: result.path, reasons: result.excludedReasons }));

  const css = readFileSync(CSS_SOURCE, 'utf8');
  const cssCheck = validateCampaignCss(css);
  if (!cssCheck.ok) throw new CampaignPublicationError(`campaign CSS invalid: ${cssCheck.findings.join(' | ')}`, 'CSS_INVALID');

  const htmlByRoute = new Map();
  const hreflangByRoute = new Map();
  for (const route of eligibleRoutes) {
    if (!CAMPAIGN_PATH_PATTERN.test(route.path) || route.canonical !== `${SITE_ORIGIN}${route.path}`) {
      throw new CampaignPublicationError(`${route.routeId}: invalid campaign route path/canonical`, 'INVALID_ROUTE_PATH');
    }
    assertRouteLifecycleReady(route);
    assertContentPublicReady(route, bundle.content);
    assertAssetsPublicReady(route, bundle.assets);
    const links = hreflangFor(route, eligibleRoutes);
    hreflangByRoute.set(route.routeId, links);
    const html = renderCampaignPage({
      route,
      content: bundle.content,
      routes: registry.routes,
      assets: bundle.assets,
      mode: 'public',
      eligibility: evaluated.byRouteId[route.routeId],
      hreflangLinks: links,
      candidateHref: null,
      candidateHrefByMotif: candidateHrefs,
    });
    const validation = validateCampaignPage({
      html,
      route,
      content: bundle.content,
      assets: bundle.assets,
      routes: registry,
      mode: 'public',
      expectedIndexable: true,
      hreflangLinks: links,
      candidateHrefs: {},
    });
    if (!validation.ok) {
      throw new CampaignPublicationError(
        `${route.routeId}: rendered page failed campaign validation: ${validation.findings.join(' | ')}`,
        'PAGE_VALIDATION_FAILED'
      );
    }
    htmlByRoute.set(route.routeId, html);
  }

  // Build all files in memory and only then write, so a validation failure
  // leaves the output directory untouched.
  const files = new Map();
  files.set('campaign/campaign.css', css);
  for (const route of eligibleRoutes) {
    files.set(`${route.path.replace(/^\//, '')}/index.html`, htmlByRoute.get(route.routeId));
  }
  return { bundle, evaluated, eligibleRoutes, excluded, files, hreflangByRoute };
}

export function emitPublicCampaign({ outRoot = null, root = DEFAULT_REPO_ROOT, registries = null, write = true } = {}) {
  const built = buildPublicEmission({ root, registries });
  const resolvedOut = resolve(outRoot || resolve(root, 'public'));
  const sortedFiles = [...built.files.entries()].sort(([a], [b]) => a.localeCompare(b));
  try {
    assertSafeOutputTargets(resolvedOut, sortedFiles.map(([relativePath]) => relativePath));
  } catch (error) {
    throw new CampaignPublicationError(error.message, 'OUTPUT_PATH_FORBIDDEN');
  }
  const written = [];
  if (write) {
    mkdirSync(resolvedOut, { recursive: true });
    for (const [relativePath, content] of sortedFiles) {
      const target = resolve(resolvedOut, relativePath);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content, 'utf8');
      written.push(relativePath);
    }
  }
  return {
    emittedRouteIds: built.eligibleRoutes.map((route) => route.routeId),
    emittedPaths: built.eligibleRoutes.map((route) => route.path),
    excludedRoutes: built.excluded,
    writtenFiles: written,
    outRoot: resolvedOut,
    hreflangPairs: built.hreflangByRoute,
    sitemapTouched: false,
    indexNowSubmitted: false,
    deploymentTouched: false,
  };
}

function parseCliArgs(argv) {
  const args = { outRoot: null, root: DEFAULT_REPO_ROOT };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--out') args.outRoot = argv[++i];
    else if (token === '--root') args.root = argv[++i];
    else if (token === '--help' || token === '-h') args.help = true;
    else throw new CampaignPublicationError(`unknown argument: ${token}`, 'CLI_ARGS');
  }
  return args;
}

export async function runCli(argv = process.argv.slice(2)) {
  const args = parseCliArgs(argv);
  if (args.help) {
    console.log('Usage: node scripts/campaign/emit-public.mjs --out public');
    console.log('Refuses unless PG01–PG07 PASS + explicit release approval + owner-approved content/assets.');
    return 0;
  }
  const bundle = loadCampaignRegistries();
  validateAssetsRegistry(bundle.assets);
  const result = emitPublicCampaign({ outRoot: args.outRoot || resolve(args.root, 'public'), root: args.root, registries: bundle });
  console.log(`Public campaign emitted: ${result.emittedRouteIds.join(', ')}`);
  console.log(`Files written: ${result.writtenFiles.length}; sitemapTouched=${result.sitemapTouched}; indexNowSubmitted=${result.indexNowSubmitted}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(DEFAULT_REPO_ROOT, 'scripts/campaign/emit-public.mjs')) {
  runCli().then((code) => process.exit(code)).catch((error) => {
    console.error(`${error.code || 'ERROR'}: ${error.message}`);
    process.exit(1);
  });
}
