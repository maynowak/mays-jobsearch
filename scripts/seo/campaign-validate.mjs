#!/usr/bin/env node
// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — offline campaign metadata validator.
// Validates the three registries and, optionally, a generated preview directory.
// No network, no publication, no live IndexNow submission.

import { resolve } from 'node:path';
import { DEFAULT_REPO_ROOT, loadCampaignRegistries } from '../campaign/lib/registry.mjs';
import { validatePreviewDirectory } from '../campaign/lib/validate-page.mjs';
import { evaluateRegistry } from '../campaign/lib/gates.mjs';

export function validateCampaignRegistries({ root = DEFAULT_REPO_ROOT } = {}) {
  const bundle = loadCampaignRegistries();
  const evaluated = evaluateRegistry(bundle.routes);
  return {
    ok: true,
    registries: {
      routes: bundle.routes.routes.length,
      entities: 1 + bundle.content.motifs.length,
      plannedAssetVariants: bundle.assets.motifs.reduce((sum, motif) => sum + motif.variants.length, 0),
      previewVisualCandidates: bundle.assets.candidateAssets.length,
    },
    gates: {
      counts: evaluated.summary.gateCounts,
      publicationEligible: evaluated.summary.publicationEligible,
      sitemapEligible: evaluated.summary.sitemapEligible,
      indexNowEligible: evaluated.summary.indexNowEligible,
      releaseApproved: evaluated.releaseApproved,
    },
  };
}

export function validateCampaignPreview({ dir, root = DEFAULT_REPO_ROOT } = {}) {
  return validatePreviewDirectory({ dir, root });
}

function parseArgs(argv) {
  const args = { dir: null, root: DEFAULT_REPO_ROOT, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--dir') args.dir = argv[++i];
    else if (token === '--root') args.root = argv[++i];
    else if (token === '--json') args.json = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else throw new Error(`unknown argument: ${token}`);
  }
  return args;
}

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log('Usage: node scripts/seo/campaign-validate.mjs [--dir dist/campaign-preview] [--json]');
    return 0;
  }
  const registryResult = validateCampaignRegistries({ root: args.root });
  let previewResult = null;
  if (args.dir) {
    const dir = resolve(args.root, args.dir);
    previewResult = validateCampaignPreview({ dir, root: args.root });
  }
  const ok = registryResult.ok && (!previewResult || previewResult.ok);
  const output = { ok, registries: registryResult, preview: previewResult };
  if (args.json) console.log(JSON.stringify(output, null, 2));
  else {
    console.log(`Campaign registry validation: ${registryResult.ok ? 'PASS' : 'FAIL'} (${registryResult.registries.routes} route records, ${registryResult.registries.plannedAssetVariants} planned variants)`);
    console.log(`Gates: ${JSON.stringify(registryResult.gates.counts)}; publication eligible=${registryResult.gates.publicationEligible}; sitemap eligible=${registryResult.gates.sitemapEligible}`);
    if (previewResult) {
      console.log(`Campaign preview validation: ${previewResult.ok ? 'PASS' : 'FAIL'}`);
      for (const finding of previewResult.findings) console.error(`  - ${finding}`);
    }
  }
  return ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(DEFAULT_REPO_ROOT, 'scripts/seo/campaign-validate.mjs')) {
  try {
    process.exit(main());
  } catch (error) {
    console.error(`Campaign validation: FAIL — ${error.message}`);
    process.exit(1);
  }
}
