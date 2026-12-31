// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — registry loading, validation and helpers.
// Registries are local JSON files; no network, no secrets, no public writes.

import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, resolve, sep } from 'node:path';
import {
  BRAND_DOMAIN,
  BRAND_LINK,
  BRAND_NAME,
  CAMPAIGN_PATH_PATTERN,
  EXPECTED_MOTIF_IDS,
  EXPECTED_MOTIF_SLUGS,
  GATE_IDS,
  LIFECYCLE_STATES,
  P01_COPY_EXPECTED,
  P02_COPY_EXPECTED,
  SITE_HOST,
  SITE_ORIGIN,
  VALID_GATE_STATUSES,
  VISUAL_ORDER,
} from './constants.mjs';
import { evaluateRegistry, evaluateRoute } from './gates.mjs';

export class CampaignRegistryError extends Error {
  constructor(message, code = 'CAMPAIGN_REGISTRY_INVALID') {
    super(message);
    this.name = 'CampaignRegistryError';
    this.code = code;
  }
}

// Scripts and tests are run from the repository root (same convention as the
// existing SEO scripts). Using process.cwd() also keeps the modules importable
// in Vite/Vitest where import.meta.url is not a file: URL.
export const DEFAULT_REPO_ROOT = process.cwd();
const REGISTRY_DIR = resolve(process.cwd(), 'scripts/campaign/registries');

