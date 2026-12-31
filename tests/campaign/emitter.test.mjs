import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildPublicEmission,
  emitPublicCampaign,
} from '../../scripts/campaign/emit-public.mjs';
import { loadCampaignRegistries, deepClone, DEFAULT_REPO_ROOT } from '../../scripts/campaign/lib/registry.mjs';
import { PUBLIC_META_ROBOTS } from '../../scripts/campaign/lib/constants.mjs';
import { makeApprovedFixture } from './fixtures.mjs';

const tmpDirs = [];
function makeTmp() {
  const dir = mkdtempSync(join('/tmp/opencode', 'waveb-public-'));
  tmpDirs.push(dir);
  return dir;
}
afterEach(() => {
  while (tmpDirs.length) rmSync(tmpDirs.pop(), { recursive: true, force: true });
});

function expectRefusedWithoutWrites(fn, pattern) {
  const out = makeTmp();
  expect(() => fn(out)).toThrow(pattern);
  expect(existsSync(out) ? readdirSync(out) : []).toEqual([]);
}

describe('Wave B guarded public emission', () => {
  it('refuses the real Wave B registry before any write (PUBLICATION_NOT_AUTHORIZED)', () => {
    expectRefusedWithoutWrites((out) => emitPublicCampaign({ outRoot: out }), /NOT_AUTHORIZED/);
    expect(() => buildPublicEmission()).toThrow(/NOT_AUTHORIZED/);
    const out = makeTmp();
    expect(() => emitPublicCampaign({ outRoot: out })).toThrow(/NOT_AUTHORIZED/);
    expect(readdirSync(out)).toEqual([]);
  });

  it('refuses all-PASS routes if release approval is absent', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'], releaseApproved: false });
    expectRefusedWithoutWrites(
      (out) => emitPublicCampaign({ outRoot: out, registries: fixture }),
      /NOT_AUTHORIZED/
    );
  });

  it('refuses P01-DE if PG02 remains blocked, P13-DE if PG05 remains blocked, EN if PG06 remains blocked', () => {
    for (const [routeId, gateId] of [['P01-DE', 'PG02'], ['P13-DE', 'PG05'], ['P01-EN', 'PG06'], ['HUB-DE', 'PG01']]) {
      const fixture = makeApprovedFixture({ routeIds: [routeId], enCopy: routeId === 'P01-EN', hubCopy: routeId === 'HUB-DE' });
      const route = fixture.routes.routes.find((r) => r.routeId === routeId);
      route.gates[gateId] = { status: gateId === 'PG05' || gateId === 'PG02' ? 'BLOCKED' : 'OPEN', note: 'fixture blocker', evidenceRefs: [] };
      expectRefusedWithoutWrites(
        (out) => emitPublicCampaign({ outRoot: out, registries: fixture }),
        /no route is eligible|NO_ELIGIBLE_ROUTES/
      );
    }
  });

  it('refuses even with gates PASS + release approval when content is not owner-approved or assets are not approved', () => {
    const noContent = makeApprovedFixture({ routeIds: ['P01-DE'], approveContent: false });
    expectRefusedWithoutWrites(
      (out) => emitPublicCampaign({ outRoot: out, registries: noContent }),
      /content is not owner-approved|CONTENT_NOT_OWNER_APPROVED/
    );
    const noAssets = makeApprovedFixture({ routeIds: ['P01-DE'], approveAssets: false });
    expectRefusedWithoutWrites(
      (out) => emitPublicCampaign({ outRoot: out, registries: noAssets }),
      /asset is not approved|ASSET_NOT_APPROVED/
    );
    const hubPlaceholder = makeApprovedFixture({ routeIds: ['HUB-DE'], hubCopy: false });
    expectRefusedWithoutWrites(
      (out) => emitPublicCampaign({ outRoot: out, registries: hubPlaceholder }),
      /HUB_DEPENDENCIES_NOT_ELIGIBLE|CONTENT_PLACEHOLDER_NOT_PUBLIC/
    );
  });

  it('refuses hub-only emission while the 13 motif routes are not all eligible', () => {
    const fixture = makeApprovedFixture({ routeIds: ['HUB-DE'], hubCopy: true });
    expectRefusedWithoutWrites(
      (out) => emitPublicCampaign({ outRoot: out, registries: fixture }),
      /HUB_DEPENDENCIES_NOT_ELIGIBLE/
    );
  });

  it('emits only the fully approved P01-DE route, with public metadata and no preview markers', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'] });
    const out = makeTmp();
    const result = emitPublicCampaign({ outRoot: out, registries: fixture });
    expect(result.emittedRouteIds).toEqual(['P01-DE']);
    expect(result.emittedPaths).toEqual(['/wehe-du-benutzt-es/weeeehe']);
    expect(result.writtenFiles).toEqual([
      'campaign/campaign.css',
      'wehe-du-benutzt-es/weeeehe/index.html',
    ]);
    expect(result.sitemapTouched).toBe(false);
    expect(result.indexNowSubmitted).toBe(false);
    expect(result.deploymentTouched).toBe(false);
    expect(existsSync(join(out, 'campaign/campaign.css'))).toBe(true);
    const html = readFileSync(join(out, 'wehe-du-benutzt-es/weeeehe/index.html'), 'utf8');
    expect(html).toContain(`<meta name="robots" content="${PUBLIC_META_ROBOTS}">`);
    expect(html).toContain('Weeeehe!');
    expect(html).toContain('Lieber Mays-Jobsearch als helfende Hand!');
    expect(html).toContain('href="https://www.mays-job-matcher.app/"');
    expect(html).toContain('www.mays-job-matcher.app');
    expect(html).not.toContain('preview-banner');
    expect(html).not.toContain('preview-note');
    expect(html).not.toContain('hreflang="');
    expect(existsSync(join(out, 'wehe-du-benutzt-es/unbekannt/index.html'))).toBe(false);
    expect(existsSync(join(out, 'wehe-du-benutzt-es/hr-ausblick/index.html'))).toBe(false);
    expect(existsSync(join(out, 'en'))).toBe(false);
    // public sitemap unchanged
    expect(readFileSync(join(DEFAULT_REPO_ROOT, 'public/sitemap.xml'), 'utf8').match(/<loc>/g)).toHaveLength(19);
  });

  it('emits an approved DE/EN pair with hreflang de/en/x-default and keeps unapproved routes out', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE', 'P01-EN'], enCopy: true });
    const out = makeTmp();
    const result = emitPublicCampaign({ outRoot: out, registries: fixture });
    expect(result.emittedRouteIds.sort()).toEqual(['P01-DE', 'P01-EN']);
    const deHtml = readFileSync(join(out, 'wehe-du-benutzt-es/weeeehe/index.html'), 'utf8');
    const enHtml = readFileSync(join(out, 'en/wehe-du-benutzt-es/weeeehe/index.html'), 'utf8');
    for (const html of [deHtml, enHtml]) {
      expect(html).toContain('<link rel="alternate" hreflang="de" href="https://www.mays-job-matcher.app/wehe-du-benutzt-es/weeeehe">');
      expect(html).toContain('<link rel="alternate" hreflang="en" href="https://www.mays-job-matcher.app/en/wehe-du-benutzt-es/weeeehe">');
      expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://www.mays-job-matcher.app/wehe-du-benutzt-es/weeeehe">');
      expect(html).toContain(`<meta name="robots" content="${PUBLIC_META_ROBOTS}">`);
    }
    expect(result.excludedRoutes.some((r) => r.routeId === 'P02-DE')).toBe(true);
    expect(result.excludedRoutes.some((r) => r.routeId === 'P13-DE')).toBe(true);
    expect(existsSync(join(out, 'wehe-du-benutzt-es/hr-ausblick/index.html'))).toBe(false);
  });

  it('a single approved language does not emit hreflang to an unapproved alternate', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'] });
    const out = makeTmp();
    emitPublicCampaign({ outRoot: out, registries: fixture });
    const html = readFileSync(join(out, 'wehe-du-benutzt-es/weeeehe/index.html'), 'utf8');
    expect(html).not.toContain('hreflang="');
    expect(html).not.toContain('/en/wehe-du-benutzt-es/weeeehe');
  });

  it('does not mutate the passed fixture/registries during emission planning', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'] });
    const snapshot = JSON.stringify(fixture);
    buildPublicEmission({ registries: fixture });
    expect(JSON.stringify(fixture)).toBe(snapshot);
  });
});
