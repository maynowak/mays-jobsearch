#!/usr/bin/env node
// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — preview/staging static campaign generator.
// Writes ONLY to an explicit preview/staging output directory; never to public/.
// Public emission is a separate guarded path (emit-public.mjs).

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import {
  DEFAULT_REPO_ROOT,
  assertOutputBaseNotInside,
  assertSafeOutputTargets,
  candidateAssetRelativePreviewPath,
  getCandidateAsset,
  getRouteEntityId,
  isPathInside,
  loadCampaignRegistries,
  validateAssetsRegistry,
  validateContentRegistry,
  validateRegistryConsistency,
  validateRoutesRegistry,
} from './lib/registry.mjs';
import { evaluateRegistry } from './lib/gates.mjs';
import { renderCampaignPage } from './templates/page.mjs';

export class CampaignGeneratorError extends Error {
  constructor(message, code = 'CAMPAIGN_GENERATOR_ERROR') {
    super(message);
    this.name = 'CampaignGeneratorError';
    this.code = code;
  }
}

export const DEFAULT_PREVIEW_OUT = 'dist/campaign-preview';
const CSS_SOURCE = resolve(DEFAULT_REPO_ROOT, 'scripts/campaign/templates/campaign.css');

function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function assertSafePreviewOutput(outDir, root) {
  const resolvedOut = resolve(outDir);
  const publicDir = resolve(root, 'public');
  if (resolvedOut === resolve(root)) {
    throw new CampaignGeneratorError('preview output must not be the repository root', 'PREVIEW_ROOT_OUTPUT_FORBIDDEN');
  }
  try {
    assertOutputBaseNotInside(resolvedOut, publicDir);
  } catch (error) {
    throw new CampaignGeneratorError(`preview output must never be inside public/: ${resolvedOut} (${error.message})`, 'PREVIEW_PUBLIC_OUTPUT_FORBIDDEN');
  }
  return resolvedOut;
}

function candidateHrefFor(candidate) {
  return `/${candidateAssetRelativePreviewPath(candidate)}`;
}

/**
 * Pure builder: returns deterministic files + manifest without writing.
 */
export function buildPreviewFiles({ registries, root = DEFAULT_REPO_ROOT } = {}) {
  const bundle = registries || loadCampaignRegistries();
  validateRoutesRegistry(bundle.routes);
  validateContentRegistry(bundle.content);
  validateAssetsRegistry(bundle.assets, { root });
  const consistency = validateRegistryConsistency(bundle);
  const evaluated = evaluateRegistry(bundle.routes);
  const css = readFileSync(CSS_SOURCE, 'utf8');
  const files = new Map();
  files.set('campaign/campaign.css', css);
  // Reuse the existing baseline favicon in preview output to avoid a missing
  // /favicon.ico request; this is not a campaign page or new asset.
  const faviconPath = resolve(root, 'public/favicon.ico');
  if (existsSync(faviconPath)) files.set('favicon.ico', readFileSync(faviconPath));

  const candidateHrefByMotif = {};
  const candidateManifest = [];
  for (const candidate of bundle.assets.candidateAssets) {
    const sourceFile = resolve(root, candidate.sourcePath);
    if (!existsSync(sourceFile)) {
      throw new CampaignGeneratorError(`candidate asset source missing: ${candidate.sourcePath}`, 'CANDIDATE_ASSET_MISSING');
    }
    const content = readFileSync(sourceFile, 'utf8');
    const relativePreview = candidateAssetRelativePreviewPath(candidate);
    files.set(relativePreview, content);
    candidateHrefByMotif[candidate.motifId] = `/${relativePreview}`;
    candidateManifest.push({
      motifId: candidate.motifId,
      assetId: candidate.assetId,
      status: candidate.status,
      approvalStatus: candidate.approvalStatus,
      publicationStatus: candidate.publicationStatus,
      sourcePath: candidate.sourcePath,
      previewPath: relativePreview,
      sha256: sha256(content),
    });
  }

  // Preview renders the 14 structurally available DE routes (hub + 13 motifs).
  // EN routes stay structurally registered but are never rendered from missing
  // translations (copyEn is null; PG06 is BLOCKED; no invented EN).
  const deRoutes = bundle.routes.routes.filter((route) => route.language === 'de');
  const enRoutes = bundle.routes.routes.filter((route) => route.language === 'en');
  if (deRoutes.length !== 14) {
    throw new CampaignGeneratorError(`expected 14 DE routes for preview, got ${deRoutes.length}`, 'PREVIEW_ROUTE_COUNT');
  }
  const generatedRouteIds = [];
  const generatedPaths = [];
  for (const route of deRoutes) {
    const entityId = getRouteEntityId(route);
    const eligibility = evaluated.byRouteId[route.routeId];
    const html = renderCampaignPage({
      route,
      content: bundle.content,
      routes: bundle.routes.routes,
      assets: bundle.assets,
      mode: 'preview',
      eligibility,
      hreflangLinks: [],
      candidateHref: route.motifId ? candidateHrefByMotif[route.motifId] || null : null,
      candidateHrefByMotif,
    });
    const relativePath = `${route.path.replace(/^\//, '')}/index.html`;
    files.set(relativePath, html);
    generatedRouteIds.push(route.routeId);
    generatedPaths.push(route.path);
    if (!entityId) throw new CampaignGeneratorError(`no entity for ${route.routeId}`);
  }

  const sortedFiles = [...files.entries()]
    .map(([relativePath, content]) => {
      const text = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
      return {
        relativePath,
        bytes: text.length,
        sha256: createHash('sha256').update(text).digest('hex'),
        text: Buffer.isBuffer(content) ? null : content,
        binary: Buffer.isBuffer(content) ? content : null,
      };
    })
    .sort((a, b) => a.relativePath.localeCompare(b.relativePath));

  const manifest = {
    schemaVersion: 1,
    generator: 'MAYS-MARKETING-CAMPAIGN-01-WAVE-B',
    mode: 'preview',
    publicationAuthorized: false,
    publicWrites: 0,
    generatedAt: null,
    baselineSha: bundle.routes.baselineSha,
    structuralRoutes: {
      totalRegistered: bundle.routes.routes.length,
      renderedDe: generatedRouteIds.length,
      blockedEn: enRoutes.length,
      renderedRouteIds: generatedRouteIds,
      renderedPaths: generatedPaths,
      blockedRoutes: enRoutes.map((route) => ({
        routeId: route.routeId,
        path: route.path,
        reason: 'EN_COPY_NOT_SUPPLIED_AND_PG06_BLOCKED_NO_INVENTED_EN',
      })),
      all13MotifDeRoutesPrepared: bundle.content.motifs.every((motif) => deRoutes.some((route) => route.motifId === motif.id)),
      hubDePrepared: deRoutes.some((route) => route.kind === 'hub'),
    },
    gates: {
      releaseApproved: evaluated.releaseApproved,
      publicationEligible: evaluated.summary.publicationEligible,
      sitemapEligible: evaluated.summary.sitemapEligible,
      indexNowEligible: evaluated.summary.indexNowEligible,
      gateCounts: evaluated.summary.gateCounts,
    },
    assetPlan: {
      totalPlannedVariants: bundle.assets.summary.totalPlannedVariants,
      plannedFilesPresent: bundle.assets.summary.filesPresent,
      approved: bundle.assets.summary.approved,
      published: bundle.assets.summary.published,
      visualOrder: bundle.assets.visualProductionPolicy.order,
      visualCandidates: candidateManifest,
    },
    contentPolicy: {
      p01CopyVerbatim: true,
      p02CopyVerbatim: true,
      p01CopySha256: consistency.motifContent.P01.copyDeSha256,
      p02CopySha256: consistency.motifContent.P02.copyDeSha256,
      copyEnAllNull: bundle.content.motifs.every((motif) => motif.copyEn === null) && bundle.content.hub.copyEn === null,
      hubCopyPlaceholderOnly: bundle.content.hub.copyDe === null,
      p13LabelInEntwicklung: true,
    },
    files: sortedFiles.map(({ relativePath, bytes, sha256: hash }) => ({ relativePath, bytes, sha256: hash })),
  };

  return { files: sortedFiles, manifest, evaluated, bundle };
}

