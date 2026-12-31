import { afterEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { join, relative } from 'node:path';
import { loadCampaignRegistries, deepClone, DEFAULT_REPO_ROOT } from '../../scripts/campaign/lib/registry.mjs';
import { evaluateGate, evaluateRoute } from '../../scripts/campaign/lib/gates.mjs';
import { canTransitionLifecycle } from '../../scripts/campaign/lib/lifecycle.mjs';
import { emitPublicCampaign } from '../../scripts/campaign/emit-public.mjs';
import { CampaignGeneratorError, generatePreview } from '../../scripts/campaign/generate.mjs';
import { getPublicIndexableRoutes, getSitemapEntries } from '../../scripts/seo/public-routes.mjs';
import { renderCampaignPage } from '../../scripts/campaign/templates/page.mjs';
import { escapeHtml } from '../../scripts/campaign/lib/html.mjs';
import { makeApprovedFixture } from './fixtures.mjs';

const tmpDirs = [];
function makeTmp(prefix = 'waveb1-sec-') {
  const dir = mkdtempSync(join('/tmp/opencode', prefix));
  tmpDirs.push(dir);
  return dir;
}
afterEach(() => {
  while (tmpDirs.length) rmSync(tmpDirs.pop(), { recursive: true, force: true });
});

function hashTree(dir) {
  const out = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.push([relative(dir, full), createHash('sha256').update(readFileSync(full)).digest('hex')]);
    }
  };
  if (existsSync(dir)) walk(dir);
  return out;
}

function refused(fn, pattern) {
  const out = makeTmp('waveb1-out-');
  expect(() => fn(out)).toThrow(pattern);
  expect(existsSync(out) ? readdirSync(out) : []).toEqual([]);
}

const approvedP01 = () => makeApprovedFixture({ routeIds: ['P01-DE'] });