export function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function assert(condition, message) {
  if (!condition) throw new CampaignRegistryError(message);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function readJsonFile(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function loadCampaignRegistries({ dir = REGISTRY_DIR } = {}) {
  const routes = readJsonFile(resolve(dir, 'routes.json'));
  const content = readJsonFile(resolve(dir, 'content.json'));
  const assets = readJsonFile(resolve(dir, 'assets.json'));
  validateRoutesRegistry(routes);
  validateContentRegistry(content);
  validateAssetsRegistry(assets);
  validateRegistryConsistency({ routes, content, assets });
  return { routes, content, assets };
}

export function validateRoutesRegistry(registry) {
  assert(registry && typeof registry === 'object', 'routes registry must be an object');
  assert(registry.schemaVersion === 1, 'routes registry schemaVersion must be 1');
  assert(registry.registry === 'campaign-routes', 'routes registry name mismatch');
  assert(registry.host === SITE_ORIGIN, `routes registry host must be ${SITE_ORIGIN}`);
  assert(registry.gateIds?.length === 7, 'routes registry must define seven gate ids');
  assert(GATE_IDS.every((id, index) => registry.gateIds[index] === id), 'routes registry gate id order mismatch');
  assert(Array.isArray(registry.routes), 'routes registry routes must be an array');
  assert(registry.routes.length === 28, `expected 28 campaign routes, got ${registry.routes.length}`);

  const seenIds = new Set();
  const seenPaths = new Set();
  const seenCanonicals = new Set();
  const seenGroups = new Map();

  for (const route of registry.routes) {
    assert(route && typeof route === 'object', 'route record must be an object');
    assert(isNonEmptyString(route.routeId), 'routeId is required');
    assert(!seenIds.has(route.routeId), `duplicate routeId ${route.routeId}`);
    seenIds.add(route.routeId);
    assert(['hub', 'motif'].includes(route.kind), `${route.routeId}: invalid kind ${route.kind}`);
    assert(['de', 'en'].includes(route.language), `${route.routeId}: invalid language ${route.language}`);
    assert(CAMPAIGN_PATH_PATTERN.test(route.path), `${route.routeId}: unsafe or invalid path ${route.path}`);
    assert(!seenPaths.has(route.path), `duplicate route path ${route.path}`);
    seenPaths.add(route.path);
    assert(route.path === route.path.replace(/\/$/, '') || route.path === '/', `${route.routeId}: trailing slash not allowed`);
    assert(route.canonical === `${SITE_ORIGIN}${route.path}`, `${route.routeId}: canonical mismatch`);
    assert(!seenCanonicals.has(route.canonical), `duplicate canonical ${route.canonical}`);
    seenCanonicals.add(route.canonical);
    assert(route.brandLink === BRAND_LINK, `${route.routeId}: brand link must be ${BRAND_LINK}`);
    assert(route.plannedStaticFile === `public${route.path}/index.html`, `${route.routeId}: plannedStaticFile mismatch`);
    assert(route.parentHub === (route.language === 'de' ? '/wehe-du-benutzt-es' : '/en/wehe-du-benutzt-es'), `${route.routeId}: parentHub mismatch`);
    assert(isNonEmptyString(route.productCtaTarget), `${route.routeId}: productCtaTarget missing`);
    assert(isNonEmptyString(route.productCtaResolved), `${route.routeId}: productCtaResolved missing`);
    assert(['NOT_AUTHORIZED', 'PUBLICATION_READY', 'PUBLISHED'].includes(route.publicationStatus),
      `${route.routeId}: invalid publicationStatus ${route.publicationStatus}`);
    assert(['EXCLUDED_FROM_PUBLICATION', 'ELIGIBLE_FOR_APPROVED_RELEASE'].includes(route.publicationDecision),
      `${route.routeId}: invalid publicationDecision ${route.publicationDecision}`);
    assert(['NOT_LISTED', 'LISTED'].includes(route.sitemapStatus), `${route.routeId}: invalid sitemapStatus`);
    assert(['NOT_SUBMITTED', 'SUBMITTED'].includes(route.indexNowStatus), `${route.routeId}: invalid indexNowStatus`);
    assert(typeof route.eligibleForPublication === 'boolean' && typeof route.sitemapEligible === 'boolean' && typeof route.indexNowEligible === 'boolean',
      `${route.routeId}: eligibility flags must be boolean`);
    assert(route.lastmod === null || /^\d{4}-\d{2}-\d{2}$/.test(route.lastmod), `${route.routeId}: invalid lastmod`);

    assert(route.gates && typeof route.gates === 'object', `${route.routeId}: gates missing`);
    for (const gateId of GATE_IDS) {
      const gate = route.gates[gateId];
      assert(gate && typeof gate === 'object', `${route.routeId}: ${gateId} missing`);
      assert(VALID_GATE_STATUSES.includes(gate.status), `${route.routeId}: ${gateId} unknown status ${gate.status}`);
      if (gate.status === 'PASS') {
        assert(Array.isArray(gate.evidenceRefs) && gate.evidenceRefs.length > 0,
          `${route.routeId}: ${gateId} PASS requires evidence references`);
      }
    }

    assert(route.lifecycle && typeof route.lifecycle === 'object', `${route.routeId}: lifecycle missing`);
    assert(LIFECYCLE_STATES.includes(route.lifecycle.state), `${route.routeId}: unknown lifecycle state ${route.lifecycle.state}`);
    assert(Array.isArray(route.lifecycle.history) && route.lifecycle.history.length > 0, `${route.routeId}: lifecycle history missing`);
    assert(route.lifecycle.history.every((state) => LIFECYCLE_STATES.includes(state)), `${route.routeId}: invalid lifecycle history`);
    assert(route.lifecycle.history.at(-1) === route.lifecycle.state, `${route.routeId}: lifecycle state must match history`);

    if (route.kind === 'hub') {
      assert(route.motifId === null, `${route.routeId}: hub route motifId must be null`);
      assert([ '/wehe-du-benutzt-es', '/en/wehe-du-benutzt-es' ].includes(route.path), `${route.routeId}: hub path mismatch`);
    } else {
      assert(EXPECTED_MOTIF_IDS.includes(route.motifId), `${route.routeId}: invalid motifId ${route.motifId}`);
      assert(route.path.endsWith(`/${EXPECTED_MOTIF_SLUGS[route.motifId]}`), `${route.routeId}: slug mismatch`);
    }
    if (!seenGroups.has(route.hreflangGroup)) seenGroups.set(route.hreflangGroup, []);
    seenGroups.get(route.hreflangGroup).push(route);
  }

  const de = registry.routes.filter((route) => route.language === 'de');
  const en = registry.routes.filter((route) => route.language === 'en');
  assert(de.length === 14 && en.length === 14, 'expected 14 DE and 14 EN routes');
  assert(registry.routes.filter((route) => route.kind === 'hub').length === 2, 'expected HUB-DE and HUB-EN');
  assert(registry.routes.filter((route) => route.kind === 'motif').length === 26, 'expected 13 motifs x 2 languages');
  for (const motifId of EXPECTED_MOTIF_IDS) {
    assert(de.some((route) => route.motifId === motifId) && en.some((route) => route.motifId === motifId),
      `motif ${motifId} must exist in DE and EN`);
  }
  for (const [group, routes] of seenGroups) {
    assert(routes.length === 2 && routes[0].language !== routes[1].language, `hreflang group ${group} must contain DE and EN`);
    for (const route of routes) {
      const alternate = routes.find((candidate) => candidate !== route);
      assert(route.alternateLanguagePath === alternate.path, `${route.routeId}: alternateLanguagePath mismatch`);
      assert(route.hreflang.de === routes.find((r) => r.language === 'de').path, `${route.routeId}: hreflang.de mismatch`);
      assert(route.hreflang.en === routes.find((r) => r.language === 'en').path, `${route.routeId}: hreflang.en mismatch`);
    }
  }

  assert(registry.releaseApproval && typeof registry.releaseApproval === 'object', 'releaseApproval missing');
  if (registry.releaseApproval.approved === true) {
    assert(isNonEmptyString(registry.releaseApproval.approvedAt) && isNonEmptyString(registry.releaseApproval.approvalRef)
      && isNonEmptyString(registry.releaseApproval.scope), 'approved releaseApproval requires approvedAt, approvalRef, scope');
  } else {
    assert(registry.releaseApproval.approved === false, 'releaseApproval.approved must be boolean');
  }
  assert(registry.summary?.totalRoutes === 28, 'routes summary totalRoutes must be 28');
  assert(registry.summary?.gateAssessments === 196, 'routes summary gateAssessments must be 196');
  assert(registry.summary?.publicationAuthorized === Boolean(registry.releaseApproval.approved), 'summary publicationAuthorized mismatch');
  const evaluated = evaluateRegistry(registry);
  assert(registry.summary.gateCounts?.OPEN === evaluated.summary.gateCounts.OPEN
    && registry.summary.gateCounts?.BLOCKED === evaluated.summary.gateCounts.BLOCKED
    && registry.summary.gateCounts?.PASS === evaluated.summary.gateCounts.PASS, 'routes summary gate counts mismatch');
  assert(registry.summary.publicationEligible === evaluated.summary.publicationEligible
    && registry.summary.sitemapEligible === evaluated.summary.sitemapEligible
    && registry.summary.indexNowEligible === evaluated.summary.indexNowEligible, 'routes summary eligibility mismatch');
  for (const route of registry.routes) {
    const result = evaluated.byRouteId[route.routeId];
    assert(route.eligibleForPublication === result.eligibleForPublication, `${route.routeId}: stored eligibility flag disagrees with gate evaluation`);
    assert(route.sitemapEligible === result.sitemapEligible && route.indexNowEligible === result.indexNowEligible,
      `${route.routeId}: stored sitemap/IndexNow flag disagrees with gate evaluation`);
    assert(route.publicationDecision === result.publicationDecision, `${route.routeId}: stored publicationDecision disagrees with gate evaluation`);
    if (!result.eligibleForPublication) {
      assert(route.publicationStatus === 'NOT_AUTHORIZED', `${route.routeId}: excluded route publicationStatus must stay NOT_AUTHORIZED`);
    }
  }
  return registry;
}

function assertOwnerApprovalShape(ownerApproval, label) {
  assert(ownerApproval && typeof ownerApproval === 'object' && typeof ownerApproval.approved === 'boolean', `${label}: ownerApproval missing`);
  if (ownerApproval.approved === true) {
    assert(isNonEmptyString(ownerApproval.approvedAt) && isNonEmptyString(ownerApproval.approvalRef),
      `${label}: owner approval requires approvedAt and approvalRef`);
  }
}

export function validateContentRegistry(content) {
  assert(content && typeof content === 'object', 'content registry must be an object');
  assert(content.schemaVersion === 1 && content.registry === 'campaign-content', 'content registry header mismatch');
  assert(content.globals?.brandName === BRAND_NAME, 'brandName mismatch');
  assert(content.globals?.brandDomain === BRAND_DOMAIN, 'brandDomain mismatch');
  assert(content.globals?.brandLink === BRAND_LINK, 'brandLink mismatch');
  assert(content.globals?.noTracking === true && content.globals?.noExternalScripts === true, 'tracking/external scripts must remain off');
  assert(content.hub && typeof content.hub === 'object', 'hub content missing');
  const hub = content.hub;
  assert(hub.id === 'HUB' && hub.kind === 'hub', 'hub id/kind mismatch');
  assertOwnerApprovalShape(hub.ownerApproval, 'HUB');
  assert(hub.copyDe === null || isNonEmptyString(hub.copyDe), 'hub copyDe must be null placeholder or non-empty owner copy');
  if (hub.copyDe === null) {
    assert(hub.copyStatus === 'PLACEHOLDER_NOT_OWNER_APPROVED', 'hub copy status must remain placeholder while copyDe is null');
  } else {
    assert(hub.copyStatus !== 'PLACEHOLDER_NOT_OWNER_APPROVED' && hub.ownerApproval.approved === true,
      'hub copyDe requires an owner-approved non-placeholder status');
  }
  assert(hub.copyEn === null || (isNonEmptyString(hub.copyEn) && hub.ownerApproval.approved === true),
    'hub copyEn must stay null unless owner-approved translation exists');
  assert(isNonEmptyString(hub.metadata?.de?.title) && isNonEmptyString(hub.metadata?.de?.description), 'hub DE metadata missing');
  assert(isNonEmptyString(hub.metadata?.en?.title) && isNonEmptyString(hub.metadata?.en?.description), 'hub EN working metadata missing');
  assert(['WORKING_DRAFT_NOT_OWNER_APPROVED', 'OWNER_APPROVED'].includes(hub.metadata.de.status), 'hub DE metadata status invalid');
  assert(['EN_WORKING_DRAFT_NOT_APPROVED', 'OWNER_APPROVED'].includes(hub.metadata.en.status), 'hub EN metadata status invalid');
  assert(isNonEmptyString(hub.cta?.de?.label) && isNonEmptyString(hub.cta?.de?.target), 'hub DE CTA missing');
  assert(hub.cta?.en?.label === null || (isNonEmptyString(hub.cta.en.label) && hub.ownerApproval.approved === true),
    'hub EN CTA label must stay null unless owner-approved translation exists');
  assert(content.motifs?.length === 13, 'content must contain 13 motifs');
  assert(EXPECTED_MOTIF_IDS.every((id, index) => content.motifs[index]?.id === id), 'motif order/ids must be P01..P13');

  const slugs = new Set();
  for (const motif of content.motifs) {
    assert(EXPECTED_MOTIF_SLUGS[motif.id] === motif.slug, `${motif.id}: slug mismatch`);
    assert(!slugs.has(motif.slug), `duplicate motif slug ${motif.slug}`);
    slugs.add(motif.slug);
    assert(isNonEmptyString(motif.title) && isNonEmptyString(motif.subtitle), `${motif.id}: title/subtitle missing`);
    assert(isNonEmptyString(motif.copyDe), `${motif.id}: copyDe missing`);
    assert(sha256(motif.copyDe) === motif.copyDeSha256, `${motif.id}: copyDe hash mismatch`);
    assertOwnerApprovalShape(motif.ownerApproval, motif.id);
    assert(motif.copyEn === null || (isNonEmptyString(motif.copyEn) && motif.ownerApproval.approved === true),
      `${motif.id}: copyEn must remain null unless owner-approved translation exists (no invented EN)`);
    assert(['WORKING_DRAFT_NOT_APPROVED', 'OWNER_APPROVED'].includes(motif.metadata?.de?.status), `${motif.id}: DE metadata status invalid`);
    assert(['EN_WORKING_DRAFT_NOT_APPROVED', 'OWNER_APPROVED'].includes(motif.metadata?.en?.status), `${motif.id}: EN metadata status invalid`);
    assert(isNonEmptyString(motif.metadata.de.title) && isNonEmptyString(motif.metadata.de.description), `${motif.id}: DE metadata missing`);
    assert(isNonEmptyString(motif.cta?.de?.label) && isNonEmptyString(motif.cta?.de?.target), `${motif.id}: DE CTA missing`);
    assert(motif.cta?.en?.label === null || (isNonEmptyString(motif.cta.en.label) && motif.ownerApproval.approved === true),
      `${motif.id}: EN CTA label must remain null unless owner-approved translation exists`);
    assert(Array.isArray(motif.legalReviewFlags) && Array.isArray(motif.claimsFlags) && Array.isArray(motif.hrFlags), `${motif.id}: review flags missing`);
    assert(isNonEmptyString(motif.altText?.de) && isNonEmptyString(motif.altText?.en), `${motif.id}: alt text missing`);
    assert(['DRAFT_REQUIRES_OWNER_APPROVAL', 'OWNER_VERSION', 'OWNER_APPROVED'].includes(motif.copyStatus), `${motif.id}: invalid copyStatus`);
    if (motif.id === 'P01' || motif.id === 'P02') {
      assert(motif.copyStatus === 'OWNER_VERSION' || motif.copyStatus === 'OWNER_APPROVED', `${motif.id}: owner copyStatus required`);
      assert(motif.copyDe === (motif.id === 'P01' ? P01_COPY_EXPECTED : P02_COPY_EXPECTED), `${motif.id}: owner copy is not verbatim`);
    }
    if (motif.id === 'P13') {
      assert(["MANDATORY_IN_ENTWICKLUNG_LABEL", "NO_HR_AVAILABILITY_CLAIM"].every((flag) => motif.hrFlags.includes(flag)),
        'P13 preview flags missing');
      assert(motif.copyDe.includes('in Entwicklung'), 'P13 copy must include in Entwicklung');
    }
  }
  return content;
}

export function validateAssetsRegistry(assets, { root = DEFAULT_REPO_ROOT } = {}) {
  assert(assets && typeof assets === 'object', 'assets registry must be an object');
  assert(assets.schemaVersion === 1 && assets.registry === 'campaign-assets', 'assets registry header mismatch');
  assert(Array.isArray(assets.motifs) && assets.motifs.length === 13, 'assets registry must contain 13 motifs');
  assert(EXPECTED_MOTIF_IDS.every((id, index) => assets.motifs[index]?.motifId === id), 'assets motif order/ids must be P01..P13');
  assert(assets.visualProductionPolicy?.first?.length === 2 && assets.visualProductionPolicy.first[0] === 'P01' && assets.visualProductionPolicy.first[1] === 'P02',
    'visual production order must start P01, P02');
  assert(assets.visualProductionPolicy.order?.join(',') === VISUAL_ORDER.join(','), 'visual production order mismatch');
  assert(assets.rules && assets.namingConvention && Array.isArray(assets.formats) && assets.formats.length === 8, 'asset formats/rules missing');

  const seenAssetIds = new Set();
  const seenPaths = new Set();
  let variantCount = 0;
  let presentCount = 0;
  let approvedCount = 0;
  let publishedCount = 0;
  for (const motif of assets.motifs) {
    assert(motif.visualOrder === VISUAL_ORDER.indexOf(motif.motifId) + 1, `${motif.motifId}: visualOrder mismatch`);
    assert(motif.visualPilot === ['P01', 'P02'].includes(motif.motifId), `${motif.motifId}: visualPilot mismatch`);
    assert(motif.visualNextCandidate === ['P04', 'P05', 'P08', 'P11'].includes(motif.motifId), `${motif.motifId}: visualNextCandidate mismatch`);
    assert(['NOT_APPROVED', 'APPROVED'].includes(motif.approvalStatus), `${motif.motifId}: invalid motif approvalStatus`);
    assert(['PLANNED', 'APPROVED'].includes(motif.currentAssetStatus), `${motif.motifId}: invalid currentAssetStatus`);
    assert(typeof motif.masterPresent === 'boolean', `${motif.motifId}: masterPresent must be boolean`);
    assert(isNonEmptyString(motif.altText?.de) && isNonEmptyString(motif.altText?.en), `${motif.motifId}: asset alt text missing`);
    assert(Array.isArray(motif.variants) && motif.variants.length === 16, `${motif.motifId}: expected 16 variants`);
    const variantsByLanguage = { de: [], en: [] };
    for (const variant of motif.variants) {
      variantCount += 1;
      assert(isNonEmptyString(variant.assetId) && !seenAssetIds.has(variant.assetId), `${motif.motifId}: invalid/duplicate assetId ${variant.assetId}`);
      seenAssetIds.add(variant.assetId);
      assert(['de', 'en'].includes(variant.language), `${variant.assetId}: invalid language`);
      variantsByLanguage[variant.language].push(variant);
      assert(['PLANNED', 'APPROVED', 'PUBLISHED'].includes(variant.status), `${variant.assetId}: invalid asset status`);
      assert(typeof variant.filePresent === 'boolean', `${variant.assetId}: filePresent must be boolean`);
      assert(['NOT_APPROVED', 'APPROVED'].includes(variant.approvalStatus), `${variant.assetId}: invalid approvalStatus`);
      if (variant.filePresent || variant.approvalStatus === 'APPROVED' || variant.status !== 'PLANNED') {
        assert(variant.status !== 'PLANNED' && variant.approvalStatus === 'APPROVED' && variant.filePresent === true && /^[a-f0-9]{64}$/.test(String(variant.checksum)),
          `${variant.assetId}: planned variant must remain PLANNED/unapproved/no file/checksum unless APPROVED with file and checksum`);
        assert(variant.approvedChecksum === variant.checksum && /^[a-f0-9]{64}$/.test(String(variant.approvedChecksum)) && isNonEmptyString(variant.approvalRef),
          `${variant.assetId}: approved asset must bind approvedChecksum to checksum and carry approvalRef`);
      } else {
        assert(variant.checksum === null, `${variant.assetId}: planned variant must not carry a checksum`);
      }
      if (variant.filePresent) presentCount += 1;
      if (variant.approvalStatus === 'APPROVED') approvedCount += 1;
      if (variant.status === 'PUBLISHED') publishedCount += 1;
      assert(variant.visibleBrandDomain === true, `${variant.assetId}: visible brand/domain flag required`);
      assert(variant.storagePathProposed.startsWith('public/campaign-assets/'), `${variant.assetId}: storage path must be under public/campaign-assets/`);
      assert(variant.publicUrlProposed.startsWith(`${SITE_ORIGIN}/campaign-assets/`), `${variant.assetId}: public URL must use canonical host`);
      assert(variant.publicUrlProposed === `${SITE_ORIGIN}/${variant.storagePathProposed.slice('public/'.length)}`, `${variant.assetId}: public URL path mismatch`);
      assert(variant.filename === variant.storagePathProposed.split('/').at(-1), `${variant.assetId}: filename mismatch`);
      assert(!seenPaths.has(variant.storagePathProposed), `duplicate asset path ${variant.storagePathProposed}`);
      seenPaths.add(variant.storagePathProposed);
      assert(isNonEmptyString(variant.dimensions) && isNonEmptyString(variant.format) && isNonEmptyString(variant.use), `${variant.assetId}: dimensions/format/use missing`);
      assert(isNonEmptyString(variant.altTextKey), `${variant.assetId}: altTextKey missing`);
    }
    assert(variantsByLanguage.de.length === 8 && variantsByLanguage.en.length === 8, `${motif.motifId}: expected 8 DE + 8 EN variants`);
    for (const language of ['de', 'en']) {
      const types = variantsByLanguage[language].map((variant) => variant.variant).sort();
      assert(new Set(types).size === 8, `${motif.motifId} ${language}: duplicate variant types`);
      assert(types.includes('LINK') && types.includes('WEB'), `${motif.motifId} ${language}: LINK and WEB variants required`);
    }
  }
  assert(variantCount === 208, `expected 208 planned asset variants, got ${variantCount}`);
  assert(assets.summary?.totalPlannedVariants === 208, 'assets summary totalPlannedVariants must be 208');
  assert(assets.summary?.filesPresent === presentCount && assets.summary?.approved === approvedCount && assets.summary?.published === publishedCount,
    'assets summary counts disagree with variant registry');
  assert(assets.summary?.plannedDeVariants === 104 && assets.summary?.plannedEnVariants === 104, 'assets summary language counts mismatch');
  assert(assets.summary?.visualCandidatesProduced === assets.candidateAssets?.length && assets.summary?.visualCandidatesApproved === 0,
    'visual candidate summary mismatch');

  assert(Array.isArray(assets.candidateAssets), 'candidateAssets must be an array');
  assert(assets.candidateAssets.length === 2, 'exactly two preview visual candidates (P01/P02) are expected');
  for (const candidate of assets.candidateAssets) {
    assert(['P01', 'P02'].includes(candidate.motifId), 'visual candidates are limited to P01/P02');
    assert(candidate.status === 'DRAFT_VISUAL_CANDIDATE_PENDING_OWNER_APPROVAL', 'candidate status mismatch');
    assert(candidate.approvalStatus === 'NOT_APPROVED' && candidate.publicationStatus === 'NOT_PUBLISHED', 'candidate must stay unapproved/unpublished');
    assert(candidate.synthetic === true && candidate.aiGenerated === false && candidate.realPersonLikeness === false && candidate.usesRealCvData === false,
      'candidate must be synthetic and free of real data/likenesses');
    assert(candidate.visibleBrandName === BRAND_NAME && candidate.visibleBrandDomain === BRAND_DOMAIN, 'candidate brand/domain must be visible');
    assert(isNonEmptyString(candidate.sourcePath) && candidate.sourcePath.startsWith('scripts/campaign/visuals/'), 'candidate sourcePath mismatch');
    assert(/^[a-f0-9]{64}$/.test(String(candidate.sha256)), `${candidate.assetId}: candidate sha256 missing`);
    const sourceFile = resolve(root, candidate.sourcePath);
    assert(existsSync(sourceFile), `${candidate.assetId}: candidate source file missing (${candidate.sourcePath})`);
    assert(sha256(readFileSync(sourceFile, 'utf8')) === candidate.sha256, `${candidate.assetId}: candidate sha256 mismatch`);
  }
  return assets;
}

export function validateRegistryConsistency({ routes, content, assets }) {
  const routeByPath = new Map(routes.routes.map((route) => [route.path, route]));
  const motifContent = Object.fromEntries(content.motifs.map((motif) => [motif.id, motif]));
  const motifAssets = Object.fromEntries(assets.motifs.map((motif) => [motif.motifId, motif]));

  for (const motif of content.motifs) {
    for (const language of ['de', 'en']) {
      const expectedPath = language === 'de'
        ? `/wehe-du-benutzt-es/${motif.slug}`
        : `/en/wehe-du-benutzt-es/${motif.slug}`;
      const route = routeByPath.get(expectedPath);
      assert(route && route.kind === 'motif' && route.motifId === motif.id && route.language === language,
        `${motif.id} ${language}: route/content mismatch at ${expectedPath}`);
      const cta = motif.cta[language];
      assert(cta.target === route.productCtaResolved, `${motif.id} ${language}: CTA target mismatch`);
    }
    const assetMotif = motifAssets[motif.id];
    assert(assetMotif, `${motif.id}: asset motif missing`);
    for (const variant of assetMotif.variants) {
      assert(variant.publicUrlProposed.includes(`/p${motif.id.slice(1)}-${motif.slug}/`), `${variant.assetId}: slug mismatch with motif ${motif.id}`);
      assert(variant.targetUrl === undefined || variant.targetUrl === null || variant.targetUrl.includes(motif.slug) || variant.targetUrl.includes('#'), `${variant.assetId}: target mismatch`);
    }
    for (const routeLanguage of ['de', 'en']) {
      const route = routeByPath.get(routeLanguage === 'de' ? `/wehe-du-benutzt-es/${motif.slug}` : `/en/wehe-du-benutzt-es/${motif.slug}`);
      const linkVariant = assetMotif.variants.find((variant) => variant.language === routeLanguage && variant.variant === 'LINK');
      assert(linkVariant, `${motif.id} ${routeLanguage}: LINK variant missing`);
      assert(route.linkPreviewAssetProposed === linkVariant.publicUrlProposed, `${route.routeId}: linkPreviewAssetProposed mismatch`);
    }
  }
  for (const language of ['de', 'en']) {
    const hubPath = language === 'de' ? '/wehe-du-benutzt-es' : '/en/wehe-du-benutzt-es';
    const route = routeByPath.get(hubPath);
    assert(route && route.kind === 'hub' && route.language === language, `hub route ${language} missing`);
    assert(route.productCtaResolved === content.hub.cta[language].target, `hub ${language}: CTA target mismatch`);
    const p01Link = getVariant(motifAssets.P01, language, 'LINK');
    assert(p01Link && route.linkPreviewAssetProposed === p01Link.publicUrlProposed,
      `hub ${language}: linkPreviewAssetProposed must use the P01 planned LINK fallback`);
  }
  // Generic consistency: stored snapshot fields must agree with computed gate
  // truth. The Wave B baseline assertions (178 OPEN / 18 BLOCKED / 0 PASS and
  // P01/P13/EN blockers) live in tests/campaign/registries.test.mjs so a future
  // explicitly approved registry can still be loaded and emitted.
  const evaluated = evaluateRegistry(routes);
  assert(routes.summary.publicationAuthorized === evaluated.releaseApproved, 'routes summary publicationAuthorized mismatch');
  assert(routes.summary.publicationEligible === evaluated.summary.publicationEligible
    && routes.summary.sitemapEligible === evaluated.summary.sitemapEligible
    && routes.summary.indexNowEligible === evaluated.summary.indexNowEligible, 'routes summary eligibility mismatch');
  for (const route of routes.routes) {
    const evaluation = evaluateRoute(route, routes.releaseApproval);
    assert(route.eligibleForPublication === evaluation.eligibleForPublication
      && route.sitemapEligible === evaluation.sitemapEligible
      && route.indexNowEligible === evaluation.indexNowEligible, `${route.routeId}: stored eligibility flags disagree with evaluation`);
    assert(route.publicationDecision === evaluation.publicationDecision, `${route.routeId}: stored publicationDecision disagrees with evaluation`);
    if (!evaluation.eligibleForPublication) assert(route.publicationStatus === 'NOT_AUTHORIZED', `${route.routeId}: excluded route must remain NOT_AUTHORIZED`);
  }
  return { evaluated, motifContent, motifAssets };
}

export function getRouteById(routesRegistry, routeId) {
  return routesRegistry.routes.find((route) => route.routeId === routeId) || null;
}

export function getEntityContent(contentRegistry, entityId) {
  if (entityId === 'HUB') return contentRegistry.hub;
  return contentRegistry.motifs.find((motif) => motif.id === entityId) || null;
}

export function getRouteEntityId(route) {
  return route.kind === 'hub' ? 'HUB' : route.motifId;
}

export function getMotifAsset(assetsRegistry, motifId) {
  return assetsRegistry.motifs.find((motif) => motif.motifId === motifId) || null;
}

export function getCandidateAsset(assetsRegistry, motifId) {
  return assetsRegistry.candidateAssets.find((candidate) => candidate.motifId === motifId) || null;
}

export function getVariant(assetMotif, language, variantType) {
  return assetMotif?.variants.find((variant) => variant.language === language && variant.variant === variantType) || null;
}

export function replaceAssetVersion(assetMotif, language, variantType, newVersion) {
  const oldVariant = getVariant(assetMotif, language, variantType);
  assert(oldVariant, `variant ${variantType}/${language} missing`);
  assert(/^v\d{2}$/.test(newVersion), 'asset version must look like vNN');
  const oldSegment = `-${oldVariant.version}.`;
  assert(oldVariant.publicUrlProposed.includes(oldSegment), 'existing asset URL lacks version segment');
  const publicUrlProposed = oldVariant.publicUrlProposed.replace(oldSegment, `-${newVersion}.`);
  const filename = oldVariant.filename.replace(`-${oldVariant.version}.`, `-${newVersion}.`);
  const storagePathProposed = oldVariant.storagePathProposed.replace(`-${oldVariant.version}.`, `-${newVersion}.`);
  return {
    ...oldVariant,
    version: newVersion,
    filename,
    storagePathProposed,
    publicUrlProposed,
    status: 'PLANNED',
    filePresent: false,
    approvalStatus: 'NOT_APPROVED',
    checksum: null,
  };
}

export function candidateAssetRelativePreviewPath(candidate) {
  return `campaign-assets/preview/${candidate.motifId.toLowerCase()}/${candidate.sourcePath.split('/').at(-1)}`;
}

export function isPathInside(child, parent) {
  const resolvedChild = resolve(child);
  const resolvedParent = resolve(parent);
  return resolvedChild === resolvedParent || resolvedChild.startsWith(`${resolvedParent}${sep}`);
}

export function assertSafeRelativeOutputPath(relativePath) {
  assert(typeof relativePath === 'string' && relativePath.length > 0, 'output path must be a non-empty relative path');
  assert(!relativePath.includes('\0'), 'output path must not contain NUL');
  assert(!isAbsolute(relativePath), `absolute output path forbidden: ${relativePath}`);
  const segments = relativePath.split('/');
  assert(segments.every((segment) => segment && segment !== '.' && segment !== '..'), `output path traversal forbidden: ${relativePath}`);
  return relativePath;
}

/**
 * Fail-closed preflight for every file that will be written below baseDir.
 * Refuses a symlinked base, symlinked path components, traversal and lexical
 * escapes before any directory/file write occurs.
 */
export function assertSafeOutputTargets(baseDir, relativePaths) {
  const resolvedBase = resolve(baseDir);
  if (existsSync(resolvedBase)) {
    const st = lstatSync(resolvedBase);
    assert(!st.isSymbolicLink(), `symlinked output base forbidden: ${resolvedBase}`);
    assert(st.isDirectory(), `output base must be a directory: ${resolvedBase}`);
  }
  for (const rel of relativePaths) {
    assertSafeRelativeOutputPath(rel);
    const target = resolve(resolvedBase, rel);
    assert(isPathInside(target, resolvedBase) && target !== resolvedBase, `output target escapes base directory: ${rel}`);
    const segments = rel.split('/');
    let cursor = resolvedBase;
    for (let i = 0; i < segments.length; i += 1) {
      cursor = resolve(cursor, segments[i]);
      if (!existsSync(cursor)) continue;
      const st = lstatSync(cursor);
      assert(!st.isSymbolicLink(), `symlink output path forbidden: ${rel}`);
      if (i < segments.length - 1) assert(st.isDirectory(), `output path component is not a directory: ${rel}`);
    }
  }
  return resolvedBase;
}

export function assertOutputBaseNotInside(baseDir, forbiddenDir) {
  const resolvedBase = resolve(baseDir);
  const resolvedForbidden = resolve(forbiddenDir);
  if (existsSync(resolvedBase) && existsSync(resolvedForbidden)) {
    const realBase = realpathSync(resolvedBase);
    const realForbidden = realpathSync(resolvedForbidden);
    assert(!isPathInside(realBase, realForbidden), `output base resolves inside forbidden directory: ${resolvedBase}`);
  }
  assert(!isPathInside(resolvedBase, resolvedForbidden), `output base is inside forbidden directory: ${resolvedBase}`);
}
