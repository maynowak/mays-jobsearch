import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BASELINE_PUBLIC_ROUTES,
  BASELINE_SITEMAP_ENTRIES,
  PUBLIC_INDEXABLE_ROUTES,
  SITE_ORIGIN,
  getApprovedCampaignRoutes,
  getPublicIndexableRoutes,
  getSitemapEntries,
} from '../../scripts/seo/public-routes.mjs';
import {
  buildPayload,
  canonicalUrl,
  isPublicIndexableUrl,
  mapChangedFilesToUrls,
  runIndexNow,
} from '../../scripts/seo/indexnow.mjs';
import { DEFAULT_REPO_ROOT } from '../../scripts/campaign/lib/registry.mjs';
import { makeApprovedFixture, loadRealBundle } from './fixtures.mjs';

const allRouteIds = (language = null) => loadRealBundle().routes.routes
  .filter((route) => !language || route.language === language)
  .map((route) => route.routeId);

describe('Wave B registry-driven SEO route truth', () => {
  it('preserves the 19 baseline routes exactly and emits zero campaign routes in Wave B', () => {
    expect(BASELINE_PUBLIC_ROUTES).toHaveLength(19);
    expect(PUBLIC_INDEXABLE_ROUTES).toEqual(BASELINE_PUBLIC_ROUTES);
    expect(PUBLIC_INDEXABLE_ROUTES).toHaveLength(19);
    expect(getApprovedCampaignRoutes()).toEqual([]);
    const entries = getSitemapEntries();
    expect(entries).toHaveLength(19);
    expect(entries.map((entry) => entry.path)).toEqual(BASELINE_SITEMAP_ENTRIES.map((entry) => entry.path));
    const sitemapXml = readFileSync(join(DEFAULT_REPO_ROOT, 'public/sitemap.xml'), 'utf8');
    const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual(entries.map((entry) => `${SITE_ORIGIN}${entry.path}`));
    expect(sitemapXml).toContain('<lastmod>2026-12-09</lastmod>');
    expect(sitemapXml).toContain('<priority>1.0</priority>');
  });

  it('scenario baseline 19 / complete DE 33 / complete DE+EN 47 — only from approved campaign registry fixtures', () => {
    const deFixture = makeApprovedFixture({ routeIds: allRouteIds('de') });
    const deRoutes = getPublicIndexableRoutes(deFixture.routes);
    const deEntries = getSitemapEntries(deFixture.routes);
    expect(deRoutes).toHaveLength(33);
    expect(deEntries).toHaveLength(33);
    expect(deRoutes.filter((route) => route.startsWith('/wehe-du-benutzt-es')).length).toBe(14);
    expect(deRoutes.filter((route) => route.startsWith('/en/wehe-du-benutzt-es'))).toHaveLength(0);
    expect(deEntries.filter((entry) => entry.path.startsWith('/wehe-du-benutzt-es'))).toHaveLength(14);

    const fullFixture = makeApprovedFixture({ routeIds: allRouteIds(), enCopy: true });
    const fullRoutes = getPublicIndexableRoutes(fullFixture.routes);
    const fullEntries = getSitemapEntries(fullFixture.routes);
    expect(fullRoutes).toHaveLength(47);
    expect(fullEntries).toHaveLength(47);
    expect(fullRoutes.filter((route) => route.startsWith('/wehe-du-benutzt-es')).length).toBe(14);
    expect(fullRoutes.filter((route) => route.startsWith('/en/wehe-du-benutzt-es')).length).toBe(14);
    expect(new Set(fullRoutes).size).toBe(47);
  });

  it('includes only individually eligible routes and fails closed on missing approved lastmod', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'] });
    const routes = getPublicIndexableRoutes(fixture.routes);
    expect(routes).toHaveLength(20);
    expect(routes).toContain('/wehe-du-benutzt-es/weeeehe');
    expect(routes).not.toContain('/wehe-du-benutzt-es/unbekannt');
    expect(routes).not.toContain('/wehe-du-benutzt-es/hr-ausblick');
    expect(routes).not.toContain('/en/wehe-du-benutzt-es/weeeehe');

    const noLastmod = makeApprovedFixture({ routeIds: ['P01-DE'], setLastmod: false });
    expect(() => getPublicIndexableRoutes(noLastmod.routes)).toThrow(/requires an approved YYYY-MM-DD lastmod/);
  });

  it('IndexNow changed-file mapping ignores unapproved campaign drafts and maps only approved routes', () => {
    const draftFiles = [
      'public/wehe-du-benutzt-es/index.html',
      'public/wehe-du-benutzt-es/weeeehe/index.html',
      'public/wehe-du-benutzt-es/hr-ausblick/index.html',
      'public/en/wehe-du-benutzt-es/weeeehe/index.html',
      'public/campaign/campaign.css',
      'public/campaign-assets/p01-weeeehe/de/MAYS-WEHE-P01-C2-DE-WEB-v01.webp',
      'public/campaign-assets/p02-unbekannt/de/MAYS-WEHE-P02-C2-DE-WEB-v01.webp',
    ];
    expect(mapChangedFilesToUrls(draftFiles)).toEqual([]);

    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'] });
    const mapped = mapChangedFilesToUrls([
      'public/wehe-du-benutzt-es/weeeehe/index.html',
      'public/wehe-du-benutzt-es/unbekannt/index.html',
      'public/wehe-du-benutzt-es/hr-ausblick/index.html',
      'public/campaign/campaign.css',
      'public/campaign-assets/p01-weeeehe/de/MAYS-WEHE-P01-C2-DE-WEB-v01.webp',
      'public/campaign-assets/p02-unbekannt/de/MAYS-WEHE-P02-C2-DE-WEB-v01.webp',
      'public/campaign-assets/p01-weeeehe/en/MAYS-WEHE-P01-C2-EN-WEB-v01.webp',
    ], { routesRegistry: fixture.routes });
    expect(mapped).toEqual([canonicalUrl('/wehe-du-benutzt-es/weeeehe')]);
  });

  it('IndexNow all-public dry-run uses baseline 19 in Wave B and fixture 33/47 only with approved routes', async () => {
    const realRun = await runIndexNow({ allPublic: true, root: DEFAULT_REPO_ROOT, log: () => {} });
    expect(realRun.urls).toHaveLength(19);
    expect(realRun.submitted).toBe(false);

    const deFixture = makeApprovedFixture({ routeIds: allRouteIds('de') });
    const deRoutes = getPublicIndexableRoutes(deFixture.routes);
    const deRun = await runIndexNow({
      allPublic: true,
      root: DEFAULT_REPO_ROOT,
      routesRegistry: deFixture.routes,
      log: () => {},
      fetchImpl: () => { throw new Error('network must not be used in dry-run'); },
    });
    expect(deRun.urls).toHaveLength(33);
    expect(deRun.submitted).toBe(false);
    expect(deRun.urls).toContain(canonicalUrl('/wehe-du-benutzt-es/weeeehe'));
    expect(deRun.urls.every((url) => isPublicIndexableUrl(url, deRoutes))).toBe(true);
    expect(isPublicIndexableUrl(canonicalUrl('/wehe-du-benutzt-es/weeeehe'))).toBe(false);

    const fullFixture = makeApprovedFixture({ routeIds: allRouteIds(), enCopy: true });
    const fullRoutes = getPublicIndexableRoutes(fullFixture.routes);
    const payload = buildPayload(
      { key: 'a'.repeat(32), keyLocation: `${SITE_ORIGIN}/${'a'.repeat(32)}.txt` },
      fullRoutes.map(canonicalUrl),
      fullRoutes
    );
    expect(payload.urlList).toHaveLength(47);
  });

  it('buildPayload refuses non-approved campaign URLs in the default Wave B route truth', () => {
    const keyInfo = { key: 'a'.repeat(32), keyLocation: `${SITE_ORIGIN}/${'a'.repeat(32)}.txt` };
    expect(() => buildPayload(keyInfo, [canonicalUrl('/wehe-du-benutzt-es/weeeehe')])).toThrow(/non-canonical or non-public/);
  });
});
