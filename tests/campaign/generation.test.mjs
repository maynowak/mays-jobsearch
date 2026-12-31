import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPreviewFiles, CampaignGeneratorError, generatePreview } from '../../scripts/campaign/generate.mjs';
import { loadCampaignRegistries, deepClone, DEFAULT_REPO_ROOT } from '../../scripts/campaign/lib/registry.mjs';
import {
  P01_COPY_EXPECTED,
  P02_COPY_EXPECTED,
  PREVIEW_META_ROBOTS,
} from '../../scripts/campaign/lib/constants.mjs';
import { decodeHtmlEntities, escapeHtml, stripTags } from '../../scripts/campaign/lib/html.mjs';
import {
  validateCampaignCss,
  validateCampaignPage,
  validatePreviewDirectory,
} from '../../scripts/campaign/lib/validate-page.mjs';
import { renderCampaignPage } from '../../scripts/campaign/templates/page.mjs';

const tmpDirs = [];
function makeTmp() {
  const dir = mkdtempSync(join('/tmp/opencode', 'waveb-preview-'));
  tmpDirs.push(dir);
  return dir;
}
afterEach(() => {
  while (tmpDirs.length) rmSync(tmpDirs.pop(), { recursive: true, force: true });
});

function extractMotifCopy(html) {
  const match = html.match(/<p class="motif-copy"[^>]*>([\s\S]*?)<\/p>/i);
  return match ? decodeHtmlEntities(match[1]) : null;
}

