import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import {
  EXPECTED_MOTIF_IDS,
  EXPECTED_MOTIF_SLUGS,
  P01_COPY_EXPECTED,
  P02_COPY_EXPECTED,
  VISUAL_ORDER,
} from '../../scripts/campaign/lib/constants.mjs';
import {
  deepClone,
  getMotifAsset,
  getVariant,
  loadCampaignRegistries,
  replaceAssetVersion,
  validateAssetsRegistry,
  validateContentRegistry,
  validateRoutesRegistry,
} from '../../scripts/campaign/lib/registry.mjs';
import { evaluateRegistry } from '../../scripts/campaign/lib/gates.mjs';

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

describe('Wave B registries — routes, content, assets', () => {
  it('loads the canonical 28 route records (hub + 13 motifs, DE + EN)', () => {
    const bundle = loadCampaignRegistries();
    expect(bundle.routes.routes).toHaveLength(28);
    expect(bundle.routes.routes.filter((r) => r.kind === 'hub')).toHaveLength(2);
    expect(bundle.routes.routes.filter((r) => r.kind === 'motif')).toHaveLength(26);
    expect(bundle.routes.routes.filter((r) => r.language === 'de')).toHaveLength(14);
    expect(bundle.routes.routes.filter((r) => r.language === 'en')).toHaveLength(14);
    for (const route of bundle.routes.routes) {
      expect(route.path).toMatch(/^(?:\/en)?\/wehe-du-benutzt-es(?:\/[a-z0-9-]+)?$/);
      expect(route.canonical).toBe(`https://www.mays-job-matcher.app${route.path}`);
      expect(route.publicationStatus).toBe('NOT_AUTHORIZED');
      expect(route.publicationDecision).toBe('EXCLUDED_FROM_PUBLICATION');
      expect(route.eligibleForPublication).toBe(false);
      expect(route.sitemapEligible).toBe(false);
      expect(route.indexNowEligible).toBe(false);
      expect(route.sitemapStatus).toBe('NOT_LISTED');
      expect(route.indexNowStatus).toBe('NOT_SUBMITTED');
      expect(route.brandLink).toBe('https://www.mays-job-matcher.app/');
      expect(route.lastmod).toBeNull();
      expect(route.lifecycle.history[0]).toBe('ROUTE_DEFINED');
      expect(route.lifecycle.history.at(-1)).toBe(route.lifecycle.state);
      expect(Object.keys(route.gates)).toEqual(['PG01', 'PG02', 'PG03', 'PG04', 'PG05', 'PG06', 'PG07']);
    }
  });

  it('keeps fail-closed gate truth: 196 assessments, 178 OPEN, 18 BLOCKED, 0 PASS, 0 eligible', () => {
    const bundle = loadCampaignRegistries();
    const evaluated = evaluateRegistry(bundle.routes);
    expect(evaluated.releaseApproved).toBe(false);
    expect(evaluated.summary.totalRoutes).toBe(28);
    expect(evaluated.summary.gateCounts).toEqual({ OPEN: 178, BLOCKED: 18, PASS: 0 });
    expect(evaluated.summary.publicationEligible).toBe(0);
    expect(evaluated.summary.sitemapEligible).toBe(0);
    expect(evaluated.summary.indexNowEligible).toBe(0);
    expect(bundle.routes.summary.gateAssessments).toBe(196);
    expect(bundle.routes.summary.publicationAuthorized).toBe(false);
    expect(bundle.routes.releaseApproval).toMatchObject({
      approved: false,
      productionDeploymentApproved: false,
      indexNowApproved: false,
      mergeApproved: false,
    });
  });

  it('keeps P01 PG02, P13 PG05 and all EN PG06 blocked', () => {
    const { routes } = loadCampaignRegistries();
    for (const id of ['P01-DE', 'P01-EN']) {
      expect(routes.routes.find((r) => r.routeId === id).gates.PG02.status).toBe('BLOCKED');
    }
    for (const id of ['P13-DE', 'P13-EN']) {
      expect(routes.routes.find((r) => r.routeId === id).gates.PG05.status).toBe('BLOCKED');
    }
    for (const route of routes.routes.filter((r) => r.language === 'en')) {
      expect(route.gates.PG06.status).toBe('BLOCKED');
      expect(route.lifecycle.state).toBe('ROUTE_DEFINED');
    }
    for (const route of routes.routes.filter((r) => r.language === 'de')) {
      expect(route.lifecycle.state).toBe('ASSET_PENDING');
      expect(route.lifecycle.history).toEqual(['ROUTE_DEFINED', 'TEMPLATE_READY', 'CONTENT_DRAFT', 'ASSET_PENDING']);
    }
  });

  it('rejects unknown route gate status and invalid paths fail closed', () => {
    const bundle = loadCampaignRegistries();
    const badStatus = deepClone(bundle.routes);
    badStatus.routes[0].gates.PG01.status = 'MAYBE';
    expect(() => validateRoutesRegistry(badStatus)).toThrow(/unknown status/);

    const badPath = deepClone(bundle.routes);
    badPath.routes[0].path = '/wehe-du-benutzt-es?utm_source=x';
    expect(() => validateRoutesRegistry(badPath)).toThrow(/unsafe or invalid path/);

    const passWithoutEvidence = deepClone(bundle.routes);
    passWithoutEvidence.routes[0].gates.PG01.status = 'PASS';
    expect(() => validateRoutesRegistry(passWithoutEvidence)).toThrow(/PASS requires evidence/);
  });

  it('keeps P01/P02 owner copy verbatim, P03–P13 drafts, hub placeholder and copyEn null', () => {
    const { content } = loadCampaignRegistries();
    expect(content.motifs).toHaveLength(13);
    expect(content.hub.copyDe).toBeNull();
    expect(content.hub.copyStatus).toBe('PLACEHOLDER_NOT_OWNER_APPROVED');
    expect(content.hub.copyEn).toBeNull();
    const p01 = content.motifs.find((m) => m.id === 'P01');
    const p02 = content.motifs.find((m) => m.id === 'P02');
    expect(p01.copyDe).toBe(P01_COPY_EXPECTED);
    expect(p02.copyDe).toBe(P02_COPY_EXPECTED);
    expect(p01.copyDe).toContain('um vieles an einem Ort zu wandeln.');
    expect(p01.copyStatus).toBe('OWNER_VERSION');
    expect(p02.copyStatus).toBe('OWNER_VERSION');
    expect(p01.copyDeSha256).toBe(sha256(p01.copyDe));
    expect(p02.copyDeSha256).toBe(sha256(p02.copyDe));
    for (const motif of content.motifs) {
      expect(motif.copyEn).toBeNull();
      expect(motif.ownerApproval.approved).toBe(false);
      expect(motif.metadata.de.status).toBe('WORKING_DRAFT_NOT_APPROVED');
      expect(motif.metadata.en.status).toBe('EN_WORKING_DRAFT_NOT_APPROVED');
      expect(motif.cta.en.label).toBeNull();
      expect(motif.claimsFlags.length).toBeGreaterThan(0);
      expect(motif.hrFlags.length).toBeGreaterThan(0);
      if (motif.id !== 'P01' && motif.id !== 'P02') {
        expect(motif.copyStatus).toBe('DRAFT_REQUIRES_OWNER_APPROVAL');
      }
    }
    const p13 = content.motifs.find((m) => m.id === 'P13');
    expect(p13.copyDe).toContain('in Entwicklung');
    expect(p13.hrFlags).toContain('MANDATORY_IN_ENTWICKLUNG_LABEL');
    expect(p13.hrFlags).toContain('NO_HR_AVAILABILITY_CLAIM');
    expect(p13.claimsFlags).toContain('no-hr-availability');
  });

  it('all 13 motif slugs and CTA targets map to verified baseline or hub anchors', () => {
    const { content, routes } = loadCampaignRegistries();
    expect(content.motifs.map((m) => m.id)).toEqual(EXPECTED_MOTIF_IDS);
    for (const motif of content.motifs) {
      expect(motif.slug).toBe(EXPECTED_MOTIF_SLUGS[motif.id]);
      const route = routes.routes.find((r) => r.routeId === `${motif.id}-DE`);
      expect(route.path).toBe(`/wehe-du-benutzt-es/${motif.slug}`);
      expect(motif.cta.de.target).toBe(route.productCtaResolved);
      expect(motif.cta.de.label.length).toBeGreaterThan(0);
      const targetPath = motif.cta.de.target.split('#')[0];
      if (targetPath === '/wehe-du-benutzt-es') {
        expect(motif.cta.de.target === '/wehe-du-benutzt-es' || motif.cta.de.target.includes(motif.hubAnchor)).toBe(true);
      } else {
        expect(['/', '/ki-jobsuche', '/job-matching', '/bewerbungsverwaltung', '/lebenslauf-analyse', '/ats-analyse', '/datenschutzprinzipien']).toContain(targetPath);
      }
    }
    const p02 = content.motifs.find((m) => m.id === 'P02');
    expect(p02.cta.de).toMatchObject({ label: 'Jobs finden', target: '/ki-jobsuche' });
    const p01 = content.motifs.find((m) => m.id === 'P01');
    expect(p01.cta.de).toMatchObject({ label: 'Jobsuche starten', target: '/' });
  });

  it('rejects tampered P01 copy and non-null EN copy', () => {
    const { content } = loadCampaignRegistries();
    const tampered = deepClone(content);
    tampered.motifs[0].copyDe = 'Weeeehe! geändert';
    expect(() => validateContentRegistry(tampered)).toThrow(/hash mismatch|verbatim/);

    const enCopy = deepClone(content);
    enCopy.motifs[2].copyEn = 'Invented EN';
    expect(() => validateContentRegistry(enCopy)).toThrow(/copyEn must remain null/);
  });

  it('keeps 208 planned asset variants, 0 present/approved/published and P01/P02 visual order first', () => {
    const { assets } = loadCampaignRegistries();
    expect(assets.motifs).toHaveLength(13);
    expect(assets.motifs.flatMap((m) => m.variants)).toHaveLength(208);
    expect(assets.summary).toMatchObject({
      totalPlannedVariants: 208,
      plannedDeVariants: 104,
      plannedEnVariants: 104,
      filesPresent: 0,
      approved: 0,
      published: 0,
      visualCandidatesProduced: 2,
      visualCandidatesApproved: 0,
    });
    for (const motif of assets.motifs) {
      expect(motif.variants).toHaveLength(16);
      expect(motif.variants.filter((v) => v.language === 'de')).toHaveLength(8);
      expect(motif.variants.filter((v) => v.language === 'en')).toHaveLength(8);
      for (const variant of motif.variants) {
        expect(variant.status).toBe('PLANNED');
        expect(variant.filePresent).toBe(false);
        expect(variant.approvalStatus).toBe('NOT_APPROVED');
        expect(variant.checksum).toBeNull();
        expect(variant.visibleBrandDomain).toBe(true);
        expect(variant.storagePathProposed.startsWith('public/campaign-assets/')).toBe(true);
        expect(variant.publicUrlProposed).toMatch(/-v\d{2}\.(png|jpe?g|webp)$/);
      }
    }
    expect(assets.visualProductionPolicy.order).toEqual(VISUAL_ORDER);
    expect(assets.visualProductionPolicy.first).toEqual(['P01', 'P02']);
    expect(assets.visualProductionPolicy.nextCandidatesAfterP01P02).toEqual(['P04', 'P05', 'P08', 'P11']);
    expect(assets.candidateAssets.map((c) => c.motifId)).toEqual(['P01', 'P02']);
    for (const candidate of assets.candidateAssets) {
      expect(candidate.status).toBe('DRAFT_VISUAL_CANDIDATE_PENDING_OWNER_APPROVAL');
      expect(candidate.approvalStatus).toBe('NOT_APPROVED');
      expect(candidate.publicationStatus).toBe('NOT_PUBLISHED');
      expect(candidate.synthetic).toBe(true);
      expect(candidate.aiGenerated).toBe(false);
      expect(candidate.usesRealCvData).toBe(false);
      expect(candidate.sha256).toMatch(/^[a-f0-9]{64}$/);
    }
  });

  it('supports immutable asset version replacement without changing motif route or 208 plan', () => {
    const { assets, routes } = loadCampaignRegistries();
    const p01 = getMotifAsset(assets, 'P01');
    const before = getVariant(p01, 'de', 'LINK');
    const next = replaceAssetVersion(p01, 'de', 'LINK', 'v02');
    expect(before.version).toBe('v01');
    expect(next.version).toBe('v02');
    expect(next.publicUrlProposed).toBe(before.publicUrlProposed.replace('-v01.', '-v02.'));
    expect(next.status).toBe('PLANNED');
    expect(next.filePresent).toBe(false);
    expect(next.approvalStatus).toBe('NOT_APPROVED');
    expect(next.checksum).toBeNull();
    expect(routes.routes.find((r) => r.routeId === 'P01-DE').path).toBe('/wehe-du-benutzt-es/weeeehe');
    expect(assets.motifs.flatMap((m) => m.variants)).toHaveLength(208);
  });

  it('rejects tampered asset plans (missing variant, filePresent or wrong brand flag)', () => {
    const { assets } = loadCampaignRegistries();
    const missing = deepClone(assets);
    missing.motifs[0].variants.pop();
    expect(() => validateAssetsRegistry(missing)).toThrow(/expected 16 variants/);

    const present = deepClone(assets);
    present.motifs[0].variants[0].filePresent = true;
    expect(() => validateAssetsRegistry(present)).toThrow(/planned variant must remain PLANNED/);

    const noBrand = deepClone(assets);
    noBrand.motifs[0].variants[0].visibleBrandDomain = false;
    expect(() => validateAssetsRegistry(noBrand)).toThrow(/visible brand\/domain flag required/);
  });
});