export function generatePreview({ outDir = DEFAULT_PREVIEW_OUT, root = DEFAULT_REPO_ROOT, registries } = {}) {
  const resolvedOut = assertSafePreviewOutput(resolve(root, outDir), root);
  const built = buildPreviewFiles({ registries, root });
  const targetPaths = [...built.files.map((file) => file.relativePath), 'campaign-preview-manifest.json'];
  try {
    assertSafeOutputTargets(resolvedOut, targetPaths);
  } catch (error) {
    throw new CampaignGeneratorError(error.message, 'PREVIEW_OUTPUT_PATH_FORBIDDEN');
  }
  mkdirSync(resolvedOut, { recursive: true });
  for (const file of built.files) {
    const target = resolve(resolvedOut, file.relativePath);
    mkdirSync(dirname(target), { recursive: true });
    if (file.binary) writeFileSync(target, file.binary);
    else writeFileSync(target, file.text, 'utf8');
  }
  const manifestPath = resolve(resolvedOut, 'campaign-preview-manifest.json');
  writeFileSync(manifestPath, `${JSON.stringify(built.manifest, null, 2)}\n`, 'utf8');
  return {
    outDir: resolvedOut,
    manifestPath,
    manifest: built.manifest,
    writtenFiles: [...built.files.map((file) => file.relativePath), 'campaign-preview-manifest.json'],
  };
}

function parseCliArgs(argv) {
  const args = { mode: 'preview', outDir: DEFAULT_PREVIEW_OUT, root: DEFAULT_REPO_ROOT };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--mode') args.mode = argv[++i];
    else if (token === '--out') args.outDir = argv[++i];
    else if (token === '--root') args.root = argv[++i];
    else if (token === '--help' || token === '-h') args.help = true;
    else throw new CampaignGeneratorError(`unknown argument: ${token}`, 'CLI_ARGS');
  }
  return args;
}

export async function runCli(argv = process.argv.slice(2)) {
  const args = parseCliArgs(argv);
  if (args.help) {
    console.log('Usage: node scripts/campaign/generate.mjs --mode preview|staging --out dist/campaign-preview');
    return 0;
  }
  if (!['preview', 'staging'].includes(args.mode)) {
    throw new CampaignGeneratorError('generate.mjs only supports preview/staging; public emission is separate and guarded', 'PREVIEW_MODE_ONLY');
  }
  const result = generatePreview({ outDir: args.outDir, root: args.root });
  const manifest = result.manifest;
  console.log(`Campaign preview generated: ${manifest.structuralRoutes.renderedDe} DE routes, ${manifest.structuralRoutes.blockedEn} EN blocked, publicWrites=${manifest.publicWrites}`);
  console.log(`Out: ${relative(process.cwd(), result.outDir) || '.'}`);
  console.log(`Publication eligible: ${manifest.gates.publicationEligible}; sitemap eligible: ${manifest.gates.sitemapEligible}; IndexNow eligible: ${manifest.gates.indexNowEligible}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(DEFAULT_REPO_ROOT, 'scripts/campaign/generate.mjs')) {
  runCli().then((code) => process.exit(code)).catch((error) => {
    console.error(`${error.code || 'ERROR'}: ${error.message}`);
    process.exit(1);
  });
}