describe('B.1-04 Publication gate negative security tests (SEC-C01..SEC-C17)', () => {
  it('SEC-C01 missing gate is blocked', () => {
    const fixture = approvedP01();
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    delete route.gates.PG03;
    expect(evaluateGate('PG03', undefined).valid).toBe(false);
    expect(evaluateRoute(route, fixture.routes.releaseApproval).eligibleForPublication).toBe(false);
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /no route is eligible|NO_ELIGIBLE_ROUTES/);
  });

  it('SEC-C02 unknown gate status is blocked', () => {
    const fixture = approvedP01();
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    route.gates.PG01.status = 'BYPASS';
    expect(evaluateGate('PG01', route.gates.PG01).valid).toBe(false);
    expect(evaluateRoute(route, fixture.routes.releaseApproval).eligibleForPublication).toBe(false);
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /no route is eligible|NO_ELIGIBLE_ROUTES/);
  });

  it('SEC-C03 PASS without evidence is blocked', () => {
    const fixture = approvedP01();
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    route.gates.PG02.evidenceRefs = [];
    expect(evaluateGate('PG02', route.gates.PG02).passed).toBe(false);
    expect(evaluateRoute(route, fixture.routes.releaseApproval).eligibleForPublication).toBe(false);
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /no route is eligible|NO_ELIGIBLE_ROUTES/);
  });

  it('SEC-C04 missing owner content approval is blocked', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'], approveContent: false });
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /content is not owner-approved|CONTENT_NOT_OWNER_APPROVED/);
  });

  it('SEC-C05 missing release approval is blocked', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'], releaseApproved: false });
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /NOT_AUTHORIZED/);
  });

  it('SEC-C06 unapproved asset is blocked', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'], approveAssets: false });
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /asset is not approved|ASSET_NOT_APPROVED/);
  });

  it('SEC-C07 unapproved/placeholder text is blocked', () => {
    const fixture = approvedP01();
    fixture.content.motifs.find((m) => m.id === 'P01').copyDe = '';
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /public copy is missing\/placeholder|CONTENT_PLACEHOLDER_NOT_PUBLIC/);
  });

  it('SEC-C08 EN without translation is blocked and preview never renders EN', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-EN'], enCopy: false });
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /public copy is missing\/placeholder|CONTENT_PLACEHOLDER_NOT_PUBLIC/);
    const manifest = generatePreview({ outDir: join(makeTmp(), 'preview') }).manifest;
    expect(manifest.structuralRoutes.renderedDe).toBe(14);
    expect(manifest.structuralRoutes.blockedEn).toBe(14);
    expect(manifest.structuralRoutes.renderedPaths.some((path) => path.startsWith('/en/'))).toBe(false);
  });

  it('SEC-C09 P13 without HR gate approval is blocked', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P13-DE'] });
    const route = fixture.routes.routes.find((r) => r.routeId === 'P13-DE');
    route.gates.PG05 = { status: 'BLOCKED', note: 'HR gate not approved', evidenceRefs: [], updatedAt: null };
    expect(evaluateRoute(route, fixture.routes.releaseApproval).blockedGates).toContain('PG05');
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /no route is eligible|NO_ELIGIBLE_ROUTES/);
  });

  it('SEC-C10 invalid output path (public/root/preview mode) is blocked', () => {
    expect(() => generatePreview({ outDir: join(DEFAULT_REPO_ROOT, 'public') })).toThrow(CampaignGeneratorError);
    expect(() => generatePreview({ outDir: join(DEFAULT_REPO_ROOT, 'public/wehe-du-benutzt-es') })).toThrow(/inside public|forbidden/i);
    expect(() => generatePreview({ outDir: DEFAULT_REPO_ROOT })).toThrow(/repository root/);
    expect(() => generatePreview({ outDir: join(makeTmp(), 'preview'), root: DEFAULT_REPO_ROOT })).not.toThrow();
  });

  it('SEC-C11 path traversal in route or output path is blocked', () => {
    const fixture = approvedP01();
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    route.path = '/wehe-du-benutzt-es/../../outside';
    route.canonical = `https://www.mays-job-matcher.app${route.path}`;
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /INVALID_ROUTE_PATH|invalid campaign route path/);
    expect(() => emitPublicCampaign({ outRoot: makeTmp(), registries: approvedP01(), write: false })).not.toThrow();
  });

  it('SEC-C12 symlink escape from allowed output directory is blocked before any write', () => {
    const base = makeTmp('waveb1-symlink-base-');
    const outside = makeTmp('waveb1-symlink-outside-');
    symlinkSync(outside, join(base, 'wehe-du-benutzt-es'));
    expect(() => generatePreview({ outDir: base })).toThrow(/symlink output path forbidden|PREVIEW_OUTPUT_PATH_FORBIDDEN/);
    expect(readdirSync(outside)).toEqual([]);
    expect(readdirSync(base)).toEqual(['wehe-du-benutzt-es']);

    const publicBase = makeTmp('waveb1-symlink-public-');
    const outsidePublic = makeTmp('waveb1-symlink-outside-public-');
    symlinkSync(outsidePublic, join(publicBase, 'wehe-du-benutzt-es'));
    const fixture = approvedP01();
    expect(() => emitPublicCampaign({ outRoot: publicBase, registries: fixture })).toThrow(/symlink output path forbidden|OUTPUT_PATH_FORBIDDEN/);
    expect(readdirSync(outsidePublic)).toEqual([]);
    expect(readdirSync(publicBase)).toEqual(['wehe-du-benutzt-es']);
  });

  it('SEC-C13 HTML/attribute injection is neutralized', () => {
    expect(escapeHtml('<script>alert("x")</script>')).not.toContain('<script>');
    const fixture = approvedP01();
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    const motif = fixture.content.motifs.find((m) => m.id === 'P01');
    motif.title = 'Titel "><script>alert(1)</script>';
    motif.subtitle = 'Untertitel <img src=x onerror=alert(2)>';
    motif.metadata.de.title = 'Meta "><script>alert(3)</script>';
    motif.cta.de.label = 'CTA "><script>alert(4)</script>';
    motif.cta.de.target = '/"><script>alert(5)</script>';
    const html = renderCampaignPage({
      route,
      content: fixture.content,
      routes: fixture.routes.routes,
      assets: fixture.assets,
      mode: 'preview',
      eligibility: null,
    });
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(2)&gt;');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&quot;&gt;&lt;script&gt;');
  });

  it('SEC-C14 manipulated sitemap permission flags cannot add routes without gates + release approval', () => {
    const actual = loadCampaignRegistries();
    expect(getPublicIndexableRoutes(actual.routes)).toHaveLength(19);
    expect(getSitemapEntries(actual.routes)).toHaveLength(19);
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'], releaseApproved: false });
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    route.eligibleForPublication = true;
    route.sitemapEligible = true;
    route.indexNowEligible = true;
    route.publicationStatus = 'PUBLISHED';
    route.sitemapStatus = 'LISTED';
    expect(getPublicIndexableRoutes(fixture.routes)).toHaveLength(19);
    expect(getSitemapEntries(fixture.routes)).toHaveLength(19);
    expect(getPublicIndexableRoutes(fixture.routes)).not.toContain('/wehe-du-benutzt-es/weeeehe');
  });

  it('SEC-C15 missing hub dependency is blocked', () => {
    const fixture = makeApprovedFixture({ routeIds: ['HUB-DE'], hubCopy: true });
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /HUB_DEPENDENCIES_NOT_ELIGIBLE/);
  });

  it('SEC-C16 inconsistent lifecycle approval is blocked', () => {
    const fixture = approvedP01();
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    route.lifecycle = { state: 'ASSET_PENDING', history: ['ROUTE_DEFINED', 'TEMPLATE_READY', 'CONTENT_DRAFT', 'ASSET_PENDING'] };
    refused((out) => emitPublicCampaign({ outRoot: out, registries: fixture }), /INCONSISTENT_LIFECYCLE_APPROVAL|inconsistent lifecycle approval/);
    expect(canTransitionLifecycle(route, 'PUBLICATION_READY', { releaseApproval: fixture.routes.releaseApproval }).allowed).toBe(false);
  });

  it('SEC-C17 stale approval after text or image change is blocked', () => {
    const textFixture = approvedP01();
    const motif = textFixture.content.motifs.find((m) => m.id === 'P01');
    motif.copyDe = `${motif.copyDe}\nGeänderter Text nach Freigabe.`;
    refused((out) => emitPublicCampaign({ outRoot: out, registries: textFixture }), /STALE_CONTENT_APPROVAL|stale or unbound content approval digest/);

    const assetFixture = approvedP01();
    const p01Asset = assetFixture.assets.motifs.find((m) => m.motifId === 'P01');
    const link = p01Asset.variants.find((v) => v.language === 'de' && v.variant === 'LINK');
    link.checksum = 'c'.repeat(64);
    refused((out) => emitPublicCampaign({ outRoot: out, registries: assetFixture }), /STALE_ASSET_APPROVAL|stale\/unbound/);
  });

  it('real public directory is byte-identical before/after refused emission and CLI refusal', () => {
    const publicDir = join(DEFAULT_REPO_ROOT, 'public');
    const before = hashTree(publicDir);
    expect(() => emitPublicCampaign()).toThrow(/NOT_AUTHORIZED/);
    const cli = spawnSync(process.execPath, ['scripts/campaign/emit-public.mjs'], { cwd: DEFAULT_REPO_ROOT, encoding: 'utf8' });
    expect(cli.status).toBe(1);
    expect(`${cli.stdout}${cli.stderr}`).toContain('PUBLICATION_NOT_AUTHORIZED');
    expect(hashTree(publicDir)).toEqual(before);
  });
});
