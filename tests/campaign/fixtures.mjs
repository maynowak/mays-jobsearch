// Test-only fixtures. They mutate deep clones in memory and are never written to
// registries, public/ or production. Fixture copy/EN strings exist only to test
// the gate/emitter mechanics; the real registries keep copyEn = null.

import { deepClone, getMotifAsset, getVariant, loadCampaignRegistries, sha256 } from '../../scripts/campaign/lib/registry.mjs';
import { GATE_IDS } from '../../scripts/campaign/lib/constants.mjs';

export function loadRealBundle() {
  return loadCampaignRegistries();
}

export function makeApprovedFixture({
  routeIds = [],
  releaseApproved = true,
  approveContent = true,
  approveAssets = true,
  setLastmod = true,
  lastmod = '2026-12-31',
  enCopy = false,
  hubCopy = false,
} = {}) {
  const bundle = deepClone(loadRealBundle());
  const approved = new Set(routeIds);

  if (releaseApproved) {
    bundle.routes.releaseApproval = {
      approved: true,
      approvedAt: '2026-12-31T00:00:00Z',
      approvalRef: 'TEST-FIXTURE-ONLY',
      scope: 'TEST_FIXTURE_ONLY_NOT_A_REAL_APPROVAL',
      productionDeploymentApproved: false,
      indexNowApproved: false,
      mergeApproved: false,
      note: 'Test fixture only; never a real release approval.',
    };
  }

  for (const route of bundle.routes.routes) {
    if (!approved.has(route.routeId)) continue;
    for (const gateId of GATE_IDS) {
      route.gates[gateId] = {
        status: 'PASS',
        note: 'TEST_FIXTURE_EVIDENCE_ONLY',
        evidenceRefs: [`TEST-FIXTURE-${route.routeId}-${gateId}`],
        updatedAt: '2026-12-31',
      };
    }
    if (setLastmod) route.lastmod = lastmod;
    route.lifecycle = {
      state: 'PUBLICATION_READY',
      history: ['ROUTE_DEFINED', 'TEMPLATE_READY', 'CONTENT_DRAFT', 'ASSET_PENDING', 'OWNER_APPROVED', 'PREVIEW_READY', 'PUBLICATION_READY'],
    };
  }

  const approvedMotifs = new Set(bundle.routes.routes.filter((r) => approved.has(r.routeId) && r.kind === 'motif').map((r) => r.motifId));
  const approvedLanguagesByMotif = new Map();
  for (const route of bundle.routes.routes) {
    if (!approved.has(route.routeId) || route.kind !== 'motif') continue;
    if (!approvedLanguagesByMotif.has(route.motifId)) approvedLanguagesByMotif.set(route.motifId, new Set());
    approvedLanguagesByMotif.get(route.motifId).add(route.language);
  }

  if (approveContent) {
    if (approved.has('HUB-DE') || approved.has('HUB-EN')) {
      bundle.content.hub.ownerApproval = {
        approved: true,
        approvedAt: '2026-12-31T00:00:00Z',
        approvalRef: 'TEST-FIXTURE-CONTENT-HUB',
        approvalType: 'CONTENT_APPROVAL',
      };
      if (hubCopy) {
        bundle.content.hub.copyDe = 'Fixture-Hub-Text nur für den Test.';
        bundle.content.hub.copyStatus = 'OWNER_VERSION';
        bundle.content.hub.copyEn = 'Fixture hub text for tests only.';
      }
      if (enCopy || hubCopy) bundle.content.hub.cta.en.label = 'Find jobs';
      const hubDigests = {};
      if (typeof bundle.content.hub.copyDe === 'string') hubDigests.de = sha256(bundle.content.hub.copyDe);
      if (typeof bundle.content.hub.copyEn === 'string') hubDigests.en = sha256(bundle.content.hub.copyEn);
      bundle.content.hub.ownerApproval.copySha256ByLanguage = hubDigests;
    }
    for (const motif of bundle.content.motifs) {
      if (!approvedMotifs.has(motif.id)) continue;
      motif.ownerApproval = {
        approved: true,
        approvedAt: '2026-12-31T00:00:00Z',
        approvalRef: `TEST-FIXTURE-CONTENT-${motif.id}`,
        approvalType: 'CONTENT_APPROVAL',
      };
      if (enCopy) {
        motif.copyEn = `Fixture EN copy for ${motif.id} (test only).`;
        motif.cta.en.label = 'Find jobs';
      }
      const digests = { de: sha256(motif.copyDe) };
      if (typeof motif.copyEn === 'string') digests.en = sha256(motif.copyEn);
      motif.ownerApproval.copySha256ByLanguage = digests;
    }
  }

  if (approveAssets) {
    const approveVariant = (motifId, language, variantType) => {
      const motif = getMotifAsset(bundle.assets, motifId);
      const variant = motif ? getVariant(motif, language, variantType) : null;
      if (!variant) throw new Error(`fixture asset missing ${motifId}/${language}/${variantType}`);
      variant.status = 'APPROVED';
      variant.approvalStatus = 'APPROVED';
      variant.filePresent = true;
      variant.checksum = 'b'.repeat(64);
      variant.approvedChecksum = variant.checksum;
      variant.approvalRef = `TEST-FIXTURE-ASSET-${motifId}-${language}-${variantType}`;
    };
    for (const [motifId, languages] of approvedLanguagesByMotif) {
      for (const language of languages) {
        approveVariant(motifId, language, 'LINK');
        approveVariant(motifId, language, 'WEB');
      }
    }
    for (const route of bundle.routes.routes) {
      if (!approved.has(route.routeId) || route.kind !== 'hub') continue;
      approveVariant('P01', route.language, 'LINK');
    }
  }

  return bundle;
}
