import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { buildPreviewFiles } from '../../scripts/campaign/generate.mjs';
import { emitPublicCampaign } from '../../scripts/campaign/emit-public.mjs';
import { loadCampaignRegistries } from '../../scripts/campaign/lib/registry.mjs';
import { validateCampaignPage } from '../../scripts/campaign/lib/validate-page.mjs';
import { makeApprovedFixture } from './fixtures.mjs';

const tmpDirs = [];
afterEach(() => {
  while (tmpDirs.length) rmSync(tmpDirs.pop(), { recursive: true, force: true });
});

function previewContext(routeId) {
  const bundle = loadCampaignRegistries();
  const built = buildPreviewFiles();
  const route = bundle.routes.routes.find((r) => r.routeId === routeId);
  const html = built.files.find((f) => f.relativePath === `${route.path.slice(1)}/index.html`).text;
  return {
    route,
    html,
    bundle,
    candidateHrefs: { P01: '/campaign-assets/preview/p01/MAYS-WEHE-P01-C2-DE-LINK-v01-candidate.svg', P02: '/campaign-assets/preview/p02/MAYS-WEHE-P02-C2-DE-LINK-v01-candidate.svg' },
  };
}

function check(routeId, html) {
  const { route, bundle, candidateHrefs } = previewContext(routeId);
  return validateCampaignPage({
    html,
    route,
    content: bundle.content,
    assets: bundle.assets,
    routes: bundle.routes,
    mode: 'preview',
    candidateHrefs,
  });
}

describe('Wave B campaign validator — negative/metadata/a11y/security cases', () => {
  it('rejects missing or wrong canonical, title/description, duplicate H1 and wrong metadata', () => {
    const { html } = previewContext('P01-DE');
    expect(check('P01-DE', html.replace(/<link rel="canonical"[^>]*>/, '')).findings.join(' ')).toMatch(/canonical/);
    expect(check('P01-DE', html.replace('href="https://www.mays-job-matcher.app/wehe-du-benutzt-es/weeeehe"', 'href="https://www.mays-job-matcher.app/wehe-du-benutzt-es/weeeehe?utm_source=x"')).findings.join(' ')).toMatch(/canonical|utm/);
    expect(check('P01-DE', html.replace(/<title>[^<]*<\/title>/, '<title>Falscher Titel</title>')).findings.join(' ')).toMatch(/title/);
    expect(check('P01-DE', html.replace(/<meta name="description"[^>]*>/, '')).findings.join(' ')).toMatch(/description/);
    expect(check('P01-DE', html.replace('</h1>', '</h1><h1>Zweite Überschrift</h1>')).findings.join(' ')).toMatch(/exactly one h1/);
    expect(check('P01-DE', html.replace(/property="og:title" content="[^"]*"/, 'property="og:title" content="Falsch"')).findings.join(' ')).toMatch(/og:title/);
    expect(check('P01-DE', html.replace(/property="og:image" content="[^"]*"/, 'property="og:image" content="https://evil.example/image.png"')).findings.join(' ')).toMatch(/og:image/);
  });

  it('rejects missing brand link, domain, thematic CTA, hub backlink, P13 label or HR claim', () => {
    const { html } = previewContext('P01-DE');
    expect(check('P01-DE', html.replaceAll('href="https://www.mays-job-matcher.app/"', 'href="/"')).findings.join(' ')).toMatch(/brand link/);
    expect(check('P01-DE', html.replaceAll('www.mays-job-matcher.app', 'example.invalid')).findings.join(' ')).toMatch(/domain/);
    expect(check('P01-DE', html.replace('<a class="button" href="/">Jobsuche starten</a>', '')).findings.join(' ')).toMatch(/thematic CTA/);
    expect(check('P01-DE', html.replaceAll('href="/wehe-du-benutzt-es"', 'href="/"')).findings.join(' ')).toMatch(/hub backlink/);
    const p13 = previewContext('P13-DE').html;
    expect(check('P13-DE', p13.replaceAll('In Entwicklung', 'HR verfügbar')).findings.join(' ')).toMatch(/P13|In Entwicklung|HR/);
    expect(check('P13-DE', p13.replace('data-hr-status="in-development"', 'data-hr-status="live"')).findings.join(' ')).toMatch(/P13|data-hr-status/);
    expect(check('P13-DE', p13 + '<p>HR ist verfügbar.</p>').findings.join(' ')).toMatch(/HR availability/);
  });

  it('rejects forbidden integrations (script, iframe, form, inline handler, external stylesheet) and preview index leak', () => {
    const { html } = previewContext('P01-DE');
    expect(check('P01-DE', html + '<script>alert(1)</script>').findings.join(' ')).toMatch(/script/);
    expect(check('P01-DE', html + '<iframe src="https://evil.example"></iframe>').findings.join(' ')).toMatch(/iframe/);
    expect(check('P01-DE', html + '<form></form>').findings.join(' ')).toMatch(/form/);
    expect(check('P01-DE', html.replace('<body ', '<body onclick="x()" ')).findings.join(' ')).toMatch(/inline event/);
    expect(check('P01-DE', html.replace('</head>', '<link rel="stylesheet" href="https://evil.example/x.css"></head>')).findings.join(' ')).toMatch(/external stylesheet/);
    expect(check('P01-DE', html.replace('content="noindex,nofollow"', 'content="index,follow"')).findings.join(' ')).toMatch(/robots/);
    expect(check('P01-DE', html.replace('<head>', '<head><link rel="alternate" hreflang="en" href="https://www.mays-job-matcher.app/en/wehe-du-benutzt-es/weeeehe">')).findings.join(' ')).toMatch(/hreflang/);
    expect(check('P01-DE', html.replace('<a class="skip-link" href="#main">Zum Inhalt springen</a>', '')).findings.join(' ')).toMatch(/skip link/);
    expect(check('P01-DE', html.replace(/alt="[^"]+"/, 'alt=""')).findings.join(' ')).toMatch(/alt/);
  });

  it('full approved DE fixture (hub + 13 motifs) emits 14 valid pages only after hub dependencies are all approved', () => {
    const deIds = loadCampaignRegistries().routes.routes.filter((r) => r.language === 'de').map((r) => r.routeId);
    const fixture = makeApprovedFixture({ routeIds: deIds, hubCopy: true });
    const out = mkdtempSync(join('/tmp/opencode', 'waveb-public-de-'));
    tmpDirs.push(out);
    const result = emitPublicCampaign({ outRoot: out, registries: fixture });
    expect(result.emittedRouteIds).toHaveLength(14);
    expect(result.writtenFiles).toHaveLength(15);
    expect(existsSync(join(out, 'wehe-du-benutzt-es/index.html'))).toBe(true);
    for (const slug of ['weeeehe', 'unbekannt', 'papier', 'aktenschrank', 'ats', 'anschreiben', 'lebenslauf', 'mocef', 'interview', 'planung', 'diagramme', 'datenschutz', 'hr-ausblick']) {
      expect(existsSync(join(out, `wehe-du-benutzt-es/${slug}/index.html`))).toBe(true);
    }
    const hubHtml = readFileSync(join(out, 'wehe-du-benutzt-es/index.html'), 'utf8');
    expect(hubHtml).toContain('Fixture-Hub-Text nur für den Test.');
    expect(hubHtml).not.toContain('preview-banner');
    expect([...hubHtml.matchAll(/href="\/wehe-du-benutzt-es\/[a-z-]+"/g)]).toHaveLength(13);
    expect(hubHtml).not.toContain('hreflang="');
    expect(existsSync(join(out, 'en'))).toBe(false);
  });
});
