import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { decodeHtmlEntities, stripTags } from '../../scripts/campaign/lib/html.mjs';
import { P01_COPY_EXPECTED, P02_COPY_EXPECTED } from '../../scripts/campaign/lib/constants.mjs';
import { loadCampaignRegistries } from '../../scripts/campaign/lib/registry.mjs';
import {
  OPEN_PREVIEW_NEUTRAL_COPY,
  buildOpenPreviewFiles,
  generateOpenDesignPreview,
} from '../../scripts/campaign/open-preview.mjs';

const tmpDirs = [];
afterEach(() => {
  while (tmpDirs.length) rmSync(tmpDirs.pop(), { recursive: true, force: true });
});

function extractCopy(html) {
  const m = html.match(/<p class="motif-copy"[^>]*>([\s\S]*?)<\/p>/i);
  return m ? decodeHtmlEntities(m[1]) : null;
}

describe('Open design preview — public-safe variant', () => {
  it('builds deterministic 14 DE preview pages without manifest/docs/final assets and without production canonical/OG tags', () => {
    const a = buildOpenPreviewFiles();
    const b = buildOpenPreviewFiles();
    const paths = [...a.files.keys()].sort();
    expect(paths).toEqual([...b.files.keys()].sort());
    expect(paths).toHaveLength(18);
    expect(paths.some((p) => p.includes('manifest'))).toBe(false);
    expect(paths.some((p) => p.startsWith('docs/'))).toBe(false);
    expect(paths.filter((p) => p.startsWith('campaign-assets/preview/'))).toEqual([
      'campaign-assets/preview/p01/MAYS-WEHE-P01-C2-DE-LINK-v01-candidate.svg',
      'campaign-assets/preview/p02/MAYS-WEHE-P02-C2-DE-LINK-v01-candidate.svg',
    ]);
    const pages = paths.filter((p) => p.endsWith('/index.html'));
    expect(pages).toHaveLength(14);
    for (const p of pages) {
      const html = a.files.get(p);
      expect(html).toContain('<meta name="robots" content="noindex,nofollow">');
      expect(html).toContain('Design-Preview');
      expect(html).not.toContain('<link rel="canonical"');
      expect(html).not.toContain('property="og:');
      expect(html).not.toContain('name="twitter:');
      expect(html).not.toContain('hreflang=');
      expect(html).not.toMatch(/<script\b|<iframe\b|<form\b/i);
      expect(html).not.toMatch(/PG0[1-7]|OD-0[1-9]|OD-1[0-5]/);
      expect(html).toContain('Mays-Jobsearch');
      expect(html).toContain('www.mays-job-matcher.app');
      expect(html).toContain('href="https://www.mays-job-matcher.app/"');
    }
    for (const p of paths) {
      const valueA = a.files.get(p);
      const valueB = b.files.get(p);
      if (Buffer.isBuffer(valueA)) expect(Buffer.compare(valueA, valueB)).toBe(0);
      else expect(valueB).toBe(valueA);
    }
  });

  it('preserves public P01/P02 copy and renders P03–P13 as neutral placeholders', () => {
    const built = buildOpenPreviewFiles();
    const p01Html = built.files.get('wehe-du-benutzt-es/weeeehe/index.html');
    const p02Html = built.files.get('wehe-du-benutzt-es/unbekannt/index.html');
    const p13Html = built.files.get('wehe-du-benutzt-es/hr-ausblick/index.html');
    expect(extractCopy(p01Html)).toBe(P01_COPY_EXPECTED);
    expect(extractCopy(p01Html)).toContain('Aus eigener Jobsuche entstanden,');
    expect(extractCopy(p01Html)).toContain('um vieles an einem Ort zu wandeln.');
    expect(extractCopy(p02Html)).toBe(P02_COPY_EXPECTED);
    expect(extractCopy(p13Html)).toContain('in Entwicklung');
    expect(stripTags(p13Html)).toContain('In Entwicklung');
    expect(p13Html).toContain('data-hr-status="in-development"');
    for (const p of ['papier', 'aktenschrank', 'ats', 'anschreiben', 'lebenslauf', 'mocef', 'interview', 'planung', 'diagramme', 'datenschutz']) {
      expect(extractCopy(built.files.get(`wehe-du-benutzt-es/${p}/index.html`))).toBe(OPEN_PREVIEW_NEUTRAL_COPY);
    }
    const hub = built.files.get('wehe-du-benutzt-es/index.html');
    const motifLinks = [...new Set([...hub.matchAll(/href="(\/wehe-du-benutzt-es\/[a-z-]+)"/g)].map((m) => m[1]))];
    expect(motifLinks).toHaveLength(13);
  });

  it('writes only into explicit preview output and refuses public/', () => {
    const dir = mkdtempSync('/tmp/opencode/clean-preview-test-');
    tmpDirs.push(dir);
    const result = generateOpenDesignPreview({ outDir: join(dir, 'dist') });
    expect(result.writtenFiles).toHaveLength(18);
    expect(readFileSync(join(dir, 'dist/wehe-du-benutzt-es/weeeehe/index.html'), 'utf8')).toContain('Design-Preview');
    expect(() => generateOpenDesignPreview({ outDir: 'public' })).toThrow(/public/);
  });

  it('maintains fail-closed registry gates and 0 eligible campaign routes', () => {
    const bundle = loadCampaignRegistries();
    expect(bundle.routes.routes).toHaveLength(28);
    expect(bundle.content.motifs).toHaveLength(13);
    expect(bundle.routes.releaseApproval.approved).toBe(false);
    expect(bundle.routes.routes.every((r) => r.publicationStatus === 'NOT_AUTHORIZED' && r.eligibleForPublication === false)).toBe(true);
  });
});
