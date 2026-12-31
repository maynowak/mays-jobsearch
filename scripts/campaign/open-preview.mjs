// MAYS-MARKETING-CAMPAIGN-01-CLEAN-PUBLIC-PREVIEW — public-safe open design preview generator.
// Generates 14 DE design-preview pages into a Vercel preview build output (dist)
// without touching source registries, production public/ emission or publication gates.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  DEFAULT_REPO_ROOT,
  assertOutputBaseNotInside,
  assertSafeOutputTargets,
  candidateAssetRelativePreviewPath,
  isPathInside,
  loadCampaignRegistries,
} from './lib/registry.mjs';
import { renderCampaignPage } from './templates/page.mjs';

export const OPEN_PREVIEW_BRANCH = 'feature/jm-marketing-campaign-01-preview';
export const OPEN_PREVIEW_NEUTRAL_COPY = 'Designentwurf – Inhalt in Vorbereitung.';
export const OPEN_PREVIEW_NEUTRAL_SUBTITLE = 'Motivstruktur – Inhalt in Vorbereitung';
export const OPEN_PREVIEW_NEUTRAL_CTA = 'Zur Kampagnen-Übersicht';
const CSS_SOURCE = resolve(DEFAULT_REPO_ROOT, 'scripts/campaign/templates/campaign.css');

export class OpenPreviewError extends Error {
  constructor(message, code = 'OPEN_PREVIEW_ERROR') {
    super(message);
    this.name = 'OpenPreviewError';
    this.code = code;
  }
}

export function buildOpenPreviewFiles({ registries, root = DEFAULT_REPO_ROOT } = {}) {
  const bundle = registries || loadCampaignRegistries();
  const files = new Map();
  files.set('campaign/campaign.css', readFileSync(CSS_SOURCE, 'utf8'));
  const favicon = resolve(root, 'public/favicon.ico');
  if (existsSync(favicon)) files.set('favicon.ico', readFileSync(favicon));

  const candidateHrefByMotif = {};
  for (const candidate of bundle.assets.candidateAssets) {
    const sourceFile = resolve(root, candidate.sourcePath);
    if (!existsSync(sourceFile)) throw new OpenPreviewError(`candidate source missing: ${candidate.sourcePath}`, 'CANDIDATE_MISSING');
    const relative = candidateAssetRelativePreviewPath(candidate);
    files.set(relative, readFileSync(sourceFile, 'utf8'));
    candidateHrefByMotif[candidate.motifId] = `/${relative}`;
  }

  const deRoutes = bundle.routes.routes.filter((route) => route.language === 'de');
  if (deRoutes.length !== 14) throw new OpenPreviewError(`expected 14 DE preview routes, got ${deRoutes.length}`, 'PREVIEW_ROUTE_COUNT');
  for (const route of deRoutes) {
    const html = renderCampaignPage({
      route,
      content: bundle.content,
      routes: bundle.routes.routes,
      assets: bundle.assets,
      mode: 'preview',
      eligibility: null,
      hreflangLinks: [],
      candidateHref: route.motifId ? candidateHrefByMotif[route.motifId] || null : null,
      candidateHrefByMotif,
      openDesignPreview: true,
    });
    files.set(`${route.path.replace(/^\//, '')}/index.html`, html);
  }
  return { files, bundle };
}

export function generateOpenDesignPreview({ outDir = resolve(DEFAULT_REPO_ROOT, 'dist'), root = DEFAULT_REPO_ROOT } = {}) {
  const resolvedOut = resolve(root, outDir);
  if (resolvedOut === resolve(root)) throw new OpenPreviewError('preview output must not be repository root', 'PREVIEW_ROOT_FORBIDDEN');
  if (isPathInside(resolvedOut, resolve(root, 'public'))) {
    throw new OpenPreviewError('open preview must not write into public/', 'PREVIEW_PUBLIC_FORBIDDEN');
  }
  try {
    assertOutputBaseNotInside(resolvedOut, resolve(root, 'public'));
  } catch (error) {
    throw new OpenPreviewError(error.message, 'PREVIEW_PUBLIC_FORBIDDEN');
  }
  const built = buildOpenPreviewFiles({ root });
  const targets = [...built.files.keys()];
  try {
    assertSafeOutputTargets(resolvedOut, targets);
  } catch (error) {
    throw new OpenPreviewError(error.message, 'PREVIEW_OUTPUT_PATH_FORBIDDEN');
  }
  mkdirSync(resolvedOut, { recursive: true });
  const written = [];
  for (const relativePath of targets.sort((a, b) => a.localeCompare(b))) {
    const content = built.files.get(relativePath);
    const target = resolve(resolvedOut, relativePath);
    mkdirSync(dirname(target), { recursive: true });
    if (Buffer.isBuffer(content)) writeFileSync(target, content);
    else writeFileSync(target, content, 'utf8');
    written.push(relativePath);
  }
  return { outDir: resolvedOut, writtenFiles: written };
}