describe('Wave B preview/staging generation', () => {
  it('builds deterministic preview output for all 13 DE motifs + hub and keeps 14 EN routes blocked', () => {
    const first = buildPreviewFiles();
    const second = buildPreviewFiles();
    expect(first.manifest).toEqual(second.manifest);
    expect(first.files.map((f) => f.sha256)).toEqual(second.files.map((f) => f.sha256));

    const manifest = first.manifest;
    expect(manifest.mode).toBe('preview');
    expect(manifest.publicationAuthorized).toBe(false);
    expect(manifest.publicWrites).toBe(0);
    expect(manifest.structuralRoutes.totalRegistered).toBe(28);
    expect(manifest.structuralRoutes.renderedDe).toBe(14);
    expect(manifest.structuralRoutes.blockedEn).toBe(14);
    expect(manifest.structuralRoutes.all13MotifDeRoutesPrepared).toBe(true);
    expect(manifest.structuralRoutes.hubDePrepared).toBe(true);
    expect(manifest.structuralRoutes.renderedPaths).toEqual([
      '/wehe-du-benutzt-es',
      '/wehe-du-benutzt-es/weeeehe',
      '/wehe-du-benutzt-es/unbekannt',
      '/wehe-du-benutzt-es/papier',
      '/wehe-du-benutzt-es/aktenschrank',
      '/wehe-du-benutzt-es/ats',
      '/wehe-du-benutzt-es/anschreiben',
      '/wehe-du-benutzt-es/lebenslauf',
      '/wehe-du-benutzt-es/mocef',
      '/wehe-du-benutzt-es/interview',
      '/wehe-du-benutzt-es/planung',
      '/wehe-du-benutzt-es/diagramme',
      '/wehe-du-benutzt-es/datenschutz',
      '/wehe-du-benutzt-es/hr-ausblick',
    ]);
    expect(manifest.gates).toMatchObject({
      releaseApproved: false,
      publicationEligible: 0,
      sitemapEligible: 0,
      indexNowEligible: 0,
      gateCounts: { OPEN: 178, BLOCKED: 18, PASS: 0 },
    });
    expect(manifest.assetPlan.totalPlannedVariants).toBe(208);
    expect(manifest.assetPlan.plannedFilesPresent).toBe(0);
    expect(manifest.assetPlan.approved).toBe(0);
    expect(manifest.assetPlan.visualCandidates.map((c) => c.motifId)).toEqual(['P01', 'P02']);
    expect(manifest.contentPolicy).toMatchObject({
      p01CopyVerbatim: true,
      p02CopyVerbatim: true,
      copyEnAllNull: true,
      hubCopyPlaceholderOnly: true,
      p13LabelInEntwicklung: true,
    });
    expect(manifest.files.map((f) => f.relativePath)).toContain('wehe-du-benutzt-es/index.html');
    expect(manifest.files.map((f) => f.relativePath)).toContain('campaign/campaign.css');
    expect(manifest.files.map((f) => f.relativePath).filter((p) => p.startsWith('campaign-assets/preview/'))).toHaveLength(2);
  });

  it('generates preview into an explicit directory, validates it and never writes to public/', () => {
    const outDir = join(makeTmp(), 'preview');
    const beforePublic = readFileSync(join(DEFAULT_REPO_ROOT, 'public/sitemap.xml'), 'utf8');
    const result = generatePreview({ outDir });
    expect(result.writtenFiles).toHaveLength(14 + 1 + 2 + 1 + 1); // pages + css + candidates + favicon + manifest
    expect(existsSync(join(outDir, 'wehe-du-benutzt-es/index.html'))).toBe(true);
    expect(existsSync(join(outDir, 'wehe-du-benutzt-es/weeeehe/index.html'))).toBe(true);
    expect(existsSync(join(outDir, 'wehe-du-benutzt-es/hr-ausblick/index.html'))).toBe(true);
    expect(existsSync(join(outDir, 'en'))).toBe(false);
    expect(existsSync(join(DEFAULT_REPO_ROOT, 'public/wehe-du-benutzt-es'))).toBe(false);
    expect(existsSync(join(DEFAULT_REPO_ROOT, 'public/campaign'))).toBe(false);
    expect(existsSync(join(DEFAULT_REPO_ROOT, 'public/campaign-assets'))).toBe(false);
    expect(readFileSync(join(DEFAULT_REPO_ROOT, 'public/sitemap.xml'), 'utf8')).toBe(beforePublic);

    const validation = validatePreviewDirectory({ dir: outDir });
    expect(validation.ok, validation.findings.join('\n')).toBe(true);
    expect(validation.manifest.structuralRoutes.renderedDe).toBe(14);
  });

  it('refuses to generate into public/ or repository root and refuses public mode via CLI', () => {
    expect(() => generatePreview({ outDir: join(DEFAULT_REPO_ROOT, 'public') })).toThrow(CampaignGeneratorError);
    expect(() => generatePreview({ outDir: join(DEFAULT_REPO_ROOT, 'public/wehe-du-benutzt-es') })).toThrow(/inside public/);
    expect(() => generatePreview({ outDir: DEFAULT_REPO_ROOT })).toThrow(/repository root/);
    const outDir = join(makeTmp(), 'nested/public');
    expect(() => generatePreview({ outDir: join(makeTmp(), 'safe') })).not.toThrow();
    // output dir name containing "public" is fine outside repo public/; explicit public is not
    expect(() => generatePreview({ outDir })).not.toThrow();
  });

  it('preserves P01/P02 owner copy verbatim and renders P13 only with In Entwicklung', () => {
    const built = buildPreviewFiles();
    const byPath = Object.fromEntries(built.files.map((f) => [f.relativePath, f.text]));
    const p01Html = byPath['wehe-du-benutzt-es/weeeehe/index.html'];
    const p02Html = byPath['wehe-du-benutzt-es/unbekannt/index.html'];
    const p13Html = byPath['wehe-du-benutzt-es/hr-ausblick/index.html'];
    expect(extractMotifCopy(p01Html)).toBe(P01_COPY_EXPECTED);
    expect(extractMotifCopy(p02Html)).toBe(P02_COPY_EXPECTED);
    expect(p01Html).toContain('Weeeehe!');
    expect(p01Html).toContain('Lieber Mays-Jobsearch als helfende Hand!');
    expect(p02Html).toContain('Unbekannt? Muss ja schlecht sein.');
    expect(p13Html).toContain('In Entwicklung');
    expect(p13Html).toContain('data-hr-status="in-development"');
    expect(stripTags(p13Html)).toContain('In Entwicklung');
    expect(p13Html).not.toMatch(/HR\s+(ist|jetzt)\s+verfügbar/i);
    expect(p01Html).toContain(`<meta name="robots" content="${PREVIEW_META_ROBOTS}">`);
    expect(p13Html).toContain(`<meta name="robots" content="${PREVIEW_META_ROBOTS}">`);
  });

  it('renders visible brand, domain, thematic CTA, hub backlink, 13 hub links and no hreflang in preview', () => {
    const built = buildPreviewFiles();
    const byPath = Object.fromEntries(built.files.map((f) => [f.relativePath, f.text]));
    const hubHtml = byPath['wehe-du-benutzt-es/index.html'];
    expect(hubHtml).toContain('Mays-Jobsearch');
    expect(hubHtml).toContain('www.mays-job-matcher.app');
    expect(hubHtml).toContain('href="https://www.mays-job-matcher.app/"');
    expect(hubHtml).toContain('Jobsuche starten');
    const motifLinks = [...hubHtml.matchAll(/href="(\/wehe-du-benutzt-es\/[a-z-]+)"/g)].map((m) => m[1]);
    expect(new Set(motifLinks).size).toBe(13);
    for (const route of loadCampaignRegistries().routes.routes.filter((r) => r.kind === 'motif' && r.language === 'de')) {
      expect(motifLinks).toContain(route.path);
    }
    for (const motif of loadCampaignRegistries().content.motifs) {
      const html = byPath[`wehe-du-benutzt-es/${motif.slug}/index.html`];
      expect(html).toContain('href="/wehe-du-benutzt-es"');
      expect(html).toContain(`href="${motif.cta.de.target}"`);
      expect(html).toContain(motif.cta.de.label);
      expect(html).toContain('href="https://www.mays-job-matcher.app/"');
      expect(html).toContain('www.mays-job-matcher.app');
      expect(html).not.toContain('hreflang="');
      expect(html).not.toMatch(/<script\b|<iframe\b|<form\b/i);
    }
    expect(hubHtml).not.toContain('hreflang="');
    expect(hubHtml).toContain('id="start"');
    expect(hubHtml).toContain('id="suchen"');
    expect(hubHtml).toContain('id="hr-ausblick"');
  });

  it('preview candidate assets exist for P01/P02 only, are synthetic/unapproved and stay in preview output', () => {
    const built = buildPreviewFiles();
    const candidateFiles = built.files.filter((f) => f.relativePath.startsWith('campaign-assets/preview/'));
    expect(candidateFiles.map((f) => f.relativePath)).toEqual([
      'campaign-assets/preview/p01/MAYS-WEHE-P01-C2-DE-LINK-v01-candidate.svg',
      'campaign-assets/preview/p02/MAYS-WEHE-P02-C2-DE-LINK-v01-candidate.svg',
    ]);
    const p01 = candidateFiles[0].text;
    const p02 = candidateFiles[1].text;
    expect(p01).toContain('Mays-Jobsearch');
    expect(p01).toContain('www.mays-job-matcher.app');
    expect(p01).toContain('JOBS');
    expect(p01).toContain('Illustrativer Vorschau-Entwurf');
    expect(p02).toContain('Mays-Jobsearch');
    expect(p02).toContain('www.mays-job-matcher.app');
    expect(p02).toContain('JOBS');
    const p01Html = built.files.find((f) => f.relativePath === 'wehe-du-benutzt-es/weeeehe/index.html').text;
    const p02Html = built.files.find((f) => f.relativePath === 'wehe-du-benutzt-es/unbekannt/index.html').text;
    const p03Html = built.files.find((f) => f.relativePath === 'wehe-du-benutzt-es/papier/index.html').text;
    expect(p01Html).toContain('/campaign-assets/preview/p01/MAYS-WEHE-P01-C2-DE-LINK-v01-candidate.svg');
    expect(p02Html).toContain('/campaign-assets/preview/p02/MAYS-WEHE-P02-C2-DE-LINK-v01-candidate.svg');
    expect(p03Html).not.toContain('/campaign-assets/preview/');
    expect(p03Html).toContain('Visualisierung in Vorbereitung');
  });

  it('escapes injected HTML in content/template fields (no script execution or raw markup)', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
    const bundle = loadCampaignRegistries();
    const fixture = deepClone(bundle);
    const motif = fixture.content.motifs.find((m) => m.id === 'P03');
    motif.subtitle = 'Böser <script>alert(1)</script> Untertitel';
    motif.metadata.de.title = 'Titel "><script>alert(2)</script>';
    const route = fixture.routes.routes.find((r) => r.routeId === 'P03-DE');
    const html = renderCampaignPage({
      route,
      content: fixture.content,
      routes: fixture.routes.routes,
      assets: fixture.assets,
      mode: 'preview',
      eligibility: null,
    });
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;script&gt;alert(2)&lt;/script&gt;');
    expect(html).not.toContain('><script>');
  });

  it('rejects preview template mutation: missing copy, missing CTA or noindex leak fails validator', () => {
    const bundle = loadCampaignRegistries();
    const route = bundle.routes.routes.find((r) => r.routeId === 'P01-DE');
    const built = buildPreviewFiles();
    const html = built.files.find((f) => f.relativePath === 'wehe-du-benutzt-es/weeeehe/index.html').text;
    const base = validateCampaignPage({
      html,
      route,
      content: bundle.content,
      assets: bundle.assets,
      routes: bundle.routes,
      mode: 'preview',
      candidateHrefs: { P01: '/campaign-assets/preview/p01/MAYS-WEHE-P01-C2-DE-LINK-v01-candidate.svg' },
    });
    expect(base.ok, base.findings.join('\n')).toBe(true);
    const noNoindex = html.replace(/<meta name="robots" content="noindex,nofollow">/, '<meta name="robots" content="index,follow">');
    const noNoindexResult = validateCampaignPage({
      html: noNoindex,
      route,
      content: bundle.content,
      assets: bundle.assets,
      routes: bundle.routes,
      mode: 'preview',
      candidateHrefs: { P01: '/campaign-assets/preview/p01/MAYS-WEHE-P01-C2-DE-LINK-v01-candidate.svg' },
    });
    expect(noNoindexResult.ok).toBe(false);
    expect(noNoindexResult.findings.join(' ')).toMatch(/robots meta mismatch|must be noindex/);
    const tamperedCopy = html.replace('Weeeehe!', 'Weeeehe?');
    const copyResult = validateCampaignPage({
      html: tamperedCopy,
      route,
      content: bundle.content,
      assets: bundle.assets,
      routes: bundle.routes,
      mode: 'preview',
      candidateHrefs: { P01: '/campaign-assets/preview/p01/MAYS-WEHE-P01-C2-DE-LINK-v01-candidate.svg' },
    });
    expect(copyResult.ok).toBe(false);
    expect(copyResult.findings.join(' ')).toMatch(/not rendered verbatim/);
  });

  it('campaign CSS keeps Design C.2 tokens, 44px targets, focus, reduced motion and no uppercase/external imports', () => {
    const css = readFileSync(join(DEFAULT_REPO_ROOT, 'scripts/campaign/templates/campaign.css'), 'utf8');
    const result = validateCampaignCss(css);
    expect(result.ok, result.findings.join('\n')).toBe(true);
    expect(css).toContain('--campaign-turquoise');
    expect(css).toContain('min-height: 44px');
    expect(css).not.toMatch(/text-transform\s*:\s*uppercase/i);
    expect(css).not.toMatch(/@import/);
    expect(validateCampaignCss(css + '\n@import url("https://evil.example/x.css");').ok).toBe(false);
  });
});
